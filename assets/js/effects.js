(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  canvas.className = 'pixel-fx';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  document.body.append(canvas);

  const colors = ['#56ffda', '#ff83cf', '#fff192', '#ba9cff', '#71dfff', '#fff'];
  const sparks = [];
  let frame, lastMove = 0, lastTap = -Infinity, combo = 0;

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    sparks.length = 0;
    combo = 0;
    canvas.width = innerWidth;
    canvas.height = innerHeight;
  }
  reset();
  addEventListener('resize', reset);
  reduced.addEventListener('change', reset);
  document.addEventListener('visibilitychange', reset);

  function emit(x, y, accent, count, delay = 0) {
    const start = performance.now() + delay;
    const radius = Math.min(220, innerWidth * .36);
    const trail = count === 1;
    if (!trail) sparks.push({x, y, start, color:accent, life:450, ring:radius});
    for (let i = 0; i < count; i++) {
      const angle = (i + Math.random()) * 2 * Math.PI / count;
      const range = (trail ? 24 : radius) * (.3 + Math.random());
      sparks.push({
        x, y, start, life:(trail ? 260 : 600) + Math.random() * 350,
        dx:Math.cos(angle) * range, dy:Math.sin(angle) * range,
        color:i % 3 ? colors[Math.floor(Math.random() * colors.length)] : accent,
        star:i % 4 === 0, size:trail ? 3 : 3 + Math.random() * 5
      });
    }
    if (sparks.length > 350) sparks.splice(0, sparks.length - 350);
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function draw(now) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      const t = (now - s.start) / s.life;
      if (t < 0) continue;
      if (t >= 1) {
        sparks.splice(i, 1);
        continue;
      }
      const distance = 1 - (1 - t) ** 3;
      ctx.globalAlpha = 1 - t * t;
      if (s.ring) {
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 4 * (1 - t);
        for (const scale of [.46, .7]) {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.ring * distance * scale, 0, 2 * Math.PI);
          ctx.stroke();
        }
        continue;
      }
      const x = Math.round(s.x + s.dx * distance);
      const y = Math.round(s.y + s.dy * distance + 95 * t * t);
      const size = Math.ceil(s.size * (1 - t));
      ctx.fillStyle = s.color;
      if (s.star) {
        ctx.fillRect(x - 2*size, y, 5*size, size);
        ctx.fillRect(x, y - 2*size, size, 5*size);
      } else {
        ctx.fillRect(x, y, size, size);
      }
    }
    frame = sparks.length ? requestAnimationFrame(draw) : 0;
  }

  function burst(x, y, target) {
    if (reduced.matches) return;
    const now = performance.now();
    combo = now - lastTap < 750 ? combo + 1 : 1;
    lastTap = now;
    const accent = target.closest('[data-type]')?.style.getPropertyValue('--accent');
    emit(x, y, accent || colors[combo % colors.length], 62);
    // Three quick taps launch a second wave across the sky.
    if (combo % 3 === 0) {
      for (let i = 0; i < 3; i++) {
        emit(innerWidth * (.2 + i * .3), innerHeight * (i === 1 ? .2 : .36),
          colors[i], 48, 120 + i * 130);
      }
    }
  }

  // Start mouse effects before the browser switches tabs. Ignore touch scrolling.
  document.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button === 0) burst(e.clientX, e.clientY, e.target);
  });
  document.addEventListener('click', e => {
    if (!e.detail) {
      const rect = e.target.getBoundingClientRect();
      burst(rect.left + rect.width / 2, rect.top + rect.height / 2, e.target);
    } else if (e.pointerType !== 'mouse') {
      burst(e.clientX, e.clientY, e.target);
    }
  });

  document.addEventListener('pointermove', e => {
    if (reduced.matches || e.pointerType !== 'mouse' || e.timeStamp - lastMove < 24) return;
    lastMove = e.timeStamp;
    const card = e.target.closest('[data-type]');
    if (card) {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--rx', (0.5 - (e.clientY - rect.top) / rect.height) * 12 + 'deg');
      card.style.setProperty('--ry', ((e.clientX - rect.left) / rect.width - 0.5) * 12 + 'deg');
    }
    emit(e.clientX, e.clientY, card?.style.getPropertyValue('--accent') || colors[Math.floor(Math.random()*colors.length)], 1);
  });
})();

// Once the header leaves the viewport, offset 70% of the hero's travel.
(() => {
  const hero = document.querySelector('.hero');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  let pending = false;

  function updateSky() {
    pending = false;
    const {top, height} = hero.getBoundingClientRect();
    const distance = Math.min(height, Math.max(0, -top));
    hero.style.setProperty('--sky-offset', distance * 0.7 + 'px');
  }

  function scheduleSky() {
    if (pending || !motion.matches) return;
    pending = true;
    requestAnimationFrame(updateSky);
  }

  addEventListener('scroll', scheduleSky, {passive:true});
  addEventListener('resize', scheduleSky);
  motion.addEventListener('change', scheduleSky);
  scheduleSky();
})();
