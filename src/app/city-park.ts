import { placeForestProp } from './forest-ground';
import { fillLot, Lot, pick, Random } from './generation-layout';
import { LocationDocument } from './location';

export const cityParkSize = { width: 11, height: 9 };

export function addCityPark(
  doc: LocationDocument,
  { x, y, width, height }: Lot,
  front: 'north' | 'south',
  random: Random,
): void {
  const centerX = x + width / 2;
  const centerY = y + height / 2;
  const path = 'worn-stone-track' as const;
  fillLot(doc, { x, y, width, height }, 'grass');
  for (const row of [y + 1, y + height - 2])
    fillLot(doc, { x: x + 2, y: row, width: width - 4, height: 1 }, path);
  for (const column of [x + 2, x + width - 3])
    fillLot(doc, { x: column, y: y + 1, width: 1, height: height - 2 }, path);
  const entranceY = front === 'north' ? y : y + height - 1;
  fillLot(doc, { x: Math.floor(centerX), y: entranceY, width: 1, height: 1 }, path);

  placeForestProp(
    doc,
    pick(random, ['white-blossom-tree', 'pink-blossom-tree'] as const),
    { x: centerX, y: centerY },
    0,
    1.16,
  );
  for (const side of [-1, 1]) {
    const lawnX = centerX + side * (width / 2 - 1);
    for (const row of [y + 2.25, y + height - 2.25])
      placeForestProp(
        doc,
        pick(random, ['green-canopy', 'dense-green-canopy', 'yellow-green-canopy'] as const),
        { x: lawnX, y: row + 0.4 * (random() - 0.5) },
        0,
        0.99,
      );
    placeForestProp(doc, 'bench', { x: centerX + side * 2.04, y: centerY }, 90, 0.94);
    placeForestProp(
      doc,
      'round-flower-planter',
      { x: centerX + side * 1.23, y: entranceY + 0.5 },
      0,
      0.8,
    );
  }
  for (const row of [y + 2.68, y + height - 2.68]) {
    placeForestProp(doc, 'stone-bordered-flower-bed', { x: centerX, y: row });
    for (const side of [-1, 1])
      placeForestProp(doc, pick(random, ['wildflowers', 'poppies', 'lavender'] as const), {
        x: centerX + side * 1.49,
        y: row + side * 0.19,
      });
  }
}
