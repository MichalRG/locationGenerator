import { addLantern, Crossroads, integer, Lot, Random } from './generation-layout';
import { LocationDocument, Point, wallPoint } from './location';

export interface CitySideRoad extends Lot {
  axis: keyof Point;
}

interface RoadSection {
  axis: keyof Point;
  line: number;
  tiles: number[];
}

function roadSections(
  doc: LocationDocument,
  roads: readonly CitySideRoad[],
  main: Pick<Crossroads, 'x' | 'y' | 'street'>,
): RoadSection[] {
  const lines = new Map<string, { axis: keyof Point; line: number; tiles: Set<number> }>();
  for (const { axis, x, y, width, height } of roads) {
    const horizontal = axis === 'x';
    const line = horizontal ? y : x;
    const start = horizontal ? x : y;
    const length = horizontal ? width : height;
    const key = axis + line;
    let road = lines.get(key);
    if (!road) lines.set(key, (road = { axis, line, tiles: new Set() }));
    for (let tile = start; tile < start + length; tile++) {
      const col = horizontal ? tile : line;
      const row = horizontal ? line : tile;
      if (
        (col >= main.x && col < main.x + main.street) ||
        (row >= main.y && row < main.y + main.street) ||
        doc.terrain[row * doc.width + col] !== 'stone-track'
      )
        continue;
      road.tiles.add(tile);
    }
  }
  const sections: RoadSection[] = [];
  for (const { axis, line, tiles } of lines.values()) {
    const positions = [...tiles].sort((a, b) => a - b);
    let start = 0;
    for (let i = 1; i <= positions.length; i++) {
      if (positions[i] === positions[i - 1] + 1) continue;
      const length = i - start;
      if (length >= 2) {
        const count = Math.ceil(length / 6);
        for (let section = 0; section < count; section++) {
          const first = start + Math.floor((section * length) / count);
          const end = start + Math.floor(((section + 1) * length) / count);
          sections.push({ axis, line, tiles: positions.slice(first, end) });
        }
      }
      start = i;
    }
  }
  return sections;
}

function shuffle<T>(values: T[], random: Random): void {
  for (let i = values.length - 1; i > 0; i--) {
    const j = integer(random, 0, i);
    [values[i], values[j]] = [values[j], values[i]];
  }
}

export function lightCitySideStreets(
  doc: LocationDocument,
  roads: readonly CitySideRoad[],
  main: Pick<Crossroads, 'x' | 'y' | 'street'>,
  random: Random,
): void {
  const sections = roadSections(doc, roads, main);
  shuffle(sections, random);
  const walls = new Map(doc.walls.map((wall) => [wall.id, wall]));
  const entrances = doc.doors.flatMap(({ wallId, position }) => {
    const wall = walls.get(wallId);
    return wall ? [wallPoint(wall, position)] : [];
  });
  const lights = doc.props.filter(({ kind }) => kind === 'square-lantern');
  const preview = { ...doc, props: [...doc.props] };
  for (const { axis, line, tiles } of sections) {
    const middle = (tiles[0] + tiles[tiles.length - 1]) / 2;
    tiles.sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle));
    const edges = random() < 0.5 ? [0.28, 0.72] : [0.72, 0.28];
    tiles.some((tile) =>
      edges.some((edge) => {
        const point =
          axis === 'x' ? { x: tile + 0.5, y: line + edge } : { x: line + edge, y: tile + 0.5 };
        if (
          lights.some((light) => Math.hypot(light.x - point.x, light.y - point.y) < 2.8) ||
          entrances.some((door) => Math.hypot(door.x - point.x, door.y - point.y) < 0.8) ||
          !addLantern(preview, point, 130)
        )
          return false;
        lights.push(preview.props.at(-1)!);
        return true;
      }),
    );
  }

  // Sample only spots where a lantern fits, so doorways and junctions do not reduce the quota.
  const candidates = preview.props.slice(doc.props.length);
  shuffle(candidates, random);
  const min = Math.ceil(candidates.length * 0.5);
  const max = Math.max(min, Math.floor(candidates.length * 0.7));
  for (const lantern of candidates.slice(0, integer(random, min, max)))
    doc.props.push({ ...lantern, id: 'prop-' + doc.props.length });
}
