import { describe, expect, it } from 'vitest';
import { hitsProp } from '../src/app/art';
import {
  blankLocation,
  decodeLocation,
  encodeLocation,
  mountedPropPose,
  Prop,
  propScaleAxes,
  rectangularPropSize,
  Wall,
  WallMount,
} from '../src/app/location';
import { resizedPropPlacement } from '../src/app/placement';
import { resizeCursor, resizeFrame, resizeHandleAt, resizeProp } from '../src/app/prop-resize';
import { selectionBox, selectionsInBox } from '../src/app/selection';

describe('prop resizing', () => {
  it('resizes along a rotated local axis and anchors the opposite side', () => {
    const prop: Prop = { id: 'table', kind: 'table', rotation: 90, x: 5, y: 5, scale: 1.25 };
    const { width } = rectangularPropSize(prop.kind)!;
    const frame = resizeFrame(prop, 60);
    const start = { x: prop.x, y: prop.y + frame.x };
    const handle = resizeHandleAt(prop, start, 60)!;
    expect(handle).toEqual({ x: 1, y: 0 });
    expect(resizeCursor(prop, handle)).toBe('ns-resize');
    const next = resizeProp(prop, handle, start, { x: start.x + 0.3, y: start.y + width });
    expect(propScaleAxes(next).x).toBeCloseTo(2.25);
    expect(propScaleAxes(next).y).toBe(1.25);
    expect(next.y - (width * propScaleAxes(next).x) / 2).toBeCloseTo(prop.y - (width * 1.25) / 2);
    expect(hitsProp({ x: 5, y: 5 + width }, next)).toBe(true);
    expect(hitsProp({ x: 5, y: 5 + width }, prop)).toBe(false);
    const doc = blankLocation(12, 12);
    doc.props = [next];
    expect(selectionsInBox(doc, selectionBox({ x: 3, y: 3 }, { x: 7, y: 6 }))).toEqual([]);
  });

  it('can change both axes independently with a corner', () => {
    const prop: Prop = { id: 'table', kind: 'table', rotation: 0, x: 5, y: 5 };
    const { width, height } = rectangularPropSize(prop.kind)!;
    const frame = resizeFrame(prop, 40);
    const start = { x: prop.x - frame.x, y: prop.y + frame.y };
    const handle = resizeHandleAt(prop, start, 40)!;
    expect(handle).toEqual({ x: -1, y: 1 });
    const next = resizeProp(prop, handle, start, { x: start.x - width, y: start.y - height / 2 });
    expect(propScaleAxes(next).x).toBeCloseTo(2);
    expect(propScaleAxes(next).y).toBeCloseTo(0.5);
  });

  it('keeps an enlarged wall fixture attached and round-trips both axes through saves', () => {
    const doc = blankLocation(12, 12);
    const wall: Wall = { id: 'wall', start: { x: 2, y: 5 }, end: { x: 10, y: 5 } };
    const mount: WallMount = { wallId: wall.id, position: 0.5, side: 1 };
    doc.walls = [wall];
    const prop: Prop = {
      id: 'lamp',
      kind: 'wall-lantern',
      ...mountedPropPose(wall, mount, 1, 'wall-lantern'),
      mount,
    };
    const next = resizedPropPlacement(doc, { ...prop, scaleX: 1.3, scaleY: 1.8 }, false)!;
    expect(next.mount).toEqual(mount);
    expect(next.y).toBeGreaterThan(prop.y);
    doc.props = [next];
    expect(decodeLocation(encodeLocation(doc)).props).toEqual([next]);
  });
});
