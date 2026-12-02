const keyPrefix = 'forest-plan.84b.door.v1.';

export function loadDoorOpen(id, defaultOpen) {
  try {
    const value = window.localStorage.getItem(keyPrefix + id);
    return value === 'open' ? true : value === 'closed' ? false : defaultOpen;
  } catch {
    return defaultOpen;
  }
}

export function saveDoorOpen(id, open) {
  try {
    window.localStorage.setItem(keyPrefix + id, open ? 'open' : 'closed');
  } catch {
    // The door still works in this viewer when browser storage is unavailable.
  }
}

export function watchDoorStorage(onChange) {
  function onStorage({ storageArea, key }) {
    if (storageArea !== window.localStorage) return;
    if (key === null) onChange();
    else if (key.startsWith(keyPrefix)) onChange(key.slice(keyPrefix.length));
  }
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}
