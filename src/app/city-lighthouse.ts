import type { CityPortPlan } from './city-port';
import { roomPropPlacement } from './cottage-furnishings';
import { addWall, seededRandom, tryProp } from './generation-layout';
import { lightSettings } from './lighting';
import { LocationDocument } from './location';
import { canPlaceProp } from './placement';

const wallCount = 12;
const wallThickness = 0.25;
const apronWidth = 0.23;
const halfFacet = Math.PI / wallCount;
const vertices = Array.from({ length: wallCount }, (_, index) => {
  const angle = (2 * index - 1) * halfFacet;
  return { x: Math.cos(angle), y: Math.sin(angle) };
});

export function addPortLighthouse(
  doc: LocationDocument,
  plan: CityPortPlan,
  beaconEnabled: boolean,
): void {
  const { shore, quayStart, quayEnd, coastLength, point, fishingLanding } = plan;
  const leftFirst = seededRandom((doc.seed ?? '') + '/lighthouse')() < 0.5;
  // Give the landing and its camp the other half of the shoreline.
  const sides = fishingLanding ? [fishingLanding.side > 0] : [leftFirst, !leftFirst];
  for (const left of sides) {
    const edge = left ? quayStart : quayEnd;
    const beachWidth = left ? quayStart : coastLength - quayEnd;
    const towardQuay = left ? 1 : -1;
    for (const radius of [1.95, 1.65, 1.37, 1.28]) {
      const clearance = radius + apronWidth + 0.08;
      const shape = vertices.map(({ x, y }) => ({ x: clearance * x, y: clearance * y }));
      for (const across of [shore - 1.15, shore - 0.55]) {
        for (
          let distance = Math.max(0.42, radius - 0.86);
          distance + clearance <= beachWidth;
          distance += 0.28
        ) {
          const along = edge - towardQuay * distance;
          const site = {
            ...point(along, across),
            id: 'lighthouse-site',
            kind: 'lighthouse' as const,
            rotation: 0,
          };
          if (!canPlaceProp(doc, site, shape)) continue;
          buildTower(along, across, radius, towardQuay, edge);
          return;
        }
      }
    }
  }

  function buildTower(
    along: number,
    across: number,
    radius: number,
    towardQuay: number,
    quayEdge: number,
  ) {
    const ring = (size: number) =>
      vertices.map(({ x, y }) => point(along + towardQuay * size * x, across + size * y));
    const outline = ring(radius);
    const walls = outline.map((start, index) =>
      addWall(doc, start, outline[(index + 1) % wallCount], {
        material: 'stone',
        thickness: wallThickness,
      }),
    );
    doc.doors.push({ id: 'door-' + doc.doors.length, wallId: walls[0].id, position: 0.5 });
    const windows = (doc.windows ??= []);
    for (const index of [3, 9])
      windows.push({ id: 'window-' + windows.length, wallId: walls[index].id, position: 0.5 });

    const x = Math.floor(Math.min(...outline.map((vertex) => vertex.x)));
    const y = Math.floor(Math.min(...outline.map((vertex) => vertex.y)));
    const width = Math.ceil(Math.max(...outline.map((vertex) => vertex.x))) - x;
    const height = Math.ceil(Math.max(...outline.map((vertex) => vertex.y))) - y;
    const room = {
      id: 'room-' + doc.rooms.length,
      name: 'Lighthouse',
      x,
      y,
      width,
      height,
      outline,
    };
    doc.rooms.push(room);
    const floors = (doc.floors ??= []);
    const doorstep = along + towardQuay * (radius * Math.cos(halfFacet) - 0.06);
    if ((quayEdge - doorstep) * towardQuay > 0.28)
      floors.push({
        id: 'floor-lighthouse-path',
        material: 'stone',
        outline: [
          point(quayEdge, across - 0.41),
          point(doorstep, across - 0.41),
          point(doorstep, across + 0.41),
          point(quayEdge, across + 0.41),
        ],
        holes: [],
      });
    floors.push(
      {
        id: 'floor-lighthouse-apron',
        material: 'stone',
        outline: ring(radius + apronWidth),
        holes: [],
      },
      { id: 'floor-' + room.id, material: 'flagstone', outline, holes: [] },
    );

    const rotation = plan.east ? 90 : 180;
    const place = roomPropPlacement(doc, room);
    place('stone-stairs', point(along - towardQuay * radius * 0.39, across), {
      rotation,
      scale: Math.min(1, radius * 0.5),
    });
    const desk = point(along + towardQuay * radius * 0.26, across - radius * 0.43);
    const table = place('round-table', desk, { scale: radius >= 1.65 ? 0.74 : 0.61 });
    if (table) {
      place(
        'book',
        point(along + towardQuay * (radius * 0.26 - 0.13), across - radius * 0.43),
        { scale: 0.66 },
        table,
      );
      if (beaconEnabled)
        place(
          'candle',
          point(along + towardQuay * (radius * 0.26 + 0.19), across - radius * 0.43),
          { scale: 0.65 },
          table,
        );
      place('stool', point(along + towardQuay * radius * 0.63, across - radius * 0.42), {
        scale: 0.75,
      });
    }
    tryProp(
      doc,
      'lighthouse-beacon',
      point(along + towardQuay * radius * 0.26, across + radius * 0.42),
      {
        rotation,
        scale: Math.min(1.1, radius * 0.57),
        light: { ...lightSettings({ kind: 'lighthouse-beacon' }), enabled: beaconEnabled },
      },
    );
  }
}
