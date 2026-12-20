import gsap from 'gsap';
import './projects.css';
import { projects } from './projects.js';
import { createStarfield } from './stars.js';

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

const pad2 = (n) => String(n).padStart(2, '0');
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const mod = (n, m) => ((n % m) + m) % m;

const escapeHtml = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const EXTERNAL = 'target="_blank" rel="noreferrer"';

const ICON = {
  arrowLeft:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  arrowRight:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
};

const collectionLabel = { work: 'Selected work', lab: 'The lab' };

const SETS = {
  work: { label: collectionLabel.work, list: projects.filter((p) => p.collection === 'work') },
  lab: { label: collectionLabel.lab, list: projects.filter((p) => p.collection === 'lab') },
};

const projectById = new Map(projects.map((p) => [p.id, p]));

function primaryLink(project) {
  if (project.live) return { label: 'Open live demo', href: project.live };
  if (project.caseStudy) return { label: 'Read case study', href: project.caseStudy };
  return { label: 'View on GitHub', href: project.repo };
}

function shortPrimaryLabel(label) {
  if (label === 'Open live demo') return 'Live demo';
  if (label === 'Read case study') return 'Case study';
  if (label === 'View on GitHub') return 'GitHub';
  return label;
}

function secondaryLinks(project) {
  const primary = primaryLink(project);
  const links = [];
  if (project.caseStudy && project.caseStudy !== primary.href) {
    links.push({ label: 'Case study', href: project.caseStudy });
  }
  if (project.repo && project.repo !== primary.href) {
    links.push({ label: 'GitHub', href: project.repo });
  }
  return links;
}

const projectYear = (project) => project.tags[project.tags.length - 1];
const projectTags = (project) => project.tags.slice(0, -1);

function hostLabel(href) {
  try {
    const url = new URL(href);
    return `${url.host}${url.pathname}`.replace(/^www\./, '').replace(/\/$/, '');
  } catch {
    return href;
  }
}

function instantScrollTo(top) {
  const root = document.documentElement;
  const previous = root.style.scrollBehavior;
  root.style.scrollBehavior = 'auto';
  window.scrollTo(0, top);
  root.style.scrollBehavior = previous;
}

/* ------------------------------------------------------------------ */
/* Module state                                                        */
/* ------------------------------------------------------------------ */

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
let reducedMotion = motionQuery.matches;
const saveData = navigator.connection?.saveData === true;
const motionListeners = [];

let overlayOpen = false;
let currentProjectId = projects[0].id;

const stages = [];
const projectLocation = new Map();
const starfields = [];

const headerController = { update() {} };

motionQuery.addEventListener('change', (event) => {
  reducedMotion = event.matches;
  motionListeners.forEach((fn) => fn(reducedMotion));
});

/* ------------------------------------------------------------------ */
/* Cover deck (3D poster ring)                                         */
/* ------------------------------------------------------------------ */

function initCoverDeck() {
  const deck = document.querySelector('[data-ed-deck]');
  if (!deck) return;

  const ring = deck.querySelector('[data-deck-ring]');
  const scene = deck.querySelector('[data-deck-scene]');
  const orbit = deck.querySelector('.ed-deck__orbit');
  const noEl = deck.querySelector('[data-deck-no]');
  const nameEl = deck.querySelector('[data-deck-name]');
  const kindEl = deck.querySelector('[data-deck-kind]');
  const countEl = deck.querySelector('[data-deck-count]');
  const prevBtn = deck.querySelector('[data-deck-prev]');
  const nextBtn = deck.querySelector('[data-deck-next]');
  const autoBtn = deck.querySelector('[data-deck-auto]');
  const ticksEl = deck.querySelector('[data-deck-ticks]');

  const total = projects.length;
  const step = 360 / total;
  ring.style.setProperty('--step', `${step}deg`);

  ring.innerHTML = projects
    .map((project, index) => {
      const eager = index <= 2 || index >= total - 2;
      return `
      <button class="ed-ring__card" type="button" data-card="${index}" style="--i:${index}; --card-color:${project.color}" aria-label="${escapeHtml(project.title)}: show in deck">
        <img src="${escapeHtml(project.poster)}" alt="" draggable="false" loading="${eager ? 'eager' : 'lazy'}" decoding="async" />
        <span class="ed-ring__tag" aria-hidden="true"><span>${escapeHtml(project.number)}</span><span>${project.collection === 'lab' ? 'Lab' : 'Work'}</span></span>
      </button>`;
    })
    .join('');

  const cards = [...ring.children];
  ticksEl.innerHTML = projects
    .map((project) => `<i style="--tick-color:${project.color}"></i>`)
    .join('');
  const ticks = [...ticksEl.children];

  const rotProxy = { value: 0 };
  let active = 0;
  let rotation = 0;
  let lastLabelIndex = -1;
  let drag = null;
  let justDragged = false;
  let hovered = false;
  let inView = true;
  let autoCall = null;
  let autoStopped = false;
  let autoExplicit = false;

  const setRing = (value) => {
    rotation = value;
    ring.style.transform = `rotateY(${value}deg)`;
  };

  function updateUI(animate = true) {
    if (active === lastLabelIndex) return;
    const project = projects[active];
    deck.style.setProperty('--deck-color', project.color);
    noEl.textContent = `N° ${project.number}`;
    nameEl.textContent = project.title;
    kindEl.textContent = collectionLabel[project.collection];
    countEl.textContent = `${pad2(active + 1)} / ${pad2(total)}`;
    ticks.forEach((tick, i) => tick.classList.toggle('is-on', i === active));
    cards.forEach((card, i) => {
      card.classList.toggle('is-front', i === active);
      card.tabIndex = i === active ? 0 : -1;
      card.setAttribute(
        'aria-label',
        i === active
          ? `Open ${project.title} chapter`
          : `${projects[i].title}: show in deck`,
      );
    });
    if (animate && !reducedMotion && lastLabelIndex >= 0) {
      gsap.fromTo(
        [noEl, nameEl, kindEl],
        { y: 10, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.04, ease: 'power3.out', overwrite: true },
      );
      gsap.fromTo(countEl, { autoAlpha: 0.4 }, { autoAlpha: 1, duration: 0.3, overwrite: true });
    }
    lastLabelIndex = active;
  }

  function nearestTarget(index) {
    const canonical = -index * step;
    const diff = (((canonical - rotation + 180) % 360) + 360) % 360 - 180;
    return rotation + diff;
  }

  function spinTo(index, { animate = true, duration = 0.85 } = {}) {
    active = mod(index, total);
    updateUI(animate);
    const target = nearestTarget(active);
    gsap.killTweensOf(rotProxy);
    if (!animate || reducedMotion) {
      rotProxy.value = target;
      setRing(target);
      return;
    }
    rotProxy.value = rotation;
    gsap.to(rotProxy, {
      value: target,
      duration,
      ease: 'power3.inOut',
      onUpdate: () => setRing(rotProxy.value),
      onComplete: () => {
        rotProxy.value = rotation;
      },
    });
  }

  function updateAutoButton() {
    if (!autoBtn) return;
    const paused = autoStopped || reducedMotion;
    autoBtn.classList.toggle('is-paused', paused);
    const label = paused ? 'Start automatic deck rotation' : 'Pause automatic deck rotation';
    autoBtn.setAttribute('aria-label', label);
    autoBtn.title = paused ? 'Start automatic rotation' : 'Pause automatic rotation';
  }

  function resetAuto() {
    autoCall?.kill();
    autoCall = null;
    updateAutoButton();
    if (reducedMotion || autoStopped) return;
    autoCall = gsap.delayedCall(4.8, () => {
      const keyboardFocusInDeck =
        deck.matches(':has(:focus-visible)') && document.activeElement !== autoBtn;
      const blocked =
        !inView ||
        (hovered && !autoExplicit) ||
        drag ||
        document.hidden ||
        overlayOpen ||
        keyboardFocusInDeck ||
        deck.matches(':active');
      if (!blocked) spinTo(active + 1, { animate: true, duration: 1.05 });
      resetAuto();
    });
  }

  autoBtn?.addEventListener('click', () => {
    autoStopped = !autoStopped;
    autoExplicit = !autoStopped;
    updateAutoButton();
    if (autoStopped) {
      autoCall?.kill();
      autoCall = null;
    } else {
      resetAuto();
    }
  });

  prevBtn.addEventListener('click', () => {
    spinTo(active - 1);
    resetAuto();
  });

  nextBtn.addEventListener('click', () => {
    spinTo(active + 1);
    resetAuto();
  });

  /* Drag to spin */
  function onDragMove(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) > 5) drag.moved = true;
    if (!drag.moved) return;

    const now = performance.now();
    const dt = Math.max(8, now - drag.lastT);
    drag.velocity = (event.clientX - drag.lastX) / dt;
    drag.lastX = event.clientX;
    drag.lastT = now;

    const next = drag.startRot + dx * 0.26;
    rotProxy.value = next;
    setRing(next);

    const preview = mod(Math.round(-next / step), total);
    if (preview !== active) {
      active = preview;
      updateUI(true);
    }
    event.preventDefault();
  }

  function onDragEnd(event) {
    if (!drag || (event.pointerId != null && event.pointerId !== drag.id)) return;
    const finished = drag;
    drag = null;
    deck.classList.remove('is-dragging');
    window.removeEventListener('pointermove', onDragMove);
    window.removeEventListener('pointerup', onDragEnd);
    window.removeEventListener('pointercancel', onDragEnd);

    if (finished.moved) {
      justDragged = true;
      window.setTimeout(() => {
        justDragged = false;
      }, 60);
      const projected = rotation + clamp(finished.velocity, -1.4, 1.4) * 0.26 * 140;
      const snapped = mod(Math.round(-projected / step), total);
      spinTo(snapped, { animate: true, duration: 0.7 });
    }
    resetAuto();
  }

  scene.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (event.target.closest('a')) return;
    drag = {
      id: event.pointerId,
      startX: event.clientX,
      startRot: rotation,
      lastX: event.clientX,
      lastT: performance.now(),
      velocity: 0,
      moved: false,
    };
    gsap.killTweensOf(rotProxy);
    rotProxy.value = rotation;
    deck.classList.add('is-dragging');
    window.addEventListener('pointermove', onDragMove, { passive: false });
    window.addEventListener('pointerup', onDragEnd);
    window.addEventListener('pointercancel', onDragEnd);
  });

  ring.addEventListener('click', (event) => {
    const card = event.target.closest('[data-card]');
    if (!card) return;
    if (justDragged) {
      event.preventDefault();
      return;
    }
    const index = Number(card.dataset.card);
    if (index === active) {
      jumpToProject(projects[index].id);
    } else {
      spinTo(index);
    }
    resetAuto();
  });

  deck.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    if (!event.target.closest('[data-deck-scene]')) return;
    event.preventDefault();
    spinTo(active + (event.key === 'ArrowRight' ? 1 : -1));
    cards[active]?.focus({ preventScroll: true });
    resetAuto();
  });

  /* Hover pause and subtle orbit parallax */
  deck.addEventListener('pointerenter', () => {
    hovered = true;
    autoExplicit = false;
  });
  deck.addEventListener('pointerleave', () => {
    hovered = false;
    qx(0);
    qy(0);
  });

  const qx = gsap.quickTo(orbit, 'x', { duration: 0.7, ease: 'power3' });
  const qy = gsap.quickTo(orbit, 'y', { duration: 0.7, ease: 'power3' });
  scene.addEventListener('pointermove', (event) => {
    if (reducedMotion || drag) return;
    const rect = deck.getBoundingClientRect();
    qx(clamp(((event.clientX - rect.left) / rect.width - 0.5) * 26, -16, 16));
    qy(clamp(((event.clientY - rect.top) / rect.height - 0.5) * 18, -12, 12));
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
      },
      { threshold: 0.12 },
    ).observe(deck);
  }

  starfields.push(createStarfield(deck.querySelector('.ed-deck__stars'), { density: 62 }));

  motionListeners.push((reduced) => {
    if (reduced) {
      autoCall?.kill();
      autoCall = null;
      updateAutoButton();
    } else if (!autoCall) {
      resetAuto();
    }
  });

  spinTo(0, { animate: false });
  resetAuto();
}

/* ------------------------------------------------------------------ */
/* Chapter stages                                                      */
/* ------------------------------------------------------------------ */

function renderPanel(project, index, setKey) {
  const primary = primaryLink(project);
  const secondary = secondaryLinks(project);
  const year = projectYear(project);
  const tags = projectTags(project);
  const words = project.title
    .split(/\s+/)
    .map((word) => `<span class="ed-word"><span class="ed-word__i">${escapeHtml(word)}</span></span>`)
    .join(' ');
  const url = hostLabel(primary.href);
  const safeId = escapeHtml(project.id);

  return `
  <article class="ed-panel" data-index="${index}" data-project="${safeId}" aria-labelledby="ed-${safeId}-title" style="--p-color:${project.color}">
    <div class="ed-panel__inner">
      <div class="ed-panel__copy">
        <p class="ed-panel__meta">
          <span class="ed-panel__no">N° ${escapeHtml(project.number)}</span>
          <i class="ed-panel__hair" aria-hidden="true"></i>
          <span>${collectionLabel[project.collection]}</span>
          <span class="ed-panel__sep" aria-hidden="true">·</span>
          <span>${escapeHtml(year)}</span>
        </p>
        <h3 class="ed-panel__title" id="ed-${safeId}-title" tabindex="-1">${words}</h3>
        <p class="ed-panel__blurb">${escapeHtml(project.blurb)}</p>
        <ul class="ed-panel__tags" aria-label="Disciplines">
          ${tags.map((tag) => `<li>${escapeHtml(tag)}</li>`).join('')}
        </ul>
        <div class="ed-panel__actions">
          <a class="ed-panel__cta ed-panel__cta--solid" href="${escapeHtml(primary.href)}" ${EXTERNAL}>
            <span>${escapeHtml(primary.label)}</span>
            <span class="ed-panel__cta-icon" aria-hidden="true">↗</span>
          </a>
          ${secondary
            .map(
              (link) => `
            <a class="ed-panel__cta ed-panel__cta--ghost" href="${escapeHtml(link.href)}" ${EXTERNAL}>
              <span>${escapeHtml(link.label)}</span>
              <span class="ed-panel__cta-icon" aria-hidden="true">↗</span>
            </a>`,
            )
            .join('')}
        </div>
      </div>
      <div class="ed-panel__media">
        <div class="ed-parallax">
          <figure class="ed-screen">
            <div class="ed-screen__chrome">
              <span class="ed-screen__dots" aria-hidden="true"><i></i><i></i><i></i></span>
              <span class="ed-screen__url">${escapeHtml(url)}</span>
              <span class="ed-screen__chrome-tag">${project.collection === 'lab' ? 'Lab build' : 'Live build'}</span>
            </div>
            <div class="ed-screen__view">
              <img class="ed-screen__poster" src="${escapeHtml(project.poster)}" alt="${escapeHtml(project.title)} project preview" loading="${index === 0 ? 'eager' : 'lazy'}" decoding="async" draggable="false" />
              ${
                project.video
                  ? `<video class="ed-screen__video" data-src="${escapeHtml(project.video)}" poster="${escapeHtml(project.poster)}" muted loop playsinline preload="none" aria-label="${escapeHtml(project.title)} explainer film"></video>`
                  : ''
              }
              <span class="ed-screen__shine" aria-hidden="true"></span>
              ${
                project.video
                  ? `<button class="ed-screen__motion" type="button" data-motion-toggle aria-label="Play ${escapeHtml(project.title)} demo film" title="Play demo film">
                      <svg class="ed-screen__icon ed-screen__icon--play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5 18.5 12 8 18.5V5.5Z" /></svg>
                      <svg class="ed-screen__icon ed-screen__icon--pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12" /></svg>
                    </button>`
                  : '<span class="ed-screen__still">Still</span>'
              }
            </div>
          </figure>
          <p class="ed-panel__caption">
            <span>${escapeHtml(project.title)} · ${escapeHtml(year)}</span>
            <span>${project.video ? 'Explainer film · muted' : 'Static preview'}</span>
          </p>
        </div>
        <span class="ed-panel__ghost" aria-hidden="true">${escapeHtml(project.number)}</span>
      </div>
    </div>
  </article>`;
}

function renderStage(setKey, list) {
  const { label } = SETS[setKey];
  const orbitId = `ed-orbit-path-${setKey}`;
  return `
  <div class="ed-stage" data-stage="${setKey}" role="region" aria-label="${label} chapters">
    <canvas class="ed-stars ed-stage__stars" aria-hidden="true"></canvas>
    <div class="ed-env" aria-hidden="true"></div>
    <div class="ed-env" aria-hidden="true"></div>
    <div class="ed-stage__grid" aria-hidden="true"></div>
    <div class="ed-grain" aria-hidden="true"></div>
    <div class="ed-panels">
      ${list.map((project, index) => renderPanel(project, index, setKey)).join('')}
    </div>
    <div class="ed-stage__chrome">
      <div class="ed-stage__meta">
        <span class="ed-stage__set"><i class="ed-stage__dot" aria-hidden="true"></i>${label}</span>
        <span class="ed-stage__chapter"><b data-stage-cur>01</b> / ${pad2(list.length)}</span>
      </div>
      <div class="ed-stage__bar">
        <div class="ed-stage__nav">
          <button class="ed-stage__step" type="button" data-stage-prev aria-label="Previous chapter">${ICON.arrowLeft}</button>
          <button class="ed-stage__step" type="button" data-stage-next aria-label="Next chapter">${ICON.arrowRight}</button>
          <span class="ed-stage__hint">Scroll to continue</span>
        </div>
        <div class="ed-stage__progress" role="group" aria-label="${label} chapter progress">
          ${list
            .map(
              (project, index) =>
                `<button class="ed-tick" type="button" data-tick="${index}" aria-label="Go to chapter ${escapeHtml(project.number)}: ${escapeHtml(project.title)}"><i></i></button>`,
            )
            .join('')}
        </div>
        <button class="ed-orbit" type="button" data-open-index aria-haspopup="dialog" aria-label="Open the edition index">
          <svg class="ed-orbit__ring" viewBox="0 0 100 100" aria-hidden="true">
            <defs><path id="${orbitId}" d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0" /></defs>
            <text><textPath href="#${orbitId}" startOffset="0">THE PROJECT EDITION · VOL 01 · INDEX · </textPath></text>
          </svg>
          <span class="ed-orbit__core" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg>
          </span>
        </button>
      </div>
    </div>
  </div>`;
}

function createStage(setKey) {
  const { list } = SETS[setKey];
  const wrap = document.querySelector(`[data-ed-stage="${setKey}"]`);
  if (!wrap) return null;

  const n = list.length;
  wrap.style.setProperty('--n', n);
  wrap.innerHTML = renderStage(setKey, list);

  const stage = wrap.querySelector('.ed-stage');
  const panels = [...stage.querySelectorAll('.ed-panel')];
  const envs = [...stage.querySelectorAll('.ed-env')];
  const curEl = stage.querySelector('[data-stage-cur]');
  const ticks = [...stage.querySelectorAll('[data-tick]')];
  const tickFills = ticks.map((tick) => tick.firstElementChild);
  const videos = panels.map((panel) => panel.querySelector('.ed-screen__video'));

  const state = {
    wrap,
    stage,
    setKey,
    list,
    n,
    active: -1,
    engaged: false,
    motionOn: !reducedMotion && !saveData,
    envFront: 0,
    envTimer: 0,
  };

  const stars = createStarfield(stage.querySelector('.ed-stage__stars'), { density: 76 });
  starfields.push(stars);

  panels.forEach((panel, index) => {
    const ghost = panel.querySelector('.ed-panel__ghost');
    const parallax = panel.querySelector('.ed-parallax');
    panel._parallax = parallax;
    panel._ghost = ghost;
    panel._setParY = gsap.quickSetter(parallax, 'y', 'px');
    panel._setGhostX = gsap.quickSetter(ghost, 'x', 'px');
    panel._copy = {
      meta: panel.querySelector('.ed-panel__meta'),
      words: [...panel.querySelectorAll('.ed-word__i')],
      blurb: panel.querySelector('.ed-panel__blurb'),
      tags: panel.querySelector('.ed-panel__tags'),
      tagItems: [...panel.querySelectorAll('.ed-panel__tags li')],
      actions: [...panel.querySelectorAll('.ed-panel__actions > *')],
      media: panel.querySelector('.ed-panel__media'),
    };
    panel._allTargets = [
      panel,
      panel._copy.meta,
      panel._copy.blurb,
      panel._copy.tags,
      ...panel._copy.tagItems,
      ...panel._copy.actions,
      ...panel._copy.words,
      panel._copy.media,
    ].filter(Boolean);

    const video = videos[index];
    if (video) {
      video.addEventListener('loadeddata', () => panel.classList.add('has-video'), { once: true });
      video.addEventListener('playing', () => {
        panel.classList.add('is-playing');
        updateMotionButtons();
      });
      video.addEventListener('pause', () => {
        panel.classList.remove('is-playing');
        updateMotionButtons();
      });
    }
  });

  function updateMotionButtons() {
    panels.forEach((panel, index) => {
      const button = panel.querySelector('[data-motion-toggle]');
      const video = videos[index];
      if (!button || !video) return;
      const playing = !video.paused && !video.ended;
      const copy = `${playing ? 'Pause' : 'Play'} ${list[index].title} demo film`;
      button.setAttribute('aria-label', copy);
      button.title = `${playing ? 'Pause' : 'Play'} demo film`;
    });
  }

  function loadVideo(video, index) {
    if (!video || video.dataset.loaded === '1') return;
    const src = video.dataset.src;
    if (!src) return;
    video.dataset.loaded = '1';
    video.addEventListener('loadeddata', () => syncVideo(), { once: true });
    video.src = src;
    video.load();
  }

  function syncVideo() {
    const shouldRun = state.engaged && state.motionOn && !overlayOpen && !document.hidden;
    videos.forEach((video, index) => {
      if (!video) return;
      if (index === state.active && shouldRun) {
        loadVideo(video, index);
        if (video.readyState >= 2 && video.paused) {
          const attempt = video.play();
          if (attempt && attempt.catch) attempt.catch(() => {});
        }
      } else if (!video.paused) {
        video.pause();
      }
    });
    updateMotionButtons();
  }

  function setEnv(project, instant = false) {
    const nextIndex = state.envFront === 0 ? 1 : 0;
    const next = envs[nextIndex];
    const previous = envs[state.envFront];
    next.style.setProperty('--env-color', project.color);
    window.clearTimeout(state.envTimer);

    if (instant || reducedMotion) {
      next.style.transition = 'none';
      next.classList.add('is-on');
      next.style.zIndex = '1';
      previous.classList.remove('is-on');
      previous.style.zIndex = '0';
      window.requestAnimationFrame(() => {
        next.style.transition = '';
      });
    } else {
      next.style.zIndex = '1';
      next.classList.add('is-on');
      previous.style.zIndex = '0';
      state.envTimer = window.setTimeout(() => previous.classList.remove('is-on'), 780);
    }
    state.envFront = nextIndex;
  }

  function killPanel(panel) {
    gsap.killTweensOf(panel._allTargets);
    if (panel._tl) {
      panel._tl.kill();
      panel._tl = null;
    }
    gsap.killTweensOf(panel);
  }

  function hideInstant(panel) {
    killPanel(panel);
    gsap.set(panel, { autoAlpha: 0 });
    panel.classList.remove('is-active');
    panel.inert = true;
    panel.setAttribute('aria-hidden', 'true');
  }

  function animateOut(panel, direction) {
    killPanel(panel);
    panel.classList.remove('is-active');
    panel.inert = true;
    panel.setAttribute('aria-hidden', 'true');
    if (reducedMotion) {
      gsap.set(panel, { autoAlpha: 0 });
      return;
    }
    const copy = panel._copy;
    gsap.to([copy.meta, ...copy.words, copy.blurb, copy.tags, ...copy.actions].filter(Boolean), {
      y: -10 * direction,
      autoAlpha: 0,
      duration: 0.2,
      stagger: 0.005,
      ease: 'power2.in',
      overwrite: true,
    });
    gsap.to(copy.media, {
      y: -18 * direction,
      autoAlpha: 0,
      scale: 0.98,
      duration: 0.22,
      ease: 'power2.in',
      overwrite: true,
    });
    gsap.to(panel, { autoAlpha: 0, duration: 0.05, delay: 0.21, ease: 'none', overwrite: true });
  }

  function animateIn(panel, direction) {
    const copy = panel._copy;
    panel.classList.add('is-active');
    panel.inert = false;
    panel.removeAttribute('aria-hidden');

    if (reducedMotion) {
      killPanel(panel);
      gsap.set(panel, { autoAlpha: 1 });
      gsap.set(
        [copy.meta, ...copy.words, copy.blurb, copy.tags, ...copy.tagItems, ...copy.actions, copy.media].filter(Boolean),
        { clearProps: 'opacity,visibility,transform' },
      );
      return;
    }

    killPanel(panel);
    gsap.set(panel, { autoAlpha: 1 });
    const from = direction >= 0 ? 1 : -1;
    gsap.set(copy.meta, { y: 14 * from, autoAlpha: 0 });
    gsap.set(copy.words, { yPercent: 116 * from });
    gsap.set(copy.blurb, { y: 24 * from, autoAlpha: 0 });
    gsap.set(copy.tags, { y: 14 * from, autoAlpha: 0 });
    gsap.set(copy.actions, { y: 16 * from, autoAlpha: 0 });
    gsap.set(copy.media, { y: 46 * from, autoAlpha: 0, scale: 0.94, rotateY: -5 * from });

    const tl = gsap.timeline({
      defaults: { ease: 'power3.out' },
      onComplete: () => {
        panel._tl = null;
      },
    });
    tl.to(copy.media, { y: 0, autoAlpha: 1, scale: 1, rotateY: 0, duration: 0.88 }, 0.08)
      .to(copy.meta, { y: 0, autoAlpha: 1, duration: 0.55 }, 0.15)
      .to(copy.words, { yPercent: 0, duration: 0.92, stagger: 0.055, ease: 'power4.out' }, 0.18)
      .to(copy.blurb, { y: 0, autoAlpha: 1, duration: 0.68 }, 0.31)
      .to(copy.tags, { y: 0, autoAlpha: 1, duration: 0.52 }, 0.39)
      .to(copy.actions, { y: 0, autoAlpha: 1, duration: 0.58, stagger: 0.05 }, 0.45);
    panel._tl = tl;
  }

  function show(index, { dir = 1, instant = false, quick = false } = {}) {
    if (index === state.active) return;
    const previousIndex = state.active;
    state.active = index;
    const panel = panels[index];

    panels.forEach((other, i) => {
      if (i !== index && i !== previousIndex) hideInstant(other);
    });

    if (previousIndex >= 0) {
      const previous = panels[previousIndex];
      if (instant || quick) hideInstant(previous);
      else animateOut(previous, dir);
    }

    if (instant) {
      killPanel(panel);
      panel.classList.add('is-active');
      panel.inert = false;
      panel.removeAttribute('aria-hidden');
      gsap.set(panel, { autoAlpha: 1 });
      const copy = panel._copy;
      gsap.set(
        [copy.meta, ...copy.words, copy.blurb, copy.tags, ...copy.tagItems, ...copy.actions, copy.media].filter(Boolean),
        { clearProps: 'opacity,visibility,transform' },
      );
    } else {
      animateIn(panel, dir);
    }

    setEnv(list[index], instant);
    curEl.textContent = pad2(index + 1);
    ticks.forEach((tick, i) => {
      tick.classList.toggle('is-current', i === index);
      if (i === index) tick.setAttribute('aria-current', 'true');
      else tick.removeAttribute('aria-current');
    });

    videos.forEach((video, i) => {
      if (!video) return;
      if (i !== index && !video.paused) video.pause();
    });
    const activeVideo = videos[index];
    if (activeVideo && activeVideo.dataset.loaded === '1') {
      try {
        activeVideo.currentTime = 0;
      } catch {
        /* noop */
      }
    }

    currentProjectId = list[index].id;
    syncVideo();
  }

  function jumpToIndex(index) {
    const top = Math.round(
      wrap.getBoundingClientRect().top + window.scrollY + (index + 0.5) * stage.offsetHeight,
    );
    if (reducedMotion) instantScrollTo(top);
    else window.scrollTo({ top, behavior: 'smooth' });
  }

  function toggleMotion() {
    const video = videos[state.active];
    if (!video) return;
    if (video.paused) {
      state.motionOn = true;
      loadVideo(video, state.active);
      syncVideo();
    } else {
      state.motionOn = false;
      video.pause();
    }
  }

  stage.addEventListener('click', (event) => {
    const tick = event.target.closest('[data-tick]');
    if (tick) {
      jumpToIndex(Number(tick.dataset.tick));
      return;
    }
    if (event.target.closest('[data-stage-prev]')) {
      jumpToIndex(mod(state.active - 1, n));
      return;
    }
    if (event.target.closest('[data-stage-next]')) {
      jumpToIndex(mod(state.active + 1, n));
      return;
    }
    if (event.target.closest('[data-motion-toggle]')) toggleMotion();
  });

  /* Pointer tilt on the active screen */
  stage.addEventListener('pointermove', (event) => {
    if (reducedMotion || event.pointerType === 'touch') return;
    const panel = panels[state.active];
    if (!panel) return;
    const screen = panel.querySelector('.ed-screen');
    const rect = stage.getBoundingClientRect();
    const nx = clamp((event.clientX - rect.left) / rect.width - 0.5, -0.5, 0.5);
    const ny = clamp((event.clientY - rect.top) / rect.height - 0.5, -0.5, 0.5);
    gsap.to(screen, {
      rotateY: nx * 8,
      rotateX: -ny * 6,
      duration: 0.8,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  });

  stage.addEventListener('pointerleave', () => {
    const panel = panels[state.active];
    if (!panel) return;
    const screen = panel.querySelector('.ed-screen');
    gsap.to(screen, {
      rotateX: 0,
      rotateY: 0,
      duration: 1,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  });

  function update() {
    const stageHeight = stage.offsetHeight;
    const totalTravel = wrap.offsetHeight - stageHeight;
    if (totalTravel <= 0) return;
    const rect = wrap.getBoundingClientRect();
    const progress = clamp(-rect.top / totalTravel, 0, 1);
    const raw = progress * n;
    let index = Math.floor(raw);
    if (index >= n) index = n - 1;
    if (index < 0) index = 0;

    if (index !== state.active) {
      if (state.active >= 0) {
        const dir = index > state.active ? 1 : -1;
        const quick = Math.abs(index - state.active) > 1;
        show(index, { dir, quick });
      } else {
        show(index, { instant: true });
      }
    }

    const fraction = clamp(raw - index, 0, 1);
    const activePanel = panels[index];
    if (activePanel) {
      if (reducedMotion) {
        activePanel._setParY(0);
        activePanel._setGhostX(0);
      } else {
        activePanel._setParY((0.5 - fraction) * 42);
        activePanel._setGhostX((fraction - 0.5) * -72);
      }
    }

    tickFills.forEach((fill, i) => {
      if (!fill) return;
      const value = i < index ? 1 : i === index ? fraction : 0;
      fill.style.transform = `scaleX(${value.toFixed(4)})`;
    });

    const engaged = rect.top <= 4 && rect.bottom >= stageHeight - 4;
    if (engaged) currentProjectId = list[index].id;
    if (engaged !== state.engaged) {
      state.engaged = engaged;
      syncVideo();
    }
  }

  const api = {
    wrap,
    stage,
    panels,
    state,
    update,
    jumpToIndex,
    syncVideo,
    show,
  };
  stages.push(api);
  return api;
}

function initStages() {
  ['work', 'lab'].forEach((key) => {
    const api = createStage(key);
    if (!api) return;
    SETS[key].list.forEach((project, index) => {
      projectLocation.set(project.id, { stage: api, index });
    });
    api.show(0, { instant: true });
    api.update();
  });
}

function jumpToProject(id, { instant = false, focus = false } = {}) {
  const location = projectLocation.get(id);
  if (!location) return false;
  const { stage, index } = location;
  const top = Math.round(
    stage.wrap.getBoundingClientRect().top + window.scrollY + (index + 0.5) * stage.stage.offsetHeight,
  );
  if (instant || reducedMotion) instantScrollTo(top);
  else window.scrollTo({ top, behavior: 'smooth' });

  if (focus) {
    const heading = stage.panels[index]?.querySelector('.ed-panel__title');
    let attempts = 0;
    const focusWhenActive = () => {
      if (stage.state.active === index || attempts > 40) {
        heading?.focus({ preventScroll: true });
        return;
      }
      attempts += 1;
      window.setTimeout(focusWhenActive, 50);
    };
    window.setTimeout(focusWhenActive, instant || reducedMotion ? 0 : 300);
  }
  return true;
}

/* ------------------------------------------------------------------ */
/* Archive rows + filters + floating hover preview                     */
/* ------------------------------------------------------------------ */

function renderRow(project) {
  const primary = primaryLink(project);
  const secondary = secondaryLinks(project);
  const year = projectYear(project);
  const tags = projectTags(project);
  return `
  <article class="ed-row" data-collection="${project.collection}" data-project="${escapeHtml(project.id)}" style="--row-color:${project.color}">
    <button class="ed-row__go" type="button" data-jump="${escapeHtml(project.id)}" aria-label="Open chapter: ${escapeHtml(project.title)}">
      <span class="ed-row__no">${escapeHtml(project.number)}</span>
      <span class="ed-row__thumb" aria-hidden="true">
        <img src="${escapeHtml(project.poster)}" alt="" loading="lazy" decoding="async" draggable="false" />
      </span>
      <span class="ed-row__main">
        <span class="ed-row__title">${escapeHtml(project.title)}</span>
        <span class="ed-row__meta">${escapeHtml(tags.join(' · '))}</span>
      </span>
      <span class="ed-row__kind">${project.collection === 'lab' ? 'The lab' : 'Selected work'}</span>
      <span class="ed-row__year">${escapeHtml(year)}</span>
      <span class="ed-row__arrow" aria-hidden="true">→</span>
    </button>
    <div class="ed-row__links">
      ${secondary
        .map(
          (link) => `
        <a class="ed-row__link ed-row__link--sub" href="${escapeHtml(link.href)}" ${EXTERNAL}>
          ${escapeHtml(link.label)} <span aria-hidden="true">↗</span>
        </a>`,
        )
        .join('')}
      <a class="ed-row__link" href="${escapeHtml(primary.href)}" ${EXTERNAL}>
        ${escapeHtml(shortPrimaryLabel(primary.label))} <span aria-hidden="true">↗</span>
      </a>
    </div>
  </article>`;
}

function initArchive() {
  const list = document.getElementById('ed-archive-list');
  if (!list) return;

  list.innerHTML = projects.map(renderRow).join('');
  const rows = [...list.children];
  const filterButtons = [...document.querySelectorAll('[data-filter]')];
  const countEl = document.querySelector('[data-archive-count]');

  let filter = 'all';
  let filterToken = 0;
  let hidePreview = () => {};

  function applyFilter(next) {
    filter = next;
    hidePreview();
    filterButtons.forEach((button) =>
      button.setAttribute('aria-pressed', String(button.dataset.filter === next)),
    );
    const token = (filterToken += 1);
    const matches = rows.filter((row) => next === 'all' || row.dataset.collection === next);
    const matchesSet = new Set(matches);
    gsap.killTweensOf(rows);

    if (reducedMotion) {
      rows.forEach((row) => {
        row.hidden = !matchesSet.has(row);
        gsap.set(row, { clearProps: 'opacity,visibility,transform' });
      });
      if (countEl) countEl.textContent = pad2(matches.length);
      return;
    }

    gsap.to(rows.filter((row) => !row.hidden), {
      autoAlpha: 0,
      y: 10,
      duration: 0.16,
      ease: 'power2.in',
      stagger: 0.008,
      onComplete: () => {
        if (token !== filterToken) return;
        rows.forEach((row) => {
          row.hidden = !matchesSet.has(row);
        });
        gsap.set(matches, { y: 18 });
        gsap.to(matches, {
          autoAlpha: 1,
          y: 0,
          duration: 0.5,
          stagger: 0.035,
          ease: 'power3.out',
          clearProps: 'transform',
          onComplete: () => gsap.set(rows, { clearProps: 'opacity,visibility' }),
        });
        if (countEl) countEl.textContent = pad2(matches.length);
      },
    });
  }

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      if (button.dataset.filter === filter) return;
      applyFilter(button.dataset.filter);
    });
  });

  /* Clicking anywhere on a row (except external links) opens its chapter. */
  list.addEventListener('click', (event) => {
    if (event.target.closest('a')) return;
    const row = event.target.closest('.ed-row');
    if (!row) return;
    jumpToProject(row.dataset.project);
  });

  /* Pointer-following preview card */
  const hoverable = window.matchMedia('(hover: hover) and (pointer: fine)');
  if (!hoverable.matches) return;

  const card = document.createElement('div');
  card.className = 'ed-hovercard';
  card.setAttribute('aria-hidden', 'true');
  card.innerHTML = `
    <div class="ed-hovercard__media">
      <img alt="" decoding="async" />
      <video muted loop playsinline preload="none"></video>
      <span class="ed-hovercard__badge"></span>
    </div>
    <div class="ed-hovercard__foot">
      <span class="ed-hovercard__no"></span>
      <span class="ed-hovercard__name"></span>
      <span class="ed-hovercard__action">Open chapter ↗</span>
    </div>`;
  document.body.appendChild(card);

  const img = card.querySelector('img');
  const video = card.querySelector('video');
  const badge = card.querySelector('.ed-hovercard__badge');
  const noEl = card.querySelector('.ed-hovercard__no');
  const nameEl = card.querySelector('.ed-hovercard__name');

  let currentRow = null;
  let cardVisible = false;
  gsap.set(card, { autoAlpha: 0, scale: 0.96 });

  const xTo = gsap.quickTo(card, 'x', { duration: 0.45, ease: 'power3' });
  const yTo = gsap.quickTo(card, 'y', { duration: 0.45, ease: 'power3' });

  video.addEventListener('playing', () => video.classList.add('is-on'));
  video.addEventListener('pause', () => video.classList.remove('is-on'));

  function place(clientX, clientY) {
    const w = card.offsetWidth || 320;
    const h = card.offsetHeight || 240;
    let x = clientX + 26;
    if (x + w > window.innerWidth - 14) x = clientX - w - 26;
    x = clamp(x, 12, Math.max(12, window.innerWidth - w - 12));
    const y = clamp(clientY - h * 0.55 - 14, 12, Math.max(12, window.innerHeight - h - 12));
    xTo(x);
    yTo(y);
  }

  function showFor(row, project, clientX, clientY) {
    currentRow = row;
    card.style.setProperty('--card-color', project.color);
    img.src = project.poster;
    noEl.textContent = `N° ${project.number}`;
    nameEl.textContent = project.title;
    badge.textContent = collectionLabel[project.collection];

    if (!cardVisible) {
      cardVisible = true;
      card.classList.add('is-visible');
      gsap.set(card, { x: clientX + 26, y: clientY - 150 });
      gsap.to(card, { autoAlpha: 1, scale: 1, duration: 0.32, ease: 'power3.out', overwrite: 'auto' });
    }
    place(clientX, clientY);

    if (project.video && !reducedMotion && !saveData) {
      if (video.dataset.src !== project.video) {
        video.dataset.src = project.video;
        video.src = project.video;
      }
      video.currentTime = 0;
      const attempt = video.play();
      if (attempt && attempt.catch) attempt.catch(() => {});
    } else {
      video.pause();
    }
  }

  function hideCard() {
    if (!cardVisible) return;
    currentRow = null;
    cardVisible = false;
    card.classList.remove('is-visible');
    video.pause();
    gsap.to(card, { autoAlpha: 0, scale: 0.96, duration: 0.25, ease: 'power2.in', overwrite: 'auto' });
  }
  hidePreview = hideCard;

  rows.forEach((row) => {
    const project = projectById.get(row.dataset.project);
    if (!project) return;
    row.addEventListener('pointermove', (event) => {
      if (reducedMotion || event.pointerType === 'touch') return;
      if (!cardVisible || currentRow !== row) showFor(row, project, event.clientX, event.clientY);
      else place(event.clientX, event.clientY);
    });
    row.addEventListener('pointerleave', () => {
      if (currentRow === row) hideCard();
    });
  });

  window.addEventListener('scroll', hideCard, { passive: true });
  motionListeners.push((reduced) => {
    if (reduced) hideCard();
  });
}

/* ------------------------------------------------------------------ */
/* Edition index overlay                                               */
/* ------------------------------------------------------------------ */

function initOverlay() {
  const overlay = document.getElementById('ed-overlay');
  if (!overlay) return;

  const dialog = overlay.querySelector('.ed-overlay__dialog');
  const backdrop = overlay.querySelector('.ed-overlay__backdrop');
  const listRoot = overlay.querySelector('[data-overlay-list]');
  const preview = overlay.querySelector('[data-overlay-preview]');
  const pvImg = preview.querySelector('[data-preview-img]');
  const pvVideo = preview.querySelector('[data-preview-video]');
  const pvNo = preview.querySelector('[data-preview-no]');
  const pvKind = preview.querySelector('[data-preview-kind]');
  const pvTitle = preview.querySelector('[data-preview-title]');
  const pvBlurb = preview.querySelector('[data-preview-blurb]');
  const pvTags = preview.querySelector('[data-preview-tags]');

  listRoot.innerHTML = ['work', 'lab']
    .map((key) => {
      const { list, label } = SETS[key];
      return `
      <div class="ed-overlay__group">
        <p class="ed-overlay__group-title"><span>${label}</span><span>${pad2(list.length)}</span></p>
        <ul>
          ${list
            .map(
              (project) => `
            <li>
              <button class="ed-overlay__row" type="button" data-overlay-project="${escapeHtml(project.id)}" style="--ov-color:${project.color}">
                <span class="ed-overlay__num">${escapeHtml(project.number)}</span>
                <span class="ed-overlay__row-name">${escapeHtml(project.title)}</span>
                <span class="ed-overlay__row-meta">${escapeHtml(projectTags(project).join(' · '))} · ${escapeHtml(projectYear(project))}</span>
                <span class="ed-overlay__arrow" aria-hidden="true">↗</span>
              </button>
            </li>`,
            )
            .join('')}
        </ul>
      </div>`;
    })
    .join('');

  const rows = [...listRoot.querySelectorAll('[data-overlay-project]')];
  const background = [
    document.querySelector('.page-header'),
    document.getElementById('main'),
    document.querySelector('.page-footer'),
  ].filter(Boolean);
  let isOpen = false;
  let lastFocus = null;

  function setBackgroundInert(value) {
    background.forEach((element) => {
      element.inert = value;
    });
  }

  pvVideo.addEventListener('playing', () => pvVideo.classList.add('is-on'));
  pvVideo.addEventListener('pause', () => pvVideo.classList.remove('is-on'));

  function setPreview(project, playVideo = true) {
    if (!project) return;
    preview.style.setProperty('--pv-color', project.color);
    pvVideo.classList.remove('is-on');
    pvVideo.pause();
    pvImg.src = project.poster;
    pvImg.alt = '';
    pvNo.textContent = `N° ${project.number}`;
    pvKind.textContent = `${collectionLabel[project.collection]} · ${projectYear(project)}`;
    pvTitle.textContent = project.title;
    pvBlurb.textContent = project.blurb;
    pvTags.innerHTML = projectTags(project)
      .map((tag) => `<span>${escapeHtml(tag)}</span>`)
      .join('');

    if (playVideo && project.video && !reducedMotion && !saveData) {
      if (pvVideo.dataset.src !== project.video) {
        pvVideo.dataset.src = project.video;
        pvVideo.src = project.video;
      }
      pvVideo.currentTime = 0;
      const attempt = pvVideo.play();
      if (attempt && attempt.catch) attempt.catch(() => {});
    }
  }

  function updateCurrentMarks() {
    rows.forEach((row) => {
      const isCurrent = row.dataset.overlayProject === currentProjectId;
      row.classList.toggle('is-current', isCurrent);
      if (isCurrent) row.setAttribute('aria-current', 'true');
      else row.removeAttribute('aria-current');
    });
  }

  function openOverlay(trigger) {
    if (isOpen) return;
    isOpen = true;
    overlayOpen = true;
    lastFocus = trigger || document.activeElement;
    updateCurrentMarks();
    setPreview(projectById.get(currentProjectId) || projects[0], false);

    overlay.hidden = false;
    setBackgroundInert(true);
    document.documentElement.classList.add('ed-modal-open');
    stages.forEach((api) => api.syncVideo());

    if (reducedMotion) {
      gsap.set(backdrop, { opacity: 1 });
      gsap.set(dialog, { clearProps: 'all' });
      gsap.set(rows, { clearProps: 'all' });
    } else {
      gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power2.out' });
      gsap.fromTo(
        dialog,
        { y: 28, scale: 0.985, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.55, ease: 'power3.out' },
      );
      gsap.fromTo(
        rows,
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45, stagger: 0.024, delay: 0.07, ease: 'power3.out' },
      );
    }

    const current = overlay.querySelector('.ed-overlay__row.is-current') || rows[0];
    if (current) {
      current.focus({ preventScroll: true });
      current.scrollIntoView({ block: 'nearest' });
      const project = projectById.get(current.dataset.overlayProject);
      if (project) setPreview(project, true);
    }
  }

  function closeOverlay({ jumpTo = null } = {}) {
    if (!isOpen) return;
    isOpen = false;
    overlayOpen = false;
    pvVideo.pause();
    pvVideo.classList.remove('is-on');

    const finish = () => {
      overlay.hidden = true;
      setBackgroundInert(false);
      document.documentElement.classList.remove('ed-modal-open');
      gsap.set([backdrop, dialog], { clearProps: 'all' });
      gsap.set(rows, { clearProps: 'all' });
      if (jumpTo) jumpToProject(jumpTo, { focus: true });
      else lastFocus?.focus?.({ preventScroll: true });
      stages.forEach((api) => api.syncVideo());
    };

    if (reducedMotion) {
      finish();
      return;
    }
    gsap.to(dialog, { y: 18, scale: 0.985, opacity: 0, duration: 0.24, ease: 'power2.in' });
    gsap.to(backdrop, {
      opacity: 0,
      duration: 0.24,
      ease: 'power2.in',
      onComplete: finish,
    });
  }

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-open-index]');
    if (trigger) {
      event.preventDefault();
      openOverlay(trigger);
      return;
    }
    if (!isOpen) return;
    const closer = event.target.closest('[data-overlay-close]');
    if (closer) {
      event.preventDefault();
      closeOverlay();
    }
  });

  listRoot.addEventListener('click', (event) => {
    const row = event.target.closest('[data-overlay-project]');
    if (!row) return;
    closeOverlay({ jumpTo: row.dataset.overlayProject });
  });

  listRoot.addEventListener('pointerover', (event) => {
    const row = event.target.closest('[data-overlay-project]');
    if (!row) return;
    const project = projectById.get(row.dataset.overlayProject);
    if (project) setPreview(project, true);
  });

  listRoot.addEventListener('focusin', (event) => {
    const row = event.target.closest('[data-overlay-project]');
    if (!row) return;
    const project = projectById.get(row.dataset.overlayProject);
    if (project) setPreview(project, true);
  });

  overlay.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeOverlay();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = [...dialog.querySelectorAll('button:not([disabled]), a[href]')].filter(
      (el) => el.offsetParent !== null,
    );
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  motionListeners.push((reduced) => {
    if (reduced && isOpen) {
      pvVideo.pause();
      pvVideo.classList.remove('is-on');
    }
  });
}

/* ------------------------------------------------------------------ */
/* Ticker, header, magnetic controls, reveals                          */
/* ------------------------------------------------------------------ */

function initTicker() {
  const ticker = document.querySelector('.ed-ticker');
  const track = document.querySelector('[data-ticker]');
  if (!ticker || !track) return;

  const template = track.firstElementChild;
  let tween = null;
  let resizeTimer = 0;

  function build() {
    const progress = tween ? tween.progress() : 0;
    tween?.kill();
    while (track.children.length > 1) track.lastElementChild.remove();

    const groupWidth = Math.max(1, track.firstElementChild.getBoundingClientRect().width);
    const copies = Math.max(1, Math.ceil(window.innerWidth / groupWidth) + 1);
    while (track.children.length < copies * 2) track.appendChild(template.cloneNode(true));

    const duration = (copies * groupWidth) / 32;
    tween = gsap.to(track, { xPercent: -50, duration, ease: 'none', repeat: -1 });
    tween.progress(progress);
    if (reducedMotion) tween.timeScale(0);
  }

  build();
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(build, 180);
  });

  let lastY = window.scrollY;
  let boost = 1;
  gsap.ticker.add(() => {
    if (!tween) return;
    if (reducedMotion) {
      tween.timeScale(0);
      return;
    }
    const y = window.scrollY;
    const velocity = Math.abs(y - lastY);
    lastY = y;
    const target = 1 + Math.min(velocity * 0.09, 3.5);
    boost += (target - boost) * 0.1;
    tween.timeScale(boost);
  });
}

function initHeader() {
  const header = document.querySelector('.page-header');
  if (!header) return;
  const wraps = [...document.querySelectorAll('.ed-stage-wrap')];
  let last = '';

  headerController.update = () => {
    const probe = Math.max(40, header.offsetHeight || 64);
    const overDark = wraps.some((wrap) => {
      const rect = wrap.getBoundingClientRect();
      return rect.top <= probe && rect.bottom >= probe;
    });
    const scrolled = window.scrollY > 16;
    const key = `${overDark ? 'dark' : 'light'}-${scrolled ? 'scrolled' : 'top'}`;
    if (key === last) return;
    last = key;
    header.classList.toggle('is-over-dark', overDark);
    header.classList.toggle('is-scrolled', scrolled);
  };
  headerController.update();
}

function initMagnetic() {
  const elements = [...document.querySelectorAll('[data-magnetic]')];
  elements.forEach((el) => {
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });

    el.addEventListener('pointerenter', () => {
      if (reducedMotion || el.dataset.magneticActive === '1') return;
      el.dataset.magneticActive = '1';
    });
    el.addEventListener('pointermove', (event) => {
      if (reducedMotion || event.pointerType === 'touch') return;
      const rect = el.getBoundingClientRect();
      const x = event.clientX - (rect.left + rect.width / 2);
      const y = event.clientY - (rect.top + rect.height / 2);
      xTo(clamp(x * 0.24, -10, 10));
      yTo(clamp(y * 0.3, -8, 8));
    });
    const reset = () => {
      xTo(0);
      yTo(0);
    };
    el.addEventListener('pointerleave', reset);
    el.addEventListener('blur', reset);
  });
}

function initReveals() {
  const elements = [...document.querySelectorAll('[data-reveal]')];
  if (!elements.length) return;
  if (reducedMotion || !('IntersectionObserver' in window)) {
    elements.forEach((el) => el.classList.add('is-inview'));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-inview');
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.16, rootMargin: '0px 0px -8% 0px' },
  );
  elements.forEach((el) => observer.observe(el));
}

function animateCoverIn() {
  const cover = document.querySelector('.ed-cover');
  if (!cover || reducedMotion) return;

  const items = {
    kicker: cover.querySelector('.kicker'),
    lines: [...cover.querySelectorAll('.ed-line__i')],
    lede: cover.querySelector('.ed-cover__lede'),
    stats: [...cover.querySelectorAll('.ed-cover__stats > div')],
    actions: [...cover.querySelectorAll('.ed-cover__actions > *')],
    hint: cover.querySelector('.ed-cover__hint'),
    deck: cover.querySelector('.ed-deck'),
    deckChrome: [
      cover.querySelector('.ed-deck__foot'),
      cover.querySelector('.ed-deck__ticks--rail'),
      cover.querySelector('.ed-deck__orbit'),
    ].filter(Boolean),
  };

  gsap.set([items.kicker, items.lede, items.hint], { y: 16, autoAlpha: 0 });
  gsap.set(items.lines, { yPercent: 112 });
  gsap.set(items.stats, { y: 14, autoAlpha: 0 });
  gsap.set(items.actions, { y: 14, autoAlpha: 0 });
  gsap.set(items.deck, { y: 34, autoAlpha: 0, scale: 0.975 });
  gsap.set(items.deckChrome, { autoAlpha: 0 });

  const tl = gsap.timeline({ defaults: { ease: 'power3.out' }, delay: 0.06 });
  tl.to(items.deck, { y: 0, autoAlpha: 1, scale: 1, duration: 1.15, ease: 'power3.out' }, 0)
    .to(items.deckChrome, { autoAlpha: 1, duration: 0.7, stagger: 0.08 }, 0.45)
    .to(items.kicker, { y: 0, autoAlpha: 1, duration: 0.6 }, 0.12)
    .to(items.lines, { yPercent: 0, duration: 1.05, stagger: 0.1, ease: 'power4.out' }, 0.18)
    .to(items.lede, { y: 0, autoAlpha: 1, duration: 0.7 }, 0.46)
    .to(items.stats, { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.06 }, 0.56)
    .to(items.actions, { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.06 }, 0.66)
    .to(items.hint, { y: 0, autoAlpha: 1, duration: 0.6 }, 0.82);
}

function handleInitialHash() {
  const raw = decodeURIComponent(window.location.hash.replace(/^#/, ''));
  if (!raw) return;
  if (projectLocation.has(raw)) {
    jumpToProject(raw, { instant: true });
    return;
  }
  const target = document.getElementById(raw);
  if (!target) return;
  const headerHeight = document.querySelector('.page-header')?.offsetHeight || 64;
  const top = Math.round(target.getBoundingClientRect().top + window.scrollY - headerHeight - 12);
  instantScrollTo(Math.max(0, top));
}

/* ------------------------------------------------------------------ */
/* Init                                                                */
/* ------------------------------------------------------------------ */

export function initProjectsPage() {
  const workCount = SETS.work.list.length;
  const labCount = SETS.lab.list.length;
  const films = projects.filter((project) => project.video).length;

  document.querySelectorAll('[data-work-count]').forEach((el) => {
    el.textContent = pad2(workCount);
  });
  document.querySelectorAll('[data-lab-count]').forEach((el) => {
    el.textContent = pad2(labCount);
  });
  document.querySelectorAll('[data-film-count]').forEach((el) => {
    el.textContent = pad2(films);
  });
  document.querySelectorAll('[data-set-count]').forEach((el) => {
    const key = el.dataset.setCount;
    if (SETS[key]) el.textContent = pad2(SETS[key].list.length);
  });
  document.querySelectorAll('[data-set-films]').forEach((el) => {
    const key = el.dataset.setFilms;
    if (SETS[key]) el.textContent = pad2(SETS[key].list.filter((p) => p.video).length);
  });

  initCoverDeck();
  initStages();
  currentProjectId = SETS.work.list[0].id;
  initArchive();
  initOverlay();
  initTicker();
  initHeader();
  initMagnetic();
  initReveals();
  animateCoverIn();

  /* Refresh scroll-driven stage state on scroll and resize. */
  let lastY = -1;
  let lastWidth = -1;
  gsap.ticker.add(() => {
    const y = window.scrollY;
    const width = window.innerWidth;
    if (y === lastY && width === lastWidth) return;
    lastY = y;
    lastWidth = width;
    stages.forEach((api) => api.update());
    headerController.update();
  });

  document.addEventListener('visibilitychange', () => {
    stages.forEach((api) => api.syncVideo());
  });

  motionListeners.push((reduced) => {
    starfields.forEach((field) => field.setReduced(reduced));
    if (reduced) {
      stages.forEach((api) => {
        api.panels.forEach((panel) => {
          panel._setParY(0);
          panel._setGhostX(0);
        });
      });
    }
  });

  window.addEventListener('resize', () => {
    stages.forEach((api) => api.update());
    headerController.update();
  });

  /* Immediate pass so deep links and restored scroll positions land correctly. */
  stages.forEach((api) => api.update());
  headerController.update();
  window.requestAnimationFrame(() => {
    handleInitialHash();
    stages.forEach((api) => api.update());
    headerController.update();
    document.documentElement.classList.remove('ed-boot');
  });
}
