import { fenceJoin, fencesJoined } from './fences';
import {
  beerServingKinds,
  breadKinds,
  breadRollKinds,
  flourKinds,
  isPavementGrate,
  isWallDecoration,
} from './imported-prop-catalog';
import { deskSpriteKinds, hasFixedOrientation, isFixedWardrobe, isVase } from './interior-sprites';
import {
  cityWallParapetWidth,
  canHangWeapon,
  doorHalfWidth,
  doorLeaves,
  isBuildingWall,
  isRectangularProp,
  isCeilingLight,
  isFireplace,
  isGroundCover,
  isOven,
  isTable,
  isWallMasonry,
  isWallLight,
  LocationDocument,
  mountedPropPose,
  Point,
  Prop,
  PropKind,
  propKinds,
  propLayer,
  propLayers,
  PropScale,
  propScaleAxes,
  PropLayer,
  RectangularPropKind,
  rectangularPropSize,
  shutterLeaves,
  WallMount,
  Wall,
  wallAngle,
  wallLength,
  wallPoint,
  wallThickness,
  windowHalfWidth,
} from './location';

const epsilon = 0.000001;
const contactRange = 0.3;
const storageContactRange = 0.62;
const overlapRange = 0.46;
const alignmentRange = 0.12;
const doorRadius = 0.1;
const crateHalfWidth = 0.28;
const bodyRadius: Record<Exclude<PropKind, 'crate' | RectangularPropKind>, number> = {
  oak: 0.75,
  pine: 0.68,
  'apple-tree': 0.68,
  'pear-tree': 0.63,
  'plum-tree': 0.68,
  'wild-oak': 0.9,
  'silver-birch': 0.77,
  'leafy-bush': 0.49,
  'berry-bush': 0.49,
  'twig-bush': 0.45,
  rock: 0.32,
  'rock-granite': 0.385,
  'rock-mossy': 0.375,
  'rock-slate': 0.385,
  campfire: 0.375,
  'fire-pit': 0.525,
  'floor-torch': 0.23,
  barrel: 0.28,
  'basket-open': 0.32,
  'basket-closed': 0.32,
  'basket-vegetables': 0.32,
  'basket-fruit': 0.32,
  'basket-tipped': 0.46,
  jug: 0.26,
};
const maxPropRadius = Math.max(
  crateHalfWidth * Math.SQRT2,
  ...propKinds.flatMap((kind) => {
    const size = rectangularPropSize(kind);
    return size ? [Math.hypot(size.width, size.height) / 2] : [];
  }),
  Math.max(...Object.values(bodyRadius)) / Math.cos(Math.PI / 16),
);

interface Bounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface Obstacle {
  polygon: Point[];
  center?: Point;
  walkway?: (point: Point) => boolean;
  tabletop?: (point: Point) => boolean;
}

const circleVertices = Array.from({ length: 16 }, (_, index) => {
  const angle = (index * Math.PI) / 8;
  const scale = 1 / Math.cos(Math.PI / 16);
  return { x: Math.cos(angle) * scale, y: Math.sin(angle) * scale };
});

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function subtract(a: Point, b: Point): Point {
  return { x: a.x - b.x, y: a.y - b.y };
}

function cross(a: Point, b: Point): number {
  return a.x * b.y - a.y * b.x;
}

function rotate(point: Point, radians: number): Point {
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return { x: point.x * cos - point.y * sin, y: point.x * sin + point.y * cos };
}

function translate(point: Point, offset: Point): Point {
  return { x: point.x + offset.x, y: point.y + offset.y };
}

function circle(radius: number): Point[] {
  return circleVertices.map(({ x, y }) => ({ x: x * radius, y: y * radius }));
}

function rectangle(halfWidth: number, halfHeight: number, degrees: number): Point[] {
  const corners = [
    { x: -halfWidth, y: -halfHeight },
    { x: halfWidth, y: -halfHeight },
    { x: halfWidth, y: halfHeight },
    { x: -halfWidth, y: halfHeight },
  ];
  return corners.map((corner) => rotate(corner, (degrees * Math.PI) / 180));
}

export function propFootprint(prop: Pick<Prop, 'kind' | 'rotation'> & PropScale): Point[] {
  const { x, y } = propScaleAxes(prop);
  if (isRectangularProp(prop.kind)) {
    const { width, height } = rectangularPropSize(prop.kind)!;
    if (prop.kind !== 'round-table')
      return rectangle((width * x) / 2, (height * y) / 2, prop.rotation);
  }
  if (prop.kind === 'crate')
    return rectangle(crateHalfWidth * x, crateHalfWidth * y, prop.rotation);
  const radius =
    prop.kind === 'round-table' ? rectangularPropSize(prop.kind)!.width / 2 : bodyRadius[prop.kind];
  if (x === y) return circle(radius * x);
  return circle(radius).map((vertex) =>
    rotate({ x: vertex.x * x, y: vertex.y * y }, (prop.rotation * Math.PI) / 180),
  );
}

function convexHull(points: Point[]): Point[] {
  points.sort((a, b) => a.x - b.x || a.y - b.y);
  const outline = (ordered: Point[]) => {
    const path: Point[] = [];
    for (const point of ordered) {
      while (
        path.length >= 2 &&
        cross(subtract(path.at(-1)!, path.at(-2)!), subtract(point, path.at(-1)!)) <= epsilon
      )
        path.pop();
      path.push(point);
    }
    path.pop();
    return path;
  };
  return [...outline(points), ...outline(points.reverse())];
}

function inBounds(point: Point, { left, right, top, bottom }: Bounds): boolean {
  return (
    point.x >= left - epsilon &&
    point.x <= right + epsilon &&
    point.y >= top - epsilon &&
    point.y <= bottom + epsilon
  );
}

function interior(point: Point, polygon: Point[]): boolean {
  return polygon.every((start, index) => {
    const edge = subtract(polygon[(index + 1) % polygon.length], start);
    return cross(edge, subtract(point, start)) > epsilon * Math.hypot(edge.x, edge.y);
  });
}

function blockedBy(point: Point, obstacles: Obstacle[]): boolean {
  let onDeck: boolean | undefined;
  for (const obstacle of obstacles) {
    if (!interior(point, obstacle.polygon)) continue;
    if (obstacle.tabletop?.(point)) continue;
    if (!obstacle.walkway) return true;
    onDeck ??= obstacles.some(({ walkway }) => walkway?.(point));
    if (!onDeck) return true;
  }
  return false;
}

function furnitureSurface(furniture: Prop, shape: Point[]): (point: Point) => boolean {
  const { width, height } =
    furniture.kind === 'barrel'
      ? { width: bodyRadius.barrel * 2, height: bodyRadius.barrel * 2 }
      : furniture.kind === 'crate'
        ? { width: crateHalfWidth * 2, height: crateHalfWidth * 2 }
        : rectangularPropSize(furniture.kind)!;
  const scale = propScaleAxes(furniture);
  const halfWidth = (width * scale.x) / 2;
  const halfHeight = (height * scale.y) / 2;
  const round = furniture.kind === 'round-table' || furniture.kind === 'barrel';
  const angle = (-furniture.rotation * Math.PI) / 180;
  const localShape = shape.map((point) => rotate(point, angle));
  return (point) => {
    const center = rotate(subtract(point, furniture), angle);
    return localShape.every((offset) => {
      const { x, y } = translate(center, offset);
      return round
        ? Math.hypot(x / (halfWidth + epsilon), y / (halfHeight + epsilon)) <= 1
        : Math.abs(x) <= halfWidth + epsilon && Math.abs(y) <= halfHeight + epsilon;
    });
  };
}

const bakeryGoods: readonly PropKind[] = [...breadKinds, ...breadRollKinds];
const tabletopKinds: readonly PropKind[] = [
  'jug',
  'plate',
  'cutlery',
  'cooking-pot',
  'bread-loaf',
  'basket-fruit',
  ...bakeryGoods,
  'cheese-wheel',
  'wine-bottle',
  ...beerServingKinds,
  'candle',
  'square-lantern',
  'book',
  'scroll',
  'parchment',
  'tactical-map',
  'potion-rack',
  'inkpot-quill',
  'coin-purse',
  'sewing-kit',
  'religious-symbol',
  'sun-emblem',
  'moon-emblem',
  'water-bucket',
  'flour-sack',
  ...flourKinds,
  'rope',
  'hammer',
  'bench-whetstone',
  'whetstone-and-strop',
];

const storageTools: readonly PropKind[] = ['hammer', 'rope', 'broom', 'book'];

function isStorageSurface(kind: PropKind): boolean {
  return (
    isWardrobe(kind) ||
    kind === 'cupboard' ||
    kind === 'crate' ||
    kind === 'chest' ||
    kind === 'barrel'
  );
}

function isWardrobe(kind: PropKind | undefined): boolean {
  return kind !== undefined && (kind === 'wardrobe' || isFixedWardrobe(kind));
}

function isTableItem(kind: PropKind): boolean {
  return isVase(kind) || canHangWeapon(kind) || tabletopKinds.includes(kind);
}

function providesTabletop(kind: PropKind): boolean {
  return (
    isTable(kind) ||
    kind === 'bar-counter' ||
    kind === 'desk' ||
    deskSpriteKinds.some((variant) => variant === kind)
  );
}

function isLooseDecoration(prop: Prop): boolean {
  return !prop.mount && (isTableItem(prop.kind) || storageTools.includes(prop.kind));
}

function supportsItem(furniture: Prop, item: Prop): boolean {
  if (item.mount) return false;
  if (furniture.kind === 'barrel') return item.kind === 'rope' || item.kind === 'wine-bottle';
  return providesTabletop(furniture.kind)
    ? isTableItem(item.kind)
    : isStorageSurface(furniture.kind) &&
        (storageTools.includes(item.kind) ||
          isVase(item.kind) ||
          item.kind === 'shield' ||
          ((furniture.kind === 'cupboard' || furniture.kind === 'crate') &&
            bakeryGoods.includes(item.kind)) ||
          ((furniture.kind === 'crate' || furniture.kind === 'chest') &&
            canHangWeapon(item.kind)) ||
          ((isWardrobe(furniture.kind) || furniture.kind === 'cupboard') &&
            item.kind === 'wine-bottle'));
}

function tabletopContact(moving: Prop, shape: Point[], other: Prop): Obstacle['tabletop'] {
  if (supportsItem(other, moving)) return furnitureSurface(other, shape);
  if (supportsItem(moving, other)) {
    const holdsItem = furnitureSurface(moving, propFootprint(other));
    return (point) => holdsItem(translate(other, subtract(moving, point)));
  }
  return undefined;
}

export function itemOnFurniture(props: Prop[], item: Prop): boolean {
  if (!isLooseDecoration(item)) return false;
  const shape = propFootprint(item);
  return props.some((prop) => supportsItem(prop, item) && furnitureSurface(prop, shape)(item));
}

export function propPaintOrder(props: Prop[]): Prop[] {
  const surfaces = props.filter(({ kind }) => providesTabletop(kind) || isStorageSurface(kind));
  const groundCover: Prop[] = [];
  const base: Prop[] = [];
  const items: Prop[] = [];
  for (const prop of props) {
    if (isGroundCover(prop.kind)) groundCover.push(prop);
    else (surfaces.length && itemOnFurniture(surfaces, prop) ? items : base).push(prop);
  }
  return items.length || groundCover.length ? [...groundCover, ...base, ...items] : props;
}

export function propsByLayer(props: Prop[]): Record<PropLayer, Prop[]> {
  const grouped: Record<PropLayer, Prop[]> = { 'ground-props': [], props: [], overhead: [] };
  for (const prop of props) grouped[propLayer(prop)].push(prop);
  for (const layer of propLayers) grouped[layer] = propPaintOrder(grouped[layer]);
  return grouped;
}

function cityWalkway(wall: Wall, shape: Point[]): (point: Point) => boolean {
  const radius = wallThickness(wall) / 2 - cityWallParapetWidth(wall);
  const angle = -wallAngle(wall);
  const localShape = shape.map((point) => rotate(point, angle));
  const length = wallLength(wall);
  return (point) => {
    const center = rotate(subtract(point, wall.start), angle);
    return localShape.every((offset) => {
      const { x, y } = translate(center, offset);
      const along = Math.max(0, Math.min(length, x));
      return Math.hypot(x - along, y) <= radius + epsilon;
    });
  };
}

function limits(doc: LocationDocument, shape: Point[]): Bounds {
  return {
    left: -Math.min(...shape.map((point) => point.x)),
    right: doc.width - Math.max(...shape.map((point) => point.x)),
    top: -Math.min(...shape.map((point) => point.y)),
    bottom: doc.height - Math.max(...shape.map((point) => point.y)),
  };
}

function clamp(point: Point, bounds: Bounds): Point {
  return {
    x: Math.min(bounds.right, Math.max(bounds.left, point.x)),
    y: Math.min(bounds.bottom, Math.max(bounds.top, point.y)),
  };
}

function nearbyObstacles(
  doc: LocationDocument,
  prop: Prop,
  shape: Point[],
  around: Point,
  reach: number,
): Obstacle[] {
  const result: Obstacle[] = [];
  const radius = Math.max(...shape.map(({ x, y }) => Math.hypot(x, y)));
  const range = reach + radius;
  const nearSegment = (a: Point, b: Point, thickness: number) =>
    around.x >= Math.min(a.x, b.x) - range - thickness &&
    around.x <= Math.max(a.x, b.x) + range + thickness &&
    around.y >= Math.min(a.y, b.y) - range - thickness &&
    around.y <= Math.max(a.y, b.y) + range + thickness;

  const add = (obstacle: Point[], options: Omit<Obstacle, 'polygon'> = {}) => {
    // In center coordinates, this polygon contains every translation that overlaps the obstacle.
    result.push({
      polygon: convexHull(
        obstacle.flatMap((vertex) => shape.map((offset) => subtract(vertex, offset))),
      ),
      ...options,
    });
  };
  const addSegment = (start: Point, end: Point, radius: number, cityWall?: Wall) => {
    if (!nearSegment(start, end, radius)) return;
    const offsets = circle(radius);
    add(
      [
        ...offsets.map((point) => translate(point, start)),
        ...offsets.map((point) => translate(point, end)),
      ],
      { walkway: cityWall && cityWalkway(cityWall, shape) },
    );
  };

  for (const other of doc.props) {
    const scale = propScaleAxes(other);
    if (
      other.id === prop.id ||
      isGroundCover(prop.kind) ||
      isGroundCover(other.kind) ||
      (prop.kind === 'treasure-pile' && other.kind === 'treasure-pile') ||
      (isPavementGrate(other.kind) && !isPavementGrate(prop.kind)) ||
      ((isCeilingLight(prop.kind) || isCeilingLight(other.kind)) &&
        propLayer(prop) !== propLayer(other)) ||
      distance(other, around) > range + maxPropRadius * Math.max(scale.x, scale.y) ||
      fencesJoined(prop, other)
    )
      continue;
    add(
      propFootprint(other).map((vertex) => translate(vertex, other)),
      {
        center: other,
        tabletop: tabletopContact(prop, shape, other),
      },
    );
  }
  for (const wall of doc.walls) {
    // Mounted ovens sit on the wall face without the clearance used for loose props.
    if (isOven(prop.kind) && prop.mount?.wallId === wall.id) continue;
    if (prop.kind === 'river-wall-grate' && prop.mount?.pastEnd) {
      const angle = (-prop.rotation * Math.PI) / 180;
      const start = rotate(subtract(wall.start, prop), angle);
      const end = rotate(subtract(wall.end, prop), angle);
      const halfWidth = (rectangularPropSize(prop.kind)!.width * propScaleAxes(prop).x) / 2;
      // The stone end caps are meant to touch the adjoining wall's masonry.
      if (
        Math.abs(start.y) < epsilon &&
        Math.abs(end.y) < epsilon &&
        (Math.min(start.x, end.x) >= halfWidth - epsilon ||
          Math.max(start.x, end.x) <= -halfWidth + epsilon)
      )
        continue;
    }
    addSegment(
      wall.start,
      wall.end,
      wallThickness(wall) / 2 + 0.025,
      wall.type === 'city' ? wall : undefined,
    );
  }
  if (prop.kind === 'ceiling-lamp' && propLayer(prop) === 'overhead') return result;
  const openDoors = doc.doors.filter((door) => (door.rotation ?? 0) % 180 === 90);
  const openShutters = (doc.windows ?? []).filter(
    (window) =>
      window.id !== prop.mount?.windowId &&
      window.material === 'wood' &&
      (window.shutter ?? 'closed') !== 'closed',
  );
  if (openDoors.length || openShutters.length) {
    const walls = new Map(doc.walls.map((wall) => [wall.id, wall]));
    const addLeaves = (
      wall: Wall,
      position: number,
      leaves: { hinge: Point; tip: Point }[],
      radius: number,
    ) => {
      const center = wallPoint(wall, position);
      const angle = wallAngle(wall);
      for (const { hinge, tip } of leaves) {
        addSegment(
          translate(rotate(hinge, angle), center),
          translate(rotate(tip, angle), center),
          radius,
        );
      }
    };
    for (const door of openDoors) {
      const wall = walls.get(door.wallId);
      if (wall) addLeaves(wall, door.position, doorLeaves(door), doorRadius);
    }
    for (const window of openShutters) {
      const wall = walls.get(window.wallId);
      if (wall) addLeaves(wall, window.position, shutterLeaves(window, wall), 0.075);
    }
  }
  return result;
}

function nearestOnSegment(point: Point, start: Point, end: Point): Point {
  const { x, y } = subtract(end, start);
  const offset = subtract(point, start);
  const fraction = Math.max(0, Math.min(1, (offset.x * x + offset.y * y) / (x * x + y * y)));
  return { x: start.x + x * fraction, y: start.y + y * fraction };
}

export function isStickyStorage(kind: PropKind | undefined): boolean {
  return kind === 'chest' || isWardrobe(kind);
}

export function faceChestAwayFromWall(doc: LocationDocument, prop: Prop): Prop {
  if (prop.kind !== 'chest') return prop;
  let nearest = Infinity;
  let rotation = prop.rotation;
  for (const wall of doc.walls) {
    const away = subtract(prop, nearestOnSegment(prop, wall.start, wall.end));
    const centerDistance = Math.hypot(away.x, away.y);
    const faceDistance = Math.max(0, centerDistance - wallThickness(wall) / 2);
    if (faceDistance >= nearest - epsilon) continue;
    nearest = faceDistance;
    const bearing = wallAngle(wall);
    const previous = (prop.rotation * Math.PI) / 180;
    const angle =
      centerDistance > epsilon
        ? Math.atan2(away.y, away.x) - Math.PI / 2
        : bearing + (Math.cos(previous - bearing) < 0 ? Math.PI : 0);
    const degrees = ((angle * 180) / Math.PI + 360) % 360;
    rotation = (Math.round(degrees * 100) % 36000) / 100;
  }
  return rotation === prop.rotation ? prop : { ...prop, rotation };
}

export function stickyStoragePlacement(
  doc: LocationDocument,
  prop: Prop,
  grid: Point,
  fits?: (prop: Prop) => boolean,
): Prop | undefined {
  let draft = faceChestAwayFromWall(doc, prop);
  let validContact: Prop | undefined;
  // Snapping around a corner can change which wall is closest to the final footprint.
  for (let attempt = 0; attempt < 3; attempt++) {
    const point = stickyPropPosition(
      doc,
      draft,
      grid,
      fits && ((point) => fits({ ...draft, ...point })),
    );
    if (!point) break;
    const placed = faceChestAwayFromWall(doc, { ...draft, ...point });
    if ((!fits || fits(placed)) && canPlaceProp(doc, placed)) {
      if (draft.rotation === placed.rotation) return placed;
      validContact ??= placed;
    }
    if (draft.rotation === placed.rotation) break;
    draft = { ...draft, rotation: placed.rotation };
  }
  if (validContact) return validContact;
  const fallback = faceChestAwayFromWall(doc, { ...prop, ...grid });
  if ((!fits || fits(fallback)) && canPlaceProp(doc, fallback)) return fallback;
  return undefined;
}

export function updateChestFacing(doc: LocationDocument): LocationDocument {
  if (!doc.walls.length || !doc.props.some(({ kind }) => kind === 'chest')) return doc;
  const updated = { ...doc, props: [...doc.props] };
  let changed = false;
  for (const [index, prop] of doc.props.entries()) {
    const facing = faceChestAwayFromWall(doc, prop);
    if (facing === prop || !canPlaceProp(updated, facing)) continue;
    updated.props[index] = facing;
    changed = true;
  }
  return changed ? updated : doc;
}

function intersection(a: Point, b: Point, c: Point, d: Point): Point | undefined {
  const r = subtract(b, a);
  const s = subtract(d, c);
  const divisor = cross(r, s);
  if (Math.abs(divisor) <= epsilon) return;
  const offset = subtract(c, a);
  const t = cross(offset, s) / divisor;
  const u = cross(offset, r) / divisor;
  if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return { x: a.x + t * r.x, y: a.y + t * r.y };
  return undefined;
}

export function canPlaceProp(
  doc: LocationDocument,
  prop: Prop,
  shape = propFootprint(prop),
): boolean {
  return (
    inBounds(prop, limits(doc, shape)) &&
    !blockedBy(prop, nearbyObstacles(doc, prop, shape, prop, 0))
  );
}

export function normalizePropRotation(degrees: number): number {
  const hundredths = Math.round((degrees % 360) * 100);
  return ((hundredths + 36000) % 36000) / 100;
}

export function rotatePropGroup(
  doc: LocationDocument,
  ids: ReadonlySet<string>,
  degrees: number,
  sticky: boolean,
): LocationDocument | undefined {
  if (!Number.isFinite(degrees) || degrees % 360 === 0) return;
  const selected = doc.props.filter(({ id }) => ids.has(id));
  if (selected.length < 2 || selected.some(({ kind, mount }) => mount || isOven(kind))) return;
  const center = selected.reduce(
    (point, prop) => ({
      x: point.x + prop.x / selected.length,
      y: point.y + prop.y / selected.length,
    }),
    { x: 0, y: 0 },
  );
  const radians = (degrees * Math.PI) / 180;
  const turned = selected.map((prop) =>
    faceChestAwayFromWall(doc, {
      ...prop,
      ...translate(center, rotate(subtract(prop, center), radians)),
      rotation: hasFixedOrientation(prop.kind)
        ? prop.rotation
        : normalizePropRotation(prop.rotation + degrees),
    }),
  );
  const byId = new Map(turned.map((prop) => [prop.id, prop]));
  const next = { ...doc, props: doc.props.map((prop) => byId.get(prop.id) ?? prop) };
  for (const prop of turned) {
    const shape = propFootprint(prop);
    if (!inBounds(prop, limits(doc, shape))) return;
    if ((sticky || isStickyStorage(prop.kind)) && !canPlaceProp(next, prop, shape)) return;
  }
  return next;
}

export function resizedPropPlacement(
  doc: LocationDocument,
  prop: Prop,
  sticky: boolean,
): Prop | undefined {
  const { kind, mount } = prop;
  if (mount) {
    const wall = doc.walls.find(({ id }) => id === mount.wallId);
    if (!wall) return;
    const scale = propScaleAxes(prop);
    if (
      !mount.pastEnd &&
      kind !== 'curtains' &&
      kind !== 'wall-torch' &&
      !wallItemFits(doc, wall, mount.position, (rectangularPropSize(kind)!.width * scale.x) / 2)
    )
      return;
    prop = { ...prop, ...mountedPropPose(wall, mount, prop, kind) };
  }
  const shape = propFootprint(prop);
  if (!inBounds(prop, limits(doc, shape))) return;
  if (
    (sticky || isStickyStorage(kind) || isOven(kind) || kind === 'river-wall-grate') &&
    !canPlaceProp(doc, prop, shape)
  )
    return;
  return prop;
}

export function joinedFencePosition(
  doc: LocationDocument,
  prop: Prop,
  sticky: boolean,
): Prop | undefined {
  return fenceJoin(doc.props, prop, (candidate) =>
    sticky
      ? canPlaceProp(doc, candidate)
      : inBounds(candidate, limits(doc, propFootprint(candidate))),
  );
}

export function wallItemFits(
  doc: LocationDocument,
  wall: Wall,
  position: number,
  halfWidth: number,
): boolean {
  const length = wallLength(wall);
  if (position * length < halfWidth - epsilon || (1 - position) * length < halfWidth - epsilon)
    return false;
  const gap = (other: number) => Math.abs(other - position) * length;
  return (
    !doc.doors.some(
      (door) =>
        door.wallId === wall.id && gap(door.position) < halfWidth + doorHalfWidth(door.double),
    ) &&
    !doc.windows?.some(
      (window) => window.wallId === wall.id && gap(window.position) < halfWidth + windowHalfWidth,
    )
  );
}

function oppositeMasonryMount(
  doc: LocationDocument,
  kind: PropKind,
  wall: Wall,
  ratio: number,
  offset: number,
  halfWidth: number,
): WallMount | undefined {
  const length = wallLength(wall);
  const dx = wall.end.x - wall.start.x;
  const dy = wall.end.y - wall.start.y;
  const halfThickness = wallThickness(wall) / 2;
  let closest: WallMount | undefined;
  let reach = 0.65;
  for (const other of doc.props) {
    const matches = kind === 'chimney' ? isFireplace(other.kind) : other.kind === 'chimney';
    if (!matches || (other.mount && other.mount.wallId !== wall.id)) continue;
    const relative = subtract(other, wall.start);
    const position = other.mount?.position ?? (relative.x * dx + relative.y * dy) / length ** 2;
    const side = other.mount?.side ?? (cross({ x: dx, y: dy }, relative) < 0 ? -1 : 1);
    const gap = Math.abs(position - ratio) * length;
    if (gap >= reach || offset * side > halfThickness) continue;
    if (!wallItemFits(doc, wall, position, halfWidth)) continue;
    if (!other.mount) {
      // Older fireplaces can pair when their backs already sit near this wall.
      const pose = mountedPropPose(wall, { wallId: wall.id, position, side }, other, other.kind);
      const turn = ((other.rotation - pose.rotation + 540) % 360) - 180;
      if (distance(pose, other) > 0.27 || Math.abs(turn) > 15) continue;
    }
    closest = { wallId: wall.id, position, side: side === 1 ? -1 : 1 };
    reach = gap;
  }
  return closest;
}

export function wallPropOnWall(
  doc: LocationDocument,
  prop: Prop,
  snap: boolean,
  sticky: boolean,
  fits?: (prop: Prop) => boolean,
): Prop | undefined {
  const { kind } = prop;
  const masonry = isWallMasonry(kind);
  const oven = isOven(kind);
  const wallLight = isWallLight(kind);
  const riverGrate = kind === 'river-wall-grate';
  const item =
    (wallLight && kind !== 'wall-torch') ||
    canHangWeapon(kind) ||
    masonry ||
    isWallDecoration(kind) ||
    riverGrate ||
    oven;
  const size = rectangularPropSize(kind);
  if ((!item && !wallLight) || !size) return;
  const scale = propScaleAxes(prop);
  const halfWidth = (size.width * scale.x) / 2;
  let nearest: Prop | undefined;
  let distanceToWall = Math.max(0.65, (size.height * scale.y) / 2 + 0.24);
  for (const wall of doc.walls) {
    if (masonry && !isBuildingWall(wall)) continue;
    const length = wallLength(wall);
    if (riverGrate) {
      for (const position of [0, 1]) {
        const mount: WallMount = { wallId: wall.id, position, side: 1, pastEnd: true };
        const pose = mountedPropPose(wall, mount, prop, kind);
        const gap = distance(prop, pose);
        if (gap >= distanceToWall) continue;
        const candidate = resizedPropPlacement(doc, { ...prop, ...pose, mount }, true);
        if (!candidate || (fits && !fits(candidate))) continue;
        nearest = candidate;
        distanceToWall = gap;
      }
    }
    if (length < halfWidth * 2) continue;
    const dx = wall.end.x - wall.start.x;
    const dy = wall.end.y - wall.start.y;
    const offset = subtract(prop, wall.start);
    const edge = halfWidth / length;
    const ratio = (offset.x * dx + offset.y * dy) / (length * length);
    const signedOffset = cross({ x: dx, y: dy }, offset) / length;
    const gridPosition = snap ? (Math.floor(ratio * length) + 0.5) / length : ratio;
    const aligned =
      masonry && oppositeMasonryMount(doc, kind, wall, ratio, signedOffset, halfWidth);
    const position = aligned ? aligned.position : Math.min(1 - edge, Math.max(edge, gridPosition));
    const gap = item
      ? Math.hypot(
          (position - ratio) * length,
          Math.max(0, Math.abs(signedOffset) - wallThickness(wall) / 2),
        )
      : distance(prop, wallPoint(wall, position));
    if (gap >= distanceToWall || (item && !wallItemFits(doc, wall, position, halfWidth))) continue;
    const side = aligned ? aligned.side : signedOffset < -epsilon ? -1 : 1;
    const mount: WallMount = { wallId: wall.id, position, side };
    let mounted = { ...prop, ...mountedPropPose(wall, mount, prop, prop.kind), mount };
    if (
      !aligned &&
      !inBounds(mounted, limits(doc, propFootprint(mounted))) &&
      Math.abs(signedOffset) <= epsilon
    ) {
      mount.side = side === 1 ? -1 : 1;
      mounted = { ...mounted, ...mountedPropPose(wall, mount, prop, prop.kind) };
    }
    if (!inBounds(mounted, limits(doc, propFootprint(mounted)))) continue;
    if (fits && !fits(mounted)) continue;
    if ((sticky || oven || riverGrate) && !canPlaceProp(doc, mounted)) continue;
    nearest = mounted;
    distanceToWall = gap;
  }
  return nearest;
}

export function curtainOnWindow(
  doc: LocationDocument,
  prop: Prop,
  sticky: boolean,
): Prop | undefined {
  let nearest: Prop | undefined;
  let gap = 0.72;
  for (const window of doc.windows ?? []) {
    const wall = doc.walls.find(({ id }) => id === window.wallId);
    if (!wall) continue;
    const center = wallPoint(wall, window.position);
    const distanceToWindow = distance(prop, center);
    if (distanceToWindow >= gap) continue;
    const across = cross(subtract(wall.end, wall.start), subtract(prop, center));
    const side = across < -epsilon ? -1 : 1;
    if (
      doc.props.some(
        ({ id, mount }) => id !== prop.id && mount?.windowId === window.id && mount.side === side,
      )
    )
      continue;
    const mount: WallMount = {
      windowId: window.id,
      wallId: wall.id,
      position: window.position,
      side,
    };
    const mounted = {
      ...prop,
      ...mountedPropPose(wall, mount, prop, 'curtains'),
      mount,
    };
    if (
      !inBounds(mounted, limits(doc, propFootprint(mounted))) ||
      (sticky && !canPlaceProp(doc, mounted))
    )
      continue;
    gap = distanceToWindow;
    nearest = mounted;
  }
  return nearest;
}

export function stickyPropPosition(
  doc: LocationDocument,
  prop: Prop,
  grid: Point,
  fits?: (point: Point) => boolean,
): Point | undefined {
  const shape = propFootprint(prop);
  const bounds = limits(doc, shape);
  const target = clamp(prop, bounds);
  const free = clamp(grid, bounds);
  const attraction = isStickyStorage(prop.kind) ? storageContactRange : contactRange;
  const obstacles = nearbyObstacles(
    doc,
    prop,
    shape,
    target,
    Math.max(attraction, overlapRange, distance(target, free)),
  );
  const support = isLooseDecoration(prop)
    ? obstacles.find(({ tabletop }) => tabletop?.(target))?.tabletop
    : undefined;
  const valid = (point: Point) =>
    inBounds(point, bounds) &&
    (!fits || fits(point)) &&
    (!support || support(point)) &&
    !blockedBy(point, obstacles);

  const targetClear = valid(target);
  if (support && targetClear) return target;
  let nearest: Point | undefined;
  let aligned: Point | undefined;
  const range = targetClear ? attraction : overlapRange;
  let gap = range;
  const consider = (point: Point, alignment?: Point) => {
    const distanceToTarget = distance(target, point);
    if (distanceToTarget <= gap && valid(point)) {
      gap = distanceToTarget;
      nearest = point;
      aligned =
        alignment &&
        distance(point, alignment) < alignmentRange &&
        distance(target, alignment) <= range &&
        valid(alignment)
          ? alignment
          : undefined;
    }
  };

  for (const { polygon, center } of obstacles) {
    for (const [i, start] of polygon.entries()) {
      const end = polygon[(i + 1) % polygon.length];
      consider(
        nearestOnSegment(target, start, end),
        center && nearestOnSegment(center, start, end),
      );
    }
  }

  if (!targetClear) {
    // A snug corner can be bounded by two obstacles or by an obstacle and the map edge.
    const { left, right, top, bottom } = bounds;
    const boundaries = [
      ...obstacles.map(({ polygon }) => polygon),
      [
        { x: left, y: top },
        { x: right, y: top },
        { x: right, y: bottom },
        { x: left, y: bottom },
      ],
    ];
    for (let i = 0; i < obstacles.length; i++) {
      const a = obstacles[i].polygon;
      for (const [edge, start] of a.entries()) {
        const end = a[(edge + 1) % a.length];
        if (distance(target, nearestOnSegment(target, start, end)) > gap) continue;
        for (let j = i + 1; j < boundaries.length; j++) {
          const b = boundaries[j];
          for (const [otherEdge, otherStart] of b.entries()) {
            const point = intersection(start, end, otherStart, b[(otherEdge + 1) % b.length]);
            if (point) consider(point);
          }
        }
      }
    }
  }

  if (nearest) return aligned ?? nearest;
  if (targetClear) return valid(free) ? free : target;
  return undefined;
}
