import { addCityBakery } from './city-bakery';
import { addTrainingBarracks } from './city-barracks';
import { addCityCastle } from './city-castle';
import { addCityChapel } from './city-chapel';
import { addCityForge } from './city-forge';
import { furnishCityDining } from './city-furnishings';
import { CityHome, divideCityHome, furnishCityHouse } from './city-home-plan';
import { addCityPark, cityParkSize } from './city-park';
import { addCityHarbor, addFishingCottages, addHarborWarehouses, planCityPort } from './city-port';
import {
  addCityRiverBridges,
  CityRiverPlan,
  fillCityRiver,
  keepCityRiverClear,
  paintCityRiver,
  planCityRiver,
  riverAt,
} from './city-river';
import { CitySideRoad, lightCitySideStreets } from './city-street-lighting';
import { placeShieldOnFurniture, roomPropPlacement } from './cottage-furnishings';
import { dryGround, placeForestProp } from './forest-ground';
import {
  addBuilding,
  addLantern,
  addProp,
  addWall,
  Crossroads,
  crossroads,
  fillLot,
  integer,
  Lot,
  lotCenter,
  overlaps,
  pick,
  Random,
  seededRandom,
  tryProp,
} from './generation-layout';
import { CityOptions } from './generation-options';
import {
  beerMugKinds,
  candleSconceKinds,
  marketStallKinds,
  pavementGrateKinds,
} from './imported-prop-catalog';
import {
  cityParapetWidth,
  LocationDocument,
  generatedCityWallThickness,
  minPropScale,
  mountedPropPose,
  Point,
  Prop,
  PropKind,
  rectangularPropSize,
  stairSize,
  Terrain,
  wallPoint,
  WallMaterial,
  WallMount,
} from './location';
import { canPlaceProp } from './placement';

function subdivide(lot: Lot, columnSpacing: number, rowSpacing: number): Lot[] {
  const rows = Math.max(1, Math.floor(lot.height / rowSpacing));
  const cols = Math.max(1, Math.floor(lot.width / columnSpacing));
  const cells: Lot[] = [];
  for (let row = 0; row < rows; row++) {
    const top = Math.floor((lot.height * row) / rows);
    const bottom = Math.floor((lot.height * (row + 1)) / rows);
    for (let col = 0; col < cols; col++) {
      const left = Math.floor((lot.width * col) / cols);
      const right = Math.floor((lot.width * (col + 1)) / cols);
      cells.push({ x: lot.x + left, y: lot.y + top, width: right - left, height: bottom - top });
    }
  }
  return cells;
}

function cityPerimeter(
  doc: LocationDocument,
  layout: Crossroads,
  roomy: boolean,
  rampart: boolean,
  coast?: { east: boolean; shore: number },
  river?: CityRiverPlan,
) {
  const inset = roomy ? 1.2 : rampart ? 0.86 : 0.65;
  const left = inset;
  const top = inset;
  const coastInset = rampart ? generatedCityWallThickness / 2 + 0.03 : 0.16;
  const right = coast?.east ? coast.shore - coastInset : doc.width - inset;
  const bottom = coast?.east === false ? coast.shore - coastInset : doc.height - inset;
  const { x, y, street } = layout;
  const radius = street / 2 + (rampart && !roomy ? 0.61 : 0.26);
  const rim = {
    material: 'stone' as const,
    ...(rampart && { type: 'city' as const, thickness: generatedCityWallThickness }),
  };
  function gateSide(start: Point, end: Point, center: Point, axis: keyof Point) {
    const flow = axis === 'x' ? 'y' : 'x';
    const point = (at: number) => ({ ...start, [axis]: at });
    const banks =
      river && flow === (river.east ? 'x' : 'y')
        ? river.sections[Math.floor(start[flow])]
        : undefined;
    const opening = banks && {
      first: Math.max(start[axis], banks.first - 0.28),
      last: Math.min(end[axis], banks.last + 0.28),
    };
    const gap = opening && opening.first < opening.last ? opening : undefined;
    const first = center[axis] - radius;
    const last = center[axis] + radius;
    const roadGate = !gap || last <= gap.first || first >= gap.last;
    const open = [...(roadGate ? [{ first, last }] : []), ...(gap ? [gap] : [])].sort(
      (a, b) => a.first - b.first,
    );
    let tail = start[axis];
    let anchor: { wall: ReturnType<typeof addWall>; position: 0 | 1 } | undefined;
    for (const cut of open) {
      if (tail < cut.first) {
        const wall = addWall(doc, point(tail), point(cut.first), rim);
        if (cut === gap) anchor = { wall, position: 1 };
        else if (!anchor && gap?.last === tail) anchor = { wall, position: 0 };
      }
      tail = cut.last;
    }
    if (tail < end[axis]) {
      const wall = addWall(doc, point(tail), end, rim);
      if (!anchor && gap?.last === tail) anchor = { wall, position: 0 };
    }
    if (gap && anchor) {
      const kind = 'river-wall-grate';
      const size = rectangularPropSize(kind)!;
      const scaleX = (gap.last - gap.first) / size.width;
      if (scaleX >= minPropScale) {
        const mount: WallMount = {
          wallId: anchor.wall.id,
          position: anchor.position,
          side: 1,
          pastEnd: true,
        };
        const dimensions = { scaleX, scaleY: rampart ? 1 : 0.59 };
        const pose = mountedPropPose(anchor.wall, mount, dimensions, kind);
        addProp(doc, kind, pose, { ...dimensions, rotation: pose.rotation, mount });
      }
    }
    if (!roadGate) return;
    const frame = addWall(doc, point(first), point(last), { material: 'stone', thickness: 0.27 });
    doc.doors.push({
      id: 'door-' + doc.doors.length,
      wallId: frame.id,
      position: 0.5,
      material: 'iron',
      double: street > 1,
      rotation: 90,
    });
  }
  gateSide({ x: left, y: top }, { x: right, y: top }, { x: x + street / 2, y: top }, 'x');
  if (coast?.east !== false)
    gateSide(
      { x: left, y: bottom },
      { x: right, y: bottom },
      { x: x + street / 2, y: bottom },
      'x',
    );
  gateSide({ x: left, y: top }, { x: left, y: bottom }, { x: left, y: y + street / 2 }, 'y');
  if (!coast?.east)
    gateSide({ x: right, y: top }, { x: right, y: bottom }, { x: right, y: y + street / 2 }, 'y');
  const watchWalls = doc.walls.filter(
    ({ type, start, end }) => type === 'city' && start.y === end.y,
  );

  // The gates divide the ramparts into four sections. Give each section an inside stair.
  const landings: Lot[] = [];
  const scale = roomy ? 1.03 : 0.46;
  const run = stairSize.height * scale;
  const halfWidth = (stairSize.width * scale) / 2;
  const stairRandom = seededRandom((doc.seed ?? '') + '/city-stairs');
  const parallelRandom = seededRandom((doc.seed ?? '') + '/city-parallel-stairs');
  const parallelFits = rampart && Math.min(doc.width, doc.height) >= 18;
  const offset = radius + (roomy ? 1.18 : 0.61);
  for (const north of [true, false]) {
    for (const west of [true, false]) {
      const preferVertical = rampart && stairRandom() < 0.42;
      const verticalWall =
        (coast?.east === false && !north) || (preferVertical && !(coast?.east && !west));
      const inward = (verticalWall ? west : north) ? 1 : -1;
      const awayFromGate = (verticalWall ? north : west) ? -1 : 1;
      const wall = verticalWall ? (west ? left : right) : north ? top : bottom;
      const along = (verticalWall ? y : x) + street / 2 + awayFromGate * offset;
      const point = (depth: number, along: number): Point =>
        verticalWall ? { x: depth, y: along } : { x: along, y: depth };
      const reserve = (
        firstDepth: number,
        firstAlong: number,
        endDepth: number,
        endAlong: number,
      ) => {
        const start = point(firstDepth, firstAlong);
        const end = point(endDepth, endAlong);
        landings.push({
          x: Math.min(start.x, end.x),
          y: Math.min(start.y, end.y),
          width: Math.abs(end.x - start.x),
          height: Math.abs(end.y - start.y),
        });
      };

      if (parallelFits && parallelRandom() < 0.45) {
        const wallRadius = generatedCityWallThickness / 2;
        const stairDepth = wall + inward * (wallRadius + halfWidth + 0.27);
        const landingEnd = stairDepth + inward * 0.22;
        const head = along + awayFromGate * (wallRadius - cityParapetWidth - 0.08);
        const footAccess = head + awayFromGate * (run + 0.65);
        const rotation = verticalWall ? (north ? 180 : 0) : west ? 90 : 270;
        const stair = point(stairDepth, head + (awayFromGate * run) / 2);
        if (river && riverAt(river, stair, 0.6)) continue;
        addWall(doc, point(wall, along), point(landingEnd, along), rim);
        addProp(doc, 'stone-stairs', stair, {
          scale,
          rotation,
        });
        reserve(
          wall,
          along - awayFromGate * (wallRadius + 0.16),
          landingEnd + inward * (wallRadius + 0.16),
          footAccess,
        );
        continue;
      }

      const head = wall + inward * (roomy ? 0.26 : 0.1);
      const foot = head + inward * (run + (roomy ? 0.65 : rampart ? 0.08 : 0.18));
      const depth = head + (inward * run) / 2;
      const rotation = verticalWall ? (west ? 270 : 90) : north ? 0 : 180;
      const stair = point(depth, along);
      if (river && riverAt(river, stair, 0.6)) continue;
      addProp(doc, 'stone-stairs', stair, { scale, rotation });
      reserve(head, along - halfWidth - 0.16, foot, along + halfWidth + 0.16);
    }
  }
  return { landings, watchWalls };
}

const townsfolk: readonly PropKind[] = [
  'villager',
  'merchant',
  'traveller',
  'guard',
  'dwarf-villager',
  'elf-bard',
];

function furnishInnGuestRoom(
  doc: LocationDocument,
  guest: Lot,
  front: CitySite['front'],
  bedOnLeft: boolean,
): void {
  const { x, y, width, height } = guest;
  const place = roomPropPlacement(doc, guest);
  const bedX = bedOnLeft ? x + 0.64 : x + width - 0.64;
  const opposite = bedOnLeft ? x + width - 0.53 : x + 0.53;
  const rear = front === 'north' ? y + height : y;
  const inward = front === 'north' ? -1 : 1;
  const shallow = height === 2;
  place(
    'bed',
    { x: bedX, y: rear + inward * (shallow ? 0.8 : height / 2) },
    { scale: Math.min(width, height) === 2 ? 0.73 : 0.92, rotation: front === 'north' ? 180 : 0 },
  );
  place(
    'round-table',
    { x: opposite, y: rear + inward * (shallow ? 0.42 : 0.51) },
    { scale: shallow ? 0.45 : 0.59 },
  );
  place(
    'stool',
    { x: opposite, y: rear + inward * (shallow ? 0.94 : 1.17) },
    { scale: shallow ? 0.72 : 0.85 },
  );
  place(
    'chest',
    { x: shallow ? bedX : opposite, y: rear + inward * (shallow ? 1.68 : 1.73) },
    { scale: shallow ? 0.49 : 0.72 },
  );
  if (width >= 4) {
    place(
      'wardrobe',
      { x: x + width / 2, y: rear + inward * 0.39 },
      { scale: 0.88, rotation: front === 'north' ? 180 : 0 },
    );
  }
}

function furnishInnTaproom(
  doc: LocationDocument,
  taproom: Lot,
  front: CitySite['front'],
  port: boolean,
): void {
  const { x, y, width, height } = taproom;
  const center = lotCenter(taproom);
  const place = roomPropPlacement(doc, taproom);
  const random = seededRandom((doc.seed ?? '') + '/inn-bar');
  const firstSide = random() < 0.5 ? -1 : 1;
  const compact = height < 4;
  const scale = height === 2 ? 0.61 : compact ? 0.77 : 1;
  let barSide = firstSide;
  for (const side of [firstSide, -firstSide]) {
    const edge = side < 0 ? x : x + width;
    const point = { x: edge - side * (compact ? 1.03 : 1.13), y: center.y };
    const rotation = side < 0 ? 270 : 90;
    const counter = place('bar-counter', point, { rotation, scale });
    if (!counter) continue;
    barSide = side;
    for (const offset of [-0.79, -0.37]) {
      place(
        'wine-bottle',
        { x: point.x, y: point.y + offset * scale },
        { scale: 0.84, rotation: rotation + 6 },
        counter,
      );
    }
    place(
      pick(random, beerMugKinds),
      { x: point.x, y: point.y + 0.06 * scale },
      { scale: 0.92, rotation },
      counter,
    );
    place(
      pick(random, ['beer-mug-tray', 'beer-pretzel-tray', 'beer-bottle-set'] as const),
      { x: point.x, y: point.y + 0.66 * scale },
      { scale: 0.66, rotation },
      counter,
    );
    const barrelY = front === 'north' ? y + height - 0.54 : y + 0.54;
    place(
      'tapped-ale-barrel',
      { x: edge - side * 0.42, y: barrelY },
      { scale: 0.74, rotation: front === 'north' ? 180 : 0 },
    );
    if (port)
      place(
        'fishing-supplies',
        { x: edge - side * 0.51, y: front === 'north' ? y + 0.48 : y + height - 0.48 },
        { scale: 0.63 },
      );
    for (const offset of [-0.52, 0.52])
      place('stool', { x: point.x - side * 0.77, y: point.y + offset }, { scale: 0.87 });
    break;
  }

  // Keep the tables to the side of the main route to the guest doors.
  const wide = width >= 7;
  const roomy = wide && !compact;
  const tableSide = barSide > 0 ? x : x + width;
  const tableX = tableSide + barSide * (wide ? 0.98 : width <= 5 ? 0.62 : 0.85);
  const tableScale = roomy ? 0.79 : width <= 5 ? 0.55 : 0.65;
  const tableDepth = height / 2 - (roomy ? 0.94 : 0.79);
  for (const side of [-1, 1]) {
    const point = { x: tableX, y: center.y + side * tableDepth };
    const table = place('round-table', point, { scale: tableScale });
    if (!table) continue;
    place('candle', { ...point, y: point.y - 0.2 }, { scale: 0.76 }, table);
    if (side > 0)
      place(
        'beer-pretzel-tray',
        { ...point, y: point.y + 0.13 },
        { scale: tableScale * 0.65 },
        table,
      );
    const seatOffset = 0.23 + (rectangularPropSize('round-table')!.width * tableScale) / 2;
    place(
      'stool',
      roomy
        ? { x: point.x, y: point.y - side * seatOffset }
        : { x: point.x + barSide * seatOffset, y: point.y - side * 0.34 },
      { scale: 0.84 },
    );
    if (roomy)
      place(
        'stool',
        { x: point.x + barSide * seatOffset, y: point.y - side * 0.24 },
        { scale: 0.84 },
      );
  }
  if (!wide) return;
  const innerScale = roomy ? 0.76 : 0.8;
  for (const side of roomy ? [-1, 1] : [0]) {
    const point = { x: tableSide + barSide * 2.7, y: center.y + side * tableDepth };
    const table = place('table', point, { scale: innerScale, rotation: 90 });
    if (!table) continue;
    place('candle', point, { scale: 0.8 }, table);
    const seatOffset = 0.23 + (rectangularPropSize('table')!.width * innerScale) / 2;
    for (const offset of side ? [-side * seatOffset] : [-seatOffset, seatOffset]) {
      place('stool', { ...point, y: point.y + offset }, { scale: 0.85 });
    }
  }

  const entranceX = x + Math.floor(width / 2) + 0.5;
  place(
    'carpet',
    { x: entranceX - barSide * 0.67, y: center.y },
    {
      scale: Math.min(1.2, (height - 0.52) / rectangularPropSize('carpet')!.height),
      textileColor: port ? '#365d69' : pick(random, ['#7f4143', '#3e6162', '#4f577d'] as const),
    },
  );
  // Keep the fire and seating beside the runner so the center remains walkable.
  const hearth = { x: entranceX + barSide * 0.91, y: center.y };
  const fire = place('brazier', hearth, { scale: 0.94 });
  if (fire) {
    const radius = (rectangularPropSize('brazier')!.width * (fire.scale ?? 1)) / 2 + 0.18;
    const flat = radius - 0.14;
    (doc.floors ??= []).push({
      id: 'floor-' + fire.id,
      material: 'flagstone',
      holes: [],
      outline: [
        [-flat, -radius],
        [flat, -radius],
        [radius, -flat],
        [radius, flat],
        [flat, radius],
        [-flat, radius],
        [-radius, flat],
        [-radius, -flat],
      ].map(([x, y]) => ({ x: fire.x + x, y: fire.y + y })),
    });
    for (const offset of [-0.74, 0.74])
      place('bench', { ...hearth, y: hearth.y + offset }, { scale: 0.68 });
  }
}

function addInn(
  doc: LocationDocument,
  lot: Lot,
  front: 'north' | 'south',
  material: WallMaterial,
  port = false,
): void {
  const { x, y, width, height } = lot;
  addBuilding(doc, lot, { front, material, floor: 'wood' });
  doc.rooms.pop();
  const rearDepth = height >= 6 ? 3 : 2;
  const guestY = front === 'north' ? y + height - rearDepth : y;
  const division = front === 'north' ? guestY : y + rearDepth;
  const corridor = addWall(doc, { x, y: division }, { x: x + width, y: division }, { material });
  const taproom = { x, y: front === 'north' ? y : division, width, height: height - rearDepth };
  const name = port ? 'Port inn' : 'Inn';
  doc.rooms.push({ ...taproom, id: 'room-' + doc.rooms.length, name: name + ' taproom' });
  const threeRooms = width >= 8 && seededRandom((doc.seed ?? '') + '/inn-guest-rooms')() < 0.5;
  const leftWidth = Math.floor(width / 2);
  const guestWidths = threeRooms ? [3, width - 6, 3] : [leftWidth, width - leftWidth];
  const doorInset = !threeRooms && width >= 7 ? 0.53 : 0.62;
  const rearWindow = doc.windows!.at(-1)!;
  let guestX = x;
  const guests = guestWidths.map((guestWidth, index) => {
    if (index > 0)
      addWall(doc, { x: guestX, y: guestY }, { x: guestX, y: guestY + rearDepth }, { material });
    const bedOnLeft = index < guestWidths.length - 1;
    const guest = { x: guestX, y: guestY, width: guestWidth, height: rearDepth };
    doc.rooms.push({ ...guest, id: 'room-' + doc.rooms.length, name: name + ' guest room' });
    // Align the outer guest doors with the gap between dining tables when there are three rooms.
    const doorX =
      threeRooms && index !== 1
        ? index === 0
          ? x + 1.9
          : x + width - 1.9
        : guestX + (bedOnLeft ? guestWidth - doorInset : doorInset);
    doc.doors.push({
      id: 'door-' + doc.doors.length,
      wallId: corridor.id,
      position: (doorX - x) / width,
    });
    const windowX = guestX + (guestWidth < 4 ? guestWidth / 2 : bedOnLeft ? 0.9 : guestWidth - 0.9);
    const position = (windowX - x) / width;
    if (index === 0) rearWindow.position = position;
    else doc.windows!.push({ ...rearWindow, position, id: 'window-' + doc.windows!.length });
    guestX += guestWidth;
    return guest;
  });
  for (const [index, guest] of guests.entries())
    furnishInnGuestRoom(doc, guest, front, index < guests.length - 1);
  furnishInnTaproom(doc, taproom, front, port);
  tryProp(doc, port ? 'blue-banner' : 'red-banner', {
    x: x + 0.9,
    y: front === 'north' ? y - 0.38 : y + height + 0.38,
  });
}

function addCompactPortInn(
  doc: LocationDocument,
  { x, y, width, height }: Lot,
  front: CitySite['front'],
  material: WallMaterial,
): void {
  const room = addBuilding(doc, { x, y, width, height }, { front, material, floor: 'wood' });
  const guestWidth = 2;
  const divider = x + guestWidth;
  const wall = addWall(doc, { x: divider, y }, { x: divider, y: y + height }, { material });
  doc.doors.push({ id: 'door-' + doc.doors.length, wallId: wall.id, position: 0.6 });
  const window = doc.windows!.at(-1)!;
  doc.windows!.push({ ...window, id: 'window-' + doc.windows!.length, position: 1 / width });
  room.x = divider;
  room.width -= guestWidth;
  room.name = 'Port inn taproom';
  const guest = { x, y, width: guestWidth, height };
  doc.rooms.push({ ...guest, id: 'room-' + doc.rooms.length, name: 'Port inn guest room' });
  furnishInnGuestRoom(doc, guest, front, true);
  furnishInnTaproom(doc, room, front, true);
  tryProp(doc, 'blue-banner', {
    x: divider + 0.42,
    y: front === 'north' ? y - 0.38 : y + height + 0.38,
  });
}

interface CitySite {
  lot: Lot;
  front: 'north' | 'south';
  approach: Lot;
}

interface CityBlock {
  area: Lot;
  front: CitySite['front'];
  road: number;
}

function findCitySite(
  blocks: readonly CityBlock[],
  occupied: readonly Lot[],
  square: Lot,
  target: Point,
  [minWidth, minHeight, maxWidth, maxHeight]: readonly [number, number, number, number],
  available?: (lot: Lot) => boolean,
): CitySite | undefined {
  let best: CitySite | undefined;
  let bestScore = -Infinity;
  for (const { area, front, road } of blocks) {
    for (let h = minHeight; h <= Math.min(maxHeight, area.height); h++) {
      for (let w = minWidth; w <= Math.min(maxWidth, area.width); w++) {
        for (let y = area.y; y + h <= area.y + area.height; y++) {
          for (let x = area.x; x + w <= area.x + area.width; x++) {
            const lot = { x, y, width: w, height: h };
            const center = lotCenter(lot);
            const door = front === 'north' ? y : y + h;
            const approach = {
              x: x + Math.floor(w / 2),
              y: Math.min(door, road),
              width: 1,
              height: Math.abs(road - door),
            };
            const score =
              w * h * 2.6 -
              Math.hypot(center.x - target.x, center.y - target.y) -
              approach.height * 0.9;
            if (
              score <= bestScore ||
              overlaps(lot, square) ||
              occupied.some(
                (other) =>
                  overlaps(lot, other, 0.12) || (approach.height > 0 && overlaps(approach, other)),
              ) ||
              (available && !available(lot))
            )
              continue;
            bestScore = score;
            best = { lot, front, approach };
          }
        }
      }
    }
  }
  return best;
}

function plantCityCourtyards(
  doc: LocationDocument,
  districts: readonly CityBlock[],
  occupied: readonly Lot[],
  random: Random,
): void {
  const clear = (point: Point, radius: number) =>
    dryGround(doc, point, radius) &&
    !occupied.some((lot) =>
      overlaps(
        { x: point.x - radius, y: point.y - radius, width: radius * 2, height: radius * 2 },
        lot,
      ),
    );
  for (const { area } of districts) {
    const candidates: { point: Point; score: number }[] = [];
    for (let y = area.y + 0.5; y < area.y + area.height; y++) {
      for (let x = area.x + 0.5; x < area.x + area.width; x++) {
        const point = { x, y };
        if (clear(point, 0.73))
          candidates.push({ point, score: (clear(point, 1.26) ? 2 : 1) + random() });
      }
    }
    candidates.sort((a, b) => b.score - a.score);
    const courts: Point[] = [];
    const limit = Math.ceil((area.width * area.height) / 37);
    for (const { point, score } of candidates) {
      if (courts.length >= limit) break;
      if (courts.some((other) => Math.hypot(point.x - other.x, point.y - other.y) < 3.9)) continue;
      const kind =
        score >= 2
          ? pick(random, [
              'green-canopy',
              'white-blossom-tree',
              'silver-birch',
              'lion-statue',
            ] as const)
          : pick(random, ['leafy-bush', 'round-flower-planter', 'wildflowers'] as const);
      if (!placeForestProp(doc, kind, point, 0, score >= 2 ? 0.95 : 0.82)) continue;
      courts.push(point);
      const turn = integer(random, 0, 3);
      const sides = [0, 1, 2, 3].map((step) => {
        const angle = (((turn + step) % 4) * Math.PI) / 2;
        return {
          x: point.x + Math.cos(angle) * 1.16,
          y: point.y + Math.sin(angle) * 1.16,
          rotation: Math.abs(Math.cos(angle)) > 0.5 ? 90 : 0,
        };
      });
      if (score >= 2) {
        sides.some(
          (spot) => clear(spot, 0.55) && placeForestProp(doc, 'bench', spot, spot.rotation, 0.8),
        );
      }
      sides.some(
        (spot) => clear(spot, 0.45) && placeForestProp(doc, 'round-flower-planter', spot, 0, 0.76),
      );
    }
  }
}

function addBarracks(doc: LocationDocument, { lot, front }: CitySite, people: boolean): void {
  const room = addBuilding(doc, lot, {
    front,
    material: 'stone',
    floor: 'flagstone',
    doubleDoor: true,
  });
  room.name = 'Barracks';
  const { x, y, width, height } = room;
  const rear = front === 'north' ? y + height : y;
  const inward = front === 'north' ? -1 : 1;
  const compact = height < 4 || width < 4;
  const bedY = rear + inward * (compact ? 0.7 : 1.01);
  let beds = 0;
  for (let side = 0; side < (compact ? 1 : 2); side++)
    if (
      tryProp(doc, 'bed', { x: x + 0.67 + side * 0.91, y: bedY }, { scale: compact ? 0.65 : 0.82 })
    )
      beds++;
  tryProp(
    doc,
    'armour-stand',
    { x: x + width - 0.63, y: rear + inward * 0.72 },
    { scale: compact ? 0.62 : 0.89 },
  );
  const center = lotCenter(lot);
  if (!compact) {
    const place = roomPropPlacement(doc, room);
    const table = furnishCityDining(
      doc,
      room,
      front,
      beds,
      seededRandom((doc.seed ?? '') + '/barracks-dining'),
      place,
    );
    const chest = place('chest', { x: x + width - 0.68, y: center.y + inward * 0.55 });
    placeShieldOnFurniture(place, [table, chest]);
  }
  if (people)
    tryProp(
      doc,
      'green-spear-knight',
      { x: center.x + 0.36, y: center.y },
      {
        scale: compact ? 0.68 : 1,
        rotation: front === 'north' ? 180 : 0,
      },
    );
}

function addTownHall(doc: LocationDocument, { lot, front }: CitySite): void {
  const room = addBuilding(doc, lot, {
    front,
    material: 'brick',
    floor: 'flagstone',
    doubleDoor: true,
  });
  room.name = 'Town hall';
  const { x, y, width, height } = room;
  const center = lotCenter(lot);
  const compact = height < 4 || width < 4;
  const place = roomPropPlacement(doc, room);
  const random = seededRandom((doc.seed ?? '') + '/town-hall');
  const serveWine = random() < 0.5;
  const stockWine = random() < 0.5;
  const inward = front === 'north' ? -1 : 1;
  const rear = front === 'north' ? y + height : y;
  const facing = front === 'north' ? 180 : 0;
  tryProp(doc, 'carpet', center, { scale: compact ? 0.57 : 1.14, textileColor: '#7c333b' });
  const table = tryProp(doc, 'table', center, { scale: compact ? 0.64 : 1.09 })
    ? doc.props.at(-1)
    : undefined;
  if (table) {
    place(
      'scroll',
      { x: center.x + 0.12, y: center.y - 0.04 },
      { scale: compact ? 0.58 : 0.88, rotation: 17 },
      table,
    );
    if (serveWine)
      place(
        'wine-bottle',
        { x: center.x - (compact ? 0.25 : 0.36), y: center.y + 0.08 },
        { scale: compact ? 0.66 : 0.88, rotation: 22 },
        table,
      );
  }

  const wardrobeScale = compact ? 0.78 : 1;
  let hasWardrobe = false;
  if (stockWine) {
    for (const offset of [width - 0.95, 0.95, width / 2]) {
      const wardrobe = place(
        'wardrobe',
        { x: x + offset, y: rear + inward * 0.4 },
        { scale: wardrobeScale, rotation: facing },
      );
      if (!wardrobe) continue;
      hasWardrobe = true;
      for (const side of [-1, 1]) {
        place(
          'wine-bottle',
          { x: wardrobe.x + side * 0.23 * wardrobeScale, y: wardrobe.y },
          { scale: 0.85 * wardrobeScale, rotation: side < 0 ? 348 : 12 },
          wardrobe,
        );
      }
      break;
    }
  }

  const sconce = pick(random, candleSconceKinds);
  const firstSide = random() < 0.5 ? -1 : 1;
  const positions = random() < 0.5 ? [0.36, 0.64, 0.23, 0.77] : [0.64, 0.36, 0.77, 0.23];
  let mountedSconce = false;
  for (const side of [firstSide, -firstSide]) {
    const mounted = positions.some((position) =>
      place(
        sconce,
        { x: side < 0 ? x + 0.24 : x + width - 0.24, y: y + height * position },
        { scale: compact ? 0.72 : 1 },
      ),
    );
    if (mounted) {
      mountedSconce = true;
      if (compact) break;
    }
  }
  if (!mountedSconce) {
    const candle =
      table && place('candle', { x: center.x, y: center.y + 0.23 }, { scale: 0.8 }, table);
    if (!candle) place('candle', { x: x + 0.32, y: rear + inward * 0.32 });
  }
  if (!compact) {
    for (const offset of [-0.62, 0.62])
      for (const side of [-1, 1])
        tryProp(
          doc,
          'chair',
          { x: center.x + offset, y: center.y + side * 0.84 },
          { scale: 0.75, rotation: side < 0 ? 180 : 0 },
        );
    const back = rear + inward * 0.63;
    tryProp(doc, 'gold-banner', { x: x + 0.87, y: back });
    if (!hasWardrobe) tryProp(doc, 'bookshelf', { x: x + width - 0.86, y: back });
  }
}

function addCityMarket(doc: LocationDocument, square: Lot, people: boolean): void {
  const random = seededRandom((doc.seed ?? '') + '/city-market');
  const stalls = [...marketStallKinds];
  const center = lotCenter(square);
  const span = square.width;
  const stand = (point: Point, rotation: number, scale: number) => {
    const [kind] = stalls.splice(integer(random, 0, stalls.length - 1), 1);
    tryProp(doc, kind, point, { rotation, scale });
  };
  if (span < 3) {
    stand(center, 0, 0.4);
    return;
  }
  const statue = pick(random, [
    'sword-knight-statue',
    'lion-statue',
    'stag-statue',
    'scholar-statue',
  ] as const);
  if (span < 6) {
    for (const side of [-1, 1]) stand({ x: center.x + side * 0.74, y: center.y - 0.68 }, 0, 0.59);
    tryProp(doc, statue, { x: center.x, y: center.y + 0.67 }, { scale: 0.72 });
    return;
  }
  tryProp(doc, statue, center, { scale: span >= 8 ? 1.25 : 1 });
  const offsets = span >= 10 ? [-3.65, -1.42, 1.42, 3.65] : [-span * 0.25, span * 0.25];
  const row = span * 0.32;
  for (const side of [-1, 1]) {
    for (const dx of offsets) {
      stand({ x: center.x + dx, y: center.y + side * row }, side < 0 ? 0 : 180, 1);
    }
    if (people)
      tryProp(
        doc,
        'merchant',
        { x: center.x + side * offsets.at(-1)!, y: center.y + side * (row - 1.36) },
        { rotation: side < 0 ? 180 : 0 },
      );
  }
  if (span >= 8) {
    const edge = span / 2 - 0.44;
    for (const side of [-1, 1])
      tryProp(
        doc,
        'round-flower-planter',
        { x: center.x + side * edge, y: center.y - side * edge },
        { scale: 0.74 },
      );
  }
}

function addCityFountain(
  doc: LocationDocument,
  square: Lot,
  layout: Crossroads,
  options: CityOptions,
  random: Random,
): void {
  if (options.fountain === 'none' || (options.fountain === 'random' && random() >= 0.76)) return;
  const kind = pick(random, ['stone-fountain', 'round-fountain', 'octagonal-fountain'] as const);
  const center = lotCenter(square);
  const direction = random() < 0.5 ? -1 : 1;
  const x = square.width * 0.27;
  const y = square.height * 0.3;
  const corners = [
    { x: center.x + direction * x, y: center.y + y },
    { x: center.x - direction * x, y: center.y + y },
    { x: center.x + direction * x, y: center.y - y },
    { x: center.x - direction * x, y: center.y - y },
  ];
  const size = rectangularPropSize(kind)!;
  const scale = Math.min(0.82, (square.width * 0.48) / Math.max(size.width, size.height));
  const plazaSites = options.market
    ? [
        { x: center.x + direction * square.width * 0.35, y: center.y },
        { x: center.x - direction * square.width * 0.35, y: center.y },
        ...corners,
      ]
    : [...corners.slice(0, 2), center, ...corners.slice(2)];
  if (plazaSites.some((point) => tryProp(doc, kind, point, { scale: Math.max(0.27, scale) })))
    return;

  // A compact market can fill the whole square. Use a clear spot on the adjoining street.
  const streetScale = Math.min(0.67, (layout.street - 0.29) / Math.max(size.width, size.height));
  for (let distance = 1.5; distance < Math.max(doc.width, doc.height) / 2; distance += 1) {
    for (const sign of [direction, -direction]) {
      for (const point of [
        { x: center.x + sign * distance, y: center.y },
        { x: center.x, y: center.y + sign * distance },
      ]) {
        if (tryProp(doc, kind, point, { scale: streetScale })) return;
      }
    }
  }
  for (let row = 2; row < doc.height - 2; row++) {
    for (let col = 2; col < doc.width - 2; col++) {
      if (
        doc.terrain[row * doc.width + col] === 'grass' &&
        tryProp(doc, kind, { x: col + 0.5, y: row + 0.5 }, { scale: streetScale })
      )
        return;
    }
  }
}

function addCityPavementGrates(doc: LocationDocument): void {
  const random = seededRandom((doc.seed ?? '') + '/city-pavement-grates');
  const paving: Point[] = [];
  for (let row = 2; row < doc.height - 2; row++) {
    for (let col = 2; col < doc.width - 2; col++) {
      const tile = doc.terrain[row * doc.width + col];
      if (tile === 'stone-track' || tile === 'flagstone')
        paving.push({ x: col + 0.5, y: row + 0.5 });
    }
  }
  const placed: Point[] = [];
  const count = Math.floor(paving.length / 45 + random());
  while (placed.length < count && paving.length) {
    const index = integer(random, 0, paving.length - 1);
    const point = paving[index];
    paving[index] = paving.at(-1)!;
    paving.pop();
    if (placed.some((other) => Math.hypot(point.x - other.x, point.y - other.y) < 3.5)) continue;
    const grate: Prop = {
      ...point,
      id: 'prop-city-pavement-grate-' + placed.length,
      kind: pick(random, pavementGrateKinds),
      rotation: random() < 0.5 ? 0 : 90,
    };
    if (canPlaceProp(doc, grate)) {
      doc.props.push(grate);
      placed.push(point);
    }
  }
}

export function generateCity(doc: LocationDocument, random: Random, options: CityOptions): void {
  const { width, height, terrain } = doc;
  const mapMinSide = Math.min(width, height);
  const portRandom = seededRandom((doc.seed ?? '') + '/city-port');
  const port = options.port ? planCityPort(doc, portRandom) : undefined;
  const river = options.river ? planCityRiver(doc, port) : undefined;
  if (!port) {
    generateCityBlocks(doc, random, options, mapMinSide, undefined, river);
    if (river) {
      paintCityRiver(doc, river);
      keepCityRiverClear(doc, river);
    }
    addCityPavementGrates(doc);
    return;
  }

  const city = {
    ...doc,
    ...port.citySize,
    terrain: new Array<Terrain>(port.citySize.width * port.citySize.height).fill('grass'),
  };
  generateCityBlocks(city, random, options, mapMinSide, port, river);
  for (let row = 0; row < city.height; row++)
    for (let col = 0; col < city.width; col++)
      terrain[row * width + col] = city.terrain[row * city.width + col];
  Object.assign(doc, city, { width, height, terrain, name: 'Harbour Town' });
  addCityHarbor(doc, port, portRandom, options.lanterns, river);
  if (river) keepCityRiverClear(doc, river);
  addCityPavementGrates(doc);
}

function generateCityBlocks(
  doc: LocationDocument,
  random: Random,
  options: CityOptions,
  mapMinSide: number,
  port?: ReturnType<typeof planCityPort>,
  river?: CityRiverPlan,
): void {
  const minSide = Math.min(doc.width, doc.height);
  const roomy = minSide >= 15;
  const rampart = options.walls && minSide >= 10;
  const margin = rampart ? (roomy ? 3 : 2) : 1;
  const layout = crossroads(doc, 'stone-track', margin, roomy ? 2 : 1);
  const { x, y, street, lots } = layout;
  const districts = lots.map((area, index): CityBlock => ({
    area,
    front: index < 2 ? 'south' : 'north',
    road: index < 2 ? y : y + street,
  }));
  const plazaBorder =
    options.market && minSide >= 10
      ? minSide >= 30
        ? 4
        : minSide >= 20
          ? 3
          : minSide >= 16
            ? 2
            : 1
      : Number(roomy);
  const square: Lot = {
    x: x - plazaBorder,
    y: y - plazaBorder,
    width: street + 2 * plazaBorder,
    height: street + 2 * plazaBorder,
  };
  fillLot(doc, square, 'flagstone');
  const perimeter = options.walls
    ? cityPerimeter(doc, layout, roomy, rampart, port, river)
    : undefined;
  const occupied = perimeter?.landings ?? [];
  const sideRoads: CitySideRoad[] = [];
  if (options.walls && roomy) {
    for (const row of [2, doc.height - 3]) {
      const road = { x: 2, y: row, width: doc.width - 4, height: 1, axis: 'x' } as const;
      fillLot(doc, road, 'stone-track');
      sideRoads.push(road);
    }
    for (const column of [2, doc.width - 3]) {
      const road = { x: column, y: 2, width: 1, height: doc.height - 4, axis: 'y' } as const;
      fillLot(doc, road, 'stone-track');
      sideRoads.push(road);
    }
  }
  if (river) {
    fillCityRiver(doc, river);
    occupied.push(...river.reserved, ...addCityRiverBridges(doc, river, layout, sideRoads));
  }
  if (port) {
    occupied.push(...addHarborWarehouses(doc, port, options.lanterns, river?.reserved));
    addFishingCottages(doc, port, occupied, square, margin, options.lanterns);
  }
  const west = random() < 0.5;
  const north = random() < 0.5;
  const reserve = (site: CitySite) => {
    occupied.push(site.lot);
    if (site.approach.height > 0) {
      occupied.push(site.approach);
      sideRoads.push({ ...site.approach, axis: 'y' });
      for (let row = site.approach.y; row < site.approach.y + site.approach.height; row++) {
        const index = row * doc.width + site.approach.x;
        if (doc.terrain[index] === 'grass') doc.terrain[index] = 'stone-track';
      }
    }
  };
  const innSize = [5, 5, 8, 7] as const;
  const waterfront = port?.east ? [districts[1], districts[3]] : districts.slice(2);
  let portInn: CitySite | undefined;
  if (port && port.wharfDepth > 0) {
    const along = port.fishingLanding?.along ?? port.centerLine + port.streetWidth;
    const target = port.point(along, port.cityEdge - 6);
    portInn =
      findCitySite(waterfront, occupied, square, target, innSize) ??
      findCitySite(waterfront, occupied, square, target, [5, 4, 7, 5]) ??
      findCitySite(waterfront, occupied, square, target, [5, 3, 7, 3]) ??
      findCitySite(waterfront, occupied, square, target, [4, 4, 4, 5]) ??
      findCitySite(districts, occupied, square, target, [5, 4, 7, 5]);
    if (portInn) {
      const style = seededRandom((doc.seed ?? '') + '/port-inn');
      const material = pick(style, ['wood', 'stone'] as const);
      if (portInn.lot.height === 3) addCompactPortInn(doc, portInn.lot, portInn.front, material);
      else addInn(doc, portInn.lot, portInn.front, material, true);
      reserve(portInn);
    }
  }
  const trainingYard = mapMinSide >= 50;
  const barracks = findCitySite(
    districts,
    occupied,
    square,
    {
      x: doc.width * (west ? 0.24 : 0.76),
      y: doc.height * (north ? 0.23 : 0.77),
    },
    trainingYard ? [11, 11, 12, 12] : [2, 2, 6, 5],
  );
  if (barracks) {
    if (trainingYard)
      addTrainingBarracks(
        doc,
        barracks.lot,
        barracks.front,
        seededRandom((doc.seed ?? '') + '/city-training-yard'),
        options.people,
      );
    else addBarracks(doc, barracks, options.people);
    reserve(barracks);
  }
  if (options.townHall) {
    const hall = findCitySite(
      districts,
      occupied,
      square,
      {
        x: doc.width * (west ? 0.68 : 0.32),
        y: doc.height * (north ? 0.68 : 0.32),
      },
      [2, 2, 6, 5],
    );
    if (hall) {
      addTownHall(doc, hall);
      reserve(hall);
    }
  }
  if (mapMinSide > 30) {
    const forge = findCitySite(
      districts,
      occupied,
      square,
      { x: doc.width * (west ? 0.76 : 0.24), y: doc.height * (north ? 0.23 : 0.77) },
      [7, 8, 8, 9],
    );
    if (forge) {
      addCityForge(doc, forge.lot, forge.front, seededRandom((doc.seed ?? '') + '/city-forge'));
      reserve(forge);
    }
  }
  const inn =
    !portInn &&
    findCitySite(
      districts,
      occupied,
      square,
      {
        x: doc.width * (west ? 0.24 : 0.76),
        y: doc.height * (north ? 0.76 : 0.24),
      },
      innSize,
    );
  if (inn) {
    addInn(doc, inn.lot, inn.front, pick(random, ['brick', 'stone', 'wood'] as const), !!port);
    reserve(inn);
  }
  if (mapMinSide > 30) {
    const bakery = findCitySite(
      districts,
      occupied,
      square,
      { x: doc.width * (west ? 0.6 : 0.4), y: doc.height * (north ? 0.6 : 0.4) },
      [4, 4, 7, 6],
    );
    if (bakery) {
      addCityBakery(doc, bakery.lot, bakery.front, seededRandom((doc.seed ?? '') + '/city-bakery'));
      reserve(bakery);
    }
  }
  if (mapMinSide >= 80) {
    const castle = findCitySite(
      districts,
      occupied,
      square,
      { x: doc.width * (west ? 0.72 : 0.28), y: doc.height * (north ? 0.64 : 0.36) },
      [17, 13, 18, 14],
    );
    if (castle) {
      addCityCastle(
        doc,
        castle.lot,
        castle.front,
        seededRandom((doc.seed ?? '') + '/city-castle'),
        options.people,
      );
      reserve(castle);
    }
  }
  let park: CitySite | undefined;
  const parkRandom = seededRandom((doc.seed ?? '') + '/city-park');
  if (mapMinSide > 80) {
    const { width, height } = cityParkSize;
    park = findCitySite(
      districts,
      occupied,
      square,
      {
        x: doc.width * (parkRandom() < 0.5 ? 0.36 : 0.64),
        y: doc.height * (parkRandom() < 0.5 ? 0.38 : 0.62),
      },
      [width, height, width, height],
    );
    if (park) reserve(park);
  }
  const chapelSize = [6, 7, 7, 8] as const;
  if (port && mapMinSide > 70) {
    const seaChapelSize = [5, 6, 5, 6] as const;
    const along = port.fishingLanding?.along ?? port.centerLine + port.streetWidth;
    const target = port.point(along, port.cityEdge - 7);
    const nearQuay = (lot: Lot) =>
      (port.east ? lot.x + lot.width : lot.y + lot.height) >= port.cityEdge - 6;
    const seaChapel =
      findCitySite(waterfront, occupied, square, target, seaChapelSize, nearQuay) ??
      findCitySite(waterfront, occupied, square, target, seaChapelSize);
    if (seaChapel) {
      addCityChapel(
        doc,
        seaChapel.lot,
        seaChapel.front,
        seededRandom((doc.seed ?? '') + '/sea-chapel'),
        true,
      );
      reserve(seaChapel);
    }
  }
  if (mapMinSide > 50) {
    const chapel = findCitySite(
      districts,
      occupied,
      square,
      { x: x + street / 2, y: y + (north ? -1 : 1) * (plazaBorder + 4) },
      chapelSize,
    );
    if (chapel) {
      addCityChapel(
        doc,
        chapel.lot,
        chapel.front,
        seededRandom((doc.seed ?? '') + '/city-chapel'),
        false,
      );
      reserve(chapel);
    }
  }
  const allowMultiRoomHomes = mapMinSide > 60;
  const plans = seededRandom((doc.seed ?? '') + '/city-house-plans');
  const spacing = { sparse: 11, balanced: 6, dense: allowMultiRoomHomes ? 5 : 4 }[
    options.buildings
  ];
  const rowSpacing = options.buildings === 'balanced' ? (allowMultiRoomHomes ? 5 : 4) : spacing;
  const homes: CityHome[] = [];
  const placeHouse = (
    block: CityBlock,
    target: Point,
    dimensions: readonly [number, number, number, number],
    random: Random,
    available?: (lot: Lot) => boolean,
  ): CitySite | undefined => {
    const standard = findCitySite([block], occupied, square, target, dimensions, available);
    if (!standard) return;
    const expanded =
      allowMultiRoomHomes && plans() < 0.25
        ? findCitySite(
            [block],
            occupied,
            square,
            target,
            [4, 4, Math.min(5, block.area.width - 1), Math.min(5, block.area.height - 1)],
            available,
          )
        : undefined;
    const site = expanded ?? standard;
    const material = pick(random, ['brick', 'stone', 'wood'] as const);
    const room = addBuilding(doc, site.lot, {
      front: site.front,
      material,
      floor: material === 'wood' ? 'wood' : 'flagstone',
    });
    room.name = 'House';
    homes.push(
      expanded
        ? divideCityHome(doc, room, site.front, plans() < 0.5 ? 2 : 3, plans)
        : { room, front: site.front },
    );
    reserve(site);
    return site;
  };
  for (const { area: district, front } of districts) {
    for (const lot of subdivide(district, spacing, rowSpacing)) {
      const width = Math.max(2, Math.min(lot.width - 1, 3 + Math.floor(random() * 3)));
      const height = Math.max(2, Math.min(lot.height - 1, 3 + Math.floor(random() * 2)));
      const road = front === 'north' ? lot.y : lot.y + lot.height;
      const site = placeHouse(
        { area: lot, front, road },
        lotCenter(lot),
        [2, 2, width, height],
        random,
      );
      if (!site) continue;
      const house = site.lot;
      const alley = front === 'north' ? house.y - 1 : house.y + house.height;
      sideRoads.push({ x: lot.x, y: alley, width: lot.width, height: 1, axis: 'x' });
      for (let col = lot.x; col < lot.x + lot.width; col++) {
        const index = alley * doc.width + col;
        if (doc.terrain[index] === 'grass') doc.terrain[index] = 'stone-track';
      }
    }
  }
  if (options.buildings !== 'sparse') {
    const infill = seededRandom((doc.seed ?? '') + '/city-infill');
    const openGrass = ({ x, y, width, height }: Lot) => {
      for (let row = y; row < y + height; row++) {
        for (let col = x; col < x + width; col++) {
          if (doc.terrain[row * doc.width + col] !== 'grass') return false;
        }
      }
      return true;
    };
    for (const district of districts) {
      const { area } = district;
      const limit = Math.min(3, Math.floor((area.width * area.height) / 52));
      for (let i = 0; i < limit; i++) {
        const site = placeHouse(district, lotCenter(area), [3, 3, 4, 4], infill, openGrass);
        if (!site) break;
      }
    }
  }
  if (park) addCityPark(doc, park.lot, park.front, parkRandom);
  const furnishings = seededRandom((doc.seed ?? '') + '/city-homes');
  for (const home of homes) furnishCityHouse(doc, home, furnishings);
  const center = lotCenter(square);
  if (options.market) addCityMarket(doc, square, options.people);
  addCityFountain(doc, square, layout, options, random);
  plantCityCourtyards(
    doc,
    districts,
    occupied,
    seededRandom((doc.seed ?? '') + '/city-courtyards'),
  );
  if (options.lanterns) {
    for (let i = 2; i < doc.width - 1; i += 5) addLantern(doc, { x: i + 0.5, y: y + 0.34 });
    for (let i = 2; i < doc.height - 1; i += 5)
      addLantern(doc, { x: x + street - 0.34, y: i + 0.5 });
    lightCitySideStreets(
      doc,
      sideRoads,
      layout,
      seededRandom((doc.seed ?? '') + '/city-side-lanterns'),
    );
  }
  if (options.people) {
    for (let i = 2; i < doc.width - 1; i += 2.8)
      tryProp(
        doc,
        pick(random, townsfolk),
        {
          x: i + random() * 0.65,
          y: y + street * (0.25 + random() * 0.5),
        },
        { rotation: integer(random, 0, 359) },
      );
    for (let i = 2; i < doc.height - 1; i += 3.4)
      tryProp(
        doc,
        pick(random, townsfolk),
        {
          x: x + street * (0.25 + random() * 0.5),
          y: i + random() * 0.65,
        },
        { rotation: integer(random, 0, 359) },
      );
    if (square.width >= 4) {
      for (const dx of [-1.23, -0.65, 0.64, 1.26])
        tryProp(
          doc,
          pick(random, townsfolk),
          {
            x: center.x + dx,
            y: center.y + 0.66 + random() * 0.65,
          },
          { rotation: integer(random, 0, 359) },
        );
    }
    if (perimeter && roomy) {
      for (const wall of perimeter.watchWalls)
        tryProp(doc, 'guard', wallPoint(wall, 0.45), {
          scale: 0.84,
          rotation: wall.start.y < doc.height / 2 ? 180 : 0,
        });
    }
  }
}
