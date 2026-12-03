import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MeshStandardMaterial, Raycaster, Vector3 } from 'three';
import { makeFurnitureModels } from '../src/studio/furnitureModels.js';
import { plantLeaves } from '../src/studio/plantLeaves.js';
import { modelPatch, products } from '../src/studio/productCatalog.js';

test('잎 앞뒤에서 각각 해당 수종의 윗면과 아랫면을 읽는다', () => {
  const material = new MeshStandardMaterial(), origin = new Vector3();
  const midpoint = (min, max) => (min + max) / 2;
  for (const [row, species] of ['olive', 'pilea', 'ficus', 'aglaonema'].entries()) {
    const leaves = plantLeaves(species, material, midpoint);
    if (species === 'pilea') leaves.coin(origin, 0, .18, 0, false);
    else leaves.blade(origin, 0, .18, .07, { tilt: 0, bank: 0, arch: .10 });
    const mesh = leaves.mesh(), z = species === 'pilea' ? .015 : .085;
    for (const side of [1, -1]) {
      const ray = new Raycaster(new Vector3(.003, side, z), new Vector3(0, -side, 0));
      const [hit] = ray.intersectObject(mesh);
      assert.ok(hit, species);
      assert.equal(3 - Math.floor(hit.uv.y * 4), row, species);
      assert.equal(Math.floor(hit.uv.x * 4) === 3, side < 0, species);
    }
    mesh.geometry.dispose();
  }
  material.dispose();
});

test('수관의 비대칭을 맞춰도 화분 바닥의 중심과 지름은 배치 치수에 맞는다', t => {
  const library = makeFurnitureModels();
  t.after(() => library.dispose());
  for (const id of ['tabletop-olive', 'pilea-peperomioides', 'ficus-elastica', 'aglaonema']) {
    const item = modelPatch(id), model = library.create(item), foot = products[id].baseDiameter / 2;
    const edges = [];
    model.traverse(mesh => {
      if (!mesh.isMesh) return;
      const p = mesh.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        if (Math.abs(p.getY(i)) < 1e-7) edges.push([p.getX(i) * item.width, p.getZ(i) * item.depth]);
      }
    });
    for (const axis of [0, 1]) {
      const coordinates = edges.map(p => p[axis]);
      assert.ok(Math.abs(Math.min(...coordinates) + foot) < .01, id);
      assert.ok(Math.abs(Math.max(...coordinates) - foot) < .01, id);
    }
  }
});
