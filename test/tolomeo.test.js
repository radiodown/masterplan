import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, Raycaster, Vector3 } from 'three';
import { makeFurniture } from '../src/studio/furnitureScene.js';
import { addFurniture, lampSizePatch, mountingOf, restoreSavedItems } from '../src/studio/layout.js';
import { listedProductEntries, modelPatch, productOf, products } from '../src/studio/productCatalog.js';
import { tolomeoDefaultId, tolomeoSizes } from '../src/studio/tolomeoSizes.js';

test('기존 톨로메오 마이크로와 네 규격이 한 카탈로그 항목을 공유한다', () => {
  assert.deepEqual(listedProductEntries.filter(([, p]) => p.model === 'tolomeo').map(([id]) => id), ['A011800']);
  const legacy = { id: 'lamp', ...modelPatch('A011800'), width: 492, name: '서재 조명', x: 6510, z: 4430, rotation: 90, lightOn: false };
  assert.deepEqual(restoreSavedItems([legacy])[0], legacy);
  assert.deepEqual(products.A011800.sizeFamily.options.map(option => products[option.id].size), [
    [450, 170, 370], [600, 185, 500], [680, 200, 540], [780, 230, 645],
  ]);
  assert.deepEqual(tolomeoSizes.map(v => products[v.id].catalogId), Array(4).fill(tolomeoDefaultId));
});

test('사이즈를 반복 전환해도 회전된 책상 위의 받침 중심이 밀리지 않으며 이름과 전원이 유지된다', () => {
  for (const rotation of [0, 33, 90, 180, 270]) {
    const desk = { id: 'desk', ...modelPatch('803.542.76'), x: 5700, z: 12500, rotation };
    const initial = addFurniture(tolomeoDefaultId, 'living', [desk], undefined, desk.id);
    let item = { ...initial, name: '책 읽는 자리', lightOn: false };
    const radians = rotation * Math.PI / 180;
    function foot(it) {
      const offset = productOf(it).baseOffsetX * it.width / productOf(it).size[0];
      return [it.x + offset * Math.cos(radians), it.z + offset * Math.sin(radians)];
    }
    const [x, z] = foot(item);
    for (const variant of [...tolomeoSizes, ...tolomeoSizes, tolomeoSizes[0]]) {
      item = { ...item, ...lampSizePatch(item, variant.id) };
      const [newX, newZ] = foot(item);
      assert.ok(Math.abs(newX - x) <= 1 && Math.abs(newZ - z) <= 1);
      assert.deepEqual([item.width, item.depth, item.height], variant.size);
      assert.equal(mountingOf(item, [desk]).support, desk);
      assert.equal(item.rotation, rotation);
      assert.equal(item.name, '책 읽는 자리');
      assert.equal(item.lightOn, false);
      assert.equal(restoreSavedItems([item])[0].productId, variant.id);
    }
    assert.deepEqual([item.x, item.z], [initial.x, initial.z]);
    const copy = { ...initial, name: initial.name + ' 복사' };
    assert.equal(lampSizePatch(copy, 'A001000').name, '톨로메오 스탠다드 데스크 램프 복사');
  }
});

test('각 규격의 실제 모델 외곽, 갓 지름, 받침 위치, 조사 방향과 독립 전원이 일치한다', t => {
  const furniture = makeFurniture({ capabilities: { maxFragmentUniforms: 256 } });
  t.after(() => furniture.dispose());
  let item = { id: 'lamp', ...modelPatch(tolomeoDefaultId), x: 6000, z: 12500, rotation: 0 };
  const copy = { ...item, id: 'copy', x: 7600 };
  for (const { id, size: [w, d, h], shade, led } of tolomeoSizes) {
    item = { ...item, ...lampSizePatch(item, id) };
    furniture.update([item, copy]);
    furniture.group.updateMatrixWorld(true);
    const root = furniture.group.children.find(o => o.isGroup && Math.abs(o.position.x - item.x / 1000) < 1e-6);
    const meshes = root.children.filter(o => o.isMesh);
    const bounds = meshes.reduce((box, mesh) => box.expandByObject(mesh, true), new Box3());
    assert.ok(bounds.getSize(new Vector3()).distanceTo(new Vector3(w, h, d).multiplyScalar(.001)) < 1e-6);
    const shell = meshes.find(o => o.material.name === 'brushedSteel');
    const shellBounds = new Box3().setFromObject(shell, true);
    assert.ok(Math.abs(shellBounds.max.z - shellBounds.min.z - shade[0] / 1000) < 1e-6);
    const baseHit = new Raycaster(new Vector3((item.x + products[id].baseOffsetX) / 1000, 2, item.z / 1000 + d * .00040),
      new Vector3(0, -1, 0)).intersectObjects(meshes)[0];
    assert.equal(baseHit.object.material.name, 'brushedNickel');
    const spot = root.children.find(o => o.isSpotLight), eye = spot.getWorldPosition(new Vector3());
    const beam = spot.target.getWorldPosition(new Vector3()).sub(eye).normalize();
    assert.ok(beam.y < -.90 && beam.x > .42);
    const emitter = new Raycaster(eye, beam.negate(), 0, .06).intersectObjects(meshes)[0];
    assert.equal(emitter.object.material.name, 'diffuser');
    assert.ok(Math.abs(emitter.distance - (2 + shade[1] * (led ? .46 : .14)) / 1000) < .0001);
    furniture.update([{ ...item, lightOn: false }, copy]);
    assert.equal(spot.visible, false);
    assert.equal(emitter.object.material.emissive.getHex(), 0);
    const other = furniture.group.children.find(o => o.isGroup && o !== root);
    assert.equal(other.children.find(o => o.isSpotLight).visible, true);
  }
});
