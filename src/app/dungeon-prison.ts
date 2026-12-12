import { addWall, pick, Random, tryProp } from './generation-layout';
import { DungeonOptions } from './generation-options';
import {
  doorHalfWidth,
  FloorMaterial,
  LocationDocument,
  Point,
  PropKind,
  Room,
  Wall,
} from './location';
import { canPlaceProp, wallPropOnWall } from './placement';

type ChamberPortal = Point & { axis: keyof Point };

interface CellRow {
  room: Room;
  axis: keyof Point;
  back: number;
  inward: 1 | -1;
  depth: number;
  count: number;
}

export function planDungeonPrison(
  roomsBySize: readonly Room[],
  portals: ReadonlyMap<Room, readonly ChamberPortal[]>,
  random: Random,
): CellRow | undefined {
  if (random() >= 0.6) return;
  const candidates = roomsBySize.flatMap((room, index) => {
    if (room.outline) return [];
    const doors = portals.get(room) ?? [];
    const rows: CellRow[] = [];
    for (const axis of ['x', 'y'] as const) {
      const span = axis === 'x' ? room.width : room.height;
      const length = axis === 'x' ? room.height : room.width;
      if (span < 2 || length < 2) continue;
      for (const inward of [1, -1] as const) {
        const back = room[axis] + (inward === 1 ? 0 : span);
        if (doors.some((door) => door.axis === axis && door[axis] === back)) continue;
        const depth = Math.min(
          span >= 7 ? 3 : span >= 4 ? 2 : 1,
          ...doors
            .filter((door) => door.axis !== axis)
            .map((door) => Math.floor(Math.abs(door[axis] - back) - doorHalfWidth())),
        );
        if (depth < 1) continue;
        rows.push({
          room,
          axis,
          back,
          inward,
          depth,
          count: Math.min(4, Math.max(2, Math.floor(length / 2))),
        });
      }
    }
    return rows.length ? [{ rows, index }] : [];
  });
  if (!candidates.length) return;
  // Keep the main storeroom and treasury when a different chamber fits the cells.
  const otherRooms = candidates.filter(({ index }) => index >= 2);
  const { rows } = pick(random, otherRooms.length ? otherRooms : candidates);
  const mostCells = Math.max(...rows.map(({ count }) => count));
  const largestRows = rows.filter(({ count }) => count === mostCells);
  const preferredDepth = Math.max(...largestRows.map(({ depth }) => depth));
  return pick(
    random,
    largestRows.filter(({ depth }) => depth === preferredDepth),
  );
}

interface Span {
  first: number;
  last: number;
}

interface Bay extends Span {
  guardroom?: true;
}

type RowPoint = (along: number, inset: number) => Point;

function divideCells({ first, last }: Span, count: number): Bay[] {
  return Array.from({ length: count }, (_, i) => ({
    first: first + Math.floor((i * (last - first)) / count),
    last: first + Math.floor(((i + 1) * (last - first)) / count),
  }));
}

function oppositeBays(
  row: CellRow,
  portals: readonly ChamberPortal[],
  depth: number,
  length: number,
  random: Random,
): Bay[][] {
  const { axis, room, inward } = row;
  const along = axis === 'x' ? 'y' : 'x';
  const back = room[axis] + (inward === 1 ? (axis === 'x' ? room.width : room.height) : 0);
  const passageTiles = new Set<number>();
  for (const portal of portals) {
    if (portal.axis === axis) {
      if (portal[axis] === back) passageTiles.add(Math.floor(portal[along] - room[along]));
    } else if (Math.abs(portal[axis] - back) < depth + doorHalfWidth()) {
      passageTiles.add(portal[along] === room[along] ? 0 : length - 1);
    }
  }

  const spans: Span[] = [];
  let first = 0;
  for (let tile = 0; tile <= length; tile++) {
    if (tile < length && !passageTiles.has(tile)) continue;
    if (tile > first) spans.push({ first, last: tile });
    first = tile + 1;
  }
  const guard =
    depth >= 2
      ? spans.reduce<Span | undefined>((widest, span) => {
          const width = span.last - span.first;
          return width >= 2 && (!widest || width > widest.last - widest.first) ? span : widest;
        }, undefined)
      : undefined;
  return spans.map((span) => {
    if (span !== guard)
      return divideCells(span, Math.max(1, Math.floor((span.last - span.first) / 2)));
    const width = Math.min(3, span.last - span.first);
    const atStart = random() < 0.5;
    const first = atStart ? span.first : span.last - width;
    const last = first + width;
    const bay: Bay = { first, last, guardroom: true };
    const cells = atStart ? { first: last, last: span.last } : { first: span.first, last: first };
    const count = cells.last - cells.first;
    const rest = count ? divideCells(cells, Math.max(1, Math.floor(count / 2))) : [];
    return atStart ? [bay, ...rest] : [...rest, bay];
  });
}

function mountFixture(
  doc: LocationDocument,
  wall: Wall,
  kind: PropKind,
  hint: Point,
  scale = 1,
): boolean {
  const prop = wallPropOnWall(
    { ...doc, walls: [wall] },
    { ...hint, id: 'prop-' + doc.props.length, kind, rotation: 0, scale },
    false,
    true,
  );
  if (!prop || !canPlaceProp(doc, prop)) return false;
  doc.props.push(prop);
  return true;
}

const cellFixtures = [
  'wall-manacles',
  'wall-chain-swag',
  'wall-shackled-skeleton',
  'hanging-iron-cage',
] as const;

export function buildDungeonPrison(
  doc: LocationDocument,
  row: CellRow,
  portals: readonly ChamberPortal[],
  options: DungeonOptions,
  random: Random,
): void {
  const { room, axis, back, inward, depth, count } = row;
  const origin = axis === 'x' ? room.y : room.x;
  const length = axis === 'x' ? room.height : room.width;
  const span = axis === 'x' ? room.width : room.height;
  const at = (along: number, inset: number): Point =>
    axis === 'x'
      ? { x: back + inward * inset, y: origin + along }
      : { x: origin + along, y: back + inward * inset };
  const walls = { material: options.walls };
  const rotation = axis === 'x' ? 90 : 0;
  const addFloor = (
    id: string,
    point: RowPoint,
    first: number,
    last: number,
    width: number,
    material: FloorMaterial,
  ) => {
    (doc.floors ??= []).push({
      id,
      material,
      holes: [],
      outline: [point(first, 0), point(last, 0), point(last, width), point(first, width)],
    });
  };
  const findBack = (point: RowPoint) => {
    const start = point(0, 0);
    const end = point(length, 0);
    return doc.walls.find(
      (wall) =>
        wall.start.x === start.x &&
        wall.start.y === start.y &&
        wall.end.x === end.x &&
        wall.end.y === end.y,
    );
  };

  let cellIndex = 0;
  const fixtureOffset = Math.floor(random() * cellFixtures.length);
  const buildRow = (groups: Bay[][], point: RowPoint, width: number, primary: boolean) => {
    const backWall = findBack(point);
    for (const [index, bays] of groups.entries()) {
      const start = bays[0].first;
      const end = bays[bays.length - 1].last;
      const front = addWall(doc, point(start, width), point(end, width), walls);
      for (const edge of [...bays.map((bay) => bay.first), end]) {
        if (edge > 0 && edge < length) addWall(doc, point(edge, 0), point(edge, width), walls);
      }
      addFloor(
        primary ? 'floor-prison-' + room.id : 'floor-prison-opposite-' + room.id + '-' + index,
        point,
        start,
        end,
        width,
        'dark-stone',
      );

      for (const bay of bays) {
        const { first, last, guardroom } = bay;
        const center = (first + last) / 2;
        const door = Math.floor(center) + 0.5;
        doc.doors.push({
          id: 'door-' + doc.doors.length,
          wallId: front.id,
          position: (door - start) / (end - start),
          material: guardroom ? 'wood' : 'iron-bars',
        });
        if (guardroom) {
          const a = point(first, 0);
          const b = point(last, width);
          const id = 'room-prison-guard-' + room.id;
          doc.rooms.push({
            id,
            x: Math.min(a.x, b.x),
            y: Math.min(a.y, b.y),
            width: Math.abs(a.x - b.x),
            height: Math.abs(a.y - b.y),
            name: 'Guardroom',
          });
          addFloor('floor-' + id, point, first, last, width, 'flagstone');
          if (options.furnishings) {
            const desk = point(first + 0.67, 0.62);
            if (tryProp(doc, 'desk', desk, { rotation, scale: 0.79 })) {
              tryProp(doc, 'stool', point(first + 0.67, 1.24), { scale: 0.84 });
              tryProp(doc, 'book', point(first + 0.56, 0.62), { rotation, scale: 0.65 });
              if (options.torches)
                tryProp(doc, 'candle', point(first + 0.87, 0.63), { scale: 0.7 });
            }
            if (backWall) {
              const fixture = pick(random, [
                'guard-alarm-bell',
                'guard-sword-rack',
                'hanging-rope-coils',
              ] as const);
              const hint = point(last - 0.55, 0.22);
              if (!mountFixture(doc, backWall, fixture, hint, 0.76))
                mountFixture(doc, backWall, 'guard-alarm-bell', hint, 0.76);
            }
          }
          continue;
        }
        if (options.furnishings) {
          if (backWall && (primary || width >= 2)) {
            const fixture = cellFixtures[(cellIndex + fixtureOffset) % cellFixtures.length];
            mountFixture(
              doc,
              backWall,
              fixture,
              point(center, 0.2),
              last - first === 1 ? 0.46 : 0.7,
            );
          }
          tryProp(doc, 'bench', point(center, width >= 2 ? 0.98 : 0.38), {
            rotation,
            scale: last - first === 1 ? 0.44 : 0.72,
          });
          const detail = pick(random, ['chamber-pot', 'water-bucket', 'pile-of-bones'] as const);
          if (width >= 2) tryProp(doc, detail, point(first + 0.43, width - 0.42), { scale: 0.64 });
          tryProp(doc, 'dust', point(center, width - 0.4), { scale: 0.65 });
        }
        if (options.occupants && cellIndex === 0)
          tryProp(doc, 'ragged-zombie', point(center, width * 0.76), { scale: 0.72 });
        cellIndex++;
      }
      if (options.torches && primary)
        mountFixture(
          doc,
          front,
          'wall-torch',
          point(bays[Math.floor(bays.length / 2)].first, width + 0.2),
        );
    }
  };

  room.name = 'Prison';
  buildRow([divideCells({ first: 0, last: length }, count)], at, depth, true);
  const otherDepth = Math.min(3, span - depth - 1);
  if (otherDepth >= 1) {
    const bays = oppositeBays(row, portals, otherDepth, length, random);
    buildRow(bays, (along, inset) => at(along, span - inset), otherDepth, false);
  }
}
