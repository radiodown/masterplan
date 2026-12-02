import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { primaryDressing, structure } from './floorPlan84b.js';

export function makeDressingRoom(boxGeometry, shelfFinish) {
  return makeStorageShelves(boxGeometry, shelfFinish, primaryDressing, '안방 드레스룸 선반과 행거');
}

export function makeStorageShelves(boxGeometry, shelfFinish, layout, name) {
  const group = new THREE.Group(), upper = new THREE.Group();
  group.name = name;
  group.add(upper);
  const metal = new THREE.MeshStandardMaterial({ name: '선반 지지대', color: 0xb6afa4, metalness: .52, roughness: .42 });
  const rail = new THREE.MeshStandardMaterial({ name: '행거봉', color: 0x544f48, metalness: .64, roughness: .31 });
  const tube = new THREE.CylinderGeometry(.5, .5, 1, 24);
  const boards = new Map();

  function board(length, height, depth) {
    const key = [length, height, depth].map(value => Math.round(value * 1000)).join('/');
    if (!boards.has(key)) {
      const geometry = new RoundedBoxGeometry(length, height, depth, 1, .002);
      const { position, normal, uv } = geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const u = Math.abs(normal.getX(i)) > .7 ? position.getZ(i) : position.getX(i);
        uv.setXY(i, u, Math.abs(normal.getY(i)) > .7 ? position.getZ(i) : position.getY(i));
      }
      boards.set(key, geometry);
    }
    return boards.get(key);
  }

  for (const { kind, rect: [x1, z1, x2, z2], bottom, top, alongX } of layout.parts) {
    const width = x2 - x1, depth = z2 - z1, height = top - bottom;
    let mesh;
    if (kind === 'shelf') {
      mesh = new THREE.Mesh(board(alongX ? width : depth, height, alongX ? depth : width), shelfFinish);
      if (!alongX) mesh.rotation.y = Math.PI / 2;
    } else if (kind === 'rail') {
      mesh = new THREE.Mesh(tube, rail);
      if (alongX) {
        mesh.scale.set(height, width, depth);
        mesh.rotation.z = -Math.PI / 2;
      } else {
        mesh.scale.set(width, depth, height);
        mesh.rotation.x = Math.PI / 2;
      }
    } else {
      mesh = new THREE.Mesh(boxGeometry, metal);
      mesh.scale.set(width, height, depth);
    }
    mesh.position.set((x1 + x2) / 2, (bottom + top) / 2, (z1 + z2) / 2);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.roomId = layout.id;
    (bottom > structure.cutHeight ? upper : group).add(mesh);
  }
  return { group, upper, dispose() {
    for (const geometry of boards.values()) geometry.dispose();
    tube.dispose();
    metal.dispose();
    rail.dispose();
  } };
}
