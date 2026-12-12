import { roomPropPlacement } from './cottage-furnishings';
import { addBuilding, fillLot, Lot, pick, Random } from './generation-layout';
import { chapelAltarKinds, seaAltarKinds } from './imported-prop-catalog';
import { lightSettings } from './lighting';
import { LocationDocument, rectangularPropSize } from './location';

export function addCityChapel(
  doc: LocationDocument,
  lot: Lot,
  front: 'north' | 'south',
  random: Random,
  sea: boolean,
): void {
  const { x, y, width, height } = lot;
  const room = addBuilding(doc, lot, {
    front,
    material: sea ? 'wood' : 'stone',
    floor: 'flagstone',
    doubleDoor: true,
  });
  room.name = sea ? 'Sea chapel' : 'Chapel';
  const windows = (doc.windows ??= []);
  for (const wall of [doc.walls.at(-3)!, doc.walls.at(-1)!]) {
    for (const position of [0.27, 0.63])
      windows.push({ id: 'window-' + windows.length, wallId: wall.id, position });
  }

  const place = roomPropPlacement(doc, lot);
  const center = width / 2;
  const fromNorth = front === 'north';
  const inward = fromNorth ? 1 : -1;
  const entrance = fromNorth ? y : y + height;
  const at = (across: number, depth: number) => ({
    x: x + across,
    y: entrance + inward * depth,
  });

  const altar = pick(random, sea ? seaAltarKinds : chapelAltarKinds);
  const size = rectangularPropSize(altar)!;
  const chancelDepth = Math.ceil(size.height + 0.56);
  fillLot(
    doc,
    {
      x: x + 1,
      y: fromNorth ? y + height - chancelDepth : y,
      width: width - 2,
      height: chancelDepth,
    },
    sea ? 'wood' : 'stone',
  );
  const shrine = place(altar, at(center, height - size.height / 2 - 0.31), {
    rotation: fromNorth ? 180 : 0,
  });
  if (shrine)
    shrine.light = {
      ...lightSettings({ kind: 'candle' }),
      radius: 105,
      intensity: 0.53,
      color: '#ffc16e',
    };

  const naveDepth = height - chancelDepth;
  place('carpet', at(center, 0.45 + naveDepth / 2), {
    scale: Math.min(1.37, (naveDepth - 0.25) / rectangularPropSize('carpet')!.height),
    textileColor: sea ? '#3d6171' : '#783d44',
  });
  for (const side of [-1, 1]) {
    const pewX = center + side * (width >= 7 ? 1.84 : 1.46);
    for (let depth = 1.2; depth < naveDepth - 0.28; depth += 0.9)
      place('bench', at(pewX, depth), { scale: width >= 7 ? 1.16 : 1 });
    place(
      sea ? 'wall-lantern' : 'double-candle-sconce',
      at(center + side * (size.width / 2 + 0.62), height - 0.19),
      { scale: 0.84 },
    );
  }
}
