// Older iOS Safari versions limit a canvas to 4096 × 4096 pixels of backing storage.
export const maxCanvasPixels = 16_777_216;

export function boundedCanvasDensity(width: number, height: number, preferred: number): number {
  return Math.min(preferred, Math.floor(Math.sqrt(maxCanvasPixels / (width * height))));
}
