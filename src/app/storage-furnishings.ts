import { integer, Lot, lotCenter, overlaps, pick, seededRandom } from './generation-layout';
import { doorHalfWidth, LocationDocument, Point, Prop, PropKind, wallPoint } from './location';
import { propFootprint } from './placement';

type Axis = 'x' | 'y';
export type StorageTheme =
  'provisions' | 'food' | 'armoury' | 'cellar' | 'cargo' | 'forge' | 'treasury';
type StockPose = Pick<Prop, 'rotation' | 'scale' | 'layer'>;
type StockPlacement = (
  kind: PropKind,
  position: Point,
  details: StockPose,
  support?: Prop,
  accepts?: (prop: Prop) => boolean,
) => Prop | undefined;

const barrels = ['barrel'] as const;
const crates = ['crate'] as const;
const sacks = ['flour-sack', 'tied-flour-sack', 'open-flour-sack'] as const;
const stackedSacks = ['flour-sack-bundle', 'flour-sack-stack'] as const;
const baskets = ['basket-closed', 'basket-vegetables', 'basket-fruit'] as const;
const bread = ['rustic-roll-basket', 'golden-roll-basket', 'handled-roll-basket'] as const;
const weaponRacks = ['sword-display-rack', 'shield-display-rack', 'mixed-weapon-rack'] as const;
const armourStands = [
  'chainmail-armour-stand',
  'plate-armour-stand',
  'guard-armour-stand',
] as const;
const looseWeapons = ['dagger', 'axe', 'quiver', 'shield'] as const;

function otherAxis(axis: Axis): Axis {
  return axis === 'x' ? 'y' : 'x';
}

function passage(start: Point, end: Point, axis: Axis, width: number): Lot {
  return axis === 'x'
    ? {
        x: Math.min(start.x, end.x),
        y: start.y - width / 2,
        width: Math.abs(start.x - end.x),
        height: width,
      }
    : {
        x: start.x - width / 2,
        y: Math.min(start.y, end.y),
        width,
        height: Math.abs(start.y - end.y),
      };
}

function accessRoutes(
  doc: LocationDocument,
  room: Lot,
  entrances: readonly (Point & { axis: Axis })[],
): Lot[] {
  const { x, y, width, height } = room;
  const axis = width >= height ? 'x' : 'y';
  const cross = otherAxis(axis);
  const center = lotCenter(room);
  const span = axis === 'x' ? width : height;
  const narrow = Math.min(width, height) <= 3;
  const breadth = narrow ? 0.74 : 1.03;
  const inset = narrow ? Math.min(span / 2, 1.1) : 0.68;
  const start = { ...center, [axis]: room[axis] + inset };
  const end = { ...center, [axis]: room[axis] + span - inset };
  const routes = [passage(start, end, axis, breadth)];
  const doors: { point: Point; axis: Axis; width: number }[] = entrances.map((point) => ({
    point,
    axis: point.axis,
    width: breadth,
  }));
  for (const door of doc.doors) {
    const wall = doc.walls.find(({ id }) => id === door.wallId);
    if (!wall) continue;
    const point = wallPoint(wall, door.position);
    const onNorthOrSouth =
      wall.start.y === wall.end.y &&
      (point.y === y || point.y === y + height) &&
      point.x > x &&
      point.x < x + width;
    const onEastOrWest =
      wall.start.x === wall.end.x &&
      (point.x === x || point.x === x + width) &&
      point.y > y &&
      point.y < y + height;
    if (onNorthOrSouth || onEastOrWest) {
      doors.push({
        point,
        axis: onNorthOrSouth ? 'y' : 'x',
        width: Math.max(breadth, doorHalfWidth(door.double) * 2),
      });
    }
  }
  for (const door of doors) {
    const lead = { ...door.point };
    if (door.axis === axis) {
      const direction = Math.sign(center[axis] - door.point[axis]);
      lead[axis] += direction * Math.min(door.width, Math.abs(center[axis] - door.point[axis]));
      routes.push(passage(door.point, lead, axis, door.width));
    }
    const join = { ...lead, [cross]: center[cross] };
    routes.push(passage(lead, join, cross, breadth));
    const onAisle = { ...join, [axis]: Math.max(start[axis], Math.min(end[axis], join[axis])) };
    routes.push(passage(join, onAisle, axis, breadth));
  }
  return routes.filter(({ width, height }) => width > 0 && height > 0);
}

export function roomAisleClearance(
  doc: LocationDocument,
  room: Lot,
  entrances: readonly (Point & { axis: Axis })[] = [],
) {
  const routes = accessRoutes(doc, room, entrances);
  return (prop: Pick<Prop, 'kind' | 'rotation' | 'scale' | 'x' | 'y'>) => {
    const corners = propFootprint(prop);
    const left = prop.x + Math.min(...corners.map((corner) => corner.x));
    const top = prop.y + Math.min(...corners.map((corner) => corner.y));
    const right = prop.x + Math.max(...corners.map((corner) => corner.x));
    const bottom = prop.y + Math.max(...corners.map((corner) => corner.y));
    return !routes.some((route) =>
      overlaps(
        route,
        {
          x: left,
          y: top,
          width: right - left,
          height: bottom - top,
        },
        0.025,
      ),
    );
  };
}

export function stockStorageRoom(
  doc: LocationDocument,
  room: Lot,
  place: StockPlacement,
  {
    bounds = room,
    theme = 'provisions',
    entrances = [],
    uprightRotation = 0,
  }: {
    bounds?: Lot;
    theme?: StorageTheme;
    entrances?: readonly (Point & { axis: Axis })[];
    uprightRotation?: number;
  } = {},
): Prop[] {
  const random = seededRandom(doc.seed + '/stock/' + room.x + '/' + room.y + '/' + theme);
  const clear = roomAisleClearance(doc, room, entrances);
  const { x, y, width, height } = bounds;
  const depth = Math.min(width, height);
  const scale = depth < 2.8 ? 0.8 : 0.96;
  const walls = [
    {
      length: width,
      rotation: 0,
      point: (along: number, inset: number) => ({ x: x + along, y: y + inset }),
    },
    {
      length: height,
      rotation: 90,
      point: (along: number, inset: number) => ({ x: x + width - inset, y: y + along }),
    },
    {
      length: width,
      rotation: 180,
      point: (along: number, inset: number) => ({ x: x + width - along, y: y + height - inset }),
    },
    {
      length: height,
      rotation: 270,
      point: (along: number, inset: number) => ({ x: x + inset, y: y + height - along }),
    },
  ];
  type StockWall = (typeof walls)[number];
  const start = integer(random, 0, 3);
  const direction = random() < 0.5 ? 1 : -1;
  const [shelves, kegs, supplies, cargo] = walls.map(
    (_, i) => walls[(start + i * direction + 4) % 4],
  );
  const placed: Prop[] = [];

  const tryStock = (kind: PropKind, point: Point, details: StockPose, support?: Prop) => {
    if (!clear({ ...point, kind, ...details })) return;
    const item = place(kind, point, details, support, clear);
    if (item) placed.push(item);
    return item;
  };

  const stock = (
    wall: StockWall,
    kinds: readonly PropKind[],
    fraction: number,
    rows: number,
    fromEnd: boolean,
    limit = Infinity,
  ) => {
    const target = placed.length + limit;
    const side = wall.rotation % 180 === 0;
    const alongAxis = side ? 'x' : 'y';
    const depthAxis = otherAxis(alongAxis);
    const facing = (kind: PropKind) =>
      kind === 'treasure-hoard'
        ? (uprightRotation + 180) % 360
        : kind === 'tapped-ale-barrel' ||
            kind === 'ironbound-wardrobe' ||
            kind === 'gilded-wardrobe' ||
            sacks.some((sack) => sack === kind)
          ? uprightRotation
          : wall.rotation;
    const corners = kinds.flatMap((kind) => propFootprint({ kind, rotation: facing(kind), scale }));
    const cellWidth = 2 * Math.max(...corners.map((corner) => Math.abs(corner[alongAxis]))) + 0.09;
    const cellDepth = 2 * Math.max(...corners.map((corner) => Math.abs(corner[depthAxis]))) + 0.075;
    const available = wall.length - 0.62;
    const count = Math.min(
      Math.floor(available / cellWidth),
      Math.max(1, Math.floor((available * fraction) / cellWidth)),
    );
    const block = Math.min(Math.max(0, available - count * cellWidth), 0.12);
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < count; column++) {
        const along = 0.31 + block + (column + 0.5) * cellWidth;
        const point = wall.point(
          fromEnd ? wall.length - along : along,
          0.19 + (row + 0.5) * cellDepth,
        );
        const kind = pick(random, kinds);
        const rotation =
          (facing(kind) + (kind === 'crate' ? integer(random, -10, 10) : 0) + 360) % 360;
        tryStock(kind, point, { rotation, scale });
        if (placed.length === target) return;
      }
    }
  };

  const rows = Math.max(1, Math.min(5, Math.floor((depth / 2 - 0.72) / 0.64)));
  const fromEnd = random() < 0.5;
  const fillGaps = (family: readonly PropKind[], minimum: number) => {
    for (const wall of [shelves, kegs, supplies, cargo]) {
      const missing = minimum - placed.filter(({ kind }) => family.includes(kind)).length;
      if (missing <= 0) break;
      stock(wall, family, 1, 1, !fromEnd, missing);
    }
  };
  if (theme === 'treasury') {
    const full = depth >= 3.5 && width * height >= 16;
    const [closedChestWall, looseGoldWall] = fromEnd ? [walls[3], walls[1]] : [walls[1], walls[3]];
    const hoards = ['treasure-hoard'] as const;
    const chests = ['chest'] as const;
    stock(walls[0], hoards, 0.88, 1, fromEnd, full ? 2 : 1);
    fillGaps(hoards, full ? 2 : 1);
    if (!placed.some(({ kind }) => kind === 'treasure-hoard')) {
      // Narrow rampart rooms may need the hoard inset from the wall face.
      [0.7, 0.55].some((scale) =>
        [0.23, 0.77, 0.38, 0.62].some((across) =>
          [0.23, 0.77, 0.5].some((down) =>
            tryStock(
              'treasure-hoard',
              { x: x + width * across, y: y + height * down },
              { scale, rotation: (uprightRotation + 180) % 360 },
            ),
          ),
        ),
      );
    }

    if (full) {
      stock(walls[2], ['ironbound-wardrobe'], 0.42, 1, fromEnd, 1);
      stock(walls[2], ['gilded-wardrobe'], 0.42, 1, !fromEnd, 1);
    }
    stock(closedChestWall, chests, 0.92, 1, fromEnd, 2);
    fillGaps(chests, 2);

    const coins = (wall: StockWall, fraction: number, inset: number, size: number) =>
      tryStock('treasure-pile', wall.point(wall.length * fraction, inset), {
        scale: size,
        rotation: integer(random, 0, 359),
      });
    coins(walls[0], fromEnd ? 0.73 : 0.27, 0.87, 0.82);
    if (full) {
      const bank = width >= height ? walls[2] : looseGoldWall;
      const inset = Math.min(1.88, depth / 2 - 0.9);
      const centers = fromEnd ? [0.26, 0.57] : [0.4, 0.72];
      for (const fraction of centers) {
        const shift = (random() - 0.5) * 0.05;
        const at = fraction + shift;
        coins(bank, at, inset, 1.44);
        coins(bank, at + 0.37 / bank.length, inset - 0.29, 1.16);
        coins(bank, at - 0.39 / bank.length, inset + 0.13, 0.94);
      }
    } else {
      coins(looseGoldWall, 0.5, 0.87, 0.86);
    }
    fillGaps(['treasure-pile'], full ? 4 : 1);
    if (full) {
      const spills = placed
        .filter(({ kind }) => kind === 'treasure-pile')
        .sort((a, b) => (b.scale ?? 1) - (a.scale ?? 1));
      for (const pile of spills.slice(0, 2)) {
        if (
          spills.some(
            (other) => other !== pile && Math.hypot(other.x - pile.x, other.y - pile.y) < 0.63,
          )
        )
          continue;
        [
          [0.38, 0.16],
          [-0.38, 0.15],
          [0.17, -0.39],
          [-0.16, 0.4],
        ].some(([dx, dy]) =>
          tryStock(
            'treasure-pile',
            { x: pile.x + dx, y: pile.y + dy },
            {
              scale: 0.95,
              rotation: integer(random, 0, 359),
            },
          ),
        );
      }
    }
    stock(closedChestWall, chests, 0.92, 1, fromEnd);
    stock(walls[2], chests, 0.95, 1, !fromEnd);
    return placed;
  }

  const heap = (wall: StockWall, fromEnd: boolean, minimum: number) => {
    const propStart = doc.props.length;
    const stockStart = placed.length;
    const at = (along: number, inset: number) =>
      wall.point(fromEnd ? wall.length - along : along, inset);
    const pose = (size = scale): StockPose => ({
      scale: size,
      rotation: (uprightRotation + integer(random, -12, 12) + 360) % 360,
    });
    const first = tryStock(pick(random, stackedSacks), at(0.94, 0.76), pose());
    if (!first) return false;
    for (const [along, inset] of [
      [1.78, 0.63],
      [0.6, 1.48],
      [1.29, 1.48],
      [2.01, 1.31],
      [2.45, 0.54],
    ]) {
      tryStock(pick(random, sacks), at(along + (random() - 0.5) * 0.16, inset), pose(scale * 0.79));
    }
    if (placed.length - stockStart >= minimum) return true;
    // Try another corner when the aisle leaves too little room for a cluster.
    doc.props.length = propStart;
    placed.length = stockStart;
    return false;
  };

  if (theme === 'cargo' || theme === 'forge') {
    // Load in banks on either side of the aisle.
    const longWalls = walls.filter(({ rotation }) => rotation % 180 === (width >= height ? 0 : 90));
    if (fromEnd) longWalls.reverse();
    stock(longWalls[0], barrels, 0.95, rows, fromEnd);
    stock(longWalls[1], crates, 0.95, rows, !fromEnd);
    stock(supplies, theme === 'forge' ? ['chest', 'crate'] : crates, 0.74, rows, fromEnd);
    stock(cargo, barrels, 0.72, rows, !fromEnd);
    const minimum = theme === 'cargo' ? 2 : 1;
    fillGaps(barrels, minimum);
    fillGaps(crates, minimum);
  } else if (theme === 'food') {
    const corners = [supplies, shelves, cargo, kegs];
    const findHeap = (minimum: number) =>
      corners.some((wall) => heap(wall, fromEnd, minimum) || heap(wall, !fromEnd, minimum));
    if (!findHeap(3) && !findHeap(1)) fillGaps(sacks, 2);
    stock(cargo, baskets, 0.77, Math.min(3, rows), !fromEnd);
    stock(shelves, ['cupboard'], 0.91, 1, fromEnd);
    stock(kegs, crates, 0.69, Math.min(3, rows), fromEnd);
    stock(kegs, ['bread-roll-crate', 'baguette-crate'], 0.45, 1, !fromEnd);
    stock(supplies, baskets, 0.48, Math.min(2, rows), !fromEnd);
    if (depth >= 4.5) heap(shelves, !fromEnd, 2);
    fillGaps(baskets, 2);
    fillGaps(crates, 1);
  } else if (theme === 'armoury') {
    stock(shelves, weaponRacks, 0.96, 1, fromEnd);
    stock(kegs, armourStands, 0.94, 1, !fromEnd);
    stock(supplies, ['chest'], 0.91, Math.min(2, rows), fromEnd);
    stock(cargo, crates, 0.69, Math.min(2, rows), !fromEnd);
    stock(cargo, weaponRacks, 0.42, 1, fromEnd);
    fillGaps(weaponRacks, 2);
    fillGaps(armourStands, 2);
    fillGaps(crates, 2);
  } else if (theme === 'cellar') {
    stock(supplies, ['tapped-ale-barrel'], 0.56, 1, fromEnd);
    stock(kegs, barrels, 0.88, rows, !fromEnd);
    stock(cargo, barrels, 0.67, rows, fromEnd);
    stock(shelves, ['cupboard'], 0.9, 1, fromEnd);
    stock(supplies, crates, 0.43, Math.min(3, rows), !fromEnd);
    fillGaps(barrels, 4);
    fillGaps(['tapped-ale-barrel'], 1);
  } else {
    if (depth <= 3) {
      fillGaps(crates, 1);
      fillGaps(barrels, 1);
    }
    const cabinets = random() < 0.57 ? 'cupboard' : 'wardrobe';
    stock(shelves, [cabinets], 0.96, 1, fromEnd);
    stock(supplies, ['chest'], 0.9, Math.min(2, rows), fromEnd);
    stock(kegs, crates, 0.71, rows, !fromEnd);
    stock(cargo, ['basket-closed', 'water-bucket'], 0.56, Math.min(2, rows), fromEnd);
    stock(cargo, barrels, 0.49, Math.min(2, rows), !fromEnd);
    stock(kegs, barrels, 0.34, Math.min(2, rows), fromEnd);
    fillGaps(crates, 2);
    fillGaps(barrels, 2);
    fillGaps(['chest', 'basket-closed'], 2);
  }

  const decorate = (
    bases: readonly PropKind[],
    items: readonly PropKind[],
    size: number,
    rate: number,
  ) => {
    let count = 0;
    for (const support of placed.filter(({ kind }) => bases.includes(kind))) {
      if (count > 0 && random() >= rate) continue;
      const kind = pick(random, items);
      const itemScale = (support.scale ?? 1) * size;
      const details: StockPose = {
        layer: 'overhead',
        scale: itemScale,
        rotation: (uprightRotation + integer(random, -17, 17) + 360) % 360,
      };
      const item =
        tryStock(kind, support, details, support) ??
        tryStock(kind, support, { ...details, scale: itemScale * 0.86 }, support);
      if (item) count++;
    }
  };
  if (theme === 'food') {
    decorate(crates, bread, 0.67, 0.28);
  } else if (theme === 'armoury') {
    decorate(['crate', 'chest'], looseWeapons, 0.58, 0.44);
  } else {
    decorate(barrels, ['rope'], 0.81, 0.16);
    if (theme === 'cellar') decorate(['cupboard'], ['wine-bottle'], 0.88, 0.8);
  }
  return placed;
}
