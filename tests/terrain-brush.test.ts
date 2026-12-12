import { describe, expect, it } from 'vitest';
import { blankLocation, decodeLocation, encodeLocation, fullWaterTile } from '../src/app/location';
import { paintFreehandTerrain, terrainStrokeMasks } from '../src/app/terrain-brush';
import { paintWaterStroke } from '../src/app/water-art';

const center = { x: 2.5, y: 2.5 };
const index = 2 * 8 + 2;

describe('freehand terrain painting', () => {
  it('paints across tile boundaries and preserves the terrain outside the stroke', () => {
    const doc = blankLocation(8, 8);
    const next = paintFreehandTerrain(doc, center, { x: 5.5, y: 5.5 }, 0.5, 'sand', false);

    expect(next.terrain).toBe(doc.terrain);
    expect(next.terrainPaint?.[index]?.[0]).toEqual(['sand', expect.any(Number)]);
    expect(next.terrainPaint?.[index]?.[0][1]).toBeLessThan(fullWaterTile);
    expect(next.terrainPaint?.[5 * 8 + 5]?.[0][0]).toBe('sand');
    expect(next.terrainPaint?.[2 * 8 + 5]).toBeUndefined();
    expect(decodeLocation(encodeLocation(next))).toEqual(next);
    expect(paintFreehandTerrain(next, center, { x: 5.5, y: 5.5 }, 0.5, 'sand', false)).toBe(next);
  });

  it('replaces only the painted portion of an existing freehand material', () => {
    const doc = blankLocation(8, 8);
    const outer = terrainStrokeMasks(doc, center, center, 0.5).get(index)!;
    const inner = terrainStrokeMasks(doc, center, center, 0.25).get(index)!;
    const dirt = paintFreehandTerrain(doc, center, center, 0.5, 'dirt', false);
    const next = paintFreehandTerrain(dirt, center, center, 0.25, 'wood', true);

    expect(next.terrainPaint?.[index]).toEqual([
      ['dirt', outer & ~inner],
      ['wood', inner, true],
    ]);
    expect(dirt.terrainPaint?.[index]).toEqual([['dirt', outer]]);
    expect(() =>
      decodeLocation(
        encodeLocation({
          ...next,
          terrainPaint: {
            [index]: [
              ['dirt', inner],
              ['sand', inner],
            ],
          },
        }),
      ),
    ).toThrow('not a valid version 1 location project');
  });

  it('trims painted water and whole water tiles with a fractional brush', () => {
    const doc = blankLocation(8, 8);
    const small = paintWaterStroke(doc, center, center, 0.25)!;
    const wide = paintWaterStroke(doc, center, center, 0.5)!;
    expect(small[index]).toBeGreaterThan(0);
    expect(small[index]).toBeLessThan(wide[index]);
    const painted = { ...doc, water: wide };
    const trimmed = paintFreehandTerrain(painted, center, center, 0.25, 'grass', false);
    expect(trimmed.water?.[index]).toBe(wide[index] & ~small[index]);
    expect(trimmed.terrainPaint?.[index]).toBeUndefined();

    doc.terrain[index] = 'water';
    const shaped = paintFreehandTerrain(doc, center, center, 0.25, 'sand', false);
    expect(shaped.terrain[index]).toBe('sand');
    expect(shaped.water?.[index]).toBe(fullWaterTile & ~small[index]);
    expect(doc.terrain[index]).toBe('water');
  });
});
