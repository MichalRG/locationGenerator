export const pavementGrateSprites = {
  'pavement-grate': ['Square pavement grate', 0.8, 0.56],
  'vertical-pavement-grate': ['Vertical-bar pavement grate', 0.73, 0.57],
  'horizontal-pavement-grate': ['Horizontal-bar pavement grate', 0.82, 0.56],
  'lattice-pavement-grate': ['Lattice pavement grate', 0.82, 0.56],
  'debris-pavement-grate': ['Square grate with debris', 0.8, 0.57],
  'mossy-pavement-grate': ['Mossy pavement grate', 0.75, 0.57],
  'overgrown-pavement-grate': ['Overgrown pavement grate', 0.78, 0.57],
  'timber-pavement-grate': ['Lattice grate with loose timber', 0.85, 0.57],
} as const;

export const pavementGrateKinds = Object.keys(
  pavementGrateSprites,
) as (keyof typeof pavementGrateSprites)[];

export function isPavementGrate(kind: string): kind is keyof typeof pavementGrateSprites {
  return Object.hasOwn(pavementGrateSprites, kind);
}

export const wagonSprites = {
  'open-wooden-wagon': ['Open wooden wagon', 1.15, 1.86],
  'canvas-covered-wagon': ['Canvas-covered wagon', 1.24, 2.12],
  'provision-wagon': ['Provision wagon', 1.24, 2.1],
  'hay-wagon': ['Hay wagon', 1.24, 2.1],
  'produce-wagon': ['Produce wagon', 1.24, 2.1],
  'smiths-wagon': ["Smith's wagon", 1.24, 2.1],
  'timber-wagon': ['Timber wagon', 1.24, 2.1],
  'caged-wagon': ['Caged wagon', 1.24, 2.1],
} as const;

export const trophySprites = {
  'stag-trophy': ['Stag trophy', 1.04, 0.94],
  'antelope-trophy': ['Antelope trophy', 0.52, 0.86],
  'moose-trophy': ['Moose trophy', 1.3, 0.96],
  'boar-trophy': ['Boar trophy', 0.62, 0.88],
  'wolf-trophy': ['Wolf trophy', 0.57, 0.86],
  'bear-trophy': ['Bear trophy', 0.68, 0.91],
  'lynx-trophy': ['Lynx trophy', 0.59, 0.72],
  'fox-trophy': ['Fox trophy', 0.57, 0.72],
  'badger-trophy': ['Badger trophy', 0.56, 0.72],
  'otter-trophy': ['Otter trophy', 0.56, 0.72],
  'beaver-trophy': ['Beaver trophy', 0.58, 0.72],
  'eagle-trophy': ['Eagle trophy', 0.58, 0.72],
  'ram-trophy': ['Ram trophy', 0.82, 0.8],
  'ibex-trophy': ['Ibex trophy', 0.74, 0.86],
  'bull-skull-trophy': ['Bull skull trophy', 0.89, 0.8],
  'mounted-antlers': ['Mounted antlers', 0.88, 0.75],
  'hanging-pelts': ['Hanging fox and wolf pelts', 0.79, 0.97],
  'feather-trophy': ['Feather trophy', 0.63, 0.8],
} as const;

export const treeSprites = {
  'green-canopy': ['Green canopy tree', 1.55, 1.53],
  'golden-canopy': ['Golden autumn tree', 1.48, 1.46],
  'orange-canopy': ['Orange autumn tree', 1.52, 1.57],
  'scarlet-canopy': ['Scarlet autumn tree', 1.55, 1.57],
  'white-blossom-tree': ['White blossom tree', 1.57, 1.56],
  'bare-tree': ['Bare tree', 1.55, 1.58],
  'open-canopy': ['Open canopy tree', 1.53, 1.54],
  'dense-green-canopy': ['Dense green canopy tree', 1.56, 1.54],
  'willow-canopy': ['Weeping willow', 1.5, 1.63],
  'silver-leaf-canopy': ['Silver-leaf tree', 1.52, 1.53],
  'yellow-green-canopy': ['Yellow-green canopy tree', 1.49, 1.53],
  'pink-blossom-tree': ['Pink blossom tree', 1.65, 1.67],
  'pine-canopy': ['Spread pine tree', 1.56, 1.54],
  'blue-spruce-canopy': ['Blue spruce', 1.47, 1.6],
  'round-pine-canopy': ['Round pine tree', 1.51, 1.53],
  'old-oak-canopy': ['Old oak canopy', 1.52, 1.6],
  'fruiting-canopy': ['Orchard tree with fruit', 1.48, 1.54],
  'fallen-tree': ['Fallen tree', 1.48, 1.44],
} as const;

export const graveSprites = {
  'rounded-stone-grave': ['Rounded stone grave', 0.74, 1.48],
  'daisy-grave': ['Daisy grave', 0.77, 1.48],
  'boulder-grave': ['Boulder grave', 0.8, 1.47],
  'ivy-arch-grave': ['Ivy arch grave', 0.78, 1.48],
  'standing-stone-grave': ['Standing stone grave', 0.78, 1.54],
  'lavender-grave': ['Lavender grave', 0.78, 1.48],
  'cracked-stone-grave': ['Cracked stone grave', 0.79, 1.5],
  'ivy-pedestal-grave': ['Ivy pedestal grave', 0.79, 1.5],
  'lilies-grave': ['Fresh grave with lilies', 0.79, 1.39],
  'mossy-stone-grave': ['Mossy stone grave', 0.73, 1.67],
} as const;

export const statueSprites = {
  'hooded-statue': ['Hooded statue', 0.82, 0.91],
  'sword-knight-statue': ['Sword knight statue', 0.82, 0.93],
  'angel-statue': ['Angel statue', 1, 0.96],
  'lion-statue': ['Lion statue', 0.83, 0.92],
  'stag-statue': ['Stag statue', 0.89, 1.02],
  'mage-statue': ['Mage statue', 0.89, 0.94],
  'fur-knight-statue': ['Fur-cloaked knight statue', 0.88, 0.95],
  'scholar-statue': ['Scholar statue', 0.9, 0.95],
  'dragon-statue': ['Dragon statue', 0.93, 0.97],
  'wolf-statue': ['Wolf statue', 0.86, 0.98],
  'orb-statue': ['Orb statue', 0.88, 1.02],
  'griffin-statue': ['Griffin statue', 1.05, 0.95],
  'stone-obelisk': ['Stone obelisk', 0.8, 1.06],
  'standard-bearer-statue': ['Standard-bearer statue', 1.03, 1.04],
  'stone-fountain': ['Stone fountain', 1.19, 1.34],
} as const;

const plotSize = [2.4, 2.8] as const;

export const cropSprites = {
  'leaf-lettuce-plot': ['Leaf lettuce plot', ...plotSize],
  'cabbage-plot': ['Cabbage plot', ...plotSize],
  'head-lettuce-plot': ['Head lettuce plot', ...plotSize],
  'beetroot-plot': ['Beetroot plot', ...plotSize],
  'carrot-plot': ['Carrot plot', ...plotSize],
  'onion-plot': ['Onion plot', ...plotSize],
  'tomato-plot': ['Tomato plot', ...plotSize],
  'bean-plot': ['Bean plot', ...plotSize],
  'pumpkin-plot': ['Pumpkin plot', ...plotSize],
  'corn-plot': ['Corn plot', ...plotSize],
  'strawberry-plot': ['Strawberry plot', ...plotSize],
  'turnip-plot': ['Turnip plot', ...plotSize],
  'ripe-wheat-plot': ['Ripe wheat plot', ...plotSize],
  'green-wheat-plot': ['Green wheat plot', ...plotSize],
  'sunflower-plot': ['Sunflower plot', ...plotSize],
  'lavender-plot': ['Lavender plot', ...plotSize],
  'herb-plot': ['Herb plot', ...plotSize],
  'daisy-plot': ['Daisy plot', ...plotSize],
} as const;

export const bridgeSprites = {
  'timber-deck-bridge': ['Timber deck bridge', 4.65, 2.6],
  'broken-plank-bridge': ['Broken plank bridge', 4.65, 2.35],
  'rope-rail-bridge': ['Rope rail bridge', 4.65, 2.24],
  'reinforced-wooden-bridge': ['Reinforced wooden bridge', 4.65, 2.58],
  'log-bridge': ['Log bridge', 4.65, 2.4],
  'flagstone-bridge': ['Flagstone bridge', 4.65, 2.35],
  'mossy-flagstone-bridge': ['Mossy flagstone bridge', 4.65, 2.4],
  'cobblestone-bridge': ['Cobblestone bridge', 4.65, 2.5],
  'banner-stone-bridge': ['Stone bridge with banners', 4.65, 2.6],
  'ruined-stone-bridge': ['Ruined stone bridge', 4.65, 2.48],
} as const;

export const farmyardSprites = {
  'straw-scarecrow': ['Straw scarecrow', 1.24, 1.02],
  'straw-apiary': ['Straw beehive on stand', 0.94, 0.92],
} as const;

export const fenceSprites = {
  'split-rail-fence': ['Split-rail fence', 2, 0.82],
  'long-split-rail-fence': ['Long split-rail fence', 3.14, 0.81],
  'split-rail-fence-corner': ['Split-rail fence corner', 1.28, 1.4],
  'wooden-gate': ['Wooden gate', 2.13, 0.96],
  'wattle-fence': ['Wattle fence', 2, 0.88],
  'long-wattle-fence': ['Long wattle fence', 3.14, 0.88],
  'wattle-fence-corner': ['Wattle fence corner', 1.28, 1.31],
  'wattle-gate': ['Wattle gate', 2.13, 1.03],
  'fieldstone-fence': ['Fieldstone fence', 2, 0.75],
  'long-fieldstone-fence': ['Long fieldstone fence', 3.14, 0.8],
  'fieldstone-fence-corner': ['Fieldstone fence corner', 1.28, 1.29],
  'stone-post-gate': ['Stone-post gate', 2.13, 0.87],
  'picket-fence': ['Picket fence', 2, 0.99],
  'long-picket-fence': ['Long picket fence', 3.14, 0.98],
  'picket-fence-corner': ['Picket fence corner', 1.28, 1.45],
  'double-picket-gate': ['Double picket gate', 2.13, 1.03],
} as const;

export const chairSprites = {
  'plank-chair': ['Plank chair', 0.6, 0.69],
  'rush-seat-chair': ['Rush-seat chair', 0.6, 0.72],
  'red-cushion-chair': ['Red cushion chair', 0.6, 0.73],
  'red-armchair': ['Red armchair', 0.69, 0.78],
  'red-tufted-armchair': ['Red tufted armchair', 0.68, 0.87],
  'gilded-throne': ['Gilded throne', 0.87, 1.1],
  'stone-throne': ['Stone throne', 0.85, 1.14],
  'small-round-wooden-stool': ['Small round wooden stool', 0.48, 0.5],
  'round-wooden-stool': ['Round wooden stool', 0.54, 0.56],
  'red-round-stool': ['Round red cushion stool', 0.54, 0.55],
  'square-plank-stool': ['Square plank stool', 0.51, 0.55],
  'green-tufted-stool': ['Green tufted stool', 0.56, 0.55],
  'folding-leather-stool': ['Folding leather stool', 0.59, 0.55],
  'wolf-fur-chair': ['Wolf fur chair', 0.76, 0.76],
  'sheepskin-chair': ['Sheepskin chair', 0.76, 0.75],
  'curved-wooden-chair': ['Curved wooden chair', 0.7, 0.74],
  'green-cushion-chair': ['Green cushion chair', 0.64, 0.75],
  'blue-studded-chair': ['Blue studded chair', 0.7, 0.78],
  'lattice-back-chair': ['Lattice-back chair', 0.63, 0.76],
  'gothic-chair': ['Gothic chair', 0.64, 0.96],
  'heraldic-chair': ['Heraldic chair', 0.67, 0.81],
  'wicker-chair': ['Wicker chair', 0.75, 0.84],
} as const;

export const tentSprites = {
  'small-canvas-tent': ['Small canvas tent', 1.65, 1.75],
  'large-canvas-tent': ['Large canvas tent', 1.9, 2.18],
  'striped-pavilion': ['Striped pavilion', 2.45, 2.58],
  'supply-canopy': ['Supply canopy', 2.9, 2.41],
  'canvas-lean-to': ['Canvas lean-to', 2.2, 2.33],
  'pennant-tent': ['Pennant tent', 1.85, 2.25],
  'command-tent': ['Command tent', 2.7, 2.95],
  'three-tent-campsite': ['Three-tent campsite', 4.65, 4.56],
} as const;

export const marketStallSprites = {
  'bakers-stall': ["Baker's market stall", 2.08, 1.79],
  'produce-stall': ['Produce market stall', 2.08, 1.74],
  'cloth-stall': ['Cloth market stall', 2.08, 1.84],
  'armourers-stall': ["Armourer's market stall", 2.08, 1.78],
  'pottery-stall': ['Pottery market stall', 2.08, 1.71],
  'apothecary-stall': ['Apothecary market stall', 2.08, 1.71],
  'flower-stall': ['Flower market stall', 2.08, 1.71],
  'scribes-stall': ["Scribe's market stall", 2.08, 1.71],
  'fishmongers-stall': ["Fishmonger's market stall", 2.08, 1.85],
  'cheesemongers-stall': ["Cheesemonger's market stall", 2.08, 1.84],
  'butchers-stall': ["Butcher's market stall", 2.08, 1.8],
  'provisions-stall': ['Provisions market stall', 2.08, 1.78],
} as const;

export const candleSconceSprites = {
  'brass-candle-sconce': ['Brass candle sconce', 0.49, 0.52],
  'double-candle-sconce': ['Double candle sconce', 0.76, 0.52],
  'triple-candle-sconce': ['Triple candle sconce', 0.97, 0.52],
  'iron-lantern-sconce': ['Iron lantern sconce', 0.49, 0.58],
  'ring-candle-sconce': ['Iron ring candle sconce', 0.5, 0.63],
  'clover-candle-sconce': ['Clover candle sconce', 0.67, 0.64],
  'diamond-candle-sconce': ['Diamond candle sconce', 0.63, 0.65],
  'laurel-candle-sconce': ['Laurel candle sconce', 0.69, 0.75],
  'wooden-candle-sconce': ['Wooden candle sconce', 0.76, 0.55],
  'banner-candle-sconce': ['Banner candle sconce', 0.93, 0.83],
} as const;

export const anvilSprites = {
  'stone-base-anvil': ['Stone-base anvil', 1.2, 1.04],
  'wooden-base-anvil': ['Wooden-base anvil', 1.19, 0.99],
  'anvil-with-tools': ['Anvil with hammer and tongs', 1.5, 1.18],
  'stump-anvil': ['Stump-mounted anvil', 1.15, 1.16],
  'anvil-workstation': ['Anvil workstation', 1.74, 1.43],
  'anvil-with-ingots': ['Anvil with ingots', 1.56, 1.33],
  'reinforced-anvil': ['Reinforced anvil', 1.44, 1.21],
} as const;

export const whetstoneSprites = {
  'hand-crank-grindstone': ['Hand-crank grindstone', 1.34, 1.04],
  'treadle-grindstone': ['Treadle grindstone', 1.3, 1.17],
  'wet-grindstone': ['Wet grindstone with bucket', 1.61, 1.25],
  'cross-braced-grindstone': ['Cross-braced grindstone', 1.05, 1.09],
  'spare-grinding-wheel': ['Spare grinding wheel', 0.69, 0.74],
  'bench-whetstone': ['Bench whetstone', 0.64, 0.37],
  'whetstone-and-strop': ['Whetstone and strop', 0.72, 0.57],
} as const;

export const waterBucketSprites = {
  'bail-handle-bucket': ['Metal-handled water bucket', 0.52, 0.58],
  'rope-handle-bucket': ['Rope-handled water bucket', 0.53, 0.57],
  'iron-water-bucket': ['Iron water bucket', 0.53, 0.58],
  'spilling-water-bucket': ['Spilling water bucket', 0.49, 0.61],
  'leaf-water-bucket': ['Water bucket with leaves', 0.51, 0.59],
  'rag-water-bucket': ['Water bucket with rag', 0.52, 0.57],
  'weathered-water-bucket': ['Weathered water bucket', 0.51, 0.59],
  'ladle-water-bucket': ['Water bucket with ladle', 0.49, 0.61],
} as const;

export const anvilKinds = Object.keys(anvilSprites) as (keyof typeof anvilSprites)[];
export const whetstoneKinds = Object.keys(whetstoneSprites) as (keyof typeof whetstoneSprites)[];
export const waterBucketKinds = Object.keys(
  waterBucketSprites,
) as (keyof typeof waterBucketSprites)[];

export const weaponRackSprites = {
  'sword-display-rack': ['Sword rack', 1.18, 1.16],
  'mixed-weapon-rack': ['Mixed weapon rack', 1.05, 1.37],
  'bow-display-rack': ['Bow rack', 1.13, 1.23],
  'quiver-display-rack': ['Quiver rack', 1.14, 1.13],
  'shield-display-rack': ['Shield rack', 1.37, 1.01],
  'smith-tool-rack': ['Smith’s tool rack', 1.15, 1.2],
  'polearm-display-rack': ['Polearm rack', 1.02, 1.37],
  'crossbow-display-rack': ['Crossbow rack', 1.33, 1.03],
} as const;

export const armourStandSprites = {
  'empty-armour-stand': ['Empty wooden armour stand', 0.78, 1.28],
  'padded-armour-stand': ['Padded armour stand', 0.98, 1.28],
  'chainmail-armour-stand': ['Chainmail armour stand', 0.96, 1.28],
  'plate-armour-stand': ['Plate armour stand', 0.97, 1.28],
  'heraldic-armour-stand': ['Heraldic armour stand', 0.9, 1.35],
  'cloaked-armour-stand': ['Cloaked armour stand', 0.92, 1.35],
  'guard-armour-stand': ['Guard armour stand', 0.91, 1.4],
  'fur-armour-stand': ['Fur-lined armour stand', 0.93, 1.35],
} as const;

export const weaponRackKinds = Object.keys(weaponRackSprites) as (keyof typeof weaponRackSprites)[];
export const armourStandKinds = Object.keys(
  armourStandSprites,
) as (keyof typeof armourStandSprites)[];

export const breadSprites = {
  'rustic-boule': ['Rustic round loaf', 0.42, 0.39],
  'sliced-boule-board': ['Sliced round loaf on a breadboard', 0.7, 0.58],
  baguette: ['Baguette', 0.55, 0.42],
  'rustic-roll-basket': ['Linen-lined bread basket', 0.78, 0.71],
  'baguette-crate': ['Crate of baguettes', 0.78, 0.9],
  'seeded-loaf': ['Seeded loaf', 0.42, 0.38],
  'sliced-pan-loaf': ['Sliced pan loaf', 0.65, 0.62],
  'bakery-sack': ['Sack of fresh bread', 0.61, 0.65],
} as const;

export const breadRollSprites = {
  'golden-roll-basket': ['Basket of golden rolls', 0.7, 0.68],
  'bread-roll-plate': ['Plate of bread rolls', 0.54, 0.57],
  'bread-roll-sack': ['Sack of bread rolls', 0.57, 0.62],
  'handled-roll-basket': ['Handled basket of bread rolls', 0.65, 0.77],
  'bread-roll-crate': ['Crate of bread rolls', 0.79, 0.65],
  'bread-roll-tray': ['Baking tray of bread rolls', 0.76, 0.59],
  'bread-roll-board': ['Board of bread rolls', 0.61, 0.44],
  'golden-bread-roll': ['Golden bread roll', 0.28, 0.27],
} as const;

export const breadKinds = Object.keys(breadSprites) as (keyof typeof breadSprites)[];
export const breadRollKinds = Object.keys(breadRollSprites) as (keyof typeof breadRollSprites)[];

export const flourSprites = {
  'tied-flour-sack': ['Tied flour sack', 0.59, 0.77],
  'open-flour-sack': ['Open flour sack with scoop', 0.65, 0.87],
  'spilled-flour-sack': ['Spilled flour sack', 0.88, 0.75],
  'flour-sack-crate': ['Crate of flour sacks', 0.87, 1.04],
  'flour-sack-stack': ['Stacked flour sacks', 0.92, 0.86],
  'wooden-flour-tub': ['Wooden flour tub', 0.74, 0.82],
  'flour-sack-bundle': ['Bundle of flour sacks', 1.15, 0.99],
} as const;

export const flourKinds = Object.keys(flourSprites) as (keyof typeof flourSprites)[];

export const chapelAltarSprites = {
  'templar-altar': ['Templar altar', 3.08, 2.66],
  'sun-altar': ['Sun altar', 2.35, 2.51],
  'saint-altar': ['Saint altar', 2.21, 2.53],
  'antler-stone-altar': ['Antler stone altar', 2.55, 2.39],
  'hunters-altar': ['Hunter’s altar', 2.44, 2.11],
  'ivy-altar': ['Ivy altar', 2.43, 2.33],
  'astrolabe-altar': ['Astrolabe altar', 2.21, 2.36],
  'grove-altar': ['Grove altar', 2.47, 2.41],
  'harvest-altar': ['Harvest altar', 2.35, 2.17],
  'crossed-swords-altar': ['Crossed swords altar', 2.35, 2.27],
  'herbal-altar': ['Herbal altar', 2.42, 1.96],
  'crystal-shrine-altar': ['Crystal shrine altar', 2.21, 2.31],
  'horned-skull-altar': ['Horned skull altar', 2.49, 1.98],
} as const;

export const seaAltarSprites = {
  'fishbone-altar': ['Fishbone altar', 2.36, 2.3],
  'starfish-altar': ['Starfish altar', 2.65, 2.25],
  'carved-fish-altar': ['Carved fish altar', 2.36, 2.32],
  'fishhook-altar': ['Fishhook altar', 2.31, 2.33],
  'fishing-trident-altar': ['Fishing trident altar', 2.68, 2.06],
  'catch-offering-altar': ['Catch offering altar', 2.49, 2.29],
  'tide-trident-altar': ['Tide trident altar', 2.73, 1.65],
  'shell-offering-altar': ['Shell offering altar', 2.19, 2.16],
  'sea-bones-altar': ['Sea bones altar', 2.76, 1.6],
  'wavecrest-altar': ['Wavecrest altar', 2.58, 1.65],
  'compass-rose-altar': ['Compass rose altar', 2.56, 2.04],
  'driftwood-altar': ['Driftwood altar', 2.56, 1.82],
  'whale-tail-altar': ['Whale tail altar', 2.63, 1.65],
  'stone-tide-altar': ['Stone tide altar', 2.23, 2.15],
  'lighthouse-altar': ['Lighthouse altar', 2.65, 1.64],
} as const;
export const chapelAltarKinds = Object.keys(
  chapelAltarSprites,
) as (keyof typeof chapelAltarSprites)[];
export const seaAltarKinds = Object.keys(seaAltarSprites) as (keyof typeof seaAltarSprites)[];

export const fishingGearSprites = {
  'fishing-net-posts': ['Fishing net on posts', 1.8, 1.24],
  'fishing-net-rack': ['Fishing net drying rack', 2, 1.16],
  'bundled-fishing-net': ['Bundled fishing net', 0.87, 0.84],
  'spread-fishing-net': ['Spread fishing net', 1.76, 0.8],
  'hoop-fishing-net': ['Hoop fishing net', 0.94, 0.94],
  'rolled-fishing-nets': ['Rolled fishing nets', 1.04, 0.75],
  'fish-trap': ['Fish trap', 0.55, 0.96],
  'woven-fish-trap': ['Woven fish trap', 0.56, 0.96],
  'fishing-supplies': ['Crates and net', 1.45, 0.94],
  'tangled-fishing-net': ['Tangled fishing net', 1.33, 0.8],
} as const;

export const fishingGearKinds = Object.keys(
  fishingGearSprites,
) as (keyof typeof fishingGearSprites)[];

export const trainingDummySprites = {
  'straw-training-dummy': ['Straw training dummy', 1.12, 1.27],
  'bullseye-training-dummy': ['Bullseye training dummy', 1.12, 1.27],
  'padded-training-dummy': ['Padded training dummy', 1.12, 1.27],
  'armoured-training-dummy': ['Armoured training dummy', 1.12, 1.27],
  'straw-cross-braced-dummy': ['Cross-braced straw dummy', 0.96, 1.1],
  'bullseye-cross-braced-dummy': ['Cross-braced bullseye dummy', 0.96, 1.1],
  'padded-cross-braced-dummy': ['Cross-braced padded dummy', 0.96, 1.1],
  'armoured-cross-braced-dummy': ['Cross-braced armoured dummy', 0.96, 1.1],
} as const;

export const archeryTargetSprites = {
  'straw-archery-target': ['Straw archery target', 1.58, 0.55],
  'arrow-struck-archery-target': ['Arrow-struck straw target', 1.58, 0.81],
  'torn-archery-target': ['Torn straw archery target', 1.58, 0.59],
  'wooden-archery-target': ['Wooden archery target', 1.34, 1.18],
  'arrow-struck-wooden-target': ['Arrow-struck wooden target', 1.34, 1.18],
  'triple-archery-target': ['Triple archery target rack', 2.32, 1.23],
} as const;

export const trainingDummyKinds = Object.keys(
  trainingDummySprites,
) as (keyof typeof trainingDummySprites)[];
export const archeryTargetKinds = Object.keys(
  archeryTargetSprites,
) as (keyof typeof archeryTargetSprites)[];

export const beerSprites = {
  'banded-beer-mug': ['Banded beer mug', 0.38, 0.38],
  'wooden-beer-mug': ['Wooden beer mug', 0.38, 0.37],
  'ironbound-beer-mug': ['Ironbound beer mug', 0.38, 0.37],
  'pewter-beer-mug': ['Pewter beer mug', 0.38, 0.37],
  'tapped-ale-barrel': ['Tapped ale barrel', 0.76, 0.96],
  'beer-mug-tray': ['Beer mug tray', 0.8, 0.59],
  'beer-pretzel-tray': ['Beer and pretzel tray', 0.77, 0.77],
  'beer-bottle-set': ['Beer mug and bottle', 0.55, 0.6],
} as const;

export const beerMugKinds = [
  'banded-beer-mug',
  'wooden-beer-mug',
  'ironbound-beer-mug',
  'pewter-beer-mug',
] as const;
export const beerServingKinds = [
  ...beerMugKinds,
  'beer-mug-tray',
  'beer-pretzel-tray',
  'beer-bottle-set',
] as const satisfies readonly (keyof typeof beerSprites)[];

export const forestFloorSprites = {
  'fallen-branch': ['Fallen branch', 1.14, 0.51],
  'mossy-forked-branch': ['Mossy forked branch', 1.16, 0.594],
  'thin-branch': ['Thin branch', 0.92, 0.513],
  'moss-covered-branch': ['Moss-covered branch', 1.43, 0.688],
  'mossy-curved-branch': ['Mossy curved branch', 1.43, 0.857],
  'forked-twig': ['Forked twig', 0.61, 0.531],
  'fallen-mossy-log': ['Fallen mossy log', 1.71, 1.014],
  'amber-leaf-sprig': ['Amber leaf sprig', 0.55, 0.431],
  'large-maple-leaf': ['Large maple leaf', 0.45, 0.545],
  'green-leaf-sprig': ['Green leaf sprig', 0.65, 0.475],
  'maple-leaf-cluster': ['Maple leaf cluster', 0.62, 0.714],
  'scarlet-leaf': ['Scarlet leaf', 0.37, 0.461],
  'dry-maple-leaf': ['Dry maple leaf', 0.42, 0.334],
  'green-leaf-cluster': ['Green leaf cluster', 0.45, 0.471],
  'golden-leaf': ['Golden leaf', 0.22, 0.44],
  'small-golden-leaf': ['Small golden leaf', 0.18, 0.282],
  'amber-leaf': ['Amber leaf', 0.18, 0.249],
  'pine-cone': ['Pine cone', 0.31, 0.366],
  'pine-sprig': ['Pine sprig', 0.49, 0.376],
  acorn: ['Acorn', 0.26, 0.257],
  'small-acorn': ['Small acorn', 0.18, 0.211],
  'spreading-woodland-moss': ['Spreading woodland moss', 1.58, 1.41],
  'dense-woodland-moss': ['Dense woodland moss', 1.3, 0.828],
  'low-woodland-moss': ['Low woodland moss', 1.28, 0.71],
  'rounded-woodland-moss': ['Rounded woodland moss', 1, 0.648],
  'small-woodland-moss': ['Small woodland moss', 0.52, 0.461],
  'tiny-woodland-moss': ['Tiny woodland moss', 0.43, 0.298],
  'woodland-mushrooms': ['Woodland mushrooms', 0.78, 0.62],
  'mossy-pebble-patch': ['Mossy pebble patch', 0.64, 0.43],
  'woodland-moss-boulder': ['Woodland moss boulder', 1.21, 0.878],
  'rounded-moss-boulder': ['Rounded moss boulder', 1, 0.82],
  'maple-forest-floor': ['Maple forest floor', 2.4, 2.387],
  'twig-strewn-forest-floor': ['Twig-strewn forest floor', 2.4, 2.507],
  'leafy-forest-floor': ['Leafy forest floor', 2.4, 2.203],
  'root-covered-forest-floor': ['Root-covered forest floor', 2.4, 2.197],
} as const;

export const topDownFenceSprites = {
  'timber-rail-fence': ['Timber rail fence', 1.692, 0.593],
  'long-timber-rail-fence': ['Long timber rail fence', 3.703, 0.672],
  'upright-timber-rail': ['Upright timber rail', 0.582, 1.428],
  'timber-rail-corner': ['Timber rail corner', 1.462, 1.519],
  'timber-fence-enclosure': ['U-shaped timber enclosure', 3.934, 2.325],
  'timber-fence-junction': ['Timber T-junction', 2.582, 1.559],
  'extended-timber-gate': ['Timber gate with fence wings', 2.571, 0.714],
  'timber-gate': ['Timber gate', 1.615, 0.7],
  'cross-braced-timber-fence': ['Cross-braced timber fence', 1.868, 0.701],
  'woven-timber-fence': ['Woven timber fence', 1.824, 0.701],
  'double-timber-gate': ['Double timber gate', 1.923, 0.722],
  'open-timber-gate': ['Open timber gap', 2.088, 0.558],
  'double-rail-fence': ['Double rail fence', 1.308, 0.686],
  'rising-braced-fence': ['Rising diagonal-braced fence', 1.22, 0.713],
  'long-diagonal-braced-fence': ['Long diagonal-braced fence', 1.549, 0.693],
  'short-diagonal-braced-fence': ['Short diagonal-braced fence', 1.253, 0.68],
  'open-woven-timber-gate': ['Open woven timber gap', 1.703, 0.687],
} as const;

export const forestBranchKinds = [
  'fallen-branch',
  'mossy-forked-branch',
  'thin-branch',
  'moss-covered-branch',
  'mossy-curved-branch',
  'forked-twig',
  'fallen-mossy-log',
] as const;

export const forestLeafAndSeedKinds = [
  'amber-leaf-sprig',
  'large-maple-leaf',
  'green-leaf-sprig',
  'maple-leaf-cluster',
  'scarlet-leaf',
  'dry-maple-leaf',
  'green-leaf-cluster',
  'golden-leaf',
  'small-golden-leaf',
  'amber-leaf',
  'pine-cone',
  'pine-sprig',
  'acorn',
  'small-acorn',
] as const;

export const forestFloorFamilies = [
  { name: 'Branches', kinds: forestBranchKinds },
  { name: 'Leaves and seeds', kinds: forestLeafAndSeedKinds },
  {
    name: 'Moss and mushrooms',
    kinds: [
      'spreading-woodland-moss',
      'dense-woodland-moss',
      'low-woodland-moss',
      'rounded-woodland-moss',
      'small-woodland-moss',
      'tiny-woodland-moss',
      'woodland-mushrooms',
      'mossy-pebble-patch',
      'woodland-moss-boulder',
      'rounded-moss-boulder',
    ],
  },
  {
    name: 'Forest floor',
    kinds: [
      'maple-forest-floor',
      'twig-strewn-forest-floor',
      'leafy-forest-floor',
      'root-covered-forest-floor',
    ],
  },
] as const;

export const topDownFenceKinds = Object.keys(
  topDownFenceSprites,
) as (keyof typeof topDownFenceSprites)[];

export const wagonSpriteKinds = Object.keys(wagonSprites) as (keyof typeof wagonSprites)[];
export const trophyKinds = Object.keys(trophySprites) as (keyof typeof trophySprites)[];
export const treeSpriteKinds = Object.keys(treeSprites) as (keyof typeof treeSprites)[];
export const graveSpriteKinds = Object.keys(graveSprites) as (keyof typeof graveSprites)[];
export const statueSpriteKinds = Object.keys(statueSprites) as (keyof typeof statueSprites)[];
export const cropSpriteKinds = Object.keys(cropSprites) as (keyof typeof cropSprites)[];
export const bridgeSpriteKinds = Object.keys(bridgeSprites) as (keyof typeof bridgeSprites)[];

export const fenceSpriteKinds = Object.keys(fenceSprites) as (keyof typeof fenceSprites)[];
export const chairSpriteKinds = Object.keys(chairSprites) as (keyof typeof chairSprites)[];

export const tentSpriteKinds = Object.keys(tentSprites) as (keyof typeof tentSprites)[];
export const marketStallKinds = Object.keys(
  marketStallSprites,
) as (keyof typeof marketStallSprites)[];

export const candleSconceKinds = Object.keys(
  candleSconceSprites,
) as (keyof typeof candleSconceSprites)[];

export function isCandleSconce(kind: string): kind is keyof typeof candleSconceSprites {
  return Object.hasOwn(candleSconceSprites, kind);
}

export function isWallTrophy(kind: string): kind is keyof typeof trophySprites {
  return Object.hasOwn(trophySprites, kind);
}

export function isWallDecoration(kind: string): boolean {
  return isWallTrophy(kind) || isPrisonFixture(kind);
}

export function isForestGroundCover(kind: string): boolean {
  return (
    Object.hasOwn(forestFloorSprites, kind) &&
    kind !== 'fallen-mossy-log' &&
    kind !== 'woodland-moss-boulder' &&
    kind !== 'rounded-moss-boulder'
  );
}
export const prisonFixtureSprites = {
  'wall-manacles': ['Wall manacles', 1.04, 0.84],
  'wall-chain-swag': ['Hanging wall chains', 1.38, 0.83],
  'hanging-iron-cage': ['Hanging iron cage', 0.85, 1.12],
  'wall-shackled-skeleton': ['Shackled skeleton', 0.88, 1.15],
  'hanging-rope-coils': ['Hanging rope coils', 1.04, 0.96],
  'guard-alarm-bell': ['Guard alarm bell', 0.78, 0.68],
  'guard-sword-rack': ['Wall-mounted sword rack', 1.24, 0.94],
} as const;

export const prisonFixtureKinds = Object.keys(
  prisonFixtureSprites,
) as (keyof typeof prisonFixtureSprites)[];

export function isPrisonFixture(kind: string): kind is keyof typeof prisonFixtureSprites {
  return Object.hasOwn(prisonFixtureSprites, kind);
}
