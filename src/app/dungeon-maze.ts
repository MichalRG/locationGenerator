import { Lot, pick, Random } from './generation-layout';
import { Direction } from './generation-options';
import { LocationDocument, Point } from './location';

export interface MazeWing {
  chambers: Lot;
  passages: Lot;
  axis: keyof Point;
  direction: 1 | -1;
}

export function mazeWing(doc: LocationDocument, entrance: Direction, random: Random): MazeWing {
  const { width, height } = doc;
  const from = entrance === 'west' || entrance === 'east' ? 'x' : 'y';
  const span = { x: width, y: height };
  const other = from === 'x' ? 'y' : 'x';
  const axis = span[from] >= 18 || span[from] >= span[other] ? from : other;
  const direction =
    axis === from
      ? entrance === 'north' || entrance === 'west'
        ? 1
        : -1
      : random() < 0.5
        ? 1
        : -1;
  const mazeSize = Math.min(
    span[axis] - 4,
    Math.max(4, Math.round(span[axis] * (0.48 + 0.1 * random()))),
  );
  const roomSize = span[axis] - mazeSize;
  const size = axis === 'x' ? 'width' : 'height';
  const whole = { x: 0, y: 0, width, height };
  return {
    axis,
    direction,
    chambers: { ...whole, [axis]: direction === 1 ? 0 : mazeSize, [size]: roomSize },
    passages: { ...whole, [axis]: direction === 1 ? roomSize : 0, [size]: mazeSize },
  };
}

export function mazeMouth({ axis, passages, direction }: MazeWing, beside: Point): Point {
  const size = axis === 'x' ? passages.width : passages.height;
  return { ...beside, [axis]: passages[axis] + (direction === 1 ? 0 : size - 1) };
}

const steps: readonly Point[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

export function carveMaze(
  doc: LocationDocument,
  { passages }: MazeWing,
  root: Point,
  random: Random,
): Point[] {
  const { width, height, terrain } = doc;
  const index = ({ x, y }: Point) => y * width + x;
  const inside = ({ x, y }: Point) =>
    x > 0 &&
    y > 0 &&
    x < width - 1 &&
    y < height - 1 &&
    x >= passages.x &&
    x < passages.x + passages.width &&
    y >= passages.y &&
    y < passages.y + passages.height;
  const seen = new Set([index(root)]);
  const stack = [root];
  const nodes = [root];
  terrain[index(root)] = 'stone';
  // Visit uncarved nodes two tiles apart, leaving a rock tile between parallel passages.
  while (stack.length) {
    const point = stack[stack.length - 1];
    const next = steps
      .map(({ x, y }) => ({ x: point.x + x * 2, y: point.y + y * 2 }))
      .filter((node) => inside(node) && !seen.has(index(node)));
    if (!next.length) {
      stack.pop();
      continue;
    }
    const node = pick(random, next);
    const between = { x: (point.x + node.x) / 2, y: (point.y + node.y) / 2 };
    terrain[index(between)] = terrain[index(node)] = 'stone';
    seen.add(index(node));
    nodes.push(node);
    stack.push(node);
  }
  return nodes
    .slice(1)
    .filter(
      (node) =>
        steps.filter(({ x, y }) => terrain[index({ x: node.x + x, y: node.y + y })] === 'stone')
          .length === 1,
    );
}
