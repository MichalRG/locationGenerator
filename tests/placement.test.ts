import { describe, expect, it } from 'vitest';
import { fencesJoined } from '../src/app/fences';
import { tryProp } from '../src/app/generation-layout';
import { lightSettings } from '../src/app/lighting';
import {
  blankLocation,
  decodeLocation,
  doorOnWall,
  encodeLocation,
  Prop,
  PropKind,
  rectangularPropSize,
} from '../src/app/location';
import {
  canPlaceProp,
  faceChestAwayFromWall,
  itemOnFurniture,
  joinedFencePosition,
  propPaintOrder,
  propsByLayer,
  resizedPropPlacement,
  rotatePropGroup,
  stickyStoragePlacement,
  stickyPropPosition,
  updateChestFacing,
  wallPropOnWall,
} from '../src/app/placement';
import { placePropCopies } from '../src/app/prop-clipboard';

function prop(x: number, y: number, kind: PropKind = 'crate', rotation = 0, id = 'moving'): Prop {
  return { id, kind, rotation, x, y };
}

describe('group prop rotation', () => {
  it('turns the layout around its shared center and rejects a blocked turn as a unit', () => {
    const doc = blankLocation(12, 12);
    doc.props = [
      prop(5, 4, 'crate', 0, 'crate'),
      prop(7, 4, 'barrel', 30, 'barrel'),
      prop(6, 7, 'chair', 345, 'chair'),
      prop(3, 3, 'stool', 0, 'unselected'),
    ];
    const ids = new Set(['crate', 'barrel', 'chair']);
    const turned = rotatePropGroup(doc, ids, 90, true)!;
    for (const [i, [x, y, angle]] of [
      [7, 4, 90],
      [7, 6, 120],
      [4, 5, 75],
    ].entries()) {
      expect(turned.props[i].x).toBeCloseTo(x);
      expect(turned.props[i].y).toBeCloseTo(y);
      expect(turned.props[i].rotation).toBe(angle);
    }
    expect(turned.props[3]).toBe(doc.props[3]);
    const blocker = prop(4, 5, 'crate', 0, 'blocker');
    expect(
      rotatePropGroup({ ...doc, props: [...doc.props, blocker] }, ids, 90, true),
    ).toBeUndefined();
    expect(doc.props[0]).toEqual(prop(5, 4, 'crate', 0, 'crate'));
  });

  it('moves flower vases with the group and keeps them upright', () => {
    const doc = blankLocation(12, 12);
    doc.props = [prop(5, 5, 'rose-vase', 0, 'vase'), prop(7, 5, 'round-table', 0, 'table')];
    const turned = rotatePropGroup(doc, new Set(['vase', 'table']), 90, true)!;
    expect(turned.props[0]).toEqual(prop(6, 4, 'rose-vase', 0, 'vase'));
    expect(turned.props[1]).toEqual(prop(6, 6, 'round-table', 90, 'table'));
  });
});

describe('river wall grates', () => {
  it('snaps to a wall end across an opening and keeps the anchor when resized', () => {
    const doc = blankLocation(16, 16);
    doc.walls = [
      { id: 'north-bank', start: { x: 4, y: 1 }, end: { x: 4, y: 5 }, type: 'city' },
      { id: 'south-bank', start: { x: 4, y: 8.12 }, end: { x: 4, y: 13 }, type: 'city' },
    ];
    const grate = wallPropOnWall(doc, prop(4, 6.56, 'river-wall-grate'), false, true)!;
    expect(grate.mount).toEqual({ wallId: 'north-bank', position: 1, side: 1, pastEnd: true });
    expect(grate.rotation).toBe(90);
    expect(canPlaceProp(doc, grate)).toBe(true);
    const narrower = resizedPropPlacement(doc, { ...grate, scaleX: 0.75 }, true)!;
    expect(narrower.y).toBeCloseTo(5 + (3.12 * 0.75) / 2);
    expect(narrower.mount).toEqual(grate.mount);
    doc.props = [narrower];
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });

  it('can also attach flush to the face of a wall', () => {
    const doc = blankLocation(16, 16);
    doc.walls = [{ id: 'wall', start: { x: 2, y: 4 }, end: { x: 12, y: 4 } }];
    const grate = wallPropOnWall(doc, prop(7, 4.25, 'river-wall-grate'), false, true)!;
    expect(grate.mount).toEqual({ wallId: 'wall', position: 0.5, side: 1 });
    expect(grate.y).toBeGreaterThan(4);
    doc.props = [grate];
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });
});

describe('pasting props', () => {
  it('duplicates a group with new IDs, relative positions, and independent light settings', () => {
    const doc = blankLocation(16, 16);
    const table = { ...prop(3.5, 3.5, 'table', 15, 'table'), scale: 1.25 };
    const candle = {
      ...prop(3.7, 3.5, 'candle', 20, 'candle'),
      light: { ...lightSettings({ kind: 'candle' }), radius: 90 },
    };
    doc.props = [table, candle];
    let id = 0;
    const pasted = placePropCopies(doc, doc.props, { x: 8.5, y: 8.5 }, () => 'copy-' + ++id)!;
    expect(pasted).toEqual([
      { ...table, id: 'copy-1', x: 8.5, y: 8.5 },
      { ...candle, id: 'copy-2', x: 8.7, y: 8.5 },
    ]);
    expect(pasted[1].light).not.toBe(candle.light);
    expect(itemOnFurniture([pasted[0]], pasted[1])).toBe(true);
    expect(doc.props).toEqual([table, candle]);
  });

  it('remounts a copied prop on the destination wall and rejects a group with no valid mount', () => {
    const doc = blankLocation(16, 16);
    doc.walls = [
      { id: 'source', start: { x: 2, y: 4 }, end: { x: 7, y: 4 } },
      { id: 'target', start: { x: 9, y: 9 }, end: { x: 14, y: 9 } },
    ];
    const torch = wallPropOnWall(doc, prop(4.5, 4.2, 'wall-torch', 0, 'torch'), false, true)!;
    doc.props = [torch];
    const copies = placePropCopies(doc, [torch], { x: 11.5, y: 9.2 }, () => 'torch-copy')!;
    expect(copies[0].mount?.wallId).toBe('target');
    const saved = { ...doc, props: [...doc.props, ...copies] };
    expect(decodeLocation(encodeLocation(saved))).toEqual(saved);
    const empty = blankLocation(16, 16);
    expect(
      placePropCopies(empty, [prop(3, 5), torch], { x: 9, y: 6 }, () => 'copy'),
    ).toBeUndefined();
    expect(empty.props).toHaveLength(0);
  });
});

describe('oven placement', () => {
  it.each(['stone-oven', 'bread-oven'] as const)(
    'sets a %s flush against either face of an angled wall',
    (kind) => {
      const doc = blankLocation(16, 16);
      doc.walls = [
        { id: 'oven-wall', start: { x: 3, y: 4 }, end: { x: 11, y: 10 }, thickness: 0.34 },
      ];
      const scale = 0.82;
      const expectedDepth = 0.17 + (rectangularPropSize(kind)!.height * scale) / 2;
      for (const side of [-1, 1]) {
        const draft = { ...prop(7 - side * 0.24, 7 + side * 0.32, kind), scale };
        const oven = wallPropOnWall(doc, draft, false, false)!;
        expect(oven.mount).toEqual({ wallId: 'oven-wall', position: 0.5, side });
        expect(oven.x).toBeCloseTo(7 - side * 0.6 * expectedDepth, 8);
        expect(oven.y).toBeCloseTo(7 + side * 0.8 * expectedDepth, 8);
        expect(canPlaceProp(doc, oven)).toBe(true);
        const built = { ...doc, props: [oven] };
        expect(decodeLocation(encodeLocation(built))).toEqual(built);
        expect(doorOnWall(built, { x: 7, y: 7 }, false)).toBeUndefined();
        const blocked = { ...doc, props: [prop(oven.x, oven.y, 'crate', 0, 'crate')] };
        expect(wallPropOnWall(blocked, draft, false, false)).toBeUndefined();
      }
    },
  );
});

describe('fence placement', () => {
  it('connects gates and branches to the three independent ends of a timber junction', () => {
    const doc = blankLocation(16, 16);
    const junction = prop(8, 8, 'timber-fence-junction', 0, 'junction');
    doc.props = [junction];
    for (const draft of [
      prop(6.4, 7.5, 'timber-gate', 0, 'left'),
      prop(9.65, 7.7, 'timber-rail-fence', 0, 'right'),
      prop(8.15, 9.2, 'upright-timber-rail', 0, 'bottom'),
    ]) {
      const snapped = joinedFencePosition(doc, draft, true);
      expect(snapped).toBeDefined();
      expect(fencesJoined(junction, snapped!)).toBe(true);
      doc.props.push(snapped!);
    }
    expect(doc.props.every((part) => canPlaceProp(doc, part))).toBe(true);
  });

  it('joins both sides of a gate and keeps the shared posts valid with sticky props', () => {
    const doc = blankLocation(12, 12);
    const left = prop(3, 5, 'split-rail-fence', 0, 'left');
    doc.props = [left];
    const draft = prop(4.6, 5.2, 'wooden-gate', 5, 'gate');
    const gate = joinedFencePosition(doc, draft, true)!;
    expect(gate.rotation).toBe(0);
    expect(fencesJoined(left, gate)).toBe(true);
    doc.props.push(gate);
    const right = joinedFencePosition(
      doc,
      prop(6.7, 5.1, 'long-split-rail-fence', 0, 'right'),
      true,
    )!;
    expect(fencesJoined(gate, right)).toBe(true);
    doc.props.push(right);
    expect(doc.props.every((part) => canPlaceProp(doc, part))).toBe(true);
    expect(joinedFencePosition(doc, { ...draft, id: 'duplicate' }, false)).toBeUndefined();
    expect(joinedFencePosition(doc, gate, true)).toEqual(gate);
  });

  it('can turn a chain through a corner using rotated and scaled posts', () => {
    const doc = blankLocation(12, 12);
    const corner = { ...prop(6, 6, 'picket-fence-corner', 90, 'corner'), scale: 1.5 };
    doc.props = [corner];
    const below = prop(5.65, 4.45, 'picket-fence', 85, 'vertical');
    const right = prop(7.86, 6.55, 'double-picket-gate', 0, 'horizontal');
    const vertical = joinedFencePosition(doc, below, true)!;
    doc.props.push(vertical);
    const horizontal = joinedFencePosition(doc, right, true)!;
    expect(vertical.rotation).toBe(90);
    expect(horizontal.rotation).toBe(0);
    expect(fencesJoined(corner, vertical)).toBe(true);
    expect(fencesJoined(corner, horizontal)).toBe(true);
  });

  it('joins the original fences and checks other obstacles and prop layers', () => {
    const doc = blankLocation(12, 12);
    const fence = prop(4, 5, 'wooden-fence', 0, 'fence');
    const gate = prop(5.8, 5, 'wooden-gate');
    doc.props = [fence];
    expect(fencesJoined(fence, joinedFencePosition(doc, gate, true)!)).toBe(true);
    expect(joinedFencePosition(doc, { ...gate, layer: 'overhead' }, false)).toBeUndefined();
    doc.props.push(prop(5.85, 5, 'crate', 0, 'obstacle'));
    expect(joinedFencePosition(doc, gate, true)).toBeUndefined();
  });
});

describe('sticky prop placement', () => {
  it('snaps chests on either wall face with their front pointing away', () => {
    const doc = blankLocation(12, 12);
    doc.walls = [{ id: 'wall', start: { x: 2, y: 6 }, end: { x: 10, y: 6 } }];
    const draft = prop(5.5, 6.91, 'chest', 90);
    const south = stickyStoragePlacement(doc, draft, { x: 5.5, y: 6.5 })!;
    const north = stickyStoragePlacement(doc, { ...draft, y: 5.09 }, { x: 5.5, y: 5.5 })!;
    expect(south.rotation).toBe(0);
    expect(south.y).toBeCloseTo(6.4);
    expect(north.rotation).toBe(180);
    expect(north.y).toBeCloseTo(5.6);
    expect(canPlaceProp(doc, south)).toBe(true);
    expect(canPlaceProp(doc, north)).toBe(true);
  });

  it('pulls a wardrobe to the edge of nearby furniture while retaining its rotation', () => {
    const doc = blankLocation(12, 12);
    doc.props = [prop(5, 5, 'crate', 0, 'crate')];
    const draft = prop(5.96, 5.04, 'wardrobe', 90);
    const snapped = stickyStoragePlacement(doc, draft, { x: 6.5, y: 5.5 })!;
    expect(snapped.x).toBeCloseTo(5.59);
    expect(snapped.y).toBeCloseTo(5);
    expect(snapped.rotation).toBe(90);
    expect(canPlaceProp(doc, snapped)).toBe(true);
  });

  it('uses the same wall contact when generating a chest and wardrobe', () => {
    const doc = blankLocation(12, 12);
    doc.walls = [{ id: 'wall', start: { x: 2, y: 6 }, end: { x: 10, y: 6 } }];
    expect(tryProp(doc, 'chest', { x: 4, y: 6.75 })).toBe(true);
    expect(tryProp(doc, 'wardrobe', { x: 7, y: 6.76 })).toBe(true);
    expect(doc.props[0].y).toBeCloseTo(6.4);
    expect(doc.props[1].y).toBeCloseTo(6.42);
    expect(doc.props.every((prop) => canPlaceProp(doc, prop))).toBe(true);
  });

  it('turns the chest with a diagonal wall and handles wall edits and open ground', () => {
    const doc = blankLocation(12, 12);
    const chest = prop(4, 5, 'chest', 105, 'saved');
    expect(faceChestAwayFromWall(doc, chest)).toBe(chest);
    doc.walls = [{ id: 'diagonal', start: { x: 2, y: 2 }, end: { x: 9, y: 9 } }];
    doc.props = [chest];
    const facing = updateChestFacing(doc).props[0];
    expect(facing).toEqual({ ...chest, rotation: 45 });
    expect(faceChestAwayFromWall(doc, { ...chest, x: 5, y: 4 }).rotation).toBe(225);
    doc.props.push(prop(9, 3, 'wardrobe', 0, 'obstacle'));
    const draft = prop(9, 3, 'chest');
    expect(stickyStoragePlacement(doc, draft, draft)).toBeUndefined();
  });

  it('lets loose tools rest on rotated wardrobes and crates and paints them above the furniture', () => {
    const doc = blankLocation(8, 8);
    const wardrobe = prop(4, 3, 'wardrobe', 90, 'wardrobe');
    const broom = prop(4, 3, 'broom', 0, 'broom');
    const crate = prop(4, 6, 'crate', 0, 'crate');
    const rope = prop(4, 6, 'rope', 0, 'rope');
    doc.props = [wardrobe, crate];
    expect(itemOnFurniture(doc.props, broom)).toBe(true);
    expect(stickyPropPosition(doc, broom, { x: 4.5, y: 3.5 })).toEqual({ x: 4, y: 3 });
    expect(canPlaceProp(doc, rope)).toBe(true);
    expect(canPlaceProp(doc, { ...rope, x: 4.17 })).toBe(false);
    expect(canPlaceProp(doc, prop(4, 6, 'plate'))).toBe(false);
    expect(propPaintOrder([rope, broom, wardrobe, crate])).toEqual([wardrobe, crate, rope, broom]);
  });

  it('lets overhead stock rest on barrel tops and crates within their footprints', () => {
    const doc = blankLocation(8, 8);
    const barrel = prop(2, 2, 'barrel', 0, 'barrel');
    const crate = prop(5, 5, 'crate', 90, 'crate');
    const rope = { ...prop(2, 2, 'rope', 13, 'rope'), layer: 'overhead', scale: 0.81 } as const;
    const rolls = {
      ...prop(5, 5, 'golden-roll-basket', 0, 'rolls'),
      layer: 'overhead',
      scale: 0.67,
    } as const;
    doc.props = [barrel, crate, rope, rolls];
    expect(itemOnFurniture([barrel], rope)).toBe(true);
    expect(itemOnFurniture([crate], rolls)).toBe(true);
    expect(canPlaceProp(doc, rope)).toBe(true);
    expect(canPlaceProp(doc, rolls)).toBe(true);
    expect(canPlaceProp(doc, { ...rope, x: 2.2 })).toBe(false);
    expect(canPlaceProp(doc, { ...rolls, scale: 1 })).toBe(false);
    expect(propsByLayer(doc.props)).toEqual({
      'ground-props': [],
      props: [barrel, crate],
      overhead: [rope, rolls],
    });
  });

  it('lets a ceiling lamp share floor space with furniture and still respects other ceiling lamps', () => {
    const doc = blankLocation(8, 8);
    const table = prop(4.5, 4.5, 'table', 0, 'table');
    const lamp = prop(4.5, 4.5, 'ceiling-lamp', 0, 'lamp');
    doc.props = [table];
    expect(stickyPropPosition(doc, lamp, lamp)).toEqual({ x: lamp.x, y: lamp.y });
    doc.props = [lamp];
    expect(canPlaceProp(doc, table)).toBe(true);
    expect(canPlaceProp(doc, { ...lamp, id: 'other-lamp' })).toBe(false);
  });

  it('uses the grid in open space and keeps the body inside the map', () => {
    const doc = blankLocation(8, 8);
    expect(stickyPropPosition(doc, prop(3.2, 4.4), { x: 3.5, y: 4.5 })).toEqual({ x: 3.5, y: 4.5 });
    const corner = stickyPropPosition(doc, prop(0, 0), { x: 0, y: 0 })!;
    expect(corner.x).toBeCloseTo(0.28);
    expect(corner.y).toBeCloseTo(0.28);
  });

  it('aligns crate faces and blocks a deeply overlapping stamp', () => {
    const doc = blankLocation(8, 8);
    doc.props = [prop(4, 4, 'crate', 0, 'fixed')];
    const draft = prop(4.44, 4.07);
    const snapped = stickyPropPosition(doc, draft, { x: 4.5, y: 4.5 })!;
    expect(snapped.x).toBeCloseTo(4.56);
    expect(snapped.y).toBeCloseTo(4);
    expect(canPlaceProp(doc, { ...draft, ...snapped })).toBe(true);
    expect(stickyPropPosition(doc, prop(4, 4), { x: 4.5, y: 4.5 })).toBeUndefined();
  });

  it('fits a prop into a corner formed by two crates', () => {
    const doc = blankLocation(8, 8);
    doc.props = [prop(4, 4.56, 'crate', 0, 'left'), prop(4.56, 4, 'crate', 0, 'top')];
    const draft = prop(4.48, 4.48);
    const snapped = stickyPropPosition(doc, draft, { x: 4.5, y: 4.5 })!;
    expect(snapped.x).toBeCloseTo(4.56);
    expect(snapped.y).toBeCloseTo(4.56);
    expect(canPlaceProp(doc, { ...draft, ...snapped })).toBe(true);
  });

  it('accounts for rotation when a crate touches a wall', () => {
    const doc = blankLocation(8, 8);
    doc.walls = [{ id: 'wall', start: { x: 1, y: 4 }, end: { x: 7, y: 4 } }];
    const draft = prop(4, 4.35, 'crate', 45);
    const snapped = stickyPropPosition(doc, draft, { x: 4.5, y: 4.5 })!;
    expect(snapped.x).toBeCloseTo(4);
    expect(snapped.y).toBeCloseTo(4.508);
    expect(canPlaceProp(doc, draft)).toBe(false);
    expect(canPlaceProp(doc, { ...draft, ...snapped })).toBe(true);
  });

  it('ignores the moved prop itself and avoids barrel bodies and open door leaves', () => {
    const doc = blankLocation(8, 8);
    const barrel = prop(3, 5, 'barrel');
    doc.props = [barrel, prop(2.42, 5, 'barrel', 0, 'fixed')];
    expect(canPlaceProp(doc, barrel)).toBe(true);
    expect(canPlaceProp(doc, { ...barrel, x: 2.85 })).toBe(false);
    doc.walls = [{ id: 'wall', start: { x: 1, y: 3 }, end: { x: 7, y: 3 } }];
    const byDoor = prop(3.69, 3.64, 'barrel', 0, 'near-door');
    expect(canPlaceProp(doc, byDoor)).toBe(true);
    doc.doors = [{ id: 'door', wallId: 'wall', position: 0.5, rotation: 90 }];
    expect(canPlaceProp(doc, byDoor)).toBe(false);
  });

  it('uses the long and short sides of a rotated bed when checking furniture collisions', () => {
    const doc = blankLocation(8, 8);
    doc.props = [prop(4, 4, 'bed', 90, 'bed')];
    expect(canPlaceProp(doc, prop(5.14, 4, 'barrel'))).toBe(false);
    expect(canPlaceProp(doc, prop(5.2, 4, 'barrel'))).toBe(true);

    const chair = prop(4.05, 4.7, 'chair');
    const snapped = stickyPropPosition(doc, chair, chair)!;
    expect(snapped.x).toBeCloseTo(4);
    expect(snapped.y).toBeCloseTo(4.84);
    expect(canPlaceProp(doc, { ...chair, ...snapped })).toBe(true);
  });

  it('uses the scaled footprint of an existing table when checking nearby props', () => {
    const doc = blankLocation(8, 8);
    doc.props = [{ ...prop(4, 4, 'table', 0, 'table'), scale: 2 }];
    expect(canPlaceProp(doc, prop(5.7, 4, 'barrel'))).toBe(false);
    expect(canPlaceProp(doc, prop(5.85, 4, 'barrel'))).toBe(true);
    expect(canPlaceProp(doc, { ...prop(1.2, 4, 'table'), scale: 2 })).toBe(false);
  });

  it('leaves room beside the rounded corners of a round table', () => {
    const doc = blankLocation(8, 8);
    const table = prop(4, 4, 'round-table', 0, 'table');
    const barrel = prop(4.72, 4.72, 'barrel');
    doc.props = [table];
    expect(canPlaceProp(doc, barrel)).toBe(true);
    expect(canPlaceProp(doc, { ...barrel, x: 4.63, y: 4.63 })).toBe(false);
  });

  it('accounts for wagon orientation and keeps scaled carts from clipping map edges', () => {
    const doc = blankLocation(8, 8);
    doc.props = [prop(4, 4, 'merchant-wagon', 90, 'wagon')];
    expect(canPlaceProp(doc, prop(5.37, 4, 'barrel'))).toBe(false);
    expect(canPlaceProp(doc, prop(5.5, 4, 'barrel'))).toBe(true);
    expect(canPlaceProp(doc, { ...prop(0.7, 4, 'handcart', 90), scale: 2 })).toBe(false);
  });

  it('allows props on the city wall deck while keeping the parapets clear', () => {
    const doc = blankLocation(12, 12);
    doc.walls = [
      {
        id: 'rampart',
        type: 'city',
        thickness: 3,
        start: { x: 2, y: 4 },
        end: { x: 10, y: 4 },
      },
    ];
    const crate = prop(6, 4);
    expect(canPlaceProp(doc, crate)).toBe(true);
    expect(canPlaceProp(doc, { ...crate, y: 5.3 })).toBe(false);
    expect(stickyPropPosition(doc, crate, { x: 6.5, y: 4.5 })).toEqual({ x: 6.5, y: 4.5 });
    doc.walls.push({
      ...doc.walls[0],
      id: 'corner',
      start: doc.walls[0].end,
      end: { x: 10, y: 8 },
    });
    expect(canPlaceProp(doc, prop(10, 4))).toBe(true);
  });

  it('accounts for the long side of a rotated bridge', () => {
    const doc = blankLocation(12, 12);
    doc.props = [prop(5, 5, 'stone-bridge', 90, 'bridge')];
    expect(canPlaceProp(doc, prop(5, 7.5))).toBe(false);
    expect(canPlaceProp(doc, prop(6.5, 5))).toBe(true);
  });
});
