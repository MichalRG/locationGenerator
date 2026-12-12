import { addProp, integer, Lot, seededRandom } from './generation-layout';
import { doorHalfWidth, LocationDocument, Point, Room, wallLength } from './location';

function corridorConnections(doc: LocationDocument, walkable: Uint8Array): number[][] {
  const { width, height } = doc;
  const eastWalls = new Uint8Array(walkable.length);
  const southWalls = new Uint8Array(walkable.length);
  const doorsByWall = new Map<string, LocationDocument['doors']>();
  for (const door of doc.doors) {
    const doors = doorsByWall.get(door.wallId) ?? [];
    doors.push(door);
    doorsByWall.set(door.wallId, doors);
  }
  for (const wall of doc.walls) {
    const length = wallLength(wall);
    const doors = doorsByWall.get(wall.id) ?? [];
    for (const axis of ['x', 'y'] as const) {
      const horizontal = axis === 'x';
      const across = horizontal ? 'y' : 'x';
      const delta = wall.end[axis] - wall.start[axis];
      if (!delta) continue;
      const first = Math.max(0, Math.ceil(Math.min(wall.start[axis], wall.end[axis]) - 0.5));
      const last = Math.min(
        (horizontal ? width : height) - 1,
        Math.floor(Math.max(wall.start[axis], wall.end[axis]) - 0.5),
      );
      // Intersect the wall with each line through adjacent tile centers.
      for (let tile = first; tile <= last; tile++) {
        const t = (tile + 0.5 - wall.start[axis]) / delta;
        const crossing = wall.start[across] + (wall.end[across] - wall.start[across]) * t;
        const edge = Math.round(crossing);
        if (edge < 1 || edge >= (horizontal ? height : width) || Math.abs(crossing - edge) >= 0.5)
          continue;
        if (
          doors.some((door) => Math.abs(door.position - t) * length <= doorHalfWidth(door.double))
        )
          continue;
        if (horizontal) southWalls[(edge - 1) * width + tile] = 1;
        else eastWalls[tile * width + edge - 1] = 1;
      }
    }
  }
  return Array.from(walkable, (open, i) => {
    const neighbors: number[] = [];
    if (!open) return neighbors;
    const x = i % width;
    if (x > 0 && walkable[i - 1] && !eastWalls[i - 1]) neighbors.push(i - 1);
    if (x < width - 1 && walkable[i + 1] && !eastWalls[i]) neighbors.push(i + 1);
    if (walkable[i - width] && !southWalls[i - width]) neighbors.push(i - width);
    if (walkable[i + width] && !southWalls[i]) neighbors.push(i + width);
    return neighbors;
  });
}

function reachableTiles(connections: number[][], start: number, collapse: number): Set<number> {
  const visited = new Set([start]);
  const remaining = [start];
  for (const tile of remaining) {
    for (const next of connections[tile]) {
      if (next === collapse || visited.has(next)) continue;
      visited.add(next);
      remaining.push(next);
    }
  }
  return visited;
}

export function addDungeonCollapse(
  doc: LocationDocument,
  entry: Point,
  chamberArea: Lot,
  chamberTiles: ReadonlySet<number>,
  chamberFloors: ReadonlyMap<number, Room>,
): void {
  const random = seededRandom((doc.seed ?? '') + '/dungeon-collapse');
  if (random() >= 0.45) return;
  const { width, height } = doc;
  const walkable = Uint8Array.from(doc.terrain, (material, i) =>
    Number(material === 'stone' || chamberFloors.has(i)),
  );
  const candidates: { index: number; center: Point; rotation: number }[] = [];
  for (
    let y = Math.max(1, chamberArea.y);
    y < Math.min(height - 1, chamberArea.y + chamberArea.height);
    y++
  ) {
    for (
      let x = Math.max(1, chamberArea.x);
      x < Math.min(width - 1, chamberArea.x + chamberArea.width);
      x++
    ) {
      const index = y * width + x;
      if (!walkable[index] || chamberTiles.has(index)) continue;
      const horizontal =
        walkable[index - 1] &&
        walkable[index + 1] &&
        !walkable[index - width] &&
        !walkable[index + width];
      const vertical =
        walkable[index - width] &&
        walkable[index + width] &&
        !walkable[index - 1] &&
        !walkable[index + 1];
      if (horizontal || vertical)
        candidates.push({
          index,
          center: { x: x + 0.5, y: y + 0.5 },
          rotation: horizontal ? 90 : 0,
        });
    }
  }
  if (!candidates.length) return;
  const connections = corridorConnections(doc, walkable);
  const start = entry.y * width + entry.x;
  while (candidates.length) {
    const choice = integer(random, 0, candidates.length - 1);
    const { index, center, rotation } = candidates[choice];
    candidates[choice] = candidates[candidates.length - 1];
    candidates.pop();
    const exits = connections[index];
    if (exits.length !== 2) continue;
    if (doc.props.some((prop) => Math.hypot(prop.x - center.x, prop.y - center.y) < 0.9)) continue;
    const accessible = reachableTiles(connections, start, index);
    // Both sides of the collapse must still connect to the entrance through other passages.
    if (exits.some((exit) => !accessible.has(exit))) continue;
    addProp(doc, 'collapsed-rubble', center, { rotation: rotation + (random() < 0.5 ? 0 : 180) });
    return;
  }
}
