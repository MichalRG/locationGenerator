import { roomPropPlacement } from './cottage-furnishings';
import { addBuilding, addWall, fillLot, Lot, pick, Random } from './generation-layout';
import {
  anvilKinds,
  armourStandKinds,
  waterBucketKinds,
  weaponRackKinds,
} from './imported-prop-catalog';
import { LocationDocument } from './location';
import { wallPropOnWall } from './placement';
import { stockStorageRoom } from './storage-furnishings';

const floorGrindstones = [
  'hand-crank-grindstone',
  'treadle-grindstone',
  'wet-grindstone',
  'cross-braced-grindstone',
] as const;

function furnishSmithShop(
  doc: LocationDocument,
  shop: Lot,
  front: 'north' | 'south',
  shopOnWest: boolean,
  random: Random,
): void {
  const place = roomPropPlacement(doc, shop);
  const across = shopOnWest ? 1 : -1;
  const inward = front === 'north' ? 1 : -1;
  const outsideX = shopOnWest ? shop.x : shop.x + shop.width;
  const entranceY = front === 'north' ? shop.y : shop.y + shop.height;
  const at = (inset: number, depth: number) => ({
    x: outsideX + across * inset,
    y: entranceY + inward * depth,
  });
  const behind = (inset: number, depth: number) => at(inset, shop.height - depth);

  const counter = place('bar-counter', at(1.02, 1.48), {
    scale: 0.77,
    rotation: shopOnWest ? 90 : 270,
  });
  if (counter) {
    place('book', at(1.02, 1.16), { scale: 0.78 }, counter);
    place('candle', at(1.02, 2.05), { scale: 0.81 }, counter);
    place('stool', at(1.68, 1.27), { scale: 0.83 });
  }
  const display = place('table', at(2.46, 2.03), { rotation: 90 });
  if (display) {
    place('sword', at(2.24, 2.03), { rotation: 90 }, display);
    place(
      pick(random, ['axe', 'mace', 'dagger'] as const),
      at(2.68, 2.03),
      { rotation: 270 },
      display,
    );
  }
  place(
    pick(
      random,
      armourStandKinds.filter((kind) => kind !== 'empty-armour-stand'),
    ),
    at(2.46, 0.68),
    { scale: 0.76, rotation: inward > 0 ? 0 : 180 },
  );
  place(pick(random, floorGrindstones), at(0.9, 2.91), { scale: 0.69 });
  place(pick(random, weaponRackKinds), behind(2.46, 0.72), {
    scale: 0.78,
    rotation: inward > 0 ? 180 : 0,
  });

  const bench = place('table', behind(0.9, 0.88), { rotation: 90 });
  if (bench) {
    place('bench-whetstone', behind(0.9, 1.24), { rotation: 90 }, bench);
    place('hammer', behind(0.9, 0.54), { rotation: 90 }, bench);
  }
  place('stool', behind(1.73, 1.14), { scale: 0.85 });
}

function furnishSmithQuarters(
  doc: LocationDocument,
  bedroom: Lot,
  storage: Lot,
  front: 'north' | 'south',
  shopOnWest: boolean,
  random: Random,
): void {
  const entranceY = front === 'north' ? bedroom.y : bedroom.y + bedroom.height;
  const inward = front === 'north' ? 1 : -1;
  const across = shopOnWest ? -1 : 1;
  const edge = shopOnWest ? bedroom.x + bedroom.width : bedroom.x;
  const bedX = edge + across * 0.81;
  const placeBed = roomPropPlacement(doc, bedroom);
  placeBed(
    'bed',
    { x: bedX, y: entranceY + inward * 1.1 },
    {
      rotation: inward > 0 ? 0 : 180,
      blanketColor: pick(random, ['#6b453a', '#415e64', '#666341'] as const),
    },
  );
  placeBed('stool', { x: edge + across * 1.64, y: entranceY + inward * 0.68 });
  placeBed('chest', { x: bedX, y: entranceY + inward * 2.47 });

  stockStorageRoom(doc, storage, roomPropPlacement(doc, storage), { theme: 'forge' });
}

export function addCityForge(
  doc: LocationDocument,
  lot: Lot,
  front: 'north' | 'south',
  random: Random,
): void {
  const facesNorth = front === 'north';
  const bayDepth = 3;
  const house = addBuilding(
    doc,
    {
      ...lot,
      y: facesNorth ? lot.y : lot.y + bayDepth,
      height: lot.height - bayDepth,
    },
    { front, material: 'brick', floor: 'wood' },
  );
  const [northWall, eastWall, southWall, westWall] = doc.walls.slice(-4);
  const rearWall = facesNorth ? southWall : northWall;
  const entryY = facesNorth ? house.y : house.y + house.height;
  const rearY = rearWall.start.y;
  const outside = facesNorth ? 1 : -1;
  const shopOnWest = random() < 0.5;
  const privateWidth = 3;
  const shopWidth = house.width - privateWidth;
  const partitionX = house.x + (shopOnWest ? shopWidth : privateWidth);
  const privateX = shopOnWest ? partitionX : house.x;
  const bedroomDepth = Math.ceil(house.height / 2);
  const bedroomEndY = entryY + outside * bedroomDepth;
  const bedroom = {
    x: privateX,
    y: Math.min(entryY, bedroomEndY),
    width: privateWidth,
    height: bedroomDepth,
  };
  const storage = {
    x: privateX,
    y: Math.min(bedroomEndY, rearY),
    width: privateWidth,
    height: house.height - bedroomDepth,
  };
  const partition = addWall(
    doc,
    { x: partitionX, y: house.y },
    { x: partitionX, y: house.y + house.height },
    { material: 'wood' },
  );
  addWall(
    doc,
    { x: privateX, y: bedroomEndY },
    { x: privateX + privateWidth, y: bedroomEndY },
    { material: 'wood' },
  );
  for (const y of [bedroomEndY - outside * 0.68, bedroomEndY + outside * 0.67])
    doc.doors.push({
      id: 'door-' + doc.doors.length,
      wallId: partition.id,
      position: (y - house.y) / house.height,
    });
  const window = doc.windows!.at(-1)!;
  window.wallId = (shopOnWest ? eastWall : westWall).id;
  window.position = (entryY + outside * 0.86 - house.y) / house.height;
  doc.windows!.push({
    id: 'window-' + doc.windows!.length,
    wallId: (shopOnWest ? westWall : eastWall).id,
    position: (entryY + outside * 1.52 - house.y) / house.height,
  });
  const doorX = house.x + Math.floor(house.width / 2) + 0.5;
  doc.doors.push({
    id: 'door-' + doc.doors.length,
    wallId: rearWall.id,
    position: (doorX - house.x) / house.width,
  });
  const shop = Object.assign(house, {
    x: shopOnWest ? house.x : partitionX,
    width: shopWidth,
    name: 'Blacksmith workshop',
  });
  doc.rooms.push({ ...bedroom, id: 'room-' + doc.rooms.length, name: 'Blacksmith bedroom' });
  doc.rooms.push({ ...storage, id: 'room-' + doc.rooms.length, name: 'Blacksmith storeroom' });
  fillLot(doc, storage, 'flagstone');

  const forge = {
    x: shop.x,
    y: facesNorth ? rearY : rearY - bayDepth,
    width: shop.width,
    height: bayDepth,
  };
  fillLot(doc, forge, 'flagstone');

  const hearthX = forge.x + (shopOnWest ? 1.05 : forge.width - 1.05);
  const hearth = wallPropOnWall(
    doc,
    {
      id: 'prop-' + doc.props.length,
      kind: 'masonry-fireplace',
      x: hearthX,
      y: rearY + outside * 0.32,
      rotation: 0,
    },
    false,
    true,
    (candidate) => candidate.mount?.wallId === rearWall.id,
  );
  if (hearth) doc.props.push(hearth);

  const placeInForge = roomPropPlacement(doc, forge);
  placeInForge(
    pick(random, anvilKinds),
    { x: hearthX, y: rearY + outside * 2.25 },
    { scale: 0.83, rotation: facesNorth ? 0 : 180 },
  );
  placeInForge(pick(random, waterBucketKinds), {
    x: hearthX + (shopOnWest ? 1.02 : -1.02),
    y: rearY + outside * 2.45,
  });
  placeInForge('firewood-pile', {
    x: hearthX + (shopOnWest ? 1.27 : -1.27),
    y: rearY + outside * 0.57,
  });

  furnishSmithShop(doc, shop, front, shopOnWest, random);
  furnishSmithQuarters(doc, bedroom, storage, front, shopOnWest, random);
}
