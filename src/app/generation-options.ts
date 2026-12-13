import type { Season, WallMaterial } from './location';

export type Preset = 'forest' | 'farm' | 'dungeon' | 'cave' | 'city' | 'castle';
export type Density = 'sparse' | 'balanced' | 'dense';
export type Direction = 'north' | 'east' | 'south' | 'west';
export type CaveLakeMode = 'none' | 'random' | 'always';

export interface ForestOptions {
  season: Season;
  water: 'none' | 'lake' | 'river' | 'both';
  cottages: number;
  trees: Density;
  wildlife: boolean;
  people: boolean;
  lanterns: boolean;
}

export interface FarmOptions {
  houses: number;
  barn: boolean;
  fields: number;
  fences: boolean;
  animals: 'none' | 'mixed' | 'cattle' | 'sheep' | 'pigs' | 'poultry';
}

export interface DungeonOptions {
  layout: 'random' | 'chambers' | 'maze';
  rooms: Density;
  roomSizes: 'random' | 'mixed' | 'small' | 'large';
  entrance: Direction;
  externalExit: boolean;
  walls: WallMaterial;
  furnishings: boolean;
  torches: boolean;
  occupants: boolean;
  caverns: boolean;
  caveLake: CaveLakeMode;
}

export interface CaveOptions {
  chambers: Density;
  entrance: Direction;
  externalExit: boolean;
  lake: CaveLakeMode;
  torches: boolean;
}

export interface CastleOptions {
  entrance: Direction;
  furnishings: boolean;
  guards: boolean;
  moat: boolean;
  upperLevel: boolean;
}

export interface CityOptions {
  buildings: Density;
  port: boolean;
  river: boolean;
  walls: boolean;
  market: boolean;
  townHall: boolean;
  fountain: 'random' | 'always' | 'none';
  people: boolean;
  lanterns: boolean;
}

interface PresetOptions {
  forest: ForestOptions;
  farm: FarmOptions;
  dungeon: DungeonOptions;
  cave: CaveOptions;
  city: CityOptions;
  castle: CastleOptions;
}

export interface GenerationOptions extends PresetOptions {
  timeOfDay: 'day' | 'night';
}

export type GenerationOverrides = { [K in Preset]?: Partial<PresetOptions[K]> } & Partial<
  Pick<GenerationOptions, 'timeOfDay'>
>;

export function forestCottageLimit(width: number, height: number): number {
  if (Math.min(width, height) <= 30) return 2;
  return Math.min(10, Math.floor(Math.sqrt(width * height) / 10) + 1);
}

export function defaultGenerationOptions(): GenerationOptions {
  return {
    timeOfDay: 'day',
    forest: {
      season: 'summer',
      water: 'none',
      cottages: 0,
      trees: 'balanced',
      wildlife: true,
      people: false,
      lanterns: true,
    },
    farm: { houses: 1, barn: true, fields: 2, fences: true, animals: 'mixed' },
    dungeon: {
      layout: 'random',
      rooms: 'balanced',
      roomSizes: 'random',
      entrance: 'north',
      externalExit: true,
      walls: 'stone',
      furnishings: true,
      torches: true,
      occupants: false,
      caverns: true,
      caveLake: 'none',
    },
    cave: {
      chambers: 'balanced',
      entrance: 'north',
      externalExit: true,
      lake: 'random',
      torches: true,
    },
    castle: { entrance: 'south', furnishings: true, guards: true, moat: false, upperLevel: false },
    city: {
      buildings: 'balanced',
      port: false,
      river: false,
      walls: true,
      market: true,
      townHall: true,
      fountain: 'random',
      people: true,
      lanterns: true,
    },
  };
}
