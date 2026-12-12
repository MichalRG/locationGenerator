import { expect } from 'vitest';
import * as location from '../../src/app/location';
import { drawWater } from '../../src/app/water-art';

export type Profile = 'river' | 'lake' | 'sea';
export interface Settings {
  profile: Profile;
  flowSpeed: number;
  waveIntensity: number;
  foamIntensity: number;
  turbulence: number;
  windDirection: number;
}
export interface FlowPath {
  id: string;
  points: location.Point[];
}
export type WaterDocument = location.LocationDocument & {
  waterSettings?: Partial<Settings>;
  riverFlowPaths?: FlowPath[];
};
export const profiles: Profile[] = ['river', 'lake', 'sea'];
export const defaults: Record<Profile, Settings> = {
  river: {
    profile: 'river',
    flowSpeed: 65,
    waveIntensity: 25,
    foamIntensity: 35,
    turbulence: 30,
    windDirection: 90,
  },
  lake: {
    profile: 'lake',
    flowSpeed: 15,
    waveIntensity: 15,
    foamIntensity: 5,
    turbulence: 5,
    windDirection: 90,
  },
  sea: {
    profile: 'sea',
    flowSpeed: 45,
    waveIntensity: 65,
    foamIntensity: 60,
    turbulence: 25,
    windDirection: 90,
  },
};
export function resolve(doc: WaterDocument): Settings {
  const fn = (location as unknown as { waterSettings?: (doc: WaterDocument) => Settings })
    .waterSettings;
  expect(fn, 'public waterSettings resolver').toBeTypeOf('function');
  return fn!(doc);
}
export function pool(profile: Profile = 'lake'): WaterDocument {
  const doc: WaterDocument = location.blankLocation(12, 12);
  for (let y = 1; y < doc.height - 1; y++)
    for (let x = 1; x < doc.width - 1; x++) doc.terrain[y * doc.width + x] = 'water';
  doc.waterSettings = { profile };
  return doc;
}
// Wide L channel with a branch and a separately guided, disconnected region.
export function river(): WaterDocument {
  const doc: WaterDocument = location.blankLocation(16, 16);
  for (let y = 0; y < doc.height; y++)
    for (let x = 0; x < doc.width; x++)
      if (
        (x >= 2 && x < 5 && y >= 1 && y < 12) ||
        (y >= 9 && y < 12 && x >= 2 && x < 12) ||
        (x >= 9 && x < 12 && y >= 3 && y < 12) ||
        (x >= 13 && x < 16)
      )
        doc.terrain[y * doc.width + x] = 'water';
  doc.waterSettings = { profile: 'river' };
  doc.riverFlowPaths = [
    {
      id: 'main',
      points: [
        { x: 3.5, y: 2 },
        { x: 3.5, y: 10.5 },
        { x: 10.5, y: 10.5 },
      ],
    },
    {
      id: 'branch',
      points: [
        { x: 3.5, y: 10.5 },
        { x: 10.5, y: 10.5 },
        { x: 10.5, y: 4 },
      ],
    },
    {
      id: 'independent',
      points: [
        { x: 14.5, y: 2 },
        { x: 14.5, y: 13 },
      ],
    },
  ];
  return doc;
}
export function waterCanvas() {
  let pixels = new Uint8ClampedArray();
  let allocations = 0;
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => ({
      createImageData: (width: number, height: number) => {
        allocations++;
        return { width, height, data: new Uint8ClampedArray(width * height * 4) };
      },
      putImageData: (image: ImageData) => {
        pixels = image.data.slice();
      },
    }),
  } as unknown as HTMLCanvasElement;
  const render = drawWater as (
    canvas: HTMLCanvasElement,
    doc: WaterDocument,
    time?: number,
    options?: { pixelsPerTile: number },
  ) => void;
  return {
    canvas,
    allocations: () => allocations,
    render(doc: WaterDocument, time?: number, pixelsPerTile = 48) {
      render(canvas, doc, time, { pixelsPerTile });
      return pixels.slice();
    },
  };
}
export const alpha = (data: Uint8ClampedArray) => data.filter((_, i) => i % 4 === 3);
export const samePixels = (a: Uint8ClampedArray, b: Uint8ClampedArray) =>
  a.length === b.length && a.every((value, i) => value === b[i]);
export function pixel(
  data: Uint8ClampedArray,
  canvas: HTMLCanvasElement,
  doc: WaterDocument,
  point: location.Point,
) {
  const x = Math.floor((point.x * canvas.width) / doc.width);
  const y = Math.floor((point.y * canvas.height) / doc.height);
  return Array.from(data.slice((y * canvas.width + x) * 4, (y * canvas.width + x) * 4 + 4));
}

// The planned pure APIs are loaded lazily so absent modules produce a named
// assertion failure, rather than a collection error hiding the other tests.
const modules = import.meta.glob('../../src/app/water-{geometry,flow,effects}.ts');
export async function waterModule(module: string): Promise<Record<string, unknown>> {
  const load = modules[`../../src/app/${module}.ts`];
  expect(load, `planned public ${module} module`).toBeTypeOf('function');
  return (await load!()) as Record<string, unknown>;
}
async function publicFunction(
  name: string,
  module: string,
): Promise<(...args: unknown[]) => unknown> {
  const exports = await waterModule(module);
  expect(exports[name], `public ${name}`).toBeTypeOf('function');
  return exports[name] as (...args: unknown[]) => unknown;
}
// Surface is the combined animated surface luminance (including waves and
// currents); wave/current/turbulence expose its independently tunable parts.
// Other contributions are scalar magnitudes/luminance changes; velocity is in map
// coordinates (positive y points down). This is a behavioral sampling contract,
// independent of storage layout, raster resolution or the propagation algorithm.
export interface EffectSample {
  surface: number;
  shoreline: number;
  foam: number;
  interaction: number;
  current: number;
  wave: number;
  turbulence: number;
  velocity: location.Point;
}
export async function effects(doc: WaterDocument) {
  const buildGeometry = await publicFunction('buildWaterGeometry', 'water-geometry');
  const deriveInteractions = await publicFunction('deriveWaterInteractions', 'water-geometry');
  const buildFlow = await publicFunction('buildRiverFlow', 'water-flow');
  const sample = await publicFunction('sampleWaterEffects', 'water-effects');
  const geometry = buildGeometry(doc);
  const interactions = deriveInteractions(doc);
  const flow = buildFlow(geometry, doc.riverFlowPaths ?? [], interactions);
  const fields = { geometry, interactions, flow };
  const effective = resolve(doc);
  return (
    point: location.Point,
    time: number,
    settings: Settings = effective,
    pixelsPerTile = 48,
  ): EffectSample => sample(fields, settings, point, time, pixelsPerTile) as EffectSample;
}
export const length = (p: location.Point) => Math.hypot(p.x, p.y);
export const times = Array.from({ length: 64 }, (_, i) => i * 0.37);
export const points = Array.from({ length: 36 }, (_, i) => ({
  x: 1.5 + (i % 6) * 1.6,
  y: 1.5 + Math.floor(i / 6) * 1.6,
}));

// Records real painter output, including the water bitmap, without native canvas.
export function recordingCanvas() {
  const commands: unknown[] = [];
  const state: Record<string, unknown> = {};
  let width = 0,
    height = 0;
  const canvas = {
    get width() {
      return width;
    },
    set width(value: number) {
      width = value;
      commands.length = 0;
    },
    get height() {
      return height;
    },
    set height(value: number) {
      height = value;
      commands.length = 0;
    },
    commands,
    getContext: () => ctx,
    toBlob: (callback: BlobCallback) =>
      callback(new Blob([JSON.stringify(commands)], { type: 'image/png' })),
  };
  const ctx = new Proxy(state, {
    get(target, key: string) {
      if (key === 'canvas') return canvas;
      if (key === 'createImageData' || key === 'getImageData')
        return (...args: number[]) => {
          const [w, h] = key === 'getImageData' ? args.slice(2) : args;
          return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
        };
      if (key === 'putImageData')
        return (image: ImageData) => {
          let hash = 2166136261;
          for (const value of image.data) hash = Math.imul(hash ^ value, 16777619);
          commands.push(['bitmap', image.width, image.height, hash >>> 0]);
        };
      if (key.startsWith('create') && key.endsWith('Gradient'))
        return (...args: unknown[]) => {
          const stops: unknown[] = [key, ...args];
          return { stops, addColorStop: (...stop: unknown[]) => stops.push(stop) };
        };
      if (key === 'drawImage')
        return (image: { commands?: unknown[] }, ...args: unknown[]) =>
          commands.push(['drawImage', structuredClone(image.commands ?? []), ...args]);
      if (key in target) return target[key];
      return (...args: unknown[]) => commands.push([key, ...args]);
    },
    set(target, key: string, value) {
      target[key] = value;
      commands.push([
        'set',
        key,
        structuredClone(
          value && typeof value === 'object' && 'stops' in value ? value.stops : value,
        ),
      ]);
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { canvas: canvas as unknown as HTMLCanvasElement, ctx, commands };
}
