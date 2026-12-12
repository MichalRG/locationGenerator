import {
  fullWaterTile,
  LocationDocument,
  Point,
  Terrain,
  TerrainPaint,
  waterSamplesPerTile,
} from './location';

const samples = waterSamplesPerTile;

export function terrainStrokeMasks(
  { width, height }: Pick<LocationDocument, 'width' | 'height'>,
  start: Point,
  end: Point,
  radius: number,
): Map<number, number> {
  const masks = new Map<number, number>();
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const radiusSquared = radius * radius;
  const minX = Math.max(0, Math.floor((Math.min(start.x, end.x) - radius) * samples));
  const maxX = Math.min(width * samples, Math.ceil((Math.max(start.x, end.x) + radius) * samples));
  const minY = Math.max(0, Math.floor((Math.min(start.y, end.y) - radius) * samples));
  const maxY = Math.min(height * samples, Math.ceil((Math.max(start.y, end.y) + radius) * samples));
  for (let y = minY; y < maxY; y++) {
    for (let x = minX; x < maxX; x++) {
      const rx = (x + 0.5) / samples - start.x;
      const ry = (y + 0.5) / samples - start.y;
      const projection = lengthSquared
        ? Math.max(0, Math.min(1, (rx * dx + ry * dy) / lengthSquared))
        : 0;
      if ((rx - dx * projection) ** 2 + (ry - dy * projection) ** 2 > radiusSquared) continue;
      const index = Math.floor(y / samples) * width + Math.floor(x / samples);
      const bit = 1 << ((y % samples) * samples + (x % samples));
      masks.set(index, (masks.get(index) ?? 0) | bit);
    }
  }
  return masks;
}

export function paintFreehandTerrain(
  doc: LocationDocument,
  start: Point,
  end: Point,
  radius: number,
  material: Exclude<Terrain, 'water'>,
  moss: boolean,
): LocationDocument {
  let { terrain, terrainMoss, terrainPaint, water } = doc;
  let changed = false;
  for (const [index, mask] of terrainStrokeMasks(doc, start, end, radius)) {
    const fullWater = terrain[index] === 'water';
    const wet = fullWater ? fullWaterTile : (water?.[index] ?? 0);
    const remainingWater = wet & ~mask;
    const baseMatches = terrain[index] === material && Boolean(terrainMoss?.[index]) === moss;
    const patches = terrainPaint?.[index] ?? [];
    let matching = baseMatches ? fullWaterTile : 0;
    for (const [kind, bits, hasMoss] of patches) {
      matching &= ~bits;
      if (kind === material && Boolean(hasMoss) === moss) matching |= bits;
    }
    if (wet === remainingWater && (matching & mask) === mask) continue;
    changed = true;
    if (wet !== remainingWater) {
      if (water === doc.water)
        water = doc.water?.slice() ?? new Array<number>(terrain.length).fill(0);
      water![index] = remainingWater;
    }
    if (fullWater || mask === fullWaterTile) {
      if (terrain === doc.terrain) terrain = doc.terrain.slice();
      terrain[index] = material;
      if (Boolean(terrainMoss?.[index]) !== moss) {
        if (terrainMoss === doc.terrainMoss)
          terrainMoss = doc.terrainMoss?.slice() ?? new Array<boolean>(terrain.length).fill(false);
        terrainMoss![index] = moss;
      }
      if (patches.length) {
        if (terrainPaint === doc.terrainPaint) terrainPaint = { ...doc.terrainPaint };
        delete terrainPaint![index];
      }
      continue;
    }

    let painted = mask;
    const remaining: TerrainPaint[] = [];
    for (const [kind, bits, hasMoss] of patches) {
      if (kind === material && Boolean(hasMoss) === moss) painted |= bits;
      else if (bits & ~mask)
        remaining.push(hasMoss ? [kind, bits & ~mask, true] : [kind, bits & ~mask]);
    }
    if (!baseMatches) remaining.push(moss ? [material, painted, true] : [material, painted]);
    if (terrainPaint === doc.terrainPaint) terrainPaint = { ...doc.terrainPaint };
    if (remaining.length) terrainPaint![index] = remaining;
    else delete terrainPaint![index];
  }
  return changed ? { ...doc, terrain, terrainMoss, terrainPaint, water } : doc;
}
