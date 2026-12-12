import { FloorRegion } from './location';

export function traceFloor(ctx: CanvasRenderingContext2D, region: FloorRegion): void {
  ctx.beginPath();
  for (const ring of [region.outline, ...region.holes]) {
    ctx.moveTo(ring[0].x, ring[0].y);
    for (const point of ring.slice(1)) ctx.lineTo(point.x, point.y);
    ctx.closePath();
  }
}
