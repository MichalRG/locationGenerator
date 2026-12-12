import { placeForestProp } from './forest-ground';
import { integer, pick, Random } from './generation-layout';
import { LocationDocument, Point, PropKind, Season } from './location';

const hares = ['brown-hare', 'grey-hare', 'speckled-hare', 'striped-hare'] as const;
const winterHares = ['white-hare', 'grey-hare', 'piebald-hare'] as const;
const deer = ['red-doe', 'chestnut-doe', 'red-stag', 'woodland-stag', 'deer-fawn'] as const;
const boars = ['wild-boar', 'black-boar', 'bristled-boar', 'striped-piglet'] as const;
const wolves = ['grey-wolf', 'brown-wolf', 'black-wolf'] as const;
const beavers = ['brown-beaver', 'grey-beaver', 'red-beaver'] as const;

export function populateForestWildlife(
  doc: LocationDocument,
  random: Random,
  season: Season,
): void {
  const { width, height, rooms, water } = doc;
  const capacity = Math.min(8, 1 + Math.floor((width * height) / 365));
  const desired = integer(random, Math.max(0, capacity - 3), capacity);
  if (!desired) return;
  const cabinClearance = Math.min(width, height) >= 13 ? 3.25 : 0.8;
  const animals: Point[] = [];

  function place(kind: PropKind, point: Point, rotation: number): boolean {
    if (
      rooms.some(
        (room) =>
          Math.hypot(
            Math.max(room.x - point.x, 0, point.x - room.x - room.width),
            Math.max(room.y - point.y, 0, point.y - room.y - room.height),
          ) < cabinClearance,
      )
    )
      return false;
    if (animals.some((other) => Math.hypot(point.x - other.x, point.y - other.y) < 0.94))
      return false;
    if (!placeForestProp(doc, kind, point, rotation, 0.88 + 0.22 * random())) return false;
    animals.push(point);
    return true;
  }

  if (water?.some(Boolean) && random() < 0.41) {
    const bank: Point[] = [];
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const index = y * width + x;
        if (
          !water[index] &&
          (water[index - 1] || water[index + 1] || water[index - width] || water[index + width])
        )
          bank.push({ x: x + 0.5, y: y + 0.5 });
      }
    }
    for (let i = 0; i < Math.min(bank.length, 22); i++)
      if (place(pick(random, beavers), pick(random, bank), integer(random, 0, 359))) break;
  }

  for (let attempt = 0; attempt < desired * 44 && animals.length < desired; attempt++) {
    const point = { x: 0.6 + random() * (width - 1.2), y: 0.6 + random() * (height - 1.2) };
    if (animals.some((other) => Math.hypot(point.x - other.x, point.y - other.y) < 2.7)) continue;
    const roll = random();
    const family =
      roll < 0.42
        ? season === 'winter'
          ? winterHares
          : hares
        : roll < 0.76
          ? deer
          : roll < 0.94
            ? boars
            : wolves;
    const rotation = integer(random, 0, 359);
    if (!place(pick(random, family), point, rotation)) continue;
    if (animals.length >= desired || random() >= 0.28) continue;
    // A companion stays nearby with a different bearing and a little space between bodies.
    const phase = random() * Math.PI * 2;
    for (const turn of [phase, phase + Math.PI * 0.7, phase - Math.PI * 0.7]) {
      const gap = 1.25 + 0.95 * random();
      const neighbor = { x: point.x + Math.cos(turn) * gap, y: point.y + Math.sin(turn) * gap };
      if (place(pick(random, family), neighbor, (rotation + integer(random, 25, 106)) % 360)) break;
    }
  }
}
