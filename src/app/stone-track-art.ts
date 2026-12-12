import { StoneTrack } from './location';
import { ellipse, line, noise, panel } from './prop-art';

type Paint = CanvasRenderingContext2D;

const density = 96;
const depth = 0.16;
const span = 0.24;
const rows = 30;
const columns = 20;
const textures = new Map<StoneTrack, HTMLCanvasElement>();
const patterns = new WeakMap<Paint, Map<StoneTrack, CanvasPattern>>();

function trackTexture(kind: StoneTrack): HTMLCanvasElement {
  const cached = textures.get(kind);
  if (cached) return cached;
  const worn = kind === 'worn-stone-track';
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(columns * span * density);
  canvas.height = Math.round(rows * depth * density);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = worn ? '#927a5c' : '#756a59';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.scale(density, density);
  const stones = worn
    ? ['#9e9682', '#8a8371', '#a8a08d', '#a69780', '#888773']
    : ['#a49d8d', '#93958b', '#b0a694', '#898d80', '#9d9587'];
  // Draw beyond the atlas edges and wrap the variation to keep the repeat seamless.
  for (let row = -1; row <= rows; row++) {
    for (let col = -1; col <= columns; col++) {
      const c = (col + columns) % columns;
      const r = (row + rows) % rows;
      const x = (col + (Math.abs(row) % 2) * 0.5 + 0.5) * span;
      const y = (row + 0.5) * depth;
      for (let i = 0; i < 4; i++) {
        const fx = x + (noise(c, r, 9 + i * 2) - 0.5) * span;
        const fy = y + (noise(c, r, 10 + i * 2) - 0.5) * depth;
        ellipse(
          ctx,
          fx,
          fy,
          0.008 + noise(c, r, i) * 0.023,
          0.012,
          i % 2 ? '#dfc09149' : '#54453565',
          0.4,
        );
      }
      const damage =
        0.35 +
        Math.sin((c * Math.PI) / 5 + (r * Math.PI) / 15) * 0.17 +
        Math.cos((r * Math.PI) / 5 - (c * Math.PI) / 10) * 0.16;
      const roll = noise(c, r, 2);
      if (worn && roll < damage) continue;

      const wear = worn ? Math.min(1, 0.62 + roll * 0.33) : 1;
      const width = (0.193 + noise(c, r, 3) * 0.034) * wear;
      const height = (0.116 + noise(c, r, 4) * 0.028) * wear;
      const drift = worn ? 0.095 : 0.043;
      ctx.save();
      ctx.translate(x + (noise(c, r, 5) - 0.5) * drift, y + (noise(c, r, 6) - 0.5) * drift);
      ctx.rotate((noise(c, r, 7) - 0.5) * (worn ? 0.57 : 0.2));
      panel(
        ctx,
        -width / 2 + 0.009,
        -height / 2 + 0.012,
        width + 0.009,
        height + 0.007,
        '#4f473cb0',
        0.032,
      );
      panel(
        ctx,
        -width / 2,
        -height / 2,
        width,
        height,
        stones[Math.floor(noise(c, r, 8) * stones.length)],
        0.036,
      );
      line(ctx, -width * 0.3, -height * 0.31, width * 0.22, -height * 0.34, '#ece4c976', 0.014);
      if (roll > 0.63)
        line(ctx, -width * 0.16, height * 0.18, width * 0.32, height * 0.04, '#655e5152', 0.01);
      ctx.restore();
    }
  }
  textures.set(kind, canvas);
  return canvas;
}

function paintTrack(
  ctx: Paint,
  kind: StoneTrack,
  x: number,
  y: number,
  width: number,
  height: number,
): void {
  let trackPatterns = patterns.get(ctx);
  if (!trackPatterns) {
    trackPatterns = new Map();
    patterns.set(ctx, trackPatterns);
  }
  let pattern = trackPatterns.get(kind);
  if (!pattern) {
    pattern = ctx.createPattern(trackTexture(kind), 'repeat') ?? undefined;
    if (pattern) {
      // Both atlas axes are rounded to whole pixels.
      pattern.setTransform(new DOMMatrix().scale((columns * span) / trackTexture(kind).width));
      trackPatterns.set(kind, pattern);
    }
  }
  ctx.fillStyle = pattern ?? '#8e7c63';
  ctx.fillRect(x, y, width, height);
}

export interface StoneTrackMask {
  kind: StoneTrack;
  x: number;
  y: number;
  width: number;
  height: number;
  image: ImageData;
}

export function paintMaskedTracks(
  ctx: Paint,
  tracks: StoneTrackMask[],
  mask: HTMLCanvasElement,
  scratch: HTMLCanvasElement,
): void {
  const resolution = 48;
  for (const { kind, x, y, width, height, image } of tracks) {
    mask.width = image.width;
    mask.height = image.height;
    mask.getContext('2d')!.putImageData(image, 0, 0);

    scratch.width = width * resolution;
    scratch.height = height * resolution;
    const ground = scratch.getContext('2d')!;
    ground.setTransform(resolution, 0, 0, resolution, -x * resolution, -y * resolution);
    paintTrack(ground, kind, x, y, width, height);
    ground.globalCompositeOperation = 'destination-in';
    ground.drawImage(mask, x, y, width, height);
    ctx.drawImage(scratch, x, y, width, height);
  }
}

export function stoneTrackPreview(kind: StoneTrack): string {
  const canvas = document.createElement('canvas');
  canvas.width = 144;
  canvas.height = 43;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(41, 41);
  paintTrack(ctx, kind, 0.45, 0.15, canvas.width / 41, canvas.height / 41);
  return canvas.toDataURL();
}
