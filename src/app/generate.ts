import { generateDungeon } from './generate-dungeon';
import { generateCave } from './generate-cave';
import { generateCastle } from './generate-castle';
import { generateForest } from './generate-forest';
import { generateFarm } from './generate-farm';
import { generateCity } from './generate-settlements';
import { seededRandom } from './generation-layout';
import { defaultGenerationOptions, GenerationOverrides, Preset } from './generation-options';
import { blankLocation, LocationDocument, Prop } from './location';
import { locationProject, LocationProject } from './location-project';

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
  alignedStairs: readonly Prop[] = [],
): LocationDocument {
  return generateMaps(preset, width, height, seed, options, false, alignedStairs).doc;
}

export function generateProject(
  preset: Preset,
  width: number,
  height: number,
  seed: string,
  options: GenerationOverrides = {},
): LocationProject {
  const { doc, upper } = generateMaps(preset, width, height, seed, options, true);
  const project = locationProject(doc);
  if (upper) {
    project.levels.push({ id: 'upper', name: 'Upper level', map: upper.map });
    project.stairLinks = upper.pairs.map(([ground, upstairs]) => [
      { levelId: 'ground', propId: ground },
      { levelId: 'upper', propId: upstairs },
    ]);
  }
  return project;
}

function generateMaps(
  preset: Preset,
  width: number,
  height: number,
  seed: string,
  options: GenerationOverrides,
  includeUpper: boolean,
  alignedStairs: readonly Prop[] = [],
) {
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
  let upper: ReturnType<typeof generateCastle>;
  switch (preset) {
    case 'forest':
      generateForest(doc, random, { ...defaults.forest, ...options.forest });
      break;
    case 'farm':
      generateFarm(doc, random, { ...defaults.farm, ...options.farm });
      break;
    case 'dungeon':
      doc.underground = true;
      generateDungeon(doc, random, { ...defaults.dungeon, ...options.dungeon }, alignedStairs);
      break;
    case 'cave':
      doc.underground = true;
      generateCave(doc, random, { ...defaults.cave, ...options.cave }, alignedStairs);
      break;
    case 'city':
      generateCity(doc, random, { ...defaults.city, ...options.city });
      break;
    case 'castle':
      upper = generateCastle(doc, random, { ...defaults.castle, ...options.castle }, includeUpper);
      break;
  }
  return { doc, upper };
}
