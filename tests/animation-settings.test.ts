import { describe, expect, it } from 'vitest';
import * as location from '../src/app/location';
import { generateLocation, Preset } from '../src/app/generate';

type Settings = { enabled: boolean; water: boolean; lights: boolean };
const defaults: Settings = { enabled: true, water: false, lights: true };
const resolve = (doc: location.LocationDocument): Settings => {
  const fn = (
    location as unknown as { animationSettings: (doc: location.LocationDocument) => Settings }
  ).animationSettings;
  expect(fn, 'the public animationSettings resolver').toBeTypeOf('function');
  return fn(doc);
};

describe('per-map animation contract', () => {
  it('resolves legacy, partial and explicit false settings without mutating documents', () => {
    for (const animation of [undefined, {}, { water: true }, { enabled: false, lights: false }]) {
      const doc = {
        ...location.blankLocation(),
        ...(animation === undefined ? {} : { animation }),
      };
      const before = JSON.stringify(doc);
      expect(resolve(doc)).toEqual({ ...defaults, ...animation });
      expect(JSON.stringify(doc)).toBe(before);
      expect(resolve(location.decodeLocation(before))).toEqual({ ...defaults, ...animation });
    }
  });

  it('uses compatibility defaults for blank and every generated map preset', () => {
    expect(resolve(location.blankLocation())).toEqual(defaults);
    for (const preset of ['forest', 'farm', 'dungeon', 'cave', 'city', 'castle'] as Preset[]) {
      expect(resolve(generateLocation(preset, 12, 12, 'animation-defaults'))).toEqual(defaults);
    }
  });

  it('round-trips every boolean combination through project JSON', () => {
    for (const enabled of [false, true])
      for (const water of [false, true])
        for (const lights of [false, true]) {
          const animation = { enabled, water, lights };
          const doc = { ...location.blankLocation(), animation };
          const reopened = location.decodeLocation(location.encodeLocation(doc));
          expect(reopened).toEqual(doc);
          expect(resolve(reopened)).toEqual(animation);
        }
  });

  it('rejects malformed animation containers and recognized non-boolean fields', () => {
    const invalid: unknown[] = [null, [], [true], false, 1, 'water'];
    for (const key of ['enabled', 'water', 'lights']) {
      for (const value of [null, 0, 1, 'true', [], {}]) invalid.push({ [key]: value });
    }
    for (const animation of invalid) {
      expect(
        () => location.decodeLocation(JSON.stringify({ ...location.blankLocation(), animation })),
        JSON.stringify(animation),
      ).toThrow('valid version 1 location project');
    }
  });
});
