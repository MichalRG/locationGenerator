import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { blankLocation, LocationHistory } from '../src/app/location';
import { MapSurface } from '../src/app/surface';

const output = vi.hoisted(() => ({
  layers: [] as Array<{ draw: ReturnType<typeof vi.fn> }>,
  base: vi.fn(),
  effects: vi.fn(),
  destroyed: vi.fn(),
}));
vi.mock('../src/app/art', async (original) => {
  const actual = await original<typeof import('../src/app/art')>();
  return {
    ...actual,
    painter: () => ({ ...actual.painter(), base: output.base, effects: output.effects }),
  };
});
vi.mock('../src/app/prop-sprites', async (original) => ({
  ...(await original<typeof import('../src/app/prop-sprites')>()),
  loadMapSprites: () => new Set<Promise<void>>(),
  loadPropSprite: vi.fn(),
}));
vi.mock('konva/lib/Core', () => ({
  default: {
    pixelRatio: 1,
    Shape: class {
      constructor(public config: { sceneFunc: (context: unknown) => void }) {}
    },
    Layer: class {
      shapes: Array<{ config: { sceneFunc: (context: unknown) => void } }> = [];
      draw = vi.fn(() => {
        const ctx = new Proxy({}, { get: () => () => {} });
        for (const shape of this.shapes) shape.config.sceneFunc({ _context: ctx });
      });
      constructor() {
        output.layers.push(this);
      }
      add(shape: { config: { sceneFunc: (context: unknown) => void } }) {
        this.shapes.push(shape);
      }
      getCanvas() {
        return { _canvas: {} };
      }
    },
    Stage: class {
      add() {}
      width = () => 800;
      height = () => 600;
      destroy = output.destroyed;
    },
  },
}));

const waterMap = () => ({
  ...blankLocation(8, 8, 'water'),
  animation: { enabled: true, water: true, lights: false },
});
const host = { clientWidth: 800, clientHeight: 600 } as HTMLDivElement;

describe('animation surface lifecycle', () => {
  let pending: Map<number, FrameRequestCallback>;
  let nextId: number;
  let motion: {
    matches: boolean;
    addEventListener: ReturnType<typeof vi.fn>;
    removeEventListener: ReturnType<typeof vi.fn>;
  };
  let preferenceChanged: () => void;
  function tick(time: number) {
    expect(pending.size, 'a requested frame must exist').toBeGreaterThan(0);
    const callbacks = [...pending.values()];
    pending.clear();
    callbacks.forEach((callback) => callback(time));
  }
  function preference(matches: boolean) {
    motion.matches = matches;
    preferenceChanged();
  }
  function lastWaterTime() {
    return output.base.mock.calls.at(-1)?.[3];
  }
  function lastLightTime() {
    return output.effects.mock.calls.at(-1)?.[3];
  }
  beforeEach(() => {
    vi.clearAllMocks();
    output.layers.length = 0;
    pending = new Map();
    nextId = 0;
    motion = {
      matches: false,
      addEventListener: vi.fn((_event: string, listener: () => void) => {
        preferenceChanged = listener;
      }),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal('matchMedia', () => motion);
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      pending.set(++nextId, callback);
      return nextId;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => pending.delete(id));
    vi.stubGlobal('document', {
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => ({ scale: vi.fn() }),
        toBlob: (callback: BlobCallback) => callback(new Blob(['png'], { type: 'image/png' })),
      }),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('redraws water and its lighting composite while leaving history and storage untouched', () => {
    const history = new LocationHistory(waterMap());
    const setItem = vi.fn();
    vi.stubGlobal('localStorage', { setItem });
    const surface = new MapSurface(host, history.current);
    tick(0);
    const [base, effects, overlay] = output.layers;
    const before = [
      base.draw.mock.calls.length,
      effects.draw.mock.calls.length,
      overlay.draw.mock.calls.length,
    ];
    tick(100);
    expect(base.draw.mock.calls.length).toBeGreaterThan(before[0]);
    expect(effects.draw.mock.calls.length).toBeGreaterThan(before[1]);
    expect(overlay.draw.mock.calls.length).toBe(before[2]);
    expect(lastWaterTime()).toBeTypeOf('number');
    expect(lastLightTime()).toBeUndefined();
    expect(history.canUndo).toBe(false);
    expect(history.current).toBe(surface.doc);
    expect(setItem).not.toHaveBeenCalled();
    surface.doc = Object.assign({}, surface.doc, {
      animation: { enabled: true, water: false, lights: false },
    });
    surface.draw();
    tick(200);
    expect(lastWaterTime()).toBeUndefined();
    expect(pending.size).toBe(0);
    surface.destroy();
  });

  it('starts on painting water and stops after removal or replacement with a dry map', () => {
    const wet = waterMap();
    const dry = { ...wet, terrain: blankLocation(wet.width, wet.height).terrain };
    const surface = new MapSurface(host, dry);
    tick(0);
    expect(pending.size).toBe(0);
    surface.doc = wet;
    surface.draw();
    tick(100);
    expect(pending.size).toBeGreaterThan(0);
    surface.doc = dry;
    surface.draw();
    tick(200);
    expect(pending.size).toBe(0);
    expect(lastWaterTime()).toBeUndefined();
    surface.doc = wet;
    surface.draw();
    tick(300);
    expect(pending.size).toBeGreaterThan(0);
    surface.doc = blankLocation(8, 8);
    surface.draw();
    tick(400);
    expect(pending.size).toBe(0);
    surface.destroy();
  });

  it('restores static channels on initial and live reduced motion and resumes only permitted channels', () => {
    const doc = {
      ...waterMap(),
      props: [{ id: 'fire', kind: 'fire-pit' as const, x: 3, y: 3, rotation: 0 }],
      animation: { enabled: true, water: true, lights: true },
    };
    const before = JSON.stringify(doc);
    motion.matches = true;
    const surface = new MapSurface(host, doc);
    tick(0);
    expect(lastWaterTime()).toBeUndefined();
    expect(lastLightTime()).toBeUndefined();
    expect(pending.size).toBe(0);
    preference(false);
    tick(100);
    expect(lastWaterTime()).toBeTypeOf('number');
    expect(lastLightTime()).toBeTypeOf('number');
    preference(true);
    tick(200);
    expect(lastWaterTime()).toBeUndefined();
    expect(lastLightTime()).toBeUndefined();
    expect(pending.size).toBe(0);
    expect(JSON.stringify(doc)).toBe(before);
    surface.doc = Object.assign({}, doc, { animation: { ...doc.animation, lights: false } });
    surface.draw();
    tick(300);
    preference(false);
    tick(400);
    expect(lastWaterTime()).toBeTypeOf('number');
    expect(lastLightTime()).toBeUndefined();
    surface.destroy();
  });

  it('stops after settings changes or the last flickering source is removed and cleans up on destroy', () => {
    const doc = {
      ...waterMap(),
      props: [{ id: 'fire', kind: 'fire-pit' as const, x: 3, y: 3, rotation: 0 }],
      animation: { enabled: true, water: false, lights: true },
    };
    const surface = new MapSurface(host, doc);
    tick(0);
    tick(100);
    const [base] = output.layers;
    const baseCount = base.draw.mock.calls.length;
    tick(200);
    expect(base.draw.mock.calls.length).toBe(baseCount);
    surface.doc = Object.assign({}, doc, { animation: { ...doc.animation, enabled: false } });
    surface.draw();
    tick(300);
    expect(pending.size).toBe(0);
    expect(lastLightTime()).toBeUndefined();
    surface.doc = doc;
    surface.draw();
    tick(400);
    expect(pending.size).toBeGreaterThan(0);
    surface.doc = { ...doc, props: [] };
    surface.draw();
    tick(500);
    expect(pending.size).toBe(0);
    surface.doc = doc;
    surface.draw();
    tick(600);
    expect(pending.size).toBeGreaterThan(0);
    surface.destroy();
    expect(pending.size).toBe(0);
    expect(motion.removeEventListener).toHaveBeenCalledWith('change', preferenceChanged);
    expect(output.destroyed).toHaveBeenCalledOnce();
  });

  it('exports static water and lights during preview and resumes subsequent preview frames', async () => {
    const doc = {
      ...waterMap(),
      props: [{ id: 'fire', kind: 'fire-pit' as const, x: 3, y: 3, rotation: 0 }],
      animation: { enabled: true, water: true, lights: true },
    };
    const original = JSON.stringify(doc);
    const surface = new MapSurface(host, doc);
    tick(100);
    expect(lastWaterTime()).toBeTypeOf('number');
    expect(lastLightTime()).toBeTypeOf('number');
    const first = await surface.exportPng(false);
    expect(first.type).toBe('image/png');
    expect(lastWaterTime()).toBeUndefined();
    expect(lastLightTime()).toBeUndefined();
    tick(500);
    expect(lastWaterTime()).toBeTypeOf('number');
    expect(lastLightTime()).toBeTypeOf('number');
    await surface.exportPng(false);
    expect(lastWaterTime()).toBeUndefined();
    expect(lastLightTime()).toBeUndefined();
    expect(JSON.stringify(doc)).toBe(original);
    expect(pending.size).toBeGreaterThan(0);
    surface.destroy();
  });
});
