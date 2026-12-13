import { describe, expect, it, vi } from 'vitest';
import { cityWallGeometry } from '../src/app/city-wall-geometry';
import { floorRegions } from '../src/app/floors';
import { lightSource, propFlame } from '../src/app/lighting';
import {
  blankLocation,
  cityParapetWidth,
  decodeLocation,
  doorOnWall,
  encodeLocation,
  Prop,
  Wall,
  wallThickness,
  windowOnWall,
} from '../src/app/location';
import { propLightOccluders } from '../src/app/shadow-casters';
import { paintOutdoor } from '../src/app/outdoor-art';
import { canPlaceProp } from '../src/app/placement';

describe('banner-inspired fortifications', () => {
  it('saves wooden palisades as outdoor boundaries and keeps building openings off them', () => {
    const doc = blankLocation(16, 16);
    const corners = [
      { x: 2, y: 3 },
      { x: 9, y: 3 },
      { x: 9, y: 10 },
      { x: 2, y: 10 },
    ];
    doc.walls = corners.map((start, index): Wall => ({
      id: 'palisade-' + index,
      type: 'palisade',
      material: 'wood',
      start,
      end: corners[(index + 1) % corners.length],
    }));

    expect(wallThickness(doc.walls[0])).toBe(0.45);
    expect(decodeLocation(encodeLocation(doc)).walls).toEqual(doc.walls);
    expect(floorRegions(doc.walls)).toEqual([]);
    expect(doorOnWall(doc, { x: 5.5, y: 3 }, false)).toBeUndefined();
    expect(windowOnWall(doc, { x: 5.5, y: 3 }, false)).toBeUndefined();
    for (const change of [{ material: 'stone' }, { thickness: 0.1 }]) {
      expect(() =>
        decodeLocation(
          JSON.stringify({
            ...doc,
            walls: [{ ...doc.walls[0], ...change }],
          }),
        ),
      ).toThrow('not a valid version 1 location project');
    }
  });

  it('saves the lantern, gatehouse variants, round tower and city wall style', () => {
    const doc = blankLocation(16, 16);
    doc.props = (
      [
        'hanging-lantern-post',
        'stone-gatehouse',
        'open-stone-gatehouse',
        'round-stone-tower',
      ] as const
    ).map((kind, index) => ({ id: kind, kind, x: 4 + index, y: 7, rotation: 90 }));
    doc.walls = [
      {
        id: 'rampart',
        type: 'city',
        start: { x: 2, y: 4 },
        end: { x: 9, y: 4 },
        crenellated: true,
      },
    ];

    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    doc.walls[0].type = 'building';
    expect(() => decodeLocation(encodeLocation(doc))).toThrow(
      'not a valid version 1 location project',
    );
  });

  it('moves the lantern light and flame with the hanging cage and extinguishes both', () => {
    const lantern: Prop = {
      id: 'lamp',
      kind: 'hanging-lantern-post',
      x: 5,
      y: 6,
      rotation: 90,
      scale: 2,
    };
    const source = lightSource(lantern);
    const flame = propFlame(lantern);

    expect(source?.center.x).toBeCloseTo(4.42);
    expect(source?.center.y).toBeCloseTo(6);
    expect(source?.center).toEqual(flame?.center);
    expect(source?.flicker.enabled).toBe(true);
    expect(lightSource({ ...lantern, lit: false })).toBeUndefined();
    expect(propFlame({ ...lantern, lit: false })).toBeUndefined();
  });

  it('casts distinct tower shadows without blocking the open gate passage', () => {
    const doc = blankLocation(16, 16);
    const gate: Prop = { id: 'gate', kind: 'open-stone-gatehouse', x: 8, y: 8, rotation: 0 };
    doc.props = [gate];
    const open = propLightOccluders(doc);
    expect(open).toHaveLength(2);
    expect(open[0].maxX).toBeLessThan(gate.x);
    expect(open[1].minX).toBeGreaterThan(gate.x);

    doc.props = [{ ...gate, kind: 'stone-gatehouse' }];
    const barred = propLightOccluders(doc);
    expect(barred).toHaveLength(3);
    expect(barred[2].minX).toBeLessThan(gate.x);
    expect(barred[2].maxX).toBeGreaterThan(gate.x);
  });

  it.each([
    ['stone-gatehouse', 'barred-stone-gate'],
    ['open-stone-gatehouse', 'open-stone-gate'],
  ] as const)(
    'removes the tower art, footprint, and shadows from %s',
    (withTowers, withoutTowers) => {
      const arc = vi.fn();
      const ctx = new Proxy(
        { arc, createLinearGradient: () => ({ addColorStop() {} }) },
        {
          get: (target, key) => Reflect.get(target, key) ?? (() => {}),
        },
      ) as unknown as CanvasRenderingContext2D;
      paintOutdoor(ctx, withTowers, true);
      expect(arc).toHaveBeenCalled();
      arc.mockClear();
      paintOutdoor(ctx, withoutTowers, true);
      expect(arc).not.toHaveBeenCalled();

      const doc = blankLocation(16, 16);
      const gate: Prop = { id: 'gate', kind: withTowers, x: 8, y: 8, rotation: 0 };
      const crate: Prop = { id: 'crate', kind: 'crate', x: 10.15, y: 8, rotation: 0 };
      doc.props = [gate];
      const towered = propLightOccluders(doc);
      expect(canPlaceProp(doc, crate)).toBe(false);
      doc.props = [{ ...gate, kind: withoutTowers }];
      const plain = propLightOccluders(doc);
      expect(canPlaceProp(doc, crate)).toBe(true);
      expect(plain).toHaveLength(towered.length);
      expect(plain[0].minX).toBeGreaterThan(towered[0].minX);
      expect(plain[1].maxX).toBeLessThan(towered[1].maxX);
    },
  );

  it('keeps crenellated and plain parapets on the same exterior wall outline', () => {
    const rampart: Wall = {
      id: 'west',
      type: 'city',
      thickness: 2,
      start: { x: 2, y: 3 },
      end: { x: 5, y: 3 },
      crenellated: true,
    };
    const geometry = cityWallGeometry([
      rampart,
      { ...rampart, id: 'east', start: rampart.end, end: { x: 8, y: 3 }, crenellated: false },
    ]);

    expect(geometry.contours).toHaveLength(1);
    expect(geometry.contours[0].closed).toBe(true);
    expect(geometry.parapets).toHaveLength(1);
    const [{ plainParapets, crenellatedParapets }] = geometry.parapets;
    expect(plainParapets).toHaveLength(1);
    expect(crenellatedParapets).toHaveLength(1);
    for (const { points, closed } of [...plainParapets, ...crenellatedParapets]) {
      expect(closed).toBe(false);
      expect(points.every(({ x, y }) => Math.abs(x - 5) > 0.01 || Math.abs(y - 3) > 0.99)).toBe(
        true,
      );
    }
  });

  it('saves half-tile city walls and scales their parapets beside a full-width rampart', () => {
    const doc = blankLocation(16, 16);
    const thin: Wall = {
      id: 'thin',
      type: 'city',
      thickness: 0.5,
      start: { x: 2, y: 3 },
      end: { x: 5, y: 3 },
      crenellated: true,
    };
    doc.walls = [
      thin,
      { ...thin, id: 'thick', thickness: 1.5, start: thin.end, end: { x: 9, y: 3 } },
    ];
    expect(decodeLocation(encodeLocation(doc)).walls).toEqual(doc.walls);

    const geometry = cityWallGeometry(doc.walls);
    expect(geometry.contours).toHaveLength(1);
    expect(geometry.contours[0].closed).toBe(true);
    expect(geometry.parapets.map(({ width }) => width)).toEqual([
      cityParapetWidth / 2,
      cityParapetWidth,
    ]);

    doc.walls[0] = { ...thin, thickness: 0.49 };
    expect(() => decodeLocation(encodeLocation(doc))).toThrow(
      'not a valid version 1 location project',
    );
  });
});
