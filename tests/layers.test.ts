import { describe, expect, it } from 'vitest';
import {
  blankLocation,
  decodeLocation,
  encodeLocation,
  layerNames,
  Prop,
  propLayer,
} from '../src/app/location';
import { propsByLayer } from '../src/app/placement';
import { selectionAt, selectionBox, selectionsInBox } from '../src/app/selection';

describe('prop layers', () => {
  it('places carpets and fields below furniture and lets selection target a particular layer', () => {
    const doc = blankLocation(12, 12);
    const table: Prop = { id: 'table', kind: 'table', x: 5, y: 5, rotation: 0 };
    const rug: Prop = {
      id: 'rug',
      kind: 'carpet',
      x: 5,
      y: 5,
      rotation: 0,
      textileColor: '#171f78',
    };
    const field: Prop = { id: 'field', kind: 'corn-field', x: 8, y: 8, rotation: 0 };
    doc.props = [table, rug, field];
    expect(propsByLayer(doc.props)).toEqual({
      'ground-props': [rug, field],
      props: [table],
      overhead: [],
    });
    expect(selectionAt(doc, rug)?.id).toBe('table');
    expect(selectionAt(doc, rug, 'ground-props')?.id).toBe('rug');
    const box = selectionBox({ x: 3.5, y: 3.5 }, { x: 6.5, y: 6.5 });
    expect(selectionsInBox(doc, box, 'ground-props')).toEqual([{ kind: 'props', id: 'rug' }]);
    doc.props[1] = { ...rug, layer: 'overhead' };
    expect(selectionAt(doc, rug)?.id).toBe('rug');
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });

  it('adds new layers to older projects and preserves their established ordering', () => {
    const previous = ['terrain', 'rooms', 'walls', 'doors', 'props'];
    const doc = blankLocation();
    doc.props = [{ id: 'rug', kind: 'carpet', x: 3, y: 4, rotation: 0 }];
    const restored = decodeLocation(JSON.stringify({ ...doc, layers: previous }));
    expect(restored.layers).toEqual(layerNames);
    expect(propLayer(restored.props[0])).toBe('ground-props');
    const custom = ['props', 'walls', 'terrain', 'doors', 'rooms'];
    const reordered = decodeLocation(JSON.stringify({ ...doc, layers: custom }));
    expect(reordered.layers).toEqual([
      'ground-props',
      'props',
      'overhead',
      'walls',
      'terrain',
      'doors',
      'rooms',
    ]);
    expect(() =>
      decodeLocation(
        JSON.stringify({
          ...doc,
          props: [{ ...doc.props[0], layer: 'walls' }],
        }),
      ),
    ).toThrow();
  });
});
