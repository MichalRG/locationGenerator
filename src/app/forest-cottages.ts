import { CottageAnnexUse, furnishCottage, furnishCottageAnnex } from './cottage-furnishings';
import { fenceEnds, straightFenceSpan } from './fences';
import { dryForestProp, dryGround, placeForestProp } from './forest-ground';
import {
  addBuilding,
  addWall,
  fillLot,
  Lot,
  pick,
  Random,
  seededRandom,
} from './generation-layout';
import { forestCottageLimit } from './generation-options';
import { boundedInteger, LocationDocument, Point, Prop, PropKind, Room } from './location';
import { canPlaceProp } from './placement';

type Front = 'north' | 'south';
type Annex = { room: Room; use: CottageAnnexUse; opensFrom: 'west' | 'east' };
type Cottage = { lot: Lot; room: Room; front: Front; annex?: Annex };
type CottageTarget = { x: number; side?: number; setback?: number };
const cottageFloors = { wood: 'wood', stone: 'flagstone' } as const;
type CottageMaterial = keyof typeof cottageFloors;

function cottageLot(
  doc: LocationDocument,
  trail: readonly number[],
  target: CottageTarget,
  sizes: readonly (readonly [number, number])[],
): Lot | undefined {
  const { width, height, rooms } = doc;
  const margin = Math.min(width, height) <= 10 ? 0 : 1;
  for (const [w, h] of sizes) {
    let best: Lot | undefined;
    let score = Infinity;
    for (let y = margin; y + h <= height - margin; y++) {
      for (let x = margin; x + w <= width - margin; x++) {
        if (
          rooms.some(
            (room) =>
              x < room.x + room.width + 1 &&
              x + w + 1 > room.x &&
              y < room.y + room.height + 1 &&
              y + h + 1 > room.y,
          )
        )
          continue;
        const midX = x + w / 2;
        const road = trail[Math.floor(midX)] + 1;
        const offset = y + h / 2 - road;
        const distance = Math.abs(offset) - h / 2;
        const sidePenalty = target.side && offset * target.side < 0 ? 5 : 0;
        const rank =
          Math.abs(distance - (target.setback ?? 0)) * 1.35 +
          Math.abs(midX - target.x) * (target.side ? 1 : 0.58) +
          sidePenalty;
        if (rank >= score || distance < 0) continue;
        let clear = true;
        for (let row = y; row < y + h && clear; row++)
          for (let col = x; col < x + w && clear; col++)
            clear = dryGround(doc, { x: col + 0.5, y: row + 0.5 }, 0.12);
        if (clear) {
          score = rank;
          best = { x, y, width: w, height: h };
        }
      }
    }
    if (best) return best;
  }
  return undefined;
}

function buildAnnex(
  doc: LocationDocument,
  main: Room,
  front: Front,
  width: number,
  west: boolean,
  use: CottageAnnexUse,
  material: CottageMaterial,
): Annex {
  const joint = west ? main.x : main.x + main.width;
  const partition = doc.walls.find(
    ({ start, end }) =>
      start.x === joint && end.x === joint && start.y === main.y && end.y === main.y + main.height,
  )!;
  const room: Room = {
    id: 'room-' + doc.rooms.length,
    name: use,
    x: west ? joint - width : joint,
    y: main.y,
    width,
    height: main.height,
  };
  const outer = west ? room.x : room.x + room.width;
  const top = room.y;
  const bottom = room.y + room.height;
  const cap = (y: number) =>
    addWall(doc, { x: room.x, y }, { x: room.x + room.width, y }, { material });
  const north = cap(top);
  const south = cap(bottom);
  addWall(doc, { x: outer, y: top }, { x: outer, y: bottom }, { material });
  doc.doors.push({
    id: 'door-' + doc.doors.length,
    wallId: partition.id,
    position: (front === 'south' ? room.height - 0.5 : 0.5) / room.height,
  });
  const windows = (doc.windows ??= []);
  windows.push({
    id: 'window-' + windows.length,
    wallId: (front === 'south' ? north : south).id,
    position: 0.5,
    ...(material === 'wood' && { material: 'wood' as const }),
  });
  doc.rooms.push(room);
  fillLot(doc, room, cottageFloors[material]);
  return { room, use, opensFrom: west ? 'east' : 'west' };
}

function addFencedYard(doc: LocationDocument, { lot, front }: Cottage): number | undefined {
  const { x, y, width, height } = lot;
  const rear = front === 'south' ? y : y + height;
  const behind = front === 'south' ? -1 : 1;
  if (width < 4) return;
  const start = doc.props.length;
  for (const depth of [3.14, 2.45]) {
    const make = (
      kind: PropKind,
      pose: Point & { rotation: number; scale: number },
      index: number,
    ): Prop => ({ id: 'prop-' + (start + index), kind, ...pose });
    const left = make(
      'timber-rail-corner',
      { x: x + 0.61, y: rear + depth * behind, rotation: behind === -1 ? 0 : 270, scale: 0.79 },
      0,
    );
    const right = make(
      'timber-rail-corner',
      { x: x + width - 0.61, y: left.y, rotation: behind === -1 ? 90 : 180, scale: 0.79 },
      1,
    );
    const horizontal = (end: { angle: number }) => end.angle % 180 === 0;
    const a = fenceEnds(left).find(horizontal)!;
    right.y += a.y - fenceEnds(right).find(horizontal)!.y;
    const b = fenceEnds(right).find(horizontal)!;
    const sideLeft = fenceEnds(left).find((end) => !horizontal(end))!;
    const sideRight = fenceEnds(right).find((end) => !horizontal(end))!;
    const nearHouse = rear + 0.39 * behind;
    const gateCenter = (a.x + b.x) / 2;
    const gateLeft = { x: gateCenter - 0.62, y: a.y };
    const gateRight = { x: gateCenter + 0.62, y: a.y };
    const fence = [left, right];
    const span = (from: Point, to: Point, gate = false) => {
      const kind = gate
        ? 'timber-gate'
        : Math.hypot(to.x - from.x, to.y - from.y) >= 1.7
          ? 'long-timber-rail-fence'
          : 'timber-rail-fence';
      fence.push(make(kind, straightFenceSpan(kind, from, to), fence.length));
    };
    span(a, gateLeft);
    span(gateLeft, gateRight, true);
    span(gateRight, b);
    span(sideLeft, { x: sideLeft.x, y: nearHouse });
    span(sideRight, { x: sideRight.x, y: nearHouse });
    const withFence = { ...doc, props: [...doc.props, ...fence] };
    if (fence.every((prop) => dryForestProp(doc, prop) && canPlaceProp(withFence, prop))) {
      doc.props.push(...fence);
      return depth;
    }
  }
  return undefined;
}

function addOutdoorFire(
  doc: LocationDocument,
  { lot, front }: Cottage,
  yard: number | undefined,
  random: Random,
): void {
  const { x, y, width, height } = lot;
  const behind = front === 'south' ? -1 : 1;
  const rear = front === 'south' ? y : y + height;
  const depth = yard ? Math.min(1.69, yard - 0.81) : 1.56;
  const spots = [
    { x: x + width * 0.28, y: rear + depth * behind },
    { x: x + width * 0.72, y: rear + depth * behind },
    { x: x - 1.52, y: y + height * 0.53 },
    { x: x + width + 1.52, y: y + height * 0.53 },
  ];
  const start = doc.props.length;
  const first = Math.floor(random() * spots.length);
  const fire = random() < 0.64 ? 'fire-pit' : 'campfire';
  const phase = random() * Math.PI * 2;
  const branches = ['forked-twig', 'fallen-branch', 'thin-branch'] as const;
  for (let i = 0; i < spots.length; i++) {
    const spot = spots[(first + i) % spots.length];
    if (!placeForestProp(doc, fire, spot, (phase * 180) / Math.PI, 0.94)) continue;
    for (const [j, offset] of [0, 0.64, 1.38, 2.67, 3.74, 4.93].entries()) {
      const angle = phase + offset;
      const gap = j % 2 ? 0.86 : 1.01;
      const point = { x: spot.x + Math.cos(angle) * gap, y: spot.y + Math.sin(angle) * gap };
      placeForestProp(
        doc,
        branches[j % branches.length],
        point,
        ((angle * 180) / Math.PI + 90) % 360,
        0.72,
      );
      if (doc.props.length === start + 4) return;
    }
    if (doc.props.length >= start + 3) return;
    doc.props.length = start;
  }
}

function furnishCottageGrounds(
  doc: LocationDocument,
  cottage: Cottage,
  random: Random,
  details: Random,
): void {
  const { lot, room, front } = cottage;
  const { x, y, width, height } = lot;
  const behind = front === 'south' ? -1 : 1;
  const rear = front === 'south' ? y : y + height;
  const yard = random() < 0.48 ? addFencedYard(doc, cottage) : undefined;
  const side = random() < 0.5 ? -1 : 1;
  if (random() < 0.49 && Math.min(width, height) >= 3) {
    const wing = (direction: number) => ({
      x: direction === -1 ? x - 0.84 : x + width + 0.84,
      y: y + height * 0.5,
    });
    const spots = [wing(side), wing(-side), { x: x + width * 0.73, y: rear + behind * 1.19 }];
    if (yard)
      spots.unshift({
        x: x + width * (side === -1 ? 0.26 : 0.74),
        y: rear + behind * Math.min(yard - 0.87, 1.25),
      });
    const dog = pick(random, [
      'dog',
      'black-dog',
      'golden-dog',
      'spotted-dog',
      'white-dog',
    ] as const);
    for (const spot of spots) {
      const angle = front === 'south' ? 0 : 180;
      if (!placeForestProp(doc, 'wooden-dog-house', spot, angle, 0.82)) continue;
      const nearby = [
        { x: spot.x + side * 0.97, y: spot.y - behind * 0.36 },
        { x: spot.x - side * 0.97, y: spot.y - behind * 0.36 },
        { x: spot.x, y: spot.y - behind * 1.23 },
        { x: spot.x + side * 0.97, y: spot.y + behind * 0.49 },
      ];
      if (nearby.some((point) => placeForestProp(doc, dog, point, (angle + 38) % 360, 0.91))) break;
      doc.props.pop();
    }
  }
  if (random() < 0.64 && width >= 3) {
    const porchY = front === 'south' ? y + height + 0.38 : y - 0.38;
    const positions = [
      {
        x: room.x + (side === -1 ? 1 : room.width - 0.85),
        y: porchY,
        angle: front === 'north' ? 180 : 0,
      },
      { x: x + 1.17, y: rear + behind * 0.44, angle: front === 'south' ? 180 : 0 },
      { x: x + width - 1.13, y: rear + behind * 0.44, angle: front === 'south' ? 180 : 0 },
      { x: x - 0.47, y: y + height * 0.71, angle: 90 },
      { x: x + width + 0.47, y: y + height * 0.33, angle: 270 },
    ];
    positions.some(({ x, y, angle }) => placeForestProp(doc, 'bench', { x, y }, angle, 0.93));
  }
  if (width >= 3 && details() < 0.36) addOutdoorFire(doc, cottage, yard, details);
}

export function generateForestCottages(
  doc: LocationDocument,
  trail: readonly number[],
  requested: number,
  random: Random,
  distributed: boolean,
): void {
  const { width, height } = doc;
  const limit = forestCottageLimit(width, height);
  const count = boundedInteger(requested, 0, limit, 0);
  const compactPair = count === 2 && Math.max(width, height) <= 10;
  const standardTargets = compactPair ? [0.12, 0.53] : [0.37, 0.77];
  const spacing = seededRandom(doc.seed + '/cottage-lots');
  const clusterCenter = 0.36 + spacing() * 0.28;
  const firstSide = spacing() < 0.5 ? -1 : 1;
  const sizes = compactPair
    ? ([[2, 2]] as const)
    : ([
        [5, 4],
        [4, 3],
        [3, 3],
        [2, 2],
      ] as const);
  const cottages: Cottage[] = [];
  const details = seededRandom(doc.seed + '/cottage-details');
  for (let i = 0; i < count; i++) {
    const position = (i + 0.5 + (spacing() - 0.5) * 0.45) / count - 0.5;
    const groupedX = limit > 2 ? clusterCenter + position * 0.36 : standardTargets[i];
    const target: CottageTarget = distributed
      ? {
          x: width * (0.5 + position * 0.94),
          side: i % 2 === 0 ? firstSide : -firstSide,
          setback: 1 + spacing() * 2.5,
        }
      : { x: width * groupedX };
    const extended = Math.min(doc.width, doc.height) >= 13 && random() < 0.35;
    const use = extended ? pick(random, ['Storeroom', 'Office'] as const) : undefined;
    const annexWidth = use === 'Office' ? 4 : 3;
    const wide = use && cottageLot(doc, trail, target, [[5 + annexWidth, 4]]);
    const lot = wide || cottageLot(doc, trail, target, sizes);
    if (!lot) break;
    const west = !!wide && random() < 0.5;
    const main = wide ? { ...lot, x: west ? lot.x + annexWidth : lot.x, width: 5 } : lot;
    const front = lot.y < trail[Math.floor(lot.x + lot.width / 2)] ? 'south' : 'north';
    const material = details() < 0.1 ? 'stone' : 'wood';
    const room = addBuilding(doc, main, { front, material, floor: cottageFloors[material] });
    room.name = 'Cottage';
    const annex =
      wide && use ? buildAnnex(doc, room, front, annexWidth, west, use, material) : undefined;
    cottages.push({ lot, room, front, annex });
  }
  for (const { room, front, annex } of cottages) {
    furnishCottage(doc, room, front, random, (point, radius) => dryGround(doc, point, radius));
    if (annex) furnishCottageAnnex(doc, annex.room, annex.use, annex.opensFrom, front, random);
  }
  for (const cottage of cottages) furnishCottageGrounds(doc, cottage, random, details);
}
