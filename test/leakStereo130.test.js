import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Raycaster, Vector3 } from 'three';
import { makeFurnitureModels } from '../src/studio/furnitureModels.js';
import { addFurniture, mountingOf, patchFurniture, restoreSavedItems } from '../src/studio/layout.js';
import { listedProductEntries, modelPatch } from '../src/studio/productCatalog.js';

const sku = 'LEKIASTR130WLN';

test('LEAK 130 월넛은 돌출 노브와 단자를 제외한 케이스 바닥으로 선반에 놓인다', () => {
  assert.ok(listedProductEntries.some(([id]) => id === sku));
  const shelf = { id: 'shelf', ...modelPatch('703.518.86'), width: 420, depth: 256, x: 6000, z: 12100, rotation: 90 };
  const amp = addFurniture(sku, 'living', [shelf], undefined, shelf.id);
  assert.deepEqual([amp.type, amp.width, amp.depth, amp.height], ['amplifier', 326, 276, 146]);
  assert.equal(mountingOf(amp, [shelf]).support, shelf);
  assert.equal(mountingOf(amp, [{ ...shelf, depth: 255 }]).support, undefined);
  const [movedShelf, movedAmp] = patchFurniture([shelf, amp], shelf.id, { x: 5800, z: 12000, rotation: 180 });
  assert.equal(movedAmp.rotation, 180);
  assert.equal(mountingOf(movedAmp, [movedShelf]).support, movedShelf);
  assert.equal(restoreSavedItems([movedAmp])[0].productId, sku);
});

test('LEAK 130의 통풍구 네 묶음, 헤드폰 잭과 후면 단자에는 실제 깊이가 있다', t => {
  const library = makeFurnitureModels();
  t.after(() => library.dispose());
  const item = modelPatch(sku), root = library.create(item);
  root.scale.set(item.width / 1000, item.height / 1000, item.depth / 1000);
  root.updateMatrixWorld(true);
  const top = root.getObjectByName('Ventilation'), front = root.getObjectByName('Front panel'), back = root.getObjectByName('Rear panel');
  function hit(group, origin, direction) {
    return new Raycaster(new Vector3(...origin), new Vector3(...direction)).intersectObject(group)[0];
  }
  for (const x of [-.0945, -.0315, .0315, .0945]) {
    for (let i = 0; i < 12; i++) {
      const slot = hit(top, [x, .2, -.023 + (i - 5.5) * .0055], [0, -1, 0]);
      assert.equal(slot.object.material.name, 'leakVentMesh');
      assert.ok(slot.point.y < .143);
    }
    assert.equal(hit(top, [x, .2, -.023], [0, -1, 0]).object.material.name, 'powderCoat');
  }
  const face = hit(front, [0, .102, .2], [0, 0, -1]);
  const jack = hit(front, [.070, .040, .2], [0, 0, -1]);
  assert.equal(face.object.material.name, 'leakFrontPanel');
  assert.ok(face.point.z - jack.point.z > .0045);
  const dial = hit(front, [-.103, .086, .2], [0, 0, -1]);
  assert.ok(Math.abs(dial.point.z - face.point.z - .013) < 1e-6);
  const post = hit(back, [.064 + .00405, .115, -.2], [0, 0, 1]);
  const bananaSocket = hit(back, [.064, .115, -.2], [0, 0, 1]);
  assert.ok(Math.abs(post.point.z + .138) < .0001);
  assert.ok(bananaSocket.point.z - post.point.z > .004);
  assert.equal(hit(back, [-.050, .111, -.2], [0, 0, 1]).object.material.name, 'leakRearPanel');
});
