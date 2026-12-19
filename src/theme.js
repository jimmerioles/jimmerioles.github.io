const STORAGE_KEY = 'jm-theme-mode';
const root = document.documentElement;
const toggle = document.getElementById('theme-toggle');
const label = document.getElementById('theme-toggle-label');

function readTheme() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function writeTheme(theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Ignore storage failures; the current session still updates.
  }
}

function applyTheme(theme) {
  root.dataset.theme = theme;
  root.style.colorScheme = theme;

  const isDark = theme === 'dark';
  if (label) label.textContent = isDark ? 'Dark' : 'Light';
  if (!toggle) return;

  const description = isDark
    ? 'Theme: Dark. Switch to light.'
    : 'Theme: Light. Switch to dark.';
  toggle.setAttribute('aria-label', description);
  toggle.title = description;
}

let currentTheme = readTheme();

toggle?.addEventListener('click', () => {
  currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
  applyTheme(currentTheme);
  writeTheme(currentTheme);
});

window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY) return;
  currentTheme = readTheme();
  applyTheme(currentTheme);
});

applyTheme(currentTheme);
