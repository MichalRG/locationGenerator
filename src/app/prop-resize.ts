import { propOutlineRadius } from './art';
import {
  maxPropScale,
  minPropScale,
  Point,
  Prop,
  propScaleAxes,
  rectangularPropSize,
} from './location';

type Edge = -1 | 0 | 1;
export interface ResizeHandle {
  x: Edge;
  y: Edge;
}

export const resizeHandles: readonly ResizeHandle[] = [
  { x: -1, y: -1 },
  { x: 0, y: -1 },
  { x: 1, y: -1 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
  { x: -1, y: 1 },
  { x: 0, y: 1 },
  { x: 1, y: 1 },
];

function propSize(prop: Prop): { width: number; height: number } {
  const radius = propOutlineRadius(prop.kind);
  return radius === undefined
    ? rectangularPropSize(prop.kind)!
    : { width: radius * 2, height: radius * 2 };
}

function rotate({ x, y }: Point, degrees: number): Point {
  const angle = (degrees * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}

export function resizeFrame(prop: Prop, pixelsPerTile: number): Point {
  const { width, height } = propSize(prop);
  const scale = propScaleAxes(prop);
  return {
    x: Math.max(12 / pixelsPerTile, (width * scale.x) / 2 + 3 / pixelsPerTile),
    y: Math.max(12 / pixelsPerTile, (height * scale.y) / 2 + 3 / pixelsPerTile),
  };
}

export function resizeHandleAt(
  prop: Prop,
  point: Point,
  pixelsPerTile: number,
): ResizeHandle | undefined {
  const local = rotate({ x: point.x - prop.x, y: point.y - prop.y }, -prop.rotation);
  const frame = resizeFrame(prop, pixelsPerTile);
  const tolerance = 5 / pixelsPerTile;
  if (Math.abs(local.x) > frame.x + tolerance || Math.abs(local.y) > frame.y + tolerance) return;
  const edge = (value: number, halfSize: number): Edge =>
    Math.abs(value) < halfSize - tolerance ? 0 : value < 0 ? -1 : 1;
  const x = edge(local.x, frame.x);
  const y = edge(local.y, frame.y);
  return x || y ? { x, y } : undefined;
}

export function resizeCursor(prop: Prop, handle: ResizeHandle): string {
  const angle = (Math.atan2(handle.y, handle.x) / Math.PI) * 180 + prop.rotation;
  const direction = ((Math.round(angle / 45) % 4) + 4) % 4;
  return ['ew-resize', 'nwse-resize', 'ns-resize', 'nesw-resize'][direction];
}

export function clampPropScale(scale: number): number {
  return Math.max(minPropScale, Math.min(maxPropScale, scale));
}

export function resizeProp(prop: Prop, handle: ResizeHandle, start: Point, end: Point): Prop {
  const { width, height } = propSize(prop);
  const scale = propScaleAxes(prop);
  const delta = rotate({ x: end.x - start.x, y: end.y - start.y }, -prop.rotation);
  const x = clampPropScale(scale.x + (handle.x * delta.x) / width);
  const y = clampPropScale(scale.y + (handle.y * delta.y) / height);
  const offset = rotate(
    {
      x: (handle.x * width * (x - scale.x)) / 2,
      y: (handle.y * height * (y - scale.y)) / 2,
    },
    prop.rotation,
  );
  return {
    ...prop,
    x: prop.x + offset.x,
    y: prop.y + offset.y,
    scaleX: x === (prop.scale ?? 1) ? undefined : x,
    scaleY: y === (prop.scale ?? 1) ? undefined : y,
  };
}
