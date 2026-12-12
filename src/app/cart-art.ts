import { CartKind, cartSizes } from './location';
import { panel, planks } from './prop-art';

type Paint = CanvasRenderingContext2D;

function drawWheels(ctx: Paint, rows: readonly number[], width = 0.1): void {
  for (const y of rows) {
    panel(ctx, -0.46, y - 0.027, 0.92, 0.054, '#4e3828');
    for (const x of [-0.495, 0.495 - width]) {
      panel(ctx, x, y - 0.115, width, 0.23, '#383b39', 0.029);
      panel(ctx, x + width * 0.29, y - 0.088, width * 0.42, 0.176, '#9a7a5a', 0.013);
      panel(ctx, x + 0.015, y - 0.008, width - 0.03, 0.038, '#b8a482', 0.012);
    }
  }
}

function cargoCrate(ctx: Paint, x: number, y: number, width: number, height: number): void {
  panel(ctx, x, y, width, height, '#583c27');
  panel(ctx, x + 0.021, y + 0.018, width - 0.042, height - 0.036, '#b28655', 0.013);
  panel(ctx, x + width * 0.43, y + 0.021, 0.027, height - 0.042, '#755234', 0.006);
}

export function paintCart(ctx: Paint, kind: CartKind): void {
  const { width, height } = cartSizes[kind];
  ctx.save();
  ctx.scale(width, height);

  const handcart = kind === 'handcart';
  const halfDeck = handcart ? 0.335 : 0.39;
  const front = handcart ? 0.215 : 0.292;
  const back = handcart ? -0.46 : -0.485;
  const depth = front - back;
  panel(ctx, -halfDeck + 0.034, back + 0.035, halfDeck * 2, depth, '#261d1565', 0.07);

  for (const x of [-0.255, 0.2]) {
    panel(ctx, x, front - 0.035, 0.055, 0.5 - front + 0.035, '#7b5736', 0.02);
    panel(ctx, x + 0.01, front + 0.012, 0.018, 0.45 - front, '#c0915e', 0.006);
  }
  if (!handcart) panel(ctx, -0.256, 0.421, 0.512, 0.041, '#544133', 0.012);
  drawWheels(ctx, handcart ? [-0.11] : [-0.33, 0.17], handcart ? 0.14 : 0.099);

  panel(ctx, -halfDeck, back, halfDeck * 2, depth, '#5d422c', 0.041);
  planks(
    ctx,
    -halfDeck + 0.054,
    back + 0.048,
    halfDeck * 2 - 0.108,
    depth - 0.094,
    handcart ? ['#ae8256', '#9c6d45', '#b18555'] : ['#a1764f', '#926640', '#a97d54', '#99704b'],
  );
  for (const x of [-halfDeck + 0.019, halfDeck - 0.039]) {
    panel(ctx, x, back + 0.036, 0.021, depth - 0.073, '#d0a575', 0.009);
  }
  if (handcart) {
    for (const y of [-0.426, 0.17]) panel(ctx, -0.286, y, 0.572, 0.039, '#9b7148', 0.015);
  } else if (kind === 'farm-cart') {
    for (const [x, y] of [
      [-0.296, -0.371],
      [0.01, -0.343],
      [-0.248, -0.055],
      [0.055, -0.036],
    ]) {
      panel(ctx, x, y, 0.244, 0.226, '#90783f', 0.035);
      panel(ctx, x + 0.012, y + 0.015, 0.219, 0.194, '#c6a958', 0.029);
      for (const offset of [0.052, 0.104, 0.153])
        panel(ctx, x + 0.031, y + offset, 0.182, 0.013, '#e1c777', 0.004);
      for (const offset of [0.065, 0.158])
        panel(ctx, x + offset, y + 0.018, 0.014, 0.188, '#795e34', 0.005);
    }
  } else if (kind === 'covered-wagon') {
    panel(ctx, -0.371, -0.473, 0.742, 0.739, '#5a5345', 0.128);
    panel(ctx, -0.342, -0.458, 0.684, 0.7, '#c8c0a3', 0.106);
    panel(ctx, -0.258, -0.435, 0.524, 0.648, '#e4dac0', 0.081);
    panel(ctx, -0.176, -0.425, 0.255, 0.615, '#f2e7cb75', 0.06);
    for (const y of [-0.365, -0.17, 0.027, 0.188]) {
      panel(ctx, -0.321, y, 0.641, 0.024, '#8076665e', 0.012);
      panel(ctx, -0.251, y - 0.012, 0.496, 0.012, '#fff3d765', 0.005);
    }
    panel(ctx, -0.204, 0.235, 0.408, 0.037, '#a99572');
  } else {
    cargoCrate(ctx, -0.326, -0.425, 0.286, 0.269);
    cargoCrate(ctx, -0.013, -0.403, 0.286, 0.229);
    panel(ctx, -0.287, -0.095, 0.557, 0.183, '#69765c', 0.063);
    panel(ctx, -0.219, -0.082, 0.428, 0.143, '#849070', 0.049);
    for (const x of [-0.13, 0.145]) panel(ctx, x, -0.092, 0.025, 0.163, '#d4ba87', 0.006);
    panel(ctx, -0.275, 0.179, 0.55, 0.074, '#6c4930', 0.023);
    panel(ctx, -0.268, 0.18, 0.536, 0.023, '#b1875a', 0.009);
  }
  ctx.restore();
}
