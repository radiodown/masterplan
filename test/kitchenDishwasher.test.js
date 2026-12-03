import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BoxGeometry, MeshStandardMaterial, Raycaster, Vector3 } from 'three';
import { dishwasherBay, dishwasherBayPose } from '../src/floorPlan84b.js';
import { makeKitchen } from '../src/kitchenScene.js';
import { addFurniture, defaultLayout, exampleLayout, loadLayout, placementWarnings, saveLayout } from '../src/studio/layout.js';

const id = 'DW90F79P1USWS';
const installed = exampleLayout.find(item => item.productId === id);

test('기본 식기세척기와 카탈로그에서 다시 추가한 제품이 싱크볼 옆 빈 칸에 맞는다', () => {
  assert.equal(exampleLayout.filter(item => item.productId === id).length, 1);
  assert.deepEqual([installed.width, installed.depth, installed.height], [595, 572, 815]);
  const pose = dishwasherBayPose(installed.depth);
  assert.deepEqual([installed.x, installed.z, installed.rotation], [pose.x, pose.z, 90]);
  assert.deepEqual(placementWarnings(installed, exampleLayout), []);
  const empty = exampleLayout.filter(item => item !== installed);
  const added = addFurniture(id, 'living', empty);
  assert.deepEqual([added.x, added.z, added.rotation], [installed.x, installed.z, installed.rotation]);
  const extra = addFurniture(id, 'kitchen', exampleLayout);
  assert.notDeepEqual([extra.x, extra.z], [installed.x, installed.z]);
  assert.deepEqual(placementWarnings(extra, exampleLayout), []);
  assert.ok(placementWarnings({ ...installed, width: 620 }, empty).length);
  assert.ok(placementWarnings({ ...installed, height: 900 }, empty).length);
  assert.ok(placementWarnings({ ...installed, z: installed.z + 320 }, empty).length);
});

test('식기세척기 앞을 가리는 하부장 문과 몸통이 없고 양옆 문, 걸레받이, 상판은 이어진다', t => {
  const block = new BoxGeometry(1, 1, 1);
  const finishes = { cabinetPet: new MeshStandardMaterial(), upperCabinet: new MeshStandardMaterial(), worktop: new MeshStandardMaterial() };
  const kitchen = makeKitchen(block, finishes);
  t.after(() => {
    kitchen.dispose();
    block.dispose();
    for (const material of Object.values(finishes)) material.dispose();
  });
  kitchen.group.updateMatrixWorld(true);
  const [left, start, , end] = dishwasherBay.opening;
  const z = installed.z / 1000;
  function throughDoor(height, at) {
    return new Raycaster(new Vector3(left - .05, height, at), new Vector3(1, 0, 0), 0, .05 + installed.depth / 1000)
      .intersectObject(kitchen.group);
  }
  for (const height of [.14, .50, .80]) {
    for (const at of [start + .005, z, end - .005]) assert.deepEqual(throughDoor(height, at), []);
  }
  for (const at of [start - .020, end + .035]) {
    assert.equal(throughDoor(.5, at)[0].object.material, finishes.cabinetPet);
  }
  assert.ok(throughDoor(.05, z)[0].point.x > dishwasherBay.frontX + .050);
  assert.equal(throughDoor(.84, z)[0].object.material, finishes.cabinetPet);
  const above = new Raycaster(new Vector3(left + .28, 1.05, z), new Vector3(0, -1, 0)).intersectObject(kitchen.group)[0];
  assert.equal(above.object.material, finishes.worktop);
});

test('기존 사용자 배치에 한 번만 기본 설치하고 이후 이동·삭제와 빈 배치를 보존한다', t => {
  const data = new Map(), descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value),
  } });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  });
  assert.deepEqual(loadLayout(), defaultLayout);
  const washer = exampleLayout.find(item => item.productId === 'WH90F2522BBHW');
  const old = { ...exampleLayout[0], id: 'my-sofa', x: 4900 };
  data.set('forest-plan.84b.studio.v1', JSON.stringify([old]));
  assert.deepEqual(loadLayout(), [old, installed, washer]);
  const moved = { ...installed, id: 'my-dishwasher', x: 7000 };
  data.set('forest-plan.84b.studio.v1', JSON.stringify([old, moved]));
  assert.deepEqual(loadLayout(), [old, moved, washer]);
  const oldTower = { ...washer, id: 'my-washer', name: '다용도실 원바디', productId: 'WH90F2522AAHS', rotation: 90, depth: 900 };
  data.set('forest-plan.84b.studio.v2', JSON.stringify([old, oldTower]));
  assert.deepEqual(loadLayout(), [old, { ...oldTower, productId: washer.productId }]);
  data.set('forest-plan.84b.studio.v2', '[]');
  assert.deepEqual(loadLayout(), []);
  saveLayout([oldTower]);
  assert.deepEqual(loadLayout(), [oldTower]);
  saveLayout([old, moved]);
  assert.deepEqual(loadLayout(), [old, moved]);
  saveLayout([old]);
  assert.deepEqual(loadLayout(), [old]);
  saveLayout([]);
  assert.deepEqual(loadLayout(), []);
});
