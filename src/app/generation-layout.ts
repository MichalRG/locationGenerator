import { lightSettings } from './lighting';
import {
  FloorMaterial,
  LocationDocument,
  Point,
  Prop,
  PropKind,
  Room,
  Terrain,
  Wall,
  WallMaterial,
} from './location';
import { canPlaceProp, isStickyStorage, stickyStoragePlacement } from './placement';

export type Random = () => number;

export function seededRandom(seed: string): Random {
  let state = 2166136261;
  for (let i = 0; i < seed.length; i++) state = Math.imul(state ^ seed.charCodeAt(i), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let hash = Math.imul(state ^ (state >>> 15), state | 1);
    hash ^= hash + Math.imul(hash ^ (hash >>> 7), hash | 61);
    return ((hash ^ (hash >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Lot extends Point {
  width: number;
  height: number;
}

export function overlaps(a: Lot, b: Lot, margin = 0): boolean {
  return (
    a.x < b.x + b.width + margin &&
    a.x + a.width + margin > b.x &&
    a.y < b.y + b.height + margin &&
    a.y + a.height + margin > b.y
  );
}

export function integer(random: Random, lo: number, hi: number): number {
  return lo + Math.floor(random() * (hi - lo + 1));
}

export function pick<T>(random: Random, values: readonly T[]): T {
  return values[integer(random, 0, values.length - 1)];
}

export function fillLot(doc: LocationDocument, lot: Lot, material: Terrain): void {
  for (let y = lot.y; y < lot.y + lot.height; y++) {
    doc.terrain.fill(material, y * doc.width + lot.x, y * doc.width + lot.x + lot.width);
  }
}

export interface Crossroads {
  lots: [Lot, Lot, Lot, Lot];
  x: number;
  y: number;
  street: number;
}

export function crossroads(
  doc: LocationDocument,
  material: Terrain,
  margin: number,
  street: number,
): Crossroads {
  const layout = crossroadLots(doc, margin, street);
  const { x, y } = layout;
  fillLot(doc, { x: 0, y, width: doc.width, height: street }, material);
  fillLot(doc, { x, y: 0, width: street, height: doc.height }, material);
  return layout;
}

export function crossroadLots(
  doc: Pick<LocationDocument, 'width' | 'height'>,
  margin: number,
  street: number,
): Crossroads {
  const x = Math.floor((doc.width - street) / 2);
  const y = Math.floor((doc.height - street) / 2);
  const west = { x: margin, width: x - margin };
  const east = { x: x + street, width: doc.width - margin - x - street };
  const north = { y: margin, height: y - margin };
  const south = { y: y + street, height: doc.height - margin - y - street };
  return {
    x,
    y,
    street,
    lots: [
      { ...west, ...north },
      { ...east, ...north },
      { ...west, ...south },
      { ...east, ...south },
    ],
  };
}

export function lotCenter(lot: Lot): Point {
  return { x: lot.x + lot.width / 2, y: lot.y + lot.height / 2 };
}

export function addProp(
  doc: LocationDocument,
  kind: PropKind,
  point: Point,
  details: Partial<Omit<Prop, 'id' | 'kind' | 'x' | 'y'>> = {},
): Prop {
  const prop = { id: 'prop-' + doc.props.length, kind, ...point, rotation: 0, ...details };
  doc.props.push(prop);
  return prop;
}

export function tryProp(
  doc: LocationDocument,
  kind: PropKind,
  point: Point,
  details: Partial<Omit<Prop, 'id' | 'kind' | 'x' | 'y'>> = {},
): boolean {
  const draft = {
    id: 'prop-' + doc.props.length,
    kind,
    ...point,
    rotation: 0,
    ...details,
  };
  const prop = isStickyStorage(kind)
    ? stickyStoragePlacement(doc, draft, point)
    : canPlaceProp(doc, draft)
      ? draft
      : undefined;
  if (!prop) return false;
  doc.props.push(prop);
  return true;
}

export function addLantern(doc: LocationDocument, point: Point, radius = 175): boolean {
  return tryProp(doc, 'square-lantern', point, {
    scale: 1.15,
    light: { ...lightSettings({ kind: 'square-lantern' }), radius, intensity: 0.77 },
  });
}

export function addWall(
  doc: LocationDocument,
  start: Point,
  end: Point,
  details: Pick<Wall, 'material' | 'type' | 'thickness'>,
): Wall {
  const wall = { id: 'wall-' + doc.walls.length, start, end, ...details };
  doc.walls.push(wall);
  return wall;
}

interface BuildingStyle {
  front: 'north' | 'south' | 'east' | 'west';
  material: WallMaterial;
  floor: FloorMaterial;
  doubleDoor?: boolean;
}

export function addBuilding(doc: LocationDocument, lot: Lot, style: BuildingStyle): Room {
  const { x, y, width, height } = lot;
  const northWest = { x, y };
  const northEast = { x: x + width, y };
  const southWest = { x, y: y + height };
  const southEast = { x: x + width, y: y + height };
  const walls = { material: style.material };
  const north = addWall(doc, northWest, northEast, walls);
  const east = addWall(doc, northEast, southEast, walls);
  const south = addWall(doc, southWest, southEast, walls);
  const west = addWall(doc, northWest, southWest, walls);
  const sides = { north, south, east, west };
  const opposites = { north: 'south', south: 'north', east: 'west', west: 'east' } as const;
  const front = sides[style.front];
  const rear = sides[opposites[style.front]];
  const frontage = front === east || front === west ? height : width;
  const room = { ...lot, id: 'room-' + doc.rooms.length };
  const door = {
    id: 'door-' + doc.doors.length,
    wallId: front.id,
    position: (Math.floor(frontage / 2) + 0.5) / frontage,
  };
  doc.doors.push(
    style.doubleDoor && frontage >= 3 ? { ...door, double: true, position: 0.5 } : door,
  );
  (doc.windows ??= []).push({
    id: 'window-' + doc.windows.length,
    wallId: rear.id,
    position: 0.5,
    ...(style.material === 'wood' && { material: 'wood' as const }),
  });
  doc.rooms.push(room);
  fillLot(doc, lot, style.floor);
  return room;
}

export function furnishBuilding(doc: LocationDocument, room: Lot, front: 'north' | 'south'): void {
  const inset = room.height < 3 ? 0.79 : 1;
  const farY = front === 'north' ? room.y + room.height - inset : room.y + inset;
  tryProp(doc, 'bed', { x: room.x + 0.75, y: farY }, { scale: room.height < 3 ? 0.75 : 1 });
  if (room.width < 3 || room.height < 3) return;
  const center = lotCenter(room);
  tryProp(doc, 'table', center);
  tryProp(doc, 'candle', center);
  tryProp(doc, 'cupboard', { x: room.x + room.width - 0.75, y: farY });
}
