import { describe, expect, it } from 'vitest';
import { catalogKinds, creatureKinds, creatureSections } from '../src/app/catalog';
import { isWallDecoration } from '../src/app/imported-prop-catalog';
import { isVase } from '../src/app/interior-sprites';
import {
  blankLocation,
  decodeLocation,
  encodeLocation,
  isWallLight,
  Prop,
  rectangularPropSize,
} from '../src/app/location';
import { curtainOnWindow, wallPropOnWall } from '../src/app/placement';
import { removeFeatures } from '../src/app/selection';
import { ShadowStroke } from '../src/app/shadow-brush';

describe('expanded prop library', () => {
  it('lists every creature in one library section', () => {
    const listed = creatureSections.flatMap(({ kinds }) => [...kinds]);
    expect(listed.sort()).toEqual([...creatureKinds].sort());
  });

  it('sizes does close to boars and below stags, with fawns smaller than adults', () => {
    const length = (kind: (typeof creatureKinds)[number]) => rectangularPropSize(kind)!.height;
    for (const doe of creatureKinds.filter((kind) => kind.endsWith('-doe'))) {
      expect(length(doe)).toBeGreaterThan(length('deer-fawn') * 1.15);
      expect(length(doe)).toBeLessThan(length('black-boar') * 1.12);
      expect(length(doe)).toBeLessThan(length('red-stag') * 0.8);
    }
  });

  it('saves every catalog prop, requires a valid window for curtains, and deletes curtains with it', () => {
    const doc = blankLocation(24, 16);
    doc.walls = [{ id: 'wall', start: { x: 2, y: 3 }, end: { x: 12, y: 3 } }];
    doc.windows = [{ id: 'window', wallId: 'wall', position: 0.5 }];
    const curtain: Prop = { id: 'curtains', kind: 'curtains', x: 7, y: 3.2, rotation: 0 };
    const mounted = curtainOnWindow(doc, curtain, true)!;
    expect(mounted.mount?.windowId).toBe('window');
    expect(curtainOnWindow(doc, { ...curtain, x: 9 }, false)).toBeUndefined();
    doc.props = catalogKinds.map((kind): Prop => {
      if (kind === 'curtains') return mounted;
      if (
        kind === 'chimney' ||
        kind === 'river-wall-grate' ||
        isWallLight(kind) ||
        isWallDecoration(kind)
      )
        return wallPropOnWall(doc, { id: kind, kind, x: 9, y: 2.6, rotation: 0 }, false, true)!;
      return { id: kind, kind, x: 5, y: 8, rotation: 17 };
    });
    expect(doc.props.every(({ kind }) => rectangularPropSize(kind))).toBe(true);
    expect(decodeLocation(encodeLocation(doc))).toEqual({
      ...doc,
      props: doc.props.map((prop) => (isVase(prop.kind) ? { ...prop, rotation: 0 } : prop)),
    });
    const withoutWindow = removeFeatures(doc, [{ kind: 'windows', id: 'window' }]);
    expect(withoutWindow.props.some(({ kind }) => kind === 'curtains')).toBe(false);
    expect(() => decodeLocation(encodeLocation({ ...doc, windows: [] }))).toThrow();
  });
});

describe('painted shadows', () => {
  it('adds and erases a soft stroke without changing floor or terrain materials', () => {
    const doc = blankLocation(12, 12, 'wood');
    const point = { x: 5.5, y: 5.5 };
    const later = { x: 8.5, y: 5.5 };
    const shade = new ShadowStroke(doc, 2, 0.75, false);
    doc.paintedShadows = shade.apply(point, later);
    const index = 5 * doc.width + 5;
    expect(doc.paintedShadows?.[index]).toBe(0.675);
    expect(doc.paintedShadows?.[index + doc.width]).toBeLessThan(0.675);
    expect(doc.paintedShadows?.[index + doc.width]).toBeGreaterThan(0);
    expect(shade.apply(point, later, doc.paintedShadows)).toBeUndefined();
    expect(doc.terrain.every((material) => material === 'wood')).toBe(true);
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    const eraser = new ShadowStroke(doc, 2, 0.75, true);
    expect(eraser.apply(point, later, doc.paintedShadows)?.[index]).toBe(0);
  });
});
