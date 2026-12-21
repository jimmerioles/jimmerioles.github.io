import './style.css';
import './theme.js';
import { projects } from './projects.js';
import { thoughts } from './thoughts.js';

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
  if (project.video) {
    const secondaryLinks = [{ label: primary.label, href: primary.href }];
    for (const link of secondary) {
      if (!secondaryLinks.some((item) => item.href === link.href)) secondaryLinks.push(link);
    }
    return {
      primary,
      html: `
        <button class="project-card__link dc-play-action" type="button" data-video-action aria-label="Play explainer video for ${escapeHtml(project.title)}">
          <span class="dc-play-action-icon" aria-hidden="true"></span>
          <span class="dc-play-action-label">Play explainer video</span>
        </button>
        <span class="dc-secondary-links">
          ${secondaryLinks
            .map(
              (link) =>
                `<a class="project-card__sub-link" href="${escapeHtml(link.href)}" ${external}>${escapeHtml(link.label)} <span aria-hidden="true">↗</span></a>`,
            )
            .join('')}
        </span>
      `,
    };
  }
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

const featuredOrder = ['throughline', 'cinnabar-gba', 'morph'];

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
      <button class="${mediaClass} dc-media-trigger" type="button" data-video-action aria-label="Play explainer video for ${title}">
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
    const actionButton = article.querySelector('.dc-play-action');
    const triggers = [...article.querySelectorAll('[data-video-action]')];
    if (!player || !mediaTrigger || !closeButton) continue;

    const title = article.querySelector('.dc-spread__title, .dc-mini__title, .dc-lab-card__title')?.textContent.trim() ?? 'project';
    const entry = { article, player, mediaTrigger, closeButton, actionButton };

    const syncAction = () => {
      if (!actionButton) return;
      const label = actionButton.querySelector('.dc-play-action-label');
      const isOpen = active === entry;
      const playing = isOpen && !player.paused && !player.ended;
      const nextLabel = isOpen
        ? player.ended
          ? 'Replay explainer video'
          : playing
            ? 'Pause explainer video'
            : 'Play explainer video'
        : 'Play explainer video';
      if (label) label.textContent = nextLabel;
      actionButton.classList.toggle('is-playing', playing);
      actionButton.setAttribute('aria-label', `${nextLabel} for ${title}`);
    };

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
      syncAction();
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
      syncAction();
      player.focus({ preventScroll: true });
    };

    entry.closeVideo = closeVideo;

    for (const trigger of triggers) {
      trigger.addEventListener('click', (event) => {
        event.preventDefault();
        if (active === entry) {
          if (player.paused) {
            const playPromise = player.play();
            if (playPromise?.catch) playPromise.catch(() => {});
          } else {
            player.pause();
          }
          return;
        }
        openVideo();
      });
    }

    closeButton.addEventListener('click', () => closeVideo({ restoreFocus: true }));
    player.addEventListener('play', syncAction);
    player.addEventListener('pause', syncAction);
    player.addEventListener('ended', syncAction);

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

  featuredRoot.innerHTML = featured.map(renderFeaturedSpread).join('');
  moreRoot.innerHTML = `
    ${more.map(renderMoreCard).join('')}
    <aside class="dc-more-cta dc-reveal-item" aria-label="More work">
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

function renderThoughts() {
  const root = document.getElementById('thoughts-list');
  if (!root) return;
  root.innerHTML = thoughts
    .map(
      (thought) => `
      <article class="thought-row">
        <p class="thought-row__meta">${escapeHtml(thought.category)} · ${escapeHtml(thought.year)}</p>
        <div class="thought-row__body">
          <h2 class="thought-row__title">
            <a href="${escapeHtml(thought.href)}" ${external}>${escapeHtml(thought.title)}</a>
          </h2>
          <p class="thought-row__summary">${escapeHtml(thought.summary)}</p>
          <p class="thought-row__project">${escapeHtml(thought.project)}</p>
        </div>
        <a class="thought-row__go" href="${escapeHtml(thought.href)}" ${external}>${escapeHtml(thought.linkLabel)} <span aria-hidden="true">↗</span></a>
      </article>
    `,
    )
    .join('');
}

if (document.body.dataset.page === 'projects') renderDirectorsCut();
if (document.body.dataset.page === 'thoughts') renderThoughts();

const countTargets = document.querySelectorAll('[data-project-count]');
for (const target of countTargets) target.textContent = String(projects.length);
