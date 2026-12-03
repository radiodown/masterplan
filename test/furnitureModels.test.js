import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, Raycaster, Vector3 } from 'three';
import { kitchenWorktop } from '../src/floorPlan84b.js';
import { makeFurnitureModels } from '../src/studio/furnitureModels.js';
import { addFurniture, defaultLayout, exampleLayout, restoreSavedItems } from '../src/studio/layout.js';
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

test('스테나레드의 석영 상판이 조리대 끝에 맞닿고 기본 배치에 의자 네 개가 있다', t => {
  const item = exampleLayout.find(item => item.productId === '604.678.87');
  const [end, back, , front] = kitchenWorktop.sections[2];
  assert.deepEqual([item.width, item.depth, item.height], [1400, 750, 740]);
  assert.equal(item.x + item.width / 2, Math.round(end * 1000));
  assert.equal(item.z, Math.round((back + front) * 500));
  assert.equal(exampleLayout.filter(i => i.productId === item.productId).length, 1);
  assert.ok(!exampleLayout.some(i => i.productId === '803.657.17'));
  assert.equal(exampleLayout.filter(i => i.id.startsWith('example-dining-chair-')).length, 4);
  const library = makeFurnitureModels();
  t.after(() => library.dispose());
  const root = library.create(item);
  root.scale.set(item.width / 1000, item.height / 1000, item.depth / 1000);
  root.updateMatrixWorld(true);
  const top = new Raycaster(new Vector3(0, 1, 0), new Vector3(0, -1, 0)).intersectObject(root)[0];
  assert.equal(top.object.material.name, 'quartz');
  assert.ok(Math.abs(top.point.y - .74) < 1e-6);
  assert.ok(root.children.some(mesh => mesh.material.name === 'bamboo' && mesh.material.map));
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

test('홀메루드 긴 선반은 앞뒤로 열리고 짧은 칸의 중앙에만 보강판이 있다', t => {
  const library = makeFurnitureModels();
  t.after(() => library.dispose());
  const item = modelPatch('005.414.23'), root = library.create(item);
  root.scale.set(item.width / 1000, item.height / 1000, item.depth / 1000);
  root.updateMatrixWorld(true);
  const hit = (from, direction) => new Raycaster(new Vector3(...from), new Vector3(...direction)).intersectObject(root)[0];
  const origin = [-.114, .26, .061], mm = value => Math.round(value * 1000);
  assert.equal(mm(hit(origin, [1, 0, 0]).distance + hit(origin, [-1, 0, 0]).distance), 530);
  for (const [y, opening] of [[.26, 205], [.45, 105]]) {
    const pos = [origin[0], y, origin[2]];
    assert.equal(mm(hit(pos, [0, 1, 0]).distance + hit(pos, [0, -1, 0]).distance), opening);
    assert.equal(hit([pos[0], y, .22], [0, 0, -1]), undefined);
  }
  for (const sign of [-1, 1]) {
    const toward = [0, 0, -sign];
    assert.equal(mm(hit([.205, .30, sign * .30], toward).point.z), sign * 8);
    assert.equal(hit([.33, .30, sign * .30], toward), undefined);
  }
  assert.equal(mm(hit([.32, .25, .06], [0, -1, 0]).point.y), 180);
  assert.equal(mm(hit([0, .01, .002], [0, 1, 0]).point.y), 70);
});

test('거실 홀메루드 두 개의 소품은 선반에 닿고 예전 배치와 복제본에서도 구성이 유지된다', t => {
  const library = makeFurnitureModels();
  t.after(() => library.dispose());
  const tables = defaultLayout.filter(item => item.productId === '005.414.23');
  const legacy = tables.map(({ shelfSet, ...item }) => item);
  const restored = restoreSavedItems(legacy);
  assert.deepEqual(restored.map(item => item.shelfSet).sort(), ['keepsakes', 'reading']);
  for (const item of restored) {
    const root = library.create(item);
    root.scale.set(item.width / 1000, item.height / 1000, item.depth / 1000);
    root.updateMatrixWorld(true);
    const bounds = new Map(root.children.map(mesh => [mesh.material.name, new Box3().setFromObject(mesh, true)]));
    const keepsakes = item.shelfSet === 'keepsakes';
    for (const [finish, bottom, ceiling] of [
      ['terracotta', .180, .385], [keepsakes ? 'bookCloth' : 'printedJacket', .400, .505],
      ...(keepsakes ? [['walnutVeneer', .180, .385]] : []),
    ]) {
      const box = bounds.get(finish);
      assert.ok(box && Math.abs(box.min.y - bottom) < 1e-6, finish);
      assert.ok(box.max.y < ceiling && box.min.z > -.15 && box.max.z < .15, finish);
    }
    assert.equal(bounds.has('walnutVeneer'), keepsakes);
    const pottery = bounds.get('stoneware');
    assert.ok(keepsakes ? pottery.min.x > .16 : pottery.max.x < .1435);
    const copy = addFurniture(null, 'living', restored, item);
    assert.equal(copy.shelfSet, item.shelfSet);
    const copied = library.create(copy);
    assert.deepEqual(copied.children.map(mesh => mesh.geometry.uuid), root.children.map(mesh => mesh.geometry.uuid));
  }
});

test('원바디의 가로 또는 높이를 편집해도 두 도어와 전면 타공이 맞물리고 유리 뒤로 드럼이 보인다', (t) => {
  const library = makeFurnitureModels();
  t.after(() => library.dispose());
  for (const [id, width, height, finish] of [
    ['WH90F2522AAHS', 686, 1890, 'brushedSteel'], ['WH90F2522AAHS', 410, 1890, 'brushedSteel'],
    ['WH90F2522AAHS', 900, 1280, 'brushedSteel'], ['WH90F2522BBHW', 686, 1890, 'powderCoat'],
  ]) {
    const item = modelPatch(id);
    const root = library.create({ ...item, width, height });
    root.scale.set(width / 1000, height / 1000, item.depth / 1000);
    root.updateMatrixWorld(true);
    const windows = [];
    root.traverse(mesh => { if (mesh.material?.name === 'smokedGlass') windows.push(mesh); });
    assert.equal(windows.length, 2);
    for (const glass of windows) {
      const box = new Box3().setFromObject(glass, true), size = box.getSize(new Vector3());
      assert.ok(Math.abs(size.x - size.y) < 1e-6);
      const origin = box.getCenter(new Vector3());
      origin.x += size.x * .23;
      origin.z = 1;
      const hits = new Raycaster(origin, new Vector3(0, 0, -1)).intersectObject(root);
      assert.equal(hits[0].object, glass);
      assert.ok(['metal', 'perforatedSteel'].includes(hits[1].object.material.name));
      assert.ok(hits[0].distance + .09 < hits[1].distance);
      for (const axis of ['x', 'y']) {
        const beside = box.getCenter(new Vector3());
        beside[axis] += size.x * .85;
        beside.z = 1;
        const panel = new Raycaster(beside, new Vector3(0, 0, -1)).intersectObject(root)[0];
        assert.equal(panel.object.material.name, finish);
        if (finish === 'powderCoat') assert.equal('#' + panel.object.material.color.getHexString(), products[id].color);
        assert.ok(panel.distance - hits[0].distance < .075);
      }
    }
  }
});

test('키친핏의 손잡이 홈과 스팀 스테이션의 도킹 입구에 실제 깊이가 있다', (t) => {
  const library = makeFurnitureModels();
  t.after(() => library.dispose());
  function frontDepth(id) {
    const item = modelPatch(id), root = library.create(item);
    root.scale.set(item.width / 1000, item.height / 1000, item.depth / 1000);
    root.updateMatrixWorld(true);
    return (x, y) => new Raycaster(new Vector3(x, y, 1), new Vector3(0, 0, -1)).intersectObject(root)[0].point.z;
  }
  const fridge = frontDepth('RF60DB9KF201');
  assert.ok(fridge(.2, 1.25) - fridge(.2, .84) > .025);
  assert.ok(fridge(.2, .60) - fridge(0, .60) > .025);

  const dock = frontDepth('VR7MD97716G');
  const front = dock(0, .21), camera = dock(0, .07), bay = dock(.186, .085);
  assert.ok(camera > front + .10);
  assert.ok(bay < front - .14);
});
