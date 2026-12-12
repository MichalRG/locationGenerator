import { ellipse, line, noise, panel } from './prop-art';

type Paint = CanvasRenderingContext2D;

export function paintSacrificialAltar(ctx: Paint): void {
  panel(ctx, -0.46, -0.41, 0.96, 0.91, '#25211da1', 0.09);
  panel(ctx, -0.48, -0.47, 0.96, 0.92, '#45443f', 0.1);
  panel(ctx, -0.451, -0.447, 0.902, 0.797, '#9d9783', 0.085);
  panel(ctx, -0.409, -0.383, 0.818, 0.668, '#706b60', 0.057);
  panel(ctx, -0.367, -0.321, 0.734, 0.544, '#565047', 0.047);
  panel(ctx, -0.34, -0.29, 0.68, 0.48, '#7b7365', 0.038);
  panel(ctx, -0.118, -0.288, 0.236, 0.477, '#613d45', 0.018);
  for (const x of [-0.108, 0.108]) line(ctx, x, -0.271, x, 0.169, '#9b6b5b', 0.014);
  ellipse(ctx, 0, -0.045, 0.081, 0.132, '#3a302a');
  ellipse(ctx, 0, -0.054, 0.069, 0.111, '#bf9e62');
  ellipse(ctx, 0, -0.05, 0.052, 0.084, '#6d533a');
  ellipse(ctx, -0.012, -0.073, 0.033, 0.048, '#ad8d58');
  for (const x of [-0.31, 0.31]) {
    for (const y of [-0.2, 0.105]) {
      ellipse(ctx, x, y, 0.039, 0.058, '#35312b');
      ellipse(ctx, x, y - 0.011, 0.029, 0.043, '#a98e61');
      ellipse(ctx, x, y - 0.007, 0.016, 0.024, '#51443a');
    }
  }
  line(ctx, -0.46, -0.016, -0.41, 0.041, '#4f493d', 0.022);
  line(ctx, -0.41, 0.041, -0.43, 0.133, '#4f493d', 0.018);
  line(ctx, 0.44, -0.33, 0.398, -0.254, '#504a40', 0.023);
  line(ctx, -0.345, 0.383, 0.347, 0.383, '#28272183', 0.025);
}

export function paintCollapsedRubble(ctx: Paint): void {
  const stone = (x: number, y: number, width: number, height: number, angle: number, i: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(width, height);
    ctx.beginPath();
    ctx.moveTo(-0.49, -0.07);
    ctx.lineTo(-0.28, -0.45);
    ctx.lineTo(0.26, -0.47);
    ctx.lineTo(0.49, -0.17);
    ctx.lineTo(0.33, 0.41);
    ctx.lineTo(-0.15, 0.49);
    ctx.lineTo(-0.43, 0.3);
    ctx.closePath();
    ctx.fillStyle = ['#746f63', '#8e897a', '#a69d87', '#817b70'][i % 4];
    ctx.fill();
    ctx.fillStyle = '#29282473';
    ctx.beginPath();
    ctx.moveTo(-0.15, 0.49);
    ctx.lineTo(0.33, 0.41);
    ctx.lineTo(0.49, -0.17);
    ctx.lineTo(0.21, 0.13);
    ctx.lineTo(-0.13, 0.23);
    ctx.fill();
    line(ctx, -0.4, -0.12, -0.24, -0.36, '#d3c7a677', 0.055);
    line(ctx, -0.24, -0.36, 0.18, -0.39, '#d3c7a677', 0.055);
    line(ctx, -0.13, 0.23, -0.22, -0.04, '#473f36a1', 0.036);
    ctx.restore();
  };
  ellipse(ctx, 0.02, 0.055, 0.48, 0.38, '#28241b85', -0.14);
  for (let i = 0; i < 21; i++) {
    const angle = i * 2.4;
    const reach = 0.28 + noise(i, 3) * 0.19;
    const size = 0.045 + noise(i, 11) * 0.11;
    stone(Math.cos(angle) * reach, Math.sin(angle) * reach, size, size * 0.8, i, i);
  }
  line(ctx, -0.44, 0.19, 0.4, -0.22, '#392c21', 0.12);
  line(ctx, -0.44, 0.17, 0.4, -0.24, '#8e6746', 0.078);
  line(ctx, -0.42, 0.159, 0.37, -0.233, '#bf9a69', 0.02);
  const blocks = [
    [-0.31, -0.15, 0.33, 0.31, 0.31],
    [0.26, -0.21, 0.36, 0.29, -0.54],
    [-0.18, 0.22, 0.31, 0.32, -0.21],
    [0.23, 0.18, 0.35, 0.32, 0.43],
    [-0.03, -0.09, 0.43, 0.42, -0.19],
    [0.06, 0.1, 0.24, 0.19, 0.32],
  ];
  blocks.forEach(([x, y, width, height, angle], i) => stone(x, y, width, height, angle, i));
}

function rockNoise(x: number, y: number): number {
  const col = Math.floor(x);
  const row = Math.floor(y);
  const u = x - col;
  const v = y - row;
  const a = noise(col, row);
  const b = noise(col, row + 1);
  const top = a + (noise(col + 1, row) - a) * u;
  const bottom = b + (noise(col + 1, row + 1) - b) * u;
  return top + (bottom - top) * v - 0.5;
}

export function bedrockShade(x: number, y: number): number {
  return (
    rockNoise(x * 0.83, y * 0.85) * 32 +
    rockNoise(x * 3.2, y * 3.7) * 26 +
    rockNoise(x * 8.3, y * 9.1) * 21
  );
}

export function paintCavernFloor(
  ctx: Paint,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
): void {
  for (let y = Math.floor(minY) - 1; y < maxY + 1; y++) {
    for (let x = Math.floor(minX) - 1; x < maxX + 1; x++) {
      const px = x + noise(x, y, 4);
      const py = y + noise(x, y, 5);
      const size = 0.26 + noise(x, y, 6) * 0.62;
      ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const angle = (i / 7) * Math.PI * 2 + noise(x, y, 7);
        const reach = size * (0.63 + noise(x, y, 8 + i) * 0.4);
        ctx.lineTo(px + Math.cos(angle) * reach, py + Math.sin(angle) * reach * 0.72);
      }
      ctx.closePath();
      ctx.fillStyle = noise(x, y, 17) < 0.45 ? '#aa987a23' : '#37352e36';
      ctx.fill();
      if (noise(x, y, 18) > 0.43) {
        const reach = size * 0.62;
        line(ctx, px - reach, py - reach * 0.35, px, py + 0.07, '#28272167', 0.024);
        line(ctx, px, py + 0.07, px + reach, py - reach * 0.21, '#28272154', 0.018);
      }
      for (let i = 0; i < 12; i++) {
        const sx = x + noise(x, y, 20 + i * 2);
        const sy = y + noise(x, y, 21 + i * 2);
        const length = 0.027 + noise(x, y, 50 + i) * 0.067;
        line(
          ctx,
          sx,
          sy,
          sx + length,
          sy + length * ((i % 3) - 1),
          i % 2 ? '#c1ab875b' : '#2a2a236c',
          0.021,
        );
      }
    }
  }
}

export function paintCobweb(ctx: Paint): void {
  const origin = -0.46;
  const rays = [0.03, 0.35, 0.68, 0.98, 1.28, 1.54];
  const point = (angle: number, t: number) => ({
    x: origin + Math.cos(angle) * t,
    y: origin + Math.sin(angle) * t,
  });
  for (const [i, angle] of rays.entries()) {
    const tip = point(angle, 0.96 - (i % 3) * 0.065);
    line(ctx, origin, origin, tip.x, tip.y, '#e1e2d5a5', 0.021);
  }
  for (const radius of [0.17, 0.34, 0.52, 0.71, 0.86]) {
    ctx.beginPath();
    ctx.moveTo(point(rays[0], radius).x, point(rays[0], radius).y);
    for (let i = 1; i < rays.length; i++) {
      const end = point(rays[i], radius);
      const bend = point((rays[i] + rays[i - 1]) / 2, radius * 0.88);
      ctx.quadraticCurveTo(bend.x, bend.y, end.x, end.y);
    }
    ctx.lineWidth = 0.016;
    ctx.strokeStyle = '#e3e3d293';
    ctx.stroke();
  }
}

export function paintDust(ctx: Paint): void {
  for (let i = 0; i < 55; i++) {
    const angle = i * 2.4;
    const reach = 0.5 * Math.sqrt(noise(i, 2));
    const x = Math.cos(angle) * reach;
    const y = Math.sin(angle) * reach;
    ellipse(
      ctx,
      x,
      y,
      0.02 + noise(i, 8) * 0.075,
      0.014 + noise(i, 9) * 0.038,
      i < 10 ? '#d9c8a448' : '#b0a38c26',
      angle,
    );
  }
}

export function paintTreasure(ctx: Paint, hoard: boolean): void {
  if (hoard) {
    panel(ctx, -0.43, -0.43, 0.73, 0.57, '#372820', 0.048);
    panel(ctx, -0.4, -0.45, 0.71, 0.23, '#89613d', 0.04);
    panel(ctx, -0.38, -0.217, 0.66, 0.331, '#bc9152', 0.039);
    panel(ctx, -0.317, -0.19, 0.53, 0.253, '#392c23', 0.026);
    for (const x of [-0.31, 0.17]) line(ctx, x, -0.44, x, -0.238, '#c5a475', 0.065);
  }
  ellipse(ctx, hoard ? 0.19 : 0.03, hoard ? 0.22 : 0.035, 0.31, 0.25, '#35281872', -0.33);
  for (let i = 0; i < 39; i++) {
    const angle = i * 2.3999;
    const span = 0.07 + Math.sqrt(i / 39) * (hoard ? 0.29 : 0.41);
    const x = (hoard ? 0.06 : 0) + Math.cos(angle) * span;
    const y = (hoard ? 0.14 : 0) + Math.sin(angle) * span * 0.76;
    const radius = 0.021 + noise(i, 2) * 0.036;
    ellipse(ctx, x, y + 0.014, radius, radius * 0.85, '#795021', angle);
    ellipse(
      ctx,
      x - 0.008,
      y - 0.008,
      radius * 0.86,
      radius * 0.71,
      ['#f3d87c', '#d2a44e', '#e4ba60', '#b9893d'][i % 4],
      angle,
    );
  }
  for (const [i, x, y] of [
    [0, -0.16, 0.11],
    [1, 0.21, 0.22],
    [2, 0.06, -0.08],
  ]) {
    ctx.save();
    ctx.translate(x, y + (hoard ? 0.09 : 0));
    ctx.rotate(0.65 + i);
    panel(ctx, -0.054, -0.043, 0.108, 0.086, ['#ab3a36', '#438c6c', '#517fa7'][i], 0.016);
    panel(ctx, -0.039, -0.036, 0.043, 0.023, '#f2e5bfc0', 0.008);
    ctx.restore();
  }
}

export function paintFountain(ctx: Paint, octagonal: boolean): void {
  function basin(radius: number, color: string) {
    ctx.beginPath();
    if (octagonal) {
      for (let i = 0; i < 8; i++) {
        const angle = ((i + 0.5) * Math.PI) / 4;
        ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      ctx.closePath();
    } else ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  ellipse(ctx, 0.04, 0.052, 0.46, 0.44, '#29282390');
  basin(0.48, '#55534a');
  basin(0.449, '#a49d83');
  basin(0.407, '#777668');
  basin(0.36, '#234a50');
  basin(0.329, '#407985');
  for (let i = 0; i < (octagonal ? 8 : 12); i++) {
    const angle = (i * Math.PI * 2) / (octagonal ? 8 : 12);
    line(
      ctx,
      Math.cos(angle) * 0.405,
      Math.sin(angle) * 0.405,
      Math.cos(angle) * 0.45,
      Math.sin(angle) * 0.45,
      '#615d50',
      0.018,
    );
  }
  for (const radius of [0.11, 0.19, 0.27]) {
    ctx.beginPath();
    ctx.arc(0, 0.02, radius, 0.35, 4.65);
    ctx.lineWidth = 0.012;
    ctx.strokeStyle = '#a1d9d59c';
    ctx.stroke();
  }
  ellipse(ctx, 0, 0, 0.108, 0.106, '#626458');
  ellipse(ctx, -0.013, -0.019, 0.074, 0.075, '#c0b49a');
  ellipse(ctx, -0.026, -0.036, 0.037, 0.032, '#b8e3dd');
}
