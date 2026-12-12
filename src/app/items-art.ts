import { WeaponKind, weaponSizes } from './location';
import { ellipse, line, panel } from './prop-art';

type Paint = CanvasRenderingContext2D;
type Vertex = [number, number];

function shape(ctx: Paint, vertices: Vertex[], color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(...vertices[0]);
  for (const point of vertices.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fill();
}

function blade(ctx: Paint, from: number, tip: number, height: number): void {
  const heel = tip - (tip - from) * 0.19;
  shape(
    ctx,
    [
      [from, -height],
      [heel, -height * 0.78],
      [tip, 0],
      [heel, height * 0.78],
      [from, height],
    ],
    '#444c51',
  );
  shape(
    ctx,
    [
      [from + 0.025, -height * 0.78],
      [heel, -height * 0.56],
      [tip - 0.024, 0],
      [from + 0.025, 0.034],
    ],
    '#d5ddd8',
  );
  shape(
    ctx,
    [
      [from + 0.025, 0.034],
      [tip - 0.024, 0],
      [heel, height * 0.55],
      [from + 0.025, height * 0.72],
    ],
    '#879b9f',
  );
}

function sword(ctx: Paint, dagger: boolean): void {
  blade(ctx, dagger ? -0.07 : -0.183, 0.477, dagger ? 0.24 : 0.19);
  const base = dagger ? -0.12 : -0.221;
  panel(ctx, -0.448, -0.108, 0.44 + base, 0.216, '#553e2d', 0.035);
  for (let x = -0.41; x < base - 0.025; x += 0.05)
    line(ctx, x, -0.081, x + 0.022, 0.081, '#ac8256', 0.014);
  panel(ctx, base, dagger ? -0.32 : -0.386, 0.075, dagger ? 0.64 : 0.772, '#76563a', 0.035);
  panel(ctx, base + 0.015, dagger ? -0.28 : -0.348, 0.027, dagger ? 0.56 : 0.695, '#dec183', 0.012);
  ellipse(ctx, -0.439, 0, 0.049, 0.18, '#ae8850');
  ellipse(ctx, -0.45, -0.042, 0.029, 0.06, '#e1be73');
}

function haft(ctx: Paint, end: number): void {
  panel(ctx, -0.475, -0.067, end + 0.475, 0.151, '#4b3529', 0.044);
  panel(ctx, -0.453, -0.048, end + 0.453, 0.068, '#b58654', 0.022);
  for (let x = -0.456; x < -0.29; x += 0.031)
    line(ctx, x, -0.049, x + 0.008, 0.062, '#d0aa72', 0.009);
}

function axe(ctx: Paint, halberd: boolean): void {
  haft(ctx, halberd ? 0.374 : 0.429);
  const offset = halberd ? 0.044 : 0;
  ctx.save();
  ctx.translate(offset, 0);
  ctx.beginPath();
  ctx.moveTo(0.135, -0.078);
  ctx.quadraticCurveTo(0.161, -0.241, 0.092, -0.413);
  ctx.quadraticCurveTo(0.27, -0.489, 0.396, -0.355);
  ctx.lineTo(0.336, -0.076);
  ctx.lineTo(0.306, 0.187);
  ctx.lineTo(0.177, 0.164);
  ctx.closePath();
  const steel = ctx.createLinearGradient(0.14, 0.06, 0.29, -0.42);
  steel.addColorStop(0, '#657579');
  steel.addColorStop(1, '#d0d5c7');
  ctx.fillStyle = steel;
  ctx.fill();
  ctx.strokeStyle = '#515957';
  ctx.lineWidth = 0.025;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0.106, -0.409);
  ctx.quadraticCurveTo(0.256, -0.454, 0.365, -0.357);
  ctx.strokeStyle = '#ede7ce';
  ctx.lineWidth = 0.026;
  ctx.stroke();
  panel(ctx, 0.171, -0.115, 0.152, 0.142, '#7b8b87', 0.023);
  ctx.restore();
  if (halberd) {
    blade(ctx, 0.23, 0.492, 0.098);
    shape(
      ctx,
      [
        [0.203, 0.071],
        [0.286, 0.069],
        [0.224, 0.334],
        [0.142, 0.389],
      ],
      '#9da9a4',
    );
  }
}

function shield(ctx: Paint): void {
  const outline: Vertex[] = [
    [-0.427, -0.381],
    [0.427, -0.381],
    [0.403, 0.094],
    [0.283, 0.303],
    [0, 0.466],
    [-0.283, 0.303],
    [-0.403, 0.094],
  ];
  shape(ctx, outline, '#473f36');
  ctx.save();
  ctx.scale(0.91, 0.89);
  shape(ctx, outline, '#c6b7a0');
  ctx.scale(0.88, 0.86);
  shape(ctx, outline, '#566d73');
  shape(
    ctx,
    [
      [-0.414, -0.354],
      [0.421, -0.354],
      [0.416, -0.215],
      [-0.407, 0.105],
    ],
    '#925b50',
  );
  shape(
    ctx,
    [
      [-0.054, -0.304],
      [0.054, -0.304],
      [0.054, 0.377],
      [0, 0.42],
      [-0.054, 0.377],
    ],
    '#d4bc7d',
  );
  ellipse(ctx, 0, -0.029, 0.149, 0.14, '#384e54');
  ellipse(ctx, 0, -0.039, 0.113, 0.109, '#d4bc7d');
  ellipse(ctx, -0.038, -0.074, 0.043, 0.037, '#fbdfa0');
  ctx.restore();
}

export function paintItem(ctx: Paint, kind: WeaponKind, mounted: boolean): void {
  const { width, height } = weaponSizes[kind];
  ctx.save();
  ctx.scale(width, height);
  if (mounted) {
    panel(ctx, -0.474, -0.496, 0.948, 0.19, '#4e382a', 0.043);
    panel(ctx, -0.441, -0.485, 0.882, 0.085, '#ad8d65', 0.025);
    for (const x of [-0.27, 0.27]) {
      line(ctx, x, -0.417, x, -0.035, '#53483c', 0.059);
      line(ctx, x - 0.009, -0.409, x - 0.009, -0.082, '#b8a689', 0.023);
    }
    ctx.translate(0, 0.087);
    ctx.scale(0.93, 0.76);
  } else {
    ellipse(ctx, 0.027, 0.078, 0.452, kind === 'shield' ? 0.423 : 0.23, '#29251e6c');
  }

  switch (kind) {
    case 'sword':
    case 'dagger':
      sword(ctx, kind === 'dagger');
      break;
    case 'axe':
    case 'halberd':
      axe(ctx, kind === 'halberd');
      break;
    case 'shield':
      shield(ctx);
      break;
    case 'mace':
      haft(ctx, 0.34);
      ellipse(ctx, 0.31, 0.015, 0.18, 0.335, '#555e60');
      for (const x of [0.212, 0.308, 0.404]) {
        ellipse(ctx, x, 0.005, 0.062, 0.327, '#909e9f');
        ellipse(ctx, x - 0.015, -0.135, 0.022, 0.14, '#d1dcda');
      }
      break;
    case 'bow':
      ctx.beginPath();
      ctx.moveTo(-0.448, -0.23);
      ctx.bezierCurveTo(-0.289, 0.47, 0.278, 0.476, 0.451, -0.228);
      ctx.strokeStyle = '#724b32';
      ctx.lineWidth = 0.104;
      ctx.stroke();
      ctx.strokeStyle = '#c79a65';
      ctx.lineWidth = 0.048;
      ctx.stroke();
      line(ctx, -0.449, -0.231, 0.451, -0.231, '#ddd1ab', 0.022);
      panel(ctx, -0.11, 0.24, 0.22, 0.12, '#5d4233', 0.031);
      break;
    case 'spear':
      haft(ctx, 0.36);
      blade(ctx, 0.245, 0.495, 0.31);
      panel(ctx, 0.221, -0.1, 0.071, 0.203, '#baa16f', 0.017);
      break;
    case 'quiver':
      panel(ctx, -0.212, -0.294, 0.669, 0.603, '#9d6f46', 0.142);
      panel(ctx, -0.233, -0.349, 0.13, 0.648, '#5d4332', 0.062);
      for (let i = 0; i < 4; i++) {
        const y = -0.224 + i * 0.128;
        line(ctx, -0.458, y, -0.121, y, '#b89563', 0.023);
        ellipse(ctx, -0.417, y - 0.017, 0.071, 0.046, i % 2 ? '#b9bca1' : '#d0b18a', -0.12);
      }
      panel(ctx, 0.245, -0.266, 0.074, 0.528, '#c59a62', 0.022);
      break;
    case 'armour-stand':
      panel(ctx, -0.434, -0.443, 0.868, 0.887, '#745439', 0.108);
      panel(ctx, -0.38, -0.388, 0.76, 0.771, '#a98055', 0.082);
      ellipse(ctx, 0.016, 0.085, 0.369, 0.218, '#4e5e63');
      ellipse(ctx, -0.008, 0.018, 0.317, 0.218, '#9aa9a6');
      for (const x of [-0.304, 0.304]) ellipse(ctx, x, 0.051, 0.145, 0.142, '#7c8b8b', x * 1.6);
      ellipse(ctx, -0.015, -0.2, 0.173, 0.168, '#bac6b9');
      line(ctx, -0.125, -0.251, 0.091, -0.233, '#e4dfc5', 0.035);
      break;
  }
  ctx.restore();
}
