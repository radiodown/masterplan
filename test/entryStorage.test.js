import assert from 'node:assert/strict';
import test from 'node:test';
import { doorFootprint, doorLeaves, doors, entryPantry, rooms, shoeCabinet } from '../src/floorPlan84b.js';
import { canStandAt, exampleLayout, placementWarnings, pointInBoundary, viewpoints } from '../src/studio/layout.js';

const entry = rooms.find(room => room.id === 'entry');
const door = doors.find(door => door.roomId === entryPantry.id);
const boxAt = (x, z, height) => ({ id: 'box', type: 'custom', x: x * 1000, z: z * 1000,
  width: 120, depth: 120, height, rotation: 0 });

test('현관의 네 짝 신발장과 맞은편 팬트리 양개문 사이로 걸어 들어갈 수 있다', () => {
  const [left, back, right, front] = shoeCabinet.rect;
  const [x1, z1, x2, z2] = door.rect;
  const center = (x1 + x2) / 2;
  assert.ok(front < z1 && z2 === entryPantry.boundary[0][1]);
  assert.equal(shoeCabinet.panels.length, 4);
  let previous = left;
  for (const [start, , end, face] of shoeCabinet.panels) {
    assert.ok(previous < start && start < end && end < right && face === front);
    previous = end;
  }
  const cabinetX = (left + right) / 2, cabinetZ = (back + front) / 2;
  assert.ok(pointInBoundary(cabinetX, cabinetZ, entry.boundary));
  assert.equal(canStandAt(cabinetX, cabinetZ, []), false);
  assert.ok(placementWarnings(boxAt(cabinetX, cabinetZ, 500), []).length);
  const leaves = doorLeaves(door);
  assert.equal(leaves.length, 2);
  for (const { x, z, width, openAngle } of leaves) {
    const tipZ = z + Math.sin(openAngle) * width;
    assert.ok(tipZ < z1 && tipZ > front);
    assert.equal(canStandAt(x + Math.cos(openAngle) * width / 2, (z + tipZ) / 2, []), false);
  }
  for (let z = front + .18; z <= viewpoints[entryPantry.id][1]; z += .025) {
    assert.ok(canStandAt(center, z, exampleLayout));
  }
  for (const room of [entry, entryPantry]) {
    const [x, z] = viewpoints[room.id];
    assert.ok(pointInBoundary(x, z, room.boundary) && canStandAt(x, z, exampleLayout));
  }
});

test('현관 팬트리의 높은 선반 아래에 짐을 놓고 양쪽 선반과의 겹침을 검사한다', () => {
  assert.equal(entryPantry.runs.length, 2);
  for (const { wall, rect: [x1, z1, x2, z2] } of entryPantry.runs) {
    const x = (x1 + x2) / 2, z = (z1 + z2) / 2;
    assert.equal(canStandAt(x, z, []), false);
    assert.ok(placementWarnings(boxAt(x, z, 1700), []).length);
    if (wall === 'south') assert.deepEqual(placementWarnings(boxAt(x, z, 750), []), []);
  }
});

test('현관 팬트리 양개문을 닫으면 통로가 막히고 다시 열면 통과할 수 있다', () => {
  const [x1, z1, x2] = door.rect;
  const x = (x1 + x2) / 2;
  const footprint = angle => doors.flatMap(item => doorLeaves(item).map(leaf =>
    doorFootprint(leaf, item === door ? leaf[angle] : leaf.openAngle)));
  const closed = footprint('closedAngle');
  const opened = footprint('openAngle');
  assert.equal(canStandAt(x, z1, exampleLayout, 1.7, closed), false);
  assert.equal(canStandAt(x, z1, exampleLayout, 1.7, opened), true);
});
