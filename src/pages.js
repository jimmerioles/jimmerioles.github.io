import './style.css';
import './theme.js';
import { projects } from './projects.js';
import { thoughts } from './thoughts.js';
import { thoughtPosts } from './thoughts-posts.js';

const escapeHtml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const external = 'target="_blank" rel="noreferrer"';

function primaryLink(project) {
  if (project.live) return { label: 'Open live demo', href: project.live };
  if (project.caseStudy) return { label: 'Read case study', href: project.caseStudy };
  return { label: 'View on GitHub', href: project.repo };
}

function projectLinks(project) {
  const primary = primaryLink(project);
  const secondary = [];
  if (project.caseStudy && project.caseStudy !== primary.href) {
    secondary.push({ label: 'Case study', href: project.caseStudy });
  }
  if (project.repo && project.repo !== primary.href) {
    secondary.push({ label: 'GitHub', href: project.repo });
  }
  return { primary, secondary };
}

function projectMeta(project) {
  const year = project.tags[project.tags.length - 1];
  const tags = project.tags.slice(0, -1);
  return { year, tags };
}

function projectActions(project) {
  const { primary, secondary } = projectLinks(project);
  return {
    primary,
    html: `
      <a class="project-card__link" href="${escapeHtml(primary.href)}" ${external}>${escapeHtml(primary.label)} <span aria-hidden="true">↗</span></a>
      ${secondary
        .map(
          (link) =>
            `<a class="project-card__sub-link" href="${escapeHtml(link.href)}" ${external}>${escapeHtml(link.label)} <span aria-hidden="true">↗</span></a>`,
        )
        .join('')}
    `,
  };
}

function projectTags(project) {
  const { tags } = projectMeta(project);
  return `<ul class="project-card__tags" aria-label="Project tags">
    ${tags.map((tag) => `<li class="tag">${escapeHtml(tag)}</li>`).join('')}
  </ul>`;
}

const featuredOrder = ['throughline', 'wave', 'cinnabar-gba'];

function renderProjectMedia(project, primary, kind, loading = 'lazy') {
  const hasVideo = Boolean(project.video);
  const title = escapeHtml(project.title);
  const poster = escapeHtml(project.poster);
  const wrapClass = kind === 'spread'
    ? 'dc-spread__media-wrap'
    : kind === 'mini'
      ? 'dc-mini__media-wrap'
      : 'dc-lab-card__media-wrap';
  const mediaClass = kind === 'spread'
    ? 'dc-spread__media'
    : kind === 'mini'
      ? 'dc-mini__media'
      : 'dc-lab-card__media';
  const openMarkup = kind === 'spread'
    ? `<span class="dc-spread__open" aria-hidden="true">${escapeHtml(primary.label)} <span>↗</span></span>`
    : `<span class="${kind === 'mini' ? 'dc-mini__open' : 'dc-lab-card__open'}" aria-hidden="true">↗</span>`;

  if (!hasVideo) {
    return `
      <div class="${wrapClass}">
        <a class="${mediaClass}" href="${escapeHtml(primary.href)}" ${external} aria-label="${escapeHtml(primary.label)}: ${title}">
          <img src="${poster}" alt="${title} project preview" loading="${loading}" decoding="async" />
          ${openMarkup}
        </a>
      </div>
    `;
  }

  return `
    <div class="${wrapClass}">
      <button class="${mediaClass} dc-media-trigger" type="button" aria-label="Play explainer video for ${title}">
        <img src="${poster}" alt="${title} project preview" loading="${loading}" decoding="async" />
        <span class="dc-play-pill" aria-hidden="true"><span class="dc-play-icon"></span>Play explainer video</span>
      </button>
      <video class="dc-video" controls playsinline preload="none" poster="${poster}" aria-label="${title} explainer video" tabindex="0" hidden></video>
      <button class="dc-video-close" type="button" aria-label="Close explainer video for ${title}" hidden>Close <span aria-hidden="true">×</span></button>
    </div>
  `;
}

function videoAttrs(project) {
  return project.video
    ? ` data-video-id="${escapeHtml(project.id)}" data-video-src="${escapeHtml(project.video)}"`
    : '';
}

function renderFeaturedSpread(project, index) {
  const { primary } = projectLinks(project);
  const { year } = projectMeta(project);
  const actions = projectActions(project);
  return `
    <article class="dc-spread dc-reveal-item ${index % 2 === 1 ? 'is-flipped' : ''}"${videoAttrs(project)}>
      ${renderProjectMedia(project, primary, 'spread', index === 0 ? 'eager' : 'lazy')}
      <div class="dc-spread__body">
        <p class="dc-spread__meta"><span class="dc-spread__num">N° ${escapeHtml(project.number)}</span><span>${escapeHtml(year)}</span></p>
        <h3 class="dc-spread__title"><a href="${escapeHtml(primary.href)}" ${external}>${escapeHtml(project.title)}</a></h3>
        <p class="dc-spread__blurb">${escapeHtml(project.blurb)}</p>
        ${projectTags(project)}
        <div class="dc-spread__links">${actions.html}</div>
      </div>
    </article>
  `;
}

function renderMoreCard(project) {
  const { primary } = projectLinks(project);
  const { year } = projectMeta(project);
  const actions = projectActions(project);
  return `
    <article class="dc-mini dc-reveal-item"${videoAttrs(project)}>
      ${renderProjectMedia(project, primary, 'mini', 'lazy')}
      <div class="dc-mini__meta">
        <span>N° ${escapeHtml(project.number)}</span>
        <span>${escapeHtml(year)}</span>
      </div>
      <h3 class="dc-mini__title"><a href="${escapeHtml(primary.href)}" ${external}>${escapeHtml(project.title)}</a></h3>
      <p class="dc-mini__blurb">${escapeHtml(project.blurb)}</p>
      ${projectTags(project)}
      <div class="dc-mini__links">${actions.html}</div>
    </article>
  `;
}

function renderLabCard(project) {
  const { primary } = projectLinks(project);
  const { year } = projectMeta(project);
  const actions = projectActions(project);
  return `
    <article class="dc-lab-card dc-reveal-item"${videoAttrs(project)}>
      ${renderProjectMedia(project, primary, 'lab', 'lazy')}
      <div class="dc-mini__meta">
        <span>N° ${escapeHtml(project.number)}</span>
        <span>${escapeHtml(year)}</span>
      </div>
      <h3 class="dc-lab-card__title"><a href="${escapeHtml(primary.href)}" ${external}>${escapeHtml(project.title)}</a></h3>
      <p class="dc-lab-card__blurb">${escapeHtml(project.blurb)}</p>
      ${projectTags(project)}
      <div class="dc-lab-card__links">${actions.html}</div>
    </article>
  `;
}

function bindExplainerVideos() {
  const articles = [...document.querySelectorAll('.projects-page [data-video-src]')];
  let active = null;

  for (const article of articles) {
    const player = article.querySelector('.dc-video');
    const mediaTrigger = article.querySelector('.dc-media-trigger');
    const closeButton = article.querySelector('.dc-video-close');
    if (!player || !mediaTrigger || !closeButton) continue;

    const entry = { article, player, mediaTrigger, closeButton };

    const closeVideo = ({ restoreFocus = false } = {}) => {
      if (active !== entry) return;
      active = null;
      player.pause();
      try {
        player.currentTime = 0;
      } catch {}
      player.hidden = true;
      closeButton.hidden = true;
      mediaTrigger.hidden = false;
      article.classList.remove('is-video-open');
      if (restoreFocus) mediaTrigger.focus({ preventScroll: true });
    };

    const openVideo = () => {
      if (active && active !== entry) active.closeVideo();
      const src = article.dataset.videoSrc;
      if (src && player.getAttribute('src') !== src) player.src = src;
      player.muted = false;
      player.volume = 1;
      player.controls = true;
      mediaTrigger.hidden = true;
      player.hidden = false;
      closeButton.hidden = false;
      article.classList.add('is-video-open');
      active = entry;
      const playPromise = player.play();
      if (playPromise?.catch) playPromise.catch(() => {});
      player.focus({ preventScroll: true });
    };

    entry.closeVideo = closeVideo;

    mediaTrigger.addEventListener('click', openVideo);
    closeButton.addEventListener('click', () => closeVideo({ restoreFocus: true }));

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        ([entryObs]) => {
          if (!entryObs.isIntersecting && active === entry && !player.paused) player.pause();
        },
        { threshold: 0.08 },
      );
      observer.observe(article);
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && active && !active.player.paused) active.player.pause();
  });
}

function renderDirectorsCut() {
  const featuredRoot = document.getElementById('dc-featured');
  const moreRoot = document.getElementById('dc-more');
  const labRoot = document.getElementById('lab-grid');
  if (!featuredRoot || !moreRoot || !labRoot) return;

  const work = projects.filter((project) => project.collection === 'work');
  const lab = projects.filter((project) => project.collection === 'lab');
  const featured = [];
  for (const id of featuredOrder) {
    const project = work.find((item) => item.id === id);
    if (project) featured.push(project);
  }
  for (const project of work) {
    if (featured.length >= 3) break;
    if (!featured.includes(project)) featured.push(project);
  }
  const more = work.filter((project) => !featured.includes(project));

  const setSectionCount = (selector, count, label) => {
    const node = document.querySelector(selector);
    if (node) node.textContent = `${String(count).padStart(2, '0')} ${label}`;
  };
  setSectionCount('[data-work-count]', work.length, 'projects');
  setSectionCount('[data-more-count]', more.length, 'projects');
  setSectionCount('[data-lab-count]', lab.length, 'experiments');

  featuredRoot.innerHTML = featured.map(renderFeaturedSpread).join('');
  moreRoot.innerHTML = `
    ${more.map(renderMoreCard).join('')}
    <aside class="dc-more-cta${more.length % 2 === 0 ? ' dc-more-cta--wide' : ''} dc-reveal-item" aria-label="More work">
      <div>
        <p class="dc-more-cta__eyebrow">Built in the open</p>
        <h3 class="dc-more-cta__title">The rest of the work is public.</h3>
        <p class="dc-more-cta__copy">Source code, experiments, and works in progress live on GitHub.</p>
      </div>
      <div class="dc-more-cta__links">
        <a class="project-card__link" href="https://github.com/jimmerioles" target="_blank" rel="noreferrer">GitHub <span aria-hidden="true">↗</span></a>
        <a class="project-card__sub-link" href="#lab">Explore the lab <span aria-hidden="true">↓</span></a>
      </div>
    </aside>
  `;
  labRoot.innerHTML = lab.map(renderLabCard).join('');
  bindExplainerVideos();

  const items = [...document.querySelectorAll('#work .dc-reveal-item, #lab .dc-reveal-item')];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduceMotion || !('IntersectionObserver' in window)) return;

  const root = document.querySelector('.dc-section')?.parentElement;
  root?.classList.add('dc-reveal');
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-inview');
        observer.unobserve(entry.target);
      }
    },
    { threshold: 0.08, rootMargin: '0px 0px -6% 0px' },
  );
  for (const item of items) observer.observe(item);
}

const JOURNAL_TYPE_LABELS = {
  essay: 'Essay',
  note: 'Note',
  realization: 'Realization',
  gist: 'Gist',
  'case-study': 'Case study',
};

const JOURNAL_TYPE_PLURALS = {
  essay: 'Essays',
  note: 'Notes',
  realization: 'Realizations',
  gist: 'Gists',
  'case-study': 'Case studies',
};

const JOURNAL_TYPE_ORDER = ['essay', 'note', 'realization', 'gist', 'case-study'];

function formatJournalDate(value) {
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return String(value);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
    .format(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))))
    .toUpperCase();
}

function resolveJournalProject(value) {
  if (!value) return null;
  const needle = String(value).toLowerCase();
  return (
    projects.find(
      (project) => project.id === value || project.title.toLowerCase() === needle,
    ) ?? null
  );
}

function normalizeJournalEntries() {
  const local = thoughtPosts.map((post) => {
    const type = post.type || 'note';
    return {
      ...post,
      type,
      external: false,
      href: post.url,
      dateLabel: formatJournalDate(post.publishedAt),
      sortDate: post.publishedAt,
      order: null,
      projectRecord: resolveJournalProject(post.project),
      topics: Array.isArray(post.topics) ? post.topics : [],
      originalIndex: -1,
    };
  });

  const external = thoughts.map((item, index) => {
    const projectRecord = resolveJournalProject(item.project);
    const year = String(item.year || '');
    return {
      ...item,
      type: item.type || 'case-study',
      external: true,
      href: item.href,
      linkLabel: item.linkLabel || 'Read case study',
      readingTime: item.readingTime || 0,
      dateLabel: year,
      sortDate: year ? `${year}-01-01` : '',
      order: Number.isFinite(item.order) ? item.order : null,
      projectRecord,
      topics: item.topics || [item.category].filter(Boolean),
      originalIndex: index,
    };
  });

  return [...local, ...external];
}

function journalArrow(external) {
  return `<span class="j-arrow" aria-hidden="true">${external ? '↗' : '→'}</span>`;
}

function journalExternalAttrs(entry) {
  return entry.external ? ' target="_blank" rel="noreferrer"' : '';
}

function renderJournalLead(entry) {
  const project = entry.projectRecord;
  const cover = entry.cover || project?.poster || null;
  const color = project?.color || '';
  const label = JOURNAL_TYPE_LABELS[entry.type] || 'Thought';
  const style = color ? ` style="--thought-color: ${escapeHtml(color)}"` : '';
  const metaBits = [
    `<span class="j-type j-type--${escapeHtml(entry.type)}">${escapeHtml(label)}</span>`,
    entry.category ? `<span>${escapeHtml(entry.category)}</span>` : '',
    entry.readingTime ? `<span>${entry.readingTime} min read</span>` : '',
    entry.dateLabel ? `<time>${escapeHtml(entry.dateLabel)}</time>` : '',
  ].filter(Boolean);
  const media = cover
    ? `<span class="j-lead__media"><img src="${escapeHtml(cover)}" alt="" decoding="async" /></span>`
    : `<span class="j-lead__media j-lead__media--glyph" aria-hidden="true"><span>${escapeHtml(label)}</span><strong>${escapeHtml(entry.title.trim().charAt(0))}</strong></span>`;
  const projectLabel = project?.title || entry.project || entry.topics.slice(0, 2).join(' · ');
  const cta = entry.type === 'case-study' ? 'Read case study' : `Read ${label.toLowerCase()}`;
  const thesis = entry.thesis
    ? `<p class="j-lead__thesis">${escapeHtml(entry.thesis)}</p>`
    : '';

  return `
    <article class="j-lead" data-type="${escapeHtml(entry.type)}"${style}>
      <a class="j-lead__link" href="${escapeHtml(entry.href)}"${journalExternalAttrs(entry)}>
        ${media}
        <div class="j-lead__body">
          <p class="j-lead__meta">${metaBits.join('<span class="j-sep" aria-hidden="true">/</span>')}</p>
          <h2 class="j-lead__title">${escapeHtml(entry.title)}</h2>
          <p class="j-lead__deck">${escapeHtml(entry.deck || entry.summary)}</p>
          ${thesis}
          <div class="j-lead__foot">
            <span class="j-lead__project">
              <span class="j-lead__dot" aria-hidden="true"></span>
              ${escapeHtml(projectLabel || 'Pinned thought')}
            </span>
            <span class="j-lead__go">${escapeHtml(cta)} ${journalArrow(entry.external)}</span>
          </div>
        </div>
      </a>
    </article>
  `;
}

function renderJournalRow(entry) {
  const project = entry.projectRecord;
  const cover = entry.cover || project?.poster || null;
  const color = project?.color || '';
  const label = JOURNAL_TYPE_LABELS[entry.type] || 'Thought';
  const style = color ? ` style="--thought-color: ${escapeHtml(color)}"` : '';
  const metaBits = [
    `<span class="j-type j-type--${escapeHtml(entry.type)}">${escapeHtml(label)}</span>`,
    entry.dateLabel ? `<time>${escapeHtml(entry.dateLabel)}</time>` : '',
    entry.readingTime ? `<span>${entry.readingTime} min read</span>` : '',
  ].filter(Boolean);
  const projectTitle = project?.title || entry.project || '';
  const topicBits = [projectTitle, ...(entry.topics || [])].filter(
    (value, index, list) => value && list.indexOf(value) === index,
  );
  const topics = topicBits
    .map((topic) => `<span>${escapeHtml(topic)}</span>`)
    .join('<span class="j-topic-sep" aria-hidden="true">·</span>');
  const visual = cover
    ? `<span class="j-row__visual"><img src="${escapeHtml(cover)}" alt="" loading="lazy" decoding="async" /></span>`
    : `<span class="j-row__visual j-row__visual--glyph" aria-hidden="true"><span>${escapeHtml(label)}</span><strong>${escapeHtml(entry.title.trim().charAt(0))}</strong></span>`;
  const cta = entry.type === 'case-study' ? 'Read case study' : `Read ${label.toLowerCase()}`;
  const deck = entry.deck || entry.summary || '';

  return `
    <a class="j-row" href="${escapeHtml(entry.href)}"${journalExternalAttrs(entry)} data-type="${escapeHtml(entry.type)}"${style}>
      <span class="j-row__meta">${metaBits.join('')}</span>
      <span class="j-row__body">
        <h3 class="j-row__title">${escapeHtml(entry.title)}</h3>
        <span class="j-row__deck">${escapeHtml(deck)}</span>
        <span class="j-row__topics">${topics}</span>
      </span>
      ${visual}
      <span class="j-row__cta">${escapeHtml(cta)} ${journalArrow(entry.external)}</span>
    </a>
  `;
}

function renderThoughts() {
  const root = document.getElementById('thoughts-journal');
  if (!root) return;

  const all = normalizeJournalEntries();
  const featured = all.find((entry) => entry.featured) || all[0];
  const rest = all
    .filter((entry) => entry !== featured)
    .sort((a, b) => {
      const byDate = String(b.sortDate || '').localeCompare(String(a.sortDate || ''));
      if (byDate !== 0) return byDate;
      return (a.originalIndex ?? -1) - (b.originalIndex ?? -1);
    });

  // Optional order pins an entry to an overall journal position, with the lead at 1.
  for (const entry of rest
    .filter((item) => Number.isFinite(item.order) && item.order > 1)
    .sort((a, b) => a.order - b.order)) {
    const current = rest.indexOf(entry);
    if (current !== -1) rest.splice(current, 1);
    const target = Math.max(0, Math.min(rest.length, entry.order - 2));
    rest.splice(target, 0, entry);
  }

  const counts = new Map();
  for (const entry of all) {
    counts.set(entry.type, (counts.get(entry.type) || 0) + 1);
  }
  const availableTypes = JOURNAL_TYPE_ORDER.filter((type) => counts.get(type));
  const filters = [
    `<button class="j-filter is-active" type="button" data-filter="all" aria-pressed="true">All <span>${all.length}</span></button>`,
    ...availableTypes.map(
      (type) =>
        `<button class="j-filter" type="button" data-filter="${escapeHtml(type)}" aria-pressed="false">${escapeHtml(JOURNAL_TYPE_PLURALS[type] || type)} <span>${counts.get(type)}</span></button>`,
    ),
  ].join('');

  root.innerHTML = `
    ${featured ? renderJournalLead(featured) : ''}
    <div class="j-toolbar">
      <div class="j-filters" role="group" aria-label="Filter thoughts">${filters}</div>
      <p class="j-toolbar__note">Newest first</p>
    </div>
    <div class="j-list" id="j-list">${rest.map(renderJournalRow).join('')}</div>
    <p class="j-empty" hidden>No entries in this category yet.</p>
  `;

  const lead = root.querySelector('.j-lead');
  const rows = [...root.querySelectorAll('.j-row')];
  const buttons = [...root.querySelectorAll('.j-filter')];
  const empty = root.querySelector('.j-empty');
  const toolbar = root.querySelector('.j-toolbar');

  const applyFilter = (filter) => {
    const anchorY = toolbar?.getBoundingClientRect().top ?? 0;
    for (const button of buttons) {
      const active = button.dataset.filter === filter;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    }
    if (lead) {
      lead.hidden = filter !== 'all' && lead.dataset.type !== filter;
    }
    let visibleRows = 0;
    for (const row of rows) {
      const show = filter === 'all' || row.dataset.type === filter;
      row.hidden = !show;
      if (show) visibleRows += 1;
    }
    if (empty) empty.hidden = visibleRows > 0 || Boolean(lead && !lead.hidden);
    if (toolbar) {
      const shift = toolbar.getBoundingClientRect().top - anchorY;
      if (Math.abs(shift) > 0.5) window.scrollBy(0, shift);
    }
  };

  for (const button of buttons) {
    button.addEventListener('click', () => applyFilter(button.dataset.filter));
  }
}

if (document.body.dataset.page === 'projects') renderDirectorsCut();
if (document.body.dataset.page === 'thoughts') renderThoughts();

const countTargets = document.querySelectorAll('[data-project-count]');
for (const target of countTargets) target.textContent = String(projects.length);
