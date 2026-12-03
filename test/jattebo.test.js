import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box3, Color, Raycaster, Vector3 } from 'three';
import { rooms } from '../src/floorPlan84b.js';
import { makeFurniture } from '../src/studio/furnitureScene.js';
import { jatteboCovers, jatteboDefaultId } from '../src/studio/jatteboCovers.js';
import { addFurniture, canStandAt, itemContains, patchFurniture, placementWarnings, restoreSavedItems } from '../src/studio/layout.js';
import { furnishingColor, listedProductEntries, modelPatch, productOf } from '../src/studio/productCatalog.js';
import { currentRoomPalette } from '../src/studio/roomPalette.js';

const sofa = { id: 'sofa', ...modelPatch(jatteboDefaultId), x: 6000, z: 12500, rotation: 0 };

test('예테보 한 모델의 커버 9종은 각각의 제품번호, 공식 링크와 배치 색상을 유지한다', () => {
  assert.deepEqual(listedProductEntries.filter(([, p]) => p.model === 'jattebo').map(([id]) => id), [jatteboDefaultId]);
  assert.deepEqual([sofa.width, sofa.depth, sofa.height], [1900, 1600, 710]);
  assert.equal(productOf(sofa).cover.label, '삼살라 그레이베이지');
  assert.equal(new Set(jatteboCovers.map(c => c.id)).size, 9);
  const living = rooms.find(room => room.id === 'living');
  const custom = { ...sofa, name: '창가 소파', width: 2500, rotation: 45 };
  for (const { id, label, color } of jatteboCovers) {
    const [item] = patchFurniture([custom], custom.id, { productId: id });
    const product = productOf(item), copy = addFurniture(null, living.id, [item], item);
    assert.equal(product.catalogId, jatteboDefaultId);
    assert.ok(product.url.includes('chaise-longue-left-' + product.cover.textile));
    assert.ok(product.url.endsWith('-s' + id.replaceAll('.', '') + '/'));
    assert.equal(item.width, custom.width);
    assert.deepEqual([item.name, item.x, item.z, item.rotation], [custom.name, custom.x, custom.z, custom.rotation]);
    assert.equal(copy.productId, id);
    assert.equal(restoreSavedItems(JSON.parse(JSON.stringify([item])))[0].productId, id);
    assert.equal(furnishingColor(item), color);
    assert.equal(currentRoomPalette(living, [item]).find(row => row.color === color).label, label);
  }
});

test('왼쪽 카우치 옆의 빈 자리는 회전·크기 변경 후에도 선택, 가구 충돌, 보행에서 비어 있다', () => {
  assert.ok(itemContains(sofa, 5.52, 13.03));
  assert.ok(!itemContains(sofa, 6.48, 13.03));
  assert.ok(canStandAt(6.48, 13.03, [sofa]));
  assert.ok(!canStandAt(5.52, 13.03, [sofa]));
  const table = { id: 'table', type: 'custom', name: '테이블', x: 6480, z: 13030, width: 200, depth: 200, height: 300, rotation: 0 };
  const collision = '다른 가구와 겹쳐요.';
  assert.ok(!placementWarnings(table, [table, sofa]).includes(collision));
  assert.ok(!placementWarnings(sofa, [table, sofa]).includes(collision));
  assert.ok(placementWarnings({ ...table, x: 5520 }, [sofa]).includes(collision));
  const turned = { ...sofa, rotation: 90, width: 2100, depth: 1800 };
  assert.ok(itemContains(turned, 5.35, 11.98));
  assert.ok(!itemContains(turned, 5.35, 13.02));
});

test('예테보 왼쪽은 긴 좌석과 팔걸이, 오른쪽은 열린 짧은 좌석이고 커버는 소파마다 독립적으로 바뀐다', t => {
  const furniture = makeFurniture({ capabilities: { maxFragmentUniforms: 256 } });
  t.after(() => furniture.dispose());
  const item = { ...sofa, x: 0, z: 0 }, other = { ...item, id: 'second', x: 3500 };
  furniture.update([item, other]);
  furniture.group.updateMatrixWorld(true);
  const [root, copy] = furniture.group.children.filter(n => n.isGroup);
  const body = root.getObjectByName('Upholstery'), seams = root.getObjectByName('Cover_seams');
  const copyBody = copy.getObjectByName('Upholstery'), originalMaterial = copyBody.material;
  assert.equal(body.geometry, copyBody.geometry);
  const size = new Box3().setFromObject(root, true).getSize(new Vector3());
  assert.ok(size.distanceTo(new Vector3(1.9, .71, 1.6)) < .00001);
  function top(x, z) {
    const [hit] = new Raycaster(new Vector3(x, 2, z), new Vector3(0, -1, 0)).intersectObject(body);
    return hit && hit.point.y - root.position.y;
  }
  assert.ok(Math.abs(top(-.475, .130) - .460) < .001);
  assert.ok(Math.abs(top(.475, -.195) - .460) < .001);
  for (const x of [-.35, .475]) assert.ok(Math.abs(top(x, -.67) - .710) < .001);
  assert.ok(Math.abs(top(-.825, -.325) - .710) < .001);
  const chaiseCrown = top(-.475, .130) - top(-.475, .660);
  const seatCrown = top(.475, -.195) - top(.475, .076);
  for (const crown of [chaiseCrown, seatCrown]) assert.ok(crown > .018 && crown < .035);
  assert.ok(top(.90, -.20) > .410 && top(.90, -.20) < .445);
  const backFront = y => new Raycaster(new Vector3(.475, root.position.y + y, 0), new Vector3(0, 0, -1)).intersectObject(body)[0].point.z;
  assert.ok(backFront(.550) - backFront(.655) > .010);
  assert.equal(top(.475, .450), undefined);
  assert.equal(top(0, -.195), undefined);
  const fabrics = new Map();
  for (const cover of jatteboCovers) {
    assert.equal(furniture.update([{ ...item, productId: cover.id }, other]), false);
    assert.equal(root.getObjectByName('Upholstery'), body);
    assert.equal(body.material.color.getHexString(), cover.color.slice(1));
    assert.equal(seams.material.color.getHex(), new Color(cover.color).multiplyScalar(.79).getHex());
    assert.equal(copyBody.material, originalMaterial);
    assert.ok(body.material.map && body.material.normalMap && body.material.sheen > 0);
    if (fabrics.has(cover.textile)) assert.equal(body.material.normalMap, fabrics.get(cover.textile));
    fabrics.set(cover.textile, body.material.normalMap);
  }
  assert.equal(new Set(fabrics.values()).size, 3);
});
