import { describe, expect, it } from 'vitest';
import { ElevationStroke } from '../src/app/elevation';
import {
  blankLocation,
  decodeLocation,
  encodeLocation,
  maxElevation,
  Point,
} from '../src/app/location';

describe('elevation brush', () => {
  it('raises a rounded hill that falls smoothly to ground level', () => {
    const doc = blankLocation(10, 10);
    const center = { x: 4.5, y: 4.5 };
    const stroke = new ElevationStroke(doc, 'Raise', 2.5);
    const hill = stroke.apply(center, center)!;
    expect(hill[44]).toBe(1);
    expect(hill[43]).toBe(hill[45]);
    expect(hill[43]).toBeGreaterThan(hill[42]);
    expect(hill[42]).toBeGreaterThan(0);
    expect(hill[41]).toBe(0);
    expect(stroke.apply(center, center, hill)).toBeUndefined();
    const higher = new ElevationStroke({ ...doc, elevation: hill }, 'Raise', 2.5).apply(
      center,
      center,
      hill,
    )!;
    expect(higher[44]).toBe(2);
    expect(hill[44]).toBe(1);
  });

  it('gives the same heights when a straight drag arrives in several pointer events', () => {
    const doc = blankLocation(12, 12);
    const start: Point = { x: 1.5, y: 2.5 };
    const middle: Point = { x: 4.5, y: 4.5 };
    const end: Point = { x: 7.5, y: 6.5 };
    const single = new ElevationStroke(doc, 'Raise', 2.5).apply(start, end);
    const streamed = new ElevationStroke(doc, 'Raise', 2.5);
    expect(streamed.apply(middle, end, streamed.apply(start, middle))).toEqual(single);
  });

  it('lowers or flattens hills without leaving the map or exceeding height limits', () => {
    const doc = blankLocation(8, 8);
    const center = { x: 0.5, y: 0.5 };
    expect(new ElevationStroke(doc, 'Lower', 2.5).apply(center, center)).toBeUndefined();
    doc.elevation = Array<number>(64).fill(maxElevation);
    expect(
      new ElevationStroke(doc, 'Raise', 2.5).apply(center, center, doc.elevation),
    ).toBeUndefined();
    const lower = new ElevationStroke(doc, 'Lower', 2.5).apply(center, center, doc.elevation)!;
    expect(lower[0]).toBe(maxElevation - 1);
    const flat = new ElevationStroke(doc, 'Flatten', 2.5).apply(center, center, doc.elevation)!;
    expect(flat[0]).toBe(0);
    expect(flat[1]).toBeGreaterThan(0);
    expect(flat[7]).toBe(maxElevation);
    expect(flat).toHaveLength(64);
  });

  it('round-trips an elevation map and rejects dimensions or heights outside its limits', () => {
    const doc = blankLocation(8, 8);
    const point = { x: 3.5, y: 3.5 };
    doc.elevation = new ElevationStroke(doc, 'Raise', 2.5).apply(point, point);
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    expect(() => decodeLocation(JSON.stringify({ ...doc, elevation: [0] }))).toThrow();
    const invalid = [...doc.elevation!];
    invalid[3] = 15;
    expect(() => decodeLocation(JSON.stringify({ ...doc, elevation: invalid }))).toThrow();
  });
});
