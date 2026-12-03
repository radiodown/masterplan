import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Raycaster, Vector3 } from 'three';
import { makeFurnitureModels } from '../src/studio/furnitureModels.js';
import { modelPatch } from '../src/studio/productCatalog.js';

test('칼락스의 세운 책과 누운 책은 책등과 종이 단면을 반대쪽에 보이고 인쇄 방향도 함께 돌아간다', t => {
  const library = makeFurnitureModels();
  t.after(() => library.dispose());
  const item = modelPatch('603.958.76'), shelf = library.create(item);
  shelf.scale.set(item.width / 1000, item.height / 1000, item.depth / 1000);
  shelf.updateMatrixWorld(true);
  const hit = (x, y, side = 1) => new Raycaster(new Vector3(x, y, side), new Vector3(0, 0, -side)).intersectObject(shelf)[0];
  for (const [x, y] of [[-.51, .12], [.21, .455]]) {
    const spine = hit(x, y), paper = hit(x, y, -1);
    assert.ok(['printedJacket', 'bookCloth'].includes(spine.object.material.name));
    assert.equal(paper.object.material.name, 'bookPaper');
    assert.ok(spine.point.z - paper.point.z > .1);
  }
  assert.ok(hit(-.51, .13).uv.y > hit(-.51, .12).uv.y);
  assert.ok(hit(.22, .455).uv.y < hit(.21, .455).uv.y);
  assert.ok(hit(-.506, .12, -1).uv.x > hit(-.51, .12, -1).uv.x);
  assert.ok(hit(.21, .459, -1).uv.x > hit(.21, .455, -1).uv.x);
  assert.equal(hit(.48, .15), undefined, '비워 둔 오른쪽 아래 칸');

  const empty = library.create(modelPatch('005.220.47'));
  assert.ok(empty.children.every(mesh => mesh.material.name !== 'bookPaper'));
});
