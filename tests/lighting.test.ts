import { describe, expect, it } from 'vitest';
import {
  ambientDarkness,
  flickerFactor,
  lightBlockers,
  lightOutline,
  lightSamples,
  lightSettings,
  lightSource,
  propFlame,
} from '../src/app/lighting';
import {
  blankLocation,
  decodeLocation,
  encodeLocation,
  Prop,
  PropKind,
  propLayer,
  windowOnWall,
} from '../src/app/location';
import { wallPropOnWall } from '../src/app/placement';
import { propLightOccluders } from '../src/app/shadow-casters';

const pit: Prop = { id: 'pit', kind: 'fire-pit', x: 4, y: 3, rotation: 0 };

describe('static lighting', () => {
  it.each<[PropKind, number, number]>([
    ['candle', 50, 0.4],
    ['floor-torch', 100, 0.7],
    ['wall-torch', 100, 0.7],
    ['wall-lantern', 120, 0.68],
    ['fireplace', 150, 0.85],
    ['campfire', 200, 0.9],
    ['magical-crystal', 120, 0.75],
    ['ceiling-lamp', 180, 0.7],
  ])('uses the %s preset', (kind, radius, intensity) => {
    expect(lightSettings({ kind })).toMatchObject({ enabled: true, radius, intensity });
  });

  it('saves a ceiling lamp as an overhead light with no flame or default shadow caster', () => {
    const doc = blankLocation(12, 12);
    doc.props = [{ id: 'lamp', kind: 'ceiling-lamp', x: 5, y: 5, rotation: 0 }];
    const [lamp] = decodeLocation(encodeLocation(doc)).props;
    expect(propLayer(lamp)).toBe('overhead');
    expect(lightSource(lamp)).toMatchObject({ center: { x: 5, y: 5 }, height: 2.65, radius: 3.75 });
    expect(propFlame(lamp)).toBeUndefined();
    expect(propLightOccluders(doc)).toEqual([]);
    expect(lightSettings(lamp).flicker.enabled).toBe(false);
    expect(
      lightSource({ ...lamp, light: { ...lightSettings(lamp), enabled: false } }),
    ).toBeUndefined();
  });

  it('saves a directional light on an ordinary prop and separates radius from intensity', () => {
    const doc = blankLocation(12, 12);
    const statue: Prop = { id: 'statue', kind: 'statue', x: 4, y: 3, rotation: 90 };
    expect(lightSource(statue)).toBeUndefined();
    const light = {
      ...lightSettings(statue),
      enabled: true,
      type: 'directional' as const,
      radius: 192,
      intensity: 0.8,
      offset: { x: 0, y: 48 },
    };
    doc.props = [{ ...statue, light }];
    doc.ambientDarkness = { day: 0.2, night: 0.75 };
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    expect(ambientDarkness(doc)).toBe(0.2);
    expect(ambientDarkness({ ...doc, timeOfDay: 'night' })).toBe(0.75);
    expect(lightSource(doc.props[0])).toMatchObject({
      center: { x: 3, y: 3 },
      angle: 0,
      radius: 4,
    });
    expect(lightSource({ ...statue, light: { ...light, intensity: 0.2 } })?.radius).toBe(4);
    expect(lightSource({ ...statue, light: { ...light, enabled: false } })).toBeUndefined();
    doc.props[0].light = { ...light, falloff: -1 };
    expect(() => decodeLocation(encodeLocation(doc))).toThrow();
  });

  it('projects shadows from the far face of a prop and keeps wall visibility separate', () => {
    const doc = blankLocation(8, 8);
    const torch: Prop = { id: 'torch', kind: 'floor-torch', x: 3, y: 3, rotation: 0 };
    doc.props = [torch, { id: 'crate', kind: 'crate', x: 4, y: 3, rotation: 0 }];
    doc.walls = [{ id: 'wall', start: { x: 1, y: 4 }, end: { x: 5, y: 4 } }];
    const source = lightSource(torch)!;
    const blockers = lightBlockers(doc);
    const occluders = propLightOccluders(doc);
    const [sample] = lightSamples(source, blockers, occluders);
    const south = ({ x, y }: { x: number; y: number }) => Math.abs(x - 3) < 0.000001 && y > 3;
    expect(sample.wallOutline.find(south)?.y).toBeCloseTo(4);
    const face = sample.shadows[0].faces.find(([a, b]) => a.x === 4.28 && b.x === 4.28)!;
    expect(face[2].x).toBeGreaterThan(4.28);
    expect(face[2].x).toBeLessThan(5);
    expect(lightSamples({ ...source, castShadows: false }, blockers, occluders)).toEqual([]);
  });

  it('rotates local prop casters and computes deterministic, independent fireplace samples', () => {
    const doc = blankLocation(12, 12);
    const furniture: Prop = { id: 'wardrobe', kind: 'wardrobe', x: 6, y: 6, rotation: 90 };
    const hearth: Prop = { id: 'hearth', kind: 'fireplace', x: 4, y: 6, rotation: 0 };
    doc.props = [furniture, hearth];
    const casters = propLightOccluders(doc);
    const wardrobe = casters.find(({ id }) => id === 'wardrobe')!;
    expect(wardrobe.maxY - wardrobe.minY).toBeGreaterThan(wardrobe.maxX - wardrobe.minX);
    const source = lightSource(hearth)!;
    const samples = lightSamples(source, [], casters);
    expect(samples).toHaveLength(5);
    expect(samples.every(({ shadows }) => shadows.length === 1)).toBe(true);
    expect(samples[0].shadows).not.toEqual(samples[1].shadows);
    expect(samples).toEqual(lightSamples(source, [], casters));
    expect(samples[0].shadows).not.toEqual(
      lightSamples({ ...source, center: { x: 8, y: 6 } }, [], casters)[0].shadows,
    );
  });

  it('saves custom caster geometry and applies its rotation, scale, height and opacity', () => {
    const doc = blankLocation(12, 12);
    const shadowCaster = {
      enabled: true,
      vertices: [
        { x: 0, y: 0 },
        { x: 0.4, y: 0 },
        { x: 0, y: 0.2 },
      ],
      height: 0.6,
      opacity: 0.55,
    };
    doc.props = [{ id: 'crate', kind: 'crate', x: 4, y: 5, rotation: 90, scale: 2, shadowCaster }];
    const saved = decodeLocation(encodeLocation(doc));
    expect(saved).toEqual(doc);
    expect(propLightOccluders(saved)[0]).toMatchObject({
      vertices: [
        { x: 4, y: 5 },
        { x: 4, y: 5.8 },
        { x: 3.6, y: 5 },
      ],
      height: 1.2,
      opacity: 0.55,
    });
    doc.props[0].shadowCaster = { ...shadowCaster, enabled: false };
    expect(propLightOccluders(doc)).toEqual([]);
  });

  it('bounds the irregular flicker and renders a steady light when no animation time is supplied', () => {
    const light = lightSource({ ...pit, kind: 'fireplace' })!;
    const values = Array.from({ length: 60 }, (_, i) => flickerFactor(light, i / 30));
    expect(Math.max(...values) - Math.min(...values)).toBeGreaterThan(0.07);
    expect(values.every((value) => value >= 0.92 && value <= 1.08)).toBe(true);
    expect(flickerFactor(light)).toBe(1);
    expect(flickerFactor({ ...light, flicker: { ...light.flicker, enabled: false } }, 0.2)).toBe(1);
  });
  it('switches emission off and lets intensity change strength and reach', () => {
    const dim = lightSource({ ...pit, lightIntensity: 25 })!;
    const bright = lightSource({ ...pit, lightIntensity: 100 })!;
    expect(dim.strength).toBe(0.25);
    expect(bright.radius).toBeGreaterThan(dim.radius);
    expect(lightSource({ ...pit, lit: false, lightIntensity: 100 })).toBeUndefined();
    expect(lightSource({ ...pit, lightIntensity: 0 })).toBeUndefined();
  });

  it('keeps the flame visible at zero intensity and aligns the glow with the rotated flame', () => {
    const torch: Prop = { id: 'flame', kind: 'wall-torch', x: 4, y: 3, rotation: 90, scale: 2 };
    const flame = propFlame(torch)!;
    expect(flame.center.x).toBeCloseTo(3.76);
    expect(flame.center.y).toBeCloseTo(3);
    expect(lightSource(torch)?.center).toEqual(flame.center);
    expect(propFlame({ ...torch, lightIntensity: 0 })).toEqual(flame);
    expect(propFlame({ ...torch, lit: false })).toBeUndefined();
  });

  it('occludes a ray behind a wall and lets it pass through an open door', () => {
    const doc = blankLocation(8, 8);
    doc.walls = [{ id: 'wall', start: { x: 0, y: 4 }, end: { x: 8, y: 4 } }];
    const light = lightSource(pit)!;
    const findRay = () =>
      lightOutline(light, lightBlockers(doc)).find(
        ({ x, y }) => Math.abs(x - light.center.x) < 0.000001 && y > light.center.y,
      );
    expect(findRay()?.y).toBeCloseTo(4);
    doc.doors = [{ id: 'door', wallId: 'wall', position: 0.5, rotation: 90 }];
    expect(findRay()?.y).toBeCloseTo(light.center.y + light.radius);
  });
});

describe('wall torches', () => {
  it('mounts to either side and preserves the attachment on reopening a project', () => {
    const doc = blankLocation(8, 8);
    doc.walls = [{ id: 'wall', start: { x: 1, y: 4 }, end: { x: 7, y: 4 } }];
    const torch: Prop = {
      id: 'torch',
      kind: 'wall-torch',
      x: 3.42,
      y: 4.35,
      rotation: 0,
      scale: 1.2,
      lit: false,
      lightIntensity: 36,
    };
    const south = wallPropOnWall(doc, torch, true, true)!;
    const north = wallPropOnWall(doc, { ...torch, y: 3.7 }, true, true)!;
    expect(south.x).toBeCloseTo(3.5);
    expect(south.y).toBeGreaterThan(4);
    expect(south.mount?.side).toBe(1);
    expect(north.y).toBeLessThan(4);
    expect(north.rotation).toBe(180);
    expect(wallPropOnWall(doc, { ...torch, y: 6 }, true, false)).toBeUndefined();

    doc.props = [
      south,
      { id: 'bed', kind: 'bed', x: 3, y: 6, rotation: 90, blanketColor: '#a63149' },
    ];
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    expect(() => decodeLocation(JSON.stringify({ ...doc, walls: [] }))).toThrow(
      'valid version 1 location project',
    );
  });

  it('fits a torch along a diagonal wall without overlapping it', () => {
    const doc = blankLocation(8, 8);
    doc.walls = [{ id: 'slant', start: { x: 2, y: 2 }, end: { x: 6, y: 6 } }];
    const torch: Prop = { id: 'torch', kind: 'wall-torch', x: 3.9, y: 4.2, rotation: 0 };
    const mounted = wallPropOnWall(doc, torch, false, true);
    expect(mounted?.mount?.wallId).toBe('slant');
    expect(mounted?.rotation).toBeCloseTo(45);
  });
});

describe('wall lanterns', () => {
  it('mounts to either face of a thick wall and casts light on the mounted side', () => {
    const doc = blankLocation(12, 12);
    doc.walls = [
      { id: 'rampart', start: { x: 1, y: 6 }, end: { x: 11, y: 6 }, type: 'city', thickness: 2 },
    ];
    const lantern: Prop = { id: 'lantern', kind: 'wall-lantern', x: 6.42, y: 7.3, rotation: 0 };
    for (const side of [1, -1]) {
      const mounted = wallPropOnWall(doc, { ...lantern, y: 6 + side * 1.3 }, true, true)!;
      expect(mounted.mount).toEqual({ wallId: 'rampart', position: 0.55, side });
      expect(mounted.rotation).toBe(side === 1 ? 0 : 180);
      const source = lightSource(mounted)!;
      expect(Math.sin(source.angle)).toBeCloseTo(side);
      expect(source.center.y).toBeCloseTo(propFlame(mounted)!.center.y);
      expect((source.center.y - 6) * side).toBeGreaterThan(1);
      expect(
        lightOutline(source, lightBlockers(doc)).every(({ y }) => (y - 6) * side > -1e-6),
      ).toBe(true);
      expect(lightSource({ ...mounted, lit: false })).toBeUndefined();
      doc.props = [mounted];
      expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    }
    expect(() => decodeLocation(encodeLocation({ ...doc, props: [lantern] }))).toThrow();
  });

  it('keeps new lanterns clear of windows and doors in both placement orders', () => {
    const doc = blankLocation(12, 12);
    const wall = { id: 'wall', start: { x: 1, y: 6 }, end: { x: 11, y: 6 } };
    doc.walls = [wall];
    doc.doors = [{ id: 'door', wallId: wall.id, position: 0.25 }];
    doc.windows = [{ id: 'window', wallId: wall.id, position: 0.45 }];
    const lantern: Prop = { id: 'lantern', kind: 'wall-lantern', x: 3.5, y: 6.25, rotation: 0 };
    expect(wallPropOnWall(doc, lantern, true, false)).toBeUndefined();
    expect(wallPropOnWall(doc, { ...lantern, x: 5.5 }, true, false)).toBeUndefined();
    const mounted = wallPropOnWall(doc, { ...lantern, x: 7.5 }, true, true)!;
    expect(mounted.mount?.wallId).toBe(wall.id);
    doc.props = [mounted];
    expect(windowOnWall(doc, { x: 7.5, y: 6 }, true)).toBeUndefined();
  });
});
