import { roomPropPlacement } from './cottage-furnishings';
import { Lot, pick, seededRandom } from './generation-layout';
import { furnitureSizes, LocationDocument, Prop } from './location';
import { roomAisleClearance } from './storage-furnishings';

const dormitoryColors = ['#655178', '#536d77', '#776344'] as const;
const linenRoomColors = ['#64724d', '#875849', '#4d6176'] as const;

export function furnishServantsQuarters(
  doc: LocationDocument,
  room: Lot,
  bounds: Lot,
  uprightRotation: number,
): void {
  const { x, y, width, height } = bounds;
  const random = seededRandom(doc.seed + '/servants/' + room.x + '/' + room.y);
  const linenRoom = random() < 0.43;
  const blankets = linenRoom ? linenRoomColors : dormitoryColors;
  const blanketColor = pick(random, blankets);
  const mirror = random() < 0.5;
  const across = room.width >= room.height;
  const depth = across ? height : width;
  const length = across ? width : height;
  const roomy = depth >= 3.5 && width * height >= 17;
  const clear = roomAisleClearance(doc, room);
  const place = roomPropPlacement(doc, room, bounds);
  const furnish: typeof place = (kind, point, details, support) =>
    place(kind, point, details, support, clear);
  const along = (span: number, inset: number) => ({
    x: x + (across ? span : inset),
    y: y + (across ? inset : span),
  });
  const sidePoint = (side: number, span: number, inset: number) =>
    along(span, side === 0 ? inset : depth - inset);
  const ends = mirror ? [0.76, 0.25] : [0.25, 0.76];
  const workSide = mirror ? 1 : 0;
  const sides = [1 - workSide, workSide];
  let table: Prop | undefined;
  if (roomy) {
    const tableScale = depth >= 5 ? 1.05 : 0.8;
    for (const fraction of ends) {
      for (const side of [workSide, 1 - workSide]) {
        table = furnish('round-table', sidePoint(side, length * fraction, 1.08), {
          scale: tableScale,
        });
        if (table) break;
      }
      if (table) break;
    }
    if (table) {
      const gap = (furnitureSizes['round-table'].width * tableScale) / 2 + 0.32;
      for (const [dx, dy, rotation] of [
        [-1, 0, 270],
        [1, 0, 90],
        [0, -1, 0],
        [0, 1, 180],
      ]) {
        furnish(
          'chair',
          { x: table.x + dx * gap, y: table.y + dy * gap },
          { rotation, scale: 0.79, cushionColor: linenRoom ? '#8a6552' : '#687b5b' },
        );
      }
      if (linenRoom) {
        furnish('sewing-kit', { x: table.x - 0.13, y: table.y }, { scale: 0.79 }, table);
        furnish('candle', { x: table.x + 0.24, y: table.y }, { scale: 0.8 }, table);
      } else {
        furnish(
          pick(random, ['rose-vase', 'peony-vase', 'lily-vase'] as const),
          table,
          {
            scale: 0.76,
            rotation: uprightRotation,
          },
          table,
        );
      }
    }
  }

  const beds: Prop[] = [];
  const bedSize = furnitureSizes.bed;
  const parallel = depth < 4.85;
  const bedScale = depth >= 4.7 ? 0.94 : depth >= 3.4 ? 0.81 : 0.68;
  const targetBeds = Math.min(
    7,
    Math.max(2, Math.floor((width * height) / (linenRoom ? 6.5 : 4.9))),
  );
  const bedRows = (alongWall: boolean, scale: number) => {
    const pitch = (alongWall ? bedSize.height : bedSize.width) * scale + 0.2;
    const halfDepth = ((alongWall ? bedSize.width : bedSize.height) * scale) / 2;
    for (let span = pitch / 2 + 0.17; span < length - pitch / 2; span += pitch) {
      for (const side of sides) {
        const rotation = ((across ? 0 : 270) + (side === 0 ? 0 : 180) + (alongWall ? 90 : 0)) % 360;
        for (const gap of [0.22, 0.43, 0.63]) {
          const point = sidePoint(side, mirror ? length - span : span, halfDepth + gap);
          const bed = furnish('bed', point, { rotation, scale, blanketColor });
          if (!bed) continue;
          beds.push(bed);
          break;
        }
        if (beds.length >= targetBeds) return;
      }
    }
  };
  bedRows(parallel, bedScale);
  if (beds.length < targetBeds) bedRows(!parallel, bedScale * 0.91);
  if (!beds.length) {
    // At small scales the doorway itself reserves enough passing room.
    for (const size of [0.64, 0.54, 0.46]) {
      const placed = [across ? 90 : 0, 0, 90].some((rotation) =>
        [0.25, 0.75, 0.5].some((span) =>
          [0.29, 0.71, 0.5].some((inset) =>
            place('bed', along(length * span, depth * inset), {
              rotation,
              scale: size,
              blanketColor,
            }),
          ),
        ),
      );
      if (placed) break;
    }
  }

  const stockScale = depth >= 4.25 ? 0.92 : 0.73;
  if (roomy) {
    const extras = linenRoom
      ? (['spinning-wheel', 'cupboard'] as const)
      : (['bench', 'washbasin'] as const);
    for (const [i, kind] of extras.entries()) {
      const depthInset = i === 0 ? 0.9 : 0.53;
      ends.some((fraction) =>
        sides.some((side) =>
          furnish(kind, sidePoint(side, length * fraction, depthInset), {
            scale: stockScale * 0.88,
            rotation: kind === 'bench' || kind === 'cupboard' ? (across ? 0 : 90) : uprightRotation,
          }),
        ),
      );
    }
  }
  const chestPitch = furnitureSizes.chest.width * stockScale + 0.08;
  const goal = Math.min(6, Math.max(1, beds.length + (linenRoom ? 0 : 1)));
  let chests = 0;
  for (const end of ends) {
    const from = (furnitureSizes.chest.height * stockScale) / 2 + 0.18;
    for (let span = chestPitch / 2 + 0.16; span < depth - chestPitch / 2; span += chestPitch) {
      const chest = furnish('chest', along(end < 0.5 ? from : length - from, span), {
        scale: stockScale,
        rotation: (across ? 270 : 0) + (end < 0.5 ? 0 : 180),
      });
      if (chest && ++chests >= goal) break;
    }
    if (chests >= goal) break;
  }
  if (chests < goal) {
    for (const bed of beds) {
      const yaw = (bed.rotation * Math.PI) / 180;
      const foot = (bedSize.height * (bed.scale ?? 1)) / 2 + 0.35;
      const chest = furnish(
        'chest',
        {
          x: bed.x - Math.sin(yaw) * foot,
          y: bed.y + Math.cos(yaw) * foot,
        },
        { scale: stockScale * 0.84, rotation: bed.rotation },
      );
      if (chest && ++chests >= goal) break;
    }
  }
  if (!roomy) return;
  ends.some((fraction) =>
    sides.some((side) =>
      furnish(
        linenRoom ? 'clothing-pile' : 'peony-vase',
        sidePoint(side, length * fraction, 0.46),
        { scale: 0.7, rotation: uprightRotation },
      ),
    ),
  );
}
