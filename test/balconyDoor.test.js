import assert from 'node:assert/strict';
import test from 'node:test';
import { balconyDoor, balconyDoorPanels, balconyPanelFootprint, doorFootprint, doorLeaves, doors } from '../src/floorPlan84b.js';
import { canStandAt, exampleLayout } from '../src/studio/layout.js';

test('안방에서 발코니로 이어지는 오른쪽 통로는 미닫이문을 열었을 때만 통과할 수 있다', () => {
  const [, front, , back] = balconyDoor;
  const [, slidingPanel] = balconyDoorPanels;
  const openedDoors = doors.flatMap(door => doorLeaves(door).map(leaf => doorFootprint(leaf, leaf.openAngle)));
  const openFootprints = [...openedDoors, balconyPanelFootprint(slidingPanel, 1)];
  const passageX = 3.05;
  const middleZ = (front + back) / 2;

  assert.equal(canStandAt(passageX, middleZ, exampleLayout), false);
  for (let z = front - .35; z <= back + .35; z += .025) {
    assert.ok(canStandAt(passageX, z, exampleLayout, 1.74, openFootprints));
  }
  assert.equal(canStandAt(2.40, middleZ, exampleLayout, 1.74, openFootprints), false);
});
