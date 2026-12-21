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

function renderProjectCard(project) {
  const primary = primaryLink(project);
  const secondary = [];
  if (project.caseStudy && project.caseStudy !== primary.href) {
    secondary.push({ label: 'Case study', href: project.caseStudy });
  }
  if (project.repo && project.repo !== primary.href) {
    secondary.push({ label: 'GitHub', href: project.repo });
  }
  const year = project.tags[project.tags.length - 1];
  const tags = project.tags.slice(0, -1);

  return `
    <article class="project-card">
      <a class="project-card__media" href="${escapeHtml(primary.href)}" ${external} aria-label="${escapeHtml(primary.label)}: ${escapeHtml(project.title)}">
        <img src="${escapeHtml(project.poster)}" alt="${escapeHtml(project.title)} project preview" />
      </a>
      <div class="project-card__meta">
        <span>N° ${escapeHtml(project.number)}</span>
        <span>${escapeHtml(year)}</span>
      </div>
      <h3 class="project-card__title">
        <a href="${escapeHtml(primary.href)}" ${external}>${escapeHtml(project.title)}</a>
      </h3>
      <p class="project-card__blurb">${escapeHtml(project.blurb)}</p>
      <ul class="project-card__tags" aria-label="Project tags">
        ${tags.map((tag) => `<li class="tag">${escapeHtml(tag)}</li>`).join('')}
      </ul>
      <div class="project-card__links">
        <a class="project-card__link" href="${escapeHtml(primary.href)}" ${external}>${escapeHtml(primary.label)} <span aria-hidden="true">↗</span></a>
        ${secondary
          .map(
            (link) =>
              `<a class="project-card__sub-link" href="${escapeHtml(link.href)}" ${external}>${escapeHtml(link.label)} <span aria-hidden="true">↗</span></a>`,
          )
          .join('')}
      </div>
    </article>
  `;
}

function renderProjects(id, collection) {
  const root = document.getElementById(id);
  if (!root) return;
  const list = projects.filter((project) => project.collection === collection);
  root.innerHTML = list.map(renderProjectCard).join('');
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

if (document.body.dataset.page === 'projects') {
  renderProjects('work-grid', 'work');
  renderProjects('lab-grid', 'lab');
}
if (document.body.dataset.page === 'thoughts') renderThoughts();

const countTargets = document.querySelectorAll('[data-project-count]');
for (const target of countTargets) target.textContent = String(projects.length);

const returnLink = document.getElementById('page-return');
const pageIntro = document.querySelector('.page-intro');
const pageFooter = document.querySelector('.page-footer');

if (returnLink && pageIntro && pageFooter) {
  if ('IntersectionObserver' in window) {
    let introVisible = true;
    let footerVisible = false;
    const syncReturn = () => {
      returnLink.classList.toggle('is-visible', !introVisible && !footerVisible);
    };
    const introObserver = new IntersectionObserver(
      ([entry]) => {
        introVisible = entry.isIntersecting;
        syncReturn();
      },
      { rootMargin: '-72px 0px 0px 0px' },
    );
    const footerObserver = new IntersectionObserver(
      ([entry]) => {
        footerVisible = entry.isIntersecting;
        syncReturn();
      },
      { rootMargin: '0px 0px -12px 0px' },
    );
    introObserver.observe(pageIntro);
    footerObserver.observe(pageFooter);
    syncReturn();
  } else {
    returnLink.classList.add('is-visible');
  }
}
