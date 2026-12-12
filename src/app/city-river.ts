import type { CityPortPlan } from './city-port';
import type { CitySideRoad } from './city-street-lighting';
import { hitsFloor } from './floors';
import { addWall, Crossroads, fillLot, Lot, seededRandom } from './generation-layout';
import { LocationDocument, Point } from './location';
import { propFootprint } from './placement';
import { paintWaterStroke } from './water-art';

interface Banks {
  first: number;
  last: number;
}

export function planCityRiver(doc: LocationDocument, port?: CityPortPlan) {
  const random = seededRandom((doc.seed ?? '') + '/city-river');
  const east = port?.east ?? random() < 0.5;
  const land = port?.citySize ?? doc;
  const minSide = Math.min(land.width, land.height);
  const lowSide =
    minSide <= 9 || (port?.fishingLanding ? port.fishingLanding.side < 0 : random() < 0.5);
  const crossSize = east ? doc.height : doc.width;
  const length = port ? port.shore + 1 : east ? doc.width : doc.height;
  const width = minSide <= 10 ? 1 : Math.min(5, Math.max(2, Math.round(crossSize * 0.071)));
  const plazaGap = minSide >= 30 ? 6 : minSide >= 20 ? 5 : minSide >= 16 ? 4 : 2;
  const middle = (east ? land.width : land.height) / 2;
  const beach = port?.wharfDepth ? (lowSide ? port.quayStart : crossSize - port.quayEnd) : 0;
  const mouthWidth = beach ? Math.max(1, Math.min(width + 1, beach - 1)) : width;
  const outerBank = crossSize >= 30 ? 2.7 : 1;
  const mouthCenter = beach
    ? Math.min(beach - mouthWidth / 2, Math.max(beach / 2, mouthWidth / 2 + outerBank))
    : width / 2 + 1;
  const bendStart = port ? Math.max(0, port.cityEdge - Math.max(12, port.cityEdge * 0.54)) : length;
  const bendEnd = port ? Math.max(bendStart + 1, port.cityEdge - 4) : length + 1;
  const phase = random() * Math.PI * 2;
  const bias = crossSize * (0.29 + 0.032 * random());
  const amplitude = Math.min(2.6, crossSize * 0.047);
  const point = (along: number, across: number): Point =>
    east ? { x: along, y: across } : { x: across, y: along };
  const strip = (along: number, across: number, run: number, breadth: number): Lot => ({
    ...point(along, across),
    width: east ? run : breadth,
    height: east ? breadth : run,
  });
  const sections: Banks[] = [];
  for (let along = 0; along < length; along++) {
    const bend = Math.max(0, Math.min(1, (along - bendStart) / (bendEnd - bendStart)));
    const mix = bend * bend * (3 - 2 * bend);
    const breadth = Math.round(width + (mouthWidth - width) * mix);
    const awayFromPlaza = Math.max(0, Math.min(1, (Math.abs(along + 0.5 - middle) - plazaGap) / 6));
    const farBankLimit = Math.max(
      width + 1,
      Math.floor(crossSize / 2) - (plazaGap + (1 - plazaGap) * awayFromPlaza),
    );
    const inlandCenter = Math.max(
      width / 2 + 1,
      Math.min(
        farBankLimit - width / 2,
        bias + amplitude * Math.sin(phase + along * 0.21) + 0.35 * Math.sin(along * 0.43),
      ),
    );
    const center = inlandCenter + (mouthCenter - inlandCenter) * mix;
    let first = Math.max(0, Math.round(center - breadth / 2));
    if (!lowSide) first = crossSize - first - breadth;
    const previous = sections.at(-1);
    // Consecutive slices must share a water tile even where the mouth narrows.
    if (previous)
      first = Math.max(previous.first - breadth + 1, Math.min(previous.last - 1, first));
    sections.push({ first, last: first + breadth });
  }
  const reserved: Lot[] = [];
  for (let start = 0, end = 1; end <= length; end++) {
    const { first, last } = sections[start];
    if (sections[end]?.first === first && sections[end].last === last) continue;
    reserved.push(strip(start, first - 0.45, end - start, last - first + 0.9));
    start = end;
  }
  return { east, sections, reserved, point, strip };
}

export type CityRiverPlan = ReturnType<typeof planCityRiver>;

export function riverAt(river: CityRiverPlan, point: Point, margin = 0): boolean {
  const along = river.east ? point.x : point.y;
  const across = river.east ? point.y : point.x;
  const banks = river.sections[Math.floor(along)];
  return !!banks && across >= banks.first - margin && across < banks.last + margin;
}

export function fillCityRiver(doc: LocationDocument, river: CityRiverPlan): void {
  const length = river.east ? doc.width : doc.height;
  for (let along = 0; along < Math.min(length, river.sections.length); along++) {
    const { first, last } = river.sections[along];
    fillLot(doc, river.strip(along, first, 1, last - first), 'water');
  }
}

export function paintCityRiver(doc: LocationDocument, river: CityRiverPlan): void {
  fillCityRiver(doc, river);
  const center = ({ first, last }: Banks) => (first + last) / 2;
  for (const [along, banks] of river.sections.entries()) {
    const previous = river.sections[Math.max(0, along - 1)];
    doc.water =
      paintWaterStroke(
        doc,
        river.point(along, center(previous)),
        river.point(along + 1, center(banks)),
        (banks.last - banks.first) / 2 + 0.2,
      ) ?? doc.water;
  }
}

export function addCityRiverBridges(
  doc: LocationDocument,
  river: CityRiverPlan,
  layout: Crossroads,
  sideRoads: readonly CitySideRoad[],
): Lot[] {
  const { east, point, strip, sections } = river;
  const mainCrossing = east ? layout.x : layout.y;
  const crossings = new Map<number, number>([[mainCrossing, layout.street]]);
  for (const road of sideRoads) {
    if (road.axis === (east ? 'x' : 'y')) continue;
    const along = east ? road.x : road.y;
    if (Math.abs(along - mainCrossing) < 3) continue;
    crossings.set(along, 1);
  }
  const bridges: Lot[] = [];
  for (const [along, street] of crossings) {
    const banks = sections.slice(along, along + street);
    if (!banks.length) continue;
    const first = Math.min(...banks.map((bank) => bank.first)) - 0.58;
    const last = Math.max(...banks.map((bank) => bank.last)) + 0.58;
    const crossSize = east ? doc.height : doc.width;
    if (first < 0 || last > crossSize) continue;
    const start = along + 0.02;
    const end = along + street - 0.02;
    (doc.floors ??= []).push({
      id: 'floor-city-river-bridge-' + along,
      material: 'stone',
      outline: [point(start, first), point(end, first), point(end, last), point(start, last)],
      holes: [],
    });
    for (const edge of [start, end])
      addWall(doc, point(edge, first), point(edge, last), { material: 'stone', thickness: 0.17 });
    bridges.push(strip(start, first, end - start, last - first));
  }
  return bridges;
}

export function keepCityRiverClear(doc: LocationDocument, river: CityRiverPlan): void {
  doc.props = doc.props.filter((prop) => {
    if (
      [
        'rowboat',
        'sailboat',
        'cargo-barge',
        'dock-crane',
        'wooden-boat-frame',
        'dock-piling',
        'river-wall-grate',
      ].includes(prop.kind)
    )
      return true;
    const footprint = propFootprint(prop).map(({ x, y }) => ({ x: prop.x + x, y: prop.y + y }));
    return [prop, ...footprint].every(
      (point) => !riverAt(river, point) || doc.floors?.some((floor) => hitsFloor(floor, point)),
    );
  });
}
