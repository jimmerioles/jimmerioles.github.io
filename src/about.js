import './style.css';
import './about.css';
import './theme.js';
import { totalProjects } from './projects.js';

for (const target of document.querySelectorAll('[data-project-count]')) {
  target.textContent = String(totalProjects);
}
