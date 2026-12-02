import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, Raycaster, Vector3 } from 'three';
import { fridgeColumns, fridgeSetId } from '../src/studio/bespokeColumns.js';
import { makeFurnitureModels } from '../src/studio/furnitureModels.js';
import { exampleLayout, placementWarnings } from '../src/studio/layout.js';
import { modelPatch } from '../src/studio/productCatalog.js';

test('1도어 세트의 세 본체와 전면 패널이 10 mm 간격으로 냉장고장에 들어간다', t => {
  const library = makeFurnitureModels();
  t.after(() => library.dispose());
  const item = exampleLayout.find(item => item.productId === fridgeSetId);
  assert.deepEqual(placementWarnings(item, exampleLayout), []);
  const set = library.create(item);
  set.scale.set(item.width / 1000, item.height / 1000, item.depth / 1000);
  set.updateMatrixWorld(true);
  assert.deepEqual(set.children.map(unit => unit.name), fridgeColumns.map(column => column.sku));
  const ray = new Raycaster();
  function fromFront(x, y) {
    ray.set(new Vector3(x, y, 1), new Vector3(0, 0, -1));
    return ray.intersectObject(set);
  }
  let previous;
  for (const unit of set.children) {
    const bounds = new Box3().setFromObject(unit, true);
    assert.ok(bounds.getSize(new Vector3()).distanceTo(new Vector3(.595, 1.853, .688)) < .000001);
    if (previous) {
      assert.ok(Math.abs(bounds.min.x - previous.max.x - .010) < .000001);
      assert.equal(fromFront((bounds.min.x + previous.max.x) / 2, 1).length, 0);
    }
    const panel = unit.getObjectByName('DoorPanel');
    for (const y of [.05, .80, 1.82]) {
      const hit = fromFront(bounds.getCenter(new Vector3()).x, y)[0];
      assert.equal(hit.object, panel);
      assert.ok(Math.abs(hit.point.z - .344) < .000001);
    }
    previous = bounds;
  }
});

test('한 도어의 사용자 색상은 본체나 복제본의 재질을 바꾸지 않는다', t => {
  const library = makeFurnitureModels();
  t.after(() => library.dispose());
  const item = { ...modelPatch(fridgeSetId), panelColors: { freezer: '#0A8754', kimchi: 'invalid' } };
  const set = library.create(item), copy = library.create(item);
  const panels = root => root.children.map(unit => unit.getObjectByName('DoorPanel'));
  const colors = root => panels(root).map(panel => '#' + panel.material.color.getHexString());
  const before = [fridgeColumns[0].color, '#0a8754', fridgeColumns[2].color];
  assert.deepEqual(colors(set), before);
  const shell = set.children[0].children.find(mesh => mesh.material.name === 'powderCoat');
  const shellColor = shell.material.color.getHexString();
  library.updateDoorColors(copy, { ...item, panelColors: { ...item.panelColors, fridge: '#1122cc' } });
  assert.deepEqual(colors(copy), ['#1122cc', ...before.slice(1)]);
  assert.deepEqual(colors(set), before);
  assert.equal(panels(copy)[0].geometry, panels(set)[0].geometry);
  assert.equal(shell.material.color.getHexString(), shellColor);
  library.release(copy);
  assert.deepEqual(colors(set), before);
});
