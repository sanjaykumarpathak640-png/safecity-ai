/**
 * SafeCity AI — Lightweight Restored UI FX (js/home-fx.js)
 * Restores widget, repair loop, report steps, track before/after slider,
 * SOS countdown edge glow, about formula bars, toast progress, word reveal,
 * and scroll progress bar — WITHOUT backdrop-filter, cursor glow, or magnetic buttons.
 * Uses ONE passive rAF-throttled scroll handler and respects prefers-reduced-motion.
 */
(function () {
  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const scrollCallbacks = [];
  let scrollQueued = false;

  function onScrollFrame(fn) {
    scrollCallbacks.push(fn);
  }

  function bindSingleScrollHandler() {
    if (!scrollCallbacks.length) return;
    const run = () => {
      scrollQueued = false;
      if (document.hidden) return;
      for (let i = 0; i < scrollCallbacks.length; i++) scrollCallbacks[i]();
    };
    window.addEventListener('scroll', () => {
      if (scrollQueued || document.hidden) return;
      scrollQueued = true;
      requestAnimationFrame(run);
    }, { passive: true });
    run();
  }

  /* 1. Top thin amber scroll progress bar */
  function initScrollProgress() {
    if (document.body.classList.contains('htu-body')) return;
    let bar = document.getElementById('sc-scroll-progress');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'sc-scroll-progress';
      bar.setAttribute('aria-hidden', 'true');
      document.body.appendChild(bar);
    }
    onScrollFrame(() => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      bar.style.transform = 'scaleX(' + Math.min(1, Math.max(0, window.scrollY / max)).toFixed(4) + ')';
    });
  }

  /* 2. Home: Interactive "Try the safety score" widget (exact weights from js/safety-score.js) */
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
    const CIRC = 2 * Math.PI * 72; // r = 72

    if (arc) {
      arc.setAttribute('stroke-dasharray', CIRC.toFixed(2));
    }

    function recalc() {
      const l = Number(sLight?.value ?? 78);
      const c = Number(sCrowd?.value ?? 65);
      const r = Number(sRoad?.value ?? 72);
      const h = Number(sHelp?.value ?? 84);
      // Weights: lighting 20%, crowd 15%, incident 25% (fixed 72), help 15%, time 10% (fixed 65), road 10%, community 5% (fixed 70)
      const score = (l * 0.20) + (c * 0.15) + (72 * 0.25) + (h * 0.15) + (65 * 0.10) + (r * 0.10) + (70 * 0.05);

      const vL = document.getElementById('sc-wv-light'); if (vL) vL.textContent = String(l);
      const vC = document.getElementById('sc-wv-crowd'); if (vC) vC.textContent = String(c);
      const vR = document.getElementById('sc-wv-road');  if (vR) vR.textContent = String(r);
      const vH = document.getElementById('sc-wv-help');  if (vH) vH.textContent = String(h);
      if (numEl) numEl.textContent = score.toFixed(1);

      const color = score >= 75 ? '#34C38F' : score >= 50 ? '#E9A23B' : '#E5484D';
      const labelKey = score >= 75 ? 'score.safe' : score >= 50 ? 'score.caution' : 'score.risk';
      const fallbackLabel = score >= 75 ? 'Safe' : score >= 50 ? 'Moderate Caution' : 'High Risk';
      const label = (window.I18N && window.I18N.t) ? window.I18N.t(labelKey) : fallbackLabel;

      if (arc) {
        arc.style.strokeDasharray = CIRC.toFixed(2);
        arc.style.strokeDashoffset = (CIRC * (1 - Math.max(0, Math.min(100, score)) / 100)).toFixed(2);
        arc.style.stroke = color;
      }
      if (numEl) numEl.style.color = color;
      if (labelEl) {
        labelEl.setAttribute('data-i18n', labelKey);
        labelEl.textContent = label;
        labelEl.style.color = color;
      }
    }

    [sLight, sCrowd, sRoad, sHelp].forEach((el) => el?.addEventListener('input', recalc));
    window.addEventListener('safecity:langchange', recalc);
    recalc();
  }

  /* 3. Home: Scroll-linked Repair-to-Route loop rail */
  function initRepairLoop() {
    const rail = document.getElementById('sc-repair-loop');
    if (!rail) return;
    const fill = rail.querySelector('.sc-loop-fill');
    const steps = Array.from(rail.querySelectorAll('.sc-loop-step'));

    onScrollFrame(() => {
      const r = rail.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.max(0, Math.min(1, (vh * 0.85 - r.top) / (vh * 0.6)));
      if (fill) fill.style.transform = 'scaleX(' + p.toFixed(3) + ')';
      steps.forEach((s, i) => s.classList.toggle('is-lit', p >= i * 0.34));
    });
  }

  /* 4. Report page: 3-step highlighter + photo scanning-line overlay */
  function initReportFX() {
    const steps = document.querySelectorAll('.sc-rstep');
    const preview = document.getElementById('photo-preview');
    if (!steps.length && !preview) return;

    if (preview && !preview.querySelector('.sc-scan-line') && !prefersReduced) {
      const scan = document.createElement('div');
      scan.className = 'sc-scan-line';
      scan.setAttribute('aria-hidden', 'true');
      preview.appendChild(scan);
      const img = document.getElementById('preview-image');
      if (img) {
        img.addEventListener('load', () => {
          const s = img.getAttribute('src') || '';
          if (!s || s.startsWith('data:image/gif')) return;
          preview.classList.remove('is-scanning');
          void preview.offsetWidth;
          preview.classList.add('is-scanning');
          setTimeout(() => preview.classList.remove('is-scanning'), 2600);
        });
      }
    }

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

  /* 5. Track page: Automatic before/after repair photo comparison slider */
  function initTrackBA() {
    const res = document.getElementById('tracking-results');
    if (!res) return;
    new MutationObserver(() => {
      if (res.querySelector('.sc-ba-slider')) return;
      const imgs = Array.from(res.querySelectorAll('img')).filter((i) => {
        const src = i.getAttribute('src') || '';
        return src && !src.startsWith('data:image/gif');
      });
      if (imgs.length >= 2) {
        const wrap = document.createElement('div');
        wrap.className = 'sc-ba-slider';
        const beforeImg = document.createElement('img');
        beforeImg.src = imgs[0].src;
        beforeImg.alt = 'Before repair';
        const afterWrap = document.createElement('div');
        afterWrap.className = 'sc-ba-after-wrap';
        const afterImg = document.createElement('img');
        afterImg.src = imgs[1].src;
        afterImg.alt = 'After repair';
        afterWrap.appendChild(afterImg);

        const tagB = document.createElement('span');
        tagB.className = 'sc-ba-tag before';
        tagB.setAttribute('data-i18n', 'track.ba_before');
        tagB.textContent = (window.I18N && window.I18N.t) ? window.I18N.t('track.ba_before') : 'Before';
        const tagA = document.createElement('span');
        tagA.className = 'sc-ba-tag after';
        tagA.setAttribute('data-i18n', 'track.ba_after');
        tagA.textContent = (window.I18N && window.I18N.t) ? window.I18N.t('track.ba_after') : 'After';

        const range = document.createElement('input');
        range.className = 'sc-ba-handle';
        range.type = 'range';
        range.min = '0';
        range.max = '100';
        range.value = '50';
        range.setAttribute('aria-label', 'Compare before and after repair photo');
        range.addEventListener('input', () => {
          afterWrap.style.width = range.value + '%';
        });

        wrap.append(beforeImg, afterWrap, tagB, tagA, range);
        res.appendChild(wrap);
      }
    }).observe(res, { childList: true, subtree: true });
  }

  /* 6. SOS page: Screen-edge red glow during active countdown (opacity-only overlay) */
  function initSosEdgeGlow() {
    const cd = document.getElementById('sos-countdown-view');
    if (!cd) return;
    let edge = document.getElementById('sc-sos-edge');
    if (!edge) {
      edge = document.createElement('div');
      edge.id = 'sc-sos-edge';
      edge.setAttribute('aria-hidden', 'true');
      document.body.appendChild(edge);
    }
    const sync = () => {
      const visible = window.getComputedStyle(cd).display !== 'none';
      document.body.classList.toggle('sos-countdown-active', visible);
    };
    new MutationObserver(sync).observe(cd, { attributes: true, attributeFilter: ['style', 'class'] });
    sync();
  }

  /* 7. About page: Animated 7-factor weighted bar chart */
  function initAboutBars() {
    const box = document.getElementById('sc-formula-bars');
    if (!box) return;
    const fills = Array.from(box.querySelectorAll('.sc-fbar-fill'));
    const show = () => fills.forEach((f, i) => {
      setTimeout(() => { f.style.width = (f.dataset.pct || 0) + '%'; }, prefersReduced ? 0 : i * 70);
    });
    if ('IntersectionObserver' in window && !prefersReduced) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { show(); io.disconnect(); }
      }, { threshold: 0.2 });
      io.observe(box);
    } else show();
  }

  /* 8. Toast progress drain bar */
  function initToastProgress() {
    const host = document.getElementById('toast-container') || document.body;
    new MutationObserver((muts) => {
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
    }).observe(host, { childList: true, subtree: host === document.body });
  }

  /* 9. Split-word headline reveal */
  function initSplitWords() {
    if (prefersReduced) return;
    document.querySelectorAll('[data-split-words]').forEach((el) => {
      if (el.dataset.splitDone) return;
      el.dataset.splitDone = '1';
      let idx = 0;
      const walk = (node) => {
        if (node.nodeType === 3) {
          const frag = document.createDocumentFragment();
          node.textContent.split(/(\s+)/).forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(p));
            else {
              const w = document.createElement('span');
              w.className = 'sc-word';
              const inner = document.createElement('span');
              inner.textContent = p;
              inner.style.setProperty('--wd', (idx * 50) + 'ms');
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

  function boot() {
    initScrollProgress();
    initHomeScoreWidget();
    initRepairLoop();
    initReportFX();
    initTrackBA();
    initSosEdgeGlow();
    initAboutBars();
    initToastProgress();
    initSplitWords();
    bindSingleScrollHandler();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
