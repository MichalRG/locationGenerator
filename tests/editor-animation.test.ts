import '@angular/compiler';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EditorComponent } from '../src/app/editor';
import { blankLocation, encodeLocation, LocationDocument, storageKey } from '../src/app/location';

vi.mock('../src/app/prop-sprites', () => ({}));
vi.mock('@angular/core', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@angular/core')>()),
  Component: () => () => {},
  HostListener: () => () => {},
  ViewChild: () => () => {},
  inject: () => ({ markForCheck: vi.fn(), onDestroy: vi.fn() }),
}));
type Settings = { enabled: boolean; water: boolean; lights: boolean };
type AnimationEditor = EditorComponent & {
  notifications: ReturnType<typeof vi.fn>;
  animation: Settings;
  showAnimationPanel: boolean;
  setAnimationSetting(key: keyof Settings, value: boolean): void;
  toggleAnimationPanel(): void;
};
const defaults = { enabled: true, water: false, lights: true };
function editor() {
  const instance = new EditorComponent() as AnimationEditor;
  const notifications = vi.fn();
  Object.assign(instance, { notify: notifications, notifications });
  return instance;
}
function fileInput(doc: unknown): HTMLInputElement {
  const text = JSON.stringify(doc);
  return {
    value: 'project.json',
    files: [{ size: text.length, text: async () => text }],
  } as unknown as HTMLInputElement;
}

describe('animation settings in the editor document lifecycle', () => {
  let stored: Map<string, string>;
  let setItem: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    stored = new Map([[storageKey, encodeLocation(blankLocation(8, 8))]]);
    setItem = vi.fn((key: string, value: string) => {
      stored.set(key, value);
    });
    vi.stubGlobal('localStorage', { getItem: (key: string) => stored.get(key) ?? null, setItem });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('creates one saved undo step per effective change and preserves child choices through master toggles', () => {
    const e = editor();
    expect(e.animation).toEqual(defaults);
    e.setAnimationSetting('water', false);
    expect(e.history.canUndo).toBe(false);
    expect(setItem).not.toHaveBeenCalled();
    e.setAnimationSetting('water', true);
    expect(e.animation).toEqual({ ...defaults, water: true });
    expect(setItem).toHaveBeenCalledTimes(1);
    e.setAnimationSetting('water', true);
    expect(setItem).toHaveBeenCalledTimes(1);
    e.undo();
    expect(e.animation).toEqual(defaults);
    expect(e.history.canUndo).toBe(false);
    e.redo();
    expect(e.animation.water).toBe(true);
    e.setAnimationSetting('enabled', false);
    expect(e.animation).toEqual({ enabled: false, water: true, lights: true });
    e.setAnimationSetting('lights', false);
    e.setAnimationSetting('enabled', true);
    expect(e.animation).toEqual({ enabled: true, water: true, lights: false });
    e.undo();
    expect(e.animation.enabled).toBe(false);
    e.redo();
    expect(e.animation.enabled).toBe(true);
    expect(JSON.parse(stored.get(storageKey)!).animation).toEqual(e.animation);
  });

  it('restores settings after successful autosave reload and project download', async () => {
    const e = editor();
    e.setAnimationSetting('water', true);
    e.setAnimationSetting('lights', false);
    expect(e.saved).toBe(true);
    expect(editor().animation).toEqual(e.animation);
    let downloaded: Blob | undefined;
    Object.assign(e, {
      download: (blob: Blob) => {
        downloaded = blob;
      },
    });
    e.saveProject();
    expect(downloaded).toBeInstanceOf(Blob);
    const target = editor();
    await target.openProject(fileInput(JSON.parse(await downloaded!.text())));
    expect(target.animation).toEqual(e.animation);
  });

  it('retains the in-memory animation change and unsaved status when storage fails', () => {
    const e = editor();
    setItem.mockImplementation(() => {
      throw new Error('quota');
    });
    e.setAnimationSetting('water', true);
    expect(e.animation).toEqual({ ...defaults, water: true });
    expect(e.saved).toBe(false);
    expect(e.history.canUndo).toBe(true);
  });

  it('opens each map with its own settings or defaults and preserves the map on invalid Open', async () => {
    const e = editor();
    await e.openProject(
      fileInput({
        ...blankLocation(8, 8),
        animation: { enabled: false, water: true, lights: false },
      }),
    );
    expect(e.animation).toEqual({ enabled: false, water: true, lights: false });
    await e.openProject(fileInput(blankLocation(8, 8)));
    expect(e.animation).toEqual(defaults);
    const current: LocationDocument = e.doc;
    const saves = setItem.mock.calls.length;
    await e.openProject(fileInput({ ...blankLocation(8, 8), animation: { water: 'yes' } }));
    expect(e.doc).toBe(current);
    expect(e.animation).toEqual(defaults);
    expect(setItem).toHaveBeenCalledTimes(saves);
    expect(e.notifications).toHaveBeenLastCalledWith(
      expect.stringContaining('valid version 1 location project'),
    );
  });

  it('opens and closes the initially closed panel without changing history or persistence', () => {
    const e = editor();
    expect(e.showAnimationPanel).toBe(false);
    e.setAnimationSetting('water', true);
    const doc = e.doc;
    const saves = setItem.mock.calls.length;
    const saved = e.saved;
    e.toggleAnimationPanel();
    expect(e.showAnimationPanel).toBe(true);
    e.toggleAnimationPanel();
    expect(e.showAnimationPanel).toBe(false);
    expect(e.doc).toBe(doc);
    expect(e.animation).toEqual({ ...defaults, water: true });
    expect(e.saved).toBe(saved);
    expect(setItem).toHaveBeenCalledTimes(saves);
    e.undo();
    expect(e.animation).toEqual(defaults);
    expect(e.history.canUndo).toBe(false);
  });
});
