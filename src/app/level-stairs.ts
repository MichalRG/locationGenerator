import { hitsFloor } from './floors';
import { fullWaterTile, isStair, LocationDocument, Point, Prop } from './location';
import { canPlaceProp, propFootprint } from './placement';
import { stairGroups } from './stairs';

interface Landing {
  stair: Prop;
  pad?: true;
}

function stairIds(map: LocationDocument, count: number): string[] {
  const used = new Set(map.props.map(({ id }) => id));
  const ids: string[] = [];
  let index = 1;
  while (ids.length < count) {
    const id = 'level-stair-' + index++;
    if (!used.has(id)) ids.push(id);
  }
  return ids;
}

function footprint(stair: Prop): Point[] {
  return propFootprint(stair).map(({ x, y }) => ({ x: stair.x + x, y: stair.y + y }));
}

function walkable(map: LocationDocument, point: Point): boolean {
  const x = Math.floor(point.x);
  const y = Math.floor(point.y);
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return false;
  const index = y * map.width + x;
  const tile = map.terrain[index];
  return (
    (tile !== 'void' &&
      tile !== 'bedrock' &&
      tile !== 'water' &&
      map.water?.[index] !== fullWaterTile) ||
    (map.floors?.some((floor) => hitsFloor(floor, point)) ?? false)
  );
}

function landing(map: LocationDocument, stair: Prop, allowPad = false): Landing | undefined {
  const points = [stair, ...footprint(stair)];
  if (points.every((point) => walkable(map, point)) && canPlaceProp(map, stair)) return { stair };
  if (
    allowPad &&
    points.every(
      (point) =>
        walkable(map, point) ||
        map.terrain[Math.floor(point.y) * map.width + Math.floor(point.x)] === 'void',
    ) &&
    canPlaceProp(map, stair)
  )
    return { stair, pad: true };
  return undefined;
}

function opposite(stair: Prop, id: string): Prop {
  const { kind, x, y, rotation, scale, scaleX, scaleY, layer } = stair;
  return { id, kind, x, y, rotation: (rotation + 180) % 360, scale, scaleX, scaleY, layer };
}

function addLanding(map: LocationDocument, { stair, pad }: Landing): LocationDocument {
  if (map.props.includes(stair)) return map;
  const props = [...map.props, stair];
  if (!pad) return { ...map, props };

  const points = footprint(stair);
  const left = Math.max(0, Math.min(...points.map(({ x }) => x)) - 0.12);
  const right = Math.min(map.width, Math.max(...points.map(({ x }) => x)) + 0.12);
  const top = Math.max(0, Math.min(...points.map(({ y }) => y)) - 0.12);
  const bottom = Math.min(map.height, Math.max(...points.map(({ y }) => y)) + 0.12);
  let index = 1;
  while (map.floors?.some(({ id }) => id === 'stair-landing-' + index)) index++;
  return {
    ...map,
    props,
    floors: [
      ...(map.floors ?? []),
      {
        id: 'stair-landing-' + index,
        material: 'flagstone',
        outline: [
          { x: left, y: top },
          { x: right, y: top },
          { x: right, y: bottom },
          { x: left, y: bottom },
        ],
        holes: [],
      },
    ],
  };
}

interface LevelConnection {
  lower: LocationDocument;
  upper: LocationDocument;
  pairs: [string, string][];
}

function matchingFlight(source: Prop[], targets: Prop[][]): Prop[] | undefined {
  for (const group of targets) {
    if (group.length !== source.length) continue;
    const matched = source.map((point) =>
      group.find(({ x, y }) => Math.hypot(x - point.x, y - point.y) < 0.1),
    );
    if (matched.every((stair) => stair !== undefined) && new Set(matched).size === source.length)
      return matched;
  }
  return undefined;
}

function placeFlight(
  map: LocationDocument,
  source: Prop[],
  ids: string[],
  allowPads: boolean,
  offset: Point = { x: 0, y: 0 },
): Landing[] | undefined {
  const landings: Landing[] = [];
  for (const [index, stair] of source.entries()) {
    const dest = opposite(stair, ids[index]);
    dest.x += offset.x;
    dest.y += offset.y;
    // The original pieces already form a flight and may overlap at the join.
    const spot = landing(map, dest, allowPads);
    if (!spot) return undefined;
    landings.push(spot);
  }
  return landings;
}

export function connectLevels(
  lower: LocationDocument,
  upper: LocationDocument,
  linkedLowerStairs: ReadonlySet<string>,
  copied: boolean,
): LevelConnection | undefined {
  const lowerGroups = stairGroups(lower.props)
    .filter((group) => group.every(({ id }) => !linkedLowerStairs.has(id)))
    .sort((a, b) => b.length - a.length);
  const upperStairs = upper.props.filter(({ kind }) => isStair(kind));
  const result = (a: Landing, b: Landing): LevelConnection => ({
    lower: addLanding(lower, a),
    upper: addLanding(upper, b),
    pairs: [[a.stair.id, b.stair.id]],
  });
  const connected: LevelConnection = { lower, upper, pairs: [] };
  const usedTargets = new Set<string>();
  const targetGroups = stairGroups(upperStairs);
  for (const group of lowerGroups) {
    const matched = matchingFlight(
      group,
      targetGroups.filter((target) => target.every(({ id }) => !usedTargets.has(id))),
    );
    const landings =
      matched?.map((stair) => ({ stair })) ??
      placeFlight(connected.upper, group, stairIds(connected.upper, group.length), copied);
    if (!landings) continue;
    connected.upper = landings.reduce(addLanding, connected.upper);
    for (const [index, { stair }] of landings.entries()) {
      connected.pairs.push([group[index].id, stair.id]);
      usedTargets.add(stair.id);
    }
  }
  const linkedSources = new Set(connected.pairs.map(([id]) => id));
  const unplacedFlights = lowerGroups.filter(
    (group) => group.length > 1 && !linkedSources.has(group[0].id),
  );
  if (connected.pairs.length && !unplacedFlights.length) return connected;

  const center = { x: lower.width / 2, y: lower.height / 2 };
  const points = lower.terrain.map((_, index) => ({
    x: (index % lower.width) + 0.5,
    y: Math.floor(index / lower.width) + 0.5,
  }));
  const distance = ({ x, y }: Point) => (x - center.x) ** 2 + (y - center.y) ** 2;
  points.sort((a, b) => distance(a) - distance(b));

  for (const group of unplacedFlights) {
    const [anchor] = group;
    const ids = stairIds(connected.upper, group.length);
    for (const point of points) {
      const offset = { x: point.x - anchor.x, y: point.y - anchor.y };
      const landings = placeFlight(connected.upper, group, ids, copied, offset);
      if (landings) {
        connected.upper = landings.reduce(addLanding, connected.upper);
        for (const [index, { stair }] of landings.entries()) {
          connected.pairs.push([group[index].id, stair.id]);
        }
        break;
      }
    }
  }
  if (connected.pairs.length) return connected;

  const [lowerId] = stairIds(lower, 1);
  const [upperId] = stairIds(upper, 1);
  let from: Landing | undefined;
  let to: Landing | undefined;
  let sharedPad: [Landing, Landing] | undefined;
  for (const point of points) {
    const stair: Prop = { id: lowerId, kind: 'stone-stairs', ...point, scale: 0.54, rotation: 0 };
    const a = landing(lower, stair, copied && !sharedPad);
    const b = landing(upper, opposite(stair, upperId), copied && !sharedPad);
    if (a && b && !a.pad && !b.pad) return result(a, b);
    if (a && b && !sharedPad) sharedPad = [a, b];
    if (!from && a && !a.pad) from = a;
    if (!to && b && !b.pad) to = b;
  }
  if (sharedPad) return result(...sharedPad);

  // Independent layouts can connect even when their walkable areas do not overlap.
  const singleLowerStair = lowerGroups.find((group) => group.length === 1)?.[0];
  if (!from && singleLowerStair) from = { stair: singleLowerStair };
  if (!to && upperStairs[0]) to = { stair: upperStairs[0] };
  if (from && to) return result(from, to);
  return undefined;
}
