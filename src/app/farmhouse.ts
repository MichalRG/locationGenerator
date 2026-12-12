import { addCottageHearth, roomPropPlacement } from './cottage-furnishings';
import { dryGround } from './forest-ground';
import { addBuilding, addWall, integer, Lot, lotCenter, pick, Random } from './generation-layout';
import { furnitureSizes, LocationDocument, PropKind } from './location';
import { stockStorageRoom } from './storage-furnishings';

const blankets = ['#7d433e', '#4b6579', '#69734c', '#86734b', '#745975', '#42716b'] as const;
type Front = 'north' | 'south';

function fromRear(room: Lot, front: Front, depth: number): number {
  return front === 'south' ? room.y + depth : room.y + room.height - depth;
}

function addFarmDining(
  doc: LocationDocument,
  room: Lot,
  place: ReturnType<typeof roomPropPlacement>,
  random: Random,
): void {
  if (Math.min(room.width, room.height) < 3) return;
  const compact = Math.min(room.width, room.height) < 4;
  const seatCount = integer(random, 2, compact ? 3 : 6);
  const seatScale = compact ? 0.72 : 0.89;
  const scale = compact ? 0.76 : 1.12;
  const center = lotCenter(room);
  const positions = [
    center,
    { x: room.x + room.width * 0.69, y: center.y },
    { x: room.x + room.width * 0.3, y: center.y },
    { x: center.x, y: room.y + room.height * 0.64 },
    { x: center.x, y: room.y + room.height * 0.36 },
  ];
  const start = doc.props.length;
  const inset = (furnitureSizes.stool.width * seatScale) / 2 + 0.065;
  const across = (furnitureSizes.table.width * scale) / 2 + inset;
  const depth = (furnitureSizes.table.height * scale) / 2 + inset;
  const slide = 0.38 * scale;
  const seats = [
    { x: -slide, y: -depth },
    { x: slide, y: depth },
    { x: -across, y: 0 },
    { x: across, y: 0 },
    { x: slide, y: -depth },
    { x: -slide, y: depth },
  ];
  const firstSeat = integer(random, 0, seats.length - 1);
  for (let target = seatCount; target >= 2; target--) {
    for (const point of positions) {
      const table = place('table', point, { scale });
      if (!table) continue;
      let seated = 0;
      for (let i = 0; i < seats.length && seated < target; i++) {
        const seat = seats[(i + firstSeat) % seats.length];
        if (place('stool', { x: point.x + seat.x, y: point.y + seat.y }, { scale: seatScale }))
          seated++;
      }
      if (seated === target) {
        place(
          'candle',
          { x: point.x + 0.34 * scale, y: point.y - 0.19 * scale },
          { scale: 0.76 },
          table,
        );
        const food = pick(random, ['bread-loaf', 'plate', 'cheese-wheel', 'jug'] as const);
        place(food, { x: point.x - 0.3 * scale, y: point.y + 0.06 }, { scale: 0.78 }, table);
        return;
      }
      doc.props.length = start;
    }
  }
}

function addFarmBed(
  room: Lot,
  front: Front,
  place: ReturnType<typeof roomPropPlacement>,
  random: Random,
): void {
  const scale = Math.min(room.width, room.height) < 3 ? 0.65 : 0.99;
  const blanketColor = pick(random, blankets);
  const kinds = random() < 0.75 ? (['double-bed', 'bed'] as const) : (['bed'] as const);
  for (const kind of kinds) {
    const size = furnitureSizes[kind];
    const point = {
      x: room.x + 0.2 + (size.width * scale) / 2,
      y: fromRear(room, front, 0.2 + (size.height * scale) / 2),
    };
    if (place(kind, point, { scale, blanketColor, rotation: front === 'south' ? 0 : 180 })) return;
  }
}

export function buildFarmhouse(
  doc: LocationDocument,
  area: Lot,
  front: Front,
  random: Random,
): Lot {
  const separateRooms = area.width >= 7 && area.height >= 7 && random() < 0.79;
  const thirdRoom = separateRooms && area.width >= 9 && random() < 0.53;
  const width = Math.min(area.width, separateRooms ? (thirdRoom ? 10 : 8) : 7);
  const height = Math.min(area.height, separateRooms ? 7 : 5);
  const lot = {
    x: area.x + Math.floor((area.width - width) / 2),
    y: front === 'south' ? area.y + area.height - height : area.y,
    width,
    height,
  };
  const walls = { material: 'wood' as const };
  const main = addBuilding(doc, lot, { ...walls, floor: 'wood', front });
  const facing = front === 'south' ? 0 : 180;
  main.name = 'Farmhouse';
  if (separateRooms) {
    const rear = fromRear(lot, front, 0);
    const dividerY = fromRear(lot, front, 3);
    const divider = addWall(
      doc,
      { x: lot.x, y: dividerY },
      { x: lot.x + width, y: dividerY },
      walls,
    );
    const bedroomWidth = thirdRoom ? Math.ceil(width * 0.55) : width;
    if (thirdRoom) {
      const x = lot.x + bedroomWidth;
      addWall(doc, { x, y: rear }, { x, y: dividerY }, walls);
    }
    const rooms = [
      { x: lot.x, width: bedroomWidth, name: 'Bedroom' },
      ...(thirdRoom
        ? [{ x: lot.x + bedroomWidth, width: width - bedroomWidth, name: 'Pantry' }]
        : []),
    ];
    if (front === 'south') main.y = dividerY;
    main.height = height - 3;
    const windows = doc.windows!;
    const rearWindow = windows[windows.length - 1];
    for (const [index, space] of rooms.entries()) {
      const position = (space.x - lot.x + space.width / 2) / width;
      doc.doors.push({ id: 'door-' + doc.doors.length, wallId: divider.id, position });
      if (index === 0) rearWindow.position = position;
      else windows.push({ ...rearWindow, id: 'window-' + windows.length, position });
      const room = {
        ...space,
        y: Math.min(rear, dividerY),
        height: 3,
        id: 'room-' + doc.rooms.length,
      };
      doc.rooms.push(room);
      const place = roomPropPlacement(doc, room);
      const at = (across: number, depth: number) => ({
        x: room.x + across,
        y: fromRear(room, front, depth),
      });
      if (index === 0) {
        addFarmBed(room, front, place, random);
        place('wardrobe', at(room.width - 0.84, 0.48), { rotation: facing });
        place('chest', at(0.72, 2.43), { scale: 0.86 });
      } else {
        stockStorageRoom(doc, room, place, { theme: 'food' });
      }
    }
  }

  const place = roomPropPlacement(doc, main);
  if (!separateRooms) addFarmBed(main, front, place, random);
  addFarmDining(doc, main, place, random);
  if (width >= 5 && height >= 4 && random() < 0.62) {
    addCottageHearth(doc, main, random, (point, radius) => dryGround(doc, point, radius));
  } else if (width >= 5) {
    const spots = [
      { x: main.x + main.width - 0.94, y: fromRear(main, front, 0.44) },
      { x: main.x + 0.94, y: fromRear(main, front, 0.44) },
      { x: main.x + main.width - 0.36, y: fromRear(main, front, main.height / 2) },
    ];
    spots.some((point) => place('bread-oven', point, { scale: 0.82 }));
  }
  if (width >= 4) {
    place(
      'cupboard',
      { x: main.x + main.width - 0.75, y: fromRear(main, front, 0.5) },
      { scale: 0.9, rotation: facing },
    );
    const equipment: PropKind = pick(random, [
      'water-bucket',
      'washbasin',
      'cradle',
      'basket-vegetables',
    ] as const);
    place(
      equipment,
      { x: main.x + 0.75, y: fromRear(main, front, main.height - 0.73) },
      { scale: 0.83 },
    );
    place('carpet', lotCenter(main), { scale: 0.88, rotation: 90, textileColor: '#865b47' });
  }
  return lot;
}
