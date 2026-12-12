import { roomPropPlacement } from './cottage-furnishings';
import { buildFarmEdge, farmLotInsideEdge, planFarmEdge } from './farm-edges';
import { buildFarmhouse } from './farmhouse';
import { fenceEnds, isFence, straightFenceSpan } from './fences';
import { addBees, dryGround, placeForestProp as placeOnGrass } from './forest-ground';
import {
  addBuilding,
  addProp,
  addWall,
  crossroadLots,
  fillLot,
  integer,
  Lot,
  lotCenter,
  pick,
  Random,
  seededRandom,
  tryProp,
} from './generation-layout';
import { Direction, FarmOptions } from './generation-options';
import {
  boundedInteger,
  bushKinds,
  isBush,
  LocationDocument,
  minPropScale,
  Point,
  PropKind,
  rectangularPropSize,
  Terrain,
} from './location';
import { propFootprint } from './placement';

const farmCrops = [
  'ripe-wheat-plot',
  'cabbage-plot',
  'carrot-plot',
  'pumpkin-plot',
  'corn-plot',
  'bean-plot',
] as const;
const farmAnimals = {
  cattle: ['cow'],
  sheep: ['sheep', 'tan-sheep', 'black-sheep'],
  pigs: ['pig', 'spotted-pig'],
  poultry: ['chicken', 'white-chicken', 'black-chicken', 'golden-chicken'],
} as const;
type Herd = readonly PropKind[];
const horses = ['horse', 'black-horse', 'white-horse', 'chestnut-horse'] as const;
const flowers = ['wildflowers', 'poppies', 'lavender'] as const;
const orchardTrees = ['apple-tree', 'pear-tree', 'plum-tree'] as const;
const meadowTrees = [...orchardTrees, 'wild-oak', 'green-canopy', 'silver-birch'] as const;
const pastureWoods = ['wild-oak', 'silver-birch', 'dense-green-canopy', 'pine-canopy'] as const;

type Front = 'north' | 'south';
type FarmSite = { lot: Lot; front: Front };
const minFarmLotWidth = 3;

function lotSlice(lot: Lot, across: boolean, start: number, span: number): Lot {
  return across
    ? { ...lot, x: lot.x + start, width: span }
    : { ...lot, y: lot.y + start, height: span };
}

function farmSections(doc: Pick<LocationDocument, 'width' | 'height' | 'seed'>) {
  const { lots: sections, x, y } = crossroadLots(doc, 1, 1);
  const edge = planFarmEdge(doc);
  const lots = edge ? sections.map((lot) => farmLotInsideEdge(doc, lot, edge)) : sections;
  return { lots, x, y, edge };
}

function farmLotCapacity(lot: Lot): number {
  return lot.height >= 2 ? Math.floor((lot.width + 1) / (minFarmLotWidth + 1)) : 0;
}

function farmHouseCapacity(
  lots: readonly Lot[],
  hasBarn: boolean,
  hasCrops: boolean,
  hasPasture: boolean,
): number {
  const lotsAvailable = lots.reduce((total, lot) => total + farmLotCapacity(lot), 0);
  return Math.max(
    2,
    Math.min(4, lotsAvailable - Number(hasBarn) - Number(hasCrops) - Number(hasPasture)),
  );
}

export function farmHouseLimit(
  width: number,
  height: number,
  seed: string,
  options: FarmOptions,
): number {
  const { lots } = farmSections({ width, height, seed });
  return farmHouseCapacity(
    lots,
    options.barn,
    options.fields > 0,
    options.animals !== 'none' || options.fences,
  );
}

function planExpandedFarm(
  sites: readonly FarmSite[],
  houses: number,
  hasBarn: boolean,
  hasCrops: boolean,
  hasPasture: boolean,
) {
  const frontages = sites
    .filter(({ lot }) => farmLotCapacity(lot) > 0)
    .map((site) => ({ ...site, parcels: 1 }));
  const needed = houses + Number(hasBarn) + Number(hasCrops) + Number(hasPasture);
  // Split frontage side by side so every building and field still faces the road.
  for (let count = frontages.length; count < needed; count++) {
    let bestWidth = 0;
    let widest: (typeof frontages)[number] | undefined;
    for (const frontage of frontages) {
      if (frontage.parcels >= farmLotCapacity(frontage.lot)) continue;
      const width = (frontage.lot.width - frontage.parcels) / (frontage.parcels + 1);
      if (width > bestWidth) {
        widest = frontage;
        bestWidth = width;
      }
    }
    if (!widest) break;
    widest.parcels++;
  }
  const lots = frontages.flatMap(({ lot, front, parcels }) => {
    const frontageWidth = lot.width - parcels + 1;
    return Array.from({ length: parcels }, (_, index) => {
      const left = Math.floor((index * frontageWidth) / parcels);
      const right = Math.floor(((index + 1) * frontageWidth) / parcels);
      return { lot: lotSlice(lot, true, left + index, right - left), front };
    });
  });
  function takeLargest(): FarmSite | undefined {
    let index = 0;
    for (let i = 1; i < lots.length; i++) {
      const candidate = lots[i].lot;
      const best = lots[index].lot;
      if (candidate.width * candidate.height > best.width * best.height) index = i;
    }
    return lots.splice(index, 1)[0];
  }
  const crops = hasCrops ? takeLargest() : undefined;
  const pasture = hasPasture ? takeLargest() : undefined;
  const barn = hasBarn ? takeLargest() : undefined;
  return { homes: lots.slice(0, houses), barn, crops, pasture };
}

function planFarmSites(
  sections: readonly FarmSite[],
  houses: number,
  hasBarn: boolean,
  hasCrops: boolean,
  hasPasture: boolean,
  random: Random,
) {
  const sites = [...sections];
  for (let i = sites.length - 1; i > 0; i--) {
    const j = integer(random, 0, i);
    [sites[i], sites[j]] = [sites[j], sites[i]];
  }
  if (houses > 2) return planExpandedFarm(sites, houses, hasBarn, hasCrops, hasPasture);
  const homes = sites.splice(0, houses);
  let barn: FarmSite | undefined;
  let pasture: FarmSite | undefined;
  if (hasBarn) {
    const home = homes[0];
    const { lot, front } = home;
    // Reserve room for both buildings and a passage before sharing a section.
    if (lot.width >= 13 && lot.height >= 5 && random() < 0.38) {
      const gap = lot.width >= 15 ? 2 : 1;
      const houseWidth = Math.max(7, Math.floor((lot.width - gap) / 2));
      const barnWidth = lot.width - houseWidth - gap;
      const houseFirst = random() < 0.5;
      homes[0] = { front, lot: lotSlice(lot, true, houseFirst ? 0 : barnWidth + gap, houseWidth) };
      barn = { front, lot: lotSlice(lot, true, houseFirst ? houseWidth + gap : 0, barnWidth) };
    } else {
      barn = sites.shift()!;
    }
  }
  const crops = hasCrops ? sites.shift() : undefined;
  if (hasPasture) {
    pasture = sites.shift();
    if (!pasture && barn) {
      const { lot, front } = barn;
      const across = lot.width >= lot.height;
      const span = across ? lot.width : lot.height;
      const gap = span >= 7 ? 1 : 0;
      const barnSpan = Math.min(span - gap - 1, Math.ceil(span * 0.57));
      const pastureSpan = span - barnSpan - gap;
      const barnFirst = across ? random() < 0.5 : front === 'north';
      barn = { front, lot: lotSlice(lot, across, barnFirst ? 0 : pastureSpan + gap, barnSpan) };
      pasture = { front, lot: lotSlice(lot, across, barnFirst ? barnSpan + gap : 0, pastureSpan) };
    }
  }
  return { homes, barn, crops, pasture };
}

function paintFarmRoads(
  doc: LocationDocument,
  { x, y }: Point,
  { homes, barn, crops, pasture }: ReturnType<typeof planFarmSites>,
  cropAisle: number | undefined,
  random: Random,
  gateSide?: Direction,
): void {
  const surface = random();
  const material: Terrain =
    surface < 0.68 ? 'dirt' : surface < 0.94 ? 'worn-stone-track' : 'stone-track';
  const buildings = barn ? [...homes, barn] : homes;
  const starts = buildings.map(({ lot }) => Math.floor(lotCenter(lot).x) - 1);
  const ends = buildings.map(({ lot }) => Math.floor(lotCenter(lot).x) + 1);
  if (pasture) {
    starts.push(pasture.lot.x);
    ends.push(pasture.lot.x + pasture.lot.width - 1);
  }
  if (crops) {
    const { x: left, width, height } = crops.lot;
    // A side aisle connects crosswise beds. Lengthwise beds need access along the road.
    if (cropAisle !== undefined && width - 1 < height) {
      starts.push(cropAisle);
      ends.push(cropAisle);
    } else {
      starts.push(left);
      ends.push(left + width - 1);
    }
  }
  const westEnd = Math.max(0, Math.min(x, ...starts));
  const eastEnd = Math.min(doc.width - 1, Math.max(x, ...ends));

  const northSouth = random() < 0.42;
  const outlets = new Set<Direction>(northSouth ? ['north', 'south'] : ['west', 'east']);
  if (random() < 0.24) {
    for (const direction of ['north', 'south', 'west', 'east'] as const) outlets.add(direction);
  } else if (random() < 0.47) {
    const sites = [...buildings, crops, pasture];
    const spur: Direction[] = northSouth
      ? [...(westEnd < x ? (['west'] as const) : []), ...(eastEnd > x ? (['east'] as const) : [])]
      : [
          ...(sites.some((site) => site && site.lot.y < y) ? (['north'] as const) : []),
          ...(sites.some((site) => site && site.lot.y > y) ? (['south'] as const) : []),
        ];
    if (spur.length) outlets.add(pick(random, spur));
  }
  if (gateSide) outlets.add(gateSide);

  const left = outlets.has('west') ? 0 : westEnd;
  const right = outlets.has('east') ? doc.width - 1 : eastEnd;
  const top = outlets.has('north') ? 0 : y;
  const bottom = outlets.has('south') ? doc.height - 1 : y;
  fillLot(doc, { x: left, y, width: right - left + 1, height: 1 }, material);
  fillLot(doc, { x, y: top, width: 1, height: bottom - top + 1 }, material);
}

function addFarmFence(
  doc: LocationDocument,
  kind: Parameters<typeof straightFenceSpan>[0],
  start: Point,
  end: Point,
): Point {
  const { x, y, rotation, scale } = straightFenceSpan(kind, start, end);
  addProp(doc, kind, { x, y }, { rotation, scale });
  return { x, y };
}

function fencePaddock(doc: LocationDocument, lot: Lot, front: Front): Point | undefined {
  if (Math.min(lot.width, lot.height) < 2) return;
  const left = lot.x + 0.21;
  const right = lot.x + lot.width - 0.21;
  const top = lot.y + 0.22;
  const bottom = lot.y + lot.height - 0.22;
  const corner = (x: number, y: number, rotation: number) => {
    const horizontal = (end: { angle: number }) => end.angle % 180 === 0;
    const prop = addProp(doc, 'timber-rail-corner', { x, y }, { rotation, scale: 0.62 });
    const ends = fenceEnds(prop);
    prop.x += x - ends.find((end) => !horizontal(end))!.x;
    prop.y += y - ends.find(horizontal)!.y;
    const aligned = fenceEnds(prop);
    return {
      horizontal: aligned.find(horizontal)!,
      vertical: aligned.find((end) => !horizontal(end))!,
    };
  };
  const nw = corner(left, top, 0);
  const ne = corner(right, top, 90);
  const se = corner(right, bottom, 180);
  const sw = corner(left, bottom, 270);
  let approach: Point | undefined;
  function side(from: Point, to: Point, gate = false) {
    const count = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 2.55);
    const at = (i: number) => ({
      x: from.x + ((to.x - from.x) * i) / count,
      y: from.y + ((to.y - from.y) * i) / count,
    });
    for (let i = 0; i < count; i++) {
      const start = at(i);
      const end = at(i + 1);
      const kind =
        gate && i === Math.floor(count / 2)
          ? 'timber-gate'
          : Math.hypot(end.x - start.x, end.y - start.y) > 2
            ? 'long-timber-rail-fence'
            : 'timber-rail-fence';
      const piece = addFarmFence(doc, kind, start, end);
      if (kind === 'timber-gate') {
        approach = {
          x: Math.floor(piece.x),
          y: front === 'north' ? lot.y - 1 : lot.y + lot.height,
        };
      }
    }
  }
  side(nw.horizontal, ne.horizontal, front === 'north');
  side(sw.horizontal, se.horizontal, front === 'south');
  side(nw.vertical, sw.vertical);
  side(ne.vertical, se.vertical);
  return approach;
}

function connectPaddockGates(
  doc: LocationDocument,
  junction: Point,
  pasture: Lot,
  approaches: readonly Point[],
  blockedLots: readonly Lot[],
): void {
  if (!approaches.length) return;
  const { width, terrain } = doc;
  const surface = terrain[junction.y * width + junction.x];
  // Include a lane on either side of the pasture so a rear gate is reachable
  // even when a front pen spans the full width of the pasture.
  const left = Math.max(0, pasture.x - 1);
  const right = Math.min(width - 1, pasture.x + pasture.width);
  const top = Math.min(junction.y, ...approaches.map(({ y }) => y));
  const bottom = Math.max(junction.y, ...approaches.map(({ y }) => y));
  const previous = new Int32Array(terrain.length).fill(-1);
  const blocked = new Uint8Array(terrain.length);
  function block({ x, y, width: spanX, height: spanY }: Lot): void {
    const first = Math.max(left, Math.floor(x));
    const last = Math.min(right + 1, Math.ceil(x + spanX));
    if (first >= last) return;
    for (let row = Math.max(top, Math.floor(y)); row <= bottom && row < y + spanY; row++) {
      blocked.fill(1, row * width + first, row * width + last);
    }
  }
  for (const lot of blockedLots) block(lot);
  for (const prop of doc.props) {
    if (isFence(prop.kind)) continue;
    const shape = propFootprint(prop);
    const x = Math.min(...shape.map((point) => point.x));
    const y = Math.min(...shape.map((point) => point.y));
    block({
      x: prop.x + x,
      y: prop.y + y,
      width: Math.max(...shape.map((point) => point.x)) - x,
      height: Math.max(...shape.map((point) => point.y)) - y,
    });
  }
  const queue: number[] = [];

  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) {
      if (x !== junction.x && y !== junction.y) continue;
      const index = y * width + x;
      if (terrain[index] !== surface || doc.water?.[index]) continue;
      previous[index] = index;
      queue.push(index);
    }
  }
  const targets = new Set(approaches.map(({ x, y }) => y * width + x));
  for (let cursor = 0; cursor < queue.length && targets.size; cursor++) {
    const index = queue[cursor];
    targets.delete(index);
    const x = index % width;
    const y = Math.floor(index / width);
    for (const [col, row] of [
      [x, y - 1],
      [x, y + 1],
      [x - 1, y],
      [x + 1, y],
    ]) {
      if (col < left || col > right || row < top || row > bottom) continue;
      const next = row * width + col;
      if (previous[next] !== -1 || blocked[next] || doc.water?.[next]) continue;
      const tile = terrain[next];
      if (tile !== 'grass' && tile !== 'scrub' && tile !== surface) continue;
      previous[next] = index;
      queue.push(next);
    }
  }
  for (const { x, y } of approaches) {
    let index = y * width + x;
    while (previous[index] !== -1 && previous[index] !== index) {
      terrain[index] = surface;
      index = previous[index];
    }
  }
}

function cropFields(
  doc: LocationDocument,
  area: Lot,
  aisle: number | undefined,
  fields: number,
  random: Random,
): void {
  const lot = { ...area };
  if (aisle !== undefined) {
    fillLot(doc, { ...area, x: aisle, width: 1 }, 'dirt');
    if (aisle === area.x) lot.x++;
    lot.width--;
  }
  const across = lot.width >= lot.height;
  const span = across ? lot.width : lot.height;
  const count = Math.min(fields, span);
  const gap = span >= count * 2 + count - 1 ? 1 : 0;
  const growingSpan = span - gap * (count - 1);
  const phase = integer(random, 0, farmCrops.length - 1);
  for (let i = 0; i < count; i++) {
    const offset = Math.floor((growingSpan * i) / count);
    const width = Math.floor((growingSpan * (i + 1)) / count) - offset;
    const start = offset + gap * i;
    const bed = lotSlice(lot, across, start, width);
    fillLot(doc, bed, 'wet-dirt');
    // Keep this strip clear between crop sprites so it acts as an aisle.
    if (gap && i !== count - 1) fillLot(doc, lotSlice(lot, across, start + width, gap), 'dirt');
    const kind = farmCrops[(phase + i) % farmCrops.length];
    const columns = Math.max(1, Math.min(7, Math.floor(bed.width / 2.3)));
    const rows = Math.max(1, Math.min(7, Math.floor(bed.height / 2.6)));
    const w = bed.width / columns;
    const h = bed.height / rows;
    const size = rectangularPropSize(kind)!;
    const scale = Math.max(
      minPropScale,
      Math.min(1.37, (w - 0.3) / size.width, (h - 0.3) / size.height),
    );
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++)
        addProp(
          doc,
          kind,
          { x: bed.x + (column + 0.5) * w, y: bed.y + (row + 0.5) * h },
          { scale },
        );
    }
  }
}

function splitPaddocks(area: Lot, desired: number): Lot[] {
  const paddocks = [area];
  while (paddocks.length < desired) {
    let candidate = -1;
    let longest = 6;
    for (const [i, lot] of paddocks.entries()) {
      const span = Math.max(lot.width, lot.height);
      if (span > longest && Math.min(lot.width, lot.height) >= 3) {
        candidate = i;
        longest = span;
      }
    }
    if (candidate < 0) break;
    const lot = paddocks[candidate];
    const across = lot.width >= lot.height;
    const half = Math.floor((longest - 1) / 2);
    paddocks.splice(
      candidate,
      1,
      lotSlice(lot, across, 0, half),
      lotSlice(lot, across, half + 1, longest - half - 1),
    );
  }
  return paddocks;
}

function compactPaddock(lot: Lot, front: Front, limit: number): Lot {
  if (Math.max(lot.width, lot.height) <= limit) return lot;
  const maxSpan = Math.min(limit, Math.max(6, Math.min(lot.width, lot.height) * 2));
  const width = Math.min(lot.width, maxSpan);
  const height = Math.min(lot.height, maxSpan);
  return {
    x: lot.x + Math.floor((lot.width - width) / 2),
    y: front === 'north' ? lot.y : lot.y + lot.height - height,
    width,
    height,
  };
}

function populatePaddock(
  doc: LocationDocument,
  lot: Lot,
  herds: readonly Herd[],
  random: Random,
): void {
  const span = Math.min(lot.width, lot.height);
  const limit = Math.max(1, Math.min(9, Math.round((lot.width * lot.height) / 6)));
  const scale = Math.min(1, span * 0.32);
  const margin = Math.min(0.65, span * 0.45);
  const randomPoint = () => ({
    x: lot.x + margin + random() * (lot.width - 2 * margin),
    y: lot.y + margin + random() * (lot.height - 2 * margin),
  });
  const gatheringSpots = [randomPoint(), randomPoint(), randomPoint()];
  for (let i = 0; i < limit; i++) {
    const herd = herds[i % herds.length];
    const kind = pick(random, herd);
    for (let j = 0; j < 20; j++) {
      const cluster = pick(random, gatheringSpots);
      const angle = random() * Math.PI * 2;
      const reach = 0.25 + random() * 1.65;
      const point =
        j < 10
          ? { x: cluster.x + Math.cos(angle) * reach, y: cluster.y + Math.sin(angle) * reach }
          : randomPoint();
      if (
        point.x < lot.x + margin ||
        point.x > lot.x + lot.width - margin ||
        point.y < lot.y + margin ||
        point.y > lot.y + lot.height - margin
      )
        continue;
      if (
        tryProp(doc, kind, point, {
          scale: Math.max(minPropScale, scale * (0.87 + random() * 0.13)),
          rotation: integer(random, 0, 359),
        })
      )
        break;
    }
  }
}

function buildBarn(
  doc: LocationDocument,
  { lot: area, front }: FarmSite,
  random: Random,
  keepHorses: boolean,
): Lot {
  const width = Math.min(9, area.width);
  const height = Math.min(6, area.height);
  const x = area.x + Math.floor((area.width - width) / 2);
  const y = front === 'north' ? area.y : area.y + area.height - height;
  const doorY = front === 'north' ? y : y + height;
  const inward = front === 'north' ? 1 : -1;
  const depthY = (depth: number) => doorY + inward * depth;
  const barn = addBuilding(
    doc,
    { x, y, width, height },
    {
      front,
      material: 'wood',
      floor: 'wood',
      doubleDoor: true,
    },
  );
  barn.name = 'Barn';
  const place = roomPropPlacement(doc, barn);
  const stalls = width >= 5 && height >= 5 ? (width >= 8 ? 2 : 1) : 0;
  const stallWidth = 2.44;
  const stableEdge = x + width - stalls * stallWidth;
  const entry = depthY(height - 3.14);
  for (let i = 0; i < stalls; i++) {
    const start = stableEdge + i * stallWidth;
    addWall(doc, { x: start, y: entry }, { x: start, y: depthY(height) }, { material: 'wood' });
    const edges = [start, start + 0.57, start + stallWidth - 0.57, start + stallWidth];
    for (let j = 0; j < edges.length - 1; j++) {
      const kind = j === 1 ? 'timber-gate' : 'timber-rail-fence';
      addFarmFence(doc, kind, { x: edges[j], y: entry }, { x: edges[j + 1], y: entry });
    }
    if (keepHorses && random() < 0.63)
      place(
        pick(random, horses),
        { x: start + stallWidth / 2, y: depthY(height - 1.37) },
        {
          rotation: pick(random, [0, 180]),
          scale: 0.93,
        },
      );
  }

  const carts = ['hay-wagon', 'produce-wagon', 'farm-cart', 'handcart'] as const;
  const cartInside =
    width >= 6 &&
    height >= 5 &&
    random() < 0.47 &&
    place(
      pick(random, carts),
      { x: x + 1.33, y: depthY(height * 0.47) },
      { rotation: 0, scale: 0.84 },
    );
  if (!cartInside && width >= 4) {
    const spots = [
      { x: x - 0.99, y: depthY(1.42) },
      { x: x + width + 1.02, y: depthY(1.42) },
      { x: x + width * 0.67, y: depthY(height + 1.24) },
      { x: x + width * 0.38, y: depthY(height + 1.24) },
    ];
    spots.some(
      (point) =>
        point.x >= area.x + 0.62 &&
        point.x <= area.x + area.width - 0.62 &&
        point.y >= area.y + 1 &&
        point.y <= area.y + area.height - 1 &&
        placeOnGrass(doc, pick(random, carts), point, pick(random, [0, 180]), 0.9),
    );
  }

  let stored = 0;
  const capacity = Math.min(10, Math.max(1, Math.floor((width * height) / 5)));
  for (let row = height - 0.73; row >= 0.67 && stored < capacity; row -= 0.86) {
    for (
      let col = x + 0.72;
      col < Math.max(x + 0.73, stableEdge - 0.46) && stored < capacity;
      col += 0.93
    ) {
      // Keep a straight clear approach from the double doors.
      if (Math.abs(col - (x + width / 2)) < 0.97 && row < height - 1.35) continue;
      if (
        place(
          'loose-hay',
          { x: col, y: depthY(row) },
          { scale: 0.68 + random() * 0.14, rotation: integer(random, 0, 359) },
        )
      )
        stored++;
    }
  }
  place('crate', { x: x + width - 0.69, y: depthY(0.7) }, { scale: 0.9 });
  place('flour-sack', { x: x + 0.65, y: depthY(0.63) }, { scale: 0.86 });
  place('water-bucket', { x: x + width - 0.64, y: depthY(1.38) });

  if (width >= 3 && random() < 0.62) {
    const kind = random() < 0.61 ? 'staked-haystack' : 'loose-hay';
    const rows = integer(random, 1, 2);
    const columns = Math.min(width, integer(random, 3, 5));
    const first = x + Math.floor((width - columns) / 2);
    for (let row = 0; row < rows && height + row + 0.68 < area.height; row++) {
      for (let col = 0; col < columns; col++) {
        const point = { x: first + col + 0.5, y: depthY(height + row + 0.68) };
        placeOnGrass(doc, kind, point, integer(random, 348, 372) % 360, 0.74 + random() * 0.09);
      }
    }
  }
  return barn;
}

function decorateFarmhouse(
  doc: LocationDocument,
  { lot: house, front }: FarmSite,
  random: Random,
): void {
  const { x, y, width, height } = house;
  if (width < 4) return;
  const rear = front === 'south' ? y : y + height;
  const inward = front === 'south' ? 1 : -1;
  const west = random() < 0.5;
  const left = west ? x - 0.8 : x + width + 0.8;
  const right = west ? x + width + 0.8 : x - 0.8;
  const gardenKind = pick(random, ['stone-bordered-flower-bed', 'round-flower-planter'] as const);
  const gardenSpots = [
    { x: left, y: rear + inward * (height - 0.81), rotation: 90 },
    { x: right, y: rear + inward * (height - 0.81), rotation: 90 },
    { x: x + width * 0.32, y: rear - inward * 0.84, rotation: 0 },
  ];
  for (const { x, y, rotation } of gardenSpots) {
    if (!placeOnGrass(doc, gardenKind, { x, y }, rotation, 1.03)) continue;
    placeOnGrass(doc, 'wildflowers', { x, y: y - inward * 1.15 }, integer(random, 0, 359), 0.89);
    break;
  }

  const workSpots = [
    { x: x + width * 0.69, y: rear - inward * 1.3 },
    { x: left, y: rear + inward * 1.24 },
    { x: right, y: rear + inward * 1.24 },
  ];
  if (random() < 0.78) {
    for (const point of workSpots) {
      if (!placeOnGrass(doc, 'mossy-tree-stump', point, integer(random, 0, 359), 0.78)) continue;
      const tools = ['axe', 'shovel', 'scythe'] as const;
      const first = integer(random, 0, tools.length - 1);
      const count = integer(random, 2, 3);
      for (let i = 0; i < count; i++) {
        const kind = tools[(first + i) % tools.length];
        const angle = (i / tools.length) * Math.PI * 2;
        for (const a of [angle, angle + 0.75, angle - 0.75]) {
          const spot = { x: point.x + Math.cos(a) * 0.87, y: point.y + Math.sin(a) * 0.87 };
          if (placeOnGrass(doc, kind, spot, ((a * 180) / Math.PI + 360) % 360, 0.91)) break;
        }
      }
      break;
    }
  }
  if (random() < 0.78) {
    const spots = [
      { x: x + width * 0.22, y: rear - inward * 0.53, rotation: 0 },
      { x: left, y: y + height * 0.52, rotation: 90 },
      { x: right, y: y + height * 0.52, rotation: 90 },
    ];
    spots.some(({ x, y, rotation }) => placeOnGrass(doc, 'firewood-pile', { x, y }, rotation));
  }
}

function overlapsLot({ x, y }: Point, margin: number, lot: Lot): boolean {
  return (
    x + margin > lot.x &&
    x - margin < lot.x + lot.width &&
    y + margin > lot.y &&
    y - margin < lot.y + lot.height
  );
}

function decorateMeadow(doc: LocationDocument, paddocks: readonly Lot[], random: Random): void {
  const randomPoint = () => ({ x: random() * doc.width, y: random() * doc.height });
  const offPaddock = (point: Point, margin: number) =>
    !paddocks.some((lot) => overlapsLot(point, margin, lot));
  if (Math.min(doc.width, doc.height) >= 12 && random() < 0.39) {
    for (let attempt = 0; attempt < 36; attempt++) {
      const center = randomPoint();
      if (!offPaddock(center, 2) || !dryGround(doc, center, 1.53)) continue;
      const start = doc.props.length;
      const hive = pick(random, ['beehive', 'straw-apiary'] as const);
      const angle = random() * Math.PI * 2;
      if (!placeOnGrass(doc, hive, center, integer(random, 0, 359))) continue;
      let blooms = 0;
      for (let i = 0; i < 7; i++) {
        const a = angle + (i * Math.PI * 2) / 7;
        const radius = 1.3 + random() * 0.7;
        const point = { x: center.x + Math.cos(a) * radius, y: center.y + Math.sin(a) * radius };
        if (placeOnGrass(doc, pick(random, flowers), point, integer(random, 0, 359))) blooms++;
      }
      const beforeBees = doc.props.length;
      addBees(doc, center, integer(random, 5, 8), angle + 0.28, random);
      if (blooms >= 3 && doc.props.length - beforeBees >= 4) break;
      doc.props.length = start;
    }
  }
  const count = Math.min(30, Math.max(2, Math.floor((doc.width * doc.height) / 65)));
  let planted = 0;
  for (let i = 0; i < count * 5 && planted < count; i++) {
    const point = randomPoint();
    if (!offPaddock(point, 0.12)) continue;
    if (
      placeOnGrass(
        doc,
        pick(random, flowers),
        point,
        integer(random, 0, 359),
        0.68 + random() * 0.37,
      )
    )
      planted++;
  }
}

function growFruitOrchard(doc: LocationDocument, lot: Lot, road: Point, random: Random): void {
  const { x, y, width, height } = lot;
  const east = x > road.x;
  const south = y > road.y;
  const spacing = 3;
  const rows = Math.max(1, Math.min(6, Math.floor(height / spacing)));
  const columns = Math.max(1, Math.min(8, Math.floor(width / (rows > 1 ? 2.65 : spacing))));
  const spacingX = rows > 1 && columns > 1 ? Math.min(3.25, (width - 3) / (columns - 1)) : spacing;
  const pathX = east ? x : x + width - 1;
  let firstX = x + (east ? 1 : 0) + (width - 1 - (columns - 1) * spacingX) / 2;
  if (rows === 1) firstX = columns === 1 ? x + width / 2 : Math.round(firstX);
  else if (width === 2) firstX = x + (east ? 1.77 : 0.23);
  const firstY = y + Math.round((height - (rows - 1) * spacing) / 2);
  const firstFruit = integer(random, 0, orchardTrees.length - 1);
  const mixed = random() < 0.45;
  for (let row = 0; row < rows; row++) {
    const kind = orchardTrees[(firstFruit + (mixed ? row : 0)) % orchardTrees.length];
    for (let column = 0; column < columns; column++) {
      const point = {
        x: firstX + column * spacingX,
        y: firstY + row * spacing,
      };
      placeOnGrass(doc, kind, point, integer(random, 0, 359), 0.87 + random() * 0.19);
    }
  }

  const connectRoad = (column: number) => {
    const step = Math.sign(road.x - column);
    for (let x = column; x !== road.x; x += step) {
      const index = road.y * doc.width + x;
      if (doc.terrain[index] !== 'grass') break;
      doc.terrain[index] = 'dirt';
    }
  };
  const entranceY = south ? road.y + 1 : road.y - 1;
  if (rows > 1) {
    const left = Math.min(pathX, Math.floor(firstX));
    const right = Math.max(pathX, Math.floor(firstX + (columns - 1) * spacingX));
    const firstAisle = firstY + 1;
    const lastAisle = firstAisle + (rows - 2) * spacing;
    for (let aisleY = firstAisle; aisleY <= lastAisle; aisleY += spacing) {
      fillLot(doc, { x: left, y: aisleY, width: right - left + 1, height: 1 }, 'dirt');
    }
    const farAisle = south ? lastAisle : firstAisle;
    fillLot(
      doc,
      {
        x: pathX,
        y: Math.min(farAisle, entranceY),
        width: 1,
        height: Math.abs(entranceY - farAisle) + 1,
      },
      'dirt',
    );
    connectRoad(pathX);
  } else if (columns > 1) {
    // On a shallow lot, each gap between trees opens directly onto the road.
    const firstAisle = firstX + 1;
    const lastAisle = firstX + (columns - 2) * spacing + 1;
    for (let column = firstAisle; column <= lastAisle; column += spacing)
      fillLot(
        doc,
        {
          x: column,
          y: Math.min(firstY, entranceY),
          width: 1,
          height: Math.abs(firstY - entranceY) + 1,
        },
        'dirt',
      );
    connectRoad(east ? lastAisle : firstAisle);
  }
}

function growFarmGrove(doc: LocationDocument, lot: Lot, roadY: number, random: Random): void {
  if (Math.min(lot.width, lot.height) < 4 || random() >= 0.7) return;
  const { x, y, width, height } = lot;
  const south = y > roadY;
  const left = x + 1.15;
  const right = x + width - 1.15;
  const top = y + (south ? 2 : 1.15);
  const bottom = y + height - (south ? 1.15 : 2);
  const area = width * height;
  const treeCount = integer(random, 1, Math.min(5, 1 + Math.floor(area / 55)));
  const bushCount = integer(random, 2, Math.min(7, 2 + Math.floor(area / 45)));
  let center: Point | undefined;

  for (const [kinds, count] of [
    [meadowTrees, treeCount],
    [bushKinds, bushCount],
  ] as const) {
    let planted = 0;
    for (let attempt = 0; attempt < count * 14 && planted < count; attempt++) {
      let point = { x: left + random() * (right - left), y: top + random() * (bottom - top) };
      if (center && attempt % 4 !== 3) {
        const angle = random() * Math.PI * 2;
        const distance = 1.3 + random() * 2.45;
        point = {
          x: center.x + Math.cos(angle) * distance,
          y: center.y + Math.sin(angle) * distance,
        };
      }
      if (point.x < left || point.x > right || point.y < top || point.y > bottom) continue;
      if (
        placeOnGrass(
          doc,
          pick(random, kinds),
          point,
          integer(random, 0, 359),
          0.76 + random() * 0.34,
        )
      ) {
        center ??= point;
        planted++;
      }
    }
  }
}

function addLoadingCart(doc: LocationDocument, point: Point, random: Random): boolean {
  const start = doc.props.length;
  const kind = pick(random, ['farm-cart', 'produce-wagon', 'handcart'] as const);
  const side = random() < 0.5 ? 1 : -1;
  if (!placeOnGrass(doc, kind, point, side > 0 ? 0 : 180, 0.89)) return false;
  const stops = [
    { x: 1.08, y: 0.51 },
    { x: 1.12, y: -0.21 },
    { x: 0.97, y: 1.22 },
    { x: -1.05, y: 0.48 },
  ];
  let crates = 0;
  for (const stop of stops) {
    const spot = { x: point.x + stop.x * side, y: point.y + stop.y * side };
    if (placeOnGrass(doc, 'crate', spot, integer(random, 0, 15), 0.88) && ++crates === 3) break;
  }
  if (crates >= 2) return true;
  doc.props.length = start;
  return false;
}

function findOpenFarmyardPatch(
  doc: LocationDocument,
  lot: Lot,
  patches: readonly Point[],
  random: Random,
  minClearance: number,
  ignoreShrubs = false,
  fits?: (point: Point) => boolean,
): Point | undefined {
  let center: Point | undefined;
  let best = minClearance ** 2;
  for (let y = lot.y + 2.4; y <= lot.y + lot.height - 2.4; y += 1.75) {
    for (let x = lot.x + 2.4; x <= lot.x + lot.width - 2.4; x += 1.75) {
      const point = { x, y };
      if (fits && !fits(point)) continue;
      if (patches.some((other) => Math.hypot(x - other.x, y - other.y) < 4.3)) continue;
      if (!dryGround(doc, point, 2.1)) continue;
      let clearance = 8 ** 2;
      for (const prop of doc.props) {
        if (flowers.some((kind) => kind === prop.kind) || (ignoreShrubs && isBush(prop.kind)))
          continue;
        clearance = Math.min(clearance, (prop.x - x) ** 2 + (prop.y - y) ** 2);
      }
      const score = clearance + random() * 1.45;
      if (score > best) {
        center = point;
        best = score;
      }
    }
  }
  return center;
}

function plantFarmyardTree(
  doc: LocationDocument,
  center: Point,
  random: Random,
  kinds: readonly PropKind[] = meadowTrees,
): void {
  const { x, y } = center;
  const kind = pick(random, kinds);
  const rotation = integer(random, 0, 359);
  [center, { x: x + 0.68, y }, { x: x - 0.68, y }, { x, y: y + 0.68 }, { x, y: y - 0.68 }].some(
    (point) => placeOnGrass(doc, kind, point, rotation, 1.03),
  );
}

function plantFarmyardFlowers(doc: LocationDocument, { x, y }: Point, random: Random): Point[] {
  const phase = random() * Math.PI * 2;
  const blooms: Point[] = [];
  for (let i = 0; i < 7; i++) {
    const angle = phase + (i * Math.PI * 2) / 7;
    const radius = 1.1 + random() * 0.8;
    const point = { x: x + Math.cos(angle) * radius, y: y + Math.sin(angle) * radius };
    if (
      placeOnGrass(
        doc,
        pick(random, flowers),
        point,
        integer(random, 0, 359),
        0.8 + random() * 0.24,
      )
    )
      blooms.push(point);
  }
  return blooms;
}

function decorateOpenFarmyards(
  doc: LocationDocument,
  lots: readonly Lot[],
  barn: Lot | undefined,
  roadY: number,
  random: Random,
): void {
  let addCart = random() < 0.42;
  for (const lot of lots) {
    const count = Math.min(3, Math.floor((lot.width * lot.height) / 170));
    const patches: Point[] = [];
    for (let patch = 0; patch < count; patch++) {
      const center = findOpenFarmyardPatch(doc, lot, patches, random, 2.65);
      if (!center) break;
      patches.push(center);
      const { x, y } = center;
      const nearBarn =
        barn &&
        Math.hypot(
          Math.max(0, barn.x - x, x - (barn.x + barn.width)),
          Math.max(0, barn.y - y, y - (barn.y + barn.height)),
        ) < 13;
      if (addCart && (nearBarn || Math.abs(y - roadY) < 6) && addLoadingCart(doc, center, random)) {
        addCart = false;
      } else {
        plantFarmyardTree(doc, center, random);
      }
      plantFarmyardFlowers(doc, center, random);
    }
  }
}

function fillRemainingFarmyardGaps(
  doc: LocationDocument,
  lots: readonly Lot[],
  random: Random,
): void {
  let beePatches = 0;
  for (const lot of lots) {
    const limit = Math.min(6, Math.floor((lot.width * lot.height) / 115));
    const patches: Point[] = [];
    for (let i = 0; i < limit; i++) {
      const center = findOpenFarmyardPatch(doc, lot, patches, random, 3.85, true);
      if (!center) break;
      patches.push(center);
      plantFarmyardTree(doc, center, random);
      const blooms = plantFarmyardFlowers(doc, center, random);
      if (blooms.length >= 3 && beePatches < 2 && random() < 0.45) {
        const flower = pick(random, blooms);
        addBees(doc, flower, integer(random, 2, 4), random() * Math.PI * 2, random);
        beePatches++;
      }
    }
  }
}

function plantPastureWoodland(doc: LocationDocument, center: Point, random: Random): void {
  const { x, y } = center;
  const radius = 1.65 + random() * 0.4;
  for (let row = Math.floor(y - radius); row < Math.ceil(y + radius); row++) {
    for (let col = Math.floor(x - radius); col < Math.ceil(x + radius); col++) {
      if (Math.hypot(col + 0.5 - x, row + 0.5 - y) < radius) {
        const index = row * doc.width + col;
        if (doc.terrain[index] === 'grass') doc.terrain[index] = 'scrub';
      }
    }
  }
  plantFarmyardTree(doc, center, random, pastureWoods);
  const phase = random() * Math.PI * 2;
  for (const angle of [phase, phase + 2.3]) {
    const point = { x: x + Math.cos(angle) * 1.65, y: y + Math.sin(angle) * 1.65 };
    placeOnGrass(doc, pick(random, pastureWoods), point, integer(random, 0, 359), 0.78);
  }
}

function plantPastureMeadows(
  doc: LocationDocument,
  { lot, front }: FarmSite,
  paddocks: readonly Lot[],
  roadY: number,
  random: Random,
): void {
  // Reserve the pens and the approach from each gate to the crossroad.
  const approaches = paddocks.map((pen) =>
    front === 'north'
      ? { ...pen, y: roadY + 1, height: pen.y + pen.height - roadY - 1 }
      : { ...pen, height: roadY - pen.y },
  );
  const fits = (point: Point) => !approaches.some((pen) => overlapsLot(point, 2.5, pen));
  const openArea =
    lot.width * lot.height - paddocks.reduce((area, pen) => area + pen.width * pen.height, 0);
  const limit = Math.min(12, Math.ceil(openArea / 55));
  const patches: Point[] = [];
  for (let i = 0; i < limit; i++) {
    const center = findOpenFarmyardPatch(doc, lot, patches, random, 3.1, true, fits);
    if (!center) break;
    patches.push(center);
    if (random() < 0.48) plantPastureWoodland(doc, center, random);
    else plantFarmyardTree(doc, center, random);
    plantFarmyardFlowers(doc, center, random);
  }
}

export function generateFarm(doc: LocationDocument, random: Random, options: FarmOptions): void {
  const { lots, x, y, edge } = farmSections(doc);
  const fields = boundedInteger(options.fields, 0, 3, 2);
  const hasPasture = options.animals !== 'none' || options.fences;
  const houses = boundedInteger(
    options.houses,
    1,
    farmHouseCapacity(lots, options.barn, fields > 0, hasPasture),
    1,
  );
  const layout = planFarmSites(
    lots.map((lot) => ({ lot, front: lot.y < y ? 'south' : 'north' })),
    houses,
    options.barn,
    fields > 0,
    hasPasture,
    seededRandom((doc.seed ?? '') + '/farm-layout'),
  );
  const field = layout.crops?.lot;
  // Tall beds need a side aisle so each row can be reached from the crossroad.
  const cropAisle =
    field && (field.width >= 6 || (fields > 1 && field.height > field.width))
      ? field.x > x
        ? field.x
        : field.x + field.width - 1
      : undefined;
  paintFarmRoads(
    doc,
    { x, y },
    layout,
    cropAisle,
    seededRandom((doc.seed ?? '') + '/farm-road'),
    edge?.kind === 'wall' ? edge.side : undefined,
  );
  if (edge) buildFarmEdge(doc, edge, { x, y });
  const houseLots = layout.homes.map(({ lot, front }) => ({
    lot: buildFarmhouse(doc, lot, front, random),
    front,
  }));
  const barn = layout.barn && buildBarn(doc, layout.barn, random, options.animals === 'mixed');
  if (field) cropFields(doc, field, cropAisle, fields, random);
  const herds: readonly Herd[] =
    options.animals === 'mixed'
      ? Object.values(farmAnimals)
      : options.animals === 'none'
        ? []
        : [farmAnimals[options.animals]];
  const pasture = layout.pasture;
  const mapSpan = Math.max(doc.width, doc.height);
  const paddockLimit = mapSpan > 40 ? 12 : 18;
  const paddockLots = pasture
    ? splitPaddocks(
        pasture.lot,
        random() < 0.43 ? 1 : herds.length > 1 ? integer(random, 2, herds.length) : 2,
      )
    : [];
  const paddocks =
    pasture && options.fences && mapSpan > 30
      ? paddockLots.map((lot) => compactPaddock(lot, pasture.front, paddockLimit))
      : paddockLots;
  const gateApproaches: Point[] = [];
  for (const [i, paddock] of paddocks.entries()) {
    if (options.fences) {
      const approach = fencePaddock(doc, paddock, paddock.y < y ? 'south' : 'north');
      if (approach) gateApproaches.push(approach);
    }
    if (!herds.length) continue;
    const stock = herds.filter((_, n) => n % paddocks.length === i);
    populatePaddock(doc, paddock, stock.length ? stock : herds, random);
    if (Math.min(paddock.width, paddock.height) >= 4 && random() < 0.55) {
      const point = { x: paddock.x + paddock.width - 0.74, y: paddock.y + paddock.height - 1.17 };
      tryProp(doc, 'wooden-bathtub', point, { scale: 0.8 });
    }
  }
  if (pasture) {
    const blockedLots = [...paddocks, ...doc.rooms];
    if (field) blockedLots.push(field);
    connectPaddockGates(doc, { x, y }, pasture.lot, gateApproaches, blockedLots);
  }
  const fieldLots = [field, layout.pasture?.lot];
  const buildingLots = [...layout.homes.map(({ lot }) => lot), layout.barn?.lot];
  const groveLots: Lot[] = [];
  for (const [index, lot] of lots.entries()) {
    const inSection = (area: Lot | undefined) =>
      area &&
      area.x >= lot.x &&
      area.x < lot.x + lot.width &&
      area.y >= lot.y &&
      area.y < lot.y + lot.height;
    if (fieldLots.some(inSection)) continue;
    if (buildingLots.some(inSection)) groveLots.push(lot);
    else
      growFruitOrchard(
        doc,
        lot,
        { x, y },
        seededRandom((doc.seed ?? '') + '/farm-orchard/' + index),
      );
  }
  for (const house of houseLots) decorateFarmhouse(doc, house, random);
  decorateMeadow(doc, paddocks, random);
  const greenery = seededRandom((doc.seed ?? '') + '/farm-greenery');
  for (const lot of groveLots) growFarmGrove(doc, lot, y, greenery);
  decorateOpenFarmyards(doc, groveLots, barn, y, seededRandom((doc.seed ?? '') + '/farm-yards'));
  fillRemainingFarmyardGaps(doc, groveLots, seededRandom((doc.seed ?? '') + '/farm-yard-meadows'));
  if (pasture && paddocks.some((lot, i) => lot !== paddockLots[i])) {
    plantPastureMeadows(
      doc,
      pasture,
      paddocks,
      y,
      seededRandom((doc.seed ?? '') + '/farm-pasture-meadows'),
    );
  }
}
