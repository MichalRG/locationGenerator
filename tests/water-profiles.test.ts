import { describe, expect, it, vi } from 'vitest';
import { blankLocation, Prop, waterSamplesPerTile } from '../src/app/location';
import { paintWaterStroke } from '../src/app/water-art';
import {
  alpha,
  pixel,
  pool,
  profiles,
  river,
  samePixels,
  waterCanvas,
  waterModule,
  WaterDocument,
} from './fixtures/water-fixtures';

describe('composed water profile pixels', () => {
  it('renders distinct River Lake and Sea artwork and freezes all profiles at zero speed', () => {
    const target = waterCanvas();
    const doc = river();
    const outputs = profiles.map((profile) =>
      target.render({ ...doc, waterSettings: { profile } }, 2),
    );
    for (let i = 0; i < outputs.length; i++)
      for (let j = i + 1; j < outputs.length; j++) {
        expect(samePixels(outputs[i], outputs[j])).toBe(false);
        expect(samePixels(alpha(outputs[i]), alpha(outputs[j]))).toBe(true);
      }
    for (const profile of profiles) {
      const frozen = { ...doc, waterSettings: { profile, flowSpeed: 0 } };
      expect(samePixels(target.render(frozen, 0.1), target.render(frozen, 25))).toBe(true);
    }
  });

  it('shades fully covered shoreline water lighter than the fully covered deep interior', () => {
    for (const profile of profiles) {
      const doc = pool(profile);
      doc.waterSettings = {
        profile,
        flowSpeed: 0,
        waveIntensity: 0,
        foamIntensity: 0,
        turbulence: 0,
      };
      const target = waterCanvas();
      const image = target.render(doc);
      const near = pixel(image, target.canvas, doc, { x: 1.6, y: 6 });
      const deep = pixel(image, target.canvas, doc, { x: 6, y: 6 });
      expect(near[3]).toBe(255);
      expect(deep[3]).toBe(255);
      const brightness = (p: number[]) => p[0] + p[1] + p[2];
      expect(brightness(near), profile).toBeGreaterThan(brightness(deep));
    }
  });

  it('preserves deterministic water coverage over partial channels islands disconnected regions and map edges', () => {
    const dry = blankLocation(12, 12);
    const partial = {
      ...dry,
      water: paintWaterStroke(dry, { x: 0, y: 3 }, { x: 11.9, y: 8 }, 0.2)!,
    };
    expect(partial.water.some((mask) => mask > 0)).toBe(true);
    const island = pool();
    island.terrain[6 * island.width + 6] = 'grass';
    const full = blankLocation(12, 12, 'water');
    for (const fixture of [dry, partial, island, river(), full])
      for (const profile of profiles) {
        const doc: WaterDocument = { ...fixture, waterSettings: { profile } };
        const before = JSON.stringify(doc);
        const target = waterCanvas();
        const still = target.render(doc);
        const first = target.render(doc, 0.4);
        const second = target.render(doc, 5);
        expect(samePixels(alpha(first), alpha(still))).toBe(true);
        expect(samePixels(alpha(second), alpha(still))).toBe(true);
        expect(samePixels(target.render(doc), still)).toBe(true);
        expect(samePixels(target.render(doc, 0.4), first)).toBe(true);
        expect(JSON.stringify(doc)).toBe(before);
        if (fixture === dry) expect(alpha(first).every((v) => v === 0)).toBe(true);
        else expect(alpha(first).some((v) => v > 0)).toBe(true);
        if (fixture === island)
          expect(pixel(first, target.canvas, doc, { x: 6.5, y: 6.5 })[3]).toBe(0);
      }
  });

  it('responds locally to rock boat and bridge transforms without changing painted coverage', () => {
    const doc = pool('sea');
    const target = waterCanvas();
    const baseline = target.render(doc, 2);
    for (const kind of ['rock', 'rowboat', 'wooden-bridge'] as const) {
      const prop: Prop = { id: 'obstacle', kind, x: 5, y: 5, rotation: 20 };
      const original = target.render({ ...doc, props: [prop] }, 2);
      expect(samePixels(original, baseline), kind).toBe(false);
      for (const transform of [
        { x: 7 },
        { y: 7 },
        { rotation: 110 },
        { scaleX: 2 },
        { scaleY: 2 },
      ]) {
        const moved = target.render({ ...doc, props: [{ ...prop, ...transform }] }, 2);
        expect(samePixels(moved, original), `${kind} ${JSON.stringify(transform)}`).toBe(false);
        expect(samePixels(alpha(moved), alpha(baseline))).toBe(true);
        expect(pixel(moved, target.canvas, doc, { x: 10, y: 10 })).toEqual(
          pixel(baseline, target.canvas, doc, { x: 10, y: 10 }),
        );
      }
      expect(samePixels(alpha(original), alpha(baseline))).toBe(true);
      expect(samePixels(target.render(doc, 2), baseline)).toBe(true);
    }
  });

  it('refreshes settings guidance obstacles and zoom at fixed time while restoring close-up detail', () => {
    const doc = river();
    const target = waterCanvas();
    const before = JSON.stringify(doc);
    const close = target.render(doc, 2, 64);
    const distant = target.render(doc, 2, 4);
    expect(samePixels(distant, close)).toBe(false);
    expect(samePixels(alpha(distant), alpha(close))).toBe(true);
    expect(samePixels(target.render(doc, 2, 64), close)).toBe(true);
    const still: WaterDocument = {
      ...doc,
      waterSettings: {
        profile: 'lake',
        flowSpeed: 0,
        waveIntensity: 0,
        foamIntensity: 0,
        turbulence: 0,
      },
    };
    expect(samePixels(target.render(still, 2, 4), target.render(still, 2, 64))).toBe(true);
    expect(
      samePixels(target.render({ ...doc, waterSettings: { profile: 'sea' } }, 2, 64), close),
    ).toBe(false);
    const reversed: WaterDocument = {
      ...doc,
      riverFlowPaths: doc.riverFlowPaths!.map((p) => ({ ...p, points: [...p.points].reverse() })),
    };
    expect(samePixels(target.render(reversed, 2, 64), close)).toBe(false);
    expect(
      samePixels(
        target.render(
          { ...doc, props: [{ id: 'rock', kind: 'rock', x: 3.5, y: 5, rotation: 0 }] },
          2,
          64,
        ),
        close,
      ),
    ).toBe(false);
    expect(JSON.stringify(doc)).toBe(before);
  });

  it('reuses static occupancy across time and zoom but refreshes it after terrain and mask edits', async () => {
    const module = (await waterModule('water-geometry')) as {
      buildWaterGeometry(doc: WaterDocument): unknown;
    };
    expect(module.buildWaterGeometry).toBeTypeOf('function');
    const construction = vi.spyOn(module, 'buildWaterGeometry');
    const doc = pool();
    const target = waterCanvas();
    try {
      target.render(doc, 1);
      const initialBuilds = construction.mock.calls.length;
      const initialAllocations = target.allocations();
      expect(initialBuilds).toBeGreaterThan(0);
      expect(initialAllocations).toBeGreaterThan(0);
      target.render(doc, 2);
      target.render(doc, 3, 4);
      expect(construction.mock.calls.length).toBe(initialBuilds);
      expect(target.allocations(), 'time-only updates reuse the output image buffer').toBe(
        initialAllocations,
      );
      const dry = { ...doc, terrain: blankLocation(doc.width, doc.height).terrain };
      expect(alpha(target.render(dry, 3)).every((v) => v === 0)).toBe(true);
      const water = Array<number>(doc.terrain.length).fill(0);
      const fullMask = 2 ** (waterSamplesPerTile ** 2) - 1;
      water[doc.width + 1] = fullMask;
      expect(alpha(target.render({ ...dry, water }, 3)).some((v) => v > 0)).toBe(true);
      expect(construction.mock.calls.length).toBeGreaterThan(initialBuilds);
    } finally {
      construction.mockRestore();
    }
  });
});
