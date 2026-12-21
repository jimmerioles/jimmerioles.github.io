import './style.css';
import './about.css';
import './theme.js';
import { totalProjects } from './projects.js';

for (const target of document.querySelectorAll('[data-project-count]')) {
  target.textContent = String(totalProjects);
}

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const main = document.querySelector('.about-main');
const revealItems = [...document.querySelectorAll('.about-reveal')];

if (main && revealItems.length && !reduceMotion && 'IntersectionObserver' in window) {
  main.classList.add('about-reveal-ready');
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
  for (const item of revealItems) observer.observe(item);
}

const badgeRoot = document.querySelector('[data-about-badge]');
if (badgeRoot) {
  const loadBadge = () => {
    import('./operator-badge.js')
      .then(({ mountOperatorBadge }) => mountOperatorBadge(badgeRoot))
      .catch(() => {});
  };
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(loadBadge, { timeout: 1600 });
  } else {
    window.setTimeout(loadBadge, 450);
  }
}
