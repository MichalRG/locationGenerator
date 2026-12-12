import { addCottageHearth, roomPropPlacement } from './cottage-furnishings';
import { furnishCityDining, furnishCityHome } from './city-furnishings';
import { dryGround } from './forest-ground';
import { addWall, Lot, pick, Random, seededRandom } from './generation-layout';
import { furnitureSizes, LocationDocument, Point, Room } from './location';
import { stockStorageRoom } from './storage-furnishings';

type Front = 'north' | 'south';
const roomUses = ['House study', 'House storeroom'] as const;
type RoomUse = (typeof roomUses)[number];

export interface CityHome {
  room: Room;
  front: Front;
  bedroom?: Room;
  annex?: Room & { name: RoomUse };
}

export function divideCityHome(
  doc: LocationDocument,
  room: Room,
  front: Front,
  count: 2 | 3,
  random: Random,
): CityHome {
  const { x, y, width, height } = room;
  const facesNorth = front === 'north';
  const rearDepth = height >= 5 ? 3 : 2;
  const rearY = facesNorth ? y + height : y;
  const partitionY = facesNorth ? rearY - rearDepth : rearY + rearDepth;
  const privateY = Math.min(rearY, partitionY);
  const bedroomWidth = count === 3 ? Math.floor(width / 2) : width;
  room.y = facesNorth ? y : partitionY;
  room.height = height - rearDepth;
  const partition = addWall(
    doc,
    { x, y: partitionY },
    { x: x + width, y: partitionY },
    {
      material: 'wood',
    },
  );
  const connect = (offset: number) => {
    doc.doors.push({
      id: 'door-' + doc.doors.length,
      wallId: partition.id,
      position: offset / width,
    });
  };
  connect(count === 3 ? bedroomWidth - 0.56 : Math.floor(width / 2) + 0.5);
  const bedroom = {
    x,
    y: privateY,
    width: bedroomWidth,
    height: rearDepth,
    id: 'room-' + doc.rooms.length,
    name: 'House bedroom',
  };
  doc.rooms.push(bedroom);
  const window = doc.windows!.at(-1)!;
  window.position = bedroomWidth / (2 * width);
  if (count === 2) return { room, front, bedroom };

  const split = x + bedroomWidth;
  addWall(
    doc,
    { x: split, y: privateY },
    { x: split, y: privateY + rearDepth },
    {
      material: 'wood',
    },
  );
  connect(bedroomWidth + 0.56);
  const annex = {
    x: split,
    y: privateY,
    width: width - bedroomWidth,
    height: rearDepth,
    id: 'room-' + doc.rooms.length,
    name: pick(random, roomUses),
  };
  doc.rooms.push(annex);
  doc.windows!.push({
    ...window,
    id: 'window-' + doc.windows!.length,
    position: (bedroomWidth + annex.width / 2) / width,
  });
  return { room, front, bedroom, annex };
}

function alongRear(room: Lot, front: Front, offset: number, inset: number) {
  return {
    x: room.x + offset,
    y: front === 'north' ? room.y + room.height - inset : room.y + inset,
  };
}

function furnishStudyOrStorage(doc: LocationDocument, room: Lot, front: Front, use: RoomUse): void {
  const place = roomPropPlacement(doc, room);
  const facing = front === 'north' ? 180 : 0;
  const point = (offset: number, inset: number) =>
    alongRear(room, front, room.width - offset, inset);
  if (use === 'House study') {
    const desk = place('desk', point(0.72, 0.45), { scale: 0.78, rotation: facing });
    if (desk) {
      for (const offset of [0.51, 0.93]) place('book', point(offset, 0.45), { scale: 0.67 }, desk);
    }
    place('chair', point(0.79, 1.03), { scale: 0.7, rotation: 180 - facing });
    place('bookshelf', point(0.3, room.height - 0.6), { rotation: 90, scale: 0.65 });
  } else {
    stockStorageRoom(doc, room, place);
  }
}

function furnishBedroom(
  doc: LocationDocument,
  room: Lot,
  front: Front,
  use: RoomUse | undefined,
  random: Random,
): void {
  const place = roomPropPlacement(doc, room);
  const facing = front === 'north' ? 180 : 0;
  const narrow = room.width === 2;
  // In a 2 × 2 bedroom, the bed's shorter side leaves a clear strip across the doorway.
  const sideways = narrow && room.height === 2;
  const scale = sideways ? 0.66 : narrow ? 0.82 : 0.92;
  const { width, height } = furnitureSizes['double-bed'];
  const bedAcross = 0.14 + ((sideways ? height : width) * scale) / 2;
  const bedDepth = 0.13 + ((sideways ? width : height) * scale) / 2;
  place('double-bed', alongRear(room, front, bedAcross, bedDepth), {
    scale,
    rotation: sideways ? 270 : facing,
    blanketColor: pick(random, ['#537571', '#805451', '#556984', '#77794d'] as const),
  });
  const chestAlongWall = use ? 1.86 : room.width - 0.59;
  const chestAcross = narrow ? (sideways ? 1.63 : 0.56) : chestAlongWall;
  const chestDepth = narrow && !sideways ? room.height - 0.43 : 0.46;
  place('chest', alongRear(room, front, chestAcross, chestDepth), {
    scale: sideways ? 0.59 : use ? 0.64 : 0.77,
    rotation: facing,
  });
  if (use === 'House storeroom') {
    place('crate', alongRear(room, front, room.width - 0.56, 0.51), { scale: 0.86 });
    place('barrel', alongRear(room, front, room.width - 1.49, 0.49), { scale: 0.81 });
    place('flour-sack', alongRear(room, front, room.width - 0.54, 1.19), { scale: 0.76 });
  } else if (use) furnishStudyOrStorage(doc, room, front, use);
  else if (room.width >= 3)
    place('wardrobe', alongRear(room, front, room.width - 0.44, 1.31), {
      scale: 0.82,
      rotation: 90,
    });
}

export function furnishCityHouse(doc: LocationDocument, home: CityHome, random: Random): void {
  const { room, front, bedroom, annex } = home;
  if (!bedroom) {
    furnishCityHome(doc, room, front, random);
    return;
  }

  const features = seededRandom((doc.seed ?? '') + '/city-house-features/' + room.x + '/' + room.y);
  const dryExterior = (point: Point, radius: number) => dryGround(doc, point, radius);
  const hearth =
    features() < 0.5 &&
    (addCottageHearth(doc, room, features, dryExterior) ||
      addCottageHearth(doc, room, features, () => true, 0.62));
  const bedroomUse = !annex && !hearth ? pick(features, roomUses) : undefined;
  const placeLiving = roomPropPlacement(doc, room);
  const sideTables = [0.62, room.width - 0.62].map((x) =>
    alongRear(room, front, x, room.height / 2),
  );
  const dining = furnishCityDining(doc, room, front, 1, random, placeLiving, sideTables);
  if (dining) {
    placeLiving(
      'jug',
      { x: dining.x - 0.29 * (dining.scale ?? 1), y: dining.y },
      { scale: 0.65 * (dining.scale ?? 1) },
      dining,
    );
  }
  if (random() < 0.2)
    placeLiving('carpet', alongRear(room, front, room.width / 2, room.height / 2), {
      scale: room.height === 2 ? 0.56 : 0.8,
      textileColor: pick(random, ['#974d52', '#506b65', '#67546e'] as const),
    });
  furnishBedroom(doc, bedroom, front, bedroomUse, random);
  if (annex) furnishStudyOrStorage(doc, annex, front, annex.name);
}
