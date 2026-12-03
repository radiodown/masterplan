import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, Raycaster, Vector3 } from 'three';
import { interiorCeilingHeight } from '../src/floorPlan84b.js';
import { makeFurnitureModels } from '../src/studio/furnitureModels.js';
import { makeFurniture } from '../src/studio/furnitureScene.js';
import { attachLampLight, setSuspensionLength } from '../src/studio/lampModels.js';
import { addFurniture, canStandAt, exampleLayout, mountingOf, patchFurniture, placementWarnings } from '../src/studio/layout.js';
import { modelPatch, productOf } from '../src/studio/productCatalog.js';

const itemAt = (id, productId, x, z, rotation = 0) => ({ id, ...modelPatch(productId), x, z, rotation });

test('예시 배치의 탁상등은 실제 상판 높이에 놓이고 식탁과 펜던트 사이가 비어 있다', () => {
  for (const item of exampleLayout) assert.deepEqual(placementWarnings(item, exampleLayout), [], item.name);
  for (const [lampId, hostId, top] of [['example-nessino', 'example-side-table', 501], ['example-task-light', 'example-desk', 750]]) {
    const lamp = exampleLayout.find(item => item.id === lampId);
    const { bottom, support } = mountingOf(lamp, exampleLayout);
    assert.equal(support.id, hostId);
    assert.ok(Math.abs(bottom - mountingOf(support, exampleLayout).bottom - top) < .001);
  }
  const pendant = exampleLayout.find(item => item.id === 'example-pendant');
  assert.equal(mountingOf(pendant, exampleLayout).bottom, interiorCeilingHeight * 1000 - pendant.height);
  assert.ok(placementWarnings({ ...pendant, drop: 1800 }, exampleLayout).includes('다른 가구와 겹쳐요.'));
});

test('편심 받침의 탁상등이 책상의 이동·회전·크기 변경을 따르고 상판 밖에서는 바닥으로 내려간다', () => {
  const desk = itemAt('desk', '803.542.76', 6000, 12000);
  // 모델 중심보다 140 mm 왼쪽에 있는 톨로메오의 받침은 현재 책상 중심에서 (300, 50)이다.
  const lamp = itemAt('lamp', 'A011800', 6440, 12050);
  const items = [desk, lamp];
  const moved = patchFurniture(items, desk.id, { x: 6800, z: 13000, rotation: 90, width: 1400, depth: 700, height: 850 });
  assert.deepEqual([moved[1].x, moved[1].z, moved[1].rotation], [6730, 13540, 90]);
  const mount = mountingOf(moved[1], moved);
  assert.equal(mount.support.id, desk.id);
  assert.equal(mount.bottom, mountingOf(moved[0], moved).bottom + 850);
  assert.equal(mountingOf(moved[1], [moved[1]]).support, undefined);
  assert.equal(mountingOf(moved[1], [moved[1]]).bottom, mountingOf(moved[0], moved).bottom);
  assert.equal(mountingOf({ ...lamp, x: 6990 }, items).support, undefined);
});

test('새 탁상등은 선택한 상판에 놓이고 원형 트레이 테두리와 다른 조명을 피한다', () => {
  const desk = itemAt('desk', '803.542.76', 5500, 12500);
  const tray = itemAt('tray', '004.119.97', 7300, 13000);
  const hosts = [desk, tray];
  const first = addFurniture('0039070A', 'living', hosts, undefined, tray.id);
  assert.equal(mountingOf(first, hosts).support.id, tray.id);
  assert.equal(mountingOf({ ...first, x: tray.x + 130, z: tray.z + 130 }, hosts).support, undefined);
  const second = addFurniture('A011800', 'living', [...hosts, first], undefined, tray.id);
  assert.equal(mountingOf(second, hosts).support.id, desk.id);
  assert.deepEqual(placementWarnings(second, [...hosts, first, second]), []);
  assert.ok(placementWarnings({ ...first, id: 'duplicate' }, [...hosts, first]).includes('다른 가구와 겹쳐요.'));
});

test('같은 펜던트 밑을 지날 수 있는지는 실제 설치 높이와 사람의 키에 따라 달라진다', () => {
  const pendant = itemAt('pendant', '1053010A', 6100, 12100);
  assert.ok(canStandAt(6.1, 12.1, []));
  assert.ok(canStandAt(6.1, 12.1, [pendant], 1.5));
  assert.equal(canStandAt(6.1, 12.1, [pendant], 1.7), false);
  assert.equal(canStandAt(6.1, 12.1, [{ ...pendant, drop: 1000 }], 1.5), false);
});

test('현수 길이를 바꾸면 전선만 늘어나고 천장 덮개와 유리구의 실측 크기가 유지된다', (t) => {
  const library = makeFurnitureModels();
  t.after(() => library.dispose());
  const item = itemAt('pendant', '1053010A', 0, 0), root = library.create(item);
  root.scale.set(item.width / 1000, item.height / 1000, item.depth / 1000);
  const meshes = Object.fromEntries(root.children.map(mesh => [mesh.material.name, mesh]));
  const bounds = mesh => new Box3().setFromObject(mesh, true);
  function suspend(drop) {
    root.position.y = interiorCeilingHeight - drop / 1000;
    setSuspensionLength(root, drop / item.height - 1);
    root.updateMatrixWorld(true);
  }
  suspend(item.height);
  const oldCord = bounds(meshes.suspensionCord), oldGlobe = bounds(meshes.diffuser), oldCanopy = bounds(meshes.canopy);
  suspend(item.height + 350);
  const cord = bounds(meshes.suspensionCord), globe = bounds(meshes.diffuser), canopy = bounds(meshes.canopy);
  assert.ok(Math.abs(cord.max.y - oldCord.max.y) < 1e-6);
  assert.ok(Math.abs(cord.min.y - oldCord.min.y + .35) < 1e-6);
  assert.ok(canopy.max.distanceTo(oldCanopy.max) < 1e-6 && canopy.min.distanceTo(oldCanopy.min) < 1e-6);
  assert.ok(Math.abs(globe.max.y - oldGlobe.max.y + .35) < 1e-6);
  assert.ok(globe.getSize(new Vector3()).distanceTo(oldGlobe.getSize(new Vector3())) < 1e-6);
});

test('탁상등·플로어 램프·펜던트의 배광과 제품별 독립 소등을 지원한다', (t) => {
  const library = makeFurnitureModels();
  t.after(() => library.dispose());
  for (const [id, direction, shade = 'diffuser'] of [
    ['0039070A', 0], ['A011800', -1], ['1640W10APP', 1], ['1053010A', 0], ['LH65MAP', 0, 'opalDiffuser'],
  ]) {
    const item = modelPatch(id), first = library.create(item), second = library.create(item);
    const light = attachLampLight(first, productOf(item));
    assert.equal(light.parent, first);
    if (direction) {
      assert.ok(light.isSpotLight && light.target.parent === first);
      assert.equal(Math.sign(light.target.position.y - light.position.y), direction);
    } else assert.ok(light.isPointLight);
    const firstShade = first.children.find(mesh => mesh.material?.name === shade);
    const secondShade = second.children.find(mesh => mesh.material?.name === shade);
    library.setLightOn(first, false);
    assert.equal(firstShade.material.emissive.getHex(), 0);
    assert.notEqual(secondShade.material.emissive.getHex(), 0);
    library.setLightOn(first, true);
    assert.equal(firstShade.material, secondShade.material);
  }
});

test('이샥트는 두 확산판에서 서로 다른 방향으로 빛을 내고 광원 제한과 가구별 전원을 따른다', t => {
  const furniture = makeFurniture({ capabilities: { maxFragmentUniforms: 224 } });
  t.after(() => furniture.dispose());
  const items = [6000, 6600, 7200].map((x, i) => itemAt(String(i), '904.597.15', x, 12100, 90));
  furniture.update(items);
  furniture.group.updateMatrixWorld(true);
  const roots = furniture.group.children.filter(child => child.isGroup);
  const spots = root => root.children.filter(child => child.isSpotLight);
  const [upper, reading] = spots(roots[0]);
  assert.equal(spots(roots[0]).length, 2);
  for (const light of [upper, reading]) {
    const origin = light.getWorldPosition(new Vector3());
    const direction = light.target.getWorldPosition(new Vector3()).sub(origin).normalize();
    if (light === upper) assert.ok(direction.y > .999);
    else assert.ok(direction.y < -.95 && direction.x < -.10);
    const [surface] = new Raycaster(origin, direction.negate(), 0, .005).intersectObject(roots[0]);
    assert.equal(surface?.object.material.name, 'diffuser');
  }
  const eye = roots[0].position.clone();
  furniture.lightView(eye, 'living');
  assert.equal(roots.flatMap(spots).filter(light => light.visible).length, 4);
  furniture.update(items.map((item, index) => index === 0 ? { ...item, lightOn: false } : item));
  furniture.lightView(eye, 'living');
  assert.deepEqual(roots.map(root => spots(root).filter(light => light.visible).length), [0, 2, 2]);
  const emission = root => root.children.find(mesh => mesh.material?.name === 'diffuser').material.emissive.getHex();
  assert.equal(emission(roots[0]), 0);
  assert.notEqual(emission(roots[1]), 0);
});
