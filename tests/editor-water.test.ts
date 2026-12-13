import '@angular/compiler';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EditorComponent } from '../src/app/editor';
import { decodeLocation, encodeLocation, Point, storageKey } from '../src/app/location';
import {
  defaults,
  FlowPath,
  pool,
  Profile,
  resolve,
  Settings,
  WaterDocument,
} from './fixtures/water-fixtures';

vi.mock('../src/app/prop-sprites', () => ({}));
vi.mock('@angular/core', async (original) => ({
  ...(await original<typeof import('@angular/core')>()),
  Component: () => () => {},
  HostListener: () => () => {},
  ViewChild: () => () => {},
  inject: () => ({ markForCheck: vi.fn(), onDestroy: vi.fn() }),
}));
type WaterEditor = EditorComponent & {
  doc: WaterDocument;
  setWaterProfile(profile: Profile): void;
  setWaterSetting(key: Exclude<keyof Settings, 'profile'>, value: number): void;
  beginWaterPath(): void;
  selectWaterPath(id: string): void;
  finishWaterPath(): void;
  removeWaterPath(id: string): void;
};
function editor() {
  const e = new EditorComponent() as WaterEditor;
  Object.assign(e, { notify: vi.fn() });
  return e;
}
function configure(e: WaterEditor) {
  expect(e.setWaterProfile, 'profile editing operation').toBeTypeOf('function');
  expect(e.setWaterSetting, 'numeric water editing operation').toBeTypeOf('function');
}
function input(doc: unknown): HTMLInputElement {
  const text = JSON.stringify(doc);
  return {
    value: 'water.json',
    files: [{ size: text.length, text: async () => text }],
  } as unknown as HTMLInputElement;
}
function attachMap(e: WaterEditor) {
  const host = {
    focus: vi.fn(),
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
    setPointerCapture: vi.fn(),
    releasePointerCapture: vi.fn(),
    hasPointerCapture: () => true,
  };
  Object.assign(e, {
    host: { nativeElement: host },
    surface: { at: (p: Point) => ({ x: p.x / 100, y: p.y / 100 }), draw: vi.fn(), scale: 100 },
  });
}
function pointer(point: Point): PointerEvent {
  return {
    pointerId: 1,
    button: 0,
    clientX: point.x * 100,
    clientY: point.y * 100,
    shiftKey: false,
    ctrlKey: false,
    metaKey: false,
    preventDefault() {},
  } as PointerEvent;
}
function click(e: WaterEditor, p: Point) {
  e.pointerDown(pointer(p));
  e.pointerUp(pointer(p));
}
function author(e: WaterEditor, points: Point[]): FlowPath {
  expect(e.beginWaterPath, 'enter directed-path authoring').toBeTypeOf('function');
  expect(e.finishWaterPath).toBeTypeOf('function');
  e.beginWaterPath();
  points.forEach((p) => click(e, p));
  e.finishWaterPath();
  const path = e.doc.riverFlowPaths?.at(-1);
  expect(path?.points).toEqual(points);
  return path!;
}

describe('water configuration and guidance in the real editor lifecycle', () => {
  let stored: Map<string, string>;
  let setItem: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    stored = new Map([[storageKey, encodeLocation(pool())]]);
    setItem = vi.fn((key: string, value: string) => stored.set(key, value));
    vi.stubGlobal('localStorage', { getItem: (key: string) => stored.get(key) ?? null, setItem });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('previews profile changes with defaults and explicit overrides without enabling animation', () => {
    const e = editor();
    configure(e);
    e.setWaterProfile('sea');
    expect(resolve(e.doc)).toEqual(defaults.sea);
    expect(e.animation.water).toBe(false);
    e.setWaterSetting('flowSpeed', 0);
    e.setWaterProfile('river');
    expect(resolve(e.doc)).toEqual({ ...defaults.river, flowSpeed: 0 });
    e.undo();
    expect(resolve(e.doc)).toEqual({ ...defaults.sea, flowSpeed: 0 });
    e.redo();
    expect(resolve(e.doc).profile).toBe('river');
    expect(e.animation.water).toBe(false);
  });

  it('round-trips zeros and authored paths through autosave project download Open and history', async () => {
    const e = editor();
    configure(e);
    attachMap(e);
    const path = author(e, [
      { x: 2, y: 3 },
      { x: 5, y: 3 },
      { x: 5, y: 7 },
    ]);
    e.setWaterProfile('river');
    for (const key of [
      'flowSpeed',
      'waveIntensity',
      'foamIntensity',
      'turbulence',
      'windDirection',
    ] as const)
      e.setWaterSetting(key, 0);
    expect(e.saved).toBe(true);
    const restored = editor();
    expect(resolve(restored.doc)).toEqual(resolve(e.doc));
    expect(restored.doc.riverFlowPaths).toEqual([path]);
    let download: Blob | undefined;
    Object.assign(e, {
      download: (blob: Blob) => {
        download = blob;
      },
    });
    e.saveProject();
    expect(download).toBeInstanceOf(Blob);
    const reopened = editor();
    await reopened.openProject(input(JSON.parse(await download!.text())));
    expect(reopened.doc).toEqual(e.doc);
    e.removeWaterPath(path.id);
    expect(e.doc.riverFlowPaths ?? []).toEqual([]);
    e.undo();
    expect(e.doc.riverFlowPaths).toEqual([path]);
    expect(resolve(e.doc).flowSpeed).toBe(0);
    e.redo();
    expect(e.doc.riverFlowPaths ?? []).toEqual([]);
    expect(decodeLocation(stored.get(storageKey)!)).toEqual(e.doc);
  });

  it('keeps the active map on invalid water Open and retains unsaved edits after storage failure', async () => {
    const e = editor();
    configure(e);
    const current = e.doc;
    await e.openProject(input({ ...current, waterSettings: { profile: 'ocean' } }));
    expect(e.doc).toBe(current);
    setItem.mockImplementation(() => {
      throw new Error('quota');
    });
    e.setWaterSetting('foamIntensity', 0);
    expect(resolve(e.doc).foamIntensity).toBe(0);
    expect(e.saved).toBe(false);
    e.undo();
    expect(resolve(e.doc)).toEqual(defaults.lake);
  });

  it('authors a bent path and shared branch and groups vertex dragging into one undo step', () => {
    const e = editor();
    attachMap(e);
    const main = author(e, [
      { x: 2, y: 3 },
      { x: 5, y: 3 },
      { x: 5, y: 7 },
    ]);
    const branch = author(e, [
      { x: 5, y: 3 },
      { x: 8, y: 3 },
      { x: 8, y: 6 },
    ]);
    expect(e.doc.riverFlowPaths).toEqual([main, branch]);
    e.undo();
    expect(e.doc.riverFlowPaths).toEqual([main]);
    e.redo();
    expect(e.doc.riverFlowPaths).toEqual([main, branch]);
    expect(e.selectWaterPath, 'select saved guidance independently of props').toBeTypeOf(
      'function',
    );
    e.selectWaterPath(branch.id);
    const before = e.doc;
    e.pointerDown(pointer({ x: 8, y: 6 }));
    e.pointerMove(pointer({ x: 8, y: 7 }));
    e.pointerMove(pointer({ x: 8, y: 8 }));
    e.pointerUp(pointer({ x: 8, y: 8 }));
    expect(e.doc.riverFlowPaths?.find((p) => p.id === branch.id)?.points.at(-1)).toEqual({
      x: 8,
      y: 8,
    });
    e.undo();
    expect(e.doc).toEqual(before);
    e.redo();
    expect(e.doc.riverFlowPaths?.find((p) => p.id === branch.id)?.points.at(-1)).toEqual({
      x: 8,
      y: 8,
    });
  });

  it('cancels a vertex gesture and discards unfinished guidance on tool changes and undo', () => {
    const e = editor();
    attachMap(e);
    const main = author(e, [
      { x: 2, y: 3 },
      { x: 5, y: 3 },
    ]);
    expect(e.selectWaterPath).toBeTypeOf('function');
    e.selectWaterPath(main.id);
    const before = e.doc;
    e.pointerDown(pointer({ x: 5, y: 3 }));
    e.pointerMove(pointer({ x: 5, y: 5 }));
    e.pointerCancel(pointer({ x: 5, y: 5 }));
    expect(e.doc).toEqual(before);
    e.beginWaterPath();
    click(e, { x: 5, y: 3 });
    click(e, { x: 7, y: 3 });
    e.selectTool('select');
    expect(e.doc).toEqual(before);
    e.beginWaterPath();
    click(e, { x: 5, y: 3 });
    click(e, { x: 7, y: 3 });
    e.undo();
    expect(e.doc.riverFlowPaths ?? []).toEqual([]);
    e.redo();
    expect(e.doc).toEqual(before);
  });

  it('exits path authoring when flowing water is turned off and preserves saved settings', () => {
    const e = editor();
    attachMap(e);
    e.setAnimationSetting('water', true);
    e.setWaterProfile('river');
    e.setWaterSetting('flowSpeed', 80);
    const saved = author(e, [
      { x: 2, y: 3 },
      { x: 5, y: 3 },
    ]);

    e.beginWaterPath();
    click(e, { x: 5, y: 3 });
    click(e, { x: 7, y: 3 });
    e.setAnimationSetting('water', false);

    expect(e.authoringWater).toBe(false);
    expect(e.selectedWaterPath).toBeUndefined();
    expect(e.doc.riverFlowPaths).toEqual([saved]);

    e.setAnimationSetting('water', true);
    expect(resolve(e.doc)).toMatchObject({ profile: 'river', flowSpeed: 80 });
    expect(e.doc.riverFlowPaths).toEqual([saved]);
  });

  it('returns to Select on Escape, ending tool use, selections, and unfinished water paths', () => {
    const e = editor();
    attachMap(e);
    Object.assign(e, {
      mapDialog: { nativeElement: { open: false } },
      exportDialog: { nativeElement: { open: false } },
    });
    const escape = (target: EventTarget | null = null) =>
      e.keyDown({ key: 'Escape', target, preventDefault: vi.fn() } as unknown as KeyboardEvent);

    e.selectTool('prop');
    const search = { closest: (selector: string) => (selector.includes('input') ? {} : null) };
    escape(search as unknown as EventTarget);
    expect(e.tool).toBe('select');

    e.selections = [{ kind: 'props', id: 'selection' }];
    escape();
    expect(e.selections).toEqual([]);

    e.selectTool('terrain');
    const before = e.doc;
    e.beginWaterPath();
    click(e, { x: 2, y: 3 });
    click(e, { x: 5, y: 3 });
    escape();
    expect(e.tool).toBe('select');
    expect(e.authoringWater).toBe(false);
    expect(e.doc).toBe(before);
  });
});
