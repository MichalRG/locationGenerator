import { roomPropPlacement } from './cottage-furnishings';
import { addWall, fillLot, Lot, pick, Random } from './generation-layout';
import { InteriorRugKind } from './interior-sprites';
import {
  LocationDocument,
  maxPropScale,
  generatedCityWallThickness,
  minPropScale,
  Point,
  Prop,
  rectangularPropSize,
  Wall,
} from './location';
import { stockStorageRoom } from './storage-furnishings';

type Front = 'north' | 'south';
const wings = ['Castle chambers', 'Castle armoury', 'Castle treasury'] as const;
type Wing = (typeof wings)[number] | 'Castle council room';
const stone = { material: 'stone' } as const;
const partition = { ...stone, thickness: 0.3 };

export function placeCastleRug(
  place: ReturnType<typeof roomPropPlacement>,
  kind: InteriorRugKind,
  center: Point,
  width: number,
  height: number,
  rotation = 0,
): Prop | undefined {
  const size = rectangularPropSize(kind)!;
  const sideways = rotation % 180 !== 0;
  const scale = Math.min(
    maxPropScale,
    width / (sideways ? size.height : size.width),
    height / (sideways ? size.width : size.height),
  );
  return scale >= minPropScale ? place(kind, center, { scale, rotation }) : undefined;
}

export function furnishGreatHall(
  doc: LocationDocument,
  hall: Lot,
  front: Front,
  people: boolean,
  place = roomPropPlacement(doc, hall),
  bounds = hall,
): void {
  const inward = front === 'north' ? 1 : -1;
  const entryY = front === 'north' ? hall.y : hall.y + hall.height;
  const at = (across: number, depth: number) => ({
    x: hall.x + across,
    y: entryY + inward * depth,
  });
  const center = hall.width / 2;
  const daisX = hall.x + Math.floor(center) - 1;
  fillLot(
    doc,
    { x: daisX, y: front === 'north' ? hall.y + hall.height - 2 : hall.y, width: 3, height: 2 },
    'stone',
  );
  const entranceInset =
    front === 'north' ? bounds.y - hall.y : hall.y + hall.height - bounds.y - bounds.height;
  const start = entranceInset + 0.48;
  const run = Math.min(hall.height - start - 1.9, bounds.height - 0.9);
  const sections = Math.max(1, Math.ceil(run / 9.5));
  const length = run / sections;
  for (let i = 0; i < sections; i++)
    placeCastleRug(
      place,
      run >= 5 ? 'heraldic-runner' : 'heraldic-rug',
      at(center, start + (i + 0.5) * length),
      Math.min(3.8, bounds.width * 0.45),
      length - 0.14,
      run >= 5 ? 90 : 0,
    );
  const throneRotation = inward > 0 ? 180 : 0;
  [1.2, 0.88, 0.65, 0.5].some((scale) =>
    [hall.height - 0.84, hall.height * 0.65, hall.height / 2].some((depth) =>
      [center, hall.width * 0.27, hall.width * 0.73, hall.width * 0.17, hall.width * 0.83].some(
        (across) => place('gilded-throne', at(across, depth), { scale, rotation: throneRotation }),
      ),
    ),
  );
  for (const side of [-1, 1]) {
    place('brazier', at(center + side * 1.48, 2.26), { scale: 1.07 });
    const across = side < 0 ? 2.12 : hall.width - 2.12;
    const table = place('table', at(across, 2.08), { scale: 1.14 });
    if (table) {
      place('candle', at(across - 0.36, 2.08), {}, table);
      place('jug', at(across + 0.35, 2.08), { scale: 0.87 }, table);
      place('bench', at(across, 2.92), { scale: 0.94 });
    }
    if (people)
      place('guard', at(center + side * 1.53, 1.16), {
        scale: 0.9,
        rotation: inward > 0 ? 180 : 0,
      });
  }
}

export function furnishCastleWing(
  doc: LocationDocument,
  room: Lot,
  use: Wing,
  front: Front,
  place = roomPropPlacement(doc, room),
): void {
  const inward = front === 'north' ? -1 : 1;
  const rear = front === 'north' ? room.y + room.height : room.y;
  const center = room.width / 2;
  const towardDoor = inward < 0 ? 180 : 0;
  const at = (across: number, depth: number) => ({ x: room.x + across, y: rear + inward * depth });
  place('wall-lantern', at(center, room.height - 0.24), { scale: 0.84 });

  switch (use) {
    case 'Castle chambers': {
      place('double-bed', at(1.98, 2.3), {
        scale: 0.98,
        rotation: towardDoor,
        blanketColor: '#67416c',
      });
      placeCastleRug(
        place,
        'oracle-rug',
        at(center, room.height / 2),
        room.width * 0.63,
        room.height * 0.7,
      );
      place('chest', at(1.04, room.height - 0.56), { scale: 0.86 });
      const wide = room.width >= 4;
      const desk = place('desk', at(wide ? room.width - 0.8 : 1.49, wide ? 1.66 : 3.7), {
        scale: 0.77,
        rotation: towardDoor,
      });
      if (desk) place('book', desk, { scale: 0.71 }, desk);
      break;
    }
    case 'Castle armoury': {
      place('sword-display-rack', at(0.82, 1.48), { scale: 0.83, rotation: towardDoor });
      place('shield-display-rack', at(room.width - 0.82, 1.46), {
        scale: 0.83,
        rotation: towardDoor,
      });
      place('plate-armour-stand', at(room.width - 0.72, 2.78), { scale: 0.86 });
      const table = place('table', at(0.83, 2.94), { rotation: 90, scale: 0.87 });
      if (table) place('sword', table, { rotation: 90, scale: 0.83 }, table);
      break;
    }
    case 'Castle council room': {
      const table = place('round-table', at(center, 2.28), { scale: 1.08 });
      if (table) {
        place('scroll', at(center + 0.3, 2.28), {}, table);
        place('inkpot-quill', at(center - 0.29, 2.28), { scale: 0.83 }, table);
        place('chair', at(center, 1.21), { scale: 0.76, rotation: towardDoor });
        place('chair', at(center, 3.35), { scale: 0.76, rotation: 180 - towardDoor });
      }
      place('bookshelf', at(room.width - 0.44, 2.52), { scale: 0.82, rotation: 90 });
      break;
    }
    case 'Castle treasury':
      fillLot(doc, room, 'dark-stone');
      stockStorageRoom(doc, room, place, { theme: 'treasury' });
      break;
  }
}

export function addCityCastle(
  doc: LocationDocument,
  lot: Lot,
  front: Front,
  random: Random,
  people: boolean,
): void {
  const inset = 2;
  const keep = {
    x: lot.x + inset,
    y: lot.y + inset,
    width: lot.width - inset * 2,
    height: lot.height - inset * 2,
  };
  const { x, y, width, height } = keep;
  const north = front === 'north';
  const frontY = north ? y : y + height;
  const rearY = north ? y + height : y;
  const gateX = x + width / 2;
  const battlement = { ...stone, type: 'city', thickness: generatedCityWallThickness } as const;
  const turret = { ...battlement, thickness: 2.55 };
  for (const edge of [x, x + width]) {
    addWall(doc, { x: edge, y }, { x: edge, y: y + 0.95 }, turret);
    addWall(doc, { x: edge, y: y + 0.95 }, { x: edge, y: y + height - 0.95 }, battlement);
    addWall(doc, { x: edge, y: y + height - 0.95 }, { x: edge, y: y + height }, turret);
  }
  addWall(doc, { x, y: rearY }, { x: x + width, y: rearY }, battlement);
  const gateStart = { x: gateX - 1.22, y: frontY };
  const gateEnd = { x: gateX + 1.22, y: frontY };
  addWall(doc, { x, y: frontY }, gateStart, battlement);
  addWall(doc, gateEnd, { x: x + width, y: frontY }, battlement);
  const arch = addWall(doc, gateStart, gateEnd, { ...stone, thickness: 0.36 });
  const open = (wall: Wall, position: number, iron = false) => {
    doc.doors.push({
      id: 'door-' + doc.doors.length,
      wallId: wall.id,
      position,
      ...(iron && { material: 'iron' as const }),
      ...(wall === arch && { double: true, rotation: 90 }),
    });
  };
  open(arch, 0.5, true);
  fillLot(doc, keep, 'flagstone');
  fillLot(
    doc,
    { x: Math.floor(gateX) - 1, y: north ? lot.y : frontY, width: 3, height: inset },
    'stone-track',
  );

  const hallDepth = Math.floor(height / 2);
  const divisionY = frontY + (north ? hallDepth : -hallDepth);
  const wallInset = generatedCityWallThickness / 2 - 0.07;
  const divide = addWall(
    doc,
    { x: x + wallInset, y: divisionY },
    { x: x + width - wallInset, y: divisionY },
    partition,
  );
  const hall = { x, y: Math.min(frontY, divisionY), width, height: hallDepth };
  doc.rooms.push({ ...hall, id: 'room-' + doc.rooms.length, name: 'Castle great hall' });
  const uses: readonly Wing[] =
    pick(random, [4, 5]) === 5
      ? ['Castle chambers', 'Castle armoury', 'Castle council room', 'Castle treasury']
      : wings;
  const rooms: { room: Lot; use: Wing }[] = [];
  let start = x;
  for (const [index, use] of uses.entries()) {
    const end = x + Math.floor(((index + 1) * width) / uses.length);
    const room = {
      x: start,
      y: Math.min(divisionY, rearY),
      width: end - start,
      height: height - hallDepth,
    };
    if (index > 0)
      addWall(
        doc,
        { x: start, y: divisionY },
        { x: start, y: rearY + (north ? -wallInset : wallInset) },
        partition,
      );
    const doorX = index % 2 === 0 ? end - 0.72 : start + 0.72;
    open(
      divide,
      (doorX - divide.start.x) / (divide.end.x - divide.start.x),
      use === 'Castle treasury',
    );
    doc.rooms.push({ ...room, id: 'room-' + doc.rooms.length, name: use });
    rooms.push({ room, use });
    start = end;
  }
  for (const { room, use } of rooms) furnishCastleWing(doc, room, use, front);
  furnishGreatHall(doc, hall, front, people);
}
