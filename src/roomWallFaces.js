import { primaryBedroomLivingWall } from './floorPlan84b.js';
import { roomFinishes } from './finishSchedule84b.js';

// Both the finish take-off and the 3D cladding use the room-facing side of solid walls.
export function roomWallEdges(room) {
  const { boundary } = room;
  const { wall, skirt, accent } = roomFinishes(room);
  const [, artStart, artFace] = primaryBedroomLivingWall;
  const winding = Math.sign(boundary.reduce((sum, [x, z], i) => {
    const [nextX, nextZ] = boundary[(i + 1) % boundary.length];
    return sum + x * nextZ - nextX * z;
  }, 0));
  return boundary.flatMap(([x, z], i) => {
    const [endX, endZ] = boundary[(i + 1) % boundary.length];
    const alongX = z === endZ;
    const start = alongX ? x : z, end = alongX ? endX : endZ;
    const fixed = alongX ? z : x;
    const edge = { alongX, fixed, direction: winding * Math.sign(end - start),
      start: Math.min(start, end), end: Math.max(start, end), finish: wall, skirt };
    if (room.id === 'living' && !alongX && fixed === artFace) {
      return [{ ...edge, end: artStart }, { ...edge, start: artStart, finish: accent }];
    }
    if (room.id === 'kitchen' && ((!alongX && fixed === 10.249) || (alongX && fixed === 10.471))) edge.finish = accent;
    return edge;
  });
}

export function wallFaceSpan({ alongX, fixed, direction, start, end }, [x1, z1, x2, z2]) {
  const face = alongX ? (direction > 0 ? z2 : z1) : (direction > 0 ? x1 : x2);
  if (Math.abs(fixed - face) > .0001) return null;
  const left = Math.max(start, alongX ? x1 : z1);
  const right = Math.min(end, alongX ? x2 : z2);
  return right > left ? [left, right] : null;
}

export function skirtingHeight(finish) {
  if (!finish) return 0;
  return finish === 'entryStone' || finish === 'balconySkirt' ? .10 : .072;
}
