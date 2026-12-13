import { CityWallGeometry, cityWallGeometry } from './city-wall-geometry';
import {
  MapWindow,
  Point,
  Wall,
  WallMaterial,
  cityParapetWidth,
  shutterLeaves,
  wallAngle,
  wallLength,
  wallPoint,
  wallThickness,
  windowHalfWidth,
} from './location';
import { drawMoss } from './moss-art';
import { ellipse, line, noise, panel } from './prop-art';

const palettes: Record<WallMaterial, { base: string; top: string; seam: string }> = {
  stone: { base: '#49483e', top: '#aaa088', seam: '#2b2c26' },
  wood: { base: '#805733', top: '#cb9d66', seam: '#503823' },
  brick: { base: '#864e40', top: '#bc8270', seam: '#594038' },
  rock: { base: '#46463d', top: '#8a8370', seam: '#30312a' },
  'rock-face': { base: '#403e36', top: '#767062', seam: '#242520' },
};

function paintPalisade(ctx: CanvasRenderingContext2D, wall: Wall): void {
  const width = wallThickness(wall);
  const length = wallLength(wall);
  const angle = wallAngle(wall);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const posts = Math.max(1, Math.ceil(length / (width * 0.79)));
  const step = length / posts;
  const bark = ['#7a5234', '#986b43', '#89603c', '#aa794e'];
  ctx.save();
  ctx.translate(wall.start.x, wall.start.y);
  ctx.rotate(angle);
  panel(
    ctx,
    -width * 0.47 + 0.04,
    -width * 0.46 + 0.07,
    length + width * 0.94,
    width,
    '#26211669',
    width / 2,
  );
  panel(
    ctx,
    -width * 0.42,
    -width * 0.35,
    length + width * 0.84,
    width * 0.7,
    '#4e3827',
    width * 0.32,
  );
  line(ctx, 0, width * 0.31, length, width * 0.31, '#c09564', width * 0.1);
  for (let index = 0; index <= posts; index++) {
    const x = index * step;
    const seedX = Math.round((wall.start.x + cos * x) * 100);
    const seedY = Math.round((wall.start.y + sin * x) * 100);
    const variation = noise(seedX, seedY);
    const radius = width * (0.445 + variation * 0.045);
    const color = bark[Math.floor(variation * bark.length)];
    ellipse(ctx, x, 0, radius, radius, '#493225');
    ellipse(ctx, x - radius * 0.09, -radius * 0.1, radius * 0.85, radius * 0.85, color);
    ctx.beginPath();
    ctx.moveTo(x - radius * 0.57, -radius * 0.35);
    ctx.lineTo(x - radius * 0.12, -radius * 0.72);
    ctx.lineTo(x + radius * 0.44, -radius * 0.2);
    ctx.closePath();
    ctx.fillStyle = '#d1a477';
    ctx.fill();
    line(
      ctx,
      x - radius * 0.23,
      radius * 0.09,
      x + radius * 0.21,
      radius * 0.5,
      '#503628',
      width * 0.055,
    );
  }
  ctx.restore();
}

export function paintWall(ctx: CanvasRenderingContext2D, wall: Wall): void {
  if (wall.type === 'palisade') {
    paintPalisade(ctx, wall);
    return;
  }
  if (wall.type === 'city') {
    paintCityWalls(ctx, cityWallGeometry([wall]));
    return;
  }
  const size = wallThickness(wall);
  const length = wallLength(wall);
  const material = wall.material ?? 'stone';
  const colors = palettes[material];
  ctx.save();
  ctx.translate(wall.start.x, wall.start.y);
  ctx.rotate(wallAngle(wall));
  if (material === 'rock-face') {
    const grain = Math.floor(wall.start.x * 17 + wall.start.y * 29);
    ctx.beginPath();
    ctx.moveTo(-size * 0.19, -size * 0.42);
    ctx.lineTo(length + size * 0.15, -size * (0.32 + noise(grain, 3) * 0.22));
    ctx.lineTo(length, size * 0.48);
    ctx.lineTo(length * (0.35 + noise(grain, 5) * 0.36), size * 0.66);
    ctx.lineTo(-size * 0.1, size * 0.46);
    ctx.closePath();
    ctx.fillStyle = colors.seam;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.31);
    ctx.lineTo(length, -size * 0.27);
    ctx.lineTo(length * 0.93, size * 0.17);
    ctx.lineTo(length * 0.42, size * (0.23 + noise(grain, 7) * 0.26));
    ctx.lineTo(0, size * 0.21);
    ctx.closePath();
    ctx.fillStyle = noise(grain, 8) < 0.46 ? colors.base : colors.top;
    ctx.fill();
    ctx.restore();
    return;
  }
  if (material === 'rock') {
    panel(ctx, -size * 0.53, -size * 0.48, length + size * 1.12, size * 1.1, '#292a23', size / 2);
    panel(ctx, -size * 0.45, -size * 0.5, length + size * 0.9, size, colors.base, size / 2);
    for (let i = 0; i <= Math.ceil(length / 0.22); i++) {
      const x = Math.min(length, i * 0.22);
      ellipse(
        ctx,
        x,
        (noise(i, 3) - 0.5) * size * 0.31,
        size * (0.32 + noise(i, 4) * 0.31),
        size * (0.23 + noise(i, 5) * 0.21),
        ['#777364', '#5a584d', '#88816e', '#696657'][i % 4],
        noise(i, 6) * 1.5,
      );
    }
    ctx.restore();
    return;
  }
  panel(
    ctx,
    -size / 2 + 0.04,
    -size / 2 + 0.045,
    length + size + 0.018,
    size + 0.035,
    '#171911',
    size / 2,
  );
  panel(ctx, -size / 2, -size / 2, length + size, size, colors.base, size / 2);
  ctx.beginPath();
  ctx.roundRect(-size / 2, -size / 2, length + size, size, size / 2);
  ctx.clip();
  ctx.fillStyle = colors.top;
  ctx.fillRect(-size / 2, -size * 0.35, length + size, size * 0.22);

  ctx.fillStyle = colors.seam;
  if (material === 'wood') {
    ctx.fillRect(0, size * 0.05, length, size * 0.13);
    for (let x = 1.05; x < length; x += 1.05) ctx.fillRect(x, -size / 2, 0.037, size);
  } else {
    ctx.fillRect(0, -size * 0.05, length, size * 0.14);
    const step = material === 'brick' ? 0.32 : 0.56;
    for (let x = step / 2; x < length; x += step) {
      ctx.fillRect(x, -size / 2, 0.027, size / 2);
      if (x + step / 2 < length) ctx.fillRect(x + step / 2, 0, 0.027, size / 2);
    }
  }
  ctx.restore();
}

const deckTiles = new Map<WallMaterial, HTMLCanvasElement>();
const deckDensity = 100;

function cityDeckTile(material: WallMaterial): HTMLCanvasElement {
  const cached = deckTiles.get(material);
  if (cached) return cached;
  const tile = document.createElement('canvas');
  const step = material === 'wood' ? 120 : material === 'brick' ? 38 : 62;
  const height = material === 'wood' ? 22 : 34;
  tile.width = step * 2;
  tile.height = height * 2;
  const ctx = tile.getContext('2d')!;
  const colors = palettes[material];
  ctx.fillStyle = colors.top;
  ctx.fillRect(0, 0, tile.width, tile.height);
  for (let row = 0; row < 2; row++) {
    for (let col = -1; col <= 2; col++) {
      const x = col * step + (row * step) / 2;
      const y = row * height;
      ctx.fillStyle = Math.abs(col) % 2 === row ? '#e5cbaa26' : '#3f372b22';
      ctx.fillRect(x, y, step, height);
      ctx.fillStyle = colors.seam;
      ctx.globalAlpha = 0.4;
      ctx.fillRect(x, y, 2, height);
      ctx.fillRect(x, y, step, 2);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#f6e1bb29';
      ctx.fillRect(x + 4, y + 4, step - 8, 2);
    }
  }
  deckTiles.set(material, tile);
  return tile;
}

function traceRing(ctx: CanvasRenderingContext2D, points: Point[], closed: boolean): void {
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  if (closed) ctx.closePath();
}

export function paintCityWalls(ctx: CanvasRenderingContext2D, geometry: CityWallGeometry): void {
  const { footprints, parapets } = geometry;
  if (!footprints.length) return;
  const traceFootprints = (material?: WallMaterial) => {
    ctx.beginPath();
    for (const { ring, material: style } of footprints) {
      if (!material || material === style) traceRing(ctx, ring, true);
    }
  };
  ctx.save();
  ctx.translate(0.064, 0.1);
  traceFootprints();
  ctx.fillStyle = '#211e196f';
  ctx.fill();
  ctx.restore();

  ctx.save();
  traceFootprints();
  ctx.clip();
  for (const material of new Set(footprints.map(({ material }) => material))) {
    const pattern = ctx.createPattern(cityDeckTile(material), 'repeat');
    pattern?.setTransform(new DOMMatrix().scale(1 / deckDensity));
    traceFootprints(material);
    ctx.fillStyle = pattern ?? palettes[material].top;
    ctx.fill();
  }
  const moss = footprints.filter((footprint) => footprint.moss);
  if (moss.length) {
    ctx.save();
    ctx.beginPath();
    for (const { ring } of moss) traceRing(ctx, ring, true);
    ctx.clip();
    const drawn = new Set<string>();
    for (const { bounds } of moss)
      drawMoss(ctx, bounds.left, bounds.top, bounds.right, bounds.bottom, drawn);
    ctx.restore();
  }

  ctx.lineJoin = 'round';
  for (const { width, contours, plainParapets, crenellatedParapets } of parapets) {
    const scale = width / cityParapetWidth;
    ctx.beginPath();
    for (const { points, closed } of contours) traceRing(ctx, points, closed);
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#3e3a30e6';
    ctx.lineWidth = width * 2;
    ctx.stroke();
    ctx.strokeStyle = '#807566';
    ctx.lineWidth = width * 1.48;
    ctx.stroke();
    ctx.beginPath();
    for (const { points, closed } of plainParapets) traceRing(ctx, points, closed);
    ctx.strokeStyle = '#bcb29a';
    ctx.lineWidth = width * 1.24;
    ctx.lineCap = 'butt';
    ctx.setLineDash([0.29 * scale, 0.23 * scale]);
    ctx.stroke();
    if (!crenellatedParapets.length) continue;
    ctx.beginPath();
    for (const { points, closed } of crenellatedParapets) traceRing(ctx, points, closed);
    ctx.setLineDash([0.4 * scale, 0.25 * scale]);
    ctx.strokeStyle = '#52493b';
    ctx.lineWidth = width * 2.8;
    ctx.stroke();
    ctx.setLineDash([0.36 * scale, 0.29 * scale]);
    ctx.lineDashOffset = -0.02 * scale;
    ctx.strokeStyle = '#b9ac92';
    ctx.lineWidth = width * 2.35;
    ctx.stroke();
    ctx.strokeStyle = '#ddd0b4';
    ctx.lineWidth = width * 1.45;
    ctx.stroke();
  }
  ctx.restore();
}

export function paintWindow(ctx: CanvasRenderingContext2D, window: MapWindow, wall: Wall): void {
  const center = wallPoint(wall, window.position);
  const size = wallThickness(wall);
  const width = windowHalfWidth * 2;
  ctx.save();
  ctx.translate(center.x, center.y);
  ctx.rotate(wallAngle(wall));
  panel(ctx, -width / 2 - 0.043, -(size + 0.11) / 2, width + 0.086, size + 0.11, '#393532');
  if (window.material === 'wood') {
    paintShutters(ctx, window, wall, width, size);
    ctx.restore();
    return;
  }
  panel(ctx, -width / 2, -(size + 0.035) / 2, width, size + 0.035, '#979181', 0.012);
  panel(ctx, -width / 2 + 0.054, -size * 0.35, width - 0.108, size * 0.7, '#789fa7', 0.013);
  panel(
    ctx,
    -width / 2 + 0.063,
    -size * 0.24,
    width - 0.126,
    Math.min(0.022, size * 0.12),
    '#d1e4dc',
    0.005,
  );
  panel(ctx, -0.024, -size * 0.45, 0.048, size * 0.9, '#53676c', 0.007);
  ctx.restore();
}

function paintShutters(
  ctx: CanvasRenderingContext2D,
  window: MapWindow,
  wall: Wall,
  width: number,
  size: number,
): void {
  panel(ctx, -width / 2, -(size + 0.035) / 2, width, size + 0.035, '#5e4936', 0.012);
  for (const sign of [-1, 1]) {
    panel(ctx, sign * (windowHalfWidth - 0.034) - 0.022, -size / 2, 0.044, size, '#c2a277', 0.009);
  }
  for (const { hinge, tip } of shutterLeaves(window, wall)) {
    ctx.save();
    ctx.translate(hinge.x, hinge.y);
    ctx.rotate(Math.atan2(tip.y - hinge.y, tip.x - hinge.x));
    const length = Math.hypot(tip.x - hinge.x, tip.y - hinge.y);
    const leafWidth = Math.min(0.13, size + 0.025);
    panel(ctx, -0.02, -leafWidth / 2, length + 0.038, leafWidth, '#593e2c', 0.024);
    panel(ctx, 0.007, -leafWidth * 0.36, length - 0.014, leafWidth * 0.72, '#b48455', 0.014);
    panel(ctx, 0.031, -leafWidth * 0.19, length - 0.066, 0.017, '#e6bc81', 0.006);
    panel(ctx, 0.024, -leafWidth * 0.46, 0.037, leafWidth * 0.92, '#564d40', 0.009);
    panel(ctx, length - 0.056, 0.007, 0.025, 0.023, '#e2ba6e', 0.007);
    ctx.restore();
  }
}

export function hitsWindow(point: Point, window: MapWindow, wall: Wall): boolean {
  const center = wallPoint(wall, window.position);
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  const angle = wallAngle(wall);
  const along = dx * Math.cos(angle) + dy * Math.sin(angle);
  const across = dy * Math.cos(angle) - dx * Math.sin(angle);
  if (
    Math.abs(along) <= windowHalfWidth + 0.06 &&
    Math.abs(across) <= wallThickness(wall) / 2 + 0.12
  )
    return true;
  return (
    window.material === 'wood' &&
    (window.shutter ?? 'closed') !== 'closed' &&
    shutterLeaves(window, wall).some(
      ({ hinge, tip }) =>
        Math.abs(along - hinge.x) <= 0.11 &&
        across >= Math.min(hinge.y, tip.y) - 0.06 &&
        across <= Math.max(hinge.y, tip.y) + 0.06,
    )
  );
}
