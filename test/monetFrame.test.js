import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, Raycaster, Vector3 } from 'three';
import { floorSurfaceHeight, rooms } from '../src/floorPlan84b.js';
import { roomWallEdges } from '../src/roomWallFaces.js';
import { makeFurnitureModels } from '../src/studio/furnitureModels.js';
import { makeFurniture } from '../src/studio/furnitureScene.js';
import { addFurniture, exampleLayout, frameSurfaceOptions, mountingOf, patchFurniture, placementWarnings, restoreSavedItems } from '../src/studio/layout.js';

const living = rooms.find(room => room.id === 'living');
const wall = roomWallEdges(living).find(edge => edge.finish === 'art');
const print = exampleLayout.find(item => item.productId === 'W1276');

test('W1276의 앞면이 거실을 향하고 소파 등받이 위에 20 cm 이상 남는다', t => {
  const sofa = exampleLayout.find(item => item.id === 'example-sofa');
  const mount = mountingOf(print, exampleLayout);
  assert.equal(print.z, sofa.z);
  assert.equal(mount.bottom + print.height / 2 - floorSurfaceHeight(living) * 1000, 1450);
  assert.ok(mount.bottom - mountingOf(sofa, exampleLayout).bottom - sofa.height > 200);
  assert.deepEqual(placementWarnings(print, exampleLayout), []);

  const library = makeFurnitureModels();
  t.after(() => library.dispose());
  const frame = library.create(print);
  frame.scale.set(print.width / 1000, print.height / 1000, print.depth / 1000);
  frame.rotation.y = -print.rotation * Math.PI / 180;
  frame.position.set(print.x / 1000, mount.bottom / 1000, print.z / 1000);
  frame.updateMatrixWorld(true);
  const eye = new Vector3(7, (mount.bottom + print.height / 2) / 1000, print.z / 1000);
  const [hit] = new Raycaster(eye, new Vector3(-1, 0, 0)).intersectObject(frame);
  assert.equal(hit.object.material.name, 'monetPrint');
  assert.ok(hit.uv.distanceTo({ x: .5, y: .5 }) < .00001);
});

test('액자를 추가·복제·이동·확대한 뒤에도 아트월에 붙고 저장한 설치 높이가 복원된다', () => {
  const first = addFurniture('W1276', 'living', []);
  assert.equal(first.z, Math.round((wall.start + wall.end) * 500));
  const copy = addFurniture('W1276', 'living', exampleLayout, print);
  assert.equal(copy.x, print.x);
  assert.deepEqual(placementWarnings(copy, exampleLayout), []);
  const [changed] = patchFurniture([first], first.id, { width: 1500, depth: 65, centerHeight: 1510,
    rotation: 90, x: 6800, z: Math.round(wall.end * 1000) });
  assert.equal(changed.height, 990);
  assert.equal(changed.rotation, 270);
  assert.ok(Math.abs(changed.x - changed.depth / 2 - wall.fixed * 1000 - 2) <= .5);
  assert.equal(changed.z + changed.width / 2, Math.round(wall.end * 1000));
  const [restored] = restoreSavedItems(JSON.parse(JSON.stringify([changed])));
  const mount = mountingOf(restored, [restored]);
  assert.equal(mount.bottom + mount.height / 2 - floorSurfaceHeight(living) * 1000, 1510);
});

test('모네 액자는 칼락스 상판에 맞춰지고, 선반의 이동과 저장된 배치를 따른다', t => {
  const shelf = exampleLayout.find(item => item.id === 'example-shelf');
  const items = [shelf, print];
  const { patch } = frameSurfaceOptions(print, items).find(({ host }) => host === shelf);
  const placed = patchFurniture(items, print.id, patch);
  const frame = placed[1];
  assert.ok(frame.width < print.width && frame.width <= shelf.width);
  assert.equal(frame.height, Math.round(frame.width * print.height / print.width));
  assert.equal(mountingOf(frame, placed).support, shelf);
  assert.deepEqual(placementWarnings(frame, placed), []);

  const moved = patchFurniture(placed, shelf.id, { x: shelf.x + 100, rotation: 90, height: 900 });
  const [restoredShelf, restoredFrame] = restoreSavedItems(JSON.parse(JSON.stringify(moved)));
  assert.equal(restoredFrame.x, restoredShelf.x);
  assert.equal(restoredFrame.rotation, restoredShelf.rotation);
  assert.equal(mountingOf(restoredFrame, moved).bottom, mountingOf(restoredShelf, moved).bottom + restoredShelf.height);

  const scene = makeFurniture({ capabilities: { maxFragmentUniforms: 256 } });
  t.after(() => scene.dispose());
  scene.update([restoredShelf, restoredFrame]);
  const [, shelfModel, frameModel] = scene.group.children;
  const shelfTop = new Box3().setFromObject(shelfModel, true).max.y;
  const frameBottom = new Box3().setFromObject(frameModel, true).min.y;
  assert.ok(Math.abs(frameBottom - shelfTop) < .001);

  const wallItems = patchFurniture(moved, restoredFrame.id, { frameMount: 'wall' });
  assert.equal(wallItems[1].rotation, 270);
  assert.equal(mountingOf(wallItems[1], wallItems).support, undefined);
});
