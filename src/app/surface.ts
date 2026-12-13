import { RiverFlowPath } from './location';
import Konva from 'konva/lib/Core';
import { paintDoor, paintProp, painter, tracePropOutline } from './art';
import { boundedCanvasDensity, maxCanvasPixels } from './canvas-limits';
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
  isUndergroundLocation,
  wallPoint,
  windowHalfWidth,
} from './location';
import { resizeFrame, resizeHandles } from './prop-resize';
import { loadMapSprites, loadPropSprite } from './prop-sprites';
import { SelectionBox } from './selection';
import { paintWall, paintWindow } from './wall-art';

export interface Preview {
  waterGuidance?: {
    paths: RiverFlowPath[];
    draft?: Point[];
    selected?: string;
    inactive: string[];
    missing: Point[];
  };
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
  private overlayLayer = new Konva.Layer({ listening: false });
  private readonly paint = painter();
  private readonly reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  private frame?: number;
  private lightTime?: number;
  private waterTime?: number;
  private baseDirty = true;
  private effectsDirty = true;
  private overlayDirty = true;
  private drawnDoc?: LocationDocument;
  private drawnLower?: LocationDocument;
  private lowerImageDoc?: LocationDocument;
  private lowerImage?: HTMLCanvasElement;
  private lowerPainter?: ReturnType<typeof painter>;
  private drawnGhost?: Prop;
  private drawnGrid?: boolean;
  private mapSprites = new Set<Promise<void>>();
  private previewSprite?: Promise<void>;
  private readonly watchedSprites = new WeakSet<Promise<void>>();
  private destroyed = false;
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
    public lowerLevel?: LocationDocument,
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
        this.paintMap(
          ctx,
          this.doc,
          this.drawnLower,
          this.ghost,
          this.waterTime,
          this.scale * Konva.pixelRatio,
        );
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
        ctx.restore();
      },
    });
    const overlay = new Konva.Shape({
      sceneFunc: (context) => {
        const ctx = context._context;
        ctx.save();
        ctx.translate(this.origin.x, this.origin.y);
        ctx.scale(this.scale, this.scale);
        this.drawOverlay(ctx);
        ctx.restore();
      },
    });
    this.stage.add(this.layer, this.lightLayer, this.overlayLayer);
    this.layer.add(scene);
    this.lightLayer.add(lighting);
    this.overlayLayer.add(overlay);
    this.reduceMotion.addEventListener('change', this.drawForMotionPreference);
    this.fit();
  }

  get scale(): number {
    return this.baseScale * this.zoom;
  }

  private get ghost(): Prop | undefined {
    return this.preview.prop?.blocked ? undefined : this.preview.prop?.pose;
  }

  private get visibleLowerLevel(): LocationDocument | undefined {
    return this.lowerLevel &&
      this.doc.terrain.includes('void') &&
      !isUndergroundLocation(this.doc) &&
      !isUndergroundLocation(this.lowerLevel)
      ? this.lowerLevel
      : undefined;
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
    this.draw(true);
  }

  at(point: Point): Point {
    return { x: (point.x - this.origin.x) / this.scale, y: (point.y - this.origin.y) / this.scale };
  }

  reveal(point: Point): void {
    const width = this.stage.width();
    const height = this.stage.height();
    const x = this.origin.x + point.x * this.scale;
    const y = this.origin.y + point.y * this.scale;
    if (x >= 0 && x <= width && y >= 0 && y <= height) return;
    this.pan(width / 2 - x, height / 2 - y);
  }

  zoomBy(factor: number, anchor = { x: this.stage.width() / 2, y: this.stage.height() / 2 }): void {
    const point = this.at(anchor);
    this.zoom = Math.max(0.35, Math.min(7, this.zoom * factor));
    this.origin = { x: anchor.x - point.x * this.scale, y: anchor.y - point.y * this.scale };
    this.draw(true);
  }

  pan(x: number, y: number): void {
    this.origin.x += x;
    this.origin.y += y;
    this.draw(true);
  }

  draw(cameraChanged = false): void {
    const lower = this.visibleLowerLevel;
    if (this.doc.props !== this.drawnDoc?.props || lower?.props !== this.drawnLower?.props) {
      this.mapSprites = loadMapSprites(this.doc.props);
      if (lower) for (const pending of loadMapSprites(lower.props)) this.mapSprites.add(pending);
      for (const pending of this.mapSprites) this.watchSprite(pending);
    }
    const previewKind = this.preview.prop?.pose.kind;
    this.previewSprite = previewKind ? loadPropSprite(previewKind) : undefined;
    if (this.previewSprite) this.watchSprite(this.previewSprite);

    this.baseDirty ||=
      cameraChanged ||
      this.doc !== this.drawnDoc ||
      lower !== this.drawnLower ||
      this.ghost !== this.drawnGhost;
    this.effectsDirty ||= this.baseDirty || this.grid !== this.drawnGrid;
    this.overlayDirty = true;
    this.drawnDoc = this.doc;
    this.drawnLower = lower;
    this.drawnGhost = this.ghost;
    this.drawnGrid = this.grid;
    this.requestFrame();
  }

  private watchSprite(pending: Promise<void>): void {
    if (this.watchedSprites.has(pending)) return;
    this.watchedSprites.add(pending);
    void pending.then(() => {
      if (this.destroyed) return;
      if (this.mapSprites.delete(pending)) {
        this.paint.invalidateSprites();
        this.lowerImageDoc = undefined;
        this.baseDirty = this.effectsDirty = true;
      }
      if (this.previewSprite === pending) {
        this.previewSprite = undefined;
        if (this.ghost) this.baseDirty = this.effectsDirty = true;
        this.overlayDirty = true;
      }
      if (this.baseDirty || this.overlayDirty) this.requestFrame();
    });
  }

  private requestFrame(): void {
    if (!this.destroyed) this.frame ??= requestAnimationFrame(this.render);
  }

  private readonly drawForMotionPreference = () => {
    this.effectsDirty = true;
    this.requestFrame();
  };

  private readonly render = (timestamp: number): void => {
    this.frame = undefined;
    if (this.destroyed) return;
    const time = timestamp / 1000;
    const waterAnimating = !this.reduceMotion.matches && this.paint.animates(this.doc, 'water');
    const lightsAnimating = !this.reduceMotion.matches && this.paint.animates(this.doc, 'lights');
    if (waterAnimating && (this.waterTime === undefined || time - this.waterTime >= 1 / 35)) {
      this.waterTime = time;
      this.baseDirty = this.effectsDirty = true;
    } else if (!waterAnimating && this.waterTime !== undefined) {
      this.waterTime = undefined;
      this.baseDirty = this.effectsDirty = true;
    }
    if (lightsAnimating && (this.lightTime === undefined || time - this.lightTime >= 1 / 35)) {
      this.lightTime = time;
      this.effectsDirty = true;
    } else if (!lightsAnimating && this.lightTime !== undefined) {
      this.lightTime = undefined;
      this.effectsDirty = true;
    }
    if (this.baseDirty) this.layer.draw();
    if (this.effectsDirty) this.lightLayer.draw();
    if (this.overlayDirty) this.overlayLayer.draw();
    this.baseDirty = this.effectsDirty = this.overlayDirty = false;
    if (waterAnimating || lightsAnimating) this.requestFrame();
  };

  destroy(): void {
    this.destroyed = true;
    if (this.frame !== undefined) cancelAnimationFrame(this.frame);
    this.reduceMotion.removeEventListener('change', this.drawForMotionPreference);
    this.stage.destroy();
  }

  async exportPng(grid: boolean): Promise<Blob> {
    const doc = this.doc;
    const lower = this.visibleLowerLevel;
    const width = doc.width * doc.cellSize;
    const height = doc.height * doc.cellSize;
    if (width * height > maxCanvasPixels) {
      throw new Error(`The ${width} × ${height} PNG exceeds the portable canvas size limit.`);
    }
    await Promise.all(loadMapSprites(doc.props));
    if (lower) await Promise.all(loadMapSprites(lower.props));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not allocate an export canvas.');
    context.scale(doc.cellSize, doc.cellSize);
    this.paint.invalidateSprites();
    this.paintMap(context, doc, lower);
    this.paint.effects(context, doc, grid);
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Could not create the PNG.'))),
        'image/png',
      );
    });
  }

  private paintMap(
    ctx: CanvasRenderingContext2D,
    doc: LocationDocument,
    lower?: LocationDocument,
    ghost?: Prop,
    time?: number,
    pixelsPerTile?: number,
  ): void {
    if (lower && this.lowerImageDoc !== lower) {
      const image = (this.lowerImage ??= document.createElement('canvas'));
      const density = boundedCanvasDensity(lower.width, lower.height, 24);
      image.width = lower.width * density;
      image.height = lower.height * density;
      const context = image.getContext('2d');
      if (context) {
        const paint = (this.lowerPainter ??= painter());
        paint.invalidateSprites();
        context.scale(density, density);
        paint.base(context, lower);
        paint.effects(context, lower, false);
        context.fillStyle = '#0b100e70';
        context.fillRect(0, 0, lower.width, lower.height);
        this.lowerImageDoc = lower;
      }
    }
    const image = lower && this.lowerImageDoc === lower ? this.lowerImage : undefined;
    if (image) ctx.drawImage(image, 0, 0, doc.width, doc.height);
    this.paint.base(
      ctx,
      doc,
      ghost,
      time,
      pixelsPerTile === undefined ? undefined : { pixelsPerTile },
      !!image,
    );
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
    if (preview.waterGuidance) {
      ctx.save();
      ctx.setLineDash([]);
      const guidance = preview.waterGuidance;
      ctx.fillStyle = '#ffbc3330';
      for (const p of guidance.missing) ctx.fillRect(p.x, p.y, 0.25, 0.25);
      const drawPath = (points: Point[], color: string, handles: boolean) => {
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineWidth = 2 / this.scale;
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1],
            b = points[i];
          segment(a, b);
          const angle = Math.atan2(b.y - a.y, b.x - a.x),
            size = 9 / this.scale;
          const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
          for (const offset of [-0.5, 0.5])
            segment(mid, {
              x: mid.x - Math.cos(angle + offset) * size,
              y: mid.y - Math.sin(angle + offset) * size,
            });
        }
        if (handles) for (const p of points) ring(p, 5 / this.scale);
      };
      for (const path of guidance.paths)
        drawPath(
          path.points,
          guidance.inactive.includes(path.id) ? '#ffbc33' : '#b2f6ff',
          path.id === guidance.selected,
        );
      if (guidance.draft) drawPath(guidance.draft, '#ffffff', true);
      ctx.restore();
    }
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
