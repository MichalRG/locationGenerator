import { ellipse, noise } from './prop-art';

export function drawMoss(
  ctx: CanvasRenderingContext2D,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
  drawn?: Set<string>,
): void {
  const step = 0.37;
  for (let row = Math.floor((minY - step) / step); row * step < maxY + step; row++) {
    for (let col = Math.floor((minX - step) / step); col * step < maxX + step; col++) {
      const patchiness =
        0.44 + 0.23 * Math.sin(col * 0.74 + row * 0.46) + 0.19 * Math.cos(row * 0.87);
      if (noise(col, row, 12) > patchiness) continue;
      if (drawn) {
        const key = col + ':' + row;
        if (drawn.has(key)) continue;
        drawn.add(key);
      }
      const x = (col + noise(col, row, 13)) * step;
      const y = (row + noise(col, row, 14)) * step;
      const size = 0.055 + noise(col, row, 15) * 0.14;
      const tint = noise(col, row, 16) < 0.56 ? '#778347c9' : '#596e42cf';
      for (let i = 0; i < 5; i++) {
        const angle = i * 2.4 + noise(col, row, 17) * 2;
        const spread = size * (i === 0 ? 0 : 0.72);
        const px = x + Math.cos(angle) * spread;
        const py = y + Math.sin(angle) * spread;
        const radius = size * (0.36 + noise(col, row, i + 19) * 0.52);
        ellipse(ctx, px, py, radius, radius * 0.72, '#3a502a75', angle);
        ellipse(ctx, px - 0.017, py - 0.013, radius * 0.77, radius * 0.62, tint, angle + 0.48);
        ellipse(ctx, px - 0.031, py - 0.023, radius * 0.35, radius * 0.27, '#b1b16e8e', angle);
      }
    }
  }
}
