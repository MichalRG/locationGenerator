import {
  LocationDocument,
  Point,
  propScaleAxes,
  isBridge,
  isBoat,
  boatSizes,
  bridgeSize,
  isBush,
  boulderKinds,
  treeKinds,
} from './location';

export interface WaterGeometry {
  width: number;
  height: number;
  coverage: Uint8Array;
  regions: Int32Array;
  distance: Float32Array;
  normals: Point[];
  regionCount: number;
}
export interface WaterInteraction {
  center: Point;
  radiusX: number;
  radiusY: number;
  rotation: number;
  shelter: boolean;
}
export function buildWaterGeometry(doc: LocationDocument): WaterGeometry {
  const width = doc.width * 4,
    height = doc.height * 4,
    count = width * height;
  const coverage = new Uint8Array(count),
    regions = new Int32Array(count).fill(-1);
  const distance = new Float32Array(count).fill(Infinity);
  const queue = new Int32Array(count);
  let tail = 0;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = y * width + x,
        tile = Math.floor(y / 4) * doc.width + Math.floor(x / 4);
      coverage[i] = +(
        doc.terrain[tile] === 'water' ||
        !!((doc.water?.[tile] ?? 0) & (1 << ((y % 4) * 4 + (x % 4))))
      );
    }
  for (let i = 0; i < count; i++)
    if (coverage[i] && neighbors(width, height, i).some((n) => !coverage[n])) {
      distance[i] = 0.125;
      queue[tail++] = i;
    }
  for (let head = 0; head < tail; head++) {
    const i = queue[head];
    for (const n of neighbors(width, height, i))
      if (coverage[n] && distance[n] > distance[i] + 0.25) {
        distance[n] = distance[i] + 0.25;
        queue[tail++] = n;
      }
  }
  let regionCount = 0;
  for (let start = 0; start < count; start++)
    if (coverage[start] && regions[start] < 0) {
      tail = 1;
      queue[0] = start;
      regions[start] = regionCount;
      for (let head = 0; head < tail; head++)
        for (const n of neighbors(width, height, queue[head]))
          if (coverage[n] && regions[n] < 0) {
            regions[n] = regionCount;
            queue[tail++] = n;
          }
      regionCount++;
    }
  for (let i = 0; i < count; i++)
    if (!Number.isFinite(distance[i]))
      distance[i] = coverage[i] ? Math.min(doc.width, doc.height) / 2 : 0;
  const normals = Array.from({ length: count }, (_, i) => {
    const x = i % width,
      y = Math.floor(i / width);
    return {
      x:
        (distance[y * width + Math.min(width - 1, x + 1)] -
          distance[y * width + Math.max(0, x - 1)]) *
        2,
      y:
        (distance[Math.min(height - 1, y + 1) * width + x] -
          distance[Math.max(0, y - 1) * width + x]) *
        2,
    };
  });
  return { width, height, coverage, regions, distance, normals, regionCount };
}
export function deriveWaterInteractions(doc: LocationDocument): WaterInteraction[] {
  return doc.props.flatMap((prop) => {
    const bridge = isBridge(prop.kind),
      boat = isBoat(prop.kind);
    const shelter =
      isBush(prop.kind) ||
      treeKinds.some((kind) => kind === prop.kind) ||
      /tree|willow|reed/.test(prop.kind);
    if (
      !bridge &&
      !boat &&
      !shelter &&
      !prop.kind.includes('rock') &&
      !boulderKinds.includes(prop.kind as (typeof boulderKinds)[number])
    )
      return [];
    const scale = propScaleAxes(prop),
      rotation = (prop.rotation * Math.PI) / 180;
    const size = bridge
      ? bridgeSize
      : boat
        ? boatSizes[prop.kind as keyof typeof boatSizes]
        : { width: 1.2, height: 0.8 };
    const radiusX = (size.width * scale.x) / 2,
      radiusY = (size.height * scale.y) / 2;
    return (bridge ? [-0.65, 0.65] : [0]).map((offset) => ({
      center: {
        x: prop.x + Math.cos(rotation) * radiusX * offset,
        y: prop.y + Math.sin(rotation) * radiusX * offset,
      },
      radiusX: bridge ? 0.22 * scale.x : radiusX,
      radiusY: bridge ? 0.22 * scale.y : radiusY,
      rotation,
      shelter,
    }));
  });
}
export function waterCell(g: WaterGeometry, p: Point): number {
  const x = Math.floor(p.x * 4),
    y = Math.floor(p.y * 4);
  return x < 0 || y < 0 || x >= g.width || y >= g.height ? -1 : y * g.width + x;
}
export function wetSegment(g: WaterGeometry, a: Point, b: Point): boolean {
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 32));
  let previous = -1;
  for (let j = 0; j <= steps; j++) {
    const i = waterCell(g, {
      x: a.x + ((b.x - a.x) * j) / steps,
      y: a.y + ((b.y - a.y) * j) / steps,
    });
    if (i < 0 || !g.coverage[i]) return false;
    if (
      previous >= 0 &&
      previous % g.width !== i % g.width &&
      Math.floor(previous / g.width) !== Math.floor(i / g.width)
    ) {
      const sideA = Math.floor(previous / g.width) * g.width + (i % g.width);
      const sideB = Math.floor(i / g.width) * g.width + (previous % g.width);
      if (!g.coverage[sideA] || !g.coverage[sideB]) return false;
    }
    previous = i;
  }
  return true;
}
export function neighbors(width: number, height: number, i: number): number[] {
  const x = i % width,
    y = Math.floor(i / width);
  return [
    x > 0 ? i - 1 : -1,
    x + 1 < width ? i + 1 : -1,
    y > 0 ? i - width : -1,
    y + 1 < height ? i + width : -1,
  ].filter((n) => n >= 0);
}
export function interactionStrength(interaction: WaterInteraction, point: Point): number {
  const dx = point.x - interaction.center.x,
    dy = point.y - interaction.center.y;
  const c = Math.cos(interaction.rotation),
    s = Math.sin(interaction.rotation);
  const r = Math.hypot(
    (dx * c + dy * s) / (interaction.radiusX + 0.9),
    (-dx * s + dy * c) / (interaction.radiusY + 0.9),
  );
  return Math.max(0, 1 - r) ** 2;
}
