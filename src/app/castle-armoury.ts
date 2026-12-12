import { roomPropPlacement } from './cottage-furnishings';
import { Lot, pick, seededRandom } from './generation-layout';
import {
  furnitureSizes,
  LocationDocument,
  Point,
  Prop,
  PropKind,
  rectangularPropSize,
} from './location';
import { propFootprint, wallPropOnWall } from './placement';

type RoomPlacement = ReturnType<typeof roomPropPlacement>;
const armour = [
  'cloaked-armour-stand',
  'fur-armour-stand',
  'guard-armour-stand',
  'heraldic-armour-stand',
  'empty-armour-stand',
  'chainmail-armour-stand',
] as const;
const displayWeapons = [
  ['axe', 'sword'],
  ['halberd', 'mace'],
  ['shield', 'bow'],
  ['quiver', 'dagger'],
] as const;

function pointAlongWall(
  { x, y, width, height }: Lot,
  side: number,
  span: number,
  inset: number,
): Point {
  if (side === 0) return { x: x + span, y: y + inset };
  if (side === 1) return { x: x + width - inset, y: y + span };
  if (side === 2) return { x: x + width - span, y: y + height - inset };
  return { x: x + inset, y: y + height - span };
}

function furnishDisplayTables(
  doc: LocationDocument,
  bounds: Lot,
  place: RoomPlacement,
  mirrored: boolean,
): void {
  const { x, y, width, height } = bounds;
  const depth = Math.min(width, height);
  if (depth < 2.7) return;
  const scale = depth >= 5 ? 0.9 : 0.72;
  const rotation = width >= height * 0.9 ? 0 : 90;
  const start = doc.props.length;
  const footprints =
    depth >= 5
      ? [
          [2, 2],
          [2, 1],
          [1, 1],
        ]
      : [
          [2, 1],
          [1, 1],
        ];
  const centers = [
    { x: x + width * 0.5, y: y + height * 0.52 },
    { x: x + width * 0.55, y: y + height * 0.65 },
    { x: x + width * 0.45, y: y + height * 0.4 },
  ];
  const localPoint = (point: Point, across: number, along: number) => ({
    x: point.x + (rotation === 0 ? across : -along),
    y: point.y + (rotation === 0 ? along : across),
  });
  for (const [columns, rows] of footprints) {
    const tableWidth = furnitureSizes.table.width * scale;
    const tableDepth = furnitureSizes.table.height * scale;
    if (
      columns * tableWidth > (rotation === 0 ? width : height) - 1.24 ||
      rows * tableDepth > (rotation === 0 ? height : width) - 1.24
    )
      continue;
    for (const center of centers) {
      const tables: Prop[] = [];
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          const point = localPoint(
            center,
            (column - (columns - 1) / 2) * tableWidth,
            (row - (rows - 1) / 2) * tableDepth,
          );
          const table = place('table', point, { rotation, scale });
          if (table) tables.push(table);
        }
      }
      if (tables.length !== columns * rows) {
        doc.props.length = start;
        continue;
      }
      for (const [i, table] of tables.entries()) {
        const weapons = displayWeapons[(i + (mirrored ? 1 : 0)) % displayWeapons.length];
        for (const [slot, kind] of weapons.entries()) {
          const setting = localPoint(table, 0, (slot === 0 ? -0.24 : 0.23) * scale);
          place(kind, setting, { rotation, scale: scale * 0.73, layer: 'overhead' }, table);
        }
      }
      return;
    }
  }
}

export function furnishCastleArmoury(
  doc: LocationDocument,
  room: Lot,
  bounds: Lot,
  uprightRotation: number,
  place = roomPropPlacement(doc, room, bounds),
): void {
  const { width, height } = bounds;
  const { x: left, y: top, width: roomWidth, height: roomHeight } = room;
  const random = seededRandom(doc.seed + '/castle-armoury/' + room.x + '/' + room.y);
  const mirrored = random() < 0.5;
  const lengths = [width, height, width, height];
  const walls = lengths.map((length, side) => ({
    length,
    rotation: side * 90,
    point: (span: number, inset: number) => pointAlongWall(bounds, side, span, inset),
  }));
  const depth = Math.min(width, height);
  const scale = depth < 1.6 ? 0.43 : depth < 3.2 ? 0.65 : depth < 4.4 ? 0.81 : 0.96;
  const across = width >= height * 0.9;
  const first = (across ? 0 : 1) + (mirrored ? 2 : 0);
  const showcase = walls[first];
  const racks: readonly PropKind[] = mirrored
    ? ['sword-display-rack', 'mixed-weapon-rack']
    : ['mixed-weapon-rack', 'polearm-display-rack'];
  const line = (
    wall: (typeof walls)[number],
    kinds: readonly PropKind[],
    rotation: number,
    itemScale: number,
  ) => {
    let span = 0.17;
    let placed = 0;
    for (const kind of kinds) {
      const size = rectangularPropSize(kind)!;
      const horizontal = (wall.rotation - rotation) % 180 === 0;
      const breadth = (horizontal ? size.width : size.height) * itemScale;
      const depth = (horizontal ? size.height : size.width) * itemScale;
      for (let offset = span; offset + breadth <= wall.length - 0.17; offset += 0.24) {
        const item = [0.17, 0.37, 0.56].some((inset) =>
          place(kind, wall.point(offset + breadth / 2, depth / 2 + inset), {
            rotation,
            scale: itemScale,
          }),
        );
        if (!item) continue;
        span = offset + breadth + 0.06;
        placed++;
        break;
      }
    }
    return placed;
  };
  const showpieces = mirrored
    ? [...racks, ...armour]
    : [...armour.slice(0, 4), ...racks, ...armour.slice(4)];
  const displayed = line(
    showcase,
    depth >= 4 ? showpieces : [...racks, ...armour],
    uprightRotation,
    scale,
  );
  if (displayed < 2) {
    for (const index of [1, 2, 3]) {
      if (line(walls[(first + index) % 4], [...racks, armour[2]], uprightRotation, scale) > 0)
        break;
    }
  }
  furnishDisplayTables(doc, bounds, place, mirrored);
  const cabinets = walls[(first + 2) % 4];
  line(
    cabinets,
    ['cupboard', 'cupboard', 'chest', 'cupboard', 'cupboard'],
    cabinets.rotation,
    scale,
  );

  if (depth >= 3.8) {
    const spare = walls[(first + (mirrored ? 1 : 3)) % 4];
    const dummy = mirrored ? 'padded-training-dummy' : 'straw-training-dummy';
    [0.75, 0.25, 0.58].some((fraction) =>
      place(dummy, spare.point(spare.length * fraction, 0.86), {
        scale: 0.88,
        rotation: uprightRotation,
      }),
    );
  }

  const mountSide = (first + 1) % 4;
  const wall = walls[mountSide];
  const span = wall.rotation % 180 === 0 ? roomWidth : roomHeight;
  for (const fraction of [0.31, 0.48, 0.65]) {
    const weapon = wallPropOnWall(
      doc,
      {
        id: 'prop-' + doc.props.length,
        kind: pick(random, ['quiver', 'bow', 'sword'] as const),
        ...pointAlongWall(room, mountSide, span * fraction, 0.12),
        rotation: wall.rotation,
        scale: Math.min(0.82, scale),
      },
      false,
      true,
      (prop) =>
        prop.rotation === wall.rotation &&
        propFootprint(prop).every(
          (corner) =>
            prop.x + corner.x >= left &&
            prop.x + corner.x <= left + roomWidth &&
            prop.y + corner.y >= top &&
            prop.y + corner.y <= top + roomHeight,
        ),
    );
    if (weapon) doc.props.push(weapon);
  }
}
