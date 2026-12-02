import assert from 'node:assert/strict';
import test from 'node:test';
import { loadDoorOpen, saveDoorOpen, watchDoorStorage } from '../src/doorStorage.js';

test('문마다 열린 상태를 따로 저장하고 저장된 상태가 없으면 기본 위치를 쓴다', t => {
  const data = new Map();
  const localStorage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
  const browser = new EventTarget();
  browser.localStorage = localStorage;
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: browser });
  t.after(() => {
    if (previousWindow) Object.defineProperty(globalThis, 'window', previousWindow);
    else delete globalThis.window;
  });

  assert.equal(loadDoorOpen('entry', true), true);
  assert.equal(loadDoorOpen('balcony', false), false);
  saveDoorOpen('entry', false);
  saveDoorOpen('balcony', true);
  assert.equal(loadDoorOpen('entry', true), false);
  assert.equal(loadDoorOpen('balcony', false), true);

  const [entryKey, balconyKey] = data.keys();
  data.set(entryKey, 'invalid');
  assert.equal(loadDoorOpen('entry', true), true);
  const changes = [];
  const stop = watchDoorStorage(id => changes.push(id));
  function notify(key, storageArea = localStorage) {
    browser.dispatchEvent(Object.assign(new Event('storage'), { key, storageArea }));
  }
  notify('forest-plan.84b.studio.workspaces.v1');
  notify(entryKey, {});
  notify(entryKey);
  notify(balconyKey);
  notify(null);
  stop();
  notify(entryKey);

  assert.deepEqual(changes, ['entry', 'balcony', undefined]);
});
