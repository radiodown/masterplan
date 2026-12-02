import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, BoxGeometry, MeshStandardMaterial, Raycaster, Vector3 } from 'three';
import { facadeOpenings, perimeterWalls, primaryDressing } from '../src/floorPlan84b.js';
import { makeDressingRoom } from '../src/dressingRoom.js';
import { canStandAt, placementWarnings, viewpoints } from '../src/studio/layout.js';

test('84B 안방 드레스룸 끝벽은 창 없이 이어지고 파우더룸에서 ㄷ자 선반 사이로 걸어갈 수 있다', () => {
  const [[left, back], [right], [, entry]] = primaryDressing.boundary;
  const endWalls = perimeterWalls.filter(([x1, z1, x2, z2]) => z1 < back && z2 === back && x2 > left && x1 < right);
  let covered = left;
  for (const [x1, , x2] of endWalls.sort((a, b) => a[0] - b[0])) {
    assert.ok(x1 <= covered);
    covered = Math.max(covered, x2);
  }
  assert.ok(covered >= right);
  assert.ok(!facadeOpenings.some(([[x1, z1, x2, z2]]) => x1 < right && x2 > left && z1 <= back && z2 >= back));

  const [center, start, yaw] = viewpoints[primaryDressing.id];
  assert.equal(yaw, 0);
  assert.ok(start < entry && canStandAt(center, start, []));
  for (let z = entry + .34; z >= back + .59; z -= .04) assert.ok(canStandAt(center, z, []));
  for (const { rect: [x1, z1, x2, z2] } of primaryDressing.runs) {
    const x = (x1 + x2) / 2, z = (z1 + z2) / 2;
    assert.equal(canStandAt(x, z, []), false);
    const item = { id: 'bin', type: 'custom', x: x * 1000, z: z * 1000, rotation: 0, width: 100, depth: 100, height: 250 };
    assert.ok(placementWarnings(item, []).length);
    assert.deepEqual(placementWarnings({ ...item, height: 75 }, []), []);
  }
});

test('세 면의 선반은 지정 마감재를 쓰고 양쪽 행거봉이 편집기와 같은 위치에 그려진다', t => {
  const box = new BoxGeometry(1, 1, 1), finish = new MeshStandardMaterial();
  const rack = makeDressingRoom(box, finish);
  t.after(() => { rack.dispose(); box.dispose(); finish.dispose(); });
  rack.group.updateMatrixWorld(true);
  const bounds = new Box3().setFromObject(rack.group);
  const [[left, back], [right], [, entry]] = primaryDressing.boundary;
  assert.ok(bounds.min.x >= left && bounds.max.x <= right && bounds.min.z >= back && bounds.max.z <= entry);
  const down = new Vector3(0, -1, 0);
  for (const { kind, rect: [x1, z1, x2, z2], top } of primaryDressing.parts) {
    if (kind !== 'shelf' && kind !== 'rail') continue;
    const ray = new Raycaster(new Vector3((x1 + x2) / 2, top + .015, (z1 + z2) / 2), down);
    const hit = ray.intersectObject(rack.group)[0];
    assert.ok(hit && Math.abs(hit.point.y - top) < .001);
    assert.equal(hit.object.userData.roomId, primaryDressing.id);
    if (kind === 'shelf') assert.equal(hit.object.material, finish);
    else assert.equal(hit.object.material.name, '행거봉');
  }
});
