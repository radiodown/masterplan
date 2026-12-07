import { defaultLayout, loadLayout, restoreSavedItems } from './layout.js';
import { tizioClassicId, tizioClassicLedId, tizioProducts } from './tizioSizes.js';

// 배치안: 집 전체 가구 배치 한 벌. 여러 배치안을 탭처럼 오가며 각자 편집하고, 실행 취소 기록도 따로 둔다.
export const workspaceStorageKey = 'forest-plan.84b.studio.workspaces.v1';
const workspaceVersion = 2;
const historyLimit = 40;
export const nameLimit = 30;
const defaultTizio = defaultLayout.find(({ productId }) => productId === tizioClassicLedId);

export const templates = {
  blank: { name: '빈 집', summary: '가구 없이 빈 집에서 시작해요.' },
  example: { name: '기본 배치', summary: '저장해 둔 기본 가구 배치로 시작해요.', create: () => defaultLayout },
};

function uniqueName(base, spaces) {
  const taken = new Set(Object.values(spaces).map(space => space.name));
  const trimmed = base.slice(0, nameLimit - 3);
  if (!taken.has(trimmed)) return trimmed;
  for (let index = 2; ; index++) if (!taken.has(`${trimmed} ${index}`)) return `${trimmed} ${index}`;
}

export function makeSpace(name, items, template) {
  return { id: crypto.randomUUID(), name, template, items, past: [], future: [] };
}

function withSpaces(book, spaces, order = book.order, activeId = book.activeId) {
  return { ...book, spaces, order, activeId, edited: true };
}

export function activeSpace(book) {
  return book.spaces[book.activeId];
}

export function createSpace(book, template) {
  const source = activeSpace(book);
  const space = template === 'copy'
    ? makeSpace(uniqueName(`${source.name} 복사`, book.spaces), source.items, source.template === 'mine' ? undefined : source.template)
    : makeSpace(uniqueName(templates[template].name, book.spaces), templates[template].create?.() ?? [], template);
  const at = book.order.indexOf(book.activeId) + 1;
  return withSpaces(book, { ...book.spaces, [space.id]: space }, [...book.order.slice(0, at), space.id, ...book.order.slice(at)], space.id);
}

export function switchSpace(book, id) {
  return book.spaces[id] && id !== book.activeId ? { ...book, activeId: id, edited: true } : book;
}

export function stepSpace(book, direction) {
  const index = book.order.indexOf(book.activeId);
  return switchSpace(book, book.order[(index + direction + book.order.length) % book.order.length]);
}

export function renameSpace(book, id, name) {
  const space = book.spaces[id], next = name.trim().slice(0, nameLimit);
  if (!space || !next || next === space.name) return book;
  return withSpaces(book, { ...book.spaces, [id]: { ...space, name: next } });
}

export function removeSpace(book, id) {
  if (book.order.length < 2 || !book.spaces[id]) return book;
  const index = book.order.indexOf(id);
  const order = book.order.filter(other => other !== id);
  const spaces = { ...book.spaces };
  delete spaces[id];
  const activeId = id === book.activeId ? order[Math.min(index, order.length - 1)] : book.activeId;
  return withSpaces(book, spaces, order, activeId);
}

// 현재 배치안의 가구만 바꾸고 이전 상태를 그 배치안의 실행 취소 기록에 쌓는다.
export function editSpace(book, transform) {
  const space = activeSpace(book), items = transform(space.items);
  if (items === space.items) return book;
  return withSpaces(book, { ...book.spaces, [space.id]: {
    ...space, items, past: [...space.past.slice(1 - historyLimit), space.items], future: [],
  } });
}

export function undoSpace(book) {
  const space = activeSpace(book);
  if (!space.past.length) return book;
  return withSpaces(book, { ...book.spaces, [space.id]: {
    ...space, items: space.past.at(-1), past: space.past.slice(0, -1), future: [space.items, ...space.future],
  } });
}

export function redoSpace(book) {
  const space = activeSpace(book);
  if (!space.future.length) return book;
  return withSpaces(book, { ...book.spaces, [space.id]: {
    ...space, items: space.future[0], past: [...space.past, space.items], future: space.future.slice(1),
  } });
}

function fromSpaces(list, activeId, error = false) {
  const spaces = Object.fromEntries(list.map(space => [space.id, space]));
  return { spaces, order: list.map(space => space.id), activeId: spaces[activeId] ? activeId : list[0].id, edited: false, error };
}

function upgradeDefaultTizio(items) {
  const previous = items.find(({ id, productId }) => id === defaultTizio.id && productId === tizioClassicId);
  if (!previous) return items;
  return items.map(item => item === previous ? {
    ...item, productId: tizioClassicLedId,
    name: item.name === tizioProducts[tizioClassicId].name ? defaultTizio.name : item.name,
  } : item);
}

// 처음 열면 기존 단일 배치를 '내 배치'로 옮긴다.
function firstBook() {
  let items = defaultLayout, error = false;
  try { items = loadLayout(); } catch { error = true; }
  const updatedItems = upgradeDefaultTizio(items);
  const mine = makeSpace('내 배치', updatedItems, 'mine');
  return { ...fromSpaces([mine], mine.id, error), edited: !error && updatedItems !== items };
}

export function loadWorkspaces() {
  try {
    const saved = localStorage.getItem(workspaceStorageKey);
    if (saved === null) return firstBook();
    const data = JSON.parse(saved);
    if (!Array.isArray(data?.spaces) || !data.spaces.length) throw new Error('배치안이 없습니다.');
    // 예전에 자동으로 만든 탭을 정리하되 이름을 바꾸거나 복제한 배치는 보존한다.
    const spaces = data.spaces.filter(space => !(space?.template === 'library' && space.name === '서재형 거실'));
    const primaryId = (spaces.find(space => space?.template === 'mine') ?? spaces[0])?.id;
    let upgraded = false;
    const ids = new Set();
    const list = spaces.map(({ id, name, template, items }) => {
      if (typeof id !== 'string' || ids.has(id) || typeof name !== 'string' || !name.trim()) throw new Error('배치안 형식이 올바르지 않습니다.');
      ids.add(id);
      const restored = restoreSavedItems(items);
      const updatedItems = !(data.version >= workspaceVersion) && id === primaryId ? upgradeDefaultTizio(restored) : restored;
      upgraded ||= updatedItems !== restored;
      return { id, name: name.slice(0, nameLimit), template: typeof template === 'string' ? template : undefined,
        items: updatedItems, past: [], future: [] };
    });
    const book = list.length ? fromSpaces(list, data.activeId) : firstBook();
    return { ...book, edited: !book.error && (upgraded || book.edited || spaces.length !== data.spaces.length) };
  } catch {
    return { ...firstBook(), error: true };
  }
}

export function loadFloorPlanSpace() {
  const { order, spaces } = loadWorkspaces();
  const id = order.find(id => spaces[id].template === 'mine') ?? order[0];
  return spaces[id];
}

export function saveWorkspaces(book) {
  localStorage.setItem(workspaceStorageKey, JSON.stringify({
    version: workspaceVersion,
    activeId: book.activeId,
    spaces: book.order.map(id => {
      const { name, template, items } = book.spaces[id];
      return { id, name, template, items };
    }),
  }));
}
