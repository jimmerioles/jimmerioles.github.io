const FRAME_WINDOW = 240;
const HISTORY_LENGTH = 60;
const PANEL_INTERVAL = 250;

const numberFormat = new Intl.NumberFormat('en-US');

const byId = (id) => document.getElementById(id);

function formatMs(value) {
  if (!Number.isFinite(value) || value <= 0) return '—';
  if (value < 1) return `${(value * 1000).toFixed(0)} µs`;
  if (value < 1000) return `${value.toFixed(1)} ms`;
  return `${(value / 1000).toFixed(2)} s`;
}

function formatBytes(value) {
  if (!Number.isFinite(value) || value <= 0) return '—';
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(2)} MB`;
}

function formatCount(value) {
  return Number.isFinite(value) ? numberFormat.format(Math.round(value)) : '—';
}

function getGpuName(gl) {
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  if (debug) {
    return gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) || gl.getParameter(gl.RENDERER);
  }
  return gl.getParameter(gl.RENDERER) || '—';
}

export function createStats({ renderer }) {
  const dialog = byId('stats-dialog');
  if (!dialog) return { sample() {} };

  const trigger = byId('stats-toggle');
  const closeButton = byId('stats-close');
  const chart = byId('stats-chart');
  const chartContext = chart?.getContext('2d');

  const refs = {
    fps: byId('stats-fps'),
    frameTime: byId('stats-frame-time'),
    low: byId('stats-low'),
    jank: byId('stats-jank'),
    status: byId('stats-status'),
    target: byId('stats-target'),
    calls: byId('stats-calls'),
    triangles: byId('stats-triangles'),
    textures: byId('stats-textures'),
    programs: byId('stats-programs'),
    resolution: byId('stats-resolution'),
    lcp: byId('stats-lcp'),
    inp: byId('stats-inp'),
    cls: byId('stats-cls'),
    longtasks: byId('stats-longtasks'),
    transfer: byId('stats-transfer'),
    heap: byId('stats-heap'),
    gpu: byId('stats-gpu'),
    webgl: byId('stats-webgl'),
    dpr: byId('stats-dpr'),
    cores: byId('stats-cores'),
    motion: byId('stats-motion'),
  };

  const gl = renderer.getContext();
  const capabilities = renderer.capabilities;
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targetFps = coarsePointer ? 30 : 60;

  const frameDeltas = new Float32Array(FRAME_WINDOW);
  let frameIndex = 0;
  let frameCount = 0;
  let lastFrameAt = performance.now();
  let lastPanelAt = 0;
  let lastHistoryAt = performance.now();

  let fps = 0;
  let frameMs = 0;
  let onePercentLow = 0;
  let jank = 0;

  const history = new Array(HISTORY_LENGTH).fill(null);
  let historyIndex = 0;

  let lcp = 0;
  let cls = 0;
  let maxInput = 0;
  let longTasks = 0;
  let transferBytes = 0;

  const gpu = getGpuName(gl);
  const contextAttributes = gl.getContextAttributes();
  const webglLabel = `${capabilities.isWebGL2 ? 'WebGL 2' : 'WebGL 1'}${contextAttributes?.antialias ? ' / AA' : ''}`;

  if (refs.target) refs.target.textContent = `${targetFps} fps target`;
  if (refs.gpu) refs.gpu.textContent = gpu;
  if (refs.webgl) refs.webgl.textContent = webglLabel;
  if (refs.dpr) {
    const displayDpr = window.devicePixelRatio || 1;
    const renderDpr = Math.min(displayDpr, 2);
    refs.dpr.textContent =
      displayDpr > 2 ? `${renderDpr.toFixed(2)} / ${displayDpr.toFixed(2)}` : renderDpr.toFixed(2);
  }
  if (refs.cores) refs.cores.textContent = navigator.hardwareConcurrency || '—';
  if (refs.motion) refs.motion.textContent = reducedMotion ? 'Reduced' : 'Full';

  // ---------------------------------------------------------------------------
  // Page vitals and loading
  // ---------------------------------------------------------------------------

  try {
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        lcp = Math.max(lcp, entry.startTime);
      }
    });
    observer.observe({ type: 'largest-contentful-paint', buffered: true });
  } catch {
    // Not supported in this browser.
  }

  try {
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) cls += entry.value;
      }
    });
    observer.observe({ type: 'layout-shift', buffered: true });
  } catch {
    // Not supported in this browser.
  }

  try {
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.interactionId && entry.duration > maxInput) maxInput = entry.duration;
      }
    });
    observer.observe({ type: 'event', buffered: true, durationThreshold: 40 });
  } catch {
    // Not supported in this browser.
  }

  try {
    const observer = new PerformanceObserver((list) => {
      longTasks += list.getEntries().length;
    });
    observer.observe({ type: 'longtask', buffered: true });
  } catch {
    // Not supported in this browser.
  }

  function measureTransfer() {
    let total = 0;

    for (const entry of performance.getEntriesByType('navigation')) {
      total += entry.encodedBodySize || entry.transferSize || 0;
    }

    for (const entry of performance.getEntriesByType('resource')) {
      try {
        if (new URL(entry.name).origin !== window.location.origin) continue;
      } catch {
        continue;
      }
      total += entry.encodedBodySize || entry.transferSize || 0;
    }

    transferBytes = total;
  }

  if (document.readyState === 'complete') {
    measureTransfer();
  } else {
    window.addEventListener('load', measureTransfer, { once: true });
  }

  // ---------------------------------------------------------------------------
  // Frame sampling
  // ---------------------------------------------------------------------------

  function computeFrameStats() {
    if (frameCount === 0) return;

    const samples = [];
    let total = 0;

    for (let i = 0; i < frameCount; i += 1) {
      const delta = frameDeltas[i];
      samples.push(delta);
      total += delta;
    }

    samples.sort((a, b) => a - b);

    const average = total / frameCount;
    const p99 = samples[Math.min(samples.length - 1, Math.floor(samples.length * 0.99))];
    const jankyFrames = samples.reduce((count, value) => count + (value > 20 ? 1 : 0), 0);

    fps = 1000 / average;
    frameMs = average;
    onePercentLow = 1000 / p99;
    jank = (jankyFrames / samples.length) * 100;
  }

  function pushHistory() {
    history[historyIndex] = fps;
    historyIndex = (historyIndex + 1) % history.length;
  }

  function sample(now = performance.now()) {
    const delta = now - lastFrameAt;
    lastFrameAt = now;

    if (document.hidden || delta <= 0 || delta > 500) return;

    frameDeltas[frameIndex] = delta;
    frameIndex = (frameIndex + 1) % frameDeltas.length;
    frameCount = Math.min(frameCount + 1, frameDeltas.length);

    if (now - lastHistoryAt >= 1000) {
      lastHistoryAt = now;
      computeFrameStats();
      pushHistory();
    }

    if (dialog.open && now - lastPanelAt >= PANEL_INTERVAL) {
      lastPanelAt = now;
      computeFrameStats();
      updatePanel();
    }
  }

  // ---------------------------------------------------------------------------
  // Panel
  // ---------------------------------------------------------------------------

  function setText(element, value) {
    if (element) element.textContent = value;
  }

  function updateStatus() {
    if (!refs.status) return;

    if (!frameCount) {
      refs.status.textContent = 'Sampling';
      refs.status.className = 'stats-status';
      return;
    }

    if (fps >= targetFps * 0.9) {
      refs.status.textContent = 'On target';
      refs.status.className = 'stats-status is-good';
    } else if (fps >= targetFps * 0.7) {
      refs.status.textContent = 'Watch';
      refs.status.className = 'stats-status is-warn';
    } else {
      refs.status.textContent = 'Below target';
      refs.status.className = 'stats-status is-low';
    }
  }

  function updatePanel() {
    setText(refs.fps, frameCount ? String(Math.round(fps)) : '--');
    setText(refs.frameTime, `${formatMs(frameMs)} avg`);
    setText(refs.low, `${Math.round(onePercentLow)} fps 1% low`);
    setText(refs.jank, `${Math.round(jank)}% jank`);
    updateStatus();

    const info = renderer.info;
    setText(refs.calls, formatCount(info.render.calls));
    setText(refs.triangles, formatCount(info.render.triangles));
    setText(refs.textures, formatCount(info.memory.textures));
    setText(refs.programs, formatCount(info.programs?.length ?? 0));
    setText(refs.resolution, `${gl.drawingBufferWidth} × ${gl.drawingBufferHeight}`);

    setText(refs.lcp, lcp ? formatMs(lcp) : '—');
    setText(refs.inp, maxInput ? formatMs(maxInput) : '—');
    setText(refs.cls, cls ? cls.toFixed(3) : '—');
    setText(refs.longtasks, formatCount(longTasks));
    setText(refs.transfer, formatBytes(transferBytes));

    if (performance.memory) {
      setText(
        refs.heap,
        `${(performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(1)} MB`,
      );
    } else {
      setText(refs.heap, '—');
    }

    drawChart();
  }

  function drawChart() {
    if (!chart || !chartContext) return;

    const rect = chart.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(rect.width * dpr);
    const height = Math.round(rect.height * dpr);

    if (chart.width !== width || chart.height !== height) {
      chart.width = width;
      chart.height = height;
    }

    const context = chartContext;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, rect.width, rect.height);

    const padding = 8;
    const plotWidth = rect.width - padding * 2;
    const plotHeight = rect.height - padding * 2;
    const values = [];

    for (let i = 0; i < history.length; i += 1) {
      const value = history[(historyIndex + i) % history.length];
      if (value !== null) values.push(value);
    }

    if (values.length === 0 && frameCount) values.push(fps);
    if (values.length === 0) return;

    const maxFps = targetFps * 2;
    const yFor = (value) => padding + plotHeight - (value / maxFps) * plotHeight;
    const xFor = (index) =>
      values.length === 1
        ? padding + plotWidth
        : padding + (index / (values.length - 1)) * plotWidth;

    const targetY = yFor(targetFps);
    context.save();
    context.setLineDash([3, 4]);
    context.strokeStyle = 'rgba(23, 22, 16, 0.18)';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(padding, targetY);
    context.lineTo(padding + plotWidth, targetY);
    context.stroke();
    context.restore();

    context.beginPath();
    values.forEach((value, index) => {
      const x = xFor(index);
      const y = yFor(Math.min(value, maxFps));
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });

    context.lineWidth = 1.5;
    context.lineJoin = 'round';
    context.lineCap = 'round';
    context.strokeStyle = '#171610';
    context.stroke();

    context.lineTo(padding + plotWidth, padding + plotHeight);
    context.lineTo(padding, padding + plotHeight);
    context.closePath();
    context.fillStyle = 'rgba(23, 22, 16, 0.045)';
    context.fill();

    const lastX = xFor(values.length - 1);
    const lastY = yFor(Math.min(values[values.length - 1], maxFps));
    context.beginPath();
    context.arc(lastX, lastY, 2.5, 0, Math.PI * 2);
    context.fillStyle = '#d8442a';
    context.fill();
  }

  function open() {
    if (dialog.open) return;

    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }

    trigger?.setAttribute('aria-expanded', 'true');
    computeFrameStats();
    updatePanel();
    lastPanelAt = performance.now();
  }

  function close() {
    if (!dialog.open) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  }

  trigger?.addEventListener('click', open);
  closeButton?.addEventListener('click', close);

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) close();
  });

  dialog.addEventListener('close', () => {
    trigger?.setAttribute('aria-expanded', 'false');
    trigger?.focus({ preventScroll: true });
  });

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key !== '`' && event.key !== '~') return;

    const active = document.activeElement;
    if (
      active instanceof HTMLElement &&
      (active.isContentEditable ||
        active.tagName === 'INPUT' ||
        active.tagName === 'TEXTAREA' ||
        active.tagName === 'SELECT')
    ) {
      return;
    }

    event.preventDefault();
    if (dialog.open) close();
    else open();
  });

  if (new URLSearchParams(window.location.search).has('stats')) {
    requestAnimationFrame(open);
  }

  return { sample };
}
