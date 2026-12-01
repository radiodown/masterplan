import * as THREE from 'three';
import { rooms, structure } from './floorPlan84b.js';
import { roomFinishes } from './finishSchedule84b.js';

// Intersect room edges with solid wall faces. Open doorways, windows and the open
// kitchen/living boundary have no supporting face and receive no cladding.
const edges = rooms.filter(room => room.surface !== 'bath').flatMap(room => {
  const { wall, skirt } = roomFinishes(room);
  return room.boundary.map(([x, z], i) => {
    const [endX, endZ] = room.boundary[(i + 1) % room.boundary.length];
    const alongX = z === endZ;
    const start = alongX ? x : z;
    const end = alongX ? endX : endZ;
    const direction = Math.sign(end - start);
    const fixed = alongX ? z : x;
    let finish = wall;
    // The schedule does not mark an elevation. Use the TV-console side of the furnished plan.
    if (room.id === 'living' && !alongX && direction > 0) finish = 'art';
    if (room.id === 'kitchen' && ((!alongX && fixed === 10.249) || (alongX && fixed === 10.471))) finish = 'kitchen';
    return { alongX, fixed, direction, start: Math.min(start, end), end: Math.max(start, end), finish, skirt };
  });
});

export function makeWallCladding(model, materials) {
  const lower = new Map(), upper = new Map();
  const upperGroup = new THREE.Group();
  const geometries = [];
  model.add(upperGroup);

  function panel(batch, edge, left, right, bottom, top, finish, offset, topOffset = offset) {
    if (top <= bottom) return;
    if (!batch.has(finish)) batch.set(finish, { xyz: [], uv: [], index: [] });
    const { xyz, uv, index } = batch.get(finish);
    const { fixed, alongX, direction } = edge;
    const a = direction > 0 ? left : right, b = direction > 0 ? right : left;
    const first = xyz.length / 3;
    for (const [u, y, d] of [[a, bottom, offset], [b, bottom, offset], [b, top, topOffset], [a, top, topOffset]]) {
      if (alongX) xyz.push(u, y, fixed + direction * d);
      else xyz.push(fixed - direction * d, y, u);
      uv.push(u * direction, y);
    }
    index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }

  function addWall([x1, z1, x2, z2], bottom, top) {
    for (const edge of edges) {
      const { alongX, fixed, direction, start, end, finish, skirt } = edge;
      const face = alongX ? (direction > 0 ? z2 : z1) : (direction > 0 ? x1 : x2);
      if (Math.abs(fixed - face) > .0001) continue;
      const left = Math.max(start, alongX ? x1 : z1), right = Math.min(end, alongX ? x2 : z2);
      if (right <= left) continue;
      const skirtHeight = skirt === 'entryStone' || skirt === 'balconySkirt' ? .10 : .072;
      panel(lower, edge, left, right, bottom, Math.min(top, skirtHeight - .003), skirt, .008);
      panel(lower, edge, left, right, Math.max(bottom, skirtHeight - .003), Math.min(top, skirtHeight), skirt, .008, .0015);
      panel(lower, edge, left, right, Math.max(bottom, skirtHeight), Math.min(top, structure.cutHeight), finish, .0015);
      panel(upper, edge, left, right, Math.max(bottom, structure.cutHeight), top, finish, .0015);
    }
  }

  function build() {
    for (const [batch, group] of [[lower, model], [upper, upperGroup]]) {
      for (const [key, { xyz, uv, index }] of batch) {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
        geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        geometry.setIndex(index);
        geometry.computeVertexNormals();
        const mesh = new THREE.Mesh(geometry, materials[key]);
        mesh.receiveShadow = true;
        group.add(mesh);
        geometries.push(geometry);
      }
      batch.clear();
    }
  }
  return { addWall, build, setHeight(full) { upperGroup.visible = full; },
    dispose() { for (const geometry of geometries) geometry.dispose(); } };
}
