import { LocationDocument } from './location';

type ReliefMap = Pick<LocationDocument, 'width' | 'height' | 'elevation'>;
const highlightColor = [248, 226, 170];
const shadowColor = [24, 35, 29];

export function drawElevationRelief(canvas: HTMLCanvasElement, doc: ReliefMap): void {
  const { width, height, elevation } = doc;
  if (!elevation) return;

  const density = 10;
  canvas.width = width * density;
  canvas.height = height * density;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(canvas.width, canvas.height);
  const heightAt = (x: number, y: number) =>
    elevation[Math.max(0, Math.min(height - 1, y)) * width + Math.max(0, Math.min(width - 1, x))];

  const shade = new Float32Array(elevation.length);
  const slope = new Float32Array(elevation.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      const dx = (heightAt(x + 1, y) - heightAt(x - 1, y)) * 0.5;
      const dy = (heightAt(x, y + 1) - heightAt(x, y - 1)) * 0.5;
      slope[index] = Math.hypot(dx, dy);
      // A northwest light direction reveals the slope while keeping the map top-down.
      shade[index] = (0.65 + 0.62 * dx + 0.45 * dy) / Math.hypot(1, dx, dy) - 0.65;
    }
  }

  for (let py = 0; py < canvas.height; py++) {
    const y = Math.max(0, Math.min(height - 1, (py + 0.5) / density - 0.5));
    const north = Math.floor(y);
    const south = Math.min(height - 1, north + 1);
    const fy = y - north;
    for (let px = 0; px < canvas.width; px++) {
      const x = Math.max(0, Math.min(width - 1, (px + 0.5) / density - 0.5));
      const west = Math.floor(x);
      const east = Math.min(width - 1, west + 1);
      const fx = x - west;
      const nw = north * width + west;
      const ne = north * width + east;
      const sw = south * width + west;
      const se = south * width + east;
      const sample = (field: Float32Array | number[]) =>
        (field[nw] * (1 - fx) + field[ne] * fx) * (1 - fy) +
        (field[sw] * (1 - fx) + field[se] * fx) * fy;
      const heightHere = sample(elevation);
      const shadeHere = sample(shade);
      const slopeHere = sample(slope);
      const contourWidth = Math.min(0.1, slopeHere * 0.09);
      const distanceToContour = Math.abs(heightHere - Math.round(heightHere));
      const contour =
        heightHere > 0.8 && contourWidth > 0.008
          ? 0.16 * Math.max(0, 1 - distanceToContour / contourWidth)
          : 0;
      const highlight = shadeHere > 0;
      const shadow = Math.min(0.57, Math.abs(shadeHere) * (highlight ? 0.67 : 0.61));
      const visibleShade = shadow * (1 - contour);
      const alpha = visibleShade + contour;
      if (!alpha) continue;

      const color = highlight ? highlightColor : shadowColor;
      const index = (py * canvas.width + px) * 4;
      for (let channel = 0; channel < 3; channel++) {
        image.data[index + channel] = (color[channel] * visibleShade + 40 * contour) / alpha;
      }
      image.data[index + 3] = 255 * alpha;
    }
  }
  ctx.putImageData(image, 0, 0);
}
