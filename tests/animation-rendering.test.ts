import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { painter } from '../src/app/art';
import { blankLocation, LocationDocument, Prop } from '../src/app/location';
import { lightSettings } from '../src/app/lighting';

// Record canvas drawing output, including bitmap content and gradient stops. No painter mocks.
function digest(values: ArrayLike<number>): number {
  let hash = 2166136261;
  for (let i = 0; i < values.length; i++) hash = Math.imul(hash ^ values[i], 16777619);
  return hash >>> 0;
}
function recordingCanvas() {
  let width = 0,
    height = 0;
  const commands: unknown[] = [];
  const state: Record<string, unknown> = {};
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
        return (image: ImageData) =>
          commands.push(['bitmap', image.width, image.height, digest(image.data)]);
      if (key.startsWith('create') && key.endsWith('Gradient'))
        return (...args: unknown[]) => {
          const gradient: unknown[] = [key, ...args];
          return { stops: gradient, addColorStop: (...stop: unknown[]) => gradient.push(stop) };
        };
      if (key === 'drawImage')
        return (image: { commands?: unknown[] }, ...args: unknown[]) => {
          commands.push(['drawImage', structuredClone(image.commands ?? []), ...args]);
        };
      if (key in target) return target[key];
      return (...args: unknown[]) => {
        commands.push([key, ...args]);
      };
    },
    set(target, key: string, value) {
      target[key] = value;
      const recorded = value && typeof value === 'object' && 'stops' in value ? value.stops : value;
      commands.push(['set', key, structuredClone(recorded)]);
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { canvas: canvas as unknown as HTMLCanvasElement, ctx, commands };
}
type AnimatedPainter = ReturnType<typeof painter> & {
  base(ctx: CanvasRenderingContext2D, doc: LocationDocument, ghost?: Prop, time?: number): void;
  animates(doc: LocationDocument, channel?: 'water' | 'lights'): boolean;
};
const wetMap = () => ({
  ...blankLocation(8, 8, 'water'),
  animation: { enabled: true, water: true, lights: true },
});
const fire: Prop = { id: 'fire', kind: 'fire-pit', x: 3, y: 3, rotation: 0 };
function effects(doc: LocationDocument, time?: number) {
  const target = recordingCanvas();
  painter().effects(target.ctx, doc, false, time);
  return target.commands;
}
// Ignore only texture pixel content when comparing the rest of the composition.
function withoutTexture(commands: unknown[]): unknown {
  return commands.map((value) =>
    Array.isArray(value)
      ? value[0] === 'bitmap'
        ? value.slice(0, 3)
        : withoutTexture(value)
      : value,
  );
}

beforeEach(() => vi.stubGlobal('document', { createElement: () => recordingCanvas().canvas }));
afterEach(() => vi.unstubAllGlobals());

describe('map animation rendering', () => {
  it('independently gates water and lights and preserves child choices when master is off', () => {
    const paint = painter() as AnimatedPainter;
    for (const enabled of [false, true])
      for (const water of [false, true])
        for (const lights of [false, true]) {
          const doc = { ...wetMap(), props: [fire], animation: { enabled, water, lights } };
          const before = JSON.stringify(doc);
          expect(paint.animates(doc, 'water')).toBe(enabled && water);
          expect(paint.animates(doc, 'lights')).toBe(enabled && lights);
          expect(paint.animates(doc)).toBe(enabled && (water || lights));
          expect(JSON.stringify(doc)).toBe(before);
        }
  });

  it('requires eligible water or an enabled nonzero flickering source', () => {
    const paint = painter() as AnimatedPainter;
    const dry = { ...blankLocation(8, 8), animation: { enabled: true, water: true, lights: true } };
    expect(paint.animates(dry)).toBe(false);
    expect(paint.animates({ ...dry, water: Array(dry.width * dry.height).fill(0) }, 'water')).toBe(
      false,
    );
    const water = Array<number>(dry.width * dry.height).fill(0);
    water[dry.width + 1] = 1;
    expect(paint.animates({ ...dry, water }, 'water')).toBe(true);
    for (const prop of [
      { ...fire, lit: false },
      { ...fire, lightIntensity: 0 },
      {
        ...fire,
        light: { ...lightSettings(fire), flicker: { enabled: false, amplitude: 0.1, speed: 1 } },
      },
      {
        ...fire,
        light: {
          ...lightSettings(fire),
          flicker: { ...lightSettings(fire).flicker, amplitude: 0 },
        },
      },
    ] as Prop[])
      expect(paint.animates({ ...dry, props: [prop] }, 'lights')).toBe(false);
    expect(paint.animates({ ...dry, props: [fire] }, 'lights')).toBe(true);
  });

  it('keeps animated water in the static composition order with floors shadows props and reordered layers', () => {
    const doc = wetMap();
    const decorated = {
      ...doc,
      floors: [
        {
          id: 'floor',
          material: 'wood' as const,
          outline: [
            { x: 1, y: 1 },
            { x: 4, y: 1 },
            { x: 4, y: 2 },
            { x: 1, y: 2 },
          ],
          holes: [],
        },
      ],
      paintedShadows: Array<number>(doc.width * doc.height).fill(0.3),
      props: [{ id: 'bridge', kind: 'wooden-bridge' as const, x: 3, y: 3, rotation: 0 }],
    };
    for (const layers of [decorated.layers, [...decorated.layers].reverse()]) {
      const map = { ...decorated, layers };
      const paint = painter() as AnimatedPainter;
      const target = recordingCanvas();
      paint.base(target.ctx, map);
      const still = structuredClone(target.commands);
      target.commands.length = 0;
      paint.base(target.ctx, map, undefined, 0.4);
      const moving = structuredClone(target.commands);
      expect(moving).not.toEqual(still);
      expect(withoutTexture(moving)).toEqual(withoutTexture(still));
      target.commands.length = 0;
      paint.base(target.ctx, map);
      expect(target.commands).toEqual(still);
      target.commands.length = 0;
      paint.base(target.ctx, map, undefined, 1.7);
      expect(target.commands).not.toEqual(still);
      expect(target.commands).not.toEqual(moving);
      expect(withoutTexture(target.commands)).toEqual(withoutTexture(still));
    }
  });

  it('renders steady visible lights and flames when light animation or master is disabled', () => {
    const map = { ...wetMap(), props: [fire] };
    const before = JSON.stringify(map.props);
    const still = effects(map);
    expect(still.length).toBeGreaterThan(0);
    expect(effects(map, 0.3)).not.toEqual(effects(map, 1.7));
    for (const animation of [
      { enabled: false, water: true, lights: true },
      { enabled: true, water: true, lights: false },
    ]) {
      const steady = { ...map, animation };
      expect(effects(steady, 0.3)).toEqual(still);
      expect(effects(steady, 1.7)).toEqual(still);
    }
    expect(JSON.stringify(map.props)).toBe(before);
    expect(effects({ ...map, props: [{ ...fire, lit: false }] }, 0.3)).not.toEqual(still);
  });
});
