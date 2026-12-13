import { waterSettings } from './location';
import { WaterRenderOptions } from './water-art';
import { paintBridge } from './bridge-art';
import { paintCart } from './cart-art';
import { boundedCanvasDensity } from './canvas-limits';
import { catalog, isCatalogKind, isCreatureKind, isOutdoorKind } from './catalog';
import { CityWallGeometry, cityWallGeometry } from './city-wall-geometry';
import { paintCreature } from './creature-art';
import { bedrockShade, paintCavernFloor } from './dungeon-detail-art';
import { drawElevationRelief } from './elevation-art';
import { paintFlagstone } from './flagstone-art';
import { traceFloor } from './floor-art';
import { floorRegions } from './floors';
import { paintFurniture } from './furniture-art';
import { paintHousehold } from './household-art';
import { paintItem } from './items-art';
import {
  Flame,
  flickerFactor,
  lightBlockers,
  lightSamples,
  lightSource,
  propFlame,
} from './lighting';
import { lightingPainter, paintFlame, VisibleLight } from './lighting-art';
import {
  Door,
  BushKind,
  Floor,
  FloorMaterial,
  FloorRegion,
  LocationDocument,
  animationSettings,
  MapLayer,
  Point,
  Prop,
  PropKind,
  PropLayer,
  RectangularPropKind,
  Terrain,
  TerrainPaint,
  Wall,
  doorHalfWidth,
  doorLeaves,
  furnitureSizes,
  isCart,
  isBridge,
  isBush,
  isBasket,
  isBoat,
  isFloorMaterial,
  isFurniture,
  isPropLayer,
  isWeapon,
  isRectangularProp,
  isStoneTrack,
  isStair,
  rectangularPropSize,
  stoneTrackKinds,
  propLayer,
  propScaleAxes,
  propLayers,
  wallAngle,
  wallPoint,
  wallThickness,
  waterSamplesPerTile,
} from './location';
import { drawMoss } from './moss-art';
import { paintOutdoor } from './outdoor-art';
import { propsByLayer } from './placement';
import { ellipse, line, noise } from './prop-art';
import { classicPropKind, hasSpriteFlame, paintPropSprite } from './prop-sprites';
import { paintBasket, paintBoat, paintJug, paintStairFlight, paintStairs } from './scenery-art';
import { paintShadeMap } from './shadow-brush';
import { drawRoomShadows } from './shadow-art';
import { propLightOccluders } from './shadow-casters';
import { StairFlight, stairFlights } from './stairs';
import { paintMaskedTracks, StoneTrackMask } from './stone-track-art';
import { hitsWindow, paintCityWalls, paintWall, paintWindow } from './wall-art';
import { drawWater } from './water-art';

export const terrainSwatches: Record<Terrain, string> = {
  grass: '#79834a',
  scrub: '#465734',
  snow: '#cfdcdc',
  dirt: '#ac8c56',
  'wet-dirt': '#665241',
  wood: '#9e7148',
  stone: '#8a857a',
  'dark-stone': '#545b59',
  flagstone: '#605d53',
  cavern: '#52534c',
  'stone-track': '#8c8576',
  'worn-stone-track': '#927c60',
  sand: '#c0a472',
  water: '#3f7886',
  void: '#242923',
  bedrock: '#343534',
};

const propRadii: Record<Exclude<PropKind, RectangularPropKind>, number> = {
  oak: 0.79,
  pine: 0.72,
  'apple-tree': 0.73,
  'pear-tree': 0.69,
  'plum-tree': 0.73,
  'wild-oak': 0.96,
  'silver-birch': 0.82,
  'leafy-bush': 0.51,
  'berry-bush': 0.51,
  'twig-bush': 0.48,
  rock: 0.34,
  'rock-granite': 0.39,
  'rock-mossy': 0.4,
  'rock-slate': 0.39,
  crate: 0.36,
  campfire: 0.37,
  'fire-pit': 0.51,
  'floor-torch': 0.23,
  barrel: 0.31,
  'basket-open': 0.35,
  'basket-closed': 0.35,
  'basket-vegetables': 0.35,
  'basket-fruit': 0.35,
  'basket-tipped': 0.49,
  jug: 0.28,
};

type Paint = CanvasRenderingContext2D;

function polygon(ctx: Paint, points: number[][], color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [i, [x, y]] of points.entries()) {
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

type Color = [number, number, number];
const colors = {} as Record<Terrain, Color>;
for (const tile of Object.keys(terrainSwatches) as Terrain[]) {
  const rgb = Number.parseInt(terrainSwatches[tile].slice(1), 16);
  colors[tile] = [rgb >> 16, (rgb >> 8) & 255, rgb & 255];
}
const seasonalColors = {
  spring: { grass: [129, 151, 76], scrub: [65, 103, 56] },
  summer: {},
  autumn: { grass: [144, 121, 67], scrub: [103, 83, 47] },
  winter: { grass: colors.snow, scrub: [166, 183, 181], dirt: [150, 143, 126] },
} satisfies Record<NonNullable<LocationDocument['season']>, Partial<Record<Terrain, Color>>>;

function blends(tile: Terrain): boolean {
  return tile !== 'void' && tile !== 'bedrock' && !isFloorMaterial(tile);
}

function fade(fraction: number): number {
  const t = Math.max(0, Math.min(1, (fraction - 0.13) / 0.74));
  return t * t * (3 - 2 * t);
}

function prepareTrackMasks(
  surface: Paint,
  doc: LocationDocument,
  density: number,
): StoneTrackMask[] {
  const tracks: StoneTrackMask[] = [];
  for (const kind of stoneTrackKinds) {
    let left = doc.width;
    let top = doc.height;
    let right = 0;
    let bottom = 0;
    for (const [index, tile] of doc.terrain.entries()) {
      if (tile !== kind) continue;
      const x = index % doc.width;
      const y = Math.floor(index / doc.width);
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x + 1);
      bottom = Math.max(bottom, y + 1);
    }
    if (left === doc.width) continue;
    const x = Math.max(0, left - 1);
    const y = Math.max(0, top - 1);
    const width = Math.min(doc.width, right + 1) - x;
    const height = Math.min(doc.height, bottom + 1) - y;
    tracks.push({
      kind,
      x,
      y,
      width,
      height,
      image: surface.createImageData(width * density, height * density),
    });
  }
  return tracks;
}

function drawGroundColors(
  ctx: Paint,
  doc: LocationDocument,
  palette: HTMLCanvasElement,
  transparentVoid: boolean,
): StoneTrackMask[] {
  const density = 12;
  const width = doc.width * density;
  const height = doc.height * density;
  palette.width = width;
  palette.height = height;
  const surface = palette.getContext('2d')!;
  const image = surface.createImageData(width, height);
  const groundColors = { ...colors, ...seasonalColors[doc.season ?? 'summer'] };
  const tracks = prepareTrackMasks(surface, doc, density);
  const tileAt = (x: number, y: number) =>
    doc.terrain[
      Math.min(doc.height - 1, Math.max(0, y)) * doc.width + Math.min(doc.width - 1, Math.max(0, x))
    ];
  for (let py = 0; py < height; py++) {
    const y = (py + 0.5) / density;
    for (let px = 0; px < width; px++) {
      const x = (px + 0.5) / density;
      const tile = tileAt(Math.floor(x), Math.floor(y));
      if (transparentVoid && tile === 'void') continue;
      const smooth = blends(tile);
      const color = groundColors[tile];
      let a = color,
        b = color,
        c = color,
        d = color;
      let u = 0,
        v = 0;
      if (smooth) {
        // Distort the sampling coordinates so adjacent materials meet along irregular edges.
        const sx = x - 0.5 + 0.18 * Math.sin(y * 3.2 + x * 1.1) + 0.09 * Math.sin(y * 9.3);
        const sy = y - 0.5 + 0.18 * Math.sin(x * 3.4 - y * 0.9) + 0.09 * Math.sin(x * 8.6);
        const ix = Math.floor(sx);
        const iy = Math.floor(sy);
        const nw = tileAt(ix, iy);
        const ne = tileAt(ix + 1, iy);
        const sw = tileAt(ix, iy + 1);
        const se = tileAt(ix + 1, iy + 1);
        a = blends(nw) ? groundColors[nw] : color;
        b = blends(ne) ? groundColors[ne] : color;
        c = blends(sw) ? groundColors[sw] : color;
        d = blends(se) ? groundColors[se] : color;
        u = fade(sx - ix);
        v = fade(sy - iy);
        for (const track of tracks) {
          const localX = px - track.x * density;
          const localY = py - track.y * density;
          if (
            localX < 0 ||
            localY < 0 ||
            localX >= track.image.width ||
            localY >= track.image.height
          )
            continue;
          const upper = (nw === track.kind ? 1 - u : 0) + (ne === track.kind ? u : 0);
          const lower = (sw === track.kind ? 1 - u : 0) + (se === track.kind ? u : 0);
          track.image.data[(localY * track.image.width + localX) * 4 + 3] =
            255 * (upper * (1 - v) + lower * v);
        }
      }
      const shade =
        tile === 'bedrock'
          ? bedrockShade(x, y)
          : smooth
            ? 6 * Math.sin(x * 0.69 + y * 1.16) +
              5 * Math.sin(y * 0.88 - x * 1.25) +
              2.5 * Math.sin(x * 2.9 + y * 2.1)
            : 0;
      const offset = (py * width + px) * 4;
      for (let channel = 0; channel < 3; channel++) {
        const top = a[channel] + (b[channel] - a[channel]) * u;
        const bottom = c[channel] + (d[channel] - c[channel]) * u;
        image.data[offset + channel] = top + (bottom - top) * v + shade;
      }
      image.data[offset + 3] = 255;
    }
  }
  surface.putImageData(image, 0, 0);
  ctx.drawImage(palette, 0, 0, doc.width, doc.height);
  return tracks;
}

function drawFloorPattern(
  ctx: Paint,
  tile: FloorMaterial,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
): void {
  if (tile === 'cavern') {
    paintCavernFloor(ctx, minX, minY, maxX, maxY);
    return;
  }
  if (tile === 'flagstone') {
    paintFlagstone(ctx, minX, minY, maxX - minX, maxY - minY);
    return;
  }
  const wood = tile === 'wood';
  const rows = wood ? 4 : 2;
  const length = wood ? 1.5 : 0.68;
  for (let row = Math.floor(minY * rows); row < maxY * rows; row++) {
    const top = row / rows;
    const stagger = (Math.abs(row) % 2) * length * 0.5;
    for (let col = Math.floor((minX - stagger) / length); col * length + stagger < maxX; col++) {
      const left = col * length + stagger;
      const shade = (noise(col, row) - 0.5) * 0.28;
      ctx.fillStyle = shade > 0 ? `rgba(236,211,172,${shade})` : `rgba(26,21,17,${-shade})`;
      ctx.fillRect(left, top, length, 1 / rows);
      ctx.fillStyle = '#211b1772';
      ctx.fillRect(left, top, length, 0.022);
      ctx.fillRect(left, top, 0.022, 1 / rows);
      if (wood) {
        const grainY = top + 0.07 + noise(col, row, 8) * 0.11;
        line(ctx, left + 0.08, grainY, left + length - 0.12, grainY + 0.012, '#d7a67255', 0.022);
      } else {
        line(ctx, left + 0.03, top + 0.037, left + length - 0.03, top + 0.037, '#ded5bd45', 0.024);
      }
    }
  }
}

function paintFloor(ctx: Paint, floor: Floor): void {
  let longest = 0;
  let angle = 0;
  for (const [i, start] of floor.outline.entries()) {
    const end = floor.outline[(i + 1) % floor.outline.length];
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = Math.hypot(dx, dy);
    const bearing = dx < 0 ? Math.atan2(-dy, -dx) : Math.atan2(dy, dx);
    if (
      length > longest + 0.000001 ||
      (Math.abs(length - longest) <= 0.000001 && Math.abs(bearing) < Math.abs(angle))
    ) {
      longest = length;
      angle = bearing;
    }
  }

  ctx.save();
  traceFloor(ctx, floor);
  ctx.fillStyle = terrainSwatches[floor.material];
  ctx.fill('evenodd');
  ctx.clip('evenodd');
  const origin = floor.outline[0];
  ctx.translate(origin.x, origin.y);
  ctx.rotate(angle);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  let minX = 0;
  let minY = 0;
  let maxX = 0;
  let maxY = 0;
  for (const point of floor.outline) {
    const dx = point.x - origin.x;
    const dy = point.y - origin.y;
    const x = dx * cos + dy * sin;
    const y = dy * cos - dx * sin;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  drawFloorPattern(ctx, floor.material, minX, minY, maxX, maxY);
  if (floor.moss) drawMoss(ctx, minX, minY, maxX, maxY);
  ctx.restore();
}

function drawTerrain(
  ctx: Paint,
  doc: LocationDocument,
  palette: HTMLCanvasElement,
  trackMask: HTMLCanvasElement,
  trackScratch: HTMLCanvasElement,
  density: number,
  transparentVoid: boolean,
): void {
  const tracks = drawGroundColors(ctx, doc, palette, transparentVoid);
  for (let y = 0; y < doc.height; y++) {
    for (let x = 0; x < doc.width; x++) {
      const index = y * doc.width + x;
      drawTerrainDetail(ctx, doc.terrain[index], x, y, doc.season, doc.terrainMoss?.[index]);
    }
  }
  paintMaskedTracks(ctx, tracks, trackMask, trackScratch, density);
  drawFreehandTerrain(ctx, doc, trackMask, trackScratch, Math.min(density, 24));
}

function drawTerrainDetail(
  ctx: Paint,
  tile: Terrain,
  x: number,
  y: number,
  season: LocationDocument['season'],
  moss?: boolean,
): void {
  if (tile === 'void' || tile === 'water' || tile === 'bedrock' || isStoneTrack(tile)) return;
  if (isFloorMaterial(tile)) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, 1, 1);
    ctx.clip();
    drawFloorPattern(ctx, tile, x, y, x + 1, y + 1);
    if (moss) drawMoss(ctx, x, y, x + 1, y + 1);
    ctx.restore();
    return;
  }
  const plant = tile === 'grass' || tile === 'scrub' || tile === 'snow';
  const frost = tile === 'snow' || (plant && season === 'winter');
  for (let i = 0; i < (plant ? 23 : 15); i++) {
    const px = x + noise(x, y, i * 4);
    const py = y + noise(x, y, i * 4 + 1);
    const size = noise(x, y, i * 4 + 2);
    const color = frost
      ? i % 2
        ? '#f5ffff75'
        : '#596d7d28'
      : i % 2
        ? 'rgba(253,226,152,.12)'
        : 'rgba(26,41,20,.17)';
    if (plant && !frost && i % 5 === 0) {
      line(ctx, px, py, px - 0.02, py - 0.04 - size * 0.11, color, 0.018);
      line(ctx, px, py, px + 0.035, py - 0.025 - size * 0.07, color, 0.016);
    } else {
      ellipse(
        ctx,
        px,
        py,
        0.015 + size * (plant ? 0.095 : 0.057),
        0.012 + size * 0.027,
        color,
        size * 4,
      );
    }
  }
}

function drawFreehandTerrain(
  ctx: Paint,
  doc: LocationDocument,
  mask: HTMLCanvasElement,
  scratch: HTMLCanvasElement,
  density: number,
): void {
  if (!doc.terrainPaint) return;
  type Patch = { x: number; y: number; paint: TerrainPaint };
  const groups = new Map<string, Patch[]>();
  for (const [index, patches] of Object.entries(doc.terrainPaint)) {
    const x = Number(index) % doc.width;
    const y = Math.floor(Number(index) / doc.width);
    for (const paint of patches) {
      const key = paint[2] ? paint[0] + '-moss' : paint[0];
      const group = groups.get(key);
      if (group) group.push({ x, y, paint });
      else groups.set(key, [{ x, y, paint }]);
    }
  }
  const samples = waterSamplesPerTile;
  const groundColors = { ...colors, ...seasonalColors[doc.season ?? 'summer'] };
  for (const patches of groups.values()) {
    const [material, , moss] = patches[0].paint;
    let left = doc.width,
      top = doc.height,
      right = 0,
      bottom = 0;
    for (const { x, y } of patches) {
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x + 1);
      bottom = Math.max(bottom, y + 1);
    }
    // Include a transparent border between the painted samples and the scratch canvas edge.
    left = Math.max(0, left - 1);
    top = Math.max(0, top - 1);
    const width = Math.min(doc.width, right + 1) - left;
    const height = Math.min(doc.height, bottom + 1) - top;
    mask.width = width * samples;
    mask.height = height * samples;
    const maskContext = mask.getContext('2d')!;
    const image = maskContext.createImageData(mask.width, mask.height);
    for (const { x, y, paint } of patches) {
      for (let sy = 0; sy < samples; sy++)
        for (let sx = 0; sx < samples; sx++)
          if (paint[1] & (1 << (sy * samples + sx))) {
            const offset = ((y - top) * samples + sy) * image.width + (x - left) * samples + sx;
            image.data[offset * 4 + 3] = 255;
          }
    }
    if (isStoneTrack(material)) {
      paintMaskedTracks(
        ctx,
        [{ kind: material, x: left, y: top, width, height, image }],
        mask,
        scratch,
        density,
      );
      continue;
    }
    maskContext.putImageData(image, 0, 0);
    scratch.width = width * density;
    scratch.height = height * density;
    const ground = scratch.getContext('2d')!;
    ground.setTransform(density, 0, 0, density, -left * density, -top * density);
    ground.fillStyle = `rgb(${groundColors[material].join(',')})`;
    ground.fillRect(left, top, width, height);
    for (const { x, y } of patches) drawTerrainDetail(ground, material, x, y, doc.season, moss);
    ground.globalCompositeOperation = 'destination-in';
    ground.drawImage(mask, left, top, width, height);
    ctx.drawImage(scratch, left, top, width, height);
  }
}

function tree(ctx: Paint, pine: boolean): void {
  ellipse(ctx, 0.17, 0.2, 0.65, 0.53, '#15231266', 0.37);
  ellipse(ctx, 0.09, 0.15, 0.55, 0.45, '#182814a0');
  if (pine) {
    for (let tier = 0; tier < 3; tier++) {
      const points: number[][] = [];
      for (let i = 0; i < 20; i++) {
        const angle = (i * Math.PI) / 10;
        const radius = (i % 2 === 0 ? 0.67 : 0.42) - tier * 0.14;
        points.push([
          Math.cos(angle) * radius - tier * 0.045,
          Math.sin(angle) * radius - tier * 0.04,
        ]);
      }
      polygon(ctx, points, ['#253d2b', '#38543a', '#58704a'][tier]);
    }
    ellipse(ctx, -0.13, -0.14, 0.12, 0.08, '#82925999');
    return;
  }
  const colors = ['#30482c', '#405a33', '#53693b', '#627840', '#788849', '#8a9652'];
  ellipse(ctx, 0, 0, 0.62, 0.58, colors[0]);
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const x = Math.cos(angle) * 0.36;
    const y = Math.sin(angle) * 0.34;
    const radius = 0.27 + noise(i, 3) * 0.12;
    ellipse(ctx, x, y, radius, radius * 0.93, colors[0]);
    ellipse(ctx, x - 0.025, y - 0.035, radius * 0.91, radius * 0.84, colors[1 + (i % 4)]);
  }
  for (let i = 0; i < 19; i++) {
    const angle = i * 2.4;
    const radius = Math.sqrt(i / 19) * 0.56;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    const size = noise(i, 0) * 0.1 + 0.065;
    ellipse(ctx, x - 0.04, y - 0.05, size, size * 0.83, colors[2 + (i % 4)]);
    ellipse(ctx, x - 0.075, y - 0.083, size * 0.5, size * 0.31, '#c2b76d42');
  }
}

function paintFruitTree(ctx: Paint, fruit: 'apple' | 'pear' | 'plum'): void {
  ctx.save();
  ctx.scale(fruit === 'pear' ? 0.77 : 0.88, 0.91);
  tree(ctx, false);
  const palette = {
    apple: ['#832e29', '#de6951', '#ffb28a'],
    pear: ['#707234', '#d2bc5d', '#f4e3a1'],
    plum: ['#452a43', '#9f628f', '#ddacc4'],
  }[fruit];
  for (let i = 0; i < 13; i++) {
    const angle = i * 2.4 + (fruit === 'plum' ? 1.4 : 0.2);
    const radius = Math.sqrt((i + 1) / 13) * 0.55;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    const size = 0.043 + noise(i, 2) * 0.022;
    ellipse(ctx, x + 0.012, y + 0.017, size * 1.19, size * 1.1, palette[0], -0.38);
    ellipse(ctx, x, y, size, size * (fruit === 'pear' ? 1.12 : 0.93), palette[1], -0.4);
    if (fruit === 'pear')
      ellipse(ctx, x - 0.013, y - 0.043, size * 0.54, size * 0.68, palette[1], -0.4);
    ellipse(ctx, x - 0.019, y - 0.019, size * 0.44, size * 0.29, palette[2], -0.7);
  }
  ctx.restore();
}

function paintWildTree(ctx: Paint, birch: boolean): void {
  const limbs = birch
    ? [
        [-0.28, -0.37, 0.33],
        [0.19, -0.49, 0.31],
        [0.43, -0.12, 0.29],
        [-0.46, 0.06, 0.31],
        [0.28, 0.26, 0.29],
      ]
    : [
        [-0.43, -0.36, 0.42],
        [0.11, -0.51, 0.36],
        [0.49, -0.26, 0.39],
        [0.42, 0.28, 0.35],
        [-0.44, 0.24, 0.38],
        [-0.07, 0.41, 0.25],
      ];
  const leaves = birch
    ? ['#566c44', '#7b8f57', '#91a164', '#adad71', '#c4bf82']
    : ['#283e31', '#365840', '#4b6a48', '#638153', '#829565'];
  for (const [x, y, radius] of limbs) {
    ellipse(ctx, x + 0.13, y + 0.13, radius * 1.17, radius * 0.81, '#14271959', -0.37);
    line(ctx, -0.02, 0.11, x, y, birch ? '#acaa91' : '#463d2b', birch ? 0.047 : 0.085);
    line(ctx, -0.04, 0.08, x - 0.034, y - 0.012, birch ? '#e5d9bb' : '#766345', 0.024);
  }
  for (const [index, [x, y, radius]] of limbs.entries()) {
    const outline = Array.from({ length: 19 }, (_, i) => {
      const angle = (i / 19) * Math.PI * 2;
      const outer = radius * (0.72 + noise(index, i, 5) * 0.43);
      return [x + Math.cos(angle) * outer, y + Math.sin(angle) * outer * 0.9];
    });
    polygon(ctx, outline, leaves[0]);
    for (let i = 0; i < 15; i++) {
      const angle = i * 2.4 + index;
      const reach = Math.sqrt(i / 15) * radius * 0.72;
      const px = x + Math.cos(angle) * reach;
      const py = y + Math.sin(angle) * reach * 0.8;
      const size = radius * (0.16 + noise(index, i, 8) * 0.24);
      ellipse(ctx, px, py, size, size * 0.59, leaves[1 + (i % 3)], angle);
      ellipse(
        ctx,
        px - size * 0.18,
        py - size * 0.22,
        size * 0.5,
        size * 0.21,
        leaves[3 + (i % 2)],
        angle,
      );
    }
  }
}

function paintBush(ctx: Paint, kind: BushKind): void {
  ellipse(ctx, 0.043, 0.07, 0.44, 0.34, '#25342160', 0.22);
  if (kind === 'twig-bush') {
    const bark = ['#594233', '#8b7150', '#ad936d'];
    for (let i = 0; i < 11; i++) {
      const angle = i * 2.4;
      const reach = 0.33 + noise(i, 2) * 0.15;
      const x = Math.cos(angle) * reach;
      const y = Math.sin(angle) * reach * 0.84;
      line(ctx, -0.025, 0.035, x * 0.6, y * 0.6, bark[i % 3], 0.044);
      line(ctx, x * 0.5, y * 0.5, x, y, bark[(i + 1) % 3], 0.025);
      line(ctx, x * 0.61, y * 0.61, x * 0.82 - y * 0.27, y * 0.82 + x * 0.27, bark[2], 0.019);
      line(ctx, x * 0.73, y * 0.73, x * 0.87 + y * 0.23, y * 0.87 - x * 0.23, bark[i % 3], 0.016);
    }
    return;
  }
  const colors =
    kind === 'berry-bush'
      ? ['#304937', '#52694a', '#718558', '#8c9864']
      : ['#3e522e', '#687942', '#82924a', '#a4a85f'];
  ellipse(ctx, 0, 0, 0.43, 0.34, colors[0]);
  for (let i = 0; i < 27; i++) {
    const angle = i * 2.4;
    const reach = Math.sqrt((i + 1) / 27) * 0.38;
    const x = Math.cos(angle) * reach;
    const y = Math.sin(angle) * reach * 0.78;
    const size = 0.09 + noise(i, 4) * 0.055;
    ellipse(ctx, x, y, size, size * 0.66, colors[i % 4], angle);
    ellipse(ctx, x - 0.026, y - 0.023, size * 0.47, size * 0.25, '#d6d48f68', angle);
  }
  if (kind === 'berry-bush') {
    for (let i = 0; i < 8; i++) {
      const angle = i * 2.4;
      const reach = i ? 0.16 + noise(i, 8) * 0.17 : 0;
      const x = Math.cos(angle) * reach;
      const y = Math.sin(angle) * reach * 0.79;
      ellipse(ctx, x, y, 0.055, 0.045, '#742d38');
      ellipse(ctx, x - 0.019, y - 0.019, 0.033, 0.03, '#d87073');
      ellipse(ctx, x + 0.028, y - 0.022, 0.035, 0.028, '#ad4a54');
    }
  }
}

function paintBoulderVariant(ctx: Paint, kind: 'rock-granite' | 'rock-mossy' | 'rock-slate'): void {
  ellipse(ctx, 0.09, 0.105, 0.37, 0.265, '#24271d6b');
  if (kind === 'rock-granite') {
    polygon(
      ctx,
      [
        [-0.37, 0.04],
        [-0.28, -0.22],
        [-0.09, -0.35],
        [0.19, -0.28],
        [0.35, -0.06],
        [0.32, 0.17],
        [0.12, 0.31],
        [-0.19, 0.24],
      ],
      '#66605b',
    );
    polygon(
      ctx,
      [
        [-0.34, 0.015],
        [-0.28, -0.22],
        [-0.09, -0.35],
        [0.19, -0.28],
        [0.31, -0.095],
        [0.094, 0.075],
        [-0.17, 0.11],
      ],
      '#b6aca2',
    );
    polygon(
      ctx,
      [
        [-0.33, 0.02],
        [-0.17, 0.11],
        [0.094, 0.075],
        [0.12, 0.29],
        [-0.19, 0.24],
      ],
      '#938782',
    );
    line(ctx, -0.215, -0.18, 0.095, -0.245, '#d6c6b5', 0.027);
    for (let i = 0; i < 16; i++) {
      ellipse(
        ctx,
        (noise(i, 8) - 0.5) * 0.43,
        (noise(i, 9) - 0.63) * 0.39,
        0.012,
        0.01,
        i % 2 ? '#f0dac38c' : '#796b648f',
      );
    }
  } else if (kind === 'rock-mossy') {
    ellipse(ctx, 0, 0.027, 0.365, 0.322, '#5e6354', -0.23);
    ellipse(ctx, -0.022, -0.047, 0.337, 0.262, '#888e6f', -0.24);
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      ellipse(
        ctx,
        -0.058 + Math.cos(angle) * 0.18,
        -0.093 + Math.sin(angle) * 0.115,
        0.11 + noise(i, 7) * 0.045,
        0.075,
        ['#687743', '#849055', '#9c9b60'][i % 3],
        angle,
      );
    }
    ellipse(ctx, -0.127, -0.165, 0.073, 0.034, '#b8af7385', -0.3);
  } else {
    polygon(
      ctx,
      [
        [-0.37, -0.06],
        [-0.13, -0.29],
        [0.26, -0.32],
        [0.37, -0.13],
        [0.27, 0.14],
        [-0.13, 0.27],
        [-0.34, 0.12],
      ],
      '#3f4b51',
    );
    polygon(
      ctx,
      [
        [-0.36, -0.07],
        [-0.13, -0.29],
        [0.26, -0.32],
        [0.36, -0.13],
        [0.13, -0.04],
        [-0.32, 0.055],
      ],
      '#74858b',
    );
    polygon(
      ctx,
      [
        [-0.34, 0.08],
        [0.13, -0.017],
        [0.35, -0.101],
        [0.28, 0.029],
        [-0.14, 0.168],
      ],
      '#5b6b72',
    );
    line(ctx, -0.253, -0.112, 0.238, -0.23, '#a3aeb0', 0.024);
    line(ctx, -0.13, 0.194, 0.248, 0.079, '#85949b', 0.024);
  }
}

export function paintProp(ctx: Paint, prop: Prop): void {
  if (prop.kind === 'ceiling-lamp') return;
  paintPropBody(ctx, prop);
  if (hasSpriteFlame(prop.kind)) return;
  const flame = propFlame(prop);
  if (flame) paintFlame(ctx, flame);
}

export function paintPropPreview(ctx: Paint, prop: Prop): void {
  if (prop.kind === 'ceiling-lamp') paintPropBody(ctx, prop);
  else paintProp(ctx, prop);
}

function paintPropBody(ctx: Paint, prop: Prop): void {
  ctx.save();
  ctx.translate(prop.x, prop.y);
  ctx.rotate((prop.rotation * Math.PI) / 180);
  const scale = propScaleAxes(prop);
  ctx.scale(scale.x, scale.y);
  if (paintPropSprite(ctx, prop)) {
    ctx.restore();
    return;
  }
  const classic = classicPropKind(prop.kind);
  if (classic !== prop.kind) prop = { ...prop, kind: classic };
  if (isFurniture(prop.kind)) {
    paintFurniture(ctx, prop.kind, prop);
    ctx.restore();
    return;
  }
  if (isCart(prop.kind)) {
    paintCart(ctx, prop.kind);
    ctx.restore();
    return;
  }
  if (isBridge(prop.kind)) {
    paintBridge(ctx, prop.kind);
    ctx.restore();
    return;
  }
  if (isBush(prop.kind)) {
    paintBush(ctx, prop.kind);
    ctx.restore();
    return;
  }
  if (isBasket(prop.kind)) {
    paintBasket(ctx, prop.kind);
    ctx.restore();
    return;
  }
  if (isBoat(prop.kind)) {
    paintBoat(ctx, prop.kind);
    ctx.restore();
    return;
  }
  if (isStair(prop.kind)) {
    paintStairs(ctx, prop.kind);
    ctx.restore();
    return;
  }
  if (isWeapon(prop.kind)) {
    paintItem(ctx, prop.kind, !!prop.mount);
    ctx.restore();
    return;
  }
  if (isCatalogKind(prop.kind)) {
    const [, width, height] = catalog[prop.kind];
    ctx.scale(width, height);
    if (isOutdoorKind(prop.kind))
      paintOutdoor(ctx, prop.kind, prop.lit !== false && prop.light?.enabled !== false);
    else if (isCreatureKind(prop.kind)) paintCreature(ctx, prop.kind);
    else paintHousehold(ctx, prop.kind, prop);
    ctx.restore();
    return;
  }
  switch (prop.kind) {
    case 'oak':
    case 'pine':
      tree(ctx, prop.kind === 'pine');
      break;
    case 'apple-tree':
      paintFruitTree(ctx, 'apple');
      break;
    case 'pear-tree':
      paintFruitTree(ctx, 'pear');
      break;
    case 'plum-tree':
      paintFruitTree(ctx, 'plum');
      break;
    case 'wild-oak':
    case 'silver-birch':
      paintWildTree(ctx, prop.kind === 'silver-birch');
      break;
    case 'jug':
      paintJug(ctx);
      break;
    case 'rock':
      ellipse(ctx, 0.08, 0.095, 0.33, 0.23, '#28352066');
      polygon(
        ctx,
        [
          [-0.31, 0.07],
          [-0.24, -0.15],
          [-0.02, -0.27],
          [0.23, -0.13],
          [0.31, 0.09],
          [0.12, 0.23],
          [-0.16, 0.21],
        ],
        '#56594a',
      );
      polygon(
        ctx,
        [
          [-0.28, 0.06],
          [-0.19, -0.16],
          [-0.02, -0.26],
          [0.21, -0.12],
          [0.12, 0.03],
        ],
        '#a4a28d',
      );
      polygon(
        ctx,
        [
          [-0.28, 0.06],
          [0.12, 0.03],
          [0.11, 0.21],
          [-0.14, 0.18],
        ],
        '#767868',
      );
      line(ctx, -0.1, -0.17, 0.13, -0.1, '#c1bb9d', 0.023);
      break;
    case 'rock-granite':
    case 'rock-mossy':
    case 'rock-slate':
      paintBoulderVariant(ctx, prop.kind);
      break;
    case 'crate':
      ctx.fillStyle = '#29231888';
      ctx.fillRect(-0.2, -0.2, 0.55, 0.56);
      ctx.fillStyle = '#4c3624';
      ctx.fillRect(-0.28, -0.28, 0.56, 0.56);
      ctx.fillStyle = '#a37849';
      ctx.fillRect(-0.235, -0.235, 0.47, 0.47);
      for (const x of [-0.13, 0, 0.13]) line(ctx, x, -0.23, x, 0.23, '#5e472d', 0.018);
      line(ctx, -0.21, -0.21, 0.21, 0.21, '#d1a069', 0.06);
      break;
    case 'barrel':
      ellipse(ctx, 0.07, 0.09, 0.28, 0.28, '#241b1566');
      ellipse(ctx, 0, 0, 0.28, 0.28, '#503726');
      ellipse(ctx, 0, 0, 0.23, 0.23, '#ac8251');
      for (const x of [-0.11, 0, 0.11]) line(ctx, x, -0.19, x, 0.19, '#735035', 0.025);
      break;
    case 'campfire':
      ellipse(ctx, 0, 0, 0.38, 0.34, '#59452f5e');
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        ellipse(ctx, Math.cos(angle) * 0.3, Math.sin(angle) * 0.28, 0.075, 0.065, '#b7a690');
      }
      line(ctx, -0.19, -0.16, 0.17, 0.15, '#634023', 0.095);
      line(ctx, 0.19, -0.16, -0.17, 0.15, '#644125', 0.095);
      break;
    case 'fire-pit':
      ellipse(ctx, 0.061, 0.077, 0.53, 0.48, '#24221f62');
      ellipse(ctx, 0, 0, 0.51, 0.51, '#4b463d');
      ellipse(ctx, 0, 0, 0.375, 0.375, '#382c27');
      ellipse(ctx, 0, 0, 0.28, 0.26, '#211c1a');
      for (let index = 0; index < 11; index++) {
        const angle = (index * Math.PI * 2) / 11;
        const x = Math.cos(angle) * 0.421;
        const y = Math.sin(angle) * 0.421;
        const stone = ['#97917c', '#a7a08a', '#7b7869'][index % 3];
        ellipse(ctx, x, y, 0.083, 0.107, stone, angle);
        ellipse(ctx, x - 0.022, y - 0.024, 0.038, 0.061, '#c8bda048', angle);
      }
      line(ctx, -0.21, 0.115, 0.156, -0.143, prop.lit === false ? '#54463c' : '#79503b', 0.092);
      line(ctx, -0.172, -0.12, 0.204, 0.147, prop.lit === false ? '#605043' : '#89583d', 0.086);
      break;
    case 'floor-torch':
      ellipse(ctx, 0.045, 0.065, 0.225, 0.195, '#21191366');
      ellipse(ctx, 0, 0, 0.23, 0.23, '#453a31');
      for (const angle of [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3]) {
        line(ctx, 0, 0, Math.cos(angle) * 0.21, Math.sin(angle) * 0.21, '#9d784f', 0.045);
      }
      ellipse(ctx, 0, 0, 0.132, 0.132, '#b48b58');
      ellipse(ctx, 0, 0, 0.09, 0.09, '#302721');
      break;
    case 'wall-torch':
      ctx.fillStyle = '#463b32';
      ctx.fillRect(-0.15, -0.265, 0.3, 0.12);
      ctx.fillStyle = '#a1815b';
      ctx.fillRect(-0.123, -0.243, 0.246, 0.057);
      line(ctx, 0, -0.168, 0, 0.116, '#6e5640', 0.097);
      line(ctx, -0.018, -0.155, -0.018, 0.104, '#c19c68', 0.027);
      ellipse(ctx, 0, 0.12, 0.119, 0.113, '#a48158');
      ellipse(ctx, 0, 0.12, 0.08, 0.076, '#302721');
      break;
  }
  ctx.restore();
}

export function hitsProp(point: Point, prop: Prop): boolean {
  const scale = propScaleAxes(prop);
  const dx = point.x - prop.x;
  const dy = point.y - prop.y;
  const angle = (prop.rotation * Math.PI) / 180;
  const x = (dx * Math.cos(angle) + dy * Math.sin(angle)) / scale.x;
  const y = (dy * Math.cos(angle) - dx * Math.sin(angle)) / scale.y;
  const radius = propOutlineRadius(prop.kind);
  if (radius !== undefined) return Math.hypot(x, y) <= radius;
  const size = rectangularPropSize(prop.kind);
  if (!size) return false;
  const { width, height } = size;
  return Math.abs(x) <= width / 2 + 0.035 && Math.abs(y) <= height / 2 + 0.035;
}

export function tracePropOutline(ctx: Paint, prop: Prop, padding: number): void {
  ctx.beginPath();
  const scale = propScaleAxes(prop);
  const angle = (prop.rotation * Math.PI) / 180;
  const radius = propOutlineRadius(prop.kind);
  if (radius !== undefined) {
    ctx.ellipse(
      prop.x,
      prop.y,
      radius * scale.x + padding,
      radius * scale.y + padding,
      angle,
      0,
      Math.PI * 2,
    );
    return;
  }
  const size = rectangularPropSize(prop.kind);
  if (!size) return;
  const width = size.width * scale.x;
  const height = size.height * scale.y;
  ctx.save();
  ctx.translate(prop.x, prop.y);
  ctx.rotate(angle);
  ctx.roundRect(
    -width / 2 - padding,
    -height / 2 - padding,
    width + padding * 2,
    height + padding * 2,
    padding,
  );
  ctx.restore();
}

export function propOutlineRadius(kind: PropKind): number | undefined {
  if (kind === 'round-table') return furnitureSizes[kind].width / 2;
  return isRectangularProp(kind) ? undefined : propRadii[kind];
}

export function paintDoor(ctx: Paint, door: Door, wall: Wall): void {
  const center = wallPoint(wall, door.position);
  const width = doorHalfWidth(door.double);
  const iron = door.material === 'iron';
  const barred = door.material === 'iron-bars';
  ctx.save();
  ctx.translate(center.x, center.y);
  ctx.rotate(wallAngle(wall));
  ctx.lineCap = 'butt';
  const thickness = wallThickness(wall);
  if (barred) {
    for (const jamb of [-width, width])
      line(ctx, jamb, -thickness / 2, jamb, thickness / 2, '#616871', 0.075);
  } else {
    line(ctx, -width, 0, width, 0, iron ? '#20272d' : '#29241d', thickness + 0.15);
    line(ctx, -width, 0, width, 0, iron ? '#505e69' : '#71624c', thickness + 0.02);
  }
  for (const { hinge, tip } of doorLeaves(door)) {
    if (barred) {
      ctx.save();
      ctx.translate(hinge.x, hinge.y);
      ctx.rotate(Math.atan2(tip.y - hinge.y, tip.x - hinge.x));
      const length = Math.hypot(tip.x - hinge.x, tip.y - hinge.y);
      for (const rail of [-0.08, 0.08]) {
        line(ctx, 0, rail, length, rail, '#262a30', 0.075);
        line(ctx, 0, rail, length, rail, '#707b83', 0.035);
      }
      const spaces = door.double ? 3 : 5;
      for (let i = 0; i <= spaces; i++) {
        const bar = (i * length) / spaces;
        line(ctx, bar, -0.105, bar, 0.105, '#929b9f', 0.046);
      }
      ctx.restore();
      continue;
    }
    line(ctx, hinge.x, hinge.y, tip.x, tip.y, iron ? '#2b333b' : '#36271d', 0.2);
    line(ctx, hinge.x, hinge.y, tip.x, tip.y, iron ? '#7e919d' : '#c69a55', 0.13);
    ellipse(ctx, hinge.x, hinge.y, 0.053, 0.053, iron ? '#c1cbd2' : '#edd298');
    if (iron) {
      for (const position of [0.24, 0.52, 0.81]) {
        const x = hinge.x + (tip.x - hinge.x) * position;
        const y = hinge.y + (tip.y - hinge.y) * position;
        ellipse(ctx, x, y, 0.025, 0.025, '#c1cbd2');
      }
    }
  }
  ctx.restore();
}

export function hitsDoor(point: Point, door: Door, wall: Wall): boolean {
  const center = wallPoint(wall, door.position);
  const angle = -wallAngle(wall);
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  const local = {
    x: dx * Math.cos(angle) - dy * Math.sin(angle),
    y: dx * Math.sin(angle) + dy * Math.cos(angle),
  };
  return (
    (Math.abs(local.x) <= doorHalfWidth(door.double) + 0.11 &&
      Math.abs(local.y) <= wallThickness(wall) / 2 + 0.145) ||
    doorLeaves(door).some(({ hinge, tip }) => segmentDistance(local, hinge, tip) < 0.16)
  );
}

export function paintGrid(ctx: Paint, doc: LocationDocument): void {
  ctx.lineWidth = 0.015;
  ctx.strokeStyle = doc.timeOfDay === 'night' ? '#b1bdd526' : '#1924172c';
  ctx.beginPath();
  for (let x = 1; x < doc.width; x++) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, doc.height);
  }
  for (let y = 1; y < doc.height; y++) {
    ctx.moveTo(0, y);
    ctx.lineTo(doc.width, y);
  }
  ctx.stroke();
}

function visibleFlames(
  doc: LocationDocument,
  ordered: Record<PropLayer, Prop[]>,
): Map<string, Flame> {
  const props = doc.layers.flatMap((layer) => (isPropLayer(layer) ? ordered[layer] : []));
  const flames = new Map<string, Flame>();
  const terrainRank = doc.layers.indexOf('terrain');
  const wallRank = doc.layers.indexOf('walls');
  const openingRank = doc.layers.indexOf('doors');
  const walls = new Map(doc.walls.map((wall) => [wall.id, wall]));
  for (const [index, prop] of props.entries()) {
    if (hasSpriteFlame(prop.kind)) continue;
    const flame = propFlame(prop);
    const rank = doc.layers.indexOf(propLayer(prop));
    if (!flame || terrainRank > rank) continue;
    const { center } = flame;
    const covered =
      props.some((other, next) => next > index && hitsProp(center, other)) ||
      (wallRank > rank &&
        doc.walls.some(
          (wall) => segmentDistance(center, wall.start, wall.end) < wallThickness(wall) / 2 + 0.025,
        )) ||
      (openingRank > rank &&
        (doc.doors.some((door) => {
          const wall = walls.get(door.wallId);
          return wall && hitsDoor(center, door, wall);
        }) ||
          (doc.windows ?? []).some((window) => {
            const wall = walls.get(window.wallId);
            return wall && hitsWindow(center, window, wall);
          })));
    if (!covered) flames.set(prop.id, flame);
  }
  return flames;
}

export function painter() {
  const tiles = document.createElement('canvas');
  const palette = document.createElement('canvas');
  const trackMask = document.createElement('canvas');
  const trackScratch = document.createElement('canvas');
  const water = document.createElement('canvas');
  const relief = document.createElement('canvas');
  const shadowMask = document.createElement('canvas');
  const brushMask = document.createElement('canvas');
  const paintLighting = lightingPainter();
  let terrain: Terrain[] | undefined;
  let terrainMoss: boolean[] | undefined;
  let terrainPaint: LocationDocument['terrainPaint'];
  let terrainSeason: LocationDocument['season'];
  let terrainWidth = 0;
  let terrainHeight = 0;
  let terrainRevealsVoid = false;
  let hasTileCache = false;
  let waterDoc: LocationDocument | undefined;
  let hasWater = false;
  let waterTime: number | undefined;
  let waterScale: number | undefined;
  let renderOptions: WaterRenderOptions | undefined;
  let reliefDoc: LocationDocument | undefined;
  let hasRelief = false;
  let lightingDoc: LocationDocument | undefined;
  let lights: VisibleLight[] = [];
  let lightsById = new Map<string, VisibleLight['source']>();
  let shadowDoc: LocationDocument | undefined;
  let shadowRooms: FloorRegion[] = [];
  let brushDoc: LocationDocument | undefined;
  let flames = new Map<string, Flame>();
  let wallGeometryFor: Wall[] | undefined;
  let cityGeometry: CityWallGeometry;
  let orderedPropsFor: Prop[] | undefined;
  let stairs: Map<string, StairFlight>;
  let orderedProps: Record<PropLayer, Prop[]>;

  function paintLayer(
    ctx: Paint,
    doc: LocationDocument,
    layer: MapLayer,
    time: number | undefined,
    transparentVoid: boolean,
  ): void {
    switch (layer) {
      case 'terrain': {
        const density = boundedCanvasDensity(doc.width, doc.height, 48);
        if (
          terrain !== doc.terrain ||
          terrainMoss !== doc.terrainMoss ||
          terrainPaint !== doc.terrainPaint ||
          terrainSeason !== doc.season ||
          terrainWidth !== doc.width ||
          terrainHeight !== doc.height ||
          terrainRevealsVoid !== transparentVoid
        ) {
          tiles.width = doc.width * density;
          tiles.height = doc.height * density;
          const tileContext = tiles.getContext('2d');
          hasTileCache = tileContext !== null;
          if (tileContext) {
            tileContext.scale(density, density);
            drawTerrain(
              tileContext,
              doc,
              palette,
              trackMask,
              trackScratch,
              density,
              transparentVoid,
            );
          } else {
            tiles.width = tiles.height = 1;
          }
          terrain = doc.terrain;
          terrainMoss = doc.terrainMoss;
          terrainPaint = doc.terrainPaint;
          terrainSeason = doc.season;
          terrainWidth = doc.width;
          terrainHeight = doc.height;
          terrainRevealsVoid = transparentVoid;
        }
        if (hasTileCache) ctx.drawImage(tiles, 0, 0, doc.width, doc.height);
        else
          drawTerrain(
            ctx,
            doc,
            palette,
            trackMask,
            trackScratch,
            Math.min(density, 12),
            transparentVoid,
          );
        if (
          reliefDoc?.elevation !== doc.elevation ||
          reliefDoc?.width !== doc.width ||
          reliefDoc.height !== doc.height
        ) {
          hasRelief = doc.elevation?.some((height) => height > 0) ?? false;
          if (hasRelief) drawElevationRelief(relief, doc);
          reliefDoc = doc;
        }
        if (hasRelief) ctx.drawImage(relief, 0, 0, doc.width, doc.height);
        if (
          waterDoc?.water !== doc.water ||
          waterDoc?.terrain !== doc.terrain ||
          waterDoc?.width !== doc.width ||
          waterDoc.height !== doc.height ||
          waterDoc?.waterSettings !== doc.waterSettings ||
          waterDoc?.riverFlowPaths !== doc.riverFlowPaths ||
          waterDoc?.props !== doc.props ||
          waterScale !== renderOptions?.pixelsPerTile ||
          waterTime !== time
        ) {
          hasWater =
            doc.terrain.includes('water') || (doc.water?.some((tile) => tile > 0) ?? false);
          if (hasWater) drawWater(water, doc, time, renderOptions);
          waterScale = renderOptions?.pixelsPerTile;
          waterTime = time;
          waterDoc = doc;
        }
        if (hasWater) ctx.drawImage(water, 0, 0, doc.width, doc.height);
        for (const floor of doc.floors ?? []) paintFloor(ctx, floor);
        if (doc.paintedShadows) {
          if (
            brushDoc?.paintedShadows !== doc.paintedShadows ||
            brushDoc.width !== doc.width ||
            brushDoc.height !== doc.height
          ) {
            paintShadeMap(brushMask, doc.width, doc.height, doc.paintedShadows);
            brushDoc = doc;
          }
          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(brushMask, 0, 0, doc.width, doc.height);
          ctx.restore();
        }
        break;
      }
      case 'rooms':
        for (const room of doc.rooms) {
          ctx.fillStyle = '#e9d4a523';
          ctx.lineWidth = 0.035;
          ctx.strokeStyle = '#f1dcb554';
          if (room.outline) {
            traceFloor(ctx, { outline: room.outline, holes: [] });
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.fillRect(room.x, room.y, room.width, room.height);
            ctx.strokeRect(room.x + 0.07, room.y + 0.07, room.width - 0.14, room.height - 0.14);
          }
        }
        break;
      case 'walls':
        if (wallGeometryFor !== doc.walls) {
          cityGeometry = cityWallGeometry(doc.walls.filter((wall) => wall.type === 'city'));
          wallGeometryFor = doc.walls;
        }
        paintCityWalls(ctx, cityGeometry);
        for (const wall of doc.walls) {
          if (wall.type !== 'city') paintWall(ctx, wall);
        }
        break;
      case 'doors': {
        const walls = new Map(doc.walls.map((wall) => [wall.id, wall]));
        for (const door of doc.doors) {
          const wall = walls.get(door.wallId);
          if (wall) paintDoor(ctx, door, wall);
        }
        for (const window of doc.windows ?? []) {
          const wall = walls.get(window.wallId);
          if (wall) paintWindow(ctx, window, wall);
        }
        break;
      }
      case 'ground-props':
      case 'overhead':
      case 'props':
        for (const prop of orderedProps[layer]) {
          const flight = stairs.get(prop.id);
          if (flight) {
            if (flight.ids[0] === prop.id) paintStairFlight(ctx, flight);
            continue;
          }
          if (flames.has(prop.id)) paintPropBody(ctx, prop);
          else paintProp(ctx, prop);
        }
        break;
    }
  }

  function prepare(doc: LocationDocument): void {
    if (orderedPropsFor !== doc.props) {
      orderedProps = propsByLayer(doc.props);
      stairs = new Map(propLayers.flatMap((layer) => [...stairFlights(orderedProps[layer])]));
      orderedPropsFor = doc.props;
    }
    if (
      lightingDoc?.props !== doc.props ||
      lightingDoc.walls !== doc.walls ||
      lightingDoc.doors !== doc.doors ||
      lightingDoc.windows !== doc.windows ||
      lightingDoc.layers !== doc.layers ||
      lightingDoc.rooms !== doc.rooms ||
      lightingDoc.width !== doc.width ||
      lightingDoc.height !== doc.height
    ) {
      const blockers = lightBlockers(doc);
      const occluders = propLightOccluders(doc);
      lights = doc.props.flatMap((prop) => {
        const source = lightSource(prop);
        return source ? [{ source, samples: lightSamples(source, blockers, occluders) }] : [];
      });
      lightsById = new Map(lights.map(({ source }) => [source.id, source]));
      flames = visibleFlames(doc, orderedProps);
      lightingDoc = doc;
    }
  }

  function effects(ctx: Paint, doc: LocationDocument, grid: boolean, time?: number): void {
    prepare(doc);
    const settings = animationSettings(doc);
    if (!settings.enabled || !settings.lights) time = undefined;
    if (
      doc.shadows &&
      (shadowDoc?.walls !== doc.walls ||
        shadowDoc.doors !== doc.doors ||
        shadowDoc.windows !== doc.windows ||
        shadowDoc.timeOfDay !== doc.timeOfDay ||
        shadowDoc.width !== doc.width ||
        shadowDoc.height !== doc.height)
    ) {
      if (shadowDoc?.walls !== doc.walls) shadowRooms = floorRegions(doc.walls);
      if (shadowRooms.length) drawRoomShadows(shadowMask, doc, shadowRooms);
      shadowDoc = doc;
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, doc.width, doc.height);
    ctx.clip();
    paintLighting(
      ctx,
      doc,
      doc.shadows && shadowRooms.length ? shadowMask : undefined,
      lights,
      time,
    );
    for (const [id, flame] of flames) {
      const source = lightsById.get(id);
      const factor = source ? flickerFactor(source, time) : 1;
      paintFlame(ctx, { ...flame, radius: flame.radius * (1 + (factor - 1) * 0.6) });
    }
    if (grid) paintGrid(ctx, doc);
    ctx.restore();
  }

  function base(
    ctx: Paint,
    doc: LocationDocument,
    ghost?: Prop,
    time?: number,
    options?: WaterRenderOptions,
    transparentVoid = false,
  ): void {
    renderOptions = options;
    const settings = animationSettings(doc);
    if (!settings.enabled || !settings.water) time = undefined;
    prepare(doc);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, doc.width, doc.height);
    ctx.clip();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const layer of doc.layers) {
      paintLayer(ctx, doc, layer, time, transparentVoid);
      if (ghost && propLayer(ghost) === layer) {
        ctx.save();
        ctx.globalAlpha = 0.65;
        paintProp(ctx, ghost);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  return {
    base,
    effects,
    invalidateSprites(): void {
      lightingDoc = undefined;
    },
    hasLights(doc: LocationDocument): boolean {
      prepare(doc);
      return lights.length > 0;
    },
    animates(doc: LocationDocument, channel?: 'water' | 'lights'): boolean {
      const settings = animationSettings(doc);
      if (!settings.enabled) return false;
      if (
        channel !== 'lights' &&
        settings.water &&
        waterSettings(doc).flowSpeed > 0 &&
        (doc.terrain.includes('water') || doc.water?.some((tile) => tile > 0))
      )
        return true;
      if (channel === 'water' || !settings.lights) return false;
      prepare(doc);
      return lights.some(({ source }) => source.flicker.enabled && source.flicker.amplitude > 0);
    },
  };
}

export function segmentDistance(point: Point, start: Point, end: Point): number {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const fraction = Math.max(
    0,
    Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / (dx * dx + dy * dy)),
  );
  return Math.hypot(point.x - (start.x + dx * fraction), point.y - (start.y + dy * fraction));
}
