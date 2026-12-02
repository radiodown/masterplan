import assert from 'node:assert/strict';
import { test } from 'node:test';
import { exampleLayout, saveLayout } from '../src/studio/layout.js';
import { modelPatch } from '../src/studio/productCatalog.js';
import {
  activeSpace, createSpace, editSpace, loadFloorPlanSpace, loadWorkspaces, redoSpace, removeSpace, renameSpace, saveWorkspaces, stepSpace,
  switchSpace, undoSpace, workspaceStorageKey,
} from '../src/studio/workspaces.js';

function memoryStorage(t) {
  const data = new Map(), descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value),
  } });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  });
  return data;
}

test('처음 열면 기존 배치를 내 배치로 옮기고 서재형 거실 배치안을 함께 만든다', t => {
  memoryStorage(t);
  const mine = exampleLayout.slice(0, 3);
  saveLayout(mine);
  const book = loadWorkspaces();
  assert.deepEqual(book.order.map(id => book.spaces[id].name), ['내 배치', '서재형 거실']);
  assert.deepEqual(activeSpace(book).items, mine);
  assert.ok(book.spaces[book.order[1]].items.some(item => item.productId === 'library-sofa'));
  assert.equal(book.edited, false);
});

test('단일 배치와 저장된 배치안의 리사보 식탁을 교체하고 따로 편집한 의자와 빈 배치를 보존한다', t => {
  const data = memoryStorage(t);
  const table = exampleLayout.find(item => item.id === 'example-table');
  const pendant = exampleLayout.find(item => item.id === 'example-pendant');
  const movedChair = { ...exampleLayout.find(item => item.id === 'example-dining-chair-1'), x: 4500, z: 9200 };
  const endChair = exampleLayout.find(item => item.id === 'example-dining-chair-3');
  const old = [
    { ...table, ...modelPatch('803.657.17'), x: 5410, z: 9620 }, movedChair,
    { ...endChair, x: 5750, z: 8950, rotation: 0 },
    { ...pendant, x: 5410, z: 9620, lightOn: false },
  ];
  const expected = [table, movedChair, endChair, { ...pendant, lightOn: false }];
  saveLayout(old);
  assert.deepEqual(loadFloorPlanSpace().items, expected);
  data.set(workspaceStorageKey, JSON.stringify({ activeId: 'mine', spaces: [
    { id: 'mine', name: '내 배치', template: 'mine', items: old }, { id: 'empty', name: '빈 집', items: [] },
  ] }));
  const book = loadWorkspaces();
  assert.deepEqual(activeSpace(book).items, expected);
  assert.deepEqual(book.spaces.empty.items, []);
  const edited = { ...table, z: 9300 };
  saveWorkspaces(editSpace(book, () => [edited]));
  assert.deepEqual(loadFloorPlanSpace().items, [edited]);
  saveWorkspaces(editSpace(loadWorkspaces(), () => [movedChair]));
  assert.deepEqual(loadFloorPlanSpace().items, [movedChair]);
});

test('배치안마다 가구와 실행 취소 기록이 따로 움직인다', t => {
  memoryStorage(t);
  let book = loadWorkspaces();
  const [first, second] = book.order;
  book = editSpace(book, items => items.slice(1));
  book = switchSpace(book, second);
  assert.equal(activeSpace(book).past.length, 0);
  book = editSpace(book, () => []);
  book = switchSpace(book, first);
  assert.equal(activeSpace(book).items.length, exampleLayout.length - 1);
  book = undoSpace(book);
  assert.equal(activeSpace(book).items.length, exampleLayout.length);
  assert.equal(book.spaces[second].items.length, 0, '다른 배치안은 그대로');
  book = redoSpace(book);
  assert.equal(activeSpace(book).items.length, exampleLayout.length - 1);
});

test('템플릿과 복제로 새 배치안을 현재 탭 옆에 만들고 이름이 겹치지 않는다', t => {
  memoryStorage(t);
  let book = loadWorkspaces();
  book = createSpace(book, 'library');
  assert.equal(activeSpace(book).name, '서재형 거실 2');
  assert.equal(book.order.indexOf(book.activeId), 1);
  book = createSpace(book, 'copy');
  assert.equal(activeSpace(book).name, '서재형 거실 2 복사');
  book = createSpace(book, 'blank');
  assert.deepEqual(activeSpace(book).items, []);
  book = renameSpace(book, book.activeId, '  아이방 시안  ');
  assert.equal(activeSpace(book).name, '아이방 시안');
  assert.equal(renameSpace(book, book.activeId, '   '), book, '빈 이름은 무시');
});

test('삭제하면 옆 배치안으로 넘어가고 마지막 하나는 지울 수 없다', t => {
  memoryStorage(t);
  let book = loadWorkspaces();
  const [first, second] = book.order;
  book = removeSpace(book, first);
  assert.equal(book.activeId, second);
  assert.equal(removeSpace(book, second), book);
  assert.equal(stepSpace(book, 1), book, '하나뿐이면 전환해도 그대로');
});

test('저장한 배치안을 다시 열면 순서·이름·현재 탭이 유지되고 깨진 저장값은 초기 상태로 연다', t => {
  const data = memoryStorage(t);
  let book = createSpace(loadWorkspaces(), 'example');
  book = stepSpace(book, 1);
  saveWorkspaces(book);
  const loaded = loadWorkspaces();
  assert.deepEqual(loaded.order, book.order);
  assert.equal(loaded.activeId, book.activeId);
  assert.deepEqual(loaded.order.map(id => loaded.spaces[id].name), book.order.map(id => book.spaces[id].name));
  data.set('forest-plan.84b.studio.workspaces.v1', JSON.stringify({ spaces: [{ id: 'x', name: 'x', items: [{ id: 1 }] }] }));
  const broken = loadWorkspaces();
  assert.equal(broken.error, true);
  assert.equal(broken.edited, false, '깨진 값은 사용자가 편집하기 전까지 덮어쓰지 않는다');
});

test('3D 평면은 이름 변경, 복제, 탭 전환 후에도 내 배치의 최신 가구를 읽는다', t => {
  memoryStorage(t);
  saveLayout(exampleLayout.slice(0, 3));
  assert.deepEqual(loadFloorPlanSpace().items, exampleLayout.slice(0, 3));

  let book = loadWorkspaces();
  const mine = activeSpace(book).id;
  book = renameSpace(book, mine, '우리 집');
  book = editSpace(book, items => items.slice(1));
  book = createSpace(book, 'copy');
  const copy = activeSpace(book).id;
  book = editSpace(book, () => []);
  saveWorkspaces(book);
  assert.equal(loadFloorPlanSpace().id, mine);
  assert.equal(loadFloorPlanSpace().name, '우리 집');
  assert.deepEqual(loadFloorPlanSpace().items, exampleLayout.slice(1, 3));
  assert.notEqual(book.spaces[copy].template, 'mine');

  book = switchSpace(book, mine);
  book = editSpace(book, () => []);
  saveWorkspaces(book);
  assert.deepEqual(loadFloorPlanSpace().items, []);
});
