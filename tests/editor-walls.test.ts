import '@angular/compiler';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EditorComponent } from '../src/app/editor';
import {
  blankLocation,
  encodeLocation,
  Point,
  storageKey,
  Wall,
  wallAngle,
  wallLength,
} from '../src/app/location';

vi.mock('../src/app/prop-sprites', () => ({}));
vi.mock('@angular/core', async (original) => ({
  ...(await original<typeof import('@angular/core')>()),
  Component: () => () => {},
  HostListener: () => () => {},
  ViewChild: () => () => {},
  inject: () => ({ markForCheck: vi.fn(), onDestroy: vi.fn() }),
}));

function setup(scale: number, walls: Wall[] = []) {
  const doc = { ...blankLocation(16, 16), cellSize: 64, walls };
  const setItem = vi.fn();
  vi.stubGlobal('localStorage', { getItem: () => encodeLocation(doc), setItem });
  const editor = new EditorComponent();
  Object.assign(editor, {
    host: {
      nativeElement: {
        focus: vi.fn(),
        getBoundingClientRect: () => ({ left: 0, top: 0 }),
        setPointerCapture: vi.fn(),
      },
    },
    surface: { at: ({ x, y }: Point) => ({ x: x / scale, y: y / scale }), draw: vi.fn(), scale },
  });
  editor.selectTool('wall');
  function pointer({ x, y }: Point, modifiers: Partial<PointerEvent>): PointerEvent {
    return {
      pointerId: 1,
      button: 0,
      clientX: x * scale,
      clientY: y * scale,
      shiftKey: false,
      ctrlKey: false,
      metaKey: false,
      preventDefault() {},
      ...modifiers,
    } as PointerEvent;
  }
  function draw(from: Point, to: Point, modifiers: Partial<PointerEvent> = {}) {
    editor.pointerDown(pointer(from, modifiers));
    editor.pointerMove(pointer(to, modifiers));
    const measurement = editor.wallMeasurement;
    editor.pointerUp(pointer(to, modifiers));
    return measurement;
  }
  return { editor, draw };
}

const start = { x: 4.12, y: 6.27 };
function endAt(length: number, degrees: number): Point {
  const radians = (degrees * Math.PI) / 180;
  return { x: start.x + length * Math.cos(radians), y: start.y + length * Math.sin(radians) };
}

describe('drawing walls with the editor', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([10, 100])('draws a %i px wall with grid snapping on', (length) => {
    const { editor, draw } = setup(12);
    expect(editor.snapping).toBe(true);
    expect(draw(start, endAt(length / editor.doc.cellSize, 21.3))).toBe(`21° · ${length} px`);
    expect(editor.doc.walls).toHaveLength(1);
    const [wall] = editor.doc.walls;
    expect(wall.start.x).toBeCloseTo(start.x, 6);
    expect(wall.start.y).toBeCloseTo(start.y, 6);
    expect(wallLength(wall) * editor.doc.cellSize).toBeCloseTo(length, 6);
    expect((wallAngle(wall) * 180) / Math.PI).toBeCloseTo(21.3, 6);
    editor.undo();
    expect(editor.doc.walls).toHaveLength(0);
  });

  it('uses 45° angles with Shift and accepts a short drag at high zoom', () => {
    const { editor, draw } = setup(200);
    expect(draw(start, endAt(10 / 200, 33.4), { shiftKey: true })).toBe('45° · 3.2 px');
    const [wall] = editor.doc.walls;
    expect(wallLength(wall) * 200).toBeCloseTo(10, 6);
    expect((wallAngle(wall) * 180) / Math.PI).toBeCloseTo(45, 6);
  });

  it('joins walls with Shift only when the joint is on a snapped angle', () => {
    const joint = { x: 5, y: 5 };
    const existing = { id: 'existing', start: joint, end: { x: 5, y: 10 } };
    const { editor, draw } = setup(30, [existing]);
    draw({ x: 3, y: 3 }, { x: 4.93, y: 4.97 }, { shiftKey: true });
    expect(editor.doc.walls[1].end).toEqual(joint);
    editor.undo();
    draw({ x: 3, y: 3.7 }, { x: 4.93, y: 4.97 }, { shiftKey: true });
    expect((wallAngle(editor.doc.walls[1]) * 180) / Math.PI).toBeCloseTo(45, 6);
    expect(editor.doc.walls[1].end).not.toEqual(joint);
  });

  it('joins existing walls, skips the join with Ctrl, and ignores a click without a drag', () => {
    const from = { x: 5.08, y: 5 };
    const to = { x: 5.1, y: 6.4 };
    const wall = { id: 'existing', start: { x: 5, y: 3 }, end: { x: 5, y: 10 } };
    const { editor, draw } = setup(30, [wall]);
    draw(from, from);
    expect(editor.doc.walls).toHaveLength(1);
    draw(from, to, { ctrlKey: true });
    expect(editor.doc.walls[1].start.x).toBeCloseTo(from.x, 6);
    expect(editor.doc.walls[1].end.x).toBeCloseTo(to.x, 6);
    editor.undo();
    draw({ x: 7, y: 6.4 }, to);
    expect(editor.doc.walls[1].end.x).toBeCloseTo(5, 6);
    expect(editor.doc.walls[1].end.y).toBeCloseTo(to.y, 6);
  });
});
