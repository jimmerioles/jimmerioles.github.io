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
  import('./projects-page.js').then(({ initProjectsPage }) => initProjectsPage());
}
if (document.body.dataset.page === 'thoughts') renderThoughts();

const countTargets = document.querySelectorAll('[data-project-count]');
for (const target of countTargets) target.textContent = String(projects.length);
