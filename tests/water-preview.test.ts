import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { painter } from '../src/app/art';
import { Prop } from '../src/app/location';
import { MapSurface } from '../src/app/surface';
import { pool, profiles, recordingCanvas, river, WaterDocument } from './fixtures/water-fixtures';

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
      add(shape: { config: { sceneFunc: (context: unknown) => void } }) {
        this.shapes.push(shape);
      }
      draw() {
        for (const shape of this.shapes)
          shape.config.sceneFunc({ _context: recordingCanvas().ctx });
      }
      getCanvas() {
        return { _canvas: recordingCanvas().canvas };
      }
    },
    Stage: class {
      add() {}
      width = () => 800;
      height = () => 600;
      destroy() {}
    },
  },
}));

type WaterPainter = ReturnType<typeof painter> & {
  base(
    ctx: CanvasRenderingContext2D,
    doc: WaterDocument,
    ghost?: Prop,
    time?: number,
    options?: { pixelsPerTile: number },
  ): void;
};
function render(paint: WaterPainter, doc: WaterDocument, time?: number, pixelsPerTile = 48) {
  const target = recordingCanvas();
  paint.base(target.ctx, doc, undefined, time, { pixelsPerTile });
  return target.commands;
}

describe('water preview cache and pause integration', () => {
  let pending: Map<number, FrameRequestCallback>;
  let motion: {
    matches: boolean;
    addEventListener: ReturnType<typeof vi.fn>;
    removeEventListener: ReturnType<typeof vi.fn>;
  };
  let changed: () => void;
  beforeEach(() => {
    pending = new Map();
    let next = 0;
    motion = {
      matches: false,
      addEventListener: vi.fn((_name: string, listener: () => void) => {
        changed = listener;
      }),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal('document', { createElement: () => recordingCanvas().canvas });
    vi.stubGlobal('matchMedia', () => motion);
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      pending.set(++next, callback);
      return next;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => pending.delete(id));
  });
  afterEach(() => vi.unstubAllGlobals());
  function tick(time: number) {
    expect(pending.size).toBeGreaterThan(0);
    const callbacks = [...pending.values()];
    pending.clear();
    callbacks.forEach((callback) => callback(time));
  }

  it('refreshes composed painter output for water settings guidance and obstacles at the same timestamp', () => {
    const doc = river();
    doc.animation = { enabled: true, water: true, lights: false };
    const paint = painter() as WaterPainter;
    const initial = render(paint, doc, 2);
    const changes: WaterDocument[] = [
      { ...doc, waterSettings: { profile: 'sea' } },
      {
        ...doc,
        riverFlowPaths: doc.riverFlowPaths!.map((p) => ({ ...p, points: [...p.points].reverse() })),
      },
      { ...doc, props: [{ id: 'rock', kind: 'rock', x: 3.5, y: 5, rotation: 30 }] },
    ];
    for (const changed of changes) {
      expect(render(paint, changed, 2)).not.toEqual(initial);
      expect(render(paint, doc, 2)).toEqual(initial);
    }
    const distant = render(paint, doc, 2, 4);
    expect(distant).not.toEqual(initial);
    expect(render(paint, doc, 2, 48)).toEqual(initial);
  });

  it('freezes zero-speed water without stopping independent lights or discarding settings and guidance', () => {
    const doc = river();
    doc.animation = { enabled: true, water: true, lights: true };
    doc.waterSettings = { profile: 'river', flowSpeed: 0 };
    doc.props = [{ id: 'fire', kind: 'fire-pit', x: 6, y: 6, rotation: 0 }];
    const before = JSON.stringify(doc);
    const paint = painter() as WaterPainter;
    expect(render(paint, doc, 0.1)).toEqual(render(paint, doc, 5));
    expect(paint.animates(doc, 'lights')).toBe(true);
    const lighting = (t: number) => {
      const target = recordingCanvas();
      paint.effects(target.ctx, doc, false, t);
      return target.commands;
    };
    expect(lighting(0.1)).not.toEqual(lighting(5));
    for (const animation of [
      { enabled: false, water: true, lights: true },
      { enabled: true, water: false, lights: true },
    ]) {
      const paused = {
        ...doc,
        waterSettings: { profile: 'river' as const, flowSpeed: 65 },
        animation,
      };
      expect(render(paint, paused, 1)).toEqual(render(paint, paused, 8));
    }
    expect(JSON.stringify(doc)).toBe(before);
  });

  it('pauses on reduced motion and exports identical static water after preview time and zoom changes', async () => {
    for (const profile of profiles) {
      const doc = pool(profile);
      doc.animation = { enabled: true, water: true, lights: false };
      const before = JSON.stringify(doc);
      const surface = new MapSurface(
        { clientWidth: 800, clientHeight: 600 } as HTMLDivElement,
        doc,
      );
      try {
        tick(100);
        expect(pending.size).toBeGreaterThan(0);
        const first = await surface.exportPng(false);
        surface.zoom = 0.25;
        surface.draw();
        tick(10_000);
        const second = await surface.exportPng(false);
        expect(await second.text()).toEqual(await first.text());
        motion.matches = true;
        changed();
        tick(10_100);
        expect(pending.size).toBe(0);
        const paused = await surface.exportPng(false);
        expect(await paused.text()).toEqual(await first.text());
        expect(JSON.stringify(doc)).toBe(before);
        motion.matches = false;
        changed();
        tick(10_200);
        expect(pending.size).toBeGreaterThan(0);
      } finally {
        surface.destroy();
      }
    }
  });
});
