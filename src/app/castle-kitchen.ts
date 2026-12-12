import { roomPropPlacement } from './cottage-furnishings';
import { Lot, pick, Random, seededRandom } from './generation-layout';
import { flourKinds } from './imported-prop-catalog';
import {
  furnitureSizes,
  LocationDocument,
  Point,
  Prop,
  PropKind,
  propScaleAxes,
  rectangularPropSize,
} from './location';

type KitchenPlacement = ReturnType<typeof roomPropPlacement>;
type TableSetting = readonly [kind: PropKind, across: number, along: number, scale: number];

const bakehouseSettings: readonly TableSetting[] = [
  ['rustic-roll-basket', -0.07, -0.24, 0.92],
  ['golden-roll-basket', 0.18, -0.24, 0.92],
  ['beer-bottle-set', -0.35, -0.12, 0.82],
  ['beer-mug-tray', -0.32, 0.25, 0.75],
  ['cheese-wheel', -0.08, 0.33, 0.8],
  ['cheese-wheel', 0.05, 0.33, 0.75],
  ['wooden-beer-mug', 0.22, 0.28, 0.9],
  ['plate', 0.38, -0.32, 0.8],
  ['plate', 0.38, -0.11, 0.8],
  ['plate', 0.38, 0.1, 0.8],
  ['plate', 0.38, 0.31, 0.8],
];

function joinedPrepTables(doc: LocationDocument, bounds: Lot, place: KitchenPlacement): Prop[] {
  const { x, y, width, height } = bounds;
  const scale = Math.min(width, height) >= 3.5 ? 0.94 : 0.77;
  const length = furnitureSizes.table.width * scale;
  const start = doc.props.length;
  const orientations = width >= height ? [0, 90] : [90, 0];
  const count = Math.min(3, Math.max(1, Math.floor((Math.max(width, height) - 0.8) / length)));
  for (let size = count; size >= 1; size--) {
    for (const rotation of orientations) {
      const across = rotation === 0;
      for (const fraction of [0.52, 0.36, 0.68]) {
        const middle = across
          ? { x: x + width / 2, y: y + height * fraction }
          : { x: x + width * fraction, y: y + height / 2 };
        const tables: Prop[] = [];
        for (let i = 0; i < size; i++) {
          const offset = (i - (size - 1) / 2) * length;
          const point = across
            ? { x: middle.x + offset, y: middle.y }
            : { x: middle.x, y: middle.y + offset };
          const table = place('table', point, { rotation, scale });
          if (!table) break;
          tables.push(table);
        }
        if (tables.length === size) return tables;
        doc.props.length = start;
      }
    }
  }
  const table = place('table', { x: x + width / 2, y: y + height / 2 }, { scale: 0.56 });
  return table ? [table] : [];
}

function stockWalls(
  place: KitchenPlacement,
  bounds: Lot,
  stock: readonly PropKind[],
  uprightRotation: number,
): void {
  const { x, y, width, height } = bounds;
  const spots: Point[] = [];
  for (const side of [0.59, height - 0.59]) {
    for (let along = 0.62; along <= width - 0.5; along += 0.88)
      spots.push({ x: x + along, y: y + side });
  }
  for (const side of [0.61, width - 0.61]) {
    for (let along = 1.33; along <= height - 1.1; along += 0.88)
      spots.push({ x: x + side, y: y + along });
  }
  for (const [i, kind] of stock.entries()) {
    const scale = i % 3 === 0 ? 0.97 : i % 3 === 1 ? 0.86 : 0.74;
    const rotation = flourKinds.some((flour) => flour === kind) ? uprightRotation : 0;
    const spot = spots.findIndex((point) => place(kind, point, { scale, rotation }));
    if (spot >= 0) spots.splice(spot, 1);
  }
}

function addOvenBank(doc: LocationDocument, room: Lot, place: KitchenPlacement): boolean {
  const { x, y, width, height } = room;
  const walls = [
    { length: width, rotation: 0, at: (offset: number) => ({ x: x + offset, y: y + 0.18 }) },
    {
      length: height,
      rotation: 90,
      at: (offset: number) => ({ x: x + width - 0.18, y: y + offset }),
    },
    { length: height, rotation: 270, at: (offset: number) => ({ x: x + 0.18, y: y + offset }) },
    {
      length: width,
      rotation: 180,
      at: (offset: number) => ({ x: x + offset, y: y + height - 0.18 }),
    },
  ];
  const start = doc.props.length;
  for (const scale of [0.96, 0.83]) {
    const spacing = rectangularPropSize('bread-oven')!.width * scale + 0.14;
    for (const wall of walls) {
      if (wall.length < spacing * 3 + 0.32) continue;
      for (const center of [0.5, 0.44, 0.56]) {
        const placed = [-1, 0, 1].every((index) => {
          const point = wall.at(wall.length * center + index * spacing);
          const axis = wall.rotation % 180 === 0 ? 'x' : 'y';
          return place(
            'bread-oven',
            point,
            { scale },
            undefined,
            (oven) => oven.rotation === wall.rotation && Math.abs(oven[axis] - point[axis]) < 0.15,
          );
        });
        if (placed) return true;
        doc.props.length = start;
      }
    }
  }
  return false;
}

function dressTable(place: KitchenPlacement, table: Prop, settings: readonly TableSetting[]): void {
  const size = rectangularPropSize(table.kind)!;
  const axes = propScaleAxes(table);
  const angle = (table.rotation * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  for (const [kind, across, along, scale] of settings) {
    const dx = across * size.width * axes.x;
    const dy = along * size.height * axes.y;
    place(
      kind,
      { x: table.x + dx * cos - dy * sin, y: table.y + dx * sin + dy * cos },
      { rotation: table.rotation, scale, layer: 'overhead' },
      table,
    );
  }
}

export function furnishCastleKitchen(
  doc: LocationDocument,
  room: Lot,
  bounds: Lot,
  random: Random,
  uprightRotation: number,
): void {
  const { x, y, width, height } = room;
  const place = roomPropPlacement(doc, room, bounds);
  const depth = Math.min(bounds.width, bounds.height);
  const spacious = depth >= 3 && bounds.width * bounds.height >= 18;
  const bakehouse =
    spacious &&
    seededRandom(doc.seed + '/castle-kitchen')() >= 0.5 &&
    addOvenBank(doc, room, place);
  const ovenScale = spacious ? 0.89 : 0.66;
  const ovenSpots = [
    { x: x + width * 0.27, y: y + height - 0.2 },
    { x: x + width * 0.73, y: y + height - 0.2 },
    { x: x + width * 0.28, y: y + 0.2 },
    { x: x + width * 0.73, y: y + 0.2 },
    { x: x + 0.19, y: y + height * 0.34 },
    { x: x + width - 0.19, y: y + height * 0.67 },
  ];
  if (!bakehouse) {
    const oven = ovenSpots.some((point) => place('bread-oven', point, { scale: ovenScale }));
    if (spacious)
      ovenSpots.some((point) => place('stone-oven', point, { scale: ovenScale * 0.94 }));
    if (!oven) {
      const placeCompact = roomPropPlacement(doc, room);
      [0.59, 0.48].some((scale) =>
        ovenSpots.some((point) => placeCompact('bread-oven', point, { scale })),
      );
    }
  }

  let mainTable: Prop | undefined;
  if (bakehouse) {
    const across = bounds.width >= bounds.height * 0.82;
    const scaleX = Math.min(2.35, Math.max(bounds.width, bounds.height) * 0.32);
    for (const position of [0.57, 0.65, 0.47]) {
      const point = {
        x: bounds.x + bounds.width * (across ? 0.5 : position),
        y: bounds.y + bounds.height * (across ? position : 0.5),
      };
      mainTable = place('table', point, {
        rotation: across ? 0 : 90,
        scaleX,
        scaleY: Math.min(1.7, depth * 0.37),
      });
      if (mainTable) break;
    }
  }
  if (mainTable) dressTable(place, mainTable, bakehouseSettings);
  else {
    const tables = joinedPrepTables(doc, bounds, place);
    mainTable = tables[Math.floor(tables.length / 2)];
    for (const [i, table] of tables.entries()) {
      const scale = table.scale ?? 1;
      const main =
        i === 0
          ? pick(random, ['bread-roll-board', 'sliced-boule-board', 'bread-roll-tray'] as const)
          : i === 1
            ? 'cooking-pot'
            : 'basket-fruit';
      dressTable(place, table, [
        [main, -0.25, -0.15, scale * 0.76],
        [i % 2 ? 'cheese-wheel' : 'plate', 0.28, -0.14, scale * 0.85],
        [i % 2 ? 'cutlery' : 'wine-bottle', 0.22, 0.24, scale * 0.72],
        [i === 0 ? 'cheese-wheel' : 'bread-loaf', -0.25, 0.24, scale * 0.7],
      ]);
    }
  }

  if (spacious) {
    const at = (across: number, along: number) => ({
      x: bounds.x + bounds.width * across,
      y: bounds.y + bounds.height * along,
    });
    if (bakehouse) {
      const scale = 0.93;
      const inset = (rectangularPropSize('fireplace-with-tools')!.height * scale) / 2 + 0.23;
      const hearthSpots = [
        [{ x: bounds.x + bounds.width - inset, y: at(0.5, 0.78).y }, 90],
        [{ x: bounds.x + inset, y: at(0.5, 0.81).y }, 270],
        [{ x: at(0.26, 0.5).x, y: bounds.y + bounds.height - inset }, 180],
      ] as const;
      hearthSpots.some(([point, rotation]) =>
        place('fireplace-with-tools', point, { rotation, scale }),
      );
    }
    for (const point of [at(0.18, 0.82), at(0.82, 0.81), at(0.82, 0.24), at(0.17, 0.22)]) {
      const table = place('round-table', point, { scale: 0.99 });
      if (!table) continue;
      dressTable(place, table, [
        ['beer-bottle-set', -0.14, -0.14, 0.67],
        ['parchment', -0.2, 0.16, 0.65],
        ['plate', 0.2, 0.14, 0.9],
        ['cutlery', 0.22, -0.17, 0.73],
      ]);
      break;
    }
    if (mainTable) {
      const across = mainTable.rotation % 180 === 0;
      const gap = (furnitureSizes.table.height * propScaleAxes(mainTable).y) / 2 + 0.48;
      const center = mainTable;
      for (const side of [-1, 1]) {
        [0, -0.75, 0.75].some((offset) =>
          place(
            'vertical-pavement-grate',
            {
              x: center.x + (across ? offset : gap * side),
              y: center.y + (across ? gap * side : offset),
            },
            { rotation: across ? 0 : 90, scale: 1.17 },
          ),
        );
      }
    }
  }

  const stock: PropKind[] = [
    'flour-sack-stack',
    'basket-fruit',
    'open-flour-sack',
    'water-bucket',
    'basket-vegetables',
    'wooden-flour-tub',
  ];
  if (spacious) {
    stock.splice(1, 0, 'tapped-ale-barrel', 'hanging-herbs', 'bread-roll-crate');
    stock.push('tied-flour-sack', 'jug');
  }
  stockWalls(place, bounds, stock, uprightRotation);
}
