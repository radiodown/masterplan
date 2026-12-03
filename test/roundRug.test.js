import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, Raycaster, Vector3 } from 'three';
import { rooms } from '../src/floorPlan84b.js';
import { makeFurniture } from '../src/studio/furnitureScene.js';
import { addFurniture, canStandAt, itemContains, patchFurniture, placementWarnings, planOrder, restoreSavedItems } from '../src/studio/layout.js';
import { furnishingColor, listedProductEntries, modelPatch, roundRugId, rugTones } from '../src/studio/productCatalog.js';
import { currentRoomPalette } from '../src/studio/roomPalette.js';

const rug = { id: 'rug', ...modelPatch(roundRugId), x: 6000, z: 12500, rotation: 33 };

test('소프트 러그는 원 안쪽만 선택하고 벽, 가구, 보행을 실제 바닥 면적으로 판정한다', () => {
  assert.equal(listedProductEntries.filter(([id]) => id === roundRugId).length, 1);
  assert.deepEqual([rug.width, rug.depth, rug.height], [1600, 1600, 28]);
  const nearWall = { ...rug, x: 4700, z: 10700, rotation: 0 };
  assert.deepEqual(placementWarnings(nearWall, []), []);
  assert.ok(placementWarnings({ ...nearWall, productId: 'library-rug' }, []).includes('가구가 벽 또는 창호와 겹쳐요.'));
  assert.equal(itemContains(rug, 6.79, 12.5), true);
  assert.equal(itemContains(rug, 6.6, 13.1), false);
  assert.ok(canStandAt(6, 12.5, [rug]));
  const desk = { ...rug, id: 'desk', ...modelPatch('803.542.76') };
  assert.equal(planOrder([desk, rug])[0], rug);
  assert.ok(!placementWarnings(rug, [desk]).includes('다른 가구와 겹쳐요.'));
});

test('색, 지름과 이름은 배치별로 저장되며 색상표에도 선택한 톤이 반영된다', () => {
  const room = rooms.find(r => r.id === 'living');
  assert.equal(furnishingColor(rug), rugTones[0].color);
  assert.equal(furnishingColor({ ...rug, rugTone: 'unknown' }), rugTones[0].color);
  let [item] = patchFurniture([rug], rug.id, { width: 1780, name: '오디오 앞' });
  for (const { id, label, color } of rugTones) {
    [item] = patchFurniture([item], item.id, { rugTone: id });
    assert.deepEqual([item.width, item.depth, item.x, item.z, item.rotation, item.name], [1780, 1780, 6000, 12500, 33, '오디오 앞']);
    const copy = addFurniture(null, 'living', [item], item);
    assert.equal(copy.rugTone, id);
    assert.equal(restoreSavedItems(JSON.parse(JSON.stringify([item])))[0].rugTone, id);
    assert.equal(currentRoomPalette(room, [item]).find(row => row.color === color).label, label);
  }
  assert.equal(patchFurniture([item], item.id, { depth: 1500 })[0].width, 1500);
  assert.equal(restoreSavedItems([{ ...item, depth: 1750 }])[0].depth, 1780);
  const rectangular = { ...rug, ...modelPatch('library-rug') };
  assert.equal(patchFurniture([rectangular], rug.id, { width: 2500 })[0].depth, 2000);
});

test('파일과 실가닥은 동일한 원형 메시를 공유하고 색을 바꿔도 복제본의 재질은 유지된다', t => {
  const furniture = makeFurniture({ capabilities: { maxFragmentUniforms: 256 } });
  t.after(() => furniture.dispose());
  const item = { ...rug, rotation: 0, rugTone: 'sage' }, copy = { ...item, id: 'other', x: 8000, rugTone: 'milk' };
  furniture.update([item, copy]);
  furniture.group.updateMatrixWorld(true);
  const [root, other] = furniture.group.children.filter(o => o.isGroup);
  const pile = obj => obj.children.find(m => m.material.name === 'rugPile');
  const yarn = root.children.find(m => m.material.name === 'rugYarn');
  assert.equal(pile(root).geometry, pile(other).geometry);
  assert.ok(pile(root).material.normalMap && pile(root).material.sheen > 0 && yarn.geometry.hasAttribute('color'));
  assert.notEqual(pile(root).material, pile(other).material);
  const bounds = new Box3().setFromObject(root, true);
  assert.ok(bounds.getSize(new Vector3()).distanceTo(new Vector3(1.6, .028, 1.6)) < .00001);
  const ray = new Raycaster(new Vector3(6, 1, 12.5), new Vector3(0, -1, 0));
  assert.ok(ray.intersectObject(root).length > 0);
  ray.ray.origin.set(6.60, 1, 13.10);
  assert.equal(ray.intersectObject(root).length, 0);
  const unchanged = pile(other).material;
  for (const tone of rugTones) {
    furniture.update([{ ...item, rugTone: tone.id }, copy]);
    assert.equal(pile(root).material.color.getHexString(), tone.color.slice(1));
    assert.equal(yarn.material.color.getHexString(), tone.color.slice(1));
    assert.equal(pile(other).material, unchanged);
    assert.equal(unchanged.color.getHexString(), rugTones[0].color.slice(1));
  }
});
