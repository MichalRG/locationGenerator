import { Prop } from './location';
import { ellipse, line, panel } from './prop-art';

type Paint = CanvasRenderingContext2D;

export function paintCastleFixture(ctx: Paint, prop: Prop): void {
  switch (prop.kind) {
    case 'stone-pillar':
    case 'holy-water-basin': {
      const basin = prop.kind === 'holy-water-basin';
      panel(ctx, -0.41, -0.39, 0.9, 0.9, '#2d28246e', 0.1);
      panel(ctx, -0.48, -0.48, 0.91, 0.91, '#807769', 0.105);
      panel(ctx, -0.45, -0.45, 0.85, 0.85, '#b8af98', 0.08);
      ellipse(ctx, -0.008, -0.012, 0.39, 0.39, '#6d665c');
      ellipse(ctx, -0.025, -0.035, 0.35, 0.35, '#d4cbb1');
      ellipse(ctx, 0, 0, 0.28, 0.28, basin ? '#516e71' : '#aaa288');
      if (basin) {
        ellipse(ctx, -0.043, -0.04, 0.225, 0.204, '#76989b');
        ellipse(ctx, -0.08, -0.102, 0.13, 0.026, '#bbd7c6', -0.32);
      }
      break;
    }
    case 'offering-box':
      panel(ctx, -0.46, -0.41, 0.92, 0.84, '#513722', 0.075);
      panel(ctx, -0.4, -0.38, 0.8, 0.68, '#a97d4b', 0.047);
      panel(ctx, -0.21, -0.11, 0.42, 0.19, '#b19560', 0.023);
      panel(ctx, -0.15, -0.055, 0.3, 0.08, '#352a22', 0.016);
      for (const x of [-0.32, 0.32]) ellipse(ctx, x, 0.2, 0.038, 0.052, '#d7b76c');
      break;
    case 'tactical-map':
      panel(ctx, -0.414, -0.387, 0.87, 0.84, '#48362083', 0.049);
      panel(ctx, -0.46, -0.444, 0.92, 0.86, '#ddc69b', 0.06);
      ctx.beginPath();
      ctx.moveTo(-0.19, -0.41);
      ctx.bezierCurveTo(-0.33, -0.18, 0.31, -0.03, 0.14, 0.39);
      ctx.strokeStyle = '#739896';
      ctx.lineWidth = 0.085;
      ctx.stroke();
      for (const [x, y, color] of [
        [-0.31, -0.16, '#9d4e41'],
        [0.19, 0.04, '#9d4e41'],
        [0.29, -0.27, '#526b88'],
        [-0.15, 0.22, '#526b88'],
      ] as const)
        panel(ctx, x, y, 0.105, 0.112, color, 0.02);
      break;
    case 'castle-telescope':
      ellipse(ctx, 0.047, 0.11, 0.39, 0.28, '#28241b6e');
      for (const [x, y] of [
        [-0.37, 0.37],
        [0.035, -0.44],
        [0.37, 0.32],
      ])
        line(ctx, -0.005, -0.04, x, y, '#543a26', 0.079);
      panel(ctx, -0.45, -0.15, 0.87, 0.29, '#76563a', 0.078);
      panel(ctx, -0.36, -0.118, 0.68, 0.185, '#bf9351', 0.037);
      panel(ctx, 0.21, -0.204, 0.18, 0.405, '#d0a76a', 0.043);
      panel(ctx, 0.36, -0.169, 0.088, 0.335, '#3c514e', 0.035);
      break;
    case 'potion-rack':
      panel(ctx, -0.48, -0.44, 0.96, 0.83, '#594131', 0.085);
      panel(ctx, -0.442, -0.357, 0.89, 0.65, '#83644b', 0.085);
      for (const [i, tone] of ['#9abb82', '#9c79ab', '#947f56', '#759d9d'].entries()) {
        const x = -0.315 + i * 0.21;
        ellipse(ctx, x, 0, 0.09, 0.213, '#ded5b9');
        ellipse(ctx, x, 0.025, 0.065, 0.154, tone);
        ellipse(ctx, x, -0.056, 0.028, 0.063, '#eabf92');
      }
      break;
    case 'falcon-perch':
      ellipse(ctx, 0.02, 0.07, 0.41, 0.33, '#28241859');
      ellipse(ctx, -0.018, 0.034, 0.28, 0.29, '#725439');
      panel(ctx, -0.427, -0.135, 0.85, 0.29, '#af8454', 0.08);
      ellipse(ctx, 0.08, -0.015, 0.134, 0.218, '#786151', -0.42);
      ellipse(ctx, 0.054, -0.18, 0.105, 0.098, '#c6b09b');
      ellipse(ctx, 0.027, -0.164, 0.029, 0.034, '#4d382b');
      break;
    case 'gate-winch':
      panel(ctx, -0.47, -0.44, 0.94, 0.88, '#775738', 0.07);
      panel(ctx, -0.437, -0.391, 0.87, 0.77, '#a78457', 0.042);
      panel(ctx, -0.382, -0.255, 0.75, 0.52, '#41433d', 0.022);
      for (let x = -0.29; x < 0.31; x += 0.092)
        line(ctx, x, -0.247, x - 0.024, 0.245, '#9c876b', 0.035);
      line(ctx, 0.32, 0, 0.442, -0.32, '#4d4a3e', 0.081);
      break;
    case 'ceiling-chandelier': {
      const lit = prop.lit !== false && prop.light?.enabled !== false;
      ellipse(ctx, 0, 0, 0.41, 0.41, '#403b33');
      ellipse(ctx, 0, 0, 0.34, 0.34, '#372d25a8');
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        const x = Math.cos(angle) * 0.35;
        const y = Math.sin(angle) * 0.35;
        line(ctx, x * 0.35, y * 0.35, x, y, '#a17c50', 0.025);
        ellipse(ctx, x, y, 0.065, 0.065, '#b1a073');
        ellipse(ctx, x, y, 0.041, 0.041, lit ? '#ffd57b' : '#d8ccb4');
        if (lit) ellipse(ctx, x, y, 0.022, 0.03, '#fff0bd');
      }
      ellipse(ctx, 0, 0, 0.09, 0.09, '#8a7959');
      break;
    }
  }
}
