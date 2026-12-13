import { Lot } from './generation-layout';
import { LocationDocument, Prop, Wall, wallPoint, wallThickness } from './location';
import { propFootprint } from './placement';

export interface UndergroundLanding {
  stair: Prop;
  area: Lot;
}

export function reserveUndergroundLandings(
  doc: LocationDocument,
  source: readonly Prop[],
): UndergroundLanding[] {
  return source.map(({ kind, x, y, rotation, scale, scaleX, scaleY, layer }, index) => {
    const stair: Prop = {
      id: 'level-stair-' + (index + 1),
      kind,
      x,
      y,
      rotation: (rotation + 180) % 360,
      scale,
      scaleX,
      scaleY,
      layer,
    };
    doc.props.push(stair);
    const shape = propFootprint(stair);
    const left = Math.max(0, x + Math.min(...shape.map((point) => point.x)) - 0.35);
    const top = Math.max(0, y + Math.min(...shape.map((point) => point.y)) - 0.35);
    const right = Math.min(doc.width, x + Math.max(...shape.map((point) => point.x)) + 0.35);
    const bottom = Math.min(doc.height, y + Math.max(...shape.map((point) => point.y)) + 0.35);
    return { stair, area: { x: left, y: top, width: right - left, height: bottom - top } };
  });
}

export function landingOverlaps(landings: UndergroundLanding[], lot: Lot): boolean {
  return landings.some(
    ({ area: a }) =>
      a.x < lot.x + lot.width &&
      lot.x < a.x + a.width &&
      a.y < lot.y + lot.height &&
      lot.y < a.y + a.height,
  );
}

function wallSpan(wall: Wall, area: Lot): [number, number] | undefined {
  const end = { x: area.x + area.width, y: area.y + area.height };
  const margin = wallThickness(wall) / 2;
  let from = 0;
  let to = 1;
  for (const axis of ['x', 'y'] as const) {
    const start = wall.start[axis];
    const delta = wall.end[axis] - start;
    const min = area[axis] - margin;
    const max = end[axis] + margin;
    if (!delta) {
      if (start < min || start > max) return undefined;
      continue;
    }
    const a = (min - start) / delta;
    const b = (max - start) / delta;
    from = Math.max(from, Math.min(a, b));
    to = Math.min(to, Math.max(a, b));
    if (from >= to) return undefined;
  }
  return [from, to];
}

export function clearDungeonLandings(doc: LocationDocument, landings: UndergroundLanding[]): void {
  if (!landings.length) return;
  const doors = new Map<string, LocationDocument['doors']>();
  for (const door of doc.doors) {
    const onWall = doors.get(door.wallId) ?? [];
    onWall.push(door);
    doors.set(door.wallId, onWall);
  }
  doc.doors = [];
  doc.walls = doc.walls.flatMap((wall) => {
    const { start, end } = wall;
    const perimeter =
      (start.x === end.x && (start.x === 0 || start.x === doc.width)) ||
      (start.y === end.y && (start.y === 0 || start.y === doc.height));
    const spans: [number, number][] = perimeter
      ? []
      : landings.flatMap(({ area }) => {
          const span = wallSpan(wall, area);
          return span ? [span] : [];
        });
    if (!spans.length) {
      doc.doors.push(...(doors.get(wall.id) ?? []));
      return [wall];
    }
    const remain: [number, number][] = [];
    let cursor = 0;
    for (const [from, to] of spans.sort((a, b) => a[0] - b[0])) {
      if (from > cursor + 0.000001) remain.push([cursor, from]);
      cursor = Math.max(cursor, to);
    }
    if (cursor < 1 - 0.000001) remain.push([cursor, 1]);
    return remain.map(([from, to], index) => {
      const id = index === 0 ? wall.id : wall.id + '-landing-' + index;
      for (const door of doors.get(wall.id) ?? []) {
        if (door.position > from && door.position < to)
          doc.doors.push({ ...door, wallId: id, position: (door.position - from) / (to - from) });
      }
      return { ...wall, id, start: wallPoint(wall, from), end: wallPoint(wall, to) };
    });
  });
}
