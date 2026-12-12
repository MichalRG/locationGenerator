import { ellipse, line, noise, panel, planks } from './prop-art';
import {
  defaultBlanketColor,
  defaultCushionColor,
  FurnitureKind,
  furnitureSizes,
  Prop,
} from './location';

type Paint = CanvasRenderingContext2D;

function rivet(ctx: Paint, x: number, y: number): void {
  panel(ctx, x - 0.021, y - 0.019, 0.042, 0.038, '#e1bd75', 0.015);
}

export function paintFurniture(ctx: Paint, kind: FurnitureKind, prop: Prop): void {
  const { width, height } = furnitureSizes[kind];
  ctx.save();
  // Draw in footprint coordinates so the artwork and sticky placement share the same dimensions.
  ctx.scale(width, height);
  panel(ctx, -0.44, -0.4, 0.98, 0.98, '#20181065', kind === 'round-table' ? 0.49 : 0.09);
  switch (kind) {
    case 'chair':
      panel(ctx, -0.46, -0.47, 0.92, 0.92, '#593e2c', 0.09);
      panel(ctx, -0.36, -0.25, 0.72, 0.58, prop.cushionColor ?? defaultCushionColor, 0.1);
      panel(ctx, -0.3, -0.2, 0.6, 0.1, '#fff0c848', 0.045);
      panel(ctx, -0.49, -0.49, 0.98, 0.22, '#9d7046', 0.045);
      panel(ctx, -0.42, -0.47, 0.84, 0.037, '#c09665');
      for (const x of [-0.39, 0.39]) rivet(ctx, x, -0.39);
      break;
    case 'table':
      panel(ctx, -0.5, -0.5, 1, 1, '#503827', 0.08);
      planks(ctx, -0.46, -0.425, 0.92, 0.85, ['#ab7b4d', '#a16e42', '#b48455', '#986b44']);
      panel(ctx, -0.41, -0.47, 0.82, 0.04, '#c99c68');
      panel(ctx, -0.4, 0.435, 0.8, 0.034, '#755135');
      break;
    case 'bar-counter':
      panel(ctx, -0.5, -0.5, 1, 1, '#4b3022', 0.04);
      planks(ctx, -0.477, -0.43, 0.954, 0.75, ['#ab7447', '#9c673e', '#b8804c', '#9c673e']);
      panel(ctx, -0.474, -0.455, 0.948, 0.04, '#d6a372', 0.02);
      panel(ctx, -0.485, 0.29, 0.97, 0.17, '#6d4930', 0.022);
      panel(ctx, -0.448, 0.37, 0.896, 0.056, '#b18a57', 0.017);
      for (const x of [-0.38, 0, 0.38]) panel(ctx, x - 0.01, 0.34, 0.02, 0.115, '#d4ac6f', 0.01);
      break;
    case 'round-table':
      panel(ctx, -0.5, -0.5, 1, 1, '#503827', 0.5);
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, 0.455, 0, Math.PI * 2);
      ctx.clip();
      planks(ctx, -0.46, -0.46, 0.92, 0.92, ['#ab7b4d', '#a16e42', '#b48455', '#986b44']);
      ctx.restore();
      ctx.strokeStyle = '#d1a26a';
      ctx.lineWidth = 0.028;
      ctx.beginPath();
      ctx.arc(0, 0, 0.462, Math.PI * 1.04, Math.PI * 1.86);
      ctx.stroke();
      break;
    case 'bed':
    case 'double-bed':
      panel(ctx, -0.48, -0.5, 0.96, 1, '#60422c', 0.065);
      panel(ctx, -0.39, -0.39, 0.78, 0.83, '#d5c7aa', 0.06);
      for (const x of kind === 'bed' ? [0] : [-0.187, 0.187]) {
        const pillow = kind === 'bed' ? 0.6 : 0.31;
        panel(ctx, x - pillow / 2, -0.38, pillow, 0.17, '#e9ddc0', 0.047);
        panel(ctx, x - pillow / 2 + 0.04, -0.37, pillow - 0.08, 0.027, '#ffffe049', 0.012);
      }
      panel(ctx, -0.39, -0.17, 0.78, 0.61, prop.blanketColor ?? defaultBlanketColor, 0.045);
      panel(ctx, -0.39, -0.17, 0.78, 0.068, '#fbf7da66', 0.018);
      for (const y of [-0.02, 0.09, 0.2, 0.31])
        panel(ctx, -0.34, y, 0.68, 0.012, '#adc2ae68', 0.004);
      for (const x of [-0.22, 0, 0.22]) panel(ctx, x, -0.087, 0.012, 0.48, '#344c4b8c', 0.004);
      panel(ctx, -0.46, -0.49, 0.92, 0.064, '#ad8153');
      panel(ctx, -0.46, 0.445, 0.92, 0.043, '#987049');
      break;
    case 'stool':
      panel(ctx, -0.48, -0.48, 0.96, 0.96, '#65432e', 0.47);
      panel(ctx, -0.409, -0.432, 0.818, 0.818, '#b08151', 0.4);
      panel(ctx, -0.25, -0.174, 0.499, 0.059, '#d7ad75', 0.025);
      panel(ctx, -0.24, 0.076, 0.482, 0.05, '#845636', 0.017);
      break;
    case 'wardrobe':
      panel(ctx, -0.475, -0.49, 0.95, 0.96, '#52372a', 0.043);
      for (const x of [-0.434, 0.012]) {
        panel(ctx, x, 0.345, 0.422, 0.119, '#795131', 0.023);
        panel(ctx, x + 0.027, 0.401, 0.368, 0.036, '#aa7950', 0.009);
      }
      panel(ctx, -0.5, -0.5, 1, 0.916, '#9b6f4a', 0.052);
      planks(ctx, -0.462, -0.432, 0.924, 0.786, ['#bd925d', '#a97d4f', '#b78a58']);
      panel(ctx, -0.461, -0.477, 0.922, 0.051, '#d6ac73', 0.014);
      panel(ctx, -0.48, 0.358, 0.96, 0.052, '#c29563', 0.017);
      for (const x of [-0.07, 0.07]) rivet(ctx, x, 0.46);
      break;
    case 'chest':
      panel(ctx, -0.49, -0.48, 0.98, 0.96, '#392c23', 0.09);
      planks(ctx, -0.435, -0.4, 0.87, 0.79, ['#af7952', '#98603d', '#895639']);
      for (const x of [-0.36, 0.24]) {
        panel(ctx, x, -0.46, 0.12, 0.92, '#454542', 0.026);
        rivet(ctx, x + 0.06, -0.32);
        rivet(ctx, x + 0.06, 0.29);
      }
      panel(ctx, -0.105, 0.18, 0.21, 0.24, '#bc9456', 0.036);
      panel(ctx, -0.025, 0.27, 0.05, 0.085, '#4b392b', 0.015);
      break;
    case 'bench':
      panel(ctx, -0.5, -0.49, 1, 0.98, '#59402e', 0.065);
      planks(ctx, -0.46, -0.4, 0.92, 0.8, ['#b28255', '#986844']);
      for (const x of [-0.381, 0.381]) {
        rivet(ctx, x, -0.24);
        rivet(ctx, x, 0.24);
      }
      break;
    case 'bookshelf': {
      panel(ctx, -0.5, -0.5, 1, 1, '#563a2b', 0.053);
      planks(ctx, -0.465, -0.435, 0.93, 0.87, ['#ab8055', '#986d49', '#ab7a50']);
      panel(ctx, -0.48, -0.48, 0.96, 0.07, '#c49865');
      panel(ctx, -0.48, 0.414, 0.96, 0.067, '#8a5e3d');
      // Flat books on the top board are visible from above.
      const books = [
        { x: -0.29, y: -0.03, width: 0.182, depth: 0.51, angle: -0.13, color: '#94594a' },
        { x: -0.15, y: 0.05, width: 0.159, depth: 0.39, angle: 0.16, color: '#536e65' },
        { x: 0.182, y: -0.041, width: 0.239, depth: 0.56, angle: 0.055, color: '#60758a' },
      ];
      for (const { x, y, width, depth, angle, color } of books) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        panel(ctx, -width / 2 + 0.017, -depth / 2 + 0.031, width, depth, '#3c291f71');
        panel(ctx, -width / 2, -depth / 2, width, depth, color, 0.019);
        panel(
          ctx,
          -width / 2 + 0.019,
          -depth / 2 + 0.044,
          0.016,
          depth - 0.088,
          '#e3c18c66',
          0.006,
        );
        panel(ctx, -width / 2 + 0.035, depth / 2 - 0.025, width - 0.053, 0.022, '#e3cea6', 0.005);
        panel(ctx, -width * 0.11, -0.023, width * 0.35, 0.068, '#cbac74', 0.01);
        ctx.restore();
      }
      break;
    }
    case 'desk':
      panel(ctx, -0.5, -0.5, 1, 1, '#523a2a', 0.067);
      planks(ctx, -0.452, -0.408, 0.904, 0.76, ['#aa7b50', '#a27147', '#af8054']);
      panel(ctx, -0.45, 0.345, 0.9, 0.135, '#80593d');
      panel(ctx, 0.11, 0.347, 0.29, 0.097, '#9e7148');
      rivet(ctx, 0.25, 0.392);
      panel(ctx, -0.333, -0.279, 0.29, 0.46, '#e1cba1', 0.02);
      for (const y of [-0.19, -0.078, 0.032]) panel(ctx, -0.29, y, 0.19, 0.023, '#a08460', 0.006);
      panel(ctx, 0.23, -0.23, 0.117, 0.16, '#45544f', 0.04);
      break;
    case 'fireplace': {
      if (prop.mount) panel(ctx, -0.19, -0.57, 0.38, 0.24, '#8f7e66', 0.023);
      panel(ctx, -0.49, -0.491, 0.98, 0.983, '#4d4338', 0.077);
      panel(ctx, -0.457, 0.111, 0.914, 0.358, '#877761', 0.049);
      const tiles = [
        [-0.436, 0.278, 0.243],
        [-0.179, 0.281, 0.335],
        [0.17, 0.275, 0.266],
      ];
      for (const [x, y, width] of tiles) {
        panel(ctx, x, y, width, 0.15, '#b0a087', 0.031);
        line(ctx, x + 0.04, y + 0.032, x + width - 0.04, y + 0.031, '#d5c3a47d', 0.018);
      }
      panel(ctx, -0.3, -0.36, 0.6, 0.629, '#302823', 0.14);
      panel(ctx, -0.252, -0.266, 0.504, 0.532, '#645044', 0.113);
      for (const y of [-0.154, -0.044, 0.068, 0.182])
        line(ctx, -0.231, y, 0.233, y + 0.006, '#44352d', 0.018);
      ellipse(ctx, -0.014, 0.067, 0.218, 0.178, '#312a26');
      const stones = [
        [-0.468, -0.503, 0.245, 0.242, '#a6957b'],
        [-0.209, -0.509, 0.397, 0.211, '#bfb094'],
        [0.204, -0.498, 0.265, 0.239, '#b5a589'],
        [-0.465, -0.244, 0.189, 0.214, '#beae91'],
        [0.282, -0.242, 0.188, 0.18, '#9f8d72'],
        [-0.473, -0.013, 0.172, 0.213, '#9f8e73'],
        [0.284, -0.044, 0.181, 0.245, '#ae9a7f'],
      ] as const;
      for (const [x, y, width, height, color] of stones) {
        panel(ctx, x, y, width, height, color, 0.038);
        line(ctx, x + 0.036, y + 0.029, x + width - 0.032, y + 0.029, '#f1dfb978', 0.024);
        line(
          ctx,
          x + 0.032,
          y + height - 0.027,
          x + width - 0.038,
          y + height - 0.027,
          '#574b3e50',
          0.022,
        );
      }
      for (let i = 0; i < 15; i++) {
        const x = (noise(i, 47) - 0.5) * 0.418;
        const y = noise(i, 58) * 0.3 - 0.09;
        ellipse(ctx, x, y, 0.011 + noise(i, 64) * 0.017, 0.012, '#aa9e8560', -0.51);
      }
      for (const angle of [-0.52, 0.59]) {
        ctx.save();
        ctx.translate(0, 0.052);
        ctx.rotate(angle);
        panel(ctx, -0.201, -0.047, 0.401, 0.096, '#231e1a', 0.042);
        panel(ctx, -0.173, -0.031, 0.338, 0.063, prop.lit === false ? '#634e3e' : '#956345', 0.025);
        line(ctx, -0.147, -0.013, 0.12, -0.018, '#ceaa7d75', 0.018);
        ellipse(ctx, 0.169, 0.002, 0.029, 0.038, '#b49770');
        ctx.restore();
      }
      break;
    }
  }
  ctx.restore();
}
