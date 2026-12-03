import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Raycaster, Vector3 } from 'three';
import { makeFurnitureModels } from '../src/studio/furnitureModels.js';
import { addFurniture, itemContains, mountingOf, placementWarnings } from '../src/studio/layout.js';
import { modelPatch } from '../src/studio/productCatalog.js';

const tableId = 'P0000FLU000A', stoolId = 'P0000FKH000D';

test('베네 1400의 타원형 상판과 두 다리, 에셀의 원형 좌판과 받침이 오크로 렌더링된다', t => {
  const library = makeFurnitureModels();
  t.after(() => library.dispose());
  function atSize(id) {
    const item = modelPatch(id), root = library.create(item);
    root.scale.set(item.width / 1000, item.height / 1000, item.depth / 1000);
    root.updateMatrixWorld(true);
    return root;
  }
  const table = atSize(tableId), stool = atSize(stoolId);
  const hit = (model, x, y, z, direction) =>
    new Raycaster(new Vector3(x, y, z), new Vector3(...direction)).intersectObject(model)[0];
  const down = [0, -1, 0], back = [0, 0, -1];
  assert.equal(Math.round(hit(table, .68, 1, 0, down).point.y * 1000), 730);
  assert.equal(hit(table, .68, 1, .15, down), undefined);
  assert.equal(hit(table, 0, .3, .4, back), undefined);
  for (const x of [-.45, .45]) assert.ok(hit(table, x, .3, .4, back));
  const seat = hit(stool, .135, 1, 0, down);
  assert.equal(Math.round(seat.point.y * 1000), 430);
  assert.ok(hit(stool, 0, .2, .3, back));
  assert.equal(hit(stool, .135, .2, .3, back), undefined);
  assert.equal(seat.object.material, hit(table, 0, 1, 0, down).object.material);
  assert.ok(seat.object.material.map);
});

test('베네 상판의 둥근 끝과 회전한 두 다리 사이의 빈 공간을 배치에 반영한다', () => {
  const table = { ...addFurniture(tableId, 'living', []), rotation: 90 };
  const stool = addFurniture(stoolId, 'living', [table]);
  assert.deepEqual([table.width, table.depth, table.height], [1400, 340, 730]);
  assert.deepEqual([stool.width, stool.depth, stool.height], [300, 300, 430]);
  const tucked = { ...stool, x: table.x, z: table.z };
  const collision = '다른 가구와 겹쳐요.';
  for (const [item, other] of [[table, tucked], [tucked, table]]) {
    assert.ok(!placementWarnings(item, [item, other]).includes(collision));
  }
  assert.ok(placementWarnings({ ...tucked, z: table.z + 450 }, [table]).includes(collision));
  assert.ok(placementWarnings({ ...tucked, height: 720 }, [table]).includes(collision));

  const lamp = { ...modelPatch('LH65MAP'), id: 'lamp', x: table.x, z: table.z, rotation: 0 };
  assert.equal(mountingOf(lamp, [table]).support, table);
  const corner = { ...lamp, x: table.x + 121, z: table.z + 640 };
  assert.equal(mountingOf(corner, [table]).support, undefined);
  assert.equal(itemContains(table, (table.x + 160) / 1000, (table.z + 685) / 1000), false);
  assert.equal(itemContains(table, table.x / 1000, (table.z + 685) / 1000), true);
});
