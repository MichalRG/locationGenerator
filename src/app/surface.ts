import Konva from 'konva/lib/Core';
import { paintDoor, paintProp, painter, tracePropOutline } from './art';
import { traceFloor } from './floor-art';
import { ambientDarkness } from './lighting';
import {
  Door,
  FloorRegion,
  LocationDocument,
  MapWindow,
  Point,
  Prop,
  Room,
  Selection,
  Wall,
  doorHalfWidth,
  wallPoint,
  windowHalfWidth,
} from './location';
import { resizeFrame, resizeHandles } from './prop-resize';
import { SelectionBox } from './selection';
import { paintWall, paintWindow } from './wall-art';

export interface Preview {
  floor?: FloorRegion;
  room?: Room;
  wall?: Wall;
  wallJoint?: Point;
  prop?: { pose: Prop; blocked: boolean };
  door?: { door: Door; wall: Wall };
  window?: { window: MapWindow; wall: Wall };
  cursor?: { point: Point; size: number };
  roundCursor?: { center: Point; radius: number };
  marquee?: SelectionBox;
}

export class MapSurface {
  private stage: Konva.Stage;
  private layer = new Konva.Layer({ listening: false });
  private lightLayer = new Konva.Layer({ listening: false });
  private readonly paint = painter();
  private readonly reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  private animation?: number;
  private lightTime?: number;
  private origin: Point = { x: 0, y: 0 };
  private baseScale = 1;
  zoom = 1;
  grid = true;
  preview: Preview = {};
  selections: Selection[] = [];
  resizeSelection = false;

  constructor(
    host: HTMLDivElement,
    public doc: LocationDocument,
  ) {
    this.stage = new Konva.Stage({
      container: host,
      width: host.clientWidth,
      height: host.clientHeight,
    });
    const scene = new Konva.Shape({
      sceneFunc: (context) => {
        const ctx = context._context;
        ctx.save();
        ctx.translate(this.origin.x, this.origin.y);
        ctx.scale(this.scale, this.scale);
        ctx.fillStyle = '#30362d';
        ctx.shadowColor = '#070a08';
        ctx.shadowBlur = 18 * Konva.pixelRatio;
        ctx.fillRect(0, 0, this.doc.width, this.doc.height);
        ctx.shadowBlur = 0;
        const ghost = this.preview.prop;
        this.paint.base(ctx, this.doc, ghost && !ghost.blocked ? ghost.pose : undefined);
        ctx.restore();
      },
    });
    const lighting = new Konva.Shape({
      sceneFunc: (context) => {
        const ctx = context._context;
        ctx.save();
        ctx.translate(this.origin.x, this.origin.y);
        ctx.scale(this.scale, this.scale);
        if (ambientDarkness(this.doc) || this.doc.shadows || this.paint.hasLights(this.doc)) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, this.doc.width, this.doc.height);
          ctx.clip();
          // Multiply into a copy of the cached base so flicker never repaints terrain or props.
          ctx.drawImage(
            this.layer.getCanvas()._canvas,
            -this.origin.x / this.scale,
            -this.origin.y / this.scale,
            this.stage.width() / this.scale,
            this.stage.height() / this.scale,
          );
          ctx.restore();
        }
        this.paint.effects(ctx, this.doc, this.grid, this.lightTime);
        ctx.strokeStyle = '#c9ca975e';
        ctx.lineWidth = 0.042;
        ctx.strokeRect(0, 0, this.doc.width, this.doc.height);
        this.drawOverlay(ctx);
        ctx.restore();
      },
    });
    this.stage.add(this.layer, this.lightLayer);
    this.layer.add(scene);
    this.lightLayer.add(lighting);
    this.reduceMotion.addEventListener('change', this.drawForMotionPreference);
    this.fit();
  }

  get scale(): number {
    return this.baseScale * this.zoom;
  }

  resize(width: number, height: number): void {
    if (!width || !height) return;
    this.stage.size({ width, height });
    this.fit();
  }

  fit(): void {
    this.zoom = 1;
    this.baseScale = Math.min(
      Math.max(100, this.stage.width() - 112) / this.doc.width,
      Math.max(80, this.stage.height() - 115) / this.doc.height,
      31,
    );
    this.origin = {
      x: (this.stage.width() - this.doc.width * this.scale) / 2,
      y: (this.stage.height() - this.doc.height * this.scale) / 2,
    };
    this.draw();
  }

  at(point: Point): Point {
    return { x: (point.x - this.origin.x) / this.scale, y: (point.y - this.origin.y) / this.scale };
  }

  zoomBy(factor: number, anchor = { x: this.stage.width() / 2, y: this.stage.height() / 2 }): void {
    const point = this.at(anchor);
    this.zoom = Math.max(0.35, Math.min(7, this.zoom * factor));
    this.origin = { x: anchor.x - point.x * this.scale, y: anchor.y - point.y * this.scale };
    this.draw();
  }

  pan(x: number, y: number): void {
    this.origin.x += x;
    this.origin.y += y;
    this.draw();
  }

  draw(): void {
    this.layer.batchDraw();
    if (this.reduceMotion.matches || !this.paint.animates(this.doc)) {
      if (this.animation !== undefined) cancelAnimationFrame(this.animation);
      this.animation = this.lightTime = undefined;
    } else if (this.animation === undefined) {
      this.animation = requestAnimationFrame(this.animateLight);
    }
    this.lightLayer.batchDraw();
  }

  private readonly drawForMotionPreference = () => this.draw();

  private readonly animateLight = (timestamp: number): void => {
    const time = timestamp / 1000;
    if (this.lightTime === undefined || time - this.lightTime >= 1 / 35) {
      this.lightTime = time;
      this.lightLayer.draw();
    }
    this.animation = requestAnimationFrame(this.animateLight);
  };

  destroy(): void {
    if (this.animation !== undefined) cancelAnimationFrame(this.animation);
    this.reduceMotion.removeEventListener('change', this.drawForMotionPreference);
    this.stage.destroy();
  }

  exportPng(grid: boolean): Promise<Blob> {
    const canvas = document.createElement('canvas');
    canvas.width = this.doc.width * this.doc.cellSize;
    canvas.height = this.doc.height * this.doc.cellSize;
    const context = canvas.getContext('2d');
    if (!context) return Promise.reject(new Error('Could not allocate an export canvas.'));
    context.scale(this.doc.cellSize, this.doc.cellSize);
    this.paint.base(context, this.doc);
    this.paint.effects(context, this.doc, grid);
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Could not create the PNG.'))),
        'image/png',
      );
    });
  }

  private drawOverlay(ctx: CanvasRenderingContext2D): void {
    const { doc, selections, preview } = this;
    const selection = selections.length === 1 ? selections[0] : undefined;
    const resizable =
      this.resizeSelection && selection?.kind === 'props'
        ? doc.props.find(({ id }) => id === selection.id)
        : undefined;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, doc.width, doc.height);
    ctx.clip();
    ctx.strokeStyle = '#f4d18c';
    ctx.fillStyle = '#f4d18c26';
    ctx.lineWidth = 1.6 / this.scale;
    const frame = (x: number, y: number, width: number, height: number) => {
      ctx.fillRect(x, y, width, height);
      ctx.strokeRect(x, y, width, height);
    };
    const segment = (start: Point, end: Point) => {
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
    };
    const ring = (point: Point, radius: number) => {
      ctx.beginPath();
      ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    };
    if (selections.length) {
      const selected = new Set(selections.map(({ kind, id }) => kind + ':' + id));
      for (const prop of doc.props) {
        if (prop !== resizable && selected.has('props:' + prop.id)) {
          tracePropOutline(ctx, prop, 0.08);
          ctx.stroke();
        }
      }
      const walls = new Map<string, Wall>();
      for (const wall of doc.walls) {
        walls.set(wall.id, wall);
        if (selected.has('walls:' + wall.id)) segment(wall.start, wall.end);
      }
      for (const door of doc.doors) {
        const wall = walls.get(door.wallId);
        if (wall && selected.has('doors:' + door.id))
          ring(wallPoint(wall, door.position), doorHalfWidth(door.double) + 0.11);
      }
      for (const window of doc.windows ?? []) {
        const wall = walls.get(window.wallId);
        if (wall && selected.has('windows:' + window.id))
          ring(wallPoint(wall, window.position), windowHalfWidth + 0.11);
      }
      for (const room of doc.rooms) {
        if (!selected.has('rooms:' + room.id)) continue;
        if (room.outline) {
          traceFloor(ctx, { outline: room.outline, holes: [] });
          ctx.stroke();
        } else frame(room.x, room.y, room.width, room.height);
      }
      for (const floor of doc.floors ?? []) {
        if (selected.has('floors:' + floor.id)) {
          traceFloor(ctx, floor);
          ctx.stroke();
        }
      }
    }
    ctx.setLineDash([0.13, 0.09]);
    if (preview.marquee) {
      const { x, y, width, height } = preview.marquee;
      frame(x, y, width, height);
    }
    if (preview.roundCursor) ring(preview.roundCursor.center, preview.roundCursor.radius);
    if (preview.floor) {
      traceFloor(ctx, preview.floor);
      ctx.fill('evenodd');
      ctx.stroke();
    }
    if (preview.room)
      frame(preview.room.x, preview.room.y, preview.room.width, preview.room.height);
    if (preview.wall) {
      ctx.save();
      ctx.globalAlpha = 0.65;
      paintWall(ctx, preview.wall);
      ctx.restore();
      segment(preview.wall.start, preview.wall.end);
    }
    if (preview.wallJoint) {
      ctx.setLineDash([]);
      ring(preview.wallJoint, 5 / this.scale);
    }
    if (preview.cursor)
      frame(
        preview.cursor.point.x,
        preview.cursor.point.y,
        preview.cursor.size,
        preview.cursor.size,
      );
    if (preview.prop && (preview.prop.blocked || preview.prop.pose.kind === 'ceiling-lamp')) {
      const { pose, blocked } = preview.prop;
      if (blocked) {
        ctx.globalAlpha = 0.38;
        paintProp(ctx, pose);
        ctx.globalAlpha = 1;
        ctx.setLineDash([]);
      }
      ctx.strokeStyle = blocked ? '#ef9d86' : '#f4d18c';
      tracePropOutline(ctx, pose, 0.06);
      ctx.stroke();
    }
    if (preview.door) {
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.8;
      paintDoor(ctx, preview.door.door, preview.door.wall);
    }
    if (preview.window) {
      ctx.setLineDash([]);
      ctx.globalAlpha = 0.8;
      paintWindow(ctx, preview.window.window, preview.window.wall);
    }
    ctx.restore();
    if (resizable) this.drawResizeFrame(ctx, resizable);
  }

  private drawResizeFrame(ctx: CanvasRenderingContext2D, prop: Prop): void {
    const frame = resizeFrame(prop, this.scale);
    const handleSize = 6 / this.scale;
    ctx.save();
    ctx.translate(prop.x, prop.y);
    ctx.rotate((prop.rotation * Math.PI) / 180);
    ctx.strokeStyle = '#f4d18c';
    ctx.lineWidth = 1.4 / this.scale;
    ctx.strokeRect(-frame.x, -frame.y, frame.x * 2, frame.y * 2);
    ctx.fillStyle = '#282d24';
    for (const handle of resizeHandles) {
      const x = handle.x * frame.x - handleSize / 2;
      const y = handle.y * frame.y - handleSize / 2;
      ctx.fillRect(x, y, handleSize, handleSize);
      ctx.strokeRect(x, y, handleSize, handleSize);
    }
    ctx.restore();
  }
}
