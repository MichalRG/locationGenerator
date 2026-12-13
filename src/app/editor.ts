import { WaterProfile, WaterSettings, waterSettings } from './location';
import { buildWaterGeometry } from './water-geometry';
import { buildRiverFlow } from './water-flow';
import { NgTemplateOutlet } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  OnDestroy,
  ViewChild,
  inject,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { paintPropPreview, terrainSwatches } from './art';
import {
  catalog,
  stoneGatehouseKinds,
  CatalogKind,
  creatureFamilies,
  creatureKinds,
  creatureSections,
  fieldKinds,
  householdKinds,
  isCatalogKind,
} from './catalog';
import { ElevationAction, elevationActions, ElevationStroke } from './elevation';
import { isFence, isReplacedFence } from './fences';
import { flagstonePreview } from './flagstone-art';
import { floorRegions, hitsFloor, sameFloor, wallInteriorSide } from './floors';
import { generateLocation, generateProject, Preset } from './generate';
import { castleSupportsUpperLevel } from './generate-castle';
import { farmHouseLimit } from './generate-farm';
import { defaultGenerationOptions, forestCottageLimit } from './generation-options';
import { IconComponent } from './icon';
import {
  bathKinds,
  bookshelfSpriteKinds,
  deskSpriteKinds,
  hasFixedOrientation,
  hideRugKinds,
  interiorFurnitureKinds,
  royalBedKinds,
  vaseKinds,
  wardrobeSpriteKinds,
  wovenRugKinds,
} from './interior-sprites';
import { paintItem } from './items-art';
import {
  anvilKinds,
  archeryTargetKinds,
  armourStandKinds,
  bridgeSpriteKinds,
  beerMugKinds,
  beerServingKinds,
  breadKinds,
  breadRollKinds,
  candleSconceKinds,
  chairSpriteKinds,
  chapelAltarKinds,
  cropSpriteKinds,
  fenceSpriteKinds,
  fishingGearKinds,
  isPrisonFixture,
  isWallDecoration,
  flourKinds,
  forestFloorFamilies,
  graveSpriteKinds,
  isWallTrophy,
  marketStallKinds,
  pavementGrateKinds,
  prisonFixtureKinds,
  seaAltarKinds,
  statueSpriteKinds,
  tentSpriteKinds,
  topDownFenceKinds,
  trainingDummyKinds,
  treeSpriteKinds,
  trophyKinds,
  wagonSpriteKinds,
  waterBucketKinds,
  weaponRackKinds,
  whetstoneKinds,
} from './imported-prop-catalog';
import { ambientDarkness, isFlameProp, lightSettings } from './lighting';
import {
  angleSnappedEnd,
  basketKinds,
  blankLocation,
  boatKinds,
  boundedInteger,
  boulderKinds,
  bridgeKinds,
  canHangWeapon,
  changePropKind,
  bushKinds,
  cartKinds,
  defaultBlanketColor,
  defaultCityWallThickness,
  defaultPalisadeThickness,
  defaultCushionColor,
  defaultWallThickness,
  DoorMaterial,
  DoorRotation,
  doorMaterials,
  doorOnWall,
  doorRotations,
  FabricKind,
  fireKinds,
  fireplaceKinds,
  FloorMaterial,
  FloorRegion,
  floorMaterials,
  furnitureKinds,
  isBoulder,
  isFloorMaterial,
  isFireplace,
  isOven,
  isWallLight,
  isWallMasonry,
  isPropColor,
  isPropLayer,
  isStoneTrack,
  isStair,
  weaponKinds,
  WeaponKind,
  LocationDocument,
  AnimationSettings,
  animationSettings,
  LightSettings,
  MapLayer,
  MapWindow,
  maxDimension,
  maxLightOffset,
  maxLightRadius,
  maxPropScale,
  minDimension,
  minPropScale,
  mountedPropPose,
  Point,
  propKinds,
  propFabricFields,
  propFabricKind,
  Prop,
  PropKind,
  PropLayer,
  propLayer,
  propLayers,
  propScaleAxes,
  rectangularPropSize,
  Room,
  Selection,
  ShutterPosition,
  shutterPositions,
  stairKinds,
  storageKey,
  StoneTrack,
  stoneTrackKinds,
  tableKinds,
  Terrain,
  terrains,
  textileColors,
  torchKinds,
  treeKinds,
  Wall,
  WallMaterial,
  WallType,
  WallOpening,
  wallAngle,
  wallLength,
  wallMaterials,
  wallPoint,
  wallThickness,
  wallThicknessLimits,
  wallTypes,
  WindowMaterial,
  windowMaterials,
  windowOnWall,
} from './location';
import {
  decodeProject,
  encodeProject,
  LevelDirection,
  LocationProject,
  locationProject,
  projectFileLimit,
  ProjectHistory,
  StairEndpoint,
  stairDestination,
  stairNavigationDestination,
} from './location-project';
import { stoneTrackPreview } from './stone-track-art';
import {
  canPlaceProp,
  curtainOnWindow,
  faceChestAwayFromWall,
  isStickyStorage,
  itemOnFurniture,
  joinedFencePosition,
  normalizePropRotation,
  resizedPropPlacement,
  rotatePropGroup,
  stickyStoragePlacement,
  stickyPropPosition,
  updateChestFacing,
  wallItemFits,
  wallPropOnWall,
} from './placement';
import { placePropCopies } from './prop-clipboard';
import { loadPropSprite } from './prop-sprites';
import {
  clampPropScale,
  ResizeHandle,
  resizeCursor,
  resizeHandleAt,
  resizeProp,
} from './prop-resize';
import {
  removeFeatures,
  sameSelection,
  selectionAt,
  selectionBox,
  selectionsInBox,
} from './selection';
import { MapSurface, Preview } from './surface';
import { ShadowStroke } from './shadow-brush';
import { paintFreehandTerrain } from './terrain-brush';
import { wallJoin } from './wall-geometry';
import { paintWaterStroke } from './water-art';

const primaryTools = [
  { id: 'select', label: 'Select', key: 'V' },
  { id: 'pan', label: 'Pan', key: 'H' },
  { id: 'terrain', label: 'Terrain brush', key: 'B' },
  { id: 'elevation', label: 'Elevation', key: 'E' },
  { id: 'shadow', label: 'Shadow brush', key: 'J' },
] as const;
const buildingTools = [
  { id: 'room', label: 'Draw room', key: 'M' },
  { id: 'wall', label: 'Draw wall', key: 'W' },
  { id: 'door', label: 'Place door', key: 'D' },
  { id: 'window', label: 'Place window', key: 'N' },
  { id: 'floor', label: 'Fill floor', key: 'F' },
] as const;
const propTool = { id: 'prop', label: 'Place prop', key: 'P' } as const;
const tools = [...primaryTools, ...buildingTools, propTool] as const;
const railTools = [
  ...primaryTools,
  { id: 'buildings', label: 'Buildings', key: '' },
  propTool,
] as const;
type Tool = (typeof tools)[number]['id'];
type BuildingTool = (typeof buildingTools)[number]['id'];
type RailTool = (typeof railTools)[number]['id'];

function isBuildingTool(tool: Tool): tool is BuildingTool {
  return buildingTools.some(({ id }) => id === tool);
}

type Gesture =
  | { kind: 'pan' | 'terrain'; last: Point }
  | { kind: 'elevation'; last: Point; stroke: ElevationStroke }
  | { kind: 'shadow'; last: Point; stroke: ShadowStroke }
  | { kind: 'room' | 'wall'; start: Point }
  | { kind: 'move'; selection: Selection; offset: Point }
  | { kind: 'marquee'; start: Point; additive: boolean; hit?: Selection }
  | { kind: 'move-props'; start: Point; anchor: Prop; props: Prop[] }
  | { kind: 'resize-prop'; start: Point; prop: Prop; handle: ResizeHandle };

const terrainNames: Record<Terrain, string> = {
  grass: 'Grass',
  scrub: 'Forest floor',
  snow: 'Snow',
  dirt: 'Dry dirt',
  'wet-dirt': 'Wet dirt',
  wood: 'Wood floor',
  stone: 'Light stone',
  'dark-stone': 'Dark stone',
  flagstone: 'Flagstone',
  cavern: 'Cavern stone',
  'stone-track': 'Stone track',
  'worn-stone-track': 'Worn stone track',
  sand: 'Sand',
  water: 'Water',
  void: 'Dark ground',
  bedrock: 'Bedrock',
};
const propNames: Record<Exclude<PropKind, CatalogKind>, string> = {
  oak: 'Oak tree',
  pine: 'Pine tree',
  'apple-tree': 'Apple tree',
  'pear-tree': 'Pear tree',
  'plum-tree': 'Plum tree',
  'wild-oak': 'Wild oak',
  'silver-birch': 'Silver birch',
  'leafy-bush': 'Leafy bush',
  'berry-bush': 'Berry bush',
  'twig-bush': 'Twig bush',
  rock: 'Boulder',
  'rock-granite': 'Granite boulder',
  'rock-mossy': 'Mossy boulder',
  'rock-slate': 'Slate boulder',
  crate: 'Crate',
  campfire: 'Campfire',
  'fire-pit': 'Fire pit',
  'floor-torch': 'Floor torch',
  'wall-torch': 'Wall torch',
  barrel: 'Barrel',
  'basket-open': 'Open basket',
  'basket-closed': 'Closed basket',
  'basket-vegetables': 'Basket of vegetables',
  'basket-fruit': 'Basket of fruit',
  'basket-tipped': 'Tipped basket',
  jug: 'Jug',
  chair: 'Chair',
  table: 'Rectangular table',
  'round-table': 'Round table',
  'bar-counter': 'Bar counter',
  bed: 'Bed',
  'double-bed': 'Double bed',
  stool: 'Stool',
  wardrobe: 'Wardrobe',
  chest: 'Chest',
  bench: 'Bench',
  bookshelf: 'Bookshelf',
  desk: 'Desk',
  fireplace: 'Fireplace',
  'masonry-fireplace': 'Stone fireplace hearth',
  'fireplace-with-tools': 'Fireplace with tools',
  handcart: 'Handcart',
  'farm-cart': 'Farm cart',
  'covered-wagon': 'Covered wagon',
  'merchant-wagon': 'Merchant wagon',
  'wooden-bridge': 'Solid wooden bridge',
  drawbridge: 'Castle drawbridge',
  'weathered-wooden-bridge': 'Weathered wooden bridge',
  'stone-bridge': 'Solid stone bridge',
  'crumbling-stone-bridge': 'Crumbling stone bridge',
  rowboat: 'Rowboat',
  sailboat: 'Sailboat',
  'wooden-stairs': 'Wooden stairs',
  'stone-stairs': 'Stone stairs',
  axe: 'Axe',
  sword: 'Sword',
  halberd: 'Halberd',
  shield: 'Shield',
  dagger: 'Dagger',
  mace: 'Mace',
  bow: 'Bow',
  spear: 'Spear',
  quiver: 'Quiver',
  'armour-stand': 'Armour stand',
};
function propName(kind: PropKind): string {
  return isCatalogKind(kind) ? catalog[kind][0] : propNames[kind];
}

const fenceFamily = {
  name: 'Fence',
  kinds: [
    ...topDownFenceKinds,
    'stone-fence',
    ...fenceSpriteKinds.filter((kind) => !isReplacedFence(kind)),
  ],
} as const;
const propFamilies: readonly { name: string; kinds: readonly PropKind[] }[] = [
  { name: 'Carpet & rug', kinds: ['carpet', ...wovenRugKinds] },
  { name: 'Hide rug', kinds: hideRugKinds },
  { name: 'Wardrobe', kinds: ['wardrobe', ...wardrobeSpriteKinds] },
  { name: 'Bookshelf', kinds: ['bookshelf', ...bookshelfSpriteKinds] },
  { name: 'Desk', kinds: ['desk', ...deskSpriteKinds] },
  { name: 'Royal bed', kinds: royalBedKinds },
  { name: 'Flower vase', kinds: vaseKinds },
  { name: 'Bathtub', kinds: ['wooden-bathtub', ...bathKinds] },
  { name: 'Tree', kinds: [...treeKinds, ...treeSpriteKinds] },
  { name: 'Bush', kinds: bushKinds },
  { name: 'Boulder', kinds: boulderKinds },
  { name: 'Fire', kinds: fireKinds },
  { name: 'Torch', kinds: torchKinds },
  { name: 'Stone gatehouse', kinds: stoneGatehouseKinds },
  { name: 'Candle sconce', kinds: candleSconceKinds },
  { name: 'Basket', kinds: basketKinds },
  { name: 'Cart', kinds: [...cartKinds, ...wagonSpriteKinds] },
  { name: 'Bridge', kinds: [...bridgeKinds, ...bridgeSpriteKinds] },
  { name: 'Pavement grate', kinds: pavementGrateKinds },
  { name: 'Boat', kinds: [...boatKinds, 'cargo-barge'] },
  { name: 'Fishing gear', kinds: fishingGearKinds },
  { name: 'Stairs', kinds: stairKinds },
  fenceFamily,
  { name: 'Tent', kinds: tentSpriteKinds },
  { name: 'Market stall', kinds: marketStallKinds },
  ...forestFloorFamilies,
  { name: 'Flag / Banner', kinds: ['red-banner', 'blue-banner', 'green-banner', 'gold-banner'] },
  { name: 'Flowers', kinds: ['wildflowers', 'poppies', 'lavender'] },
  { name: 'Field', kinds: [...fieldKinds, ...cropSpriteKinds] },
  { name: 'Scarecrow', kinds: ['scarecrow', 'straw-scarecrow'] },
  { name: 'Beehive', kinds: ['beehive', 'straw-apiary'] },
  { name: 'Grave', kinds: ['headstone', 'cross-grave', 'grave-slab', ...graveSpriteKinds] },
  {
    name: 'Statue',
    kinds: ['statue', ...statueSpriteKinds.filter((kind) => kind !== 'stone-fountain')],
  },
  { name: 'Fountain', kinds: ['stone-fountain', 'round-fountain', 'octagonal-fountain'] },
  { name: 'Wall trophy', kinds: trophyKinds },
  { name: 'Prison fixture', kinds: prisonFixtureKinds },
  { name: 'Bed', kinds: ['bed', 'double-bed'] },
  { name: 'Table', kinds: tableKinds },
  { name: 'Beer mug', kinds: beerMugKinds },
  { name: 'Bread', kinds: [...breadKinds, 'bread-loaf'] },
  { name: 'Bread rolls', kinds: breadRollKinds },
  { name: 'Flour sacks', kinds: [...flourKinds, 'flour-sack'] },
  { name: 'Chair', kinds: ['chair', 'stool', ...chairSpriteKinds] },
  { name: 'Treasure', kinds: ['treasure-hoard', 'treasure-pile'] },
  { name: 'Hanging herbs', kinds: ['hanging-herbs', 'herb-drying-rack'] },
  { name: 'Religious symbol', kinds: ['religious-symbol', 'sun-emblem', 'moon-emblem'] },
  { name: 'Altar', kinds: [...chapelAltarKinds, 'sacrificial-altar'] },
  { name: 'Sea altar', kinds: seaAltarKinds },
  { name: 'Haystack', kinds: ['haystack', 'staked-haystack', 'loose-hay'] },
  {
    name: 'Flower bed',
    kinds: ['flower-bed', 'stone-bordered-flower-bed', 'round-flower-planter'],
  },
  { name: 'Fireplace', kinds: fireplaceKinds },
  { name: 'Stone oven', kinds: ['stone-oven', 'bread-oven'] },
  { name: 'Anvil', kinds: anvilKinds },
  { name: 'Whetstone', kinds: whetstoneKinds },
  { name: 'Water bucket', kinds: ['water-bucket', ...waterBucketKinds] },
  { name: 'Weapon rack', kinds: weaponRackKinds },
  { name: 'Training dummy', kinds: trainingDummyKinds },
  { name: 'Archery target', kinds: archeryTargetKinds },
  { name: 'Armour stand', kinds: [...armourStandKinds, 'armour-stand'] },
  ...creatureFamilies,
];

function propFamily(kind: PropKind) {
  return isReplacedFence(kind)
    ? fenceFamily
    : propFamilies.find(({ kinds }) => kinds.includes(kind));
}

interface PropSection {
  name: string;
  kinds: readonly PropKind[];
}

const furnishings: readonly PropKind[] = [
  ...furnitureKinds,
  ...interiorFurnitureKinds,
  ...wovenRugKinds,
  ...hideRugKinds,
  ...royalBedKinds,
  ...vaseKinds,
  'wooden-bathtub',
  ...bathKinds,
  ...chairSpriteKinds,
  'chimney',
  'cupboard',
  'cradle',
  'carpet',
  'curtains',
  'ceiling-lamp',
  'ceiling-chandelier',
  'stone-pillar',
  'holy-water-basin',
  'offering-box',
  'square-lantern',
  'wall-lantern',
  ...candleSconceKinds,
  ...prisonFixtureKinds,
  ...chapelAltarKinds,
  'sacrificial-altar',
  ...seaAltarKinds,
  'magical-crystal',
  ...trophyKinds,
];
const kitchen: readonly PropKind[] = [
  'jug',
  'plate',
  'cutlery',
  'cooking-pot',
  'stone-oven',
  'bread-oven',
  'water-bucket',
  ...waterBucketKinds,
  'hanging-herbs',
  'herb-drying-rack',
  'flour-sack',
  ...flourKinds,
  'bread-loaf',
  ...breadKinds,
  ...breadRollKinds,
  'cheese-wheel',
  'wine-bottle',
  ...beerServingKinds,
  'tapped-ale-barrel',
  'candle',
  'brazier',
];
const weapons: readonly PropKind[] = [...weaponKinds, ...weaponRackKinds, ...armourStandKinds];
const itemSections = [
  { name: 'Furnishings', kinds: furnishings },
  { name: 'Kitchen', kinds: kitchen },
  {
    name: 'Supplies',
    kinds: householdKinds.filter(
      (kind) => !furnishings.includes(kind) && !kitchen.includes(kind) && !weapons.includes(kind),
    ),
  },
] as const;
const itemLibrary = itemSections.flatMap(({ kinds }) => [...kinds]);
const creatures: readonly PropKind[] = creatureKinds;
const propGroups = [
  {
    id: 'scenery',
    label: 'Scenery',
    kinds: propKinds.filter(
      (kind) => !itemLibrary.includes(kind) && !creatures.includes(kind) && !weapons.includes(kind),
    ),
  },
  { id: 'items', label: 'Items', kinds: itemLibrary },
  { id: 'weapons', label: 'Weapons', kinds: weapons },
  { id: 'creatures', label: 'Creatures', kinds: creatures },
] as const;
type PropGroup = (typeof propGroups)[number]['id'];
const defaultFabricColors: Record<FabricKind, string> = {
  chair: defaultCushionColor,
  bed: defaultBlanketColor,
  ...textileColors,
};
const lightNumbers = {
  radius: { label: 'Light radius (px)', min: 1, max: maxLightRadius, step: 1 },
  intensity: { label: 'Light intensity (%)', min: 0, max: 100, step: 1 },
  falloff: { label: 'Falloff', min: 0.5, max: 6, step: 0.1 },
  offsetX: { label: 'Light offset X (px)', min: -maxLightOffset, max: maxLightOffset, step: 1 },
  offsetY: { label: 'Light offset Y (px)', min: -maxLightOffset, max: maxLightOffset, step: 1 },
  amplitude: { label: 'Flicker amplitude (%)', min: 0, max: 35, step: 1 },
  speed: { label: 'Flicker speed (Hz)', min: 0.1, max: 12, step: 0.1 },
} as const;
type LightNumber = keyof typeof lightNumbers;
const layerLabels: Record<MapLayer, string> = {
  terrain: 'Terrain',
  rooms: 'Rooms',
  'ground-props': 'Ground props',
  walls: 'Walls',
  doors: 'Doors & windows',
  props: 'Props',
  overhead: 'Overhead props',
};
const toolHelp: Record<Tool, string> = {
  select:
    'Drag a box to select. Ctrl/⌘-click to toggle a feature. Drag a selected prop’s edge or corner to resize it.',
  pan: 'Drag or scroll to pan. Pinch to zoom.',
  terrain: 'Drag across the map to paint terrain.',
  elevation: 'Drag to sculpt hills. Brush over an area again to build more height.',
  shadow: 'Paint soft shadows on floors and terrain.',
  floor: 'Choose a material and click inside a closed outline of walls.',
  room: 'Drag from one corner to another to draw a room.',
  wall: 'Drag to draw at any angle and length. Hold Shift for 45° steps or Ctrl/⌘ to skip wall joins.',
  door: 'Click a wall to place a door. Press R to rotate.',
  window: 'Click a clear spot on a wall to place a window.',
  prop: 'Click to place a prop. Press R to rotate.',
};

const generationPresets = [
  { id: 'forest', icon: 'tree', name: 'Forest clearing', detail: 'Woodland and a winding trail' },
  { id: 'farm', icon: 'buildings', name: 'Farm', detail: 'Cottages, crops, and livestock' },
  { id: 'dungeon', icon: 'shield', name: 'Dungeon', detail: 'Connected rooms and corridors' },
  { id: 'cave', icon: 'elevation', name: 'Cave', detail: 'Natural chambers and rocky tunnels' },
  { id: 'city', icon: 'wall', name: 'City', detail: 'Streets, buildings, and a square' },
  { id: 'castle', icon: 'wall', name: 'Castle', detail: 'Audience hall, wings, and battlements' },
] as const;

@Component({
  selector: 'app-root',
  imports: [FormsModule, IconComponent, NgTemplateOutlet],
  templateUrl: './editor.html',
})
export class EditorComponent implements AfterViewInit, OnDestroy {
  @ViewChild('canvasHost', { static: true }) private host!: ElementRef<HTMLDivElement>;
  @ViewChild('mapDialog', { static: true }) private mapDialog!: ElementRef<HTMLDialogElement>;
  @ViewChild('exportDialog', { static: true }) private exportDialog!: ElementRef<HTMLDialogElement>;
  @ViewChild('levelMenu', { static: true }) private levelMenu?: ElementRef<HTMLDetailsElement>;

  private readonly changes = inject(ChangeDetectorRef);
  private surface?: MapSurface;
  private observer?: ResizeObserver;
  private gesture?: Gesture;
  private pointerId?: number;
  private preview: Preview = {};
  private messageTimer?: ReturnType<typeof setTimeout>;
  private moved = false;
  private downScreen?: Point;
  private previewPoint?: Point;
  private copiedProps: Prop[] = [];
  private shift = false;
  private rightShift = false;
  private snapOverride = false;
  private pinchScale?: number;
  private floorWalls?: Wall[];
  private enclosedRegions: FloorRegion[] = [];

  readonly railTools = railTools;
  readonly buildingTools = buildingTools;
  readonly terrains = terrains.filter((terrain) => terrain !== 'worn-stone-track');
  readonly stoneTrackKinds = stoneTrackKinds;
  readonly stoneTrackLabels: Record<StoneTrack, string> = {
    'stone-track': 'Well kept',
    'worn-stone-track': 'Worn',
  };
  readonly stoneTrackSwatches: Partial<Record<StoneTrack, string>> = {};
  private stoneTrack: StoneTrack = 'stone-track';
  readonly elevationActions = elevationActions;
  readonly floorMaterials = floorMaterials;
  readonly propGroups = propGroups;
  readonly windowMaterials = windowMaterials;
  readonly doorMaterials = doorMaterials;
  readonly doorMaterialNames: Record<DoorMaterial, string> = {
    wood: 'Wooden',
    iron: 'Iron',
    'iron-bars': 'Iron bars',
  };
  readonly shutterPositions = shutterPositions;
  readonly windowMaterialNames: Record<WindowMaterial, string> = { glass: 'Glass', wood: 'Wooden' };
  readonly shutterPositionNames: Record<ShutterPosition, string> = {
    closed: 'Closed',
    inward: 'Inward',
    outward: 'Outward',
  };
  readonly variantNames: Partial<Record<PropKind, string>> = {
    'stone-gatehouse': 'Barred with towers',
    'open-stone-gatehouse': 'Open with towers',
    'barred-stone-gate': 'Barred without towers',
    'open-stone-gate': 'Open without towers',
    rock: 'Classic',
    'rock-granite': 'Granite',
    'rock-mossy': 'Mossy',
    'rock-slate': 'Slate',
    'leafy-bush': 'Leafy',
    'berry-bush': 'Berries',
    'twig-bush': 'Bare twigs',
    'wooden-bridge': 'Solid wood',
    'weathered-wooden-bridge': 'Weathered wood',
    'stone-bridge': 'Solid stone',
    'crumbling-stone-bridge': 'Crumbling stone',
    'basket-open': 'Open',
    'basket-closed': 'Closed',
    'basket-vegetables': 'Vegetables',
    'basket-fruit': 'Fruit',
    'basket-tipped': 'Tipped over',
    'wooden-stairs': 'Wooden',
    'stone-stairs': 'Stone',
    bed: 'Single bed',
    'religious-symbol': 'Carved cross',
    haystack: 'Classic haystack',
    'flower-bed': 'Classic flower bed',
    fireplace: 'Classic fireplace',
    'stone-oven': 'Classic stone oven',
    horse: 'Bay horse',
    sheep: 'White sheep',
    pig: 'Pink pig',
    chicken: 'Brown chicken',
    dog: 'Brown dog',
    villager: 'Farmer with straw hat and pitchfork',
    merchant: 'Red merchant with ledger',
    guard: 'Red knight in steel armour',
    traveller: 'Green hooded traveller with backpack and staff',
  };
  private readonly searchableProps = propKinds
    .filter((kind) => !isReplacedFence(kind))
    .map((kind) => ({
      kind,
      text: [
        propName(kind),
        this.variantNames[kind],
        propFamily(kind)?.name,
        kind,
        kind.startsWith('treasure-') ? 'treasury' : '',
      ]
        .join(' ')
        .toLowerCase(),
    }));
  propSearch = '';
  propSearchMatches: PropKind[] | undefined;
  readonly wallTypes = wallTypes;
  readonly wallTypeNames: Record<WallType, string> = {
    building: 'Building wall',
    city: 'City wall',
    palisade: 'Palisade',
  };
  readonly wallMaterials = wallMaterials;
  readonly wallMaterialNames = {
    stone: 'Stone',
    wood: 'Wood',
    brick: 'Brick',
    rock: 'Rock',
    'rock-face': 'Rock face',
  };
  readonly minPropSizePercent = minPropScale * 100;
  readonly propSizeAxes = ['x', 'y'] as const;
  readonly maxPropSizePercent = maxPropScale * 100;
  readonly terrainNames = terrainNames;
  readonly propName = propName;
  readonly swatches = terrainSwatches;
  flagstoneSwatch = '';
  readonly layerLabels = layerLabels;
  readonly propLayers = propLayers;
  readonly min = minDimension;
  readonly max = maxDimension;
  private readonly propPreviews: Partial<Record<PropKind, string>> = {};
  private readonly wallItemPreviews: Partial<Record<WeaponKind, string>> = {};
  private readonly destroyRef = inject(DestroyRef);
  private previewCanvas?: HTMLCanvasElement;
  private readonly lastPropByGroup: Record<PropGroup, PropKind> = {
    scenery: 'oak',
    items: 'bed',
    weapons: 'axe',
    creatures: 'horse',
  };
  private readonly lastPropByFamily = new Map<string, PropKind>();
  private draftWallMaterial: WallMaterial = 'stone';
  private draftWallType: WallType = 'building';
  private draftCityMoss = false;
  private draftCrenellated = false;
  private draftItemMounted = false;
  private draftPropLayer?: PropLayer;
  private readonly draftWallThickness: Record<WallType, number> = {
    building: defaultWallThickness,
    city: defaultCityWallThickness,
    palisade: defaultPalisadeThickness,
  };
  private draftWindowMaterial: WindowMaterial = 'glass';
  private draftShutterPosition: ShutterPosition = 'closed';
  private draftDoorMaterial: DoorMaterial = 'wood';
  private lastBuildingTool: BuildingTool = 'wall';

  saved = true;
  history = new ProjectHistory(this.load());
  tool: Tool = 'terrain';
  terrain: Terrain = 'grass';
  elevationAction: ElevationAction = 'Raise';
  elevationSize = 5;
  shadowSize = 4;
  shadowStrength = 45;
  eraseShadow = false;
  floorMaterial: FloorMaterial = 'wood';
  private floorMoss = false;
  private terrainMoss = false;
  prop: PropKind = 'oak';
  propRotation = 0;
  propScale = 1;
  private readonly draftFabric = { ...defaultFabricColors };
  private draftLit = true;
  private draftLight?: LightSettings;
  randomPropRotation = false;
  doubleDoor = false;
  doorRotation: DoorRotation = 0;
  brush = 1;
  terrainBrushShape: 'square' | 'freehand' = 'square';
  freehandDiameter = 1;
  snapping = true;
  stickyProps = false;
  grid = true;
  space = false;
  showLayers = false;
  showAnimationPanel = false;
  selections: Selection[] = [];
  selectionLayer: MapLayer | 'all' = 'all';
  pointer?: Point;
  message = '';
  dialogMode: 'blank' | 'generate' | 'level' = 'generate';
  levelSource: 'copy' | 'cave' | 'dungeon' = 'copy';
  levelDirection: LevelDirection = 'above';
  levelExit = false;
  levelConnectionError = false;
  preset: Preset = 'forest';
  readonly generationPresets = generationPresets;
  readonly generation = defaultGenerationOptions();
  readonly cottageCountLabels = [
    'None',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
  ] as const;
  nextWidth = 34;
  nextHeight = 24;
  seed = 'mosswood';
  levelSeed = '';
  exporting = false;

  get doc(): LocationDocument {
    return this.history.current;
  }
  get levels() {
    return this.history.project.levels;
  }
  get activeLevel() {
    return this.history.activeLevel;
  }
  private get lowerLevel(): LocationDocument | undefined {
    const levels = this.levels;
    const index = levels.indexOf(this.activeLevel);
    return levels[index - 1]?.map;
  }
  get canGenerateUpperLevel(): boolean {
    const width = boundedInteger(this.nextWidth, this.min, this.max, 34);
    const height = boundedInteger(this.nextHeight, this.min, this.max, 24);
    return castleSupportsUpperLevel(width, height, this.generation.castle.moat);
  }
  get dialogPreset(): Preset | undefined {
    if (this.dialogMode === 'generate') return this.preset;
    if (this.dialogMode === 'level' && this.levelSource !== 'copy') return this.levelSource;
    return undefined;
  }
  get dialogSeed(): string {
    return this.dialogMode === 'level' ? this.levelSeed : this.seed;
  }
  set dialogSeed(value: string) {
    if (this.dialogMode === 'level') this.levelSeed = value;
    else this.seed = value;
  }
  get cottageLimit(): number {
    return forestCottageLimit(
      boundedInteger(this.nextWidth, this.min, this.max, 34),
      boundedInteger(this.nextHeight, this.min, this.max, 24),
    );
  }
  get farmHouseLimit(): number {
    return farmHouseLimit(
      boundedInteger(this.nextWidth, this.min, this.max, 34),
      boundedInteger(this.nextHeight, this.min, this.max, 24),
      this.seed.trim(),
      this.generation.farm,
    );
  }
  get selection(): Selection | undefined {
    return this.selections.length === 1 ? this.selections[0] : undefined;
  }
  get nightMode(): boolean {
    return this.doc.timeOfDay === 'night';
  }
  get zoom(): number {
    return Math.round((this.surface?.zoom ?? 1) * 100);
  }
  get wallMeasurement(): string | undefined {
    const wall = this.preview.wall;
    if (!wall) return undefined;
    const degrees = (Math.round((wallAngle(wall) * 180) / Math.PI) + 360) % 360;
    const pixels = Math.round(wallLength(wall) * this.doc.cellSize * 10) / 10;
    return `${degrees}° · ${pixels} px`;
  }
  get toolLabel(): string {
    if (this.activeRailTool === 'buildings') return 'Buildings';
    return tools.find((tool) => tool.id === this.tool)!.label;
  }
  get activeRailTool(): RailTool {
    return isBuildingTool(this.tool) ? 'buildings' : this.tool;
  }
  get help(): string {
    if (this.tool === 'prop' && isFence(this.prop))
      return 'Place near a fence or gate end to join the posts. Press R to rotate.';
    if (this.tool === 'prop' && this.prop === 'ceiling-lamp')
      return 'Click to hang the lamp above the map. Adjust it in Light settings.';
    if (this.tool === 'prop' && this.prop === 'chest')
      return 'Chests snap into place with their keyholes facing away from the nearest wall.';
    if (this.tool === 'prop' && this.prop === 'wardrobe')
      return 'Move near a wall or another prop to snap the wardrobe into place.';
    if (this.tool === 'prop' && isOven(this.prop))
      return 'Click near a clear wall to set the oven flush against it.';
    if (this.tool === 'prop' && this.prop === 'river-wall-grate')
      return 'Click near a wall face or in line with its end to attach the grate.';
    if (this.tool === 'prop' && isWallLight(this.prop))
      return 'Click near either side of a wall to mount the light.';
    if (this.tool === 'prop' && isWallTrophy(this.prop))
      return 'Click near a wall to hang the trophy.';
    if (this.tool === 'prop' && isPrisonFixture(this.prop))
      return 'Click near a wall to mount the prison fixture.';
    if (this.tool === 'prop' && this.prop === 'curtains')
      return 'Click near a window to hang curtains.';
    if (this.tool === 'prop' && this.prop === 'chimney')
      return 'Click the outside of a wall. The chimney lines up with a fireplace on the other side.';
    if (this.tool === 'prop' && isFireplace(this.prop))
      return 'Click near a wall to set the hearth against it, or click anywhere to place it.';
    if (this.tool === 'prop' && canHangWeapon(this.prop))
      return this.draftItemMounted
        ? 'Click near a wall to hang the item.'
        : 'Place on a table or the ground. Press R to rotate.';
    if (this.tool === 'terrain' && this.terrain === 'water')
      return 'Drag to paint a river, or dab to paint a pond.';
    if (this.tool === 'window' && this.windowMaterial === 'wood')
      return 'Click a wall to place the window. Press R to cycle the shutter.';
    return toolHelp[this.tool];
  }
  get panning(): boolean {
    return this.gesture?.kind === 'pan';
  }
  private get propSnapping(): boolean {
    return this.snapping !== this.snapOverride;
  }
  get chosenProp() {
    return this.selection?.kind === 'props'
      ? this.doc.props.find((prop) => prop.id === this.selection?.id)
      : undefined;
  }
  get chosenStair(): StairEndpoint | undefined {
    const prop = this.chosenProp;
    if (prop && isStair(prop.kind)) return { levelId: this.activeLevel.id, propId: prop.id };
    return undefined;
  }
  get linkedStair(): StairEndpoint | undefined {
    const source = this.chosenStair;
    return source && stairNavigationDestination(this.history.project, source);
  }
  get stairTargets() {
    const project = this.history.project;
    return project.levels
      .filter(({ id }) => id !== this.activeLevel.id)
      .flatMap((level) =>
        level.map.props.flatMap((prop) => {
          if (!isStair(prop.kind)) return [];
          const target = { levelId: level.id, propId: prop.id };
          if (stairDestination(project, target)) return [];
          const material = prop.kind === 'stone-stairs' ? 'Stone stairs' : 'Wooden stairs';
          const x = Math.floor(prop.x) + 1;
          const y = Math.floor(prop.y) + 1;
          const key = JSON.stringify([target.levelId, target.propId]);
          return [{ key, target, label: `${level.name} · ${material} · Column ${x}, row ${y}` }];
        }),
      );
  }
  get propResizeCursor(): string | null {
    if (this.gesture?.kind === 'resize-prop')
      return resizeCursor(this.gesture.prop, this.gesture.handle);
    if (
      this.tool !== 'select' ||
      this.gesture ||
      this.space ||
      this.snapOverride ||
      !this.surface ||
      !this.previewPoint
    )
      return null;
    const prop = this.chosenProp;
    const handle = prop && resizeHandleAt(prop, this.previewPoint, this.surface.scale);
    return prop && handle ? resizeCursor(prop, handle) : null;
  }
  get onlyPropsSelected(): boolean {
    return this.selections.length > 0 && this.selections.every(({ kind }) => kind === 'props');
  }
  get canCopyProps(): boolean {
    return this.selections.some(({ kind }) => kind === 'props');
  }
  get canPasteProps(): boolean {
    return this.copiedProps.length > 0;
  }
  get currentPropLayer(): PropLayer | '' {
    if (this.tool === 'prop') return this.draftPropLayer ?? propLayer({ kind: this.prop });
    const ids = new Set(this.selections.map(({ id }) => id));
    const layers = new Set(this.doc.props.filter(({ id }) => ids.has(id)).map(propLayer));
    return layers.size === 1 ? [...layers][0] : '';
  }
  setPropLayer(layer: string): void {
    if (!isPropLayer(layer) || layer === this.currentPropLayer) return;
    if (this.tool === 'prop') {
      this.draftPropLayer = layer;
      this.refreshPreview();
    } else if (this.onlyPropsSelected) {
      const ids = new Set(this.selections.map(({ id }) => id));
      this.update({
        ...this.doc,
        props: this.doc.props.map((prop) => (ids.has(prop.id) ? { ...prop, layer } : prop)),
      });
    }
  }
  get propAngle(): number {
    return this.chosenProp?.rotation ?? this.propRotation;
  }
  get propSizePercent(): number {
    const scale = this.chosenProp ? (this.chosenProp.scale ?? 1) : this.propScale;
    return Math.round(scale * 10000) / 100;
  }
  propAxisPercent(axis: 'x' | 'y'): number {
    const prop = this.chosenProp;
    return Math.round((prop ? propScaleAxes(prop)[axis] : 1) * 100);
  }
  get editingPropKind(): PropKind {
    return this.chosenProp?.kind ?? this.prop;
  }
  get editingItem(): WeaponKind | undefined {
    const kind = this.editingPropKind;
    return canHangWeapon(kind) ? kind : undefined;
  }
  get propMountsToWall(): boolean {
    if (this.chosenProp) return !!this.chosenProp.mount || isOven(this.chosenProp.kind);
    return (
      this.tool === 'prop' &&
      (isWallLight(this.prop) ||
        isWallDecoration(this.prop) ||
        isOven(this.prop) ||
        this.prop === 'river-wall-grate' ||
        this.prop === 'chimney' ||
        this.prop === 'curtains' ||
        (canHangWeapon(this.prop) && this.draftItemMounted))
    );
  }
  get canRotateProp(): boolean {
    return (
      !hasFixedOrientation(this.editingPropKind) &&
      !this.propMountsToWall &&
      (this.editingPropKind !== 'chest' || !this.doc.walls.length)
    );
  }
  get requiresStickyProps(): boolean {
    const kind = this.chosenProp?.kind ?? (this.tool === 'prop' ? this.prop : undefined);
    return isStickyStorage(kind) || isOven(kind);
  }
  get fabricKind(): FabricKind | undefined {
    return propFabricKind(this.editingPropKind);
  }
  get fabricColor(): string {
    const kind = this.fabricKind;
    if (!kind) return '';
    const prop = this.chosenProp;
    if (!prop) return this.draftFabric[kind];
    return prop[propFabricFields[kind]] ?? defaultFabricColors[kind];
  }
  readonly fabricLabels: Record<FabricKind, string> = {
    chair: 'Cushion color',
    bed: 'Blanket color',
    carpet: 'Carpet color',
    curtains: 'Curtain color',
  };
  get editingFlame(): boolean {
    return isFlameProp(this.editingPropKind);
  }
  get flameLit(): boolean {
    return this.chosenProp ? this.chosenProp.lit !== false : this.draftLit;
  }
  get propLight(): LightSettings {
    return lightSettings(this.chosenProp ?? { kind: this.prop, light: this.draftLight });
  }
  get ambientPercent(): number {
    return Math.round(ambientDarkness(this.doc) * 100);
  }
  setAmbientPercent(value: number): void {
    if (!Number.isFinite(value)) return;
    const percent = boundedInteger(value, 0, 100, this.ambientPercent);
    if (percent === this.ambientPercent) return;
    const mode = this.doc.timeOfDay ?? 'day';
    this.update({
      ...this.doc,
      ambientDarkness: { ...this.doc.ambientDarkness, [mode]: percent / 100 },
    });
  }
  get propVariants(): readonly PropKind[] | undefined {
    return propFamily(this.editingPropKind)?.kinds;
  }
  get propVariantLabel(): string {
    const family = propFamily(this.editingPropKind);
    return family ? family.name + ' type' : '';
  }
  get propGroup() {
    return propGroups.find((group) => group.kinds.includes(this.prop))!;
  }
  get propSections(): readonly PropSection[] {
    if (this.propGroup.id === 'creatures') return creatureSections;
    return this.propGroup.id === 'items' ? itemSections : [];
  }
  get propSection(): PropSection | undefined {
    return this.propSections.find(({ kinds }) => kinds.includes(this.prop));
  }
  get libraryKinds(): PropKind[] {
    if (this.propSearchMatches) return this.propSearchMatches;
    return (this.propSection?.kinds ?? this.propGroup.kinds).filter((kind) => {
      const family = propFamily(kind);
      return !family || family.kinds[0] === kind;
    });
  }
  setPropSearch(query: string): void {
    this.propSearch = query;
    const terms = query.toLowerCase().match(/[\p{L}\p{N}]+/gu);
    this.propSearchMatches = terms
      ? this.searchableProps
          .filter(({ text }) => terms.every((term) => text.includes(term)))
          .map(({ kind }) => kind)
      : undefined;
  }
  choosePropSection(section: PropSection): void {
    if (section !== this.propSection) this.chooseLibraryProp(section.kinds[0]);
  }
  get hoveredElevation(): number | undefined {
    const tile = this.pointer;
    return tile ? (this.doc.elevation?.[tile.y * this.doc.width + tile.x] ?? 0) : undefined;
  }
  get chosenDoor() {
    return this.selection?.kind === 'doors'
      ? this.doc.doors.find((door) => door.id === this.selection?.id)
      : undefined;
  }
  get doorMaterial(): DoorMaterial {
    return this.chosenDoor ? (this.chosenDoor.material ?? 'wood') : this.draftDoorMaterial;
  }
  get chosenWindow() {
    return this.selection?.kind === 'windows'
      ? this.doc.windows?.find((window) => window.id === this.selection?.id)
      : undefined;
  }
  get windowMaterial(): WindowMaterial {
    return this.chosenWindow ? (this.chosenWindow.material ?? 'glass') : this.draftWindowMaterial;
  }
  get shutterPosition(): ShutterPosition {
    return this.chosenWindow ? (this.chosenWindow.shutter ?? 'closed') : this.draftShutterPosition;
  }
  get chosenWall() {
    return this.selection?.kind === 'walls'
      ? this.doc.walls.find((wall) => wall.id === this.selection?.id)
      : undefined;
  }
  get chosenFloor() {
    return this.selection?.kind === 'floors'
      ? this.doc.floors?.find((floor) => floor.id === this.selection?.id)
      : undefined;
  }
  get canPaintMoss(): boolean {
    return isFloorMaterial(this.terrain);
  }
  isTerrainSelected(terrain: Terrain): boolean {
    return terrain === 'stone-track' ? isStoneTrack(this.terrain) : terrain === this.terrain;
  }
  chooseTerrain(terrain: Terrain): void {
    this.terrain = terrain === 'stone-track' ? this.stoneTrack : terrain;
  }
  chooseStoneTrack(kind: StoneTrack): void {
    this.stoneTrack = kind;
    this.terrain = kind;
  }
  terrainSwatch(terrain: Terrain): string | null {
    if (terrain === 'flagstone') return this.flagstoneSwatch;
    if (terrain === 'stone-track') return this.stoneTrackSwatches[this.stoneTrack] ?? null;
    return null;
  }
  get selectedCityWalls(): Wall[] {
    if (
      this.tool !== 'select' ||
      !this.selections.length ||
      this.selections.some(({ kind }) => kind !== 'walls')
    )
      return [];
    const ids = new Set(this.selections.map(({ id }) => id));
    const walls = this.doc.walls.filter(({ id, type }) => type === 'city' && ids.has(id));
    return walls.length === ids.size ? walls : [];
  }
  get mossMixed(): boolean {
    const walls = this.selectedCityWalls;
    return walls.some(({ moss }) => moss === true) && walls.some(({ moss }) => !moss);
  }
  get mossEnabled(): boolean {
    if (this.tool === 'terrain') return this.terrainMoss;
    if (this.tool === 'floor') return this.floorMoss;
    if (this.tool === 'wall') return this.draftCityMoss;
    const walls = this.selectedCityWalls;
    if (walls.length) return walls.every(({ moss }) => moss === true);
    return this.chosenFloor?.moss === true;
  }
  setMoss(enabled: boolean): void {
    if (this.tool === 'terrain') this.terrainMoss = enabled;
    else if (this.tool === 'floor') this.floorMoss = enabled;
    else if (this.tool === 'wall') {
      this.draftCityMoss = enabled;
      this.refreshPreview();
    } else {
      const walls = this.selectedCityWalls;
      if (walls.length) {
        const ids = new Set(
          walls.filter(({ moss }) => (moss === true) !== enabled).map(({ id }) => id),
        );
        if (ids.size)
          this.update({
            ...this.doc,
            walls: this.doc.walls.map((wall) =>
              ids.has(wall.id) ? { ...wall, moss: enabled || undefined } : wall,
            ),
          });
        return;
      }
      const floor = this.chosenFloor;
      if (floor && this.mossEnabled !== enabled) {
        this.update({
          ...this.doc,
          floors: this.doc.floors?.map((item) =>
            item === floor ? { ...item, moss: enabled || undefined } : item,
          ),
        });
      }
    }
  }
  get wallMaterial(): WallMaterial {
    if (this.wallType === 'palisade') return 'wood';
    return this.chosenWall ? (this.chosenWall.material ?? 'stone') : this.draftWallMaterial;
  }
  get wallType(): WallType {
    return this.chosenWall ? (this.chosenWall.type ?? 'building') : this.draftWallType;
  }
  get wallCrenellated(): boolean {
    return this.chosenWall ? this.chosenWall.crenellated === true : this.draftCrenellated;
  }
  get wallWidthInTiles(): boolean {
    return this.wallType !== 'building';
  }
  get minWallWidth(): number {
    const [min] = wallThicknessLimits(this.wallType);
    return this.wallWidthInTiles ? min : min * 100;
  }
  get maxWallWidth(): number {
    const [, max] = wallThicknessLimits(this.wallType);
    return this.wallWidthInTiles ? max : max * 100;
  }
  get wallWidth(): number {
    const width = this.chosenWall
      ? wallThickness(this.chosenWall)
      : this.draftWallThickness[this.wallType];
    return this.wallWidthInTiles ? width : Math.round(width * 100);
  }
  get selectedLabel(): string {
    if (this.selections.length > 1) return this.selections.length + ' features selected';
    if (this.chosenProp) return propName(this.chosenProp.kind);
    if (this.selection?.kind === 'doors') return 'Door';
    if (this.selection?.kind === 'windows') return 'Window';
    if (this.chosenWall)
      return this.wallType === 'building' ? 'Wall' : this.wallTypeNames[this.wallType];
    if (this.selection?.kind === 'rooms')
      return this.doc.rooms.find(({ id }) => id === this.selection?.id)?.name ?? 'Room';
    if (this.selection?.kind === 'floors') return 'Floor';
    return '';
  }

  ngAfterViewInit(): void {
    this.surface = new MapSurface(this.host.nativeElement, this.doc, this.lowerLevel);
    this.observer = new ResizeObserver(([entry]) => {
      this.surface?.resize(entry.contentRect.width, entry.contentRect.height);
      this.changes.markForCheck();
    });
    this.observer.observe(this.host.nativeElement);
    this.flagstoneSwatch = 'url("' + flagstonePreview() + '")';
    for (const kind of stoneTrackKinds)
      this.stoneTrackSwatches[kind] = 'url("' + stoneTrackPreview(kind) + '")';
    this.changes.markForCheck();
  }

  propPreview(kind: PropKind, mounted = false): string | undefined {
    if (mounted && canHangWeapon(kind)) {
      return (this.wallItemPreviews[kind] ??= this.renderPropPreview(kind, true));
    }
    if (this.propPreviews[kind] !== undefined) return this.propPreviews[kind];
    this.propPreviews[kind] = this.renderPropPreview(kind);
    void loadPropSprite(kind)?.then(() => {
      if (this.destroyRef.destroyed) return;
      this.propPreviews[kind] = this.renderPropPreview(kind);
      this.changes.markForCheck();
    });
    return this.propPreviews[kind];
  }

  private renderPropPreview(kind: PropKind, mounted = false): string {
    const canvas = (this.previewCanvas ??= Object.assign(document.createElement('canvas'), {
      width: 96,
      height: 96,
    }));
    const context = canvas.getContext('2d');
    if (!context) return '';
    context.resetTransform();
    context.clearRect(0, 0, canvas.width, canvas.height);
    const size = rectangularPropSize(kind);
    const scale = size && kind !== 'wall-torch' ? 76 / Math.max(size.width, size.height) : 49;
    context.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
    if (mounted && canHangWeapon(kind)) paintItem(context, kind, true);
    else paintPropPreview(context, { kind, id: '', x: 0, y: 0, rotation: 0 });
    return canvas.toDataURL();
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.surface?.destroy();
    clearTimeout(this.messageTimer);
  }

  selectTool(tool: Tool | 'buildings'): void {
    this.cancelGesture();
    this.tool = tool === 'buildings' ? this.lastBuildingTool : tool;
    if (isBuildingTool(this.tool)) this.lastBuildingTool = this.tool;
    if (this.tool !== 'select') this.selections = [];
    this.preview = {};
    this.refresh();
  }

  toggleGrid(): void {
    this.grid = !this.grid;
    this.refresh();
  }

  toggleTimeOfDay(): void {
    if (this.gesture) this.cancelGesture();
    this.update({ ...this.doc, timeOfDay: this.nightMode ? 'day' : 'night' });
  }

  private waterDraft?: Point[];
  selectedWaterPath?: string;
  private waterVertex?: number;
  private waterPointer?: number;
  private waterSlider = false;
  private waterGeometry?: ReturnType<typeof buildWaterGeometry>;
  private waterGeometryKey?: [
    LocationDocument['terrain'],
    LocationDocument['water'],
    number,
    number,
  ];
  private waterGuidanceFlow?: ReturnType<typeof buildRiverFlow>;
  private waterGuidancePaths?: LocationDocument['riverFlowPaths'];
  readonly waterControls = [
    { key: 'flowSpeed', label: 'Flow speed', max: 100 },
    { key: 'waveIntensity', label: 'Wave intensity', max: 100 },
    { key: 'foamIntensity', label: 'Foam intensity', max: 100 },
    { key: 'turbulence', label: 'Turbulence', max: 100 },
    { key: 'windDirection', label: 'Wind direction', max: 360 },
  ] as const;
  get water(): WaterSettings {
    return waterSettings(this.doc);
  }
  get authoringWater(): boolean {
    return this.waterDraft !== undefined;
  }
  setWaterProfile(profile: WaterProfile): void {
    this.cancelGesture();
    if (this.water.profile !== profile)
      this.update({ ...this.doc, waterSettings: { ...this.doc.waterSettings, profile } });
  }
  setWaterSetting(key: Exclude<keyof WaterSettings, 'profile'>, value: number): void {
    if (!Number.isFinite(value)) return;
    value = Math.max(0, Math.min(key === 'windDirection' ? 360 : 100, value));
    if (this.water[key] !== value) {
      const next = { ...this.doc, waterSettings: { ...this.doc.waterSettings, [key]: value } };
      if (this.waterSlider) {
        this.history.update(next);
        this.refresh();
      } else this.update(next);
    }
  }
  beginWaterSetting(): void {
    if (this.waterSlider) return;
    this.cancelGesture();
    this.history.begin();
    this.waterSlider = true;
  }
  cancelWaterSetting(): void {
    this.cancelGesture();
  }
  waterSettingKey(event: KeyboardEvent): void {
    if (
      [
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        'Home',
        'End',
        'PageUp',
        'PageDown',
      ].includes(event.key)
    )
      this.beginWaterSetting();
  }
  finishWaterSetting(): void {
    if (!this.waterSlider) return;
    this.history.finish();
    this.waterSlider = false;
    this.autosave();
  }
  beginWaterPath(): void {
    this.cancelGesture();
    this.selectedWaterPath = undefined;
    this.waterDraft = [];
    this.refresh();
  }
  finishWaterPath(): void {
    const points = this.waterDraft;
    const count = (this.doc.riverFlowPaths ?? []).reduce((n, p) => n + p.points.length, 0);
    this.waterDraft = undefined;
    if (points && points.length >= 2 && count + points.length <= 20000) {
      const path = { id: this.id(), points };
      this.selectedWaterPath = path.id;
      this.update({ ...this.doc, riverFlowPaths: [...(this.doc.riverFlowPaths ?? []), path] });
    } else this.refresh();
  }
  selectWaterPath(id: string): void {
    this.cancelGesture();
    this.selectedWaterPath = id;
    this.refresh();
  }
  removeWaterPath(id: string): void {
    this.cancelGesture();
    this.selectedWaterPath = undefined;
    this.update({
      ...this.doc,
      riverFlowPaths: (this.doc.riverFlowPaths ?? []).filter((p) => p.id !== id),
    });
  }
  removeWaterVertex(index: number): void {
    const path = this.doc.riverFlowPaths?.find((p) => p.id === this.selectedWaterPath);
    if (!path || path.points.length <= 2 || index < 0 || index >= path.points.length) return;
    const points = path.points.filter((_, i) => i !== index);
    if (points.some((p, i) => i > 0 && p.x === points[i - 1].x && p.y === points[i - 1].y)) return;
    this.update({
      ...this.doc,
      riverFlowPaths: this.doc.riverFlowPaths!.map((p) => (p === path ? { ...p, points } : p)),
    });
  }
  insertWaterVertex(index: number): void {
    const path = this.doc.riverFlowPaths?.find((p) => p.id === this.selectedWaterPath);
    if (!path || index < 0 || index >= path.points.length - 1) return;
    const a = path.points[index],
      b = path.points[index + 1];
    const points = [...path.points];
    points.splice(index + 1, 0, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    this.update({
      ...this.doc,
      riverFlowPaths: this.doc.riverFlowPaths!.map((p) => (p === path ? { ...p, points } : p)),
    });
  }
  private snappedWaterPoint(point: Point): Point {
    const p = this.clamp(point);
    return (
      this.doc.riverFlowPaths
        ?.flatMap((path) => path.points)
        .find((v) => Math.hypot(v.x - p.x, v.y - p.y) < 8 / (this.surface?.scale ?? 48)) ?? p
    );
  }
  private moveWaterVertex(point: Point): void {
    if (this.waterVertex === undefined) return;
    const vertex = this.waterVertex,
      p = this.snappedWaterPoint(point);
    const selected = this.doc.riverFlowPaths?.find((path) => path.id === this.selectedWaterPath);
    if (selected?.points.some((v, i) => Math.abs(i - vertex) === 1 && v.x === p.x && v.y === p.y))
      return;
    this.history.update({
      ...this.doc,
      riverFlowPaths: this.doc.riverFlowPaths?.map((path) =>
        path.id === this.selectedWaterPath
          ? { ...path, points: path.points.map((v, i) => (i === vertex ? p : v)) }
          : path,
      ),
    });
    this.refresh();
  }

  get animation(): AnimationSettings {
    return animationSettings(this.doc);
  }

  setAnimationSetting(key: keyof AnimationSettings, enabled: boolean): void {
    if (
      this.gesture ||
      (key === 'water' &&
        !enabled &&
        (this.waterDraft || this.selectedWaterPath || this.waterSlider))
    )
      this.cancelGesture();
    if (this.animation[key] !== enabled)
      this.update({ ...this.doc, animation: { ...this.doc.animation, [key]: enabled } });
  }

  toggleAnimationPanel(): void {
    this.showAnimationPanel = !this.showAnimationPanel;
    if (this.showAnimationPanel && typeof document !== 'undefined') {
      setTimeout(() => {
        if (this.showAnimationPanel)
          document.querySelector<HTMLInputElement>('#animation-panel input')?.focus();
      });
    }
    if (
      !this.showAnimationPanel &&
      typeof document !== 'undefined' &&
      document.activeElement?.closest('#animation-panel')
    ) {
      document.getElementById('animation-toggle')?.focus();
    }
    if (!this.showAnimationPanel) this.cancelGesture();
    this.refresh();
  }

  setShadows(enabled: boolean): void {
    if (this.gesture) this.cancelGesture();
    if (enabled !== (this.doc.shadows ?? false)) this.update({ ...this.doc, shadows: enabled });
  }

  setWallMaterial(material: WallMaterial): void {
    if (this.wallType === 'palisade' || material === this.wallMaterial) return;
    const wall = this.chosenWall;
    if (wall)
      this.update({
        ...this.doc,
        walls: this.doc.walls.map((item) => (item === wall ? { ...wall, material } : item)),
      });
    else {
      this.draftWallMaterial = material;
      this.refreshPreview();
    }
  }

  setWallType(type: WallType): void {
    if (type === this.wallType) return;
    const wall = this.chosenWall;
    if (!wall) {
      this.draftWallType = type;
      this.refreshPreview();
      return;
    }
    if (
      type !== 'building' &&
      (this.doc.doors.some((door) => door.wallId === wall.id) ||
        this.doc.windows?.some((window) => window.wallId === wall.id))
    ) {
      this.notify(
        'Remove the doors and windows before making this a ' +
          this.wallTypeNames[type].toLowerCase() +
          '.',
      );
      return;
    }
    this.replaceWallGeometry(wall, {
      ...wall,
      type,
      material: type === 'palisade' ? 'wood' : wall.material,
      thickness: this.draftWallThickness[type],
      moss: (type === 'city' && this.draftCityMoss) || undefined,
      crenellated: (type === 'city' && this.draftCrenellated) || undefined,
    });
  }

  setWallCrenellated(enabled: boolean): void {
    if (this.wallType !== 'city' || enabled === this.wallCrenellated) return;
    const wall = this.chosenWall;
    if (wall) {
      this.update({
        ...this.doc,
        walls: this.doc.walls.map((item) =>
          item === wall ? { ...wall, crenellated: enabled || undefined } : item,
        ),
      });
    } else {
      this.draftCrenellated = enabled;
      this.refreshPreview();
    }
  }

  setWallWidth(value: number): void {
    if (!Number.isFinite(value)) return;
    const precision = this.wallWidthInTiles ? 100 : 1;
    const width =
      boundedInteger(
        value * precision,
        this.minWallWidth * precision,
        this.maxWallWidth * precision,
        this.wallWidth * precision,
      ) / precision;
    if (width === this.wallWidth) return;
    const thickness = this.wallWidthInTiles ? width : width / 100;
    const wall = this.chosenWall;
    if (!wall) {
      this.draftWallThickness[this.wallType] = thickness;
      this.refreshPreview();
      return;
    }
    this.replaceWallGeometry(wall, { ...wall, thickness });
  }

  private replaceWallGeometry(wall: Wall, next: Wall): void {
    const props = this.doc.props.map((prop) =>
      prop.mount?.wallId === wall.id
        ? { ...prop, ...mountedPropPose(next, prop.mount, prop, prop.kind) }
        : prop,
    );
    if (props.some((prop) => prop.mount?.wallId === wall.id && !this.onMap(prop))) {
      this.notify('This wall change would move a mounted prop beyond the map.');
      return;
    }
    this.update(
      updateChestFacing({
        ...this.doc,
        props,
        walls: this.doc.walls.map((item) => (item === wall ? next : item)),
      }),
    );
  }

  zoomBy(factor: number): void {
    this.surface?.zoomBy(factor);
  }
  fit(): void {
    this.surface?.fit();
  }

  wheel(event: WheelEvent): void {
    event.preventDefault();
    if (!this.surface || this.gesture || this.pinchScale !== undefined) return;
    const host = this.host.nativeElement;
    const anchor = this.screenPoint(event);
    const dx =
      event.deltaX * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? host.clientWidth : 1);
    const dy =
      event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? host.clientHeight : 1);
    if (event.ctrlKey) {
      this.surface.zoomBy(Math.exp(-Math.max(-120, Math.min(120, dy)) * 0.003), anchor);
    } else {
      this.surface.pan(-dx, -dy);
    }
    this.previewAfterCameraMove(anchor);
  }

  pinchStart(event: Event): void {
    event.preventDefault();
    this.pinchScale = 1;
  }

  pinchChange(event: Event): void {
    event.preventDefault();
    const gesture = event as MouseEvent & { scale: number };
    if (
      !this.surface ||
      !this.pinchScale ||
      this.gesture ||
      !Number.isFinite(gesture.scale) ||
      gesture.scale <= 0
    )
      return;
    const anchor = this.screenPoint(gesture);
    this.surface.zoomBy(gesture.scale / this.pinchScale, anchor);
    this.pinchScale = gesture.scale;
    this.previewAfterCameraMove(anchor);
  }

  pinchEnd(event: Event): void {
    event.preventDefault();
    this.pinchScale = undefined;
  }

  pointerDown(event: PointerEvent): void {
    if (this.surface && event.button === 0 && (this.waterDraft || this.selectedWaterPath)) {
      const point = this.surface.at(this.screenPoint(event));
      if (!this.onMap(point)) return;
      event.preventDefault();
      if (this.waterDraft) {
        const p = this.snappedWaterPoint(point),
          last = this.waterDraft.at(-1);
        if (!last || last.x !== p.x || last.y !== p.y) this.waterDraft.push(p);
        this.refresh();
        return;
      }
      const path = this.doc.riverFlowPaths?.find((p) => p.id === this.selectedWaterPath);
      const index =
        path?.points.findIndex(
          (p) => Math.hypot(p.x - point.x, p.y - point.y) < 10 / this.surface!.scale,
        ) ?? -1;
      if (index >= 0) {
        this.history.begin();
        this.waterVertex = index;
        this.waterPointer = event.pointerId;
        this.host.nativeElement.setPointerCapture(event.pointerId);
      }
      return;
    }
    if (!this.surface || this.pointerId !== undefined || ![0, 1].includes(event.button)) return;
    const screen = this.screenPoint(event);
    const map = this.surface.at(screen);
    this.shift = event.shiftKey;
    this.snapOverride = event.ctrlKey || event.metaKey;
    const pan = this.space || this.tool === 'pan' || event.button === 1;
    if (!pan && this.tool !== 'select' && !this.onMap(map)) return;
    event.preventDefault();
    this.host.nativeElement.focus({ preventScroll: true });
    this.pointerId = event.pointerId;
    this.host.nativeElement.setPointerCapture(event.pointerId);
    this.downScreen = screen;
    this.moved = false;
    if (pan) {
      this.gesture = { kind: 'pan', last: screen };
    } else {
      switch (this.tool) {
        case 'terrain':
          this.history.begin();
          this.gesture = { kind: 'terrain', last: map };
          this.paintBetween(map, map);
          break;
        case 'elevation': {
          this.history.begin();
          const stroke = new ElevationStroke(
            this.doc,
            this.elevationAction,
            this.elevationSize / 2,
          );
          this.gesture = { kind: 'elevation', last: map, stroke };
          this.sculptElevation(stroke, map, map);
          break;
        }
        case 'shadow': {
          this.history.begin();
          const strength = boundedInteger(this.shadowStrength, 5, 100, 45) / 100;
          const stroke = new ShadowStroke(
            this.doc,
            this.shadowSize / 2,
            strength,
            this.eraseShadow,
          );
          this.gesture = { kind: 'shadow', last: map, stroke };
          this.paintShadow(stroke, map, map);
          break;
        }
        case 'floor':
          this.fillFloor(map);
          break;
        case 'room':
          this.gesture = { kind: 'room', start: map };
          break;
        case 'wall':
          this.gesture = { kind: 'wall', start: this.wallJoint(map) ?? this.clamp(map) };
          break;
        case 'select': {
          const prop = this.chosenProp;
          const handle =
            !this.snapOverride && prop && resizeHandleAt(prop, map, this.surface.scale);
          if (prop && handle) {
            this.history.begin();
            this.gesture = { kind: 'resize-prop', start: map, prop, handle };
          } else {
            this.beginSelection(map, this.snapOverride);
          }
          break;
        }
        case 'door': {
          const location = doorOnWall(this.doc, map, this.snapping, undefined, this.doubleDoor);
          if (location)
            this.update({
              ...this.doc,
              doors: [
                ...this.doc.doors,
                {
                  id: this.id(),
                  ...location,
                  material: this.draftDoorMaterial,
                  double: this.doubleDoor,
                  rotation: this.doorRotation,
                },
              ],
            });
          else this.notify('Place the door on a wall with room for an opening.');
          break;
        }
        case 'window': {
          const opening = this.positionWindow(map);
          if (opening)
            this.update({
              ...this.doc,
              windows: [...(this.doc.windows ?? []), { ...opening.window, id: this.id() }],
            });
          else this.notify('Place the window on a wall with room for an opening.');
          break;
        }
        case 'prop': {
          const prop = this.stampPreview(map);
          if (prop.blocked) {
            this.notify(
              this.prop === 'curtains'
                ? 'Place curtains near a window with space for them.'
                : this.propMountsToWall
                  ? 'Place the prop near a clear wall.'
                  : 'There isn’t room for this prop here.',
            );
            break;
          }
          this.update({ ...this.doc, props: [...this.doc.props, { ...prop.pose, id: this.id() }] });
          if (this.randomPropRotation && this.canRotateProp) this.propRotation = this.randomAngle();
          break;
        }
      }
    }
    this.updatePreview(map);
  }

  pointerMove(event: PointerEvent): void {
    if (this.waterPointer === event.pointerId && this.surface) {
      this.moveWaterVertex(this.surface.at(this.screenPoint(event)));
      return;
    }
    if (this.waterDraft || this.selectedWaterPath) return;
    if (!this.surface || (this.pointerId !== undefined && this.pointerId !== event.pointerId))
      return;
    const screen = this.screenPoint(event);
    const map = this.surface.at(screen);
    this.shift = event.shiftKey;
    this.snapOverride = event.ctrlKey || event.metaKey;
    this.pointer = this.onMap(map) ? this.cell(map) : undefined;
    const pending = this.gesture;
    if (
      pending &&
      this.downScreen &&
      Math.hypot(screen.x - this.downScreen.x, screen.y - this.downScreen.y) > 3
    ) {
      this.moved = true;
      // A modifier-click toggles selection, while dragging from a prop moves it.
      if (pending.kind === 'marquee' && pending.additive && pending.hit?.kind === 'props')
        this.beginSelection(pending.start, false);
    }
    const gesture = this.gesture;
    if (gesture) {
      if (gesture.kind === 'pan') {
        this.surface.pan(screen.x - gesture.last.x, screen.y - gesture.last.y);
        gesture.last = screen;
      }
      if (gesture.kind === 'terrain') {
        const point = this.clamp(map);
        this.paintBetween(gesture.last, point);
        gesture.last = point;
      }
      if (gesture.kind === 'elevation') {
        const point = this.clamp(map);
        this.sculptElevation(gesture.stroke, gesture.last, point);
        gesture.last = point;
      }
      if (gesture.kind === 'shadow') {
        const point = this.clamp(map);
        this.paintShadow(gesture.stroke, gesture.last, point);
        gesture.last = point;
      }
      if (this.moved && (gesture.kind === 'move' || gesture.kind === 'move-props'))
        this.moveSelection(gesture, map);
      if (this.moved && gesture.kind === 'resize-prop') {
        const draft = resizeProp(gesture.prop, gesture.handle, gesture.start, map);
        const next = resizedPropPlacement(this.doc, draft, this.stickyProps);
        const current = this.chosenProp;
        if (
          next &&
          current &&
          (current.x !== next.x ||
            current.y !== next.y ||
            current.scaleX !== next.scaleX ||
            current.scaleY !== next.scaleY)
        ) {
          this.history.update({
            ...this.doc,
            props: this.doc.props.map((item) => (item === current ? next : item)),
          });
        }
      }
    }
    this.updatePreview(map);
  }

  pointerUp(event: PointerEvent): void {
    if (this.waterPointer === event.pointerId && this.surface) {
      this.moveWaterVertex(this.surface.at(this.screenPoint(event)));
      this.history.finish();
      this.waterPointer = undefined;
      this.waterVertex = undefined;
      this.host.nativeElement.releasePointerCapture(event.pointerId);
      this.autosave();
      this.refresh();
      return;
    }
    if (this.waterDraft || this.selectedWaterPath) return;
    if (!this.surface || event.pointerId !== this.pointerId) return;
    this.pointerMove(event);
    const screen = this.screenPoint(event);
    const map = this.surface.at(screen);
    const gesture = this.gesture;
    const previous = this.doc;
    if (gesture?.kind === 'room') {
      const room = this.makeRoom(gesture.start, map, this.id());
      this.history.update({ ...this.doc, rooms: [...this.doc.rooms, room] });
    }
    if (
      gesture?.kind === 'wall' &&
      this.downScreen &&
      (screen.x !== this.downScreen.x || screen.y !== this.downScreen.y)
    ) {
      const wall = this.makeWall(gesture.start, this.wallEnd(gesture.start, map), this.id());
      if (wallLength(wall) > 0.000001)
        this.history.update(updateChestFacing({ ...this.doc, walls: [...this.doc.walls, wall] }));
    }
    if (gesture?.kind === 'marquee') this.finishSelection(gesture, map);
    if (gesture?.kind === 'move-props' && !this.moved)
      this.selections = [{ kind: 'props', id: gesture.anchor.id }];
    this.history.finish();
    if (
      previous !== this.doc ||
      gesture?.kind === 'terrain' ||
      gesture?.kind === 'elevation' ||
      gesture?.kind === 'shadow' ||
      gesture?.kind === 'move' ||
      gesture?.kind === 'move-props' ||
      gesture?.kind === 'resize-prop'
    )
      this.autosave();
    this.gesture = undefined;
    this.pointerId = undefined;
    this.downScreen = undefined;
    this.updatePreview(map);
  }

  pointerCancel(event: PointerEvent): void {
    if (event.pointerId === this.pointerId || event.pointerId === this.waterPointer)
      this.cancelGesture();
  }

  pointerLeave(): void {
    this.pointer = undefined;
    if (!this.gesture) {
      this.previewPoint = undefined;
      this.preview = {};
      this.refresh();
    }
  }

  rename(value: string, input: HTMLInputElement): void {
    const name = value.trim() || this.doc.name;
    input.value = name;
    if (name !== this.doc.name) this.update({ ...this.doc, name });
  }

  switchLevel(id: string): void {
    if (id === this.activeLevel.id) return;
    this.cancelGesture();
    if (this.history.select(id)) this.levelChanged();
  }

  renameLevel(input: HTMLInputElement): void {
    this.history.renameLevel(input.value);
    input.value = this.activeLevel.name;
    this.autosave();
  }

  removeLevel(): void {
    this.cancelGesture();
    if (this.history.removeLevel()) this.levelChanged();
  }

  linkStair(input: HTMLSelectElement): void {
    const source = this.chosenStair;
    const option = input.value && this.stairTargets[Number(input.value)];
    if (source && option) {
      this.history.link(source, option.target);
      this.autosave();
    }
    input.value = '';
  }

  unlinkStair(): void {
    const source = this.chosenStair;
    if (!source) return;
    this.history.unlink(source);
    this.autosave();
  }

  goToStair(target: StairEndpoint): void {
    this.switchLevel(target.levelId);
    const stair = this.doc.props.find(({ id }) => id === target.propId);
    if (!stair) return;
    this.selections = [{ kind: 'props', id: target.propId }];
    this.surface?.reveal(stair);
    this.refresh();
  }

  followStair(event: MouseEvent): void {
    if (this.tool !== 'select' || !this.surface) return;
    const layer = this.selectionLayer === 'all' ? undefined : this.selectionLayer;
    const hit = selectionAt(this.doc, this.surface.at(this.screenPoint(event)), layer);
    if (hit?.kind !== 'props') return;
    const target = stairNavigationDestination(this.history.project, {
      levelId: this.activeLevel.id,
      propId: hit.id,
    });
    if (target) this.goToStair(target);
  }

  setResolution(value: number | null): void {
    const cellSize = boundedInteger(value ?? this.doc.cellSize, 16, 64, this.doc.cellSize);
    if (cellSize !== this.doc.cellSize) this.update({ ...this.doc, cellSize });
  }

  undo(): void {
    this.traverseHistory('undo');
  }
  redo(): void {
    this.traverseHistory('redo');
  }

  rotate(propDegrees = 45): void {
    if (this.gesture) return;
    if (this.chosenWindow || this.tool === 'window') {
      if (this.windowMaterial === 'wood') {
        const index = shutterPositions.indexOf(this.shutterPosition);
        this.setShutterPosition(shutterPositions[(index + 1) % shutterPositions.length]);
      }
      return;
    }
    const door = this.chosenDoor;
    if (door) {
      const rotation = this.nextDoorRotation(door.rotation ?? 0);
      this.update({
        ...this.doc,
        doors: this.doc.doors.map((item) => (item === door ? { ...item, rotation } : item)),
      });
    } else if (this.tool === 'door') {
      this.doorRotation = this.nextDoorRotation(this.doorRotation);
      this.refreshPreview();
    } else {
      this.rotatePropBy(propDegrees);
    }
  }

  chooseProp(kind: PropKind): void {
    if (kind === this.prop) return;
    const family = propFamily(kind);
    const variant = family?.kinds.some((item) => item === this.prop);
    this.prop = kind;
    if (family) this.lastPropByFamily.set(family.name, kind);
    this.lastPropByGroup[this.propGroup.id] = kind;
    if (variant) this.refreshPreview();
    else {
      this.propScale = 1;
      this.draftPropLayer = undefined;
      this.draftLight = undefined;
      this.setRandomPropRotation(isBoulder(kind));
    }
  }

  choosePropGroup(group: PropGroup): void {
    this.chooseProp(this.lastPropByGroup[group]);
  }

  chooseLibraryProp(kind: PropKind): void {
    if (this.propSearchMatches) {
      this.chooseProp(kind);
      return;
    }
    const family = propFamily(kind);
    this.chooseProp((family && this.lastPropByFamily.get(family.name)) ?? kind);
  }

  libraryPropName(kind: PropKind): string {
    if (this.propSearchMatches)
      return kind.endsWith('-banner') ? propName(kind) + ' banner' : propName(kind);
    return propFamily(kind)?.name ?? propName(kind);
  }

  isLibraryPropActive(kind: PropKind): boolean {
    if (this.propSearchMatches) return kind === this.prop;
    return (propFamily(this.prop)?.kinds[0] ?? this.prop) === kind;
  }

  setPropVariant(kind: PropKind): void {
    if (!this.propVariants?.includes(kind)) return;
    const prop = this.chosenProp;
    if (!prop) {
      if (this.tool === 'prop') this.chooseProp(kind);
      return;
    }
    if (prop.kind === kind) return;
    const next = changePropKind(prop, kind);
    if (hasFixedOrientation(kind)) next.rotation = 0;
    if (
      prop.mount &&
      (isWallLight(kind) || isFireplace(kind) || isWallDecoration(kind) || isOven(kind))
    ) {
      const mounted = resizedPropPlacement(this.doc, next, this.stickyProps);
      if (mounted) this.replaceProp(prop, mounted);
      else this.notify('There isn’t room for this variant at the current wall attachment.');
      return;
    }
    if (isWallLight(kind) || isOven(kind)) {
      const mounted = wallPropOnWall(
        this.doc,
        next,
        this.snapping,
        this.stickyProps || isOven(kind),
      );
      if (!mounted) {
        this.notify('Move the prop near a clear wall before mounting it.');
        return;
      }
      this.replaceProp(prop, mounted);
    } else {
      delete next.mount;
      this.replaceProp(
        prop,
        next,
        'Move the prop clear of nearby objects before changing its type.',
      );
    }
  }

  setItemMount(mounted: boolean): void {
    if (!this.editingItem || mounted === this.propMountsToWall) return;
    const prop = this.chosenProp;
    if (!prop) {
      this.draftItemMounted = mounted;
      this.refreshPreview();
    } else if (mounted) {
      const position = wallPropOnWall(this.doc, prop, this.snapping, this.stickyProps);
      if (position) this.replaceProp(prop, position);
      else this.notify('Move the item near a clear wall before hanging it.');
    } else {
      const next = { ...prop };
      delete next.mount;
      this.replaceProp(prop, next, 'Move the item clear of nearby objects before laying it flat.');
    }
  }

  setRandomPropRotation(enabled: boolean): void {
    this.randomPropRotation = enabled;
    this.propRotation = enabled ? this.randomAngle() : 0;
    this.refreshPreview();
  }

  setStickyProps(enabled: boolean): void {
    this.stickyProps = enabled;
    this.refreshPreview();
  }

  chooseDoor(double: boolean): void {
    this.doubleDoor = double;
    this.refreshPreview();
  }

  setDoorMaterial(material: DoorMaterial): void {
    if (material === this.doorMaterial) return;
    const door = this.chosenDoor;
    if (door) {
      this.update({
        ...this.doc,
        doors: this.doc.doors.map((item) => (item === door ? { ...item, material } : item)),
      });
    } else {
      this.draftDoorMaterial = material;
      this.refreshPreview();
    }
  }

  setWindowMaterial(material: WindowMaterial): void {
    if (material === this.windowMaterial) return;
    const window = this.chosenWindow;
    if (window) this.changeWindow(window, material, 'closed');
    else {
      this.draftWindowMaterial = material;
      this.refreshPreview();
    }
  }

  setShutterPosition(position: ShutterPosition): void {
    if (this.windowMaterial !== 'wood' || position === this.shutterPosition) return;
    const window = this.chosenWindow;
    if (window) this.changeWindow(window, 'wood', position);
    else {
      this.draftShutterPosition = position;
      this.refreshPreview();
    }
  }

  private changeWindow(
    window: MapWindow,
    material: WindowMaterial,
    shutter: ShutterPosition,
  ): void {
    const wall = this.doc.walls.find(({ id }) => id === window.wallId);
    if (!wall) return;
    const next = this.makeWindow(window, wall, material, shutter, window);
    this.update({
      ...this.doc,
      windows: this.doc.windows?.map((item) => (item === window ? next : item)),
    });
  }

  randomizeSelectedProp(): void {
    const prop = this.chosenProp;
    if (prop) this.setRotation(prop.rotation + 1 + Math.floor(Math.random() * 359));
  }

  rotatePropBy(degrees: number): void {
    if (this.selections.length > 1 && this.onlyPropsSelected) {
      if (this.gesture) return;
      const ids = new Set(this.selections.map(({ id }) => id));
      const next = rotatePropGroup(this.doc, ids, degrees, this.stickyProps);
      if (next) this.update(next);
      else this.notify('Use clear space and select loose props to rotate a group.');
      return;
    }
    this.setRotation(this.propAngle + degrees);
  }

  setRotation(value: number): void {
    if (!Number.isFinite(value) || this.gesture || !this.canRotateProp) return;
    const rotation = normalizePropRotation(value);
    const prop = this.chosenProp;
    if (prop && rotation !== prop.rotation) {
      this.replaceProp(
        prop,
        { ...prop, rotation },
        'Move the prop clear of nearby objects before rotating.',
      );
    } else if (this.tool === 'prop') {
      this.propRotation = rotation;
      this.refreshPreview();
    }
  }

  setPropSize(value: number): void {
    if (!Number.isFinite(value) || this.gesture) return;
    const scale =
      boundedInteger(value, this.minPropSizePercent, this.maxPropSizePercent, 100) / 100;
    const prop = this.chosenProp;
    if (prop && scale !== (prop.scale ?? 1)) {
      const ratio = scale / (prop.scale ?? 1);
      const draft = {
        ...prop,
        scale,
        scaleX: prop.scaleX === undefined ? undefined : clampPropScale(prop.scaleX * ratio),
        scaleY: prop.scaleY === undefined ? undefined : clampPropScale(prop.scaleY * ratio),
      };
      if (prop.kind === 'river-wall-grate') {
        const next = resizedPropPlacement(this.doc, draft, this.stickyProps);
        if (next) this.replaceProp(prop, next);
        else this.notify('There isn’t room to resize the grate here.');
        return;
      }
      const axes = propScaleAxes(draft);
      const wall = prop.mount && this.doc.walls.find(({ id }) => id === prop.mount?.wallId);
      if (
        wall &&
        prop.mount &&
        ((isWallLight(prop.kind) && prop.kind !== 'wall-torch') ||
          canHangWeapon(prop.kind) ||
          isWallMasonry(prop.kind) ||
          isOven(prop.kind) ||
          isWallDecoration(prop.kind)) &&
        !wallItemFits(
          this.doc,
          wall,
          prop.mount.position,
          (rectangularPropSize(prop.kind)!.width * axes.x) / 2,
        )
      ) {
        this.notify('The resized item needs more space along the wall.');
        return;
      }
      const pose = wall && prop.mount ? mountedPropPose(wall, prop.mount, draft, prop.kind) : prop;
      if (!this.onMap(pose)) {
        this.notify('This wall-mounted prop would extend beyond the map.');
        return;
      }
      this.replaceProp(
        prop,
        { ...draft, x: pose.x, y: pose.y, rotation: pose.rotation },
        'Move the prop clear of nearby objects before resizing.',
      );
    } else if (this.tool === 'prop') {
      this.propScale = scale;
      this.refreshPreview();
    }
  }

  setPropAxisSize(axis: 'x' | 'y', value: number): void {
    const prop = this.chosenProp;
    if (!prop || !Number.isFinite(value) || this.gesture) return;
    const scale = clampPropScale(Math.round(value) / 100);
    if (scale === propScaleAxes(prop)[axis]) return;
    const field = axis === 'x' ? 'scaleX' : 'scaleY';
    const draft = { ...prop, [field]: scale === (prop.scale ?? 1) ? undefined : scale };
    const next = resizedPropPlacement(this.doc, draft, this.stickyProps);
    if (next) this.replaceProp(prop, next);
    else this.notify('There isn’t room to resize the prop here.');
  }

  setFabricColor(value: string): void {
    const kind = this.fabricKind;
    if (!kind || !isPropColor(value)) return;
    const color = value.toLowerCase();
    if (color === this.fabricColor) return;
    const prop = this.chosenProp;
    if (prop) {
      this.replaceProp(prop, { ...prop, [propFabricFields[kind]]: color });
    } else if (this.tool === 'prop') {
      this.draftFabric[kind] = color;
      this.refreshPreview();
    }
  }

  setFlame(lit: boolean): void {
    if (!this.editingFlame || this.flameLit === lit) return;
    const prop = this.chosenProp;
    if (prop) this.replaceProp(prop, { ...prop, lit });
    else if (this.tool === 'prop') {
      this.draftLit = lit;
      this.refreshPreview();
    }
  }

  setLight(change: Partial<LightSettings>): void {
    const light = { ...this.propLight, ...change };
    const prop = this.chosenProp;
    if (prop) this.replaceProp(prop, { ...prop, light, lightIntensity: undefined });
    else if (this.tool === 'prop') {
      this.draftLight = light;
      this.refreshPreview();
    }
  }

  lightNumber(field: LightNumber): number {
    const { offset, flicker, intensity, radius, falloff } = this.propLight;
    return {
      radius,
      intensity: Math.round(intensity * 100),
      falloff,
      offsetX: offset.x,
      offsetY: offset.y,
      amplitude: Math.round(flicker.amplitude * 100),
      speed: flicker.speed,
    }[field];
  }

  lightControl(field: LightNumber) {
    return lightNumbers[field];
  }

  setLightNumber(field: LightNumber, value: number): void {
    if (!Number.isFinite(value)) return;
    const { min, max, step } = lightNumbers[field];
    const number = Math.max(min, Math.min(max, Math.round(value / step) * step));
    if (number === this.lightNumber(field)) return;
    const { offset, flicker } = this.propLight;
    switch (field) {
      case 'intensity':
        this.setLight({ intensity: number / 100 });
        break;
      case 'offsetX':
        this.setLight({ offset: { ...offset, x: number } });
        break;
      case 'offsetY':
        this.setLight({ offset: { ...offset, y: number } });
        break;
      case 'amplitude':
        this.setLight({ flicker: { ...flicker, amplitude: number / 100 } });
        break;
      case 'speed':
        this.setLight({ flicker: { ...flicker, speed: number } });
        break;
      default:
        this.setLight({ [field]: number });
    }
  }

  private replaceProp(prop: Prop, next: Prop, overlapMessage?: string): void {
    if (overlapMessage) {
      next = faceChestAwayFromWall(this.doc, next);
      if (
        (this.stickyProps || isStickyStorage(next.kind) || isOven(next.kind)) &&
        !canPlaceProp(this.doc, next)
      ) {
        this.notify(overlapMessage);
        return;
      }
    }
    this.update({
      ...this.doc,
      props: this.doc.props.map((item) => (item === prop ? next : item)),
    });
  }

  copyProps(): void {
    if (this.gesture || !this.canCopyProps) return;
    const ids = new Set(this.selections.filter(({ kind }) => kind === 'props').map(({ id }) => id));
    this.copiedProps = structuredClone(this.doc.props.filter(({ id }) => ids.has(id)));
    const count = this.copiedProps.length;
    if (count) this.notify(count === 1 ? 'Copied one prop.' : 'Copied ' + count + ' props.');
  }

  pasteProps(): void {
    const anchor = this.copiedProps[0];
    if (!anchor || this.gesture) return;
    const point = this.previewPoint && this.onMap(this.previewPoint) ? this.previewPoint : anchor;
    const cell = this.cell(point);
    const target = this.snapping ? { x: cell.x + 0.5, y: cell.y + 0.5 } : point;
    const copies = placePropCopies(this.doc, this.copiedProps, target, () => this.id());
    if (!copies) {
      this.notify(
        this.copiedProps.some(({ kind, mount }) => mount || isOven(kind))
          ? 'Move the pointer near a clear wall or window and paste again.'
          : 'Move the pointer to open space and paste again.',
      );
      return;
    }
    this.tool = 'select';
    this.preview = {};
    this.selections = copies.map(({ id }) => ({ kind: 'props', id }));
    this.update({ ...this.doc, props: [...this.doc.props, ...copies] });
    this.notify(copies.length === 1 ? 'Pasted one prop.' : 'Pasted ' + copies.length + ' props.');
  }

  removeSelection(): void {
    if (!this.selections.length) return;
    if (this.gesture) this.cancelGesture();
    const doc = removeFeatures(this.doc, this.selections);
    this.selections = [];
    this.update(doc.walls === this.doc.walls ? doc : updateChestFacing(doc));
  }

  moveLayer(layer: MapLayer, offset: number): void {
    const layers = [...this.doc.layers];
    const index = layers.indexOf(layer);
    const target = index + offset;
    if (target < 0 || target >= layers.length) return;
    [layers[index], layers[target]] = [layers[target], layers[index]];
    this.update({ ...this.doc, layers });
  }

  openMapDialog(mode: 'blank' | 'generate' | 'level', direction: LevelDirection = 'above'): void {
    this.cancelGesture();
    this.dialogMode = mode;
    if (mode === 'level') {
      this.levelSource = 'copy';
      this.levelDirection = direction;
      this.levelExit = false;
      this.levelSeed = '';
      this.levelConnectionError = false;
    } else {
      this.nextWidth = this.doc.width;
      this.nextHeight = this.doc.height;
      this.limitCottageCount();
    }
    this.mapDialog.nativeElement.showModal();
  }

  limitCottageCount(): void {
    this.generation.forest.cottages = Math.min(this.generation.forest.cottages, this.cottageLimit);
  }

  newSeed(): void {
    this.dialogSeed = Math.random().toString(36).slice(2, 10);
  }

  createMap(): void {
    if (this.dialogMode === 'level') {
      let layout: LocationDocument | undefined;
      if (this.levelSource !== 'copy') {
        if (!this.levelSeed.trim()) this.newSeed();
        layout = generateLocation(
          this.levelSource,
          this.doc.width,
          this.doc.height,
          this.levelSeed.trim(),
          {
            ...this.generation,
            [this.levelSource]: {
              ...this.generation[this.levelSource],
              externalExit: this.levelExit,
            },
          },
          this.history.connectionStairs(),
        );
      }
      const target = this.history.addLevel(this.id(), layout, this.levelDirection);
      if (!target) {
        this.levelConnectionError = true;
        return;
      }
      this.levelChanged();
      this.selectTool('select');
      this.goToStair(target);
    } else if (this.dialogMode === 'generate') {
      if (!this.seed.trim()) this.newSeed();
      this.replace(
        generateProject(
          this.preset,
          this.nextWidth,
          this.nextHeight,
          this.seed.trim(),
          this.generation,
        ),
      );
    } else {
      this.replace(locationProject(blankLocation(this.nextWidth, this.nextHeight)));
    }
    this.mapDialog.nativeElement.close();
  }

  saveProject(): void {
    const project = this.history.project;
    let blob = new Blob([encodeProject(project, true)], { type: 'application/json' });
    if (blob.size > projectFileLimit)
      blob = new Blob([encodeProject(project)], { type: 'application/json' });
    if (blob.size > projectFileLimit) {
      this.notify('This project file is too large.');
      return;
    }
    this.download(blob, '.location.json');
    this.notify('Project downloaded.');
  }

  async openProject(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      if (file.size > projectFileLimit) throw new Error('This project file is too large.');
      this.replace(decodeProject(await file.text()));
      this.notify('Project opened.');
    } catch (error) {
      this.notify(error instanceof Error ? error.message : 'Could not open this project.');
    }
  }

  showExport(gridInput: HTMLInputElement): void {
    this.cancelGesture();
    gridInput.checked = this.grid;
    this.exportDialog.nativeElement.showModal();
  }

  async exportMap(includeGrid: boolean): Promise<void> {
    if (!this.surface || this.exporting) return;
    const level =
      this.levels.length > 1 ? '-' + this.filenamePart(this.activeLevel.name, 'level') : '';
    const name = this.doc.name;
    this.exporting = true;
    try {
      const blob = await this.surface.exportPng(includeGrid);
      this.download(blob, level + (includeGrid ? '-grid.png' : '.png'), name);
      this.exportDialog.nativeElement.close();
      this.notify('Full map exported.');
    } catch (error) {
      this.notify(error instanceof Error ? error.message : 'Could not export this map.');
    } finally {
      this.exporting = false;
      this.changes.markForCheck();
    }
  }

  @HostListener('window:keydown', ['$event'])
  keyDown(event: KeyboardEvent): void {
    this.handleSnapModifier(event);
    if (event.code === 'ShiftRight') this.rightShift = true;
    if (this.mapDialog.nativeElement.open || this.exportDialog.nativeElement.open) return;
    const target = event.target as HTMLElement | null;
    const key = event.key.toLowerCase();
    if (key === 'escape') {
      event.preventDefault();
      if (event.repeat) return;
      this.selections = [];
      this.selectTool('select');
      if (target?.closest('#animation-panel') && !target.closest('input[type="range"]'))
        this.toggleAnimationPanel();
      return;
    }
    if (
      target?.closest(
        '#animation-panel, #animation-toggle, input:not([type="checkbox"]), textarea, select, [contenteditable]',
      )
    )
      return;
    if (this.waterDraft && key === 'enter') {
      event.preventDefault();
      this.finishWaterPath();
      return;
    }
    if (event.ctrlKey || event.metaKey) {
      if (key === 'z' || key === 'y') {
        event.preventDefault();
        if (key === 'y' || event.shiftKey) this.redo();
        else this.undo();
      }
      if (key === 's') {
        event.preventDefault();
        if (!event.repeat) this.saveProject();
      }
      if (key === 'c' && this.canCopyProps) {
        event.preventDefault();
        if (!event.repeat) this.copyProps();
      }
      if (key === 'v' && this.canPasteProps) {
        event.preventDefault();
        if (!event.repeat) this.pasteProps();
      }
      return;
    }
    if (key === ' ' && !target?.closest('button, input')) {
      event.preventDefault();
      this.space = true;
    }
    if (event.repeat) return;
    if (key === 'shift') {
      this.shift = true;
      if (this.gesture?.kind === 'wall') this.refreshPreview();
    }
    if (key === 'delete' || key === 'backspace') {
      event.preventDefault();
      this.removeSelection();
    }
    const tool = tools.find((item) => item.key.toLowerCase() === key);
    if (tool) this.selectTool(tool.id);
    if (key === 'r') {
      const fineStep = this.rightShift ? -5 : 5;
      this.rotate(event.shiftKey ? fineStep : 45);
    }
    if (key === 's' && (this.tool === 'prop' || this.chosenProp)) {
      event.preventDefault();
      const fineStep = this.rightShift ? -1 : 1;
      this.setPropSize(this.propSizePercent + (event.shiftKey ? fineStep : 10));
    }
    if (key === 'g') this.toggleGrid();
    if (key === '0') this.fit();
  }

  @HostListener('window:keyup', ['$event'])
  keyUp(event: KeyboardEvent): void {
    this.handleSnapModifier(event);
    if (event.key === ' ') this.space = false;
    if (event.key === 'Shift') {
      if (event.code === 'ShiftRight' || !event.shiftKey) this.rightShift = false;
      this.shift = event.shiftKey;
      if (this.gesture?.kind === 'wall') this.refreshPreview();
    }
  }

  @HostListener('window:blur')
  loseFocus(): void {
    this.space = false;
    this.shift = false;
    this.rightShift = false;
    this.snapOverride = false;
    this.pinchScale = undefined;
    this.cancelGesture();
  }

  private handleSnapModifier(event: KeyboardEvent): void {
    if (event.key !== 'Control' && event.key !== 'Meta') return;
    const override = event.ctrlKey || event.metaKey;
    if (override === this.snapOverride) return;
    this.snapOverride = override;
    const point = this.previewPoint;
    const gesture = this.gesture;
    if (!point) return;
    if (
      this.moved &&
      (gesture?.kind === 'move-props' ||
        (gesture?.kind === 'move' && gesture.selection.kind === 'props'))
    ) {
      this.moveSelection(gesture, point);
      this.updatePreview(point);
    } else if (this.tool === 'prop' || this.tool === 'wall') this.refreshPreview();
  }

  private paintBetween(start: Point, end: Point): void {
    if (this.terrain === 'water') {
      const water = paintWaterStroke(this.doc, start, end, this.freehandDiameter / 2);
      if (water) this.history.update({ ...this.doc, water });
      return;
    }
    const moss = this.terrainMoss && isFloorMaterial(this.terrain);
    if (this.terrainBrushShape === 'freehand') {
      this.history.update(
        paintFreehandTerrain(this.doc, start, end, this.freehandDiameter / 2, this.terrain, moss),
      );
      return;
    }
    const terrain = [...this.doc.terrain];
    let water = this.doc.water;
    let terrainMoss = this.doc.terrainMoss;
    let terrainPaint = this.doc.terrainPaint;
    const steps = Math.max(1, Math.ceil(Math.hypot(end.x - start.x, end.y - start.y) * 3));
    let changed = false;
    for (let i = 0; i <= steps; i++) {
      const center = this.cell({
        x: start.x + ((end.x - start.x) * i) / steps,
        y: start.y + ((end.y - start.y) * i) / steps,
      });
      const offset = (this.brush - 1) / 2;
      for (let y = center.y - offset; y <= center.y + offset; y++) {
        for (let x = center.x - offset; x <= center.x + offset; x++) {
          const index = y * this.doc.width + x;
          if (!this.onMap({ x, y })) continue;
          if (terrain[index] !== this.terrain) {
            terrain[index] = this.terrain;
            changed = true;
          }
          if ((terrainMoss?.[index] === true) !== moss) {
            if (!terrainMoss) terrainMoss = new Array<boolean>(terrain.length).fill(false);
            else if (terrainMoss === this.doc.terrainMoss) terrainMoss = [...terrainMoss];
            terrainMoss[index] = moss;
            changed = true;
          }
          if (water?.[index]) {
            if (water === this.doc.water) water = [...water];
            water[index] = 0;
            changed = true;
          }
          if (terrainPaint?.[index]?.length) {
            if (terrainPaint === this.doc.terrainPaint) terrainPaint = { ...terrainPaint };
            delete terrainPaint[index];
            changed = true;
          }
        }
      }
    }
    if (changed)
      this.history.update({
        ...this.doc,
        terrain,
        ...(water && { water }),
        ...(terrainMoss && { terrainMoss }),
        ...(terrainPaint && { terrainPaint }),
      });
  }

  private sculptElevation(stroke: ElevationStroke, start: Point, end: Point): void {
    const elevation = stroke.apply(start, end, this.doc.elevation);
    if (elevation) this.history.update({ ...this.doc, elevation });
  }
  private paintShadow(stroke: ShadowStroke, start: Point, end: Point): void {
    const paintedShadows = stroke.apply(start, end, this.doc.paintedShadows);
    if (paintedShadows) this.history.update({ ...this.doc, paintedShadows });
  }

  private wallRegions(): FloorRegion[] {
    if (this.floorWalls !== this.doc.walls) {
      this.enclosedRegions = floorRegions(this.doc.walls);
      this.floorWalls = this.doc.walls;
    }
    return this.enclosedRegions;
  }

  private floorAt(point: Point): FloorRegion | undefined {
    return this.wallRegions().find((region) => hitsFloor(region, point));
  }

  private fillFloor(point: Point): void {
    const floors = this.doc.floors ?? [];
    const region = this.floorAt(point) ?? floors.findLast((floor) => hitsFloor(floor, point));
    if (!region) {
      this.notify('Join the walls to enclose a space before filling it.');
      return;
    }
    const existing = floors.find((floor) => floor === region || sameFloor(region, floor));
    if (existing?.material === this.floorMaterial && (existing.moss === true) === this.floorMoss)
      return;
    const surface = { material: this.floorMaterial, moss: this.floorMoss || undefined };
    this.update({
      ...this.doc,
      floors: existing
        ? floors.map((floor) => (floor === existing ? { ...floor, ...surface } : floor))
        : [...floors, { ...region, ...surface, id: this.id() }],
    });
  }

  private moveSelection(
    gesture: Extract<Gesture, { kind: 'move' | 'move-props' }>,
    pointer: Point,
  ): void {
    if (gesture.kind === 'move-props') {
      this.moveProps(gesture, pointer);
      return;
    }
    const { selection, offset } = gesture;
    const point = { x: pointer.x + offset.x, y: pointer.y + offset.y };
    if (selection.kind === 'props') {
      const prop = this.doc.props.find((item) => item.id === selection.id);
      const moved = prop && this.propPosition({ ...prop, ...point });
      if (
        prop &&
        moved &&
        (prop.x !== moved.x ||
          prop.y !== moved.y ||
          prop.rotation !== moved.rotation ||
          prop.mount?.wallId !== moved.mount?.wallId)
      ) {
        this.history.update({
          ...this.doc,
          props: this.doc.props.map((item) => (item === prop ? moved : item)),
        });
      }
    }
    if (selection.kind === 'doors') {
      const door = this.doc.doors.find((item) => item.id === selection.id);
      const moved =
        door && doorOnWall(this.doc, this.clamp(point), this.snapping, selection.id, door.double);
      if (door && moved && (door.wallId !== moved.wallId || door.position !== moved.position)) {
        this.history.update({
          ...this.doc,
          doors: this.doc.doors.map((item) => (item === door ? { ...item, ...moved } : item)),
        });
      }
    }
    if (selection.kind === 'windows') {
      const windows = this.doc.windows ?? [];
      const window = windows.find((item) => item.id === selection.id);
      const moved = window && this.positionWindow(this.clamp(point), window)?.window;
      if (
        window &&
        moved &&
        (window.wallId !== moved.wallId ||
          window.position !== moved.position ||
          window.interiorSide !== moved.interiorSide)
      ) {
        const wall = this.doc.walls.find(({ id }) => id === moved.wallId)!;
        const props = this.doc.props.map((prop) => {
          if (prop.mount?.windowId !== moved.id) return prop;
          const mount = { ...prop.mount, wallId: moved.wallId, position: moved.position };
          return {
            ...prop,
            ...mountedPropPose(wall, mount, prop, prop.kind),
            mount,
          };
        });
        if (props.some((prop) => prop.mount?.windowId === moved.id && !this.onMap(prop))) return;
        this.history.update({
          ...this.doc,
          windows: windows.map((item) => (item === window ? moved : item)),
          props,
        });
      }
    }
  }

  private beginSelection(point: Point, additive: boolean): void {
    const layer = this.selectionLayer === 'all' ? undefined : this.selectionLayer;
    const hit = this.onMap(point) ? selectionAt(this.doc, point, layer) : undefined;
    if (additive) {
      this.gesture = { kind: 'marquee', start: this.clamp(point), additive, hit };
      return;
    }

    if (
      hit?.kind === 'props' &&
      this.selections.length > 1 &&
      this.selections.every(({ kind }) => kind === 'props') &&
      this.selections.some((item) => sameSelection(item, hit))
    ) {
      const ids = new Set(this.selections.map(({ id }) => id));
      const props = this.doc.props.filter(({ id }) => ids.has(id));
      const anchor = props.find(({ id }) => id === hit.id);
      if (anchor && props.every(({ mount }) => !mount)) {
        this.history.begin();
        this.gesture = { kind: 'move-props', start: point, anchor, props };
        return;
      }
    }

    if (hit?.kind === 'props' || hit?.kind === 'doors' || hit?.kind === 'windows') {
      this.selections = [hit];
      const opening = this.chosenDoor ?? this.chosenWindow;
      const wall = this.doc.walls.find((item) => item.id === opening?.wallId);
      const center =
        this.chosenProp ?? (wall && opening ? wallPoint(wall, opening.position) : point);
      this.history.begin();
      this.gesture = {
        kind: 'move',
        selection: hit,
        offset: { x: center.x - point.x, y: center.y - point.y },
      };
    } else {
      this.selections = [];
      this.gesture = { kind: 'marquee', start: this.clamp(point), additive, hit };
    }
  }

  private finishSelection(gesture: Extract<Gesture, { kind: 'marquee' }>, point: Point): void {
    if (this.moved) {
      const layer = this.selectionLayer === 'all' ? undefined : this.selectionLayer;
      const boxed = selectionsInBox(
        this.doc,
        selectionBox(gesture.start, this.clamp(point)),
        layer,
      );
      const initial = gesture.additive ? this.selections : [];
      const ids = new Set(initial.map(({ kind, id }) => kind + ':' + id));
      this.selections = [...initial, ...boxed.filter(({ kind, id }) => !ids.has(kind + ':' + id))];
    } else if (gesture.additive && gesture.hit) {
      const hit = gesture.hit;
      this.selections = this.selections.some((item) => sameSelection(item, hit))
        ? this.selections.filter((item) => !sameSelection(item, hit))
        : [...this.selections, hit];
    } else if (!gesture.additive && gesture.hit) {
      this.selections = [gesture.hit];
    }
  }

  private moveProps(gesture: Extract<Gesture, { kind: 'move-props' }>, point: Point): void {
    const { anchor, start } = gesture;
    const position = this.snapPropPoint({
      x: anchor.x + point.x - start.x,
      y: anchor.y + point.y - start.y,
    });
    const dx = position.x - anchor.x;
    const dy = position.y - anchor.y;
    const moved = new Map(
      gesture.props.map((prop) => [
        prop.id,
        faceChestAwayFromWall(this.doc, { ...prop, x: prop.x + dx, y: prop.y + dy }),
      ]),
    );
    if ([...moved.values()].some((prop) => !this.onMap(prop))) return;
    if (
      !this.doc.props.some((prop) => {
        const next = moved.get(prop.id);
        return next && (prop.x !== next.x || prop.y !== next.y || prop.rotation !== next.rotation);
      })
    )
      return;

    const next = { ...this.doc, props: this.doc.props.map((prop) => moved.get(prop.id) ?? prop) };
    if (
      [...moved.values()].some(
        (prop) => (this.stickyProps || isStickyStorage(prop.kind)) && !canPlaceProp(next, prop),
      )
    )
      return;
    this.history.update(next);
  }

  private propPosition(pose: Prop, mounted = !!pose.mount): Prop | undefined {
    if (isOven(pose.kind)) return wallPropOnWall(this.doc, pose, this.propSnapping, true);
    if (isStickyStorage(pose.kind))
      return stickyStoragePlacement(this.doc, pose, this.snapPropPoint(pose));
    if (pose.kind === 'curtains') return curtainOnWindow(this.doc, pose, this.stickyProps);
    const joined = joinedFencePosition(this.doc, pose, this.stickyProps);
    if (joined) return joined;
    const fireplace = isFireplace(pose.kind);
    if (mounted || fireplace) {
      const onWall = wallPropOnWall(this.doc, pose, this.propSnapping, this.stickyProps);
      if (onWall || !fireplace) return onWall;
    }
    const grid =
      !this.stickyProps && itemOnFurniture(this.doc.props, pose)
        ? this.clamp(pose)
        : this.snapPropPoint(pose);
    const point = this.stickyProps ? stickyPropPosition(this.doc, pose, grid) : grid;
    if (!point) return;
    const placed = { ...pose, ...point };
    delete placed.mount;
    return placed;
  }

  private stampPreview(point: Point): { pose: Prop; blocked: boolean } {
    const draft: Prop = {
      ...point,
      id: '',
      kind: this.prop,
      rotation: hasFixedOrientation(this.prop) ? 0 : this.propRotation,
    };
    if (this.propScale !== 1) draft.scale = this.propScale;
    if (this.draftPropLayer) draft.layer = this.draftPropLayer;
    const fabric = propFabricKind(draft.kind);
    if (fabric && this.draftFabric[fabric] !== defaultFabricColors[fabric])
      draft[propFabricFields[fabric]] = this.draftFabric[fabric];
    if (isFlameProp(draft.kind) && !this.draftLit) draft.lit = false;
    if (this.draftLight) draft.light = this.draftLight;
    const position = this.propPosition(draft, this.propMountsToWall);
    return { pose: position ?? faceChestAwayFromWall(this.doc, draft), blocked: !position };
  }

  private makeRoom(start: Point, end: Point, id: string): Room {
    const a = this.cell(start);
    const b = this.cell(end);
    return {
      id,
      x: Math.min(a.x, b.x),
      y: Math.min(a.y, b.y),
      width: Math.abs(a.x - b.x) + 1,
      height: Math.abs(a.y - b.y) + 1,
    };
  }

  private makeWall(start: Point, end: Point, id: string): Wall {
    return {
      start,
      end,
      id,
      type: this.draftWallType,
      material: this.draftWallType === 'palisade' ? 'wood' : this.draftWallMaterial,
      thickness: this.draftWallThickness[this.draftWallType],
      ...(this.draftWallType === 'city' && this.draftCityMoss && { moss: true }),
      ...(this.draftWallType === 'city' && this.draftCrenellated && { crenellated: true }),
    };
  }

  private positionWindow(point: Point, previous?: MapWindow): Preview['window'] {
    const opening = windowOnWall(this.doc, point, this.snapping, previous?.id);
    const wall = this.doc.walls.find(({ id }) => id === opening?.wallId);
    if (!wall || !opening) return undefined;
    return {
      wall,
      window: this.makeWindow(
        { id: previous?.id ?? '', ...opening },
        wall,
        this.windowMaterial,
        this.shutterPosition,
        previous,
        point,
      ),
    };
  }

  private makeWindow(
    { id, wallId, position }: WallOpening,
    wall: Wall,
    material: WindowMaterial,
    shutter: ShutterPosition,
    previous?: MapWindow,
    point?: Point,
  ): MapWindow {
    if (material === 'glass') return { id, wallId, position };
    const center = wallPoint(wall, position);
    const angle = wallAngle(wall);
    const clickedSide =
      point &&
      (point.y - center.y) * Math.cos(angle) - (point.x - center.x) * Math.sin(angle) < -0.000001
        ? -1
        : 1;
    const interiorSide =
      wallInteriorSide(this.wallRegions(), wall, position) ??
      (previous?.wallId === wallId ? previous.interiorSide : undefined) ??
      clickedSide;
    return { id, wallId, position, material, shutter, interiorSide };
  }

  private updatePreview(point: Point): void {
    this.previewPoint = point;
    this.preview = {};
    if (this.gesture?.kind === 'marquee' && this.moved)
      this.preview.marquee = selectionBox(this.gesture.start, this.clamp(point));
    else if (this.gesture?.kind === 'room')
      this.preview.room = this.makeRoom(this.gesture.start, point, '');
    else if (this.gesture?.kind === 'wall') {
      const start = this.gesture.start;
      const joint = this.wallJoint(point, start);
      const end = this.wallEnd(start, point, joint);
      this.preview.wall = this.makeWall(start, end, '');
      if (end === joint) this.preview.wallJoint = end;
    } else if (this.onMap(point) && !this.panning && !this.space) {
      if (this.tool === 'floor') this.preview.floor = this.floorAt(point);
      if (this.tool === 'elevation')
        this.preview.roundCursor = { center: point, radius: this.elevationSize / 2 };
      if (this.tool === 'shadow')
        this.preview.roundCursor = { center: point, radius: this.shadowSize / 2 };
      if (
        this.tool === 'terrain' &&
        (this.terrain === 'water' || this.terrainBrushShape === 'freehand')
      ) {
        this.preview.roundCursor = { center: point, radius: this.freehandDiameter / 2 };
      } else if (this.tool === 'terrain') {
        const cell = this.cell(point);
        const offset = (this.brush - 1) / 2;
        this.preview.cursor = {
          point: { x: cell.x - offset, y: cell.y - offset },
          size: this.brush,
        };
      }
      if (this.tool === 'prop') this.preview.prop = this.stampPreview(point);
      if (this.tool === 'wall') this.preview.wallJoint = this.wallJoint(point);
      if (this.tool === 'door') {
        const location = doorOnWall(this.doc, point, this.snapping, undefined, this.doubleDoor);
        const wall = this.doc.walls.find((item) => item.id === location?.wallId);
        if (wall && location) {
          this.preview.door = {
            door: {
              id: '',
              ...location,
              material: this.draftDoorMaterial,
              double: this.doubleDoor,
              rotation: this.doorRotation,
            },
            wall,
          };
        }
      }
      if (this.tool === 'window') this.preview.window = this.positionWindow(point);
    }
    this.refresh();
  }

  private refreshPreview(): void {
    if (this.previewPoint) this.updatePreview(this.previewPoint);
  }

  private previewAfterCameraMove(anchor: Point): void {
    if (!this.surface) return;
    const point = this.surface.at(anchor);
    this.pointer = this.onMap(point) ? this.cell(point) : undefined;
    this.updatePreview(point);
  }

  private wallEnd(start: Point, point: Point, joint = this.wallJoint(point, start)): Point {
    if (!this.shift) return joint ?? this.clamp(point);
    if (joint) {
      const snappedJoint = angleSnappedEnd(start, joint, this.doc);
      if (Math.hypot(joint.x - snappedJoint.x, joint.y - snappedJoint.y) < 0.000001) return joint;
    }
    return angleSnappedEnd(start, point, this.doc);
  }

  private wallJoint(point: Point, start?: Point): Point | undefined {
    if (this.snapOverride) return undefined;
    return wallJoin(this.doc.walls, point, Math.min(0.65, 9 / (this.surface?.scale ?? 25)), start);
  }

  private nextDoorRotation(rotation: DoorRotation): DoorRotation {
    return doorRotations[(doorRotations.indexOf(rotation) + 1) % doorRotations.length];
  }

  private randomAngle(): number {
    return Math.floor(Math.random() * 360);
  }

  private refresh(): void {
    if (!this.surface) return;
    this.surface.doc = this.doc;
    this.surface.lowerLevel = this.lowerLevel;
    this.surface.selections = this.selections;
    this.surface.resizeSelection = this.tool === 'select';
    this.surface.grid = this.grid;
    if (
      this.animation.water &&
      this.water.profile === 'river' &&
      (this.showAnimationPanel || this.waterDraft || this.selectedWaterPath)
    ) {
      const key = this.waterGeometryKey;
      if (
        !key ||
        key[0] !== this.doc.terrain ||
        key[1] !== this.doc.water ||
        key[2] !== this.doc.width ||
        key[3] !== this.doc.height
      ) {
        this.waterGeometryKey = [this.doc.terrain, this.doc.water, this.doc.width, this.doc.height];
        this.waterGeometry = buildWaterGeometry(this.doc);
        this.waterGuidanceFlow = undefined;
      }
      const geometry = this.waterGeometry!;
      const paths = this.doc.riverFlowPaths ?? [];
      if (!this.waterGuidanceFlow || this.waterGuidancePaths !== this.doc.riverFlowPaths) {
        this.waterGuidancePaths = this.doc.riverFlowPaths;
        this.waterGuidanceFlow = buildRiverFlow(geometry, paths, []);
      }
      const flow = this.waterGuidanceFlow;
      this.preview.waterGuidance = {
        paths,
        draft: this.waterDraft,
        selected: this.selectedWaterPath,
        inactive: paths.filter((p) => !flow.activePaths.has(p.id)).map((p) => p.id),
        missing: Array.from({ length: geometry.coverage.length }, (_, i) => i)
          .filter((i) => geometry.coverage[i] && !flow.guidedRegions.has(geometry.regions[i]))
          .map((i) => ({
            x: (i % geometry.width) / 4,
            y: Math.floor(i / geometry.width) / 4,
          })),
      };
    } else delete this.preview.waterGuidance;
    this.surface.preview = this.preview;
    this.surface.draw();
  }

  private cancelGesture(): void {
    if (this.waterPointer !== undefined)
      this.host.nativeElement.releasePointerCapture(this.waterPointer);
    this.waterPointer = undefined;
    this.waterVertex = undefined;
    this.waterDraft = undefined;
    this.selectedWaterPath = undefined;
    this.waterSlider = false;
    if (this.pointerId !== undefined && this.host.nativeElement.hasPointerCapture(this.pointerId)) {
      this.host.nativeElement.releasePointerCapture(this.pointerId);
    }
    this.history.cancel();
    this.pointerId = undefined;
    this.gesture = undefined;
    this.downScreen = undefined;
    this.previewPoint = undefined;
    this.preview = {};
    this.refresh();
  }

  private update(doc: LocationDocument): void {
    this.history.update(doc);
    this.autosave();
    this.refresh();
  }

  private levelChanged(): void {
    if (this.levelMenu) this.levelMenu.nativeElement.open = false;
    this.selections = [];
    this.pointer = undefined;
    this.autosave();
    this.refresh();
  }

  private replace(project: LocationProject): void {
    this.cancelGesture();
    this.history.replace(project);
    if (this.doc.seed !== null) this.seed = this.doc.seed;
    this.levelChanged();
    this.fit();
  }

  private traverseHistory(direction: 'undo' | 'redo'): void {
    this.cancelGesture();
    const previous = this.doc;
    const previousProject = this.history.project;
    this.history[direction]();
    if (
      this.doc === previous &&
      this.history.project.levels === previousProject.levels &&
      this.history.project.stairLinks === previousProject.stairLinks
    )
      return;
    this.levelChanged();
    if (this.doc.width !== previous.width || this.doc.height !== previous.height) this.fit();
  }

  private load(): LocationProject {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) return decodeProject(saved);
    } catch {
      this.saved = false;
    }
    return generateProject('forest', 34, 24, 'mosswood');
  }

  private autosave(): void {
    try {
      const text = encodeProject(this.history.project);
      if (text.length > projectFileLimit) throw new Error('This project file is too large.');
      localStorage.setItem(storageKey, text);
      this.saved = true;
    } catch {
      this.saved = false;
    }
  }

  private filenamePart(value: string, fallback: string): string {
    return (
      value
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || fallback
    );
  }

  private download(blob: Blob, extension: string, name = this.doc.name): void {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = this.filenamePart(name, 'location') + extension;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private notify(message: string): void {
    this.message = message;
    clearTimeout(this.messageTimer);
    this.messageTimer = setTimeout(() => {
      this.message = '';
      this.changes.markForCheck();
    }, 4200);
    this.changes.markForCheck();
  }

  private screenPoint(event: MouseEvent): Point {
    const rect = this.host.nativeElement.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  private onMap(point: Point): boolean {
    return point.x >= 0 && point.x < this.doc.width && point.y >= 0 && point.y < this.doc.height;
  }

  private clamp(point: Point, inset = 0): Point {
    return {
      x: Math.max(inset, Math.min(this.doc.width - inset, point.x)),
      y: Math.max(inset, Math.min(this.doc.height - inset, point.y)),
    };
  }

  private cell(point: Point): Point {
    const clamped = this.clamp(point, 0.00001);
    return { x: Math.floor(clamped.x), y: Math.floor(clamped.y) };
  }

  private snapPropPoint(point: Point): Point {
    if (!this.propSnapping) return this.clamp(point);
    const cell = this.cell(point);
    return { x: cell.x + 0.5, y: cell.y + 0.5 };
  }

  private id(): string {
    return crypto.randomUUID();
  }
}
