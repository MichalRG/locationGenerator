import { describe, expect, it } from 'vitest';
import { generateLocation, generateProject } from '../src/app/generate';
import { castleSupportsUpperLevel } from '../src/app/generate-castle';
import { hitsFloor } from '../src/app/floors';
import {
  blankLocation,
  encodeLocation,
  isStair,
  isUndergroundLocation,
  Prop,
  wallLength,
  wallPoint,
} from '../src/app/location';
import {
  decodeProject,
  encodeProject,
  locationProject,
  ProjectHistory,
  stairDestination,
  stairNavigationDestination,
} from '../src/app/location-project';
import { canPlaceProp } from '../src/app/placement';
import { stairFlights } from '../src/app/stairs';

const stair: Prop = { id: 'stairs', kind: 'stone-stairs', x: 5, y: 5, rotation: 0 };
const below = { levelId: 'ground', propId: stair.id };
const above = { levelId: 'upper', propId: 'level-stair-1' };

function linkedProject() {
  const ground = { ...blankLocation(16, 16), props: [stair] };
  const editor = new ProjectHistory(locationProject(ground));
  expect(editor.addLevel('upper')).toEqual(above);
  return editor;
}

describe('location levels', () => {
  it('opens legacy files and adds an independently editable footprint above the current level', () => {
    const ground = blankLocation(16, 16);
    ground.walls = [{ id: 'wall', start: { x: 2, y: 2 }, end: { x: 7, y: 2 } }];
    ground.doors = [{ id: 'door', wallId: 'wall', position: 0.5 }];
    ground.terrain[0] = 'wood';
    ground.props = [stair];
    const editor = new ProjectHistory(decodeProject(encodeLocation(ground)));
    expect(editor.activeLevel.name).toBe('Ground level');
    editor.addLevel('upper');
    expect(editor.current.terrain.slice(0, 2)).toEqual(['wood', 'void']);
    expect(editor.current.walls).toEqual(ground.walls);
    expect(editor.current.walls[0].start).not.toBe(ground.walls[0].start);
    expect(editor.current.doors).toEqual(ground.doors);
    expect(editor.current.props).toMatchObject([{ ...stair, id: above.propId, rotation: 180 }]);
    expect(editor.current.floors?.some((floor) => hitsFloor(floor, stair))).toBe(true);
    editor.update({
      ...editor.current,
      walls: [],
      doors: [],
      layers: [...editor.current.layers].reverse(),
    });
    editor.select('ground');
    expect(editor.current).toEqual(ground);
    editor.undo();
    expect(editor.activeLevel.id).toBe('upper');
    expect(editor.current.walls).toEqual(ground.walls);
    editor.redo();
    expect(editor.current.walls).toEqual([]);
  });

  it('keeps level switching out of history and returns to the source when undoing an insertion', () => {
    const editor = new ProjectHistory(locationProject(blankLocation()));
    editor.addLevel('first');
    editor.addLevel('second');
    editor.select('ground');
    editor.addLevel('middle');
    expect(editor.project.levels.map(({ id }) => id)).toEqual([
      'ground',
      'middle',
      'first',
      'second',
    ]);
    editor.select('second');
    editor.undo();
    expect(editor.activeLevel.id).toBe('ground');
    expect(editor.project.stairLinks).toHaveLength(2);
    editor.select('first');
    expect(editor.canRedo).toBe(true);
    editor.redo();
    expect(editor.activeLevel.id).toBe('middle');
  });

  it('inserts a connected level below ground and removes it without removing ground', () => {
    const editor = new ProjectHistory(locationProject(blankLocation()));
    const target = editor.addLevel('basement', undefined, 'below')!;
    expect(editor.project.levels.map(({ id }) => id)).toEqual(['basement', 'ground']);
    expect(editor.activeLevel.name).toBe('Lower level');
    expect(stairDestination(editor.project, target)?.levelId).toBe('ground');
    editor.undo();
    expect(editor.activeLevel.id).toBe('ground');
    expect(editor.canRemoveLevel).toBe(false);
    editor.redo();
    expect(editor.removeLevel()).toBe(true);
    expect(editor.activeLevel.id).toBe('ground');
    expect(editor.project.stairLinks).toHaveLength(0);
  });

  it.each(['cave', 'dungeon'] as const)(
    'generates an aligned %s landing at the existing southern staircase with no external exit',
    (preset) => {
      const south = { ...stair, x: 13.5, y: 22.5 };
      const editor = new ProjectHistory(
        locationProject({
          ...blankLocation(30, 24),
          props: [south],
        }),
      );
      const options = { [preset]: { entrance: 'north', externalExit: false } };
      const layout = generateLocation(
        preset,
        30,
        24,
        'sealed-area',
        options,
        editor.connectionStairs(),
      );
      const stairs = layout.props.filter(({ kind }) => isStair(kind));
      expect(stairs).toHaveLength(1);
      expect(stairs[0]).toMatchObject({ x: south.x, y: south.y, rotation: 180 });
      expect(canPlaceProp(layout, stairs[0])).toBe(true);
      expect(layout.walls.some(({ id }) => id === 'entrance-threshold')).toBe(false);
      expect(isUndergroundLocation(layout)).toBe(true);
      const target = editor.addLevel('lower', layout, 'below')!;
      expect(stairDestination(decodeProject(encodeProject(editor.project)), target)).toEqual(below);
    },
  );

  it.each(['cave', 'dungeon'] as const)('makes the external %s exit optional', (preset) => {
    const off = generateLocation(preset, 24, 24, 'sealed-area', {
      [preset]: { externalExit: false },
    });
    const on = generateLocation(preset, 24, 24, 'sealed-area', {
      [preset]: { externalExit: true },
    });
    if (preset === 'cave') {
      expect(off.floors?.[0].outline.every(({ y }) => y > 0)).toBe(true);
      expect(on.floors?.[0].outline.some(({ y }) => y === 0)).toBe(true);
    } else {
      expect(off.props.some(({ kind }) => isStair(kind))).toBe(false);
      expect(on.props.some(({ kind }) => isStair(kind))).toBe(true);
      expect(on.walls.some(({ id }) => id === 'entrance-threshold')).toBe(true);
    }
  });

  it.each(['cave', 'dungeon'] as const)(
    'saves a freshly generated %s on the same grid with its own seed and geometry',
    (preset) => {
      const ground = { ...generateLocation(preset, 24, 20, 'lower-map'), cellSize: 64 };
      const layout = generateLocation(preset, ground.width, ground.height, 'upper-map');
      const editor = new ProjectHistory(locationProject(ground));
      const target = editor.addLevel('upper', layout)!;
      const source = stairDestination(editor.project, target)!;

      expect(editor.current).toMatchObject({
        seed: 'upper-map',
        width: ground.width,
        height: ground.height,
        cellSize: ground.cellSize,
        terrain: layout.terrain,
        walls: layout.walls,
      });
      expect(editor.current.walls).not.toEqual(ground.walls);
      const reopened = decodeProject(encodeProject(editor.project));
      expect(reopened.levels[0].map).toMatchObject({
        terrain: ground.terrain,
        walls: ground.walls,
      });
      expect(stairDestination(reopened, source)).toEqual(target);
      editor.undo();
      expect(editor.project.levels).toHaveLength(1);
      expect(editor.current).toBe(ground);
    },
  );

  it('creates stairs in separate rooms when the two layouts have no shared walkable tiles', () => {
    const ground = blankLocation(12, 12, 'bedrock');
    const upper = blankLocation(12, 12, 'bedrock');
    ground.terrain[3 * ground.width + 2] = 'cavern';
    upper.terrain[8 * upper.width + 9] = 'cavern';
    const editor = new ProjectHistory(locationProject(ground));
    const target = editor.addLevel('upper', upper)!;
    const source = stairDestination(editor.project, target)!;
    expect(editor.current.props.find(({ id }) => id === target.propId)).toMatchObject({
      x: 9.5,
      y: 8.5,
    });
    expect(editor.project.levels[0].map.props.find(({ id }) => id === source.propId)).toMatchObject(
      { x: 2.5, y: 3.5 },
    );
    editor.undo();
    expect(editor.current.props).toEqual([]);
    expect(editor.project.stairLinks).toEqual([]);
  });

  it('leaves the project unchanged when there is no space to add stairs', () => {
    const ground = blankLocation(8, 8, 'water');
    const editor = new ProjectHistory(locationProject(ground));
    expect(editor.addLevel('upper')).toBeUndefined();
    expect(editor.project).toEqual(locationProject(ground));
    expect(editor.canUndo).toBe(false);
  });

  it('mirrors a joined staircase and links every piece in both directions', () => {
    const side = { ...stair, id: 'side', x: stair.x + 1.15, kind: 'wooden-stairs' as const };
    const distinct = { ...stair, id: 'distant', x: 11 };
    const ground = { ...blankLocation(16, 16), props: [distinct, stair, side] };
    const editor = new ProjectHistory(locationProject(ground));
    const target = editor.addLevel('upper')!;
    const project = decodeProject(encodeProject(editor.project));
    const [first, second] = [stair, side].map((prop) => {
      const source = { levelId: 'ground', propId: prop.id };
      const destination = stairDestination(project, source)!;
      expect(stairDestination(project, destination)).toEqual(source);
      const upperProp = editor.current.props.find(({ id }) => id === destination.propId)!;
      expect(upperProp).toMatchObject({ x: prop.x, y: prop.y, kind: prop.kind, rotation: 180 });
      return upperProp;
    });
    const flights = stairFlights(editor.current.props);
    expect(flights.get(first.id)).toBe(flights.get(second.id));
    expect(flights.get(first.id)?.ids).toHaveLength(2);
    expect(target.propId).toBe(first.id);
    expect(project.stairLinks).toHaveLength(3);

    editor.unlink(target);
    expect(editor.project.stairLinks).toHaveLength(1);
    editor.link(below, target);
    expect(editor.project.stairLinks).toHaveLength(3);
    expect(editor.project.stairLinks).toEqual(expect.arrayContaining(project.stairLinks));
    const oldProject = { ...project, stairLinks: [project.stairLinks[0]] };
    expect(stairNavigationDestination(oldProject, { levelId: 'ground', propId: side.id })).toEqual(
      target,
    );
  });

  it('places a complete staircase on an independent layout with no aligned landing', () => {
    const ground = blankLocation(16, 16, 'bedrock');
    const upper = blankLocation(16, 16, 'bedrock');
    for (let y = 2; y < 7; y++) {
      ground.terrain.fill('cavern', y * 16 + 2, y * 16 + 7);
      upper.terrain.fill('cavern', (y + 6) * 16 + 8, (y + 6) * 16 + 13);
    }
    ground.props = [stair, { ...stair, x: 4, id: 'side' }];
    const editor = new ProjectHistory(locationProject(ground));
    expect(editor.addLevel('upper', upper)).toBeDefined();
    expect(editor.project.stairLinks).toHaveLength(2);
    expect(editor.current.props.every(({ x, y }) => x >= 8 && y >= 8)).toBe(true);
    expect(new Set(stairFlights(editor.current.props).values()).size).toBe(1);
    expect(stairFlights(editor.current.props).size).toBe(2);
  });

  it('round-trips edits and bidirectional links, and undoes deleting a stair or its level', () => {
    const editor = linkedProject();
    expect(stairDestination(editor.project, below)).toEqual(above);
    expect(stairDestination(editor.project, above)).toEqual(below);
    editor.update({
      ...editor.current,
      props: [
        { ...stair, x: 9, id: above.propId },
        { ...stair, x: 10, id: 'copy' },
      ],
      cellSize: 64,
    });
    editor.renameLevel('Ramparts');
    const project = decodeProject(encodeProject(editor.project, true));
    expect(project).toEqual(editor.project);
    expect(project.activeLevelId).toBe('upper');
    expect(project.levels[0].map.cellSize).toBe(64);
    expect(project.levels[1].name).toBe('Ramparts');
    expect(stairDestination(project, { ...above, propId: 'copy' })).toBeUndefined();

    editor.unlink(above);
    expect(editor.project.stairLinks).toEqual([]);
    editor.undo();
    expect(editor.project.stairLinks).toEqual(project.stairLinks);
    editor.update({
      ...editor.current,
      props: editor.current.props.filter(({ id }) => id !== above.propId),
    });
    expect(editor.project.stairLinks).toEqual([]);
    editor.undo();
    expect(editor.project.stairLinks).toEqual(project.stairLinks);
    editor.removeLevel();
    expect(editor.activeLevel.id).toBe('ground');
    expect(editor.project.stairLinks).toEqual([]);
    editor.undo();
    expect(editor.activeLevel.id).toBe('upper');
    expect(editor.project.stairLinks).toEqual(project.stairLinks);
  });

  it('rejects repeated or missing stairs and mismatched grids when opening a project', () => {
    const project = linkedProject().project;
    expect(() =>
      decodeProject(
        JSON.stringify({
          ...project,
          stairLinks: [...project.stairLinks, ...project.stairLinks],
        }),
      ),
    ).toThrow('not a valid version 2');
    expect(() =>
      decodeProject(
        JSON.stringify({
          ...project,
          stairLinks: [[below, { ...above, propId: 'missing' }]],
        }),
      ),
    ).toThrow('not a valid version 2');
    const levels = [...project.levels];
    levels[1] = { ...levels[1], map: blankLocation(20, 16) };
    expect(() => decodeProject(JSON.stringify({ ...project, levels }))).toThrow(
      'not a valid version 2',
    );
  });
});

describe('castle upper-level generation', () => {
  it.each(['north', 'east', 'south', 'west'] as const)(
    'generates aligned stairs and walkable ramparts for a %s entrance',
    (entrance) => {
      const options = { castle: { entrance, upperLevel: true, moat: true } };
      const project = generateProject('castle', 27, 24, 'highkeep', options);
      const ground = project.levels[0].map;
      const upper = project.levels[1].map;
      expect(ground).toEqual(generateLocation('castle', 27, 24, 'highkeep', options));
      expect(decodeProject(encodeProject(project))).toEqual(project);
      expect(generateProject('castle', 27, 24, 'highkeep', options)).toEqual(project);
      expect(upper.props.some(({ kind }) => !isStair(kind))).toBe(true);
      const court = ground.rooms.find(({ name }) => name === 'Courtyard')!;
      const center = { x: court.x + court.width / 2, y: court.y + court.height / 2 };
      expect(upper.rooms.some(({ name }) => name === 'Courtyard')).toBe(false);
      expect(upper.floors?.some((floor) => hitsFloor(floor, center))).toBe(false);
      expect(upper.terrain[Math.floor(center.y) * upper.width + Math.floor(center.x)]).toBe('void');

      expect(project.stairLinks.length).toBeGreaterThanOrEqual(2);
      for (const [a, b] of project.stairLinks) {
        const lowerStair = ground.props.find(({ id }) => id === a.propId)!;
        const upperStair = upper.props.find(({ id }) => id === b.propId)!;
        expect(upperStair).toMatchObject({
          kind: lowerStair.kind,
          x: lowerStair.x,
          y: lowerStair.y,
        });
        expect((upperStair.rotation - lowerStair.rotation + 360) % 360).toBe(180);
      }
      const ramparts = upper.walls.filter(({ type }) => type === 'city');
      const longest = ramparts.reduce((a, b) => (wallLength(a) > wallLength(b) ? a : b));
      expect(
        canPlaceProp(upper, {
          id: 'barrel',
          kind: 'barrel',
          rotation: 0,
          ...wallPoint(longest, 0.5),
          scale: 0.65,
        }),
      ).toBe(true);
    },
  );

  it('uses the rampart cutoff and respects the no-furnishings option', () => {
    expect(castleSupportsUpperLevel(16, 16, false)).toBe(false);
    expect(castleSupportsUpperLevel(17, 17, false)).toBe(true);
    expect(castleSupportsUpperLevel(18, 18, true)).toBe(false);
    expect(castleSupportsUpperLevel(19, 19, true)).toBe(true);
    expect(generateProject('castle', 24, 24, 'highkeep').levels).toHaveLength(1);
    expect(
      generateProject('castle', 18, 18, 'highkeep', {
        castle: { upperLevel: true, moat: true },
      }).levels,
    ).toHaveLength(1);
    for (const moat of [true, false]) {
      const span = moat ? 19 : 17;
      const project = generateProject('castle', span, span, 'highkeep', {
        castle: { upperLevel: true, moat, furnishings: false },
      });
      expect(project.levels).toHaveLength(2);
      expect(project.levels[1].map.props.every(({ kind }) => isStair(kind))).toBe(true);
      expect(project.stairLinks.length).toBeGreaterThanOrEqual(2);
    }
  });
});
