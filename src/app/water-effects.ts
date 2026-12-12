import { Point, WaterSettings } from './location';
import {
  WaterGeometry,
  WaterInteraction,
  waterCell,
  wetSegment,
  interactionStrength,
} from './water-geometry';
import { RiverFlowField } from './water-flow';

export interface WaterFields {
  geometry: WaterGeometry;
  interactions: WaterInteraction[];
  flow: RiverFlowField;
  interactionIndex?: Map<number, WaterInteraction[]>;
}
export interface WaterEffectSample {
  surface: number;
  shoreline: number;
  foam: number;
  interaction: number;
  current: number;
  wave: number;
  turbulence: number;
  velocity: Point;
}
export function sampleWaterEffects(
  fields: WaterFields,
  settings: WaterSettings,
  point: Point,
  time: number,
  pixelsPerTile: number,
): WaterEffectSample {
  const { geometry: g, flow } = fields;
  const interactions = fields.interactionIndex
    ? (fields.interactionIndex.get(
        Math.floor(point.y) * Math.ceil(g.width / 4) + Math.floor(point.x),
      ) ?? [])
    : fields.interactions;
  const i = waterCell(g, point),
    depth = i < 0 ? 0 : g.distance[i];
  const { x, y } = point;
  const local = i < 0 ? { x: 0, y: 0 } : flow.vectors[i];
  const t = (time * settings.flowSpeed) / 100;
  const detail = Math.min(1, Math.max(0, pixelsPerTile / 32));
  const waveScale = settings.waveIntensity / 100,
    foamScale = settings.foamIntensity / 100;
  const shore = Math.exp(-depth * 2);
  let obstacle = 0,
    shelter = 0,
    deflection = 0,
    riverFoam = 0;
  for (const item of interactions) {
    const strength = interactionStrength(item, point);
    if (item.shelter) shelter = Math.max(shelter, strength);
    else {
      obstacle += strength;
      shelter = Math.max(shelter, strength);
      deflection += strength * (x - item.center.x + 0.2);
      if (settings.profile === 'river') {
        const dx = x - item.center.x,
          dy = y - item.center.y;
        const along = dx * local.x + dy * local.y,
          across = dx * local.y - dy * local.x;
        if (Math.hypot(dx, dy) < 4) {
          const upstream = Math.exp(-((along + item.radiusY + 0.35) ** 2) * 4 - across ** 2 * 5);
          const trail =
            along > 0 ? Math.exp(-along * 1.2 - across ** 2 * 8) * Math.min(1, along * 4) : 0;
          riverFoam += upstream + trail;
        }
      }
    }
  }
  const heading = ((settings.windDirection % 360) * Math.PI) / 180;
  const river = settings.profile === 'river',
    lake = settings.profile === 'lake';
  const guided = river && Math.hypot(local.x, local.y) > 0;
  let direction = river ? local : { x: Math.sin(heading), y: -Math.cos(heading) };
  if (!river) direction = { x: direction.x + deflection * 0.7, y: direction.y + obstacle * 0.25 };
  const components = componentPresets[settings.profile];
  const rate = components.surface.speed;
  const longitudinal = guided
    ? flowCoordinate(g, flow.travel, point)
    : x * direction.x + y * direction.y;
  const phase = longitudinal * (lake ? 7 : river ? 5 : 2.5) - t * rate;
  const arrival = Math.sin(phase + Math.sin(y * 0.8 + x * 0.6) * 0.8);
  const calm = lake ? (0.25 + 0.75 * Math.min(1, depth / 3)) * (1 - shelter * 0.85) : 1;
  const wave =
    waveScale *
    calm *
    (lake ? 2 : river ? 3 : 12) *
    (Math.sin(phase) +
      (!river && !lake ? shore * 2 * Math.max(0, Math.sin(phase)) ** (2 + shore * 10) : 0) +
      0.25 * detail * Math.sin(phase * 3.1 + y * 2 - t * 0.4));
  const along = longitudinal,
    across = guided ? flowCoordinate(g, flow.lateral, point) : x * direction.y - y * direction.x;
  const current = guided
    ? detail *
      components.current.opacity *
      Math.exp(-(Math.sin(across * 19 + Math.sin(along * 0.7 - t * 0.2) * 0.4) ** 2) * 12) *
      (0.5 +
        0.5 *
          Math.sin(
            along * 1.8 - t * components.current.speed * (0.12 + Math.min(1, depth / 1.5)),
          )) **
        2
    : 0;
  const bend = i < 0 ? 0 : flow.bend[i];
  const turbulence =
    (settings.turbulence / 100) *
    (0.1 + bend * 3 + obstacle * 5) *
    Math.sin(x * 6 - y * 3 + t * 2.7);
  const shoreline =
    waveScale *
    shore *
    components.shoreline.opacity *
    (0.5 + 0.5 * Math.sin(depth * 5 + x * 0.4 + y * 0.7 - t * components.shoreline.speed));
  const foam =
    foamScale *
    detail *
    (shore * components.foam.opacity + (obstacle + riverFoam) * (river ? 12 : 8)) *
    (0.5 + 0.5 * arrival) ** 2;
  const interaction = waveScale * obstacle * 3 * Math.sin(phase * components.interaction.speed + 1);
  const shimmer =
    components.shimmer.opacity * calm * Math.sin(x * 1.1 + y * 0.7 - t * components.shimmer.speed);
  // Overlapping smooth rings, each with a zero-slope envelope at birth and death.
  let rings = 0;
  if (lake)
    for (let j = 0; j < 3; j++) {
      const age = (((t * 0.07 + j * 0.37) % 1) + 1) % 1;
      const radius = Math.hypot(x - (2 + j * 3.1), y - (3 + j * 2.3));
      rings +=
        waveScale *
        detail *
        calm *
        Math.sin(Math.PI * age) ** 2 *
        Math.exp(-((radius - age * 5) ** 2) * 14);
    }
  const speed =
    (settings.flowSpeed / 100) *
    (river ? (0.12 + Math.min(1, depth / 1.5)) * 1.5 : lake ? 0.15 : 0.6);
  const deviation =
    (settings.turbulence / 100) * Math.sin(x * 3 - y * 2 + t * 1.7) * (bend + obstacle) * 0.2;
  let velocity = {
    x: (direction.x + direction.y * deviation) * speed,
    y: (direction.y - direction.x * deviation) * speed,
  };
  if (river && !wetSegment(g, point, { x: x + velocity.x * 0.08, y: y + velocity.y * 0.08 }))
    velocity = { x: 0, y: 0 };
  return {
    surface: wave + current + turbulence + shimmer + rings,
    shoreline,
    foam,
    interaction,
    current,
    wave,
    turbulence,
    velocity,
  };
}

// Component tuning is internal; the editor exposes only the five map controls.
const componentPresets = {
  river: {
    surface: { speed: 2.8 },
    current: { speed: 2.8, opacity: 22 },
    shoreline: { speed: 0.9, opacity: 1.5 },
    foam: { opacity: 0.4 },
    interaction: { speed: 1.1 },
    shimmer: { speed: 0.4, opacity: 2 },
  },
  lake: {
    surface: { speed: 0.35 },
    current: { speed: 0, opacity: 0 },
    shoreline: { speed: 0.3, opacity: 1 },
    foam: { opacity: 0.1 },
    interaction: { speed: 0.5 },
    shimmer: { speed: 0.2, opacity: 0.6 },
  },
  sea: {
    surface: { speed: 1.6 },
    current: { speed: 0, opacity: 0 },
    shoreline: { speed: 1.6, opacity: 8 },
    foam: { opacity: 12 },
    interaction: { speed: 0.9 },
    shimmer: { speed: 0.4, opacity: 2 },
  },
};

function flowCoordinate(g: WaterGeometry, values: Float32Array, p: Point): number {
  const x = p.x * 4 - 0.5,
    y = p.y * 4 - 0.5,
    x0 = Math.floor(x),
    y0 = Math.floor(y),
    u = x - x0,
    v = y - y0;
  let result = 0,
    weight = 0;
  for (let dy = 0; dy <= 1; dy++)
    for (let dx = 0; dx <= 1; dx++) {
      const sx = x0 + dx,
        sy = y0 + dy;
      if (sx < 0 || sy < 0 || sx >= g.width || sy >= g.height) continue;
      const i = sy * g.width + sx;
      if (!g.coverage[i]) continue;
      const w = (dx ? u : 1 - u) * (dy ? v : 1 - v);
      result += values[i] * w;
      weight += w;
    }
  return weight ? result / weight : 0;
}
