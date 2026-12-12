import { LocationDocument, Point } from './location';

export class ShadowStroke {
  private readonly influence: Float64Array;

  constructor(
    private readonly base: Pick<LocationDocument, 'width' | 'height' | 'paintedShadows'>,
    private readonly radius: number,
    private readonly strength: number,
    private readonly erase: boolean,
  ) {
    this.influence = new Float64Array(base.width * base.height);
  }

  apply(start: Point, end: Point, current?: number[]): number[] | undefined {
    const { width, height, paintedShadows } = this.base;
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
        const ox = x + 0.5 - start.x;
        const oy = y + 0.5 - start.y;
        const t = lengthSq ? Math.max(0, Math.min(1, (ox * dx + oy * dy) / lengthSq)) : 0;
        const edge = Math.hypot(ox - t * dx, oy - t * dy) / this.radius;
        if (edge >= 1) continue;
        const weight = 1 - edge * edge * (3 - 2 * edge);
        const index = y * width + x;
        if (weight <= this.influence[index]) continue;
        this.influence[index] = weight;
        const prior = paintedShadows?.[index] ?? 0;
        const opacity = this.erase
          ? prior * (1 - weight)
          : prior + (0.9 - prior) * this.strength * weight;
        const shade = Math.round(opacity * 1000) / 1000;
        if (shade === (current?.[index] ?? 0)) continue;
        next ??= current?.slice() ?? new Array<number>(width * height).fill(0);
        next[index] = shade;
      }
    }
    return next;
  }
}

export function paintShadeMap(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  shade: number[],
): void {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(width, height);
  for (const [index, strength] of shade.entries()) {
    const offset = index * 4;
    image.data[offset] = 15;
    image.data[offset + 1] = 18;
    image.data[offset + 2] = 26;
    image.data[offset + 3] = Math.round(strength * 255);
  }
  ctx.putImageData(image, 0, 0);
}
