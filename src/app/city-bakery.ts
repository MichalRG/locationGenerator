import { roomPropPlacement } from './cottage-furnishings';
import { addBuilding, addWall, fillLot, Lot, pick, Random } from './generation-layout';
import { LocationDocument } from './location';

export function addCityBakery(
  doc: LocationDocument,
  lot: Lot,
  front: 'north' | 'south',
  random: Random,
): void {
  const { x, y, width, height } = lot;
  const facesNorth = front === 'north';
  const inward = facesNorth ? 1 : -1;
  const entryY = facesNorth ? y : y + height;
  const rearY = facesNorth ? y + height : y;
  const kitchenDepth = height >= 5 ? 3 : 2;
  const shopDepth = height - kitchenDepth;
  const divisionY = entryY + inward * shopDepth;
  const bakery = addBuilding(doc, lot, { front, material: 'brick', floor: 'wood' });
  bakery.name = 'Bakery';
  bakery.y = Math.min(entryY, divisionY);
  bakery.height = shopDepth;
  const [, eastWall, , westWall] = doc.walls.slice(-4);
  const window = doc.windows!.at(-1)!;
  window.wallId = westWall.id;
  window.position = (divisionY + inward * 0.62 - y) / height;
  doc.windows!.push({
    id: 'window-' + doc.windows!.length,
    wallId: eastWall.id,
    position: (entryY + inward * (shopDepth / 2) - y) / height,
  });

  const wall = addWall(
    doc,
    { x, y: divisionY },
    { x: x + width, y: divisionY },
    { material: 'brick' },
  );
  doc.doors.push({
    id: 'door-' + doc.doors.length,
    wallId: wall.id,
    position: (Math.floor(width / 2) + 0.5) / width,
  });
  const kitchen = { x, y: Math.min(divisionY, rearY), width, height: kitchenDepth };
  doc.rooms.push({ ...kitchen, id: 'room-' + doc.rooms.length, name: 'Bakehouse' });
  fillLot(doc, kitchen, 'flagstone');

  const placeInShop = roomPropPlacement(doc, bakery);
  const counterScale = width >= 6 ? 0.94 : 0.71;
  const counterY = entryY + inward * (shopDepth / 2 + 0.24);
  const counter = placeInShop(
    'bar-counter',
    { x: x + 1.26 * counterScale + 0.18, y: counterY },
    { scale: counterScale, rotation: facesNorth ? 180 : 0 },
  );
  if (counter) {
    const stock = [
      pick(random, ['rustic-boule', 'seeded-loaf', 'baguette'] as const),
      pick(random, ['bread-roll-board', 'bread-roll-plate'] as const),
      pick(random, ['sliced-boule-board', 'sliced-pan-loaf'] as const),
    ];
    for (const [index, kind] of stock.entries()) {
      placeInShop(
        kind,
        { x: counter.x + (index - 1) * 0.84 * counterScale, y: counterY },
        { scale: 0.92 * counterScale },
        counter,
      );
    }
  }
  const display = placeInShop(
    'table',
    { x: x + width - 0.66, y: entryY + inward * (shopDepth / 2) },
    { rotation: 90, scale: 0.79 },
  );
  if (display) {
    placeInShop(
      pick(random, [
        'rustic-roll-basket',
        'golden-roll-basket',
        'handled-roll-basket',
        'bread-roll-crate',
      ] as const),
      { x: display.x, y: display.y + inward * 0.08 },
      { scale: 0.75 },
      display,
    );
    placeInShop('candle', { x: display.x, y: display.y - inward * 0.44 }, { scale: 0.78 }, display);
  }
  if (shopDepth >= 3) {
    placeInShop('bench', { x: x + width - 1.18, y: entryY + inward * 0.42 }, { scale: 0.85 });
    placeInShop('baguette-crate', { x: x + 0.64, y: divisionY - inward * 0.48 }, { scale: 0.78 });
  }

  const placeInKitchen = roomPropPlacement(doc, kitchen);
  placeInKitchen(
    'bread-oven',
    { x: x + 1.02, y: rearY - inward * 0.32 },
    { scale: kitchenDepth === 2 ? 0.76 : 0.93 },
  );
  placeInKitchen(
    'flour-sack-stack',
    { x: x + 0.61, y: divisionY + inward * 0.52 },
    { scale: 0.81 },
  );
  placeInKitchen(
    pick(random, ['tied-flour-sack', 'open-flour-sack', 'spilled-flour-sack'] as const),
    { x: x + 1.48, y: divisionY + inward * 0.51 },
    { scale: 0.78 },
  );
  const prep = placeInKitchen(
    'table',
    { x: x + width - 0.68, y: divisionY + inward * (kitchenDepth / 2) },
    { rotation: 90, scale: 0.8 },
  );
  if (prep) {
    placeInKitchen(
      'bread-roll-tray',
      { x: prep.x, y: prep.y - inward * 0.24 },
      { scale: 0.88 },
      prep,
    );
    placeInKitchen(
      'wooden-flour-tub',
      { x: prep.x, y: prep.y + inward * 0.35 },
      { scale: 0.55 },
      prep,
    );
  }
  if (width >= 5) {
    const cupboard = placeInKitchen(
      'cupboard',
      { x: x + 2.64, y: rearY - inward * 0.47 },
      { rotation: facesNorth ? 180 : 0 },
    );
    if (cupboard) placeInKitchen('bread-roll-crate', cupboard, { scale: 0.86 }, cupboard);
  }
  if (width >= 6) {
    placeInKitchen(
      'flour-sack-crate',
      { x: x + width - 1.64, y: rearY - inward * 0.56 },
      { scale: 0.82 },
    );
    placeInKitchen(
      'flour-sack-bundle',
      { x: x + width - 1.64, y: divisionY + inward * 0.58 },
      { scale: 0.77 },
    );
  } else if (kitchenDepth === 3) {
    placeInKitchen(
      'flour-sack-crate',
      { x: x + 0.61, y: divisionY + inward * 1.27 },
      { scale: 0.64 },
    );
  }
}
