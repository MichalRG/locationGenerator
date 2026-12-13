import { describe, expect, it } from 'vitest';
import { generateLocation } from '../src/app/generate';
import {
  angleSnappedEnd,
  basketKinds,
  blankLocation,
  boatKinds,
  boulderKinds,
  bridgeKinds,
  bushKinds,
  cartKinds,
  decodeLocation,
  doorOnWall,
  encodeLocation,
  furnitureKinds,
  floorMaterials,
  isFloorMaterial,
  LocationHistory,
  stairKinds,
  stoneTrackKinds,
  treeKinds,
} from '../src/app/location';
import { paintWaterStroke } from '../src/app/water-art';

describe('projects', () => {
  it('saves snow painted on maps without a winter season', () => {
    const doc = blankLocation(8, 8);
    doc.terrain[12] = 'snow';
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    expect(isFloorMaterial('snow')).toBe(false);
  });
  it('saves both stone track conditions as distinct terrain materials', () => {
    const doc = blankLocation(8, 8);
    doc.terrain.splice(0, 3, ...stoneTrackKinds, 'flagstone');
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    expect(stoneTrackKinds.every((kind) => !isFloorMaterial(kind))).toBe(true);
  });

  it('round-trips both lighting modes and accepts legacy maps without a setting', () => {
    const map = blankLocation();
    expect(decodeLocation(encodeLocation(map))).toEqual(map);
    for (const timeOfDay of ['day', 'night'] as const) {
      const styled = { ...map, timeOfDay };
      expect(decodeLocation(encodeLocation(styled))).toEqual(styled);
    }
    expect(() => decodeLocation(JSON.stringify({ ...map, timeOfDay: 'dusk' }))).toThrow(
      'valid version 1 location project',
    );
  });

  it('round-trips an edited dungeon with all layers and its seed', () => {
    const dungeon = generateLocation('dungeon', 34, 24, 'stonevault');
    dungeon.name = 'The ruined vault';
    dungeon.cellSize = 60;
    dungeon.layers.reverse();
    dungeon.props.push({ id: 'my-prop', kind: 'oak', x: 10.5, y: 10.5, rotation: 90 });
    expect(decodeLocation(encodeLocation(dungeon))).toEqual(dungeon);
  });

  it('round-trips every furniture kind with a fractional prop rotation', () => {
    const doc = blankLocation(8, 8);
    doc.props = furnitureKinds.map((kind, index) => ({
      id: kind,
      kind,
      x: 2 + (index % 4),
      y: 2 + Math.floor(index / 4) * 2,
      rotation: 17.5,
    }));
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });

  it('round-trips each cart and boulder variant', () => {
    const doc = blankLocation(8, 8);
    doc.props = [...cartKinds, ...boulderKinds].map((kind, index) => ({
      id: kind,
      kind,
      x: 2 + (index % 4),
      y: 2 + Math.floor(index / 4) * 2,
      rotation: 30,
    }));
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });

  it('round-trips scenery and a diagonal water stroke without changing the ground', () => {
    const doc = blankLocation(12, 12);
    doc.props = [...treeKinds, ...bushKinds, ...bridgeKinds].map((kind) => ({
      id: kind,
      kind,
      x: 5.5,
      y: 5.5,
      rotation: 30,
    }));
    doc.terrain[0] = 'water';
    const start = { x: 1.5, y: 2.5 };
    const end = { x: 8.5, y: 9.5 };
    doc.water = paintWaterStroke(doc, start, end, 0.5);
    expect(doc.water?.[6 * 12 + 5]).toBeGreaterThan(0);
    expect(doc.water?.[6 * 12 + 5]).toBeLessThan(65535);
    expect(doc.water?.[1 * 12 + 9]).toBe(0);
    expect(doc.terrain.filter((tile) => tile === 'water')).toHaveLength(1);
    expect(paintWaterStroke(doc, start, end, 0.5)).toBeUndefined();
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    expect(() => decodeLocation(encodeLocation({ ...doc, water: [65536] }))).toThrow();
  });

  it('reopens the new props and moss on both kinds of flooring', () => {
    const doc = blankLocation(12, 12);
    doc.props = ([...basketKinds, ...boatKinds, ...stairKinds, 'jug'] as const).map((kind) => ({
      id: kind,
      kind,
      x: 5.5,
      y: 5.5,
      rotation: 30,
    }));
    doc.terrainMoss = doc.terrain.map(() => false);
    for (const [index, material] of floorMaterials.entries()) {
      doc.terrain[index] = material;
      doc.terrainMoss[index] = true;
    }
    doc.floors = floorMaterials.map((material) => ({
      id: material,
      material,
      moss: true,
      outline: [
        { x: 1, y: 1 },
        { x: 5, y: 1 },
        { x: 5, y: 5 },
      ],
      holes: [],
    }));
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    doc.terrainMoss[5] = true;
    expect(() => decodeLocation(encodeLocation(doc))).toThrow();
  });

  it('round-trips prop scale and cushion color and rejects invalid appearance values', () => {
    const doc = blankLocation(8, 8);
    const chair = {
      id: 'chair',
      kind: 'chair' as const,
      x: 4,
      y: 4,
      rotation: 12.5,
      scale: 1.65,
      cushionColor: '#a62455',
    };
    doc.props = [chair, { id: 'pit', kind: 'fire-pit', x: 5, y: 5, rotation: 90 }];
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    for (const invalid of [
      { ...chair, scale: 0 },
      { ...chair, scale: 3.1 },
      { ...chair, cushionColor: 'red' },
      { ...chair, kind: 'fireplace' },
    ]) {
      expect(() => decodeLocation(JSON.stringify({ ...doc, props: [invalid] }))).toThrow(
        'valid version 1 location project',
      );
    }
  });

  it('rejects invalid terrain, layer order, dimensions, and dangling doors', () => {
    const dungeon = generateLocation('dungeon', 34, 24, 'stonevault');
    for (const invalid of [
      { ...dungeon, width: 90000 },
      { ...dungeon, terrain: ['grass'] },
      { ...dungeon, layers: ['terrain', 'terrain', 'walls', 'doors', 'props'] },
      { ...dungeon, walls: [] },
      { ...dungeon, version: 2 },
    ])
      expect(() => decodeLocation(JSON.stringify(invalid))).toThrow(
        'valid version 1 location project',
      );
    expect(() => decodeLocation('{')).toThrow('invalid JSON');
  });

  it('moves a door between walls and refuses occupied positions', () => {
    const doc = blankLocation();
    doc.walls = [
      { id: 'a', start: { x: 1, y: 2 }, end: { x: 6, y: 2 } },
      { id: 'b', start: { x: 1, y: 4 }, end: { x: 6, y: 4 } },
    ];
    doc.doors = [{ id: 'door', wallId: 'a', position: 0.3 }];
    expect(doorOnWall(doc, { x: 2.45, y: 4.1 }, true, 'door')).toEqual({
      wallId: 'b',
      position: 0.3,
    });
    expect(doorOnWall(doc, { x: 2.45, y: 2.1 }, true)).toBeUndefined();
    expect(doorOnWall(doc, { x: 2.45, y: 2.1 }, true, 'door')).toEqual({
      wallId: 'a',
      position: 0.3,
    });
  });

  it('round-trips the floor materials and a rotated double door', () => {
    const doc = blankLocation(8, 8);
    doc.terrain.splice(0, 4, 'wood', 'stone', 'dark-stone', 'wet-dirt');
    doc.walls = [{ id: 'a', start: { x: 1, y: 1 }, end: { x: 7, y: 1 } }];
    doc.doors = [{ id: 'door', wallId: 'a', position: 0.5, double: true, rotation: 270 }];
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    expect(() =>
      decodeLocation(
        JSON.stringify({
          ...doc,
          doors: [{ ...doc.doors[0], rotation: 45 }],
        }),
      ),
    ).toThrow('valid version 1 location project');
  });

  it('reserves the full width of a double door when placing or moving it', () => {
    const doc = blankLocation(8, 8);
    doc.walls = [
      { id: 'long', start: { x: 1, y: 1 }, end: { x: 7, y: 1 } },
      { id: 'short', start: { x: 1, y: 4 }, end: { x: 2, y: 4 } },
    ];
    doc.doors = [{ id: 'paired', wallId: 'long', position: 0.5, double: true }];
    expect(doorOnWall(doc, { x: 4.5, y: 1 }, true)).toBeUndefined();
    expect(doorOnWall(doc, { x: 5.5, y: 1 }, true)).toBeDefined();
    expect(doorOnWall(doc, { x: 1.5, y: 4 }, true, 'paired', true)).toBeUndefined();
    expect(doorOnWall(doc, { x: 4.1, y: 1 }, true, 'paired', true)).toEqual({
      wallId: 'long',
      position: 0.5,
    });
  });
});

describe('wall angle snapping', () => {
  it.each([
    [5.2, 0],
    [35.7, 45],
    [44.6, 45],
    [55.2, 45],
    [89.8, 90],
    [154.1, 135],
    [184.1, 180],
    [214.9, 225],
    [274.2, 270],
    [334.3, 315],
    [359.8, 0],
  ])('snaps a bearing of %f° to %i° without changing its length', (degrees, expected) => {
    const start = { x: 4, y: 4 };
    const radians = (degrees * Math.PI) / 180;
    const point = { x: start.x + 3 * Math.cos(radians), y: start.y + 3 * Math.sin(radians) };
    const end = angleSnappedEnd(start, point, { width: 8, height: 8 });
    const bearing = (Math.atan2(end.y - start.y, end.x - start.x) * 180) / Math.PI;
    expect((bearing + 360) % 360).toBeCloseTo(expected);
    expect(Math.hypot(end.x - start.x, end.y - start.y)).toBeCloseTo(3);
  });

  it('stops at the edge without changing the angle', () => {
    const end = angleSnappedEnd({ x: 6, y: 3 }, { x: 12, y: 9 }, { width: 8, height: 8 });
    expect(end.x).toBeCloseTo(8);
    expect(end.y).toBeCloseTo(5);
  });
});

describe('edit history', () => {
  it('treats a full terrain stroke as one undo step', () => {
    const blank = blankLocation(8, 8);
    const history = new LocationHistory(blank);
    history.begin();
    const first = { ...blank, terrain: [...blank.terrain] };
    first.terrain[1] = 'dirt';
    const last = { ...first, terrain: [...first.terrain] };
    last.terrain[2] = 'dirt';
    history.update(first);
    history.update(last);
    history.finish();
    history.undo();
    expect(history.current).toBe(blank);
    expect(history.canUndo).toBe(false);
    history.redo();
    expect(history.current).toBe(last);
  });

  it('restores a canceled drag and clears redo after a new edit', () => {
    const blank = blankLocation();
    const history = new LocationHistory(blank);
    const next = { ...blank, name: 'New name' };
    history.update(next);
    history.begin();
    history.update({ ...next, width: 9 });
    history.cancel();
    expect(history.current).toBe(next);
    history.undo();
    expect(history.canRedo).toBe(true);
    history.update({ ...blank, name: 'Another name' });
    expect(history.canRedo).toBe(false);
  });
});
