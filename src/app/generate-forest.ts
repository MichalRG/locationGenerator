import { generateForestCottages } from './forest-cottages';
import { dryGround, scatterForestDetails } from './forest-ground';
import { addLantern, addProp, pick, Random, seededRandom, tryProp } from './generation-layout';
import { ForestOptions } from './generation-options';
import { populateForestWildlife } from './forest-wildlife';
import { LocationDocument, Point, PropKind, Season } from './location';
import { paintWaterStroke } from './water-art';

const trees: Record<Season, readonly PropKind[]> = {
  spring: [
    'white-blossom-tree',
    'pink-blossom-tree',
    'yellow-green-canopy',
    'silver-birch',
    'pine',
  ],
  summer: [
    'green-canopy',
    'dense-green-canopy',
    'wild-oak',
    'pine-canopy',
    'willow-canopy',
    'apple-tree',
    'pear-tree',
  ],
  autumn: ['golden-canopy', 'orange-canopy', 'scarlet-canopy', 'silver-birch', 'pine-canopy'],
  winter: [
    'bare-tree',
    'bare-tree',
    'blue-spruce-canopy',
    'round-pine-canopy',
    'silver-leaf-canopy',
  ],
};
const boulders: readonly PropKind[] = ['rock', 'rock-granite', 'rock-mossy', 'rock-slate'];
const people: readonly PropKind[] = [
  'traveller',
  'brown-traveller',
  'green-traveller',
  'elf-scout',
  'villager',
];

function carveWater(doc: LocationDocument, start: Point, end: Point, radius: number): void {
  const mask = paintWaterStroke(doc, start, end, radius);
  if (mask) doc.water = mask;
}

function paintLake(doc: LocationDocument, trail: readonly number[], phase: number): void {
  const radius = Math.max(0.7, Math.min(4.6, doc.width * 0.125, doc.height * 0.15));
  const candidates: Point[] = [];
  for (const x of [doc.width * 0.27, doc.width * 0.42, doc.width * 0.17]) {
    for (const y of [doc.height * 0.24, doc.height * 0.76]) candidates.push({ x, y });
  }
  if (Math.cos(phase) < 0) candidates.reverse();
  for (const scale of [1, 0.78, 0.55]) {
    const r = radius * scale;
    const center = candidates.find(
      ({ x, y }) =>
        Math.abs(y - (trail[Math.floor(x)] + 1)) > r + 0.9 && dryGround(doc, { x, y }, r * 1.18),
    );
    if (!center) continue;
    carveWater(
      doc,
      { x: center.x - r * 0.24, y: center.y },
      { x: center.x + r * 0.24, y: center.y + r * 0.13 },
      r,
    );
    return;
  }
}

function smoothStep(t: number): number {
  return t * t * (3 - 2 * t);
}

function trailOffsets(width: number, height: number, seed: string | null): number[] {
  const random = seededRandom(seed + '/forest-trail');
  const amplitude = Math.min(7.5, Math.min(width, height) * (0.1 + random() * 0.075));
  const nextOffset = () => (random() * 2 - 1) * amplitude;
  let start = 0;
  let end = 5 + random() * 7;
  let from = nextOffset();
  let to = nextOffset();
  return Array.from({ length: width }, (_, x) => {
    if (x >= end) {
      start = end;
      end += 5 + random() * 7;
      from = to;
      to = nextOffset();
    }
    return from + (to - from) * smoothStep((x - start) / (end - start));
  });
}

export function generateForest(
  doc: LocationDocument,
  random: Random,
  options: ForestOptions,
): void {
  const { width, height, terrain } = doc;
  doc.season = options.season;
  const phase = random() * Math.PI * 2;
  const clearingX = width * (0.46 + random() * 0.08);
  const clearingY = height * (0.44 + random() * 0.1);
  const hasRiver = options.water === 'river' || options.water === 'both';
  const compact = Math.min(width, height) <= 10;
  const large = Math.min(width, height) > 30;
  const offsets = large ? trailOffsets(width, height, doc.seed) : [];
  const roadWidth = compact ? 1 : 2;
  const riverRadius = Math.max(0.67, Math.min(1.7, width * 0.046));
  const crossing = compact
    ? width - Math.ceil(riverRadius + 1)
    : Math.min(width - 3, Math.round(width * 0.68));
  const trailY = (x: number) => {
    const y =
      height * 0.5 +
      Math.sin(phase + (x / width) * Math.PI * 1.55) * height * (compact ? 0.036 : 0.15) +
      (offsets[x] ?? 0);
    return large ? Math.max(4, Math.min(height - roadWidth - 4, y)) : Math.round(y);
  };
  const crossingY = trailY(crossing);
  const trail = Array.from({ length: width }, (_, x) => {
    const y = trailY(x);
    if (!hasRiver) return Math.round(y);
    const bank = Math.abs(x - crossing) - riverRadius - 1.75;
    if (!large) return bank < 0 ? crossingY : y;
    const blend = smoothStep(Math.min(1, Math.max(0, bank / 3)));
    return Math.round(crossingY + (y - crossingY) * blend);
  });

  const glades = seededRandom(doc.seed + '/forest-glades');
  const distributed = large && glades() < 0.5;
  const clearingSide = glades() < 0.5 ? -1 : 1;
  const clearings = distributed
    ? [0.19, 0.49, 0.81].map((fraction, index) => {
        const x = width * (fraction + (glades() - 0.5) * 0.09);
        const side = index % 2 === 0 ? clearingSide : -clearingSide;
        const y = trail[Math.floor(x)] + side * height * (0.09 + glades() * 0.08);
        return {
          x,
          y,
          rx: width * (0.11 + glades() * 0.06),
          ry: height * (0.15 + glades() * 0.08),
        };
      })
    : [{ x: clearingX, y: clearingY, rx: width * 0.35, ry: height * 0.32 }];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const threshold = 1 + (random() - 0.5) * 0.45;
      const open = clearings.some(
        (glade) =>
          Math.hypot((x + 0.5 - glade.x) / glade.rx, (y + 0.5 - glade.y) / glade.ry) <= threshold,
      );
      terrain[y * width + x] = open ? 'grass' : 'scrub';
    }
  }

  for (let x = 0; x < width; x++) {
    const previous = trail[Math.max(0, x - 1)];
    for (let y = Math.min(previous, trail[x]); y < Math.max(previous, trail[x]) + roadWidth; y++)
      terrain[y * width + x] = 'dirt';
  }

  if (hasRiver) {
    const amplitude = Math.min(width * (compact ? 0.038 : 0.07), 2.4);
    const bridgeY = trail[crossing] + roadWidth / 2;
    const riverX = (y: number) =>
      Math.min(
        width - riverRadius - 0.12,
        crossing + amplitude * (Math.sin(phase + (y - bridgeY) * 0.14) - Math.sin(phase)),
      );
    for (let y = 0; y < height; y++)
      carveWater(doc, { x: riverX(y), y }, { x: riverX(y + 1), y: y + 1 }, riverRadius);
    addProp(
      doc,
      'timber-deck-bridge',
      { x: crossing, y: bridgeY },
      {
        scale: Math.max(0.72, (2 * riverRadius + 1.2) / 4.65),
      },
    );
  }
  if (options.water === 'lake' || options.water === 'both') paintLake(doc, trail, phase);

  generateForestCottages(doc, trail, options.cottages, random, distributed);

  const roadside = (x: number, north: boolean) => [
    { x: x + 0.5, y: trail[x] + (north ? -0.5 : roadWidth + 0.5) },
    { x: x + 0.5, y: trail[x] + (north ? roadWidth + 0.5 : -0.5) },
  ];
  if (options.lanterns) {
    const lightTrail = (x: number) =>
      roadside(x, x % 2 === 0).some(
        (point) => dryGround(doc, point, 0.25) && addLantern(doc, point),
      );
    let lit = false;
    if (hasRiver) {
      const bank = Math.ceil(riverRadius + 1);
      for (const x of [crossing - bank, crossing + bank]) {
        if (x > 0 && x < width - 1 && lightTrail(x)) lit = true;
      }
    }
    for (let x = 2; x < width - 1; x += 5) {
      if ((!hasRiver || Math.abs(x - crossing) > riverRadius + 2.65) && lightTrail(x)) lit = true;
    }
    if (!lit) {
      for (let x = 0; x < width; x++) if (lightTrail(x)) break;
    }
  }
  if (options.people) {
    let placed = false;
    for (let x = 3; x < width - 1; x += 7) {
      const kind = pick(random, people);
      if (
        roadside(x, x % 2 === 0).some(
          (point) => dryGround(doc, point, 0.36) && tryProp(doc, kind, point),
        )
      )
        placed = true;
    }
    if (!placed) {
      for (let x = 1; x < width - 1; x++) {
        const y = trail[x] + roadWidth / 2;
        if (
          !doc.water?.[Math.floor(y) * width + x] &&
          tryProp(doc, pick(random, people), { x: x + 0.5, y })
        )
          break;
      }
    }
  }

  const density = { sparse: 0.13, balanced: 0.27, dense: 0.43 }[options.trees];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const tile = terrain[y * width + x];
      const chance = random();
      const kind =
        tile !== 'scrub' || random() < 0.11
          ? pick(random, boulders)
          : pick(random, trees[options.season]);
      const point = { x: x + 0.29 + random() * 0.42, y: y + 0.29 + random() * 0.42 };
      const rotation = Math.floor(random() * 360);
      if ((tile === 'scrub' && chance <= density) || (tile === 'grass' && chance <= 0.025)) {
        if (dryGround(doc, point, tile === 'scrub' ? 0.82 : 0.36))
          tryProp(doc, kind, point, { rotation });
      }
    }
  }
  scatterForestDetails(doc, options.season, random);
  if (options.wildlife) populateForestWildlife(doc, random, options.season);
  if (options.season === 'winter') {
    for (let i = 0; i < terrain.length; i++) if (terrain[i] === 'grass') terrain[i] = 'snow';
  }
}
