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

  /* ---------------- Floating daylily petal drift on cursor (sparse, max 11 petals) ---------------- */
  (() => {
    const canvas = document.createElement('canvas');
    canvas.id = 'petalCanvas';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1, petals = [], raf = 0, lastT = 0, lastSpawnT = 0, lastX = -999, lastY = -999, pxVx = 0, pxVy = 0, prevMoveT = 0;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    addEventListener('resize', resize, { passive: true });

    // Translucent petal palettes (base, mid, tip)
    const pals = [
      [[232, 212, 250], [202, 162, 240], [244, 226, 250]],
      [[250, 220, 232], [234, 158, 196], [252, 234, 240]],
      [[238, 224, 252], [214, 188, 246], [248, 240, 255]],
      [[250, 228, 214], [236, 186, 204], [246, 220, 238]]
    ];

    function spawnPetal(x, y, burst) {
      if (motionPaused() || document.hidden || reducedMq.matches) return;
      const pal = pals[(Math.random() * pals.length) | 0];
      const L = burst ? (22 + Math.random() * 12) : (26 + Math.random() * 15);
      petals.push({
        x, y,
        vx: burst ? (Math.random() - 0.5) * 90 : (pxVx * 0.18 + (Math.random() - 0.5) * 36),
        vy: burst ? (-20 - Math.random() * 30) : (pxVy * 0.12 + 8),
        fall: 28 + Math.random() * 22,
        L, W: L * (0.38 + Math.random() * 0.1),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 1.3,
        phase: Math.random() * Math.PI * 2,
        flip0: Math.random() * Math.PI * 2,
        flipSpd: 1.8 + Math.random() * 1.3,
        age: 0, life: burst ? 2.6 + Math.random() : (3.6 + Math.random() * 1.2),
        pal
      });
      if (petals.length > 11) petals = petals.slice(-11);
      if (!raf) { lastT = performance.now(); raf = requestAnimationFrame(tick); }
    }

    function drawOne(p) {
      const fadeIn = Math.min(1, p.age / 0.3);
      const fadeOut = Math.max(0, Math.min(1, (p.life - p.age) / 1.1));
      const alpha = fadeIn * fadeOut;
      if (alpha <= 0.01) return;
      const onIntro = !document.getElementById('flowerIntro')?.hidden;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(Math.cos(p.age * p.flipSpd + p.flip0), 1);
      ctx.globalAlpha = alpha * (onIntro ? 0.92 : 0.86);
      if (onIntro) { ctx.shadowBlur = 12; ctx.shadowColor = 'rgba(198,158,255,0.45)'; }
      const [c0, c1, c2] = p.pal;
      const L = p.L, Wd = p.W;
      const gr = ctx.createLinearGradient(0, -L * 0.5, 0, L * 0.5);
      gr.addColorStop(0, `rgba(${c2[0]},${c2[1]},${c2[2]},0.45)`);
      gr.addColorStop(0.42, `rgba(${c1[0]},${c1[1]},${c1[2]},0.85)`);
      gr.addColorStop(1, `rgba(${c0[0]},${c0[1]},${c0[2]},0.9)`);
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.moveTo(0, -L * 0.52);
      ctx.bezierCurveTo(Wd * 0.88, -L * 0.22, Wd * 0.72, L * 0.28, 0, L * 0.5);
      ctx.bezierCurveTo(-Wd * 0.64, L * 0.24, -Wd * 0.72, -L * 0.24, 0, -L * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(0, -L * 0.38);
      ctx.quadraticCurveTo(Wd * 0.12, 0, 0, L * 0.38);
      ctx.stroke();
      ctx.restore();
    }

    function tick(now) {
      raf = 0;
      const dt = Math.min(0.05, Math.max(0.004, (now - lastT) / 1000));
      lastT = now;
      ctx.clearRect(0, 0, W, H);
      const alive = [];
      for (const p of petals) {
        p.age += dt;
        if (p.age >= p.life) continue;
        p.vx += (Math.sin(p.age * 2.6 + p.phase) * 34 - p.vx * 1.5) * dt;
        p.vy += (p.fall - p.vy) * 1.7 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        drawOne(p);
        alive.push(p);
      }
      petals = alive;
      if (petals.length && !document.hidden) raf = requestAnimationFrame(tick);
      else { petals = []; ctx.clearRect(0, 0, W, H); }
    }

    window.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const now = performance.now();
      const dtEv = prevMoveT ? Math.max(0.008, (now - prevMoveT) / 1000) : 0.016;
      if (prevMoveT && dtEv < 0.2) {
        pxVx = Math.max(-500, Math.min(500, (e.clientX - lastX) / dtEv));
        pxVy = Math.max(-500, Math.min(500, (e.clientY - lastY) / dtEv));
      }
      prevMoveT = now;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      if (now - lastSpawnT < 120 || dx * dx + dy * dy < 26 * 26) { lastX = e.clientX; lastY = e.clientY; return; }
      lastX = e.clientX; lastY = e.clientY; lastSpawnT = now;
      spawnPetal(e.clientX, e.clientY, false);
    }, { passive: true });

    window.addEventListener('pointerdown', e => {
      for (let i = 0; i < 4; i++) spawnPetal(e.clientX + (Math.random() - 0.5) * 24, e.clientY + (Math.random() - 0.5) * 18, true);
    }, { passive: true });

    window.__petalDebug = { count: () => petals.length };
  })();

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
  const N = 56;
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
    const starCols = ['168,134,232', '228,142,184', '112,172,222', '214,172,96'];
    const petalCols = [['#f8c8dc', '#e49abb'], ['#d7c2f7', '#a98be2'], ['#c6e2f7', '#8cbbe6']];
    for (let i = 0; i < N; i++) {
      const phv = ph[i];
      if (i < 44) {
        // Crisp 4-point starlight glint (no fuzzy blobs)
        const tw = 0.5 + 0.5 * Math.sin(clock * 1.7 + phv * 4);
        const outer = 3.2 + (i % 4) * 0.9 + tw * 1.4;
        const inner = outer * 0.27;
        ctx.save();
        ctx.translate(px[i], py[i]);
        ctx.rotate(phv * 0.3 + clock * 0.12);
        ctx.globalAlpha = 0.26 + tw * 0.5;
        ctx.fillStyle = `rgba(${starCols[i % 4]},1)`;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = k * Math.PI / 4, r = (k % 2 === 0) ? outer : inner;
          const xx = Math.cos(a) * r, yy = Math.sin(a) * r;
          if (k === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
        }
        ctx.closePath(); ctx.fill();
        ctx.restore();
      } else {
        // Tiny drifting petals around polaroid
        const idx = i - 44, pal = petalCols[idx % 3];
        const L = 11 + (idx % 4) * 2, Wp = L * 0.56;
        ctx.save();
        ctx.translate(px[i], py[i]);
        ctx.rotate(clock * 0.35 + phv + Math.sin(clock * 0.8 + phv) * 0.5);
        ctx.scale(Math.cos(clock * 1.6 + phv), 1);
        ctx.globalAlpha = 0.72;
        const g = ctx.createLinearGradient(0, -L * 0.5, 0, L * 0.5);
        g.addColorStop(0, pal[0]); g.addColorStop(1, pal[1]);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(0, -L * 0.5);
        ctx.bezierCurveTo(Wp, -L * 0.22, Wp * 0.9, L * 0.32, 0, L * 0.5);
        ctx.bezierCurveTo(-Wp * 0.9, L * 0.32, -Wp, -L * 0.22, 0, -L * 0.5);
        ctx.fill();
        ctx.restore();
      }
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
    el.textContent = document.documentElement.lang === 'en' ? 'View PDF résumé' : '查看 PDF 简历';
  }
  syncResumeLabel();
  new MutationObserver(syncResumeLabel).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  document.getElementById('lang')?.addEventListener('click', () => setTimeout(syncResumeLabel, 60));
})();
