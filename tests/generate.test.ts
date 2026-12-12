import { describe, expect, it } from 'vitest';
import { divideCityHome, furnishCityHouse } from '../src/app/city-home-plan';
import { CitySideRoad, lightCitySideStreets } from '../src/app/city-street-lighting';
import { fenceEnds, fencesJoined, isFence } from '../src/app/fences';
import { hitsFloor, hitsRoom } from '../src/app/floors';
import { dryForestProp } from '../src/app/forest-ground';
import { generateLocation } from '../src/app/generate';
import { addBuilding, addWall, fillLot, seededRandom } from '../src/app/generation-layout';
import {
  anvilKinds,
  archeryTargetKinds,
  armourStandKinds,
  beerMugKinds,
  breadKinds,
  breadRollKinds,
  chapelAltarKinds,
  fishingGearKinds,
  flourKinds,
  forestBranchKinds,
  forestLeafAndSeedKinds,
  isCandleSconce,
  isPavementGrate,
  isPrisonFixture,
  marketStallKinds,
  seaAltarKinds,
  statueSpriteKinds,
  tentSpriteKinds,
  trainingDummyKinds,
  waterBucketKinds,
  weaponRackKinds,
} from '../src/app/imported-prop-catalog';
import {
  bathKinds,
  bookshelfSpriteKinds,
  deskSpriteKinds,
  isFixedWardrobe,
  isHideRug,
  isRug,
  isVase,
  royalBedKinds,
} from '../src/app/interior-sprites';
import { lightSource } from '../src/app/lighting';
import {
  blankLocation,
  cityParapetWidth,
  decodeLocation,
  defaultWallThickness,
  doorHalfWidth,
  encodeLocation,
  furnitureSizes,
  isFireplace,
  isBush,
  isGroundCover,
  LocationDocument,
  Point,
  PropKind,
  propLayer,
  rectangularPropSize,
  stairSize,
  Terrain,
  treeKinds,
  wallLength,
  wallPoint,
  wallThickness,
} from '../src/app/location';
import {
  canPlaceProp,
  faceChestAwayFromWall,
  itemOnFurniture,
  propFootprint,
  propPaintOrder,
} from '../src/app/placement';

function walkable(doc: LocationDocument, terrain: Terrain): boolean[] {
  return doc.terrain.map(
    (tile, index) =>
      tile === terrain ||
      (terrain === 'stone' &&
        (doc.floors?.some((floor) =>
          hitsFloor(floor, {
            x: (index % doc.width) + 0.5,
            y: Math.floor(index / doc.width) + 0.5,
          }),
        ) ??
          false)),
  );
}

function reachable(
  doc: LocationDocument,
  start: Point,
  terrain: Terrain,
  blocked = -1,
): Set<number> {
  const tiles = new Set<number>();
  const pending = [start];
  const walk = walkable(doc, terrain);
  if (blocked >= 0) walk[blocked] = false;
  const blocks = (a: Point, b: Point) =>
    doc.walls.some((wall) => {
      const axis = a.x === b.x ? 'x' : 'y';
      const cross = axis === 'x' ? 'y' : 'x';
      const distance = wall.end[axis] - wall.start[axis];
      if (!distance) return false;
      const t = (a[axis] + 0.5 - wall.start[axis]) / distance;
      if (t < 0 || t > 1) return false;
      const spot = wall.start[cross] + (wall.end[cross] - wall.start[cross]) * t;
      if (spot <= Math.min(a[cross], b[cross]) + 0.5 || spot >= Math.max(a[cross], b[cross]) + 0.5)
        return false;
      return !doc.doors.some(
        (door) =>
          door.wallId === wall.id &&
          Math.abs(door.position - t) * wallLength(wall) <= doorHalfWidth(door.double),
      );
    });

  while (pending.length) {
    const point = pending.pop()!;
    const { x, y } = point;
    const index = y * doc.width + x;
    if (x < 0 || y < 0 || x >= doc.width || y >= doc.height || !walk[index] || tiles.has(index))
      continue;
    tiles.add(index);
    for (const neighbor of [
      { x: x - 1, y },
      { x: x + 1, y },
      { x, y: y - 1 },
      { x, y: y + 1 },
    ])
      if (!blocks(point, neighbor)) pending.push(neighbor);
  }
  return tiles;
}

function insideLot(
  lot: { x: number; y: number; width: number; height: number },
  point: Point,
): boolean {
  return (
    point.x >= lot.x &&
    point.x < lot.x + lot.width &&
    point.y >= lot.y &&
    point.y < lot.y + lot.height
  );
}

describe('location generation', () => {
  it.each(['dungeon', 'forest', 'farm', 'cave', 'city', 'castle'] as const)(
    'reproduces the %s from the same inputs',
    (preset) => {
      const first = generateLocation(preset, 34, 24, 'mosswood');
      expect(generateLocation(preset, 34, 24, 'mosswood')).toEqual(first);
      expect(generateLocation(preset, 34, 24, 'lichen')).not.toEqual({ ...first, seed: 'lichen' });
    },
  );

  it.each([
    ['north', 8, 8],
    ['east', 16, 16],
    ['south', 34, 24],
    ['west', 48, 36],
  ] as const)(
    'connects the standalone castle rooms to the %s gate on a %i × %i map',
    (entrance, width, height) => {
      const doc = generateLocation('castle', width, height, 'mossvault', { castle: { entrance } });
      expect(doc.name).toBe('Castle Stronghold');
      expect(doc.rooms.map(({ name }) => name)).toEqual(
        expect.arrayContaining(['Audience hall', 'Royal chamber']),
      );
      expect(doc.props.some(({ kind }) => kind === 'gilded-throne')).toBe(true);
      const kitchens = doc.rooms.filter(({ name }) => name === 'Kitchen');
      expect(kitchens).toHaveLength(1);
      expect(
        doc.props.some(
          (prop) =>
            insideLot(kitchens[0], prop) &&
            (prop.kind === 'bread-oven' || prop.kind === 'stone-oven'),
        ),
      ).toBe(true);
      const [gate] = doc.doors;
      const wall = doc.walls.find(({ id }) => id === gate.wallId)!;
      const point = wallPoint(wall, gate.position);
      const start = { x: Math.floor(point.x), y: Math.floor(point.y) };
      if (entrance === 'north') start.y = 0;
      if (entrance === 'south') start.y = height - 1;
      if (entrance === 'west') start.x = 0;
      if (entrance === 'east') start.x = width - 1;
      expect(doc.terrain[start.y * width + start.x]).toBe('stone-track');
      expect(gate.material).toBe('iron-bars');
      const reached = reachable(
        { ...doc, terrain: doc.terrain.map(() => 'stone') },
        start,
        'stone',
      );
      for (const room of doc.rooms) {
        const x = Math.floor(room.x + room.width / 2);
        const y = Math.floor(room.y + room.height / 2);
        expect(reached.has(y * width + x)).toBe(true);
      }
      expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    },
  );

  it('adds castle wings, specialized rooms and rampart stairs as space increases', () => {
    const standard = generateLocation('castle', 34, 24, 'mossvault');
    const large = generateLocation('castle', 60, 48, 'mossvault');
    expect(standard.rooms.length).toBeGreaterThanOrEqual(12);
    expect(large.rooms.length).toBeGreaterThan(standard.rooms.length);
    expect(large.rooms.map(({ name }) => name)).toEqual(
      expect.arrayContaining([
        'Courtyard',
        'Gallery',
        'Kitchen',
        'Pantry',
        'Treasury',
        'War room',
        'Administration',
        'Chapel',
        'Library',
        'Stable barn',
        'Workshop',
        'Royal garden',
        'Bathhouse',
        'Noble chamber',
        'Great hall',
        'Watchtower',
      ]),
    );
    expect(large.props.map(({ kind }) => kind)).toEqual(
      expect.arrayContaining([
        'gilded-throne',
        'bread-oven',
        'saint-altar',
        'stone-stairs',
        'tactical-map',
        'holy-water-basin',
        'offering-box',
      ]),
    );
    const royal = large.rooms.find(({ name }) => name === 'Royal chamber')!;
    expect(
      large.props.some(
        (prop) => insideLot(royal, prop) && royalBedKinds.some((bed) => bed === prop.kind),
      ),
    ).toBe(true);
    expect(large.props.some(({ kind }) => bathKinds.some((bath) => bath === kind))).toBe(true);
    expect(
      large.props.some(
        (prop) =>
          isVase(prop.kind) &&
          itemOnFurniture(
            large.props.filter(({ kind }) => isFixedWardrobe(kind)),
            prop,
          ),
      ),
    ).toBe(true);
    const bare = generateLocation('castle', 34, 24, 'mossvault', {
      castle: { furnishings: false, guards: false },
    });
    expect(bare.rooms).toEqual(standard.rooms);
    expect(bare.walls).toEqual(standard.walls);
    const towers = bare.rooms.filter(({ name }) => name === 'Watchtower');
    expect(towers.length).toBeGreaterThanOrEqual(2);
    expect(bare.props).toHaveLength(towers.length + 2);
    expect(bare.props.every(({ kind }) => kind === 'stone-stairs')).toBe(true);
    expect(towers.every((tower) => bare.props.some((stair) => insideLot(tower, stair)))).toBe(true);
  });

  it('keeps castle flower vases upright for every entrance direction', () => {
    for (const entrance of ['north', 'east', 'south', 'west'] as const) {
      const doc = generateLocation('castle', 60, 48, 'mossvault', { castle: { entrance } });
      const vases = doc.props.filter(({ kind }) => isVase(kind));
      expect(vases.length).toBeGreaterThan(0);
      expect(vases.every((vase) => vase.rotation === 0 && canPlaceProp(doc, vase))).toBe(true);
    }
  });

  it('gives castle storerooms distinct inventories, layered supplies and clear paths', () => {
    const doc = generateLocation('castle', 60, 48, 'mossvault', {
      castle: { entrance: 'north', moat: true },
    });
    const stores = doc.rooms.filter(({ name }) => name === 'Storeroom');
    const room = stores.find((room) =>
      doc.props.some((prop) => prop.kind === 'plate-armour-stand' && insideLot(room, prop)),
    )!;
    const stock = doc.props.filter((prop) => insideLot(room, prop));
    expect(stock.length).toBeGreaterThan(30);
    expect(stock.filter(({ kind }) => kind.endsWith('rack')).length).toBeGreaterThanOrEqual(3);
    expect(stock.filter(({ kind }) => kind === 'chest').length).toBeGreaterThan(3);
    expect(stock.some(({ kind }) => kind === 'tapped-ale-barrel')).toBe(false);
    expect(stock.every((prop) => canPlaceProp(doc, prop))).toBe(true);

    const cellar = stores.find((room) =>
      doc.props.some((prop) => prop.kind === 'tapped-ale-barrel' && insideLot(room, prop)),
    )!;
    const drinks = doc.props.filter((prop) => insideLot(cellar, prop));
    const barrels = drinks.filter(({ kind }) => kind === 'barrel');
    expect(barrels.length).toBeGreaterThanOrEqual(10);
    expect(barrels.filter(({ y }) => Math.abs(y - barrels[0].y) < 0.02).length).toBeGreaterThan(2);
    const rope = drinks.find(({ kind }) => kind === 'rope')!;
    expect(rope.layer).toBe('overhead');
    expect(itemOnFurniture(barrels, rope)).toBe(true);
    const bottle = drinks.find(({ kind }) => kind === 'wine-bottle')!;
    expect(bottle.layer).toBe('overhead');
    expect(itemOnFurniture(drinks, bottle)).toBe(true);
    expect(drinks.every((prop) => canPlaceProp(doc, prop))).toBe(true);

    const center = { x: room.x + room.width / 2, y: room.y + room.height / 2 };
    const door = doc.doors
      .map(({ wallId, position }) =>
        wallPoint(
          doc.walls.find(({ id }) => id === wallId)!,
          position,
        ),
      )
      .find(({ x, y }) => x === room.x + room.width && y === center.y)!;
    expect(door).toBeDefined();
    for (const prop of stock) {
      const footprint = propFootprint(prop);
      const left = prop.x + Math.min(...footprint.map(({ x }) => x));
      const top = prop.y + Math.min(...footprint.map(({ y }) => y));
      const bottom = prop.y + Math.max(...footprint.map(({ y }) => y));
      const right = prop.x + Math.max(...footprint.map(({ x }) => x));
      expect(
        left < door.x && right > center.x && top < door.y + 0.35 && bottom > door.y - 0.35,
      ).toBe(false);
    }

    const other = generateLocation('castle', 80, 80, 'oakshade', {
      castle: { entrance: 'north', moat: true },
    });
    const pantry = other.rooms.find(({ name }) => name === 'Pantry')!;
    const food = other.props.filter((prop) => insideLot(pantry, prop));
    const sacks = food.filter(({ kind }) => kind.includes('flour-sack'));
    const pile = sacks.find(
      ({ kind }) => kind === 'flour-sack-stack' || kind === 'flour-sack-bundle',
    )!;
    const nearbySacks = sacks.filter((prop) => Math.hypot(prop.x - pile.x, prop.y - pile.y) < 1.65);
    expect(nearbySacks.length).toBeGreaterThanOrEqual(3);
    expect(new Set(nearbySacks.map(({ rotation }) => rotation)).size).toBeGreaterThan(1);
    const rolls = food.find(({ kind }) => kind.endsWith('roll-basket'))!;
    expect(rolls.layer).toBe('overhead');
    expect(
      itemOnFurniture(
        food.filter(({ kind }) => kind === 'crate'),
        rolls,
      ),
    ).toBe(true);
    expect(food.every((prop) => canPlaceProp(other, prop))).toBe(true);
    expect(decodeLocation(encodeLocation(other))).toEqual(other);
  });

  it('furnishes larger castle rooms with usable furniture and fitted rugs', () => {
    const doc = generateLocation('castle', 60, 48, 'mossvault');
    const library = doc.rooms.find(({ name }) => name === 'Library')!;
    const libraryProps = doc.props.filter((prop) => insideLot(library, prop));
    const shelves = libraryProps.filter(({ kind }) =>
      bookshelfSpriteKinds.some((shelf) => kind === shelf),
    );
    expect(shelves.length).toBeGreaterThanOrEqual(5);
    const desks = libraryProps.filter(({ kind }) => deskSpriteKinds.some((desk) => desk === kind));
    expect(desks.length).toBeGreaterThanOrEqual(2);
    expect(libraryProps.filter(({ kind }) => kind === 'stool')).toHaveLength(desks.length);
    expect(libraryProps.map(({ kind }) => kind)).toEqual(
      expect.arrayContaining(['round-table', 'chair', 'book']),
    );
    const workroom = doc.rooms.find(({ name }) => name === 'Administration')!;
    const workroomProps = doc.props.filter((prop) => insideLot(workroom, prop));
    expect(
      workroomProps.filter(({ kind }) => kind === 'cartography-desk').length,
    ).toBeGreaterThanOrEqual(2);
    expect(
      workroomProps.filter(({ kind }) => kind.endsWith('bookshelf')).length,
    ).toBeGreaterThanOrEqual(5);
    expect(workroomProps.every((prop) => canPlaceProp(doc, prop))).toBe(true);

    const hall = doc.rooms.find(({ name }) => name === 'Audience hall')!;
    const hallRugs = doc.props.filter(
      (prop) =>
        (prop.kind === 'heraldic-runner' || prop.kind === 'heraldic-rug') && insideLot(hall, prop),
    );
    expect(hallRugs.length).toBeGreaterThan(0);
    expect(hallRugs.every(({ scale }) => scale! > 1)).toBe(true);
    for (const prop of doc.props.filter(({ kind }) => isRug(kind))) {
      expect(propLayer(prop)).toBe('ground-props');
      if (isHideRug(prop.kind)) {
        expect(prop.scale ?? 1).toBe(1);
        expect(prop.scaleX).toBeUndefined();
        expect(prop.scaleY).toBeUndefined();
      }
      const room = doc.rooms.find((room) => insideLot(room, prop))!;
      expect(
        propFootprint(prop).every(({ x, y }) => insideLot(room, { x: prop.x + x, y: prop.y + y })),
      ).toBe(true);
    }
    const carpeted = doc.rooms.filter((room) =>
      doc.props.some((prop) => isRug(prop.kind) && insideLot(room, prop)),
    );
    expect(carpeted.length).toBeLessThan(doc.rooms.length / 2);
    const wardrobes = doc.props.filter(({ kind }) => isFixedWardrobe(kind));
    expect(wardrobes.length).toBeGreaterThan(0);
    expect(wardrobes.every(({ rotation }) => rotation === 0)).toBe(true);
    expect(libraryProps.every((prop) => canPlaceProp(doc, prop))).toBe(true);
  });

  it('gives single-bed castle rooms boots and varies their guest furniture by seed', () => {
    const doc = generateLocation('castle', 80, 80, 'goldleaf', { castle: { moat: true } });
    const bedrooms = doc.rooms.filter(({ name }) => name === 'Guest chamber');
    const furnishings = bedrooms.map((room) => doc.props.filter((prop) => insideLot(room, prop)));
    expect(bedrooms.length).toBeGreaterThanOrEqual(3);
    for (const props of furnishings) {
      expect(props.filter(({ kind }) => kind === 'bed')).toHaveLength(1);
      expect(props.filter(({ kind }) => kind === 'boots')).toHaveLength(1);
      expect(props.every((prop) => canPlaceProp(doc, prop))).toBe(true);
    }

    const guest = furnishings.find(
      (props) => props.filter(({ kind }) => kind === 'round-table').length === 2,
    )!;
    expect(guest.filter(({ kind }) => isFixedWardrobe(kind)).length).toBeGreaterThanOrEqual(2);
    expect(guest.filter(({ kind }) => kind === 'chair').length).toBeGreaterThanOrEqual(2);
    const bread = guest.find(({ kind }) => kind === 'rustic-boule')!;
    expect(bread.layer).toBe('overhead');
    expect(itemOnFurniture(guest, bread)).toBe(true);
    expect(
      furnishings.some(
        (props) =>
          props.some(({ kind }) => kind === 'reading-desk') &&
          props.some(({ kind }) => kind === 'scribe-bookshelf'),
      ),
    ).toBe(true);
    expect(
      furnishings.some(
        (props) =>
          props.some(({ kind, mount }) => kind === 'stag-trophy' && !!mount) &&
          props.some(({ kind, mount }) => kind === 'sword' && !!mount),
      ),
    ).toBe(true);
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });

  it('fills castle treasuries with chests, a pair of open hoards and scattered coins', () => {
    const doc = generateLocation('castle', 60, 48, 'mossvault');
    const room = doc.rooms.find(({ name }) => name === 'Treasury')!;
    const stock = doc.props.filter((prop) => insideLot(room, prop));
    const hoards = stock.filter(({ kind }) => kind === 'treasure-hoard');
    const piles = stock.filter(({ kind }) => kind === 'treasure-pile');
    const chests = stock.filter(({ kind }) => kind === 'chest');
    expect(hoards).toHaveLength(2);
    expect(Math.hypot(hoards[0].x - hoards[1].x, hoards[0].y - hoards[1].y)).toBeLessThan(2);
    expect(chests.length).toBeGreaterThanOrEqual(5);
    expect(piles.length).toBeGreaterThanOrEqual(4);
    expect(
      piles.some((pile, i) =>
        piles.slice(i + 1).some((other) => Math.hypot(pile.x - other.x, pile.y - other.y) < 0.65),
      ),
    ).toBe(true);
    expect(stock.map(({ kind }) => kind)).toEqual(
      expect.arrayContaining(['ironbound-wardrobe', 'gilded-wardrobe']),
    );
    expect(doc.terrain[room.y * doc.width + room.x]).toBe('dark-stone');
    expect(stock.every((prop) => canPlaceProp(doc, prop))).toBe(true);
  });

  it('reserves servants’ quarters and one to four locked treasuries as the castle grows', () => {
    const sizes = [
      [8, 8, 'mossvault', 'north', true, 1],
      [34, 24, 'oakgate', 'east', true, 1],
      [60, 48, 'stoneharbor', 'north', false, 2],
      [80, 80, 'stoneharbor', 'south', false, 4],
      [100, 100, 'westgate', 'north', false, 3],
    ] as const;
    for (const [width, height, seed, entrance, moat, count] of sizes) {
      const doc = generateLocation('castle', width, height, seed, { castle: { entrance, moat } });
      const vaults = doc.rooms.filter(({ name }) => name === 'Treasury');
      expect(vaults).toHaveLength(count);
      expect(doc.rooms.some(({ name }) => name === 'Servants’ quarters')).toBe(true);
      const locks = doc.doors
        .filter(({ material }) => material === 'iron')
        .map(({ wallId, position }) =>
          wallPoint(
            doc.walls.find(({ id }) => wallId === id)!,
            position,
          ),
        );
      for (const { x, y, width, height } of vaults) {
        expect(
          locks.some(
            (point) =>
              ((point.x === x || point.x === x + width) && point.y > y && point.y < y + height) ||
              ((point.y === y || point.y === y + height) && point.x > x && point.x < x + width),
          ),
        ).toBe(true);
      }
    }
  });

  it('gives compact keeps two armouries and makes larger ones into furnished display rooms', () => {
    for (const size of [8, 20]) {
      const compact = generateLocation('castle', size, size, 'mossvault', {
        castle: { entrance: 'north', moat: true },
      });
      const smallArmouries = compact.rooms.filter(({ name }) => name === 'Armoury');
      expect(smallArmouries).toHaveLength(2);
      for (const room of smallArmouries) {
        expect(
          compact.props.some(
            (prop) =>
              insideLot(room, prop) &&
              (prop.kind.endsWith('rack') ||
                (prop.mount && ['bow', 'sword', 'quiver'].includes(prop.kind))),
          ),
        ).toBe(true);
      }
    }

    const castle = generateLocation('castle', 60, 48, 'mossvault');
    const armouries = castle.rooms.filter(({ name }) => name === 'Armoury');
    expect(armouries.length).toBeGreaterThanOrEqual(2);
    const display = armouries.sort((a, b) => b.width * b.height - a.width * a.height)[0];
    const props = castle.props.filter((prop) => insideLot(display, prop));
    const tables = props.filter(({ kind }) => kind === 'table');
    expect(tables).toHaveLength(4);
    expect(props.filter(({ kind }) => kind.endsWith('armour-stand')).length).toBeGreaterThanOrEqual(
      4,
    );
    expect(props.filter(({ kind }) => kind.endsWith('rack')).length).toBeGreaterThanOrEqual(2);
    expect(props.some(({ kind }) => kind.endsWith('training-dummy'))).toBe(true);
    expect(
      tables.every((table) =>
        props.some((prop) => prop.layer === 'overhead' && itemOnFurniture([table], prop)),
      ),
    ).toBe(true);
    expect(props.every((prop) => canPlaceProp(castle, prop))).toBe(true);
  });

  it('furnishes large servants’ quarters as a dormitory or a shared linen room', () => {
    for (const [width, height, seed, centerpiece] of [
      [60, 48, 'mossvault', 'peony-vase'],
      [80, 80, 'stoneharbor', 'sewing-kit'],
    ] as const) {
      const doc = generateLocation('castle', width, height, seed);
      const room = doc.rooms
        .filter(({ name }) => name === 'Servants’ quarters')
        .sort((a, b) => b.width * b.height - a.width * a.height)[0];
      const props = doc.props.filter((prop) => insideLot(room, prop));
      const table = props.find(({ kind }) => kind === 'round-table')!;
      expect(props.filter(({ kind }) => kind === 'bed').length).toBeGreaterThanOrEqual(5);
      expect(props.filter(({ kind }) => kind === 'chest').length).toBeGreaterThanOrEqual(4);
      expect(props.filter(({ kind }) => kind === 'chair').length).toBeGreaterThanOrEqual(2);
      expect(
        props.some((prop) => prop.kind === centerpiece && itemOnFurniture([table], prop)),
      ).toBe(true);
      expect(props.every((prop) => canPlaceProp(doc, prop))).toBe(true);
    }
  });

  it('moves the royal wing with the seed and keeps its chambers on two shared galleries', () => {
    const positions = new Set<number>();
    for (const seed of ['mossvault', 'oakgate', 'cedar', 'spire']) {
      const doc = generateLocation('castle', 60, 48, seed, { castle: { entrance: 'north' } });
      const court = doc.rooms.find(({ name }) => name === 'Royal court')!;
      positions.add(court.x);
      const galleries = doc.rooms
        .filter(({ name }) => name === 'Royal gallery')
        .sort((a, b) => a.x - b.x);
      expect(galleries).toHaveLength(2);
      const [west, east] = galleries;
      expect(west.x + west.width).toBe(court.x);
      expect(east.x).toBe(court.x + court.width);
      expect(west.y).toBe(east.y);
      expect(west.height).toBeGreaterThan(court.height);
      expect(
        doc.props.some(
          (prop) =>
            insideLot(court, prop) &&
            ['pink-blossom-tree', 'fruiting-canopy', 'golden-canopy'].includes(prop.kind),
        ),
      ).toBe(true);

      const doors = doc.doors.map((door) =>
        wallPoint(
          doc.walls.find(({ id }) => id === door.wallId)!,
          door.position,
        ),
      );
      const isOnEdge = (room: (typeof doc.rooms)[number], point: Point) =>
        ((point.x === room.x || point.x === room.x + room.width) &&
          point.y > room.y &&
          point.y < room.y + room.height) ||
        ((point.y === room.y || point.y === room.y + room.height) &&
          point.x > room.x &&
          point.x < room.x + room.width);
      const chambers = doc.rooms.filter(
        ({ name }) => name === 'Royal chamber' || name === 'Noble chamber',
      );
      expect(chambers.length).toBeGreaterThanOrEqual(3);
      for (const chamber of chambers) {
        expect(
          galleries.some((gallery) =>
            doors.some((door) => isOnEdge(chamber, door) && isOnEdge(gallery, door)),
          ),
        ).toBe(true);
      }
      const kitchen = doc.rooms.find(({ name }) => name === 'Kitchen')!;
      const pantry = doc.rooms.find(({ name }) => name === 'Pantry')!;
      expect(doors.some((door) => isOnEdge(kitchen, door) && isOnEdge(pantry, door))).toBe(true);
    }
    expect(positions.size).toBeGreaterThanOrEqual(2);
  });

  it('builds a stocked entrance kitchen, one interior smithy and a courtyard stable barn', () => {
    const doc = generateLocation('castle', 60, 48, 'mossvault', {
      castle: { entrance: 'north', moat: true },
    });
    const forecourt = doc.rooms.find(({ name }) => name === 'Courtyard')!;
    const smithies = doc.rooms.filter(({ name }) => name === 'Workshop');
    const stables = doc.rooms.filter(({ name }) => name === 'Stable barn');
    expect(smithies).toHaveLength(1);
    expect(stables).toHaveLength(1);
    expect(smithies[0].y).toBeGreaterThanOrEqual(forecourt.y + forecourt.height);
    const barn = stables[0];
    expect(barn.y).toBeGreaterThan(forecourt.y);
    expect(barn.y + barn.height).toBeLessThan(forecourt.y + forecourt.height);
    expect(barn.x + barn.width <= forecourt.x || barn.x >= forecourt.x + forecourt.width).toBe(
      true,
    );
    const barnDoor = doc.doors.find((door) => {
      const wall = doc.walls.find(({ id }) => id === door.wallId)!;
      const position = wallPoint(wall, door.position);
      return (
        wall.material === 'wood' &&
        position.y === barn.y &&
        position.x > barn.x &&
        position.x < barn.x + barn.width
      );
    });
    expect(barnDoor?.double).toBe(true);
    expect(
      doc.props.some(
        (prop) =>
          (prop.kind === 'anvil-with-tools' || prop.kind === 'stump-anvil') &&
          insideLot(smithies[0], prop),
      ),
    ).toBe(true);
    const horses = doc.props.filter(({ kind }) => kind === 'horse');
    expect(horses.length).toBeGreaterThan(0);
    expect(horses.every((prop) => insideLot(barn, prop))).toBe(true);

    const kitchen = doc.rooms.find(({ name }) => name === 'Kitchen')!;
    expect(kitchen.y + kitchen.height).toBe(forecourt.y);
    const props = doc.props.filter((prop) => insideLot(kitchen, prop));
    const ovens = props.filter(({ kind }) => kind === 'bread-oven' || kind === 'stone-oven');
    expect(ovens).toHaveLength(2);
    expect(ovens.every(({ mount }) => mount !== undefined)).toBe(true);
    expect(props.map(({ kind }) => kind)).toEqual(
      expect.arrayContaining(['flour-sack-stack', 'basket-fruit']),
    );
    const tables = props.filter(({ kind }) => kind === 'table');
    const vertical = tables[0].rotation % 180 === 90;
    const axis = vertical ? 'y' : 'x';
    const across = vertical ? 'x' : 'y';
    tables.sort((a, b) => a[axis] - b[axis]);
    expect(tables.length).toBeGreaterThanOrEqual(2);
    for (const [i, table] of tables.entries()) {
      expect(props.some((prop) => itemOnFurniture([table], prop))).toBe(true);
      if (i === 0) continue;
      const previous = tables[i - 1];
      expect(table[across]).toBeCloseTo(previous[across]);
      expect(table[axis] - previous[axis]).toBeCloseTo(
        (furnitureSizes.table.width * ((table.scale ?? 1) + (previous.scale ?? 1))) / 2,
      );
    }
  });

  it('can generate a castle bakehouse with a bank of ovens and a stocked serving table', () => {
    const doc = generateLocation('castle', 60, 48, 'stoneharbor');
    const room = doc.rooms.find(({ name }) => name === 'Kitchen')!;
    const stock = doc.props.filter((prop) => insideLot(room, prop));
    const ovens = stock.filter(({ kind }) => kind === 'bread-oven');
    expect(ovens).toHaveLength(3);
    expect(ovens[0].mount).toBeDefined();
    expect(ovens.every((oven) => oven.mount?.wallId === ovens[0].mount!.wallId)).toBe(true);
    const table = stock.find(({ kind }) => kind === 'table')!;
    expect(table.scaleX).toBeGreaterThan(1.7);
    const settings = stock.filter(
      (prop) => prop.layer === 'overhead' && itemOnFurniture([table], prop),
    );
    expect(settings.map(({ kind }) => kind)).toEqual(
      expect.arrayContaining([
        'golden-roll-basket',
        'rustic-roll-basket',
        'plate',
        'beer-bottle-set',
      ]),
    );
    expect(stock.map(({ kind }) => kind)).toEqual(
      expect.arrayContaining([
        'round-table',
        'fireplace-with-tools',
        'vertical-pavement-grate',
        'tapped-ale-barrel',
      ]),
    );
    expect(doc.terrain[room.y * doc.width + room.x]).toBe('flagstone');
    expect(stock.find(({ kind }) => kind === 'flour-sack-stack')?.rotation).toBe(0);
    expect(stock.every((prop) => canPlaceProp(doc, prop))).toBe(true);
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });

  it.each([
    ['mossvault', 'north', 60, 48],
    ['oakgate', 'south', 60, 48],
    ['mossvault', 'east', 34, 24],
    ['oakgate', 'west', 34, 24],
  ] as const)(
    'builds compact barred cells off the castle prison corridor for %s',
    (seed, entrance, width, height) => {
      const doc = generateLocation('castle', width, height, seed, {
        castle: { entrance, moat: true },
      });
      const passages = doc.rooms.filter(({ name }) => name === 'Prison');
      expect(passages).toHaveLength(1);
      const [passage] = passages;
      const cells = doc.rooms.filter(({ name }) => name === 'Prison cell');
      expect(cells).toHaveLength(8);
      const gates = doc.doors.filter(
        ({ material, rotation }) => material === 'iron-bars' && !rotation,
      );
      expect(gates).toHaveLength(cells.length);
      for (const cell of cells) {
        expect(Math.min(cell.width, cell.height)).toBeLessThanOrEqual(3);
        const gatesForCell = gates.filter((door) => {
          const wall = doc.walls.find(({ id }) => id === door.wallId)!;
          const { x, y } = wallPoint(wall, door.position);
          const horizontal = wall.start.y === wall.end.y;
          return horizontal
            ? x > cell.x &&
                x < cell.x + cell.width &&
                (y === cell.y || y === cell.y + cell.height) &&
                (y === passage.y || y === passage.y + passage.height)
            : y > cell.y &&
                y < cell.y + cell.height &&
                (x === cell.x || x === cell.x + cell.width) &&
                (x === passage.x || x === passage.x + passage.width);
        });
        expect(gatesForCell).toHaveLength(1);
      }
    },
  );

  it('uses the main axis for a long audience hall and a long banquet hall', () => {
    const doc = generateLocation('castle', 60, 48, 'mossvault', {
      castle: { entrance: 'north', moat: true },
    });
    for (const name of ['Audience hall', 'Great hall']) {
      const hall = doc.rooms.find((room) => room.name === name)!;
      expect(hall.height).toBeGreaterThanOrEqual(13);
      expect(hall.height).toBeGreaterThan(hall.width);
    }
  });

  it.each(['north', 'east', 'south', 'west'] as const)(
    'spans the optional castle moat in front of the %s gate',
    (entrance) => {
      const withMoat = generateLocation('castle', 44, 38, 'oakgate', {
        castle: { entrance, moat: true },
      });
      const dry = generateLocation('castle', 44, 38, 'oakgate', { castle: { entrance } });
      expect(dry.terrain).not.toContain('water');
      expect(dry.props.some(({ kind }) => kind === 'drawbridge')).toBe(false);
      const bridges = withMoat.props.filter(({ kind }) => kind === 'drawbridge');
      expect(bridges).toHaveLength(1);
      const [bridge] = bridges;
      const [gate] = withMoat.doors;
      const entry = wallPoint(
        withMoat.walls.find(({ id }) => id === gate.wallId)!,
        gate.position,
      );
      expect(withMoat.terrain[Math.floor(bridge.y) * withMoat.width + Math.floor(bridge.x)]).toBe(
        'water',
      );
      const vertical = entrance === 'north' || entrance === 'south';
      expect(vertical ? bridge.x : bridge.y).toBeCloseTo(vertical ? entry.x : entry.y);
      expect(Math.abs(Math.cos((bridge.rotation * Math.PI) / 180))).toBeCloseTo(vertical ? 0 : 1);
      const axis = vertical ? 'y' : 'x';
      const extent = vertical ? 'height' : 'width';
      const barn = withMoat.rooms.find(({ name }) => name === 'Stable barn')!;
      const court = withMoat.rooms.find(({ name }) => name === 'Courtyard')!;
      expect(barn[axis]).toBeGreaterThan(court[axis]);
      expect(barn[axis] + barn[extent]).toBeLessThan(court[axis] + court[extent]);
      expect(decodeLocation(encodeLocation(withMoat))).toEqual(withMoat);
    },
  );

  it.each([
    ['north', 8, 8],
    ['east', 34, 24],
    ['south', 16, 40],
    ['west', 40, 16],
  ] as const)(
    'generates an accessible standalone cave with a %s entrance',
    (entrance, width, height) => {
      const doc = generateLocation('cave', width, height, 'mossvault', {
        cave: { entrance, lake: 'always' },
      });
      expect(doc.name).toBe('Natural Caverns');
      expect(doc.walls.length).toBeGreaterThan(0);
      expect(doc.walls.every(({ material }) => material === 'rock-face')).toBe(true);
      expect(doc.terrain).toContain('bedrock');
      expect(doc.doors).toHaveLength(0);
      const dry = walkable(doc, 'stone');
      const edge = (i: number) =>
        ({
          north: i < width,
          east: i % width === width - 1,
          south: i >= width * (height - 1),
          west: i % width === 0,
        })[entrance];
      const start = dry.findIndex((open, i) => open && edge(i));
      expect(start).toBeGreaterThanOrEqual(0);
      const reached = reachable(doc, { x: start % width, y: Math.floor(start / width) }, 'stone');
      expect(reached.size).toBe(dry.filter(Boolean).length);
      expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    },
  );

  it('lets the cave preset vary chamber density while controlling lakes and torches', () => {
    const dense = generateLocation('cave', 34, 24, 'mossvault', {
      cave: { chambers: 'dense', lake: 'none', torches: false },
    });
    const sparse = generateLocation('cave', 34, 24, 'mossvault', {
      cave: { chambers: 'sparse', lake: 'none' },
    });
    const wet = generateLocation('cave', 34, 24, 'mossvault', {
      cave: { chambers: 'dense', lake: 'always' },
    });
    expect(dense.floors?.[0].outline).not.toEqual(sparse.floors?.[0].outline);
    expect(dense.walls).toEqual(wet.walls);
    expect(dense.water).toBeUndefined();
    expect(dense.props.some(({ kind }) => kind === 'floor-torch')).toBe(false);
    expect(wet.water?.some(Boolean)).toBe(true);
    expect(wet.props.some(({ kind }) => kind === 'floor-torch')).toBe(true);
  });

  it('cuts looping cave passages around a substantial bedrock island', () => {
    const doc = generateLocation('cave', 34, 24, 'mossvault', { cave: { lake: 'none' } });
    const floor = doc.floors?.[0]!;
    const area = (ring: Point[]) =>
      Math.abs(
        ring.reduce((sum, a, i) => {
          const b = ring[(i + 1) % ring.length];
          return sum + a.x * b.y - a.y * b.x;
        }, 0),
      ) / 2;
    expect(floor.holes.some((ring) => area(ring) > 3)).toBe(true);
    expect(floor.outline.some((p) => Math.abs(p.x * 3 - Math.round(p.x * 3)) > 0.1)).toBe(true);
  });

  it('creates a seasonal forest with a bridge, lake, cottages, travellers, and lit lanterns', () => {
    const options = {
      timeOfDay: 'night',
      forest: { season: 'winter', water: 'both', cottages: 2, people: true, lanterns: true },
    } as const;
    const doc = generateLocation('forest', 34, 24, 'mosswood', options);
    expect(doc).toEqual(generateLocation('forest', 34, 24, 'mosswood', options));
    expect(doc.season).toBe('winter');
    expect(doc.terrain).toContain('snow');
    expect(doc.terrain).toContain('dirt');
    expect(doc.timeOfDay).toBe('night');
    expect(doc.rooms.filter(({ name }) => name === 'Cottage')).toHaveLength(2);
    expect(doc.doors).toHaveLength(doc.rooms.length);
    expect(doc.props.some(({ kind }) => kind === 'bare-tree')).toBe(true);
    expect(
      doc.props.some(
        ({ kind }) => kind.includes('traveller') || kind === 'elf-scout' || kind === 'villager',
      ),
    ).toBe(true);
    expect(doc.props.some(({ kind, light }) => kind === 'square-lantern' && light!.enabled)).toBe(
      true,
    );
    const bridge = doc.props.find(({ kind }) => kind === 'timber-deck-bridge')!;
    expect(doc.water?.[Math.floor(bridge.y) * doc.width + Math.floor(bridge.x)]).toBeGreaterThan(0);
    const lake = generateLocation('forest', 34, 24, 'mosswood', {
      forest: { water: 'lake', lanterns: false },
    });
    expect(lake.water?.some(Boolean)).toBe(true);
    expect(
      lake.props.some(({ kind }) => kind === 'timber-deck-bridge' || kind === 'square-lantern'),
    ).toBe(false);
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });

  it('fits two cottages beside a lake and river on a compact forest map', () => {
    const doc = generateLocation('forest', 8, 8, 'scout0', {
      forest: { cottages: 2, water: 'both', people: true },
    });
    expect(doc.rooms).toHaveLength(2);
    expect(doc.props.some(({ kind }) => kind === 'square-lantern')).toBe(true);
    expect(doc.props.some(({ kind }) => kind === 'timber-deck-bridge')).toBe(true);
    expect(doc.props.filter(({ kind }) => kind === 'bed' || kind === 'double-bed')).toHaveLength(2);
    expect(doc.props.filter(({ kind }) => kind === 'table' || kind === 'round-table')).toHaveLength(
      2,
    );
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });

  it('varies cottage furnishings by seed and places food, tools, hearths and chimneys on their supports', () => {
    const seen = new Set<PropKind>();
    const blanketColors = new Set<string>();
    const arrangements = new Set<string>();
    for (let i = 0; i < 16; i++) {
      const doc = generateLocation('forest', 34, 24, 'cottage' + i, {
        forest: { cottages: 2, water: i % 2 ? 'both' : 'none' },
      });
      for (const room of doc.rooms.filter(({ name }) => name === 'Cottage')) {
        const inside = ({ x, y }: Point) =>
          x > room.x && y > room.y && x < room.x + room.width && y < room.y + room.height;
        const props = doc.props.filter(inside);
        const table = props.find(({ kind }) => kind === 'table' || kind === 'round-table')!;
        const beds = props.filter(({ kind }) => kind === 'bed' || kind === 'double-bed');
        expect(beds.length).toBeGreaterThan(0);
        arrangements.add(beds.map(({ kind }) => kind).join(','));
        for (const bed of beds) blanketColors.add(bed.blanketColor!);
        expect(props.filter(({ kind }) => kind === 'chair')).toHaveLength(2);
        expect(props.some((prop) => prop.kind === 'candle' && itemOnFurniture([table], prop))).toBe(
          true,
        );
        for (const prop of props) {
          seen.add(prop.kind);
          expect(canPlaceProp(doc, prop)).toBe(true);
          if (['plate', 'cutlery', 'cheese-wheel', 'bread-loaf'].includes(prop.kind))
            expect(itemOnFurniture([table], prop)).toBe(true);
          if (['broom', 'rope', 'hammer', 'book'].includes(prop.kind))
            expect(itemOnFurniture(props, prop)).toBe(true);
          if (!isFireplace(prop.kind)) continue;
          const chimney = doc.props.find(
            ({ kind, mount }) => kind === 'chimney' && mount?.wallId === prop.mount?.wallId,
          )!;
          expect(inside(chimney)).toBe(false);
          expect(chimney.mount?.position).toBe(prop.mount?.position);
          expect(chimney.mount?.side).toBe(-prop.mount!.side);
          seen.add('chimney');
        }
      }
      expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    }
    expect(arrangements).toEqual(new Set(['bed', 'bed,bed', 'double-bed']));
    expect(blanketColors.size).toBeGreaterThan(3);
    for (const kind of [
      'chest',
      'chimney',
      'plate',
      'cutlery',
      'bread-loaf',
      'cheese-wheel',
      'hammer',
      'rope',
      'broom',
      'cobweb',
      'dust',
      'boots',
      'book',
    ] as const)
      expect(seen.has(kind)).toBe(true);
  });

  it('scatters flowers, bees, autumn litter, stumps, and more winter branches by season', () => {
    const kinds = (season: 'spring' | 'summer' | 'autumn' | 'winter') =>
      [0, 1, 2].flatMap((i) => {
        const doc = generateLocation('forest', 34, 24, 'flowers' + i, {
          forest: { season, water: 'both' },
        });
        const scenery = doc.props.filter(
          ({ kind }) =>
            [
              ...forestBranchKinds,
              ...forestLeafAndSeedKinds,
              'mossy-tree-stump',
              'wildflowers',
              'poppies',
              'lavender',
              'beehive',
              'straw-apiary',
            ].some((name) => name === kind) ||
            kind === 'bee' ||
            kind.startsWith('bee-'),
        );
        for (const prop of scenery) {
          const index = Math.floor(prop.y) * doc.width + Math.floor(prop.x);
          expect(season === 'winter' ? ['snow', 'scrub'] : ['grass', 'scrub']).toContain(
            doc.terrain[index],
          );
          expect(doc.water?.[index] ?? 0).toBe(0);
          expect(canPlaceProp(doc, prop)).toBe(true);
        }
        return scenery.map(({ kind }) => kind);
      });
    const spring = kinds('spring');
    const summer = kinds('summer');
    const autumn = kinds('autumn');
    const winter = kinds('winter');
    for (const bloom of ['wildflowers', 'poppies', 'lavender']) {
      expect(spring).toContain(bloom);
      expect(summer).toContain(bloom);
    }
    expect(spring.some((kind) => kind === 'bee' || kind.startsWith('bee-'))).toBe(true);
    expect(
      [...autumn, ...winter].some(
        (kind) =>
          kind === 'bee' ||
          kind.startsWith('bee-') ||
          kind === 'beehive' ||
          kind === 'straw-apiary',
      ),
    ).toBe(false);
    expect(autumn).toContain('large-maple-leaf');
    expect(autumn.some((kind) => kind === 'pine-cone' || kind === 'acorn')).toBe(true);
    const branches = (list: PropKind[]) =>
      list.filter((kind) => forestBranchKinds.some((branch) => branch === kind)).length;
    expect(branches(winter)).toBeGreaterThan(
      Math.max(branches(spring), branches(summer), branches(autumn)),
    );
    expect([...spring, ...summer, ...autumn, ...winter]).toContain('mossy-tree-stump');
  });

  it('keeps woodland wildlife sparse, on dry ground, and optional', () => {
    const options = { forest: { water: 'both', cottages: 2 } } as const;
    const seen = new Set<string>();
    const counts: number[] = [];
    for (let i = 0; i < 16; i++) {
      const seed = 'woodland' + i;
      const doc = generateLocation('forest', 34, 24, seed, options);
      const quiet = generateLocation('forest', 34, 24, seed, {
        forest: { ...options.forest, wildlife: false },
      });
      expect(doc.props.slice(0, quiet.props.length)).toEqual(quiet.props);
      const animals = doc.props.slice(quiet.props.length);
      expect(animals.length).toBeLessThanOrEqual(3);
      counts.push(animals.length);
      for (const animal of animals) {
        const index = Math.floor(animal.y) * doc.width + Math.floor(animal.x);
        expect(['grass', 'scrub']).toContain(doc.terrain[index]);
        expect(doc.water?.[index]).toBe(0);
        expect(canPlaceProp(doc, animal)).toBe(true);
        seen.add(animal.kind);
      }
    }
    expect(counts).toContain(0);
    expect(counts.reduce((sum, count) => sum + count, 0) / counts.length).toBeLessThan(2);
    expect(seen.size).toBeGreaterThan(5);
    expect([...seen].some((kind) => kind.endsWith('-beaver'))).toBe(true);
  });

  it.each(['spring', 'summer'] as const)(
    'occasionally places a hive and nearby bees off the trail in %s',
    (season) => {
      let groups = 0;
      for (let i = 0; i < 12; i++) {
        const doc = generateLocation('forest', 34, 24, 'bees' + i, {
          forest: { season, water: 'both' },
        });
        const hives = doc.props.filter(({ kind }) => kind === 'beehive' || kind === 'straw-apiary');
        expect(hives.length).toBeLessThanOrEqual(1);
        for (const hive of hives) {
          const nearby = doc.props.filter(
            (prop) =>
              (prop.kind === 'bee' || prop.kind.startsWith('bee-')) &&
              Math.hypot(prop.x - hive.x, prop.y - hive.y) <= 1.23,
          );
          expect(nearby.length).toBeGreaterThan(0);
          expect(
            doc.props.some(
              (prop) =>
                ['wildflowers', 'poppies', 'lavender'].includes(prop.kind) &&
                Math.hypot(prop.x - hive.x, prop.y - hive.y) < 1.5,
            ),
          ).toBe(true);
          for (const prop of [hive, ...nearby]) {
            const index = Math.floor(prop.y) * doc.width + Math.floor(prop.x);
            expect(['grass', 'scrub']).toContain(doc.terrain[index]);
            expect(doc.water?.[index]).toBe(0);
            expect(canPlaceProp(doc, prop)).toBe(true);
          }
          groups++;
        }
      }
      expect(groups).toBeGreaterThan(0);
      expect(groups).toBeLessThan(12);
    },
  );

  it('connects furnished cottage annexes and places benches, dogs, kennels and joined yard fences', () => {
    const doc = generateLocation('forest', 34, 24, 'cottage51', {
      forest: { season: 'spring', cottages: 2, people: true },
    });
    const homes = doc.rooms.filter(({ name }) => name === 'Cottage');
    expect(homes).toHaveLength(2);
    const annexes = doc.rooms.filter(({ name }) => name === 'Office' || name === 'Storeroom');
    expect(annexes.map(({ name }) => name).sort()).toEqual(['Office', 'Storeroom']);
    for (const room of annexes) {
      const indoors = doc.props.filter(
        ({ x, y }) =>
          x > room.x && y > room.y && x < room.x + room.width && y < room.y + room.height,
      );
      if (room.name === 'Office') {
        expect(indoors.map(({ kind }) => kind)).toEqual(
          expect.arrayContaining(['desk', 'bookshelf']),
        );
        expect(
          indoors.some(({ kind }) =>
            ['red-armchair', 'red-tufted-armchair', 'red-cushion-chair'].includes(kind),
          ),
        ).toBe(true);
      } else {
        expect(
          indoors.filter(({ kind }) =>
            ['crate', 'barrel', 'chest', 'cupboard', 'flour-sack', 'basket-closed'].includes(kind),
          ).length,
        ).toBeGreaterThanOrEqual(4);
      }
      const center = room.y * doc.width + room.x;
      const connected = homes.filter(({ x, y }) => reachable(doc, { x, y }, 'wood').has(center));
      expect(connected).toHaveLength(1);
    }
    expect(doc.props.some(({ kind }) => kind === 'bench')).toBe(true);
    const kennel = doc.props.find(({ kind }) => kind === 'wooden-dog-house')!;
    expect(
      doc.props.some(
        ({ kind, x, y }) =>
          ['dog', 'black-dog', 'golden-dog', 'spotted-dog', 'white-dog'].includes(kind) &&
          Math.hypot(x - kennel.x, y - kennel.y) < 1.5,
      ),
    ).toBe(true);
    const gate = doc.props.find(({ kind }) => kind === 'timber-gate')!;
    expect(doc.props.filter((prop) => fencesJoined(gate, prop))).toHaveLength(2);
    expect(doc.props.every((prop) => canPlaceProp(doc, prop))).toBe(true);
    const chests = doc.props.filter(({ kind }) => kind === 'chest');
    expect(chests.length).toBeGreaterThan(0);
    expect(chests.every((chest) => faceChestAwayFromWall(doc, chest) === chest)).toBe(true);
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });

  it('can generate a stone cottage and storeroom with a weapon cache and an outdoor fire', () => {
    const doc = generateLocation('forest', 34, 24, 'hearth69', {
      timeOfDay: 'night',
      forest: { season: 'spring', cottages: 2, people: true },
    });
    const floor = ({ x, y }: Point) => doc.terrain[y * doc.width + x];
    const cottages = doc.rooms.filter(({ name }) => name === 'Cottage');
    expect(cottages.map(floor).sort()).toEqual(['flagstone', 'wood']);
    const stone = cottages.find((room) => floor(room) === 'flagstone')!;
    const store = doc.rooms.find(({ name }) => name === 'Storeroom')!;
    const includes = (room: typeof store, { x, y }: Point) =>
      x > room.x && x < room.x + room.width && y > room.y && y < room.y + room.height;
    expect(floor(store)).toBe('flagstone');
    expect(reachable(doc, stone, 'flagstone').has(store.y * doc.width + store.x)).toBe(true);
    const weapons = doc.props.filter(
      (prop) => includes(store, prop) && ['shield', 'axe', 'mace', 'sword'].includes(prop.kind),
    );
    expect(weapons.length).toBeGreaterThan(0);
    const shield = weapons.find(({ kind }) => kind === 'shield')!;
    expect(shield).toBeDefined();
    expect(
      itemOnFurniture(
        doc.props.filter((prop) => includes(store, prop)),
        shield,
      ),
    ).toBe(true);
    expect(
      weapons.every(
        (prop) =>
          (prop.kind === 'shield' ||
            doc.walls.some(
              ({ id, material }) => id === prop.mount?.wallId && material === 'stone',
            )) &&
          canPlaceProp(doc, prop),
      ),
    ).toBe(true);

    const fire = doc.props.find(({ kind }) => kind === 'campfire' || kind === 'fire-pit')!;
    expect(doc.rooms.some((room) => includes(room, fire))).toBe(false);
    expect(lightSource(fire)?.strength).toBeGreaterThan(0);
    expect(
      doc.props.filter(
        (prop) =>
          forestBranchKinds.some((kind) => kind === prop.kind) &&
          Math.hypot(prop.x - fire.x, prop.y - fire.y) <= 1.02,
      ).length,
    ).toBeGreaterThanOrEqual(2);
    expect(canPlaceProp(doc, fire)).toBe(true);
    const storage = doc.props.filter(({ kind }) => kind === 'chest' || kind === 'wardrobe');
    expect(storage.some(({ kind }) => kind === 'wardrobe')).toBe(true);
    for (const prop of storage) {
      expect(canPlaceProp(doc, prop)).toBe(true);
      expect(
        [
          { x: 0.02, y: 0 },
          { x: -0.02, y: 0 },
          { x: 0, y: 0.02 },
          { x: 0, y: -0.02 },
        ].some(({ x, y }) => !canPlaceProp(doc, { ...prop, x: prop.x + x, y: prop.y + y })),
      ).toBe(true);
    }
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });

  it.each(['north', 'east', 'south', 'west'] as const)(
    'opens a connected stair entrance on the %s edge',
    (entrance) => {
      const doc = generateLocation('dungeon', 8, 8, 'small keep', {
        dungeon: { entrance, rooms: 'dense', walls: 'brick', furnishings: false, torches: false },
      });
      const [stairs] = doc.props;
      expect(stairs.kind).toBe('stone-stairs');
      expect(doc.props).toHaveLength(1);
      expect(stairs.rotation).toBe({ north: 0, east: 90, south: 180, west: 270 }[entrance]);
      const edge = { x: Math.floor(stairs.x), y: Math.floor(stairs.y) };
      expect(
        {
          north: edge.y,
          south: doc.height - 1 - edge.y,
          east: doc.width - 1 - edge.x,
          west: edge.x,
        }[entrance],
      ).toBe(0);
      expect(doc.doors).toContainEqual(
        expect.objectContaining({ material: 'iron', wallId: 'entrance-threshold' }),
      );
      expect(doc.walls.every(({ material }) => material === 'brick')).toBe(true);
      expect(reachable(doc, edge, 'stone').size).toBe(
        walkable(doc, 'stone').filter(Boolean).length,
      );
      expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    },
  );

  it('connects editable angled chambers and a rocky cavern and furnishes rooms for different uses', () => {
    const doc = generateLocation('dungeon', 34, 24, 'mosswood');
    expect(doc.rooms.some(({ outline }) => outline?.length === 8)).toBe(true);
    expect(
      doc.floors?.some(({ material, outline }) => material === 'cavern' && outline.length > 8),
    ).toBe(true);
    expect(doc.walls.some(({ start, end }) => start.x !== end.x && start.y !== end.y)).toBe(true);
    for (const kind of ['cobweb', 'dust', 'crate', 'barrel', 'treasure-hoard'])
      expect(doc.props.some((prop) => prop.kind === kind)).toBe(true);
    const dry = generateLocation('dungeon', 34, 24, 'mosswood', {
      dungeon: { caverns: false, furnishings: false },
    });
    expect(dry.floors?.some(({ material }) => material === 'cavern')).toBe(false);
    expect(dry.props.some(({ kind }) => kind === 'treasure-hoard' || kind === 'cobweb')).toBe(
      false,
    );
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });

  it('joins a larger cavern with a wide opening and leaves a dry route around its lake', () => {
    const doc = generateLocation('dungeon', 34, 24, 'mosswood', {
      dungeon: { layout: 'chambers', caveLake: 'always' },
    });
    const floor = doc.floors?.find(({ material, holes }) => material === 'cavern' && holes.length)!;
    const cave = doc.rooms.find(({ id }) => 'floor-' + id === floor.id)!;
    expect(cave.width * cave.height).toBeGreaterThanOrEqual(80);
    expect(floor.holes).toHaveLength(1);
    expect(doc.terrain).toContain('water');
    expect(doc.water?.some((mask) => mask > 0 && mask < 65535)).toBe(true);

    const middle = cave.x + Math.floor(cave.width / 2);
    for (const x of [middle - 1, middle, middle + 1]) {
      expect(doc.terrain[(cave.y - 1) * doc.width + x]).toBe('stone');
      expect(
        doc.walls.some(
          ({ start, end }) =>
            start.y === cave.y && end.y === cave.y && start.x < x + 0.5 && end.x > x + 0.5,
        ),
      ).toBe(false);
    }

    const entry = doc.props.find(({ kind }) => kind === 'stone-stairs')!;
    const reached = reachable(doc, { x: Math.floor(entry.x), y: Math.floor(entry.y) }, 'stone');
    expect(reached.size).toBe(walkable(doc, 'stone').filter(Boolean).length);
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });

  it.each([
    ['caves-1', 1],
    ['mosswood', 2],
    ['caves-8', 3],
  ] as const)('generates %s with %i directly connected cavern chambers', (seed, count) => {
    const doc = generateLocation('dungeon', 34, 24, seed, {
      dungeon: { layout: 'chambers' },
    });
    const caves = doc.rooms.filter(({ name }) => name === 'Natural cavern');
    expect(caves).toHaveLength(count);
    const rockyFloors = doc.floors?.filter(({ material }) => material === 'cavern') ?? [];
    expect(rockyFloors.filter(({ id }) => id.startsWith('floor-cavern-tunnel-'))).toHaveLength(
      count - 1,
    );
    const center = (room: (typeof caves)[number]) => ({
      x: room.x + Math.floor(room.width / 2),
      y: room.y + Math.floor(room.height / 2),
    });
    // Restrict the search to cave floors and their tunnels to rule out detours via regular rooms.
    const terrain = doc.terrain.map(() => 'void' as const);
    const connected = reachable(
      { ...doc, terrain, floors: rockyFloors },
      center(caves[0]),
      'stone',
    );
    for (const cave of caves) {
      const { x, y } = center(cave);
      expect(connected.has(y * doc.width + x)).toBe(true);
    }
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });

  it('skips the cave lake when cavern generation is disabled or the map is too small', () => {
    const noCave = generateLocation('dungeon', 34, 24, 'mosswood', {
      dungeon: { caverns: false, caveLake: 'always' },
    });
    const compact = generateLocation('dungeon', 8, 8, 'mosswood', {
      dungeon: { caveLake: 'always' },
    });
    expect(noCave.water).toBeUndefined();
    expect(compact.water).toBeUndefined();
  });

  it('usually mixes room sizes and sometimes generates only small or only large chambers', () => {
    let small = 0;
    let large = 0;
    let mixed = 0;
    for (let seed = 0; seed < 32; seed++) {
      const doc = generateLocation('dungeon', 34, 24, 'sizes' + seed, {
        dungeon: { layout: 'chambers', caverns: false, furnishings: false, torches: false },
      });
      const rooms = doc.rooms.filter(
        ({ name }) => name !== 'Guardroom' && name !== 'Natural cavern',
      );
      expect(rooms.every(({ width, height }) => width <= 12 && height <= 10)).toBe(true);
      if (rooms.every(({ width, height }) => width <= 5 && height <= 5)) small++;
      else if (rooms.every(({ width, height }) => width >= 6 && height >= 5)) large++;
      else {
        expect(rooms.some(({ width, height }) => width <= 5 && height <= 5)).toBe(true);
        expect(rooms.some(({ width, height }) => width >= 6 && height >= 5)).toBe(true);
        mixed++;
      }
    }
    expect(small).toBeGreaterThan(0);
    expect(large).toBeGreaterThan(0);
    expect(mixed).toBeGreaterThan(small + large);
  });

  it('stockpiles supplies inside a dedicated room and makes wide halls outside the rooms', () => {
    const doc = generateLocation('dungeon', 34, 24, 'mosswood', {
      dungeon: { layout: 'chambers', roomSizes: 'mixed' },
    });
    const stores = doc.rooms.filter(({ name }) => name === 'Storeroom');
    expect(stores).toHaveLength(1);
    const supplies = doc.props.filter(
      ({ kind, x, y }) =>
        ['crate', 'barrel', 'flour-sack', 'chest', 'basket-closed'].includes(kind) &&
        stores.some(
          (room) => x > room.x && y > room.y && x < room.x + room.width && y < room.y + room.height,
        ),
    );
    expect(supplies.length).toBeGreaterThan(5);
    expect(new Set(supplies.map(({ kind }) => kind)).size).toBeGreaterThan(2);

    const hall = (x: number, y: number) =>
      x < doc.width &&
      y < doc.height &&
      doc.terrain[y * doc.width + x] === 'stone' &&
      !doc.rooms.some(
        (room) => x >= room.x && y >= room.y && x < room.x + room.width && y < room.y + room.height,
      );
    const broadTile = (x: number, y: number) =>
      [0, 1, 2].every((offset) => hall(x, y + offset) && hall(x + 1, y + offset)) ||
      [0, 1, 2].every((offset) => hall(x + offset, y) && hall(x + offset, y + 1));
    expect(doc.terrain.some((_, i) => broadTile(i % doc.width, Math.floor(i / doc.width)))).toBe(
      true,
    );
  });

  it('occasionally adds a connected maze by seed and supports forcing it up to 100 × 100 tiles', () => {
    const seeded = generateLocation('dungeon', 34, 24, 'lichen');
    const regular = generateLocation('dungeon', 34, 24, 'mosswood');
    const southTiles = (doc: LocationDocument) => doc.terrain.slice(17 * doc.width);
    expect(seeded.rooms.every(({ y, height }) => y + height <= 16)).toBe(true);
    expect(southTiles(seeded).filter((tile) => tile === 'stone').length).toBeGreaterThan(90);
    expect(regular.rooms.some(({ y, height }) => y + height > 16)).toBe(true);
    const start = seeded.props.find(({ kind }) => kind === 'stone-stairs')!;
    const reached = reachable(seeded, { x: Math.floor(start.x), y: Math.floor(start.y) }, 'stone');
    expect(reached.size).toBe(walkable(seeded, 'stone').filter(Boolean).length);

    const large = generateLocation('dungeon', 100, 100, 'labyrinth', {
      dungeon: { layout: 'maze' },
    });
    expect(large.width).toBe(100);
    expect(large.height).toBe(100);
    expect(large.terrain).toHaveLength(10_000);
    const maze = large.terrain.slice(60 * large.width);
    expect(maze.filter((tile) => tile === 'stone').length).toBeGreaterThan(1_200);
    expect(maze.filter((tile) => tile === 'void').length).toBeGreaterThan(1_200);
    expect(decodeLocation(encodeLocation(large))).toEqual(large);
  });

  it.each([
    ['mossvault', 34, 24, 'random', 6],
    ['mosswood', 8, 8, 'maze', 2],
  ] as const)(
    'builds one reachable prison with barred cells for seed %s',
    (seed, width, height, layout, count) => {
      const doc = generateLocation('dungeon', width, height, seed, { dungeon: { layout } });
      const prisons = doc.rooms.filter(({ name }) => name === 'Prison');
      expect(prisons).toHaveLength(1);
      const cells = doc.floors?.find(({ id }) => id === 'floor-prison-' + prisons[0].id);
      expect(cells?.material).toBe('dark-stone');
      const doors = doc.doors.filter(({ material }) => material === 'iron-bars');
      expect(doors).toHaveLength(count);
      for (const door of doors) {
        const front = doc.walls.find(({ id }) => id === door.wallId)!;
        expect(hitsRoom(prisons[0], wallPoint(front, door.position))).toBe(true);
      }
      const guardroom = doc.rooms.find(({ name }) => name === 'Guardroom');
      if (width > 8) {
        expect(new Set(doors.map(({ wallId }) => wallId)).size).toBeGreaterThan(1);
        expect(guardroom).toBeDefined();
        const furniture = doc.props.filter((prop) => hitsRoom(guardroom!, prop));
        expect(furniture.map(({ kind }) => kind)).toEqual(
          expect.arrayContaining(['desk', 'stool']),
        );
        expect(furniture.some(({ kind, mount }) => isPrisonFixture(kind) && !!mount)).toBe(true);
      } else {
        expect(guardroom).toBeUndefined();
      }
      const prisonFixtures = doc.props.filter(({ kind }) => isPrisonFixture(kind));
      expect(prisonFixtures.length).toBeGreaterThan(0);
      expect(prisonFixtures.every((prop) => !!prop.mount && hitsRoom(prisons[0], prop))).toBe(true);
      const entry = doc.props.find(({ kind }) => kind === 'stone-stairs')!;
      const reached = reachable(doc, { x: Math.floor(entry.x), y: Math.floor(entry.y) }, 'stone');
      expect(reached.size).toBe(walkable(doc, 'stone').filter(Boolean).length);
      expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    },
  );

  it('uses the seed to decide whether to add a prison', () => {
    let prisons = 0;
    for (let i = 0; i < 50; i++) {
      const doc = generateLocation('dungeon', 34, 24, 'prison-roll-' + i, {
        dungeon: { furnishings: false, torches: false },
      });
      const count = doc.rooms.filter(({ name }) => name === 'Prison').length;
      expect(count).toBeLessThanOrEqual(1);
      prisons += count;
    }
    expect(prisons).toBeGreaterThanOrEqual(22);
    expect(prisons).toBeLessThanOrEqual(38);
    const doc = generateLocation('dungeon', 34, 24, 'lichen');
    expect(doc.rooms.some(({ name }) => name === 'Prison')).toBe(false);
    expect(doc.doors.some(({ material }) => material === 'iron-bars')).toBe(false);
  });

  it('only adds a sacrificial altar on suitable dry ground for selected furnished seeds', () => {
    const options = { dungeon: { caveLake: 'always' as const } };
    const doc = generateLocation('dungeon', 34, 24, 'mossvault', options);
    const altars = doc.props.filter(({ kind }) => kind === 'sacrificial-altar');
    expect(altars).toHaveLength(1);
    const [altar] = altars;
    const chamber = doc.rooms.find((room) => hitsRoom(room, altar));
    expect(chamber?.name).toBe('Natural cavern');
    expect(canPlaceProp(doc, altar)).toBe(true);
    const floor = doc.floors?.find(({ id }) => id === 'floor-' + chamber?.id);
    for (const { x, y } of propFootprint(altar))
      expect(hitsFloor(floor!, { x: altar.x + x, y: altar.y + y })).toBe(true);
    expect(generateLocation('dungeon', 34, 24, 'mossvault', options)).toEqual(doc);

    const differentSeed = generateLocation('dungeon', 34, 24, 'mosswood', options);
    const unfurnished = generateLocation('dungeon', 34, 24, 'mossvault', {
      dungeon: { ...options.dungeon, furnishings: false },
    });
    for (const map of [differentSeed, unfurnished])
      expect(map.props.some(({ kind }) => kind === 'sacrificial-altar')).toBe(false);
  });

  it.each([
    [8, 8],
    [34, 24],
  ])('keeps alternate routes around collapsed rubble on a %i × %i map', (width, height) => {
    const doc = generateLocation('dungeon', width, height, 'rubble-5');
    const piles = doc.props.filter(({ kind }) => kind === 'collapsed-rubble');
    expect(piles).toHaveLength(1);
    const [pile] = piles;
    expect(doc.rooms.every((room) => !hitsRoom(room, pile))).toBe(true);
    const x = Math.floor(pile.x);
    const y = Math.floor(pile.y);
    const blocked = y * width + x;
    const stairs = doc.props.find(({ kind }) => kind === 'stone-stairs')!;
    const entry = { x: Math.floor(stairs.x), y: Math.floor(stairs.y) };
    const detour = reachable(doc, entry, 'stone', blocked);
    expect(detour.size).toBe(walkable(doc, 'stone').filter(Boolean).length - 1);
    const [before, after] =
      pile.rotation % 180 === 0 ? [blocked - width, blocked + width] : [blocked - 1, blocked + 1];
    expect(detour.has(before)).toBe(true);
    expect(detour.has(after)).toBe(true);
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    expect(generateLocation('dungeon', width, height, 'rubble-5')).toEqual(doc);
  });

  it('builds a customizable farm with separate houses, barn, crops, a gate, and livestock', () => {
    const full = generateLocation('farm', 34, 24, 'goldleaf', {
      farm: { houses: 2, barn: true, fields: 3, fences: true, animals: 'sheep' },
    });
    expect(full.rooms.filter(({ name }) => name === 'Farmhouse')).toHaveLength(2);
    expect(full.rooms.filter(({ name }) => name === 'Barn')).toHaveLength(1);
    expect(full.doors.some(({ double }) => double)).toBe(true);
    expect(
      new Set(full.props.filter(({ kind }) => kind.endsWith('-plot')).map(({ kind }) => kind)).size,
    ).toBe(3);
    expect(full.props.some(({ kind }) => kind === 'timber-gate')).toBe(true);
    const sheep = full.props.filter(({ kind }) => kind.endsWith('sheep'));
    expect(sheep.length).toBeGreaterThan(2);
    expect(new Set(sheep.map(({ y }) => y)).size).toBe(sheep.length);
    expect(full.props.some(({ kind }) => kind === 'firewood-pile')).toBe(true);
    const empty = generateLocation('farm', 34, 24, 'goldleaf', {
      farm: { houses: 1, barn: false, fields: 0, fences: false, animals: 'none' },
    });
    expect(empty.rooms.filter(({ name }) => name === 'Farmhouse')).toHaveLength(1);
    expect(empty.rooms.some(({ name }) => name === 'Barn')).toBe(false);
    expect(
      empty.props.some(
        ({ kind }) => kind.endsWith('-plot') || kind.includes('timber') || kind.endsWith('sheep'),
      ),
    ).toBe(false);
    expect(decodeLocation(encodeLocation(full))).toEqual(full);
  });

  it.each([
    [34, 24, 'mosswood', 3],
    [34, 24, 'goldleaf', 4],
    [55, 60, 'border0', 4],
    [18, 26, 'lichen', 4],
  ] as const)(
    'fits %i × %i farm seed %s with %i houses alongside the barn, crops, and livestock',
    (width, height, seed, houses) => {
      const options = { farm: { houses, fields: 3, animals: 'sheep' } } as const;
      const doc = generateLocation('farm', width, height, seed, options);
      expect(doc.rooms.filter(({ name }) => name === 'Farmhouse')).toHaveLength(houses);
      const barn = doc.rooms.find(({ name }) => name === 'Barn')!;
      expect(barn).toBeDefined();
      expect(
        new Set(doc.props.filter(({ kind }) => kind.endsWith('-plot')).map(({ kind }) => kind))
          .size,
      ).toBe(3);
      expect(doc.props.some(({ kind }) => kind.endsWith('sheep'))).toBe(true);
      expect(doc.props.some((prop) => prop.kind === 'timber-gate' && !insideLot(barn, prop))).toBe(
        true,
      );

      const roadY = Math.floor((height - 1) / 2);
      const roadX = Math.floor((width - 1) / 2);
      const surface = doc.terrain[roadY * width + roadX];
      const doors = doc.doors.flatMap((door) => {
        const wall = doc.walls.find(({ id }) => id === door.wallId)!;
        if (wall.start.y !== wall.end.y || (wall.start.y !== roadY && wall.start.y !== roadY + 1))
          return [];
        return [wallPoint(wall, door.position)];
      });
      expect(doors).toHaveLength(houses + 1);
      expect(doors.every(({ x }) => doc.terrain[roadY * width + Math.floor(x)] === surface)).toBe(
        true,
      );
      expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    },
  );

  it('keeps dirt aisles open and can give each type of livestock a pen', () => {
    const doc = generateLocation('farm', 34, 24, 'goldleaf', { farm: { fields: 3 } });
    const crops = doc.props.filter(({ kind }) => kind.endsWith('-plot'));
    expect(crops.length).toBeGreaterThan(3);
    for (const { x, y } of crops)
      expect(doc.terrain[Math.floor(y) * doc.width + Math.floor(x)]).toBe('wet-dirt');
    const path = reachable(doc, { x: 16, y: 11 }, 'dirt');
    const rowStart = Math.floor(doc.terrain.indexOf('wet-dirt') / doc.width) * doc.width;
    const row = doc.terrain.slice(rowStart, rowStart + doc.width);
    const aisles = row.flatMap((tile, x) =>
      tile === 'dirt' && x > row.indexOf('wet-dirt') && x < row.lastIndexOf('wet-dirt') ? [x] : [],
    );
    expect(aisles).toHaveLength(2);
    for (const aisle of aisles) {
      expect(path.has(rowStart + aisle)).toBe(true);
      expect(crops.every(({ x }) => Math.floor(x) !== aisle)).toBe(true);
    }
    const outdoorPens = (farm: LocationDocument) => {
      const barn = farm.rooms.find(({ name }) => name === 'Barn')!;
      return farm.props.filter((prop) => prop.kind === 'timber-gate' && !insideLot(barn, prop));
    };
    expect(outdoorPens(doc)).toHaveLength(4);
    for (const animal of [/cow$/, /sheep$/, /pig$/, /chicken$/])
      expect(doc.props.some(({ kind }) => animal.test(kind))).toBe(true);
    const shared = generateLocation('farm', 34, 24, 'mosswood', { farm: { fields: 3 } });
    expect(outdoorPens(shared)).toHaveLength(1);
  });

  it.each([
    [50, 50, 'mosswood', 1],
    [55, 60, 'border0', 2],
    [36, 60, 'hayfield', 2],
    [60, 60, 'goldleaf', 4],
    [8, 100, 'mosswood', 2],
  ] as const)(
    'keeps livestock pens compact and accessible on a %i × %i farm',
    (width, height, seed, count) => {
      const doc = generateLocation('farm', width, height, seed);
      const barn = doc.rooms.find(({ name }) => name === 'Barn')!;
      const pending = new Set(
        doc.props.filter((prop) => isFence(prop.kind) && !insideLot(barn, prop)),
      );
      const pens = [];
      const approaches: Point[] = [];
      const junction = { x: Math.floor((width - 1) / 2), y: Math.floor((height - 1) / 2) };
      while (pending.size) {
        const first = pending.values().next().value!;
        pending.delete(first);
        const fence = [first];
        for (const piece of fence) {
          for (const neighbor of pending) {
            if (!fencesJoined(piece, neighbor)) continue;
            fence.push(neighbor);
            pending.delete(neighbor);
          }
        }
        const gates = fence.filter(({ kind }) => kind === 'timber-gate');
        expect(gates).toHaveLength(1);
        expect(fence.filter(({ kind }) => kind === 'timber-rail-corner')).toHaveLength(4);
        const ends = fence.flatMap(fenceEnds);
        const left = Math.min(...ends.map(({ x }) => x));
        const top = Math.min(...ends.map(({ y }) => y));
        const pen = {
          x: left,
          y: top,
          width: Math.max(...ends.map(({ x }) => x)) - left,
          height: Math.max(...ends.map(({ y }) => y)) - top,
        };
        expect(Math.max(pen.width, pen.height)).toBeLessThanOrEqual(12);
        pens.push(pen);
        approaches.push({
          x: Math.floor(gates[0].x),
          y: pen.y < junction.y ? Math.ceil(pen.y + pen.height) : Math.floor(pen.y) - 1,
        });
      }
      expect(pens).toHaveLength(count);
      const surface = doc.terrain[junction.y * width + junction.x];
      const terrain = doc.terrain.map((tile, index) => {
        const center = { x: (index % width) + 0.5, y: Math.floor(index / width) + 0.5 };
        return tile === surface &&
          !doc.water?.[index] &&
          !pens.some((pen) => insideLot(pen, center))
          ? 'dirt'
          : 'void';
      });
      const access = reachable({ ...doc, terrain }, junction, 'dirt');
      for (const { x, y } of approaches) expect(access.has(y * width + x)).toBe(true);
      const livestock = doc.props.filter(({ kind }) => /^(cow)$|sheep$|pig$|chicken$/.test(kind));
      expect(livestock.length).toBeGreaterThan(0);
      expect(livestock.every((prop) => pens.some((pen) => insideLot(pen, prop)))).toBe(true);
      expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    },
  );

  it('uses the seed to move the farm sections and sometimes puts the barn beside the house', () => {
    const section = ({ x, y }: Point) => (x > 16 ? 1 : 0) + (y > 11 ? 2 : 0);
    const locations = {
      home: new Set<number>(),
      barn: new Set<number>(),
      crops: new Set<number>(),
      pasture: new Set<number>(),
    };
    let neighboring = 0;
    const seeds = [
      'goldleaf',
      'hayfield',
      'mosswood',
      'orchard',
      'pasture0',
      'pasture6',
      'pasture7',
      'pasture71',
      'pasture73',
    ];
    for (const seed of seeds) {
      const doc = generateLocation('farm', 34, 24, seed);
      const house = doc.rooms.find(({ name }) => name === 'Farmhouse')!;
      const barn = doc.rooms.find(({ name }) => name === 'Barn')!;
      const crop = doc.props.find(({ kind }) => kind.endsWith('-plot'))!;
      const livestock = doc.props.find(({ kind }) => /cow|sheep|pig|chicken/.test(kind))!;
      locations.home.add(section(house));
      locations.barn.add(section(barn));
      locations.crops.add(section(crop));
      locations.pasture.add(section(livestock));
      if (section(house) === section(barn)) {
        neighboring++;
        const [left, right] = [house, barn].sort((a, b) => a.x - b.x);
        const gap = right.x - (left.x + left.width);
        expect(gap).toBeGreaterThanOrEqual(1);
        expect(gap).toBeLessThanOrEqual(4);
      }
      const entrances = doc.doors.filter((door) =>
        doc.walls.some(
          ({ id, start, end }) =>
            id === door.wallId && start.y === end.y && (start.y === 11 || start.y === 12),
        ),
      );
      expect(entrances).toHaveLength(2);
    }
    for (const positions of Object.values(locations)) expect(positions.size).toBe(4);
    expect(neighboring).toBeGreaterThan(0);
    expect(neighboring).toBeLessThan(seeds.length);
  });

  it.each([
    ['mosswood', 'dirt', ['west', 'east']],
    ['orchard', 'worn-stone-track', ['south', 'west', 'east']],
    ['pasture14', 'stone-track', ['north', 'south', 'west', 'east']],
  ] as const)('gives farm seed %s its own road surface and exits', (seed, material, outlets) => {
    const doc = generateLocation('farm', 34, 24, seed, { farm: { fields: 3 } });
    const x = 16;
    const y = 11;
    const roads = {
      north: x,
      south: (doc.height - 1) * doc.width + x,
      west: y * doc.width,
      east: y * doc.width + doc.width - 1,
    };
    expect(doc.terrain[y * doc.width + x]).toBe(material);
    expect(
      Object.keys(roads).filter(
        (side) => doc.terrain[roads[side as keyof typeof roads]] === material,
      ),
    ).toEqual(outlets);
    const dirt = {
      ...doc,
      terrain: doc.terrain.map((tile) => (tile === material ? 'dirt' : tile)),
    };
    const network = reachable(dirt, { x, y }, 'dirt');
    expect(network.size).toBe(dirt.terrain.filter((tile) => tile === 'dirt').length);
    for (const door of doc.doors) {
      const wall = doc.walls.find(({ id }) => id === door.wallId)!;
      if (wall.start.y !== wall.end.y || (wall.start.y !== y && wall.start.y !== y + 1)) continue;
      expect(network.has(y * doc.width + Math.floor(wallPoint(wall, door.position).x))).toBe(true);
    }
  });

  it('connects tall crop fields even with both vertical road branches omitted', () => {
    const doc = generateLocation('farm', 8, 38, 'mosswood', { farm: { fields: 3 } });
    const x = 3;
    const y = 18;
    expect(doc.terrain[x]).toBe('grass');
    expect(doc.terrain[(doc.height - 1) * doc.width + x]).toBe('grass');
    const path = reachable(doc, { x, y }, 'dirt');
    expect(path.size).toBe(doc.terrain.filter((tile) => tile === 'dirt').length);
  });

  it('extends the road to every lengthwise crop aisle on wide maps', () => {
    const doc = generateLocation('farm', 64, 8, 'farm-range27', {
      farm: { houses: 2, barn: false, fields: 3, animals: 'sheep' },
    });
    const x = 31;
    const y = 3;
    const material = doc.terrain[y * doc.width + x];
    const dirt = {
      ...doc,
      terrain: doc.terrain.map((tile) => (tile === material ? 'dirt' : tile)),
    };
    const path = reachable(dirt, { x, y }, 'dirt');
    expect(path.size).toBe(dirt.terrain.filter((tile) => tile === 'dirt').length);
  });

  it('furnishes farmhouses, horse stalls, and a flowering farm apiary', () => {
    const doc = generateLocation('farm', 34, 24, 'pasture35', { farm: { houses: 2, fields: 3 } });
    const barn = doc.rooms.find(({ name }) => name === 'Barn')!;
    expect(doc.rooms.some(({ name }) => name === 'Pantry')).toBe(true);
    expect(doc.props.some(({ kind }) => kind === 'double-bed')).toBe(true);
    for (const home of doc.rooms.filter(({ name }) => name === 'Farmhouse')) {
      const seating = doc.props.filter((prop) => prop.kind === 'stool' && insideLot(home, prop));
      expect(seating.length).toBeGreaterThanOrEqual(2);
      expect(seating.length).toBeLessThanOrEqual(6);
    }
    const hearths = doc.props.filter(({ kind }) => isFireplace(kind));
    expect(hearths.length).toBeGreaterThan(0);
    for (const { mount } of hearths)
      expect(
        doc.props.some(
          ({ kind, mount: chimney }) =>
            kind === 'chimney' &&
            chimney?.wallId === mount?.wallId &&
            chimney?.position === mount?.position &&
            chimney?.side !== mount?.side,
        ),
      ).toBe(true);

    expect(doc.props.some((prop) => prop.kind.endsWith('horse') && insideLot(barn, prop))).toBe(
      true,
    );
    expect(
      doc.props.filter((prop) => prop.kind === 'loose-hay' && insideLot(barn, prop)).length,
    ).toBeGreaterThan(4);
    expect(
      doc.props.filter(({ kind }) => kind === 'staked-haystack').length,
    ).toBeGreaterThanOrEqual(3);
    expect(doc.props.some(({ kind }) => /cart$|wagon$/.test(kind))).toBe(true);
    expect(doc.props.some(({ kind }) => kind === 'scythe')).toBe(true);
    expect(doc.props.some(({ kind }) => kind === 'firewood-pile')).toBe(true);
    const hive = doc.props.find(({ kind }) => kind === 'beehive' || kind === 'straw-apiary')!;
    const nearby = doc.props.filter((prop) => Math.hypot(prop.x - hive.x, prop.y - hive.y) < 2.4);
    expect(
      nearby.filter(({ kind }) => kind === 'bee' || kind.startsWith('bee-')).length,
    ).toBeGreaterThanOrEqual(4);
    expect(
      nearby.filter(({ kind }) => ['wildflowers', 'poppies', 'lavender'].includes(kind)).length,
    ).toBeGreaterThanOrEqual(3);
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });

  it('builds the farmhouse oven against the kitchen wall', () => {
    const doc = generateLocation('farm', 34, 24, 'orchard');
    const oven = doc.props.find(({ kind }) => kind === 'bread-oven')!;
    const house = doc.rooms.find(({ name }) => name === 'Farmhouse')!;
    expect(insideLot(house, oven)).toBe(true);
    const wall = doc.walls.find(({ id }) => id === oven.mount?.wallId)!;
    expect(Math.abs(oven.y - wall.start.y)).toBeCloseTo(
      (wallThickness(wall) + 1.31 * (oven.scale ?? 1)) / 2,
      8,
    );
    expect(canPlaceProp(doc, oven)).toBe(true);
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });

  it('plants trees and bushes around some farmhouses and keeps the fields clear', () => {
    const options = { farm: { fields: 3 } };
    const doc = generateLocation('farm', 34, 24, 'hayfield', options);
    const isTree = (kind: PropKind) =>
      kind === 'green-canopy' || treeKinds.some((tree) => tree === kind);
    const plants = doc.props.filter(({ kind }) => isTree(kind) || isBush(kind));
    const southwest = plants.filter(({ x, y }) => x < 16 && y > 11);
    expect(southwest.some(({ kind }) => isTree(kind))).toBe(true);
    expect(southwest.some(({ kind }) => isBush(kind))).toBe(true);
    // Both fields are in the eastern half for this seed.
    for (const plant of plants) {
      expect(plant.x).toBeLessThan(16);
      expect(dryForestProp(doc, plant)).toBe(true);
      expect(canPlaceProp(doc, plant)).toBe(true);
    }
  });

  it('plants rows of fruit trees in otherwise unused farm sections', () => {
    const options = { farm: { fields: 3 } };
    const doc = generateLocation('farm', 34, 24, 'pasture7', options);
    const orchard = doc.props.filter(
      ({ kind, x, y }) => /^(apple|pear|plum)-tree$/.test(kind) && x < 16 && y > 11,
    );
    expect(orchard).toHaveLength(15);
    expect(new Set(orchard.map(({ kind }) => kind)).size).toBe(3);
    const rows = new Set(orchard.map(({ y }) => y));
    expect(rows.size).toBe(3);
    for (const y of rows) expect(orchard.filter((tree) => tree.y === y)).toHaveLength(5);
    const road = { x: 16, y: 11 };
    const surface = doc.terrain[road.y * doc.width + road.x];
    const connected = reachable(
      { ...doc, terrain: doc.terrain.map((tile) => (tile === surface ? 'dirt' : tile)) },
      road,
      'dirt',
    );
    const left = Math.floor(Math.min(...orchard.map(({ x }) => x)));
    for (const y of [...rows].sort((a, b) => a - b).slice(0, -1)) {
      for (let x = left; x < road.x; x++) {
        const index = (y + 1) * doc.width + x;
        expect(doc.terrain[index]).toBe('dirt');
        expect(connected.has(index)).toBe(true);
      }
    }
    expect(doc.rooms.every(({ x, y }) => x >= 16 || y <= 11)).toBe(true);
    for (const tree of orchard) {
      expect(dryForestProp(doc, tree)).toBe(true);
      expect(canPlaceProp(doc, tree)).toBe(true);
    }
    expect(generateLocation('farm', 34, 24, 'pasture7', options)).toEqual(doc);
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    const second = generateLocation('farm', 34, 24, 'pasture6', options);
    expect(
      second.props.filter(({ kind, x, y }) => kind === 'pear-tree' && x > 16 && y < 11),
    ).toHaveLength(18);
  });

  it('plants fruit trees in every available section on a compact farm', () => {
    const doc = generateLocation('farm', 8, 8, 'compact-orchard', {
      farm: { barn: false, fields: 0, fences: false, animals: 'none' },
    });
    const section = ({ x, y }: Point) => (x > 3 ? 1 : 0) + (y > 3 ? 2 : 0);
    const trees = doc.props.filter(({ kind }) => /^(apple|pear|plum)-tree$/.test(kind));
    expect(trees).toHaveLength(3);
    expect(new Set(trees.map(section)).size).toBe(3);
    expect(trees.every((tree) => section(tree) !== section(doc.rooms[0]))).toBe(true);
    expect(trees.every((tree) => dryForestProp(doc, tree))).toBe(true);
  });

  it('fills a large open farmyard with trees, flowers, and a cart with crates', () => {
    const doc = generateLocation('farm', 40, 40, 'q2nuku4g');
    const yard = doc.props.filter(({ x, y }) => x > 27 && y < 9);
    const cart = yard.find(({ kind }) => kind === 'handcart')!;
    const crates = yard.filter(
      ({ kind, x, y }) => kind === 'crate' && Math.hypot(x - cart.x, y - cart.y) < 1.8,
    );
    expect(crates.length).toBeGreaterThanOrEqual(2);
    expect(yard.some(({ kind }) => treeKinds.some((tree) => tree === kind))).toBe(true);
    expect(
      yard.filter(({ kind }) => ['wildflowers', 'poppies', 'lavender'].includes(kind)).length,
    ).toBeGreaterThan(5);
    for (const prop of [cart, ...crates]) {
      expect(dryForestProp(doc, prop)).toBe(true);
      expect(canPlaceProp(doc, prop)).toBe(true);
    }
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });

  it('plants trees, flowers, and bees in the open southern yards of jc7f05zv', () => {
    const doc = generateLocation('farm', 40, 40, 'jc7f05zv');
    const trees = [
      doc.props.find(({ kind, x, y }) => kind === 'apple-tree' && x < 19 && y > 27),
      doc.props.find(({ kind, x, y }) => kind === 'wild-oak' && x > 19 && x < 35 && y > 27),
    ];
    const flowers = doc.props.filter(
      ({ kind, y }) => y > 27 && ['wildflowers', 'poppies', 'lavender'].includes(kind),
    );
    const bees = doc.props.filter(
      ({ kind, y }) => y > 27 && (kind === 'bee' || kind.startsWith('bee-')),
    );
    for (const tree of trees) {
      expect(tree).toBeDefined();
      expect(dryForestProp(doc, tree!)).toBe(true);
      expect(flowers.some(({ x, y }) => Math.hypot(x - tree!.x, y - tree!.y) < 2)).toBe(true);
    }
    for (const side of [-1, 1]) expect(bees.some(({ x }) => (x - 19) * side > 0)).toBe(true);
    for (const bee of bees) {
      expect(dryForestProp(doc, bee)).toBe(true);
      expect(flowers.some(({ x, y }) => Math.hypot(x - bee.x, y - bee.y) < 1.45)).toBe(true);
    }
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });

  it('plants the meadow behind a compact paddock while keeping its gate and interior clear', () => {
    const doc = generateLocation('farm', 50, 50, 'mosswood');
    const fences = doc.props.filter(({ kind, x, y }) => isFence(kind) && x > 25 && y > 24);
    const fencePoints = fences.flatMap(fenceEnds);
    const left = Math.min(...fencePoints.map(({ x }) => x));
    const right = Math.max(...fencePoints.map(({ x }) => x));
    const rear = Math.max(...fencePoints.map(({ y }) => y));
    const gate = fences.find(({ kind }) => kind === 'timber-gate')!;
    const isTree = (kind: PropKind) =>
      kind.endsWith('-canopy') || treeKinds.some((tree) => tree === kind);
    const isFlower = (kind: PropKind) => ['wildflowers', 'poppies', 'lavender'].includes(kind);
    const vegetation = doc.props.filter(
      ({ kind }) => isTree(kind) || isFlower(kind) || isBush(kind),
    );
    const meadow = vegetation.filter(({ x, y }) => x > 25 && y > rear);

    expect(meadow.filter(({ kind }) => isTree(kind)).length).toBeGreaterThanOrEqual(4);
    expect(meadow.filter(({ kind }) => isFlower(kind)).length).toBeGreaterThanOrEqual(7);
    expect(meadow.every((prop) => dryForestProp(doc, prop))).toBe(true);
    expect(vegetation.some(({ x, y }) => x > left && x < right && y > 24 && y < rear)).toBe(false);
    expect(doc.terrain[Math.floor(gate.y) * doc.width + Math.floor(gate.x)]).toBe('grass');
  });

  it('starts a forest or adds scattered trees along the edge of a large farm', () => {
    const forest = generateLocation('farm', 40, 28, 'border0');
    expect(forest.terrain.slice(0, 5 * forest.width)).toContain('scrub');
    expect(forest.props.some(({ kind, y }) => y < 5 && kind.endsWith('-canopy'))).toBe(true);
    const sparse = generateLocation('farm', 40, 28, 'border3');
    expect(sparse.terrain).not.toContain('scrub');
    const trees = sparse.props.filter(
      ({ kind, x }) =>
        x < 3 &&
        ['silver-leaf-canopy', 'white-blossom-tree', 'willow-canopy', 'wild-oak'].includes(kind),
    );
    expect(trees.length).toBeGreaterThan(0);
    expect(trees.length).toBeLessThan(8);
    expect(trees.every((tree) => dryForestProp(sparse, tree))).toBe(true);
  });

  it.each([
    [40, 28, 0],
    [8, 40, 90],
  ] as const)(
    'bridges the moat and connects the road to the gate on %i × %i farms',
    (width, height, rotation) => {
      const doc = generateLocation('farm', width, height, 'border4', { farm: { fields: 3 } });
      expect(doc.walls.filter(({ type }) => type === 'city')).toHaveLength(2);
      const gate = doc.doors.find(({ material }) => material === 'iron')!;
      expect(gate.double).toBe(true);
      const frame = doc.walls.find(({ id }) => id === gate.wallId)!;
      const door = wallPoint(frame, gate.position);
      const bridge = doc.props.find(({ kind }) => kind === 'flagstone-bridge')!;
      const stair = doc.props.find(({ kind }) => kind === 'stone-stairs')!;
      const depth = (point: Point) => (rotation === 0 ? point.x : point.y);
      expect(bridge.rotation).toBe(rotation);
      expect(depth(stair)).toBeLessThan(depth(door));
      expect(depth(door)).toBeLessThan(depth(bridge));
      expect(doc.rooms.every((room) => depth(room) > depth(bridge))).toBe(true);
      expect(doc.water?.[Math.floor(bridge.y) * width + Math.floor(bridge.x)]).toBeGreaterThan(0);
      const road = { x: Math.floor((width - 1) / 2), y: Math.floor((height - 1) / 2) };
      const surface = doc.terrain[road.y * width + road.x];
      const connected = reachable(
        { ...doc, terrain: doc.terrain.map((tile) => (tile === surface ? 'dirt' : tile)) },
        road,
        'dirt',
      );
      expect(connected.has(Math.floor(door.y) * width + Math.floor(door.x))).toBe(true);
      expect(connected.has(Math.floor(bridge.y) * width + Math.floor(bridge.x))).toBe(true);
      expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    },
  );

  it('can draw a dry city wall at 40 tiles and leaves the edges alone below 40', () => {
    const wall = generateLocation('farm', 40, 28, 'border7');
    expect(wall.walls.some(({ type }) => type === 'city')).toBe(true);
    expect(wall.water).toBeUndefined();
    const small = generateLocation('farm', 39, 39, 'border7');
    expect(small.walls.some(({ type }) => type === 'city')).toBe(false);
  });

  it('generates a configurable city with paved streets, market, gates, and street lighting', () => {
    const full = generateLocation('city', 34, 24, 'market street', {
      city: { buildings: 'dense', walls: true, market: true, people: true, lanterns: true },
    });
    expect(full.terrain).toContain('stone-track');
    expect(full.terrain).toContain('flagstone');
    expect(full.walls.some(({ type }) => type === 'city')).toBe(true);
    expect(full.doors.filter(({ material, double }) => material === 'iron' && double)).toHaveLength(
      4,
    );
    const stalls = full.props.filter(({ kind }) =>
      marketStallKinds.some((stall) => stall === kind),
    );
    expect(stalls).toHaveLength(4);
    expect(new Set(stalls.map(({ kind }) => kind)).size).toBe(4);
    expect(full.props.some(({ kind }) => tentSpriteKinds.some((tent) => tent === kind))).toBe(
      false,
    );
    const statue = full.props.find(
      ({ kind }) => kind !== 'stone-fountain' && statueSpriteKinds.some((style) => style === kind),
    );
    expect(statue).toMatchObject({ x: 17, y: 12 });
    for (let y = 8; y < 16; y++)
      expect(full.terrain.slice(y * full.width + 13, y * full.width + 21)).toEqual(
        Array(8).fill('flagstone'),
      );
    const guestRooms = full.rooms.filter(({ name }) => name === 'Inn guest room');
    expect(guestRooms.length).toBeGreaterThanOrEqual(2);
    expect(
      full.walls.some(
        ({ id }) => full.doors.filter(({ wallId }) => wallId === id).length === guestRooms.length,
      ),
    ).toBe(true);
    expect(full.props.some(({ kind }) => kind === 'square-lantern')).toBe(true);
    const quiet = generateLocation('city', 34, 24, 'market street', {
      city: { buildings: 'sparse', walls: false, market: false, people: false, lanterns: false },
    });
    expect(full.rooms.length).toBeGreaterThan(quiet.rooms.length);
    expect(quiet.walls.some(({ type }) => type === 'city')).toBe(false);
    expect(
      quiet.props.some(
        ({ kind }) => marketStallKinds.some((stall) => stall === kind) || kind === 'square-lantern',
      ),
    ).toBe(false);
    expect(decodeLocation(encodeLocation(full))).toEqual(full);
  });

  it('fills open western lots with homes and planted courtyards while leaving the streets open', () => {
    const doc = generateLocation('city', 30, 20, 'civic4', {
      city: { market: false, townHall: false },
    });
    expect(doc.rooms.some(({ name, x, y }) => name === 'House' && x <= 3 && y < 9)).toBe(true);
    for (const north of [true, false]) {
      const west = doc.props.filter(({ x, y }) => x < 14 && y < 9 === north);
      const courtyard = west.filter(
        ({ kind }) =>
          kind === 'bench' ||
          kind === 'round-flower-planter' ||
          kind.endsWith('-tree') ||
          kind === 'green-canopy',
      );
      expect(courtyard.some(({ kind }) => kind === 'bench')).toBe(true);
      expect(courtyard.some(({ kind }) => kind === 'round-flower-planter')).toBe(true);
      expect(courtyard.every((prop) => dryForestProp(doc, prop) && canPlaceProp(doc, prop))).toBe(
        true,
      );
    }
    expect(doc.terrain[9 * doc.width + 2]).toBe('stone-track');
  });

  it('seats city dining tables and varies the furnishings in generated homes', () => {
    const options = { city: { market: false, townHall: false } } as const;
    const city = generateLocation('city', 30, 20, 'civic4', options);
    const multiBedCity = generateLocation('city', 40, 34, 'civic3', options);
    const collected = new Set<PropKind>();
    let furnishedDesk = false;
    let familyDining = false;
    for (const doc of [city, multiBedCity]) {
      for (const home of doc.rooms.filter(({ name }) => name === 'House')) {
        const props = doc.props.filter((prop) => insideLot(home, prop));
        const beds = props.filter(({ kind }) => kind === 'bed');
        const table = props.find(({ kind }) => kind === 'table' || kind === 'round-table');
        const seats = props.filter(({ kind }) => kind === 'chair' || kind === 'stool');
        for (const { kind } of props) collected.add(kind);
        if (table) {
          const nearby = seats.filter(
            (seat) => Math.hypot(seat.x - table.x, seat.y - table.y) < 1.08,
          );
          expect(nearby.length).toBeGreaterThanOrEqual(beds.length > 1 ? 3 : 1);
          familyDining ||= beds.length > 1 && nearby.length >= 3;
        } else {
          expect(beds.length).toBeLessThan(2);
        }
        const hearth = props.find(({ kind }) => isFireplace(kind));
        if (hearth) {
          expect(
            doc.props.some(
              ({ kind, mount }) =>
                kind === 'chimney' &&
                mount?.wallId === hearth.mount?.wallId &&
                mount?.position === hearth.mount?.position &&
                mount?.side !== hearth.mount?.side,
            ),
          ).toBe(true);
        }
        const desk = props.find(({ kind }) => kind === 'desk');
        if (desk) {
          expect(
            seats.some(
              (seat) => seat.kind === 'chair' && Math.hypot(seat.x - desk.x, seat.y - desk.y) < 0.9,
            ),
          ).toBe(true);
          furnishedDesk ||= props.some((prop) => itemOnFurniture([desk], prop));
        }
        expect(props.every((prop) => canPlaceProp(doc, prop))).toBe(true);
      }
      expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    }
    expect(familyDining).toBe(true);
    expect(furnishedDesk).toBe(true);
    expect([...collected].some(isFireplace)).toBe(true);
    expect([...collected]).toEqual(
      expect.arrayContaining(['crate', 'jug', 'wardrobe', 'carpet', 'cobweb', 'dust']),
    );
  });

  it.each([
    [60, 64],
    [64, 60],
  ])('keeps ordinary houses to one room on a %i × %i city', (width, height) => {
    const doc = generateLocation('city', width, height, 'civic4');
    expect(doc.rooms.some(({ name }) => name === 'House')).toBe(true);
    expect(doc.rooms.some(({ name }) => name?.startsWith('House '))).toBe(false);
  });

  it('generates furnished two- and three-room houses in a larger city', () => {
    const doc = generateLocation('city', 61, 61, 'civic4');
    const houses = doc.rooms.filter(({ name }) => name === 'House');
    const bedrooms = doc.rooms.filter(({ name }) => name === 'House bedroom');
    const annexes = doc.rooms.filter(
      ({ name }) => name === 'House study' || name === 'House storeroom',
    );
    expect(annexes.map(({ name }) => name)).toEqual(
      expect.arrayContaining(['House study', 'House storeroom']),
    );
    expect(bedrooms.length).toBeGreaterThan(annexes.length);
    expect(houses.length).toBeGreaterThan(bedrooms.length);
    const doorPoints = doc.doors.map(({ wallId, position }) =>
      wallPoint(
        doc.walls.find(({ id }) => id === wallId)!,
        position,
      ),
    );
    for (const bedroom of bedrooms) {
      const living = houses.find(
        ({ x, y, height, width }) =>
          x === bedroom.x &&
          width >= bedroom.width &&
          (y + height === bedroom.y || bedroom.y + bedroom.height === y),
      )!;
      expect(living).toBeDefined();
      const partitionY = living.y < bedroom.y ? bedroom.y : living.y;
      const outsideY = living.y < bedroom.y ? living.y : living.y + living.height;
      expect(
        doorPoints.some(
          ({ x, y }) => y === outsideY && x > living.x && x < living.x + living.width,
        ),
      ).toBe(true);
      expect(
        doorPoints.some(
          ({ x, y }) => y === partitionY && x > bedroom.x && x < bedroom.x + bedroom.width,
        ),
      ).toBe(true);
      const livingProps = doc.props.filter((prop) => insideLot(living, prop));
      expect(livingProps.some(({ kind }) => kind === 'table' || kind === 'round-table')).toBe(true);
      expect(livingProps.some(({ kind }) => kind === 'chair' || kind === 'stool')).toBe(true);
      const featureRandom = seededRandom(
        doc.seed + '/city-house-features/' + living.x + '/' + living.y,
      );
      const hearth = livingProps.find(({ kind }) => isFireplace(kind));
      expect(Boolean(hearth)).toBe(featureRandom() < 0.5);
      if (hearth) {
        const chimney = doc.props.find(
          ({ kind, mount }) =>
            kind === 'chimney' &&
            mount?.wallId === hearth.mount?.wallId &&
            mount?.position === hearth.mount?.position &&
            mount?.side === -hearth.mount!.side,
        )!;
        expect(chimney).toBeDefined();
        expect(lightSource(hearth)?.strength).toBeGreaterThan(0);
        expect(canPlaceProp(doc, chimney)).toBe(true);
      }
      const beds = doc.props.filter(
        (prop) => (prop.kind === 'bed' || prop.kind === 'double-bed') && insideLot(bedroom, prop),
      );
      expect(beds.map(({ kind }) => kind)).toEqual(['double-bed']);
      expect(canPlaceProp(doc, beds[0])).toBe(true);
      const annex = annexes.find(
        ({ x, y }) =>
          x === bedroom.x + bedroom.width && y === bedroom.y && x < living.x + living.width,
      );
      if (annex)
        expect(
          doorPoints.some(
            ({ x, y }) => y === partitionY && x > annex.x && x < annex.x + annex.width,
          ),
        ).toBe(true);
      if (annex || !hearth) {
        const stock = doc.props.filter((prop) => insideLot(annex ?? bedroom, prop));
        const study = annex ? annex.name === 'House study' : featureRandom() < 0.5;
        if (study) {
          const desk = stock.find(({ kind }) => kind === 'desk')!;
          expect(desk).toBeDefined();
          expect(
            stock.filter((prop) => prop.kind === 'book' && itemOnFurniture([desk], prop)),
          ).toHaveLength(2);
          expect(stock.some(({ kind }) => kind === 'bookshelf')).toBe(true);
        } else {
          expect(stock.map(({ kind }) => kind)).toEqual(
            expect.arrayContaining(['crate', 'barrel']),
          );
        }
      }
    }
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    expect(generateLocation('city', 61, 61, 'civic4')).toEqual(doc);
  });

  it('fits a compact chimney beside a paved city street when the other wall is occupied', () => {
    const doc = blankLocation(16, 16);
    doc.seed = 'pavement';
    const living = addBuilding(
      doc,
      { x: 5, y: 5, width: 5, height: 4 },
      { front: 'north', material: 'brick', floor: 'flagstone' },
    );
    addWall(doc, { x: 4.55, y: 5 }, { x: 4.55, y: 9 }, { material: 'stone' });
    fillLot(doc, { x: 10, y: 5, width: 2, height: 4 }, 'stone-track');
    const random = seededRandom(doc.seed);
    furnishCityHouse(doc, divideCityHome(doc, living, 'north', 2, random), random);
    const hearth = doc.props.find((prop) => isFireplace(prop.kind) && insideLot(living, prop))!;
    const chimney = doc.props.find(
      ({ kind, mount }) =>
        kind === 'chimney' &&
        mount?.wallId === hearth.mount?.wallId &&
        mount?.position === hearth.mount?.position &&
        mount?.side === -hearth.mount!.side,
    )!;
    expect(hearth.scale).toBe(0.62);
    expect(chimney.x).toBeGreaterThan(living.x + living.width);
    expect(canPlaceProp(doc, chimney)).toBe(true);
  });

  it('rests the barracks shield on furniture alongside the table candle', () => {
    const doc = generateLocation('city', 34, 24, 'civic4');
    const room = doc.rooms.find(({ name }) => name === 'Barracks')!;
    const props = doc.props.filter((prop) => insideLot(room, prop));
    const table = props.find(({ kind }) => kind === 'table')!;
    const shield = props.find(({ kind }) => kind === 'shield')!;
    expect(shield).toBeDefined();
    expect(itemOnFurniture([table], shield)).toBe(true);
    expect(props.some((prop) => prop.kind === 'candle' && itemOnFurniture([table], prop))).toBe(
      true,
    );
    expect(canPlaceProp(doc, shield)).toBe(true);
    expect(propPaintOrder([shield, table])).toEqual([table, shield]);
  });

  it.each([
    [34, 24, 'border0', 4, 2],
    [34, 24, 'market street', 4, 3],
    [30, 20, 'market street', 3, 3],
    [18, 30, 'border0', 2, 2],
    [26, 18, 'civic0', 2, 2],
  ] as const)(
    'furnishes the inn on a %i × %i map with seed %s',
    (width, height, seed, tableCount, guestCount) => {
      const doc = generateLocation('city', width, height, seed);
      const taproom = doc.rooms.find(({ name }) => name === 'Inn taproom')!;
      const props = doc.props.filter((prop) => insideLot(taproom, prop));
      const counter = props.find(({ kind }) => kind === 'bar-counter')!;
      expect(counter).toBeDefined();
      const drinks = props.filter((prop) => itemOnFurniture([counter], prop));
      expect(drinks.filter(({ kind }) => kind === 'wine-bottle')).toHaveLength(2);
      expect(drinks.some(({ kind }) => beerMugKinds.some((mug) => mug === kind))).toBe(true);
      expect(propPaintOrder([...drinks, counter])).toEqual([counter, ...drinks]);
      const barrel = props.find(({ kind }) => kind === 'tapped-ale-barrel')!;
      expect(Math.min(barrel.x - taproom.x, taproom.x + taproom.width - barrel.x)).toBeLessThan(
        0.6,
      );
      expect(Math.min(barrel.y - taproom.y, taproom.y + taproom.height - barrel.y)).toBeLessThan(
        0.6,
      );
      const tables = props.filter(({ kind }) => kind === 'table' || kind === 'round-table');
      expect(tables).toHaveLength(tableCount);
      expect(props.filter(({ kind }) => kind === 'stool').length).toBeGreaterThanOrEqual(
        tableCount + 2,
      );
      for (const table of tables) {
        expect(
          props.some(
            (prop) => prop.kind === 'stool' && Math.hypot(prop.x - table.x, prop.y - table.y) < 1,
          ),
        ).toBe(true);
      }
      const entryX = taproom.x + Math.floor(taproom.width / 2) + 0.5;
      for (const prop of props.filter(({ kind }) => !isGroundCover(kind))) {
        const bounds = propFootprint(prop).map(({ x }) => prop.x + x);
        expect(Math.max(...bounds) <= entryX - 0.3 || Math.min(...bounds) >= entryX + 0.3).toBe(
          true,
        );
      }
      if (taproom.width >= 7) {
        const rug = props.find(({ kind }) => kind === 'carpet')!;
        const fire = props.find(({ kind }) => kind === 'brazier')!;
        expect(Math.abs(rug.x - entryX)).toBeLessThan(0.75);
        expect(Math.abs(fire.y - rug.y)).toBeLessThan(0.1);
        expect(lightSource(fire)?.strength).toBeGreaterThan(0);
        expect(props.some(({ kind }) => kind === 'bench')).toBe(true);
        const pad = doc.floors?.find((floor) => hitsFloor(floor, fire))!;
        expect(pad?.material).toBe('flagstone');
        expect(
          propFootprint(fire).every(({ x, y }) => hitsFloor(pad, { x: fire.x + x, y: fire.y + y })),
        ).toBe(true);
        const rugHalfWidth = (rectangularPropSize('carpet')!.width * (rug.scale ?? 1)) / 2;
        expect(pad.outline.every(({ x }) => Math.abs(x - rug.x) > rugHalfWidth)).toBe(true);
        expect(hitsFloor(pad, rug)).toBe(false);
        expect(doc.terrain[Math.floor(rug.y) * doc.width + Math.floor(rug.x)]).toBe('wood');
      }
      expect(props.every((prop) => canPlaceProp(doc, prop))).toBe(true);
      const guests = doc.rooms.filter(({ name }) => name === 'Inn guest room');
      expect(guests).toHaveLength(guestCount);
      for (const guest of guests) {
        const furnishings = doc.props.filter((prop) => insideLot(guest, prop));
        expect(furnishings.map(({ kind }) => kind)).toEqual(
          expect.arrayContaining(['bed', 'chest', 'round-table', 'stool']),
        );
        const table = furnishings.find(({ kind }) => kind === 'round-table')!;
        const stool = furnishings.find(({ kind }) => kind === 'stool')!;
        expect(Math.hypot(table.x - stool.x, table.y - stool.y)).toBeLessThan(0.72);
        const sharedWallY = guest.y < taproom.y ? taproom.y : guest.y;
        const guestDoors = doc.doors.filter((door) => {
          const wall = doc.walls.find(({ id }) => id === door.wallId)!;
          if (wall.start.y !== sharedWallY || wall.end.y !== sharedWallY) return false;
          const { x } = wallPoint(wall, door.position);
          return x > guest.x && x < guest.x + guest.width;
        });
        expect(guestDoors).toHaveLength(1);
        if (guest.width >= 4) {
          const wardrobe = furnishings.find(({ kind }) => kind === 'wardrobe')!;
          expect(wardrobe).toBeDefined();
          const inset = Math.min(wardrobe.y - guest.y, guest.y + guest.height - wardrobe.y);
          expect(inset).toBeCloseTo(
            (furnitureSizes.wardrobe.height * (wardrobe.scale ?? 1) + defaultWallThickness) / 2,
            1,
          );
        }
        expect(furnishings.every((prop) => canPlaceProp(doc, prop))).toBe(true);
      }
      expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    },
  );

  it.each([
    [34, 24],
    [12, 12],
    [10, 10],
  ])('gives each walled district stairs to its rampart deck on a %i × %i map', (width, height) => {
    const doc = generateLocation('city', width, height, 'watchtower');
    const stairs = doc.props.filter(({ kind }) => kind === 'stone-stairs');
    const walls = doc.walls.filter(({ type }) => type === 'city');
    expect(stairs).toHaveLength(4);
    const district = ({ x, y }: Point) => (x < width / 2 ? 0 : 1) + (y < height / 2 ? 0 : 2);
    expect(new Set(stairs.map(district)).size).toBe(4);
    for (const step of stairs) {
      const horizontal = step.rotation % 180 !== 0;
      const depth = horizontal ? 'x' : 'y';
      const along = horizontal ? 'y' : 'x';
      const run = stairSize.height * (step.scale ?? 1);
      const inward = step.rotation === 0 || step.rotation === 270 ? 1 : -1;
      const head = step[depth] - (inward * run) / 2;
      const foot = step[depth] + (inward * run) / 2;
      expect(
        walls.some(
          (wall) =>
            wall.start[depth] === wall.end[depth] &&
            step[along] > Math.min(wall.start[along], wall.end[along]) &&
            step[along] < Math.max(wall.start[along], wall.end[along]) &&
            Math.abs(head - wall.start[depth]) < wallThickness(wall) / 2 - cityParapetWidth &&
            (foot - wall.start[depth]) * inward > wallThickness(wall) / 2,
        ),
      ).toBe(true);
    }
    const open = generateLocation('city', width, height, 'watchtower', { city: { walls: false } });
    expect(open.props.some(({ kind }) => kind === 'stone-stairs')).toBe(false);
  });

  it('joins parallel stairs to the side walls with landings and clear paved approaches', () => {
    const doc = generateLocation('city', 34, 24, 'border0');
    const walls = doc.walls.filter(({ type }) => type === 'city');
    const landings = walls.filter((wall) => wallLength(wall) < 2);
    expect(landings).toHaveLength(2);
    for (const landing of landings) {
      expect(landing.start.y).toBe(landing.end.y);
      expect(
        walls.some(
          ({ start, end }) =>
            start.x === landing.start.x &&
            end.x === landing.start.x &&
            start.y < landing.start.y &&
            end.y > landing.start.y,
        ),
      ).toBe(true);
      const step = doc.props.find(
        ({ kind, x, y, rotation }) =>
          kind === 'stone-stairs' &&
          rotation === 180 &&
          Math.abs(x - landing.end.x) < 0.3 &&
          y < landing.start.y,
      )!;
      expect(step).toBeDefined();
      const halfRun = (stairSize.height * (step.scale ?? 1)) / 2;
      const deckDepth = wallThickness(landing) / 2 - cityParapetWidth;
      expect(Math.abs(step.y + halfRun - landing.start.y)).toBeLessThan(deckDepth);
      const approach = { x: step.x, y: step.y - halfRun - 0.45 };
      expect(doc.rooms.some((room) => insideLot(room, approach))).toBe(false);
      expect(doc.terrain[Math.floor(approach.y) * doc.width + Math.floor(approach.x)]).toBe(
        'stone-track',
      );
    }
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });

  it('uses the seed to vary the walls that city stairs climb', () => {
    const bearings = ['watchtower', 'mosswood', 'market street'].map((seed) =>
      generateLocation('city', 34, 24, seed)
        .props.filter(({ kind }) => kind === 'stone-stairs')
        .map(({ rotation }) => rotation),
    );
    expect(
      bearings.some(
        (steps) =>
          steps.some((angle) => angle % 180 === 0) && steps.some((angle) => angle % 180 !== 0),
      ),
    ).toBe(true);
    expect(new Set(bearings.map((steps) => steps.join(','))).size).toBeGreaterThan(1);
  });

  it.each([
    [34, 24],
    [15, 15],
    [12, 12],
    [8, 8],
  ])('fits civic buildings and a fountain on a %i × %i city', (width, height) => {
    const doc = generateLocation('city', width, height, 'civic1', { city: { fountain: 'always' } });
    expect(doc.rooms.some(({ name }) => name === 'Barracks')).toBe(true);
    expect(doc.rooms.some(({ name }) => name === 'Town hall')).toBe(true);
    expect(doc.props.some(({ kind }) => kind.endsWith('-fountain'))).toBe(true);
    expect(doc.props.filter(({ kind }) => kind === 'stone-stairs')).toHaveLength(4);
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });

  it.each([
    [30, 30],
    [31, 30],
    [30, 31],
  ])('omits the forge on a %i × %i city', (width, height) => {
    const doc = generateLocation('city', width, height, 'civic4');
    expect(doc.rooms.some(({ name }) => name === 'Blacksmith workshop')).toBe(false);
    expect(doc.props.some(({ kind }) => anvilKinds.some((anvil) => anvil === kind))).toBe(false);
  });

  it.each([
    [30, 30],
    [30, 31],
    [31, 30],
  ])('omits the bakery on a %i × %i city', (width, height) => {
    const doc = generateLocation('city', width, height, 'civic4');
    expect(doc.rooms.some(({ name }) => name === 'Bakery' || name === 'Bakehouse')).toBe(false);
  });

  it.each([
    [31, 31, 'forge5', true],
    [34, 34, 'civic4', true],
    [31, 44, 'forge3', false],
  ] as const)(
    'stocks one street-facing bakery and its bakehouse on a %i × %i city',
    (width, height, seed, walls) => {
      const doc = generateLocation('city', width, height, seed, { city: { walls } });
      const shops = doc.rooms.filter(({ name }) => name === 'Bakery');
      const kitchens = doc.rooms.filter(({ name }) => name === 'Bakehouse');
      expect(shops).toHaveLength(1);
      expect(kitchens).toHaveLength(1);
      const [shop] = shops;
      const [kitchen] = kitchens;
      const facesNorth = shop.y < kitchen.y;
      const frontY = facesNorth ? shop.y : shop.y + shop.height;
      const partitionY = facesNorth ? shop.y + shop.height : shop.y;
      const doorX = shop.x + Math.floor(shop.width / 2) + 0.5;
      const doorPoints = doc.doors.map(({ wallId, position }) =>
        wallPoint(
          doc.walls.find(({ id }) => id === wallId)!,
          position,
        ),
      );
      expect(doorPoints).toContainEqual({ x: doorX, y: frontY });
      expect(doorPoints).toContainEqual({ x: doorX, y: partitionY });
      const street = doc.terrain[(facesNorth ? frontY - 1 : frontY) * width + Math.floor(doorX)];
      expect(['stone-track', 'flagstone']).toContain(street);

      const shopProps = doc.props.filter((prop) => insideLot(shop, prop));
      const kitchenProps = doc.props.filter((prop) => insideLot(kitchen, prop));
      const counter = shopProps.find(({ kind }) => kind === 'bar-counter')!;
      expect(counter).toBeDefined();
      const stock = shopProps.filter((prop) => itemOnFurniture([counter], prop));
      expect(stock).toHaveLength(3);
      expect(stock.some(({ kind }) => breadKinds.some((bread) => bread === kind))).toBe(true);
      expect(stock.some(({ kind }) => breadRollKinds.some((roll) => roll === kind))).toBe(true);
      const flour = kitchenProps.filter(({ kind }) => flourKinds.some((sack) => sack === kind));
      expect(flour.length).toBeGreaterThanOrEqual(shop.width >= 6 ? 5 : 3);
      const bakedGoods = [...shopProps, ...kitchenProps].filter(({ kind }) =>
        [...breadKinds, ...breadRollKinds].some((bread) => bread === kind),
      );
      expect([...flour, ...bakedGoods].every(({ rotation }) => rotation === 0)).toBe(true);
      const tub = flour.find(({ kind }) => kind === 'wooden-flour-tub')!;
      expect(itemOnFurniture(kitchenProps, tub)).toBe(true);
      const oven = kitchenProps.find(({ kind }) => kind === 'bread-oven')!;
      const ovenWall = doc.walls.find(({ id }) => id === oven.mount?.wallId);
      expect(ovenWall?.start.y).toBe(facesNorth ? kitchen.y + kitchen.height : kitchen.y);
      expect(oven.rotation).toBe(facesNorth ? 180 : 0);
      expect(lightSource(oven)?.strength).toBeGreaterThan(0);
      expect(doc.terrain[Math.floor(oven.y) * width + Math.floor(oven.x)]).toBe('flagstone');
      const tray = kitchenProps.find(({ kind }) => kind === 'bread-roll-tray')!;
      expect(itemOnFurniture(kitchenProps, tray)).toBe(true);
      expect([...shopProps, ...kitchenProps].every((prop) => canPlaceProp(doc, prop))).toBe(true);
      expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    },
  );

  it.each([
    [31, 31, 'forge2', true],
    [31, 31, 'forge7', true],
    [34, 34, 'civic4', true],
    [31, 44, 'forge3', false],
    [42, 31, 'forge7', true],
  ])(
    'attaches an outdoor forge to a smithy with separate quarters on a %i × %i city',
    (width, height, seed, walls) => {
      const doc = generateLocation('city', width, height, seed, { city: { walls } });
      const workshops = doc.rooms.filter(({ name }) => name === 'Blacksmith workshop');
      const bedrooms = doc.rooms.filter(({ name }) => name === 'Blacksmith bedroom');
      const storerooms = doc.rooms.filter(({ name }) => name === 'Blacksmith storeroom');
      expect(workshops).toHaveLength(1);
      expect(bedrooms).toHaveLength(1);
      expect(storerooms).toHaveLength(1);
      expect(doc.rooms.some(({ name }) => name === 'Inn taproom')).toBe(true);
      const [workshop] = workshops;
      const [bedroom] = bedrooms;
      const [storeroom] = storerooms;
      const anvils = doc.props.filter(({ kind }) => anvilKinds.some((anvil) => anvil === kind));
      expect(anvils).toHaveLength(1);
      const [anvil] = anvils;
      const facesNorth = anvil.y > workshop.y;
      const frontY = facesNorth ? workshop.y : workshop.y + workshop.height;
      const rearY = facesNorth ? workshop.y + workshop.height : workshop.y;
      const forge = {
        x: workshop.x,
        width: workshop.width,
        y: facesNorth ? rearY : rearY - 3,
        height: 3,
      };
      const doorPoints = doc.doors.map((door) =>
        wallPoint(
          doc.walls.find(({ id }) => id === door.wallId)!,
          door.position,
        ),
      );
      const partitionX = bedroom.x < workshop.x ? workshop.x : workshop.x + workshop.width;
      for (const room of [bedroom, storeroom]) {
        expect(
          doorPoints.some(({ x, y }) => x === partitionX && y > room.y && y < room.y + room.height),
        ).toBe(true);
      }
      expect(
        doorPoints.some(({ x, y }) => y === rearY && x > forge.x && x < forge.x + forge.width),
      ).toBe(true);
      const entrance = doorPoints.find(
        ({ x, y }) => y === frontY && x > workshop.x && x < workshop.x + workshop.width,
      )!;
      const entryRow = frontY === workshop.y ? frontY - 1 : frontY;
      expect(doc.terrain[entryRow * width + Math.floor(entrance.x)]).toBe('stone-track');
      const forgeProps = doc.props.filter((prop) => insideLot(forge, prop));
      const workshopProps = doc.props.filter((prop) => insideLot(workshop, prop));
      const bedroomProps = doc.props.filter((prop) => insideLot(bedroom, prop));
      const stock = doc.props.filter((prop) => insideLot(storeroom, prop));
      expect(bedroomProps.some(({ kind }) => kind === 'bed')).toBe(true);
      expect(stock.map(({ kind }) => kind)).toEqual(expect.arrayContaining(['crate', 'barrel']));
      const counter = workshopProps.find(({ kind }) => kind === 'bar-counter')!;
      const ledger = workshopProps.find(({ kind }) => kind === 'book')!;
      expect(counter).toBeDefined();
      expect(itemOnFurniture([counter], ledger)).toBe(true);
      const hearth = forgeProps.find(({ kind }) => kind === 'masonry-fireplace')!;
      expect(lightSource(hearth)?.strength).toBeGreaterThan(0);
      expect(doc.walls.find(({ id }) => id === hearth.mount?.wallId)?.start.y).toBe(rearY);
      expect(hearth.mount?.side).toBe(facesNorth ? 1 : -1);
      expect(doc.terrain[Math.floor(hearth.y) * width + Math.floor(hearth.x)]).toBe('flagstone');
      expect(forgeProps).toContain(anvil);
      expect(doc.rooms.some((room) => insideLot(room, anvil) || insideLot(room, hearth))).toBe(
        false,
      );
      const center = { x: anvil.x, y: forge.y + forge.height / 2 };
      expect(
        doc.walls.some(({ start, end }) =>
          [start, end].some((point) => insideLot(forge, point) && point.y !== rearY),
        ),
      ).toBe(false);
      expect(doc.terrain[Math.floor(center.y) * width + Math.floor(center.x)]).toBe('flagstone');
      expect(
        forgeProps.some(({ kind }) => waterBucketKinds.some((bucket) => bucket === kind)),
      ).toBe(true);
      expect(workshopProps.some(({ kind }) => kind.endsWith('-grindstone'))).toBe(true);
      expect(workshopProps.some(({ kind }) => weaponRackKinds.some((rack) => rack === kind))).toBe(
        true,
      );
      expect(
        workshopProps.some(({ kind }) => armourStandKinds.some((stand) => stand === kind)),
      ).toBe(true);
      const tables = workshopProps.filter(({ kind }) => kind === 'table');
      expect(tables).toHaveLength(2);
      for (const kind of ['sword', 'hammer', 'bench-whetstone']) {
        const item = workshopProps.find((prop) => prop.kind === kind)!;
        expect(itemOnFurniture(tables, item)).toBe(true);
      }
      expect(
        [...forgeProps, ...workshopProps, ...bedroomProps, ...stock].every((prop) =>
          canPlaceProp(doc, prop),
        ),
      ).toBe(true);
      expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    },
  );

  it.each([
    [49, 50],
    [50, 49],
  ])('keeps the standard barracks on a %i × %i city', (width, height) => {
    const doc = generateLocation('city', width, height, 'civic4');
    expect(doc.rooms.filter(({ name }) => name === 'Barracks')).toHaveLength(1);
    expect(doc.rooms.some(({ name }) => name === 'Barracks armoury')).toBe(false);
    expect(doc.props.some(({ kind }) => trainingDummyKinds.some((dummy) => dummy === kind))).toBe(
      false,
    );
    expect(doc.props.some(({ kind }) => archeryTargetKinds.some((target) => target === kind))).toBe(
      false,
    );
  });

  it.each([
    [50, 50, 'civic4', true],
    [50, 60, 'wallwatch', false],
  ] as const)(
    'connects the city barracks to a stocked outdoor training yard on a %i × %i map',
    (width, height, seed, people) => {
      const doc = generateLocation('city', width, height, seed, { city: { people } });
      const bunkrooms = doc.rooms.filter(({ name }) => name === 'Barracks');
      const armouries = doc.rooms.filter(({ name }) => name === 'Barracks armoury');
      expect(bunkrooms).toHaveLength(1);
      expect(armouries).toHaveLength(1);
      const [bunkroom] = bunkrooms;
      const [armoury] = armouries;
      const dummies = doc.props.filter(({ kind }) =>
        trainingDummyKinds.some((dummy) => dummy === kind),
      );
      const targets = doc.props.filter(({ kind }) =>
        archeryTargetKinds.some((target) => target === kind),
      );
      expect(dummies).toHaveLength(3);
      expect(targets).toHaveLength(2);
      const gate = doc.props.find(({ kind }) => kind === 'timber-gate')!;
      expect(gate).toBeDefined();
      expect(doc.props.filter((prop) => fencesJoined(gate, prop))).toHaveLength(2);
      const yardAbove = gate.y < bunkroom.y;
      const rear = yardAbove ? bunkroom.y : bunkroom.y + bunkroom.height;
      const front = yardAbove ? bunkroom.y + bunkroom.height : bunkroom.y;
      const doorPoints = doc.doors.map(({ wallId, position }) =>
        wallPoint(
          doc.walls.find(({ id }) => id === wallId)!,
          position,
        ),
      );
      const hallWidth = bunkroom.width + armoury.width;
      const entryX = bunkroom.x + hallWidth / 2;
      expect(doorPoints).toContainEqual({ x: entryX, y: rear });
      expect(doorPoints).toContainEqual({ x: entryX, y: front });
      expect(doorPoints).toContainEqual({ x: armoury.x, y: armoury.y + armoury.height / 2 });
      const walkRow = rear - Number(yardAbove);
      expect(doc.terrain[walkRow * width + Math.floor(entryX)]).toBe('stone-track');
      for (const prop of [...dummies, ...targets]) {
        expect(prop.x).toBeGreaterThan(bunkroom.x);
        expect(prop.x).toBeLessThan(bunkroom.x + hallWidth);
        expect(prop.y).toBeGreaterThan(Math.min(rear, gate.y));
        expect(prop.y).toBeLessThan(Math.max(rear, gate.y));
        expect(doc.rooms.some((room) => insideLot(room, prop))).toBe(false);
        expect(canPlaceProp(doc, prop)).toBe(true);
      }

      const bunkProps = doc.props.filter((prop) => insideLot(bunkroom, prop));
      const armouryProps = doc.props.filter((prop) => insideLot(armoury, prop));
      expect(bunkProps.filter(({ kind }) => kind === 'bed')).toHaveLength(6);
      expect(
        armouryProps.filter(({ kind }) => weaponRackKinds.some((rack) => rack === kind)),
      ).toHaveLength(2);
      for (const kind of ['sword', 'shield']) {
        const weapon = armouryProps.find((prop) => prop.kind === kind)!;
        expect(itemOnFurniture(armouryProps, weapon)).toBe(true);
      }
      expect(doc.props.some(({ kind }) => kind === 'elf-archer')).toBe(people);
      expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    },
  );

  it.each([
    [79, 80],
    [80, 79],
  ])('omits the castle on a %i × %i city', (width, height) => {
    const doc = generateLocation('city', width, height, 'civic4');
    expect(doc.rooms.some(({ name }) => name?.startsWith('Castle'))).toBe(false);
  });

  it.each([
    [80, 80, 'civic4', true, 4],
    [80, 90, 'civic5', false, 5],
  ] as const)(
    'generates a fortified and connected castle in a %i × %i city',
    (width, height, seed, walls, count) => {
      const doc = generateLocation('city', width, height, seed, { city: { walls } });
      const rooms = doc.rooms.filter(({ name }) => name?.startsWith('Castle'));
      expect(rooms).toHaveLength(count);
      const hall = rooms.find(({ name }) => name === 'Castle great hall')!;
      const wings = rooms.filter((room) => room !== hall);
      expect(wings.map(({ name }) => name)).toEqual(
        expect.arrayContaining(['Castle chambers', 'Castle armoury', 'Castle treasury']),
      );
      const north = hall.y < wings[0].y;
      const frontY = north ? hall.y : hall.y + hall.height;
      const rearY = north ? hall.y + hall.height : hall.y;
      const centerX = hall.x + hall.width / 2;
      const doors = doc.doors.map((door) => ({
        ...door,
        ...wallPoint(
          doc.walls.find(({ id }) => id === door.wallId)!,
          door.position,
        ),
      }));
      const gate = doors.find(({ x, y }) => x === centerX && y === frontY)!;
      expect(gate).toMatchObject({ material: 'iron', double: true, rotation: 90 });
      const entryRow = north ? frontY - 1 : frontY;
      expect(doc.terrain[entryRow * width + Math.floor(centerX)]).toBe('stone-track');
      expect(
        doc.walls.filter(
          ({ type, thickness, start }) =>
            type === 'city' &&
            thickness === 2.55 &&
            (start.x === hall.x || start.x === hall.x + hall.width),
        ),
      ).toHaveLength(4);
      for (const wing of wings) {
        expect(doors.some(({ x, y }) => y === rearY && x > wing.x && x < wing.x + wing.width)).toBe(
          true,
        );
      }
      const propsByRoom = {
        'Castle great hall': ['gilded-throne', 'brazier', 'table'],
        'Castle chambers': ['double-bed', 'chest'],
        'Castle armoury': ['sword-display-rack', 'shield-display-rack', 'plate-armour-stand'],
        'Castle council room': ['round-table', 'chair', 'scroll'],
        'Castle treasury': ['treasure-hoard', 'chest'],
      };
      for (const room of rooms) {
        const props = doc.props.filter((prop) => insideLot(room, prop));
        expect(props.map(({ kind }) => kind)).toEqual(
          expect.arrayContaining(propsByRoom[room.name as keyof typeof propsByRoom]),
        );
        expect(props.every((prop) => canPlaceProp(doc, prop))).toBe(true);
      }
      expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    },
  );

  it('keeps the city park out of 80 × 81 and 81 × 80 maps', () => {
    for (const [width, height] of [
      [80, 81],
      [81, 80],
    ]) {
      const doc = generateLocation('city', width, height, 'civic5');
      expect(doc.terrain).not.toContain('worn-stone-track');
    }
  });

  it.each([
    [81, 81, 'civic5', true],
    [90, 95, 'park', false],
  ] as const)(
    'connects a planted park to a city street on a %i × %i map',
    (width, height, seed, walls) => {
      const doc = generateLocation('city', width, height, seed, { city: { walls } });
      const trail = doc.terrain.flatMap((tile, index) =>
        tile === 'worn-stone-track' ? [{ x: index % width, y: Math.floor(index / width) }] : [],
      );
      expect(trail).toHaveLength(25);
      expect(reachable(doc, trail[0], 'worn-stone-track').size).toBe(trail.length);
      const topRow = trail[0].y;
      const topEntrance = trail.filter(({ y }) => y === topRow).length === 1;
      const entrance = (topEntrance ? trail[0] : trail.at(-1))!;
      const street = Math.floor((height - 2) / 2);
      const streetward = topEntrance ? -1 : 1;
      for (
        let row = entrance.y + streetward;
        topEntrance ? row >= street + 1 : row <= street;
        row += streetward
      )
        expect(['stone-track', 'flagstone']).toContain(doc.terrain[row * width + entrance.x]);

      const park = {
        x: Math.min(...trail.map(({ x }) => x)) - 2,
        y: topEntrance ? topRow : topRow - 1,
        width: 11,
        height: 9,
      };
      const props = doc.props.filter((prop) => insideLot(park, prop));
      expect(props.filter(({ kind }) => /(?:canopy|blossom-tree)$/.test(kind))).toHaveLength(5);
      expect(props.filter(({ kind }) => kind === 'stone-bordered-flower-bed')).toHaveLength(2);
      expect(props.filter(({ kind }) => kind === 'bench')).toHaveLength(2);
      expect(props.every((prop) => canPlaceProp(doc, prop))).toBe(true);
      expect(
        doc.rooms.some(
          (room) =>
            room.x < park.x + park.width &&
            room.x + room.width > park.x &&
            room.y < park.y + park.height &&
            room.y + room.height > park.y,
        ),
      ).toBe(false);
    },
  );

  it('keeps the normal city preset inland by default', () => {
    const doc = generateLocation('city', 34, 24, 'civic4');
    expect(doc).toEqual(
      generateLocation('city', 34, 24, 'civic4', { city: { port: false, river: false } }),
    );
    expect(doc.terrain).not.toContain('water');
    expect(doc.props.some(({ kind }) => kind === 'cargo-barge')).toBe(false);
    expect(doc.rooms.some(({ name }) => name === "Fisher's cottage")).toBe(false);
  });

  it.each([
    ['mosswood', false, true],
    ['civic5', false, false],
    ['civic4', true, true],
    ['civic5', true, false],
  ] as const)(
    'builds a continuous city river with a bridge for %s and port %s',
    (seed, port, walls) => {
      const doc = generateLocation('city', 42, 36, seed, { city: { port, river: true, walls } });
      const bridge = doc.floors?.find(({ id }) => id.startsWith('floor-city-river-bridge-'))!;
      expect(bridge.material).toBe('stone');
      const [a, b, c] = bridge.outline;
      const east = a.x !== b.x;
      const along = east ? 'x' : 'y';
      const across = east ? 'y' : 'x';
      const line = Math.floor((a[along] + c[along]) / 2);
      const crossSize = east ? doc.height : doc.width;
      const length = east ? doc.width : doc.height;
      const grates = doc.props.filter(({ kind }) => kind === 'river-wall-grate');
      expect(grates).toHaveLength(walls ? (port ? 1 : 2) : 0);
      for (const grate of grates) {
        expect(grate.mount?.pastEnd).toBe(true);
        expect(grate.rotation).toBe(east ? 90 : 0);
        const anchor = doc.walls.find(({ id }) => id === grate.mount?.wallId)!;
        expect(grate[along]).toBeCloseTo(anchor.start[along]);
        expect(doc.terrain[Math.floor(grate.y) * doc.width + Math.floor(grate.x)]).toBe('water');
      }
      const tile = (flow: number, bank: number) =>
        east ? bank * doc.width + flow : flow * doc.width + bank;
      const inlet = Array.from({ length: crossSize }, (_, bank) => bank).find(
        (bank) => doc.terrain[tile(0, bank)] === 'water',
      )!;
      expect(inlet).toBeDefined();
      const water = reachable(
        { ...doc, walls: [] },
        east ? { x: 0, y: inlet } : { x: inlet, y: 0 },
        'water',
      );
      expect(water.size).toBe(doc.terrain.filter((terrain) => terrain === 'water').length);
      const outlet = Array.from({ length: crossSize }, (_, bank) =>
        water.has(tile(length - 1, bank)),
      );
      expect(port ? outlet.every(Boolean) : outlet.some(Boolean)).toBe(true);
      if (port) {
        const pier = doc.floors?.find(({ id }) => id === 'floor-fishing-pier')!;
        const [left, right] = pier.outline;
        const landingTile = tile(
          Math.floor(left[along]),
          Math.floor((left[across] + right[across]) / 2),
        );
        if (doc.terrain[landingTile] === 'water')
          expect(doc.floors?.some(({ id }) => id === 'floor-fishing-pier-access')).toBe(true);
      }
      expect(doc.terrain[tile(line, Math.floor((a[across] + c[across]) / 2))]).toBe('water');
      for (const end of [a, c])
        expect(doc.terrain[tile(line, Math.floor(end[across]))]).toBe('stone-track');
      for (const index of water) {
        const location = { x: (index % doc.width) + 0.5, y: Math.floor(index / doc.width) + 0.5 };
        expect(
          doc.rooms.some((room) => room.name !== 'Lighthouse' && hitsRoom(room, location)),
        ).toBe(false);
      }
      expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    },
  );

  it('scatters pavement grates on paved city tiles in seeded locations', () => {
    const gratesFor = (seed: string) => {
      const doc = generateLocation('city', 42, 36, seed, { city: { river: true } });
      const grates = doc.props.filter(({ kind }) => isPavementGrate(kind));
      expect(grates.length).toBeGreaterThan(1);
      for (const grate of grates) {
        const tile = Math.floor(grate.y) * doc.width + Math.floor(grate.x);
        expect(['stone-track', 'flagstone']).toContain(doc.terrain[tile]);
        expect(propLayer(grate)).toBe('ground-props');
      }
      expect(new Set(doc.props.map(({ id }) => id)).size).toBe(doc.props.length);
      return grates;
    };
    const grates = gratesFor('mosswood');
    expect(gratesFor('mosswood')).toEqual(grates);
    expect(gratesFor('civic4').map(({ x, y }) => [x, y])).not.toEqual(
      grates.map(({ x, y }) => [x, y]),
    );
  });

  it.each([
    [50, 52, false, 'civic4', []],
    [51, 51, false, 'civic4', ['Chapel']],
    [70, 71, true, 'civic5', ['Chapel']],
    [71, 71, true, 'civic4', ['Chapel', 'Sea chapel']],
    [71, 71, true, 'civic5', ['Chapel', 'Sea chapel']],
    [72, 72, false, 'civic5', ['Chapel']],
  ] as const)(
    'builds the right chapels for a %s × %s city with port %s',
    (width, height, port, seed, names) => {
      const doc = generateLocation('city', width, height, seed, { city: { port } });
      const chapels = doc.rooms.filter(({ name }) => name === 'Chapel' || name === 'Sea chapel');
      expect(chapels.map(({ name }) => name).sort()).toEqual(names);
      for (const chapel of chapels) {
        const { x, y, width: chapelWidth, height: chapelHeight, name } = chapel;
        const props = doc.props.filter((prop) => insideLot(chapel, prop));
        const altarKinds = name === 'Sea chapel' ? seaAltarKinds : chapelAltarKinds;
        const altars = props.filter(({ kind }) => altarKinds.some((altar) => altar === kind));
        expect(altars).toHaveLength(1);
        const [altar] = altars;
        const entrance = doc.doors.find((door) => {
          const wall = doc.walls.find(({ id }) => id === door.wallId)!;
          const center = wallPoint(wall, door.position);
          return (
            door.double &&
            center.x === x + chapelWidth / 2 &&
            (center.y === y || center.y === y + chapelHeight)
          );
        })!;
        expect(entrance).toBeDefined();
        const wall = doc.walls.find(({ id }) => id === entrance.wallId)!;
        expect(altar.rotation).toBe(wall.start.y === y ? 180 : 0);
        expect(Math.abs(altar.y - wall.start.y)).toBeGreaterThan(chapelHeight / 2);
        expect(lightSource(altar)).toBeDefined();
        expect(props.filter(({ kind }) => kind === 'bench').length).toBeGreaterThanOrEqual(4);
        expect(props.every((prop) => canPlaceProp(doc, prop))).toBe(true);
        if (name === 'Sea chapel') {
          expect([chapelWidth, chapelHeight]).toEqual([5, 6]);
          const cityChapel = chapels.find(({ name }) => name === 'Chapel')!;
          expect(chapelWidth).toBeLessThan(cityChapel.width);
          expect(chapelHeight).toBeLessThan(cityChapel.height);
          const east = doc.terrain[width - 1] === 'water';
          const span = east ? width : height;
          const shore = span - Math.round(span * 0.24);
          expect(shore - (east ? x + chapelWidth : y + chapelHeight)).toBeLessThanOrEqual(9);
        }
      }
    },
  );

  it.each([
    ['civic4', true, true],
    ['civic5', false, true],
    ['civic5', false, false],
  ] as const)('connects a port city to one coast with seed %s', (seed, east, walls) => {
    const doc = generateLocation('city', 34, 24, seed, { city: { port: true, walls } });
    expect(doc.name).toBe('Harbour Town');
    expect([doc.width, doc.height]).toEqual([34, 24]);
    const span = east ? doc.width : doc.height;
    const length = east ? doc.height : doc.width;
    const point = (along: number, depth: number) =>
      east ? { x: depth, y: along } : { x: along, y: depth };
    const terrainAt = (along: number, depth: number) => {
      const { x, y } = point(along, depth);
      return doc.terrain[y * doc.width + x];
    };
    const coast = Array.from({ length });
    for (const [along] of coast.entries()) {
      expect(terrainAt(along, span - 1)).toBe('water');
      expect(terrainAt(along, 0)).not.toBe('water');
    }
    const shore = Array.from({ length: span }).findIndex((_, depth) =>
      coast.every((_, along) => terrainAt(along, depth) === 'water'),
    );
    expect(shore).toBeGreaterThan(0);
    expect(doc.water?.some(Boolean)).toBe(true);
    const shoreAxis = east ? 'x' : 'y';
    expect(
      doc.walls
        .filter(({ type }) => type === 'city')
        .every(({ start, end }) => start[shoreAxis] < shore && end[shoreAxis] < shore),
    ).toBe(true);

    const pier = doc.floors?.find(({ id }) => id === 'floor-harbor-pier')!;
    expect(pier.material).toBe('wood');
    const center = Math.floor((length - 2) / 2) + 1;
    expect(hitsFloor(pier, point(center, shore + 0.5))).toBe(true);
    expect(terrainAt(center, shore - 1)).toBe('stone-track');
    const alongAxis = east ? 'y' : 'x';
    const warehouses = doc.rooms.filter(({ name }) => name === 'Harbour warehouse');
    expect(warehouses).toHaveLength(2);
    for (const warehouse of warehouses) {
      const seawardWall = warehouse[shoreAxis] + (east ? warehouse.width : warehouse.height);
      const midpoint = warehouse[alongAxis] + (east ? warehouse.height : warehouse.width) / 2;
      const loadingDoor = doc.doors.find((door) => {
        const wall = doc.walls.find(({ id }) => id === door.wallId)!;
        const position = wallPoint(wall, door.position);
        return (
          door.double && position[alongAxis] === midpoint && position[shoreAxis] === seawardWall
        );
      });
      expect(loadingDoor).toBeDefined();
      expect(terrainAt(Math.floor(midpoint), seawardWall)).toBe('flagstone');
      const cargo = doc.props.filter((prop) => insideLot(warehouse, prop));
      expect(cargo.filter(({ kind }) => kind === 'crate').length).toBeGreaterThanOrEqual(2);
      expect(cargo.filter(({ kind }) => kind === 'barrel').length).toBeGreaterThanOrEqual(2);
      expect(cargo.every((prop) => canPlaceProp(doc, prop))).toBe(true);
    }
    expect(
      doc.walls.some(
        ({ start, end }) =>
          start[shoreAxis] === end[shoreAxis] &&
          start[shoreAxis] >= shore - 6 &&
          Math.min(start[alongAxis], end[alongAxis]) < center &&
          Math.max(start[alongAxis], end[alongAxis]) > center,
      ),
    ).toBe(false);
    const waterfrontWalls = doc.walls.filter(
      ({ type, start, end }) =>
        type === 'city' && start[alongAxis] === end[alongAxis] && end[shoreAxis] > shore - 1,
    );
    expect(waterfrontWalls).toHaveLength(walls ? 2 : 0);
    const barge = doc.props.find(({ kind }) => kind === 'cargo-barge')!;
    expect(barge.rotation).toBe(east ? 90 : 0);
    expect(doc.terrain[Math.floor(barge.y) * doc.width + Math.floor(barge.x)]).toBe('water');
    expect(hitsFloor(pier, barge)).toBe(false);
    for (const kind of ['cargo-barge', 'dock-crane', 'wooden-boat-frame']) {
      const prop = doc.props.find((item) => item.kind === kind)!;
      expect(prop).toBeDefined();
      expect(canPlaceProp(doc, prop)).toBe(true);
    }
    const shipyard = doc.floors?.find(({ id }) => id === 'floor-shipbuilding-pier')!;
    expect(shipyard.material).toBe('wood');
    const frame = doc.props.find(({ kind }) => kind === 'wooden-boat-frame')!;
    expect(
      propFootprint(frame).every(({ x, y }) =>
        hitsFloor(shipyard, { x: x + frame.x, y: y + frame.y }),
      ),
    ).toBe(true);
    const pilings = doc.props.filter(({ kind }) => kind === 'dock-piling');
    expect(pilings.length).toBeGreaterThanOrEqual(4);
    expect(pilings.every((prop) => hitsFloor(shipyard, prop) && canPlaceProp(doc, prop))).toBe(
      true,
    );
    expect(
      doc.props.some((prop) => prop.kind === 'firewood-pile' && hitsFloor(shipyard, prop)),
    ).toBe(true);
    const cottages = doc.rooms.filter(({ name }) => name === "Fisher's cottage");
    const gear = doc.props.filter(({ kind }) => fishingGearKinds.some((piece) => piece === kind));
    expect(cottages).toHaveLength(2);
    for (const cottage of cottages) {
      expect(doc.props.some((prop) => prop.kind === 'bed' && insideLot(cottage, prop))).toBe(true);
      expect(gear.some((prop) => insideLot(cottage, prop) && canPlaceProp(doc, prop))).toBe(true);
    }
    expect(
      gear.some(
        (prop) => doc.terrain[Math.floor(prop.y) * doc.width + Math.floor(prop.x)] === 'flagstone',
      ),
    ).toBe(true);
    const fishingBoats = doc.props.filter(({ kind }) => kind === 'rowboat' || kind === 'sailboat');
    expect(fishingBoats.map(({ kind }) => kind)).toEqual(
      expect.arrayContaining(['rowboat', 'sailboat']),
    );
    for (const boat of fishingBoats) {
      expect(canPlaceProp(doc, boat)).toBe(true);
      for (const vertex of propFootprint(boat)) {
        const corner = { x: boat.x + vertex.x, y: boat.y + vertex.y };
        expect(doc.terrain[Math.floor(corner.y) * doc.width + Math.floor(corner.x)]).toBe('water');
        expect(hitsFloor(pier, corner)).toBe(false);
        expect(hitsFloor(shipyard, corner)).toBe(false);
      }
    }
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });

  it('fits a shoreline and pier on the smallest port city map', () => {
    const doc = generateLocation('city', 8, 8, 'civic4', { city: { port: true } });
    expect(doc.terrain.filter((tile) => tile === 'water')).toHaveLength(16);
    expect(doc.rooms.length).toBeGreaterThan(0);
    expect(doc.floors?.some(({ id }) => id === 'floor-harbor-pier')).toBe(true);
    expect(doc.props.some(({ kind }) => kind === 'cargo-barge')).toBe(true);
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });

  it.each([
    ['mosswood', 'x', 1],
    ['civic5', 'x', -1],
    ['civic4', 'y', 1],
  ] as const)(
    'builds a furnished lighthouse across from the fishing camp with seed %s',
    (seed, axis, side) => {
      const makePort = (lanterns: boolean) =>
        generateLocation('city', 42, 36, seed, { city: { port: true, lanterns } });
      const doc = makePort(true);
      const tower = doc.rooms.find(({ name }) => name === 'Lighthouse')!;
      const ring = tower.outline!;
      expect(ring).toHaveLength(12);
      expect(
        Math.max(...ring.map((point) => point[axis])) -
          Math.min(...ring.map((point) => point[axis])),
      ).toBeGreaterThan(2.6);
      const midpoint = ring.reduce((sum, point) => sum + point[axis], 0) / ring.length;
      const shoreCenter = axis === 'x' ? 21 : 18;
      expect(Math.sign(midpoint - shoreCenter)).toBe(side);
      const towerWalls = doc.walls.filter(
        ({ start, end }) => ring.includes(start) && ring.includes(end),
      );
      expect(towerWalls).toHaveLength(12);
      expect(doc.doors.some((door) => towerWalls.some(({ id }) => id === door.wallId))).toBe(true);
      const furnishings = doc.props.filter((prop) => hitsRoom(tower, prop));
      expect(furnishings.map(({ kind }) => kind)).toEqual(
        expect.arrayContaining(['stone-stairs', 'round-table', 'book', 'lighthouse-beacon']),
      );
      expect(furnishings.every((prop) => canPlaceProp(doc, prop))).toBe(true);
      const apron = doc.floors?.find(({ id }) => id === 'floor-lighthouse-apron')!;
      const tents = doc.props.filter(
        ({ kind }) => kind === 'small-canvas-tent' || kind === 'canvas-lean-to',
      );
      expect(tents).toHaveLength(2);
      for (const tent of tents) {
        expect(Math.sign(tent[axis] - shoreCenter)).toBe(-side);
        expect(
          propFootprint(tent).every(
            ({ x, y }) => !hitsFloor(apron, { x: tent.x + x, y: tent.y + y }),
          ),
        ).toBe(true);
      }
      const beacon = lightSource(furnishings.find(({ kind }) => kind === 'lighthouse-beacon')!)!;
      expect(beacon.type).toBe('directional');
      expect(beacon.angle).toBeCloseTo(axis === 'x' ? Math.PI / 2 : 0);
      const unlit = makePort(false).props.find(({ kind }) => kind === 'lighthouse-beacon')!;
      expect(lightSource(unlit)).toBeUndefined();
      expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    },
  );

  it.each([
    ['mosswood', false, -1],
    ['civic5', false, 1],
    ['civic4', true, -1],
  ] as const)('builds a fishing landing and port inn with seed %s', (seed, east, side) => {
    const doc = generateLocation('city', 42, 36, seed, { city: { port: true } });
    const main = doc.floors?.find(({ id }) => id === 'floor-harbor-pier')!;
    const fishing = doc.floors?.find(({ id }) => id === 'floor-fishing-pier')!;
    expect(fishing.material).toBe('wood');
    const along = east ? 'y' : 'x';
    const across = east ? 'x' : 'y';
    const center = (floor: typeof main) =>
      (Math.min(...floor.outline.map((point) => point[along])) +
        Math.max(...floor.outline.map((point) => point[along]))) /
      2;
    const length = (floor: typeof main) =>
      Math.max(...floor.outline.map((point) => point[across])) -
      Math.min(...floor.outline.map((point) => point[across]));
    const landing = center(fishing);
    expect(Math.sign(landing - center(main))).toBe(side);
    expect(length(fishing)).toBeLessThan(length(main));
    const shore = Math.ceil(Math.min(...fishing.outline.map((point) => point[across])));
    const terrainAt = ({ x, y }: Point) => doc.terrain[Math.floor(y) * doc.width + Math.floor(x)];
    expect(terrainAt(east ? { x: shore - 1, y: landing } : { x: landing, y: shore - 1 })).toBe(
      'dirt',
    );
    const stairRotation = east ? (side === -1 ? 180 : 0) : side === -1 ? 90 : 270;
    const beachStairs = doc.props.find((prop) => {
      if (prop.kind !== 'stone-stairs' || prop.rotation !== stairRotation) return false;
      const step = (stairSize.height * (prop.scale ?? 1)) / 2 + 0.1;
      const top = { ...prop, [along]: prop[along] - side * step };
      const foot = { ...prop, [along]: prop[along] + side * step };
      return terrainAt(top) === 'flagstone' && ['sand', 'dirt'].includes(terrainAt(foot));
    });
    expect(beachStairs).toBeDefined();
    expect(canPlaceProp(doc, beachStairs!)).toBe(true);
    const tents = doc.props.filter(
      ({ kind }) => kind === 'small-canvas-tent' || kind === 'canvas-lean-to',
    );
    expect(tents).toHaveLength(2);
    for (const tent of tents) {
      expect(tent[across]).toBeLessThan(shore);
      expect(Math.abs(tent[along] - landing)).toBeLessThan(6);
      expect(canPlaceProp(doc, tent)).toBe(true);
    }
    const boats = doc.props.filter(({ kind }) => kind === 'rowboat' || kind === 'sailboat');
    expect(
      boats.some((boat) => Math.abs(boat[along] - landing) < 1.4 && terrainAt(boat) === 'water'),
    ).toBe(true);
    for (const boat of boats) {
      expect(
        propFootprint(boat).every(
          (corner) => !hitsFloor(fishing, { x: boat.x + corner.x, y: boat.y + corner.y }),
        ),
      ).toBe(true);
    }
    const taproom = doc.rooms.find(({ name }) => name === 'Port inn taproom')!;
    expect(doc.props.some((prop) => prop.kind === 'bar-counter' && insideLot(taproom, prop))).toBe(
      true,
    );
    const guestRooms = doc.rooms.filter(({ name }) => name === 'Port inn guest room');
    expect(guestRooms.length).toBeGreaterThan(0);
    for (const room of guestRooms)
      expect(doc.props.some((prop) => prop.kind === 'bed' && insideLot(room, prop))).toBe(true);
  });

  it('uses the seed to light 50–70 percent of eligible side-road sections', () => {
    const roads: CitySideRoad[] = Array.from({ length: 12 }, (_, i) => ({
      x: 3,
      y: 2 + i * 4,
      width: 5,
      height: 1,
      axis: 'x',
    }));
    const lightRoads = (seed: string) => {
      const doc = blankLocation(40, 54);
      for (const road of roads) fillLot(doc, road, 'stone-track');
      lightCitySideStreets(doc, roads, { x: 30, y: 50, street: 2 }, seededRandom(seed));
      expect(doc.props.length).toBeGreaterThanOrEqual(6);
      expect(doc.props.length).toBeLessThanOrEqual(8);
      expect(new Set(doc.props.map(({ y }) => Math.floor(y))).size).toBe(doc.props.length);
      expect(doc.props.every((prop) => lightSource(prop) && canPlaceProp(doc, prop))).toBe(true);
      return doc.props;
    };
    const first = lightRoads('cobblestone');
    expect(lightRoads('cobblestone')).toEqual(first);
    expect(lightRoads('gaslight')).not.toEqual(first);
  });

  it('lights side roads as well as main streets in generated cities when enabled', () => {
    const width = 34;
    const height = 24;
    const doc = generateLocation('city', width, height, 'civic4');
    const mainX = Math.floor((width - 2) / 2);
    const mainY = Math.floor((height - 2) / 2);
    const isMain = ({ x, y }: Point) =>
      (x >= mainX && x < mainX + 2) || (y >= mainY && y < mainY + 2);
    const lanterns = doc.props.filter(({ kind }) => kind === 'square-lantern');
    const side = lanterns.filter((prop) => !isMain(prop));
    expect(lanterns.some(isMain)).toBe(true);
    expect(side.length).toBeGreaterThan(0);
    for (const prop of side) {
      expect(doc.terrain[Math.floor(prop.y) * width + Math.floor(prop.x)]).toBe('stone-track');
      expect(doc.rooms.some((room) => insideLot(room, prop))).toBe(false);
    }
    const unlit = generateLocation('city', width, height, 'civic4', { city: { lanterns: false } });
    expect(unlit.props.some(({ kind }) => kind === 'square-lantern')).toBe(false);
  });

  it('lets the seed vary fountains and supports omitting the fountain and town hall', () => {
    const shapes = new Set<string>();
    for (let seed = 0; seed < 8; seed++) {
      const doc = generateLocation('city', 34, 24, 'civic' + seed);
      const fountain = doc.props.find(({ kind }) => kind.endsWith('-fountain'));
      shapes.add(fountain ? fountain.kind + ':' + fountain.x + ',' + fountain.y : '');
    }
    expect(shapes.size).toBeGreaterThan(1);
    const doc = generateLocation('city', 34, 24, 'civic0', {
      city: { fountain: 'none', townHall: false },
    });
    expect(doc.props.some(({ kind }) => kind.endsWith('-fountain'))).toBe(false);
    expect(doc.rooms.some(({ name }) => name === 'Town hall')).toBe(false);
  });

  it.each([
    ['border0', true, true],
    ['civic0', true, false],
    ['civic1', false, true],
    ['mosswood', false, false],
  ] as const)(
    'lights the town hall and varies the wine on seed %s',
    (seed, tableWine, stockWine) => {
      const doc = generateLocation('city', 34, 24, seed, {
        timeOfDay: 'night',
        city: { lanterns: false },
      });
      const hall = doc.rooms.find(({ name }) => name === 'Town hall')!;
      const props = doc.props.filter((prop) => insideLot(hall, prop));
      const sconces = props.filter(({ kind }) => isCandleSconce(kind));
      expect(sconces).toHaveLength(2);
      for (const prop of sconces) {
        const wall = doc.walls.find(({ id }) => id === prop.mount?.wallId)!;
        expect(wall.start.x).toBe(wall.end.x);
        expect([hall.x, hall.x + hall.width]).toContain(wall.start.x);
        expect(lightSource(prop)?.strength).toBeGreaterThan(0);
        expect(insideLot(hall, lightSource(prop)!.center)).toBe(true);
        expect(lightSource({ ...prop, lit: false })).toBeUndefined();
      }
      const table = props.find(({ kind }) => kind === 'table')!;
      const bottles = props.filter(({ kind }) => kind === 'wine-bottle');
      expect(bottles.filter((prop) => itemOnFurniture([table], prop))).toHaveLength(
        Number(tableWine),
      );
      const wardrobe = props.find(({ kind }) => kind === 'wardrobe');
      expect(Boolean(wardrobe)).toBe(stockWine);
      if (wardrobe) {
        const inset = Math.min(wardrobe.y - hall.y, hall.y + hall.height - wardrobe.y);
        expect(inset).toBeCloseTo(
          (furnitureSizes.wardrobe.height * (wardrobe.scale ?? 1) + defaultWallThickness) / 2,
          1,
        );
        expect(bottles.filter((prop) => itemOnFurniture([wardrobe], prop))).toHaveLength(2);
        expect(bottles.every((prop) => canPlaceProp(doc, prop))).toBe(true);
      }
      expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
    },
  );

  it.each([
    ['farm', 8, 8],
    ['farm', 8, 64],
    ['city', 64, 8],
    ['city', 8, 8],
  ] as const)('saves a %s generated at %i × %i tiles', (preset, width, height) => {
    const doc = generateLocation(preset, width, height, 'narrow plot');
    expect(doc.rooms.length).toBeGreaterThan(0);
    expect(decodeLocation(encodeLocation(doc))).toEqual(doc);
  });

  it.each([
    [8, 8],
    [34, 24],
    [64, 64],
    [8, 64],
    [64, 8],
  ])(
    'connects every dungeon room through corridors and doorways on a %i × %i map',
    (width, height) => {
      for (const seed of ['mosswood', 'stonevault', '12345']) {
        const doc = generateLocation('dungeon', width, height, seed);
        const entrance = doc.props.find(({ kind }) => kind === 'stone-stairs')!;
        const reached = reachable(
          doc,
          { x: Math.floor(entrance.x), y: Math.floor(entrance.y) },
          'stone',
        );
        expect(doc.rooms.length).toBeGreaterThan(1);
        expect(doc.doors.length).toBeGreaterThan(0);
        for (const room of doc.rooms) {
          const index =
            (room.y + Math.floor(room.height / 2)) * width + room.x + Math.floor(room.width / 2);
          expect(reached.has(index)).toBe(true);
        }
        expect(reached.size).toBe(walkable(doc, 'stone').filter(Boolean).length);
      }
    },
  );

  it.each([
    [8, 8],
    [34, 24],
    [64, 64],
    [8, 64],
    [64, 8],
  ])('keeps one traversable forest path on a %i × %i map', (width, height) => {
    const doc = generateLocation('forest', width, height, 'mosswood');
    const start = {
      x: 0,
      y: doc.terrain.findIndex((tile, index) => tile === 'dirt' && index % width === 0) / width,
    };
    const path = reachable(doc, start, 'dirt');
    expect([...path].some((index) => index % width === width - 1)).toBe(true);
    expect(path.size).toBe(doc.terrain.filter((tile) => tile === 'dirt').length);
    for (const prop of doc.props) {
      expect(path.has(Math.floor(prop.y) * width + Math.floor(prop.x))).toBe(false);
    }
  });

  it('winds the trail in several directions on a large forest map', () => {
    const doc = generateLocation('forest', 60, 60, '70o5z617');
    let turns = 0;
    let previousDirection = 0;
    let previousY = 0;
    for (let x = 0; x < doc.width; x++) {
      const start = doc.terrain.findIndex(
        (tile, index) => tile === 'dirt' && index % doc.width === x,
      );
      expect(start).toBeGreaterThanOrEqual(0);
      const y = Math.floor(start / doc.width);
      const direction = Math.sign(y - previousY);
      if (x > 1 && direction && previousDirection && direction !== previousDirection) turns++;
      if (x > 0 && direction) previousDirection = direction;
      previousY = y;
    }
    expect(turns).toBeGreaterThan(4);
  });

  it('fits seven cottages with water and varies their spread by seed', () => {
    const options = { forest: { cottages: 7, water: 'both' } } as const;
    const cottageSpan = (seed: string) => {
      const doc = generateLocation('forest', 60, 60, seed, options);
      const cottages = doc.rooms.filter(({ name }) => name === 'Cottage');
      expect(cottages).toHaveLength(7);
      const centers = cottages.map(({ x, width }) => x + width / 2);
      return Math.max(...centers) - Math.min(...centers);
    };
    expect(cottageSpan('70o5z617')).toBeGreaterThan(cottageSpan('mosswood') + 12);
    const compact = generateLocation('forest', 30, 30, '70o5z617', options);
    expect(compact.rooms.filter(({ name }) => name === 'Cottage')).toHaveLength(2);
  });
});
