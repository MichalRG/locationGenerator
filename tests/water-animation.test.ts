import { describe, expect, it } from 'vitest';
import { blankLocation, LocationDocument } from '../src/app/location';
import { drawWater, paintWaterStroke } from '../src/app/water-art';

// A real ImageData buffer, without requiring a browser or native canvas package.
function waterCanvas() {
  let pixels = new Uint8ClampedArray();
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => ({
      createImageData: (width: number, height: number) => ({
        width,
        height,
        data: new Uint8ClampedArray(width * height * 4),
      }),
      putImageData: (image: ImageData) => {
        pixels = image.data.slice();
      },
    }),
  } as unknown as HTMLCanvasElement;
  return { canvas, pixels: () => pixels.slice() };
}
const render = drawWater as (
  canvas: HTMLCanvasElement,
  doc: LocationDocument,
  time?: number,
) => void;
const alpha = (data: Uint8ClampedArray) => data.filter((_, i) => i % 4 === 3);

describe('flowing water pixels', () => {
  function checkFlow(kind: 'full tiles' | 'partial masks') {
    const doc = blankLocation(8, 8);
    if (kind === 'full tiles') doc.terrain[doc.width + 2] = 'water';
    else doc.water = paintWaterStroke(doc, { x: 2, y: 2 }, { x: 5, y: 4 }, 0.3)!;
    const before = JSON.stringify(doc);
    const { canvas, pixels } = waterCanvas();
    render(canvas, doc);
    const still = pixels();
    const dimensions = [canvas.width, canvas.height];
    expect(alpha(still).some((value) => value > 0)).toBe(true);
    expect(alpha(still).some((value) => value === 0)).toBe(true);
    render(canvas, doc, 0.25);
    const first = pixels();
    render(canvas, doc, 1.75);
    const second = pixels();
    expect(second).not.toEqual(first);
    expect(alpha(first)).toEqual(alpha(still));
    expect(alpha(second)).toEqual(alpha(still));
    expect([canvas.width, canvas.height]).toEqual(dimensions);
    render(canvas, doc);
    expect(pixels()).toEqual(still);
    expect(JSON.stringify(doc)).toBe(before);
  }

  it('flows over full tiles with fixed coverage and reversible static artwork', () =>
    checkFlow('full tiles'));
  it('flows over partial masks with fixed coverage and reversible static artwork', () =>
    checkFlow('partial masks'));

  it('keeps a dry map transparent and renders subsequently painted water', () => {
    const doc = blankLocation(8, 8);
    const { canvas, pixels } = waterCanvas();
    render(canvas, doc, 1);
    expect(alpha(pixels()).every((value) => value === 0)).toBe(true);
    const wet = { ...doc, water: paintWaterStroke(doc, { x: 2, y: 2 }, { x: 4, y: 4 }, 0.4) };
    render(canvas, wet, 2);
    expect(alpha(pixels()).some((value) => value > 0)).toBe(true);
  });
});
