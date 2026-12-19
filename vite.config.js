import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  appType: 'mpa',
  build: {
    rollupOptions: {
      input: {
        home: `${root}index.html`,
        work: `${root}work/index.html`,
        lab: `${root}lab/index.html`,
        notes: `${root}notes/index.html`,
        about: `${root}about/index.html`,
      },
    },
  },
});
