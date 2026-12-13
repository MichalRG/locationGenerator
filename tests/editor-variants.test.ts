import '@angular/compiler';
import { describe, expect, it, vi } from 'vitest';
import { EditorComponent } from '../src/app/editor';
import { chairSpriteKinds } from '../src/app/imported-prop-catalog';
import { wovenRugKinds } from '../src/app/interior-sprites';
import {
  blankLocation,
  decodeLocation,
  encodeLocation,
  LocationDocument,
  LocationHistory,
  mountedPropPose,
  Prop,
} from '../src/app/location';

vi.mock('../src/app/prop-sprites', () => ({}));
vi.mock('@angular/core', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@angular/core')>()),
  Component: () => () => {},
  HostListener: () => () => {},
  ViewChild: () => () => {},
}));

function editorWithSelection(doc: LocationDocument) {
  return Object.assign(Object.create(EditorComponent.prototype) as EditorComponent, {
    history: new LocationHistory(doc),
    selections: [{ kind: 'props', id: doc.props[0].id }],
    stickyProps: false,
    autosave: vi.fn(),
    notify: vi.fn(),
  });
}

describe('changing a placed prop variant', () => {
  it.each([
    ['stone-gatehouse', 'barred-stone-gate'],
    ['open-stone-gatehouse', 'open-stone-gate'],
  ] as const)(
    'switches %s to its towerless variant in place and supports undo',
    (kind, variant) => {
      const doc = blankLocation(16, 16);
      const gate: Prop = { id: 'gate', kind, x: 8, y: 8.5, rotation: 30, scale: 0.9 };
      doc.props = [gate];
      const editor = editorWithSelection(doc);
      expect(editor.propVariants).toContain(variant);
      editor.setPropVariant(variant);
      expect(decodeLocation(encodeLocation(editor.doc)).props).toEqual([
        { ...gate, kind: variant },
      ]);
      editor.history.undo();
      expect(editor.doc.props).toEqual([gate]);
    },
  );

  it.each([
    ['chair', 'cushionColor', chairSpriteKinds[0]],
    ['carpet', 'textileColor', wovenRugKinds[0]],
  ] as const)('round-trips a recolored %s after changing to sprite art', (kind, field, variant) => {
    const doc = blankLocation(12, 12);
    doc.props = [{ id: 'prop', kind, x: 5, y: 5, rotation: 0, [field]: '#884433' }];
    const editor = editorWithSelection(doc);
    editor.setPropVariant(variant);
    const reopened = decodeLocation(encodeLocation(editor.doc));
    expect(reopened.props[0].kind).toBe(variant);
    expect(reopened.props[0]).not.toHaveProperty(field);
    editor.history.undo();
    expect(editor.doc.props[0][field]).toBe('#884433');
  });

  it('keeps the existing wall attachment and light state when changing a sconce', () => {
    const doc = blankLocation(12, 12);
    const wall = { id: 'wall', start: { x: 2, y: 5 }, end: { x: 9, y: 5 } };
    const mount = { wallId: wall.id, position: 0.4, side: -1 } as const;
    const kind = 'brass-candle-sconce';
    const variant = 'laurel-candle-sconce';
    const prop: Prop = {
      id: 'sconce',
      kind,
      ...mountedPropPose(wall, mount, 1, kind),
      mount,
      lit: false,
    };
    doc.walls = [wall];
    doc.props = [prop];
    const editor = editorWithSelection(doc);
    editor.setPropVariant(variant);
    expect(decodeLocation(encodeLocation(editor.doc)).props[0]).toEqual({
      ...prop,
      ...mountedPropPose(wall, mount, 1, variant),
      kind: variant,
    });
  });

  it('rejects a sconce that would overlap a wall opening', () => {
    const doc = blankLocation(12, 12);
    const wall = { id: 'wall', start: { x: 2, y: 5 }, end: { x: 7, y: 5 } };
    const mount = { wallId: wall.id, position: 0.3, side: 1 } as const;
    const kind = 'brass-candle-sconce';
    doc.walls = [wall];
    doc.windows = [{ id: 'window', wallId: wall.id, position: 0.46 }];
    doc.props = [{ id: 'sconce', kind, ...mountedPropPose(wall, mount, 1, kind), mount }];
    const editor = editorWithSelection(doc);
    editor.setPropVariant('triple-candle-sconce');
    expect(editor.doc).toBe(doc);
    expect(editor.autosave).not.toHaveBeenCalled();
    expect(editor.notify).toHaveBeenCalledOnce();
  });
});
