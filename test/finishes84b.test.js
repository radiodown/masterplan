import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { facadeOpenings, interiorCeilingHeight, interiorWalls, kitchenWallCabinets, perimeterWalls, rooms } from '../src/floorPlan84b.js';
import { finishes84b, roomFinishes } from '../src/finishSchedule84b.js';
import { makeWallCladding } from '../src/wallFinishes.js';
import { instanceBuildingMeshes } from '../src/buildingInstances.js';
import { bakeVanityLight } from '../src/bathroomLighting.js';
import { makeBathroomFixtures } from '../src/bathroomScene.js';
import { makeKitchen } from '../src/kitchenScene.js';

test('기본형 상부장의 작업등은 장 아래에서 따뜻한 빛을 조리대로 비춘다', t => {
  const block = new THREE.BoxGeometry(1, 1, 1);
  const finishes = Object.fromEntries(['cabinetPet', 'upperCabinet', 'worktop'].map(key => [key, new THREE.MeshStandardMaterial()]));
  const kitchen = makeKitchen(block, finishes);
  t.after(() => {
    kitchen.dispose();
    block.dispose();
    Object.values(finishes).forEach(material => material.dispose());
  });
  const lights = [];
  kitchen.uppers.traverse(node => { if (node.isLight) lights.push(node); });
  assert.ok(lights.length > 0);
  for (const light of lights) {
    const direction = new THREE.Vector3(0, 0, -1).applyQuaternion(light.getWorldQuaternion(new THREE.Quaternion()));
    assert.ok(light.getWorldPosition(new THREE.Vector3()).y < kitchenWallCabinets.bottom);
    assert.ok(direction.y < 0);
    assert.ok(light.color.r > light.color.g && light.color.g > light.color.b);
  }
});

test('두 욕실은 300각 바닥을 공유하고 실별 벽 타일과 벽지를 구분한다', () => {
  const finish = id => roomFinishes(rooms.find(room => room.id === id));
  assert.equal(finish('shared-bath').floor, finish('primary-bath').floor);
  assert.equal(finishes84b[finish('shared-bath').floor].sample, 'ir-spo-white');
  assert.equal(finishes84b[finish('shared-bath').wall].sample, 'el-36lg');
  assert.equal(finishes84b[finish('primary-bath').wall].sample, 'el-7036');
  assert.equal(finish('living').floor, finish('kitchen').floor);
  assert.equal(finish('bedroom-2').wall, finish('bedroom-3').wall);
  assert.notEqual(finish('bedroom-2').wall, finish('bedroom-1').wall);
  assert.equal(finish('bedroom-2-dressing').wall, finish('pantry-2').wall);
});

test('거울장 아래 조명은 타일 무늬 좌표와 독립적으로 선반 안쪽에서 따뜻하게 퍼진다', (t) => {
  const lamp = new THREE.RectAreaLight(0xffcb98, 48, 1.425, .026);
  lamp.position.set(.108, 1.384, 1.65);
  lamp.up.set(1, 0, 0);
  lamp.lookAt(-.342, .384, 1.65);
  const { texture, uv } = bakeVanityLight(lamp, 1.035, .002);
  t.after(() => texture.dispose());
  const { width, height, data } = texture.image;
  function sample(z, y) {
    const [u, v] = uv(z, y);
    const col = THREE.MathUtils.clamp(Math.floor(u * width), 0, width - 1);
    const row = THREE.MathUtils.clamp(Math.floor(v * height), 0, height - 1);
    const offset = (row * width + col) * 4;
    return Array.from(data.subarray(offset, offset + 3), THREE.DataUtils.fromHalfFloat);
  }
  assert.equal(texture.channel, 1);
  const [red, green, blue] = sample(1.65, 1.32);
  assert.ok(red > green && green > blue && blue > 0);
  assert.ok(red > sample(1.65, 1.07)[0]);
  assert.ok(red > sample(.94, 1.32)[0]);
  assert.deepEqual(sample(1.65, .95), [0, 0, 0]);
  assert.deepEqual(sample(1.65, 1.50), [0, 0, 0]);
});

test('두 욕실의 거울과 샤워 유리는 확대와 보행 중에도 장면을 다시 그리지 않는다', t => {
  const gradient = () => ({ addColorStop() {} });
  const context = { createLinearGradient: gradient, createRadialGradient: gradient, fillRect() {} };
  const savedDocument = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => context }) };
  t.after(() => {
    if (savedDocument === undefined) delete globalThis.document;
    else globalThis.document = savedDocument;
  });
  const box = new THREE.BoxGeometry();
  const surfaces = { sharedBath: new THREE.MeshStandardMaterial(), primaryBath: new THREE.MeshStandardMaterial() };
  const pending = new Map();
  const fixtures = makeBathroomFixtures(box, surfaces, { load(url, onLoad) {
    const map = new THREE.Texture();
    pending.set(new URL(url).pathname.split('/').pop(), { map, ready: () => onLoad(map) });
    return map;
  } });
  t.after(() => { fixtures.dispose(); box.dispose(); Object.values(surfaces).forEach(m => m.dispose()); });

  fixtures.group.traverse(node => assert.ok(!node.isReflector && !(node instanceof THREE.CubeCamera)));
  for (const room of fixtures.group.children) {
    const id = room.userData.roomId;
    const mirror = room.children.find(node => node.material?.name === '욕실 거울');
    assert.ok(mirror?.isMesh);
    const { map, ready } = pending.get(`${id}-mirror.webp`);
    assert.ok(mirror.material.uniforms.panorama.value.isCanvasTexture);
    ready();
    assert.equal(mirror.material.uniforms.panorama.value, map);
    assert.equal(mirror.onBeforeRender, THREE.Object3D.prototype.onBeforeRender);
    fixtures.setView(false, false, id);
    assert.ok(mirror.visible);
    fixtures.setView(true, true);
    fixtures.setWalkPosition({ x: room.position.x + room.scale.x, z: room.position.z + 1 });
    assert.ok(mirror.visible);
  }
});

test('칸막이의 양면, 창턱, 개구부와 절개 높이에 맞춰 마감한다', () => {
  const model = new THREE.Group();
  const surfaces = Object.fromEntries(Object.keys(finishes84b).map(key => [key, new THREE.MeshBasicMaterial({ name: key })]));
  const cladding = makeWallCladding(model, surfaces);
  for (const rect of [...perimeterWalls, ...interiorWalls]) cladding.addWall(rect, 0, interiorCeilingHeight);
  for (const [rect, sill] of facadeOpenings) cladding.addWall(rect, 0, sill);
  cladding.build();
  model.updateMatrixWorld();
  function at(x, y, z, dx, dz) {
    const visible = [];
    model.traverseVisible(part => { if (part.isMesh) visible.push(part); });
    const ray = new THREE.Raycaster(new THREE.Vector3(x, y, z), new THREE.Vector3(dx, 0, dz), 0, .48);
    return ray.intersectObjects(visible, false)[0]?.object.material.name;
  }
  try {
    cladding.setHeight(false);
    assert.equal(at(4.2, 1, 12.7, -1, 0), 'art');
    assert.equal(at(3.5, 1, 12.7, 1, 0), 'primaryPaper');
    assert.equal(at(4.2, .04, 12.7, -1, 0), 'trim');
    assert.equal(at(4.2, 1, 11.0, -1, 0), undefined);
    assert.equal(at(4.2, 1, 13.76, -1, 0), 'art');
    assert.equal(at(4.2, 1, 14.99, -1, 0), 'art');
    assert.equal(at(8.0, 1, 11.5, 1, 0), 'livingPaper');
    assert.equal(at(8.0, 1, 12.9, 1, 0), undefined);
    assert.equal(at(8.0, .16, 12.9, 1, 0), 'livingPaper');
    assert.equal(at(6.2, 1, 10.65, 0, -1), undefined);
    assert.equal(at(4.2, 1.7, 12.7, -1, 0), undefined);
    cladding.setHeight(true);
    assert.equal(at(4.2, 1.7, 12.7, -1, 0), 'art');
    assert.equal(at(4.2, 1.7, 14.99, -1, 0), 'art');
  } finally {
    cladding.dispose();
    for (const material of Object.values(surfaces)) material.dispose();
  }
});

test('부재를 묶어도 절개 높이와 좌우 반전된 욕실의 선택 위치가 일치한다', (t) => {
  const model = new THREE.Group(), room = new THREE.Group();
  room.position.x = 4;
  room.scale.x = -1;
  model.add(room);
  const geometry = new THREE.BoxGeometry(), wall = new THREE.MeshStandardMaterial();
  const glass = new THREE.MeshStandardMaterial({ transparent: true, opacity: .14 });
  const walls = [0, 2].map(x => {
    const mesh = new THREE.Mesh(geometry, wall);
    mesh.position.set(x, 1, 0);
    mesh.scale.y = 2;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.roomId = 'primary-bath';
    return mesh;
  });
  const panes = [new THREE.Mesh(geometry, glass), new THREE.Mesh(geometry, glass)];
  for (const pane of panes) pane.position.z = 3;
  room.add(...walls, ...panes);
  const instances = instanceBuildingMeshes(model, new Set(walls));
  t.after(() => { instances.dispose(); geometry.dispose(); wall.dispose(); glass.dispose(); });
  const batch = room.children.find(part => part.isInstancedMesh);
  assert.equal(batch.count, 2);
  assert.ok(batch.castShadow && batch.receiveShadow);
  assert.ok(panes.every(pane => pane.parent === room));

  const ray = new THREE.Raycaster();
  function hit(x) {
    model.updateMatrixWorld();
    ray.set(new THREE.Vector3(x, 4, 0), new THREE.Vector3(0, -1, 0));
    return ray.intersectObject(batch)[0];
  }
  assert.equal(hit(4).object.userData.roomId, 'primary-bath');
  assert.equal(hit(2).point.y, 2);
  walls[0].scale.y = 1;
  walls[0].position.y = .5;
  walls[1].visible = false;
  instances.updateHeight();
  assert.equal(batch.count, 1);
  assert.equal(hit(4).point.y, 1);
  assert.equal(hit(2), undefined);
  walls[1].visible = true;
  instances.updateHeight();
  assert.equal(hit(2).point.y, 2);
});
