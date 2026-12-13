import {
  creatureFamilies,
  isCatalogKind,
  isCreatureKind,
  isStoneGatehouseKind,
  outdoorCatalog,
  stoneGatehouseStyles,
} from './catalog';
import {
  beerServingKinds,
  graveSprites,
  isCandleSconce,
  isWallTrophy,
  statueSprites,
  treeSprites,
} from './imported-prop-catalog';
import {
  boulderKinds,
  bushKinds,
  isGroundCover,
  isStair,
  isWeapon,
  LocationDocument,
  Point,
  Prop,
  propScaleAxes,
  PropKind,
  rectangularPropSize,
  ShadowCaster,
  treeKinds,
} from './location';

interface Profile {
  vertices: Point[];
  height: number;
  opacity: number;
}

function beveled(x: number, y: number, corner: number): Point[] {
  return [
    { x: -x + corner, y: -y },
    { x: x - corner, y: -y },
    { x, y: -y + corner },
    { x, y: y - corner },
    { x: x - corner, y },
    { x: -x + corner, y },
    { x: -x, y: y - corner },
    { x: -x, y: -y + corner },
  ];
}

function oval(x: number, y: number): Point[] {
  return Array.from({ length: 10 }, (_, index) => {
    const angle = (index * Math.PI) / 5;
    return { x: x * Math.cos(angle), y: y * Math.sin(angle) };
  });
}

const furnitureProfiles: Partial<Record<PropKind, Profile>> = {
  wardrobe: { vertices: beveled(0.44, 0.4, 0.075), height: 1.6, opacity: 0.96 },
  cupboard: { vertices: beveled(0.43, 0.4, 0.06), height: 1.35, opacity: 0.94 },
  bookshelf: { vertices: beveled(0.44, 0.4, 0.065), height: 1.4, opacity: 0.86 },
  chest: { vertices: beveled(0.43, 0.38, 0.075), height: 0.53, opacity: 0.94 },
  table: { vertices: beveled(0.43, 0.37, 0.085), height: 0.75, opacity: 0.85 },
  'round-table': { vertices: oval(0.41, 0.41), height: 0.75, opacity: 0.85 },
  'bar-counter': { vertices: beveled(0.46, 0.41, 0.055), height: 1.05, opacity: 0.93 },
  lighthouse: { vertices: oval(0.4, 0.4), height: 3.9, opacity: 0.98 },
  'round-stone-tower': { vertices: oval(0.43, 0.43), height: 2.4, opacity: 0.97 },
  'hanging-lantern-post': {
    vertices: oval(0.095, 0.09).map(({ x, y }) => ({ x: x - 0.25, y: y - 0.33 })),
    height: 1.1,
    opacity: 0.9,
  },
  'dock-piling': { vertices: oval(0.4, 0.4), height: 0.69, opacity: 0.94 },
  'tapped-ale-barrel': { vertices: oval(0.43, 0.43), height: 0.69, opacity: 0.91 },
  chair: { vertices: beveled(0.33, 0.38, 0.09), height: 0.55, opacity: 0.76 },
  stool: { vertices: oval(0.37, 0.36), height: 0.38, opacity: 0.8 },
};

const humanoid: Profile = {
  vertices: [
    { x: -0.15, y: -0.36 },
    { x: 0.15, y: -0.36 },
    { x: 0.29, y: -0.03 },
    { x: 0.21, y: 0.29 },
    { x: 0.08, y: 0.37 },
    { x: -0.17, y: 0.34 },
    { x: -0.29, y: -0.03 },
  ],
  height: 1.25,
  opacity: 0.88,
};
const animal: Profile = { vertices: oval(0.3, 0.38), height: 0.52, opacity: 0.79 };
const largeAnimal: Profile = { vertices: oval(0.32, 0.43), height: 1.05, opacity: 0.92 };
const smallRect: Profile = { vertices: beveled(0.4, 0.37, 0.09), height: 0.48, opacity: 0.87 };
const tallMasonry: Profile = { vertices: beveled(0.43, 0.41, 0.08), height: 1.3, opacity: 0.98 };

const lowProps = new Set<PropKind>([
  'campfire',
  'fire-pit',
  'flower-bed',
  'stone-bordered-flower-bed',
  'round-flower-planter',
  'reeds',
  'wildflowers',
  'poppies',
  'lavender',
  'curtains',
  'clothesline',
  'rope',
  'broom',
  'ladder',
  'clothing-pile',
  'ceiling-lamp',
  'ceiling-chandelier',
  'wall-lantern',
  ...beerServingKinds,
]);

function defaultCaster(kind: PropKind): ShadowCaster | undefined {
  if (
    isGroundCover(kind) ||
    isStair(kind) ||
    isCandleSconce(kind) ||
    isWallTrophy(kind) ||
    lowProps.has(kind) ||
    (isWeapon(kind) && kind !== 'armour-stand')
  )
    return;
  const size = rectangularPropSize(kind);
  if (size && Object.hasOwn(graveSprites, kind)) {
    return {
      enabled: true,
      vertices: beveled(size.width * 0.37, size.height * 0.07, 0.035).map(({ x, y }) => ({
        x,
        y: y - size.height * 0.36,
      })),
      height: 0.55,
      opacity: 0.85,
    };
  }
  if (size && Object.hasOwn(treeSprites, kind)) {
    return {
      enabled: true,
      vertices: oval(size.width * 0.27, size.height * 0.29),
      height: kind === 'fallen-tree' ? 0.38 : 2.4,
      opacity: 0.65,
    };
  }
  let profile = furnitureProfiles[kind];
  if (Object.hasOwn(statueSprites, kind))
    profile = { vertices: oval(0.35, 0.36), height: 1.15, opacity: 0.92 };
  if (!profile && isCatalogKind(kind) && isCreatureKind(kind)) {
    const baseKind = creatureFamilies.find(({ kinds }) => kinds.includes(kind))?.kinds[0] ?? kind;
    if (baseKind === 'bee') return;
    profile =
      baseKind === 'horse' || baseKind === 'cow'
        ? largeAnimal
        : baseKind === 'dog' || baseKind === 'sheep' || baseKind === 'pig' || baseKind === 'chicken'
          ? animal
          : humanoid;
  }
  if (size) {
    if (!profile && Math.min(size.width, size.height) < 0.35) return;
    profile ??= [
      'fireplace',
      'masonry-fireplace',
      'fireplace-with-tools',
      'chimney',
      'stone-oven',
      'bread-oven',
      'wooden-dog-house',
    ].includes(kind)
      ? tallMasonry
      : smallRect;
    return {
      ...profile,
      enabled: true,
      vertices: profile.vertices.map(({ x, y }) => ({ x: x * size.width, y: y * size.height })),
    };
  }
  if (kind === 'crate')
    return { enabled: true, vertices: beveled(0.28, 0.28, 0.04), height: 0.5, opacity: 0.92 };
  if (kind === 'barrel')
    return { enabled: true, vertices: oval(0.24, 0.24), height: 0.68, opacity: 0.9 };
  if (treeKinds.some((tree) => tree === kind))
    return { enabled: true, vertices: oval(0.43, 0.42), height: 2.4, opacity: 0.65 };
  if (bushKinds.some((bush) => bush === kind))
    return { enabled: true, vertices: oval(0.29, 0.29), height: 0.5, opacity: 0.55 };
  if (boulderKinds.some((rock) => rock === kind))
    return { enabled: true, vertices: beveled(0.29, 0.23, 0.08), height: 0.45, opacity: 0.9 };
  return undefined;
}

export interface WorldCaster extends Profile {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export function propLightOccluders(doc: LocationDocument): WorldCaster[] {
  return doc.props.flatMap((prop) => {
    if (!prop.shadowCaster && isStoneGatehouseKind(prop.kind)) {
      const { barred, towers } = stoneGatehouseStyles[prop.kind];
      const [, width, height] = outdoorCatalog['stone-gatehouse'];
      const sides: ShadowCaster[] = [-1, 1].map((side) => ({
        enabled: true,
        vertices: towers
          ? oval(width * 0.16, height * 0.3).map(({ x, y }) => ({ x: x + side * width * 0.324, y }))
          : beveled(width * 0.06, height * 0.14, 0.025).map(({ x, y }) => ({
              x: x + side * width * 0.254,
              y: y + height * 0.185,
            })),
        height: towers ? 2.4 : 1.28,
        opacity: towers ? 0.97 : 0.9,
      }));
      if (barred)
        sides.push({
          enabled: true,
          vertices: beveled(width * 0.17, height * 0.05, 0.025).map(({ x, y }) => ({
            x,
            y: y + height * 0.18,
          })),
          height: 1.28,
          opacity: 0.45,
        });
      return sides.flatMap((caster) => worldCaster(prop, caster) ?? []);
    }
    return worldCaster(prop) ?? [];
  });
}

function worldCaster(
  prop: Prop,
  caster = prop.shadowCaster ?? defaultCaster(prop.kind),
): WorldCaster | undefined {
  if (!caster?.enabled || !caster.height || !caster.opacity) return;
  const scale = propScaleAxes(prop);
  const angle = (prop.rotation * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const area = caster.vertices.reduce((sum, start, i, vertices) => {
    const end = vertices[(i + 1) % vertices.length];
    return sum + start.x * end.y - start.y * end.x;
  }, 0);
  if (Math.abs(area) < 0.000001) return;
  const vertices = caster.vertices.map(({ x, y }) => ({
    x: prop.x + x * scale.x * cos - y * scale.y * sin,
    y: prop.y + x * scale.x * sin + y * scale.y * cos,
  }));
  if (area < 0) vertices.reverse();
  return {
    id: prop.id,
    vertices,
    opacity: caster.opacity,
    height: caster.height * Math.sqrt(scale.x * scale.y),
    minX: Math.min(...vertices.map(({ x }) => x)),
    maxX: Math.max(...vertices.map(({ x }) => x)),
    minY: Math.min(...vertices.map(({ y }) => y)),
    maxY: Math.max(...vertices.map(({ y }) => y)),
  };
}
