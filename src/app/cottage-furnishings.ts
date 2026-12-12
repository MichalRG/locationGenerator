import { integer, Lot, pick, Random, seededRandom } from './generation-layout';
import { isWallDecoration } from './imported-prop-catalog';
import {
  doorHalfWidth,
  fireplaceKinds,
  furnitureSizes,
  isGroundCover,
  isOven,
  isWallLight,
  LocationDocument,
  Point,
  Prop,
  PropKind,
  rectangularPropSize,
  wallPoint,
} from './location';
import {
  canPlaceProp,
  isStickyStorage,
  itemOnFurniture,
  propFootprint,
  stickyStoragePlacement,
  wallPropOnWall,
} from './placement';
import { stockStorageRoom } from './storage-furnishings';

const blanketColors = ['#7d433e', '#4b6579', '#69734c', '#86734b', '#745975', '#42716b'] as const;
const cottageTools = ['hammer', 'rope', 'broom'] as const;
const tableSettings = [
  ['plate', 0.62],
  ['cutlery', 0.54],
  ['bread-loaf', 0.76],
  ['cheese-wheel', 0.57],
] as const;

type ExteriorClear = (point: Point, radius: number) => boolean;

export function roomPropPlacement(doc: LocationDocument, room: Lot, bounds = room) {
  const { x, y, width, height } = room;
  const doors: Lot[] = [];
  for (const door of doc.doors) {
    const wall = doc.walls.find(({ id }) => id === door.wallId);
    if (!wall) continue;
    const center = wallPoint(wall, door.position);
    const halfWidth = door.double ? doorHalfWidth(true) + 0.1 : 0.37;
    if (wall.start.y === wall.end.y && center.x > x && center.x < x + width) {
      if (center.y === y || center.y === y + height)
        doors.push({
          x: center.x - halfWidth,
          y: center.y === y ? y : y + height - 0.87,
          width: halfWidth * 2,
          height: 0.87,
        });
    } else if (wall.start.x === wall.end.x && center.y > y && center.y < y + height) {
      if (center.x === x || center.x === x + width)
        doors.push({
          x: center.x === x ? x : x + width - 0.87,
          y: center.y - halfWidth,
          width: 0.87,
          height: halfWidth * 2,
        });
    }
  }
  return (
    kind: PropKind,
    { x: px, y: py }: Point,
    details: Partial<
      Pick<
        Prop,
        | 'rotation'
        | 'scale'
        | 'scaleX'
        | 'scaleY'
        | 'blanketColor'
        | 'cushionColor'
        | 'textileColor'
        | 'layer'
      >
    > = {},
    support?: Prop,
    accepts?: (prop: Prop) => boolean,
  ): Prop | undefined => {
    const draft: Prop = {
      id: 'prop-' + doc.props.length,
      kind,
      x: px,
      y: py,
      rotation: 0,
      ...details,
    };
    const fits = (prop: Prop): boolean => {
      if (accepts && !accepts(prop)) return false;
      const corners = propFootprint(prop);
      const left = prop.x + Math.min(...corners.map((corner) => corner.x));
      const right = prop.x + Math.max(...corners.map((corner) => corner.x));
      const top = prop.y + Math.min(...corners.map((corner) => corner.y));
      const bottom = prop.y + Math.max(...corners.map((corner) => corner.y));
      if (
        left < bounds.x ||
        right > bounds.x + bounds.width ||
        top < bounds.y ||
        bottom > bounds.y + bounds.height
      )
        return false;
      if (support) return itemOnFurniture([support], prop);
      return (
        isGroundCover(kind) ||
        !doors.some(
          (door) =>
            right > door.x &&
            left < door.x + door.width &&
            bottom > door.y &&
            top < door.y + door.height,
        )
      );
    };
    const prop = isStickyStorage(kind)
      ? stickyStoragePlacement(doc, draft, draft, fits)
      : isOven(kind) || isWallLight(kind) || isWallDecoration(kind)
        ? wallPropOnWall(doc, draft, false, true, fits)
        : fits(draft) && canPlaceProp(doc, draft)
          ? draft
          : undefined;
    if (!prop) return;
    doc.props.push(prop);
    return prop;
  };
}

export function placeShieldOnFurniture(
  place: ReturnType<typeof roomPropPlacement>,
  furniture: readonly (Prop | undefined)[],
): boolean {
  return furniture.some((support) => {
    if (!support) return false;
    const scale = support.scale ?? 1;
    const angle = (support.rotation * Math.PI) / 180;
    return [0, 0.37, -0.37].some((offset) =>
      place(
        'shield',
        {
          x: support.x + Math.cos(angle) * offset * scale,
          y: support.y + Math.sin(angle) * offset * scale,
        },
        { rotation: support.rotation, scale: Math.max(0.25, 0.8 * scale) },
        support,
      ),
    );
  });
}

export function addCottageHearth(
  doc: LocationDocument,
  room: Lot,
  random: Random,
  exteriorClear: ExteriorClear,
  maxScale = 1,
): boolean {
  const kind = pick(random, fireplaceKinds);
  const sides = [room.x + room.width, room.x];
  if (random() < 0.5) sides.reverse();
  const scale = Math.min(room.width >= 5 ? 0.87 : 0.73, maxScale);
  const chimneyScale = scale * 0.95;
  for (const x of sides) {
    const inward = x === room.x ? 1 : -1;
    const wall = doc.walls.find(
      ({ start, end }) =>
        start.x === x && end.x === x && start.y <= room.y && end.y >= room.y + room.height,
    );
    if (!wall) continue;
    for (const offset of [0.52, 0.68, 0.37]) {
      const y = room.y + room.height * offset;
      const hearth = wallPropOnWall(
        doc,
        {
          id: 'prop-' + doc.props.length,
          kind,
          rotation: 0,
          x: x + inward * 0.32,
          y,
          scale,
        },
        false,
        true,
      );
      if (hearth?.mount?.wallId !== wall.id) continue;
      const chimney = wallPropOnWall(
        { ...doc, props: [...doc.props, hearth] },
        {
          id: 'prop-' + (doc.props.length + 1),
          kind: 'chimney',
          rotation: 0,
          x: x - inward * 0.32,
          y,
          scale: chimneyScale,
        },
        false,
        true,
      );
      if (
        chimney?.mount?.wallId === wall.id &&
        chimney.mount.position === hearth.mount.position &&
        chimney.mount.side === -hearth.mount.side &&
        exteriorClear(chimney, 0.44 * chimneyScale)
      ) {
        doc.props.push(hearth, chimney);
        return true;
      }
    }
  }
  return false;
}

export function furnishCottage(
  doc: LocationDocument,
  room: Lot,
  front: 'north' | 'south',
  random: Random,
  exteriorClear: ExteriorClear,
): void {
  const { x, y, width, height } = room;
  const forward = front === 'south' ? 1 : -1;
  const rear = forward === 1 ? y : y + height;
  const point = (across: number, depth: number) => ({ x: x + across, y: rear + forward * depth });
  const facing = forward === 1 ? 0 : 180;
  const door = Math.floor(width / 2) + 0.5;
  const compact = width < 4 || height < 4;
  const tiny = Math.min(width, height) <= 2;

  const place = roomPropPlacement(doc, room);

  const beds = random();
  const bedKind = beds < 0.34 || (beds < 0.69 && width < 4 && !tiny) ? 'double-bed' : 'bed';
  const bedScale = tiny ? 0.58 : compact ? 0.82 : 1;
  const bedDepth = 0.14 + (furnitureSizes.bed.height * bedScale) / 2;
  const bedX = 0.16 + (furnitureSizes[bedKind].width * bedScale) / 2;
  const bed = (kind: 'bed' | 'double-bed', across: number) =>
    place(kind, point(across, bedDepth), {
      rotation: facing,
      scale: bedScale,
      blanketColor: pick(random, blanketColors),
    });
  if (!bed(bedKind, bedX) && bedKind === 'double-bed')
    bed('bed', 0.16 + (furnitureSizes.bed.width * bedScale) / 2);
  if (bedKind === 'bed' && beds < 0.69 && width >= 4) bed('bed', bedX + bedScale * 0.96 + 0.13);
  if (!compact && random() < 0.46) addCottageHearth(doc, room, random, exteriorClear);

  const cabinetKind = pick(random, ['cupboard', 'wardrobe'] as const);
  const cabinetScale = tiny ? 0.48 : compact ? 0.73 : 0.95;
  const cabinetSize = rectangularPropSize(cabinetKind)!;
  const cabinet = place(
    cabinetKind,
    point(
      width - 0.17 - (cabinetSize.width * cabinetScale) / 2,
      0.15 + (cabinetSize.height * cabinetScale) / 2,
    ),
    { rotation: facing, scale: cabinetScale },
  );

  const tableKind = random() < 0.18 ? 'round-table' : 'table';
  const tableScale = (tiny ? 0.54 : compact ? 0.76 : 1) * (tableKind === 'round-table' ? 0.86 : 1);
  const { width: tableWidth, height: tableHeight } = furnitureSizes[tableKind];
  const chairScale = tiny ? 0.43 : compact ? 0.65 : 0.9;
  const spacing = (furnitureSizes.chair.height * chairScale) / 2 + 0.068;
  const horizontal = (tableWidth * tableScale) / 2 + spacing;
  const vertical = (tableHeight * tableScale) / 2 + spacing;
  const seats = [
    { x: 0, y: -vertical, rotation: 0 },
    { x: horizontal, y: 0, rotation: 90 },
    { x: 0, y: vertical, rotation: 180 },
    { x: -horizontal, y: 0, rotation: 270 },
  ];
  const firstSeat = integer(random, 0, seats.length - 1);

  function seatTable(table: Prop): boolean {
    const target = compact ? 1 : 2;
    let remaining = target;
    for (const slide of [0, -0.23, 0.23]) {
      for (const i of [0, 2, 1, 3]) {
        const seat = seats[(i + firstSeat) % seats.length];
        const at = {
          x: table.x + seat.x + (seat.x === 0 ? slide : 0),
          y: table.y + seat.y + (seat.y === 0 ? slide : 0),
        };
        if (place('chair', at, { scale: chairScale, rotation: seat.rotation }) && --remaining === 0)
          return true;
      }
    }
    return remaining < target;
  }

  const tableSlots = [
    point(width * 0.32, height * 0.64),
    point(width * 0.72, height * 0.64),
    point(width * 0.28, height * 0.76),
    point(width * 0.74, height * 0.52),
    point(width * 0.33, height * 0.79),
    point(width * 0.6, height * 0.51),
    point(width * 0.72, height * 0.43),
    point(width * 0.5, height * 0.49),
  ];
  if (random() < 0.5) [tableSlots[0], tableSlots[1]] = [tableSlots[1], tableSlots[0]];
  let table: Prop | undefined;
  let firstTable: Prop | undefined;
  for (const center of tableSlots) {
    table = place(tableKind, center, { scale: tableScale });
    if (!table) continue;
    if (seatTable(table)) break;
    firstTable ??= table;
    doc.props.pop();
    table = undefined;
  }
  if (!table && firstTable) {
    table = firstTable;
    doc.props.push(table);
  }
  if (table) {
    const center = table;
    const offsets = [
      { x: -0.36, y: 0.13 },
      { x: 0.34, y: -0.13 },
      { x: -0.26, y: -0.21 },
      { x: 0.28, y: 0.19 },
      { x: 0.02, y: 0.18 },
      { x: 0.02, y: -0.18 },
    ];
    const set = (kind: PropKind, scale: number, positions: Point[], rotation = 0) =>
      positions.some(({ x, y }) =>
        place(
          kind,
          {
            x: center.x + x * tableScale,
            y: center.y + y * tableScale,
          },
          { scale: Math.max(0.25, scale * tableScale), rotation },
          center,
        ),
      );
    set('candle', 0.87, offsets);
    const phase = integer(random, 0, tableSettings.length - 1);
    for (let i = 0; i < tableSettings.length; i++) {
      const [kind, chance] = tableSettings[(phase + i) % tableSettings.length];
      if (random() < chance) {
        const rotation =
          kind === 'cutlery' ? facing : (facing + integer(random, -12, 12) + 360) % 360;
        set(kind, 0.76, offsets, rotation);
      }
    }
  }

  const storage = cabinet ? [cabinet] : [];
  const storageSlots = [
    point(width - 0.71, height - 0.52),
    point(0.72, height - 0.52),
    point(width - 0.62, height * 0.47),
    point(width * 0.5, 0.51),
  ];
  for (const [kind, chance] of [
    ['chest', 0.7],
    ['crate', 0.5],
  ] as const) {
    if (random() >= chance) continue;
    for (const at of storageSlots) {
      const base = place(kind, at, {
        rotation: facing,
        scale: tiny ? 0.59 : compact ? 0.77 : 0.95,
      });
      if (base) {
        storage.push(base);
        break;
      }
    }
  }
  for (const base of storage) {
    if (random() >= 0.75) continue;
    const tool = pick(random, cottageTools);
    const scale = Math.max(
      0.25,
      (base.scale ?? 1) * (base.kind === 'crate' ? 0.47 : base.kind === 'chest' ? 0.69 : 0.88),
    );
    const rotation = (base.rotation + (tool === 'rope' ? 15 : 90)) % 360;
    place(tool, base, { scale, rotation }, base);
  }
  if (random() < 0.56) {
    for (const base of [...storage, ...(table ? [table] : [])]) {
      const scale = Math.max(0.25, (base.scale ?? 1) * 0.72);
      const rotation = (base.rotation + 8) % 360;
      if (
        place(
          'book',
          { x: base.x + 0.19 * (base.scale ?? 1), y: base.y },
          { scale, rotation },
          base,
        ) ||
        place('book', base, { scale, rotation }, base)
      )
        break;
    }
  }
  if (random() < 0.67) {
    const left = door - 0.77;
    const right = door + 0.77;
    [left, right].some((across) =>
      place('boots', point(across, height - 0.54), {
        rotation: (facing + integer(random, 22, 65)) % 360,
        scale: tiny ? 0.62 : 0.86,
      }),
    );
  }
  if (random() < 0.49) {
    const first = integer(random, 0, 3);
    const inset = tiny ? 0.41 : 0.5;
    const corners = [0, 1, 2, 3].map((i) => {
      const corner = (first + i) % 4;
      return {
        x: x + (corner === 0 || corner === 3 ? inset : width - inset),
        y: y + (corner < 2 ? inset : height - inset),
        rotation: corner * 90,
      };
    });
    const at =
      corners.find((spot) =>
        doc.props.every(
          (prop) => isGroundCover(prop.kind) || Math.hypot(prop.x - spot.x, prop.y - spot.y) > 0.63,
        ),
      ) ?? corners[0];
    place('cobweb', at, { rotation: at.rotation, scale: tiny ? 0.61 : 0.82 });
  }
  if (random() < 0.64)
    place('dust', point(width * (0.32 + 0.36 * random()), height * 0.61), {
      rotation: integer(random, 0, 359),
      scale: tiny ? 0.49 : 0.82,
    });
}

export type CottageAnnexUse = 'Storeroom' | 'Office';

export function furnishCottageAnnex(
  doc: LocationDocument,
  room: Lot,
  use: CottageAnnexUse,
  opensFrom: 'west' | 'east',
  front: 'north' | 'south',
  random: Random,
): void {
  const place = roomPropPlacement(doc, room);
  const inward = opensFrom === 'west' ? 1 : -1;
  const forward = front === 'south' ? 1 : -1;
  const facing = forward === 1 ? 0 : 180;
  const point = (side: number, depth: number) => ({
    x: (inward === 1 ? room.x : room.x + room.width) + inward * side,
    y: (forward === 1 ? room.y : room.y + room.height) + forward * depth,
  });
  if (use === 'Office') {
    const across = room.width / 2;
    place('desk', point(across, 1.22), { rotation: facing });
    place(
      pick(random, ['red-armchair', 'red-tufted-armchair', 'red-cushion-chair'] as const),
      point(across, 2.16),
      {
        rotation: (facing + 180) % 360,
        scale: 0.91,
      },
    );
    place('bookshelf', point(across, 0.43), { rotation: facing });
    const chest = place('chest', point(room.width - 0.47, 3.46), { rotation: facing, scale: 0.79 });
    if (chest) place('book', chest, { scale: 0.66, rotation: 14 }, chest);
    return;
  }

  const stock = stockStorageRoom(doc, room, place);
  const shieldSurfaces = stock.filter(({ kind }) =>
    ['crate', 'chest', 'cupboard', 'wardrobe'].includes(kind),
  );
  place('dust', point(room.width * 0.49, 2.54), { scale: 0.71 });

  const weaponsRandom = seededRandom(doc.seed + '/storeroom/' + room.x + '/' + room.y);
  const hasWeapons = weaponsRandom() < 0.64;
  const weapons = ['shield', 'mace', 'sword', 'axe'] as const;
  const first = integer(weaponsRandom, 0, weapons.length - 1);
  const count = weaponsRandom() < 0.56 ? 2 : 1;
  const positions = [
    point(0.19, 2.33),
    point(0.19, 1.78),
    point(0.19, 0.61),
    point(room.width - 0.19, 2.84),
    point(room.width * 0.7, room.height - 0.18),
  ];
  for (let i = 0; hasWeapons && i < count; i++) {
    const kind = weapons[(i + first) % weapons.length];
    if (kind === 'shield') {
      placeShieldOnFurniture(place, shieldSurfaces);
      continue;
    }
    for (const candidate of positions) {
      const weapon = wallPropOnWall(
        doc,
        {
          id: 'prop-' + doc.props.length,
          kind,
          rotation: 0,
          ...candidate,
          scale: 0.87,
        },
        false,
        true,
      );
      if (
        !weapon ||
        weapon.x <= room.x ||
        weapon.y <= room.y ||
        weapon.x >= room.x + room.width ||
        weapon.y >= room.y + room.height
      )
        continue;
      doc.props.push(weapon);
      break;
    }
  }
  const crate = stock.find(({ kind }) => kind === 'crate');
  if (crate) {
    place(pick(random, ['rope', 'hammer'] as const), crate, { scale: 0.74, rotation: 29 }, crate);
  }
}
