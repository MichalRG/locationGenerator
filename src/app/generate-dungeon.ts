import { roomPropPlacement } from './cottage-furnishings';
import { addDungeonCollapse } from './dungeon-collapse';
import { addCaveLake } from './dungeon-lake';
import { carveMaze, mazeMouth, mazeWing } from './dungeon-maze';
import { buildDungeonPrison, planDungeonPrison } from './dungeon-prison';
import { hitsFloor, hitsRoom } from './floors';
import {
  addProp,
  addWall,
  integer,
  Lot,
  lotCenter,
  pick,
  Random,
  seededRandom,
  tryProp,
} from './generation-layout';
import { DungeonOptions } from './generation-options';
import {
  FloorRegion,
  LocationDocument,
  Point,
  Prop,
  PropKind,
  rectangularPropSize,
  Room,
} from './location';
import { propFootprint, wallPropOnWall } from './placement';
import { stockStorageRoom, StorageTheme } from './storage-furnishings';
import {
  clearDungeonLandings,
  landingOverlaps,
  reserveUndergroundLandings,
} from './underground-landings';

const roomSizes = {
  small: { width: [3, 5], height: [3, 5] },
  medium: { width: [4, 7], height: [4, 7] },
  large: { width: [6, 12], height: [5, 10] },
} as const;

function planChambers(rooms: Room[], area: Lot, options: DungeonOptions, random: Random) {
  const spacing = { sparse: 15, balanced: 11, dense: 9 }[options.rooms];
  const roll = options.roomSizes === 'random' ? random() : 1;
  const sizes =
    options.roomSizes === 'random'
      ? roll < 0.13
        ? 'small'
        : roll < 0.26
          ? 'large'
          : 'mixed'
      : options.roomSizes;
  const interval = spacing + (sizes === 'large' ? 2 : 0);
  const count = (span: number) =>
    Math.min(Math.floor(span / 4), Math.max(2, Math.round(span / interval)));
  const columns = count(area.width);
  const rows = count(area.height);
  const first = integer(random, 0, columns * rows - 1);
  const lots: Lot[] = [];
  const dimension = (available: number, [minimum, maximum]: readonly [number, number]) =>
    integer(random, Math.min(available, minimum), Math.min(available, maximum));
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const left = area.x + Math.floor((col * area.width) / columns) + 1;
      const top = area.y + Math.floor((row * area.height) / rows) + 1;
      const availableWidth = area.x + Math.floor(((col + 1) * area.width) / columns) - left - 1;
      const availableHeight = area.y + Math.floor(((row + 1) * area.height) / rows) - top - 1;
      lots.push({ x: left, y: top, width: availableWidth, height: availableHeight });
      const slot = (rooms.length - first + columns * rows) % (columns * rows);
      const size =
        sizes === 'mixed'
          ? slot === 0 || (slot === 2 && columns * rows >= 4)
            ? 'large'
            : slot === 1
              ? 'small'
              : pick(random, ['small', 'small', 'medium', 'medium', 'large'] as const)
          : sizes;
      const w = dimension(availableWidth, roomSizes[size].width);
      const h = dimension(availableHeight, roomSizes[size].height);
      rooms.push({
        id: 'room-' + rooms.length,
        x: left + integer(random, 0, availableWidth - w),
        y: top + integer(random, 0, availableHeight - h),
        width: w,
        height: h,
      });
    }
  }
  return { columns, lots };
}

function cavernGroup(
  rooms: readonly Room[],
  lots: readonly Lot[],
  columns: number,
  main: Room | undefined,
  seed: string,
): Set<Room> {
  if (!main) return new Set();
  const random = seededRandom(seed + '/cavern-group');
  const roll = random();
  const desired = roll < 0.18 ? 3 : roll < 0.5 ? 2 : 1;
  const count = Math.min(desired, Math.max(1, rooms.length - 3));
  const indices = [rooms.indexOf(main)];
  while (indices.length < count) {
    const adjacent = lots.flatMap(({ width, height }, i) => {
      if (Math.min(width, height) < 5 || indices.includes(i)) return [];
      const bordersGroup = indices.some(
        (other) =>
          Math.abs(i - other) === columns ||
          (Math.abs(i - other) === 1 && Math.floor(i / columns) === Math.floor(other / columns)),
      );
      return bordersGroup ? [i] : [];
    });
    if (!adjacent.length) break;
    indices.push(pick(random, adjacent));
  }
  for (const i of indices) Object.assign(rooms[i], lots[i]);
  return new Set(indices.map((i) => rooms[i]));
}

function chamberOutline(room: Room, cave: boolean, random: Random): Point[] {
  const { x, y, width, height } = room;
  const right = x + width;
  const bottom = y + height;
  const bevel = Math.min(1.4, (Math.min(width, height) - 1) * 0.26);
  const along = () => bevel * (cave ? 0.78 + random() * 0.48 : 1);
  const edges = [
    { x: x + along(), y },
    { x: right - along(), y },
    { x: right, y: y + along() },
    { x: right, y: bottom - along() },
    { x: right - along(), y: bottom },
    { x: x + along(), y: bottom },
    { x, y: bottom - along() },
    { x, y: y + along() },
  ];
  return cave
    ? edges.flatMap((point, i) => {
        if (i % 2 === 0) return [point];
        const next = edges[(i + 1) % edges.length];
        const cornerX = i < 4 ? right : x;
        const cornerY = i === 1 || i === 7 ? y : bottom;
        return [
          point,
          {
            x: (point.x + next.x) * 0.31 + cornerX * 0.38,
            y: (point.y + next.y) * 0.31 + cornerY * 0.38,
          },
        ];
      })
    : edges;
}

function boundary({ x, y, width, height, outline }: Room): Point[] {
  return (
    outline ?? [
      { x, y },
      { x: x + width, y },
      { x: x + width, y: y + height },
      { x, y: y + height },
    ]
  );
}

function roomCenter(room: Room): Point {
  return { x: room.x + Math.floor(room.width / 2), y: room.y + Math.floor(room.height / 2) };
}

interface Portal extends Point {
  axis: keyof Point;
  entrance: boolean;
}

function addSacrificialAltar(
  doc: LocationDocument,
  portals: ReadonlyMap<Room, readonly Portal[]>,
  lake?: FloorRegion,
): void {
  const random = seededRandom((doc.seed ?? '') + '/sacrificial-altar');
  if (random() >= 0.42) return;
  const kind = 'sacrificial-altar';
  const { width: altarWidth, height: altarHeight } = rectangularPropSize(kind)!;
  const sites = doc.rooms
    .filter(
      ({ name, width, height }) =>
        Math.min(width, height) >= 3 &&
        (name === 'Shrine' || name === 'Crypt' || name === 'Natural cavern'),
    )
    .map((room) => ({ room, priority: (room.name === 'Shrine' ? 0 : 1) + random() }))
    .sort((a, b) => a.priority - b.priority);
  for (const { room } of sites) {
    const { x, y, width, height } = room;
    const scale = Math.min(1, Math.min(width, height) / 4.2);
    const inset = (altarHeight * scale) / 2 + 0.36;
    const spots = [0.28, 0.5, 0.72].flatMap((t) => [
      { x: x + width * t, y: y + inset, rotation: 0 },
      { x: x + width * t, y: y + height - inset, rotation: 180 },
      { x: x + inset, y: y + height * t, rotation: 270 },
      { x: x + width - inset, y: y + height * t, rotation: 90 },
    ]);
    const first = integer(random, 0, spots.length - 1);
    for (const spot of [...spots.slice(first), ...spots.slice(0, first)]) {
      const vertical = spot.rotation % 180 !== 0;
      const half = {
        x: ((vertical ? altarHeight : altarWidth) * scale) / 2,
        y: ((vertical ? altarWidth : altarHeight) * scale) / 2,
      };
      const clear = (portals.get(room) ?? []).every((portal) => {
        const { axis } = portal;
        const along = axis === 'x' ? 'y' : 'x';
        return (
          Math.abs(spot[axis] - portal[axis]) > half[axis] + 1 ||
          Math.abs(spot[along] - portal[along]) >
            half[along] + (room.name === 'Natural cavern' ? 1.4 : 0.55)
        );
      });
      if (!clear) continue;
      const fits = [-1, 0, 1].every((dx) =>
        [-1, 0, 1].every((dy) => {
          const point = { x: spot.x + dx * half.x, y: spot.y + dy * half.y };
          return hitsRoom(room, point) && (!lake || !hitsFloor(lake, point));
        }),
      );
      if (fits && tryProp(doc, kind, spot, { scale, rotation: spot.rotation })) return;
    }
  }
}

function buildChamberWalls(
  doc: LocationDocument,
  room: Room,
  portals: Portal[],
  options: DungeonOptions,
  cave: boolean,
): void {
  const outline = boundary(room);
  for (const [i, a] of outline.entries()) {
    const b = outline[(i + 1) % outline.length];
    const [start, end] = a.x < b.x || (a.x === b.x && a.y < b.y) ? [a, b] : [b, a];
    const axis = start.x === end.x ? 'x' : start.y === end.y ? 'y' : undefined;
    const material = {
      material: cave ? 'rock' : options.walls,
      ...(cave && { thickness: 0.38 }),
    } as const;
    if (!axis) {
      addWall(doc, start, end, material);
      continue;
    }
    const along = axis === 'x' ? 'y' : 'x';
    const openings = portals.filter(
      (portal) =>
        portal.axis === axis &&
        portal[axis] === start[axis] &&
        portal[along] > start[along] &&
        portal[along] < end[along],
    );
    if (cave && openings.length && openings.every(({ entrance }) => !entrance)) {
      const sorted = openings.map((portal) => portal[along]).sort((a, b) => a - b);
      let edge = start[along];
      for (const center of sorted) {
        const left = center - 1.4;
        if (left > edge)
          addWall(doc, { ...start, [along]: edge }, { ...end, [along]: left }, material);
        edge = Math.max(edge, center + 1.4);
      }
      if (edge < end[along]) addWall(doc, { ...start, [along]: edge }, end, material);
      continue;
    }
    const wall = addWall(doc, start, end, material);
    if (openings.some(({ entrance }) => entrance)) wall.id = 'entrance-threshold';
    for (const portal of openings)
      doc.doors.push({
        id: 'door-' + doc.doors.length,
        wallId: wall.id,
        position: (portal[along] - start[along]) / (end[along] - start[along]),
        ...(portal.entrance && { material: 'iron' as const }),
      });
  }
}

const chamberNames = {
  stores: 'Storeroom',
  treasury: 'Treasury',
  barracks: 'Barracks',
  crypt: 'Crypt',
  study: 'Study',
  shrine: 'Shrine',
} as const;
type ChamberUse = keyof typeof chamberNames;
const supportingProps: Record<Exclude<ChamberUse, 'stores'>, readonly PropKind[]> = {
  treasury: ['chest', 'jug', 'coin-purse', 'crate'],
  barracks: ['armour-stand', 'crate', 'stool', 'chest'],
  crypt: ['grave-slab', 'pile-of-bones', 'candle', 'jug'],
  study: ['bookshelf', 'cupboard', 'chair', 'chest'],
  shrine: ['candle', 'stool', 'religious-symbol', 'jug'],
};
const undead: readonly PropKind[] = [
  'skeleton-swordsman',
  'armoured-skeleton',
  'skeleton-spearman',
  'ragged-zombie',
];

function dressChamber(
  doc: LocationDocument,
  room: Room,
  purpose: ChamberUse,
  options: DungeonOptions,
  random: Random,
  cave: boolean,
  portals: readonly Portal[],
  lake?: FloorRegion,
  storageTheme?: StorageTheme,
): void {
  const { x, y, width, height } = room;
  const center = lotCenter(room);
  const inset = room.outline ? 1.18 : 0.8;
  const northWest = { x: x + inset, y: y + inset };
  const northEast = { x: x + width - inset, y: y + inset };
  const southEast = { x: x + width - inset, y: y + height - inset };
  const small = width < 4 || height < 4;
  const dry = (kind: PropKind, point: Point, rotation: number, scale: number) =>
    !lake ||
    (!hitsFloor(lake, point) &&
      propFootprint({ kind, rotation, scale }).every(
        (offset) => !hitsFloor(lake, { x: point.x + offset.x, y: point.y + offset.y }),
      ));
  const place = (kind: PropKind, point: Point, rotation = 0, scale = 1) =>
    hitsRoom(room, point) &&
    dry(kind, point, rotation, scale) &&
    tryProp(doc, kind, point, { rotation, scale });
  const placeStock = (kind: PropKind, point: Point, rotate = false, scale = 1) => {
    const size = rectangularPropSize(kind) ?? { width: 0.56, height: 0.56 };
    const clear = portals.every((portal) => {
      const { axis } = portal;
      const along = axis === 'x' ? 'y' : 'x';
      const breadth = (axis === 'x') === rotate ? size.width : size.height;
      return (
        (point[axis] - center[axis]) * Math.sign(portal[axis] - center[axis]) < -0.25 ||
        Math.abs(point[along] - portal[along]) > 0.44 + (breadth * scale) / 2
      );
    });
    return clear && place(kind, point, rotate ? 90 : 0, scale);
  };

  if (options.torches) {
    const torch = wallPropOnWall(
      doc,
      {
        id: 'prop-' + doc.props.length,
        kind: 'wall-torch',
        rotation: 0,
        x: cave ? center.x : northWest.x,
        y: y + 0.22,
      },
      false,
      true,
    );
    if (torch && hitsRoom(room, torch) && dry(torch.kind, torch, torch.rotation, torch.scale ?? 1))
      doc.props.push(torch);
    else placeStock('floor-torch', { x: x + 0.85, y: center.y - 0.32 });
    if (width + height >= 12) {
      const positions = [0.66, 0.33, 0.5].map((fraction) => ({
        x: x + width - 0.84,
        y: y + height * fraction,
      }));
      positions.some((point) => placeStock('brazier', point));
    }
  }

  if (options.furnishings) {
    if (cave) {
      for (const [i, point] of [
        { x: center.x - width * 0.29, y: center.y - height * 0.19 },
        { x: center.x + width * 0.26, y: center.y + height * 0.23 },
        { x: center.x - width * 0.2, y: center.y + height * 0.3 },
      ].entries()) {
        place(
          pick(random, ['rock-slate', 'rock-granite', 'rock-mossy'] as const),
          point,
          i * 75,
          0.82 + random() * 0.35,
        );
        place('dust', { x: point.x + 0.25, y: point.y + 0.19 }, i * 65, 0.9);
      }
      place('animal-skeleton', { x: center.x - 0.47, y: center.y + 0.43 }, 42, 0.91);
      place('cobweb', { x: x + 1.27, y: y + 1.17 }, 16);
    } else {
      const webInset = room.outline ? 1.06 : 0.59;
      place('cobweb', { x: x + width - webInset, y: y + webInset }, 90, 0.96);
      place('dust', { x: center.x + 0.27, y: center.y - 0.22 }, integer(random, 0, 359), 1.05);
      place('dust', southEast, 130, 0.74);
      switch (purpose) {
        case 'stores': {
          const placeInRoom = roomPropPlacement(doc, room);
          stockStorageRoom(
            doc,
            room,
            (kind, point, details, support, accepts) =>
              placeInRoom(
                kind,
                point,
                details,
                support,
                (prop) =>
                  (!accepts || accepts(prop)) &&
                  dry(prop.kind, prop, prop.rotation, prop.scale ?? 1) &&
                  (!room.outline ||
                    propFootprint(prop).every((corner) =>
                      hitsRoom(room, { x: prop.x + corner.x, y: prop.y + corner.y }),
                    )),
              ),
            { entrances: portals, theme: storageTheme },
          );
          break;
        }
        case 'treasury':
          place('treasure-hoard', { x: center.x + 0.31, y: y + 1.03 }, 0, small ? 0.67 : 1.12);
          place('chest', southEast, 0, small ? 0.68 : 1);
          if (!small) place('treasure-pile', { x: northWest.x, y: southEast.y }, 54);
          break;
        case 'barracks':
          place('bed', { x: northEast.x, y: y + 1.03 }, 0, small ? 0.62 : 0.96);
          place('chest', southEast, 0, 0.82);
          if (!small) {
            place('armour-stand', { x: northWest.x, y: southEast.y });
            place('bed', { x: northEast.x - 1.14, y: y + 1.0 });
          }
          break;
        case 'crypt':
          place('grave-slab', northEast, 24, small ? 0.56 : 0.92);
          place('pile-of-bones', southEast, 42);
          if (!small) place('grave-slab', { x: northWest.x, y: southEast.y });
          break;
        case 'study':
          place('bookshelf', northEast, 0, small ? 0.55 : 0.89);
          if (
            place('round-table', { x: center.x + 0.3, y: center.y + 0.37 }, 0, small ? 0.58 : 0.88)
          )
            place('book', { x: center.x + 0.28, y: center.y + 0.39 }, 12, 0.72);
          break;
        case 'shrine':
          place('hooded-statue', northEast, 0, small ? 0.63 : 1);
          if (!small) place('stone-fountain', { x: center.x - 0.53, y: center.y }, 0, 0.82);
          place('candle', southEast);
          break;
      }
      if (purpose !== 'stores' && width * height >= 24) {
        const props = supportingProps[purpose];
        for (
          let offset = 1.25, i = 0;
          offset < Math.max(width, height) - 0.85;
          offset += 1.25, i++
        ) {
          const across = width >= height;
          const locations = across
            ? [
                { x: x + offset, y: y + 0.68 },
                { x: x + offset, y: y + height - 0.68 },
              ]
            : [
                { x: x + 0.68, y: y + offset },
                { x: x + width - 0.68, y: y + offset },
              ];
          locations.forEach((point, side) =>
            placeStock(props[(i + side * 2) % props.length], point, !across, 0.86),
          );
        }
      }
    }
  }
  if (options.occupants) {
    const kind = pick(random, undead);
    if (!place(kind, { x: center.x + 0.42, y: center.y + 0.42 })) place(kind, center);
  }
}

export function generateDungeon(
  doc: LocationDocument,
  random: Random,
  options: DungeonOptions,
  alignedStairs: readonly Prop[] = [],
): void {
  const { width, height, terrain, rooms } = doc;
  const side = options.entrance;
  const maze =
    options.layout === 'maze' || (options.layout === 'random' && random() < 0.16)
      ? mazeWing(doc, side, random)
      : undefined;
  const chamberArea = maze?.chambers ?? { x: 0, y: 0, width, height };
  const { columns, lots } = planChambers(rooms, chamberArea, options, random);

  const larger = rooms.filter((room) => room.width >= 4 && room.height >= 4);
  const caveRandom = seededRandom((doc.seed ?? '') + '/cavern-site');
  const lakeSites =
    options.caverns && options.caveLake !== 'none'
      ? rooms.filter((_, i) => Math.min(lots[i].width, lots[i].height) >= 5)
      : [];
  let cave = options.caverns && larger.length ? pick(random, larger) : undefined;
  if (lakeSites.length && (!cave || !lakeSites.includes(cave))) cave = pick(caveRandom, lakeSites);
  const caverns = cavernGroup(rooms, lots, columns, cave, doc.seed ?? '');
  const angled = new Set(larger.filter((room) => !caverns.has(room)).filter((_, i) => i % 3 === 0));
  const owners = new Map<number, Room>();
  const chamberTiles = new Set<number>();
  const cavernTiles = new Set<number>();
  const naturalTunnels = new Set<number>();
  const portals = new Map<Room, Portal[]>();
  for (const room of rooms) {
    const natural = caverns.has(room);
    if (natural || angled.has(room)) {
      room.outline = chamberOutline(room, natural, random);
      (doc.floors ??= []).push({
        id: 'floor-' + room.id,
        outline: room.outline,
        holes: [],
        material: natural ? 'cavern' : 'flagstone',
      });
    }
    for (let y = room.y; y < room.y + room.height; y++) {
      for (let x = room.x; x < room.x + room.width; x++) {
        const index = y * width + x;
        chamberTiles.add(index);
        if (natural) cavernTiles.add(index);
        if (!hitsRoom(room, { x: x + 0.5, y: y + 0.5 })) continue;
        owners.set(index, room);
        if (!room.outline) terrain[index] = 'stone';
      }
    }
  }

  function corridor(
    path: Point[],
    entrance = false,
    shoulders: readonly number[] = [],
    wide = false,
  ): void {
    let point = path[0];
    for (const target of path.slice(1)) {
      const axis = point.x === target.x ? 'y' : 'x';
      while (point[axis] !== target[axis]) {
        const next = { ...point, [axis]: point[axis] + Math.sign(target[axis] - point[axis]) };
        const before = owners.get(point.y * width + point.x);
        const after = owners.get(next.y * width + next.x);
        const room = before ?? after;
        if (room && before !== after) {
          const portal: Portal =
            axis === 'x'
              ? { axis, x: Math.max(point.x, next.x), y: point.y + 0.5, entrance }
              : { axis, x: point.x + 0.5, y: Math.max(point.y, next.y), entrance };
          const openings = portals.get(room) ?? [];
          if (!openings.some(({ x, y }) => x === portal.x && y === portal.y)) openings.push(portal);
          portals.set(room, openings);
        }
        if (!after) {
          terrain[next.y * width + next.x] = 'stone';
          for (const offset of shoulders) {
            const x = next.x + (axis === 'y' ? offset : 0);
            const y = next.y + (axis === 'x' ? offset : 0);
            if (
              x <= chamberArea.x ||
              x >= chamberArea.x + chamberArea.width - 1 ||
              y <= chamberArea.y ||
              y >= chamberArea.y + chamberArea.height - 1
            )
              continue;
            const index = y * width + x;
            if (chamberTiles.has(index)) continue;
            // Only a cavern approach may widen up to the edge of a chamber.
            if (
              [index - 1, index + 1, index - width, index + width].some(
                (i) => chamberTiles.has(i) && (!wide || !cavernTiles.has(i)),
              )
            )
              continue;
            terrain[index] = 'stone';
          }
        }
        point = next;
      }
    }
  }

  function joinCaverns(first: Room, last: Room): void {
    // Both caverns fill neighboring lots, so their tunnel can run straight between mouths.
    const horizontal = first.y === last.y;
    const center = roomCenter(first);
    const x = horizontal ? first.x + first.width : center.x - 1;
    const y = horizontal ? center.y - 1 : first.y + first.height;
    const right = horizontal ? last.x : x + 3;
    const bottom = horizontal ? y + 3 : last.y;
    for (let row = y; row < bottom; row++) {
      for (let col = x; col < right; col++) naturalTunnels.add(row * width + col);
    }
    (doc.floors ??= []).push({
      id: 'floor-cavern-tunnel-' + first.id + '-' + last.id,
      material: 'cavern',
      outline: [
        { x, y },
        { x: right, y },
        { x: right, y: bottom },
        { x, y: bottom },
      ],
      holes: [],
    });
  }

  function passage(path: Point[], first: Room, last: Room): void {
    const breadth = random();
    const shoulders = breadth < 0.33 ? [] : breadth < 0.7 ? [random() < 0.5 ? -1 : 1] : [-1, 1];
    const wide = caverns.has(first) || caverns.has(last);
    corridor(path, false, wide ? [-1, 1] : shoulders, wide);
    if (caverns.has(first) && caverns.has(last)) joinCaverns(first, last);
  }

  let link = 0;
  for (const [i, room] of rooms.entries()) {
    const end = roomCenter(room);
    if (i % columns > 0) {
      const previous = rooms[i - 1];
      const start = roomCenter(previous);
      const aisle = Math.floor((previous.x + previous.width + room.x - 1) / 2);
      passage([start, { x: aisle, y: start.y }, { x: aisle, y: end.y }, end], previous, room);
    }
    const column = i % columns;
    if (column === 0) link = integer(random, 0, columns - 1);
    if (i >= columns) {
      const previous = rooms[i - columns];
      const regularLink = column === link || random() < 0.37;
      if (!regularLink && !(caverns.has(previous) && caverns.has(room))) continue;
      const start = roomCenter(previous);
      const aisle = Math.floor((previous.y + previous.height + room.y - 1) / 2);
      passage([start, { x: start.x, y: aisle }, { x: end.x, y: aisle }, end], previous, room);
    }
  }

  const edgeChambers = (edge: DungeonOptions['entrance']) =>
    rooms.filter((_, i) => {
      switch (edge) {
        case 'north':
          return i < columns;
        case 'south':
          return i >= rooms.length - columns;
        case 'west':
          return i % columns === 0;
        case 'east':
          return i % columns === columns - 1;
      }
    });
  let deadEnds: Point[] = [];
  if (maze) {
    const edge =
      maze.axis === 'x'
        ? maze.direction === 1
          ? 'east'
          : 'west'
        : maze.direction === 1
          ? 'south'
          : 'north';
    const chamber = pick(random, edgeChambers(edge));
    const start = roomCenter(chamber);
    const mouth = mazeMouth(maze, start);
    if (caverns.has(chamber)) corridor([start, mouth], false, [-1, 1], true);
    else corridor([start, mouth]);
    deadEnds = carveMaze(doc, maze, mouth, random);
  }

  const landings = reserveUndergroundLandings(doc, alignedStairs);
  let entry: Point | undefined;
  if (options.externalExit) {
    const room = pick(random, edgeChambers(side));
    entry = roomCenter(room);
    if (side === 'north') entry.y = 0;
    if (side === 'south') entry.y = height - 1;
    if (side === 'west') entry.x = 0;
    if (side === 'east') entry.x = width - 1;
    corridor([roomCenter(room), entry], true);
    const point = { x: entry.x + 0.5, y: entry.y + 0.5 };
    if (!landingOverlaps(landings, { ...point, width: 0.25, height: 0.25 }))
      addProp(doc, 'stone-stairs', point, {
        rotation: { north: 0, east: 90, south: 180, west: 270 }[side],
        scale: 0.54,
      });
  }
  for (const { stair, area } of landings) {
    const target = {
      x: Math.min(width - 1, Math.floor(stair.x)),
      y: Math.min(height - 1, Math.floor(stair.y)),
    };
    const distance = (room: Room) => {
      const { x, y } = roomCenter(room);
      return Math.abs(x - target.x) + Math.abs(y - target.y);
    };
    const room = rooms.reduce((a, b) => (distance(a) <= distance(b) ? a : b));
    const start = roomCenter(room);
    corridor([start, { x: target.x, y: start.y }, target]);
    for (let y = Math.floor(area.y); y < Math.ceil(area.y + area.height) && y < height; y++) {
      for (let x = Math.floor(area.x); x < Math.ceil(area.x + area.width) && x < width; x++) {
        const index = y * width + x;
        if (terrain[index] === 'void') terrain[index] = 'stone';
      }
    }
  }

  const corridorTile = (x: number, y: number) =>
    x >= 0 &&
    x < width &&
    y >= 0 &&
    y < height &&
    !owners.has(y * width + x) &&
    terrain[y * width + x] === 'stone';
  const empty = (x: number, y: number) =>
    x < 0 ||
    x >= width ||
    y < 0 ||
    y >= height ||
    (!owners.has(y * width + x) && terrain[y * width + x] === 'void');
  const corridorWall = { material: options.walls };
  const tunnelWall = { material: 'rock' as const, thickness: 0.38 };
  function wallBetween(x: number, y: number, nx: number, ny: number) {
    if (!((corridorTile(x, y) && empty(nx, ny)) || (corridorTile(nx, ny) && empty(x, y)))) return;
    return naturalTunnels.has(y * width + x) || naturalTunnels.has(ny * width + nx)
      ? tunnelWall
      : corridorWall;
  }
  const horizontal = side === 'north' || side === 'south';
  function corridorWalls(across: boolean): void {
    const length = across ? width : height;
    const lines = across ? height : width;
    const gap = side === 'north' || side === 'west' ? 0 : lines;
    for (let line = 0; line <= lines; line++) {
      let start = -1;
      let style: ReturnType<typeof wallBetween>;
      for (let cell = 0; cell <= length; cell++) {
        const entryGap =
          entry && horizontal === across && line === gap && cell === (across ? entry.x : entry.y);
        const border =
          cell < length && !entryGap
            ? across
              ? wallBetween(cell, line - 1, cell, line)
              : wallBetween(line - 1, cell, line, cell)
            : undefined;
        if (border === style) continue;
        if (start >= 0 && style) {
          const a = across ? { x: start, y: line } : { x: line, y: start };
          const b = across ? { x: cell, y: line } : { x: line, y: cell };
          addWall(doc, a, b, style);
        }
        style = border;
        start = border ? cell : -1;
      }
    }
  }
  corridorWalls(true);
  corridorWalls(false);
  for (const chamber of rooms)
    buildChamberWalls(doc, chamber, portals.get(chamber) ?? [], options, caverns.has(chamber));
  clearDungeonLandings(doc, landings);
  const caveFloor = cave && doc.floors?.find(({ id }) => id === 'floor-' + cave.id);
  const lake =
    cave && caveFloor && !landingOverlaps(landings, cave)
      ? addCaveLake(doc, cave, caveFloor, options.caveLake, owners)
      : undefined;

  const bySize = rooms
    .filter((chamber) => !caverns.has(chamber))
    .sort((a, b) => b.width * b.height - a.width * a.height);
  const prisonRandom = seededRandom((doc.seed ?? '') + '/dungeon-prison');
  const prison = planDungeonPrison(bySize, portals, prisonRandom);
  const [stores, treasury] = bySize.filter((room) => room !== prison?.room);
  const otherUses = ['barracks', 'crypt', 'study', 'shrine'] as const;
  const firstUse = integer(random, 0, otherUses.length - 1);
  const uses = [
    ...otherUses.slice(firstUse),
    ...otherUses.slice(0, firstUse),
    'stores',
    'treasury',
  ] as const;
  let use = 0;
  let stockrooms = 0;
  const storageThemes: StorageTheme[] = ['armoury', 'cellar', 'food', 'provisions'];
  for (const chamber of rooms) {
    if (prison?.room === chamber) continue;
    const natural = caverns.has(chamber);
    const purpose =
      chamber === stores ? 'stores' : chamber === treasury ? 'treasury' : uses[use % uses.length];
    chamber.name = natural ? 'Natural cavern' : chamberNames[purpose];
    dressChamber(
      doc,
      chamber,
      purpose,
      options,
      random,
      natural,
      portals.get(chamber) ?? [],
      chamber === cave ? lake : undefined,
      !natural && purpose === 'stores' && chamber !== stores
        ? storageThemes[stockrooms++ % storageThemes.length]
        : undefined,
    );
    if (!natural && chamber !== stores && chamber !== treasury) use++;
  }
  if (prison)
    buildDungeonPrison(doc, prison, portals.get(prison.room) ?? [], options, prisonRandom);
  const spacing = Math.max(2, Math.ceil(deadEnds.length / 14));
  for (let i = 0; i < deadEnds.length; i += spacing) {
    const point = { x: deadEnds[i].x + 0.5, y: deadEnds[i].y + 0.5 };
    if (options.torches && i % (spacing * 3) === 0)
      tryProp(doc, 'floor-torch', point, { scale: 0.76 });
    if (options.furnishings) {
      const kind = pick(random, ['cobweb', 'dust', 'pile-of-bones', 'crate'] as const);
      tryProp(doc, kind, point, { scale: 0.64, rotation: integer(random, 0, 359) });
    }
  }
  if (options.furnishings) addSacrificialAltar(doc, portals, lake);
  const access =
    entry ??
    (landings.length
      ? { x: Math.floor(landings[0].stair.x), y: Math.floor(landings[0].stair.y) }
      : roomCenter(rooms[0]));
  addDungeonCollapse(doc, access, chamberArea, chamberTiles, owners);
}
