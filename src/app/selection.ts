import { hitsDoor, hitsProp, propOutlineRadius, segmentDistance } from './art';
import { hitsFloor, hitsRoom } from './floors';
import {
  LocationDocument,
  MapLayer,
  Point,
  Selection,
  Wall,
  WallOpening,
  doorHalfWidth,
  doorLeaves,
  rectangularPropSize,
  propLayer,
  propScaleAxes,
  shutterLeaves,
  wallAngle,
  wallPoint,
  wallThickness,
  windowHalfWidth,
} from './location';
import { hitsWindow } from './wall-art';
import { propPaintOrder } from './placement';
import { hitsStairFlight, stairFlights } from './stairs';

export interface SelectionBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function selectionBox(start: Point, end: Point): SelectionBox {
  return {
    x: Math.min(start.x, end.x),
    y: Math.min(start.y, end.y),
    width: Math.abs(start.x - end.x),
    height: Math.abs(start.y - end.y),
  };
}

export function sameSelection(a: Selection, b: Selection): boolean {
  return a.kind === b.kind && a.id === b.id;
}

export function selectionAt(
  doc: LocationDocument,
  point: Point,
  only?: MapLayer,
): Selection | undefined {
  for (const kind of [...doc.layers].reverse()) {
    if (only && kind !== only) continue;
    switch (kind) {
      case 'ground-props':
      case 'overhead':
      case 'props': {
        const props = doc.props.filter((prop) => propLayer(prop) === kind);
        const flights = stairFlights(props);
        const match = propPaintOrder(props).findLast((prop) => {
          if (hitsProp(point, prop)) return true;
          const flight = flights.get(prop.id);
          return flight?.ids[0] === prop.id && hitsStairFlight(point, flight);
        });
        if (match) return { kind: 'props', id: match.id };
        break;
      }
      case 'doors': {
        const window = doc.windows?.findLast((item) => {
          const wall = doc.walls.find(({ id }) => id === item.wallId);
          return wall && hitsWindow(point, item, wall);
        });
        if (window) return { kind: 'windows', id: window.id };
        const match = doc.doors.findLast((door) => {
          const wall = doc.walls.find((item) => item.id === door.wallId);
          return wall && hitsDoor(point, door, wall);
        });
        if (match) return { kind, id: match.id };
        break;
      }
      case 'walls': {
        const match = doc.walls.findLast(
          (wall) => segmentDistance(point, wall.start, wall.end) < wallThickness(wall) / 2 + 0.095,
        );
        if (match) return { kind, id: match.id };
        break;
      }
      case 'rooms': {
        const match = doc.rooms.findLast((room) => hitsRoom(room, point));
        if (match) return { kind, id: match.id };
        break;
      }
      case 'terrain': {
        const match = doc.floors?.findLast((floor) => hitsFloor(floor, point));
        if (match) return { kind: 'floors', id: match.id };
        break;
      }
    }
  }
  return undefined;
}

function centeredBox(
  center: Point,
  halfWidth: number,
  halfHeight: number,
  angle = 0,
): SelectionBox {
  const x = Math.abs(Math.cos(angle)) * halfWidth + Math.abs(Math.sin(angle)) * halfHeight;
  const y = Math.abs(Math.sin(angle)) * halfWidth + Math.abs(Math.cos(angle)) * halfHeight;
  return { x: center.x - x, y: center.y - y, width: x * 2, height: y * 2 };
}

export function selectionsInBox(
  doc: LocationDocument,
  box: SelectionBox,
  only?: MapLayer,
): Selection[] {
  const found: Selection[] = [];
  const add = (
    kind: Selection['kind'],
    id: string,
    area: SelectionBox,
    layer: MapLayer = kind === 'floors' ? 'terrain' : kind === 'windows' ? 'doors' : kind,
  ) => {
    if (only && layer !== only) return;
    const epsilon = 1e-6;
    if (
      Math.max(0, area.x) >= box.x - epsilon &&
      Math.max(0, area.y) >= box.y - epsilon &&
      Math.min(doc.width, area.x + area.width) <= box.x + box.width + epsilon &&
      Math.min(doc.height, area.y + area.height) <= box.y + box.height + epsilon
    ) {
      found.push({ kind, id });
    }
  };

  for (const prop of doc.props) {
    const scale = propScaleAxes(prop);
    const angle = (prop.rotation * Math.PI) / 180;
    const radius = propOutlineRadius(prop.kind);
    const size = rectangularPropSize(prop.kind);
    if (radius !== undefined) {
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const halfWidth = radius * Math.hypot(scale.x * cos, scale.y * sin);
      const halfHeight = radius * Math.hypot(scale.x * sin, scale.y * cos);
      add('props', prop.id, centeredBox(prop, halfWidth, halfHeight), propLayer(prop));
    } else if (size) {
      add(
        'props',
        prop.id,
        centeredBox(prop, (size.width * scale.x) / 2, (size.height * scale.y) / 2, angle),
        propLayer(prop),
      );
    }
  }
  for (const room of doc.rooms) add('rooms', room.id, room);
  for (const floor of doc.floors ?? []) {
    const xs = floor.outline.map(({ x }) => x);
    const ys = floor.outline.map(({ y }) => y);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    add('floors', floor.id, { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y });
  }
  const walls = new Map<string, Wall>();
  for (const wall of doc.walls) {
    walls.set(wall.id, wall);
    const line = selectionBox(wall.start, wall.end);
    const radius = wallThickness(wall) / 2;
    add(
      'walls',
      wall.id,
      centeredBox(
        { x: line.x + line.width / 2, y: line.y + line.height / 2 },
        line.width / 2 + radius,
        line.height / 2 + radius,
      ),
    );
  }
  const addOpening = (
    kind: 'doors' | 'windows',
    opening: WallOpening,
    halfWidth: number,
    leaves: (wall: Wall) => { hinge: Point; tip: Point }[],
  ) => {
    const wall = walls.get(opening.wallId);
    if (!wall) return;
    const center = wallPoint(wall, opening.position);
    const radius = wallThickness(wall) / 2;
    const angle = wallAngle(wall);
    const frame = centeredBox(center, halfWidth, radius, angle);
    const leafPoints = leaves(wall)
      .flatMap(({ hinge, tip }) => [hinge, tip])
      .map(({ x, y }) => ({
        x: center.x + x * Math.cos(angle) - y * Math.sin(angle),
        y: center.y + x * Math.sin(angle) + y * Math.cos(angle),
      }));
    const x = Math.min(frame.x, ...leafPoints.map((point) => point.x));
    const y = Math.min(frame.y, ...leafPoints.map((point) => point.y));
    add(kind, opening.id, {
      x,
      y,
      width: Math.max(frame.x + frame.width, ...leafPoints.map((point) => point.x)) - x,
      height: Math.max(frame.y + frame.height, ...leafPoints.map((point) => point.y)) - y,
    });
  };
  for (const door of doc.doors)
    addOpening('doors', door, doorHalfWidth(door.double), () => doorLeaves(door));
  for (const window of doc.windows ?? [])
    addOpening('windows', window, windowHalfWidth, (wall) =>
      window.material === 'wood' ? shutterLeaves(window, wall) : [],
    );
  return found;
}

export function removeFeatures(
  doc: LocationDocument,
  selections: readonly Selection[],
): LocationDocument {
  const ids = new Map<Selection['kind'], Set<string>>();
  for (const { kind, id } of selections) {
    const selected = ids.get(kind) ?? new Set<string>();
    selected.add(id);
    ids.set(kind, selected);
  }
  const removed = (kind: Selection['kind'], id: string) => ids.get(kind)?.has(id) ?? false;
  const wallIds = ids.get('walls');
  const windowIds = ids.get('windows');
  return {
    ...doc,
    ...(ids.has('floors') && { floors: doc.floors?.filter(({ id }) => !removed('floors', id)) }),
    ...(ids.has('rooms') && { rooms: doc.rooms.filter(({ id }) => !removed('rooms', id)) }),
    ...(wallIds && { walls: doc.walls.filter(({ id }) => !wallIds.has(id)) }),
    ...((wallIds || ids.has('doors')) && {
      doors: doc.doors.filter(({ id, wallId }) => !removed('doors', id) && !wallIds?.has(wallId)),
    }),
    ...((wallIds || ids.has('windows')) && {
      windows: doc.windows?.filter(
        ({ id, wallId }) => !removed('windows', id) && !wallIds?.has(wallId),
      ),
    }),
    ...((wallIds || windowIds || ids.has('props')) && {
      props: doc.props.filter(
        ({ id, mount }) =>
          !removed('props', id) &&
          !(mount && wallIds?.has(mount.wallId)) &&
          !(mount?.windowId && windowIds?.has(mount.windowId)),
      ),
    }),
  };
}
