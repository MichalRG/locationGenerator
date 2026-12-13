import {
  animalsSpriteFamilies,
  importedCreatureCatalog,
  monstersSpriteFamilies,
  peopleSpriteFamilies,
} from './imported-creature-catalog';
import {
  anvilSprites,
  archeryTargetSprites,
  armourStandSprites,
  beerSprites,
  breadRollSprites,
  breadSprites,
  bridgeSprites,
  candleSconceSprites,
  chairSprites,
  chapelAltarSprites,
  cropSprites,
  farmyardSprites,
  fenceSprites,
  fishingGearSprites,
  flourSprites,
  forestFloorSprites,
  graveSprites,
  marketStallSprites,
  pavementGrateSprites,
  prisonFixtureSprites,
  seaAltarSprites,
  statueSprites,
  tentSprites,
  topDownFenceSprites,
  trainingDummySprites,
  treeSprites,
  trophySprites,
  wagonSprites,
  waterBucketSprites,
  weaponRackSprites,
  whetstoneSprites,
} from './imported-prop-catalog';
import { interiorCatalog } from './interior-sprites';

type Listing = readonly [name: string, width: number, height: number];

export const stoneGatehouseStyles = {
  'stone-gatehouse': { barred: true, towers: true },
  'open-stone-gatehouse': { barred: false, towers: true },
  'barred-stone-gate': { barred: true, towers: false },
  'open-stone-gate': { barred: false, towers: false },
} as const;
export type StoneGatehouseKind = keyof typeof stoneGatehouseStyles;
export const stoneGatehouseKinds = Object.keys(stoneGatehouseStyles) as StoneGatehouseKind[];

export function isStoneGatehouseKind(kind: string): kind is StoneGatehouseKind {
  return Object.hasOwn(stoneGatehouseStyles, kind);
}

export const outdoorCatalog = {
  'hanging-lantern-post': ['Hanging lantern post', 0.79, 1.03],
  'stone-gatehouse': ['Barred stone gatehouse', 4.8, 2.8],
  'open-stone-gatehouse': ['Open stone gatehouse', 4.8, 2.8],
  'barred-stone-gate': ['Barred stone gate without towers', 3.2, 2.8],
  'open-stone-gate': ['Open stone gate without towers', 3.2, 2.8],
  'round-stone-tower': ['Round stone tower', 2.45, 2.45],
  'collapsed-rubble': ['Collapsed rubble', 0.94, 1.12],
  lighthouse: ['Lighthouse', 2.08, 2.08],
  'lighthouse-beacon': ['Lighthouse beacon', 0.74, 0.74],
  'cargo-barge': ['Cargo barge', 6.28, 1.95],
  'dock-crane': ['Wooden dock crane', 3.83, 2.49],
  'dock-piling': ['Wooden dock piling', 0.39, 0.39],
  'wooden-boat-frame': ['Wooden boat frame', 4.5, 1.5],
  'river-wall-grate': ['Iron river wall grate', 3.12, 1.02],
  statue: ['Statue', 0.8, 0.88],
  'wooden-fence': ['Wooden fence', 2, 0.22],
  'stone-fence': ['Stone fence', 2, 0.35],
  'flower-bed': ['Flower bed', 1.65, 0.88],
  'stone-bordered-flower-bed': ['Stone-bordered flower bed', 1.65, 0.73],
  'round-flower-planter': ['Round flower planter', 1.18, 1.1],
  clothesline: ['Clothesline', 2.45, 0.54],
  'firewood-pile': ['Firewood pile', 1.02, 0.68],
  'wooden-dog-house': ['Wooden dog house', 1.05, 1.66],
  'mossy-tree-stump': ['Mossy tree stump with mushrooms', 1.06, 1.07],
  'red-banner': ['Crimson', 0.92, 0.41],
  'blue-banner': ['Blue', 0.92, 0.41],
  'green-banner': ['Green', 0.92, 0.41],
  'gold-banner': ['Gold', 0.92, 0.41],
  'wheat-field': ['Wheat field', 2.85, 2.4],
  'corn-field': ['Corn field', 2.85, 2.4],
  'cabbage-field': ['Cabbage field', 2.85, 2.4],
  'carrot-field': ['Carrot field', 2.85, 2.4],
  'pumpkin-field': ['Pumpkin field', 2.85, 2.4],
  haystack: ['Haystack', 1.03, 0.86],
  'loose-hay': ['Hay with scattered straw', 1.15, 1.02],
  'staked-haystack': ['Haystack with wooden stake', 1.03, 1.02],
  scarecrow: ['Scarecrow', 1, 0.78],
  beehive: ['Beehive', 0.7, 0.65],
  wildflowers: ['Wildflowers', 0.77, 0.65],
  poppies: ['Poppies', 0.75, 0.61],
  lavender: ['Lavender', 0.69, 0.71],
  reeds: ['Reeds', 0.8, 0.78],
  'round-fountain': ['Round courtyard fountain', 1.75, 1.75],
  'octagonal-fountain': ['Octagonal plaza fountain', 2.45, 2.45],
  headstone: ['Headstone grave', 0.73, 1.31],
  'cross-grave': ['Cross grave', 0.73, 1.31],
  'grave-slab': ['Stone slab', 0.76, 1.32],
  ...wagonSprites,
  ...treeSprites,
  ...graveSprites,
  ...statueSprites,
  ...cropSprites,
  ...bridgeSprites,
  ...farmyardSprites,
  ...fenceSprites,
  ...fishingGearSprites,
  ...tentSprites,
  ...marketStallSprites,
  ...pavementGrateSprites,
  ...forestFloorSprites,
  ...topDownFenceSprites,
  ...trainingDummySprites,
  ...archeryTargetSprites,
} as const satisfies Record<string, Listing>;

export const householdCatalog = {
  ...interiorCatalog,
  'stone-pillar': ['Stone pillar', 0.83, 0.83],
  'holy-water-basin': ['Holy water basin', 0.72, 0.72],
  'offering-box': ['Offering box', 0.7, 0.51],
  'tactical-map': ['Tactical map', 0.93, 0.62],
  'castle-telescope': ['Brass telescope', 1.32, 0.92],
  'potion-rack': ['Potion rack', 0.85, 0.42],
  'falcon-perch': ['Falcon perch', 0.82, 0.62],
  'gate-winch': ['Gate winch', 1.09, 0.84],
  'ceiling-chandelier': ['Iron candle chandelier', 1.26, 1.26],
  cupboard: ['Cupboard', 1.08, 0.64],
  cradle: ['Cradle', 0.73, 1.19],
  chimney: ['Chimney', 0.87, 0.78],
  plate: ['Plate', 0.32, 0.32],
  cutlery: ['Cutlery', 0.28, 0.38],
  'cooking-pot': ['Cooking pot', 0.49, 0.4],
  'stone-oven': ['Stone oven', 1.42, 1.2],
  'bread-oven': ['Stone bread oven', 1.42, 1.31],
  'water-bucket': ['Water bucket', 0.43, 0.46],
  'hanging-herbs': ['Hanging herbs', 0.55, 0.45],
  'herb-drying-rack': ['Herb drying rack', 2.15, 0.55],
  'flour-sack': ['Flour sack', 0.54, 0.7],
  'bread-loaf': ['Bread loaf', 0.48, 0.31],
  'cheese-wheel': ['Cheese wheel', 0.34, 0.34],
  'wine-bottle': ['Wine bottle', 0.33, 0.33],
  candle: ['Candle', 0.22, 0.22],
  'square-lantern': ['Square lantern', 0.45, 0.45],
  'wall-lantern': ['Wall lantern', 0.42, 0.58],
  'ceiling-lamp': ['Ceiling lamp', 0.44, 0.44],
  'magical-crystal': ['Magical crystal', 0.62, 0.66],
  brazier: ['Brazier', 0.68, 0.68],
  carpet: ['Carpet', 1.63, 2.34],
  curtains: ['Curtains', 0.96, 0.33],
  'religious-symbol': ['Religious symbol', 0.47, 0.62],
  'sacrificial-altar': ['Sacrificial altar', 1.82, 1.12],
  'sun-emblem': ['Sun emblem', 0.47, 0.62],
  'moon-emblem': ['Moon emblem', 0.47, 0.62],
  book: ['Book', 0.43, 0.49],
  scroll: ['Scroll', 0.56, 0.32],
  parchment: ['Parchment', 0.4, 0.5],
  'inkpot-quill': ['Inkpot and quill', 0.41, 0.32],
  'coin-purse': ['Coin purse', 0.31, 0.41],
  backpack: ['Backpack', 0.54, 0.66],
  boots: ['Boots', 0.52, 0.55],
  'clothing-pile': ['Clothing pile', 0.69, 0.6],
  broom: ['Broom', 0.34, 1.11],
  ladder: ['Ladder', 0.53, 1.86],
  rope: ['Rope', 0.46, 0.44],
  hammer: ['Hammer', 0.34, 0.61],
  shovel: ['Shovel', 0.36, 1.05],
  scythe: ['Scythe', 0.7, 1.35],
  washbasin: ['Washbasin', 0.71, 0.58],
  'wooden-bathtub': ['Wooden bathtub', 0.91, 1.55],
  'chamber-pot': ['Chamber pot', 0.36, 0.4],
  'sewing-kit': ['Sewing kit', 0.51, 0.39],
  'spinning-wheel': ['Spinning wheel', 0.78, 0.97],
  loom: ['Loom', 1.18, 1.36],
  cobweb: ['Corner cobweb', 0.92, 0.92],
  dust: ['Floor dust', 1.47, 1.2],
  'treasure-pile': ['Treasure pile', 0.85, 0.72],
  'treasure-hoard': ['Treasure hoard', 1.47, 1.15],
  ...trophySprites,
  ...prisonFixtureSprites,
  ...chapelAltarSprites,
  ...seaAltarSprites,
  ...chairSprites,
  ...candleSconceSprites,
  ...beerSprites,
  ...breadSprites,
  ...breadRollSprites,
  ...flourSprites,
  ...anvilSprites,
  ...whetstoneSprites,
  ...waterBucketSprites,
  ...weaponRackSprites,
  ...armourStandSprites,
} as const satisfies Record<string, Listing>;

const horseSize = [0.84, 1.71] as const;
const sheepSize = [0.68, 0.91] as const;
const pigSize = [0.57, 0.94] as const;
const chickenSize = [0.38, 0.55] as const;

function creatureVariants<const Names extends Record<string, string>>(
  name: string,
  width: number,
  height: number,
  names: Names,
) {
  const kinds = Object.keys(names) as (keyof Names & string)[];
  const catalog = {} as Record<(typeof kinds)[number], Listing>;
  for (const kind of kinds) catalog[kind] = [names[kind], width, height];
  return { name, kinds, catalog };
}

const dogs = creatureVariants('Dog', 0.49, 0.86, {
  dog: 'Dog',
  'black-dog': 'Black dog',
  'white-dog': 'White dog',
  'spotted-dog': 'Spotted dog',
  'golden-dog': 'Golden dog',
});

const bees = creatureVariants('Bees', 0.42, 0.41, {
  bee: 'Bee with spread wings',
  'bee-tucked-wings': 'Bee with tucked wings',
  'bee-swept-wings': 'Bee with swept wings',
});

const villagers = creatureVariants('Villager', 0.56, 0.64, {
  villager: 'Villager',
  'hooded-farmer': 'Hooded farmer with pitchfork',
  'farmer-with-hoe': 'Farmer with hoe',
  'farmer-with-spade': 'Farmer with spade',
  'blue-farmer': 'Blue farmer with straw hat',
});

const merchants = creatureVariants('Merchant', 0.61, 0.73, {
  merchant: 'Merchant',
  'green-merchant': 'Green merchant with ledger',
  'merchant-with-coins': 'Blue merchant with coin purse',
  'blue-merchant': 'Blue merchant with cap',
  'purple-merchant': 'Purple merchant with sack',
  'brown-merchant': 'Brown merchant with cap',
});

const guards = creatureVariants('Guard', 0.67, 0.73, {
  guard: 'Guard',
  'red-dark-knight': 'Red knight in dark armour',
  'blue-steel-knight': 'Blue knight in steel armour',
  'blue-dark-knight': 'Blue knight in dark armour',
  'green-axe-knight': 'Green knight with axe',
  'green-spear-knight': 'Green knight with spear',
  'green-plume-knight': 'Green knight with plume and spear',
  'gold-plume-knight': 'Gold knight with plume and spear',
  'gold-spear-knight': 'Gold knight with spear',
  'gold-sword-knight': 'Gold knight with sword',
});

const travellers = creatureVariants('Traveller', 0.64, 0.72, {
  traveller: 'Traveller',
  'brown-traveller': 'Brown traveller with hat and staff',
  'grey-traveller': 'Grey hooded traveller with backpack',
  'green-traveller': 'Green hooded traveller with backpack',
  'blue-traveller': 'Blue traveller with backpack and staff',
  'blue-cloak-traveller': 'Blue cloaked traveller with staff',
  'red-cloak-traveller': 'Red cloaked traveller with staff',
  'red-hooded-traveller': 'Red hooded traveller with staff',
});

const warriors = creatureVariants('Warrior', 0.9, 0.8, {
  'viking-warrior': 'Viking warrior',
  'fur-clad-axeman': 'Fur-clad axeman',
  'blue-swordsman': 'Blue swordsman with lion shield',
  'braided-raider': 'Braided raider with axe',
  'red-swordsman': 'Red swordsman with heraldic shield',
  'woodland-swordsman': 'Woodland swordsman with tree shield',
  'tattooed-hammer-warrior': 'Tattooed warrior with hammer',
  'red-spearman': 'Red spearman with cross shield',
  'quilted-mace-warrior': 'Quilted warrior with mace',
  'winged-helmet-raider': 'Winged helmet raider with axe',
  'plumed-swordsman': 'Plumed swordsman with lion shield',
  'green-axeman': 'Green axeman with stag shield',
  'hooded-spearman': 'Dark hooded spearman',
  'topknot-raider': 'Topknot raider with axe',
  'white-swordsman': 'White swordsman with cross shield',
  'sun-shield-warrior': 'Red mace warrior with sun shield',
  'wolf-cloak-spearman': 'Wolf cloak spearman',
});

export const creatureCatalog = {
  horse: ['Horse', ...horseSize],
  'black-horse': ['Black horse', ...horseSize],
  'white-horse': ['White horse', ...horseSize],
  'chestnut-horse': ['Chestnut horse', ...horseSize],
  cow: ['Cow', 0.86, 1.46],
  sheep: ['Sheep', ...sheepSize],
  'black-sheep': ['Black sheep', ...sheepSize],
  'tan-sheep': ['Tan sheep', ...sheepSize],
  pig: ['Pig', ...pigSize],
  'spotted-pig': ['Spotted pig', ...pigSize],
  chicken: ['Chicken', ...chickenSize],
  'white-chicken': ['White chicken', ...chickenSize],
  'black-chicken': ['Black chicken', ...chickenSize],
  'golden-chicken': ['Golden chicken', ...chickenSize],
  ...dogs.catalog,
  ...bees.catalog,
  ...villagers.catalog,
  ...merchants.catalog,
  ...guards.catalog,
  ...travellers.catalog,
  ...warriors.catalog,
  ...importedCreatureCatalog,
} as const satisfies Record<string, Listing>;

export const catalog = { ...outdoorCatalog, ...householdCatalog, ...creatureCatalog } as const;
export type CatalogKind = keyof typeof catalog;
export type OutdoorKind = keyof typeof outdoorCatalog;
export type HouseholdKind = keyof typeof householdCatalog;
export type CreatureKind = keyof typeof creatureCatalog;
const animalFamilies = [
  { name: 'Horse', kinds: ['horse', 'black-horse', 'white-horse', 'chestnut-horse'] },
  { name: 'Sheep', kinds: ['sheep', 'black-sheep', 'tan-sheep'] },
  { name: 'Pig', kinds: ['pig', 'spotted-pig'] },
  { name: 'Chicken', kinds: ['chicken', 'white-chicken', 'black-chicken', 'golden-chicken'] },
  dogs,
  bees,
  ...animalsSpriteFamilies,
] as const;
const peopleFamilies = [
  villagers,
  merchants,
  guards,
  travellers,
  warriors,
  ...peopleSpriteFamilies,
] as const;
export const creatureFamilies: readonly {
  name: string;
  kinds: readonly CreatureKind[];
}[] = [...animalFamilies, ...peopleFamilies, ...monstersSpriteFamilies];
function familyKinds(families: typeof creatureFamilies): CreatureKind[] {
  return families.flatMap(({ kinds }) => [...kinds]);
}
export const creatureSections = [
  { name: 'Animals', kinds: [...familyKinds(animalFamilies), 'cow'] },
  { name: 'People', kinds: familyKinds(peopleFamilies) },
  { name: 'Monsters', kinds: familyKinds(monstersSpriteFamilies) },
] as const;
export const fieldKinds = [
  'wheat-field',
  'corn-field',
  'cabbage-field',
  'carrot-field',
  'pumpkin-field',
] as const;
export type FieldKind = (typeof fieldKinds)[number];
export function isField(kind: string): kind is FieldKind | keyof typeof cropSprites {
  return fieldKinds.some((field) => field === kind) || Object.hasOwn(cropSprites, kind);
}
export const outdoorKinds = Object.keys(outdoorCatalog) as OutdoorKind[];
export const householdKinds = Object.keys(householdCatalog) as HouseholdKind[];
export const creatureKinds = Object.keys(creatureCatalog) as CreatureKind[];
export const catalogKinds = Object.keys(catalog) as CatalogKind[];

export function isCatalogKind(kind: string): kind is CatalogKind {
  return Object.hasOwn(catalog, kind);
}

export function isOutdoorKind(kind: CatalogKind): kind is OutdoorKind {
  return Object.hasOwn(outdoorCatalog, kind);
}

export function isCreatureKind(kind: CatalogKind): kind is CreatureKind {
  return Object.hasOwn(creatureCatalog, kind);
}
