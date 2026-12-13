import { addCaveLake } from './dungeon-lake';
import { floorRegions, hitsFloor } from './floors';
import { addWall, Lot, pick, Random, tryProp } from './generation-layout';
import { CaveOptions } from './generation-options';
import { Floor, LocationDocument, Point, Prop, PropKind, Wall } from './location';
import { propFootprint } from './placement';
import { noise } from './prop-art';
import { landingOverlaps, reserveUndergroundLandings } from './underground-landings';

const samplesPerTile = 3;

interface Cavern extends Point {
  radiusX: number;
  radiusY: number;
  phase: number;
}

interface Tunnel {
  from: number;
  to: number;
  length: number;
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function distanceToTunnel(point: Point, from: Point, to: Point): number {
  const x = to.x - from.x;
  const y = to.y - from.y;
  const position = Math.max(
    0,
    Math.min(1, ((point.x - from.x) * x + (point.y - from.y) * y) / (x * x + y * y)),
  );
  return distance(point, { x: from.x + x * position, y: from.y + y * position });
}

function planCaverns(
  doc: LocationDocument,
  random: Random,
  options: CaveOptions,
): { caverns: Cavern[]; tunnels: Tunnel[]; spacing: number } {
  const { width, height } = doc;
  const density = { sparse: 205, balanced: 120, dense: 73 }[options.chambers];
  const count = Math.max(
    1,
    Math.min(26, Math.round((width * height) / density + random() * 1.2 - 0.4)),
  );
  const spacing = Math.sqrt((width * height) / count);
  const caverns: Cavern[] = [];
  for (let i = 0; i < count; i++) {
    const size = i === Math.floor(count / 2) ? 0.46 : 0.26 + random() * 0.15;
    const radiusX = Math.min(width * 0.4, spacing * size * (0.82 + random() * 0.46));
    const radiusY = Math.min(height * 0.4, spacing * size * (0.82 + random() * 0.46));
    const insetX = Math.min(width / 2, radiusX * 0.82 + 0.85);
    const insetY = Math.min(height / 2, radiusY * 0.82 + 0.85);
    const sites = Array.from({ length: 20 }, () => ({
      x: insetX + random() * (width - 2 * insetX),
      y: insetY + random() * (height - 2 * insetY),
    }));
    const score = (point: Point) => {
      if (caverns.length) return Math.min(...caverns.map((cave) => distance(cave, point)));
      if (!options.externalExit) return -distance(point, { x: width / 2, y: height / 2 });
      switch (options.entrance) {
        case 'north':
          return height - point.y;
        case 'south':
          return point.y;
        case 'west':
          return width - point.x;
        case 'east':
          return point.x;
      }
    };
    const position = sites.reduce((best, point) => (score(point) > score(best) ? point : best));
    caverns.push({ ...position, radiusX, radiusY, phase: random() * Math.PI * 2 });
  }

  const links: Tunnel[] = [];
  for (const [from, a] of caverns.entries()) {
    for (let to = from + 1; to < caverns.length; to++)
      links.push({ from, to, length: distance(a, caverns[to]) });
  }
  links.sort((a, b) => a.length - b.length);
  const active = new Set([0]);
  const tunnels: Tunnel[] = [];
  while (active.size < caverns.length) {
    const link = links.find(({ from, to }) => active.has(from) !== active.has(to))!;
    tunnels.push(link);
    active.add(link.from);
    active.add(link.to);
  }

  const loops = links.filter(
    ({ from, to, length }) =>
      length <= spacing * 2.05 &&
      !tunnels.some((link) => link.from === from && link.to === to) &&
      caverns.every(
        (cave, i) =>
          i === from ||
          i === to ||
          distanceToTunnel(cave, caverns[from], caverns[to]) >
            Math.min(cave.radiusX, cave.radiusY) * 0.75,
      ),
  );
  for (let i = 0; i < Math.min(4, Math.floor(caverns.length / 3)) && loops.length; i++) {
    const link = pick(random, loops);
    tunnels.push(link);
    loops.splice(loops.indexOf(link), 1);
  }
  return { caverns, tunnels, spacing };
}

function gridNeighbors(index: number, width: number, height: number): number[] {
  const column = index % width;
  return [
    ...(column > 0 ? [index - 1] : []),
    ...(column < width - 1 ? [index + 1] : []),
    ...(index >= width ? [index - width] : []),
    ...(index + width < width * height ? [index + width] : []),
  ];
}

function outlineFloor(doc: LocationDocument, open: ReadonlySet<number>, random: Random): Floor {
  const { width, height } = doc;
  const columns = width * samplesPerTile;
  const edges: Wall[] = [];
  const point = (x: number, y: number) => ({ x: x / samplesPerTile, y: y / samplesPerTile });
  const edge = (x: number, y: number, dx: number, dy: number) =>
    edges.push({ id: 'edge-' + edges.length, start: point(x, y), end: point(x + dx, y + dy) });
  for (const index of open) {
    const x = index % columns;
    const y = Math.floor(index / columns);
    if (!open.has(index - columns)) edge(x, y, 1, 0);
    if (!open.has(index + columns)) edge(x, y + 1, 1, 0);
    if (x === 0 || !open.has(index - 1)) edge(x, y, 0, 1);
    if (x === columns - 1 || !open.has(index + 1)) edge(x + 1, y, 0, 1);
  }
  const { outline, holes } = floorRegions(edges).at(-1)!;
  const cut = (vertex: Point, neighbor: Point, fraction: number): Point => ({
    x: vertex.x + (neighbor.x - vertex.x) * fraction,
    y: vertex.y + (neighbor.y - vertex.y) * fraction,
  });
  const onEdge = ({ x, y }: Point) => x === 0 || y === 0 || x === width || y === height;
  const smooth = (ring: Point[]): Point[] => {
    const corners = ring.filter((vertex, i) => {
      const before = ring.at(i - 1)!;
      const after = ring[(i + 1) % ring.length];
      return !(
        (before.x === vertex.x && after.x === vertex.x) ||
        (before.y === vertex.y && after.y === vertex.y)
      );
    });
    const beveled = corners.flatMap((vertex, i) => {
      if (onEdge(vertex)) return [vertex];
      const before = corners.at(i - 1)!;
      const after = corners[(i + 1) % corners.length];
      return [before, after].map((neighbor) =>
        cut(
          vertex,
          neighbor,
          Math.min(0.47, (0.15 + random() * 0.13) / distance(vertex, neighbor)),
        ),
      );
    });
    return beveled.flatMap((start, i) => {
      const end = beveled[(i + 1) % beveled.length];
      const length = distance(start, end);
      if (length < 0.9 || (onEdge(start) && onEdge(end))) return [start];
      const dx = (end.x - start.x) / length;
      const dy = (end.y - start.y) / length;
      const steps = Math.ceil(length / 0.55);
      const edge = [start];
      for (let j = 1; j < steps; j++) {
        const along = (j * length) / steps;
        const chip = (noise(Math.round(start.x * 17), Math.round(start.y * 17), j) - 0.5) * 0.22;
        edge.push({
          x: Math.max(0.01, Math.min(width - 0.01, start.x + dx * along - dy * chip)),
          y: Math.max(0.01, Math.min(height - 0.01, start.y + dy * along + dx * chip)),
        });
      }
      return edge;
    });
  };
  return {
    id: 'floor-natural-caverns',
    material: 'cavern',
    outline: smooth(outline),
    holes: holes.map(smooth),
  };
}

function lakeSite(cavern: Cavern): Lot {
  const x = Math.ceil(cavern.x - cavern.radiusX + 0.25);
  const y = Math.ceil(cavern.y - cavern.radiusY + 0.25);
  const right = Math.floor(cavern.x + cavern.radiusX - 0.25);
  const bottom = Math.floor(cavern.y + cavern.radiusY - 0.25);
  return { x, y, width: right - x, height: bottom - y };
}

export function generateCave(
  doc: LocationDocument,
  random: Random,
  options: CaveOptions,
  alignedStairs: readonly Prop[] = [],
): void {
  const { width, height } = doc;
  const columns = width * samplesPerTile;
  const rows = height * samplesPerTile;
  const { caverns, tunnels, spacing } = planCaverns(doc, random, options);
  const { entrance } = options;
  const northSouth = entrance === 'north' || entrance === 'south';
  const lowSide = entrance === 'north' || entrance === 'west';
  const entry = caverns[0];
  const acrossSize = northSouth ? width : height;
  const align = Math.max(2, Math.min(acrossSize - 3, Math.floor(northSouth ? entry.x : entry.y)));
  const border = lowSide ? 0 : (northSouth ? rows : columns) - 1;
  const edge = lowSide ? 0 : northSouth ? height : width;
  const axis = northSouth ? 'y' : 'x';
  const mouth = northSouth ? { x: align + 0.5, y: edge } : { x: edge, y: align + 0.5 };
  const dug = new Set<number>();
  const sample = (
    x: number,
    y: number,
    radiusX: number,
    radiusY: number,
    inside: (dx: number, dy: number) => boolean,
    atMouth = false,
  ) => {
    const margin = atMouth ? 0 : 1;
    const left = Math.max(margin, Math.floor((x - radiusX) * samplesPerTile));
    const top = Math.max(margin, Math.floor((y - radiusY) * samplesPerTile));
    const right = Math.min(columns - margin, Math.ceil((x + radiusX) * samplesPerTile));
    const bottom = Math.min(rows - margin, Math.ceil((y + radiusY) * samplesPerTile));
    for (let row = top; row < bottom; row++) {
      for (let col = left; col < right; col++) {
        if (inside((col + 0.5) / samplesPerTile - x, (row + 0.5) / samplesPerTile - y))
          dug.add(row * columns + col);
      }
    }
  };

  for (const cave of caverns) {
    const { x, y, radiusX, radiusY, phase } = cave;
    sample(x, y, radiusX * 1.36, radiusY * 1.36, (dx, dy) => {
      const px = dx / radiusX;
      const py = dy / radiusY;
      const angle = Math.atan2(py, px);
      const rim =
        1 +
        0.22 * Math.cos(3 * angle + phase) +
        0.11 * Math.sin(5 * angle - phase) +
        0.05 * Math.cos(11 * angle);
      return px * px + py * py <= rim * rim;
    });
  }
  const carveTunnel = (
    from: Point,
    to: Point,
    radius: number,
    bend: number,
    phase: number,
    atMouth = false,
  ) => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy) || 1;
    const steps = Math.ceil(length * 5);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const offset =
        bend *
        (Math.sin(Math.PI * t) + 0.41 * Math.sin(Math.PI * 3 * t + phase) * Math.sin(Math.PI * t));
      const x = from.x + t * dx - (dy / length) * offset;
      const y = from.y + t * dy + (dx / length) * offset;
      const reach = radius + 0.21 * Math.sin(phase + t * Math.PI * 4);
      sample(x, y, reach, reach, (ox, oy) => ox * ox + oy * oy <= reach * reach, atMouth);
    }
  };
  for (const { from, to, length } of tunnels) {
    const bend = Math.min(length * 0.24, spacing * 0.28);
    carveTunnel(
      caverns[from],
      caverns[to],
      1.11 + random() * 0.38,
      (random() < 0.5 ? -1 : 1) * bend,
      random() * 6.28,
    );
  }
  const landings = reserveUndergroundLandings(doc, alignedStairs);
  for (const { stair, area } of landings) {
    const nearest = caverns.reduce((a, b) => (distance(a, stair) <= distance(b, stair) ? a : b));
    carveTunnel(stair, nearest, 1.14, 0, 0, true);
    sample(
      area.x + area.width / 2,
      area.y + area.height / 2,
      area.width / 2,
      area.height / 2,
      () => true,
      true,
    );
  }
  if (options.externalExit) carveTunnel(mouth, entry, 1.08, 0.65, 0.35, true);
  const center = align * samplesPerTile + 1;
  const start = options.externalExit
    ? northSouth
      ? border * columns + center
      : center * columns + border
    : Math.floor(entry.y * samplesPerTile) * columns + Math.floor(entry.x * samplesPerTile);
  const open = new Set([start]);
  for (const tile of open) {
    for (const neighbor of gridNeighbors(tile, columns, rows))
      if (dug.has(neighbor)) open.add(neighbor);
  }
  const floor = outlineFloor(doc, open, random);
  doc.floors = [floor];
  for (const ring of [floor.outline, ...floor.holes]) {
    for (const [i, start] of ring.entries()) {
      const end = ring[(i + 1) % ring.length];
      if (!options.externalExit || start[axis] !== edge || end[axis] !== edge)
        addWall(doc, start, end, { material: 'rock-face', thickness: 0.34 });
    }
  }

  const lakes = [...caverns].map(lakeSite).sort((a, b) => b.width * b.height - a.width * a.height);
  const lake = lakes.find((lot) => {
    const { x, y, width, height } = lot;
    return (
      Math.min(width, height) >= 5 &&
      !landingOverlaps(landings, lot) &&
      [-0.29, 0, 0.29].every((u) =>
        [-0.29, 0, 0.29].every((v) =>
          hitsFloor(floor, { x: x + (0.5 + u) * width, y: y + (0.5 + v) * height }),
        ),
      )
    );
  });
  if (lake) addCaveLake(doc, lake, floor, options.lake);

  const place = (kind: PropKind, point: Point, scale: number) => {
    const rotation = random() * 360;
    const shape = propFootprint({ kind, scale, rotation });
    if (
      hitsFloor(floor, point) &&
      shape.every(({ x, y }) => hitsFloor(floor, { x: point.x + x, y: point.y + y }))
    )
      tryProp(doc, kind, point, { scale, rotation });
  };
  for (const cavern of caverns) {
    if (options.torches)
      place(
        'floor-torch',
        { x: cavern.x + cavern.radiusX * 0.7, y: cavern.y - cavern.radiusY * 0.24 },
        0.85,
      );
    for (let i = 0; i < 4; i++) {
      const angle = ((i + random()) * Math.PI) / 2;
      const point = {
        x: cavern.x + Math.cos(angle) * cavern.radiusX * 0.68,
        y: cavern.y + Math.sin(angle) * cavern.radiusY * 0.68,
      };
      place(
        pick(random, [
          'rock-slate',
          'rock-granite',
          'rock-mossy',
          'rock-slate',
          'animal-skeleton',
        ] as const),
        point,
        0.65 + random() * 0.55,
      );
    }
  }
}
