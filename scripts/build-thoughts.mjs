import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { siteUrl } from '../src/site.js';
import { buildThoughtPostSchema, renderJsonLd } from '../src/site-schema.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const postsDir = path.join(root, 'thoughts', 'posts');
const thoughtsDir = path.join(root, 'thoughts');
const templatePath = path.join(thoughtsDir, 'index.html');
const generatedModulePath = path.join(root, 'src', 'thoughts-posts.js');

const ALLOWED_TYPES = new Set(['essay', 'note', 'realization', 'gist', 'case-study']);
const TYPE_LABELS = {
  essay: 'Essay',
  note: 'Note',
  realization: 'Realization',
  gist: 'Gist',
  'case-study': 'Case study',
};
const GENERATOR_MARK = '<meta name="generator" content="build-thoughts" />';
const DEFAULT_SHARE_IMAGE_ALT =
  'The Claw cover: Pick your next favorite, with a claw machine full of project prizes.';

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function parseFrontmatter(source) {
  const text = source.replace(/^\uFEFF/, '');
  if (!text.startsWith('---')) return { data: {}, body: text };
  const end = text.indexOf('\n---', 3);
  if (end === -1) throw new Error('Unclosed frontmatter block');
  const frontmatter = text.slice(3, end).trim();
  const body = text.slice(end + 4).replace(/^\r?\n/, '');
  const data = {};
  for (const line of frontmatter.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const colon = line.indexOf(':');
    if (colon === -1) throw new Error(`Invalid frontmatter line: ${line}`);
    const key = line.slice(0, colon).trim();
    let value = line.slice(colon + 1).trim();
    if (value.startsWith('[') && value.endsWith(']')) {
      value = value
        .slice(1, -1)
        .split(',')
        .map((part) => part.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean);
    } else if (value === 'true') {
      value = true;
    } else if (value === 'false') {
      value = false;
    } else {
      value = value.replace(/^['"]|['"]$/g, '');
    }
    data[key] = value;
  }
  return { data, body };
}

function stripInlineMarkdown(value) {
  return String(value)
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1');
}

function renderInline(value) {
  const codeTokens = [];
  const withTokens = String(value).replace(/`([^`]+)`/g, (_, code) => {
    codeTokens.push(`<code>${escapeHtml(code)}</code>`);
    return `\u0000${codeTokens.length - 1}\u0000`;
  });

  let html = escapeHtml(withTokens);
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
  html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
    const external = /^https?:\/\//.test(url);
    const attrs = external ? ' target="_blank" rel="noreferrer"' : '';
    return `<a href="${url}"${attrs}>${label}</a>`;
  });
  html = html.replace(/\u0000(\d+)\u0000/g, (_, index) => codeTokens[Number(index)]);
  return html;
}

function isBlockStart(line) {
  return (
    /^\s*$/.test(line) ||
    /^#{1,4}\s/.test(line) ||
    /^```/.test(line) ||
    /^>\s?/.test(line) ||
    /^[-*]\s+/.test(line) ||
    /^\d+\.\s+/.test(line) ||
    /^---+$/.test(line.trim())
  );
}

function renderMarkdown(markdown) {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const html = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i += 1;
      continue;
    }

    if (/^```/.test(line)) {
      const language = line.slice(3).trim().replace(/[^a-zA-Z0-9_-]/g, '');
      const code = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i])) {
        code.push(lines[i]);
        i += 1;
      }
      i += 1;
      const className = language ? ` class="language-${language}"` : '';
      html.push(`<pre><code${className}>${escapeHtml(code.join('\n'))}</code></pre>`);
      continue;
    }

    if (/^---+$/.test(line.trim())) {
      html.push('<hr />');
      i += 1;
      continue;
    }

    const heading = line.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      const level = Math.min(4, Math.max(2, heading[1].length));
      html.push(`<h${level}>${renderInline(heading[2].trim())}</h${level}>`);
      i += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quote = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quote.push(lines[i].replace(/^>\s?/, ''));
        i += 1;
      }
      html.push(`<blockquote><p>${renderInline(quote.join(' '))}</p></blockquote>`);
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^[-*]\s+/, ''));
        i += 1;
      }
      html.push(`<ul>${items.map((item) => `<li>${renderInline(item)}</li>`).join('')}</ul>`);
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      html.push(`<ol>${items.map((item) => `<li>${renderInline(item)}</li>`).join('')}</ol>`);
      continue;
    }

    const paragraph = [line.trim()];
    i += 1;
    while (i < lines.length && !isBlockStart(lines[i])) {
      paragraph.push(lines[i].trim());
      i += 1;
    }
    html.push(`<p>${renderInline(paragraph.join(' '))}</p>`);
  }

  return html.join('\n');
}

function formatDate(value) {
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return String(value);
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date).toUpperCase();
}

function countWords(markdown) {
  const plain = stripInlineMarkdown(
    markdown
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/[#>*_\-[\]()`]/g, ' '),
  );
  return plain.trim().split(/\s+/).filter(Boolean).length;
}

function loadPosts() {
  if (!fs.existsSync(postsDir)) return [];
  const files = fs
    .readdirSync(postsDir)
    .filter((name) => name.endsWith('.md'))
    .sort();

  const posts = [];
  const slugs = new Set();
  for (const file of files) {
    const raw = fs.readFileSync(path.join(postsDir, file), 'utf8');
    const { data, body } = parseFrontmatter(raw);
    if (data.draft === true) continue;

    const slug = String(data.slug || file.replace(/\.md$/, '')).trim();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new Error(`${file}: slug must use lowercase letters, numbers, and hyphens`);
    }
    if (slugs.has(slug)) throw new Error(`${file}: duplicate slug "${slug}"`);
    slugs.add(slug);

    const type = String(data.type || 'note');
    if (!ALLOWED_TYPES.has(type)) throw new Error(`${file}: unsupported type "${type}"`);
    if (!data.title) throw new Error(`${file}: missing title`);
    if (!data.deck) throw new Error(`${file}: missing deck`);
    const publishedAt = String(data.publishedAt || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(publishedAt)) {
      throw new Error(`${file}: publishedAt must be YYYY-MM-DD`);
    }

    let topics = data.topics ?? [];
    if (typeof topics === 'string') {
      topics = topics.split(',').map((item) => item.trim()).filter(Boolean);
    }
    const readingTime = Number(data.readingTime) || Math.max(1, Math.ceil(countWords(body) / 200));

    posts.push({
      slug,
      type,
      title: String(data.title),
      deck: String(data.deck),
      thesis: data.thesis ? String(data.thesis) : '',
      publishedAt,
      readingTime,
      topics,
      project: data.project ? String(data.project) : null,
      cover: data.cover ? String(data.cover) : null,
      source: data.source ? String(data.source) : null,
      featured: data.featured === true,
      body,
    });
  }

  posts.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return posts;
}

function renderThoughtMeta(post) {
  const title = `${post.title} | Jim Merioles`;
  const canonical = siteUrl(`/thoughts/${post.slug}/`);
  const image = siteUrl(post.cover || '/og-image.jpg');
  const imageAlt = post.cover ? post.title : DEFAULT_SHARE_IMAGE_ALT;
  const lines = [
    `<link rel="canonical" href="${escapeHtml(canonical)}" />`,
    '<meta property="og:type" content="article" />',
    '<meta property="og:site_name" content="Jim Merioles" />',
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(post.deck)}" />`,
    `<meta property="og:url" content="${escapeHtml(canonical)}" />`,
    `<meta property="og:image" content="${escapeHtml(image)}" />`,
    ...(post.cover
      ? []
      : [
          '<meta property="og:image:type" content="image/jpeg" />',
          '<meta property="og:image:width" content="1200" />',
          '<meta property="og:image:height" content="630" />',
        ]),
    `<meta property="og:image:alt" content="${escapeHtml(imageAlt)}" />`,
    `<meta property="article:published_time" content="${escapeHtml(post.publishedAt)}" />`,
    ...post.topics.map(
      (topic) => `<meta property="article:tag" content="${escapeHtml(topic)}" />`,
    ),
    '<meta name="twitter:card" content="summary_large_image" />',
    '<meta name="twitter:site" content="@jimmerioles" />',
    '<meta name="twitter:creator" content="@jimmerioles" />',
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(post.deck)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(image)}" />`,
    `<meta name="twitter:image:alt" content="${escapeHtml(imageAlt)}" />`,
  ];
  return lines.map((line) => `    ${line}`).join('\n');
}

function findRelatedPosts(post, posts) {
  const scored = posts
    .filter((candidate) => candidate.slug !== post.slug)
    .map((candidate) => {
      const sharedTopics = candidate.topics.filter((topic) =>
        post.topics.includes(topic),
      ).length;
      const sameType = candidate.type === post.type ? 1 : 0;
      return { post: candidate, score: sharedTopics * 2 + sameType };
    })
    .sort(
      (a, b) =>
        b.score - a.score || b.post.publishedAt.localeCompare(a.post.publishedAt),
    );

  const related = scored.filter((item) => item.score > 0).slice(0, 2);
  for (const item of scored) {
    if (related.length >= 2) break;
    if (!related.includes(item)) related.push(item);
  }
  return related.map((item) => item.post);
}

function buildPage(post, source, allPosts = []) {
  const headMatch = source.match(/<head>([\s\S]*?)<\/head>/);
  const headerMatch = source.match(/<header class="page-header">[\s\S]*?<\/header>/);
  const footerMatch = source.match(/<footer class="page-footer">[\s\S]*?<\/footer>/);
  if (!headMatch || !headerMatch || !footerMatch) {
    throw new Error('Could not read shared head, header, or footer from thoughts/index.html');
  }

  let head = headMatch[1];
  head = head.replace(
    /<title>[\s\S]*?<\/title>/,
    `<title>${escapeHtml(post.title)} | Jim Merioles</title>`,
  );
  head = head.replace(
    /<meta\s+name="description"[\s\S]*?\/>/,
    `<meta name="description" content="${escapeHtml(post.deck)}" />\n    ${GENERATOR_MARK}`,
  );
  const metaPattern = /[ \t]*<!-- thought-meta:start -->[\s\S]*?<!-- thought-meta:end -->/;
  if (!metaPattern.test(head)) {
    throw new Error('thoughts/index.html is missing the thought-meta block');
  }
  head = head.replace(
    metaPattern,
    `    <!-- thought-meta:start -->\n${renderThoughtMeta(post)}\n${renderJsonLd(buildThoughtPostSchema(post), '    ')}\n    <!-- thought-meta:end -->`,
  );

  const label = TYPE_LABELS[post.type];
  const dateLabel = formatDate(post.publishedAt);
  const topics = post.topics
    .map((topic) => `<li class="tag">${escapeHtml(topic)}</li>`)
    .join('');
  const project = post.project
    ? `\n            <a class="inline-link" href="/projects/">${escapeHtml(post.project)} <span aria-hidden="true">→</span></a>`
    : '';
  const sourceLink = post.source
    ? `\n            <a href="${escapeHtml(post.source)}" target="_blank" rel="noreferrer">Original on X <span aria-hidden="true">↗</span></a>`
    : '';
  const body = renderMarkdown(post.body);
  const cover = post.cover
    ? `\n        <figure class="thought-article__cover"><img src="${escapeHtml(post.cover)}" alt="" decoding="async" /></figure>`
    : '';
  const thesis = post.thesis
    ? `\n          <p class="thought-article__thesis">${renderInline(post.thesis)}</p>`
    : '';
  const related = findRelatedPosts(post, allPosts);
  const relatedLinks = related.length
    ? `\n        <aside class="thought-related" aria-label="Related thoughts">
          <p class="thought-related__label">Related thoughts</p>
          <ul class="thought-related__list">
            ${related
              .map(
                (item) =>
                  `<li><a href="/thoughts/${escapeHtml(item.slug)}/">${escapeHtml(item.title)}</a></li>`,
              )
              .join('\n            ')}
          </ul>
        </aside>`
    : '';

  return `<!doctype html>
<html lang="en">
  <head>${head}</head>
  <body class="page thought-page" data-page="thought" data-thought-type="${escapeHtml(post.type)}">
    <a class="skip-link" href="#main">Skip to content</a>
    ${headerMatch[0]}

    <main class="page-main thought-main" id="main">
      <a class="thought-back" href="/thoughts/"><span aria-hidden="true">←</span> All thoughts</a>
      <article class="thought-article">
        <header class="thought-article__head">
          <p class="thought-article__meta">
            <span class="j-type j-type--${escapeHtml(post.type)}">${escapeHtml(label)}</span>
            <span>By <a href="/about/">Jim Merioles</a></span>
            <time datetime="${escapeHtml(post.publishedAt)}">${escapeHtml(dateLabel)}</time>
            <span>${post.readingTime} min read</span>
          </p>
          <h1>${escapeHtml(post.title)}</h1>
          <p class="thought-article__deck">${escapeHtml(post.deck)}</p>${thesis}
        </header>${cover}
        <div class="thought-article__body">
${body}
        </div>${relatedLinks}
        <footer class="thought-article__foot">
          <ul class="thought-topics" aria-label="Topics">${topics}</ul>
          <div class="thought-article__foot-links">${project}${sourceLink}
            <a href="/thoughts/"><span aria-hidden="true">←</span> More thoughts</a>
            <a href="/projects/">Projects <span aria-hidden="true">→</span></a>
          </div>
        </footer>
      </article>
    </main>

    ${footerMatch[0]}

    <script type="module" src="/src/thought-detail.js"></script>
  </body>
</html>
`;
}

function writeModule(posts) {
  const records = posts.map((post) => ({
    slug: post.slug,
    type: post.type,
    title: post.title,
    deck: post.deck,
    thesis: post.thesis,
    publishedAt: post.publishedAt,
    readingTime: post.readingTime,
    topics: post.topics,
    project: post.project,
    cover: post.cover,
    source: post.source,
    featured: post.featured,
    url: `/thoughts/${post.slug}/`,
  }));
  const source = `// Generated by scripts/build-thoughts.mjs. Edit Markdown in thoughts/posts/ instead.
export const thoughtPosts = ${JSON.stringify(records, null, 2)};
`;
  fs.mkdirSync(path.dirname(generatedModulePath), { recursive: true });
  fs.writeFileSync(generatedModulePath, source);
}

function writePages(posts, templateSource) {
  const liveSlugs = new Set(posts.map((post) => post.slug));
  for (const post of posts) {
    const dir = path.join(thoughtsDir, post.slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), buildPage(post, templateSource, posts));
  }

  for (const entry of fs.readdirSync(thoughtsDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || liveSlugs.has(entry.name)) continue;
    const dir = path.join(thoughtsDir, entry.name);
    const page = path.join(dir, 'index.html');
    if (!fs.existsSync(page)) continue;
    const html = fs.readFileSync(page, 'utf8');
    if (html.includes(GENERATOR_MARK)) fs.rmSync(dir, { recursive: true, force: true });
  }
}

const posts = loadPosts();
const templateSource = fs.readFileSync(templatePath, 'utf8');
writeModule(posts);
writePages(posts, templateSource);
console.log(
  `Build thoughts: ${posts.length} local post${posts.length === 1 ? '' : 's'} (${posts
    .map((post) => `${post.type}:${post.slug}`)
    .join(', ')})`,
);
