type Paint = CanvasRenderingContext2D;

export function noise(x: number, y: number, index = 0): number {
  let bits =
    Math.imul(x + 197, 374761393) ^
    Math.imul(y + 83, 668265263) ^
    Math.imul(index + 11, 1442695041);
  bits = Math.imul(bits ^ (bits >>> 13), 1274126177);
  return ((bits ^ (bits >>> 16)) >>> 0) / 4294967296;
}

export function ellipse(
  ctx: Paint,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
  angle = 0,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  ctx.fill();
}

export function line(
  ctx: Paint,
  x: number,
  y: number,
  toX: number,
  toY: number,
  color: string,
  width: number,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(toX, toY);
  ctx.stroke();
}

export function panel(
  ctx: Paint,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
  radius = 0.025,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

export function planks(
  ctx: Paint,
  x: number,
  y: number,
  width: number,
  height: number,
  colors: readonly string[],
): void {
  const spacing = height / colors.length;
  for (const [index, color] of colors.entries()) {
    const top = y + index * spacing;
    panel(ctx, x, top, width, spacing - 0.013, color, 0.01);
    panel(
      ctx,
      x + width * 0.09,
      top + spacing * 0.31,
      width * (index % 2 ? 0.63 : 0.46),
      0.013,
      '#e1be863e',
      0.005,
    );
  }
}
