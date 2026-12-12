import type { fenceSprites, topDownFenceSprites } from './imported-prop-catalog';
import { Point, Prop, PropKind, propLayer, propScaleAxes, rectangularPropSize } from './location';

type FenceKind =
  keyof typeof fenceSprites | keyof typeof topDownFenceSprites | 'wooden-fence' | 'stone-fence';
type FenceAnchor = readonly [x: number, y: number, angle: number];

// Positions are relative to the center of the painted sprite. Angles point out of each end.
const fenceAnchors = {
  'wooden-fence': [
    [-0.495, 0, 180],
    [0.495, 0, 0],
  ],
  'stone-fence': [
    [-0.495, 0, 180],
    [0.495, 0, 0],
  ],
  'split-rail-fence': [
    [-0.383, -0.017, 180],
    [0.388, -0.017, 0],
  ],
  'long-split-rail-fence': [
    [-0.427, -0.017, 180],
    [0.436, -0.017, 0],
  ],
  'split-rail-fence-corner': [
    [-0.35, 0.262, 180],
    [0.301, -0.433, 270],
  ],
  'wooden-gate': [
    [-0.367, 0, 180],
    [0.348, 0, 0],
  ],
  'wattle-fence': [
    [-0.407, -0.006, 180],
    [0.402, -0.006, 0],
  ],
  'long-wattle-fence': [
    [-0.436, -0.002, 180],
    [0.456, -0.002, 0],
  ],
  'wattle-fence-corner': [
    [-0.323, 0.175, 180],
    [0.319, -0.438, 270],
  ],
  'wattle-gate': [
    [-0.38, -0.024, 180],
    [0.371, -0.024, 0],
  ],
  'fieldstone-fence': [
    [-0.469, -0.059, 180],
    [0.457, -0.059, 0],
  ],
  'long-fieldstone-fence': [
    [-0.47, -0.062, 180],
    [0.469, -0.062, 0],
  ],
  'fieldstone-fence-corner': [
    [-0.445, 0.227, 180],
    [0.319, -0.443, 270],
  ],
  'stone-post-gate': [
    [-0.4, -0.086, 180],
    [0.395, -0.086, 0],
  ],
  'picket-fence': [
    [-0.429, -0.013, 180],
    [0.442, -0.013, 0],
  ],
  'long-picket-fence': [
    [-0.467, -0.032, 180],
    [0.463, -0.032, 0],
  ],
  'picket-fence-corner': [
    [-0.388, 0.162, 180],
    [0.307, -0.445, 270],
  ],
  'double-picket-gate': [
    [-0.378, -0.093, 180],
    [0.383, -0.093, 0],
  ],
  'timber-rail-fence': [
    [-0.3431, -0.0612, 180],
    [0.3438, -0.0612, 0],
  ],
  'long-timber-rail-fence': [
    [-0.4349, -0.0274, 180],
    [0.431, -0.0274, 0],
  ],
  'upright-timber-rail': [
    [0.01, -0.3236, 270],
    [0.0287, 0.3412, 90],
  ],
  'timber-rail-corner': [
    [0.3182, -0.3214, 0],
    [-0.3112, 0.342, 90],
  ],
  'timber-fence-enclosure': [
    [-0.4211, 0.3923, 90],
    [0.4279, 0.3923, 90],
  ],
  'timber-fence-junction': [
    [-0.3925, -0.3182, 180],
    [0.3904, -0.3111, 0],
    [-0.001, 0.316, 90],
  ],
  'extended-timber-gate': [
    [-0.4136, -0.1308, 180],
    [0.4099, -0.1308, 0],
  ],
  'timber-gate': [
    [-0.3647, -0.1593, 180],
    [0.3625, -0.1593, 0],
  ],
  'cross-braced-timber-fence': [
    [-0.3837, -0.1593, 180],
    [0.3813, -0.1593, 0],
  ],
  'woven-timber-fence': [
    [-0.3927, -0.1593, 180],
    [0.3783, -0.1593, 0],
  ],
  'double-timber-gate': [
    [-0.3851, -0.1497, 180],
    [0.3801, -0.1497, 0],
  ],
  'open-timber-gate': [
    [-0.39, -0.0469, 180],
    [0.3938, -0.0469, 0],
  ],
  'double-rail-fence': [
    [-0.3407, -0.1437, 180],
    [0.3307, -0.1437, 0],
  ],
  'rising-braced-fence': [
    [-0.3199, -0.1741, 180],
    [0.2999, -0.1741, 0],
  ],
  'long-diagonal-braced-fence': [
    [-0.3512, -0.1482, 180],
    [0.3567, -0.1323, 0],
  ],
  'short-diagonal-braced-fence': [
    [-0.3068, -0.1456, 180],
    [0.3251, -0.1456, 0],
  ],
  'open-woven-timber-gate': [
    [-0.3729, -0.1598, 180],
    [0.3563, -0.1598, 0],
  ],
} as const satisfies Record<FenceKind, readonly FenceAnchor[]>;

interface FenceEnd extends Point {
  id: string;
  angle: number;
}

const snapDistance = 0.53;
const maxSnapTurn = 22.5;
const joinedDistance = 0.04;

export function isFence(kind: PropKind): kind is FenceKind {
  return Object.hasOwn(fenceAnchors, kind);
}

const fenceReplacements = {
  'wooden-fence': 'timber-rail-fence',
  'split-rail-fence': 'timber-rail-fence',
  'long-split-rail-fence': 'long-timber-rail-fence',
  'split-rail-fence-corner': 'timber-rail-corner',
  'wooden-gate': 'timber-gate',
  'wattle-fence': 'woven-timber-fence',
  'long-wattle-fence': 'woven-timber-fence',
  'wattle-fence-corner': 'timber-rail-corner',
  'wattle-gate': 'timber-gate',
  'picket-fence': 'double-rail-fence',
  'long-picket-fence': 'long-timber-rail-fence',
  'picket-fence-corner': 'timber-rail-corner',
  'double-picket-gate': 'double-timber-gate',
} as const satisfies Partial<Record<FenceKind, keyof typeof topDownFenceSprites>>;

export function isReplacedFence(kind: PropKind): kind is keyof typeof fenceReplacements {
  return Object.hasOwn(fenceReplacements, kind);
}

export function replacementFenceArt(kind: PropKind) {
  if (!isReplacedFence(kind)) return;
  const replacement = fenceReplacements[kind];
  const [from, to] = fenceAnchors[replacement];
  const [start, end] = fenceAnchors[kind];
  const old = rectangularPropSize(kind)!;
  const size = rectangularPropSize(replacement)!;
  // Align the replacement artwork with the connection points of saved fences.
  const flip = from[2] === start[2] ? 1 : -1;
  const scaleX = ((end[0] - start[0]) * old.width) / ((to[0] - from[0]) * size.width);
  const scaleY =
    from[1] === to[1]
      ? Math.abs(scaleX) * flip
      : ((end[1] - start[1]) * old.height) / ((to[1] - from[1]) * size.height);
  return {
    kind: replacement,
    scaleX,
    scaleY,
    x: start[0] * old.width - from[0] * size.width * scaleX,
    y: start[1] * old.height - from[1] * size.height * scaleY,
  };
}

export function straightFenceSpan(
  kind: 'timber-rail-fence' | 'long-timber-rail-fence' | 'timber-gate',
  start: Point,
  end: Point,
): Point & { rotation: number; scale: number } {
  const [left, right] = fenceAnchors[kind];
  const { width, height } = rectangularPropSize(kind)!;
  const bearing = (Math.atan2(end.y - start.y, end.x - start.x) * 180) / Math.PI;
  const scale = Math.hypot(end.x - start.x, end.y - start.y) / ((right[0] - left[0]) * width);
  const offset = rotateOffset(left[0] * width * scale, left[1] * height * scale, bearing);
  return { x: start.x - offset.x, y: start.y - offset.y, rotation: (bearing + 360) % 360, scale };
}

function rotateOffset(x: number, y: number, degrees: number): Point {
  const angle = (degrees * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}

export function fenceEnds(prop: Prop): FenceEnd[] {
  if (!isFence(prop.kind)) return [];
  const { width, height } = rectangularPropSize(prop.kind)!;
  const scale = propScaleAxes(prop);
  return fenceAnchors[prop.kind].map(([x, y, angle]) => {
    const offset = rotateOffset(x * width * scale.x, y * height * scale.y, prop.rotation);
    const angleRadians = (angle * Math.PI) / 180;
    const stretchedAngle =
      scale.x === scale.y
        ? angle
        : (Math.atan2(Math.sin(angleRadians) * scale.y, Math.cos(angleRadians) * scale.x) * 180) /
          Math.PI;
    return {
      id: prop.id,
      x: prop.x + offset.x,
      y: prop.y + offset.y,
      angle: stretchedAngle + prop.rotation,
    };
  });
}

function gap(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function turnToJoin(from: FenceEnd, to: FenceEnd): number {
  const difference = (to.angle - from.angle) % 360;
  return ((difference + 360) % 360) - 180;
}

function endsJoined(a: FenceEnd, b: FenceEnd): boolean {
  return a.id !== b.id && gap(a, b) <= joinedDistance && Math.abs(turnToJoin(a, b)) <= 1;
}

export function fencesJoined(a: Prop, b: Prop): boolean {
  if (!isFence(a.kind) || !isFence(b.kind) || propLayer(a) !== propLayer(b)) return false;
  const ends = fenceEnds(b);
  return fenceEnds(a).some((end) => ends.some((other) => endsJoined(end, other)));
}

export function fenceJoin(
  props: readonly Prop[],
  moving: Prop,
  canJoin: (candidate: Prop) => boolean,
): Prop | undefined {
  if (!isFence(moving.kind)) return;
  const layer = propLayer(moving);
  const targets = props.flatMap((prop) =>
    prop.id !== moving.id && propLayer(prop) === layer ? fenceEnds(prop) : [],
  );
  let closest: Prop | undefined;
  let distance = snapDistance;

  for (const end of fenceEnds(moving)) {
    for (const target of targets) {
      const separation = gap(end, target);
      if (separation >= distance) continue;
      const turn = turnToJoin(end, target);
      if (Math.abs(turn) > maxSnapTurn || targets.some((other) => endsJoined(target, other)))
        continue;
      const offset = rotateOffset(end.x - moving.x, end.y - moving.y, turn);
      const candidate = {
        ...moving,
        x: target.x - offset.x,
        y: target.y - offset.y,
        rotation: (moving.rotation + turn + 360) % 360,
      };
      if (!canJoin(candidate)) continue;
      closest = candidate;
      distance = separation;
    }
  }
  return closest;
}
