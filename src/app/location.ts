import { catalog, CatalogKind, catalogKinds, isCatalogKind, isField } from './catalog';
import {
  candleSconceKinds,
  isCandleSconce,
  isForestGroundCover,
  isPavementGrate,
  isWallDecoration,
} from './imported-prop-catalog';
import { isRug, isVase } from './interior-sprites';

export const minDimension = 8;
export const maxDimension = 100;
export const maxElevation = 12;
export const waterSamplesPerTile = 4;
export const fullWaterTile = (1 << (waterSamplesPerTile ** 2)) - 1;
export const floorMaterials = ['wood', 'stone', 'dark-stone', 'flagstone', 'cavern'] as const;
export type FloorMaterial = (typeof floorMaterials)[number];
export const stoneTrackKinds = ['stone-track', 'worn-stone-track'] as const;
export type StoneTrack = (typeof stoneTrackKinds)[number];
export const terrains = [
  'grass',
  'scrub',
  'snow',
  'dirt',
  'wet-dirt',
  'sand',
  ...stoneTrackKinds,
  'water',
  'wood',
  'stone',
  'dark-stone',
  'flagstone',
  'cavern',
  'void',
  'bedrock',
] as const;
export type Terrain = (typeof terrains)[number];
export type TerrainPaint = [material: Exclude<Terrain, 'water'>, mask: number, moss?: true];
export const seasons = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Season = (typeof seasons)[number];
export function isStoneTrack(terrain: Terrain): terrain is StoneTrack {
  return stoneTrackKinds.some((track) => track === terrain);
}
export function isFloorMaterial(terrain: Terrain): terrain is FloorMaterial {
  return floorMaterials.some((material) => material === terrain);
}
export const boulderKinds = ['rock', 'rock-granite', 'rock-mossy', 'rock-slate'] as const;
export type BoulderKind = (typeof boulderKinds)[number];
export const treeKinds = [
  'oak',
  'pine',
  'apple-tree',
  'pear-tree',
  'plum-tree',
  'wild-oak',
  'silver-birch',
] as const;
export const bushKinds = ['leafy-bush', 'berry-bush', 'twig-bush'] as const;
export type BushKind = (typeof bushKinds)[number];
export const fireKinds = ['campfire', 'fire-pit'] as const;
export const torchKinds = ['floor-torch', 'wall-torch'] as const;
export const basketKinds = [
  'basket-open',
  'basket-closed',
  'basket-vegetables',
  'basket-fruit',
  'basket-tipped',
] as const;
export type BasketKind = (typeof basketKinds)[number];
export const sceneryKinds = [
  ...treeKinds,
  ...bushKinds,
  ...boulderKinds,
  'crate',
  ...fireKinds,
  ...torchKinds,
  'barrel',
  ...basketKinds,
  'jug',
] as const;
export const furnitureSizes = {
  chair: { width: 0.64, height: 0.72 },
  table: { width: 1.48, height: 0.96 },
  'round-table': { width: 1.27, height: 1.27 },
  'bar-counter': { width: 2.52, height: 0.76 },
  bed: { width: 0.96, height: 1.76 },
  'double-bed': { width: 1.5, height: 1.76 },
  stool: { width: 0.48, height: 0.48 },
  wardrobe: { width: 1.38, height: 0.62 },
  chest: { width: 0.9, height: 0.58 },
  bench: { width: 1.34, height: 0.48 },
  bookshelf: { width: 1.36, height: 0.56 },
  desk: { width: 1.24, height: 0.72 },
  fireplace: { width: 1.34, height: 0.94 },
  'masonry-fireplace': { width: 1.26, height: 1.39 },
  'fireplace-with-tools': { width: 1.34, height: 1.38 },
} as const;
export const fireplaceKinds = ['fireplace', 'masonry-fireplace', 'fireplace-with-tools'] as const;
type FireplaceKind = (typeof fireplaceKinds)[number];
export const tableKinds = ['table', 'round-table'] as const;
export type TableKind = (typeof tableKinds)[number];
export const cartSizes = {
  handcart: { width: 0.96, height: 1.48 },
  'farm-cart': { width: 1.28, height: 1.88 },
  'covered-wagon': { width: 1.49, height: 2.12 },
  'merchant-wagon': { width: 1.55, height: 2.19 },
} as const;
export const bridgeSize = { width: 4.65, height: 1.5 } as const;
export const bridgeKinds = [
  'wooden-bridge',
  'drawbridge',
  'weathered-wooden-bridge',
  'stone-bridge',
  'crumbling-stone-bridge',
] as const;
export type BridgeKind = (typeof bridgeKinds)[number];
export const boatSizes = {
  rowboat: { width: 0.99, height: 2.2 },
  sailboat: { width: 1.63, height: 3.32 },
} as const;
export type BoatKind = keyof typeof boatSizes;
export const boatKinds = Object.keys(boatSizes) as BoatKind[];
export const stairSize = { width: 1, height: 1.82 } as const;
export const stairKinds = ['wooden-stairs', 'stone-stairs'] as const;
export type StairKind = (typeof stairKinds)[number];
export const weaponSizes = {
  axe: { width: 0.68, height: 0.34 },
  sword: { width: 0.94, height: 0.26 },
  halberd: { width: 1.16, height: 0.34 },
  shield: { width: 0.55, height: 0.59 },
  dagger: { width: 0.47, height: 0.21 },
  mace: { width: 0.71, height: 0.29 },
  bow: { width: 0.95, height: 0.37 },
  spear: { width: 1.26, height: 0.2 },
  quiver: { width: 0.68, height: 0.32 },
  'armour-stand': { width: 0.78, height: 0.59 },
} as const;
export type WeaponKind = keyof typeof weaponSizes;
export const weaponKinds = Object.keys(weaponSizes) as WeaponKind[];
export type FurnitureKind = keyof typeof furnitureSizes;
export type CartKind = keyof typeof cartSizes;
export type RectangularPropKind =
  | FurnitureKind
  | CartKind
  | BridgeKind
  | BoatKind
  | StairKind
  | WeaponKind
  | CatalogKind
  | 'wall-torch';
export const furnitureKinds = Object.keys(furnitureSizes) as FurnitureKind[];
export const cartKinds = Object.keys(cartSizes) as CartKind[];
export const propKinds = [
  ...sceneryKinds,
  ...furnitureKinds,
  ...cartKinds,
  ...bridgeKinds,
  ...boatKinds,
  ...stairKinds,
  ...weaponKinds,
  ...catalogKinds,
] as const;
export type PropKind = (typeof propKinds)[number];

export function isBoulder(kind: PropKind): kind is BoulderKind {
  return boulderKinds.some((boulder) => boulder === kind);
}

export function isFurniture(kind: PropKind): kind is FurnitureKind {
  return Object.hasOwn(furnitureSizes, kind);
}
export function isTable(kind: PropKind): kind is TableKind {
  return tableKinds.some((table) => table === kind);
}
export function isCart(kind: PropKind): kind is CartKind {
  return Object.hasOwn(cartSizes, kind);
}
export function isBridge(kind: PropKind): kind is BridgeKind {
  return bridgeKinds.some((bridge) => bridge === kind);
}
export function isBush(kind: PropKind): kind is BushKind {
  return bushKinds.some((bush) => bush === kind);
}
export function isBasket(kind: PropKind): kind is BasketKind {
  return basketKinds.some((basket) => basket === kind);
}
export function isBoat(kind: PropKind): kind is BoatKind {
  return Object.hasOwn(boatSizes, kind);
}
export function isStair(kind: PropKind): kind is StairKind {
  return stairKinds.some((stair) => stair === kind);
}
export function isWeapon(kind: PropKind): kind is WeaponKind {
  return Object.hasOwn(weaponSizes, kind);
}
export function canHangWeapon(kind: PropKind): kind is Exclude<WeaponKind, 'armour-stand'> {
  return isWeapon(kind) && kind !== 'armour-stand';
}
export function isFireplace(kind: PropKind): kind is FireplaceKind {
  return fireplaceKinds.some((fireplace) => fireplace === kind);
}
export function isOven(kind: PropKind | undefined): kind is 'stone-oven' | 'bread-oven' {
  return kind === 'stone-oven' || kind === 'bread-oven';
}
export function isWallMasonry(kind: PropKind): kind is 'chimney' | FireplaceKind {
  return kind === 'chimney' || isFireplace(kind);
}
export function isRectangularProp(kind: PropKind): kind is RectangularPropKind {
  return rectangularPropSize(kind) !== undefined;
}
export function rectangularPropSize(kind: PropKind): { width: number; height: number } | undefined {
  if (kind === 'wall-torch') return wallTorchSize;
  if (isFurniture(kind)) return furnitureSizes[kind];
  if (isCart(kind)) return cartSizes[kind];
  if (isBridge(kind)) return bridgeSize;
  if (isBoat(kind)) return boatSizes[kind];
  if (isStair(kind)) return stairSize;
  if (isWeapon(kind)) return weaponSizes[kind];
  if (isCatalogKind(kind)) {
    const [, width, height] = catalog[kind];
    return { width, height };
  }
  return undefined;
}
const legacyLayerNames = ['terrain', 'rooms', 'walls', 'doors', 'props'] as const;
export const layerNames = [
  'terrain',
  'rooms',
  'ground-props',
  'walls',
  'doors',
  'props',
  'overhead',
] as const;
export type MapLayer = (typeof layerNames)[number];
export const propLayers = ['ground-props', 'props', 'overhead'] as const;
export type PropLayer = (typeof propLayers)[number];

export function isPropLayer(layer: string): layer is PropLayer {
  return propLayers.some((name) => name === layer);
}

export function isGroundCover(kind: PropKind): boolean {
  return (
    kind === 'carpet' ||
    isRug(kind) ||
    kind === 'cobweb' ||
    kind === 'dust' ||
    isField(kind) ||
    isForestGroundCover(kind)
  );
}

export function propLayer(prop: Pick<Prop, 'kind' | 'layer'>): PropLayer {
  if (prop.layer) return prop.layer;
  if (isCeilingLight(prop.kind)) return 'overhead';
  return isGroundCover(prop.kind) || isPavementGrate(prop.kind) ? 'ground-props' : 'props';
}

export interface Point {
  x: number;
  y: number;
}

export const minPropScale = 0.25;
export const maxPropScale = 3;
export const defaultCushionColor = '#788765';
export const defaultBlanketColor = '#537571';
export const textileColors = { carpet: '#a05f5c', curtains: '#a17c85' } as const;
export type TextileKind = keyof typeof textileColors;
export function isTextile(kind: PropKind): kind is TextileKind {
  return Object.hasOwn(textileColors, kind);
}
export const propFabricFields = {
  chair: 'cushionColor',
  bed: 'blanketColor',
  carpet: 'textileColor',
  curtains: 'textileColor',
} as const;
export type FabricKind = keyof typeof propFabricFields;
const fabricFields = [...new Set(Object.values(propFabricFields))];

export function propFabricKind(kind: PropKind): FabricKind | undefined {
  if (kind === 'chair' || isTextile(kind)) return kind;
  if (kind === 'bed' || kind === 'double-bed' || kind === 'cradle') return 'bed';
  return undefined;
}

function propFabricField(kind: PropKind) {
  const fabric = propFabricKind(kind);
  return fabric && propFabricFields[fabric];
}

export function changePropKind(prop: Prop, kind: PropKind): Prop {
  const next = { ...prop, kind };
  const allowedField = propFabricField(kind);
  for (const field of fabricFields) {
    if (field !== allowedField) delete next[field];
  }
  return next;
}

function validPropFabric(kind: PropKind, prop: Record<string, unknown>): boolean {
  const allowedField = propFabricField(kind);
  return fabricFields.every(
    (field) => prop[field] === undefined || (field === allowedField && isPropColor(prop[field])),
  );
}
export const wallTorchSize = { width: 0.3, height: 0.53 } as const;
export function isWallLight(kind: PropKind): boolean {
  return kind === 'wall-torch' || kind === 'wall-lantern' || isCandleSconce(kind);
}
export function isCeilingLight(kind: PropKind): boolean {
  return kind === 'ceiling-lamp' || kind === 'ceiling-chandelier';
}
export const lightKinds = [
  ...fireKinds,
  ...fireplaceKinds,
  ...torchKinds,
  ...candleSconceKinds,
  'candle',
  'ceiling-lamp',
  'ceiling-chandelier',
  'square-lantern',
  'wall-lantern',
  'hanging-lantern-post',
  'lighthouse',
  'lighthouse-beacon',
  'brazier',
  'stone-oven',
  'bread-oven',
  'magical-crystal',
] as const;
export type LightKind = (typeof lightKinds)[number];

export const lightPixelsPerTile = 48;
export const maxLightRadius = 960;
export const maxLightOffset = 240;

export interface LightSettings {
  enabled: boolean;
  type: 'point' | 'directional';
  radius: number;
  intensity: number;
  color: string;
  falloff: number;
  offset: Point;
  castShadows: boolean;
  flicker: { enabled: boolean; amplitude: number; speed: number };
}

export interface ShadowCaster {
  enabled: boolean;
  vertices: Point[];
  height: number;
  opacity: number;
}

export function isPropColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
}

export function isLight(kind: unknown): kind is LightKind {
  return lightKinds.some((light) => light === kind);
}

export interface Room extends Point {
  id: string;
  name?: string;
  width: number;
  height: number;
  outline?: Point[];
}

export interface Wall {
  id: string;
  start: Point;
  end: Point;
  type?: WallType;
  material?: WallMaterial;
  thickness?: number;
  moss?: boolean;
  crenellated?: boolean;
}

export const wallMaterials = ['stone', 'wood', 'brick', 'rock', 'rock-face'] as const;
export type WallMaterial = (typeof wallMaterials)[number];
export const wallTypes = ['building', 'city', 'palisade'] as const;
export type WallType = (typeof wallTypes)[number];
export const defaultWallThickness = 0.17;
export const minWallThickness = 0.08;
export const maxWallThickness = 0.6;
export const minCityWallThickness = 0.5;
export const maxCityWallThickness = 6;
export const defaultCityWallThickness = 2.5;
export const generatedCityWallThickness = 1.5;
export const cityParapetWidth = 0.24;
export const defaultPalisadeThickness = 0.45;

const wallWidthLimits: Record<WallType, readonly [number, number]> = {
  building: [minWallThickness, maxWallThickness],
  city: [minCityWallThickness, maxCityWallThickness],
  palisade: [0.25, 0.9],
};

export function wallThicknessLimits(type: WallType = 'building'): readonly [number, number] {
  return wallWidthLimits[type];
}

export function isBuildingWall(wall: Wall): boolean {
  return wall.type === undefined || wall.type === 'building';
}

export interface FloorRegion {
  outline: Point[];
  holes: Point[][];
}

export interface Floor extends FloorRegion {
  id: string;
  material: FloorMaterial;
  moss?: boolean;
}

export interface WallOpening {
  id: string;
  wallId: string;
  position: number;
}

export interface Door extends WallOpening {
  material?: DoorMaterial;
  double?: boolean;
  rotation?: DoorRotation;
}

export const doorMaterials = ['wood', 'iron', 'iron-bars'] as const;
export type DoorMaterial = (typeof doorMaterials)[number];

export const windowMaterials = ['glass', 'wood'] as const;
export type WindowMaterial = (typeof windowMaterials)[number];
export const shutterPositions = ['closed', 'inward', 'outward'] as const;
export type ShutterPosition = (typeof shutterPositions)[number];

export interface MapWindow extends WallOpening {
  material?: WindowMaterial;
  shutter?: ShutterPosition;
  interiorSide?: 1 | -1;
}

export const doorRotations = [0, 90, 180, 270] as const;
export type DoorRotation = (typeof doorRotations)[number];

export interface WallMount {
  wallId: string;
  position: number;
  side: 1 | -1;
  windowId?: string;
  pastEnd?: true;
}

export interface Prop extends Point {
  id: string;
  kind: PropKind;
  rotation: number;
  scale?: number;
  scaleX?: number;
  scaleY?: number;
  layer?: PropLayer;
  cushionColor?: string;
  blanketColor?: string;
  textileColor?: string;
  lit?: boolean;
  lightIntensity?: number;
  light?: LightSettings;
  shadowCaster?: ShadowCaster;
  mount?: WallMount;
}

export type PropScale = Pick<Prop, 'scale' | 'scaleX' | 'scaleY'>;

export function propScaleAxes(prop: PropScale): Point {
  const scale = prop.scale ?? 1;
  return { x: prop.scaleX ?? scale, y: prop.scaleY ?? scale };
}

export type WaterProfile = 'river' | 'lake' | 'sea';
export interface WaterSettings {
  profile: WaterProfile;
  flowSpeed: number;
  waveIntensity: number;
  foamIntensity: number;
  turbulence: number;
  windDirection: number;
}
export interface RiverFlowPath {
  id: string;
  points: Point[];
}
export function waterSettings(doc: LocationDocument): WaterSettings {
  const profile = doc.waterSettings?.profile ?? 'lake';
  const values = { river: [65, 25, 35, 30], lake: [15, 15, 5, 5], sea: [45, 65, 60, 25] }[profile];
  return {
    profile,
    flowSpeed: doc.waterSettings?.flowSpeed ?? values[0],
    waveIntensity: doc.waterSettings?.waveIntensity ?? values[1],
    foamIntensity: doc.waterSettings?.foamIntensity ?? values[2],
    turbulence: doc.waterSettings?.turbulence ?? values[3],
    windDirection: doc.waterSettings?.windDirection ?? 90,
  };
}

export interface AnimationSettings {
  enabled: boolean;
  water: boolean;
  lights: boolean;
}

export function animationSettings(doc: LocationDocument): AnimationSettings {
  return {
    enabled: doc.animation?.enabled ?? true,
    water: doc.animation?.water ?? false,
    lights: doc.animation?.lights ?? true,
  };
}

export interface LocationDocument {
  version: 1;
  name: string;
  width: number;
  height: number;
  cellSize: number;
  underground?: true;
  timeOfDay?: 'day' | 'night';
  season?: Season;
  ambientDarkness?: Partial<Record<'day' | 'night', number>>;
  shadows?: boolean;
  animation?: Partial<AnimationSettings>;
  waterSettings?: Partial<WaterSettings>;
  riverFlowPaths?: RiverFlowPath[];
  terrain: Terrain[];
  terrainMoss?: boolean[];
  terrainPaint?: Record<number, TerrainPaint[]>;
  // One bit per water sample within each terrain tile.
  water?: number[];
  elevation?: number[];
  paintedShadows?: number[];
  rooms: Room[];
  walls: Wall[];
  floors?: Floor[];
  doors: Door[];
  windows?: MapWindow[];
  props: Prop[];
  layers: MapLayer[];
  seed: string | null;
}

export function isUndergroundLocation(doc: LocationDocument): boolean {
  return (
    doc.underground === true ||
    doc.floors?.some(({ id }) => id === 'floor-natural-caverns') === true ||
    doc.walls.some(({ id }) => id === 'entrance-threshold')
  );
}

export type Selection = {
  kind: 'props' | 'doors' | 'windows' | 'rooms' | 'walls' | 'floors';
  id: string;
};
export const storageKey = 'locationGenerator.location.v1';

export function boundedInteger(value: number, min: number, max: number, fallback: number): number {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value))) : fallback;
}

export function blankLocation(
  width = 34,
  height = 24,
  terrain: Terrain = 'grass',
): LocationDocument {
  width = boundedInteger(width, minDimension, maxDimension, 34);
  height = boundedInteger(height, minDimension, maxDimension, 24);
  return {
    version: 1,
    name: 'Untitled location',
    width,
    height,
    cellSize: 48,
    terrain: Array<Terrain>(width * height).fill(terrain),
    rooms: [],
    walls: [],
    doors: [],
    props: [],
    layers: [...layerNames],
    seed: null,
  };
}

export function wallPoint(wall: Wall, position: number): Point {
  return {
    x: wall.start.x + (wall.end.x - wall.start.x) * position,
    y: wall.start.y + (wall.end.y - wall.start.y) * position,
  };
}

export function wallLength(wall: Wall): number {
  return Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y);
}

export function wallThickness(wall: Wall): number {
  if (wall.thickness !== undefined) return wall.thickness;
  switch (wall.type) {
    case 'city':
      return defaultCityWallThickness;
    case 'palisade':
      return defaultPalisadeThickness;
    default:
      return defaultWallThickness;
  }
}

export function cityWallParapetWidth(wall: Wall): number {
  return cityParapetWidth * Math.min(1, wallThickness(wall));
}

export function angleSnappedEnd(
  start: Point,
  pointer: Point,
  bounds: Pick<LocationDocument, 'width' | 'height'>,
): Point {
  const dx = pointer.x - start.x;
  const dy = pointer.y - start.y;
  const angle = ((Math.round((Math.atan2(dy, dx) * 4) / Math.PI) + 8) % 8) * 45;
  const radians = (angle * Math.PI) / 180;
  const x = angle % 180 === 90 ? 0 : Math.cos(radians);
  const y = angle % 180 === 0 ? 0 : Math.sin(radians);
  const xLimit = x === 0 ? Infinity : ((x > 0 ? bounds.width : 0) - start.x) / x;
  const yLimit = y === 0 ? Infinity : ((y > 0 ? bounds.height : 0) - start.y) / y;
  const length = Math.min(Math.hypot(dx, dy), xLimit, yLimit);
  return {
    x: Math.max(0, Math.min(bounds.width, start.x + x * length)),
    y: Math.max(0, Math.min(bounds.height, start.y + y * length)),
  };
}

export function doorHalfWidth(double = false): number {
  return double ? 0.8 : 0.31;
}

export const windowHalfWidth = 0.4;

export function windowTransmitsLight(window: MapWindow): boolean {
  return window.material !== 'wood' || (window.shutter ?? 'closed') !== 'closed';
}

export function shutterLeaves(window: MapWindow, wall: Wall): { hinge: Point; tip: Point }[] {
  const shutter = window.shutter ?? 'closed';
  const direction = (window.interiorSide ?? 1) * (shutter === 'outward' ? -1 : 1);
  const closed = shutter === 'closed';
  const mount = closed ? 0 : (direction * wallThickness(wall)) / 2;
  return [-0.36, 0.36].map((x) => ({
    hinge: { x, y: mount },
    tip: closed ? { x: Math.sign(x) * 0.025, y: 0 } : { x, y: mount + direction * 0.335 },
  }));
}

export function doorLeaves(door: Door): { hinge: Point; tip: Point }[] {
  const width = doorHalfWidth(door.double);
  const rotation = door.rotation ?? 0;
  const reversed = rotation >= 180;
  const open = rotation % 180 === 90;
  if (door.double) {
    const swing = reversed ? -width + 0.045 : width - 0.045;
    return [-width, width].map((x) => ({
      hinge: { x, y: 0 },
      tip: open ? { x, y: swing } : { x: Math.sign(x) * 0.045, y: 0 },
    }));
  }
  const hinge = { x: reversed ? width : -width, y: 0 };
  const tip = open ? { x: hinge.x, y: -2 * hinge.x } : { x: -hinge.x, y: 0 };
  return [{ hinge, tip }];
}

export function wallAngle(wall: Wall): number {
  return Math.atan2(wall.end.y - wall.start.y, wall.end.x - wall.start.x);
}

export function mountedPropPose(
  wall: Wall,
  mount: WallMount,
  scale: number | PropScale,
  kind: PropKind = 'wall-torch',
): Point & { rotation: number } {
  const center = wallPoint(wall, mount.position);
  const angle = wallAngle(wall);
  const axes = typeof scale === 'number' ? { x: scale, y: scale } : propScaleAxes(scale);
  const rotation = ((angle * 180) / Math.PI + (mount.side === -1 ? 180 : 0) + 360) % 360;
  if (kind === 'river-wall-grate' && mount.pastEnd) {
    const gap = rectangularPropSize(kind)!.width * axes.x;
    const shift = ((mount.position === 0 ? -1 : 1) * gap) / 2;
    return {
      x: center.x + Math.cos(angle) * shift,
      y: center.y + Math.sin(angle) * shift,
      rotation,
    };
  }
  const thickness = wallThickness(wall);
  const height = rectangularPropSize(kind)?.height ?? wallTorchSize.height;
  const clearance = isOven(kind)
    ? thickness / 2
    : isWallMasonry(kind)
      ? thickness / 2 + 0.03
      : kind === 'wall-torch'
        ? 0.114 + (thickness - defaultWallThickness) * 0.52
        : thickness * 0.52 + 0.044;
  const inset = (clearance + (height * axes.y) / 2) * mount.side;
  return {
    x: center.x - Math.sin(angle) * inset,
    y: center.y + Math.cos(angle) * inset,
    rotation,
  };
}

export function doorOnWall(
  doc: LocationDocument,
  point: Point,
  snap: boolean,
  excludeId?: string,
  double = false,
): Omit<WallOpening, 'id'> | undefined {
  return openingOnWall(doc, point, snap, doorHalfWidth(double), double, 'doors', excludeId);
}

export function windowOnWall(
  doc: LocationDocument,
  point: Point,
  snap: boolean,
  excludeId?: string,
): Omit<WallOpening, 'id'> | undefined {
  return openingOnWall(doc, point, snap, windowHalfWidth, false, 'windows', excludeId);
}

function openingOnWall(
  doc: LocationDocument,
  point: Point,
  snap: boolean,
  halfWidth: number,
  double: boolean,
  kind: 'doors' | 'windows',
  excludeId?: string,
): Omit<WallOpening, 'id'> | undefined {
  let nearest: Omit<WallOpening, 'id'> | undefined;
  let distance = 0.65;
  const mountedItems = doc.props.filter(
    ({ kind, mount }) =>
      mount &&
      !mount.pastEnd &&
      ((isWallLight(kind) && kind !== 'wall-torch') ||
        canHangWeapon(kind) ||
        isWallMasonry(kind) ||
        isWallDecoration(kind) ||
        isOven(kind) ||
        kind === 'river-wall-grate'),
  );
  for (const wall of doc.walls) {
    if (!isBuildingWall(wall)) continue;
    const length = wallLength(wall);
    if (length < halfWidth * 2) continue;
    const dx = wall.end.x - wall.start.x;
    const dy = wall.end.y - wall.start.y;
    const edge = halfWidth / length;
    let position =
      ((point.x - wall.start.x) * dx + (point.y - wall.start.y) * dy) / (length * length);
    if (snap)
      position =
        (double ? Math.round(position * length) : Math.floor(position * length) + 0.5) / length;
    position = Math.min(1 - edge, Math.max(edge, position));
    const onWall = wallPoint(wall, position);
    const gap = Math.hypot(point.x - onWall.x, point.y - onWall.y);
    const overlaps = (opening: Pick<WallOpening, 'wallId' | 'position'>, otherHalfWidth: number) =>
      opening.wallId === wall.id &&
      Math.abs(opening.position - position) * length < halfWidth + otherHalfWidth - 0.00001;
    const overlapping =
      doc.doors.some(
        (door) =>
          (kind !== 'doors' || door.id !== excludeId) && overlaps(door, doorHalfWidth(door.double)),
      ) ||
      doc.windows?.some(
        (window) =>
          (kind !== 'windows' || window.id !== excludeId) && overlaps(window, windowHalfWidth),
      ) ||
      mountedItems.some(
        (prop) =>
          prop.mount &&
          overlaps(prop.mount, (rectangularPropSize(prop.kind)!.width * propScaleAxes(prop).x) / 2),
      );
    if (!overlapping && gap < distance) {
      nearest = { wallId: wall.id, position };
      distance = gap;
    }
  }
  return nearest;
}

export function encodeLocation(doc: LocationDocument): string {
  return JSON.stringify(doc, null, 2);
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function numberIn(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && value >= min && value <= max;
}

function isLightSettings(value: unknown): value is LightSettings {
  return (
    record(value) &&
    typeof value.enabled === 'boolean' &&
    (value.type === 'point' || value.type === 'directional') &&
    numberIn(value.radius, 1, maxLightRadius) &&
    numberIn(value.intensity, 0, 1) &&
    isPropColor(value.color) &&
    numberIn(value.falloff, 0.5, 6) &&
    record(value.offset) &&
    numberIn(value.offset.x, -maxLightOffset, maxLightOffset) &&
    numberIn(value.offset.y, -maxLightOffset, maxLightOffset) &&
    typeof value.castShadows === 'boolean' &&
    record(value.flicker) &&
    typeof value.flicker.enabled === 'boolean' &&
    numberIn(value.flicker.amplitude, 0, 0.35) &&
    numberIn(value.flicker.speed, 0.1, 12)
  );
}

function isShadowCaster(value: unknown): value is ShadowCaster {
  return (
    record(value) &&
    typeof value.enabled === 'boolean' &&
    numberIn(value.height, 0, 8) &&
    numberIn(value.opacity, 0, 1) &&
    Array.isArray(value.vertices) &&
    value.vertices.length >= 3 &&
    value.vertices.length <= 32 &&
    value.vertices.every(
      (point) => record(point) && numberIn(point.x, -16, 16) && numberIn(point.y, -16, 16),
    )
  );
}

function integerIn(value: unknown, min: number, max: number): value is number {
  return numberIn(value, min, max) && Number.isInteger(value);
}

function member<T extends string>(value: unknown, values: readonly T[]): value is T {
  return values.some((item) => item === value);
}

function validTerrainPaint(value: unknown, tileCount: number): boolean {
  if (!record(value)) return false;
  return Object.entries(value).every(([key, patches]) => {
    const index = Number(key);
    if (
      String(index) !== key ||
      !integerIn(index, 0, tileCount - 1) ||
      !Array.isArray(patches) ||
      patches.length > waterSamplesPerTile ** 2
    )
      return false;
    let occupied = 0;
    for (const patch of patches) {
      if (!Array.isArray(patch) || patch.length < 2 || patch.length > 3) return false;
      const [material, mask, moss] = patch;
      if (
        !member(material, terrains) ||
        material === 'water' ||
        !integerIn(mask, 1, fullWaterTile) ||
        (occupied & mask) !== 0 ||
        (patch.length === 3 && (moss !== true || !isFloorMaterial(material)))
      )
        return false;
      occupied |= mask;
    }
    return true;
  });
}

function objects<T extends { id: string }>(
  value: unknown,
  valid: (item: Record<string, unknown>) => boolean,
): value is T[] {
  if (!Array.isArray(value) || value.length > 20000) return false;
  const ids = new Set<string>();
  for (const item of value) {
    if (
      !record(item) ||
      typeof item.id !== 'string' ||
      item.id.length === 0 ||
      ids.has(item.id) ||
      !valid(item)
    )
      return false;
    ids.add(item.id);
  }
  return true;
}

function layerOrderIs(value: unknown, names: readonly string[]): boolean {
  return (
    Array.isArray(value) &&
    value.length === names.length &&
    names.every((layer) => value.includes(layer))
  );
}

function validWaterSettings(value: unknown): boolean {
  return (
    record(value) &&
    (value.profile === undefined || ['river', 'lake', 'sea'].includes(value.profile as string)) &&
    ['flowSpeed', 'waveIntensity', 'foamIntensity', 'turbulence', 'windDirection'].every(
      (key) =>
        value[key] === undefined || numberIn(value[key], 0, key === 'windDirection' ? 360 : 100),
    )
  );
}

function validAnimationSettings(value: unknown): boolean {
  return (
    record(value) &&
    ['enabled', 'water', 'lights'].every(
      (key) => value[key] === undefined || typeof value[key] === 'boolean',
    )
  );
}

function isLocation(value: unknown): value is LocationDocument {
  if (
    !record(value) ||
    value.version !== 1 ||
    typeof value.name !== 'string' ||
    value.name.trim().length === 0 ||
    value.name.length > 100 ||
    !integerIn(value.width, minDimension, maxDimension) ||
    !integerIn(value.height, minDimension, maxDimension) ||
    !integerIn(value.cellSize, 16, 64) ||
    (value.underground !== undefined && value.underground !== true) ||
    (value.timeOfDay !== undefined && value.timeOfDay !== 'day' && value.timeOfDay !== 'night') ||
    (value.season !== undefined && !member(value.season, seasons)) ||
    (value.ambientDarkness !== undefined &&
      (!record(value.ambientDarkness) ||
        (value.ambientDarkness.day !== undefined && !numberIn(value.ambientDarkness.day, 0, 1)) ||
        (value.ambientDarkness.night !== undefined &&
          !numberIn(value.ambientDarkness.night, 0, 1)))) ||
    (value.waterSettings !== undefined && !validWaterSettings(value.waterSettings)) ||
    (value.animation !== undefined && !validAnimationSettings(value.animation)) ||
    (value.shadows !== undefined && typeof value.shadows !== 'boolean') ||
    !(value.seed === null || (typeof value.seed === 'string' && value.seed.length <= 100))
  )
    return false;
  const { width, height, terrain } = value;
  const onMap = (item: unknown): item is Point =>
    record(item) && numberIn(item.x, 0, width) && numberIn(item.y, 0, height);
  if (value.riverFlowPaths !== undefined) {
    if (!Array.isArray(value.riverFlowPaths)) return false;
    const ids = new Set<string>();
    let total = 0;
    for (const path of value.riverFlowPaths) {
      if (
        !record(path) ||
        typeof path.id !== 'string' ||
        !path.id.trim() ||
        ids.has(path.id) ||
        !Array.isArray(path.points) ||
        path.points.length < 2 ||
        !path.points.every(onMap)
      )
        return false;
      ids.add(path.id);
      const points: Point[] = path.points;
      total += points.length;
      if (
        total > 20000 ||
        points.some((p, i) => i > 0 && p.x === points[i - 1].x && p.y === points[i - 1].y)
      )
        return false;
    }
  }
  const ring = (points: unknown): points is Point[] =>
    Array.isArray(points) && points.length >= 3 && points.every(onMap);
  if (
    !Array.isArray(terrain) ||
    terrain.length !== width * height ||
    !terrain.every((tile) => member(tile, terrains)) ||
    (value.terrainPaint !== undefined && !validTerrainPaint(value.terrainPaint, width * height)) ||
    (value.terrainMoss !== undefined &&
      (!Array.isArray(value.terrainMoss) ||
        value.terrainMoss.length !== width * height ||
        !value.terrainMoss.every(
          (moss, index) =>
            typeof moss === 'boolean' && (!moss || member(terrain[index], floorMaterials)),
        ))) ||
    (value.water !== undefined &&
      (!Array.isArray(value.water) ||
        value.water.length !== width * height ||
        !value.water.every((tile) => integerIn(tile, 0, fullWaterTile)))) ||
    (value.elevation !== undefined &&
      (!Array.isArray(value.elevation) ||
        value.elevation.length !== width * height ||
        !value.elevation.every((height) => numberIn(height, 0, maxElevation)))) ||
    (value.paintedShadows !== undefined &&
      (!Array.isArray(value.paintedShadows) ||
        value.paintedShadows.length !== width * height ||
        !value.paintedShadows.every((shade) => numberIn(shade, 0, 0.9)))) ||
    (!layerOrderIs(value.layers, layerNames) && !layerOrderIs(value.layers, legacyLayerNames))
  )
    return false;
  if (
    !objects<Room>(
      value.rooms,
      (item) =>
        integerIn(item.x, 0, width - 1) &&
        integerIn(item.y, 0, height - 1) &&
        integerIn(item.width, 1, width - item.x) &&
        integerIn(item.height, 1, height - item.y) &&
        (item.outline === undefined || ring(item.outline)) &&
        (item.name === undefined ||
          (typeof item.name === 'string' &&
            item.name.length <= 100 &&
            item.name.trim().length > 0)),
    ) ||
    !objects<Wall>(
      value.walls,
      (item) =>
        onMap(item.start) &&
        onMap(item.end) &&
        (item.start.x !== item.end.x || item.start.y !== item.end.y) &&
        (item.type === undefined || member(item.type, wallTypes)) &&
        (item.moss === undefined || (item.type === 'city' && typeof item.moss === 'boolean')) &&
        (item.crenellated === undefined ||
          (item.type === 'city' && typeof item.crenellated === 'boolean')) &&
        (item.material === undefined ||
          (item.type === 'palisade'
            ? item.material === 'wood'
            : member(item.material, wallMaterials))) &&
        (item.thickness === undefined ||
          numberIn(item.thickness, ...wallThicknessLimits(item.type))),
    ) ||
    !objects<Prop>(
      value.props,
      (item) =>
        onMap(item) &&
        member(item.kind, propKinds) &&
        numberIn(item.rotation, 0, 360) &&
        (item.scale === undefined || numberIn(item.scale, minPropScale, maxPropScale)) &&
        (item.scaleX === undefined || numberIn(item.scaleX, minPropScale, maxPropScale)) &&
        (item.scaleY === undefined || numberIn(item.scaleY, minPropScale, maxPropScale)) &&
        (item.layer === undefined || member(item.layer, propLayers)) &&
        validPropFabric(item.kind, item) &&
        (item.lit === undefined || (isLight(item.kind) && typeof item.lit === 'boolean')) &&
        (item.lightIntensity === undefined ||
          (isLight(item.kind) && integerIn(item.lightIntensity, 0, 100))) &&
        (item.light === undefined || isLightSettings(item.light)) &&
        (item.shadowCaster === undefined || isShadowCaster(item.shadowCaster)) &&
        (isWallLight(item.kind) ||
        item.kind === 'curtains' ||
        item.kind === 'chimney' ||
        item.kind === 'river-wall-grate' ||
        isWallDecoration(item.kind) ||
        ((canHangWeapon(item.kind) || isFireplace(item.kind) || isOven(item.kind)) &&
          item.mount !== undefined)
          ? record(item.mount) &&
            typeof item.mount.wallId === 'string' &&
            numberIn(item.mount.position, 0, 1) &&
            (item.mount.side === 1 || item.mount.side === -1) &&
            (item.mount.pastEnd === undefined ||
              (item.kind === 'river-wall-grate' &&
                item.mount.pastEnd === true &&
                (item.mount.position === 0 || item.mount.position === 1))) &&
            (item.kind === 'curtains'
              ? typeof item.mount.windowId === 'string'
              : item.mount.windowId === undefined)
          : item.mount === undefined),
    )
  )
    return false;
  const walls = new Map(value.walls.map((wall) => [wall.id, wall]));
  for (const prop of value.props) {
    if (!prop.mount) continue;
    const wall = walls.get(prop.mount.wallId);
    if (!wall) return false;
    const pose = mountedPropPose(wall, prop.mount, prop, prop.kind);
    if (
      Math.hypot(prop.x - pose.x, prop.y - pose.y) > 0.000001 ||
      Math.abs(prop.rotation - pose.rotation) > 0.000001
    )
      return false;
  }
  if (
    value.floors !== undefined &&
    !objects<Floor>(
      value.floors,
      (item) =>
        member(item.material, floorMaterials) &&
        (item.moss === undefined || typeof item.moss === 'boolean') &&
        ring(item.outline) &&
        Array.isArray(item.holes) &&
        item.holes.every(ring),
    )
  )
    return false;
  const onWall = (item: Record<string, unknown>) =>
    typeof item.wallId === 'string' &&
    walls.has(item.wallId) &&
    isBuildingWall(walls.get(item.wallId)!) &&
    numberIn(item.position, 0, 1);
  if (
    value.windows !== undefined &&
    !objects<MapWindow>(
      value.windows,
      (item) =>
        onWall(item) &&
        (item.material === undefined || member(item.material, windowMaterials)) &&
        (item.shutter === undefined ||
          (item.material === 'wood' && member(item.shutter, shutterPositions))) &&
        (item.interiorSide === undefined ||
          (item.material === 'wood' && (item.interiorSide === 1 || item.interiorSide === -1))),
    )
  )
    return false;
  const windows = new Map(
    ((value.windows as MapWindow[] | undefined) ?? []).map((window) => [window.id, window]),
  );
  const occupiedWindows = new Set<string>();
  for (const prop of value.props) {
    if (prop.kind !== 'curtains' || !prop.mount) continue;
    const window = windows.get(prop.mount.windowId!);
    if (!window || window.wallId !== prop.mount.wallId || window.position !== prop.mount.position)
      return false;
    const slot = window.id + ':' + prop.mount.side;
    if (occupiedWindows.has(slot)) return false;
    occupiedWindows.add(slot);
  }
  return objects<Door>(
    value.doors,
    (item) =>
      onWall(item) &&
      (item.material === undefined || member(item.material, doorMaterials)) &&
      (item.double === undefined || typeof item.double === 'boolean') &&
      (item.rotation === undefined || doorRotations.some((rotation) => rotation === item.rotation)),
  );
}

export function decodeLocation(text: string): LocationDocument {
  if (text.length > 8_000_000) throw new Error('This project file is too large.');
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error('This project file contains invalid JSON.');
  }
  return decodeLocationValue(value);
}

export function decodeLocationValue(value: unknown): LocationDocument {
  if (!isLocation(value)) throw new Error('This file is not a valid version 1 location project.');
  const props = value.props.map((prop) =>
    isVase(prop.kind) && prop.rotation !== 0 ? { ...prop, rotation: 0 } : prop,
  );
  if (value.layers.length === legacyLayerNames.length) {
    const standardOrder = legacyLayerNames.every((layer, index) => value.layers[index] === layer);
    const layers: MapLayer[] = standardOrder
      ? [...layerNames]
      : value.layers.flatMap((layer) =>
          layer === 'props' ? ['ground-props', layer, 'overhead'] : [layer],
        );
    return { ...value, layers, props };
  }
  return { ...value, props };
}

export class SnapshotHistory<T extends object> {
  private readonly past: T[] = [];
  private readonly future: T[] = [];
  private beforeGesture?: T;

  constructor(public current: T) {}

  get canUndo(): boolean {
    return this.past.length > 0;
  }
  get canRedo(): boolean {
    return this.future.length > 0;
  }

  begin(): void {
    this.beforeGesture ??= this.current;
  }

  update(next: T): void {
    if (next === this.current) return;
    if (!this.beforeGesture) this.remember(this.current);
    this.current = next;
  }

  finish(): void {
    if (this.beforeGesture && this.beforeGesture !== this.current)
      this.remember(this.beforeGesture);
    this.beforeGesture = undefined;
  }

  cancel(): void {
    if (this.beforeGesture) this.current = this.beforeGesture;
    this.beforeGesture = undefined;
  }

  undo(): void {
    this.finish();
    const previous = this.past.pop();
    if (!previous) return;
    this.future.push(this.current);
    this.current = previous;
  }

  redo(): void {
    this.finish();
    const next = this.future.pop();
    if (!next) return;
    this.past.push(this.current);
    this.current = next;
  }

  private remember(doc: T): void {
    this.past.push(doc);
    if (this.past.length > 100) this.past.shift();
    this.future.length = 0;
  }
}

export class LocationHistory extends SnapshotHistory<LocationDocument> {}
