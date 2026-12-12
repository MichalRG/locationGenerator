import { Point } from './location';
import { ellipse, line, noise } from './prop-art';

type Paint = CanvasRenderingContext2D;

const period = 12;
const spacing = 0.55;
const density = 100;
const mortar = '#605d53';
const stoneColors = ['#979386', '#85877d', '#a7a08f', '#838c88', '#908c81', '#a59b8c', '#77796f'];
const patterns = new WeakMap<Paint, CanvasPattern>();
let texture: HTMLCanvasElement | undefined;

function sample(col: number, row: number, index: number): number {
  return noise(((col % period) + period) % period, ((row % period) + period) % period, index);
}

function site(col: number, row: number): Point {
  return {
    x: (col + 0.13 + sample(col, row, 0) * 0.74) * spacing,
    y: (row + 0.13 + sample(col, row, 1) * 0.74) * spacing,
  };
}

function clipEdge(points: Point[], normal: Point, limit: number): Point[] {
  const clipped: Point[] = [];
  const distance = ({ x, y }: Point) => x * normal.x + y * normal.y - limit;
  for (const [index, from] of points.entries()) {
    const to = points[(index + 1) % points.length];
    const a = distance(from);
    const b = distance(to);
    if (a <= 0) clipped.push(from);
    if (a <= 0 !== b <= 0) {
      const t = a / (a - b);
      clipped.push({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t });
    }
  }
  return clipped;
}

function stoneOutline(col: number, row: number, center: Point): Point[] {
  const radius = spacing * 1.65;
  let outline = [
    { x: -radius, y: -radius },
    { x: radius, y: -radius },
    { x: radius, y: radius },
    { x: -radius, y: radius },
  ];
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (!dx && !dy) continue;
      const neighbor = site(col + dx, row + dy);
      const x = neighbor.x - center.x;
      const y = neighbor.y - center.y;
      const length = Math.hypot(x, y);
      outline = clipEdge(outline, { x: x / length, y: y / length }, length / 2 - 0.018);
    }
  }
  return outline;
}

function traceStone(ctx: Paint, vertices: Point[]): void {
  const shoulder = (corner: Point, neighbor: Point) => ({
    x: corner.x + (neighbor.x - corner.x) * 0.11,
    y: corner.y + (neighbor.y - corner.y) * 0.11,
  });
  ctx.beginPath();
  for (const [index, corner] of vertices.entries()) {
    const before = shoulder(corner, vertices[(index + vertices.length - 1) % vertices.length]);
    const after = shoulder(corner, vertices[(index + 1) % vertices.length]);
    if (index === 0) ctx.moveTo(before.x, before.y);
    else ctx.lineTo(before.x, before.y);
    ctx.quadraticCurveTo(corner.x, corner.y, after.x, after.y);
  }
  ctx.closePath();
}

function paintStone(ctx: Paint, col: number, row: number): void {
  const center = site(col, row);
  const outline = stoneOutline(col, row, center);
  ctx.save();
  ctx.translate(center.x, center.y);
  traceStone(ctx, outline);
  ctx.fillStyle = stoneColors[Math.floor(sample(col, row, 2) * stoneColors.length)];
  ctx.fill();
  ctx.clip();
  const bevel = ctx.createLinearGradient(-0.25, -0.29, 0.29, 0.27);
  bevel.addColorStop(0, '#f3e5c963');
  bevel.addColorStop(0.38, '#e8e0cd16');
  bevel.addColorStop(0.69, '#746d6417');
  bevel.addColorStop(1, '#3f43375b');
  ctx.fillStyle = bevel;
  ctx.fillRect(-0.7, -0.7, 1.4, 1.4);
  for (let i = 0; i < 13; i++) {
    const x = (sample(col, row, i * 3 + 10) - 0.5) * 0.8;
    const y = (sample(col, row, i * 3 + 11) - 0.5) * 0.8;
    const size = 0.006 + sample(col, row, i * 3 + 12) * 0.019;
    ellipse(ctx, x, y, size, size * 0.62, i % 2 ? '#f5e8ce37' : '#413e383b', i * 1.65);
  }
  if (sample(col, row, 4) < 0.24) {
    line(ctx, -0.27, 0.12, -0.095, 0.073, '#544e4770', 0.012);
    line(ctx, -0.095, 0.073, 0.01, 0.095, '#544e4758', 0.009);
  }
  traceStone(ctx, outline);
  ctx.lineWidth = 0.026;
  ctx.strokeStyle = '#47443a48';
  ctx.stroke();
  ctx.restore();
}

function flagstoneTexture(): HTMLCanvasElement {
  if (texture) return texture;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.round(period * spacing * density);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = mortar;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.scale(density, density);
  for (let row = -2; row < period + 2; row++)
    for (let col = -2; col < period + 2; col++) paintStone(ctx, col, row);
  texture = canvas;
  return canvas;
}

export function paintFlagstone(
  ctx: Paint,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  let pattern = patterns.get(ctx);
  if (!pattern) {
    pattern = ctx.createPattern(flagstoneTexture(), 'repeat') ?? undefined;
    if (pattern) {
      pattern.setTransform(new DOMMatrix().scale(1 / density));
      patterns.set(ctx, pattern);
    }
  }
  ctx.fillStyle = pattern ?? mortar;
  ctx.fillRect(x, y, width, height);
}

export function flagstonePreview(): string {
  const canvas = document.createElement('canvas');
  canvas.width = 144;
  canvas.height = 43;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(44, 44);
  paintFlagstone(ctx, 0, 0, canvas.width / 44, canvas.height / 44);
  return canvas.toDataURL();
}
