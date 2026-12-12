import { describe, expect, it } from 'vitest';
import {
  blankLocation,
  canHangWeapon,
  decodeLocation,
  doorOnWall,
  encodeLocation,
  fireplaceKinds,
  weaponKinds,
  windowOnWall,
  Prop,
  Wall,
} from '../src/app/location';
import {
  canPlaceProp,
  propPaintOrder,
  stickyPropPosition,
  wallPropOnWall,
} from '../src/app/placement';
import { removeFeatures, selectionAt } from '../src/app/selection';

describe('item placement', () => {
  it('lets loose items sit on tabletops with sticky props and keeps them above their table', () => {
    const doc = blankLocation(12, 12);
    const table: Prop = { id: 'table', kind: 'table', x: 6, y: 5, rotation: 90 };
    const sword: Prop = { id: 'sword', kind: 'sword', x: 6.21, y: 4.9, rotation: 90 };
    doc.props = [sword, table];
    expect(stickyPropPosition(doc, sword, table)).toEqual({ x: sword.x, y: sword.y });
    expect(canPlaceProp(doc, sword)).toBe(true);
    expect(canPlaceProp(doc, table)).toBe(true);
    expect(canPlaceProp(doc, { ...sword, x: 6.42 })).toBe(false);
    expect(canPlaceProp(doc, { ...sword, id: 'second' })).toBe(false);
    expect(propPaintOrder(doc.props)).toEqual([table, sword]);
    expect(selectionAt(doc, sword)).toEqual({ kind: 'props', id: sword.id });
  });

  it('reopens loose and mounted items and keeps wall openings clear', () => {
    const doc = blankLocation(24, 16);
    const wall: Wall = { id: 'wall', start: { x: 2, y: 5 }, end: { x: 22, y: 5 } };
    doc.walls = [wall];
    const hangable = weaponKinds.filter(canHangWeapon);
    const loose = hangable.map((kind, index): Prop => ({
      id: kind,
      kind,
      x: 3.5 + index * 2,
      y: 5.4,
      rotation: 38,
    }));
    doc.doors = [{ id: 'door', wallId: wall.id, position: 0.1 }];
    expect(wallPropOnWall(doc, { ...loose[0], x: 4 }, false, false)).toBeUndefined();
    doc.doors = [];
    doc.props = loose.flatMap((item) => [
      { ...item, y: 9.5 },
      wallPropOnWall(doc, { ...item, id: 'mounted-' + item.id }, false, true)!,
    ]);
    expect(doc.props.filter(({ mount }) => !!mount)).toHaveLength(hangable.length);
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    expect(doorOnWall(doc, { x: 3.5, y: 5 }, false)).toBeUndefined();
    const deleted = removeFeatures(doc, [{ kind: 'walls', id: wall.id }]);
    expect(deleted.props.every(({ mount }) => !mount)).toBe(true);
    expect(deleted.props).toHaveLength(hangable.length);
  });

  it.each(
    fireplaceKinds.flatMap((kind) => [
      { kind, first: 'chimney' },
      { kind, first: 'fireplace' },
    ]),
  )(
    'pairs a $kind with a chimney across a diagonal wall when the $first is placed first',
    ({ kind, first }) => {
      const doc = blankLocation(24, 16);
      doc.walls = [{ id: 'wall', start: { x: 4, y: 4 }, end: { x: 12, y: 12 } }];
      const fireplace: Prop = { id: 'fireplace', kind, x: 7.7, y: 8.3, rotation: 0 };
      const chimney: Prop = { id: 'chimney', kind: 'chimney', x: 8.47, y: 7.87, rotation: 0 };
      const mountedFirst = wallPropOnWall(
        doc,
        first === 'chimney' ? chimney : fireplace,
        false,
        true,
      )!;
      doc.props = [mountedFirst];
      const mountedSecond = wallPropOnWall(
        doc,
        first === 'chimney' ? fireplace : chimney,
        true,
        true,
      )!;
      expect(mountedFirst.mount?.wallId).toBe('wall');
      expect(mountedSecond.mount).toEqual({
        ...mountedFirst.mount,
        side: -mountedFirst.mount!.side,
      });
      expect([mountedFirst.rotation, mountedSecond.rotation].sort((a, b) => a - b)).toEqual([
        45, 225,
      ]);
      doc.props.push(mountedSecond);
      expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
      expect(windowOnWall(doc, { x: 8, y: 8 }, false)).toBeUndefined();
      expect(removeFeatures(doc, [{ kind: 'walls', id: 'wall' }]).props).toEqual([]);
    },
  );

  it('requires a clear wall mount for a chimney and still accepts a loose fireplace', () => {
    const doc = blankLocation(18, 12);
    doc.walls = [{ id: 'wall', start: { x: 2, y: 4 }, end: { x: 14, y: 4 } }];
    doc.windows = [{ id: 'window', wallId: 'wall', position: 0.5 }];
    const chimney: Prop = { id: 'chimney', kind: 'chimney', x: 8, y: 3.65, rotation: 0 };
    const fireplace: Prop = { id: 'fireplace', kind: 'fireplace', x: 6.24, y: 4.65, rotation: 0 };
    expect(wallPropOnWall(doc, chimney, false, false)).toBeUndefined();
    expect(wallPropOnWall(doc, { ...chimney, y: 6 }, false, false)).toBeUndefined();
    doc.props = [fireplace];
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    const paired = wallPropOnWall(doc, { ...chimney, x: 6.08 }, true, true)!;
    expect(paired.x).toBeCloseTo(fireplace.x);
    expect(() => decodeLocation(encodeLocation({ ...doc, props: [chimney] }))).toThrow();
  });
});
