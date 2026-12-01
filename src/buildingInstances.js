import { InstancedMesh, Mesh } from 'three';

// Keep each batch under its original parent so cutaways, mirrored rooms and lights
// retain their own transforms and visibility. Glass keeps its individual sort order.
export function instanceBuildingMeshes(model, adjustableMeshes) {
  const instances = [];
  const adjustable = [];

  function update(batch, meshes) {
    batch.count = 0;
    for (const mesh of meshes) {
      if (!mesh.visible) continue;
      mesh.updateMatrix();
      batch.setMatrixAt(batch.count++, mesh.matrix);
    }
    batch.instanceMatrix.needsUpdate = true;
    batch.visible = batch.count > 0;
    batch.computeBoundingBox();
    batch.computeBoundingSphere();
  }

  function visit(parent) {
    const groups = new Map();
    for (const mesh of parent.children) {
      if (mesh.isGroup) visit(mesh);
      if (mesh.constructor !== Mesh || mesh.raycast !== Mesh.prototype.raycast) continue;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      if (materials.some(material => material.transparent) || mesh.scale.x * mesh.scale.y * mesh.scale.z <= 0) continue;
      const key = [mesh.geometry.id, materials.map(material => material.id).join(','), mesh.castShadow, mesh.receiveShadow].join('/');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(mesh);
    }
    for (const meshes of groups.values()) {
      if (meshes.length < 2) continue;
      const first = meshes[0];
      const batch = new InstancedMesh(first.geometry, first.material, meshes.length);
      batch.castShadow = first.castShadow;
      batch.receiveShadow = first.receiveShadow;
      batch.userData.roomId = first.userData.roomId;
      update(batch, meshes);
      parent.remove(...meshes);
      parent.add(batch);
      instances.push(batch);
      if (meshes.some(mesh => adjustableMeshes.has(mesh))) adjustable.push({ batch, meshes });
    }
  }
  visit(model);
  return {
    updateHeight() {
      for (const { batch, meshes } of adjustable) update(batch, meshes);
    },
    dispose() {
      for (const batch of instances) batch.dispose();
    },
  };
}
