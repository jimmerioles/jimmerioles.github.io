import './style.css';
import './theme.js';
import { projects } from './projects.js';
import { renderDirectorsCutContent, renderThoughtsJournal } from './page-markup.js';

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

  const content = renderDirectorsCutContent();
  const setCount = (selector, value) => {
    const node = document.querySelector(selector);
    if (node) node.textContent = value;
  };
  setCount('[data-work-count]', content.counts.work);
  setCount('[data-more-count]', content.counts.more);
  setCount('[data-lab-count]', content.counts.lab);

  // Keep build-time prerendered markup when present, then bind interactions.
  if (!featuredRoot.children.length) featuredRoot.innerHTML = content.featured;
  if (!moreRoot.children.length) moreRoot.innerHTML = content.more;
  if (!labRoot.children.length) labRoot.innerHTML = content.lab;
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
  const root = document.getElementById('thoughts-journal');
  if (!root) return;

  if (!root.children.length) root.innerHTML = renderThoughtsJournal();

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
