import { placeCastleRug } from './city-castle';
import { roomPropPlacement } from './cottage-furnishings';
import { fillLot, Lot, pick, seededRandom } from './generation-layout';
import { royalBedKinds, vaseKinds } from './interior-sprites';
import {
  furnitureSizes,
  LocationDocument,
  Point,
  Prop,
  PropKind,
  rectangularPropSize,
} from './location';
import { propFootprint, wallPropOnWall } from './placement';

type Chamber = 'Royal chamber' | 'Noble chamber' | 'Guest chamber';
type Placement = ReturnType<typeof roomPropPlacement>;
const styles = ['guest', 'study', 'hunting'] as const;
type Style = (typeof styles)[number];
const upholsteries = {
  guest: { blanket: '#7f4b51', chairs: '#748264' },
  study: { blanket: '#4b6579', chairs: '#78674e' },
  hunting: { blanket: '#6f744d', chairs: '#875e49' },
};

function furnishSittingTable(place: Placement, table: Prop, style: Style, chairs: number): void {
  const scale = table.scale ?? 1;
  const settings =
    style !== 'hunting'
      ? (['book', 'parchment', 'candle'] as const)
      : (['rustic-boule', 'wooden-beer-mug', 'book'] as const);
  const positions = [
    [-0.26, 0.12],
    [0.04, -0.3],
    [0.26, 0.15],
  ];
  for (const [i, kind] of settings.entries()) {
    const [dx, dy] = positions[i];
    place(
      kind,
      { x: table.x + dx * scale, y: table.y + dy * scale },
      {
        scale: scale * 0.78,
        layer: 'overhead',
      },
      table,
    );
  }
  const gap = (furnitureSizes['round-table'].width * scale) / 2 + 0.35;
  let seats = 0;
  for (const [dx, dy, rotation] of [
    [0, -1, 0],
    [1, 0, 90],
    [0, 1, 180],
    [-1, 0, 270],
  ]) {
    if (seats === chairs) break;
    if (
      place(
        'chair',
        { x: table.x + dx * gap, y: table.y + dy * gap },
        {
          rotation,
          scale: scale >= 0.92 ? 0.84 : 0.72,
          cushionColor: upholsteries[style].chairs,
        },
      )
    )
      seats++;
  }
}

export function furnishCastleChamber(
  doc: LocationDocument,
  room: Lot,
  bounds: Lot,
  name: Chamber,
  uprightRotation: number,
  place = roomPropPlacement(doc, room, bounds),
): void {
  const { x, y, width, height } = bounds;
  const random = seededRandom(doc.seed + '/castle-chamber/' + room.x + '/' + room.y);
  const style = pick(random, styles);
  const mirrored = random() < 0.5;
  const grand = name !== 'Guest chamber';
  const depth = Math.min(width, height);
  const area = width * height;
  const roomy = depth >= 3.35 && area >= 16;
  const large = depth >= 4.1 && area >= 28;
  const scale = depth < 2.8 ? 0.65 : depth < 3.45 ? 0.78 : 0.94;
  const at = (across: number, along: number) => ({
    x: x + width * (mirrored ? 1 - across : across),
    y: y + height * along,
  });
  const spots = (coordinates: readonly (readonly [number, number])[]) =>
    coordinates.map(([across, along]) => at(across, along));
  const first = (
    kind: PropKind,
    candidates: readonly Point[],
    details: Parameters<Placement>[2],
  ) => {
    for (const point of candidates) {
      const prop = place(kind, point, details);
      if (prop) return prop;
    }
    return undefined;
  };
  const royalBeds = [
    'crimson-canopy-bed',
    'ivory-canopy-bed',
    'heraldic-royal-bed',
    'oracle-royal-bed',
  ] as const;
  const bedKind = grand
    ? pick(random, name === 'Royal chamber' ? royalBeds : royalBedKinds)
    : 'bed';
  const bedSpots = spots([
    [0.22, 0.79],
    [0.76, 0.79],
    [0.22, 0.26],
    [0.76, 0.26],
    [0.28, 0.53],
    [0.5, 0.54],
  ]);
  let bed: Prop | undefined;
  for (const size of [scale, scale * 0.84, scale * 0.7]) {
    for (const rotation of style === 'hunting' ? [mirrored ? 90 : 270, 180, 90] : [180, 90, 0]) {
      bed = first(bedKind, bedSpots, {
        scale: size,
        rotation,
        ...(grand ? {} : { blanketColor: upholsteries[style].blanket }),
      });
      if (bed) break;
    }
    if (bed) break;
  }
  if (!bed) {
    const compactSpots = [0.35, 0.65, 0.5].flatMap((across) =>
      [0.44, 0.67, 0.29, 0.5].map((along) => at(across, along)),
    );
    for (const rotation of [90, 270, 180, 0]) {
      bed = first(bedKind, compactSpots, {
        scale: 0.48,
        rotation,
        ...(grand ? {} : { blanketColor: upholsteries[style].blanket }),
      });
      if (bed) break;
    }
  }

  const byBed: Point[] = [];
  if (bed) {
    const size = rectangularPropSize(bed.kind)!;
    const yaw = (bed.rotation * Math.PI) / 180;
    const bedScale = bed.scale ?? 1;
    for (const [dx, dy] of [
      [(size.width * bedScale) / 2 + 0.3, size.height * bedScale * 0.28],
      [(-size.width * bedScale) / 2 - 0.3, size.height * bedScale * 0.28],
      [0, (size.height * bedScale) / 2 + 0.34],
    ]) {
      byBed.push({
        x: bed.x + dx * Math.cos(yaw) - dy * Math.sin(yaw),
        y: bed.y + dx * Math.sin(yaw) + dy * Math.cos(yaw),
      });
    }
  }
  const corners = spots([
    [0.13, 0.84],
    [0.87, 0.84],
    [0.13, 0.14],
    [0.87, 0.14],
  ]);
  const bootSpots = [
    ...byBed,
    ...corners,
    ...spots([
      [0.25, 0.52],
      [0.75, 0.52],
      [0.36, 0.25],
      [0.65, 0.25],
    ]),
  ];
  first('boots', bootSpots, { scale: roomy ? 0.84 : 0.62, rotation: uprightRotation }) ??
    first('boots', bootSpots, { scale: 0.49, rotation: uprightRotation });

  const cabinets = grand
    ? (['gilded-wardrobe', 'open-gilded-wardrobe'] as const)
    : ([style === 'study' ? 'ironbound-wardrobe' : 'open-wardrobe', 'wooden-wardrobe'] as const);
  const storageSpots = spots([
    [0.22, 0.19],
    [0.49, 0.19],
    [0.79, 0.19],
    [0.82, 0.79],
    [0.19, 0.8],
    [0.8, 0.52],
  ]);
  const cabinet = first(cabinets[0], storageSpots, { scale, rotation: uprightRotation });
  if (large) first(cabinets[1], storageSpots, { scale: scale * 0.97, rotation: uprightRotation });
  if (grand && cabinet) {
    place(pick(random, vaseKinds), cabinet, { rotation: uprightRotation, scale: 0.72 }, cabinet);
  }
  const chest = first('chest', [corners[1], corners[3], ...byBed, corners[0], corners[2]], {
    scale: scale * 0.89,
  });
  if (large)
    first(
      'chest',
      [
        ...corners,
        ...spots([
          [0.84, 0.58],
          [0.15, 0.57],
        ]),
      ],
      { scale: 0.82 },
    );

  if (grand) {
    const hearth = first(
      'fireplace-with-tools',
      spots([
        [0.74, 0.83],
        [0.25, 0.83],
        [0.5, 0.83],
      ]),
      {
        scale: roomy ? 0.82 : 0.57,
        rotation: 180,
      },
    );
    if (hearth)
      fillLot(
        doc,
        { x: Math.floor(hearth.x), y: Math.floor(hearth.y), width: 1, height: 1 },
        'stone',
      );
  }

  if (depth >= 2.35 && area >= 9) {
    const table = first(
      'round-table',
      spots([
        [0.69, 0.42],
        [0.31, 0.49],
        [0.57, 0.63],
        [0.5, 0.5],
        [0.8, 0.53],
        [0.17, 0.52],
      ]),
      {
        scale: large ? 1.02 : roomy ? 0.79 : 0.65,
      },
    );
    if (table) furnishSittingTable(place, table, style, large ? 3 : 2);
  }
  if (roomy) {
    if (large && style === 'guest') {
      const side = first(
        'round-table',
        spots([
          [0.35, 0.67],
          [0.77, 0.74],
          [0.26, 0.29],
        ]),
        { scale: 0.83 },
      );
      if (side) furnishSittingTable(place, side, 'hunting', 0);
    }
    const deskAcross = mirrored ? 0 : 1;
    const rotation = deskAcross === 1 ? 90 : 270;
    const desk = first(
      style === 'study' ? 'reading-desk' : 'desk',
      spots([
        [0.83, 0.76],
        [0.83, 0.32],
        [0.82, 0.52],
      ]),
      {
        scale: scale * 0.94,
        rotation,
      },
    );
    if (desk) {
      const inward = deskAcross === 1 ? -1 : 1;
      place(
        'chair',
        { x: desk.x + inward * 0.76, y: desk.y },
        { scale: 0.76, rotation: (rotation + 180) % 360, cushionColor: upholsteries[style].chairs },
      );
      place('parchment', { x: desk.x, y: desk.y - 0.26 }, { scale: 0.72, layer: 'overhead' }, desk);
      place(
        'inkpot-quill',
        { x: desk.x, y: desk.y + 0.24 },
        { scale: 0.65, layer: 'overhead' },
        desk,
      );
    }
    if (style === 'study')
      first('scribe-bookshelf', storageSpots, { scale: 0.84, rotation: uprightRotation });
    if (style === 'hunting') {
      first(
        'stag-trophy',
        [
          { x: room.x + room.width * 0.63, y: room.y + 0.15 },
          { x: room.x + room.width * 0.42, y: room.y + room.height - 0.15 },
        ],
        { scale: 0.86 },
      );
      const candidate = { x: room.x + room.width - 0.14, y: room.y + room.height * 0.24 };
      const sword = wallPropOnWall(
        doc,
        {
          ...candidate,
          id: 'prop-' + doc.props.length,
          kind: 'sword',
          rotation: 90,
          scale: 0.78,
        },
        false,
        true,
        (prop) =>
          propFootprint(prop).every(
            (corner) =>
              prop.x + corner.x > room.x &&
              prop.x + corner.x < room.x + room.width &&
              prop.y + corner.y > room.y &&
              prop.y + corner.y < room.y + room.height,
          ),
      );
      if (sword) doc.props.push(sword);
    }
  }
  if (roomy && random() < (grand ? 0.6 : 0.48)) {
    const rug = grand ? (style === 'study' ? 'compass-rug' : 'rose-rug') : 'carpet';
    if (rug === 'carpet')
      place(rug, at(0.27, 0.69), {
        scale: Math.min(1, depth * 0.22),
        textileColor: upholsteries[style].blanket,
      });
    else placeCastleRug(place, rug, at(0.42, 0.69), width * 0.58, height * 0.42);
  }
  if (chest && large && style === 'hunting')
    first('backpack', [...byBed, ...corners], { scale: 0.84, rotation: uprightRotation });
}
