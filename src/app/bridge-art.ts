import { BridgeKind, bridgeSize } from './location';
import { panel } from './prop-art';

type Paint = CanvasRenderingContext2D;

export function paintBridge(ctx: Paint, kind: BridgeKind): void {
  const { width, height } = bridgeSize;
  const drawbridge = kind === 'drawbridge';
  const wood = drawbridge || kind === 'wooden-bridge' || kind === 'weathered-wooden-bridge';
  const worn = kind === 'weathered-wooden-bridge' || kind === 'crumbling-stone-bridge';
  const edge = wood ? '#4d371f' : '#454742';
  const trim = wood ? (worn ? '#847454' : '#b88b55') : worn ? '#999c82' : '#c0b9a2';
  const deck = wood
    ? worn
      ? ['#836a47', '#988360', '#6f684a', '#9c835c']
      : ['#a7794c', '#bd8a56', '#ae8051', '#c39861']
    : worn
      ? ['#85877a', '#a2a186', '#747969', '#8e8b78']
      : ['#a39d8b', '#beb29a', '#a8a796', '#b4aa92'];
  const rail = height / 2 - 0.1;
  panel(ctx, -width / 2 + 0.085, -rail + 0.15, width, rail * 2 + 0.15, '#1a262482', 0.17);
  if (wood) {
    for (const y of [-0.38, 0.3]) panel(ctx, -width / 2, y, width, 0.13, edge, 0.022);
    const count = 18;
    const step = width / count;
    for (let i = 0; i < count; i++) {
      const x = -width / 2 + i * step;
      const damaged = worn && (i === 6 || i === 12);
      const top = damaged && i === 6 ? -rail + 0.36 : -rail;
      const bottom = damaged && i === 12 ? rail - 0.37 : rail;
      panel(ctx, x + 0.008, top, step - 0.015, bottom - top, edge, 0.018);
      panel(ctx, x + 0.024, top + 0.014, step - 0.037, bottom - top - 0.044, deck[i % 4], 0.015);
      panel(ctx, x + 0.07, top + 0.16, 0.012, (bottom - top) * 0.53, '#dbc19554', 0.005);
      for (const y of [-0.29, 0.34]) panel(ctx, x + 0.13, y, 0.03, 0.024, '#5d4934', 0.008);
    }
  } else {
    panel(ctx, -width / 2, -rail, width, rail * 2, edge, 0.14);
    const rows = 3;
    const step = 0.52;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(-width / 2 + 0.025, -rail, width - 0.05, rail * 2, 0.12);
    ctx.clip();
    for (let row = 0; row < rows; row++) {
      const y = -rail + (row * rail * 2) / rows;
      for (let i = 0; i < 10; i++) {
        const x = -width / 2 + i * step - (row % 2) * (step / 2);
        const color = deck[(i + 3 * row) % deck.length];
        panel(ctx, x, y + 0.02, step - 0.028, (rail * 2) / rows - 0.025, color, 0.03);
        panel(ctx, x + 0.05, y + 0.043, 0.38, 0.024, '#f2e3bf51', 0.008);
      }
    }
    ctx.restore();
  }
  for (const y of [-rail - 0.09, rail - 0.05]) {
    const count = wood ? 6 : 11;
    const step = (width - 0.16) / count;
    for (let i = 0; i < count; i++) {
      if (worn && ((y < 0 && i === 2) || (y > 0 && i === count - 2))) continue;
      const x = -width / 2 + 0.08 + i * step;
      panel(ctx, x, y, step - 0.037, 0.145, edge, 0.025);
      panel(ctx, x + 0.027, y + 0.009, step - 0.08, 0.078, trim, 0.013);
      if (wood) panel(ctx, x, y - 0.015, 0.14, 0.177, trim, 0.025);
    }
  }
  if (worn && !wood) {
    ctx.strokeStyle = '#4c4e42';
    ctx.lineWidth = 0.037;
    ctx.beginPath();
    ctx.moveTo(-0.74, -rail);
    ctx.lineTo(-0.51, -0.29);
    ctx.lineTo(-0.62, -0.11);
    ctx.lineTo(-0.28, 0.15);
    ctx.moveTo(1.02, rail);
    ctx.lineTo(1.21, 0.26);
    ctx.lineTo(0.91, 0.08);
    ctx.stroke();
  }
  if (drawbridge) {
    for (const x of [-width / 2 + 0.21, width / 2 - 0.39]) {
      panel(ctx, x, -rail, 0.17, rail * 2, '#4b4d48', 0.024);
      for (const y of [-0.41, 0, 0.41])
        panel(ctx, x + 0.059, y - 0.03, 0.052, 0.06, '#bbb8a3', 0.024);
    }
    for (const y of [-rail + 0.1, rail - 0.1]) {
      ctx.strokeStyle = '#343731';
      ctx.lineWidth = 0.045;
      for (let x = -width / 2 + 0.39; x < width / 2 - 0.3; x += 0.24) {
        ctx.beginPath();
        ctx.ellipse(x, y, 0.14, 0.053, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
}
