import { FloorRegion, isBuildingWall, Point, Room, Wall, wallAngle, wallPoint } from './location';

const epsilon = 0.000001;

function delta(a: Point, b: Point): Point {
  return { x: a.x - b.x, y: a.y - b.y };
}

function cross(a: Point, b: Point): number {
  return a.x * b.y - a.y * b.x;
}

function projection(point: Point, axis: Point): number {
  return (point.x * axis.x + point.y * axis.y) / (axis.x ** 2 + axis.y ** 2);
}

function contains(ring: Point[], point: Point): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i];
    const b = ring[j];
    if (
      a.y > point.y !== b.y > point.y &&
      point.x < a.x + ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y)
    )
      inside = !inside;
  }
  return inside;
}

export function hitsFloor(region: FloorRegion, point: Point): boolean {
  return contains(region.outline, point) && !region.holes.some((ring) => contains(ring, point));
}

export function hitsRoom(room: Room, point: Point): boolean {
  if (room.outline) return contains(room.outline, point);
  return (
    point.x >= room.x &&
    point.x < room.x + room.width &&
    point.y >= room.y &&
    point.y < room.y + room.height
  );
}

export function wallInteriorSide(
  rooms: FloorRegion[],
  wall: Wall,
  position: number,
): 1 | -1 | undefined {
  const center = wallPoint(wall, position);
  const angle = wallAngle(wall);
  const dx = -Math.sin(angle) * 0.075;
  const dy = Math.cos(angle) * 0.075;
  const inside = (side: number) =>
    rooms.some((room) => hitsFloor(room, { x: center.x + side * dx, y: center.y + side * dy }));
  const positive = inside(1);
  if (positive !== inside(-1)) return positive ? 1 : -1;
  return undefined;
}

export function sameFloor(a: FloorRegion, b: FloorRegion): boolean {
  return JSON.stringify([a.outline, a.holes]) === JSON.stringify([b.outline, b.holes]);
}

interface Segment {
  wall: Wall;
  direction: Point;
  cuts: number[];
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function splitAtIntersections(a: Segment, b: Segment): void {
  if (a.bottom < b.top - epsilon || b.bottom < a.top - epsilon) return;
  const offset = delta(b.wall.start, a.wall.start);
  const divisor = cross(a.direction, b.direction);
  const inRange = (value: number) => value >= -epsilon && value <= 1 + epsilon;
  if (Math.abs(divisor) > epsilon) {
    const t = cross(offset, b.direction) / divisor;
    const u = cross(offset, a.direction) / divisor;
    if (inRange(t) && inRange(u)) {
      a.cuts.push(t);
      b.cuts.push(u);
    }
    return;
  }
  if (Math.abs(cross(offset, a.direction)) > epsilon) return;
  // Overlapping collinear walls must share the same graph edges.
  for (const point of [b.wall.start, b.wall.end]) {
    const t = projection(delta(point, a.wall.start), a.direction);
    if (inRange(t)) a.cuts.push(t);
  }
  for (const point of [a.wall.start, a.wall.end]) {
    const u = projection(delta(point, b.wall.start), b.direction);
    if (inRange(u)) b.cuts.push(u);
  }
}

interface Vertex {
  id: number;
  point: Point;
  neighbors: Set<Vertex>;
}

interface Face {
  area: number;
  ring: Point[];
}

function findFaces(walls: Wall[]): Face[] {
  const segments: Segment[] = walls
    .map((wall) => ({
      wall,
      direction: delta(wall.end, wall.start),
      cuts: [0, 1],
      left: Math.min(wall.start.x, wall.end.x),
      right: Math.max(wall.start.x, wall.end.x),
      top: Math.min(wall.start.y, wall.end.y),
      bottom: Math.max(wall.start.y, wall.end.y),
    }))
    .filter((segment) => Math.hypot(segment.direction.x, segment.direction.y) > epsilon);
  segments.sort((a, b) => a.left - b.left);
  for (const [i, a] of segments.entries()) {
    for (let j = i + 1; j < segments.length && segments[j].left <= a.right + epsilon; j++) {
      splitAtIntersections(a, segments[j]);
    }
  }

  const vertices = new Map<string, Vertex>();
  function vertexAt(point: Point): Vertex {
    const x = Math.round(point.x / epsilon);
    const y = Math.round(point.y / epsilon);
    const key = x + ',' + y;
    const existing = vertices.get(key);
    if (existing) return existing;
    const vertex = {
      id: vertices.size,
      point: { x: x * epsilon, y: y * epsilon },
      neighbors: new Set<Vertex>(),
    };
    vertices.set(key, vertex);
    return vertex;
  }

  for (const { wall, cuts } of segments) {
    let previous = vertexAt(wall.start);
    for (const value of cuts.sort((a, b) => a - b)) {
      const current = vertexAt(wallPoint(wall, Math.max(0, Math.min(1, value))));
      if (current === previous) continue;
      previous.neighbors.add(current);
      current.neighbors.add(previous);
      previous = current;
    }
  }
  const neighbors = [...vertices.values()].map(({ point, neighbors }) =>
    [...neighbors].sort(
      (a, b) =>
        Math.atan2(a.point.y - point.y, a.point.x - point.x) -
        Math.atan2(b.point.y - point.y, b.point.x - point.x),
    ),
  );

  const visited = new Set<string>();
  const faces: Face[] = [];
  for (const start of vertices.values()) {
    for (const next of start.neighbors) {
      let a = start;
      let b = next;
      let edge = a.id + ',' + b.id;
      let area = 0;
      const path: Vertex[] = [];
      while (!visited.has(edge)) {
        visited.add(edge);
        path.push(a);
        area += cross(a.point, b.point) / 2;
        const options = neighbors[b.id];
        const back = options.indexOf(a);
        a = b;
        // Taking the previous edge around each junction traces the face on one side.
        b = options[(back + options.length - 1) % options.length];
        edge = a.id + ',' + b.id;
      }
      if (Math.abs(area) <= epsilon) continue;
      // Use a stable starting vertex so repainting the same shape replaces its material.
      const first = path.reduce((best, point, index) => {
        const previous = path[best].point;
        return point.point.x < previous.x ||
          (point.point.x === previous.x && point.point.y < previous.y)
          ? index
          : best;
      }, 0);
      faces.push({
        area,
        ring: [...path.slice(first), ...path.slice(0, first)].map((vertex) => vertex.point),
      });
    }
  }
  return faces;
}

export function floorRegions(walls: Wall[]): FloorRegion[] {
  const faces = findFaces(walls.filter(isBuildingWall));
  const interiors = faces.filter((face) => face.area > 0).sort((a, b) => a.area - b.area);
  const exteriors = faces.filter((face) => face.area < 0).sort((a, b) => a.area - b.area);
  return interiors.map(({ area, ring }) => {
    const holes: Point[][] = [];
    for (const exterior of exteriors) {
      if (
        -exterior.area < area - epsilon &&
        contains(ring, exterior.ring[0]) &&
        !holes.some((hole) => contains(hole, exterior.ring[0]))
      )
        holes.push(exterior.ring);
    }
    return { outline: ring, holes };
  });
}
