import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_ORIGIN, siteUrl } from '../src/site.js';
import { projects } from '../src/projects.js';
import { thoughtPosts } from '../src/thoughts-posts.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'dist');
const outputPath = path.join(distDir, 'sitemap.xml');

if (!fs.existsSync(distDir)) {
  throw new Error('dist/ not found. Run vite build before generating the sitemap.');
}

function xmlEscape(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

const latestPostDate = thoughtPosts.reduce(
  (latest, post) => (post.publishedAt > latest ? post.publishedAt : latest),
  '',
);

const coreEntries = [
  { path: '/' },
  { path: '/about/' },
  { path: '/projects/' },
  { path: '/thoughts/', lastmod: latestPostDate },
  ...thoughtPosts.map((post) => ({ path: post.url, lastmod: post.publishedAt })),
];

const projectPaths = new Set();
for (const project of projects) {
  for (const url of [project.live, project.caseStudy]) {
    if (!url || url.includes('#')) continue;
    const parsed = new URL(url);
    if (parsed.origin !== SITE_ORIGIN || parsed.search) continue;
    projectPaths.add(parsed.pathname);
  }
}

const corePaths = new Set(coreEntries.map((entry) => entry.path));
const projectEntries = [...projectPaths]
  .filter((projectPath) => !corePaths.has(projectPath))
  .sort()
  .map((projectPath) => ({ path: projectPath }));

const entries = [...coreEntries, ...projectEntries];

const urls = entries
  .map((entry) => {
    const loc = xmlEscape(siteUrl(entry.path));
    const lastmod = entry.lastmod ? `\n    <lastmod>${xmlEscape(entry.lastmod)}</lastmod>` : '';
    return `  <url>\n    <loc>${loc}</loc>${lastmod}\n  </url>`;
  })
  .join('\n');

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

fs.writeFileSync(outputPath, xml);
console.log(
  `Sitemap: wrote ${entries.length} URLs for ${SITE_ORIGIN} to ${path.relative(root, outputPath)}`,
);
