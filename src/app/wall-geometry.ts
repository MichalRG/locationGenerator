import { Point, Wall, wallPoint } from './location';

export function wallJoin(
  walls: Wall[],
  point: Point,
  radius: number,
  exclude?: Point,
): Point | undefined {
  let nearest: Point | undefined;
  let distance = radius;
  function consider(candidate: Point): void {
    if (exclude && Math.hypot(candidate.x - exclude.x, candidate.y - exclude.y) < 0.000001) return;
    const gap = Math.hypot(point.x - candidate.x, point.y - candidate.y);
    if (gap < distance) {
      nearest = candidate;
      distance = gap;
    }
  }

  for (const wall of walls) {
    consider(wall.start);
    consider(wall.end);
  }
  if (nearest) return nearest;

  for (const wall of walls) {
    const dx = wall.end.x - wall.start.x;
    const dy = wall.end.y - wall.start.y;
    const position =
      ((point.x - wall.start.x) * dx + (point.y - wall.start.y) * dy) / (dx * dx + dy * dy);
    if (position > 0 && position < 1) consider(wallPoint(wall, position));
  }
  return nearest;
}
