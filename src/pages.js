import './style.css';
import './theme.js';
import { projects } from './projects.js';
import { notes } from './notes.js';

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
      <h2 class="project-card__title">
        <a href="${escapeHtml(primary.href)}" ${external}>${escapeHtml(project.title)}</a>
      </h2>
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

function renderNotes() {
  const root = document.getElementById('notes-list');
  if (!root) return;
  root.innerHTML = notes
    .map(
      (note) => `
      <article class="note-row">
        <p class="note-row__meta">${escapeHtml(note.category)} · ${escapeHtml(note.year)}</p>
        <div class="note-row__body">
          <h2 class="note-row__title">
            <a href="${escapeHtml(note.href)}" ${external}>${escapeHtml(note.title)}</a>
          </h2>
          <p class="note-row__summary">${escapeHtml(note.summary)}</p>
          <p class="note-row__project">${escapeHtml(note.project)}</p>
        </div>
        <a class="note-row__go" href="${escapeHtml(note.href)}" ${external}>${escapeHtml(note.linkLabel)} <span aria-hidden="true">↗</span></a>
      </article>
    `,
    )
    .join('');
}

if (document.body.dataset.page === 'work') renderProjects('work-grid', 'work');
if (document.body.dataset.page === 'lab') renderProjects('lab-grid', 'lab');
if (document.body.dataset.page === 'notes') renderNotes();

const countTargets = document.querySelectorAll('[data-project-count]');
for (const target of countTargets) target.textContent = String(projects.length);
