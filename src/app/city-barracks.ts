import { roomPropPlacement } from './cottage-furnishings';
import { straightFenceSpan } from './fences';
import {
  addBuilding,
  addProp,
  addWall,
  fillLot,
  Lot,
  pick,
  Random,
  tryProp,
} from './generation-layout';
import { LocationDocument, Point } from './location';

function fenceTrainingYard(doc: LocationDocument, yard: Lot, rearY: number, outward: number): void {
  const left = yard.x + 0.24;
  const right = yard.x + yard.width - 0.24;
  const farY = rearY + outward * (yard.height - 0.28);
  const middle = yard.x + yard.width / 2;
  const gateWidth = 2.12;
  const gateStart = { x: middle - gateWidth / 2, y: farY };
  const gateEnd = { x: middle + gateWidth / 2, y: farY };
  const span = (kind: 'long-timber-rail-fence' | 'timber-gate', start: Point, end: Point) => {
    const { x, y, rotation, scale } = straightFenceSpan(kind, start, end);
    addProp(doc, kind, { x, y }, { rotation, scale });
  };
  const side = (start: Point, end: Point) => {
    const count = Math.ceil(Math.hypot(end.x - start.x, end.y - start.y) / 2.55);
    const at = (i: number) => ({
      x: start.x + ((end.x - start.x) * i) / count,
      y: start.y + ((end.y - start.y) * i) / count,
    });
    for (let i = 0; i < count; i++) span('long-timber-rail-fence', at(i), at(i + 1));
  };
  side({ x: left, y: rearY + outward * 0.16 }, { x: left, y: farY });
  side({ x: right, y: rearY + outward * 0.16 }, { x: right, y: farY });
  side({ x: left, y: farY }, gateStart);
  span('timber-gate', gateStart, gateEnd);
  side(gateEnd, { x: right, y: farY });
}

function furnishTrainingYard(
  doc: LocationDocument,
  yard: Lot,
  rearY: number,
  outward: number,
  random: Random,
  people: boolean,
): void {
  const { x, width, height } = yard;
  const at = (inset: number, depth: number) => ({ x: x + inset, y: rearY + outward * depth });
  const facing = outward > 0 ? 180 : 0;
  fillLot(doc, yard, 'dirt');
  fillLot(doc, { ...yard, x: x + Math.floor(width / 2) - 1, width: 2 }, 'stone-track');
  for (const inset of [width - 3.28, width - 1.28]) {
    const start = rearY + outward * 2;
    const end = rearY + outward * (height - 1);
    fillLot(
      doc,
      {
        x: x + Math.floor(inset),
        y: Math.min(start, end),
        width: 1,
        height: Math.abs(end - start),
      },
      'sand',
    );
  }
  fenceTrainingYard(doc, yard, rearY, outward);

  const place = roomPropPlacement(doc, yard);
  place(
    pick(random, ['straw-training-dummy', 'straw-cross-braced-dummy'] as const),
    at(1.34, height * 0.61),
  );
  place(
    pick(random, ['bullseye-training-dummy', 'bullseye-cross-braced-dummy'] as const),
    at(2.94, height * 0.54),
  );
  place(
    pick(random, [
      'padded-training-dummy',
      'armoured-training-dummy',
      'padded-cross-braced-dummy',
      'armoured-cross-braced-dummy',
    ] as const),
    at(4.21, height * 0.7),
  );
  place('triple-archery-target', at(width - 3.28, height - 1.15), {
    rotation: facing,
    scale: 0.92,
  });
  place(
    pick(random, [
      'straw-archery-target',
      'arrow-struck-archery-target',
      'torn-archery-target',
      'wooden-archery-target',
      'arrow-struck-wooden-target',
    ] as const),
    at(width - 1.28, height - 1.15),
    { rotation: facing, scale: 0.9 },
  );
  place('mixed-weapon-rack', at(1.1, 0.95), { rotation: outward > 0 ? 0 : 180, scale: 0.88 });
  place('bow-display-rack', at(width - 1.03, 0.93), {
    rotation: outward > 0 ? 0 : 180,
    scale: 0.86,
  });
  const gear = place('table', at(width - 2.74, 0.96), { scale: 0.85 });
  if (gear) {
    place('bow', at(width - 2.74, 0.78), { scale: 0.82 }, gear);
    place('quiver', at(width - 2.74, 1.14), { scale: 0.81 }, gear);
  }
  place('bench', at(2.54, height - 0.85), { scale: 0.91 });
  if (people) {
    const towardTargets = outward > 0 ? 0 : 180;
    place('green-spear-knight', at(2.05, height * 0.32), { rotation: towardTargets });
    place('elf-archer', at(width - 1.28, 2.82), { rotation: towardTargets });
  }
}

export function addTrainingBarracks(
  doc: LocationDocument,
  lot: Lot,
  front: 'north' | 'south',
  random: Random,
  people: boolean,
): void {
  const { x, y, width, height } = lot;
  const depth = 5;
  const yardDepth = height - depth;
  const facesNorth = front === 'north';
  const outward = facesNorth ? 1 : -1;
  const room = addBuilding(
    doc,
    { x, y: facesNorth ? y : y + yardDepth, width, height: depth },
    { front, material: 'stone', floor: 'flagstone', doubleDoor: true },
  );
  room.name = 'Barracks';
  const [northWall, , southWall] = doc.walls.slice(-4);
  const rear = facesNorth ? southWall : northWall;
  const frontWall = facesNorth ? northWall : southWall;
  const rearY = rear.start.y;
  const frontY = frontWall.start.y;
  const middleY = room.y + depth / 2;
  const armouryWidth = 4;
  const division = x + width - armouryWidth;
  const wall = addWall(
    doc,
    { x: division, y: room.y },
    { x: division, y: room.y + depth },
    {
      material: 'wood',
    },
  );
  doc.doors.push(
    { id: 'door-' + doc.doors.length, wallId: rear.id, position: 0.5, double: true },
    { id: 'door-' + (doc.doors.length + 1), wallId: wall.id, position: 0.5 },
  );
  const window = doc.windows!.at(-1)!;
  window.position = (width - 1.96) / width;
  doc.windows!.push({
    id: 'window-' + doc.windows!.length,
    wallId: frontWall.id,
    position: 2 / width,
  });
  room.width -= armouryWidth;
  const armoury = { x: division, y: room.y, width: armouryWidth, height: depth };
  doc.rooms.push({ ...armoury, id: 'room-' + doc.rooms.length, name: 'Barracks armoury' });
  const placeBunk = roomPropPlacement(doc, room);
  for (const [wallY, side] of [
    [frontY, outward],
    [rearY, -outward],
  ]) {
    for (const offset of [0.83, 1.98, 3.13])
      placeBunk(
        'bed',
        { x: x + offset, y: wallY + side * 0.97 },
        {
          rotation: side > 0 ? 0 : 180,
          scale: 0.94,
          blanketColor: '#716346',
        },
      );
    placeBunk('chest', { x: x + 4.22, y: wallY + side * 0.49 }, { scale: 0.91 });
  }
  const table = placeBunk('table', { x: x + 2.42, y: middleY }, { scale: 1.07 });
  if (table) {
    placeBunk('candle', { x: table.x + 0.46, y: middleY }, {}, table);
    placeBunk('plate', { x: table.x - 0.33, y: middleY }, {}, table);
    for (const dx of [-1.12, 1.12]) placeBunk('stool', { x: table.x + dx, y: middleY });
  }

  const placeArmoury = roomPropPlacement(doc, armoury);
  const rackY = rearY - outward * 0.88;
  placeArmoury(
    'sword-display-rack',
    { x: division + 0.95, y: rackY },
    { rotation: outward > 0 ? 180 : 0 },
  );
  placeArmoury(
    pick(random, ['shield-display-rack', 'polearm-display-rack', 'crossbow-display-rack'] as const),
    { x: division + 2.88, y: rackY },
    { rotation: outward > 0 ? 180 : 0 },
  );
  placeArmoury(
    'plate-armour-stand',
    { x: division + 2.98, y: frontY + outward * 0.8 },
    { rotation: outward > 0 ? 0 : 180 },
  );
  placeArmoury('crate', { x: division + 0.72, y: frontY + outward * 0.56 });
  const workbench = placeArmoury(
    'table',
    { x: division + 3.05, y: middleY },
    { rotation: 90, scale: 0.94 },
  );
  if (workbench) {
    placeArmoury(
      'sword',
      { x: workbench.x, y: middleY - 0.3 },
      { rotation: 90, scale: 0.76 },
      workbench,
    );
    placeArmoury('shield', { x: workbench.x, y: middleY + 0.37 }, { scale: 0.81 }, workbench);
  }

  const yard = { x, y: facesNorth ? rearY : y, width, height: yardDepth };
  furnishTrainingYard(doc, yard, rearY, outward, random, people);
}
