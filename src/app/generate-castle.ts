import {
  CastlePlan,
  CastleSection,
  layOutCastlePrison,
  layOutCastleSection,
  layOutRoyalWing,
  layOutStableYard,
  RoomUse,
  Space,
  variedRanges,
} from './castle-wing-layout';
import { furnishCastleRoom } from './castle-furnishings';
import { roomPropPlacement } from './cottage-furnishings';
import { hitsRoom } from './floors';
import {
  addProp,
  addWall,
  fillLot,
  integer,
  Lot,
  lotCenter,
  pick,
  Random,
  seededRandom,
} from './generation-layout';
import { CastleOptions } from './generation-options';
import {
  blankLocation,
  bridgeSize,
  DoorMaterial,
  LocationDocument,
  generatedCityWallThickness,
  isStair,
  Point,
  Prop,
  Terrain,
  Wall,
} from './location';
import { StorageTheme } from './storage-furnishings';

const stone = { material: 'stone' } as const;
const partition = { ...stone, thickness: 0.26 };
const entranceTurns = { north: 0, east: 90, south: 180, west: 270 } as const;

const floors: Partial<Record<RoomUse, Terrain>> = {
  Courtyard: 'grass',
  'Royal garden': 'grass',
  'Stable yard': 'grass',
  'Stable barn': 'dirt',
  'Royal gallery': 'stone',
  'Royal sitting room': 'wood',
  'Service passage': 'stone',
  'State gallery': 'stone',
  'Drill yard': 'dirt',
  Bathhouse: 'stone',
  'Noble chamber': 'wood',
  'Torture chamber': 'dark-stone',
  Administration: 'wood',
  Kitchen: 'flagstone',
  'Royal chamber': 'wood',
  'Guest chamber': 'wood',
  'Servants’ quarters': 'wood',
  Library: 'wood',
  Treasury: 'dark-stone',
  Prison: 'dark-stone',
  'Prison entrance': 'dark-stone',
  'Prison cell': 'dark-stone',
  Gatehouse: 'stone',
  Gallery: 'stone',
};

function ranges(start: number, length: number, count: number): [number, number][] {
  return Array.from({ length: count }, (_, i) => [
    start + Math.floor((i * length) / count),
    start + Math.floor(((i + 1) * length) / count),
  ]);
}

function joinKey(a: number, b: number): string {
  return Math.min(a, b) + ':' + Math.max(a, b);
}

function needsSidePrison(width: number, rearDepth: number): boolean {
  return width >= 16 && width < 23 && rearDepth >= 13;
}

function layOutGroupedRear(
  doc: LocationDocument,
  keep: Lot,
  entrance: Space,
  hallLeft: number,
  hallWidth: number,
  serviceOnWest: boolean,
  random: Random,
  plan: CastlePlan,
): void {
  const { x, y, width, height } = keep;
  const rear = entrance.y + entrance.height;
  const bottom = y + height;
  const available = bottom - rear;
  const sidePrison = needsSidePrison(width, available);
  const privateDepth = Math.min(
    11,
    available - (sidePrison ? 10 : 5),
    Math.max(6, Math.round(available * (0.29 + random() * 0.1))),
  );
  const privateTop = bottom - privateDepth;
  const crossDepth = available - privateDepth >= (sidePrison ? 11 : 8) ? 2 : 1;
  const crossTop = privateTop - crossDepth;
  const cross = plan.add('Gallery', x, crossTop, x + width, privateTop);
  const publicDepth = crossTop - rear;
  const hallRight = hallLeft + hallWidth;
  const aisle = width >= 25 ? 2 : 1;
  const west = plan.add('Gallery', hallLeft - aisle, rear, hallLeft, crossTop);
  const east = plan.add('Gallery', hallRight, rear, hallRight + aisle, crossTop);
  for (const gallery of [west, east]) {
    plan.connect(gallery, entrance);
    plan.connect(gallery, cross);
  }
  const firstDepth = publicDepth >= 30 ? Math.max(19, Math.floor(publicDepth * 0.63)) : publicDepth;
  const audience = plan.add('Audience hall', hallLeft, rear, hallRight, rear + firstDepth);
  plan.connect(audience, entrance, true);
  if (firstDepth >= 4) {
    plan.connect(audience, west);
    plan.connect(audience, east);
  }
  const remaining = publicDepth - firstDepth;
  if (remaining > 0) {
    const rooms = variedRanges(
      rear + firstDepth,
      remaining,
      Math.max(1, Math.round(remaining / 8)),
      4,
      random,
    );
    for (const [top, end] of rooms) {
      const hall = plan.add('Council chamber', hallLeft, top, hallRight, end);
      plan.connect(hall, west, true);
      plan.connect(hall, east, true);
      if (end === crossTop) plan.connect(hall, cross, true);
    }
  }

  const household: CastleSection = {
    passage: 'Service passage',
    rooms: [
      'Workshop',
      'Servants’ quarters',
      'Storeroom',
      'Guest chamber',
      'Falconry',
      'Bathhouse',
    ],
    additional: ['Storeroom', 'Servants’ quarters', 'Guest chamber', 'Bathhouse'],
    next: 0,
  };
  const state: CastleSection = {
    passage: 'State gallery',
    rooms: [
      'War room',
      'Administration',
      'Library',
      'Treasury',
      'Chapel',
      'Council chamber',
      'Armoury',
      'Alchemist’s chamber',
      'Observatory',
      'Torture chamber',
    ],
    additional: ['Library', 'Administration', 'Guardroom', 'Armoury', 'Treasury'],
    next: 0,
  };
  const westSection = serviceOnWest ? household : state;
  const eastSection = serviceOnWest ? state : household;
  const westBounds = { x, y: rear, width: west.x - x, height: publicDepth };
  const eastBounds = {
    x: east.x + east.width,
    y: rear,
    width: x + width - east.x - east.width,
    height: publicDepth,
  };
  const serviceBounds = serviceOnWest ? westBounds : eastBounds;
  if (sidePrison) {
    const stateBounds = serviceOnWest ? eastBounds : westBounds;
    const prisonX = serviceOnWest ? stateBounds.x + stateBounds.width - 5 : stateBounds.x;
    const prisonLength = Math.min(publicDepth, 13);
    layOutCastlePrison(
      { x: prisonX, y: rear, width: 5, height: prisonLength },
      entrance,
      plan,
      true,
    );
    if (prisonLength < publicDepth) {
      const guardroom = plan.add('Guardroom', prisonX, rear + prisonLength, prisonX + 5, crossTop);
      plan.connect(guardroom, cross);
    }
    if (!serviceOnWest) stateBounds.x += 5;
    stateBounds.width -= 5;
  }
  if (serviceBounds.width >= 8 && publicDepth >= 7) {
    const hallSpan = Math.min(7, serviceBounds.width - 3);
    const hallX = serviceOnWest ? west.x - hallSpan : serviceBounds.x;
    const greatHall = plan.add('Great hall', hallX, rear, hallX + hallSpan, crossTop);
    plan.connect(greatHall, entrance, true);
    plan.connect(greatHall, serviceOnWest ? west : east, true);
    if (!serviceOnWest) serviceBounds.x += hallSpan;
    serviceBounds.width -= hallSpan;
  } else {
    household.rooms = ['Great hall', ...household.rooms];
  }
  layOutCastleSection(westBounds, entrance, plan, random, westSection, keep, cross);
  layOutCastleSection(eastBounds, entrance, plan, random, eastSection, keep, cross);

  const targetWidth = Math.min(23, Math.max(13, Math.round(width * 0.34) + integer(random, -2, 2)));
  const privateWidth = width - targetWidth >= 5 ? targetWidth : width;
  const spare = width - privateWidth;
  const privateX = x + pick(random, spare >= 8 ? [0, Math.floor(spare / 2), spare] : [0, spare]);
  const court = layOutRoyalWing(
    { x: privateX, y: privateTop, width: privateWidth, height: privateDepth },
    cross,
    plan,
    random,
    keep,
  );
  fillLot(
    doc,
    { x: court.x + 1, y: court.y + 1, width: court.width - 2, height: court.height - 2 },
    'grass',
  );

  layOutCastleSection(
    { x, y: privateTop, width: privateX - x, height: privateDepth },
    cross,
    plan,
    random,
    westSection,
    keep,
  );
  const privateRight = privateX + privateWidth;
  layOutCastleSection(
    { x: privateRight, y: privateTop, width: x + width - privateRight, height: privateDepth },
    cross,
    plan,
    random,
    eastSection,
    keep,
  );
}

function assignSpecialtyRooms(doc: LocationDocument, keep: Lot, spaces: Space[]): void {
  const random = seededRandom(doc.seed + '/castle-vaults-and-quarters');
  const size = Math.min(1, Math.max(0, (Math.sqrt(keep.width * keep.height) - 13) / 57));
  const counts = (chances: readonly number[]) =>
    1 + chances.filter((chance) => random() < chance).length;
  const vaults = counts([0.96 * size, 0.84 * size ** 1.5, 0.63 * size ** 2]);
  const quarters = counts([0.92 * size, 0.7 * size ** 1.4, 0.47 * size ** 1.8]);
  const assign = (room: Space, name: RoomUse) => {
    room.name = name;
    fillLot(doc, room, floors[name] ?? 'flagstone');
  };
  const allocate = (
    name: RoomUse,
    count: number,
    replacement: RoomUse | undefined,
    alternates: readonly RoomUse[],
    fallback: readonly RoomUse[],
  ) => {
    const existing = spaces.filter((room) => room.name === name);
    if (replacement) for (const room of existing.slice(count)) assign(room, replacement);
    if (existing.length >= count) return;
    const candidates = spaces
      .filter(
        (room) =>
          (alternates.includes(room.name) || fallback.includes(room.name)) &&
          Math.min(room.width, room.height) >= 2,
      )
      .map((room) => ({
        room,
        score:
          (alternates.includes(room.name) ? 80 : 0) +
          Math.min(54, room.width * room.height) +
          random() * 18,
      }))
      .sort((a, b) => b.score - a.score);
    for (const { room } of candidates.slice(0, count - existing.length)) assign(room, name);
  };
  allocate(
    'Treasury',
    vaults,
    'Guardroom',
    ['Guardroom', 'Storeroom', 'Guest chamber'],
    ['War room', 'Great hall', 'Watchtower'],
  );
  allocate(
    'Servants’ quarters',
    quarters,
    'Guest chamber',
    ['Guest chamber', 'Storeroom', 'Guardroom'],
    ['Great hall', 'Workshop', 'Watchtower'],
  );
  allocate(
    'Armoury',
    2,
    undefined,
    ['Guardroom', 'Guest chamber', 'Storeroom'],
    ['War room', 'Great hall', 'Workshop', 'Noble chamber', 'Administration'],
  );
}

function layOutKeep(doc: LocationDocument, keep: Lot, random: Random, full: boolean) {
  const { x, y, width, height } = keep;
  const right = x + width;
  const bottom = y + height;
  const center = x + Math.floor(width / 2);
  const owners = new Uint16Array(doc.width * doc.height);
  const spaces: Space[] = [];
  const doors = new Map<string, boolean>();
  const openEdges = new Set<string>();
  const add = (name: RoomUse, left: number, top: number, right: number, bottom: number): Space => {
    const index = spaces.length + 1;
    const space = {
      id: 'room-' + (index - 1),
      index,
      name,
      x: left,
      y: top,
      width: right - left,
      height: bottom - top,
    };
    spaces.push(space);
    for (let row = top; row < bottom; row++)
      owners.fill(index, row * doc.width + left, row * doc.width + right);
    fillLot(doc, space, floors[name] ?? 'flagstone');
    return space;
  };
  const connect = (a: Space, b: Space, wide = false) => {
    doors.set(joinKey(a.index, b.index), wide);
  };
  const planner: CastlePlan = {
    add,
    connect,
    open: (a, b) => openEdges.add(joinKey(a.index, b.index)),
  };

  if (full) {
    const hasPrison = width >= 23 && height >= 14;
    const hasBarn = Math.min(doc.width, doc.height) >= 20;
    const minCourtDepth = height <= 18 ? 2 : 3;
    const minFrontDepth = hasPrison ? 5 : minCourtDepth;
    const gateDepth = Math.min(6, Math.max(minFrontDepth, Math.floor(height * 0.19)));
    const courtDepth = Math.min(
      height <= 18 ? (hasBarn ? 4 : 3) : 7,
      Math.max(hasBarn ? 4 : minCourtDepth, Math.floor(height * (0.17 + random() * 0.06))),
    );
    const galleryDepth = height >= 24 ? 2 : 1;
    const courtStart = y + gateDepth;
    const galleryStart = courtStart + courtDepth;
    const rear = galleryStart + galleryDepth;
    const rearDepth = bottom - rear;
    const halfGate = width >= 25 ? 3 : 2;
    const gate = add('Gatehouse', center - halfGate, y, center + halfGate + 1, courtStart);
    const landscaped = width >= 36 && height >= 30;
    const gardenOnWest = random() < 0.5;
    const flank =
      landscaped || hasBarn
        ? Math.min(Math.floor(width * 0.18), center - x - 5, right - center - 6)
        : 0;
    const courtLeft = landscaped || hasBarn ? center - flank : x;
    const courtRight = landscaped || hasBarn ? center + flank + 1 : right;
    const court = add('Courtyard', courtLeft, courtStart, courtRight, galleryStart);
    const yards: Space[] = [];
    if (landscaped || hasBarn) {
      for (const [left, end, west] of [
        [x, courtLeft, true],
        [courtRight, right, false],
      ] as const) {
        const garden = west === gardenOnWest;
        if (hasBarn && garden) {
          yards.push(
            ...layOutStableYard(
              { x: left, y: courtStart, width: end - left, height: courtDepth },
              west,
              landscaped,
              planner,
            ),
          );
        } else {
          yards.push(
            add(garden ? 'Royal garden' : 'Drill yard', left, courtStart, end, galleryStart),
          );
        }
      }
    }
    const gallery = add('Gallery', x, galleryStart, right, rear);
    connect(gate, court, true);
    connect(court, gallery, true);
    const grounds = [court, ...yards];
    for (const [i, yard] of grounds.entries()) {
      for (const neighbor of grounds.slice(i + 1)) planner.open(yard, neighbor);
      if (yard !== court && yard.y + yard.height === galleryStart) connect(yard, gallery, true);
    }
    fillLot(doc, { x: center - 1, y: courtStart, width: 3, height: courtDepth }, 'stone-track');

    const serviceFront: RoomUse[] = ['Watchtower', 'Pantry', 'Servants’ quarters', 'Storeroom'];
    const garrisonFront: RoomUse[] = [
      'Watchtower',
      'Armoury',
      'Barracks',
      'Guardroom',
      'Storeroom',
    ];
    const frontWings = [
      { from: x, to: gate.x, uses: gardenOnWest ? serviceFront : garrisonFront, reverse: false },
      {
        from: gate.x + gate.width,
        to: right,
        uses: gardenOnWest ? garrisonFront : serviceFront,
        reverse: true,
      },
    ];
    const yardAt = (at: number) =>
      yards.find((yard) => yard.y === courtStart && at >= yard.x && at < yard.x + yard.width) ??
      court;
    for (const wing of frontWings) {
      const { uses, reverse } = wing;
      let { from, to } = wing;
      let kitchen: Space | undefined;
      if (uses === serviceFront) {
        const span = to - from;
        const kitchenWidth = span >= 7 ? Math.max(4, Math.min(7, Math.floor(span * 0.42))) : span;
        const left = reverse ? from : to - kitchenWidth;
        kitchen = add('Kitchen', left, y, left + kitchenWidth, courtStart);
        connect(kitchen, yardAt(left + kitchenWidth / 2));
        if (reverse) from += kitchenWidth;
        else to -= kitchenWidth;
      }
      if (hasPrison && uses === garrisonFront) {
        const prisonX = reverse ? from : to - 9;
        layOutCastlePrison(
          { x: prisonX, y, width: 9, height: gateDepth },
          yardAt(prisonX + 0.5),
          planner,
        );
        if (reverse) from += 9;
        else to -= 9;
      }
      if (from === to) continue;
      const count = Math.min(uses.length, Math.max(1, Math.floor((to - from) / 3.3)));
      const sections = variedRanges(from, to - from, count, 3, random);
      if (reverse) sections.reverse();
      for (const [[left, end], i] of sections.map((range, i) => [range, i] as const)) {
        let use =
          uses === serviceFront && count >= 2 && i === count - 1
            ? ('Pantry' as const)
            : uses === serviceFront && i >= 1
              ? (uses[i + 1] ?? 'Storeroom')
              : uses[i];
        if (use === 'Watchtower' && end - left < 2) use = 'Guardroom';
        const room = add(use, left, y, end, courtStart);
        connect(room, yardAt((left + end) / 2));
        if (use === 'Pantry' && kitchen) connect(room, kitchen);
      }
    }

    const sidePrison = needsSidePrison(width, rearDepth);
    const leftInset = sidePrison && !gardenOnWest ? 6 : 3;
    const rightInset = sidePrison && gardenOnWest ? 6 : 3;
    const hallWidth = Math.min(
      11,
      width - leftInset - rightInset,
      Math.max(4, Math.floor(width * (0.33 + random() * 0.09))),
    );
    const drift = width >= 24 ? integer(random, -2, 2) : 0;
    const hallLeft = Math.min(
      right - hallWidth - rightInset,
      Math.max(x + leftInset, center + drift - Math.floor(hallWidth / 2)),
    );
    if (width >= 15 && rearDepth >= 10) {
      layOutGroupedRear(doc, keep, gallery, hallLeft, hallWidth, gardenOnWest, random, planner);
    } else {
      const hallRight = hallLeft + hallWidth;
      const aisle = width >= 25 ? 2 : 1;
      const west = add('Gallery', hallLeft - aisle, rear, hallLeft, bottom);
      const east = add('Gallery', hallRight, rear, hallRight + aisle, bottom);
      connect(west, gallery);
      connect(east, gallery);
      const privateDepth =
        rearDepth >= 7
          ? Math.min(
              rearDepth - 4,
              rearDepth >= 19
                ? rearDepth - integer(random, 8, 11)
                : Math.max(3, Math.floor(rearDepth * (0.31 + random() * 0.14))),
            )
          : rearDepth >= 5
            ? rearDepth - 3
            : 0;
      const privateStart = bottom - privateDepth;
      const hall = add('Audience hall', hallLeft, rear, hallRight, privateStart);
      connect(hall, gallery, true);
      if (hall.height >= 4) {
        connect(hall, west);
        connect(hall, east);
      }
      if (privateDepth) {
        const uses: RoomUse[] = ['Royal chamber', 'Bathhouse', 'Noble chamber'];
        const rows = variedRanges(
          privateStart,
          privateDepth,
          Math.min(uses.length, Math.max(1, Math.floor(privateDepth / 4))),
          3,
          random,
        );
        for (const [[top, end], i] of rows.map((row, i) => [row, i] as const)) {
          if (hallWidth >= 8 && i === 0) {
            const wall = hallLeft + integer(random, 3, Math.max(3, Math.floor(hallWidth * 0.53)));
            const royal = add('Royal chamber', wall, top, hallRight, end);
            const suite = add('Bathhouse', hallLeft, top, wall, end);
            connect(royal, east);
            connect(suite, west);
            connect(royal, suite);
          } else {
            const chamber = add(uses[i], hallLeft, top, hallRight, end);
            connect(chamber, i % 2 ? east : west);
            if (end - top >= 5) connect(chamber, i % 2 ? west : east);
          }
        }
      }

      const household: CastleSection = {
        passage: 'Service passage',
        rooms: ['Great hall', 'Workshop', 'Servants’ quarters', 'Storeroom'],
        additional: ['Storeroom', 'Servants’ quarters', 'Guest chamber'],
        next: 0,
      };
      const state: CastleSection = {
        passage: 'State gallery',
        rooms: [
          privateDepth ? 'War room' : 'Royal chamber',
          'Treasury',
          'Library',
          'Chapel',
          'Administration',
        ],
        additional: ['Guardroom', 'Library', 'Armoury'],
        next: 0,
      };
      layOutCastleSection(
        { x, y: rear, width: west.x - x, height: rearDepth },
        gallery,
        planner,
        random,
        gardenOnWest ? household : state,
        keep,
      );
      layOutCastleSection(
        { x: east.x + east.width, y: rear, width: right - east.x - east.width, height: rearDepth },
        gallery,
        planner,
        random,
        gardenOnWest ? state : household,
        keep,
      );
    }
  } else {
    const end = y + Math.min(8, Math.floor(height * 0.58));
    const rearDepth = bottom - end;
    const count =
      rearDepth >= 7
        ? Math.min(10, Math.floor(rearDepth / 3.5))
        : Math.min(10, Math.max(2, Math.floor(width / 3)));
    const uses = [
      'Royal chamber',
      'Kitchen',
      'Armoury',
      'Treasury',
      'Servants’ quarters',
      'Armoury',
      'Guardroom',
      'War room',
      'Bathhouse',
      'Chapel',
      'Administration',
    ] as const;
    if (count < 6) {
      // Compact keeps have armoury bays off the hall and the other rooms off one gallery.
      const rear = y + Math.min(8, Math.max(2, Math.floor(height * 0.42)));
      const middle = rear + Math.floor((bottom - rear) / 2);
      const bayWidth = Math.max(1, Math.min(3, Math.floor((width - 4) / 2)));
      const hall = add('Audience hall', x + bayWidth, y, right - bayWidth, rear);
      connect(add('Armoury', x, y, x + bayWidth, rear), hall);
      connect(add('Armoury', right - bayWidth, y, right, rear), hall);
      const gallery = add('Gallery', center, rear, center + 1, bottom);
      connect(hall, gallery);
      connect(add('Royal chamber', x, rear, center, middle), gallery);
      connect(add('Kitchen', x, middle, center, bottom), gallery);
      connect(add('Servants’ quarters', center + 1, rear, right, middle), gallery);
      connect(add('Treasury', center + 1, middle, right, bottom), gallery);
    } else if (rearDepth >= 7) {
      const hall = add('Audience hall', x, y, right, end);
      const gallery = add('Gallery', x, end, x + 1, bottom);
      connect(gallery, hall);
      for (const [[top, tail], i] of ranges(end, bottom - end, count).map(
        (range, i) => [range, i] as const,
      ))
        connect(add(uses[i % uses.length], x + 1, top, right, tail), gallery);
    } else {
      const hall = add('Audience hall', x, y, right, end);
      for (const [[left, tail], i] of ranges(x, width, count).map(
        (range, i) => [range, i] as const,
      ))
        connect(add(uses[i % uses.length], left, end, tail, bottom), hall);
    }
  }
  assignSpecialtyRooms(doc, keep, spaces);
  const missingArmouries = 2 - spaces.filter(({ name }) => name === 'Armoury').length;
  const gate = spaces.find(({ name }) => name === 'Gatehouse');
  if (missingArmouries > 0 && gate) {
    const bayWidth = Math.floor((gate.width - 3) / 2);
    const east = gate.x + gate.width;
    // Keep the gate passage on its original axis and use its flanks for compact weapon rooms.
    const westBay = add('Armoury', gate.x, gate.y, gate.x + bayWidth, gate.y + gate.height);
    gate.x += bayWidth;
    gate.width -= bayWidth;
    connect(westBay, gate);
    if (missingArmouries === 2) {
      const eastBay = add('Armoury', east - bayWidth, gate.y, east, gate.y + gate.height);
      gate.width -= bayWidth;
      connect(eastBay, gate);
    }
  }
  doc.rooms = spaces.map(({ index, ...room }) => room);
  return { spaces, owners, doors, openEdges };
}

function addKeepWalls(
  doc: LocationDocument,
  keep: Lot,
  plan: ReturnType<typeof layOutKeep>,
  full: boolean,
) {
  const { x, y, width, height } = keep;
  const right = x + width;
  const bottom = y + height;
  const center = x + Math.floor(width / 2) + 0.5;
  const halfGate = full ? 1.22 : 0.79;
  const rampart = { ...stone, type: 'city', thickness: generatedCityWallThickness } as const;
  const corner = { ...rampart, thickness: 3.1 };
  const outerWall = (a: Point, b: Point, atStart = true, atEnd = true) => {
    if (!full) {
      addWall(doc, a, b, partition);
      return;
    }
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const inset = Math.min(2.35, length / 3);
    const along = (at: number) => ({
      x: a.x + ((b.x - a.x) * at) / length,
      y: a.y + ((b.y - a.y) * at) / length,
    });
    if (atStart) addWall(doc, a, along(inset), corner);
    addWall(doc, atStart ? along(inset) : a, atEnd ? along(length - inset) : b, rampart);
    if (atEnd) addWall(doc, along(length - inset), b, corner);
  };
  const addDoor = (
    wall: Wall,
    position: number,
    double: boolean,
    material?: DoorMaterial,
    open = false,
  ) => {
    doc.doors.push({
      id: 'door-' + doc.doors.length,
      wallId: wall.id,
      position,
      ...(double && { double: true }),
      ...(material && { material }),
      ...(open && { rotation: 90 as const }),
    });
  };
  outerWall({ x, y }, { x: center - halfGate, y }, true, false);
  outerWall({ x: center + halfGate, y }, { x: right, y }, false, true);
  outerWall({ x, y }, { x, y: bottom });
  outerWall({ x: right, y }, { x: right, y: bottom });
  outerWall({ x, y: bottom }, { x: right, y: bottom });
  addDoor(
    addWall(doc, { x: center - halfGate, y }, { x: center + halfGate, y }, partition),
    0.5,
    full,
    'iron-bars',
    true,
  );
  fillLot(
    doc,
    {
      x: Math.floor(center) - Number(full),
      y: 0,
      width: full ? 3 : 1,
      height: y,
    },
    'stone-track',
  );

  const { owners, doors, openEdges } = plan;
  const barnIndex = plan.spaces.find(({ name }) => name === 'Stable barn')?.index.toString();
  const opened = new Set<string>();
  for (const horizontal of [true, false]) {
    const lineStart = horizontal ? y : x;
    const lineEnd = horizontal ? bottom : right;
    const from = horizontal ? x : y;
    const to = horizontal ? right : bottom;
    for (let line = lineStart + 1; line < lineEnd; line++) {
      const point = (at: number) => (horizontal ? { x: at, y: line } : { x: line, y: at });
      let previous: string | undefined;
      let start = from;
      for (let along = from; along <= to; along++) {
        const a = horizontal ? (line - 1) * doc.width + along : along * doc.width + line - 1;
        const b = horizontal ? a + doc.width : a + 1;
        const key =
          along < to && owners[a] !== owners[b] ? joinKey(owners[a], owners[b]) : undefined;
        if (key === previous) continue;
        if (previous && !openEdges.has(previous)) {
          const wall = addWall(
            doc,
            point(start),
            point(along),
            barnIndex && previous.split(':').includes(barnIndex)
              ? { ...partition, material: 'wood' }
              : partition,
          );
          const wide = doors.get(previous);
          if (wide !== undefined && !opened.has(previous)) {
            const length = along - start;
            const door = Math.floor((start + along) / 2) + 0.5;
            const names = previous.split(':').map((index) => plan.spaces[Number(index) - 1]?.name);
            const material = names.includes('Prison cell')
              ? 'iron-bars'
              : names.some(
                    (name) =>
                      name === 'Treasury' || name === 'Prison' || name === 'Prison entrance',
                  )
                ? 'iron'
                : undefined;
            addDoor(wall, (door - start) / length, wide && length >= 3, material);
            opened.add(previous);
          }
        }
        previous = key;
        start = along;
      }
    }
  }
}

function orientCastle(
  doc: LocationDocument,
  plan: LocationDocument,
  entrance: CastleOptions['entrance'],
): void {
  if (doc === plan) return;
  const { width, height } = doc;
  const turn = entranceTurns[entrance];
  const rotate = ({ x, y }: Point): Point => {
    switch (entrance) {
      case 'east':
        return { x: width - y, y: x };
      case 'south':
        return { x: width - x, y: height - y };
      case 'west':
        return { x: y, y: height - x };
      case 'north':
        return { x, y };
    }
  };
  for (const [index, tile] of plan.terrain.entries()) {
    const { x, y } = rotate({
      x: (index % plan.width) + 0.5,
      y: Math.floor(index / plan.width) + 0.5,
    });
    doc.terrain[Math.floor(y) * width + Math.floor(x)] = tile;
  }
  doc.walls = plan.walls.map((wall) => ({
    ...wall,
    start: rotate(wall.start),
    end: rotate(wall.end),
  }));
  doc.rooms = plan.rooms.map((room) => {
    const a = rotate(room);
    const b = rotate({ x: room.x + room.width, y: room.y + room.height });
    return {
      ...room,
      x: Math.min(a.x, b.x),
      y: Math.min(a.y, b.y),
      width: Math.abs(a.x - b.x),
      height: Math.abs(a.y - b.y),
    };
  });
  doc.doors = plan.doors;
  doc.windows = plan.windows;
  if (plan.floors)
    doc.floors = plan.floors.map((floor) => ({
      ...floor,
      outline: floor.outline.map(rotate),
      holes: floor.holes.map((ring) => ring.map(rotate)),
    }));
  doc.props = plan.props.map((prop) => ({
    ...prop,
    ...rotate(prop),
    rotation: (prop.rotation + turn) % 360,
  }));
}

function addMoat(doc: LocationDocument, keep: Lot, full: boolean): void {
  const { x, y, width, height } = keep;
  const margin = Math.min(x, y);
  const bank = Number(margin >= 3);
  const depth = Math.max(1, Math.min(margin - bank - 1, Math.floor(Math.min(width, height) / 16)));
  const offset = bank + depth;
  const left = x - offset;
  const top = y - offset;
  const span = width + offset * 2;
  fillLot(doc, { x: left, y: top, width: span, height: depth }, 'water');
  fillLot(doc, { x: left, y: y + height + bank, width: span, height: depth }, 'water');
  const sides = { y: y - bank, width: depth, height: height + bank * 2 };
  fillLot(doc, { ...sides, x: left }, 'water');
  fillLot(doc, { ...sides, x: x + width + bank }, 'water');
  addProp(
    doc,
    'drawbridge',
    { x: x + Math.floor(width / 2) + 0.5, y: top + depth / 2 },
    {
      rotation: 90,
      scaleX: (depth + 0.94) / bridgeSize.width,
      scaleY: (full ? 2.45 : 1.55) / bridgeSize.height,
    },
  );
}

function furnitureBounds(room: Lot, keep: Lot): Lot {
  const left = room.x === keep.x;
  const right = room.x + room.width === keep.x + keep.width;
  const top = room.y === keep.y;
  const bottom = room.y + room.height === keep.y + keep.height;
  const eastWest = top || bottom ? 1.56 : 0.78;
  const northSouth = left || right ? 1.56 : 0.78;
  return {
    x: room.x + (left ? eastWest : 0),
    y: room.y + (top ? northSouth : 0),
    width: room.width - (Number(left) + Number(right)) * eastWest,
    height: room.height - (Number(top) + Number(bottom)) * northSouth,
  };
}

function castleFootprint(width: number, height: number, moat: boolean) {
  const span = Math.min(width, height);
  const fortified = span >= 16;
  const margin = moat && span >= 10 ? (fortified ? 3 : 2) : fortified ? 2 : 1;
  const x = Math.max(margin, Math.floor((width - 72) / 2));
  const y = Math.max(margin, Math.floor((height - 70) / 2));
  const keep = { x, y, width: width - 2 * x, height: height - 2 * y };
  return { keep, full: fortified && Math.min(keep.width, keep.height) >= 13 };
}

export function castleSupportsUpperLevel(width: number, height: number, moat: boolean): boolean {
  return castleFootprint(width, height, moat).full;
}

const openCastleSpaces = new Set<RoomUse>([
  'Courtyard',
  'Royal garden',
  'Stable yard',
  'Drill yard',
]);

function upperCastle(
  ground: LocationDocument,
  keep: Lot,
  spaces: Space[],
  options: CastleOptions,
  wardrobeRotation: number,
) {
  const map = blankLocation(ground.width, ground.height, 'void');
  map.seed = ground.seed;
  const gate = ground.walls.find(
    ({ start, end, type }) => type !== 'city' && start.y === keep.y && end.y === keep.y,
  )!;
  map.walls = structuredClone(ground.walls).map((wall) =>
    wall.id === gate.id ? { ...wall, type: 'city', thickness: generatedCityWallThickness } : wall,
  );
  map.doors = ground.doors.filter(({ wallId }) => wallId !== gate.id).map((door) => ({ ...door }));

  const rooms = spaces.filter(({ name }) => !openCastleSpaces.has(name));
  map.rooms = rooms.map(({ index, ...room }) => room);
  map.floors = rooms.map(({ id, name, x, y, width, height }) => ({
    id: 'floor-' + id,
    material: floors[name] === 'wood' ? 'wood' : 'flagstone',
    outline: [
      { x, y },
      { x: x + width, y },
      { x: x + width, y: y + height },
      { x, y: y + height },
    ],
    holes: [],
  }));

  const pairs: [string, string][] = [];
  const addLanding = (stair: Prop) => {
    const x = Math.floor(stair.x);
    const y = Math.floor(stair.y);
    if (!rooms.some((room) => hitsRoom(room, stair))) {
      const west = stair.x < keep.x + keep.width / 2;
      fillLot(
        map,
        { x: west ? keep.x : keep.x + keep.width - 2, y: y - 1, width: 2, height: 3 },
        'flagstone',
      );
    }
    const landing = addProp(
      map,
      stair.kind,
      { x: stair.x, y: stair.y },
      {
        rotation: (stair.rotation + 180) % 360,
        scale: stair.scale,
      },
    );
    pairs.push([stair.id, landing.id]);
  };
  for (const stair of ground.props.filter(({ kind }) => isStair(kind))) addLanding(stair);

  if (options.furnishings) {
    const random = seededRandom(ground.seed + '/castle-upper');
    for (const room of rooms)
      furnishCastleRoom(
        map,
        room,
        random,
        options.guards,
        furnitureBounds(room, keep),
        wardrobeRotation,
      );
  }
  return { map, pairs };
}

export function generateCastle(
  doc: LocationDocument,
  random: Random,
  options: CastleOptions,
  includeUpper = false,
) {
  const { entrance } = options;
  const vertical = entrance === 'north' || entrance === 'south';
  const map =
    entrance === 'north'
      ? doc
      : blankLocation(vertical ? doc.width : doc.height, vertical ? doc.height : doc.width);
  map.seed = doc.seed;
  const { keep, full } = castleFootprint(map.width, map.height, options.moat);
  const plan = layOutKeep(map, keep, random, full);
  addKeepWalls(map, keep, plan, full);
  if (options.moat) addMoat(map, keep, full);
  if (full) {
    // Both stairs start on the courtyard side and meet the interior face of the rampart.
    const court = plan.spaces.find(({ name }) => name === 'Courtyard')!;
    const y = court.y + court.height / 2;
    addProp(map, 'stone-stairs', { x: keep.x + 1.08, y }, { rotation: 270, scale: 1.02 });
    addProp(
      map,
      'stone-stairs',
      { x: keep.x + keep.width - 1.08, y },
      { rotation: 90, scale: 1.02 },
    );
  }
  const wardrobeRotation = (360 - entranceTurns[entrance]) % 360;
  const stockRandom = seededRandom(doc.seed + '/castle-stores');
  const themes: StorageTheme[] =
    stockRandom() < 0.5
      ? ['cellar', 'armoury', 'food', 'provisions']
      : ['armoury', 'cellar', 'provisions', 'food'];
  const stores = plan.spaces
    .filter(({ name }) => name === 'Storeroom')
    .sort((a, b) => b.width * b.height - a.width * a.height);
  const storageThemes = new Map(stores.map((room, i) => [room.id, themes[i % themes.length]]));
  for (const room of plan.spaces) {
    const bounds = full ? furnitureBounds(room, keep) : room;
    if (room.name === 'Watchtower') {
      const west = room.x === keep.x;
      addProp(
        map,
        'stone-stairs',
        {
          x: west ? keep.x + 1.08 : keep.x + keep.width - 1.08,
          y: room.y + room.height / 2,
        },
        { rotation: west ? 270 : 90, scale: 0.79 },
      );
    }
    if (options.furnishings)
      furnishCastleRoom(
        map,
        room,
        random,
        options.guards,
        bounds,
        wardrobeRotation,
        storageThemes.get(room.id),
      );
    if (options.guards && (room.name === 'Gatehouse' || room.name === 'Guardroom')) {
      const place = roomPropPlacement(map, room, bounds);
      const center = lotCenter(room);
      place(
        'guard',
        { x: center.x - room.width * 0.28, y: center.y },
        { rotation: 180, scale: 0.9 },
      );
      if (room.name === 'Gatehouse')
        place(
          'guard',
          { x: center.x + room.width * 0.28, y: center.y },
          { rotation: 180, scale: 0.9 },
        );
    }
  }
  orientCastle(doc, map, entrance);
  if (!includeUpper || !options.upperLevel || !full) return undefined;
  const upper = upperCastle(map, keep, plan.spaces, options, wardrobeRotation);
  const upperMap = blankLocation(doc.width, doc.height, 'void');
  orientCastle(upperMap, upper.map, entrance);
  const oriented = entrance === 'north' ? upper.map : upperMap;
  oriented.name = doc.name;
  oriented.seed = doc.seed;
  if (doc.timeOfDay) oriented.timeOfDay = doc.timeOfDay;
  return { map: oriented, pairs: upper.pairs };
}
