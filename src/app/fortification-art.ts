import { ellipse, line, noise, panel } from './prop-art';

type Paint = CanvasRenderingContext2D;

const masonry = ['#9e9783', '#b2a791', '#8e8876', '#a69c85'];

export function paintHangingLanternPost(ctx: Paint, lit: boolean): void {
  ellipse(ctx, -0.17, 0.14, 0.24, 0.37, '#25221960', -0.47);
  panel(ctx, -0.38, -0.47, 0.25, 0.26, '#40342a', 0.028);
  panel(ctx, -0.341, -0.426, 0.17, 0.182, '#906743', 0.016);
  line(ctx, -0.306, -0.408, -0.304, -0.269, '#bf9567', 0.034);
  ctx.beginPath();
  ctx.moveTo(-0.25, -0.325);
  ctx.lineTo(-0.25, -0.101);
  ctx.bezierCurveTo(-0.25, 0.08, -0.057, 0.025, 0, 0.159);
  ctx.strokeStyle = '#423024';
  ctx.lineWidth = 0.117;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = '#a7774e';
  ctx.lineWidth = 0.067;
  ctx.stroke();
  line(ctx, -0.247, -0.177, -0.115, 0.023, '#65462f', 0.045);
  ellipse(ctx, 0, 0.17, 0.045, 0.059, '#342d26');
  panel(ctx, -0.137, 0.189, 0.274, 0.221, '#2e281f', 0.033);
  panel(ctx, -0.104, 0.216, 0.208, 0.161, lit ? '#d0893d' : '#655644', 0.023);
  panel(ctx, -0.076, 0.235, 0.152, 0.116, lit ? '#ffcd75' : '#7b6f56', 0.017);
  line(ctx, -0.136, 0.198, 0.134, 0.198, '#aa8152', 0.023);
  line(ctx, -0.136, 0.399, 0.134, 0.399, '#75583b', 0.028);
  for (const x of [-0.079, 0.079]) line(ctx, x, 0.213, x, 0.382, '#403126', 0.022);
}

export function paintRoundStoneTower(ctx: Paint): void {
  ellipse(ctx, 0.032, 0.054, 0.458, 0.438, '#28241b76');
  ellipse(ctx, 0, 0, 0.469, 0.469, '#514a3e');
  ellipse(ctx, 0, -0.013, 0.431, 0.431, '#aaa08a');
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, -0.013, 0.345, 0, Math.PI * 2);
  ctx.clip();
  for (let row = -4; row <= 4; row++) {
    for (let col = -4; col <= 4; col++) {
      const x = col * 0.133 + (Math.abs(row) % 2) * 0.066;
      const y = row * 0.091;
      panel(ctx, x, y, 0.127, 0.085, masonry[Math.floor(noise(col, row) * masonry.length)], 0.009);
    }
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(0, -0.013, 0.355, 0, Math.PI * 2);
  ctx.strokeStyle = '#4e493e';
  ctx.lineWidth = 0.028;
  ctx.stroke();
  for (let index = 0; index < 12; index++) {
    ctx.save();
    ctx.translate(0, -0.013);
    ctx.rotate((index * Math.PI) / 6);
    panel(ctx, -0.074, -0.47, 0.148, 0.12, '#514b3d', 0.013);
    panel(ctx, -0.061, -0.457, 0.122, 0.091, masonry[index % masonry.length], 0.009);
    line(ctx, -0.052, -0.448, 0.052, -0.448, '#d3c6aa', 0.012);
    ctx.restore();
  }
}

export function paintStoneGatehouse(ctx: Paint, barred: boolean, towers: boolean): void {
  panel(ctx, -0.32, -0.35, 0.64, 0.43, '#4d473a', 0.026);
  for (let row = 0; row < 4; row++) {
    const y = -0.323 + row * 0.095;
    for (let col = -2; col <= 2; col++) {
      const x = col * 0.119 - 0.055 + (row % 2) * 0.059;
      panel(ctx, x, y, 0.111, 0.083, masonry[(row + col + 4) % masonry.length], 0.01);
    }
  }
  for (let i = -2; i <= 2; i++) {
    panel(ctx, i * 0.1 - 0.039, -0.39, 0.078, 0.099, '#655b49', 0.01);
    panel(ctx, i * 0.1 - 0.032, -0.378, 0.064, 0.077, '#b9ae95', 0.008);
  }
  if (!towers) {
    for (const x of [-0.314, 0.194]) {
      panel(ctx, x, 0.045, 0.12, 0.28, '#4d473a', 0.014);
      for (let row = 0; row < 3; row++)
        panel(ctx, x + 0.009, 0.055 + row * 0.087, 0.102, 0.077, masonry[row], 0.01);
    }
  }
  const traceArch = () => {
    ctx.beginPath();
    ctx.moveTo(-0.191, 0.319);
    ctx.lineTo(-0.191, 0.132);
    ctx.ellipse(0, 0.132, 0.191, 0.19, 0, Math.PI, 2 * Math.PI);
    ctx.lineTo(0.191, 0.319);
  };
  ctx.save();
  traceArch();
  ctx.clip();
  if (barred) {
    ctx.fillStyle = '#25231f';
    ctx.fillRect(-0.2, -0.07, 0.4, 0.394);
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.046;
      line(ctx, x, -0.05, x, 0.288, '#777a70', 0.013);
    }
    for (const y of [0.072, 0.176, 0.27]) line(ctx, -0.2, y, 0.2, y, '#949388', 0.021);
  } else {
    const shade = ctx.createLinearGradient(0, -0.06, 0, 0.32);
    shade.addColorStop(0, '#232019c9');
    shade.addColorStop(1, '#23201900');
    ctx.fillStyle = shade;
    ctx.fillRect(-0.2, -0.07, 0.4, 0.39);
  }
  ctx.restore();
  traceArch();
  ctx.strokeStyle = '#554a3b';
  ctx.lineWidth = 0.053;
  ctx.stroke();
  ctx.strokeStyle = '#b7ac94';
  ctx.setLineDash([0.046, 0.007]);
  ctx.lineWidth = 0.033;
  ctx.stroke();
  ctx.setLineDash([]);
  if (!towers) return;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 0.324, -0.012);
    ctx.scale(0.362, 0.68);
    paintRoundStoneTower(ctx);
    ctx.restore();
  }
}
