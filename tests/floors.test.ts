import { describe, expect, it } from 'vitest';
import { floorRegions, hitsFloor } from '../src/app/floors';
import { blankLocation, decodeLocation, encodeLocation, Point, Wall } from '../src/app/location';

function wallsFor(points: Point[], name = 'wall'): Wall[] {
  return points.map((start, i) => ({
    id: name + '-' + i,
    start,
    end: points[(i + 1) % points.length],
  }));
}

const diamond = wallsFor([
  { x: 5, y: 1 },
  { x: 9, y: 5 },
  { x: 5, y: 9 },
  { x: 1, y: 5 },
]);

describe('floor fill', () => {
  it('fills one diamond on its diagonal walls without including adjacent corners', () => {
    const regions = floorRegions(diamond);
    expect(regions).toHaveLength(1);
    expect(regions[0].outline).toHaveLength(4);
    expect(hitsFloor(regions[0], { x: 5, y: 5 })).toBe(true);
    expect(hitsFloor(regions[0], { x: 2.4, y: 3.8 })).toBe(true);
    expect(hitsFloor(regions[0], { x: 2.4, y: 3.4 })).toBe(false);
  });

  it('joins endpoints with floating-point differences from angled wall drawing', () => {
    const crooked = [...diamond];
    crooked[0] = { ...crooked[0], end: { x: 9, y: 5.00000000001 } };
    expect(floorRegions(crooked)).toHaveLength(1);
  });

  it('refuses open outlines and fills a physically intersecting enclosure', () => {
    expect(floorRegions(diamond.slice(0, -1))).toEqual([]);
    const extended = diamond.map(({ id, start, end }) => {
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      return {
        id,
        start: { x: start.x - 0.1 * dx, y: start.y - 0.1 * dy },
        end: { x: end.x + 0.1 * dx, y: end.y + 0.1 * dy },
      };
    });
    const regions = floorRegions(extended);
    expect(regions).toHaveLength(1);
    expect(hitsFloor(regions[0], { x: 5, y: 5 })).toBe(true);
  });

  it('stops at a divider that intersects two wall segments', () => {
    const divider = { id: 'divider', start: { x: 3, y: 3 }, end: { x: 7, y: 7 } };
    const regions = floorRegions([...diamond, divider]);
    expect(regions).toHaveLength(2);
    const top = { x: 6, y: 4 };
    const bottom = { x: 4, y: 6 };
    expect(regions.find((region) => hitsFloor(region, top))).toBeDefined();
    expect(regions.find((region) => hitsFloor(region, bottom))).toBeDefined();
    expect(regions.find((region) => hitsFloor(region, top))).not.toBe(
      regions.find((region) => hitsFloor(region, bottom)),
    );
  });

  it('keeps an enclosed courtyard separate from the surrounding floor', () => {
    const courtyard = wallsFor(
      [
        { x: 4, y: 4 },
        { x: 6, y: 4 },
        { x: 6, y: 6 },
        { x: 4, y: 6 },
      ],
      'yard',
    );
    const regions = floorRegions([...diamond, ...courtyard]);
    expect(regions).toHaveLength(2);
    expect(hitsFloor(regions[0], { x: 5, y: 5 })).toBe(true);
    expect(hitsFloor(regions[1], { x: 5, y: 5 })).toBe(false);
    expect(hitsFloor(regions[1], { x: 7, y: 5 })).toBe(true);

    const doc = blankLocation(10, 10);
    doc.walls = [...diamond, ...courtyard];
    doc.floors = [{ id: 'floor', material: 'wood', ...regions[1] }];
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });
});
