import { integer, pick, Random, seededRandom, tryProp } from './generation-layout';
import { forestBranchKinds, forestLeafAndSeedKinds } from './imported-prop-catalog';
import { LocationDocument, minPropScale, Point, Prop, PropKind, Season } from './location';
import { propFootprint } from './placement';

function dryBounds(
  doc: LocationDocument,
  left: number,
  top: number,
  right: number,
  bottom: number,
): boolean {
  if (left < 0 || top < 0 || right > doc.width || bottom > doc.height) return false;
  for (let y = Math.floor(top); y < Math.ceil(bottom); y++) {
    for (let x = Math.floor(left); x < Math.ceil(right); x++) {
      const index = y * doc.width + x;
      const tile = doc.terrain[index];
      if ((tile !== 'grass' && tile !== 'scrub') || doc.water?.[index]) return false;
    }
  }
  return true;
}

export function dryGround(doc: LocationDocument, { x, y }: Point, radius: number): boolean {
  return dryBounds(doc, x - radius, y - radius, x + radius, y + radius);
}

export function dryForestProp(doc: LocationDocument, prop: Omit<Prop, 'id'>): boolean {
  const { x, y } = prop;
  const footprint = propFootprint(prop);
  return dryBounds(
    doc,
    x + Math.min(...footprint.map((point) => point.x)),
    y + Math.min(...footprint.map((point) => point.y)),
    x + Math.max(...footprint.map((point) => point.x)),
    y + Math.max(...footprint.map((point) => point.y)),
  );
}

export function placeForestProp(
  doc: LocationDocument,
  kind: PropKind,
  point: Point,
  rotation = 0,
  scale = 1,
): boolean {
  return (
    scale >= minPropScale &&
    dryForestProp(doc, { kind, ...point, rotation, scale }) &&
    tryProp(doc, kind, point, { rotation, scale })
  );
}

const flowers = ['wildflowers', 'poppies', 'lavender'] as const;
const bees = ['bee', 'bee-tucked-wings', 'bee-swept-wings'] as const;
const branchRate: Record<Season, number> = {
  spring: 0.014,
  summer: 0.012,
  autumn: 0.024,
  winter: 0.067,
};

function addBeeNear(
  doc: LocationDocument,
  point: Point,
  distance: number,
  angle: number,
  kind: (typeof bees)[number],
): boolean {
  for (const direction of [angle, angle + Math.PI, angle + Math.PI / 2]) {
    const nearby = {
      x: point.x + Math.cos(direction) * distance,
      y: point.y + Math.sin(direction) * distance,
    };
    if (placeForestProp(doc, kind, nearby, ((direction * 180) / Math.PI) % 360, 0.82)) return true;
  }
  return false;
}

export function addBees(
  doc: LocationDocument,
  point: Point,
  count: number,
  angle: number,
  random: Random,
): void {
  for (let i = 0; i < count; i++)
    addBeeNear(doc, point, 0.84 + 0.19 * i, angle + i * 2.08, pick(random, bees));
}

function addBeehive(doc: LocationDocument, season: Season): void {
  const random = seededRandom(doc.seed + '/forest-beehive');
  if (random() >= (season === 'spring' ? 0.43 : 0.32)) return;
  const patches = doc.props.filter(({ kind }) => flowers.some((flower) => flower === kind));
  if (!patches.length) return;
  const first = integer(random, 0, patches.length - 1);
  const kind = pick(random, ['beehive', 'straw-apiary'] as const);
  const phase = random() * Math.PI * 2;
  for (let i = 0; i < patches.length; i++) {
    const flower = patches[(first + i) % patches.length];
    for (const angle of [phase, phase + Math.PI / 2, phase + Math.PI, phase + Math.PI * 1.5]) {
      const point = { x: flower.x + Math.cos(angle) * 1.46, y: flower.y + Math.sin(angle) * 1.46 };
      const start = doc.props.length;
      if (!placeForestProp(doc, kind, point, integer(random, 0, 359))) continue;
      const count = integer(random, 2, 3);
      addBees(doc, point, count, angle, random);
      if (doc.props.length > start + 1) return;
      doc.props.pop();
    }
  }
}

export function scatterForestDetails(doc: LocationDocument, season: Season, random: Random): void {
  const blooms = season === 'spring' || season === 'summer';
  let hasFlowers = false;

  function addFlowers(point: Point): void {
    if (
      !placeForestProp(
        doc,
        pick(random, flowers),
        point,
        integer(random, 0, 359),
        0.75 + random() * 0.32,
      )
    )
      return;
    hasFlowers = true;
    if (season !== 'spring' || random() >= 0.18) return;
    const kind = pick(random, bees);
    const angle = random() * Math.PI * 2;
    addBeeNear(doc, point, 0.69, angle, kind);
  }

  for (let y = 0; y < doc.height; y++) {
    for (let x = 0; x < doc.width; x++) {
      const tile = doc.terrain[y * doc.width + x];
      if (tile !== 'grass' && tile !== 'scrub') continue;
      const roll = random();
      const scrub = tile === 'scrub';
      const stump = 0.0048;
      const branch = stump + branchRate[season] * (scrub ? 1 : 0.41);
      const leaf = branch + (season === 'autumn' ? (scrub ? 0.108 : 0.047) : 0);
      const bloom = leaf + (blooms ? (scrub ? 0.022 : 0.067) : 0);
      if (roll >= bloom) continue;
      const point = { x: x + 0.25 + 0.5 * random(), y: y + 0.25 + 0.5 * random() };
      if (roll >= leaf) addFlowers(point);
      else {
        const kind =
          roll < stump
            ? 'mossy-tree-stump'
            : roll < branch
              ? pick(random, forestBranchKinds)
              : pick(random, forestLeafAndSeedKinds);
        placeForestProp(doc, kind, point, integer(random, 0, 359), 0.72 + random() * 0.45);
      }
    }
  }
  if (blooms && !hasFlowers) {
    for (let i = 0; i < 24 && !hasFlowers; i++)
      addFlowers({
        x: integer(random, 1, doc.width - 2) + 0.5,
        y: integer(random, 1, doc.height - 2) + 0.5,
      });
  }
  if (blooms) addBeehive(doc, season);
}
