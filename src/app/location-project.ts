import {
  blankLocation,
  decodeLocationValue,
  isFloorMaterial,
  isStair,
  isUndergroundLocation,
  LocationDocument,
  Prop,
  SnapshotHistory,
} from './location';
import { connectLevels } from './level-stairs';
import { stairGroups } from './stairs';

export interface LocationLevel {
  id: string;
  name: string;
  map: LocationDocument;
}

export interface StairEndpoint {
  levelId: string;
  propId: string;
}

export type StairLink = [StairEndpoint, StairEndpoint];
export type LevelDirection = 'above' | 'below';

export interface LocationProject {
  version: 2;
  activeLevelId: string;
  levels: LocationLevel[];
  stairLinks: StairLink[];
}

interface ProjectRevision extends LocationProject {
  previousLevelId?: string;
}

export const projectFileLimit = 8_000_000;
const groundLevelName = 'Ground level';

export function locationProject(map: LocationDocument): LocationProject {
  return {
    version: 2,
    activeLevelId: 'ground',
    levels: [{ id: 'ground', name: groundLevelName, map }],
    stairLinks: [],
  };
}

export function sameEndpoint(a: StairEndpoint, b: StairEndpoint): boolean {
  return a.levelId === b.levelId && a.propId === b.propId;
}

export function stairDestination(
  project: LocationProject,
  source: StairEndpoint,
): StairEndpoint | undefined {
  for (const [a, b] of project.stairLinks) {
    if (sameEndpoint(a, source)) return b;
    if (sameEndpoint(b, source)) return a;
  }
  return undefined;
}

function stairGroupEndpoints(project: LocationProject, source: StairEndpoint): StairEndpoint[] {
  const level = project.levels.find(({ id }) => id === source.levelId);
  const group =
    level &&
    stairGroups(level.map.props).find((stairs) => stairs.some(({ id }) => id === source.propId));
  return [
    source,
    ...(group ?? [])
      .filter(({ id }) => id !== source.propId)
      .map(({ id }) => ({ levelId: source.levelId, propId: id })),
  ];
}

export function stairNavigationDestination(
  project: LocationProject,
  source: StairEndpoint,
): StairEndpoint | undefined {
  return (
    stairDestination(project, source) ??
    stairGroupEndpoints(project, source)
      .map((end) => stairDestination(project, end))
      .find(Boolean)
  );
}

function hasStair(levels: LocationLevel[], endpoint: StairEndpoint): boolean {
  const level = levels.find(({ id }) => id === endpoint.levelId);
  return level?.map.props.some(({ id, kind }) => id === endpoint.propId && isStair(kind)) ?? false;
}

export function copyLevelFootprint(source: LocationDocument): LocationDocument {
  const map = blankLocation(source.width, source.height, 'void');
  return {
    ...map,
    name: source.name,
    cellSize: source.cellSize,
    ...(isUndergroundLocation(source) && { underground: true }),
    ...(source.timeOfDay && { timeOfDay: source.timeOfDay }),
    ...(source.season && { season: source.season }),
    ...(source.ambientDarkness && { ambientDarkness: { ...source.ambientDarkness } }),
    ...(source.shadows !== undefined && { shadows: source.shadows }),
    terrain: source.terrain.map((tile) =>
      isFloorMaterial(tile) || tile === 'bedrock' ? tile : 'void',
    ),
    terrainMoss: source.terrainMoss?.map((moss, i) => moss && isFloorMaterial(source.terrain[i])),
    rooms: structuredClone(source.rooms),
    walls: structuredClone(source.walls),
    doors: structuredClone(source.doors),
    windows: structuredClone(source.windows),
    floors: structuredClone(source.floors),
    layers: [...source.layers],
    seed: source.seed,
  };
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function label(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 100;
}

function endpoint(value: unknown): value is StairEndpoint {
  return record(value) && typeof value.levelId === 'string' && typeof value.propId === 'string';
}

export function decodeProject(text: string): LocationProject {
  if (text.length > projectFileLimit) throw new Error('This project file is too large.');
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error('This project file contains invalid JSON.');
  }
  if (!record(value) || value.version !== 2) return locationProject(decodeLocationValue(value));

  const invalid = () => new Error('This file is not a valid version 2 location project.');
  if (!Array.isArray(value.levels) || !value.levels.length || !Array.isArray(value.stairLinks))
    throw invalid();
  const levelIds = new Set<string>();
  const levels = value.levels.map((level): LocationLevel => {
    if (!record(level) || !label(level.id) || !label(level.name) || levelIds.has(level.id))
      throw invalid();
    levelIds.add(level.id);
    return { id: level.id, name: level.name, map: decodeLocationValue(level.map) };
  });
  const first = levels[0].map;
  if (
    levels.some(
      ({ map }) =>
        map.width !== first.width ||
        map.height !== first.height ||
        map.cellSize !== first.cellSize ||
        map.name !== first.name,
    )
  )
    throw invalid();
  if (typeof value.activeLevelId !== 'string' || !levelIds.has(value.activeLevelId))
    throw invalid();

  const used = new Set<string>();
  const stairLinks = value.stairLinks.map((link): StairLink => {
    if (!Array.isArray(link) || link.length !== 2 || !endpoint(link[0]) || !endpoint(link[1]))
      throw invalid();
    const [a, b] = [link[0], link[1]];
    if (a.levelId === b.levelId) throw invalid();
    for (const end of [a, b]) {
      const key = JSON.stringify([end.levelId, end.propId]);
      if (used.has(key) || !hasStair(levels, end)) throw invalid();
      used.add(key);
    }
    return [a, b];
  });
  return { version: 2, activeLevelId: value.activeLevelId, levels, stairLinks };
}

export function encodeProject(project: LocationProject, pretty = false): string {
  const [first] = project.levels;
  const value =
    project.levels.length === 1 && first.id === 'ground' && first.name === groundLevelName
      ? first.map
      : project;
  return JSON.stringify(value, null, pretty ? 2 : undefined);
}

export class ProjectHistory {
  private readonly history: SnapshotHistory<ProjectRevision>;
  private activeLevelId: string;

  constructor(project: LocationProject) {
    this.history = new SnapshotHistory(project);
    this.activeLevelId = project.activeLevelId;
  }

  get project(): LocationProject {
    const { levels, stairLinks } = this.history.current;
    return { version: 2, activeLevelId: this.activeLevelId, levels, stairLinks };
  }

  get activeLevel(): LocationLevel {
    return this.history.current.levels.find(({ id }) => id === this.activeLevelId)!;
  }

  get current(): LocationDocument {
    return this.activeLevel.map;
  }

  get canUndo(): boolean {
    return this.history.canUndo;
  }

  get canRedo(): boolean {
    return this.history.canRedo;
  }

  get canRemoveLevel(): boolean {
    return this.project.levels.length > 1 && this.activeLevelId !== 'ground';
  }

  connectionStairs(): Prop[] {
    const linked = this.linkedStairIds();
    return stairGroups(this.current.props)
      .filter((group) => group.every(({ id }) => !linked.has(id)))
      .flat();
  }

  private linkedStairIds(): Set<string> {
    return new Set(
      this.project.stairLinks
        .flat()
        .filter(({ levelId }) => levelId === this.activeLevelId)
        .map(({ propId }) => propId),
    );
  }

  begin(): void {
    this.history.begin();
  }

  finish(): void {
    this.history.finish();
  }

  cancel(): void {
    this.history.cancel();
  }

  select(id: string): boolean {
    if (id === this.activeLevelId || !this.project.levels.some((level) => level.id === id))
      return false;
    this.activeLevelId = id;
    return true;
  }

  update(map: LocationDocument): void {
    const previous = this.current;
    if (map === previous) return;
    const project = this.project;
    const sharedChanged = map.name !== previous.name || map.cellSize !== previous.cellSize;
    const levels = project.levels.map((level) => {
      if (level.id === this.activeLevelId) return { ...level, map };
      if (!sharedChanged) return level;
      return { ...level, map: { ...level.map, name: map.name, cellSize: map.cellSize } };
    });
    const stairLinks =
      map.props === previous.props
        ? project.stairLinks
        : project.stairLinks.filter((link) => link.every((end) => hasStair(levels, end)));
    this.commit({ ...project, levels, stairLinks });
  }

  replace(project: LocationProject): void {
    this.history.finish();
    this.commit(project);
    this.activeLevelId = project.activeLevelId;
  }

  private commit(project: LocationProject): void {
    this.history.update({ ...project, previousLevelId: this.activeLevelId });
  }

  addLevel(
    id: string,
    layout?: LocationDocument,
    direction: LevelDirection = 'above',
  ): StairEndpoint | undefined {
    const project = this.project;
    const copied = !layout;
    layout ??= copyLevelFootprint(this.current);
    const { width, height, cellSize, name } = this.current;
    if (layout.width !== width || layout.height !== height)
      throw new Error('The new level must use the same grid as the location.');
    const levels = [...project.levels];
    const index = levels.findIndex((level) => level.id === this.activeLevelId);
    const connection = connectLevels(
      this.current,
      { ...layout, name, cellSize },
      this.linkedStairIds(),
      copied,
    );
    if (!connection) return undefined;
    levels[index] = { ...levels[index], map: connection.lower };
    let num = direction === 'above' ? 2 : 1;
    const levelName = () =>
      direction === 'above' ? 'Level ' + num : num === 1 ? 'Lower level' : 'Lower level ' + num;
    while (levels.some(({ name }) => name === levelName())) num++;
    levels.splice(index + Number(direction === 'above'), 0, {
      id,
      name: levelName(),
      map: connection.upper,
    });
    const links: StairLink[] = connection.pairs.map(([lower, upper]) => [
      { levelId: this.activeLevelId, propId: lower },
      { levelId: id, propId: upper },
    ]);
    this.replace({
      ...project,
      levels,
      activeLevelId: id,
      stairLinks: [...project.stairLinks, ...links],
    });
    return links[0][1];
  }

  renameLevel(name: string): void {
    name = name.trim().slice(0, 100);
    const level = this.activeLevel;
    if (!name || level.name === name) return;
    const project = this.project;
    this.commit({
      ...project,
      levels: project.levels.map((item) => (item === level ? { ...item, name } : item)),
    });
  }

  removeLevel(): boolean {
    const project = this.project;
    const index = project.levels.findIndex(({ id }) => id === this.activeLevelId);
    if (!this.canRemoveLevel) return false;
    this.replace({
      ...project,
      levels: project.levels.filter(({ id }) => id !== this.activeLevelId),
      stairLinks: project.stairLinks.filter((link) =>
        link.every(({ levelId }) => levelId !== this.activeLevelId),
      ),
      activeLevelId: (project.levels[index - 1] ?? project.levels[index + 1]).id,
    });
    return true;
  }

  link(a: StairEndpoint, b: StairEndpoint): void {
    const project = this.project;
    if (
      a.levelId === b.levelId ||
      !hasStair(project.levels, a) ||
      !hasStair(project.levels, b) ||
      stairDestination(project, a) ||
      stairDestination(project, b)
    )
      return;
    const from = stairGroupEndpoints(project, a).filter((end) => !stairDestination(project, end));
    const to = stairGroupEndpoints(project, b).filter((end) => !stairDestination(project, end));
    const links: StairLink[] =
      from.length === to.length ? from.map((end, index) => [end, to[index]]) : [[a, b]];
    this.commit({ ...project, stairLinks: [...project.stairLinks, ...links] });
  }

  unlink(source: StairEndpoint): void {
    const project = this.project;
    const destination = stairNavigationDestination(project, source);
    if (!destination) return;
    const from = new Set(stairGroupEndpoints(project, source).map(({ propId }) => propId));
    const to = new Set(stairGroupEndpoints(project, destination).map(({ propId }) => propId));
    const connects = (a: StairEndpoint, b: StairEndpoint) =>
      a.levelId === source.levelId &&
      from.has(a.propId) &&
      b.levelId === destination.levelId &&
      to.has(b.propId);
    this.commit({
      ...project,
      stairLinks: project.stairLinks.filter(([a, b]) => !connects(a, b) && !connects(b, a)),
    });
  }

  undo(): void {
    const previous = this.history.current;
    this.history.undo();
    const project = this.history.current;
    if (project === previous) return;
    this.activeLevelId = previous.previousLevelId ?? project.activeLevelId;
  }

  redo(): void {
    const previous = this.history.current;
    this.history.redo();
    if (previous !== this.history.current) this.activeLevelId = this.history.current.activeLevelId;
  }
}
