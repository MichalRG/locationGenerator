import { isGroundCover, isOven, LocationDocument, Point, Prop, propLayer } from './location';
import { canPlaceProp, curtainOnWindow, wallPropOnWall } from './placement';

export function placePropCopies(
  doc: LocationDocument,
  source: readonly Prop[],
  target: Point,
  makeId: () => string,
): Prop[] | undefined {
  const anchor = source[0];
  if (!anchor) return;
  const drafts = source.map((prop) => ({ ...structuredClone(prop), id: makeId() }));

  const tryOffset = (dx: number, dy: number): Prop[] | undefined => {
    const copies: Prop[] = [];
    const mounts: Prop[] = [];
    for (const draft of drafts) {
      const prop = {
        ...draft,
        x: target.x + dx + (draft.x - anchor.x),
        y: target.y + dy + (draft.y - anchor.y),
      };
      if (draft.mount || isOven(draft.kind)) {
        const destination = mounts.length ? { ...doc, props: [...doc.props, ...mounts] } : doc;
        const mounted =
          prop.kind === 'curtains'
            ? curtainOnWindow(destination, prop, true)
            : wallPropOnWall(destination, prop, false, true);
        if (!mounted) return;
        mounts.push(mounted);
        copies.push(mounted);
      } else {
        // Keep intentional overlaps within the copied group, such as a rug under a table.
        if (!canPlaceProp(doc, prop)) return;
        if (
          isGroundCover(prop.kind) &&
          doc.props.some(
            (other) =>
              other.kind === prop.kind &&
              propLayer(other) === propLayer(prop) &&
              Math.hypot(prop.x - other.x, prop.y - other.y) < 0.001,
          )
        )
          return;
        copies.push(prop);
      }
    }
    return copies;
  };

  // Start at the cursor. If it is occupied, try nearby positions without breaking up the group.
  for (let radius = 0; radius <= 4; radius++) {
    for (let dy = radius; dy >= -radius; dy--) {
      for (let dx = radius; dx >= -radius; dx--) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
        const copies = tryOffset(dx, dy);
        if (copies) return copies;
      }
    }
  }
  return undefined;
}
