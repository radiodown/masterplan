import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rooms } from '../src/floorPlan84b.js';
import { applyPreset, canStandAt, exampleLayout, mountingOf, placementWarnings, planOrder, pointInBoundary, startViewpoint } from '../src/studio/layout.js';

const living = rooms.find(room => room.id === 'living');
const inLiving = item => pointInBoundary(item.x / 1000, item.z / 1000, living.boundary);

test('서재형 거실 프리셋은 거실 가구만 바꾸고 모든 가구가 벽·문·다른 가구와 겹치지 않는다', () => {
  const items = applyPreset(exampleLayout, 'library');
  assert.deepEqual(items.filter(item => !inLiving(item)), exampleLayout.filter(item => !inLiving(item)));
  assert.ok(!items.some(item => item.type === 'console'), 'TV장이 없어야 한다');
  for (const item of items) assert.deepEqual(placementWarnings(item, items), [], item.name);
  assert.equal(new Set(items.map(item => item.id)).size, items.length);
});

test('러그는 가구 밑에 깔려 평면에서 먼저 그려지고 걸어 다닐 수 있다', () => {
  const items = applyPreset(exampleLayout, 'library');
  assert.equal(planOrder(items)[0].type, 'rug');
  assert.ok(canStandAt(5.2, 12.4, items), '러그 위');
  assert.ok(canStandAt(7.9, 13.0, items), '소파 뒤 통로');
});

test('프리셋을 다시 적용해도 거실 가구가 겹쳐 쌓이지 않는다', () => {
  const once = applyPreset(exampleLayout, 'library');
  const twice = applyPreset(once, 'library');
  assert.equal(twice.length, once.length);
});

test('서재형 거실의 1인칭은 소파 뒤 통로에서 책장 벽을 바라보며 시작한다', () => {
  const items = applyPreset(exampleLayout, 'library');
  const [x, z, angle] = startViewpoint('living', items);
  assert.ok(canStandAt(x, z, items, 1.7));
  assert.ok(Math.sin(angle * Math.PI / 180) < -.9, '서쪽(책장 벽)을 본다');
  assert.notDeepEqual(startViewpoint('living', exampleLayout), [x, z, angle, -10]);
});

test('서재형 거실은 허리 높이 책장 위에 스피커를 올리고 독서 의자가 소파 뒤를 막지 않는다', () => {
  const items = applyPreset(exampleLayout, 'library');
  const shelves = items.filter(item => item.type === 'shelf' && inLiving(item));
  assert.ok(shelves.length === 2 && shelves.every(shelf => shelf.height <= 800), '2단 낮은 책장 두 개');
  for (const speaker of items.filter(item => item.type === 'speaker')) {
    assert.equal(mountingOf(speaker, items).support?.type, 'shelf', '스피커가 책장 위에 놓인다');
  }
  const sofa = items.find(item => item.productId === 'library-sofa');
  const chair = items.find(item => item.productId === 'library-lounge');
  assert.ok(chair.x < sofa.x - sofa.depth / 2, '의자는 소파 앞쪽(책장 쪽)에 있다');
});
