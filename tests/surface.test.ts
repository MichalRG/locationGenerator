import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { maxCanvasPixels, boundedCanvasDensity } from '../src/app/canvas-limits';
import { blankLocation } from '../src/app/location';
import { MapSurface } from '../src/app/surface';

const mocks = vi.hoisted(() => ({
  layers: [] as Array<ReturnType<typeof vi.fn>>,
  loadMapSprites: vi.fn(),
}));

vi.mock('konva/lib/Core', () => ({
  default: {
    Layer: class {
      draw = vi.fn();
      add() {}
      constructor() {
        mocks.layers.push(this.draw);
      }
    },
    Shape: class {},
    Stage: class {
      add() {}
      destroy() {}
      width = () => 800;
      height = () => 600;
    },
  },
}));
vi.mock('../src/app/art', () => ({
  painter: () => ({ animates: () => false, invalidateSprites: vi.fn() }),
}));
vi.mock('../src/app/prop-sprites', () => ({
  loadMapSprites: mocks.loadMapSprites,
  loadPropSprite: vi.fn(),
}));

describe('map surface rendering', () => {
  let frame: FrameRequestCallback;
  const host = { clientWidth: 800, clientHeight: 600 } as HTMLDivElement;

  beforeEach(() => {
    mocks.layers.length = 0;
    vi.clearAllMocks();
    mocks.loadMapSprites.mockReturnValue(new Set());
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frame = callback;
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
  });

  afterEach(() => vi.unstubAllGlobals());

  it('only redraws the overlay when the marquee or cursor moves', () => {
    const surface = new MapSurface(host, blankLocation());
    const [base, effects, overlay] = mocks.layers;
    frame(0);
    surface.preview = { marquee: { x: 2, y: 1, width: 3, height: 4 } };
    surface.draw();
    frame(16);
    surface.preview = { cursor: { point: { x: 1, y: 2 }, size: 1 } };
    surface.draw();
    frame(32);
    expect(base).toHaveBeenCalledTimes(1);
    expect(effects).toHaveBeenCalledTimes(1);
    expect(overlay).toHaveBeenCalledTimes(3);

    surface.pan(3, 5);
    frame(48);
    expect(base).toHaveBeenCalledTimes(2);
    expect(effects).toHaveBeenCalledTimes(2);
    surface.doc = { ...surface.doc, terrain: [...surface.doc.terrain] };
    surface.draw();
    frame(64);
    expect(base).toHaveBeenCalledTimes(3);
    surface.destroy();
  });

  it('redraws the base when an opening map sprite finishes loading', async () => {
    let finish!: () => void;
    const pending = new Promise<void>((resolve) => (finish = resolve));
    mocks.loadMapSprites.mockReturnValue(new Set([pending]));
    const surface = new MapSurface(host, blankLocation());
    frame(0);
    const [base, effects] = mocks.layers;
    finish();
    await pending;
    frame(16);
    expect(base).toHaveBeenCalledTimes(2);
    expect(effects).toHaveBeenCalledTimes(2);
    surface.destroy();
  });

  it('rejects oversized export before requesting sprites or creating a canvas', async () => {
    const createElement = vi.fn();
    vi.stubGlobal('document', { createElement });
    const surface = new MapSurface(host, blankLocation(100, 100));
    mocks.loadMapSprites.mockClear();
    await expect(surface.exportPng(false)).rejects.toThrow('4800 × 4800 PNG');
    expect(mocks.loadMapSprites).not.toHaveBeenCalled();
    expect(createElement).not.toHaveBeenCalled();
    surface.destroy();
  });

  it('keeps terrain and track density within the canvas area at the maximum map size', () => {
    expect(boundedCanvasDensity(34, 24, 48)).toBe(48);
    const density = boundedCanvasDensity(100, 100, 48);
    expect((100 * density) ** 2).toBeLessThanOrEqual(maxCanvasPixels);
    expect((100 * (density + 1)) ** 2).toBeGreaterThan(maxCanvasPixels);
  });
});
