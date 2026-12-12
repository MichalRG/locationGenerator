import { Point, Wall, WallMaterial, wallAngle, wallThickness } from './location';

const epsilon = 1e-8;
const arcSteps = 12;

interface Bounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface Footprint {
  ring: Point[];
  bounds: Bounds;
  material: WallMaterial;
  moss: boolean;
}

interface Edge {
  start: Point;
  end: Point;
}

interface Contour {
  points: Point[];
  closed: boolean;
}

export interface CityWallGeometry {
  footprints: Footprint[];
  contours: Contour[];
}

function subtract(a: Point, b: Point): Point {
  return { x: a.x - b.x, y: a.y - b.y };
}

function cross(a: Point, b: Point): number {
  return a.x * b.y - a.y * b.x;
}

function along(start: Point, direction: Point, t: number): Point {
  return { x: start.x + direction.x * t, y: start.y + direction.y * t };
}

function capsule(wall: Wall): Footprint {
  const radius = wallThickness(wall) / 2;
  const angle = wallAngle(wall);
  const semicircle = (center: Point, from: number) =>
    Array.from({ length: arcSteps + 1 }, (_, step) => {
      const bearing = from + (step * Math.PI) / arcSteps;
      return { x: center.x + Math.cos(bearing) * radius, y: center.y + Math.sin(bearing) * radius };
    });
  const front = semicircle(wall.end, angle - Math.PI / 2);
  const back = semicircle(wall.start, angle + Math.PI / 2);
  const collapsed = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y) < epsilon;
  return {
    ring: collapsed ? [...front.slice(0, -1), ...back.slice(0, -1)] : [...front, ...back],
    bounds: {
      left: Math.min(wall.start.x, wall.end.x) - radius,
      top: Math.min(wall.start.y, wall.end.y) - radius,
      right: Math.max(wall.start.x, wall.end.x) + radius,
      bottom: Math.max(wall.start.y, wall.end.y) + radius,
    },
    material: wall.material ?? 'stone',
    moss: wall.moss === true,
  };
}

function boundsOverlap(a: Bounds, b: Bounds): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function insideSpan(start: Point, direction: Point, ring: Point[]): [number, number] | undefined {
  let from = 0;
  let to = 1;
  for (const [index, corner] of ring.entries()) {
    const side = subtract(ring[(index + 1) % ring.length], corner);
    const offset = cross(side, subtract(start, corner));
    const slope = cross(side, direction);
    if (Math.abs(slope) < epsilon) {
      if (offset < -epsilon) return;
    } else if (slope > 0) {
      from = Math.max(from, -offset / slope);
    } else {
      to = Math.min(to, -offset / slope);
    }
    if (to - from <= epsilon) return;
  }
  return [from, to];
}

function contained(point: Point, ring: Point[]): boolean {
  return ring.every((corner, index) => {
    const side = subtract(ring[(index + 1) % ring.length], corner);
    return cross(side, subtract(point, corner)) >= -epsilon;
  });
}

function exteriorEdges(footprints: Footprint[]): Edge[] {
  const edges: Edge[] = [];
  for (const [index, footprint] of footprints.entries()) {
    const neighbors = footprints.flatMap((other, otherIndex) =>
      footprint !== other && boundsOverlap(footprint.bounds, other.bounds)
        ? [{ ...other, earlier: otherIndex < index }]
        : [],
    );
    for (const [side, start] of footprint.ring.entries()) {
      const end = footprint.ring[(side + 1) % footprint.ring.length];
      const direction = subtract(end, start);
      const length = Math.hypot(direction.x, direction.y);
      const outward = { x: direction.y / length, y: -direction.x / length };
      const covered: [number, number][] = [];
      for (const { ring, earlier } of neighbors) {
        const span = insideSpan(start, direction, ring);
        if (!span) continue;
        const mid = along(start, direction, (span[0] + span[1]) / 2);
        // Coincident edges belong to the first footprint. Edges inside the join are omitted.
        if (earlier || contained(along(mid, outward, 0.000001), ring)) covered.push(span);
      }
      let cursor = 0;
      for (const [from, to] of covered.sort((a, b) => a[0] - b[0])) {
        if (from - cursor > epsilon)
          edges.push({
            start: along(start, direction, cursor),
            end: along(start, direction, from),
          });
        cursor = Math.max(cursor, to);
      }
      if (1 - cursor > epsilon) edges.push({ start: along(start, direction, cursor), end });
    }
  }
  return edges;
}

function joinEdges(edges: Edge[]): Contour[] {
  const precision = 100000;
  const coordinate = (value: number) => Math.round(value * precision);
  const key = (x: number, y: number) => x + ',' + y;
  const starts = new Map<string, Edge[]>();
  const remaining = new Set(edges);
  for (const edge of edges) {
    const position = key(coordinate(edge.start.x), coordinate(edge.start.y));
    const bucket = starts.get(position) ?? [];
    bucket.push(edge);
    starts.set(position, bucket);
  }
  const close = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y) < 1 / precision;
  const nextAt = (point: Point) => {
    const x = coordinate(point.x);
    const y = coordinate(point.y);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const match = starts
          .get(key(x + dx, y + dy))
          ?.find((edge) => remaining.has(edge) && close(edge.start, point));
        if (match) return match;
      }
    }
    return undefined;
  };

  const contours: Contour[] = [];
  for (const first of edges) {
    if (!remaining.has(first)) continue;
    const points = [first.start];
    let edge: Edge | undefined = first;
    let closed = false;
    while (edge) {
      remaining.delete(edge);
      if (close(edge.end, first.start)) {
        closed = true;
        break;
      }
      points.push(edge.end);
      edge = nextAt(edge.end);
    }
    contours.push({ points, closed });
  }
  return contours;
}

export function cityWallGeometry(walls: Wall[]): CityWallGeometry {
  const footprints = walls.map(capsule);
  return { footprints, contours: joinEdges(exteriorEdges(footprints)) };
}
