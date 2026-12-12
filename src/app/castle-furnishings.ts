import { furnishCastleArmoury } from './castle-armoury';
import { furnishCastleChamber } from './castle-chambers';
import { furnishCastleKitchen } from './castle-kitchen';
import { furnishServantsQuarters } from './castle-servants';
import { furnishGreatHall, placeCastleRug } from './city-castle';
import { furnishCityDining } from './city-furnishings';
import { roomPropPlacement } from './cottage-furnishings';
import { fillLot, Lot, lotCenter, pick, Random } from './generation-layout';
import {
  bathKinds,
  bookshelfSpriteKinds,
  InteriorRugKind,
  isHideRug,
  vaseKinds,
} from './interior-sprites';
import {
  furnitureSizes,
  LocationDocument,
  maxPropScale,
  Point,
  PropKind,
  rectangularPropSize,
  Room,
} from './location';
import { stockStorageRoom, StorageTheme } from './storage-furnishings';

type RoomPlacement = ReturnType<typeof roomPropPlacement>;
const libraryRugs = ['tree-of-life-rug', 'compass-rug', 'garden-medallion-rug'] as const;

function furnishDesk(
  place: RoomPlacement,
  kind: 'reading-desk' | 'cartography-desk',
  point: Point,
  scale: number,
  rotation = 0,
) {
  const desk = place(kind, point, { scale, rotation });
  if (!desk) return;
  const side = rotation === 180 ? -1 : 1;
  place('stool', { x: desk.x, y: desk.y + side * (0.66 * scale + 0.19) }, { scale });
  place(
    'candle',
    { x: desk.x - side * 0.24 * scale, y: desk.y - side * 0.19 * scale },
    {
      scale: 0.64,
    },
    desk,
  );
  return desk;
}

function readingTable(place: RoomPlacement, center: Point, scale: number, across = false) {
  const table = place('round-table', center, { scale });
  if (!table) return;
  place('book', { x: table.x - 0.26 * scale, y: table.y + 0.08 }, { scale: 0.73 }, table);
  place('scroll', { x: table.x + 0.28 * scale, y: table.y - 0.12 }, { scale: 0.7 }, table);
  const space = (furnitureSizes['round-table'].width * scale) / 2 + 0.34;
  for (const [direction, facing] of [
    [-1, 0],
    [1, 180],
  ] as const) {
    const side = { x: table.x + direction * space, y: table.y };
    const end = { x: table.x, y: table.y + direction * space };
    const sideRotation = (facing + 270) % 360;
    if (across)
      place('chair', side, { scale: 0.78, rotation: sideRotation }) ??
        place('chair', end, { scale: 0.78, rotation: facing });
    else
      place('chair', end, { scale: 0.78, rotation: facing }) ??
        place('chair', side, { scale: 0.78, rotation: sideRotation });
  }
  return table;
}

function furnishStudy(
  doc: LocationDocument,
  bounds: Lot,
  place: RoomPlacement,
  random: Random,
  library: boolean,
  uprightRotation: number,
): void {
  const { x, y, width, height } = bounds;
  const depth = Math.min(width, height);
  const scale = depth < 3.25 ? 0.68 : depth < 4.7 ? 0.78 : 0.92;
  const edges = [
    {
      horizontal: true,
      length: width,
      inward: { x: 0, y: 1 },
      at: (span: number, inset: number) => ({ x: x + span, y: y + inset }),
    },
    {
      horizontal: false,
      length: height,
      inward: { x: -1, y: 0 },
      at: (span: number, inset: number) => ({ x: x + width - inset, y: y + span }),
    },
    {
      horizontal: true,
      length: width,
      inward: { x: 0, y: -1 },
      at: (span: number, inset: number) => ({ x: x + span, y: y + height - inset }),
    },
    {
      horizontal: false,
      length: height,
      inward: { x: 1, y: 0 },
      at: (span: number, inset: number) => ({ x: x + inset, y: y + span }),
    },
  ];
  type Edge = (typeof edges)[number];
  const readingDeskFirst = library && random() < 0.56;
  const shelfFirst = random() < 0.5 ? 0 : 2;
  const deskFirst = random() < 0.5 ? 1 : 3;
  const orderedEdges = [deskFirst, shelfFirst, (deskFirst + 2) % 4, (shelfFirst + 2) % 4];
  const halfExtents = (kind: PropKind, edge: Edge) => {
    const { width, height } = rectangularPropSize(kind)!;
    const across = edge.horizontal === (uprightRotation % 180 === 0);
    return {
      along: ((across ? width : height) * scale) / 2,
      inward: ((across ? height : width) * scale) / 2,
    };
  };
  if (depth >= 3.45) {
    const center = lotCenter(bounds);
    readingTable(place, center, depth >= 5.2 ? 1.06 : 0.78, width >= height);
  }

  const count = depth >= 6 && width * height >= 47 ? 3 : depth >= 3.6 ? 2 : 1;
  for (let i = 0; i < count; i++) {
    const kind = i === 0 && readingDeskFirst ? 'reading-desk' : 'cartography-desk';
    const first = i === 2 ? orderedEdges.slice(1).concat(orderedEdges[0]) : orderedEdges;
    first.some((side) => {
      const edge = edges[side];
      const size = halfExtents(kind, edge);
      return (i % 2 === 0 ? [0.23, 0.76, 0.5] : [0.76, 0.23, 0.5]).some((fraction) => {
        const span = Math.max(
          size.along + 0.2,
          Math.min(edge.length - size.along - 0.2, edge.length * fraction),
        );
        const point = edge.at(span, size.inward + 0.18);
        const start = doc.props.length;
        const desk = place(kind, point, { scale, rotation: uprightRotation });
        if (!desk) return false;
        const offset = size.inward + 0.29;
        if (
          !place(
            'stool',
            {
              x: point.x + edge.inward.x * offset,
              y: point.y + edge.inward.y * offset,
            },
            { scale: 0.8 },
          )
        ) {
          doc.props.length = start;
          return false;
        }
        place(
          'candle',
          {
            x: point.x - 0.22 * scale,
            y: point.y - 0.18 * scale,
          },
          { scale: 0.61 },
          desk,
        );
        return true;
      });
    });
  }

  const shelfKinds = library
    ? bookshelfSpriteKinds
    : (['archive-bookshelf', 'scribe-bookshelf', 'globe-bookshelf'] as const);
  for (const side of [shelfFirst, (deskFirst + 2) % 4, (shelfFirst + 2) % 4, deskFirst]) {
    const edge = edges[side];
    const spacing = 2 * Math.max(...shelfKinds.map((kind) => halfExtents(kind, edge).along)) + 0.08;
    const count = Math.floor((edge.length - 0.36) / spacing);
    for (let i = 0; i < count; i++) {
      const kind = pick(random, shelfKinds);
      const { inward } = halfExtents(kind, edge);
      const point = edge.at(edge.length / 2 + (i - (count - 1) / 2) * spacing, inward + 0.17);
      place(kind, point, { scale, rotation: uprightRotation });
    }
  }
}

function longTable(place: RoomPlacement, bounds: Lot, center: Point, banquet: boolean) {
  const { width, height } = bounds;
  const across = width >= height;
  const length = Math.min(7, (across ? width : height) * 0.57);
  const breadth = Math.min(1.75, (across ? height : width) * 0.25);
  const size = furnitureSizes.table;
  const scaleX = Math.min(maxPropScale, length / size.width);
  const point = (along: number, side: number) => ({
    x: center.x + (across ? along : -side),
    y: center.y + (across ? side : along),
  });
  const table = place('table', center, {
    rotation: across ? 0 : 90,
    scaleX,
    scaleY: breadth / size.height,
  });
  if (!table) return;
  const halfLength = (size.width * scaleX) / 2;
  const count = Math.max(2, Math.floor(halfLength * 1.65));
  for (let seat = 0; seat < count; seat++) {
    const along = ((seat + 0.5) / count - 0.5) * 2 * halfLength;
    for (const side of [-1, 1]) {
      place('chair', point(along, side * (breadth / 2 + 0.4)), {
        scale: 0.87,
        rotation: (across ? 0 : 90) + (side === 1 ? 180 : 0),
      });
      if (banquet) place('plate', point(along, side * breadth * 0.27), { scale: 0.81 }, table);
    }
  }
  if (banquet) {
    place('bread-loaf', point(-halfLength * 0.55, 0), {}, table);
    place('wine-bottle', point(halfLength * 0.54, 0), {}, table);
    place('candle', center, { scale: 1.15 }, table);
  } else {
    place('tactical-map', center, { scale: 1.12, rotation: across ? 0 : 90 }, table);
    place('scroll', point(halfLength * 0.73, 0), { scale: 0.7 }, table);
    place('dagger', point(-halfLength * 0.73, 0), { scale: 0.73 }, table);
  }
  return table;
}

function compactWarTable(place: RoomPlacement, bounds: Lot): void {
  const { x, y, width, height } = bounds;
  const rotation = width >= height ? 0 : 90;
  for (const scale of [0.92, 0.7, 0.54]) {
    for (const fraction of [0.5, 0.34, 0.66]) {
      const table = place(
        'table',
        { x: x + width * fraction, y: y + height * 0.51 },
        { scale, rotation },
      );
      if (!table) continue;
      place('tactical-map', table, { scale: scale * 0.86, rotation }, table);
      const offset = (furnitureSizes.table.height * scale) / 2 + 0.24;
      for (const side of [-1, 1]) {
        place(
          'stool',
          {
            x: table.x + (rotation === 90 ? side * offset : 0),
            y: table.y + (rotation === 0 ? side * offset : 0),
          },
          { scale: 0.76 },
        );
      }
      return;
    }
  }
}

export function furnishCastleRoom(
  doc: LocationDocument,
  room: Room,
  random: Random,
  guards: boolean,
  bounds: Lot,
  wardrobeRotation: number,
  storageTheme?: StorageTheme,
): void {
  const { name } = room;
  const { width, height } = bounds;
  const place = roomPropPlacement(doc, room, bounds);
  const at = (x: number, y: number) => ({ x: bounds.x + x, y: bounds.y + y });
  const center = lotCenter(bounds);
  const compact = Math.min(width, height) <= 3;
  const scale = compact ? 0.72 : 0.92;
  const inset = compact ? 0.62 : 0.97;
  const frontLeft = at(inset, inset);
  const frontRight = at(width - inset, inset);
  const rearLeft = at(inset, height - inset);
  const rearRight = at(width - inset, height - inset);
  const roomy = Math.min(width, height) >= 3.5 && width * height >= 24;
  const large = Math.min(width, height) >= 4 && width * height >= 39;
  const rug = (kind: InteriorRugKind, coverage = 0.69) => {
    if (isHideRug(kind)) {
      place(kind, center);
      return;
    }
    const size = rectangularPropSize(kind)!;
    const upright = Math.min(width / size.width, height / size.height);
    const turned = Math.min(width / size.height, height / size.width);
    placeCastleRug(
      place,
      kind,
      center,
      width * coverage,
      height * coverage,
      turned > upright * 1.15 ? 90 : 0,
    );
  };
  const placeVase = (point: Point, support?: Parameters<RoomPlacement>[3]) =>
    place(
      pick(random, vaseKinds),
      point,
      { rotation: wardrobeRotation, scale: support ? 0.76 : 1.18 },
      support,
    );
  const wardrobe = (
    kind: 'gilded-wardrobe' | 'wooden-wardrobe' | 'open-wardrobe' | 'ironbound-wardrobe',
  ) =>
    place(kind, frontRight, { scale, rotation: wardrobeRotation }) ??
    place(kind, rearRight, { scale, rotation: wardrobeRotation }) ??
    place(kind, frontLeft, { scale, rotation: wardrobeRotation });
  if (
    name === 'Gallery' ||
    name === 'Royal gallery' ||
    name === 'Service passage' ||
    name === 'State gallery'
  ) {
    if (Math.max(width, height) >= 6 && random() < (name === 'Royal gallery' ? 0.5 : 0.17))
      placeCastleRug(
        place,
        'knotwork-runner',
        center,
        width * 0.83,
        height * 0.83,
        height > width ? 90 : 0,
      );
    if (name === 'Royal gallery' && height >= 6) {
      for (const fraction of [0.25, 0.75])
        place('wall-lantern', at(0.13, height * fraction), { scale: 0.73 }) ??
          place('wall-lantern', at(width - 0.13, height * fraction), { scale: 0.73 });
    }
    return;
  }
  if (name === 'Royal court') {
    const tree = pick(random, ['pink-blossom-tree', 'fruiting-canopy', 'golden-canopy'] as const);
    place(tree, center, { scale: Math.min(1, Math.min(width, height) * 0.28) });
    if (height >= 4) {
      place('bench', at(width / 2, 0.62), { scale: 0.82 });
      place('bench', at(width / 2, height - 0.62), { scale: 0.82 });
    }
    return;
  }
  if (name === 'Audience hall') {
    furnishGreatHall(doc, room, 'north', guards, place, bounds);
    if (!doc.props.some(({ kind }) => kind === 'gilded-throne'))
      (compact ? [0.71, 0.56, 0.44] : [0.94]).some((scale) =>
        [height - 1.1, height / 2, height * 0.37].some((y) =>
          [0.5, 0.3, 0.7].some((across) =>
            place('gilded-throne', at(width * across, y), { scale, rotation: 180 }),
          ),
        ),
      );
    const gold = pick(random, ['red-banner', 'gold-banner', 'blue-banner'] as const);
    place(gold, at(width / 2 - 1.21, height - 0.67), { scale });
    place(gold, at(width / 2 + 1.21, height - 0.67), { scale });
    if (width >= 5 && height >= 4) {
      for (const side of [0.19, 0.81])
        for (const depth of [0.34, 0.68])
          place('stone-pillar', at(width * side, height * depth), { scale: 0.86 });
      placeVase(at(width * 0.23, height - inset));
      placeVase(at(width * 0.77, height - inset));
    }
    if (height >= 7) {
      for (const fraction of [0.2, 0.8]) {
        place('bench', at(width * fraction, height * 0.57), { scale: 1.14, rotation: 90 });
        place('brazier', at(width * fraction, height * 0.72));
        if (width >= 8) {
          place('bench', at(width * fraction, height * 0.42), { scale: 1.14, rotation: 90 });
          place('sword-knight-statue', at(width * fraction, height * 0.89), {
            scale: 1.16,
            rotation: 180,
          });
        }
        if (height >= 14 && width >= 8) {
          place('brazier', at(width * fraction, height * 0.32));
          place('bench', at(width * fraction, height * 0.79), { scale: 1.14, rotation: 90 });
          if (height >= 21) {
            place('sword-knight-statue', at(width * fraction, height * 0.21), { scale: 1.08 });
            place('bench', at(width * fraction, height * 0.68), { scale: 1.14, rotation: 90 });
            place('bench', at(width * fraction, height * 0.49), { scale: 1.14, rotation: 90 });
          }
        }
      }
    }
    return;
  }

  if (name === 'Stable yard') return;
  if (name === 'Royal garden') {
    fillLot(
      doc,
      {
        x: room.x + Math.floor(room.width / 2),
        y: room.y,
        width: 1,
        height: room.height,
      },
      'stone-track',
    );
    place('stone-fountain', center, { scale: 1.43 });
    for (const fraction of [0.21, 0.79]) {
      place('stone-bordered-flower-bed', at(width * fraction, height * 0.28), { scale: 1.16 });
      place('pink-blossom-tree', at(width * fraction, height * 0.73), { scale: 0.96 });
      place('leafy-bush', at(width * fraction, height * 0.5), { scale: 0.92 });
      place('bench', at(width * fraction, height - inset), { scale });
      placeVase(at(width * fraction, inset));
    }
    place('angel-statue', at(width / 2, height - inset), { scale: 0.98 });
    return;
  }
  if (name === 'Drill yard') {
    for (const fraction of [0.2, 0.42, 0.64, 0.82]) {
      place('straw-archery-target', at(width * fraction, height - inset), {
        scale: 0.88,
        rotation: 180,
      });
      place('padded-training-dummy', at(width * fraction, height * 0.56), { scale: 0.87 });
    }
    place('mixed-weapon-rack', frontRight, { scale });
    return;
  }
  if (name === 'Courtyard') {
    place('round-fountain', at(width * 0.24, height / 2), { scale: height < 4 ? 0.68 : 1 });
    place('stone-bordered-flower-bed', at(width * 0.72, height / 2), { scale: 0.94 });
    place('stone-bordered-flower-bed', at(width * 0.87, height / 2), { scale: 0.94 });
    for (const fraction of [0.24, 0.8])
      place('bench', at(width * fraction, height - 0.79), { scale });
    if (width >= 25) {
      place('dense-green-canopy', at(width * 0.12, height * 0.66), { scale: 0.84 });
      place('golden-canopy', at(width * 0.94, height * 0.42), { scale: 0.86 });
    }
    return;
  }

  switch (name) {
    case 'Royal vestibule':
      if (height >= 2) {
        placeVase(at(0.48, height / 2));
        placeVase(at(width - 0.48, height / 2));
      }
      break;
    case 'Royal sitting room': {
      const table = place('round-table', center, { scale });
      if (table) {
        placeVase(table, table);
        const distance = (furnitureSizes['round-table'].width * scale) / 2 + 0.4;
        place('red-armchair', { x: center.x, y: center.y - distance }, { scale });
        place('red-armchair', { x: center.x, y: center.y + distance }, { scale, rotation: 180 });
      }
      if (roomy && random() < 0.48) rug('rose-rug');
      place('archive-bookshelf', rearLeft, { scale, rotation: 180 });
      break;
    }
    case 'Servants’ quarters':
      furnishServantsQuarters(doc, room, bounds, wardrobeRotation);
      break;
    case 'Royal chamber':
    case 'Noble chamber':
    case 'Guest chamber':
      furnishCastleChamber(doc, room, bounds, name, wardrobeRotation, place);
      break;
    case 'Barracks':
      for (let i = 0, beds = Math.min(6, Math.max(2, Math.floor(width / 1.75))); i < beds; i++) {
        const x = ((i + 0.5) * width) / beds;
        place('bed', at(x, height - 1.08), { scale, rotation: 180 });
        place('chest', at(x, height - 2.13), { scale: 0.68 });
      }
      place('bench', frontRight, { scale });
      if (roomy && random() < 0.25) rug('boarskin-rug');
      if (large) {
        place('mixed-weapon-rack', frontLeft, { scale });
        place('table', at(width * 0.66, height * 0.42), { scale: 1.02 });
      }
      break;
    case 'Armoury':
      furnishCastleArmoury(doc, room, bounds, wardrobeRotation, place);
      break;
    case 'Treasury':
      stockStorageRoom(doc, room, place, {
        bounds,
        theme: 'treasury',
        uprightRotation: wardrobeRotation,
      });
      break;
    case 'Council chamber':
    case 'War room':
    case 'Great hall': {
      const banquet = name === 'Great hall';
      if (random() < 0.35) rug(banquet ? 'rose-rug' : 'compass-rug', 0.77);
      const count = banquet
        ? Math.max(1, Math.min(4, Math.floor(Math.max(width, height) / 5.5)))
        : 1;
      const tables: Point[] = [];
      if (Math.min(width, height) >= 3.2) {
        for (let i = 0; i < count; i++) {
          const fraction = (i + 0.5) / count;
          const point =
            width >= height ? at(width * fraction, height / 2) : at(width / 2, height * fraction);
          if (longTable(place, bounds, point, banquet)) tables.push(point);
        }
      }
      if (!tables.length) {
        if (banquet) furnishCityDining(doc, room, 'north', compact ? 1 : 2, random, place);
        else compactWarTable(place, bounds);
      }
      if (banquet) {
        const lampScale = compact ? 0.82 : 1.15;
        if (tables.length > 1) {
          for (const point of tables) place('ceiling-chandelier', point, { scale: lampScale });
        } else {
          [center, at(width * 0.36, height * 0.5), at(width * 0.63, height * 0.5)].some((point) =>
            place('ceiling-chandelier', point, { scale: lampScale }),
          );
        }
      }
      place(banquet ? 'cupboard' : 'archive-bookshelf', rearLeft, { scale, rotation: 180 });
      if (!banquet) place('mixed-weapon-rack', frontLeft, { scale });
      if (large) {
        place(banquet ? 'tapped-ale-barrel' : 'globe-bookshelf', rearRight, {
          scale,
          rotation: 180,
        });
        if (!banquet) furnishDesk(place, 'cartography-desk', frontLeft, scale);
      }
      break;
    }
    case 'Administration':
    case 'Library': {
      if (name === 'Library' && random() < 0.48) rug(pick(random, libraryRugs), 0.67);
      furnishStudy(doc, bounds, place, random, name === 'Library', wardrobeRotation);
      break;
    }
    case 'Kitchen':
      furnishCastleKitchen(doc, room, bounds, random, wardrobeRotation);
      break;
    case 'Pantry':
      stockStorageRoom(doc, room, place, {
        bounds,
        theme: 'food',
        uprightRotation: wardrobeRotation,
      });
      break;
    case 'Storeroom':
      stockStorageRoom(doc, room, place, {
        bounds,
        theme: storageTheme,
        uprightRotation: wardrobeRotation,
      });
      break;
    case 'Chapel':
      if (random() < 0.37)
        placeCastleRug(
          place,
          'ivory-runner',
          at(width / 2, height * 0.43),
          width * 0.28,
          height * 0.7,
          90,
        );
      [0.84, 0.63].some((scale) =>
        [height - 1.36, height - 1.8, height / 2].some((y) =>
          [0.5, 0.38, 0.62].some((x) =>
            place('saint-altar', at(width * x, y), { scale, rotation: 180 }),
          ),
        ),
      );
      for (const fraction of [0.27, 0.73])
        place('bench', at(width * fraction, height * 0.43), { scale: 0.83 });
      place('holy-water-basin', frontLeft, { scale }) ??
        place('holy-water-basin', at(width * 0.3, height * 0.67), { scale: 0.72 });
      place('offering-box', frontRight, { scale });
      place('angel-statue', rearLeft, { scale, rotation: 180 }) ??
        place('hooded-statue', rearRight, { scale: 0.76, rotation: 180 });
      if (roomy) {
        for (const fraction of [0.27, 0.73]) {
          place('bench', at(width * fraction, height * 0.25), { scale: 0.83 });
          place('brazier', at(width * fraction, height * 0.76), { scale: 0.8 });
        }
      }
      break;
    case 'Bathhouse': {
      const bath = pick(random, bathKinds);
      [rearRight, at(width * 0.58, height * 0.68), center].some((point) =>
        [scale, scale * 0.73].some((size) =>
          [180, 90].some((rotation) => place(bath, point, { scale: size, rotation })),
        ),
      );
      place('washbasin', frontLeft, { scale });
      place('water-bucket', rearLeft, { scale });
      place('clothing-pile', at(inset, height * 0.48), { scale: 0.8 });
      place('linen-screen', frontRight, { scale: scale * 0.86 });
      if (roomy) placeVase(at(width - inset, height / 2));
      break;
    }
    case 'Workshop': {
      place('anvil-with-tools', rearLeft, { scale }) ??
        place('stump-anvil', at(width * 0.32, height * 0.56), { scale: 0.82 });
      const hearth = [
        [width - inset, height - 0.77, 180],
        [width / 2, 0.76, 0],
        [width - 0.76, height * 0.55, 90],
      ].some(([x, y, rotation]) =>
        place('masonry-fireplace', at(x, y), { scale: compact ? 0.59 : 0.84, rotation }),
      );
      if (!hearth) place('brazier', frontRight, { scale: 0.74 });
      place('bench-whetstone', rearRight, { scale });
      const workbench =
        place('table', center, { scale }) ?? place('table', frontRight, { scale: 0.64 });
      if (workbench) place('hammer', workbench, { scale }, workbench);
      place('firewood-pile', frontLeft, { scale });
      break;
    }
    case 'Falconry':
      place('falcon-perch', center, { scale });
      place('hanging-iron-cage', at(width * 0.3, height - 0.15), { scale });
      place('hanging-iron-cage', at(width * 0.73, height - 0.15), { scale });
      place('water-bucket', frontLeft, { scale });
      break;
    case 'Torture chamber':
      place('wall-chain-swag', at(width * 0.5, height - 0.15), { scale });
      place('wall-manacles', at(width * 0.27, 0.15), { scale });
      place('hanging-iron-cage', at(width * 0.73, 0.15), { scale });
      place('bench', rearRight, { scale });
      break;
    case 'Prison':
      if (guards)
        place('guard', at(width * 0.26, height * 0.28), { scale: 0.71 }) ??
          place('guard', at(width * 0.75, height * 0.75), { scale: 0.71 });
      break;
    case 'Prison cell':
      [rearLeft, rearRight, frontLeft, frontRight].some((point) =>
        place('bench', point, { scale: 0.65 }),
      );
      place('chamber-pot', at(width - 0.36, height - 0.36), { scale: 0.7 }) ??
        place('water-bucket', at(0.35, 0.35), { scale: 0.65 });
      if (random() < 0.48) place('wall-manacles', at(width * 0.51, 0.19), { scale: 0.53 });
      break;
    case 'Alchemist’s chamber': {
      const workbench =
        place('table', center, { scale }) ?? place('table', frontRight, { scale: 0.64 });
      if (workbench) place('potion-rack', workbench, { scale: 0.85 }, workbench);
      place('scribe-bookshelf', rearLeft, { scale, rotation: 180 });
      place('magical-crystal', frontLeft, { scale });
      break;
    }
    case 'Observatory':
      place('castle-telescope', center, { scale: 1.16, rotation: 328 }) ??
        place('castle-telescope', rearRight, { scale });
      place('globe-bookshelf', rearLeft, { scale, rotation: 180 });
      furnishDesk(place, 'cartography-desk', frontRight, scale);
      break;
    case 'Stable barn': {
      const direction = width >= height ? 90 : 0;
      const spots = [at(width * 0.28, height * 0.6), at(width * 0.72, height * 0.62), center];
      const horse = [0.83, 0.73, 0.62].some((size) =>
        spots.some((spot) => place('horse', spot, { scale: size, rotation: direction })),
      );
      if (horse && (roomy || width >= 6))
        place('horse', spots[1], { scale: roomy ? 0.81 : 0.67, rotation: direction });
      place('loose-hay', frontRight, { scale });
      place('water-bucket', frontLeft, { scale });
      place('barrel', rearRight, { scale: 0.76 });
      if (roomy) {
        place('loose-hay', rearLeft, { scale: 1.05 });
        place('water-bucket', at(width * 0.29, height - 0.64), { scale });
      }
      break;
    }
    case 'Gatehouse':
      place('gate-winch', at(width * 0.22, height * 0.49), { scale });
      place('wall-chain-swag', at(width * 0.82, 0.18), { scale: 0.75 });
      place('bench', rearRight, { scale });
      break;
    case 'Watchtower':
      place('guard-alarm-bell', at(width * 0.53, height - 0.19), { scale: 0.76 });
      place('chest', rearRight, { scale: 0.71 });
      break;
    case 'Guardroom':
      place('bench', rearLeft, { scale });
      place('mixed-weapon-rack', frontRight, { scale });
      if (!roomy || !readingTable(place, at(width * 0.6, height * 0.48), 0.95))
        place('table', center, { scale: 0.72 });
      if (roomy) {
        if (random() < 0.33) rug('wolfskin-rug');
        wardrobe('ironbound-wardrobe');
        place('chest', frontLeft, { scale });
      }
      break;
  }
  const lamp = place('wall-lantern', at(width * 0.54, 0.12), { scale });
  if (!lamp || large) place('wall-lantern', at(width * 0.47, height - 0.12), { scale });
}
