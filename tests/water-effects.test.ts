import { describe, expect, it } from 'vitest';
import { Point, waterSamplesPerTile } from '../src/app/location';
import {
  defaults,
  effects,
  EffectSample,
  length,
  points,
  pool,
  profiles,
  resolve,
  river,
  Settings,
  times,
  WaterDocument,
} from './fixtures/water-fixtures';

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
const magnitude = (
  samples: EffectSample[],
  key: 'surface' | 'shoreline' | 'foam' | 'interaction' | 'current' | 'wave' | 'turbulence',
) => mean(samples.map((s) => Math.abs(s[key])));
function wet(doc: WaterDocument, p: Point) {
  if (p.x < 0 || p.y < 0 || p.x >= doc.width || p.y >= doc.height) return false;
  const index = Math.floor(p.y) * doc.width + Math.floor(p.x);
  const bit =
    Math.floor((p.y % 1) * waterSamplesPerTile) * waterSamplesPerTile +
    Math.floor((p.x % 1) * waterSamplesPerTile);
  return doc.terrain[index] === 'water' || !!((doc.water?.[index] ?? 0) & (1 << bit));
}
function cutMain(doc: WaterDocument): WaterDocument {
  const terrain = [...doc.terrain];
  for (let x = 2; x < 5; x++) terrain[6 * doc.width + x] = 'grass';
  return { ...doc, terrain };
}

describe('geometry-aware procedural water contributions', () => {
  it('follows authored bends and branches with faster central currents and wet-constrained trajectories', async () => {
    const doc = river();
    const sample = await effects(doc);
    const settings = { ...resolve(doc), turbulence: 0, windDirection: 270 };
    const down = sample({ x: 3.5, y: 5 }, 1, settings).velocity;
    const right = sample({ x: 7, y: 10.5 }, 1, settings).velocity;
    const up = sample({ x: 10.5, y: 6 }, 1, settings).velocity;
    expect(down.y).toBeGreaterThan(Math.abs(down.x));
    expect(right.x).toBeGreaterThan(Math.abs(right.y));
    expect(-up.y).toBeGreaterThan(Math.abs(up.x));
    expect(length(down)).toBeGreaterThan(length(sample({ x: 2.125, y: 5 }, 1, settings).velocity));
    // Trace many short segments, checking the full segment rather than endpoints
    // alone. A straight nearest-path field cuts through the dry inside corner.
    for (const start of [
      { x: 3.5, y: 5 },
      { x: 2.25, y: 8 },
      { x: 10.5, y: 9 },
    ]) {
      let p = start;
      for (let step = 0; step < 160; step++) {
        const v = sample(p, 1, settings).velocity;
        if (length(v) < 1e-8) break;
        const stepSize = Math.min(0.05, 0.05 / length(v));
        const next = { x: p.x + v.x * stepSize, y: p.y + v.y * stepSize };
        for (const fraction of [0.25, 0.5, 0.75, 1])
          expect(
            wet(doc, { x: p.x + (next.x - p.x) * fraction, y: p.y + (next.y - p.y) * fraction }),
          ).toBe(true);
        p = next;
      }
    }
  });

  it('omits directional streaks before authoring and after disconnection while independent guidance remains active', async () => {
    const doc = river();
    const initial = await effects({ ...doc, riverFlowPaths: [] });
    const guided = await effects(doc);
    const broken = await effects(cutMain(doc));
    const point = { x: 3.5, y: 4 };
    const inactive = times.map((t) => broken(point, t));
    for (const t of times) {
      expect(initial(point, t).current).toBe(0);
      expect(broken(point, t).current).toBe(0);
    }
    expect(
      magnitude(
        times.map((t) => guided(point, t)),
        'current',
      ),
    ).toBeGreaterThan(0);
    expect(
      magnitude(
        times.map((t) => broken({ x: 14.5, y: 5 }, t)),
        'current',
      ),
    ).toBeGreaterThan(0);
    expect(new Set(inactive.map((s) => s.surface)).size).toBeGreaterThan(1);
  });

  it('scales rates waves foam and turbulence independently and gives every zero its exact meaning', async () => {
    for (const profile of profiles) {
      const doc = profile === 'river' ? river() : pool(profile);
      doc.props = [{ id: 'control-rock', kind: 'rock', x: 3.5, y: 6, rotation: 0 }];
      const sample = await effects(doc);
      const probes =
        profile === 'river'
          ? [
              { x: 3.5, y: 5 },
              { x: 3.5, y: 5.2 },
              { x: 3.5, y: 7.2 },
              { x: 3.5, y: 10.5 },
              { x: 2.2, y: 5 },
            ]
          : points;
      const low = {
        ...defaults[profile],
        flowSpeed: 20,
        waveIntensity: 20,
        foamIntensity: 20,
        turbulence: 20,
      };
      const collect = (s: Settings) => probes.flatMap((p) => times.map((t) => sample(p, t, s)));
      const baseline = collect(low);
      for (const [control, contribution] of [
        ['waveIntensity', 'wave'],
        ['foamIntensity', 'foam'],
        ['turbulence', 'turbulence'],
      ] as const) {
        const high = collect({ ...low, [control]: 80 });
        const zero = collect({ ...low, [control]: 0 });
        expect(
          magnitude(baseline, contribution),
          `${profile} nonzero ${contribution}`,
        ).toBeGreaterThan(0);
        expect(magnitude(high, contribution)).toBeGreaterThan(magnitude(baseline, contribution));
        expect(zero.every((s) => s[contribution] === 0)).toBe(true);
      }
      for (const p of probes) {
        const frozen = { ...low, flowSpeed: 0 };
        expect(sample(p, 0, frozen)).toEqual(sample(p, 100, frozen));
        // All temporal rates use speed; at 80% after t seconds the same
        // temporal phase has elapsed as at 20% after 4t seconds.
        const a = sample(p, 0.7, { ...low, flowSpeed: 80 });
        const b = sample(p, 2.8, low);
        for (const key of ['surface', 'wave', 'shoreline', 'foam', 'current'] as const)
          expect(a[key]).toBeCloseTo(b[key], 7);
      }
      if (profile === 'river') {
        const p = { x: 3.5, y: 5 };
        expect(length(sample(p, 1, { ...low, flowSpeed: 80 }).velocity)).toBeGreaterThan(
          length(sample(p, 1, low).velocity),
        );
      }
    }
  });

  it('uses clockwise travel headings for Lake and Sea and leaves authored River direction intact', async () => {
    for (const profile of ['lake', 'sea'] as const) {
      const doc = pool(profile);
      const sample = await effects(doc);
      const p = { x: 6, y: 6 };
      const s = { ...resolve(doc), turbulence: 0 };
      const north = sample(p, 1, { ...s, windDirection: 0 });
      const fullTurn = sample(p, 1, { ...s, windDirection: 360 });
      for (const key of [
        'surface',
        'shoreline',
        'foam',
        'interaction',
        'current',
        'wave',
        'turbulence',
      ] as const)
        expect(fullTurn[key]).toBeCloseTo(north[key], 10);
      expect(fullTurn.velocity.x).toBeCloseTo(north.velocity.x, 10);
      expect(fullTurn.velocity.y).toBeCloseTo(north.velocity.y, 10);
      for (const [heading, expected] of [
        [0, { x: 0, y: -1 }],
        [90, { x: 1, y: 0 }],
        [180, { x: 0, y: 1 }],
        [270, { x: -1, y: 0 }],
      ] as const) {
        const v = sample(p, 1, { ...s, windDirection: heading }).velocity;
        expect(v.x * expected.x + v.y * expected.y).toBeGreaterThan(0);
      }
    }
    const doc = river();
    const sample = await effects(doc);
    const s = { ...resolve(doc), turbulence: 0 };
    expect(sample({ x: 3.5, y: 5 }, 1, { ...s, windDirection: 0 }).velocity).toEqual(
      sample({ x: 3.5, y: 5 }, 1, { ...s, windDirection: 180 }).velocity,
    );
  });

  it('adds River bend and rock turbulence upstream foam downstream trails and shore activity', async () => {
    const doc = river();
    const plain = await effects(doc);
    const rock = { id: 'rock', kind: 'rock' as const, x: 3.5, y: 6, rotation: 0 };
    const disturbed = await effects({ ...doc, props: [rock] });
    const at = (
      fn: typeof plain,
      point: Point,
      key: 'foam' | 'turbulence' | 'shoreline' | 'current',
    ) =>
      magnitude(
        times.map((t) => fn(point, t)),
        key,
      );
    expect(at(plain, { x: 3.5, y: 10 }, 'turbulence')).toBeGreaterThan(
      at(plain, { x: 3.5, y: 4 }, 'turbulence'),
    );
    for (const point of [
      { x: 3.5, y: 5.2 },
      { x: 3.5, y: 7.2 },
    ])
      expect(at(disturbed, point, 'foam')).toBeGreaterThan(at(plain, point, 'foam'));
    expect(at(disturbed, { x: 3.5, y: 5.2 }, 'turbulence')).toBeGreaterThan(
      at(plain, { x: 3.5, y: 5.2 }, 'turbulence'),
    );
    expect(at(plain, { x: 2.125, y: 5 }, 'shoreline')).toBeGreaterThan(0);
    const streak = times.map((t) => plain({ x: 3.5, y: 5 }, t).current);
    expect(Math.max(...streak)).toBeGreaterThan(Math.min(...streak));
    expect(new Set(times.map((t) => plain({ x: 3.5, y: 5 }, t).surface)).size).toBeGreaterThan(1);
    const bridge = await effects({
      ...doc,
      props: [{ id: 'bridge', kind: 'wooden-bridge', x: 3.5, y: 6, rotation: 0 }],
    });
    const crossSection = Array.from({ length: 3 * waterSamplesPerTile }, (_, i) => ({
      x: 2 + (i + 0.5) / waterSamplesPerTile,
      y: 6,
    }));
    expect(
      crossSection.some((p) => bridge(p, 1, { ...resolve(doc), turbulence: 0 }).velocity.y > 0),
      'bridge supports leave downstream passage beneath the deck',
    ).toBe(true);
  });

  it('keeps default Lake activity subtle but alive and shelters water beside rocks vegetation and bays', async () => {
    const samples = await Promise.all(
      profiles.map(async (profile) => {
        const doc = profile === 'river' ? river() : pool(profile);
        return { profile, sample: await effects(doc) };
      }),
    );
    const activity = (fn: (p: Point, t: number) => EffectSample, probes: Point[], dt: number) =>
      mean(
        probes.flatMap((p) => times.map((t) => Math.abs(fn(p, t + dt).surface - fn(p, t).surface))),
      );
    const lake = samples.find((s) => s.profile === 'lake')!.sample;
    const short = activity(lake, points, 0.1);
    expect(short).toBeGreaterThan(0);
    expect(activity(lake, points, 5)).toBeGreaterThan(short);
    for (const other of samples.filter((s) => s.profile !== 'lake'))
      expect(short).toBeLessThan(
        activity(
          other.sample,
          other.profile === 'river'
            ? [
                { x: 3.5, y: 5 },
                { x: 7, y: 10.5 },
              ]
            : points,
          0.1,
        ),
      );
    for (const kind of ['rock', 'oak'] as const) {
      const doc = pool();
      const sheltered = await effects({
        ...doc,
        props: [{ id: 'shelter', kind, x: 6, y: 6, rotation: 0 }],
      });
      const nearby = [
        { x: 5.2, y: 6 },
        { x: 6.8, y: 6 },
        { x: 6, y: 5.2 },
        { x: 6, y: 6.8 },
      ];
      expect(activity(sheltered, nearby, 1)).toBeLessThan(activity(lake, nearby, 1));
    }
    const doc = pool();
    for (let y = 2; y < 5; y++)
      for (let x = 2; x < 6; x++)
        if (y === 2 || x === 2 || x === 5) doc.terrain[y * doc.width + x] = 'grass';
    const bay = await effects(doc);
    expect(activity(bay, [{ x: 3.5, y: 3.5 }], 1)).toBeLessThan(
      activity(lake, [{ x: 3.5, y: 3.5 }], 1),
    );
    expect(
      magnitude(
        times.map((t) => lake({ x: 1.2, y: 5 }, t)),
        'shoreline',
      ),
    ).toBeGreaterThan(0);
  });

  it('staggers Sea shore arrivals dissolves retreating foam and adds local coastal rock effects', async () => {
    const doc = pool('sea');
    const sample = await effects(doc);
    const shoreA = { x: 1.2, y: 3 };
    const shoreB = { x: 1.2, y: 8 };
    const a = times.map((t) => sample(shoreA, t));
    const b = times.map((t) => sample(shoreB, t));
    const open = times.map((t) => sample({ x: 6, y: 6 }, t));
    expect(magnitude(a, 'shoreline')).toBeGreaterThan(0);
    expect(a.map((s) => s.shoreline)).not.toEqual(b.map((s) => s.shoreline));
    expect(magnitude(a, 'foam')).toBeGreaterThan(magnitude(open, 'foam'));
    const foam = a.map((s) => s.foam);
    expect(Math.max(...foam)).toBeGreaterThan(Math.min(...foam));
    expect(foam.some((v, i) => i > 0 && v < foam[i - 1])).toBe(true);
    const rocky = await effects({
      ...doc,
      props: [{ id: 'coastal-rock', kind: 'rock', x: 1.8, y: 3, rotation: 0 }],
    });
    expect(
      magnitude(
        times.map((t) => rocky(shoreA, t)),
        'foam',
      ),
    ).toBeGreaterThan(magnitude(a, 'foam'));
    expect(times.map((t) => rocky({ x: 2.4, y: 3 }, t).velocity)).not.toEqual(
      times.map((t) => sample({ x: 2.4, y: 3 }, t).velocity),
    );
  });

  it('keeps procedural contributions deterministic immutable and continuous at large playback times', async () => {
    for (const profile of profiles) {
      const doc = profile === 'river' ? river() : pool(profile);
      const before = JSON.stringify(doc);
      const sample = await effects(doc);
      const probes =
        profile === 'river'
          ? [
              { x: 3.5, y: 5 },
              { x: 2.2, y: 10 },
            ]
          : points;
      for (const p of probes)
        for (const t of [0, 1, 16, 60, 1000, 1_000_000]) {
          const a = sample(p, t);
          expect(a).toEqual(sample(p, t));
          const left = sample(p, t - 1e-7);
          const right = sample(p, t + 1e-7);
          for (const key of [
            'surface',
            'shoreline',
            'foam',
            'interaction',
            'current',
            'wave',
            'turbulence',
          ] as const) {
            expect(Number.isFinite(a[key])).toBe(true);
            const scale = 1 + Math.max(Math.abs(left[key]), Math.abs(right[key]));
            expect(
              Math.abs(right[key] - left[key]) / scale,
              `${profile} ${key} at ${t}`,
            ).toBeLessThan(0.001);
          }
        }
      expect(JSON.stringify(doc)).toBe(before);
    }
  });
});
