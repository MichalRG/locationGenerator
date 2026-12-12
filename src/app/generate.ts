import { generateDungeon } from './generate-dungeon';
import { generateCave } from './generate-cave';
import { generateCastle } from './generate-castle';
import { generateForest } from './generate-forest';
import { generateFarm } from './generate-farm';
import { generateCity } from './generate-settlements';
import { seededRandom } from './generation-layout';
import { defaultGenerationOptions, GenerationOverrides, Preset } from './generation-options';
import { blankLocation, LocationDocument } from './location';

export type { Preset } from './generation-options';

const names: Record<Preset, string> = {
  forest: 'Forest Clearing',
  farm: 'Country Farm',
  dungeon: 'Stonevault Dungeon',
  cave: 'Natural Caverns',
  city: 'Market Town',
  castle: 'Castle Stronghold',
};

export function generateLocation(
  preset: Preset,
  width: number,
  height: number,
  seed: string,
  options: GenerationOverrides = {},
): LocationDocument {
  const doc = blankLocation(
    width,
    height,
    preset === 'cave' ? 'bedrock' : preset === 'dungeon' ? 'void' : 'grass',
  );
  const defaults = defaultGenerationOptions();
  doc.seed = seed.slice(0, 100);
  doc.name = names[preset];
  if (options.timeOfDay === 'night') doc.timeOfDay = 'night';
  const random = seededRandom(doc.seed);
  switch (preset) {
    case 'forest':
      generateForest(doc, random, { ...defaults.forest, ...options.forest });
      break;
    case 'farm':
      generateFarm(doc, random, { ...defaults.farm, ...options.farm });
      break;
    case 'dungeon':
      generateDungeon(doc, random, { ...defaults.dungeon, ...options.dungeon });
      break;
    case 'cave':
      generateCave(doc, random, { ...defaults.cave, ...options.cave });
      break;
    case 'city':
      generateCity(doc, random, { ...defaults.city, ...options.city });
      break;
    case 'castle':
      generateCastle(doc, random, { ...defaults.castle, ...options.castle });
      break;
  }
  return doc;
}
