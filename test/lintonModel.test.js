import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, Raycaster, Vector3 } from 'three';
import { makeFurniture } from '../src/studio/furnitureScene.js';
import { addFurniture, mountingOf, placementWarnings, restoreSavedItems, speakerStandPatch } from '../src/studio/layout.js';
import { listedProductEntries, modelPatch, productOf } from '../src/studio/productCatalog.js';

const sku = 'W-LIN85-WAL';

test('린톤은 받침대와 함께 바닥에 놓이고 분리한 본체는 330 mm 선반에 놓인다', () => {
  assert.ok(listedProductEntries.some(([id]) => id === sku));
  const shelf = { id: 'shelf', ...modelPatch('703.518.86'), x: 6000, z: 12100, rotation: 0, depth: 330 };
  const placed = addFurniture(sku, 'living', [shelf], undefined, shelf.id);
  assert.deepEqual([placed.width, placed.depth, placed.height, placed.standOn], [300, 360, 1002, true]);
  assert.equal(mountingOf(placed, [shelf]).support, undefined);
  const bare = { ...placed, ...speakerStandPatch(placed, [shelf, placed], false), x: shelf.x, z: shelf.z - 15 };
  assert.equal(bare.height, 565);
  assert.equal(mountingOf(bare, [shelf]).support, shelf);
  assert.equal(mountingOf(bare, [{ ...shelf, depth: 329 }]).support, undefined);
  const reattached = { ...bare, ...speakerStandPatch(bare, [bare, shelf], true) };
  assert.equal(reattached.height, 1002);
  assert.deepEqual(placementWarnings(reattached, [reattached, shelf]), []);
  const { standOn, ...legacy } = bare;
  const [restored] = restoreSavedItems([legacy]);
  assert.equal(productOf(restored).mount, 'surface');
  assert.equal(mountingOf(restored, [shelf]).support, shelf);
  const scaled = { ...bare, height: 1130, grilleOn: false };
  assert.deepEqual(speakerStandPatch(scaled, [], true), { standOn: true, height: 2004 });
});

test('린톤의 그릴 아래에 세 유닛이 있고 뒷판에는 두 개의 열린 포트와 30 mm 단자 한 쌍이 있다', t => {
  const furniture = makeFurniture({ capabilities: { maxFragmentUniforms: 256 } });
  t.after(() => furniture.dispose());
  const item = { id: 'linton', ...modelPatch(sku), x: 0, z: 0, rotation: 0 };
  const copy = { ...item, id: 'copy', x: 600 };
  furniture.update([item, copy]);
  const [body, other] = furniture.group.children.filter(node => node.isGroup);
  body.updateMatrixWorld(true);
  const stand = body.getObjectByName('Stand'), speaker = body.getObjectByName('Speaker');
  const standBounds = new Box3().setFromObject(stand, true);
  assert.ok(standBounds.getSize(new Vector3()).distanceTo(new Vector3(.300, .437, .330)) < 1e-6);
  assert.ok(Math.abs(standBounds.max.y - new Box3().setFromObject(speaker, true).min.y) < 1e-6);
  function hit(x, y, rear = false) {
    const meshes = [];
    body.traverseVisible(node => { if (node.isMesh) meshes.push(node); });
    return new Raycaster(new Vector3(x, body.position.y + y, rear ? -.4 : .4),
      new Vector3(0, 0, rear ? 1 : -1)).intersectObjects(meshes, false)[0];
  }
  assert.equal(hit(.052, .437 + .147).object.material.name, 'lintonCloth');
  assert.equal(hit(.129, .220).object.material.name, 'powderCoat');
  assert.equal(hit(0, .220), undefined);
  furniture.update([{ ...item, ...speakerStandPatch(item, [], false), grilleOn: false }, copy]);
  body.updateMatrixWorld(true);
  assert.equal(stand.visible, false);
  assert.equal(other.getObjectByName('Stand').visible, true);
  assert.equal(other.getObjectByName('Grille').visible, true);
  assert.ok(Math.abs(new Box3().setFromObject(speaker, true).min.y - body.position.y) < 1e-6);
  assert.equal(hit(.052, .147).object.material.name, 'matteKevlar');
  assert.equal(hit(.037, .346).object.material.name, 'matteKevlar');
  assert.equal(hit(-.014, .487).object.material.name, 'tweeterMesh');
  const back = hit(0, .147, true).point.z;
  for (const x of [-.075, .075]) assert.ok(hit(x, .147, true).point.z > back + .09);
  for (const x of [-.015, .015]) assert.ok(Math.abs(back - hit(x + .004, .071, true).point.z - .030) < .0001);
});
