/* Hazel Xu · Fluid Nebula & Stardust interactive opening around the ORIGINAL glass daylily
   - Divergence-free curl field + pointer-driven velocity fluid grid (persistent wakes & vortices)
   - Stretched nebula filaments flowing in ribbons + silky smooth stardust trails (batched Canvas 2D)
   - Original glass lily stays 100% intact on top; pure Canvas 2D (WebGL-independent) */
(() => {
  'use strict';
  const intro = document.getElementById('flowerIntro');
  if (!intro || window.__stardustIntroBuilt) return;
  window.__stardustIntroBuilt = true;

  intro.classList.remove('es-particle-stage');
  intro.style.removeProperty('--mp-lily-op');

  const daylilyEl = document.getElementById('daylily');
  const mistCanvas = document.createElement('canvas');
  mistCanvas.id = 'nebulaMist';
  mistCanvas.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas');
  canvas.id = 'stardustFlow';
  canvas.setAttribute('aria-hidden', 'true');
  const anchor = daylilyEl || null;
  if (anchor) { intro.insertBefore(mistCanvas, anchor); intro.insertBefore(canvas, anchor); }
  else { intro.appendChild(mistCanvas); intro.appendChild(canvas); }

  const mctx = mistCanvas.getContext('2d', { alpha: true });
  const ctx = canvas.getContext('2d', { alpha: true });
  const buf = document.createElement('canvas');
  const bctx = buf.getContext('2d', { alpha: true });

  const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  function paused() {
    if (reducedMq.matches || document.body.classList.contains('is-still') || intro.classList.contains('flower-still')) return true;
    const b = document.getElementById('flowerMotion');
    return b ? b.getAttribute('aria-pressed') === 'true' : false;
  }

  /* ---- 1) Coarse velocity fluid grid (pointer wake injection + diffusion + decay) ---- */
  const GX = 36, GY = 24;
  const gu = new Float32Array(GX * GY), gv = new Float32Array(GX * GY);
  const tu = new Float32Array(GX * GY), tv = new Float32Array(GX * GY);

  function splat(x, y, vx, vy, radius) {
    const gx = (x / W) * GX, gy = (y / H) * GY;
    const r = Math.ceil(radius);
    const cx = Math.round(gx), cy = Math.round(gy);
    for (let j = cy - r; j <= cy + r; j++) {
      if (j < 1 || j >= GY - 1) continue;
      for (let i = cx - r; i <= cx + r; i++) {
        if (i < 1 || i >= GX - 1) continue;
        const dx = (i - gx) / radius, dy = (j - gy) / radius;
        const d2 = dx * dx + dy * dy;
        if (d2 < 1) {
          const w = Math.exp(-d2 * 2.4);
          gu[j * GX + i] += vx * w; gv[j * GX + i] += vy * w;
        }
      }
    }
  }

  function stepGrid(d) {
    // diffuse + decay velocity grid
    for (let j = 1; j < GY - 1; j++) {
      for (let i = 1; i < GX - 1; i++) {
        const k = j * GX + i;
        const lu = (gu[k - 1] + gu[k + 1] + gu[k - GX] + gu[k + GX]) * 0.25;
        const lv = (gv[k - 1] + gv[k + 1] + gv[k - GX] + gv[k + GX]) * 0.25;
        tu[k] = (gu[k] * 0.78 + lu * 0.22) * Math.pow(0.955, d);
        tv[k] = (gv[k] * 0.78 + lv * 0.22) * Math.pow(0.955, d);
      }
    }
    for (let k = 0; k < gu.length; k++) { gu[k] = Math.max(-420, Math.min(420, tu[k])); gv[k] = Math.max(-420, Math.min(420, tv[k])); }
  }

  function sampleGrid(x, y) {
    const gx = Math.max(0, Math.min(GX - 1.001, (x / W) * GX - 0.5));
    const gy = Math.max(0, Math.min(GY - 1.001, (y / H) * GY - 0.5));
    const ix = gx | 0, iy = gy | 0, fx = gx - ix, fy = gy - iy;
    const k = iy * GX + ix;
    const u0 = gu[k] * (1 - fx) + gu[k + 1] * fx;
    const u1 = gu[k + GX] * (1 - fx) + gu[k + GX + 1] * fx;
    const v0 = gv[k] * (1 - fx) + gv[k + 1] * fx;
    const v1 = gv[k + GX] * (1 - fx) + gv[k + GX + 1] * fx;
    return [u0 * (1 - fy) + u1 * fy, v0 * (1 - fy) + v1 * fy];
  }

  /* ---- 2) Nebula gas clouds (soft ellipses stretched along flow direction) ---- */
  // Cosmic palette: deep indigo-blue, rich violet, dusty rose, cool teal-blue, warm nebula gold
  const mistPal = [[58, 74, 152], [104, 82, 162], [138, 96, 142], [52, 106, 138], [142, 114, 88]];
  const mistSprites = mistPal.map(([r, g, b]) => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, `rgba(${r},${g},${b},0.26)`);
    gr.addColorStop(0.32, `rgba(${r},${g},${b},0.13)`);
    gr.addColorStop(0.68, `rgba(${r},${g},${b},0.035)`);
    gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    return c;
  });

  const M_N = 150;
  const mx = new Float32Array(M_N), my = new Float32Array(M_N), msz = new Float32Array(M_N), mci = new Uint8Array(M_N);
  for (let i = 0; i < M_N; i++) {
    msz[i] = 95 + Math.random() * 135;
    mci[i] = i % 5;
  }

  /* ---- 3) Stardust grains (silky smooth segments, batched by color) ---- */
  const starRgb = ['214,206,246', '244,214,226', '188,216,242', '240,222,186', '236,238,250'];
  const S_N = 1650;
  const sx = new Float32Array(S_N), sy = new Float32Array(S_N);
  const svx = new Float32Array(S_N), svy = new Float32Array(S_N);
  const ssz = new Float32Array(S_N), sci = new Uint8Array(S_N), sph = new Float32Array(S_N);
  for (let i = 0; i < S_N; i++) {
    ssz[i] = 1.05 + Math.random() * 1.35;
    sci[i] = i % 5; sph[i] = Math.random() * 100;
  }

  let W = 1, H = 1, BW = 1, BH = 1, lcx = 720, lcy = 440, lrx = 260, lry = 190;

  function lilyCenter() {
    const ir = intro.getBoundingClientRect();
    const bc = document.getElementById('bloomCanvas') || document.getElementById('daylily');
    if (bc) {
      const r = bc.getBoundingClientRect();
      lcx = (r.left - ir.left) + r.width * 0.5;
      lcy = (r.top - ir.top) + r.height * 0.47;
      lrx = r.width * 0.30; lry = r.height * 0.30;
    }
  }

  function seedClouds() {
    for (let i = 0; i < M_N; i++) {
      if (i < M_N * 0.45) {
        const a = Math.random() * Math.PI * 2, rr = 0.25 + Math.random() * 2.4;
        mx[i] = lcx + Math.cos(a) * lrx * rr * 1.35;
        my[i] = lcy + Math.sin(a) * lry * rr * 1.2;
      } else {
        mx[i] = Math.random() * W; my[i] = Math.random() * H;
      }
    }
    for (let i = 0; i < S_N; i++) {
      if (i < S_N * 0.38) {
        const a = Math.random() * Math.PI * 2, rr = 0.45 + Math.random() * 2.2;
        sx[i] = lcx + Math.cos(a) * lrx * rr * 1.25;
        sy[i] = lcy + Math.sin(a) * lry * rr * 1.15;
      } else {
        sx[i] = Math.random() * W; sy[i] = Math.random() * H;
      }
      svx[i] = 0; svy[i] = 0;
    }
  }

  function resize() {
    const r = intro.getBoundingClientRect();
    const newW = Math.max(1, Math.round(r.width)), newH = Math.max(1, Math.round(r.height));
    const oldW = W, oldH = H;
    W = newW; H = newH;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    for (const c of [mistCanvas, canvas]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    BW = Math.max(2, Math.round(W * 0.16)); BH = Math.max(2, Math.round(H * 0.16));
    buf.width = BW; buf.height = BH;
    bctx.setTransform(BW / W, 0, 0, BH / H, 0, 0);
    lilyCenter();
    if (!window.__sdSeeded) {
      seedClouds(); window.__sdSeeded = true;
    } else {
      const fx = W / Math.max(1, oldW), fy = H / Math.max(1, oldH);
      for (let i = 0; i < S_N; i++) { sx[i] *= fx; sy[i] *= fy; }
      for (let i = 0; i < M_N; i++) { mx[i] *= fx; my[i] *= fy; }
    }
    staticDrawn = false;
  }

  const mouse = { x: -999, y: -999, vx: 0, vy: 0, active: false, lastT: 0 };
  window.addEventListener('pointermove', e => {
    if (intro.hidden) return;
    const r = intro.getBoundingClientRect();
    const nx = e.clientX - r.left, ny = e.clientY - r.top;
    if (nx < -40 || ny < -40 || nx > r.width + 40 || ny > r.height + 40) { mouse.active = false; return; }
    const now = performance.now();
    const dtEv = mouse.lastT ? Math.max(0.006, Math.min(0.05, (now - mouse.lastT) / 1000)) : 0.0167;
    if (mouse.active) {
      const ivx = Math.max(-1400, Math.min(1400, (nx - mouse.x) / dtEv));
      const ivy = Math.max(-1400, Math.min(1400, (ny - mouse.y) / dtEv));
      mouse.vx = mouse.vx * 0.35 + ivx * 0.65;
      mouse.vy = mouse.vy * 0.35 + ivy * 0.65;
      splat(nx, ny, mouse.vx * 0.45, mouse.vy * 0.45, 3.2);
    }
    mouse.x = nx; mouse.y = ny; mouse.lastT = now; mouse.active = true;
  }, { passive: true });
  intro.addEventListener('pointerleave', () => { mouse.active = false; }, { passive: true });
  intro.addEventListener('pointerdown', e => {
    const r = intro.getBoundingClientRect();
    const px = e.clientX - r.left, py = e.clientY - r.top;
    // Radial shockwave ring impulse into fluid field
    for (let k = 0; k < 48; k++) {
      const a = (k / 48) * Math.PI * 2;
      splat(px + Math.cos(a) * 70, py + Math.sin(a) * 70, Math.cos(a) * 24, Math.sin(a) * 24, 1.8);
    }
    for (let i = 0; i < S_N; i++) {
      const dx = sx[i] - px, dy = sy[i] - py, dd = Math.hypot(dx, dy) + 0.1;
      if (dd < 300) {
        const imp = (1 - dd / 300) * 1150;
        svx[i] += (dx / dd) * imp; svy[i] += (dy / dd) * imp;
      }
    }
  }, { passive: true });

  function curlVel(x, y, t) {
    // Divergence-free stream function gradient -> incompressible swirling currents (no clumping)
    const s = 0.0024;
    const e = 8;
    const psi = (px, py) =>
      Math.sin(px * s + t * 0.16) * Math.cos(py * s * 1.2 - t * 0.12) * 1.4 +
      Math.sin((px + py) * s * 0.7 + t * 0.1) * 0.8;
    const dPsiDy = (psi(x, y + e) - psi(x, y - e)) / (2 * e);
    const dPsiDx = (psi(x + e, y) - psi(x - e, y)) / (2 * e);
    return [dPsiDy * 4600, -dPsiDx * 4600];
  }

  function drawNebula() {
    bctx.globalCompositeOperation = 'lighter';
    bctx.clearRect(0, 0, W, H);
    for (let i = 0; i < M_N; i++) {
      const s = msz[i];
      // Stretch cloud along its motion vector into wispy filament shapes
      const sp = Math.hypot(svxM[i], svyM[i]);
      const ang = sp > 0.4 ? Math.atan2(svyM[i], svxM[i]) : i * 0.7;
      const stretch = Math.min(2.3, 1.35 + sp * 0.045);
      bctx.save();
      bctx.translate(mx[i], my[i]);
      bctx.rotate(ang);
      bctx.scale(stretch, 1 / Math.sqrt(stretch));
      bctx.globalAlpha = 0.56;
      bctx.drawImage(mistSprites[mci[i]], -s, -s, s * 2, s * 2);
      bctx.restore();
    }
    mctx.globalCompositeOperation = 'source-over';
    mctx.clearRect(0, 0, W, H);
    mctx.imageSmoothingEnabled = true;
    mctx.imageSmoothingQuality = 'high';
    mctx.drawImage(buf, 0, 0, W, H);
  }

  // Track cloud smoothed velocities for filament orientation
  const svxM = new Float32Array(M_N), svyM = new Float32Array(M_N);

  let running = false, rafId = 0, lastT = 0, clock = 0, staticDrawn = false, frameCount = 0;

  function stepSim(dt) {
    const d = Math.min(2.0, Math.max(0.25, dt * 60)), t = clock;
    stepGrid(d);
    // Clamp & frame-rate-independent grid decay in px/s
    for (let k = 0; k < gu.length; k++) {
      gu[k] = Math.max(-420, Math.min(420, gu[k] * Math.pow(0.962, d)));
      gv[k] = Math.max(-420, Math.min(420, gv[k] * Math.pow(0.962, d)));
    }
    const mAge = mouse.active ? (performance.now() - mouse.lastT) / 1000 : 99;
    const mLive = Math.max(0, 1 - mAge / 0.42);
    const mCurVx = Math.max(-1700, Math.min(1700, mouse.vx)) * mLive;
    const mCurVy = Math.max(-1700, Math.min(1700, mouse.vy)) * mLive;
    const R_PART = 195;

    // Nebula gas: continuous autonomous drift + fluid pointer wakes
    for (let i = 0; i < M_N; i++) {
      const x = mx[i], y = my[i];
      const cv = curlVel(x, y, t);
      const gv2 = sampleGrid(x, y);
      const ox = x - lcx, oy = y - lcy, od = Math.hypot(ox, oy) + 1;
      const swirl = Math.exp(-od / (lrx * 1.7)) * 16;
      let mpvx = 0, mpvy = 0;
      if (mLive > 0.01) {
        const mdx = x - mouse.x, mdy = y - mouse.y, md = Math.hypot(mdx, mdy) + 0.1, MR = 240;
        if (md < MR) { const f = 1 - md / MR; mpvx = (mdx / md) * f * f * 130 * mLive; mpvy = (mdy / md) * f * f * 130 * mLive; }
      }
      const vx = cv[0] * 1.8 + Math.sin(t * 0.14 + i) * 9 + gv2[0] * 0.9 + (-oy / od) * swirl + mpvx;
      const vy = cv[1] * 1.8 - 5 + Math.cos(t * 0.12 + i * 0.7) * 8 + gv2[1] * 0.9 + (ox / od) * swirl + mpvy;
      mx[i] += vx * dt; my[i] += vy * dt;
      svxM[i] = svxM[i] * Math.pow(0.85, d) + vx * (1 - Math.pow(0.85, d));
      svyM[i] = svyM[i] * Math.pow(0.85, d) + vy * (1 - Math.pow(0.85, d));
      const pad = msz[i] * 1.4;
      if (mx[i] < -pad) mx[i] = W + pad; if (mx[i] > W + pad) mx[i] = -pad;
      if (my[i] < -pad) my[i] = H + pad; if (my[i] > H + pad) my[i] = -pad;
    }

    // Stardust: always levitating & drifting; strong local "parting" field under cursor
    const kAmb = 1 - Math.pow(0.91, d), kPart = 1 - Math.pow(0.80, d);
    for (let i = 0; i < S_N; i++) {
      const x = sx[i], y = sy[i];
      const cv = curlVel(x, y, t);
      const gv2 = sampleGrid(x, y);
      const ox = x - lcx, oy = y - lcy, od = Math.hypot(ox, oy) + 1;
      const band = Math.exp(-od / (lrx * 2.2));
      const swirl = band * 26;
      const conf = od > lrx * 3.5 ? (od - lrx * 3.5) * 0.45 : 0;
      const floatX = Math.sin(t * 0.95 + sph[i]) * 18 + Math.cos(t * 0.52 + sph[i] * 1.7) * 10;
      const floatY = -18 - Math.cos(t * 0.85 + sph[i] * 1.2) * 14 + Math.sin(t * 0.4 + sph[i]) * 8;
      let pvx = 0, pvy = 0, inField = false;
      if (mLive > 0.005) {
        const mdx = x - mouse.x, mdy = y - mouse.y, md = Math.hypot(mdx, mdy) + 0.1;
        if (md < R_PART) {
          inField = true;
          const f = 1 - md / R_PART;
          const push = Math.pow(f, 1.35) * 820 * mLive;
          const eddy = f * 115 * mLive;
          pvx = (mdx / md) * push + (-mdy / md) * eddy + mCurVx * 0.36 * f;
          pvy = (mdy / md) * push + (mdx / md) * eddy + mCurVy * 0.36 * f;
        }
      }
      const tvx = cv[0] * 5.2 + floatX + gv2[0] * 1.05 + (-oy / od) * swirl - (ox / od) * conf + pvx;
      const tvy = cv[1] * 5.2 + floatY + gv2[1] * 1.05 + (ox / od) * swirl - (oy / od) * conf + pvy;
      const ks = inField ? kPart : kAmb;
      svx[i] += (tvx - svx[i]) * ks;
      svy[i] += (tvy - svy[i]) * ks;
      sx[i] += svx[i] * dt; sy[i] += svy[i] * dt;
      if (sx[i] < -20) sx[i] = W + 16; if (sx[i] > W + 20) sx[i] = -16;
      if (sy[i] < -20) sy[i] = H + 16; if (sy[i] > H + 20) sy[i] = -16;
    }
  }

  function render() {
    drawNebula();
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round';
    ctx.globalCompositeOperation = 'source-over';
    // Batched silky motion trails by color (5 stroke calls total)
    for (let c = 0; c < 5; c++) {
      ctx.beginPath();
      for (let i = c; i < S_N; i += 5) {
        const tx = sx[i] - Math.max(-13, Math.min(13, svx[i] * 0.045)), ty = sy[i] - Math.max(-13, Math.min(13, svy[i] * 0.045));
        ctx.moveTo(tx, ty);
        ctx.lineTo(sx[i] + 0.4, sy[i] + 0.4);
      }
      ctx.strokeStyle = `rgba(${starRgb[c]},0.26)`;
      ctx.lineWidth = 1.15;
      ctx.stroke();
    }
    // Batched bright cores (5 fill calls)
    ctx.globalCompositeOperation = 'source-over';
    for (let c = 0; c < 5; c++) {
      ctx.beginPath();
      for (let i = c; i < S_N; i += 5) {
        const r = ssz[i] * 0.82;
        ctx.moveTo(sx[i] + r, sy[i]);
        ctx.rect(sx[i] - r, sy[i] - r, r * 1.8, r * 1.8);
      }
      ctx.fillStyle = `rgba(${starRgb[c]},0.78)`;
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  function drawStatic() {
    if (staticDrawn) return;
    staticDrawn = true;
    render();
  }

  function frame(now) {
    if (!running) return;
    rafId = requestAnimationFrame(frame);
    if (paused()) { drawStatic(); return; }
    staticDrawn = false;
    frameCount++;
    const dt = Math.min(0.04, Math.max(0.005, (now - (lastT || now)) / 1000));
    lastT = now; clock += dt;
    stepSim(dt);
    render();
  }

  function start() {
    cancelAnimationFrame(rafId);
    running = true; lastT = 0;
    if (paused()) { staticDrawn = false; drawStatic(); return; }
    rafId = requestAnimationFrame(frame);
  }

  function visible() { return !intro.hidden; }

  function setActive(on) {
    if (on) {
      mistCanvas.style.display = 'block';
      canvas.style.display = 'block';
      lilyCenter();
      if (!running) {
        running = true;
        if (!paused()) { clock += 0.016; stepSim(0.016); }
        render();
        lastT = 0;
        if (!paused()) rafId = requestAnimationFrame(frame);
      }
    } else if (running) {
      running = false;
      cancelAnimationFrame(rafId);
    }
  }

  function isOpeningReady() {
    return !intro.hidden;
  }

  let syncRaf = 0;
  function sync() {
    if (syncRaf) return;
    syncRaf = requestAnimationFrame(() => {
      syncRaf = 0;
      const want = !intro.hidden;
      if (want && !running) setActive(true);
      else if (!want && running) setActive(false);
    });
  }

  new MutationObserver(sync).observe(intro, { attributes: true, attributeFilter: ['hidden'] });
  const motionBtn = document.getElementById('flowerMotion');
  if (motionBtn) motionBtn.addEventListener('click', () => setTimeout(() => { if (paused()) { running = false; cancelAnimationFrame(rafId); drawStatic(); } else if (!running && !intro.hidden) setActive(true); }, 40));
  if (reducedMq.addEventListener) reducedMq.addEventListener('change', () => { running = false; cancelAnimationFrame(rafId); setActive(true); });

  window.__stardustDebug = {
    getFrames: () => frameCount,
    particleCount: S_N + M_N,
    sample: () => Array.from({ length: 40 }, (_, k) => [Math.round(sx[k]), Math.round(sy[k])]),
    countNear: (cx, cy, r) => { let n = 0; for (let i = 0; i < S_N; i++) if (Math.hypot(sx[i] - cx, sy[i] - cy) <= r) n++; return n; }
  };
  resize();
  setActive(true);
})();
