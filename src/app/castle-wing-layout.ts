import { integer, Lot, pick, Random } from './generation-layout';
import { Room } from './location';

export type RoomUse =
  | 'Watchtower'
  | 'Royal garden'
  | 'Stable barn'
  | 'Stable yard'
  | 'Royal court'
  | 'Royal gallery'
  | 'Royal vestibule'
  | 'Royal sitting room'
  | 'Service passage'
  | 'State gallery'
  | 'Drill yard'
  | 'War room'
  | 'Administration'
  | 'Bathhouse'
  | 'Noble chamber'
  | 'Workshop'
  | 'Falconry'
  | 'Alchemist’s chamber'
  | 'Observatory'
  | 'Torture chamber'
  | 'Prison'
  | 'Prison entrance'
  | 'Prison cell'
  | 'Great hall'
  | 'Audience hall'
  | 'Royal chamber'
  | 'Gatehouse'
  | 'Guardroom'
  | 'Barracks'
  | 'Armoury'
  | 'Kitchen'
  | 'Pantry'
  | 'Council chamber'
  | 'Treasury'
  | 'Chapel'
  | 'Library'
  | 'Guest chamber'
  | 'Servants’ quarters'
  | 'Storeroom'
  | 'Courtyard'
  | 'Gallery';

export interface Space extends Room {
  name: RoomUse;
  index: number;
}

export interface CastlePlan {
  add(name: RoomUse, left: number, top: number, right: number, bottom: number): Space;
  connect(a: Space, b: Space, wide?: boolean): void;
  open(a: Space, b: Space): void;
}

export function layOutStableYard(
  yard: Lot,
  west: boolean,
  garden: boolean,
  plan: CastlePlan,
): Space[] {
  const { x, y, width, height } = yard;
  const rampartClearance = width >= 9 ? 3 : 2;
  const barnWidth = Math.min(7, width - rampartClearance);
  const barnX = west ? x + rampartClearance : x + width - rampartClearance - barnWidth;
  const barnY = y + 1;
  const barnBottom = barnY + Math.min(4, height - 2);
  const barnRight = barnX + barnWidth;
  const barn = plan.add('Stable barn', barnX, barnY, barnRight, barnBottom);
  const approach = plan.add('Stable yard', barnX, y, barnRight, barnY);
  plan.connect(barn, approach, true);

  const plots: Lot[] = [
    { x, y, width: barnX - x, height },
    { x: barnRight, y, width: x + width - barnRight, height },
    { x: barnX, y: barnBottom, width: barnWidth, height: y + height - barnBottom },
  ].filter((plot) => plot.width > 0 && plot.height > 0);
  const gardenPlot = garden
    ? plots.reduce((largest, plot) =>
        plot.width * plot.height > largest.width * largest.height ? plot : largest,
      )
    : undefined;
  return [
    approach,
    ...plots.map((plot) =>
      plan.add(
        plot === gardenPlot ? 'Royal garden' : 'Stable yard',
        plot.x,
        plot.y,
        plot.x + plot.width,
        plot.y + plot.height,
      ),
    ),
  ];
}

export function variedRanges(
  start: number,
  length: number,
  count: number,
  min: number,
  random: Random,
): [number, number][] {
  const ranges: [number, number][] = [];
  for (let remaining = count; remaining > 1; remaining--) {
    const average = length / remaining;
    const low = Math.max(min, Math.floor(average * 0.68));
    const high = Math.min(length - min * (remaining - 1), Math.ceil(average * 1.34));
    const span = integer(random, Math.min(low, high), high);
    ranges.push([start, start + span]);
    start += span;
    length -= span;
  }
  ranges.push([start, start + length]);
  return ranges;
}

export function layOutRoyalWing(
  wing: Lot,
  entrance: Space,
  plan: CastlePlan,
  random: Random,
  keep: Lot,
): Space {
  const { x, y, width, height } = wing;
  const right = x + width;
  const bottom = y + height;
  const courtWidth = Math.max(3, Math.min(5, Math.floor(width * 0.27)));
  const aisle = width >= 17 ? 2 : 1;
  const bankWidth = width - courtWidth - aisle * 2;
  const touchesWest = x === keep.x;
  const touchesEast = right === keep.x + keep.width;
  const royalWest = touchesWest === touchesEast ? random() < 0.5 : touchesEast;
  const westWidth = royalWest ? Math.ceil(bankWidth / 2) : Math.floor(bankWidth / 2);
  const courtX = x + westWidth + aisle;
  const courtRight = courtX + courtWidth;
  const west = plan.add('Royal gallery', courtX - aisle, y, courtX, bottom);
  const east = plan.add('Royal gallery', courtRight, y, courtRight + aisle, bottom);

  const courtTop = y + (height >= 8 ? 2 : 1);
  const courtDepth = Math.min(courtWidth, bottom - courtTop);
  const courtBottom = bottom - courtTop - courtDepth === 1 ? bottom : courtTop + courtDepth;
  const vestibule = plan.add('Royal vestibule', courtX, y, courtRight, courtTop);
  const court = plan.add('Royal court', courtX, courtTop, courtRight, courtBottom);
  plan.connect(entrance, vestibule, true);
  plan.open(vestibule, west);
  plan.open(vestibule, east);
  plan.open(court, west);
  plan.open(court, east);

  for (const [left, end, gallery, royal] of [
    [x, west.x, west, royalWest],
    [east.x + east.width, right, east, !royalWest],
  ] as const) {
    const count = Math.min(3, Math.max(1, Math.floor(height / 3)));
    const mainDepth = Math.min(height - 3 * (count - 1), Math.max(4, Math.round(height * 0.48)));
    const mainEnd = y + mainDepth;
    const rooms: [number, number][] =
      royal && count > 1
        ? [[y, mainEnd], ...variedRanges(mainEnd, bottom - mainEnd, count - 1, 3, random)]
        : variedRanges(y, height, count, 3, random);
    for (const [[top, tail], i] of rooms.map((range, i) => [range, i] as const)) {
      const use =
        i === 0 && royal
          ? 'Royal chamber'
          : i === count - 1 && royal
            ? 'Bathhouse'
            : 'Noble chamber';
      plan.connect(plan.add(use, left, top, end, tail), gallery);
    }
  }
  if (courtBottom < bottom) {
    const use = height < 8 ? 'Bathhouse' : 'Royal sitting room';
    const retreat = plan.add(use, courtX, courtBottom, courtRight, bottom);
    plan.connect(retreat, west);
    plan.connect(retreat, east);
  }
  return court;
}

export interface CastleSection {
  passage: 'Service passage' | 'State gallery';
  rooms: readonly RoomUse[];
  additional: readonly RoomUse[];
  next: number;
}

// The entrance is on the courtyard side. A short vestibule opens onto an
// aisle between two rows of four cells, each with its own door.
export function layOutCastlePrison(
  bounds: Lot,
  access: Space,
  plan: CastlePlan,
  vertical = false,
): void {
  const { x, y, width, height } = bounds;
  const length = vertical ? height : width;
  const depth = vertical ? width : height;
  const addBay = (name: RoomUse, first: number, last: number, near: number, far: number) =>
    vertical
      ? plan.add(name, x + near, y + first, x + far, y + last)
      : plan.add(name, x + first, y + near, x + last, y + far);
  const entrance = addBay('Prison entrance', 0, 1, 0, depth);
  const passage = addBay('Prison', 1, length, 2, depth - 2);
  plan.connect(entrance, access);
  plan.open(entrance, passage);
  for (const [near, far] of [
    [0, 2],
    [depth - 2, depth],
  ]) {
    for (let i = 0; i < 4; i++) {
      const first = 1 + Math.floor((i * (length - 1)) / 4);
      const last = 1 + Math.floor(((i + 1) * (length - 1)) / 4);
      plan.connect(addBay('Prison cell', first, last, near, far), passage);
    }
  }
}

export function layOutCastleSection(
  bounds: Lot,
  entry: Space,
  plan: CastlePlan,
  random: Random,
  section: CastleSection,
  keep: Lot,
  rearEntry?: Space,
): void {
  const { x, y, width, height } = bounds;
  const right = x + width;
  const bottom = y + height;
  if (width <= 0 || height <= 0) return;
  if (width >= 24) {
    const split = integer(random, Math.floor(width * 0.45), Math.ceil(width * 0.55));
    layOutCastleSection({ ...bounds, width: split }, entry, plan, random, section, keep, rearEntry);
    layOutCastleSection(
      { ...bounds, x: x + split, width: width - split },
      entry,
      plan,
      random,
      section,
      keep,
      rearEntry,
    );
    return;
  }
  const use = () => section.rooms[section.next++] ?? pick(random, section.additional);
  const add = (left: number, top: number, end: number, tail: number, access: Space) => {
    const rearTower =
      tail === keep.y + keep.height &&
      height >= 8 &&
      ((left === keep.x && end - left >= 3) || (end === keep.x + keep.width && end - left >= 3));
    const useRoom = rearTower ? 'Watchtower' : use();
    const room = plan.add(useRoom, left, top, end, tail);
    plan.connect(room, access);
    return room;
  };
  if (height <= 5) {
    const rooms = variedRanges(x, width, Math.max(1, Math.round(width / 5.2)), 3, random);
    for (const [left, end] of rooms) add(left, y, end, bottom, entry);
    return;
  }
  if (width < 4) {
    let access = entry;
    for (const [top, tail] of variedRanges(
      y,
      height,
      Math.max(1, Math.round(height / 5)),
      3,
      random,
    ))
      access = add(x, top, right, tail, access);
    return;
  }
  const aisle = width >= 13 ? 2 : 1;
  const passageX = width >= 8 ? x + Math.floor((width - aisle) / 2) : x;
  const passage = plan.add(section.passage, passageX, y, passageX + aisle, bottom);
  plan.connect(passage, entry, true);
  if (rearEntry) plan.connect(passage, rearEntry, true);
  const cells: Lot[] = [];
  for (const [left, end] of [
    [x, passage.x],
    [passage.x + passage.width, right],
  ]) {
    if (left === end) continue;
    const rows = variedRanges(
      y,
      height,
      Math.max(1, Math.round(height / (4.4 + random() * 1.65))),
      3,
      random,
    );
    for (const [top, tail] of rows)
      cells.push({ x: left, y: top, width: end - left, height: tail - top });
  }
  const randomSide = random() < 0.5;
  cells.sort((a, b) => a.y - b.y || (randomSide ? a.x - b.x : b.x - a.x));
  for (const cell of cells) add(cell.x, cell.y, cell.x + cell.width, cell.y + cell.height, passage);
}
