import { describe, expect, it } from 'vitest';
import { blankLocation, mountedPropPose, WallMount, Wall } from '../src/app/location';
import { removeFeatures, selectionBox, selectionsInBox } from '../src/app/selection';

describe('box selection', () => {
  it('selects fully enclosed features inside a larger floor and respects a rotated footprint', () => {
    const doc = blankLocation(12, 12);
    doc.props = [
      { id: 'crate', kind: 'crate', rotation: 0, x: 4, y: 4 },
      { id: 'stairs', kind: 'stone-stairs', rotation: 90, x: 6, y: 4 },
      { id: 'barrel', kind: 'barrel', rotation: 0, x: 4, y: 5.3 },
    ];
    doc.floors = [
      {
        id: 'floor',
        material: 'wood',
        outline: [
          { x: 1, y: 1 },
          { x: 10, y: 1 },
          { x: 10, y: 10 },
          { x: 1, y: 10 },
        ],
        holes: [],
      },
    ];
    expect(selectionsInBox(doc, selectionBox({ x: 7, y: 4.65 }, { x: 3.5, y: 3.35 }))).toEqual([
      { kind: 'props', id: 'crate' },
      { kind: 'props', id: 'stairs' },
    ]);
  });

  it('can delete walls and unrelated features together while removing wall attachments', () => {
    const doc = blankLocation(12, 12);
    const wall: Wall = { id: 'wall', start: { x: 1, y: 3 }, end: { x: 8, y: 3 } };
    const mount: WallMount = { wallId: wall.id, position: 0.6, side: 1 };
    doc.walls = [wall, { ...wall, id: 'other' }];
    doc.doors = [
      { id: 'door', wallId: 'wall', position: 0.2 },
      { id: 'other', wallId: 'other', position: 0.4 },
    ];
    doc.windows = [{ id: 'window', wallId: 'wall', position: 0.5 }];
    doc.props = [
      { id: 'torch', kind: 'wall-torch', ...mountedPropPose(wall, mount, 1), mount },
      { id: 'crate', kind: 'crate', rotation: 0, x: 4, y: 4 },
      { id: 'bed', kind: 'bed', rotation: 0, x: 5, y: 5 },
    ];
    const after = removeFeatures(doc, [
      { kind: 'walls', id: 'wall' },
      { kind: 'props', id: 'crate' },
    ]);
    expect(after.walls.map(({ id }) => id)).toEqual(['other']);
    expect(after.doors.map(({ id }) => id)).toEqual(['other']);
    expect(after.windows).toEqual([]);
    expect(after.props.map(({ id }) => id)).toEqual(['bed']);
    expect(doc.props).toHaveLength(3);
  });
});
