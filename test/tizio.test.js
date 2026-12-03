import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, Raycaster, Vector3 } from 'three';
import { makeFurniture } from '../src/studio/furnitureScene.js';
import { addFurniture, mountingOf, restoreSavedItems, tizioSizePatch } from '../src/studio/layout.js';
import { listedProductEntries, modelPatch, productOf } from '../src/studio/productCatalog.js';
import { tizioDefaultId, tizioSizes } from '../src/studio/tizioSizes.js';

test('티지오는 한 항목에서 크기를 바꾸며 회전된 상판의 받침 중심과 편집한 이름을 보존한다', () => {
  assert.deepEqual(listedProductEntries.filter(([, p]) => p.model === 'tizio').map(([id]) => id), [tizioDefaultId]);
  const desk = { id: 'desk', ...modelPatch('803.542.76'), x: 5700, z: 12500, rotation: 90 };
  const initial = addFurniture(tizioDefaultId, 'living', [desk], undefined, desk.id);
  let item = { ...initial, name: '서재 조명', lightOn: false };
  for (const { id, size } of tizioSizes) {
    item = { ...item, ...tizioSizePatch(item, id) };
    assert.deepEqual([item.width, item.depth, item.height], size);
    assert.equal(item.x, desk.x);
    assert.equal(item.z + productOf(item).baseOffsetX, desk.z);
    assert.equal(mountingOf(item, [desk]).support, desk);
    assert.equal(item.rotation, 90);
    assert.equal(item.name, '서재 조명');
    assert.equal(item.lightOn, false);
    assert.equal(restoreSavedItems([item])[0].productId, id);
  }
  const copy = { ...initial, name: initial.name + ' 복사' };
  assert.equal(tizioSizePatch(copy, 'A009010').name, '티지오 클래식 데스크 램프 복사');
});

test('세 티지오의 원형 받침과 광원은 각 규격에 맞으며 크기를 바꾼 뒤에도 전원은 독립적이다', t => {
  const furniture = makeFurniture({ capabilities: { maxFragmentUniforms: 256 } });
  t.after(() => furniture.dispose());
  let item = { id: 'tizio', ...modelPatch(tizioDefaultId), x: 5900, z: 12500, rotation: 90 };
  const copy = { ...item, id: 'copy', x: 6800 };
  for (const { id, size: [w, d, h] } of tizioSizes) {
    item = { ...item, ...tizioSizePatch(item, id) };
    furniture.update([item, copy]);
    furniture.group.updateMatrixWorld(true);
    const root = furniture.group.children.find(o => o.isGroup && Math.abs(o.position.x - item.x / 1000) < 1e-6);
    const meshes = root.children.filter(o => o.isMesh);
    const bounds = meshes.reduce((b, m) => b.expandByObject(m, true), new Box3());
    assert.ok(bounds.getSize(new Vector3()).distanceTo(new Vector3(d / 1000, h / 1000, w / 1000)) < 1e-6);
    const base = meshes.find(m => m.material.color.getHexString() === '202124');
    const baseBounds = new Box3().setFromObject(base, true);
    assert.ok(Math.abs(baseBounds.max.x - baseBounds.min.x - d / 1000) < 1e-6);
    const spot = root.children.find(o => o.isSpotLight);
    const eye = spot.getWorldPosition(new Vector3());
    const beam = spot.target.getWorldPosition(new Vector3()).sub(eye).normalize();
    assert.ok(beam.y < -.99 && beam.z > .09);
    const hits = new Raycaster(eye, beam.negate(), 0, .010).intersectObjects(meshes, false);
    assert.equal(hits[0].object.material.name, 'opticalGlass');
    assert.ok(hits.some(hit => hit.object.material.name === 'diffuser'));
    furniture.update([{ ...item, lightOn: false }, copy]);
    assert.equal(spot.visible, false);
    assert.equal(meshes.find(m => m.material.name === 'diffuser').material.emissive.getHex(), 0);
    const other = furniture.group.children.find(o => o.isGroup && o !== root);
    assert.ok(other.children.find(o => o.isSpotLight).visible);
  }
});
