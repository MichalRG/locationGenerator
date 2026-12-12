import { addCottageHearth, roomPropPlacement } from './cottage-furnishings';
import { dryGround } from './forest-ground';
import { Lot, pick, Random } from './generation-layout';
import { furnitureSizes, LocationDocument, Point, Prop } from './location';

type Front = 'north' | 'south';

function roomCoordinates(room: Lot, front: Front) {
  const inward = front === 'north' ? -1 : 1;
  const rear = front === 'north' ? room.y + room.height : room.y;
  return (across: number, depth: number): Point => ({
    x: room.x + across,
    y: rear + inward * depth,
  });
}

export function furnishCityDining(
  doc: LocationDocument,
  room: Lot,
  front: Front,
  beds: number,
  random: Random,
  place = roomPropPlacement(doc, room),
  extraCenters: readonly Point[] = [],
): Prop | undefined {
  const { width, height } = room;
  const span = Math.min(width, height);
  const point = roomCoordinates(room, front);
  const kind = beds < 2 && random() < 0.22 ? 'round-table' : 'table';
  const seat = beds < 2 && span >= 4 && random() < 0.55 ? 'chair' : 'stool';
  const tableScale = span <= 2 ? 0.48 : span === 3 ? 0.66 : 0.87;
  const seatScale = span <= 2 ? 0.5 : span === 3 ? 0.66 : 0.82;
  const seatInset = (furnitureSizes[seat].height * seatScale) / 2 + 0.06;
  const desired = beds >= 2 ? (random() < 0.5 ? 4 : 3) : 2;
  const left = random() < 0.5 ? 0.34 : 0.66;
  const centers = [
    point(width * left, height * 0.62),
    point(width * (1 - left), height * 0.62),
    point(width * 0.5, height * 0.52),
    point(width * 0.5, height * 0.72),
    point(width * left, height * 0.45),
    point(width * (1 - left), height * 0.45),
    ...extraCenters,
  ];
  const start = doc.props.length;
  for (let count = desired; count >= (beds >= 2 ? 3 : 1); count--) {
    for (const center of centers) {
      for (const rotation of kind === 'round-table' ? [0] : [0, 90]) {
        const table = place(kind, center, { scale: tableScale, rotation });
        if (!table) continue;
        const size = furnitureSizes[kind];
        const across = ((rotation === 0 ? size.width : size.height) * tableScale) / 2 + seatInset;
        const depth = ((rotation === 0 ? size.height : size.width) * tableScale) / 2 + seatInset;
        let seated = 0;
        for (const slide of [0, -0.3 * tableScale, 0.3 * tableScale]) {
          for (const [dx, dy, facing] of [
            [slide, -depth, 0],
            [slide, depth, 180],
            [-across, slide, 270],
            [across, slide, 90],
          ]) {
            if (
              place(
                seat,
                { x: center.x + dx, y: center.y + dy },
                { scale: seatScale, rotation: facing },
              ) &&
              ++seated === count
            ) {
              place('candle', center, { scale: 0.76 }, table);
              return table;
            }
          }
        }
        doc.props.length = start;
      }
    }
  }
  return undefined;
}

export function furnishCityHome(
  doc: LocationDocument,
  room: Lot,
  front: Front,
  random: Random,
): void {
  // Only nearby geometry can affect the repeated placement checks for this home.
  const left = room.x - 3;
  const right = room.x + room.width + 3;
  const top = room.y - 3;
  const bottom = room.y + room.height + 3;
  const walls = doc.walls.filter(
    ({ start, end }) =>
      Math.min(start.x, end.x) < right &&
      Math.max(start.x, end.x) > left &&
      Math.min(start.y, end.y) < bottom &&
      Math.max(start.y, end.y) > top,
  );
  const ids = new Set(walls.map(({ id }) => id));
  const neighbors = doc.props
    .filter(({ x, y }) => x > left && x < right && y > top && y < bottom)
    .map((prop) => ({ ...prop, id: 'existing-' + prop.id }));
  const start = neighbors.length;
  const local: LocationDocument = {
    ...doc,
    walls,
    doors: doc.doors.filter(({ wallId }) => ids.has(wallId)),
    windows: doc.windows?.filter(({ wallId }) => ids.has(wallId)),
    props: neighbors,
  };
  populateCityHome(local, room, front, random);
  for (const prop of local.props.slice(start)) {
    doc.props.push({ ...prop, id: 'prop-' + doc.props.length });
  }
}

function populateCityHome(doc: LocationDocument, room: Lot, front: Front, random: Random): void {
  const { width, height } = room;
  const span = Math.min(width, height);
  const place = roomPropPlacement(doc, room);
  const point = roomCoordinates(room, front);
  const facing = front === 'north' ? 180 : 0;
  const bedScale = span <= 2 ? 0.58 : span === 3 ? 0.76 : 0.91;
  const bedDepth = 0.15 + (furnitureSizes.bed.height * bedScale) / 2;
  const bedX = 0.15 + (furnitureSizes.bed.width * bedScale) / 2;
  const bedAt = (across: number) =>
    place('bed', point(across, bedDepth), {
      rotation: facing,
      scale: bedScale,
      blanketColor: pick(random, ['#537571', '#805451', '#556984', '#77794d'] as const),
    });
  const fireplace = random() < 0.25;
  const office = random() < 0.25;
  const deskItem = random() < 0.2;
  const rug = random() < 0.2;
  const extraBed = random() < 0.36;

  const bed = bedAt(bedX);
  if (fireplace && span >= 3)
    addCottageHearth(doc, room, random, (point, radius) => dryGround(doc, point, radius));
  const secondBed = bed && span >= 4 && extraBed && bedAt(bedX + bedScale * 0.96 + 0.19);
  if (!furnishCityDining(doc, room, front, secondBed ? 2 : 1, random, place) && secondBed) {
    doc.props.pop();
    furnishCityDining(doc, room, front, 1, random, place);
  }

  const small = span <= 2 ? 0.63 : span === 3 ? 0.8 : 0.94;
  const corners = [
    point(width - 0.7, 0.52),
    point(width - 0.62, height - 0.61),
    point(0.61, height - 0.61),
    point(width - 0.57, height * 0.48),
  ];
  let writingDesk: Prop | undefined;
  if (office) {
    for (const [across, depth] of [
      [width - 0.76, 0.55],
      [0.76, 0.55],
      [width - 0.76, height * 0.46],
    ]) {
      const desk = place('desk', point(across, depth), { scale: small, rotation: facing });
      if (!desk) continue;
      if (
        place('chair', point(across, depth + 0.8 * small), {
          scale: small * 0.88,
          rotation: 180 - facing,
        })
      ) {
        writingDesk = desk;
        if (deskItem)
          place(
            pick(random, ['book', 'scroll', 'inkpot-quill'] as const),
            desk,
            { scale: small * 0.82 },
            desk,
          );
        break;
      }
      doc.props.pop();
    }
  }
  for (const [kind, chance] of [
    ['wardrobe', 0.55],
    ['crate', 0.67],
    ['jug', 0.79],
  ] as const) {
    if (random() < chance)
      corners.some((position) => {
        if (
          kind === 'jug' &&
          writingDesk &&
          Math.hypot(position.x - writingDesk.x, position.y - writingDesk.y) < 0.6
        )
          return false;
        return place(kind, position, { scale: small, rotation: facing });
      });
  }
  if (rug)
    place('carpet', point(width / 2, height * 0.58), {
      scale: span <= 2 ? 0.55 : span === 3 ? 0.77 : 1,
      textileColor: pick(random, ['#974d52', '#506b65', '#67546e'] as const),
    });
  if (random() < 0.23) {
    const side = random() < 0.5 ? 0.43 : width - 0.43;
    place('cobweb', point(side, 0.43), { scale: small * 0.8, rotation: facing });
  }
  if (random() < 0.31) place('dust', point(width * 0.33, height * 0.67), { scale: small * 0.85 });
}
