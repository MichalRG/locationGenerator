import {
  Point,
  Prop,
  StairKind,
  isStair,
  propLayer,
  propLayers,
  propScaleAxes,
  stairSize,
} from './location';

interface Bounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface StairSection {
  bounds: Bounds;
  kind: StairKind;
}

interface Piece extends StairSection {
  id: string;
  center: Point;
  scale: Point;
}

export interface StairFlight {
  ids: string[];
  angle: number;
  scale: number;
  bounds: Bounds;
  body: Bounds[];
  deck: StairSection[];
  arrow: Point;
}

export function hitsStairFlight(point: Point, flight: StairFlight): boolean {
  const { angle, body } = flight;
  const x = point.x * Math.cos(angle) + point.y * Math.sin(angle);
  const y = point.y * Math.cos(angle) - point.x * Math.sin(angle);
  return body.some(
    ({ left, right, top, bottom }) => x >= left && x <= right && y >= top && y <= bottom,
  );
}

interface Join {
  body: Bounds;
  deck: StairSection[];
}

function bridge(a: Piece, b: Piece, horizontal: boolean): Join | undefined {
  const axis = (area: Bounds) =>
    horizontal
      ? { start: area.left, end: area.right, low: area.top, high: area.bottom }
      : { start: area.top, end: area.bottom, low: area.left, high: area.right };
  const [first, second] = axis(a.bounds).start <= axis(b.bounds).start ? [a, b] : [b, a];
  const before = axis(first.bounds);
  const after = axis(second.bounds);
  const low = Math.max(before.low, after.low);
  const high = Math.min(before.high, after.high);
  const along = Math.min(
    horizontal ? first.scale.x : first.scale.y,
    horizontal ? second.scale.x : second.scale.y,
  );
  const across = Math.min(
    horizontal ? first.scale.y : first.scale.x,
    horizontal ? second.scale.y : second.scale.x,
  );
  const overlap = Math.min(before.high - before.low, after.high - after.low);
  const gap = after.start - before.end;
  const depth = Math.min(before.end - before.start, after.end - after.start);
  if (
    gap > 0.225 * along ||
    gap < -depth * (horizontal ? 0.26 : 0.48) ||
    high - low < overlap * 0.53
  )
    return undefined;

  const start = Math.min(before.end, after.start) - 0.08 * along;
  const end = Math.max(before.end, after.start) + 0.08 * along;
  const middle = (start + end) / 2;
  const bounds = (from: number, to: number, pad = 0): Bounds =>
    horizontal
      ? { left: from, right: to, top: low + pad, bottom: high - pad }
      : { left: low + pad, right: high - pad, top: from, bottom: to };
  const pad = (horizontal ? 0.026 : 0.062) * across;
  const deck =
    first.kind === second.kind
      ? [{ bounds: bounds(start, end, pad), kind: first.kind }]
      : [
          { bounds: bounds(start, middle, pad), kind: first.kind },
          { bounds: bounds(middle, end, pad), kind: second.kind },
        ];
  return { body: bounds(start, end), deck };
}

export function stairFlights(props: Prop[]): Map<string, StairFlight> {
  const bearings = new Map<number, Piece[]>();
  for (const prop of props) {
    const { id, kind, rotation, x, y } = prop;
    if (!isStair(kind)) continue;
    const scale = propScaleAxes(prop);
    const bearing = rotation === 360 ? 0 : rotation;
    const angle = (bearing * Math.PI) / 180;
    const center = {
      x: x * Math.cos(angle) + y * Math.sin(angle),
      y: y * Math.cos(angle) - x * Math.sin(angle),
    };
    const halfWidth = (stairSize.width * scale.x) / 2;
    const halfHeight = (stairSize.height * scale.y) / 2;
    const pieces = bearings.get(bearing) ?? [];
    pieces.push({
      id,
      kind,
      center,
      scale,
      bounds: {
        left: center.x - halfWidth,
        right: center.x + halfWidth,
        top: center.y - halfHeight,
        bottom: center.y + halfHeight,
      },
    });
    bearings.set(bearing, pieces);
  }

  const flights = new Map<string, StairFlight>();
  for (const [bearing, pieces] of bearings) {
    const links: { neighbor: number; join: Join }[][] = pieces.map(() => []);
    for (let i = 0; i < pieces.length; i++) {
      for (let j = i + 1; j < pieces.length; j++) {
        const join = bridge(pieces[i], pieces[j], true) ?? bridge(pieces[i], pieces[j], false);
        if (!join) continue;
        links[i].push({ neighbor: j, join });
        links[j].push({ neighbor: i, join });
      }
    }

    const visited = new Set<number>();
    for (const [index, piece] of pieces.entries()) {
      if (visited.has(index) || !links[index].length) continue;
      const members = [piece];
      const joins = new Set<Join>();
      const queue = [index];
      visited.add(index);
      for (const current of queue) {
        for (const { neighbor, join } of links[current]) {
          joins.add(join);
          if (visited.has(neighbor)) continue;
          visited.add(neighbor);
          members.push(pieces[neighbor]);
          queue.push(neighbor);
        }
      }
      const body = [...members.map(({ bounds }) => bounds), ...[...joins].map(({ body }) => body)];
      const bounds = {
        left: Math.min(...body.map(({ left }) => left)),
        right: Math.max(...body.map(({ right }) => right)),
        top: Math.min(...body.map(({ top }) => top)),
        bottom: Math.max(...body.map(({ bottom }) => bottom)),
      };
      const deck = members.map(({ kind, bounds, scale }) => ({
        kind,
        bounds: {
          left: bounds.left + 0.066 * scale.x,
          right: bounds.right - 0.066 * scale.x,
          top: bounds.top + 0.026 * scale.y,
          bottom: bounds.bottom - 0.026 * scale.y,
        },
      }));
      for (const join of joins) deck.push(...join.deck);
      const scale = Math.min(...members.map(({ scale }) => Math.min(scale.x, scale.y)));
      const center = { x: (bounds.left + bounds.right) / 2, y: (bounds.top + bounds.bottom) / 2 };
      const centerFits = [-0.42, 0, 0.42].every((y) =>
        [-0.11, 0.11].every((x) =>
          deck.some(
            ({ bounds }) =>
              center.x + x * scale >= bounds.left &&
              center.x + x * scale <= bounds.right &&
              center.y + y * scale >= bounds.top &&
              center.y + y * scale <= bounds.bottom,
          ),
        ),
      );
      const nearest = members.reduce((best, member) =>
        Math.hypot(member.center.x - center.x, member.center.y - center.y) <
        Math.hypot(best.center.x - center.x, best.center.y - center.y)
          ? member
          : best,
      );
      const flight = {
        ids: members.map(({ id }) => id),
        angle: (bearing * Math.PI) / 180,
        scale,
        bounds,
        body,
        deck,
        arrow: centerFits ? center : nearest.center,
      };
      for (const { id } of members) flights.set(id, flight);
    }
  }
  return flights;
}

export function stairGroups(props: Prop[]): Prop[][] {
  const stairs = props.filter(({ kind }) => isStair(kind));
  const byId = new Map(stairs.map((stair) => [stair.id, stair]));
  const flights = new Map(
    propLayers.flatMap((layer) => [
      ...stairFlights(stairs.filter((stair) => propLayer(stair) === layer)),
    ]),
  );
  const seen = new Set<string>();
  const groups: Prop[][] = [];
  for (const stair of stairs) {
    if (seen.has(stair.id)) continue;
    const ids = flights.get(stair.id)?.ids ?? [stair.id];
    for (const id of ids) seen.add(id);
    groups.push(ids.map((id) => byId.get(id)!));
  }
  return groups;
}
