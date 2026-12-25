/**
 * SafeCity AI — Global Visual Polish & Micro-Interactions (js/fx/fx-core.js)
 * DESIGN/MOTION ONLY: never modifies app logic, storage, or form payloads.
 * Strictly honors prefers-reduced-motion and keeps all decorative layers non-interactive.
 */

const prefersReduced =
  window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isDesktopFine =
  window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

export function detectQualityTier() {
  const mobile = window.innerWidth <= 860 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const mem = navigator.deviceMemory || 4;
  const cores = navigator.hardwareConcurrency || 4;
  if (mobile || mem <= 2 || cores <= 2) return 'LOW';
  if (mem >= 8 && cores >= 6) return 'HIGH';
  return 'MEDIUM';
}

/* 1. Top scroll-progress bar */
function initScrollProgress() {
  if (document.getElementById('sc-scroll-progress')) return;
  const bar = document.createElement('div');
  bar.id = 'sc-scroll-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);

  const update = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    bar.style.width = `${Math.min(100, Math.max(0, (window.scrollY / max) * 100)).toFixed(2)}%`;
  };
  window.addEventListener('scroll', update, { passive: true });
  update();
}

/* 2. Lenis smooth scroll (disabled with reduced motion & on touch devices/3D story) */
async function initLenis() {
  if (prefersReduced || document.body.classList.contains('htu-page')) return;
  try {
    const mod = await import('https://cdn.jsdelivr.net/npm/lenis@1.1.18/dist/lenis.mjs');
    const Lenis = mod.default || mod.Lenis;
    if (!Lenis) return;
    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      touchMultiplier: 1.2
    });
    window.__scLenis = lenis;
    let rafId;
    function raf(time) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && rafId) { cancelAnimationFrame(rafId); rafId = null; }
      else if (!document.hidden && !rafId) rafId = requestAnimationFrame(raf);
    });
  } catch (e) {
    // Graceful fallback to native scrolling
  }
}

/* 3. Navbar shrink on scroll + sliding active pill indicator */
function initNavbarFX() {
  const nav = document.querySelector('.navbar');
  if (!nav) return;

  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 24);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const ul = nav.querySelector('.nav-links');
  if (!ul || !isDesktopFine) return;
  const pill = document.createElement('span');
  pill.className = 'sc-nav-pill';
  pill.setAttribute('aria-hidden', 'true');
  ul.appendChild(pill);

  const links = Array.from(ul.querySelectorAll('.nav-link'));
  const active = ul.querySelector('.nav-link.active');

  function moveTo(el) {
    if (!el) { pill.style.opacity = '0'; return; }
    const ur = ul.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    pill.style.width = `${er.width}px`;
    pill.style.transform = `translate3d(${er.left - ur.left}px, -50%, 0)`;
    pill.style.opacity = '1';
  }

  requestAnimationFrame(() => moveTo(active));
  window.addEventListener('resize', () => moveTo(active), { passive: true });
  links.forEach((a) => {
    a.addEventListener('mouseenter', () => moveTo(a));
  });
  ul.addEventListener('mouseleave', () => moveTo(active));
}

/* 4. Soft teal desktop cursor glow + card spotlight */
function initCursorEffects() {
  if (prefersReduced || !isDesktopFine) return;
  const glow = document.createElement('div');
  glow.id = 'sc-cursor-glow';
  glow.setAttribute('aria-hidden', 'true');
  document.body.appendChild(glow);
  document.body.classList.add('sc-has-cursor');

  let tx = -9999, ty = -9999, cx = -9999, cy = -9999;
  let rafOn = false;
  function tick() {
    cx += (tx - cx) * 0.14;
    cy += (ty - cy) * 0.14;
    glow.style.transform = `translate3d(${cx - 210}px, ${cy - 210}px, 0)`;
    if (Math.hypot(tx - cx, ty - cy) > 0.5) requestAnimationFrame(tick);
    else rafOn = false;
  }

  window.addEventListener('pointermove', (e) => {
    tx = e.clientX; ty = e.clientY;
    if (!rafOn) { rafOn = true; requestAnimationFrame(tick); }

    const card = e.target.closest?.('.card, .card-interactive, .stat-card');
    if (card) {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    }
  }, { passive: true });
}

/* 5. Button magnetic hover + press ripple + purely visual submit spinner */
function initButtonFX() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest?.('.btn');
    if (!btn || btn.disabled) return;
    if (prefersReduced) return;
    const r = btn.getBoundingClientRect();
    const rip = document.createElement('span');
    rip.className = 'sc-ripple';
    const size = Math.max(r.width, r.height);
    rip.style.width = rip.style.height = `${size}px`;
    rip.style.left = `${e.clientX - r.left - size / 2}px`;
    rip.style.top = `${e.clientY - r.top - size / 2}px`;
    btn.appendChild(rip);
    setTimeout(() => rip.remove(), 600);
  }, { passive: true });

  if (isDesktopFine && !prefersReduced) {
    document.querySelectorAll('.btn-primary, .btn-danger').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.1;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.12;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      }, { passive: true });
      btn.addEventListener('pointerleave', () => { btn.style.transform = ''; }, { passive: true });
    });
  }

  // Visual loading spinner on form submit (auto-clears after 1.6s so it never sticks)
  document.addEventListener('submit', (e) => {
    const btn = e.target.querySelector?.('button[type="submit"], .btn-primary');
    if (!btn || btn.classList.contains('is-submitting')) return;
    btn.classList.add('is-submitting');
    setTimeout(() => btn.classList.remove('is-submitting'), 1600);
  }, { passive: true });
}

/* 6. Toast glass progress bar */
function initToastProgress() {
  const observer = new MutationObserver((muts) => {
    muts.forEach((m) => {
      m.addedNodes.forEach((n) => {
        if (n.nodeType === 1 && n.classList?.contains('toast') && !n.querySelector('.sc-toast-bar')) {
          const bar = document.createElement('span');
          bar.className = 'sc-toast-bar';
          bar.setAttribute('aria-hidden', 'true');
          n.appendChild(bar);
        }
      });
    });
  });
  observer.observe(document.body, { childList: true, subtree: true });
}

/* 7. Split-word headline animation */
function initSplitWords() {
  if (prefersReduced) return;
  document.querySelectorAll('[data-split-words]').forEach((el) => {
    if (el.dataset.splitDone) return;
    el.dataset.splitDone = '1';
    let idx = 0;
    const walk = (node) => {
      if (node.nodeType === 3) {
        const parts = node.textContent.split(/(\s+)/);
        const frag = document.createDocumentFragment();
        parts.forEach((p) => {
          if (!p) return;
          if (/^\s+$/.test(p)) {
            frag.appendChild(document.createTextNode(p));
          } else {
            const w = document.createElement('span');
            w.className = 'sc-word';
            const inner = document.createElement('span');
            inner.textContent = p;
            inner.style.setProperty('--wd', `${idx * 55}ms`);
            idx++;
            w.appendChild(inner);
            frag.appendChild(w);
          }
        });
        node.parentNode.replaceChild(frag, node);
      } else if (node.nodeType === 1 && node.tagName !== 'BR') {
        Array.from(node.childNodes).forEach(walk);
      }
    };
    Array.from(el.childNodes).forEach(walk);
  });
}

/* 8. Home: Interactive "Try the safety score" demo widget (exact 7-factor weights) */
function initHomeScoreWidget() {
  const widget = document.getElementById('sc-score-widget');
  if (!widget) return;
  const sLight = document.getElementById('sc-w-light');
  const sCrowd = document.getElementById('sc-w-crowd');
  const sRoad = document.getElementById('sc-w-road');
  const sHelp = document.getElementById('sc-w-help');
  const numEl = document.getElementById('sc-w-score');
  const labelEl = document.getElementById('sc-w-label');
  const arc = document.getElementById('sc-w-arc');
  const CIRC = 2 * Math.PI * 72; // r=72

  function recalc() {
    const l = Number(sLight?.value ?? 78);
    const c = Number(sCrowd?.value ?? 65);
    const r = Number(sRoad?.value ?? 72);
    const h = Number(sHelp?.value ?? 84);
    // Exact weights from about.html: Lighting 20%, Crowd 15%, Incident 25% (fixed demo 72),
    // Help 15%, Time 10% (fixed demo 65), Road 10%, Community 5% (fixed demo 70)
    const score = (l * 0.20) + (c * 0.15) + (72 * 0.25) + (h * 0.15) + (65 * 0.10) + (r * 0.10) + (70 * 0.05);
    if (document.getElementById('sc-wv-light')) document.getElementById('sc-wv-light').textContent = `${l}`;
    if (document.getElementById('sc-wv-crowd')) document.getElementById('sc-wv-crowd').textContent = `${c}`;
    if (document.getElementById('sc-wv-road')) document.getElementById('sc-wv-road').textContent = `${r}`;
    if (document.getElementById('sc-wv-help')) document.getElementById('sc-wv-help').textContent = `${h}`;
    if (numEl) numEl.textContent = score.toFixed(1);
    const color = score >= 75 ? '#10B981' : score >= 55 ? '#F59E0B' : '#EF4444';
    const text = score >= 75 ? 'Relatively Safe' : score >= 55 ? 'Moderate Caution' : 'Higher Risk';
    if (arc) {
      arc.style.strokeDasharray = `${CIRC}`;
      arc.style.strokeDashoffset = `${CIRC * (1 - Math.max(0, Math.min(100, score)) / 100)}`;
      arc.style.stroke = color;
    }
    if (numEl) numEl.style.color = color;
    if (labelEl) labelEl.textContent = text;
  }

  [sLight, sCrowd, sRoad, sHelp].forEach((el) => el?.addEventListener('input', recalc));
  recalc();
}

/* 9. Home: Scroll-linked Repair-to-Route loop pulse */
function initRepairLoop() {
  const rail = document.getElementById('sc-repair-loop');
  if (!rail) return;
  const fill = rail.querySelector('.sc-loop-fill');
  const steps = Array.from(rail.querySelectorAll('.sc-loop-step'));
  const onScroll = () => {
    const r = rail.getBoundingClientRect();
    const vh = window.innerHeight;
    const p = Math.max(0, Math.min(1, (vh * 0.85 - r.top) / (vh * 0.65)));
    if (fill) fill.style.setProperty('--loop-p', `${Math.round(p * 100)}%`);
    steps.forEach((s, i) => s.classList.toggle('is-lit', p >= i * 0.34));
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* 10. Report page: Visual 3-step highlighter + photo scanning-line overlay */
function initReportFX() {
  const preview = document.getElementById('photo-preview');
  if (preview && !preview.querySelector('.sc-scan-line')) {
    const scan = document.createElement('div');
    scan.className = 'sc-scan-line';
    scan.setAttribute('aria-hidden', 'true');
    preview.appendChild(scan);
    const img = document.getElementById('preview-image');
    if (img) {
      img.addEventListener('load', () => {
        if (!img.getAttribute('src')) return;
        preview.classList.remove('is-scanning');
        void preview.offsetWidth;
        preview.classList.add('is-scanning');
        setTimeout(() => preview.classList.remove('is-scanning'), 2900);
      });
    }
  }

  const steps = document.querySelectorAll('.sc-rstep');
  if (steps.length === 3) {
    const mark = (idx) => {
      steps.forEach((s, i) => {
        s.classList.toggle('is-done', i < idx);
        s.classList.toggle('is-active', i === idx);
      });
    };
    mark(0);
    document.getElementById('upload-dropzone')?.addEventListener('click', () => mark(1), { passive: true });
    document.getElementById('photo-input')?.addEventListener('change', () => mark(1), { passive: true });
    document.querySelectorAll('[name="severity"], .severity-chip, #severity-select').forEach((el) => {
      el.addEventListener('change', () => mark(2), { passive: true });
      el.addEventListener('click', () => mark(2), { passive: true });
    });
  }
}

/* 11. Track page: Auto Before/After slider when both repair photos appear */
function initTrackBA() {
  const res = document.getElementById('tracking-results');
  if (!res) return;
  const obs = new MutationObserver(() => {
    if (res.querySelector('.sc-ba-slider')) return;
    const imgs = Array.from(res.querySelectorAll('img')).filter((i) => i.getAttribute('src'));
    if (imgs.length >= 2) {
      const wrap = document.createElement('div');
      wrap.className = 'sc-ba-slider';
      wrap.innerHTML = `
        <img src="${imgs[0].src}" alt="Before repair">
        <div class="sc-ba-after-wrap"><img src="${imgs[1].src}" alt="After repair"></div>
        <span class="sc-ba-tag before">Before</span>
        <span class="sc-ba-tag after">After</span>
        <input class="sc-ba-handle" type="range" min="0" max="100" value="50" aria-label="Compare before and after repair photo">
      `;
      const range = wrap.querySelector('.sc-ba-handle');
      const after = wrap.querySelector('.sc-ba-after-wrap');
      range.addEventListener('input', () => { after.style.width = `${range.value}%`; });
      res.appendChild(wrap);
    }
  });
  obs.observe(res, { childList: true, subtree: true });
}

/* 12. SOS page: Screen-edge red glow observer (never touches click handler) */
function initSosEdgeGlow() {
  const cd = document.getElementById('sos-countdown-view');
  if (!cd) return;
  const sync = () => {
    const visible = window.getComputedStyle(cd).display !== 'none';
    document.body.classList.toggle('sos-countdown-active', visible);
  };
  new MutationObserver(sync).observe(cd, { attributes: true, attributeFilter: ['style', 'class'] });
  sync();
}

/* 13. About page: Animated 7-factor weighted bar chart */
function initAboutBars() {
  const box = document.getElementById('sc-formula-bars');
  if (!box) return;
  const fills = Array.from(box.querySelectorAll('.sc-fbar-fill'));
  const show = () => fills.forEach((f, i) => {
    setTimeout(() => { f.style.width = `${f.dataset.pct || 0}%`; }, i * 80);
  });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { show(); io.disconnect(); }
    }, { threshold: 0.25 });
    io.observe(box);
  } else show();
}

/* 14. Auto breadcrumbs on inner pages */
function initBreadcrumbs() {
  const header = document.querySelector('.page-header');
  if (!header || header.querySelector('.sc-breadcrumb')) return;
  const title = header.querySelector('h1, .page-title')?.textContent?.trim() || 'Page';
  const bc = document.createElement('div');
  bc.className = 'sc-breadcrumb';
  bc.innerHTML = `<a href="index.html">SafeCity AI</a> <span>/</span> <span>${title.slice(0, 32)}</span>`;
  header.insertBefore(bc, header.firstChild);
}

/* Boot */
function boot() {
  initScrollProgress();
  initNavbarFX();
  initCursorEffects();
  initButtonFX();
  initToastProgress();
  initSplitWords();
  initHomeScoreWidget();
  initRepairLoop();
  initReportFX();
  initTrackBA();
  initSosEdgeGlow();
  initAboutBars();
  initBreadcrumbs();
  if ('requestIdleCallback' in window) window.requestIdleCallback(initLenis, { timeout: 1000 });
  else setTimeout(initLenis, 200);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
