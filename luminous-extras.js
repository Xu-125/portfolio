/* Hazel Xu · Showcase wall, keepsake 3D tilt & starlight feedback
   Works alongside original portfolio scripts without replacing them. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');

  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const isEn = () => document.documentElement.lang === 'en';
  const tx = pair => Array.isArray(pair) ? (isEn() ? (pair[1] || pair[0]) : pair[0]) : String(pair || '');

  function motionPaused() {
    if (reducedMq.matches || document.body.classList.contains('is-still')) return true;
    const intro = $('#flowerIntro');
    const introOpen = intro && !intro.hidden;
    const btn = introOpen ? $('#flowerMotion') : $('#motion');
    return btn ? btn.getAttribute('aria-pressed') === 'true' : false;
  }

  /* ---------------- Holographic 3D Keepsake Polaroid ---------------- */
  const photoBlock = $('.profile-photo');
  const avatarBtn = $('#portrait');
  if (photoBlock && avatarBtn) {
    photoBlock.style.position = 'relative';
    const bubbles = document.createElement('div');
    bubbles.className = 'photo-bubbles';
    bubbles.setAttribute('aria-hidden', 'true');
    bubbles.innerHTML = '<span class="photo-bubble b1"></span><span class="photo-bubble b2"></span><span class="photo-bubble b3"></span><span class="photo-bubble b4"></span>';
    photoBlock.appendChild(bubbles);

    photoBlock.addEventListener('pointermove', e => {
      if (motionPaused() || e.pointerType === 'touch') return;
      const r = avatarBtn.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      avatarBtn.style.transform = `perspective(900px) rotateY(${((px - 0.5) * 26).toFixed(2)}deg) rotateX(${((0.5 - py) * 20).toFixed(2)}deg) translateY(-6px) scale(1.03)`;
      avatarBtn.style.setProperty('--fx', `${(px * 100).toFixed(1)}%`);
    });
    photoBlock.addEventListener('pointerleave', () => {
      avatarBtn.style.transform = '';
      avatarBtn.style.setProperty('--fx', '30%');
    });
  }

  /* ---------------- Whisper-light cursor glints & subtle click sparkles (time-based fade) ---------------- */
  const finePointer = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  if (finePointer) {
    const canvas = document.createElement('canvas');
    canvas.id = 'glintCanvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    const palette = ['rgba(139,109,214,', 'rgba(214,154,176,', 'rgba(110,152,204,', 'rgba(204,168,102,'];
    const glows = palette.map(col => {
      const c = document.createElement('canvas'); c.width = 32; c.height = 32;
      const x = c.getContext('2d');
      const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
      g.addColorStop(0, 'rgba(255,255,255,0.85)');
      g.addColorStop(0.3, col + '0.5)');
      g.addColorStop(1, col + '0)');
      x.fillStyle = g; x.fillRect(0, 0, 32, 32);
      return c;
    });
    let particles = [], raf = 0, dpr = 1, last = null, lastSpawnT = 0, prevT = 0;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(innerWidth * dpr);
      canvas.height = Math.round(innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    addEventListener('resize', resize, { passive: true });

    function spawn(x, y, count, burst) {
      if (motionPaused() || document.hidden) return;
      const intro = document.getElementById('flowerIntro');
      if (intro && !intro.hidden) return; // keep opening pure flowing stardust, no cursor star trail
      for (let i = 0; i < count; i++) {
        const a = burst ? (Math.PI * 2 * i / count) + Math.random() * 0.5 : Math.random() * Math.PI * 2;
        const sp = burst ? (30 + Math.random() * 80) : (6 + Math.random() * 14);
        const life = burst ? (0.55 + Math.random() * 0.35) : (0.32 + Math.random() * 0.18);
        particles.push({
          x, y,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (burst ? 14 : 4),
          size: burst ? (5 + Math.random() * 4) : (4.5 + Math.random() * 3),
          sprite: glows[(Math.random() * glows.length) | 0],
          life, max: life
        });
      }
      if (particles.length > 28) particles = particles.slice(-28);
      if (!raf) { prevT = performance.now(); raf = requestAnimationFrame(tick); }
    }

    function tick(now) {
      raf = 0;
      const dt = Math.min(0.06, Math.max(0.004, (now - prevT) / 1000));
      prevT = now;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      particles = particles.filter(p => p.life > 0);
      for (const p of particles) {
        p.life -= dt;
        if (p.life <= 0) continue;
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vx *= Math.pow(0.2, dt); p.vy = p.vy * Math.pow(0.2, dt) + 6 * dt;
        const t = p.life / p.max;
        ctx.globalAlpha = Math.min(1, t * 1.5) * 0.65;
        const s = p.size * (0.5 + 0.5 * t);
        ctx.drawImage(p.sprite, p.x - s, p.y - s, s * 2, s * 2);
      }
      ctx.globalAlpha = 1;
      if (particles.length && !document.hidden) raf = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, innerWidth, innerHeight);
    }

    window.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const now = performance.now();
      if (now - lastSpawnT < 48) return;
      if (last) {
        const dx = e.clientX - last.x, dy = e.clientY - last.y;
        if (dx * dx + dy * dy < 34 * 34) return;
      }
      last = { x: e.clientX, y: e.clientY };
      lastSpawnT = now;
      spawn(e.clientX, e.clientY, 1, false);
    }, { passive: true });

    window.addEventListener('click', e => {
      spawn(e.clientX, e.clientY, 6, true);
    }, { passive: true });
  }
})();

/* Round 7.2 · Spread 3D lane coverflow positions slightly so side cards never tuck under neighbors' titles */
(() => {
  const spreadFactor = 1.22;
  function spreadOne(el) {
    const cur = el.style.transform || '';
    if (!cur || el.__lastSpreadOut === cur) return;
    if (el.__lastSpreadIn === cur) return;
    const m = cur.match(/translateX\((-?[0-9.]+)%\)/);
    if (!m) return;
    const pct = parseFloat(m[1]);
    // is-center has translateX(0%) -> unchanged; non-zero positions expand away from center
    if (!pct) return;
    const nextPct = Math.round(pct * spreadFactor * 100) / 100;
    const out = cur.replace(/translateX\(-?[0-9.]+%\)/, 'translateX(' + nextPct + '%)');
    el.__lastSpreadIn = cur;
    el.__lastSpreadOut = out;
    el.style.transform = out;
  }
  function scanAll() {
    document.querySelectorAll('.cf3d .cf3d-item').forEach(spreadOne);
  }
  const cfSpreadObserver = new MutationObserver(muts => {
    for (const m of muts) {
      if (m.type === 'attributes' && m.target.classList && m.target.classList.contains('cf3d-item')) {
        if (m.target.style.transform === m.target.__lastSpreadOut) continue;
        spreadOne(m.target);
      } else if (m.type === 'childList') {
        scanAll();
      }
    }
  });
  function boot() {
    scanAll();
    cfSpreadObserver.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['style'], childList: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

/* Round 10 · Interactive flowing stardust streams around hero polaroid (curl field + pointer fluid wake) */
(() => {
  const hero = document.getElementById('heroSpace');
  if (!hero) return;
  const cv = document.createElement('canvas');
  cv.id = 'heroDustFlow';
  cv.setAttribute('aria-hidden', 'true');
  hero.insertBefore(cv, hero.firstChild.nextSibling || null);
  cv.style.setProperty('display', 'block', 'important');
  const oldPf = document.getElementById('particleField');
  if (oldPf) oldPf.style.setProperty('display', 'none', 'important');
  try { if (window.__particleField && window.__particleField.stop) window.__particleField.stop(); } catch (_) {}

  const ctx = cv.getContext('2d', { alpha: true });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const cols = ['122,90,200', '212,104,152', '66,142,192', '196,148,62'];
  const glowSprites = cols.map(col => {
    const c = document.createElement('canvas'); c.width = 32; c.height = 32;
    const x = c.getContext('2d'), g = x.createRadialGradient(16,16,0,16,16,16);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.28, `rgba(${col},0.62)`);
    g.addColorStop(0.65, `rgba(${col},0.18)`);
    g.addColorStop(1, `rgba(${col},0)`);
    x.fillStyle = g; x.fillRect(0,0,32,32);
    return c;
  });
  const N = 250;
  const px = new Float32Array(N), py = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N), ph = new Float32Array(N);
  for (let i = 0; i < N; i++) ph[i] = Math.random() * 30;

  let W = 1, H = 1, lcx = 1050, lcy = 300, running = true, raf = 0, lastT = 0, clock = 0;
  const GX = 28, GY = 14, gu = new Float32Array(GX * GY), gv = new Float32Array(GX * GY), tu = new Float32Array(GX * GY), tv = new Float32Array(GX * GY);

  function splat(x, y, u, v) {
    const gx = (x / W) * GX, gy = (y / H) * GY, cx = Math.round(gx), cy = Math.round(gy), R = 2;
    for (let j = cy - R; j <= cy + R; j++) {
      if (j < 1 || j >= GY - 1) continue;
      for (let i = cx - R; i <= cx + R; i++) {
        if (i < 1 || i >= GX - 1) continue;
        const d2 = ((i - gx)*(i - gx) + (j - gy)*(j - gy)) / 4;
        if (d2 < 1) { const w = Math.exp(-d2 * 2.5); gu[j*GX+i] += u*w; gv[j*GX+i] += v*w; }
      }
    }
  }
  function sample(x, y) {
    const gx = Math.max(0, Math.min(GX - 1.01, (x/W)*GX - 0.5)), gy = Math.max(0, Math.min(GY - 1.01, (y/H)*GY - 0.5));
    const ix = gx|0, iy = gy|0, fx = gx - ix, fy = gy - iy, k = iy*GX + ix;
    return [
      (gu[k]*(1-fx)+gu[k+1]*fx)*(1-fy) + (gu[k+GX]*(1-fx)+gu[k+GX+1]*fx)*fy,
      (gv[k]*(1-fx)+gv[k+1]*fx)*(1-fy) + (gv[k+GX]*(1-fx)+gv[k+GX+1]*fx)*fy
    ];
  }

  function paused() {
    const mb = document.getElementById('motion');
    return reduced.matches || document.body.classList.contains('is-still') || (mb && mb.getAttribute('aria-pressed') === 'true');
  }

  function build() {
    const r = hero.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const p = document.getElementById('portrait');
    if (p) { const pr = p.getBoundingClientRect(); lcx = pr.left - r.left + pr.width/2; lcy = pr.top - r.top + pr.height/2; }
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2, rr = 0.65 + Math.random() * 2.2;
      px[i] = lcx + Math.cos(a) * 130 * rr;
      py[i] = lcy + Math.sin(a) * 95 * rr;
    }
  }

  function curl(x, y, t) {
    const s = 0.0055, e = 6;
    const f = (a, b) => Math.sin(a*s + t*0.22) * Math.cos(b*s*1.15 - t*0.18) + 0.5*Math.sin((a-b)*s*0.8 + t*0.12);
    return [(f(x, y+e) - f(x, y-e))/(2*e) * 1500, -(f(x+e, y) - f(x-e, y))/(2*e) * 1500];
  }

  function stepAndDraw(dt, drawIt) {
    const t = clock;
    for (let j = 1; j < GY-1; j++) for (let i = 1; i < GX-1; i++) {
      const k = j*GX+i;
      tu[k] = (gu[k]*0.75 + (gu[k-1]+gu[k+1]+gu[k-GX]+gu[k+GX])*0.0625) * 0.95;
      tv[k] = (gv[k]*0.75 + (gv[k-1]+gv[k+1]+gv[k-GX]+gv[k+GX])*0.0625) * 0.95;
    }
    gu.set(tu); gv.set(tv);
    for (let i = 0; i < N; i++) {
      const x = px[i], y = py[i], c = curl(x, y, t), g = sample(x, y);
      const ox = x - lcx, oy = y - lcy, od = Math.hypot(ox, oy) + 1;
      const sw = 14 * Math.exp(-od / 320);
      const vxN = c[0] * 0.55 + g[0] * 40 + (-oy/od) * sw;
      const vyN = c[1] * 0.55 + g[1] * 40 + (ox/od) * sw;
      vx[i] = vx[i]*0.8 + vxN*0.2; vy[i] = vy[i]*0.8 + vyN*0.2;
      const pull = od > 340 ? (od - 340) * 0.02 : 0;
      vx[i] -= (ox/od)*pull; vy[i] -= (oy/od)*pull;
      px[i] += vx[i] * dt * 2.6; py[i] += vy[i] * dt * 2.6;
      if (px[i] < -20) px[i] = W + 15; if (px[i] > W + 20) px[i] = -15;
      if (py[i] < -20) py[i] = H + 15; if (py[i] > H + 20) py[i] = -15;
    }
    if (!drawIt) return;
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round';
    ctx.lineCap = 'round';
    for (let c = 0; c < 4; c++) {
      ctx.beginPath();
      for (let i = c; i < N; i += 4) { ctx.moveTo(px[i] - Math.max(-4, Math.min(4, vx[i]*0.05)), py[i] - Math.max(-4, Math.min(4, vy[i]*0.05))); ctx.lineTo(px[i] + 0.3, py[i] + 0.3); }
      ctx.strokeStyle = `rgba(${cols[c]},0.24)`; ctx.lineWidth = 1.3; ctx.stroke();
    }
    for (let i = 0; i < N; i++) {
      const s = (i % 6 === 0 ? 4.4 : 3.0);
      ctx.globalAlpha = i % 6 === 0 ? 0.55 : 0.8;
      ctx.drawImage(glowSprites[i % 4], px[i] - s, py[i] - s, s*2, s*2);
    }
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    if (!running) return;
    raf = requestAnimationFrame(tick);
    const hr = hero.getBoundingClientRect();
    if (paused() || hr.bottom < 0 || hr.top > innerHeight || !document.getElementById('flowerIntro').hidden) return;
    const dt = Math.min(0.04, Math.max(0.005, (now - lastT)/1000 || 0.016));
    lastT = now; clock += dt;
    stepAndDraw(dt, true);
  }

  window.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom) return;
    const nx = e.clientX - r.left, ny = e.clientY - r.top, now = performance.now();
    if (window.__hfLastT) {
      const dt = Math.max(0.008, (now - window.__hfLastT)/1000);
      const u = Math.max(-34, Math.min(34, (nx - window.__hfLastX)/(dt*60)));
      const v = Math.max(-34, Math.min(34, (ny - window.__hfLastY)/(dt*60)));
      splat(nx, ny, u * 1.2, v * 1.2);
    }
    window.__hfLastX = nx; window.__hfLastY = ny; window.__hfLastT = now;
  }, { passive: true });
  addEventListener('resize', build, { passive: true });
  setTimeout(build, 100);
  build();
  for (let k = 0; k < 30; k++) { clock += 0.016; stepAndDraw(0.016, false); }
  stepAndDraw(0.016, true);
  lastT = performance.now();
  raf = requestAnimationFrame(tick);
})();

/* Sync hero résumé CTA label with page language */
(() => {
  function syncResumeLabel() {
    const el = document.getElementById('heroResumeLabel');
    if (!el) return;
    el.textContent = document.documentElement.lang === 'en' ? 'View my résumé' : '查看我的个人简历';
  }
  syncResumeLabel();
  new MutationObserver(syncResumeLabel).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  document.getElementById('lang')?.addEventListener('click', () => setTimeout(syncResumeLabel, 60));
})();
