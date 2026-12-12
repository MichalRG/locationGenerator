import { Point, RiverFlowPath } from './location';
import {
  WaterGeometry,
  WaterInteraction,
  waterCell,
  wetSegment,
  neighbors,
  interactionStrength,
} from './water-geometry';

export interface RiverFlowField {
  vectors: Point[];
  bend: Float32Array;
  travel: Float32Array;
  lateral: Float32Array;
  activePaths: Set<string>;
  guidedRegions: Set<number>;
}
export function buildRiverFlow(
  g: WaterGeometry,
  paths: RiverFlowPath[],
  interactions: WaterInteraction[],
): RiverFlowField {
  const vectors = Array.from({ length: g.coverage.length }, () => ({ x: 0, y: 0 }));
  const bend = new Float32Array(g.coverage.length);
  const targets: Point[] = [...vectors];
  const sources: Point[] = [...vectors];
  const travel = new Float32Array(g.coverage.length),
    lateral = new Float32Array(g.coverage.length);
  const activePaths = new Set<string>(),
    guidedRegions = new Set<number>();
  const distance = new Float64Array(g.coverage.length).fill(Infinity);
  const queue: number[] = [];
  for (const path of [...paths].sort((a, b) => a.id.localeCompare(b.id))) {
    if (!path.points.slice(1).every((p, i) => wetSegment(g, path.points[i], p))) continue;
    activePaths.add(path.id);
    // Align shared portions with already seeded paths, including a branch whose
    // first vertex occurs part way down another route.
    let offset = 0,
      walked = 0,
      matched = false;
    for (let j = 1; j < path.points.length && !matched; j++) {
      const a = path.points[j - 1],
        b = path.points[j],
        length = Math.hypot(b.x - a.x, b.y - a.y),
        steps = Math.ceil(length * 8);
      for (let k = 0; k <= steps; k++) {
        const i = waterCell(g, {
          x: a.x + ((b.x - a.x) * k) / steps,
          y: a.y + ((b.y - a.y) * k) / steps,
        });
        if (i >= 0 && distance[i] === 0) {
          offset = travel[i] - walked - (length * k) / steps;
          matched = true;
          break;
        }
      }
      walked += length;
    }
    let accumulated = offset;
    for (let j = 1; j < path.points.length; j++) {
      const a = path.points[j - 1],
        b = path.points[j],
        length = Math.hypot(b.x - a.x, b.y - a.y);
      const steps = Math.ceil(length * 8);
      for (let k = 0; k <= steps; k++) {
        const p = { x: a.x + ((b.x - a.x) * k) / steps, y: a.y + ((b.y - a.y) * k) / steps };
        const i = waterCell(g, p);
        if (i < 0 || distance[i] === 0) continue;
        distance[i] = 0;
        travel[i] = accumulated + (length * k) / steps;
        sources[i] = p;
        vectors[i] = { x: (b.x - a.x) / length, y: (b.y - a.y) / length };
        let remaining = 0.8,
          target = p;
        for (let segment = j; segment < path.points.length && remaining > 0; segment++) {
          const end = path.points[segment],
            delta = Math.hypot(end.x - target.x, end.y - target.y);
          const fraction = delta ? Math.min(1, remaining / delta) : 1;
          target = {
            x: target.x + (end.x - target.x) * fraction,
            y: target.y + (end.y - target.y) * fraction,
          };
          remaining -= delta;
        }
        targets[i] = target;
        bend[i] =
          j < path.points.length - 1 ? Math.exp(-Math.hypot(p.x - b.x, p.y - b.y) * 1.5) : 0;
        guidedRegions.add(g.regions[i]);
        queue.push(i);
      }
      accumulated += length;
    }
  }
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head];
    for (const n of neighbors(g.width, g.height, i))
      if (g.coverage[n] && distance[n] > distance[i] + 1) {
        distance[n] = distance[i] + 1;
        vectors[n] = vectors[i];
        targets[n] = targets[i];
        sources[n] = sources[i];
        travel[n] = travel[i];
        bend[n] = bend[i];
        queue.push(n);
      }
  }
  // Pull the surrounding water towards downstream look-ahead points only when
  // the complete connection is wet. Geodesic propagation never jumps an island.
  for (let i = 0; i < vectors.length; i++) {
    if (!Number.isFinite(distance[i])) continue;
    const p = { x: ((i % g.width) + 0.5) / 4, y: (Math.floor(i / g.width) + 0.5) / 4 };
    const target = targets[i];
    let v = vectors[i];
    const dx = p.x - sources[i].x,
      dy = p.y - sources[i].y;
    travel[i] += dx * v.x + dy * v.y;
    lateral[i] = dx * v.y - dy * v.x;
    if (wetSegment(g, p, target)) {
      const dx = target.x - p.x,
        dy = target.y - p.y,
        length = Math.hypot(dx, dy);
      if (length > 0.15 && dx * v.x + dy * v.y > 0) v = { x: dx / length, y: dy / length };
    }
    for (const obstacle of interactions) {
      if (obstacle.shelter) continue;
      const strength = interactionStrength(obstacle, p);
      const side = (p.x - obstacle.center.x) * v.y - (p.y - obstacle.center.y) * v.x;
      const turn = strength * (side < 0 ? -1 : 1) * 0.8;
      v = { x: v.x + v.y * turn, y: v.y - v.x * turn };
    }
    vectors[i] = v;
  }
  return { vectors, bend, travel, lateral, activePaths, guidedRegions };
}
