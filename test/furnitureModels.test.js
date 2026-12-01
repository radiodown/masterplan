import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, Raycaster, Vector3 } from 'three';
import { makeFurnitureModels } from '../src/studio/furnitureModels.js';
import { modelPatch, products } from '../src/studio/productCatalog.js';

test('가구의 발과 봉제선을 포함한 외형이 편집 치수와 회전한 배치 영역에 맞는다', (t) => {
  const library = makeFurnitureModels();
  t.after(() => library.dispose());
  for (const [id, product] of Object.entries(products).filter(([, product]) => product.model)) {
    const model = library.create(modelPatch(id));
    for (const [w, d, h] of [product.size, [615, 1710, 490]]) {
      model.scale.set(w / 1000, h / 1000, d / 1000);
      model.position.set(3, .007, 8);
      model.rotation.y = -Math.PI / 2;
      const bounds = new Box3().setFromObject(model, true);
      const size = bounds.getSize(new Vector3()), center = bounds.getCenter(new Vector3());
      assert.ok(size.distanceTo(new Vector3(d / 1000, h / 1000, w / 1000)) < 1e-6, product.name);
      assert.ok(Math.abs(bounds.min.y - model.position.y) < 1e-6, product.name);
      assert.ok(Math.hypot(center.x - 3, center.z - 8) < 1e-6, product.name);
    }
  }
});

test('제품 번호가 없는 기존 가구와 복제본도 독립적으로 배치할 수 있다', (t) => {
  const library = makeFurnitureModels();
  t.after(() => library.dispose());
  const first = library.create({ type: 'sofa' });
  const copy = library.create({ type: 'sofa', productId: 'old-sofa' });
  const mismatched = library.create({ type: 'sofa', productId: '803.657.17' });
  first.position.x = 4;
  assert.equal(copy.position.x, 0);
  assert.notEqual(first.children[0], copy.children[0]);
  assert.equal(first.children[0].geometry, copy.children[0].geometry);
  assert.equal(copy.children[0].geometry, mismatched.children[0].geometry);
});

test('미케 상판에서 배선 트레이가 보이고 베스토 세 칸의 뒤판으로 케이블이 통한다', (t) => {
  const library = makeFurnitureModels();
  t.after(() => library.dispose());
  function atCatalogSize(id) {
    const item = modelPatch(id), model = library.create(item);
    model.scale.set(item.width / 1000, item.height / 1000, item.depth / 1000);
    model.updateMatrixWorld(true);
    return model;
  }
  const desk = atCatalogSize('803.542.76');
  const down = new Vector3(0, -1, 0);
  const top = new Raycaster(new Vector3(0, 2, 0), down).intersectObject(desk)[0].point.y;
  const tray = new Raycaster(new Vector3(.122, 2, -.175), down).intersectObject(desk)[0].point.y;
  assert.ok(top - tray > .085);

  const consoleUnit = atCatalogSize('902.945.26'), towardsBack = new Vector3(0, 0, -1);
  for (const x of [-.59, 0, .59]) {
    const bay = new Raycaster(new Vector3(x, .19, .4), towardsBack).intersectObject(consoleUnit);
    assert.ok(bay[0].point.z < -.17);
    const slot = new Raycaster(new Vector3(x, .05, .4), towardsBack).intersectObject(consoleUnit);
    assert.equal(slot.length, 0);
  }
});
