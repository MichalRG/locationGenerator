import { LocationDocument, maxElevation, Point } from './location';

export const elevationActions = ['Raise', 'Lower', 'Flatten'] as const;
export type ElevationAction = (typeof elevationActions)[number];

export class ElevationStroke {
  private readonly influence: Float64Array;

  constructor(
    private readonly base: Pick<LocationDocument, 'width' | 'height' | 'elevation'>,
    private readonly action: ElevationAction,
    readonly radius: number,
  ) {
    this.influence = new Float64Array(base.width * base.height);
  }

  apply(start: Point, end: Point, current?: number[]): number[] | undefined {
    const { width, height, elevation } = this.base;
    const minX = Math.max(0, Math.floor(Math.min(start.x, end.x) - this.radius));
    const maxX = Math.min(width - 1, Math.floor(Math.max(start.x, end.x) + this.radius));
    const minY = Math.max(0, Math.floor(Math.min(start.y, end.y) - this.radius));
    const maxY = Math.min(height - 1, Math.floor(Math.max(start.y, end.y) + this.radius));
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const lengthSq = dx * dx + dy * dy;
    let next: number[] | undefined;
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const index = y * width + x;
        const ox = x + 0.5 - start.x;
        const oy = y + 0.5 - start.y;
        const t = lengthSq ? Math.max(0, Math.min(1, (ox * dx + oy * dy) / lengthSq)) : 0;
        const distance = Math.hypot(ox - t * dx, oy - t * dy) / this.radius;
        if (distance >= 1) continue;
        const weight = 1 - distance * distance * (3 - 2 * distance);
        if (weight <= this.influence[index]) continue;
        // A stroke applies its strongest contact per tile, independent of pointer event frequency.
        this.influence[index] = weight;
        const base = elevation?.[index] ?? 0;
        const value =
          this.action === 'Flatten'
            ? base * (1 - weight)
            : base + (this.action === 'Raise' ? weight : -weight);
        const clamped = Math.round(Math.max(0, Math.min(maxElevation, value)) * 100) / 100;
        if (clamped === (current?.[index] ?? 0)) continue;
        next ??= current ? [...current] : Array<number>(width * height).fill(0);
        next[index] = clamped;
      }
    }
    return next;
  }
}
