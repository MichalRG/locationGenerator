import { hitsFloor } from './floors';
import { Lot, seededRandom } from './generation-layout';
import { CaveLakeMode } from './generation-options';
import { Floor, FloorRegion, LocationDocument, Room, waterSamplesPerTile } from './location';

export function addCaveLake(
  doc: LocationDocument,
  cave: Lot,
  floor: Floor,
  mode: CaveLakeMode,
  owners?: Map<number, Room>,
): FloorRegion | undefined {
  if (mode === 'none' || Math.min(cave.width, cave.height) < 5) return;
  const random = seededRandom((doc.seed ?? '') + '/cave-lake');
  if (mode === 'random' && random() >= 0.45) return;
  const { x, y, width, height } = cave;
  // An inset shoreline leaves a dry circuit between every cavern opening.
  const radiusX = Math.min(width * 0.29, width / 2 - 1.55);
  const radiusY = Math.min(height * 0.29, height / 2 - 1.55);
  const phase = random() * Math.PI * 2;
  const outline = Array.from({ length: 20 }, (_, i) => {
    const angle = (i / 20) * Math.PI * 2;
    const bend = 0.9 + 0.09 * Math.sin(3 * angle + phase) + random() * 0.06;
    return {
      x: x + width / 2 + Math.cos(angle) * radiusX * bend,
      y: y + height / 2 + Math.sin(angle) * radiusY * bend,
    };
  });
  const lake: FloorRegion = { outline, holes: [] };
  const water = (doc.water ??= new Array<number>(doc.width * doc.height).fill(0));
  const samples = waterSamplesPerTile;
  const full = (1 << (samples ** 2)) - 1;
  for (let row = y; row < y + height; row++) {
    for (let col = x; col < x + width; col++) {
      let mask = 0;
      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          if (hitsFloor(lake, { x: col + (sx + 0.5) / samples, y: row + (sy + 0.5) / samples }))
            mask |= 1 << (sy * samples + sx);
        }
      }
      if (!mask) continue;
      const i = row * doc.width + col;
      water[i] = mask;
      doc.terrain[i] = mask === full ? 'water' : 'cavern';
      if (hitsFloor(lake, { x: col + 0.5, y: row + 0.5 })) owners?.delete(i);
    }
  }
  floor.holes.push(outline);
  return lake;
}
