import { describe, expect, it } from 'vitest';
import { cityWallGeometry } from '../src/app/city-wall-geometry';
import { floorRegions, wallInteriorSide } from '../src/app/floors';
import { lightBlockers, lightOutline, lightSource } from '../src/app/lighting';
import {
  blankLocation,
  decodeLocation,
  doorOnWall,
  encodeLocation,
  MapWindow,
  mountedPropPose,
  shutterLeaves,
  WallMount,
  Wall,
  windowOnWall,
} from '../src/app/location';
import { exteriorLights } from '../src/app/shadow-art';
import { canPlaceProp } from '../src/app/placement';
import { hitsWindow } from '../src/app/wall-art';
import { wallJoin } from '../src/app/wall-geometry';

const north: Wall = { id: 'north', start: { x: 2, y: 3 }, end: { x: 9, y: 3 } };
const east: Wall = { id: 'east', start: north.end, end: { x: 9, y: 8 } };
const south: Wall = { id: 'south', start: east.end, end: { x: 2, y: 8 } };
const west: Wall = { id: 'west', start: south.end, end: north.start };
const roomWalls = [north, east, south, west];

describe('walls and windows', () => {
  it('keeps city wall parapets on the exterior of straight, angled, and T joins', () => {
    const city = { ...north, type: 'city' as const, thickness: 2 };
    const join = { x: 5, y: 3 };
    const split = cityWallGeometry([
      { ...city, end: join },
      { ...city, id: 'extension', start: join },
    ]).contours;
    expect(split).toHaveLength(1);
    expect(split[0].closed).toBe(true);
    expect(
      split[0].points.every(
        ({ x, y }) => Math.abs(x - join.x) > 0.01 || Math.abs(y - join.y) > 0.99,
      ),
    ).toBe(true);

    const angled = cityWallGeometry([
      city,
      { ...city, id: 'diagonal', start: city.end, end: { x: 11, y: 6 }, thickness: 2.4 },
      { ...city, id: 'branch', start: join, end: { x: 5, y: 7 }, thickness: 1.8 },
    ]).contours;
    expect(angled).toHaveLength(1);
    expect(angled[0].closed).toBe(true);
    const enclosure = cityWallGeometry(
      roomWalls.map((wall) => ({ ...wall, type: 'city', thickness: 2 })),
    ).contours;
    expect(enclosure).toHaveLength(2);
    expect(enclosure.every(({ closed }) => closed)).toBe(true);
  });

  it('joins a freehand endpoint to a wall corner or segment', () => {
    expect(wallJoin(roomWalls, { x: 2.14, y: 3.06 }, 0.35)).toEqual({ x: 2, y: 3 });
    expect(wallJoin(roomWalls, { x: 5.41, y: 3.12 }, 0.35)).toEqual({ x: 5.41, y: 3 });
    expect(wallJoin(roomWalls, { x: 5.41, y: 3.7 }, 0.35)).toBeUndefined();
  });

  it('keeps doors and windows from overlapping and excludes the window being moved', () => {
    const doc = blankLocation(12, 12);
    doc.walls = [north];
    const center = { x: 5.5, y: 3 };
    const placement = windowOnWall(doc, center, true)!;
    doc.windows = [{ id: 'window', ...placement }];
    expect(doorOnWall(doc, center, true)).toBeUndefined();
    expect(windowOnWall(doc, center, true, 'window')).toEqual(placement);

    doc.windows = [];
    doc.doors = [{ id: 'door', ...placement }];
    expect(windowOnWall(doc, center, true)).toBeUndefined();
    expect(windowOnWall(doc, { x: 7.5, y: 3 }, true)?.wallId).toBe('north');
  });

  it('reopens styled walls, windows, attached torches, and the shadow setting', () => {
    const doc = blankLocation(12, 12);
    const wall = { ...north, material: 'brick' as const, thickness: 0.43 };
    const mount: WallMount = { wallId: 'north', position: 0.7, side: 1 };
    doc.walls = [wall];
    doc.windows = [{ id: 'window', wallId: 'north', position: 0.5 }];
    doc.props = [{ id: 'torch', kind: 'wall-torch', ...mountedPropPose(wall, mount, 1), mount }];
    doc.shadows = true;
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    expect(() =>
      decodeLocation(
        JSON.stringify({ ...doc, windows: [{ wallId: 'missing', id: 'w', position: 0.5 }] }),
      ),
    ).toThrow();
    expect(() =>
      decodeLocation(JSON.stringify({ ...doc, walls: [{ ...wall, thickness: 1 }] })),
    ).toThrow();
  });

  it('reopens wooden, iron, and older doors while retaining their size and swing', () => {
    const doc = blankLocation(12, 12);
    doc.walls = [north];
    doc.doors = [
      { id: 'legacy', wallId: 'north', position: 0.2 },
      { id: 'wooden', wallId: 'north', position: 0.45, material: 'wood' },
      { id: 'iron', wallId: 'north', position: 0.75, material: 'iron', double: true, rotation: 90 },
    ];
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);

    expect(() =>
      decodeLocation(JSON.stringify({ ...doc, doors: [{ ...doc.doors[2], material: 'brick' }] })),
    ).toThrow();
  });

  it('round-trips broad city walls and treats their enclosure as outdoors', () => {
    const doc = blankLocation(12, 12);
    doc.walls = roomWalls.map((wall) => ({ ...wall, type: 'city', thickness: 4.25, moss: true }));
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    expect(floorRegions(doc.walls)).toEqual([]);
    expect(doorOnWall(doc, { x: 5.5, y: 3 }, true)).toBeUndefined();
    expect(windowOnWall(doc, { x: 5.5, y: 3 }, true)).toBeUndefined();
    expect(() =>
      decodeLocation(encodeLocation({ ...doc, walls: [{ ...doc.walls[0], thickness: 6.1 }] })),
    ).toThrow();
    expect(() =>
      decodeLocation(encodeLocation({ ...doc, walls: [{ ...north, moss: true }] })),
    ).toThrow();
  });

  it('swings wooden shutters to either side of the room and keeps the selected state', () => {
    const doc = blankLocation(12, 12);
    doc.walls = roomWalls;
    const rooms = floorRegions(roomWalls);
    const reversed = { ...north, start: north.end, end: north.start };
    expect(wallInteriorSide(rooms, north, 0.5)).toBe(1);
    expect(wallInteriorSide(rooms, reversed, 0.5)).toBe(-1);
    const window: MapWindow = {
      id: 'shutter',
      wallId: 'north',
      position: 0.5,
      material: 'wood',
      shutter: 'inward',
      interiorSide: 1,
    };
    expect(shutterLeaves(window, north)[0].tip.y).toBeGreaterThan(0);
    expect(shutterLeaves({ ...window, shutter: 'outward' }, north)[0].tip.y).toBeLessThan(0);
    expect(hitsWindow({ x: 5.14, y: 3.38 }, window, north)).toBe(true);
    expect(hitsWindow({ x: 5.14, y: 3.38 }, { ...window, shutter: 'closed' }, north)).toBe(false);
    doc.windows = [window];
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    expect(() =>
      decodeLocation(
        JSON.stringify({
          ...doc,
          windows: [{ ...window, material: 'glass' }],
        }),
      ),
    ).toThrow();
  });

  it('counts an open shutter against sticky placement only on its swing side', () => {
    const doc = blankLocation(12, 12);
    doc.walls = roomWalls;
    const window: MapWindow = {
      id: 'window',
      wallId: 'north',
      position: 0.5,
      material: 'wood',
      shutter: 'inward',
      interiorSide: 1,
    };
    const barrel = { id: 'barrel', kind: 'barrel' as const, rotation: 0, x: 5.14, y: 3.62 };
    doc.windows = [window];
    expect(canPlaceProp(doc, barrel)).toBe(false);
    doc.windows = [{ ...window, shutter: 'outward' }];
    expect(canPlaceProp(doc, barrel)).toBe(true);
  });
});

describe('enclosed room lighting', () => {
  it('only admits exterior ambient light through windows and open doors', () => {
    const doc = blankLocation(12, 12);
    doc.walls = [...roomWalls, { id: 'partition', start: { x: 5, y: 3 }, end: { x: 5, y: 8 } }];
    const rooms = floorRegions(doc.walls);
    expect(rooms).toHaveLength(2);
    expect(exteriorLights(doc, rooms)).toEqual([]);

    doc.windows = [{ id: 'window', wallId: 'partition', position: 0.5 }];
    doc.doors = [{ id: 'door', wallId: 'north', position: 0.75 }];
    expect(exteriorLights(doc, rooms)).toEqual([]);
    doc.windows.push({ id: 'outside', wallId: 'west', position: 0.5 });
    const daylight = exteriorLights(doc, rooms);
    expect(daylight).toHaveLength(1);
    expect(daylight[0].center).toEqual({ x: 2, y: 5.5 });
    doc.timeOfDay = 'night';
    expect(exteriorLights(doc, rooms)[0].strength).toBeLessThan(daylight[0].strength);
    doc.doors[0].rotation = 90;
    expect(exteriorLights(doc, rooms)).toHaveLength(2);
  });

  it('allows firelight rays to reach the other side of a wall through a window', () => {
    const doc = blankLocation(12, 12);
    doc.walls = [north];
    const light = lightSource({ id: 'pit', kind: 'fire-pit', x: 5.5, y: 4, rotation: 0 })!;
    const up = () =>
      lightOutline(light, lightBlockers(doc)).find(
        ({ x, y }) => Math.abs(x - 5.5) < 0.000001 && y < 4,
      );
    expect(up()?.y).toBeCloseTo(3);
    doc.windows = [{ id: 'window', wallId: 'north', position: 0.5 }];
    expect(up()?.y).toBeCloseTo(4 - light.radius);

    doc.windows[0] = { ...doc.windows[0], material: 'wood', shutter: 'closed' };
    expect(up()?.y).toBeCloseTo(3);
    doc.windows[0] = { ...doc.windows[0], shutter: 'outward' };
    expect(up()?.y).toBeCloseTo(4 - light.radius);
  });
});
