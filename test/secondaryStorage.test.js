import assert from 'node:assert/strict';
import test from 'node:test';
import { BoxGeometry, MeshStandardMaterial, Raycaster, Vector3 } from 'three';
import { bedroom2Dressing, corridorPantry, doorLeaves, doors, rooms } from '../src/floorPlan84b.js';
import { makeStorageShelves } from '../src/dressingRoom.js';
import { canStandAt, exampleLayout, placementWarnings, pointInBoundary, viewpoints } from '../src/studio/layout.js';

test('복도와 침실 2에서 열린 양개문 사이로 각 수납실에 걸어 들어간다', () => {
  for (const [rack, outside, start, end] of [
    [corridorPantry, 'corridor', [4.48, 7.06], [5.61, 7.06]],
    [bedroom2Dressing, 'bedroom-2', [7.035, 5.60], [7.035, 7.05]],
  ]) {
    const neighbour = rooms.find(room => room.id === outside);
    const leaves = doorLeaves(doors.find(door => door.roomId === rack.id));
    assert.equal(leaves.length, 2);
    for (const { x, z, openAngle, width } of leaves) {
      assert.ok(pointInBoundary(x + Math.cos(openAngle) * width, z + Math.sin(openAngle) * width, neighbour.boundary));
    }
    for (let i = 0; i <= 50; i++) {
      const x = start[0] + (end[0] - start[0]) * i / 50, z = start[1] + (end[1] - start[1]) * i / 50;
      assert.ok(canStandAt(x, z, exampleLayout));
    }
    const [x, z] = viewpoints[rack.id];
    assert.ok(pointInBoundary(x, z, rack.boundary) && canStandAt(x, z, exampleLayout));
    for (const { rect: [x1, z1, x2, z2] } of rack.runs) assert.equal(canStandAt((x1 + x2) / 2, (z1 + z2) / 2, []), false);
  }
});

test('팬트리 2의 큰 짐 자리와 침실 2 드레스룸의 긴 옷·2단 행거가 3D와 일치한다', t => {
  assert.deepEqual(corridorPantry.runs.map(run => run.wall), ['north', 'east']);
  assert.deepEqual(bedroom2Dressing.runs.map(run => run.wall), ['south', 'west', 'east']);
  const bin = { id: 'bin', type: 'custom', x: 5980, z: 7030, width: 160, depth: 340, height: 750, rotation: 0 };
  assert.deepEqual(placementWarnings(bin, []), []);
  assert.ok(placementWarnings({ ...bin, height: 1200 }, []).length);

  const box = new BoxGeometry(1, 1, 1), finish = new MeshStandardMaterial();
  t.after(() => { box.dispose(); finish.dispose(); });
  const rails = bedroom2Dressing.parts.filter(part => part.kind === 'rail');
  assert.equal(rails.filter(part => part.rect[0] < bedroom2Dressing.center[0]).length, 1);
  assert.equal(rails.filter(part => part.rect[0] > bedroom2Dressing.center[0]).length, 2);
  for (const layout of [corridorPantry, bedroom2Dressing]) {
    const rack = makeStorageShelves(box, finish, layout, layout.id);
    t.after(() => rack.dispose());
    rack.group.updateMatrixWorld(true);
    for (const { kind, rect: [x1, z1, x2, z2], top } of layout.parts) {
      if (kind !== 'shelf' && kind !== 'rail') continue;
      const ray = new Raycaster(new Vector3((x1 + x2) / 2, top + .012, (z1 + z2) / 2), new Vector3(0, -1, 0));
      const hit = ray.intersectObject(rack.group)[0];
      assert.ok(hit && Math.abs(hit.point.y - top) < .001);
      assert.equal(hit.object.userData.roomId, layout.id);
      if (kind === 'shelf') assert.equal(hit.object.material, finish);
    }
  }
});
