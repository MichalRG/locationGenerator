import {
  FieldKind,
  isStoneGatehouseKind,
  outdoorCatalog,
  OutdoorKind,
  stoneGatehouseStyles,
} from './catalog';
import { paintCollapsedRubble, paintFountain } from './dungeon-detail-art';
import {
  paintHangingLanternPost,
  paintRoundStoneTower,
  paintStoneGatehouse,
} from './fortification-art';
import { ellipse, line, noise, panel } from './prop-art';

type Paint = CanvasRenderingContext2D;

function blooms(ctx: Paint, kind: 'wildflowers' | 'poppies' | 'lavender', count: number): void {
  for (let i = 0; i < count; i++) {
    const x = (noise(i, 3) - 0.5) * 0.84;
    const y = (noise(i, 4) - 0.5) * 0.79;
    const angle = noise(i, 5) * Math.PI * 2;
    const color =
      kind === 'poppies'
        ? '#d34b45'
        : kind === 'lavender'
          ? '#9a82be'
          : ['#dcd192', '#eac3ce', '#b2bdee'][i % 3];
    line(ctx, x + 0.055, y + 0.07, x, y, '#506a34', 0.031);
    ellipse(ctx, x + 0.052, y + 0.035, 0.065, 0.026, '#79854b', angle);
    if (kind === 'lavender') {
      for (let j = 0; j < 3; j++)
        ellipse(ctx, x - j * 0.017, y - j * 0.034, 0.032, 0.023, color, angle);
    } else {
      for (let j = 0; j < 4; j++) {
        const a = angle + (j * Math.PI) / 2;
        ellipse(ctx, x + Math.cos(a) * 0.027, y + Math.sin(a) * 0.027, 0.033, 0.027, color, a);
      }
      ellipse(ctx, x, y, 0.018, 0.018, kind === 'poppies' ? '#3d332a' : '#dc9f4e');
    }
  }
}

function paintField(ctx: Paint, kind: FieldKind): void {
  const wheat = kind === 'wheat-field';
  const narrowRows = wheat || kind === 'carrot-field';
  const rows = narrowRows ? 7 : kind === 'pumpkin-field' ? 4 : 5;
  const stalks = wheat ? 20 : kind === 'carrot-field' ? 14 : kind === 'pumpkin-field' ? 6 : 8;
  panel(ctx, -0.494, -0.496, 0.988, 0.991, wheat ? '#80653c' : '#775638', 0.095);
  for (let row = 0; row < rows; row++) {
    const y = -0.419 + row * (0.838 / (rows - 1));
    line(ctx, -0.452, y, 0.452, y, '#47332279', 0.074);
    line(ctx, -0.441, y + 0.049, 0.443, y + 0.043, '#bd946154', 0.012);
    for (let i = 0; i < stalks; i++) {
      const x = -0.446 + (i * 0.876) / (stalks - 1) + noise(i, row) * 0.023;
      const yy = y + (noise(i, row, 13) - 0.5) * 0.056;
      if (wheat) {
        line(ctx, x, yy + 0.039, x + 0.013, yy - 0.031, '#b49b54', 0.012);
        ellipse(ctx, x + 0.016, yy - 0.027, 0.012, 0.031, i % 2 ? '#dfbe69' : '#cda950', 0.43);
      } else if (kind === 'corn-field') {
        line(ctx, x - 0.024, yy + 0.043, x + 0.019, yy - 0.048, '#80984e', 0.022);
        ellipse(ctx, x - 0.022, yy - 0.002, 0.033, 0.012, '#93a75a', -0.78);
        ellipse(ctx, x + 0.026, yy + 0.003, 0.026, 0.012, '#587047', 0.53);
        ellipse(ctx, x + 0.012, yy - 0.027, 0.012, 0.026, '#d8ba63', 0.51);
      } else if (kind === 'carrot-field') {
        ellipse(ctx, x, yy + 0.017, 0.013, 0.026, '#c87e45', 0.18);
        for (const spread of [-0.017, 0, 0.017])
          line(ctx, x, yy + 0.002, x + spread, yy - 0.038, '#91a759', 0.012);
      } else if (kind === 'cabbage-field') {
        ellipse(ctx, x + 0.008, yy + 0.015, 0.042, 0.041, '#395831');
        for (let leaf = 0; leaf < 5; leaf++) {
          const angle = leaf * 1.26 + i;
          ellipse(
            ctx,
            x + Math.cos(angle) * 0.017,
            yy + Math.sin(angle) * 0.02,
            0.026,
            0.017,
            leaf % 2 ? '#759957' : '#92ad65',
            angle,
          );
        }
        ellipse(ctx, x, yy - 0.008, 0.014, 0.015, '#bbcc81');
      } else {
        const color = i % 3 ? '#ce8c45' : '#deb05e';
        line(ctx, x - 0.052, yy + 0.024, x + 0.057, yy - 0.037, '#67813e', 0.018);
        ellipse(ctx, x - 0.042, yy + 0.023, 0.035, 0.024, '#81964f', 0.48);
        ellipse(ctx, x + 0.02, yy - 0.01, 0.049, 0.048, '#955e38');
        for (const offset of [-0.021, 0, 0.021])
          ellipse(ctx, x + 0.02 + offset, yy - 0.014, 0.022, 0.041, color, offset * 12);
        ellipse(ctx, x + 0.02, yy - 0.025, 0.01, 0.011, '#667541');
      }
    }
  }
}

function paintHaystack(ctx: Paint): void {
  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(-0.49, -0.24);
    ctx.lineTo(-0.28, -0.43);
    ctx.lineTo(0.27, -0.45);
    ctx.lineTo(0.48, -0.24);
    ctx.lineTo(0.44, 0.27);
    ctx.lineTo(0.26, 0.435);
    ctx.lineTo(-0.301, 0.39);
    ctx.lineTo(-0.471, 0.267);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(0.061, 0.076);
  trace();
  ctx.fillStyle = '#312d246c';
  ctx.fill();
  ctx.restore();
  trace();
  ctx.save();
  ctx.clip();
  const straw = ctx.createLinearGradient(-0.13, -0.43, 0.09, 0.44);
  straw.addColorStop(0, '#946b38');
  straw.addColorStop(0.34, '#d8b367');
  straw.addColorStop(0.52, '#c49c50');
  straw.addColorStop(1, '#8e6436');
  ctx.fillStyle = straw;
  ctx.fillRect(-0.5, -0.46, 1, 0.92);
  for (let row = 0; row < 5; row++) {
    const y = -0.38 + row * 0.17;
    line(ctx, -0.468, y + 0.061, 0.457, y - 0.013, '#70532e49', 0.037);
    for (let i = 0; i < 21; i++) {
      const x = -0.49 + i * 0.047 + noise(i, row, 13) * 0.04;
      const yy = y + noise(i, row, 5) * 0.149;
      line(
        ctx,
        x,
        yy,
        x + 0.102 + noise(i, row, 16) * 0.065,
        yy - 0.066 + (row - 2) * 0.014,
        ['#edd18a9a', '#b78c4a', '#edcc8182', '#8e663a', '#d2ac61'][i % 5],
        0.014,
      );
    }
  }
  ctx.restore();
  for (let i = 0; i < 12; i++) {
    const x = -0.444 + noise(i, 2, 4) * 0.83;
    const y = (i % 2 ? 0.39 : -0.4) + (noise(i, 5, 6) - 0.5) * 0.109;
    line(ctx, x, y, x + 0.096, y - 0.057, '#c4a25a', 0.013);
  }
}

export function paintDogHouseEntry(ctx: Paint): void {
  panel(ctx, -0.293, 0.332, 0.61, 0.167, '#28201870', 0.033);
  panel(ctx, -0.29, 0.316, 0.58, 0.172, '#473124', 0.027);
  panel(ctx, -0.242, 0.336, 0.484, 0.127, '#986542', 0.018);
  panel(ctx, -0.169, 0.334, 0.338, 0.109, '#39261c', 0.026);
  line(ctx, -0.234, 0.456, 0.234, 0.456, '#c89661', 0.017);
}

function paintLighthouse(ctx: Paint, lit: boolean): void {
  ellipse(ctx, 0.06, 0.065, 0.43, 0.43, '#25271c7a');
  ellipse(ctx, 0, 0, 0.468, 0.468, '#45443b');
  const stones = ['#b2aa90', '#9d9a8b', '#a8a38e', '#c5b99c'] as const;
  for (const [outer, inner, count] of [
    [0.452, 0.362, 16],
    [0.36, 0.292, 12],
  ]) {
    for (let index = 0; index < count; index++) {
      const step = (2 * Math.PI) / count;
      const angle = (index + (count === 12 ? 0.5 : 0)) * step;
      const start = angle + 0.027;
      const end = angle + step - 0.027;
      ctx.beginPath();
      ctx.arc(0, 0, outer, start, end);
      ctx.arc(0, 0, inner, end, start, true);
      ctx.closePath();
      ctx.fillStyle = stones[(index * 7 + Math.floor(index / 3)) % stones.length];
      ctx.fill();
    }
  }
  panel(ctx, -0.119, 0.28, 0.238, 0.195, '#504b3a', 0.012);
  for (let step = 0; step < 3; step++)
    panel(ctx, -0.103, 0.337 + step * 0.044, 0.206, 0.035, stones[step], 0.004);
  paintLighthouseLantern(ctx, lit);
}

function paintLighthouseLantern(ctx: Paint, lit: boolean): void {
  ellipse(ctx, 0.012, 0.027, 0.318, 0.318, '#3a3028b3');
  ellipse(ctx, 0, 0, 0.309, 0.309, '#542d28');
  ellipse(ctx, 0, 0, 0.284, 0.284, '#ad594a');
  ellipse(ctx, 0, 0, 0.232, 0.232, '#d08a66');
  ellipse(ctx, 0, 0, 0.215, 0.215, '#343938');
  ellipse(ctx, 0, 0, 0.18, 0.18, lit ? '#9d642d' : '#4a6261');
  for (let spoke = 0; spoke < 8; spoke++) {
    const angle = (spoke * Math.PI) / 4;
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    line(ctx, x * 0.09, y * 0.09, x * 0.207, y * 0.207, '#494737', 0.023);
    ellipse(ctx, x * 0.268, y * 0.268, 0.017, 0.017, '#eab592');
  }
  ellipse(ctx, 0, -0.023, 0.105, 0.113, lit ? '#ffd478' : '#7b9691');
  ellipse(ctx, 0, -0.053, 0.066, 0.055, lit ? '#fff2b5' : '#b0bcb1');
}

function paintDockPiling(ctx: Paint): void {
  ellipse(ctx, 0.09, 0.11, 0.48, 0.44, '#232a2577');
  ellipse(ctx, 0, 0, 0.462, 0.462, '#46311e');
  ellipse(ctx, 0, 0, 0.369, 0.369, '#bf9762');
  ellipse(ctx, -0.038, -0.031, 0.275, 0.286, '#916a42');
  ellipse(ctx, -0.047, -0.034, 0.225, 0.238, '#c49760');
  ellipse(ctx, -0.066, -0.051, 0.106, 0.127, '#a47647');
  line(ctx, -0.05, -0.046, 0.28, 0.15, '#604629', 0.032);
}

export function paintOutdoor(ctx: Paint, kind: OutdoorKind, lit: boolean): void {
  if (isStoneGatehouseKind(kind)) {
    const { barred, towers } = stoneGatehouseStyles[kind];
    ctx.save();
    ctx.scale(outdoorCatalog['stone-gatehouse'][1] / outdoorCatalog[kind][1], 1);
    paintStoneGatehouse(ctx, barred, towers);
    ctx.restore();
    return;
  }
  switch (kind) {
    case 'hanging-lantern-post':
      paintHangingLanternPost(ctx, lit);
      break;
    case 'round-stone-tower':
      paintRoundStoneTower(ctx);
      break;
    case 'collapsed-rubble':
      paintCollapsedRubble(ctx);
      break;
    case 'lighthouse':
      paintLighthouse(ctx, lit);
      break;
    case 'lighthouse-beacon':
      ctx.scale(1.46, 1.46);
      paintLighthouseLantern(ctx, lit);
      break;
    case 'dock-piling':
      paintDockPiling(ctx);
      break;
    case 'stone-fountain':
    case 'round-fountain':
    case 'octagonal-fountain':
      paintFountain(ctx, kind === 'octagonal-fountain');
      break;
    case 'statue':
      panel(ctx, -0.46, -0.41, 0.96, 0.96, '#24281f72', 0.09);
      panel(ctx, -0.48, -0.48, 0.96, 0.96, '#555851', 0.06);
      panel(ctx, -0.383, -0.39, 0.766, 0.77, '#a3a193', 0.045);
      panel(ctx, -0.325, -0.32, 0.65, 0.62, '#7b7f75', 0.07);
      ellipse(ctx, 0.052, 0.091, 0.253, 0.254, '#4d534b87');
      ellipse(ctx, -0.018, 0.029, 0.219, 0.235, '#b6baac', -0.24);
      line(ctx, -0.167, 0.07, 0.2, -0.133, '#989f95', 0.096);
      ellipse(ctx, -0.066, -0.103, 0.13, 0.122, '#d0ccbd');
      ellipse(ctx, -0.112, -0.146, 0.055, 0.038, '#e1decc');
      break;
    case 'wooden-fence':
    case 'stone-fence': {
      const stone = kind === 'stone-fence';
      panel(ctx, -0.49, -0.31, 1, 0.74, '#27291e65', 0.11);
      panel(ctx, -0.5, -0.32, 1, 0.64, stone ? '#55574e' : '#5d3b27', 0.1);
      const n = stone ? 8 : 4;
      for (let i = 0; i < n; i++) {
        const x = i / n - 0.5;
        panel(
          ctx,
          x + 0.015,
          -0.3,
          1 / n - 0.024,
          0.48,
          stone ? ['#a09c8c', '#85877c', '#b0aa97'][i % 3] : '#ad7b4e',
          0.07,
        );
        if (!stone) {
          panel(ctx, x + 0.013, -0.45, 0.048, 0.88, '#80583a', 0.07);
          panel(ctx, x + 0.017, -0.41, 0.028, 0.52, '#ceaa73', 0.04);
        }
      }
      break;
    }
    case 'small-canvas-tent':
      panel(ctx, -0.37, -0.41, 0.74, 0.82, '#a78c63', 0.07);
      panel(ctx, -0.34, -0.38, 0.34, 0.76, '#c9ae80', 0.04);
      line(ctx, 0, -0.39, 0, 0.36, '#765836', 0.04);
      break;
    case 'flower-bed':
      panel(ctx, -0.49, -0.47, 0.98, 0.94, '#5d5037', 0.13);
      panel(ctx, -0.446, -0.395, 0.892, 0.79, '#70503b', 0.11);
      blooms(ctx, 'wildflowers', 27);
      for (let i = 0; i < 10; i++)
        for (const y of [-0.435, 0.435])
          ellipse(ctx, -0.45 + i * 0.1, y, 0.047, 0.05, ['#a49d83', '#cec0a3', '#898775'][i % 3]);
      break;
    case 'wildflowers':
    case 'poppies':
    case 'lavender':
      blooms(ctx, kind, 15);
      break;
    case 'clothesline':
      line(ctx, -0.46, 0.182, 0.46, 0.182, '#252d234d', 0.068);
      line(ctx, -0.459, -0.211, 0.459, -0.136, '#bb995f', 0.041);
      for (const x of [-0.456, 0.456]) {
        ellipse(ctx, x, -0.169, 0.032, 0.125, '#725437');
        ellipse(ctx, x - 0.003, -0.192, 0.019, 0.069, '#d0a873');
      }
      for (const [i, color] of ['#dfcdb1', '#ad765c', '#80988d', '#d2bd84'].entries()) {
        const x = -0.38 + i * 0.188;
        panel(ctx, x + 0.012, -0.19, 0.166, 0.48 - (i % 2) * 0.1, '#252e2262', 0.026);
        panel(ctx, x, -0.214, 0.16, 0.45 - (i % 2) * 0.1, color, 0.022);
        panel(ctx, x + 0.027, -0.197, 0.016, 0.39 - (i % 2) * 0.1, '#f3e5cd77', 0.01);
      }
      break;
    case 'firewood-pile':
      panel(ctx, -0.45, -0.43, 0.97, 0.93, '#282c226c', 0.11);
      for (let i = 0; i < 7; i++) {
        const y = -0.41 + i * 0.122;
        const x = -0.48 + noise(i, 12) * 0.135;
        const end = 0.39 + noise(i, 16) * 0.1;
        panel(ctx, x, y, end - x, 0.13, ['#80532f', '#9c6c43', '#6b482d'][i % 3], 0.063);
        line(ctx, x + 0.07, y + 0.032, end - 0.05, y + 0.035, '#e1ac6d5f', 0.02);
        ellipse(ctx, end - 0.022, y + 0.065, 0.045, 0.057, '#c6975b');
        ellipse(ctx, end - 0.022, y + 0.065, 0.02, 0.029, '#a27344');
      }
      break;
    case 'wooden-dog-house':
      paintDogHouseEntry(ctx);
      panel(ctx, -0.49, -0.5, 0.98, 0.879, '#58362a', 0.045);
      for (let row = 0; row < 6; row++) {
        const top = -0.457 + row * 0.132;
        for (const x of [-0.437, 0.027])
          panel(ctx, x, top, 0.409, 0.121, row % 2 === 0 ? '#a46545' : '#985b40', 0.018);
      }
      panel(ctx, -0.042, -0.499, 0.084, 0.878, '#c28955');
      break;
    case 'mossy-tree-stump':
      ellipse(ctx, 0, 0.048, 0.43, 0.402, '#64432e');
      ellipse(ctx, -0.043, -0.035, 0.405, 0.394, '#9a6241');
      for (const radius of [0.35, 0.29, 0.225, 0.162, 0.103]) {
        ellipse(ctx, -0.044, -0.037, radius, radius * 0.92, '#b67c47');
        ellipse(ctx, -0.044, -0.037, radius - 0.014, radius * 0.92 - 0.014, '#d6a169');
      }
      ellipse(ctx, -0.386, 0.256, 0.09, 0.056, '#6d7f43', -0.51);
      ellipse(ctx, 0.344, 0.285, 0.113, 0.067, '#e0bf85', 0.11);
      ellipse(ctx, 0.295, 0.374, 0.081, 0.051, '#d2ad71', 0.13);
      break;
    case 'red-banner':
    case 'blue-banner':
    case 'green-banner':
    case 'gold-banner': {
      const colors = {
        'red-banner': '#a84e4f',
        'blue-banner': '#4d7193',
        'green-banner': '#60825f',
        'gold-banner': '#b48b3b',
      };
      ellipse(ctx, -0.37, 0.109, 0.116, 0.215, '#26241d60', 0.24);
      line(ctx, -0.349, 0.026, -0.109, 0.337, '#28261d54', 0.079);
      ctx.beginPath();
      ctx.moveTo(-0.369, -0.111);
      ctx.bezierCurveTo(-0.067, -0.281, 0.115, 0.109, 0.451, -0.073);
      ctx.lineTo(0.471, 0.072);
      ctx.bezierCurveTo(0.144, 0.262, -0.088, -0.121, -0.361, 0.04);
      ctx.closePath();
      ctx.fillStyle = colors[kind];
      ctx.fill();
      ctx.strokeStyle = '#3a302a';
      ctx.lineWidth = 0.025;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-0.314, -0.053);
      ctx.bezierCurveTo(-0.072, -0.184, 0.14, 0.167, 0.438, 0.017);
      ctx.strokeStyle = '#fff0c451';
      ctx.lineWidth = 0.046;
      ctx.stroke();
      ellipse(ctx, -0.372, -0.047, 0.087, 0.156, '#6d533a');
      ellipse(ctx, -0.388, -0.089, 0.046, 0.086, '#c3a475');
      break;
    }
    case 'wheat-field':
    case 'corn-field':
    case 'cabbage-field':
    case 'carrot-field':
    case 'pumpkin-field':
      paintField(ctx, kind);
      break;
    case 'haystack':
      paintHaystack(ctx);
      break;
    case 'scarecrow':
      line(ctx, -0.46, 0.17, 0.43, 0.17, '#2c2d2260', 0.128);
      line(ctx, 0.028, -0.36, 0.028, 0.467, '#8e633e', 0.094);
      line(ctx, -0.466, -0.015, 0.472, -0.015, '#bb9057', 0.085);
      line(ctx, -0.405, -0.016, 0.408, -0.016, '#7f6650', 0.183);
      panel(ctx, -0.218, -0.253, 0.437, 0.67, '#826649', 0.079);
      panel(ctx, -0.211, 0.103, 0.414, 0.06, '#533a2e', 0.015);
      ellipse(ctx, 0.003, -0.212, 0.194, 0.203, '#b79452');
      ellipse(ctx, -0.018, -0.249, 0.121, 0.123, '#d0ad67');
      break;
    case 'beehive':
      panel(ctx, -0.398, -0.368, 0.88, 0.86, '#342d1e6b', 0.06);
      panel(ctx, -0.459, -0.436, 0.92, 0.885, '#725236', 0.067);
      for (let i = 0; i < 5; i++)
        ellipse(
          ctx,
          0,
          0.013 - i * 0.019,
          0.383 - i * 0.062,
          0.369 - i * 0.061,
          ['#9a743c', '#c09a57', '#d0a75c', '#e4bf79', '#e7c583'][i],
        );
      panel(ctx, -0.117, 0.325, 0.234, 0.088, '#4e3829', 0.02);
      break;
    case 'reeds':
      ellipse(ctx, 0.02, 0.07, 0.382, 0.31, '#32453951');
      for (let i = 0; i < 22; i++) {
        const angle = i * 2.39;
        const r = 0.26 + noise(i, 1) * 0.23;
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        line(ctx, x * 0.28, y * 0.41, x, y, ['#657d42', '#8a9861', '#a49e59'][i % 3], 0.035);
        if (i % 3 === 0) ellipse(ctx, x * 0.91, y * 0.92, 0.079, 0.032, '#8a623d', angle);
      }
      break;
    case 'headstone':
    case 'cross-grave':
    case 'grave-slab':
      panel(ctx, -0.464, -0.458, 0.928, 0.956, '#5a543b', 0.168);
      panel(ctx, -0.402, -0.407, 0.804, 0.837, '#807052', 0.123);
      for (let i = 0; i < 12; i++)
        ellipse(
          ctx,
          (noise(i, 2) - 0.5) * 0.65,
          (noise(i, 7) - 0.5) * 0.7,
          0.09,
          0.021,
          '#b69e6e62',
          0.43,
        );
      if (kind === 'grave-slab') {
        panel(ctx, -0.355, -0.386, 0.71, 0.773, '#a6a599', 0.067);
        panel(ctx, -0.285, -0.315, 0.57, 0.628, '#8e9086', 0.045);
        for (let i = 0; i < 4; i++)
          line(ctx, -0.16, -0.123 + i * 0.084, 0.16, -0.123 + i * 0.084, '#6d7167', 0.024);
      } else if (kind === 'cross-grave') {
        line(ctx, 0, -0.452, 0, -0.012, '#c4b397', 0.111);
        line(ctx, -0.225, -0.301, 0.225, -0.301, '#c4b397', 0.105);
      } else {
        panel(ctx, -0.325, -0.47, 0.65, 0.258, '#99998b', 0.085);
        panel(ctx, -0.262, -0.451, 0.524, 0.096, '#c4c0ad', 0.035);
      }
      break;
  }
}
