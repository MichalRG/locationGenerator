import { creatureFamilies, CreatureKind } from './catalog';
import { ellipse, line, panel } from './prop-art';

type Paint = CanvasRenderingContext2D;

const animalColors = {
  sheep: ['#57534e', '#c5bca4', '#ece2cc'],
  pig: ['#8c5752', '#c18b7c', '#dcaa98'],
  dog: ['#4e4031', '#9d744c', '#c89f6d'],
} as const;

export function paintCreature(ctx: Paint, creature: CreatureKind): void {
  const kind = creatureFamilies.find(({ kinds }) => kinds.includes(creature))?.kinds[0] ?? creature;
  if (kind === 'bee') {
    ellipse(ctx, 0, 0.096, 0.239, 0.367, '#433027');
    ellipse(ctx, 0, 0.102, 0.169, 0.297, '#dda43f');
    ellipse(ctx, 0, 0.139, 0.17, 0.061, '#553c26');
    ellipse(ctx, 0, 0.278, 0.12, 0.046, '#553c26');
    for (const side of [-1, 1]) {
      line(ctx, side * 0.069, -0.252, side * 0.17, -0.408, '#433027', 0.047);
      ellipse(ctx, side * 0.259, 0, 0.214, 0.111, '#e5d6b3', side * -0.21);
    }
    ellipse(ctx, 0, -0.214, 0.131, 0.112, '#785844');
    return;
  }
  if (kind === 'chicken') {
    ellipse(ctx, 0.062, 0.101, 0.33, 0.4, '#2629226b');
    for (let i = 0; i < 5; i++)
      ellipse(ctx, (i - 2) * 0.109, 0.282, 0.09, 0.209, '#856348', (i - 2) * 0.43);
    ellipse(ctx, 0, 0.03, 0.347, 0.314, '#b5875d');
    for (const x of [-0.225, 0.225]) ellipse(ctx, x, 0.07, 0.207, 0.213, '#d0a478', x);
    ellipse(ctx, -0.009, -0.241, 0.165, 0.15, '#e1ba8c');
    ellipse(ctx, 0, -0.337, 0.054, 0.091, '#c45b42');
    ellipse(ctx, 0, -0.417, 0.05, 0.058, '#e3b368');
    return;
  }
  if (kind === 'villager' || kind === 'merchant' || kind === 'guard' || kind === 'traveller') {
    paintPerson(ctx, kind);
    return;
  }
  if (kind === 'viking-warrior') {
    paintPerson(ctx, 'guard');
    return;
  }
  if (kind === 'horse' || kind === 'cow') {
    paintLargeAnimal(ctx, kind);
    return;
  }
  if (kind !== 'sheep' && kind !== 'pig' && kind !== 'dog') return;

  const [shadow, coat, highlight] = animalColors[kind];
  const broad = kind === 'pig';
  const bodyWidth = broad ? 0.365 : 0.31;
  ellipse(ctx, 0.046, 0.073, 0.421, 0.416, '#222b2263', -0.15);
  for (const x of [-0.274, 0.274])
    for (const y of [-0.205, 0.282]) {
      ellipse(ctx, x, y, 0.106, 0.116, shadow, 0.14);
      ellipse(ctx, x * 1.16, y + 0.057, 0.065, 0.059, kind === 'pig' ? '#a16a66' : '#5a5143');
    }
  ellipse(ctx, 0, 0.065, bodyWidth, 0.36, shadow);
  ellipse(ctx, -0.029, 0.042, bodyWidth * 0.94, 0.329, coat, -0.1);
  ellipse(ctx, -0.092, 0.021, bodyWidth * 0.62, 0.269, highlight, -0.09);
  if (kind === 'sheep') {
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      ellipse(
        ctx,
        Math.cos(a) * 0.22,
        0.067 + Math.sin(a) * 0.248,
        0.128,
        0.118,
        i % 2 ? coat : highlight,
        a,
      );
    }
    ellipse(ctx, -0.029, 0.056, 0.238, 0.264, '#d9d0b9');
  } else if (kind === 'dog') {
    ctx.beginPath();
    ctx.moveTo(0.01, 0.309);
    ctx.quadraticCurveTo(0.37, 0.474, 0.379, 0.239);
    ctx.strokeStyle = coat;
    ctx.lineWidth = 0.081;
    ctx.stroke();
    line(ctx, -0.182, -0.172, 0.182, -0.172, '#8c4c43', 0.054);
  } else {
    ctx.beginPath();
    ctx.arc(0.079, 0.387, 0.071, 0, Math.PI * 1.65);
    ctx.strokeStyle = '#b78475';
    ctx.lineWidth = 0.034;
    ctx.stroke();
  }
  for (const x of [-0.145, 0.145]) ellipse(ctx, x, -0.251, 0.101, 0.098, shadow, x * 2);
  ellipse(
    ctx,
    -0.01,
    -0.26,
    kind === 'pig' ? 0.169 : 0.158,
    0.183,
    kind === 'sheep' ? '#59554f' : coat,
  );
  if (kind === 'pig') {
    ellipse(ctx, 0, -0.405, 0.099, 0.062, '#e2ab9e');
    for (const x of [-0.034, 0.034]) ellipse(ctx, x, -0.418, 0.013, 0.019, '#96635c');
  } else {
    ellipse(ctx, 0, -0.387, 0.089, 0.062, shadow);
    ellipse(ctx, -0.024, -0.407, 0.039, 0.021, highlight);
  }
}

function paintLargeAnimal(ctx: Paint, kind: 'horse' | 'cow'): void {
  const horse = kind === 'horse';
  const dark = horse ? '#51372b' : '#666255';
  const coat = horse ? '#ae7850' : '#e5d8bf';
  const light = horse ? '#cf9a69' : '#f7ead0';
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(-0.15, -0.379);
    ctx.bezierCurveTo(-0.159, -0.283, -0.304, -0.243, -0.33, -0.053);
    ctx.bezierCurveTo(-0.35, 0.076, -0.274, 0.093, -0.32, 0.211);
    ctx.bezierCurveTo(-0.393, 0.391, -0.227, 0.43, 0.021, 0.429);
    ctx.bezierCurveTo(0.319, 0.437, 0.373, 0.315, 0.303, 0.171);
    ctx.bezierCurveTo(0.264, 0.076, 0.353, -0.025, 0.296, -0.143);
    ctx.bezierCurveTo(0.265, -0.245, 0.153, -0.277, 0.15, -0.367);
    ctx.closePath();
  };

  ellipse(ctx, 0.064, 0.071, 0.436, 0.404, '#24291f69', 0.04);
  const legs = [
    [-0.251, -0.127, -0.328, -0.246],
    [0.252, -0.126, 0.374, -0.169],
    [-0.245, 0.245, -0.369, 0.327],
    [0.23, 0.279, 0.353, 0.388],
  ];
  for (const [x, y, hoofX, hoofY] of legs) {
    line(ctx, x, y, hoofX, hoofY, dark, 0.132);
    line(ctx, x - 0.025, y - 0.013, hoofX - 0.023, hoofY - 0.014, coat, 0.059);
    ellipse(ctx, hoofX, hoofY, 0.059, 0.048, '#39352d', hoofX * 0.95);
    ellipse(ctx, hoofX - 0.015, hoofY - 0.016, 0.036, 0.018, '#76705e', 0.22);
    if (!horse) line(ctx, hoofX, hoofY - 0.012, hoofX + 0.011, hoofY + 0.033, '#242820', 0.016);
  }

  ctx.beginPath();
  ctx.moveTo(0.015, 0.37);
  ctx.quadraticCurveTo(0.19, 0.441, horse ? 0.123 : 0.262, 0.488);
  ctx.strokeStyle = dark;
  ctx.lineWidth = horse ? 0.079 : 0.032;
  ctx.stroke();
  ellipse(ctx, horse ? 0.127 : 0.254, 0.471, horse ? 0.062 : 0.037, 0.036, '#4e3a2c', 0.42);

  body();
  const back = ctx.createLinearGradient(-0.34, -0.065, 0.34, 0.138);
  back.addColorStop(0, dark);
  back.addColorStop(0.28, coat);
  back.addColorStop(0.45, light);
  back.addColorStop(0.74, coat);
  back.addColorStop(1, dark);
  ctx.fillStyle = back;
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 0.025;
  ctx.stroke();
  if (!horse) {
    ctx.save();
    body();
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(-0.291, -0.172);
    ctx.bezierCurveTo(-0.139, -0.255, -0.036, -0.172, -0.072, -0.087);
    ctx.bezierCurveTo(-0.134, -0.066, -0.089, -0.003, -0.215, 0.028);
    ctx.bezierCurveTo(-0.279, 0.043, -0.237, -0.019, -0.342, -0.014);
    ctx.closePath();
    ctx.moveTo(0.333, -0.036);
    ctx.bezierCurveTo(0.164, -0.081, 0.139, 0.005, 0.158, 0.056);
    ctx.bezierCurveTo(0.229, 0.116, 0.12, 0.18, 0.275, 0.22);
    ctx.lineTo(0.403, 0.121);
    ctx.closePath();
    ctx.moveTo(-0.294, 0.218);
    ctx.bezierCurveTo(-0.151, 0.162, -0.112, 0.256, -0.049, 0.252);
    ctx.bezierCurveTo(0.064, 0.251, 0.06, 0.392, -0.008, 0.423);
    ctx.lineTo(-0.328, 0.425);
    ctx.closePath();
    ctx.fillStyle = '#494842';
    ctx.fill();
    line(ctx, -0.13, -0.177, -0.139, -0.113, '#8e837266', 0.022);
    line(ctx, -0.186, 0.254, -0.084, 0.341, '#95877458', 0.025);
    ctx.restore();
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 0.121, -0.369);
      ctx.quadraticCurveTo(side * 0.246, -0.361, side * 0.286, -0.458);
      ctx.strokeStyle = '#d9c7a6';
      ctx.lineWidth = 0.061;
      ctx.stroke();
      ellipse(ctx, side * 0.206, -0.333, 0.104, 0.036, '#6d6657', side * 0.355);
      ellipse(ctx, side * 0.176, -0.329, 0.051, 0.019, '#c1968a', side * 0.355);
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(0.015, -0.433);
    ctx.bezierCurveTo(-0.092, -0.327, 0.096, -0.253, 0.007, -0.141);
    ctx.strokeStyle = '#51362a';
    ctx.lineWidth = 0.138;
    ctx.stroke();
    for (let i = 0; i < 7; i++)
      line(ctx, -0.017 + i * 0.011, -0.346, 0.01 + i * 0.006, -0.213, '#97725767', 0.011);
    panel(ctx, -0.255, -0.005, 0.51, 0.251, '#6b5144', 0.074);
    panel(ctx, -0.231, 0.015, 0.462, 0.203, '#a48162', 0.049);
    panel(ctx, -0.161, 0.016, 0.322, 0.206, '#4f372d', 0.064);
    panel(ctx, -0.128, 0.063, 0.255, 0.107, '#93694a', 0.038);
    line(ctx, -0.135, 0.036, 0.127, 0.036, '#c7a375', 0.021);
    for (const x of [-0.263, 0.243]) {
      line(ctx, x, 0.067, x, 0.183, '#604437', 0.041);
      ellipse(ctx, x, 0.175, 0.044, 0.038, '#c4ae80');
      ellipse(ctx, x, 0.176, 0.023, 0.019, '#755440');
    }
    for (const side of [-1, 1]) {
      ellipse(ctx, side * 0.102, -0.429, 0.052, 0.064, dark, side * 0.45);
      ellipse(ctx, side * 0.096, -0.438, 0.024, 0.039, '#9d7457', side * 0.36);
    }
  }
  ellipse(ctx, -0.01, -0.358, horse ? 0.139 : 0.167, 0.143, dark, -0.14);
  ellipse(ctx, -0.028, -0.374, horse ? 0.111 : 0.142, 0.119, coat, -0.1);
  ellipse(ctx, -0.039, -0.389, 0.072, 0.082, light, -0.13);
  ellipse(ctx, -0.014, -0.463, horse ? 0.077 : 0.104, 0.035, horse ? '#8a6450' : '#c08e7f');
  for (const x of [-0.052, 0.034]) ellipse(ctx, x, -0.464, 0.02, 0.013, '#53433b');
  for (const x of [-0.105, 0.089]) ellipse(ctx, x, -0.388, 0.02, 0.015, '#352f2a');
  if (horse) {
    line(ctx, -0.093, -0.435, 0.077, -0.424, '#5d4235', 0.023);
    line(ctx, 0.073, -0.429, 0.052, -0.243, '#7b5540', 0.023);
    ellipse(ctx, 0.079, -0.425, 0.023, 0.023, '#d2ad71');
  }
}

const people = {
  villager: ['#705048', '#a76952', '#d2a27e'],
  merchant: ['#504054', '#856c88', '#ad8ba5'],
  guard: ['#394651', '#687e8e', '#a2b3b4'],
  traveller: ['#334d44', '#587766', '#8ba58a'],
} as const;

function paintPerson(ctx: Paint, kind: keyof typeof people): void {
  const [shade, color, highlight] = people[kind];
  const guard = kind === 'guard';
  ellipse(ctx, 0.058, 0.089, 0.424, 0.394, '#2729216c', 0.22);
  for (const [x, y, angle] of [
    [-0.129, 0.323, -0.23],
    [0.138, 0.351, 0.16],
  ]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    panel(ctx, -0.092, -0.196, 0.184, 0.303, '#4d3c32', 0.065);
    panel(ctx, -0.073, -0.172, 0.137, 0.246, '#80634c', 0.048);
    panel(ctx, -0.069, -0.059, 0.138, 0.051, '#a0805f', 0.013);
    ctx.restore();
  }

  ctx.beginPath();
  ctx.moveTo(-0.383, -0.073);
  ctx.bezierCurveTo(-0.348, -0.234, -0.198, -0.25, 0, -0.222);
  ctx.bezierCurveTo(0.209, -0.239, 0.401, -0.188, 0.381, -0.034);
  ctx.bezierCurveTo(0.331, 0.08, 0.178, 0.15, 0.219, 0.254);
  ctx.quadraticCurveTo(0.285, 0.345, 0.194, 0.385);
  ctx.quadraticCurveTo(-0.024, 0.392, -0.252, 0.336);
  ctx.bezierCurveTo(-0.215, 0.122, -0.339, 0.116, -0.383, -0.073);
  ctx.closePath();
  const cloth = ctx.createLinearGradient(-0.35, -0.2, 0.34, 0.32);
  cloth.addColorStop(0, shade);
  cloth.addColorStop(0.38, highlight);
  cloth.addColorStop(0.64, color);
  cloth.addColorStop(1, shade);
  ctx.fillStyle = cloth;
  ctx.fill();
  ctx.strokeStyle = shade;
  ctx.lineWidth = 0.026;
  ctx.stroke();
  for (const side of [-1, 1]) {
    const shoulderX = side * 0.259;
    const handX = side * (side === -1 ? 0.407 : 0.339);
    line(ctx, shoulderX, -0.075, handX, 0.109 + side * 0.045, shade, 0.149);
    line(ctx, shoulderX - 0.021, -0.082, handX - 0.016, 0.075 + side * 0.035, color, 0.101);
    line(ctx, shoulderX - 0.048, -0.078, handX - 0.039, 0.054 + side * 0.035, highlight, 0.026);
    ellipse(
      ctx,
      handX,
      0.116 + side * 0.045,
      0.059,
      0.075,
      guard ? '#828679' : '#ba8969',
      side * 0.29,
    );
    ellipse(ctx, handX - 0.018, 0.084 + side * 0.045, 0.027, 0.036, guard ? '#bac3b4' : '#dab094');
  }
  line(ctx, -0.204, 0.197, 0.207, 0.208, '#46382f', 0.07);
  ellipse(ctx, -0.055, 0.199, 0.046, 0.041, '#d0ab71');
  for (const x of [-0.166, -0.11, 0.158]) line(ctx, x, 0.243, x - 0.016, 0.344, shade, 0.027);

  if (guard) {
    for (const side of [-1, 1]) {
      ellipse(ctx, side * 0.275, -0.073, 0.117, 0.141, '#50616a', side * 0.48);
      ellipse(ctx, side * 0.271 - 0.024, -0.094, 0.09, 0.107, '#9aa9a7', side * 0.48);
      line(ctx, side * 0.253, -0.153, side * 0.276, -0.049, '#cad2bf', 0.023);
    }
    ellipse(ctx, 0.333, 0.105, 0.154, 0.236, '#404a4a', -0.17);
    ellipse(ctx, 0.318, 0.084, 0.124, 0.202, '#839795', -0.17);
    line(ctx, 0.278, -0.048, 0.365, 0.198, '#bcbd9d', 0.028);
    ellipse(ctx, 0.316, 0.069, 0.042, 0.045, '#c7af78');
    ellipse(ctx, -0.01, -0.219, 0.193, 0.236, '#526169');
    ellipse(ctx, -0.034, -0.243, 0.155, 0.197, '#95a8a8');
    line(ctx, -0.049, -0.416, -0.036, -0.159, '#d8dcc7', 0.032);
    for (const x of [-0.073, 0.036]) line(ctx, x, -0.313, x + 0.038, -0.311, '#4d5150', 0.034);
  } else {
    const hair = kind === 'merchant' ? '#4a392e' : '#654835';
    ellipse(ctx, -0.015, -0.217, 0.192, 0.211, hair);
    ellipse(ctx, -0.026, -0.243, 0.151, 0.167, '#b88364');
    ellipse(ctx, -0.052, -0.267, 0.12, 0.113, '#ddb093');
    ellipse(ctx, -0.021, -0.352, 0.043, 0.043, '#c79a7b');
    for (const x of [-0.063, 0.029]) ellipse(ctx, x, -0.317, 0.022, 0.014, '#654738');
    if (kind === 'traveller') {
      ctx.beginPath();
      ctx.moveTo(-0.162, -0.274);
      ctx.quadraticCurveTo(-0.061, -0.487, 0.14, -0.336);
      ctx.quadraticCurveTo(0.252, -0.216, 0.134, -0.167);
      ctx.lineTo(0.103, -0.312);
      ctx.quadraticCurveTo(0.002, -0.394, -0.114, -0.302);
      ctx.lineTo(-0.136, -0.148);
      ctx.closePath();
      ctx.fillStyle = '#87a08d';
      ctx.fill();
      panel(ctx, -0.197, 0.235, 0.441, 0.144, '#91724e', 0.064);
      line(ctx, -0.108, 0.245, -0.104, 0.351, '#bf9e70', 0.031);
      line(ctx, 0.441, 0.336, 0.372, -0.345, '#ae9066', 0.041);
    } else if (kind === 'merchant') {
      ellipse(ctx, -0.012, -0.206, 0.212, 0.141, '#7c5e65', -0.1);
      ellipse(ctx, -0.035, -0.233, 0.16, 0.105, '#b38682', -0.13);
      line(ctx, -0.181, -0.042, 0.19, 0.244, '#b99b6f', 0.052);
      panel(ctx, 0.11, 0.227, 0.283, 0.145, '#9b7147', 0.035);
      panel(ctx, 0.169, 0.252, 0.108, 0.028, '#d2b37a', 0.008);
    } else {
      for (let i = 0; i < 6; i++)
        ellipse(
          ctx,
          -0.12 + i * 0.044,
          -0.155 + (i % 2) * 0.031,
          0.062,
          0.083,
          i % 2 ? '#8f6647' : '#6e4a36',
          i * 0.12,
        );
      line(ctx, -0.255, 0.04, 0.224, 0.074, '#d3a181', 0.027);
      panel(ctx, -0.117, 0.221, 0.243, 0.12, '#b99176', 0.037);
    }
  }
}
