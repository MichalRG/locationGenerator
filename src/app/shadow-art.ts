import { traceFloor } from './floor-art';
import { wallInteriorSide } from './floors';
import { lightOpenings, lightOutline, LightSource, lightBlockers } from './lighting';
import { clipLight } from './lighting-art';
import { FloorRegion, LocationDocument, Point, wallPoint, wallThickness } from './location';

type ExteriorLight = Pick<LightSource, 'center' | 'radius' | 'strength'>;

export function exteriorLights(doc: LocationDocument, rooms: FloorRegion[]): ExteriorLight[] {
  const sources: ExteriorLight[] = [];
  const walls = new Map(doc.walls.map((wall) => [wall.id, wall]));
  const night = doc.timeOfDay === 'night';
  for (const opening of lightOpenings(doc)) {
    const wall = walls.get(opening.wallId);
    if (!wall) continue;
    // An opening between enclosed rooms passes existing light but is not a source of daylight.
    if (wallInteriorSide(rooms, wall, opening.position) === undefined) continue;
    sources.push({
      center: wallPoint(wall, opening.position),
      radius: (opening.kind === 'window' ? 3.5 : 4.65) * (night ? 0.72 : 1),
      strength: night ? 0.36 : 0.91,
    });
  }
  return sources;
}

function revealLight(
  ctx: CanvasRenderingContext2D,
  { source, outline }: { source: ExteriorLight; outline: Point[] },
  amount: number,
): void {
  const {
    center: { x, y },
    radius,
  } = source;
  ctx.save();
  clipLight(ctx, outline);
  const reveal = ctx.createRadialGradient(x, y, 0, x, y, radius);
  reveal.addColorStop(0, `rgba(0,0,0,${amount})`);
  reveal.addColorStop(0.35, `rgba(0,0,0,${amount * 0.84})`);
  reveal.addColorStop(0.72, `rgba(0,0,0,${amount * 0.36})`);
  reveal.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = reveal;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.restore();
}

export function drawRoomShadows(
  canvas: HTMLCanvasElement,
  doc: LocationDocument,
  rooms: FloorRegion[],
): void {
  const density = 32;
  canvas.width = doc.width * density;
  canvas.height = doc.height * density;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(density, density);
  ctx.fillStyle = doc.timeOfDay === 'night' ? '#0006' : '#0009';
  for (const room of rooms) {
    traceFloor(ctx, room);
    ctx.fill('evenodd');
  }
  ctx.globalCompositeOperation = 'destination-out';
  ctx.lineCap = 'round';
  for (const wall of doc.walls) {
    ctx.beginPath();
    ctx.moveTo(wall.start.x, wall.start.y);
    ctx.lineTo(wall.end.x, wall.end.y);
    ctx.lineWidth = wallThickness(wall);
    ctx.stroke();
  }
  const blockers = lightBlockers(doc);
  for (const source of exteriorLights(doc, rooms))
    revealLight(ctx, { source, outline: lightOutline(source, blockers) }, source.strength);
}
