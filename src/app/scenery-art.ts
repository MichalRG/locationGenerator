import { BasketKind, BoatKind, StairKind, boatSizes, stairSize } from './location';
import { ellipse, line, panel } from './prop-art';
import { StairFlight } from './stairs';

type Paint = CanvasRenderingContext2D;

function hull(ctx: Paint): void {
  ctx.beginPath();
  ctx.moveTo(0, -0.5);
  ctx.bezierCurveTo(0.27, -0.43, 0.51, -0.23, 0.48, 0.09);
  ctx.quadraticCurveTo(0.47, 0.36, 0.31, 0.46);
  ctx.quadraticCurveTo(0, 0.53, -0.31, 0.46);
  ctx.quadraticCurveTo(-0.47, 0.36, -0.48, 0.09);
  ctx.bezierCurveTo(-0.51, -0.23, -0.27, -0.43, 0, -0.5);
  ctx.closePath();
}

export function paintBoat(ctx: Paint, kind: BoatKind): void {
  const { width, height } = boatSizes[kind];
  ctx.save();
  ctx.scale(width, height);
  ctx.save();
  ctx.translate(0.045, 0.034);
  hull(ctx);
  ctx.fillStyle = '#1f292973';
  ctx.fill();
  ctx.restore();

  hull(ctx);
  ctx.fillStyle = kind === 'sailboat' ? '#3d524a' : '#553a29';
  ctx.fill();
  ctx.strokeStyle = kind === 'sailboat' ? '#9a9872' : '#b68b58';
  ctx.lineWidth = 0.037;
  ctx.stroke();
  ctx.save();
  ctx.scale(0.85, 0.91);
  hull(ctx);
  ctx.clip();
  const boards = ['#90704a', '#b48c59', '#a47a4e', '#be975f', '#a98153', '#98734b'];
  for (const [i, color] of boards.entries()) {
    const x = -0.51 + i * 0.17;
    panel(ctx, x, -0.5, 0.161, 1, color, 0);
    panel(ctx, x + 0.04, -0.42, 0.015, 0.84, '#eac49346', 0);
  }
  for (const y of [-0.31, 0.035, 0.34]) {
    panel(ctx, -0.5, y, 1, 0.084, '#674833', 0.01);
    panel(ctx, -0.5, y + 0.01, 1, 0.046, '#be9467', 0.006);
  }
  ctx.restore();
  if (kind === 'rowboat') {
    line(ctx, -0.27, 0.33, 0.23, -0.22, '#634328', 0.052);
    line(ctx, -0.25, 0.3, 0.22, -0.205, '#dbc18b', 0.027);
    ellipse(ctx, -0.264, 0.317, 0.052, 0.102, '#bc8e54', -2.29);
  } else {
    line(ctx, -0.028, -0.25, -0.028, 0.38, '#563c2c', 0.051);
    ctx.beginPath();
    ctx.moveTo(-0.03, -0.285);
    ctx.quadraticCurveTo(0.04, -0.04, 0.37, 0.19);
    ctx.quadraticCurveTo(0.19, 0.35, -0.03, 0.34);
    ctx.closePath();
    const cloth = ctx.createLinearGradient(-0.03, 0, 0.37, 0);
    cloth.addColorStop(0, '#d6c6a9');
    cloth.addColorStop(0.6, '#f2e6c6');
    cloth.addColorStop(1, '#a78e69');
    ctx.fillStyle = cloth;
    ctx.fill();
    ctx.strokeStyle = '#766146';
    ctx.lineWidth = 0.012;
    ctx.stroke();
    line(ctx, -0.02, 0.03, 0.157, 0.11, '#b9955d9c', 0.013);
    line(ctx, -0.02, 0.16, 0.265, 0.19, '#b9955d9c', 0.013);
    ellipse(ctx, -0.029, -0.285, 0.041, 0.027, '#75543c');
  }
  ellipse(ctx, 0, -0.397, 0.04, 0.018, '#e1c797');
  ctx.restore();
}

export function paintBasket(ctx: Paint, kind: BasketKind): void {
  const tipped = kind === 'basket-tipped';
  const vegetables = kind === 'basket-vegetables' || tipped;
  ctx.save();
  if (tipped) ctx.translate(-0.17, 0.025);
  ellipse(ctx, 0.035, 0.033, 0.34, 0.286, '#33271b77');
  ellipse(ctx, 0, 0, 0.305, 0.265, '#70492d');
  ellipse(ctx, 0, -0.018, 0.287, 0.237, '#b48a52');
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const x = Math.cos(angle) * 0.271;
    const y = Math.sin(angle) * 0.218 - 0.017;
    ellipse(ctx, x, y, 0.043, 0.021, i % 2 ? '#cfa973' : '#997140', angle + Math.PI / 2);
  }
  if (kind === 'basket-closed') {
    ellipse(ctx, 0, -0.02, 0.239, 0.197, '#a57845');
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, -0.02, 0.229, 0.185, 0, 0, Math.PI * 2);
    ctx.clip();
    for (let i = -4; i <= 4; i++) {
      line(ctx, -0.25, i * 0.046 - 0.08, 0.25, i * 0.046 + 0.025, '#d1aa6d', 0.021);
      line(ctx, i * 0.06, -0.3, i * 0.06 + 0.05, 0.25, '#7b5839', 0.012);
    }
    ctx.restore();
    panel(ctx, -0.067, -0.047, 0.134, 0.049, '#68472c', 0.019);
    panel(ctx, -0.049, -0.051, 0.098, 0.027, '#e2ba80', 0.012);
  } else {
    ellipse(ctx, 0, -0.016, 0.239, 0.19, '#493324');
    ellipse(ctx, 0.014, 0.023, 0.198, 0.128, '#725336');
    for (let row = -1; row <= 1; row++)
      line(ctx, -0.13, 0.022 + row * 0.047, 0.166, 0.046 + row * 0.044, '#aa8150', 0.017);
  }
  ctx.restore();
  if (kind === 'basket-fruit') {
    for (const [x, y, color, highlight] of [
      [-0.13, -0.07, '#a54634', '#e5845f'],
      [0.01, -0.106, '#d0a956', '#ead38d'],
      [0.123, -0.062, '#829152', '#b9c877'],
      [-0.094, 0.066, '#d7a24f', '#efc77a'],
      [0.055, 0.067, '#ad4b39', '#e7855f'],
    ] as const) {
      ellipse(ctx, x + 0.014, y + 0.013, 0.078, 0.076, '#39261e80');
      ellipse(ctx, x, y, 0.073, 0.071, color);
      ellipse(ctx, x - 0.021, y - 0.025, 0.028, 0.02, highlight, -0.45);
      line(ctx, x, y - 0.043, x + 0.014, y - 0.073, '#594333', 0.019);
      ellipse(ctx, x + 0.024, y - 0.056, 0.028, 0.013, '#849352', -0.5);
    }
    return;
  }
  if (!vegetables) return;
  const contents = tipped
    ? [
        [0.08, 0.07],
        [0.24, 0.02],
        [0.35, 0.16],
        [0.29, -0.13],
      ]
    : [
        [-0.12, -0.058],
        [0.086, 0.01],
        [0.083, -0.094],
        [-0.062, 0.083],
        [0.104, 0.088],
      ];
  for (const [i, [x, y]] of contents.entries()) {
    if (i % 3 === 0) {
      ellipse(ctx, x, y, 0.042, 0.098, '#d78247', -0.58);
      line(ctx, x + 0.034, y - 0.058, x + 0.087, y - 0.086, '#778d4d', 0.021);
      line(ctx, x + 0.03, y - 0.056, x + 0.049, y - 0.1, '#a3a65b', 0.018);
    } else {
      ellipse(ctx, x, y, 0.072, 0.061, i % 3 === 1 ? '#829959' : '#b46e51', 0.3);
      ellipse(ctx, x - 0.019, y - 0.012, 0.041, 0.026, i % 3 === 1 ? '#b7b971' : '#e39e71', -0.44);
    }
  }
}

export function paintJug(ctx: Paint): void {
  ellipse(ctx, 0.047, 0.046, 0.224, 0.185, '#2b211b67');
  ellipse(ctx, 0.187, -0.018, 0.093, 0.093, '#a77d5c');
  ellipse(ctx, 0.19, -0.018, 0.053, 0.051, '#36291ea1');
  ellipse(ctx, -0.024, 0.01, 0.198, 0.177, '#79503d');
  ellipse(ctx, -0.039, -0.007, 0.181, 0.147, '#ad785a');
  ellipse(ctx, -0.066, -0.037, 0.145, 0.096, '#c49775', -0.36);
  ellipse(ctx, -0.072, -0.042, 0.09, 0.08, '#dfba8e');
  ellipse(ctx, -0.072, -0.046, 0.056, 0.048, '#554035');
  ellipse(ctx, -0.081, -0.046, 0.038, 0.033, '#312a25');
}

export function paintStairs(ctx: Paint, kind: StairKind): void {
  const { width, height } = stairSize;
  const wood = kind === 'wooden-stairs';
  ctx.save();
  ctx.scale(width, height);
  panel(ctx, -0.49, -0.48, 1.03, 1.02, '#30271e6b', 0.05);
  panel(ctx, -0.5, -0.5, 1, 1, wood ? '#68442f' : '#57554a', 0.04);
  for (let i = 0; i < 8; i++) {
    const top = -0.48 + i * 0.12;
    const amount = i / 7;
    const light = Math.round(wood ? 45 - 15 * amount : 65 - 20 * amount);
    panel(ctx, -0.433, top, 0.866, 0.111, `hsl(${wood ? '31 32%' : '42 11%'} ${light}%)`, 0.014);
    panel(ctx, -0.418, top + 0.01, 0.835, 0.016, '#f2dcbc65', 0.006);
    const x = i % 2 ? 0.12 : -0.17;
    if (!wood) panel(ctx, x, top + 0.026, 0.023, 0.08, '#4e4c40a1', 0.004);
    else panel(ctx, x - 0.11, top + 0.061, 0.3, 0.008, '#d1a66d75', 0.004);
  }
  line(ctx, 0, 0.284, 0, -0.27, '#e7d8b8d1', 0.022);
  line(ctx, -0.11, -0.178, 0, -0.27, '#e7d8b8d1', 0.022);
  line(ctx, 0, -0.27, 0.11, -0.178, '#e7d8b8d1', 0.022);
  ctx.restore();
}

export function paintStairFlight(ctx: Paint, flight: StairFlight): void {
  const { angle, scale, bounds, body, deck, arrow } = flight;
  const width = bounds.right - bounds.left;
  const height = bounds.bottom - bounds.top;
  const trace = (areas: StairFlight['body']) => {
    ctx.beginPath();
    for (const { left, right, top, bottom } of areas)
      ctx.rect(left, top, right - left, bottom - top);
  };
  ctx.save();
  ctx.rotate(angle);
  ctx.save();
  ctx.translate(0.055 * scale, 0.062 * scale);
  trace(body);
  ctx.fillStyle = '#30271e6b';
  ctx.fill();
  ctx.restore();
  trace(body);
  ctx.fillStyle = '#514839';
  ctx.fill();

  const count = Math.max(1, Math.round(height / ((stairSize.height * scale) / 8)));
  const stride = height / count;
  for (const kind of new Set(deck.map((section) => section.kind))) {
    ctx.save();
    trace(deck.filter((section) => section.kind === kind).map((section) => section.bounds));
    ctx.clip();
    const wood = kind === 'wooden-stairs';
    for (let i = 0; i < count; i++) {
      const y = bounds.top + i * stride;
      const shade = Math.round(wood ? 45 - 15 * (i / count) : 65 - 20 * (i / count));
      ctx.fillStyle = `hsl(${wood ? '31 32%' : '42 11%'} ${shade}%)`;
      ctx.fillRect(bounds.left, y, width, stride * 0.92);
      ctx.fillStyle = '#f2dcbc65';
      ctx.fillRect(bounds.left, y + stride * 0.1, width, stride * 0.11);
      for (
        let x = bounds.left + (i % 2 ? 0.31 : 0.59) * scale;
        x < bounds.right;
        x += 0.92 * scale
      ) {
        ctx.fillStyle = wood ? '#d1a66d75' : '#4e4c40a1';
        ctx.fillRect(
          x,
          y + stride * 0.36,
          scale * (wood ? 0.3 : 0.02),
          stride * (wood ? 0.07 : 0.55),
        );
      }
    }
    ctx.restore();
  }

  const tip = arrow.y - 0.42 * scale;
  const color = '#f0e2c4dc';
  const thickness = 0.026 * scale;
  line(ctx, arrow.x, arrow.y + 0.42 * scale, arrow.x, tip, color, thickness);
  line(ctx, arrow.x - 0.115 * scale, tip + 0.16 * scale, arrow.x, tip, color, thickness);
  line(ctx, arrow.x, tip, arrow.x + 0.115 * scale, tip + 0.16 * scale, color, thickness);
  ctx.restore();
}
