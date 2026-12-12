import { ambientDarkness, Flame, flickerFactor, LightSample, LightSource } from './lighting';
import { LocationDocument, Point } from './location';

export interface VisibleLight {
  source: LightSource;
  samples: LightSample[];
}

export function paintFlame(
  ctx: CanvasRenderingContext2D,
  { center: { x, y }, radius, aspect = 1, angle }: Flame,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(radius, radius * aspect);
  ctx.fillStyle = '#ee632b';
  ctx.beginPath();
  ctx.moveTo(-0.88, 0.26);
  ctx.bezierCurveTo(-1.07, -0.17, -0.53, -0.54, -0.56, -0.97);
  ctx.bezierCurveTo(-0.18, -0.82, -0.26, -0.53, -0.13, -0.47);
  ctx.bezierCurveTo(0.1, -0.77, 0.38, -0.8, 0.43, -1.02);
  ctx.bezierCurveTo(0.92, -0.49, 1.06, 0.31, 0.64, 0.71);
  ctx.bezierCurveTo(0.22, 1.08, -0.68, 0.98, -0.88, 0.26);
  ctx.closePath();
  ctx.strokeStyle = '#492820';
  ctx.lineWidth = 0.24;
  ctx.stroke();
  ctx.fill();

  ctx.fillStyle = '#ffae45';
  ctx.beginPath();
  ctx.ellipse(-0.04, 0.03, 0.63, 0.66, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff1b1';
  ctx.beginPath();
  ctx.ellipse(-0.12, -0.005, 0.37, 0.43, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb755';
  ctx.fillRect(0.8, -0.72, 0.14, 0.14);
  ctx.fillRect(-0.76, 0.79, 0.095, 0.095);
  ctx.restore();
}

const lightDensity = 24;
const stops = [0, 0.035, 0.085, 0.16, 0.25, 0.38, 0.53, 0.69, 0.83, 0.94, 1];

function radialLight(
  ctx: CanvasRenderingContext2D,
  { center: { x, y }, radius, falloff, color }: LightSource,
  intensity: number,
): void {
  const tint = Number.parseInt(color.slice(1), 16);
  const rgb = [tint >> 16, (tint >> 8) & 255, tint & 255];
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  for (const stop of stops) {
    const falloffAtStop = (1 - stop ** 1.15) ** falloff;
    const core = Math.exp(-34 * stop * stop);
    const alpha = Math.min(1, intensity * 1.28 * falloffAtStop);
    const channels = rgb.map((value) => Math.round(value + (255 - value) * core * 0.58)).join(',');
    glow.addColorStop(stop, `rgba(${channels},${alpha})`);
  }
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

export function lightingPainter() {
  const lightMap = document.createElement('canvas');
  const beam = document.createElement('canvas');
  const sampleMask = document.createElement('canvas');
  const mapCtx = lightMap.getContext('2d')!;
  const beamCtx = beam.getContext('2d')!;
  const sampleCtx = sampleMask.getContext('2d')!;
  const visibility = new WeakMap<VisibleLight, HTMLCanvasElement>();

  function visibilityMask(light: VisibleLight, pixels: number): HTMLCanvasElement {
    const cached = visibility.get(light);
    if (cached) return cached;
    const mask = document.createElement('canvas');
    mask.width = mask.height = pixels;
    const ctx = mask.getContext('2d')!;
    const {
      center: { x, y },
      radius,
    } = light.source;
    const scale = pixels / (2 * radius);
    if (sampleMask.width !== pixels) sampleMask.width = sampleMask.height = pixels;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 1 / light.samples.length;

    for (const { wallOutline, shadows } of light.samples) {
      sampleCtx.setTransform(scale, 0, 0, scale, (radius - x) * scale, (radius - y) * scale);
      sampleCtx.globalCompositeOperation = 'source-over';
      sampleCtx.globalAlpha = 1;
      sampleCtx.clearRect(x - radius, y - radius, radius * 2, radius * 2);
      if (wallOutline.length) {
        sampleCtx.beginPath();
        traceLight(sampleCtx, wallOutline);
        sampleCtx.fill();
      } else {
        sampleCtx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
      sampleCtx.globalCompositeOperation = 'destination-out';
      for (const { faces, opacity } of shadows) {
        sampleCtx.globalAlpha = opacity;
        sampleCtx.beginPath();
        for (const face of faces) traceLight(sampleCtx, face);
        sampleCtx.fill();
      }
      ctx.drawImage(sampleMask, 0, 0);
    }
    visibility.set(light, mask);
    return mask;
  }

  function drawSource(ctx: CanvasRenderingContext2D, light: VisibleLight, intensity: number): void {
    const { source, samples } = light;
    if (source.type === 'point' && !samples.length) {
      radialLight(ctx, source, intensity);
      return;
    }
    const {
      center: { x, y },
      radius,
      angle,
    } = source;
    const size = radius * 2;
    const pixels = Math.ceil(size * lightDensity);
    if (beam.width !== pixels) beam.width = beam.height = pixels;
    const scale = pixels / size;
    beamCtx.setTransform(scale, 0, 0, scale, (radius - x) * scale, (radius - y) * scale);
    beamCtx.globalCompositeOperation = 'source-over';
    beamCtx.clearRect(x - radius, y - radius, size, size);
    radialLight(beamCtx, source, intensity);
    beamCtx.globalCompositeOperation = 'destination-in';
    if (source.type === 'directional') {
      const cone = beamCtx.createConicGradient(angle - Math.PI, x, y);
      cone.addColorStop(0.37, 'transparent');
      cone.addColorStop(0.44, '#000');
      cone.addColorStop(0.56, '#000');
      cone.addColorStop(0.63, 'transparent');
      beamCtx.fillStyle = cone;
      beamCtx.fillRect(x - radius, y - radius, size, size);
    }
    if (samples.length)
      beamCtx.drawImage(visibilityMask(light, pixels), x - radius, y - radius, size, size);
    ctx.drawImage(beam, x - radius, y - radius, size, size);
  }

  return (
    target: CanvasRenderingContext2D,
    doc: LocationDocument,
    roomDarkness: HTMLCanvasElement | undefined,
    lights: VisibleLight[],
    time?: number,
  ): void => {
    const ambient = ambientDarkness(doc);
    const usesAmbientMap = !!(ambient || roomDarkness);
    if (!usesAmbientMap && !lights.length) return;
    const { width, height } = doc;
    if (lightMap.width !== width * lightDensity || lightMap.height !== height * lightDensity) {
      lightMap.width = width * lightDensity;
      lightMap.height = height * lightDensity;
    }
    mapCtx.setTransform(lightDensity, 0, 0, lightDensity, 0, 0);
    mapCtx.globalCompositeOperation = 'copy';
    const color = doc.timeOfDay === 'night' ? [1, 0.97, 0.89] : [1, 1, 1];
    mapCtx.fillStyle = usesAmbientMap
      ? `rgb(${color.map((channel) => Math.round(255 * (1 - channel * ambient))).join(',')})`
      : 'transparent';
    mapCtx.fillRect(0, 0, width, height);
    if (roomDarkness) {
      mapCtx.globalCompositeOperation = 'multiply';
      mapCtx.drawImage(roomDarkness, 0, 0, width, height);
    }
    mapCtx.globalCompositeOperation = 'lighter';
    for (const light of lights) {
      const intensity = Math.min(1, light.source.strength * flickerFactor(light.source, time));
      drawSource(mapCtx, light, intensity);
    }
    target.save();
    target.globalCompositeOperation = usesAmbientMap ? 'multiply' : 'screen';
    if (!usesAmbientMap) target.globalAlpha = 0.22;
    target.drawImage(lightMap, 0, 0, width, height);
    target.restore();
  };
}

export function clipLight(ctx: CanvasRenderingContext2D, outline: Point[]): void {
  if (!outline.length) return;
  ctx.beginPath();
  traceLight(ctx, outline);
  ctx.clip();
}

function traceLight(ctx: CanvasRenderingContext2D, outline: Point[]): void {
  ctx.moveTo(outline[0].x, outline[0].y);
  for (const point of outline.slice(1)) ctx.lineTo(point.x, point.y);
  ctx.closePath();
}
