import gsap from 'gsap';
import * as THREE from 'three';
import WebGL from 'three/addons/capabilities/WebGL.js';
import { createWorld } from './scene.js';
import { createWeather } from './weather.js';
import { WeatherAudio } from './audio.js';
import {
  getProject,
  projectsByWeather,
  weatherMeta,
  weatherOrder,
} from './projects.js';

const canvas = document.getElementById('stage');
const loading = document.getElementById('loading');
const fallback = document.getElementById('fallback');
const reportName = document.getElementById('report-name');
const reportGlyph = document.getElementById('report-glyph');
const reportNote = document.getElementById('report-note');
const reportTemp = document.getElementById('report-temp');
const reportWind = document.getElementById('report-wind');
const reportPrecip = document.getElementById('report-precip');
const reportVis = document.getElementById('report-vis');
const stageStatus = document.getElementById('stage-status');
const turnButton = document.getElementById('turn');
const soundButton = document.getElementById('sound');
const forecastGrid = document.getElementById('forecast-grid');
const card = document.getElementById('project-card');
const projectWeather = document.getElementById('project-weather');
const projectYear = document.getElementById('project-year');
const projectTitle = document.getElementById('project-title');
const projectBlurb = document.getElementById('project-blurb');
const projectTags = document.getElementById('project-tags');
const projectLink = document.getElementById('project-link');
const projectClose = document.getElementById('project-close');
const projectBack = document.getElementById('project-back');

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = window.matchMedia('(max-width: 860px)').matches;

let world = null;
let weather = null;
let audio = null;
let lastTrigger = null;
let draggingDial = false;
let activePointer = null;

function projectRow(project) {
  return `
    <button class="project-row" type="button" data-project="${project.id}">
      <span class="project-row__num">${project.number}</span>
      <span class="project-row__main">
        <span class="project-row__title">${project.title}</span>
        <span class="project-row__blurb">${project.blurb}</span>
      </span>
      <span class="project-row__meta">
        <span>${project.year}</span>
        <span>${project.tags[0]}</span>
        <span class="project-row__arrow" aria-hidden="true">↗</span>
      </span>
    </button>
  `;
}

function renderForecast() {
  forecastGrid.innerHTML = weatherOrder
    .map((name) => {
      const meta = weatherMeta[name];
      const items = projectsByWeather(name);
      return `
        <section class="weather-file" data-weather="${name}" aria-labelledby="file-${name}">
          <header class="weather-file__head">
            <span class="weather-file__glyph" aria-hidden="true">${meta.glyph}</span>
            <h3 class="weather-file__name" id="file-${name}">${meta.name}</h3>
            <span class="weather-file__now">Now</span>
            <span class="weather-file__count">${String(items.length).padStart(2, '0')} projects</span>
          </header>
          <div class="weather-file__list">
            ${items.map(projectRow).join('')}
          </div>
          <button class="weather-file__set mono" type="button" data-weather="${name}">
            Set this sky <span aria-hidden="true">↑</span>
          </button>
        </section>
      `;
    })
    .join('');
}

function updateInterface(name) {
  const meta = weatherMeta[name];
  if (!meta) return;

  reportName.textContent = meta.name;
  reportGlyph.textContent = meta.glyph;
  reportNote.textContent = meta.note;
  reportTemp.textContent = meta.temp;
  reportWind.textContent = meta.wind;
  reportPrecip.textContent = meta.precip;
  reportVis.textContent = meta.visibility;
  stageStatus.textContent = meta.spoken;

  for (const button of document.querySelectorAll('.weather')) {
    button.setAttribute('aria-pressed', String(button.dataset.weather === name));
  }

  for (const file of document.querySelectorAll('.weather-file')) {
    file.classList.toggle('is-active', file.dataset.weather === name);
  }

  audio?.setWeather(name);

  if (!reduceMotion) {
    gsap.fromTo(
      [reportName, reportNote],
      { opacity: 0.25, y: 3 },
      { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out', overwrite: true },
    );
  }
}

function setWeather(name, options = {}) {
  if (!weather) return;
  weather.set(name, options);
}

function openProject(id, trigger) {
  const project = getProject(id);
  if (!project) return;
  lastTrigger = trigger;
  const meta = weatherMeta[project.weather];
  projectWeather.textContent = `${meta.name} / ${project.number}`;
  projectYear.textContent = project.year;
  projectTitle.textContent = project.title;
  projectBlurb.textContent = project.blurb;
  projectTags.innerHTML = project.tags.map((tag) => `<li>${tag}</li>`).join('');
  projectLink.href = project.link;
  card.showModal();
}

function closeCard() {
  card.close();
}

function showFallback() {
  canvas.style.display = 'none';
  fallback.hidden = false;
  loading.style.display = 'none';
  document.body.classList.add('is-fallback');
}

function updatePointer(event) {
  if (!world || mobile) return;
  const x = (event.clientX / window.innerWidth) * 2 - 1;
  const y = (event.clientY / window.innerHeight) * 2 - 1;
  world.setPointer(x, y);
}

async function boot() {
  renderForecast();

  audio = new WeatherAudio();

  const forceFallback = new URLSearchParams(window.location.search).has('fallback');
  if (forceFallback || !WebGL.isWebGL2Available()) {
    showFallback();
  } else {
    await document.fonts.ready;

    world = createWorld({
      canvas,
      flashEl: document.getElementById('flash'),
      onThunder: () => audio.thunder(),
      mobile,
      reduceMotion,
    });

    weather = createWeather({
      needle: world.needle,
      onChange: updateInterface,
      onDetent: () => audio.detent(),
      reducedMotion: reduceMotion,
    });

    const requested = new URLSearchParams(window.location.search).get('weather');
    const initial = weatherOrder.includes(requested) ? requested : 'clear';
    weather.set(initial, { immediate: true, silent: true });
    updateInterface(initial);

    let last = performance.now();
    let firstFrame = true;

    function frame(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const coverVisible = window.scrollY < window.innerHeight * 0.98;
      if (coverVisible) {
        weather.update(dt);
        world.update(dt, weather.current);
      }

      if (firstFrame) {
        firstFrame = false;
        document.body.classList.add('is-ready');
      }
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);

    const raycaster = new THREE.Raycaster();
    const plane = new THREE.Plane();
    const planePoint = new THREE.Vector3();
    const dialWorld = new THREE.Vector3();
    const dialNormal = new THREE.Vector3();
    const dialQuaternion = new THREE.Quaternion();
    const ndc = new THREE.Vector2();

    function castFromEvent(event) {
      const rect = canvas.getBoundingClientRect();
      ndc.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, world.camera);
    }

    function dialAngleAt(event) {
      const hit = world.getDialHit(raycaster);
      if (hit) {
        return world.screenToDialAngle(hit.point) - Math.PI / 2;
      }
      world.dialGroup.getWorldPosition(dialWorld);
      world.dialGroup.getWorldQuaternion(dialQuaternion);
      dialNormal.set(0, 0, 1).applyQuaternion(dialQuaternion);
      plane.setFromNormalAndCoplanarPoint(dialNormal, dialWorld);
      if (raycaster.ray.intersectPlane(plane, planePoint)) {
        return world.screenToDialAngle(planePoint) - Math.PI / 2;
      }
      return null;
    }

    canvas.addEventListener('pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      castFromEvent(event);
      const hit = world.getDialHit(raycaster);
      if (!hit) return;
      draggingDial = true;
      activePointer = event.pointerId;
      canvas.setPointerCapture(event.pointerId);
      weather.beginDrag();
      const angle = dialAngleAt(event);
      if (angle !== null) weather.dragToAngle(angle);
      event.preventDefault();
    });

    canvas.addEventListener('pointermove', (event) => {
      if (!draggingDial || event.pointerId !== activePointer) return;
      castFromEvent(event);
      const angle = dialAngleAt(event);
      if (angle !== null) weather.dragToAngle(angle);
      event.preventDefault();
    });

    function endDialDrag(event) {
      if (!draggingDial || (event && event.pointerId !== activePointer)) return;
      draggingDial = false;
      activePointer = null;
      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }
      weather.endDrag();
    }

    canvas.addEventListener('pointerup', endDialDrag);
    canvas.addEventListener('pointercancel', endDialDrag);
    window.addEventListener('pointermove', updatePointer, { passive: true });

    window.addEventListener('keydown', (event) => {
      if (card.open) return;
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (event.key === 'ArrowRight') {
        weather.cycle(1);
        event.preventDefault();
      } else if (event.key === 'ArrowLeft') {
        weather.cycle(-1);
        event.preventDefault();
      } else if (['1', '2', '3', '4'].includes(event.key)) {
        const name = weatherOrder[Number(event.key) - 1];
        if (name) setWeather(name);
        event.preventDefault();
      } else if (event.key.toLowerCase() === 's') {
        toggleSound();
        event.preventDefault();
      }
    });
  }

  for (const button of document.querySelectorAll('.weather')) {
    button.addEventListener('click', () => setWeather(button.dataset.weather));
  }

  turnButton.addEventListener('click', () => {
    if (weather) weather.cycle(1);
  });

  soundButton.addEventListener('click', toggleSound);

  forecastGrid.addEventListener('click', (event) => {
    const setButton = event.target.closest('.weather-file__set');
    if (setButton) {
      setWeather(setButton.dataset.weather);
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      return;
    }
    const row = event.target.closest('[data-project]');
    if (row) openProject(row.dataset.project, row);
  });

  projectClose.addEventListener('click', closeCard);
  projectBack.addEventListener('click', () => {
    closeCard();
    document.getElementById('forecast')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  });

  card.addEventListener('close', () => {
    lastTrigger?.focus?.();
    lastTrigger = null;
  });

  window.__weatherDome = {
    get world() {
      return world;
    },
    get weather() {
      return weather;
    },
    get audio() {
      return audio;
    },
    get state() {
      return weather?.active ?? null;
    },
    setWeather: (name) => weather?.set(name),
    setImmediate: (name) => weather?.set(name, { immediate: true }),
  };
}

async function toggleSound() {
  if (!audio) return;
  const on = await audio.toggle();
  soundButton.textContent = on ? 'Sound on' : 'Sound off';
  soundButton.setAttribute('aria-pressed', String(on));
}

boot().catch((error) => {
  console.error(error);
  showFallback();
});
