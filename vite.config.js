import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  appType: 'mpa',
  build: {
    rollupOptions: {
      input: {
        home: `${root}index.html`,
        projects: `${root}projects/index.html`,
        thoughts: `${root}thoughts/index.html`,
        about: `${root}about/index.html`,
      },
    },
  },
});
