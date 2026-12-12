import {
  buildWaterGeometry,
  deriveWaterInteractions,
  waterCell,
  WaterInteraction,
} from './water-geometry';
import { buildRiverFlow } from './water-flow';
import { sampleWaterEffects, WaterFields } from './water-effects';
import { LocationDocument, Point, waterSettings, waterSamplesPerTile } from './location';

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

export interface WaterRenderOptions {
  pixelsPerTile: number;
}
export function drawWater(
  canvas: HTMLCanvasElement,
  doc: LocationDocument,
  time?: number,
  options?: WaterRenderOptions,
): void {
  const density = 16,
    width = doc.width * density,
    height = doc.height * density;
  const ctx = canvas.getContext('2d')!;
  let cached = waterCoverage.get(canvas);
  if (
    !cached ||
    cached.terrain !== doc.terrain ||
    cached.water !== doc.water ||
    cached.width !== width ||
    cached.height !== height
  ) {
    const geometry = buildWaterGeometry(doc);
    const interactions = deriveWaterInteractions(doc);
    cached = {
      terrain: doc.terrain,
      water: doc.water,
      width,
      height,
      pixels: coveragePixels(doc, density, width, height),
      base: new Float32Array(width * height * 3),
      dynamicDensity: Math.min(8, Math.max(4, Math.floor(400 / Math.max(doc.width, doc.height)))),
      dynamic: new Float32Array(
        doc.width *
          doc.height *
          Math.min(8, Math.max(4, Math.floor(400 / Math.max(doc.width, doc.height)))) ** 2,
      ),
      image: ctx.createImageData(width, height),
      fields: {
        geometry,
        interactions,
        interactionIndex: indexInteractions(interactions, doc.width, doc.height),
        flow: buildRiverFlow(geometry, doc.riverFlowPaths ?? [], interactions),
      },
      props: doc.props,
      paths: doc.riverFlowPaths,
    };
    for (let py = 0; py < height; py++)
      for (let px = 0; px < width; px++) {
        const pixel = py * width + px;
        const cell = waterCell(geometry, { x: (px + 0.5) / density, y: (py + 0.5) / density });
        const deep = 1 - Math.exp(-(cell < 0 ? 0 : geometry.distance[cell]) / 2);
        cached.base[pixel * 3] = 100 - 56 * deep;
        cached.base[pixel * 3 + 1] = 149 - 39 * deep;
        cached.base[pixel * 3 + 2] = 139 - 6 * deep;
      }
    waterCoverage.set(canvas, cached);
  }
  if (cached.props !== doc.props || cached.paths !== doc.riverFlowPaths) {
    const interactions =
      cached.props !== doc.props ? deriveWaterInteractions(doc) : cached.fields.interactions;
    cached.fields = {
      geometry: cached.fields.geometry,
      interactions,
      interactionIndex: indexInteractions(interactions, doc.width, doc.height),
      flow: buildRiverFlow(cached.fields.geometry, doc.riverFlowPaths ?? [], interactions),
    };
    cached.props = doc.props;
    cached.paths = doc.riverFlowPaths;
  }
  canvas.width = width;
  canvas.height = height;
  const settings = waterSettings(doc),
    data = cached.image.data;
  data.fill(0);
  // The coverage remains density 16. A separate bounded dynamic field avoids
  // evaluating every procedural layer at all 2.56 million export pixels.
  const dynamicDensity = cached.dynamicDensity,
    dw = doc.width * dynamicDensity,
    dh = doc.height * dynamicDensity;
  for (let y = 0; y < dh; y++)
    for (let x = 0; x < dw; x++) {
      const point = { x: (x + 0.5) / dynamicDensity, y: (y + 0.5) / dynamicDensity };
      const effect = sampleWaterEffects(
        cached.fields,
        settings,
        point,
        time ?? 0,
        options?.pixelsPerTile ?? doc.cellSize,
      );
      cached.dynamic[y * dw + x] =
        effect.surface + effect.shoreline + effect.foam + effect.interaction;
    }
  for (let py = 0; py < height; py++)
    for (let px = 0; px < width; px++) {
      const pixel = py * width + px,
        coverage = cached.pixels[pixel];
      if (!coverage) continue;
      const dx = Math.max(0, Math.min(dw - 1, ((px + 0.5) / density) * dynamicDensity - 0.5));
      const dy = Math.max(0, Math.min(dh - 1, ((py + 0.5) / density) * dynamicDensity - 0.5));
      const x0 = Math.floor(dx),
        y0 = Math.floor(dy),
        x1 = Math.min(dw - 1, x0 + 1),
        y1 = Math.min(dh - 1, y0 + 1);
      const u = dx - x0,
        v = dy - y0,
        dynamic = cached.dynamic;
      const light =
        (dynamic[y0 * dw + x0] * (1 - u) + dynamic[y0 * dw + x1] * u) * (1 - v) +
        (dynamic[y1 * dw + x0] * (1 - u) + dynamic[y1 * dw + x1] * u) * v;
      const index = pixel * 4;
      data[index] = cached.base[pixel * 3] + light;
      data[index + 1] = cached.base[pixel * 3 + 1] + light;
      data[index + 2] = cached.base[pixel * 3 + 2] + light;
      data[index + 3] = 255 * Math.min(1, coverage * 1.36);
    }
  ctx.putImageData(cached.image, 0, 0);
}
const waterCoverage = new WeakMap<
  HTMLCanvasElement,
  {
    terrain: LocationDocument['terrain'];
    water: LocationDocument['water'];
    width: number;
    height: number;
    pixels: Float64Array;
    base: Float32Array;
    dynamic: Float32Array;
    dynamicDensity: number;
    image: ImageData;
    fields: WaterFields;
    props: LocationDocument['props'];
    paths: LocationDocument['riverFlowPaths'];
  }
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

function indexInteractions(
  interactions: WaterInteraction[],
  width: number,
  height: number,
): Map<number, WaterInteraction[]> {
  const index = new Map<number, WaterInteraction[]>();
  for (const item of interactions) {
    const radius = Math.max(item.radiusX, item.radiusY) + 0.9;
    for (
      let y = Math.max(0, Math.floor(item.center.y - radius));
      y < Math.min(height, Math.ceil(item.center.y + radius));
      y++
    )
      for (
        let x = Math.max(0, Math.floor(item.center.x - radius));
        x < Math.min(width, Math.ceil(item.center.x + radius));
        x++
      ) {
        const key = y * width + x;
        const cell = index.get(key);
        if (cell) cell.push(item);
        else index.set(key, [item]);
      }
  }
  return index;
}
