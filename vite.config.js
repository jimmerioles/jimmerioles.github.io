import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { renderDirectorsCutContent, renderThoughtsJournal } from './src/page-markup.js';
import {
  buildAboutSchema,
  buildHomeSchema,
  buildProjectsSchema,
  buildThoughtsSchema,
  renderJsonLd,
} from './src/site-schema.js';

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

function injectInnerById(html, id, content) {
  const pattern = new RegExp(
    `(<([a-z][\\w-]*)[^>]*\\bid="${id}"[^>]*>)([\\s\\S]*?)(</\\2>)`,
    'i',
  );
  if (!pattern.test(html)) throw new Error(`Could not find #${id} in HTML`);
  return html.replace(pattern, (_, open, _tag, _contents, close) => `${open}${content}${close}`);
}

function injectCount(html, attribute, value) {
  const pattern = new RegExp(`(<[^>]*\\b${attribute}\\b[^>]*>)[^<]*(</[^>]+>)`);
  if (!pattern.test(html)) throw new Error(`Could not find ${attribute} in HTML`);
  return html.replace(pattern, (_, open, close) => `${open}${value}${close}`);
}

function injectJsonLd(html, schema) {
  return html.replace('</head>', `${renderJsonLd(schema, '    ')}\n  </head>`);
}

function seoStaticEnhancements() {
  const rootIndex = path.resolve(root, 'index.html');
  return {
    name: 'seo-static-enhancements',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const filename = path.resolve(ctx.filename || '');
        if (filename === path.resolve(root, 'projects', 'index.html')) {
          const content = renderDirectorsCutContent();
          html = injectInnerById(html, 'dc-featured', content.featured);
          html = injectInnerById(html, 'dc-more', content.more);
          html = injectInnerById(html, 'lab-grid', content.lab);
          html = injectCount(html, 'data-work-count', content.counts.work);
          html = injectCount(html, 'data-more-count', content.counts.more);
          html = injectCount(html, 'data-lab-count', content.counts.lab);
          return injectJsonLd(html, buildProjectsSchema());
        }
        if (filename === path.resolve(root, 'thoughts', 'index.html')) {
          html = injectInnerById(html, 'thoughts-journal', renderThoughtsJournal());
          return injectJsonLd(html, buildThoughtsSchema());
        }
        if (filename === path.resolve(root, 'about', 'index.html')) {
          return injectJsonLd(html, buildAboutSchema());
        }
        if (filename === rootIndex) {
          return injectJsonLd(html, buildHomeSchema());
        }
        return html;
      },
    },
  };
}

export default defineConfig({
  appType: 'mpa',
  plugins: [seoStaticEnhancements()],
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
