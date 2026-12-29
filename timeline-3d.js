/* Hazel Xu · 3D logo internship cards (ByteDance first) with sculptural 3-zone layout, hover depth & flip
   Original #experienceRail stays hidden as live bilingual data source. */
(() => {
  'use strict';
  const rail = document.getElementById('experienceRail');
  const expSec = document.getElementById('experience');
  if (!rail || !expSec) return;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const isEn = () => document.documentElement.lang === 'en';

  rail.classList.add('es-source-hidden');

  const wrap = document.createElement('div');
  wrap.className = 't3-wrap';
  wrap.id = 'exp3dWrap';
  wrap.innerHTML = `
    <div class="t3-scroll"><div class="t3-track"></div></div>
    <p class="t3-hint"></p>
  `;
  rail.insertAdjacentElement('afterend', wrap);

  const scroller = $('.t3-scroll', wrap);
  const track = $('.t3-track', wrap);
  const hint = $('.t3-hint', wrap);
  let curIdx = 0;

  const meta = [
    { logo: 'img/logos/bytedance.png', cls: 'lg-bd', name: 'ByteDance', aura: 'rgba(82, 118, 232, 0.15)', accent: '#2b4fc2', tag: ['产品市场', 'Product Mkt'], sub: ['飞书与豆包工作', 'Feishu · Doubao'], kws: [['三城大会', '品牌联名', '冷启动'], ['Summits', 'Collabs', 'Cold Start']] },
    { logo: 'img/logos/xiaohongshu.png', cls: 'lg-xhs', name: '小红书', aura: 'rgba(232, 76, 106, 0.12)', accent: '#c72c46', tag: ['AI 增长运营', 'AI Growth'], sub: null, kws: [['MUSE 增长', 'Vibe Coding', 'NPS 91'], ['MUSE', 'Vibe Coding', 'NPS 91']] },
    { logo: 'img/logos/haier.png', cls: 'lg-haier', name: '海尔集团', aura: 'rgba(56, 146, 214, 0.12)', accent: '#1d6ea8', tag: ['用户运营', 'User Ops'], sub: null, kws: [['培育课程', '出海课程', '满意度 4.8'], ['Courses', 'Going Global', '4.8 CSAT']] },
    { logo: 'img/logos/chinadaily.png', cls: 'lg-cd', name: '中国日报', aura: 'rgba(74, 102, 172, 0.11)', accent: '#304a84', tag: ['国际传播', 'Global Comms'], sub: ['专题策划组', 'Special Features'], kws: [['英文专题', '35 期落地', '海外增长'], ['Features', '35 Stories', 'Overseas']] },
    { logo: 'img/logos/peoplecn.png', cls: 'lg-ppl', name: '人民网', aura: 'rgba(206, 62, 66, 0.11)', accent: '#b33337', tag: ['新闻采写', 'Journalism'], sub: ['经济民生采访部', 'Economic Desk'], kws: [['40+ 署名稿', '千万阅读', '民生报道'], ['40+ Bylines', '10M+ Reads', 'Livelihood']] }
  ];

  function openArchive() {
    const a = document.getElementById('worksArchive');
    if (!a) return;
    a.hidden = false;
    a.removeAttribute('hidden');
    setTimeout(() => a.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
  }

  function readData() {
    return $$('.tl-item', rail).map(el => {
      const q = s => { const n = el.querySelector(s); return n ? n.textContent.trim() : ''; };
      return {
        date: q('.date'), org: q('h3'), role: q('.exp-role'),
        mStrong: q('.tl-metric strong'), mSpan: q('.tl-metric span'), sum: q('details p')
      };
    });
  }

  function render(preserveIdx) {
    const data = readData();
    const n = data.length;
    if (!n) return;
    curIdx = Math.max(0, Math.min(n - 1, curIdx));
    const en = isEn();
    track.innerHTML = data.map((d, i) => {
      const m = meta[i] || { logo: 'img/logos/bytedance.png', cls: '', name: d.org, aura: 'rgba(140,110,200,0.1)', accent: '#5e4b96', tag: ['实习经历', 'Internship'], sub: null, kws: [['产品', '增长', '传播'], ['Product', 'Growth', 'Media']] };
      const cta = i === 0
        ? `<button type="button" class="t3-case-btn" data-t3-case="launch">${en ? 'Launch case' : '代表案例'} <span aria-hidden="true">↗</span></button>`
        : `<button type="button" class="t3-case-btn t3-alt" data-t3-archive="1">${en ? 'Full archive' : '完整档案'} <span aria-hidden="true">↗</span></button>`;
      const parts = d.org.split(' · ');
      const orgMain = i === 0 ? (en ? 'ByteDance' : '字节跳动') : parts[0];
      const orgSub = m.sub ? (en ? m.sub[1] : (parts[1] || m.sub[0])) : '';
      const kws = (m.kws[en ? 1 : 0] || m.kws[0]).map(k => `<span>${esc(k)}</span>`).join('');
      return `<div class="t3-col" data-i="${i}" style="--aura:${m.aura}; --acc:${m.accent}; --i:${i}">
        <div class="t3-node"><span class="t3-date">${esc(d.date)}</span><i class="t3-dot" aria-hidden="true"></i></div>
        <div class="t3-card${i === curIdx ? ' is-current' : ''}" role="button" tabindex="0" aria-expanded="false" aria-label="${esc(orgMain + ' · ' + d.role)}">
          <div class="t3-flip">
            <div class="t3-face t3-front">
              <div class="t3-band ${m.cls}">
                <span class="t3-idx">0${i + 1}</span><span class="t3-cap">${esc(en ? m.tag[1] : m.tag[0])}</span>
                <img class="t3-logo-main" src="${m.logo}" alt="${esc(m.name)}" loading="lazy" draggable="false">
              </div>
              <div class="t3-body">
                <div class="t3-org-row"><h3 class="t3-org">${esc(orgMain)}</h3>${orgSub ? `<span class="t3-org-sub">${esc(orgSub)}</span>` : ''}</div>
                <p class="t3-role">${esc(d.role)}</p>
                <div class="t3-kws">${kws}</div>
                <p class="t3-brief">${esc(d.sum)}</p>
              </div>
              <div class="t3-metric-bar">
                <div class="t3-metric"><strong>${esc(d.mStrong)}</strong><span>${esc(d.mSpan)}</span></div>
                <span class="t3-flip-ico" aria-hidden="true">↻</span>
              </div>
            </div>
            <div class="t3-face t3-back" aria-hidden="true">
              <div class="t3-back-head">
                <img src="${m.logo}" alt="" class="t3-mini-logo ${m.cls}" loading="lazy">
                <button type="button" class="t3-back-close" aria-label="${en ? 'Flip back' : '翻回正面'}">↺</button>
              </div>
              <p class="t3-back-org">${esc(orgMain)}</p>
              <p class="t3-back-role">${esc(d.role)}</p>
              <div class="t3-back-body"><p>${esc(d.sum)}</p></div>
              <div class="t3-back-foot">${cta}<a href="#works" class="t3-back-link">${en ? 'Works' : '作品集'} ↗</a></div>
            </div>
          </div>
        </div>
      </div>`;
    }).join('');
    const narrow = window.innerWidth <= 600;
    hint.textContent = narrow
      ? (en ? 'Swipe · Tap a card to flip for details' : '左右滑动浏览 · 点击卡片翻转查看职责')
      : (en ? 'Drag or use arrows to explore · Hover for depth · Click a card to flip' : '左右拖动或使用箭头浏览 · 悬停感受立体层次 · 点击卡片翻转详情');

    $$('.t3-card', track).forEach(card => {
      card.addEventListener('pointermove', e => {
        if (e.pointerType === 'touch') return;
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty('--trx', (-py * 9).toFixed(2) + 'deg');
        card.style.setProperty('--try', (px * 11).toFixed(2) + 'deg');
        card.style.setProperty('--gx', ((px + 0.5) * 100).toFixed(1) + '%');
        card.style.setProperty('--gy', ((py + 0.5) * 100).toFixed(1) + '%');
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--trx', '0deg');
        card.style.setProperty('--try', '0deg');
      });
    });
    if (preserveIdx) applyCurrent(false);
  }

  function applyCurrent(scrollTo) {
    const cards = $$('.t3-card', track);
    cards.forEach((c, i) => c.classList.toggle('is-current', i === curIdx));
    if (scrollTo && cards[curIdx]) {
      const c = cards[curIdx];
      const targetLeft = c.offsetLeft - (scroller.clientWidth - c.offsetWidth) / 2;
      if (scroller.scrollWidth > scroller.clientWidth + 4) scroller.scrollTo({ left: targetLeft, behavior: 'smooth' });
    }
  }

  function toggleFlip(card, force) {
    const inner = $('.t3-flip', card);
    const back = $('.t3-back', card);
    const next = typeof force === 'boolean' ? force : !inner.classList.contains('is-flipped');
    $$('.t3-card', track).forEach(other => {
      if (other !== card) {
        const oi = $('.t3-flip', other), ob = $('.t3-back', other);
        oi.classList.remove('is-flipped');
        other.setAttribute('aria-expanded', 'false');
        if (ob) ob.setAttribute('aria-hidden', 'true');
      }
    });
    inner.classList.toggle('is-flipped', next);
    card.setAttribute('aria-expanded', next ? 'true' : 'false');
    if (back) back.setAttribute('aria-hidden', next ? 'false' : 'true');
  }

  let moved = 0, downX = 0, startLeft = 0, pressing = false, suppressNext = false;
  scroller.addEventListener('pointerdown', e => {
    if (e.target.closest('button:not(.t3-card), a')) return;
    pressing = true; moved = 0; downX = e.clientX; startLeft = scroller.scrollLeft;
  });
  window.addEventListener('pointermove', e => {
    if (!pressing) return;
    const dx = e.clientX - downX;
    moved = Math.max(moved, Math.abs(dx));
    if (moved > 8 && scroller.scrollWidth > scroller.clientWidth + 4) {
      scroller.scrollLeft = startLeft - dx;
    }
  }, { passive: true });
  window.addEventListener('pointerup', () => {
    if (pressing && moved > 8) { suppressNext = true; setTimeout(() => { suppressNext = false; }, 80); }
    pressing = false;
  }, { passive: true });

  wrap.addEventListener('click', e => {
    if (suppressNext) { suppressNext = false; e.preventDefault(); return; }
    const caseBtn = e.target.closest('[data-t3-case]');
    if (caseBtn) {
      e.stopPropagation();
      const proxy = document.querySelector(`#works [data-open="${caseBtn.dataset.t3Case}"]`) || document.querySelector('#works [data-open]');
      if (proxy) proxy.click();
      return;
    }
    if (e.target.closest('[data-t3-archive]')) {
      e.stopPropagation();
      openArchive();
      return;
    }
    if (e.target.closest('.t3-back-close')) {
      const c = e.target.closest('.t3-card');
      if (c) toggleFlip(c, false);
      e.stopPropagation();
      return;
    }
    if (e.target.closest('a')) return;
    const card = e.target.closest('.t3-card');
    if (card) {
      curIdx = Number(card.closest('.t3-col').dataset.i) || 0;
      applyCurrent(false);
      toggleFlip(card);
    }
  });

  wrap.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('t3-card')) {
      e.preventDefault();
      toggleFlip(e.target);
    } else if (e.key === 'Escape') {
      $$('.t3-flip.is-flipped', wrap).forEach(f => toggleFlip(f.closest('.t3-card'), false));
    }
  });

  const prev = $('#expPrev'), next = $('#expNext');
  if (prev) prev.addEventListener('click', () => { curIdx = Math.max(0, curIdx - 1); applyCurrent(true); });
  if (next) next.addEventListener('click', () => { curIdx = Math.min(readData().length - 1, curIdx + 1); applyCurrent(true); });

  const laneCount = document.getElementById('laneCount');
  if (laneCount) {
    laneCount.setAttribute('role', 'link');
    laneCount.setAttribute('tabindex', '0');
    laneCount.classList.add('t3-archive-link');
    laneCount.addEventListener('click', openArchive);
    laneCount.addEventListener('keydown', e => { if (e.key === 'Enter') openArchive(); });
  }

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      if (entries.some(en => en.isIntersecting)) { wrap.classList.add('is-inview'); io.disconnect(); }
    }, { threshold: 0.12 });
    io.observe(wrap);
  } else {
    wrap.classList.add('is-inview');
  }

  let moT = 0;
  new MutationObserver(() => {
    clearTimeout(moT);
    moT = setTimeout(() => render(true), 25);
  }).observe(rail, { childList: true });

  render(false);
})();
