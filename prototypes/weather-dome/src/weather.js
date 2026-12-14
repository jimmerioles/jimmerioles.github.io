import * as THREE from 'three';
import gsap from 'gsap';
import { weatherOrder } from './projects.js';

const TAU = Math.PI * 2;

function hex(value) {
  return new THREE.Color(value);
}

export const WEATHER_STATES = {
  clear: {
    name: 'clear',
    needle: 0,
    sun: 1,
    ambient: 0.9,
    exposure: 1.06,
    sunIntensity: 1.1,
    sunColor: hex('#ffd9a0'),
    skyTop: hex('#2f6f8f'),
    skyHorizon: hex('#cfe2dd'),
    cloud: 0.36,
    cloudDark: 0.02,
    cloudSpeed: 0.05,
    cloudHeight: 0,
    rain: 0,
    snow: 0,
    snowCover: 0,
    wet: 0,
    wind: 0.12,
    storm: 0,
    droplet: 0,
    frost: 0,
    streak: 0,
    star: 0,
    bird: 1,
    smoke: 0.25,
    houseGlow: 1,
    lakeChop: 0.1,
    aurora: 0,
  },
  rain: {
    name: 'rain',
    needle: -Math.PI / 2,
    sun: 0.32,
    ambient: 0.62,
    exposure: 0.98,
    sunIntensity: 0.2,
    sunColor: hex('#bccbcb'),
    skyTop: hex('#263d44'),
    skyHorizon: hex('#7e9598'),
    cloud: 0.86,
    cloudDark: 0.45,
    cloudSpeed: 0.13,
    cloudHeight: -0.12,
    rain: 1,
    snow: 0,
    snowCover: 0,
    wet: 1,
    wind: 0.38,
    storm: 0.15,
    droplet: 0.95,
    frost: 0,
    streak: 0.15,
    star: 0,
    bird: 0,
    smoke: 0.4,
    houseGlow: 1.15,
    lakeChop: 0.45,
    aurora: 0,
  },
  snow: {
    name: 'snow',
    needle: Math.PI,
    sun: 0.55,
    ambient: 0.78,
    exposure: 1.02,
    sunIntensity: 0.35,
    sunColor: hex('#eef4f7'),
    skyTop: hex('#5b7686'),
    skyHorizon: hex('#d8e5ea'),
    cloud: 0.68,
    cloudDark: 0.14,
    cloudSpeed: 0.06,
    cloudHeight: -0.04,
    rain: 0,
    snow: 1,
    snowCover: 1,
    wet: 0,
    wind: 0.22,
    storm: 0,
    droplet: 0,
    frost: 0.9,
    streak: 0,
    star: 0,
    bird: 0,
    smoke: 0.5,
    houseGlow: 1.35,
    lakeChop: 0.15,
    aurora: 0,
  },
  storm: {
    name: 'storm',
    needle: Math.PI / 2,
    sun: 0.14,
    ambient: 0.42,
    exposure: 0.92,
    sunIntensity: 0.05,
    sunColor: hex('#8f86b0'),
    skyTop: hex('#15192b'),
    skyHorizon: hex('#4a4560'),
    cloud: 1,
    cloudDark: 0.82,
    cloudSpeed: 0.3,
    cloudHeight: -0.22,
    rain: 1,
    snow: 0,
    snowCover: 0,
    wet: 1,
    wind: 1,
    storm: 1,
    droplet: 1,
    frost: 0,
    streak: 1,
    star: 0.25,
    bird: 0,
    smoke: 0.65,
    houseGlow: 1.5,
    lakeChop: 1,
    aurora: 0,
  },
};

const NUMERIC_KEYS = [
  'sun',
  'ambient',
  'exposure',
  'sunIntensity',
  'cloud',
  'cloudDark',
  'cloudSpeed',
  'cloudHeight',
  'rain',
  'snow',
  'snowCover',
  'wet',
  'wind',
  'storm',
  'droplet',
  'frost',
  'streak',
  'star',
  'bird',
  'smoke',
  'houseGlow',
  'lakeChop',
  'aurora',
];

const COLOR_KEYS = ['sunColor', 'skyTop', 'skyHorizon'];

function nearestAngle(current, target) {
  return target + Math.round((current - target) / TAU) * TAU;
}

function angleDistance(a, b) {
  let diff = Math.abs(a - b) % TAU;
  if (diff > Math.PI) diff = TAU - diff;
  return diff;
}

export function createWeather({ needle, onChange, onDetent, reducedMotion }) {
  const current = {};
  const target = { ...WEATHER_STATES.clear };

  for (const key of NUMERIC_KEYS) current[key] = WEATHER_STATES.clear[key];
  for (const key of COLOR_KEYS) current[key] = WEATHER_STATES.clear[key].clone();

  let active = 'clear';
  let index = 0;
  let needleTween = null;
  let dragging = false;
  let lastNeedleAngle = 0;

  function moveNeedle(angle, immediate = false) {
    if (needleTween) {
      needleTween.kill();
      needleTween = null;
    }
    const destination = nearestAngle(needle.rotation.z, angle);
    lastNeedleAngle = destination;
    if (immediate || reducedMotion) {
      needle.rotation.z = destination;
      return;
    }
    needleTween = gsap.to(needle.rotation, {
      z: destination,
      duration: 1.05,
      ease: 'power3.out',
      onComplete: () => {
        needleTween = null;
      },
    });
  }

  function applyImmediate(state) {
    for (const key of NUMERIC_KEYS) current[key] = state[key];
    for (const key of COLOR_KEYS) current[key].copy(state[key]);
  }

  function set(name, { immediate = false, silent = false } = {}) {
    const state = WEATHER_STATES[name];
    if (!state) return false;

    active = name;
    index = weatherOrder.indexOf(name);
    for (const key of NUMERIC_KEYS) target[key] = state[key];
    for (const key of COLOR_KEYS) target[key].copy(state[key]);

    if (immediate) {
      applyImmediate(state);
    }

    moveNeedle(state.needle, immediate);
    if (!silent) {
      onChange?.(name, state);
      if (!immediate) onDetent?.();
    }
    return true;
  }

  function update(dt) {
    const k = 1 - Math.exp(-dt * 2.05);
    for (const key of NUMERIC_KEYS) {
      current[key] += (target[key] - current[key]) * k;
    }
    for (const key of COLOR_KEYS) {
      current[key].lerp(target[key], k);
    }
  }

  function cycle(direction = 1) {
    const next = (index + direction + weatherOrder.length) % weatherOrder.length;
    set(weatherOrder[next]);
  }

  function beginDrag() {
    dragging = true;
    if (needleTween) {
      needleTween.kill();
      needleTween = null;
    }
    gsap.killTweensOf(needle.rotation);
  }

  function dragToAngle(angle) {
    if (!dragging) return null;
    needle.rotation.z = angle;
    const nearest = nearestWeatherForAngle(angle);
    return nearest;
  }

  function endDrag() {
    if (!dragging) return active;
    dragging = false;
    const nearest = nearestWeatherForAngle(needle.rotation.z);
    set(nearest, { silent: false });
    return nearest;
  }

  function nearestWeatherForAngle(angle) {
    let best = weatherOrder[0];
    let bestDistance = Infinity;
    for (const name of weatherOrder) {
      const distance = angleDistance(angle, WEATHER_STATES[name].needle);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = name;
      }
    }
    return best;
  }

  function getAngleFor(name) {
    return WEATHER_STATES[name]?.needle ?? 0;
  }

  return {
    set,
    cycle,
    update,
    beginDrag,
    dragToAngle,
    endDrag,
    nearestWeatherForAngle,
    getAngleFor,
    current,
    get active() {
      return active;
    },
    get dragging() {
      return dragging;
    },
    get needleAngle() {
      return needle.rotation.z;
    },
    get lastNeedleAngle() {
      return lastNeedleAngle;
    },
  };
}
