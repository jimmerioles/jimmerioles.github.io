import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));

const thoughtEntries = {};
const thoughtsDir = path.join(root, 'thoughts');
if (fs.existsSync(thoughtsDir)) {
  for (const entry of fs.readdirSync(thoughtsDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name.startsWith('_') || entry.name === 'posts') continue;
    const page = path.join(thoughtsDir, entry.name, 'index.html');
    if (fs.existsSync(page)) thoughtEntries[`thought-${entry.name}`] = page;
  }
}

export default defineConfig({
  appType: 'mpa',
  build: {
    rollupOptions: {
      input: {
        home: `${root}index.html`,
        projects: `${root}projects/index.html`,
        thoughts: `${root}thoughts/index.html`,
        ...thoughtEntries,
        about: `${root}about/index.html`,
      },
    },
  },
});
