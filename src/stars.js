// Lightweight 2D canvas starfield with faint constellation lines and pointer parallax.
// Shared by the cover deck and the chapter stages.

export function createStarfield(canvas, options = {}) {
  if (!canvas) return { refresh() {}, setReduced() {} };
  const ctx = canvas.getContext('2d');
  if (!ctx) return { refresh() {}, setReduced() {} };

  const opts = {
    density: 68,
    accent: '211, 117, 32',
    lines: true,
    ...options,
  };

  let width = 0;
  let height = 0;
  let stars = [];
  let raf = 0;
  let last = 0;
  let clock = 0;
  let visible = true;
  let reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pointer = { x: -9999, y: -9999, active: false };

  const host = canvas.parentElement || canvas;

  function build() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    if (width < 2 || height < 2) return false;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.round(
      opts.density * Math.min(1.6, Math.max(0.6, (width * height) / (520 * 430))),
    );
    let seed = 4271;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    stars = Array.from({ length: count }, () => ({
      x: rand() * width,
      y: rand() * height,
      r: 0.45 + rand() * 1.15,
      a: 0.26 + rand() * 0.52,
      depth: 0.25 + rand() * 0.75,
      speed: 0.22 + rand() * 0.6,
      phase: rand() * Math.PI * 2,
      accent: rand() < 0.12,
      flare: rand() < 0.085,
    }));
    return true;
  }

  function draw(t) {
    if (!width || !height) return;
    ctx.clearRect(0, 0, width, height);

    const active = pointer.active;
    const ox = active ? ((pointer.x - width / 2) / width) * -16 : 0;
    const oy = active ? ((pointer.y - height / 2) / height) * -11 : 0;

    if (opts.lines) {
      const subset = stars.slice(0, Math.min(stars.length, 26));
      ctx.lineWidth = 0.6;
      for (let i = 0; i < subset.length; i += 1) {
        const a = subset[i];
        const ax = a.x + ox * a.depth;
        const ay = a.y + oy * a.depth;
        for (let j = i + 1; j < subset.length; j += 1) {
          const b = subset[j];
          const bx = b.x + ox * b.depth;
          const by = b.y + oy * b.depth;
          const dx = ax - bx;
          const dy = ay - by;
          const d = Math.hypot(dx, dy);
          if (d < 94) {
            ctx.strokeStyle = `rgba(255,255,255,${((1 - d / 94) * 0.1).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }
        if (active) {
          const d = Math.hypot(ax - pointer.x, ay - pointer.y);
          if (d < 158) {
            ctx.strokeStyle = `rgba(${opts.accent},${((1 - d / 158) * 0.34).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }
    }

    for (const s of stars) {
      const tw = reduced ? 0.86 : 0.72 + 0.28 * Math.sin(t * s.speed + s.phase);
      const x = s.x + ox * s.depth;
      const y = s.y + oy * s.depth;
      const alpha = s.a * tw;
      const col = s.accent ? opts.accent : '255,255,255';
      ctx.fillStyle = `rgba(${col},${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, s.r, 0, Math.PI * 2);
      ctx.fill();

      if (s.flare) {
        const l = 3.4 + s.r * 3.2;
        ctx.strokeStyle = `rgba(${col},${(alpha * 0.55).toFixed(3)})`;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(x - l, y);
        ctx.lineTo(x + l, y);
        ctx.moveTo(x, y - l);
        ctx.lineTo(x, y + l);
        ctx.stroke();
      }
    }

    if (active) {
      ctx.fillStyle = `rgba(${opts.accent},0.9)`;
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function frame(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    clock += dt;
    draw(clock);
    if (!reduced) raf = requestAnimationFrame(frame);
  }

  function start() {
    if (raf) return;
    if (reduced) {
      draw(0);
      return;
    }
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  function redraw() {
    if (visible) draw(reduced ? 0 : clock);
  }

  function onMove(e) {
    if (e.pointerType === 'touch') return;
    const rect = canvas.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
    pointer.active =
      pointer.x >= -60 && pointer.x <= width + 60 && pointer.y >= -60 && pointer.y <= height + 60;
    if (reduced) redraw();
  }

  function onLeave() {
    pointer.active = false;
    pointer.x = -9999;
    pointer.y = -9999;
    if (reduced) redraw();
  }

  host.addEventListener('pointermove', onMove);
  host.addEventListener('pointerleave', onLeave);

  function resize() {
    if (!build()) return;
    if (visible) {
      redraw();
      start();
    }
  }

  if ('ResizeObserver' in window) {
    new ResizeObserver(resize).observe(canvas);
  } else {
    window.addEventListener('resize', resize);
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !document.hidden) start();
        else stop();
      },
      { threshold: 0.02 },
    ).observe(canvas);
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && visible) start();
    else stop();
  });

  resize();

  return {
    refresh: resize,
    setReduced(value) {
      reduced = value;
      stop();
      if (!visible) return;
      if (reduced) draw(0);
      else start();
    },
  };
}
