const STORAGE_KEY = 'jm-theme-mode';
const MODES = ['system', 'light', 'dark'];
const root = document.documentElement;
const toggle = document.getElementById('theme-toggle');
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

function readMode() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (MODES.includes(stored)) return stored;
  } catch {
    // Storage can be unavailable in privacy modes.
  }
  return 'system';
}

function resolveTheme(mode) {
  if (mode === 'system') return darkQuery.matches ? 'dark' : 'light';
  return mode;
}

function writeMode(mode) {
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Ignore storage failures; the current session still updates.
  }
}

function applyTheme(mode) {
  const resolved = resolveTheme(mode);
  root.dataset.themeMode = mode;
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;

  if (!toggle) return;
  const next = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
  const label = mode === 'system'
    ? `Theme: System (${resolved}). Switch to ${next}.`
    : `Theme: ${mode[0].toUpperCase()}${mode.slice(1)}. Switch to ${next}.`;
  toggle.setAttribute('aria-label', label);
  toggle.title = label;
}

let currentMode = readMode();

toggle?.addEventListener('click', () => {
  const next = MODES[(MODES.indexOf(currentMode) + 1) % MODES.length];
  currentMode = next;
  applyTheme(next);
  writeMode(next);
});

darkQuery.addEventListener('change', () => {
  if (currentMode === 'system') applyTheme('system');
});

window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY) return;
  currentMode = readMode();
  applyTheme(currentMode);
});

applyTheme(currentMode);
