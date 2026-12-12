import { addPortLighthouse } from './city-lighthouse';
import { CityRiverPlan, paintCityRiver, riverAt } from './city-river';
import { roomPropPlacement } from './cottage-furnishings';
import { stockStorageRoom } from './storage-furnishings';
import { hitsFloor } from './floors';
import {
  addBuilding,
  addLantern,
  addWall,
  crossroadLots,
  fillLot,
  Lot,
  overlaps,
  pick,
  Random,
  seededRandom,
  tryProp,
} from './generation-layout';
import {
  LocationDocument,
  minPropScale,
  rectangularPropSize,
  stairSize,
  wallPoint,
} from './location';
import { paintWaterStroke } from './water-art';

export function planCityPort(doc: LocationDocument, random: Random) {
  const east = random() < 0.5;
  const span = east ? doc.width : doc.height;
  const seaDepth = Math.min(span - 6, Math.round(span * 0.24));
  const shore = span - seaDepth;
  const wharfDepth = Math.min(shore - 6, seaDepth >= 5 ? 3 : seaDepth >= 3 ? 2 : 0);
  const cityEdge = shore - wharfDepth;
  const citySize = east
    ? { width: cityEdge, height: doc.height }
    : { width: doc.width, height: cityEdge };
  const streetWidth = Math.min(citySize.width, citySize.height) >= 15 ? 2 : 1;
  const streets = crossroadLots(citySize, 0, streetWidth);
  const centerLine = east ? streets.y : streets.x;
  const coastLength = east ? doc.height : doc.width;
  const quayHalf = Math.min(
    12,
    Math.floor((coastLength - streetWidth) / 2),
    Math.round(coastLength * 0.31),
  );
  const quayStart = centerLine - quayHalf;
  const quayEnd = centerLine + streetWidth + quayHalf;
  const point = (along: number, across: number) =>
    east ? { x: across, y: along } : { x: along, y: across };
  const strip = (along: number, across: number, length: number, breadth: number): Lot => ({
    ...point(along, across),
    width: east ? breadth : length,
    height: east ? length : breadth,
  });
  const center = centerLine + streetWidth / 2;
  const side = seededRandom((doc.seed ?? '') + '/fishing-landing')() < 0.5 ? -1 : 1;
  const offset = Math.min(quayHalf + 2.3, center - 3.25, coastLength - center - 3.25);
  const fishingLanding =
    wharfDepth >= 2 && offset >= 4.7
      ? ({
          side,
          along: Math.floor(center + side * offset) + 0.5,
          reach: Math.min(3.2, seaDepth * 0.44),
        } as const)
      : undefined;
  return {
    east,
    citySize,
    cityEdge,
    shore,
    seaDepth,
    wharfDepth,
    streetWidth,
    centerLine,
    coastLength,
    quayStart,
    quayEnd,
    quayHalf,
    point,
    strip,
    fishingLanding,
  };
}

export type CityPortPlan = ReturnType<typeof planCityPort>;

function addQuayBeachStairs(doc: LocationDocument, plan: CityPortPlan, beach: -1 | 1): void {
  const { east, cityEdge, shore, wharfDepth, quayStart, quayEnd, point } = plan;
  const terrainAt = (along: number, across: number) => {
    const { x, y } = point(along, across);
    return x >= 0 && x < doc.width && y >= 0 && y < doc.height
      ? doc.terrain[Math.floor(y) * doc.width + Math.floor(x)]
      : undefined;
  };
  const edge = beach < 0 ? quayStart : quayEnd;
  const rotation = east ? (beach < 0 ? 180 : 0) : beach < 0 ? 90 : 270;
  const center = edge + beach * 0.19;
  const locations = [
    { scale: 0.66, across: shore - 0.88 },
    ...[0.48, 0.62, 0.33, 0.22, 0.7].map((fraction) => ({
      scale: wharfDepth >= 3 ? 0.82 : 0.66,
      across: cityEdge + wharfDepth * fraction,
    })),
  ];
  for (const { scale, across } of locations) {
    const halfRun = (stairSize.height * scale) / 2;
    const halfWidth = (stairSize.width * scale) / 2;
    const foot = center + beach * (halfRun + 0.19);
    const head = center - beach * (halfRun + 0.19);
    if (across - halfWidth < cityEdge + 0.1 || across + halfWidth > shore - 0.45) continue;
    const beachTile = terrainAt(foot, across);
    if (terrainAt(head, across) !== 'flagstone' || (beachTile !== 'sand' && beachTile !== 'dirt'))
      continue;
    const stairway = [head, center, foot].flatMap((along) =>
      [across - halfWidth, across, across + halfWidth].map((depth) => point(along, depth)),
    );
    if (doc.floors?.some((floor) => stairway.some((position) => hitsFloor(floor, position))))
      continue;
    if (tryProp(doc, 'stone-stairs', point(center, across), { rotation, scale })) return;
  }
}

function addShipbuildingPier(
  doc: LocationDocument,
  plan: CityPortPlan,
  harborCenter: number,
  harborHalfWidth: number,
): Lot | undefined {
  const { east, shore, seaDepth, quayHalf, quayEnd, fishingLanding, point, strip } = plan;
  const inner = harborCenter + harborHalfWidth + 0.26;
  const outer = Math.min(
    quayEnd - 0.38,
    fishingLanding?.side === 1 ? fishingLanding.along - 0.98 : quayEnd,
  );
  const hullWidth = rectangularPropSize('wooden-boat-frame')!.width;
  const scale = Math.min(0.95, (outer - inner - 1.15) / hullWidth);
  if (scale < 0.55) return;
  const halfWidth = (hullWidth * scale + 1.15) / 2;
  const center = Math.max(
    inner + halfWidth,
    Math.min(harborCenter + quayHalf * 0.57, outer - halfWidth),
  );
  const rotation = east ? 90 : 0;
  if (!tryProp(doc, 'wooden-boat-frame', point(center, shore + 0.14), { rotation, scale })) return;

  const first = center - halfWidth;
  const last = center + halfWidth;
  const start = shore - 1.54;
  const tip = shore + Math.min(1.34, seaDepth * 0.41);
  (doc.floors ??= []).push({
    id: 'floor-shipbuilding-pier',
    material: 'wood',
    holes: [],
    outline: [point(first, start), point(last, start), point(last, tip), point(first, tip)],
  });
  for (const offset of [first + 0.12, center - halfWidth / 3, center + halfWidth / 3, last - 0.12])
    tryProp(doc, 'dock-piling', point(offset, tip - 0.12));
  for (const side of [-1, 1]) {
    tryProp(doc, 'dock-piling', point(center + side * (halfWidth - 0.12), shore + 0.25));
    tryProp(doc, 'firewood-pile', point(center + side * halfWidth * 0.58, shore - 1.05), {
      rotation,
      scale: 1.02,
    });
  }
  return strip(first, start, last - first, tip - start);
}

export function addHarborWarehouses(
  doc: LocationDocument,
  plan: CityPortPlan,
  lanterns: boolean,
  riverbanks: readonly Lot[] = [],
): Lot[] {
  const { cityEdge, centerLine, streetWidth, wharfDepth, coastLength, point, strip } = plan;
  const width = Math.min(6, Math.floor((coastLength - streetWidth) / 2) - 5);
  if (width < 3 || wharfDepth < 2 || cityEdge < 10) return [];
  const depth = cityEdge >= 20 ? 4 : 3;
  const rear = cityEdge - depth;
  const stone = { material: 'stone' as const };
  const lots: Lot[] = [];
  for (const start of [centerLine - 2 - width, centerLine + streetWidth + 2]) {
    const end = start + width;
    const lot = strip(start, rear, width, depth);
    if (riverbanks.some((bank) => overlaps(lot, bank))) continue;
    const doorWall = addWall(doc, point(start, cityEdge), point(end, cityEdge), stone);
    addWall(doc, point(start, rear), point(end, rear), stone);
    for (const edge of [start, end]) addWall(doc, point(edge, rear), point(edge, cityEdge), stone);
    doc.doors.push({
      id: 'door-' + doc.doors.length,
      wallId: doorWall.id,
      position: 0.5,
      double: true,
    });
    lots.push(lot);
    doc.rooms.push({ ...lot, id: 'room-' + doc.rooms.length, name: 'Harbour warehouse' });
    fillLot(doc, lot, 'wood');

    const place = roomPropPlacement(doc, lot);
    if (lanterns) place('wall-lantern', point(start + width / 2, rear + 0.25), { scale: 0.86 });
    stockStorageRoom(doc, lot, place, { theme: 'cargo' });
  }
  return lots;
}

export function addFishingCottages(
  doc: LocationDocument,
  plan: CityPortPlan,
  occupied: Lot[],
  square: Lot,
  margin: number,
  lanterns: boolean,
): void {
  const { east, cityEdge, centerLine, streetWidth, wharfDepth, coastLength, quayStart, quayEnd } =
    plan;
  if (wharfDepth < 2 || cityEdge < 10) return;
  const { point, strip } = plan;
  const random = seededRandom((doc.seed ?? '') + '/fishing-cottages');
  const width = 3;
  const depth = cityEdge >= 18 ? 4 : 3;
  const crossStreet = Math.floor((cityEdge - streetWidth) / 2);
  const available = (start: number, rear: number, lot: Lot) =>
    start >= margin &&
    start + width <= coastLength - margin &&
    rear >= margin &&
    (rear >= crossStreet + streetWidth || rear + depth <= crossStreet) &&
    !overlaps(lot, square) &&
    occupied.every((other) => !overlaps(lot, other, 0.12));

  for (const side of [-1, 1]) {
    const coastalStart =
      side < 0
        ? Math.max(margin, quayStart - 1)
        : Math.min(coastLength - margin - width, quayEnd + 1 - width);
    const rear = cityEdge - depth;
    const waterfront = strip(coastalStart, rear, width, depth);
    if (available(coastalStart, rear, waterfront)) {
      buildCottage(coastalStart, rear, waterfront, east ? 'east' : 'south');
      continue;
    }

    // Narrow waterfronts use a second row with doors opening onto the pier's approach road.
    const waterfrontRow = Math.max(crossStreet + streetWidth, rear - (cityEdge >= 20 ? 4 : 3) - 1);
    const inland = [waterfrontRow, crossStreet - depth]
      .flatMap((rear) =>
        [2, 3, 4, 5].map((gap) => {
          const start = side < 0 ? centerLine - gap - width : centerLine + streetWidth + gap;
          const entrance = side < 0 ? start + width : centerLine + streetWidth;
          const doorway = rear + Math.floor(depth / 2);
          return {
            start,
            rear,
            entrance,
            doorway,
            gap,
            lot: strip(start, rear, width, depth),
            approach: strip(entrance, doorway, gap, 1),
          };
        }),
      )
      .find(
        ({ start, rear, lot, approach }) =>
          available(start, rear, lot) && occupied.every((other) => !overlaps(approach, other)),
      );
    if (!inland) continue;
    const [leading, trailing] = east ? (['south', 'north'] as const) : (['east', 'west'] as const);
    buildCottage(inland.start, inland.rear, inland.lot, side < 0 ? leading : trailing);
    occupied.push(inland.approach);
    for (let along = inland.entrance; along < inland.entrance + inland.gap; along++) {
      const { x, y } = point(along, inland.doorway);
      if (doc.terrain[y * doc.width + x] === 'grass')
        doc.terrain[y * doc.width + x] = 'stone-track';
    }
  }

  function buildCottage(
    start: number,
    rear: number,
    lot: Lot,
    front: 'north' | 'south' | 'east' | 'west',
  ) {
    const material = random() < 0.28 ? 'stone' : 'wood';
    const room = addBuilding(doc, lot, { front, material, floor: 'wood' });
    room.name = "Fisher's cottage";
    occupied.push(lot);
    const place = roomPropPlacement(doc, lot);
    const farSide =
      front === (east ? 'east' : 'south') ? random() < 0.5 : front === (east ? 'north' : 'west');
    const bedSide = farSide ? width - 0.68 : 0.68;
    const otherSide = width - bedSide;
    const rotation = east ? 90 : 0;
    place('bed', point(start + bedSide, rear + 1.16), {
      rotation,
      scale: 0.86,
      blanketColor: pick(random, ['#50787d', '#777d55', '#8a6552']),
    });
    const tableSpot = point(start + otherSide, rear + 0.64);
    const table = place('round-table', tableSpot, { scale: 0.75 });
    if (table) {
      if (lanterns) place('candle', tableSpot, {}, table);
      place('stool', point(start + otherSide, rear + 1.41), { scale: 0.85 });
    }
    place('barrel', point(start + bedSide, rear + depth - 0.57), { scale: 0.82 });
    place(
      pick(random, ['rolled-fishing-nets', 'bundled-fishing-net', 'fish-trap'] as const),
      point(start + otherSide, rear + depth - 0.65),
      { rotation: random() < 0.5 ? 0 : rotation, scale: 0.85 },
    );
  }
}

function addFishingLanding(
  doc: LocationDocument,
  plan: CityPortPlan,
  lanterns: boolean,
  river?: CityRiverPlan,
): Lot | undefined {
  const {
    east,
    cityEdge,
    shore,
    wharfDepth,
    coastLength,
    quayStart,
    quayEnd,
    point,
    strip,
    fishingLanding,
  } = plan;
  if (!fishingLanding) return;
  const { along, reach, side } = fishingLanding;
  const halfWidth = 0.65;
  const start = shore - 0.91;
  const tip = shore + reach;
  const deck = strip(along - halfWidth, start, 2 * halfWidth, tip - start);
  (doc.floors ??= []).push({
    id: 'floor-fishing-pier',
    material: 'wood',
    holes: [],
    outline: [
      point(along - halfWidth, start),
      point(along + halfWidth, start),
      point(along + halfWidth, tip),
      point(along - halfWidth, tip),
    ],
  });
  if (river && riverAt(river, point(along, start))) {
    const quay = side < 0 ? quayStart + 0.22 : quayEnd - 0.22;
    doc.floors.push({
      id: 'floor-fishing-pier-access',
      material: 'wood',
      holes: [],
      outline: [
        point(quay, start),
        point(along, start),
        point(along, start + 0.84),
        point(quay, start + 0.84),
      ],
    });
  }
  const firstTile = Math.min(Math.floor(along), quayEnd - 1);
  const lastTile = Math.max(Math.floor(along), quayStart);
  for (let tile = firstTile; tile <= lastTile; tile++) {
    const { x, y } = point(tile, shore - 1);
    if (doc.terrain[y * doc.width + x] === 'sand') doc.terrain[y * doc.width + x] = 'dirt';
  }
  tryProp(doc, 'rowboat', point(along + side * 1.29, shore + Math.max(1.05, reach - 0.82)), {
    scale: 0.83,
    rotation: east ? 90 : 0,
  });
  tryProp(doc, 'fish-trap', point(along - side * 0.31, tip - 0.43), {
    scale: 0.7,
    rotation: east ? 90 : 0,
  });
  if (lanterns) addLantern(doc, point(along + side * 0.31, tip - 0.39), 93);
  addQuayBeachStairs(doc, plan, side);

  const frontage = doc.doors.flatMap((door) => {
    const wall = doc.walls.find(({ id }) => id === door.wallId);
    if (!wall) return [];
    const position = wallPoint(wall, door.position);
    return (east ? position.x : position.y) === cityEdge
      ? [{ along: east ? position.y : position.x, clear: door.double ? 0.92 : 0.59 }]
      : [];
  });
  const clearFrontage = (offset: number, halfSpan: number) =>
    offset - halfSpan >= 1.8 &&
    offset + halfSpan <= coastLength - 1.8 &&
    frontage.every((door) => Math.abs(offset - door.along) > halfSpan + door.clear);
  const clear = (offset: number, halfSpan: number) =>
    Math.abs(offset - along) > halfSpan + halfWidth && clearFrontage(offset, halfSpan);
  const dryBeach = (offset: number, across: number, span: number, breadth: number) => {
    const footprint = strip(offset - span / 2, across - breadth / 2, span, breadth);
    return !river?.reserved.some((bank) => overlaps(footprint, bank));
  };
  const coastRotation = east ? 270 : 0;
  let tents = 0;
  const tentSites = [
    2.05, 3.9, 0.85, 0, -0.85, -0.65, -1.05, -2.05, -3.25, -4.35, -4.8, -5.7, 5.7, 1.05,
  ];
  for (const tent of ['small-canvas-tent', 'canvas-lean-to', 'small-canvas-tent'] as const) {
    const size = rectangularPropSize(tent)!;
    const fullScale = wharfDepth >= 3 ? 0.94 : 0.73;
    for (const [scale, inlandInset] of [
      [fullScale, 1.08],
      [fullScale * 0.8, 1.08],
      [fullScale * 0.6, 0.68],
    ]) {
      const length = size.height * scale;
      const across = Math.min(cityEdge + inlandInset, shore - 0.58 - length / 2);
      if (
        tentSites.some((distance) => {
          const offset = along + side * distance;
          return (
            clearFrontage(offset, (size.width * scale) / 2) &&
            dryBeach(offset, across, size.width * scale, length) &&
            tryProp(doc, tent, point(offset, across), { scale, rotation: coastRotation })
          );
        })
      ) {
        tents++;
        break;
      }
    }
    if (tents === 2) break;
  }
  if (tents > 0) {
    for (const distance of [1.32, -1.32, 3.1, -3.1, 4.7, -4.7]) {
      const offset = along + side * distance;
      if (
        clear(offset, 0.38) &&
        dryBeach(offset, shore - 1.07, 0.76, 0.76) &&
        tryProp(doc, 'campfire', point(offset, shore - 1.07), {
          scale: 0.82,
          lit: lanterns,
        })
      )
        break;
    }
    for (const distance of [2.6, -2.6, 4.45, -4.45]) {
      const offset = along + side * distance;
      if (
        clear(offset, 0.42) &&
        dryBeach(offset, shore - 1.08, 0.84, 0.6) &&
        tryProp(doc, 'rolled-fishing-nets', point(offset, shore - 1.08), {
          scale: 0.78,
          rotation: coastRotation,
        })
      )
        break;
    }
  }
  return deck;
}

export function addCityHarbor(
  doc: LocationDocument,
  plan: CityPortPlan,
  random: Random,
  lanterns: boolean,
  river?: CityRiverPlan,
): void {
  const {
    east,
    cityEdge,
    shore,
    seaDepth,
    wharfDepth,
    streetWidth,
    centerLine,
    coastLength,
    quayStart,
    quayEnd,
    quayHalf,
    point,
    strip,
  } = plan;
  const center = centerLine + streetWidth / 2;
  fillLot(doc, strip(0, shore, coastLength, seaDepth), 'water');
  if (wharfDepth > 0) {
    fillLot(doc, strip(0, cityEdge, coastLength, wharfDepth), 'sand');
    fillLot(doc, strip(quayStart, cityEdge, quayEnd - quayStart, wharfDepth), 'flagstone');
    fillLot(doc, strip(centerLine, cityEdge, streetWidth, wharfDepth), 'stone-track');
  }
  if (river) paintCityRiver(doc, river);
  if (wharfDepth >= 2) {
    const phase = random() * Math.PI * 2;
    for (const [start, end] of [
      [0, quayStart - 0.5],
      [quayEnd + 0.5, coastLength],
    ]) {
      for (let along = start; along < end; along += 2) {
        const waterline = (offset: number) =>
          point(offset, shore + 0.17 * Math.sin(offset * 0.53 + phase));
        doc.water =
          paintWaterStroke(doc, waterline(along), waterline(Math.min(end, along + 2)), 0.56) ??
          doc.water;
      }
    }
  }

  const halfWidth = streetWidth === 2 ? 0.92 : 0.58;
  const reach = Math.min(5.4, seaDepth * 0.54);
  const tip = shore + reach;
  const headWidth = Math.min(seaDepth >= 4 ? 3.32 : 1.68, coastLength / 2 - 0.5);
  const head = tip - Math.min(1.05, reach * 0.48);
  const deckStart = shore - 0.25;
  const outline = [
    [-halfWidth, deckStart],
    [halfWidth, deckStart],
    [halfWidth, head],
    [headWidth, head],
    [headWidth, tip],
    [-headWidth, tip],
    [-headWidth, head],
    [-halfWidth, head],
  ].map(([across, depth]) => point(center + across, depth));
  (doc.floors ??= []).push({ id: 'floor-harbor-pier', material: 'wood', outline, holes: [] });

  const barge = rectangularPropSize('cargo-barge')!;
  const boatScale = Math.min(
    1,
    (coastLength - 1) / barge.width,
    (seaDepth - reach - 0.24) / barge.height,
  );
  if (boatScale >= minPropScale)
    tryProp(doc, 'cargo-barge', point(center, tip + 0.15 + (barge.height * boatScale) / 2), {
      rotation: east ? 90 : 0,
      scale: boatScale,
    });

  let shipbuildingPier: Lot | undefined;
  if (wharfDepth >= 2) {
    const craneScale = Math.min(1, wharfDepth * 0.29);
    const frameScale = Math.min(0.9, (quayHalf - 0.8) / 4.5);
    tryProp(doc, 'dock-crane', point(center - Math.min(4.5, quayHalf * 0.65), shore - 0.63), {
      rotation: east ? 0 : 90,
      scale: craneScale,
    });
    shipbuildingPier = addShipbuildingPier(doc, plan, center, halfWidth);
    if (!shipbuildingPier && frameScale >= minPropScale)
      tryProp(
        doc,
        'wooden-boat-frame',
        point(center + quayHalf * 0.57, shore - (wharfDepth >= 3 ? 0.92 : 0.78)),
        {
          rotation: east ? 90 : 0,
          scale: frameScale,
        },
      );
    for (const side of [-1, 1]) {
      tryProp(doc, 'barrel', point(center + side * (headWidth - 0.42), tip - 0.42), {
        scale: 0.82,
      });
      if (lanterns) addLantern(doc, point(center + side * (quayHalf - 0.8), cityEdge + 0.52), 126);
    }
    tryProp(doc, 'crate', point(center - 1.85, cityEdge + 0.61), { scale: 0.87 });
  }
  if (lanterns) addLantern(doc, point(center + headWidth - 1.15, (head + tip) / 2), 135);

  if (wharfDepth >= 2 && quayHalf >= 3) {
    for (const [side, kind] of [
      [-1, pick(random, ['fishing-net-posts', 'fishing-net-rack'] as const)],
      [1, pick(random, ['spread-fishing-net', 'tangled-fishing-net'] as const)],
    ] as const) {
      const offset = quayHalf >= 9 ? quayHalf - 2.4 : 2.85;
      tryProp(doc, kind, point(center + side * offset, shore - 0.66), {
        rotation: east ? 90 : 0,
        scale: wharfDepth >= 3 ? 0.95 : 0.72,
      });
      if (quayHalf >= 6) {
        const trap = pick(random, ['fish-trap', 'woven-fish-trap', 'hoop-fishing-net'] as const);
        for (const inset of [0.85, 0.45])
          if (
            tryProp(doc, trap, point(center + side * (quayHalf - inset), shore - 0.66), {
              rotation: east ? 90 : 0,
              scale: 0.92,
            })
          )
            break;
      }
    }
  }

  if (seaDepth < 3) return;
  const campSide = plan.fishingLanding?.side;
  const fishingPier = addFishingLanding(doc, plan, lanterns, river);
  for (const [side, kind] of [
    [-1, 'rowboat'],
    [1, 'sailboat'],
  ] as const) {
    const scale = 0.83 + random() * 0.14;
    const size = rectangularPropSize(kind)!;
    const clearance = headWidth + (size.height * scale) / 2 + 0.25;
    const offset = Math.max(clearance, quayHalf * 0.52);
    const along = center + side * offset;
    const rotation = (east ? 0 : 90) + (side > 0 ? 180 : 0);
    const berth = shore + (size.width * scale) / 2 + 0.48;
    for (const distance of [0, 0.65, 1.25])
      if (placeBoat(kind, along, berth + distance, rotation, scale)) break;
    if (quayHalf >= 9)
      placeBoat(
        'rowboat',
        along + side * 3,
        berth + 0.32,
        (rotation + 180) % 360,
        0.77 + random() * 0.16,
      );
  }
  if (wharfDepth >= 2) {
    addPortLighthouse(doc, plan, lanterns);
    if (campSide !== -1) addQuayBeachStairs(doc, plan, -1);
    if (campSide !== 1) addQuayBeachStairs(doc, plan, 1);
  }

  function placeBoat(
    kind: 'rowboat' | 'sailboat',
    along: number,
    berth: number,
    rotation: number,
    scale: number,
  ) {
    const size = rectangularPropSize(kind)!;
    const length = size.height * scale;
    const beam = size.width * scale;
    const hull = strip(along - length / 2, berth - beam / 2, length, beam);
    return (
      (!fishingPier || !overlaps(hull, fishingPier, 0.12)) &&
      (!shipbuildingPier || !overlaps(hull, shipbuildingPier, 0.12)) &&
      tryProp(doc, kind, point(along, berth), { rotation, scale })
    );
  }
}
