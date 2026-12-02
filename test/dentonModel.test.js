import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, Raycaster, Vector3 } from 'three';
import { makeFurniture } from '../src/studio/furnitureScene.js';
import { addFurniture, mountingOf, patchFurniture } from '../src/studio/layout.js';
import { modelPatch } from '../src/studio/productCatalog.js';

const sku = 'W-DEN85-WAL';

test('덴톤의 그릴을 한 통에서만 분리하면 드라이버가 드러나고 후면 덕트는 캐비닛 안으로 열린다', t => {
  const furniture = makeFurniture({ capabilities: { maxFragmentUniforms: 256 } });
  t.after(() => furniture.dispose());
  const first = { id: 'a', ...modelPatch(sku), x: 0, z: 0, rotation: 0 };
  const second = { ...first, id: 'b', x: 400 };
  furniture.update([first, second]);
  const [body, copy] = furniture.group.children.filter(node => node.isGroup);
  const grille = body.getObjectByName('Grille');
  assert.equal(grille.visible, true);
  furniture.update([{ ...first, grilleOn: false }, second]);
  assert.equal(grille.visible, false);
  assert.equal(copy.getObjectByName('Grille').visible, true);
  body.updateMatrixWorld(true);
  const size = new Box3().setFromObject(body, true).getSize(new Vector3());
  assert.ok(size.distanceTo(new Vector3(.240, .340, .287)) < 1e-6);
  const pieces = body.children.filter(node => node.isMesh);
  function firstHit(x, y, fromBack = false) {
    const z = fromBack ? -.4 : .4;
    return new Raycaster(new Vector3(x, body.position.y + y, z),
      new Vector3(0, 0, fromBack ? 1 : -1)).intersectObjects(pieces)[0];
  }
  assert.equal(firstHit(.044, .116).object.material.name, 'wovenKevlar');
  assert.equal(firstHit(-.014, .265).object.material.name, 'tweeterMesh');
  const back = firstHit(0, .270, true).point.z;
  for (const x of [-.046, .046]) assert.ok(firstHit(x, .270, true).point.z > back + .055);
  const terminal = firstHit(.0063 + .0045, .135, true).point.z;
  assert.ok(Math.abs(back - terminal - .012) < .0001);
});

test('275 mm 깊이의 덴톤 본체가 280 mm 책장에 놓이고 상판의 회전을 따른다', () => {
  const shelf = { id: 'shelf', ...modelPatch('904.773.85'), x: 6000, z: 12100, rotation: 0 };
  const speaker = addFurniture(sku, 'living', [shelf], undefined, shelf.id);
  assert.deepEqual([speaker.x, speaker.z], [shelf.x, shelf.z - 6]);
  assert.equal(mountingOf(speaker, [shelf]).support, shelf);
  assert.equal(mountingOf({ ...speaker, rotation: 45 }, [shelf]).support, undefined);
  const [turned, onTop] = patchFurniture([shelf, speaker], shelf.id, { rotation: 90 });
  assert.deepEqual([onTop.x, onTop.z, onTop.rotation], [turned.x + 6, turned.z, 90]);
  assert.equal(mountingOf(onTop, [turned]).support, turned);
});
