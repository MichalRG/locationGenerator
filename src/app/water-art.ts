import { LocationDocument, Point, waterSamplesPerTile } from './location';

const samples = waterSamplesPerTile;

export function paintWaterStroke(
  doc: LocationDocument,
  start: Point,
  end: Point,
  radius: number,
): number[] | undefined {
  const { width, height } = doc;
  const water = doc.water?.slice() ?? new Array<number>(width * height).fill(0);
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const minX = Math.max(0, Math.floor((Math.min(start.x, end.x) - radius) * samples));
  const maxX = Math.min(width * samples, Math.ceil((Math.max(start.x, end.x) + radius) * samples));
  const minY = Math.max(0, Math.floor((Math.min(start.y, end.y) - radius) * samples));
  const maxY = Math.min(height * samples, Math.ceil((Math.max(start.y, end.y) + radius) * samples));
  let changed = false;
  for (let y = minY; y < maxY; y++) {
    for (let x = minX; x < maxX; x++) {
      const rx = (x + 0.5) / samples - start.x;
      const ry = (y + 0.5) / samples - start.y;
      const projection = lengthSquared
        ? Math.max(0, Math.min(1, (rx * dx + ry * dy) / lengthSquared))
        : 0;
      if ((rx - dx * projection) ** 2 + (ry - dy * projection) ** 2 > radius ** 2) continue;
      const index = Math.floor(y / samples) * width + Math.floor(x / samples);
      if (doc.terrain[index] === 'water') continue;
      const updated = water[index] | sampleBit(x, y);
      if (updated === water[index]) continue;
      changed = true;
      water[index] = updated;
    }
  }
  return changed ? water : undefined;
}

function sampleBit(x: number, y: number): number {
  return 1 << ((y % samples) * samples + (x % samples));
}

export function drawWater(canvas: HTMLCanvasElement, doc: LocationDocument, time?: number): void {
  const density = 16;
  const width = doc.width * density;
  const height = doc.height * density;
  let cached = waterCoverage.get(canvas);
  if (
    !cached ||
    cached.doc.terrain !== doc.terrain ||
    cached.doc.water !== doc.water ||
    cached.doc.width !== doc.width ||
    cached.doc.height !== doc.height
  ) {
    cached = { doc, pixels: coveragePixels(doc, density, width, height) };
    waterCoverage.set(canvas, cached);
  }
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(width, height);
  const { data } = image;
  const phase = time ?? 0;
  for (let py = 0; py < height; py++) {
    const y = (py + 0.5) / density;
    for (let px = 0; px < width; px++) {
      const coverage = cached.pixels[py * width + px];
      if (coverage === 0) continue;
      const x = (px + 0.5) / density;
      const deep = coverage ** 2;
      const current =
        5 * Math.sin(x * 1.9 - y * 1.4 + phase * 0.7) +
        4 * Math.cos(y * 2.5 + x * 0.62 - phase * 0.6);
      const wave = Math.sin(y * 29 - phase * 2.8 + Math.sin(x * 2.3 - y) * 1.5);
      const crest =
        Math.max(0, Math.sin(x * 5 + y * 3.9 - phase * 0.8) - 0.38) *
        Math.max(0, wave - 0.77) *
        115;
      const index = (py * width + px) * 4;
      data[index] = 100 - 56 * deep + current + crest;
      data[index + 1] = 149 - 39 * deep + current + crest;
      data[index + 2] = 139 - 6 * deep + current + crest;
      data[index + 3] = 255 * Math.min(1, coverage * 1.36);
    }
  }
  ctx.putImageData(image, 0, 0);
}

const waterCoverage = new WeakMap<
  HTMLCanvasElement,
  { doc: LocationDocument; pixels: Float64Array }
>();

function coveragePixels(
  doc: LocationDocument,
  density: number,
  width: number,
  height: number,
): Float64Array {
  const pixels = new Float64Array(width * height);
  const { terrain, water } = doc;
  const spans = Array.from({ length: doc.height }, () => ({ left: doc.width, right: 0 }));
  for (const [index, tile] of terrain.entries()) {
    if (tile !== 'water' && !water?.[index]) continue;
    const x = index % doc.width;
    const y = Math.floor(index / doc.width);
    for (let row = Math.max(0, y - 1); row <= Math.min(doc.height - 1, y + 1); row++) {
      spans[row].left = Math.max(0, Math.min(spans[row].left, x - 1));
      spans[row].right = Math.min(doc.width, Math.max(spans[row].right, x + 2));
    }
  }
  const sample = (x: number, y: number) => {
    const sx = Math.min(doc.width * samples - 1, Math.max(0, x));
    const sy = Math.min(doc.height * samples - 1, Math.max(0, y));
    const index = Math.floor(sy / samples) * doc.width + Math.floor(sx / samples);
    return terrain[index] === 'water' || !!((water?.[index] ?? 0) & sampleBit(sx, sy)) ? 1 : 0;
  };
  for (let py = 0; py < height; py++) {
    const y = (py + 0.5) / density;
    const span = spans[Math.floor(y)];
    for (let px = span.left * density; px < span.right * density; px++) {
      const x = (px + 0.5) / density;
      const sx = (x + 0.055 * Math.sin(y * 6.7 + x * 2.4)) * samples - 0.5;
      const sy = (y + 0.05 * Math.sin(x * 7.1 - y * 1.8)) * samples - 0.5;
      const ix = Math.floor(sx);
      const iy = Math.floor(sy);
      const u = sx - ix;
      const v = sy - iy;
      const top = sample(ix, iy) * (1 - u) + sample(ix + 1, iy) * u;
      const bottom = sample(ix, iy + 1) * (1 - u) + sample(ix + 1, iy + 1) * u;
      const coverage = top * (1 - v) + bottom * v;
      pixels[py * width + px] = coverage;
    }
  }
  return pixels;
}
