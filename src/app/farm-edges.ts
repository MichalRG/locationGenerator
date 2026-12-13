import { placeForestProp } from './forest-ground';
import { addProp, addWall, integer, Lot, pick, Random, seededRandom } from './generation-layout';
import { Direction } from './generation-options';
import { generatedCityWallThickness, LocationDocument, Point } from './location';
import { paintWaterStroke } from './water-art';

type FarmEdge = {
  side: Direction;
  depth: number;
} & ({ kind: 'wall'; moat: boolean } | { kind: 'sparse' | 'forest' });

const forestTrees = [
  'green-canopy',
  'dense-green-canopy',
  'pine-canopy',
  'wild-oak',
  'silver-birch',
] as const;
const scatteredTrees = [
  'silver-leaf-canopy',
  'white-blossom-tree',
  'willow-canopy',
  'wild-oak',
] as const;
const undergrowth = ['leafy-bush', 'berry-bush', 'twig-bush'] as const;
const cityStairAngles: Record<Direction, number> = { north: 180, east: 270, south: 0, west: 90 };

export function planFarmEdge(
  doc: Pick<LocationDocument, 'width' | 'height' | 'seed'>,
): FarmEdge | undefined {
  if (Math.max(doc.width, doc.height) < 40) return;
  const random = seededRandom((doc.seed ?? '') + '/farm-edge');
  const sides: Direction[] = [];
  if (doc.width >= 22) sides.push('west', 'east');
  if (doc.height >= 22) sides.push('north', 'south');
  const side = pick(random, sides);
  const roll = random();
  if (roll < 0.1) {
    const moat = random() < 0.5;
    return { side, kind: 'wall', moat, depth: moat ? 7 : 4 };
  }
  return roll < 0.3 ? { side, kind: 'sparse', depth: 3 } : { side, kind: 'forest', depth: 5 };
}

export function farmLotInsideEdge(
  doc: Pick<LocationDocument, 'width' | 'height'>,
  lot: Lot,
  edge: FarmEdge,
): Lot {
  const x = edge.side === 'west' ? Math.max(lot.x, edge.depth) : lot.x;
  const y = edge.side === 'north' ? Math.max(lot.y, edge.depth) : lot.y;
  const right = Math.min(lot.x + lot.width, doc.width - (edge.side === 'east' ? edge.depth : 0));
  const bottom = Math.min(
    lot.y + lot.height,
    doc.height - (edge.side === 'south' ? edge.depth : 0),
  );
  return { x, y, width: right - x, height: bottom - y };
}

export function buildFarmEdge(doc: LocationDocument, edge: FarmEdge, junction: Point): void {
  const random = seededRandom((doc.seed ?? '') + '/farm-edge-details');
  const { side, depth } = edge;
  const horizontal = side === 'north' || side === 'south';
  const length = horizontal ? doc.width : doc.height;
  const point = (along: number, inward: number): Point => {
    switch (side) {
      case 'north':
        return { x: along, y: inward };
      case 'south':
        return { x: along, y: doc.height - inward };
      case 'west':
        return { x: inward, y: along };
      case 'east':
        return { x: doc.width - inward, y: along };
    }
  };

  if (edge.kind === 'wall') {
    const gate = (horizontal ? junction.x : junction.y) + 0.5;
    const wallDepth = 2;
    for (let along = 0; along < length; along++) {
      for (const inward of [0.5, 1.5]) {
        const tile = point(along + 0.5, inward);
        const index = Math.floor(tile.y) * doc.width + Math.floor(tile.x);
        if (doc.terrain[index] === 'grass') doc.terrain[index] = 'flagstone';
      }
    }
    const left = point(gate - 1.05, wallDepth);
    const right = point(gate + 1.05, wallDepth);
    const rim = { material: 'stone', type: 'city', thickness: generatedCityWallThickness } as const;
    addWall(doc, point(0, wallDepth), left, rim);
    addWall(doc, right, point(length, wallDepth), rim);
    const frame = addWall(doc, left, right, { material: 'stone', thickness: 0.27 });
    doc.doors.push({
      id: 'door-' + doc.doors.length,
      wallId: frame.id,
      position: 0.5,
      material: 'iron',
      double: true,
      rotation: side === 'north' || side === 'east' ? 270 : 90,
    });
    const stairs = gate + (gate < length / 2 ? 2.3 : -2.3);
    addProp(doc, 'stone-stairs', point(stairs, wallDepth - 0.94), {
      scale: 0.82,
      rotation: cityStairAngles[side],
    });
    if (edge.moat) {
      const moatDepth = 4.47;
      const water = paintWaterStroke(doc, point(0, moatDepth), point(length, moatDepth), 1.05);
      if (water) doc.water = water;
      addProp(doc, 'flagstone-bridge', point(gate, moatDepth), {
        rotation: horizontal ? 90 : 0,
        scale: 0.74,
      });
    }
    return;
  }

  if (edge.kind === 'sparse') {
    let planted = false;
    for (let along = 1.2 + random() * 2; along < length - 1; along += 4.8 + random() * 4.2) {
      const kind = pick(random, scatteredTrees);
      if (placeForestProp(doc, kind, point(along, 1.15 + random() * 0.85), integer(random, 0, 359)))
        planted = true;
    }
    if (!planted) {
      const kind = pick(random, scatteredTrees);
      [length * 0.18, length * 0.82].some((along) => placeForestProp(doc, kind, point(along, 1.5)));
    }
    return;
  }

  const phase = random() * Math.PI * 2;
  for (let along = 0; along < length; along++) {
    const treeline = 3.1 + Math.sin(along * 0.24 + phase) * 0.8;
    for (let inward = 0; inward < depth; inward++) {
      const tile = point(along + 0.5, inward + 0.5);
      const index = Math.floor(tile.y) * doc.width + Math.floor(tile.x);
      if (doc.terrain[index] !== 'grass') continue;
      const coverage = treeline - inward + (random() - 0.5) * 1.3;
      if (coverage > 0) doc.terrain[index] = 'scrub';
      if (inward === 0 || inward === depth - 1 || random() >= (coverage > 0 ? 0.49 : 0.12))
        continue;
      const kind =
        coverage > 0 && random() < 0.83 ? pick(random, forestTrees) : pick(random, undergrowth);
      const position = point(along + 0.25 + random() * 0.5, inward + 0.25 + random() * 0.5);
      placeForestProp(doc, kind, position, integer(random, 0, 359), 0.8 + random() * 0.25);
    }
  }
}
