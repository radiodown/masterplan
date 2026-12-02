import assert from 'node:assert/strict';
import test from 'node:test';
import { BoxGeometry, MeshStandardMaterial, Raycaster, Texture, Vector3 } from 'three';
import { powderVanity } from '../src/floorPlan84b.js';
import { makePowderVanity } from '../src/powderVanity.js';
import { addFurniture, canStandAt, mountingOf, placementWarnings, viewpoints } from '../src/studio/layout.js';

test('하부 수납장은 가구 배치를 막고 화장대 앞 통로와 상판을 사용할 수 있다', () => {
  const [left, back, right, end] = powderVanity.counter;
  const x = (left + right) / 2, z = (back + end) / 2;
  assert.equal(canStandAt(x, z, []), false);
  const [eyeX, eyeZ] = viewpoints.powder;
  assert.equal(canStandAt(eyeX, eyeZ, []), true);

  const stool = { id: 'stool', type: 'custom', x: x * 1000, z: z * 1000, rotation: 0, width: 320, depth: 320, height: 450 };
  assert.ok(placementWarnings(stool, []).length);
  assert.deepEqual(placementWarnings({ ...stool, x: (right + .23) * 1000 }, []), []);
  assert.ok(placementWarnings({ ...stool, height: 800 }, []).length);

  const lamp = addFurniture('0039070A', 'powder', []);
  const mount = mountingOf(lamp, []);
  assert.equal(mount.support.name, '화장대');
  assert.equal(mount.bottom, Math.round(powderVanity.top * 1000) + 1);
  assert.deepEqual(placementWarnings(lamp, []), []);
});

test('양쪽 문짝과 상단 서랍이 걸레받이 위에서 상판 아래까지 수납장 전면을 채운다', t => {
  const box = new BoxGeometry(1, 1, 1);
  const finishes = { cabinetPet: new MeshStandardMaterial(), entryStone: new MeshStandardMaterial() };
  const vanity = makePowderVanity(box, finishes, { load: () => new Texture() });
  t.after(() => {
    vanity.dispose();
    box.dispose();
    for (const surface of Object.values(finishes)) surface.dispose();
  });
  vanity.group.updateMatrixWorld(true);
  const [, back, front, end] = powderVanity.counter;
  function frontAt(y, z) {
    const ray = new Raycaster(new Vector3(front + .1, y, z), new Vector3(-1, 0, 0));
    return ray.intersectObject(vanity.group)[0];
  }
  for (const offset of [.2, .8]) {
    const z = back + (end - back) * offset;
    for (const y of [.11, .45, .68]) {
      const hit = frontAt(y, z);
      assert.equal(hit.object.material, finishes.cabinetPet);
      assert.ok(Math.abs(hit.point.x - front) < .015);
    }
    assert.ok(Math.abs(frontAt(.035, z).point.x - powderVanity.plinth[2]) < .001);
  }
  const middle = (back + end) / 2;
  assert.ok(frontAt(.45, middle).point.x < frontAt(.45, middle + .02).point.x - .002);
  assert.equal(frontAt(.68, middle).object.material, finishes.cabinetPet);
});
