import { useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';
import './theme.css';

const storageKey = 'forest-plan.theme';
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
const root = document.documentElement;
const themeColor = document.querySelector('meta[name="theme-color"]');
const initialColor = themeColor.content;
const listeners = new Set();

function getTheme() {
  return root.dataset.theme || (systemTheme.matches ? 'dark' : 'light');
}

function syncTheme() {
  themeColor.content = getTheme() === 'dark' ? '#141b17' : initialColor;
  for (const listener of listeners) listener();
}

function applyTheme(theme) {
  if (theme === 'light' || theme === 'dark') root.dataset.theme = theme;
  else delete root.dataset.theme;
  syncTheme();
}

window.addEventListener('storage', (event) => {
  if (event.storageArea === localStorage && (event.key === storageKey || event.key === null)) {
    applyTheme(event.newValue);
  }
});
systemTheme.addEventListener('change', syncTheme);
syncTheme();

function subscribe(onChange) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

function toggleTheme() {
  const theme = getTheme() === 'dark' ? 'light' : 'dark';
  applyTheme(theme);
  try {
    localStorage.setItem(storageKey, theme);
  } catch {
    // The current page can still switch themes when storage is unavailable.
  }
}

export default function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, getTheme) === 'dark';
  const Icon = dark ? Sun : Moon;
  return <button className="theme-toggle" type="button" aria-label="다크 모드" aria-pressed={dark}
    title={dark ? '라이트 모드로 전환' : '다크 모드로 전환'} onClick={toggleTheme}>
    <Icon size={18} aria-hidden="true" />
  </button>;
}
