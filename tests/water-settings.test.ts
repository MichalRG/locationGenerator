import { describe, expect, it } from 'vitest';
import * as location from '../src/app/location';
import { generateLocation, Preset } from '../src/app/generate';
import { defaults, profiles, resolve, river, WaterDocument } from './fixtures/water-fixtures';

describe('persisted map-wide water configuration', () => {
  it('resolves calm Lake compatibility defaults for blank generated and legacy maps without mutation', () => {
    const docs = [
      location.blankLocation(),
      ...(['forest', 'farm', 'dungeon', 'cave', 'city', 'castle'] as Preset[]).map((p) =>
        generateLocation(p, 12, 12, 'water-defaults'),
      ),
    ];
    for (const doc of docs) {
      const before = JSON.stringify(doc);
      expect(resolve(doc)).toEqual(defaults.lake);
      expect(location.animationSettings(doc)).toEqual({
        enabled: true,
        water: false,
        lights: true,
      });
      expect(resolve(location.decodeLocation(before))).toEqual(defaults.lake);
      expect(JSON.stringify(doc)).toBe(before);
    }
  });

  it('uses selected profile defaults for omitted fields and retains explicit zero overrides', () => {
    for (const waterSettings of [{}, { flowSpeed: 0 }, { foamIntensity: 100 }]) {
      const doc = { ...location.blankLocation(), waterSettings };
      expect(resolve(doc)).toEqual({ ...defaults.lake, ...waterSettings });
    }
    for (const profile of profiles)
      for (const overrides of [
        {},
        { flowSpeed: 0, waveIntensity: 0, foamIntensity: 0, turbulence: 0, windDirection: 0 },
      ]) {
        const doc: WaterDocument = {
          ...location.blankLocation(),
          waterSettings: { profile, ...overrides },
        };
        const before = JSON.stringify(doc);
        expect(resolve(doc)).toEqual({ ...defaults[profile], ...overrides });
        expect(JSON.stringify(doc)).toBe(before);
      }
  });

  it('loads boundary settings and disconnected guidance while preserving legacy document contents', () => {
    for (const profile of profiles)
      for (const value of [0, 100]) {
        const doc = river();
        doc.water = Array(doc.terrain.length).fill(0);
        doc.water[0] = 1;
        doc.props = [{ id: 'rock', kind: 'rock', x: 5, y: 5, rotation: 90 }];
        doc.animation = { enabled: false, water: true, lights: false };
        doc.waterSettings = {
          profile,
          flowSpeed: value,
          waveIntensity: value,
          foamIntensity: value,
          turbulence: value,
          windDirection: value === 0 ? 0 : 360,
        };
        doc.riverFlowPaths![0].points = [
          { x: 0, y: 0 },
          { x: doc.width, y: doc.height },
        ];
        expect(location.decodeLocation(location.encodeLocation(doc))).toEqual(doc);
        const effective = resolve(location.decodeLocation(location.encodeLocation(doc)));
        expect({ ...effective, windDirection: effective.windDirection % 360 }).toEqual({
          ...doc.waterSettings,
          windDirection: doc.waterSettings.windDirection! % 360,
        });
      }
  });

  it('rejects malformed water settings through the invalid-project error path', () => {
    const invalid: unknown[] = [
      null,
      [],
      false,
      1,
      'lake',
      { profile: 'ocean' },
      { profile: null },
    ];
    for (const key of [
      'flowSpeed',
      'waveIntensity',
      'foamIntensity',
      'turbulence',
      'windDirection',
    ])
      for (const value of [
        null,
        '0',
        false,
        [],
        {},
        -0.01,
        key === 'windDirection' ? 360.01 : 100.01,
        NaN,
        Infinity,
        -Infinity,
      ])
        invalid.push({ [key]: value });
    for (const waterSettings of invalid)
      expect(
        () =>
          location.decodeLocation(JSON.stringify({ ...location.blankLocation(), waterSettings })),
        JSON.stringify(waterSettings),
      ).toThrow('valid version 1 location project');
    const overflow = JSON.stringify({
      ...location.blankLocation(),
      waterSettings: { flowSpeed: 1 },
    }).replace('"flowSpeed":1', '"flowSpeed":1e309');
    expect(() => location.decodeLocation(overflow)).toThrow('valid version 1 location project');
  });

  it('rejects malformed duplicate degenerate off-map and excessive river guidance', () => {
    const valid = {
      id: 'path',
      points: [
        { x: 1, y: 1 },
        { x: 2, y: 2 },
      ],
    };
    const invalid: unknown[] = [
      null,
      {},
      false,
      [null],
      [{ points: valid.points }],
      [{ ...valid, id: 1 }],
      [valid, valid],
      [{ ...valid, points: [] }],
      [{ ...valid, points: [valid.points[0]] }],
      [{ ...valid, points: [valid.points[0], valid.points[0]] }],
      [{ ...valid, points: [{ x: -0.1, y: 1 }, valid.points[1]] }],
      [
        {
          ...valid,
          points: [
            { x: 1, y: 1 },
            { x: 1000, y: 1 },
          ],
        },
      ],
      [{ ...valid, points: [{ x: null, y: 1 }, valid.points[1]] }],
    ];
    const maximumPoints = 20_000; // Explicit acceptance limit, not a geometry-derived count.
    for (const axis of ['x', 'y'])
      for (const value of [-0.1, 1000, null, '1', false, {}, [], NaN, Infinity, -Infinity])
        invalid.push([
          { ...valid, points: [{ ...valid.points[0], [axis]: value }, valid.points[1]] },
        ]);
    invalid.push([
      {
        ...valid,
        points: Array.from(
          { length: maximumPoints + 1 },
          (_, i) => valid.points[i % valid.points.length],
        ),
      },
    ]);
    const half = Array.from(
      { length: Math.floor(maximumPoints / 2) + 1 },
      (_, i) => valid.points[i % valid.points.length],
    );
    invalid.push([
      { ...valid, id: 'a', points: half },
      { ...valid, id: 'b', points: half },
    ]);
    for (const riverFlowPaths of invalid)
      expect(() =>
        location.decodeLocation(JSON.stringify({ ...location.blankLocation(), riverFlowPaths })),
      ).toThrow('valid version 1 location project');
    const bounded = {
      ...location.blankLocation(),
      riverFlowPaths: [
        {
          ...valid,
          points: Array.from(
            { length: maximumPoints },
            (_, i) => valid.points[i % valid.points.length],
          ),
        },
      ],
    };
    expect(location.decodeLocation(location.encodeLocation(bounded))).toEqual(bounded);
  });
});
