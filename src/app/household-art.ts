import { HouseholdKind } from './catalog';
import { paintCastleFixture } from './castle-art';
import { paintCobweb, paintDust, paintSacrificialAltar, paintTreasure } from './dungeon-detail-art';
import { defaultBlanketColor, Prop, textileColors } from './location';
import { ellipse, line, noise, panel, planks } from './prop-art';

type Paint = CanvasRenderingContext2D;

function shadeFabric(color: string, lightness: number): string {
  const rgb = Number.parseInt(color.slice(1), 16);
  const toward = lightness > 0 ? 255 : 0;
  const channels = [rgb >> 16, (rgb >> 8) & 255, rgb & 255].map((value) =>
    Math.round(value + (toward - value) * Math.abs(lightness)),
  );
  return `rgb(${channels.join(',')})`;
}

function paintCurtains(ctx: Paint, color: string): void {
  // The rod hugs the inside face of the frame. Gathered fabric leaves the glass visible.
  line(ctx, -0.5, -0.62, 0.5, -0.62, '#594638', 0.132);
  line(ctx, -0.478, -0.664, 0.478, -0.664, '#b8956a', 0.066);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.beginPath();
    ctx.moveTo(0.471, -0.541);
    ctx.bezierCurveTo(0.435, -0.283, 0.488, 0.132, 0.457, 0.415);
    ctx.bezierCurveTo(0.36, 0.541, 0.297, 0.26, 0.282, 0.071);
    ctx.bezierCurveTo(0.194, -0.042, 0.186, -0.331, 0.206, -0.518);
    ctx.closePath();
    ctx.fillStyle = shadeFabric(color, -0.27);
    ctx.fill();
    ctx.save();
    ctx.clip();
    const silk = ctx.createLinearGradient(0.19, 0, 0.49, 0);
    silk.addColorStop(0, shadeFabric(color, -0.22));
    silk.addColorStop(0.35, shadeFabric(color, 0.22));
    silk.addColorStop(0.67, color);
    silk.addColorStop(1, shadeFabric(color, -0.32));
    ctx.fillStyle = silk;
    ctx.fillRect(0.19, -0.493, 0.31, 0.87);
    for (const x of [0.063, 0.125, 0.182]) {
      ctx.beginPath();
      ctx.moveTo(0.213 + x, -0.51);
      ctx.quadraticCurveTo(0.197 + x, -0.151, 0.339 + 0.45 * x, 0.354);
      ctx.strokeStyle = shadeFabric(color, x === 0.125 ? 0.25 : -0.26);
      ctx.lineWidth = 0.017;
      ctx.stroke();
    }
    ctx.restore();
    line(ctx, 0.299, 0.1, 0.46, 0.109, '#d2ad71', 0.053);
    ellipse(ctx, 0.468, -0.62, 0.031, 0.109, '#9d7750');
    ctx.restore();
  }
}

function vessel(ctx: Paint, water: boolean, ceramic = false): void {
  ellipse(ctx, 0.049, 0.07, 0.396, 0.413, '#27251e72');
  ellipse(ctx, 0, 0, 0.392, 0.405, ceramic ? '#9c7d61' : '#654d3c');
  ellipse(ctx, -0.016, -0.025, 0.333, 0.337, ceramic ? '#cab39a' : '#ae8760');
  ellipse(ctx, 0, -0.022, 0.283, 0.288, water ? '#547c82' : '#463d34');
  if (water) ellipse(ctx, -0.081, -0.107, 0.135, 0.059, '#a2c2bd80', -0.44);
  ellipse(ctx, 0.336, 0.022, 0.055, 0.142, ceramic ? '#d8bd9b' : '#8c7965');
}

function sheet(ctx: Paint, book: boolean): void {
  panel(ctx, -0.39, -0.426, 0.84, 0.918, '#2c262079', 0.052);
  panel(ctx, -0.45, -0.46, 0.9, 0.904, book ? '#634b42' : '#a3845d', 0.039);
  panel(ctx, -0.393, -0.42, 0.781, 0.81, book ? '#8f5c52' : '#dec694', 0.029);
  if (book) {
    panel(ctx, -0.409, -0.409, 0.089, 0.807, '#b78367', 0.012);
    panel(ctx, -0.21, -0.212, 0.44, 0.417, '#c9ac73', 0.034);
    panel(ctx, -0.178, -0.178, 0.378, 0.35, '#9b6152', 0.025);
  } else {
    for (let i = 0; i < 6; i++)
      line(
        ctx,
        -0.265,
        -0.291 + i * 0.095,
        i % 3 ? -0.01 : 0.235,
        -0.291 + i * 0.095,
        '#937857',
        0.027,
      );
  }
}

export function paintHousehold(ctx: Paint, kind: HouseholdKind, prop: Prop): void {
  switch (kind) {
    case 'stone-pillar':
    case 'holy-water-basin':
    case 'offering-box':
    case 'tactical-map':
    case 'castle-telescope':
    case 'potion-rack':
    case 'falcon-perch':
    case 'gate-winch':
    case 'ceiling-chandelier':
      paintCastleFixture(ctx, prop);
      break;
    case 'sacrificial-altar':
      paintSacrificialAltar(ctx);
      break;
    case 'cobweb':
      paintCobweb(ctx);
      break;
    case 'dust':
      paintDust(ctx);
      break;
    case 'treasure-pile':
    case 'treasure-hoard':
      paintTreasure(ctx, kind === 'treasure-hoard');
      break;
    case 'cupboard':
      panel(ctx, -0.46, -0.433, 0.98, 0.951, '#29271d71', 0.075);
      panel(ctx, -0.481, -0.478, 0.962, 0.934, '#694831', 0.052);
      planks(ctx, -0.442, -0.44, 0.884, 0.734, ['#ae8055', '#a5774c', '#b88958']);
      panel(ctx, -0.446, 0.333, 0.892, 0.099, '#90603b', 0.019);
      for (const x of [-0.186, 0.186]) ellipse(ctx, x, 0.443, 0.047, 0.042, '#d3aa69');
      break;
    case 'cradle':
      panel(ctx, -0.463, -0.437, 0.971, 0.968, '#31271975', 0.075);
      for (const y of [-0.363, 0.337]) panel(ctx, -0.487, y, 0.974, 0.082, '#c39762', 0.028);
      panel(ctx, -0.404, -0.481, 0.808, 0.962, '#835a3f', 0.142);
      panel(ctx, -0.324, -0.395, 0.648, 0.788, '#c8af84', 0.127);
      panel(ctx, -0.247, -0.31, 0.494, 0.192, '#e1d0ad', 0.055);
      panel(ctx, -0.289, -0.063, 0.578, 0.384, prop.blanketColor ?? defaultBlanketColor, 0.08);
      for (const y of [0, 0.097, 0.196]) panel(ctx, -0.239, y, 0.474, 0.03, '#e3cfaa56', 0.01);
      break;
    case 'plate':
      ellipse(ctx, 0.062, 0.07, 0.417, 0.419, '#39322b80');
      ellipse(ctx, 0, 0, 0.438, 0.438, '#9b9285');
      ellipse(ctx, -0.021, -0.031, 0.391, 0.392, '#e4d6b7');
      ellipse(ctx, -0.015, -0.021, 0.284, 0.284, '#b3aa97');
      ellipse(ctx, -0.041, -0.058, 0.244, 0.241, '#e6d9bd');
      break;
    case 'cutlery':
      line(ctx, -0.23, 0.402, -0.23, -0.063, '#aeb4ac', 0.092);
      line(ctx, -0.23, -0.044, -0.23, -0.239, '#c6c7ad', 0.178);
      for (const x of [-0.307, -0.225, -0.147]) line(ctx, x, -0.169, x, -0.394, '#e0dbbd', 0.043);
      line(ctx, 0.218, 0.405, 0.218, -0.051, '#a1a99f', 0.086);
      ellipse(ctx, 0.217, -0.217, 0.142, 0.2, '#d5d9c6');
      ellipse(ctx, 0.231, -0.199, 0.093, 0.132, '#a5aba0');
      break;
    case 'cooking-pot':
    case 'water-bucket':
    case 'chamber-pot':
    case 'washbasin':
      vessel(
        ctx,
        kind === 'washbasin' || kind === 'water-bucket',
        kind === 'chamber-pot' || kind === 'washbasin',
      );
      if (kind === 'cooking-pot') {
        for (const x of [-0.433, 0.433]) ellipse(ctx, x, 0.024, 0.064, 0.155, '#82715b');
        ellipse(ctx, 0.006, -0.041, 0.278, 0.271, '#6c7370');
        panel(ctx, -0.111, -0.08, 0.222, 0.094, '#b7b09b', 0.034);
      }
      break;
    case 'chimney': {
      panel(ctx, -0.439, -0.344, 0.954, 0.854, '#211c1663', 0.095);
      panel(ctx, -0.304, -0.582, 0.608, 0.44, '#574b3e', 0.035);
      panel(ctx, -0.23, -0.571, 0.46, 0.285, '#a29075', 0.016);
      line(ctx, 0.025, -0.569, 0.025, -0.367, '#5e5142', 0.023);
      panel(ctx, -0.475, -0.412, 0.95, 0.891, '#534a3f', 0.069);
      panel(ctx, -0.441, -0.385, 0.882, 0.814, '#a79b84', 0.06);
      panel(ctx, -0.377, -0.312, 0.754, 0.669, '#776a58', 0.049);
      panel(ctx, -0.328, -0.263, 0.656, 0.573, '#463a31', 0.044);
      panel(ctx, -0.254, -0.189, 0.508, 0.426, '#26221e', 0.038);
      panel(ctx, -0.183, -0.12, 0.406, 0.318, '#151515', 0.029);
      line(ctx, -0.34, -0.338, 0.321, -0.338, '#d7c7a6', 0.029);
      line(ctx, -0.391, -0.259, -0.391, 0.27, '#c4b393', 0.024);
      for (const [x, y] of [
        [-0.161, -0.368],
        [0.255, 0.411],
        [0.421, 0.081],
      ]) {
        line(ctx, x, y, x + 0.021, y + 0.052, '#696050', 0.016);
      }
      break;
    }
    case 'stone-oven': {
      ellipse(ctx, 0.044, -0.014, 0.459, 0.457, '#26231d6d');
      ellipse(ctx, 0, -0.046, 0.468, 0.448, '#54493e');
      panel(ctx, -0.295, 0.151, 0.59, 0.337, '#574b3f', 0.084);
      panel(ctx, -0.264, 0.165, 0.528, 0.286, '#a69379', 0.056);
      ellipse(ctx, 0, -0.031, 0.356, 0.338, '#392d26');
      ellipse(ctx, 0, 0.007, 0.274, 0.264, '#625044');
      panel(ctx, -0.201, 0.098, 0.402, 0.233, '#615043', 0.064);
      for (let i = 0; i < 11; i++) {
        const start = 2.19 + i * 0.459;
        const end = start + 0.421;
        ctx.beginPath();
        ctx.ellipse(0, -0.046, 0.449, 0.43, 0, start, end);
        ctx.ellipse(0, -0.046, 0.324, 0.303, 0, end, start, true);
        ctx.closePath();
        ctx.fillStyle = ['#b2a288', '#c5b598', '#9c8a75', '#ac977b'][i % 4];
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(0, -0.046, 0.423, 0.406, 0, start + 0.074, end - 0.065);
        ctx.strokeStyle = '#e3d1aa79';
        ctx.lineWidth = 0.017;
        ctx.stroke();
      }
      for (const y of [0.062, 0.155, 0.249]) {
        line(ctx, -0.164, y, 0.167, y + 0.008, '#41372e', 0.017);
      }
      line(ctx, -0.061, 0.159, -0.069, 0.256, '#453a30', 0.015);
      line(ctx, 0.098, 0.062, 0.092, 0.158, '#453a30', 0.015);
      line(ctx, -0.218, 0.369, 0.218, 0.369, '#6d6150', 0.023);
      for (const x of [-0.108, 0.095]) line(ctx, x, 0.38, x, 0.442, '#756652', 0.017);
      ellipse(ctx, 0, -0.081, 0.184, 0.132, '#312a26');
      line(ctx, -0.091, -0.008, 0.107, -0.122, '#946c4a', 0.045);
      line(ctx, -0.094, -0.139, 0.098, -0.028, '#735239', 0.052);
      break;
    }
    case 'hanging-herbs':
      line(ctx, -0.395, -0.381, 0.404, -0.381, '#bc935d', 0.054);
      for (let i = 0; i < 4; i++) {
        const x = -0.31 + i * 0.2;
        line(ctx, x, -0.35, x + 0.026, 0.354, '#8e7750', 0.047);
        for (let j = 0; j < 5; j++)
          ellipse(
            ctx,
            x + 0.055 * (j % 2 ? 1 : -1),
            -0.075 + j * 0.089,
            0.108,
            0.063,
            ['#7b894c', '#9da264', '#637b50'][j % 3],
            j % 2 ? -0.45 : 0.46,
          );
      }
      break;
    case 'flour-sack':
      ellipse(ctx, 0.055, 0.067, 0.43, 0.414, '#29271f72');
      ellipse(ctx, 0, 0.023, 0.428, 0.408, '#a48861');
      ellipse(ctx, -0.028, -0.022, 0.382, 0.344, '#c8b38b', -0.19);
      ellipse(ctx, -0.07, -0.172, 0.225, 0.15, '#896e51');
      ellipse(ctx, -0.074, -0.153, 0.168, 0.089, '#e3d8b8');
      line(ctx, -0.355, 0.012, -0.286, 0.243, '#f3dbac72', 0.031);
      break;
    case 'bread-loaf':
      ellipse(ctx, 0.036, 0.073, 0.448, 0.393, '#3f2a1e72');
      ellipse(ctx, 0, 0, 0.443, 0.407, '#8e5936', 0.11);
      ellipse(ctx, -0.034, -0.046, 0.387, 0.343, '#cb9558', 0.11);
      for (const x of [-0.218, 0, 0.215])
        line(ctx, x - 0.049, -0.158, x + 0.059, 0.145, '#e8bd7e', 0.062);
      break;
    case 'cheese-wheel':
      ellipse(ctx, 0.028, 0.066, 0.415, 0.418, '#42312175');
      ellipse(ctx, 0, 0, 0.431, 0.431, '#b47737');
      ellipse(ctx, -0.021, -0.026, 0.366, 0.365, '#ddb46b');
      for (let i = 0; i < 10; i++)
        ellipse(
          ctx,
          (noise(i, 5) - 0.5) * 0.46,
          (noise(i, 2) - 0.5) * 0.47,
          0.042,
          0.039,
          '#b58e50',
        );
      break;
    case 'wine-bottle':
      ellipse(ctx, 0.067, 0.085, 0.438, 0.433, '#241b1b70');
      ellipse(ctx, 0, 0, 0.451, 0.451, '#252d25');
      ellipse(ctx, -0.015, -0.025, 0.404, 0.403, '#59634b');
      ellipse(ctx, -0.001, -0.004, 0.325, 0.319, '#3c4636');
      ellipse(ctx, -0.274, -0.208, 0.129, 0.048, '#d1d1a490', -0.79);
      ellipse(ctx, 0.287, 0.206, 0.075, 0.04, '#788365', -0.77);
      ellipse(ctx, 0.037, 0.051, 0.219, 0.216, '#19231c89');
      ellipse(ctx, 0, 0, 0.215, 0.215, '#6f3039');
      ellipse(ctx, -0.017, -0.023, 0.177, 0.177, '#ad5152');
      ellipse(ctx, -0.017, -0.022, 0.108, 0.107, '#c4a277');
      ellipse(ctx, -0.052, -0.058, 0.033, 0.024, '#edcfa2');
      ellipse(ctx, 0.025, 0.007, 0.021, 0.018, '#876546');
      break;
    case 'candle':
      ellipse(ctx, 0.061, 0.083, 0.382, 0.372, '#29292178');
      ellipse(ctx, 0, 0, 0.401, 0.4, '#9d8760');
      ellipse(ctx, -0.025, -0.048, 0.304, 0.304, '#e5d6ac');
      ellipse(ctx, 0, 0, 0.056, 0.056, '#68533d');
      break;
    case 'wall-lantern': {
      const lit = prop.lit !== false;
      ellipse(ctx, 0.04, 0.228, 0.435, 0.263, '#221a1766');
      panel(ctx, -0.39, -0.565, 0.78, 0.15, '#322c26', 0.04);
      panel(ctx, -0.35, -0.545, 0.7, 0.065, '#9c8052');
      for (const x of [-0.248, 0.248]) ellipse(ctx, x, -0.489, 0.041, 0.03, '#d6b780');
      panel(ctx, -0.126, -0.456, 0.252, 0.51, '#44392b', 0.055);
      line(ctx, -0.063, -0.434, -0.063, -0.051, '#ba9255', 0.07);
      panel(ctx, -0.46, -0.07, 0.92, 0.54, '#2f261c', 0.13);
      panel(ctx, -0.413, -0.036, 0.826, 0.472, '#b48b4e', 0.102);
      panel(ctx, -0.352, 0.003, 0.704, 0.391, lit ? '#9a5c2c' : '#413c31', 0.082);
      panel(ctx, -0.283, 0.045, 0.566, 0.307, lit ? '#e9a453' : '#655e4c', 0.059);
      line(ctx, -0.275, 0.061, 0.265, 0.061, lit ? '#ffdd8e' : '#aea186', 0.024);
      for (const x of [-0.312, 0.312]) line(ctx, x, 0.027, x, 0.365, '#634a31', 0.062);
      break;
    }
    case 'ceiling-lamp': {
      const lit = prop.light?.enabled !== false && prop.lit !== false;
      ellipse(ctx, 0, 0, 0.475, 0.475, '#473522');
      ellipse(ctx, 0, 0, 0.427, 0.427, '#aa8150');
      ellipse(ctx, 0, 0, 0.342, 0.342, '#6d5336');
      const glass = ctx.createRadialGradient(-0.04, -0.05, 0, 0, 0, 0.31);
      glass.addColorStop(0, lit ? '#fff7c9' : '#ada390');
      glass.addColorStop(0.65, lit ? '#ffda85' : '#8c7d68');
      glass.addColorStop(1, lit ? '#d38b3c' : '#625140');
      ctx.fillStyle = glass;
      ctx.beginPath();
      ctx.arc(0, 0, 0.301, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 4; i++) {
        const angle = (i * Math.PI) / 2 + Math.PI / 4;
        ellipse(ctx, Math.cos(angle) * 0.383, Math.sin(angle) * 0.383, 0.034, 0.034, '#e1be81');
      }
      break;
    }
    case 'magical-crystal': {
      ellipse(ctx, 0.03, 0.08, 0.43, 0.35, '#1b28387d');
      ellipse(ctx, 0, 0.085, 0.392, 0.32, '#3c5960');
      const facets = [
        {
          color: '#426f91',
          points: [
            [0, -0.46],
            [-0.37, 0.1],
            [-0.19, 0.33],
            [0.16, 0.42],
            [0.38, 0.08],
          ],
        },
        {
          color: '#72bdd6',
          points: [
            [0, -0.46],
            [-0.37, 0.1],
            [-0.06, 0.28],
            [0.13, -0.02],
          ],
        },
        {
          color: '#bdf3f6',
          points: [
            [0, -0.46],
            [0.38, 0.08],
            [0.13, -0.02],
            [-0.06, 0.28],
          ],
        },
        {
          color: '#5593b0',
          points: [
            [-0.06, 0.28],
            [0.13, -0.02],
            [0.38, 0.08],
            [0.16, 0.42],
          ],
        },
      ];
      for (const { color, points } of facets) {
        ctx.beginPath();
        ctx.moveTo(...(points[0] as [number, number]));
        for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      }
      line(ctx, -0.001, -0.38, -0.11, 0.11, '#e1fbfc', 0.028);
      break;
    }
    case 'brazier':
      ellipse(ctx, 0.052, 0.09, 0.456, 0.416, '#27231a7a');
      ellipse(ctx, 0, 0, 0.446, 0.44, '#4e4e45');
      ellipse(ctx, 0, 0, 0.382, 0.372, '#848474');
      ellipse(ctx, 0, 0, 0.268, 0.262, '#3e2e2a');
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ellipse(ctx, Math.cos(a) * 0.353, Math.sin(a) * 0.353, 0.052, 0.051, '#b1aa8d');
      }
      line(ctx, -0.144, -0.083, 0.153, 0.138, '#76503b', 0.068);
      break;
    case 'carpet': {
      const color = prop.textileColor ?? textileColors.carpet;
      panel(ctx, -0.459, -0.453, 0.949, 0.944, '#33272b6b', 0.036);
      panel(ctx, -0.486, -0.463, 0.972, 0.926, shadeFabric(color, -0.27), 0.034);
      for (let i = 0; i < 16; i++)
        for (const y of [-0.482, 0.482])
          line(ctx, -0.445 + i * 0.058, y - 0.018, -0.44 + i * 0.058, y + 0.018, '#d2b37c', 0.021);
      panel(ctx, -0.422, -0.412, 0.844, 0.824, '#bb9667', 0.015);
      panel(ctx, -0.375, -0.378, 0.75, 0.756, color, 0.019);
      for (const y of [-0.245, 0, 0.245]) {
        ctx.save();
        ctx.translate(0, y);
        ctx.rotate(Math.PI / 4);
        panel(ctx, -0.101, -0.101, 0.202, 0.202, '#d5b77e', 0.018);
        panel(ctx, -0.058, -0.058, 0.116, 0.116, shadeFabric(color, -0.35), 0.011);
        ctx.restore();
      }
      break;
    }
    case 'curtains':
      paintCurtains(ctx, prop.textileColor ?? textileColors.curtains);
      break;
    case 'religious-symbol':
    case 'sun-emblem':
    case 'moon-emblem':
      panel(ctx, -0.437, -0.444, 0.898, 0.937, '#332d224f', 0.12);
      panel(ctx, -0.414, -0.459, 0.828, 0.918, '#805b43', 0.115);
      if (kind === 'sun-emblem') {
        ellipse(ctx, 0, 0, 0.151, 0.151, '#e3b96f');
        for (let i = 0; i < 8; i++) {
          const angle = (i * Math.PI) / 4;
          line(
            ctx,
            Math.cos(angle) * 0.194,
            Math.sin(angle) * 0.194,
            Math.cos(angle) * 0.301,
            Math.sin(angle) * 0.301,
            '#edc981',
            0.045,
          );
        }
      } else if (kind === 'moon-emblem') {
        ellipse(ctx, -0.031, -0.01, 0.241, 0.25, '#d6d1bc');
        ellipse(ctx, 0.081, -0.055, 0.183, 0.188, '#805b43');
        ellipse(ctx, 0.189, -0.105, 0.042, 0.047, '#e0cfaa');
      } else {
        line(ctx, 0, -0.325, 0, 0.313, '#d0b183', 0.147);
        line(ctx, -0.231, -0.124, 0.231, -0.124, '#ddc092', 0.146);
      }
      break;
    case 'book':
    case 'parchment':
      sheet(ctx, kind === 'book');
      break;
    case 'scroll':
      panel(ctx, -0.381, -0.359, 0.759, 0.724, '#c8aa77', 0.059);
      panel(ctx, -0.302, -0.392, 0.608, 0.778, '#e2cb99', 0.061);
      for (const x of [-0.392, 0.275]) {
        panel(ctx, x, -0.441, 0.117, 0.888, '#8c6b4c', 0.061);
        ellipse(ctx, x + 0.058, -0.409, 0.087, 0.065, '#e4c798');
      }
      line(ctx, -0.196, -0.013, 0.195, 0.03, '#987450', 0.041);
      break;
    case 'inkpot-quill':
      ellipse(ctx, -0.249, 0.198, 0.206, 0.237, '#3c4440');
      ellipse(ctx, -0.274, 0.15, 0.144, 0.161, '#838d80');
      ellipse(ctx, -0.283, 0.141, 0.077, 0.086, '#262e30');
      line(ctx, -0.249, 0.24, 0.377, -0.367, '#caaa77', 0.045);
      ellipse(ctx, 0.223, -0.232, 0.117, 0.282, '#dcd3b5', 0.9);
      line(ctx, 0.078, -0.095, 0.38, -0.399, '#a68a67', 0.027);
      break;
    case 'coin-purse':
      ellipse(ctx, 0.033, 0.058, 0.405, 0.374, '#33291c72');
      ellipse(ctx, 0, 0.029, 0.38, 0.368, '#825238');
      ellipse(ctx, -0.037, 0.014, 0.307, 0.28, '#b87753');
      line(ctx, -0.196, -0.229, 0.213, -0.229, '#d2aa70', 0.061);
      ellipse(ctx, 0.327, 0.25, 0.106, 0.081, '#dfba63');
      break;
    case 'backpack':
      panel(ctx, -0.447, -0.298, 0.937, 0.785, '#27261c70', 0.099);
      for (const x of [-0.41, 0.287]) panel(ctx, x, -0.44, 0.125, 0.836, '#745d48', 0.05);
      panel(ctx, -0.36, -0.392, 0.72, 0.824, '#806748', 0.132);
      panel(ctx, -0.327, -0.359, 0.654, 0.511, '#bc9668', 0.105);
      panel(ctx, -0.261, 0.148, 0.522, 0.196, '#a38258', 0.084);
      for (const x of [-0.186, 0.155]) panel(ctx, x, -0.324, 0.06, 0.628, '#795b42', 0.017);
      break;
    case 'boots':
      for (const [i, x] of [-0.422, 0.072].entries()) {
        panel(ctx, x, -0.418 + i * 0.085, 0.361, 0.821, '#4b382d', 0.144);
        panel(ctx, x + 0.024, -0.391 + i * 0.085, 0.302, 0.701, '#916648', 0.115);
        ellipse(ctx, x + 0.163, 0.087 + i * 0.085, 0.111, 0.166, '#54392b');
        line(ctx, x + 0.074, -0.102 + i * 0.085, x + 0.248, -0.102 + i * 0.085, '#c59b72', 0.029);
      }
      break;
    case 'clothing-pile':
      for (const [i, color] of ['#5b4550', '#8b6572', '#647d79', '#cab493'].entries()) {
        ctx.save();
        ctx.rotate(-0.49 + i * 0.25);
        panel(
          ctx,
          -0.426 + i * 0.055,
          -0.386 + i * 0.065,
          0.74 - i * 0.07,
          0.728 - i * 0.074,
          color,
          0.09,
        );
        line(
          ctx,
          -0.329 + i * 0.05,
          -0.286 + i * 0.062,
          0.193,
          -0.286 + i * 0.062,
          '#e2c3a768',
          0.024,
        );
        ctx.restore();
      }
      break;
    case 'broom':
      line(ctx, 0.013, -0.465, 0.014, 0.326, '#ad8452', 0.103);
      for (let i = 0; i < 11; i++)
        line(
          ctx,
          (i - 5) * 0.037,
          0.134,
          (i - 5) * 0.088,
          0.443 - (i % 3) * 0.021,
          ['#a6894d', '#cfb76c', '#bba15b'][i % 3],
          0.064,
        );
      line(ctx, -0.192, 0.207, 0.192, 0.207, '#765236', 0.045);
      break;
    case 'ladder':
      for (const x of [-0.379, 0.379]) {
        line(ctx, x + 0.023, -0.471, x + 0.023, 0.487, '#463620', 0.132);
        line(ctx, x, -0.481, x, 0.466, '#b78755', 0.108);
      }
      for (let i = 0; i < 8; i++) {
        const y = -0.42 + i * 0.119;
        line(ctx, -0.375, y, 0.378, y, '#89603b', 0.049);
        line(ctx, -0.356, y - 0.014, 0.351, y - 0.014, '#dfb481', 0.015);
      }
      break;
    case 'rope':
      ellipse(ctx, 0.038, 0.059, 0.415, 0.382, '#3e312478', 0.29);
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.ellipse(-0.048, 0, 0.363 - i * 0.056, 0.32 - i * 0.045, 0.31, 0, Math.PI * 2);
        ctx.strokeStyle = i % 2 ? '#b99666' : '#d4b784';
        ctx.lineWidth = 0.041;
        ctx.stroke();
      }
      line(ctx, 0.269, -0.19, 0.448, 0.195, '#c6a575', 0.057);
      break;
    case 'scythe':
      line(ctx, -0.31, 0.45, -0.24, -0.36, '#69482a', 0.095);
      line(ctx, -0.33, 0.43, -0.26, -0.34, '#bb8d58', 0.036);
      line(ctx, -0.28, 0.04, -0.06, 0.08, '#93643e', 0.07);
      ctx.beginPath();
      ctx.moveTo(-0.3, -0.33);
      ctx.bezierCurveTo(-0.1, -0.52, 0.28, -0.51, 0.47, -0.25);
      ctx.bezierCurveTo(0.19, -0.4, -0.04, -0.37, -0.23, -0.24);
      ctx.closePath();
      ctx.fillStyle = '#777f7b';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-0.23, -0.25);
      ctx.quadraticCurveTo(0.08, -0.46, 0.45, -0.26);
      ctx.strokeStyle = '#cdd2c3';
      ctx.lineWidth = 0.023;
      ctx.stroke();
      break;
    case 'hammer':
    case 'shovel':
      line(ctx, 0, 0.457, 0, -0.292, '#946944', 0.116);
      line(ctx, -0.027, 0.424, -0.027, -0.168, '#cd9c65', 0.038);
      if (kind === 'hammer') {
        panel(ctx, -0.409, -0.405, 0.817, 0.268, '#60665e', 0.047);
        panel(ctx, -0.369, -0.386, 0.706, 0.093, '#a7aa96', 0.027);
      } else {
        panel(ctx, -0.374, -0.46, 0.748, 0.412, '#737d75', 0.155);
        panel(ctx, -0.304, -0.396, 0.606, 0.268, '#aeb6a5', 0.117);
      }
      break;
    case 'wooden-bathtub':
      ellipse(ctx, 0.049, 0.061, 0.451, 0.454, '#2a291f77');
      panel(ctx, -0.464, -0.473, 0.928, 0.947, '#765339', 0.267);
      panel(ctx, -0.41, -0.424, 0.82, 0.851, '#b78a5c', 0.237);
      panel(ctx, -0.323, -0.337, 0.646, 0.673, '#4d6f70', 0.179);
      panel(ctx, -0.29, -0.305, 0.581, 0.607, '#6d9a95', 0.173);
      for (const y of [-0.132, 0.203]) line(ctx, -0.187, y, 0.171, y + 0.011, '#b5d1bb85', 0.021);
      break;
    case 'sewing-kit':
      panel(ctx, -0.444, -0.437, 0.89, 0.907, '#684d39', 0.079);
      panel(ctx, -0.384, -0.379, 0.777, 0.785, '#a67850', 0.054);
      for (const [i, color] of ['#d3bc80', '#955e63', '#789286'].entries()) {
        panel(ctx, -0.317 + i * 0.233, -0.25, 0.166, 0.318, color, 0.044);
        line(ctx, -0.31 + i * 0.233, -0.186, -0.171 + i * 0.233, -0.192, '#e1ceaa8a', 0.032);
      }
      line(ctx, -0.221, 0.279, 0.236, 0.171, '#d6d5bd', 0.042);
      break;
    case 'spinning-wheel':
      panel(ctx, -0.368, -0.369, 0.747, 0.839, '#795639', 0.073);
      panel(ctx, -0.315, -0.32, 0.64, 0.742, '#ac8254', 0.055);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        line(ctx, 0, -0.13, Math.cos(a) * 0.357, -0.13 + Math.sin(a) * 0.328, '#d4ae75', 0.031);
      }
      ctx.beginPath();
      ctx.ellipse(0, -0.13, 0.368, 0.338, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#c39862';
      ctx.lineWidth = 0.056;
      ctx.stroke();
      ellipse(ctx, 0, -0.13, 0.073, 0.072, '#6f5034');
      panel(ctx, -0.172, 0.261, 0.34, 0.12, '#8a6546', 0.036);
      break;
    case 'loom':
      panel(ctx, -0.445, -0.422, 0.955, 0.943, '#28271f73', 0.076);
      panel(ctx, -0.478, -0.476, 0.956, 0.951, '#745338', 0.053);
      panel(ctx, -0.371, -0.404, 0.743, 0.806, '#4f3d2c', 0.037);
      for (let i = 0; i < 17; i++)
        line(ctx, -0.356 + i * 0.044, -0.382, -0.356 + i * 0.044, 0.385, '#dfcfab', 0.013);
      panel(ctx, -0.357, 0.042, 0.714, 0.316, '#8f6268', 0.011);
      for (let i = 0; i < 6; i++)
        line(ctx, -0.356, 0.064 + i * 0.047, 0.357, 0.064 + i * 0.047, '#d2a58092', 0.016);
      panel(ctx, -0.443, 0.338, 0.886, 0.084, '#b58b5e', 0.027);
      break;
  }
}
