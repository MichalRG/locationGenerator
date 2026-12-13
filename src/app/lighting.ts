import {
  doorHalfWidth,
  isCeilingLight,
  isFireplace,
  isLight,
  isWallLight,
  LightKind,
  LightSettings,
  lightPixelsPerTile,
  LocationDocument,
  Point,
  Prop,
  PropScale,
  propScaleAxes,
  wallLength,
  wallPoint,
  windowHalfWidth,
  windowTransmitsLight,
} from './location';
import { WorldCaster } from './shadow-casters';

type FlameKind = Exclude<
  LightKind,
  'magical-crystal' | 'ceiling-lamp' | 'ceiling-chandelier' | 'lighthouse' | 'lighthouse-beacon'
>;
const flameSizes: Record<FlameKind, { radius: number; offset: number; reach: number }> = {
  candle: { radius: 0.064, offset: 0, reach: 1.65 },
  'square-lantern': { radius: 0.1, offset: 0, reach: 2.4 },
  'wall-lantern': { radius: 0.066, offset: 0.116, reach: 2.4 },
  'hanging-lantern-post': { radius: 0.071, offset: 0.29, reach: 3.2 },
  'brass-candle-sconce': { radius: 0.045, offset: 0.083, reach: 2.8 },
  'double-candle-sconce': { radius: 0.045, offset: 0.088, reach: 3.2 },
  'triple-candle-sconce': { radius: 0.045, offset: 0.092, reach: 3.5 },
  'iron-lantern-sconce': { radius: 0.066, offset: 0.157, reach: 3.0 },
  'ring-candle-sconce': { radius: 0.045, offset: 0.12, reach: 2.8 },
  'clover-candle-sconce': { radius: 0.045, offset: 0.134, reach: 2.8 },
  'diamond-candle-sconce': { radius: 0.045, offset: 0.15, reach: 2.8 },
  'laurel-candle-sconce': { radius: 0.045, offset: 0.127, reach: 2.8 },
  'wooden-candle-sconce': { radius: 0.045, offset: 0.105, reach: 2.8 },
  'banner-candle-sconce': { radius: 0.045, offset: -0.307, reach: 2.8 },
  brazier: { radius: 0.183, offset: 0, reach: 4.7 },
  'stone-oven': { radius: 0.152, offset: -0.108, reach: 3.65 },
  'bread-oven': { radius: 0.152, offset: 0.26, reach: 3.65 },
  campfire: { radius: 0.21, offset: 0, reach: 4.6 },
  'fire-pit': { radius: 0.238, offset: 0, reach: 5.2 },
  fireplace: { radius: 0.175, offset: 0.045, reach: 5.1 },
  'masonry-fireplace': { radius: 0.175, offset: 0.09, reach: 5.1 },
  'fireplace-with-tools': { radius: 0.175, offset: 0.05, reach: 5.1 },
  'floor-torch': { radius: 0.179, offset: 0, reach: 4.3 },
  'wall-torch': { radius: 0.154, offset: 0.12, reach: 4.1 },
};

const presets: Record<LightKind, readonly [radius: number, intensity: number]> = {
  candle: [50, 0.4],
  'square-lantern': [120, 0.68],
  'wall-lantern': [120, 0.68],
  'hanging-lantern-post': [155, 0.74],
  lighthouse: [430, 0.92],
  'lighthouse-beacon': [430, 0.92],
  'brass-candle-sconce': [135, 0.64],
  'double-candle-sconce': [155, 0.74],
  'triple-candle-sconce': [170, 0.82],
  'iron-lantern-sconce': [145, 0.7],
  'ring-candle-sconce': [135, 0.64],
  'clover-candle-sconce': [135, 0.64],
  'diamond-candle-sconce': [135, 0.64],
  'laurel-candle-sconce': [135, 0.64],
  'wooden-candle-sconce': [135, 0.64],
  'banner-candle-sconce': [135, 0.64],
  'ceiling-lamp': [180, 0.7],
  'ceiling-chandelier': [204, 0.8],
  'floor-torch': [100, 0.7],
  'wall-torch': [100, 0.7],
  fireplace: [150, 0.85],
  'masonry-fireplace': [150, 0.85],
  'fireplace-with-tools': [150, 0.85],
  campfire: [200, 0.9],
  'fire-pit': [200, 0.9],
  brazier: [150, 0.8],
  'stone-oven': [120, 0.65],
  'bread-oven': [120, 0.65],
  'magical-crystal': [120, 0.75],
};

interface Segment {
  start: Point;
  end: Point;
}

interface LightArea {
  center: Point;
  radius: number;
}

export interface LightSource extends LightArea {
  id: string;
  strength: number;
  type: LightSettings['type'];
  color: string;
  falloff: number;
  angle: number;
  castShadows: boolean;
  height: number;
  emitterSize: number;
  flicker: LightSettings['flicker'];
  phase: number;
}

export interface Flame {
  kind: FlameKind;
  center: Point;
  radius: number;
  aspect?: number;
  angle: number;
}

export function isFlameProp(kind: unknown): kind is FlameKind {
  return typeof kind === 'string' && Object.hasOwn(flameSizes, kind);
}

export function lightSettings(
  prop: Pick<Prop, 'kind' | 'light' | 'lightIntensity'> & PropScale,
): LightSettings {
  if (prop.light) return prop.light;
  const { kind } = prop;
  const beacon = kind === 'lighthouse' || kind === 'lighthouse-beacon';
  const [radius, intensity] = isLight(kind) ? presets[kind] : [120, 0.75];
  const flame = isFlameProp(kind) ? flameSizes[kind] : undefined;
  const legacyIntensity = prop.lightIntensity === undefined ? undefined : prop.lightIntensity / 100;
  const scale = propScaleAxes(prop);
  const legacyRadius =
    legacyIntensity !== undefined && flame
      ? Math.round(
          flame.reach *
            (0.48 + 0.52 * legacyIntensity) *
            Math.sqrt(Math.sqrt(scale.x * scale.y)) *
            lightPixelsPerTile,
        )
      : undefined;
  return {
    enabled: isLight(kind),
    type: beacon ? 'directional' : 'point',
    radius: legacyRadius ?? radius,
    intensity: legacyIntensity ?? intensity,
    color:
      kind === 'magical-crystal'
        ? '#78d8ff'
        : beacon
          ? '#ffe4a3'
          : isCeilingLight(kind)
            ? '#ffd486'
            : '#ffaa44',
    falloff: 2,
    offset: { x: 0, y: Math.round((flame?.offset ?? 0) * lightPixelsPerTile * 100) / 100 },
    castShadows: !beacon,
    flicker: { enabled: !!flame, amplitude: 0.08, speed: 3 },
  };
}

export function ambientDarkness(doc: LocationDocument): number {
  const mode = doc.timeOfDay ?? 'day';
  return doc.ambientDarkness?.[mode] ?? (mode === 'night' ? 0.68 : 0);
}

export interface LightOpening {
  wallId: string;
  position: number;
  halfWidth: number;
  kind: 'window' | 'door';
}

export function lightOpenings(doc: LocationDocument): LightOpening[] {
  return [
    ...(doc.windows ?? []).filter(windowTransmitsLight).map(({ wallId, position }) => ({
      wallId,
      position,
      halfWidth: windowHalfWidth,
      kind: 'window' as const,
    })),
    ...doc.doors
      .filter((door) => door.material === 'iron-bars' || (door.rotation ?? 0) % 180 === 90)
      .map((door) => ({
        wallId: door.wallId,
        position: door.position,
        halfWidth: doorHalfWidth(door.double),
        kind: 'door' as const,
      })),
  ];
}

export function propFlame(prop: Prop): Flame | undefined {
  if (!isFlameProp(prop.kind) || prop.lit === false) return;
  const scale = propScaleAxes(prop);
  const { offset, radius } = flameSizes[prop.kind];
  const angle = (prop.rotation * Math.PI) / 180;
  return {
    kind: prop.kind,
    center: {
      x: prop.x - Math.sin(angle) * offset * scale.y,
      y: prop.y + Math.cos(angle) * offset * scale.y,
    },
    radius: radius * scale.x,
    aspect: scale.y / scale.x,
    angle,
  };
}

export function lightSource(prop: Prop): LightSource | undefined {
  if ((!prop.light && !isLight(prop.kind)) || prop.lit === false) return;
  const settings = lightSettings(prop);
  if (!settings.enabled || settings.intensity === 0) return;
  const angle = (prop.rotation * Math.PI) / 180;
  const wallFixture = prop.kind !== 'wall-torch' && isWallLight(prop.kind);
  const scale = propScaleAxes(prop);
  const x = (settings.offset.x * scale.x) / lightPixelsPerTile;
  const y = (settings.offset.y * scale.y) / lightPixelsPerTile;
  let seed = 0;
  for (let i = 0; i < prop.id.length; i++) seed = (Math.imul(seed, 31) + prop.id.charCodeAt(i)) | 0;
  return {
    id: prop.id,
    center: {
      x: prop.x + Math.cos(angle) * x - Math.sin(angle) * y,
      y: prop.y + Math.sin(angle) * x + Math.cos(angle) * y,
    },
    radius: settings.radius / lightPixelsPerTile,
    strength: settings.intensity,
    type: settings.type,
    color: settings.color,
    falloff: settings.falloff,
    angle: angle + (wallFixture ? Math.PI / 2 : -Math.PI / 2),
    castShadows: settings.castShadows,
    height: isCeilingLight(prop.kind)
      ? 2.65
      : (isFireplace(prop.kind) ? 1.08 : prop.kind.endsWith('torch') || wallFixture ? 1.65 : 0.72) *
        Math.sqrt(scale.x * scale.y),
    emitterSize: isFireplace(prop.kind) ? 0.19 * scale.x : 0,
    flicker: settings.flicker,
    phase: ((seed >>> 0) / 0x100000000) * Math.PI * 2,
  };
}

export function flickerFactor(light: LightSource, time?: number): number {
  if (time === undefined || !light.flicker.enabled) return 1;
  const t = time * light.flicker.speed * Math.PI * 2;
  const p = light.phase;
  const wave =
    0.58 * Math.sin(t * 0.73 + p) +
    0.28 * Math.sin(t * 1.37 + p * 3) +
    0.14 * Math.sin(t * 2.67 - p);
  return 1 + light.flicker.amplitude * wave;
}

export function lightBlockers(doc: LocationDocument): Segment[] {
  const openings = new Map<string, LightOpening[]>();
  for (const opening of lightOpenings(doc)) {
    const onWall = openings.get(opening.wallId) ?? [];
    onWall.push(opening);
    openings.set(opening.wallId, onWall);
  }
  return doc.walls.flatMap((wall) => {
    const onWall = openings.get(wall.id);
    if (!onWall) return [wall];
    const length = wallLength(wall);
    const blockers: Segment[] = [];
    let closedFrom = 0;
    for (const opening of onWall.sort((a, b) => a.position - b.position)) {
      const start = Math.max(0, opening.position - opening.halfWidth / length);
      const end = Math.min(1, opening.position + opening.halfWidth / length);
      if (start > closedFrom)
        blockers.push({
          start: wallPoint(wall, closedFrom),
          end: wallPoint(wall, start),
        });
      closedFrom = Math.max(closedFrom, end);
    }
    if (closedFrom < 1) blockers.push({ start: wallPoint(wall, closedFrom), end: wall.end });
    return blockers;
  });
}

interface RelativeSegment {
  x: number;
  y: number;
  dx: number;
  dy: number;
}

function relativeSegment(start: Point, end: Point, center: Point): RelativeSegment {
  return { x: start.x - center.x, y: start.y - center.y, dx: end.x - start.x, dy: end.y - start.y };
}

function rayDistance(x: number, y: number, segment: RelativeSegment): number {
  const divisor = x * segment.dy - y * segment.dx;
  if (Math.abs(divisor) < 0.00000001) return Infinity;
  const alongEdge = (segment.x * y - segment.y * x) / divisor;
  if (alongEdge < 0 || alongEdge > 1) return Infinity;
  const distance = (segment.x * segment.dy - segment.y * segment.dx) / divisor;
  return distance > 0.000001 ? distance : Infinity;
}

export function lightOutline(light: LightArea, blockers: Segment[]): Point[] {
  const { center, radius } = light;
  const nearby = blockers.filter(
    ({ start, end }) =>
      Math.min(start.x, end.x) <= center.x + radius &&
      Math.max(start.x, end.x) >= center.x - radius &&
      Math.min(start.y, end.y) <= center.y + radius &&
      Math.max(start.y, end.y) >= center.y - radius,
  );
  if (!nearby.length) return [];

  const angles = Array.from({ length: 64 }, (_, i) => (i / 64) * Math.PI * 2 - Math.PI);
  const wrapped = (angle: number) => ((angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  const relative = nearby.map(({ start, end }) => {
    for (const point of [start, end]) {
      const angle = Math.atan2(point.y - center.y, point.x - center.x);
      angles.push(wrapped(angle - 0.0001), angle, wrapped(angle + 0.0001));
    }
    return relativeSegment(start, end, center);
  });

  return angles
    .sort((a, b) => a - b)
    .map((angle) => {
      const x = Math.cos(angle);
      const y = Math.sin(angle);
      let distance = radius;
      for (const segment of relative) distance = Math.min(distance, rayDistance(x, y, segment));
      return { x: center.x + distance * x, y: center.y + distance * y };
    });
}

interface PropShadow {
  faces: Point[][];
  opacity: number;
}

export interface LightSample {
  wallOutline: Point[];
  shadows: PropShadow[];
}

function containsPoint(caster: WorldCaster, point: Point): boolean {
  if (
    point.x < caster.minX ||
    point.x > caster.maxX ||
    point.y < caster.minY ||
    point.y > caster.maxY
  )
    return false;
  let inside = false;
  for (const [i, start] of caster.vertices.entries()) {
    const end = caster.vertices[(i + 1) % caster.vertices.length];
    if (
      start.y > point.y !== end.y > point.y &&
      point.x < start.x + ((end.x - start.x) * (point.y - start.y)) / (end.y - start.y)
    )
      inside = !inside;
  }
  return inside;
}

function projectShadow(
  origin: Point,
  radius: number,
  lightHeight: number,
  caster: WorldCaster,
): PropShadow {
  const faces: Point[][] = [];
  const heightLimit =
    caster.height < lightHeight ? lightHeight / (lightHeight - caster.height) : Infinity;
  for (const [i, start] of caster.vertices.entries()) {
    const end = caster.vertices[(i + 1) % caster.vertices.length];
    const x = end.x - start.x;
    const y = end.y - start.y;
    const distance = (x * (origin.y - start.y) - y * (origin.x - start.x)) / Math.hypot(x, y);
    if (!(distance > 0.000001) || distance >= radius) continue;
    // The top surface receives light. Only its far-facing edges project onto the floor.
    const factor = Math.min(heightLimit, radius / distance);
    const project = (point: Point): Point => ({
      x: origin.x + (point.x - origin.x) * factor,
      y: origin.y + (point.y - origin.y) * factor,
    });
    faces.push([start, end, project(end), project(start)]);
  }
  return { faces, opacity: caster.opacity };
}

const sampleOffsets: readonly Point[] = [
  { x: 0, y: 0 },
  { x: -0.65, y: -0.34 },
  { x: 0.58, y: -0.41 },
  { x: 0.68, y: 0.3 },
  { x: -0.59, y: 0.43 },
];

export function lightSamples(
  light: LightSource,
  walls: Segment[],
  casters: WorldCaster[],
): LightSample[] {
  if (!light.castShadows) return [];
  const { center, radius, emitterSize } = light;
  const reach = radius + emitterSize;
  const nearby = casters.filter(
    (caster) =>
      caster.id !== light.id &&
      caster.minX <= center.x + reach &&
      caster.maxX >= center.x - reach &&
      caster.minY <= center.y + reach &&
      caster.maxY >= center.y - reach &&
      !containsPoint(caster, center),
  );
  const offsets = emitterSize ? sampleOffsets : sampleOffsets.slice(0, 1);
  const angle = light.angle + Math.PI / 2;
  const cos = Math.cos(angle) * emitterSize;
  const sin = Math.sin(angle) * emitterSize;
  const samples = offsets.map(({ x, y }) => {
    let origin = { x: center.x + x * cos - y * sin, y: center.y + x * sin + y * cos };
    const dx = origin.x - center.x,
      dy = origin.y - center.y;
    const length = Math.hypot(dx, dy);
    if (
      length &&
      walls.some(
        ({ start, end }) =>
          rayDistance(dx / length, dy / length, relativeSegment(start, end, center)) <= length,
      )
    )
      origin = center;
    const shadows = nearby
      .filter((caster) => !containsPoint(caster, origin))
      .map((caster) => projectShadow(origin, reach, light.height, caster))
      .filter(({ faces }) => faces.length);
    return { wallOutline: lightOutline({ center: origin, radius: reach }, walls), shadows };
  });
  return samples.some(({ wallOutline, shadows }) => wallOutline.length || shadows.length)
    ? samples
    : [];
}
