/**
 * SafeCity AI — Unified Walnut Desk Theme, Single-Line Navbar, Lamp Pref & SW Update Engine
 * DESIGN/UI ONLY: never alters app logic, auth, routes, API, or data storage.
 * Visual prefs: localStorage "safecity_lamp" + sessionStorage "sc_sw_reloaded" (both try/catch).
 */
(function () {
  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = () => window.innerWidth <= 860;

  /* 1. Inject fixed Walnut Wood Desk Backdrop (two opacity-only GPU layers, zero CSS filter!) */
  function injectDeskBackdrop() {
    if (document.body.classList.contains('htu-body') || document.querySelector('.sc-desk-backdrop')) return;
    const bg = document.createElement('div');
    bg.className = 'sc-desk-backdrop';
    bg.setAttribute('aria-hidden', 'true');
    bg.innerHTML =
      '<div class="sc-desk-wood"></div>' +
      '<div class="sc-desk-wood-dark"></div>' +
      '<div class="sc-desk-lamp"></div>' +
      '<div class="sc-desk-vignette"></div>' +
      '<div class="sc-desk-grain"></div>';
    document.body.insertBefore(bg, document.body.firstChild);
  }

  /* 2. Global Persistent "Lamp on / Lamp off" State */
  function readLampPref() {
    try { return localStorage.getItem('safecity_lamp') !== 'off'; }
    catch (e) { return true; }
  }
  function saveLampPref(on) {
    try { localStorage.setItem('safecity_lamp', on ? 'on' : 'off'); }
    catch (e) {}
  }

  function initGlobalLamp() {
    const apply = (on) => {
      const tr = (k, fb) => (window.I18N && window.I18N.t) ? window.I18N.t(k) : fb;
      document.body.setAttribute('data-lamp', on ? 'on' : 'off');
      const pill = document.getElementById('sc-global-lamp-btn') || document.getElementById('htu-lamp-btn');
      if (pill) {
        const key = on ? 'nav.lamp_on' : 'nav.lamp_off';
        pill.innerHTML = (on ? '<i class="fa-solid fa-lightbulb"></i> ' : '<i class="fa-solid fa-moon"></i> ') + `<span data-i18n="${key}">${tr(key, on ? 'Lamp on' : 'Lamp off')}</span>`;
      }
      document.querySelectorAll('#sc-hdr-lamp-btn, #htu-header-lamp').forEach((btn) => {
        btn.innerHTML = on ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
        btn.setAttribute('aria-label', tr('nav.toggle_lamp', on ? 'Turn desk lamp off' : 'Turn desk lamp on'));
      });
    };

    let on = readLampPref();
    apply(on);
    const toggle = () => { on = !on; saveLampPref(on); apply(on); };

    if (!document.body.classList.contains('htu-body')) {
      // Desktop floating bottom-right pill (hidden on <=768px via CSS so it never overlaps content)
      if (!document.getElementById('sc-global-lamp-btn')) {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.id = 'sc-global-lamp-btn';
        pill.className = 'sc-lamp-pill';
        pill.setAttribute('aria-label', 'Toggle desk lamp on or off');
        pill.addEventListener('click', toggle);
        document.body.appendChild(pill);
      }
      // Header compact lamp icon button (works everywhere, primary on mobile!)
      const hdrBtn = document.getElementById('sc-hdr-lamp-btn');
      if (hdrBtn) hdrBtn.addEventListener('click', toggle);
    } else {
      document.getElementById('htu-lamp-btn')?.addEventListener('click', () => {
        setTimeout(() => { on = document.body.getAttribute('data-lamp') !== 'off'; saveLampPref(on); }, 20);
      });
      document.getElementById('htu-header-lamp')?.addEventListener('click', () => {
        setTimeout(() => { on = document.body.getAttribute('data-lamp') !== 'off'; saveLampPref(on); }, 20);
      });
    }
    apply(on);
  }

  /* 3. Active Page Highlight + Accessible "More ▾" Dropdown + Mobile Auth Mirror */
  function initUnifiedNavbar() {
    const file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    document.querySelectorAll('.navbar .nav-link, .sc-more-menu a').forEach((a) => {
      const href = (a.getAttribute('href') || '').toLowerCase();
      if (href && href === file) a.classList.add('active');
      else if (href !== file) a.classList.remove('active');
    });

    const moreWrap = document.querySelector('.sc-more-wrap');
    const moreBtn = document.querySelector('.sc-more-btn');
    if (moreWrap && moreBtn) {
      const setOpen = (open) => {
        moreWrap.classList.toggle('is-open', open);
        moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      moreBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        setOpen(!moreWrap.classList.contains('is-open'));
      });
      document.addEventListener('click', (e) => {
        if (!moreWrap.contains(e.target)) setOpen(false);
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { setOpen(false); moreBtn.focus(); }
      });
    }

    // Mirror auth controls inside mobile hamburger drawer (so <900px header never overflows!)
    const navList = document.querySelector('.navbar .nav-links');
    const authBox = document.getElementById('nav-auth-container');
    if (navList && authBox) {
      let slot = navList.querySelector('.sc-mobile-auth-slot');
      if (!slot) {
        slot = document.createElement('li');
        slot.className = 'sc-mobile-auth-slot';
        navList.appendChild(slot);
      }
      const syncAuth = () => {
        slot.innerHTML = authBox.innerHTML;
      };
      syncAuth();
      new MutationObserver(syncAuth).observe(authBox, { childList: true, subtree: true });
    }
  }

  /* 4. Page Header Amber Mono Eyebrow + Bespoke CSS-3D Desk Vignette */
  const PAGE_META = {
    'report':    { ey: '01 · REPORT HAZARD',   html: '<div class="sc-desk-map-paper"><div class="sc-glossy-pin" style="position:absolute;left:60px;top:24px;"></div><div style="position:absolute;bottom:8px;left:10px;font-family:var(--font-mono);font-size:9px;color:#5a4636;">PATNA MAP</div></div>' },
    'track':     { ey: '02 · TRACK STATUS',    html: '<div style="display:flex;gap:10px;"><div class="sc-glass-token" style="background:rgba(108,184,201,0.28);color:#d7f4fa;">01</div><div class="sc-glass-token" style="background:rgba(233,162,59,0.28);color:#fde9c5;">02</div><div class="sc-glass-token" style="background:rgba(52,195,143,0.32);color:#cef7e7;">03</div></div>' },
    'route':     { ey: '03 · SAFEROUTE AI',    html: '<div class="sc-desk-map-paper" style="width:200px;"><svg viewBox="0 0 200 120" style="width:100%;height:100%;"><path d="M18,92 Q80,96 120,62 T182,26" fill="none" stroke="#E9A23B" stroke-width="4" stroke-dasharray="6 5"/><path d="M18,92 Q52,32 120,30 T182,26" fill="none" stroke="#34C38F" stroke-width="5" stroke-linecap="round"/><circle cx="18" cy="92" r="5" fill="#2A1E16"/><circle cx="182" cy="26" r="5" fill="#34C38F"/></svg></div>' },
    'heatmap':   { ey: '04 · CITY HEATMAP',    html: '<div class="sc-desk-map-paper" style="width:190px;"><div style="position:absolute;left:32px;top:28px;width:54px;height:54px;border-radius:50%;background:radial-gradient(rgba(229,72,77,0.7),transparent 70%);"></div><div style="position:absolute;left:95px;top:40px;width:62px;height:62px;border-radius:50%;background:radial-gradient(rgba(52,195,143,0.7),transparent 70%);"></div></div>' },
    'places':    { ey: '05 · SAFE PLACES',     html: '<div class="sc-desk-map-paper" style="width:190px;display:flex;align-items:center;justify-content:space-around;padding:0 12px;"><span style="color:#E5484D;font-size:22px;"><i class="fa-solid fa-hospital"></i></span><span style="color:#2A1E16;font-size:22px;"><i class="fa-solid fa-shield-halved"></i></span><span style="color:#34C38F;font-size:22px;"><i class="fa-solid fa-train-subway"></i></span></div>' },
    'sos':       { ey: '06 · EMERGENCY SOS',   html: '<div class="sc-sos-dome-deco" aria-hidden="true"></div>' },
    'dashboard': { ey: 'CITIZEN DASHBOARD',    html: '<div class="sc-desk-sticky" style="position:relative;bottom:auto;right:auto;width:155px;transform:rotate(-2deg);">YOUR LATEST<br><span style="font-size:13px;">SC-2026-1001</span></div>' },
    'officer':   { ey: 'MUNICIPAL CONSOLE',    html: '<div class="sc-desk-sticky" style="position:relative;bottom:auto;right:auto;width:165px;background:#F4ECDF;transform:rotate(2deg);">WORK ORDER<br><span style="font-size:11px;color:#34C38F;">PROOF REQUIRED</span></div>' },
    'about':     { ey: 'METHODOLOGY & CREDITS',html: '<div class="sc-glass-bars-desk"><div class="sc-glass-bar-item" style="height:100px;--bc:#E5484D;"></div><div class="sc-glass-bar-item" style="height:80px;--bc:#E9A23B;"></div><div class="sc-glass-bar-item" style="height:60px;--bc:#6CB8C9;"></div><div class="sc-glass-bar-item" style="height:60px;--bc:#34C38F;"></div><div class="sc-glass-bar-item" style="height:40px;--bc:#6CB8C9;"></div><div class="sc-glass-bar-item" style="height:40px;--bc:#34C38F;"></div><div class="sc-glass-bar-item" style="height:22px;--bc:#E0B070;"></div></div>' },
    'phone':     { ey: 'SAFECITY DESK',        html: '<div class="sc-desk-map-paper" style="width:150px;height:104px;"><div class="sc-desk-sticky" style="width:94px;font-size:9px;">LIVE<br>SHARING</div></div>' }
  };

  function getKey() {
    const f = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    if (f.includes('officer')) return 'officer';
    for (const k of ['report', 'track', 'route', 'heatmap', 'places', 'sos', 'dashboard', 'about']) {
      if (f.includes(k)) return k;
    }
    if (f.includes('journey') || f.includes('profile') || f.includes('rate')) return 'phone';
    return null;
  }

  function injectPageHeaderVignette() {
    const key = getKey();
    const header = document.querySelector('.page-header');
    if (!key || !header || header.querySelector('.sc-desk-vignette-wrap')) return;
    const meta = PAGE_META[key];
    const copy = document.createElement('div');
    copy.className = 'page-header-copy';
    const eyebrow = document.createElement('span');
    eyebrow.className = 'sc-eyebrow';
    eyebrow.setAttribute('data-i18n', 'ey.' + key);
    eyebrow.textContent = (window.I18N && window.I18N.t) ? window.I18N.t('ey.' + key) : meta.ey;
    copy.appendChild(eyebrow);
    while (header.firstChild) copy.appendChild(header.firstChild);
    const wrap = document.createElement('div');
    wrap.className = 'sc-desk-vignette-wrap';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML = '<div class="sc-desk-obj-stage">' + meta.html + '</div>';
    header.appendChild(copy);
    header.appendChild(wrap);
  }

  /* 5. Home Cycling Phone Screen (pauses off-screen / hidden) */
  function initHomePhoneCycle() {
    const el = document.getElementById('sc-home-phone-screen');
    if (!el) return;
    const tr = (k, fb) => (window.I18N && window.I18N.t) ? window.I18N.t(k) : fb;
    const buildScreens = () => [
      `<div style="font-size:10px;color:#E0B070;font-family:var(--font-mono);">${tr('htu.s1_title', 'REPORT A PROBLEM')}</div><div style="font-weight:700;font-size:14px;">Boring Road Crossing</div><div style="background:#1B2A31;padding:10px;border-radius:12px;">${tr('cat.broken_streetlight', 'Broken streetlight')} • 4/5</div><div style="background:#10B981;color:#031A12;padding:9px;border-radius:10px;text-align:center;font-weight:700;margin-top:auto;">${tr('htu.s1_btn', 'Submit Report')}</div>`,
      `<div style="font-size:10px;color:#34C38F;font-family:var(--font-mono);">${tr('htu.s5_title', 'SAFEROUTE')} · PATNA</div><div style="font-weight:700;font-size:14px;">Route A · ${tr('route.score_word', 'Score')} 80</div><div style="background:rgba(52,195,143,0.18);border:1px solid #34C38F;padding:10px;border-radius:12px;">${tr('htu.s5_ra_note', 'Well-lit • Police 300m away')}</div><div style="background:rgba(233,162,59,0.16);border:1px solid #E9A23B;padding:10px;border-radius:12px;">Route B · 67 (${tr('score.caution', 'Caution')})</div>`,
      `<div style="font-size:10px;color:#E5484D;font-family:var(--font-mono);">${tr('sos.title', 'EMERGENCY SOS')}</div><div style="width:74px;height:74px;border-radius:50%;margin:16px auto;background:radial-gradient(circle at 35% 30%,#ff9a9a,#E5484D,#7f1d1d);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:18px;">SOS</div><div style="background:#1B2A31;padding:9px;border-radius:10px;text-align:center;margin-top:auto;">SMS • WhatsApp • 112</div>`
    ];
    let i = 0, vis = true;
    const render = () => {
      if (!vis || document.hidden) return;
      const screens = buildScreens();
      el.innerHTML = screens[i % screens.length];
      i = (i + 1) % screens.length;
    };
    render();
    window.addEventListener('safecity:langchange', () => {
      const screens = buildScreens();
      el.innerHTML = screens[(i + screens.length - 1) % screens.length];
    });
    if (!prefersReduced) {
      if ('IntersectionObserver' in window) new IntersectionObserver((es) => { vis = es[0].isIntersecting; }).observe(el);
      setInterval(render, 4000);
    }
  }

  /* 6. Login/Signup 3D Flipping ID Card */
  function initAuthFlip() {
    const card = document.getElementById('sc-auth-id-card');
    if (!card) return;
    document.querySelectorAll('button').forEach((btn) => {
      if (/officer|citizen/i.test(btn.textContent || '')) {
        btn.addEventListener('click', () => {
          card.classList.toggle('is-flipped');
          setTimeout(() => {
            const roleEl = document.getElementById('sc-auth-id-role');
            if (roleEl) roleEl.textContent = /officer/i.test(btn.textContent || '') ? 'MUNICIPAL OFFICER' : 'VERIFIED CITIZEN';
          }, 220);
        }, { passive: true });
      }
    });
  }

  /* 7. Warm Chart.js Defaults */
  function warmChartDefaults() {
    if (!window.Chart) return;
    try {
      window.Chart.defaults.color = '#F2E8DA';
      window.Chart.defaults.borderColor = 'rgba(224,176,112,0.18)';
    } catch (e) {}
  }

  /* 8. Desktop-Only rAF-Throttled Mouse Tilt */
  function initDeskTilt() {
    const fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (prefersReduced || !fine || isMobile()) return;
    let queued = false, lx = 0, ly = 0;
    window.addEventListener('pointermove', (e) => {
      lx = e.clientX; ly = e.clientY;
      if (queued || document.hidden) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        const nx = (lx / Math.max(1, window.innerWidth) - 0.5) * 2;
        const ny = (ly / Math.max(1, window.innerHeight) - 0.5) * 2;
        document.querySelectorAll('.sc-desk-obj-stage').forEach((el) => {
          el.style.transform = 'rotateY(' + (nx * 4).toFixed(2) + 'deg) rotateX(' + (-ny * 3.5 + 8).toFixed(2) + 'deg)';
        });
      });
    }, { passive: true });
  }

  /* 9. Paper Card Class Mapping */
  function applyPaperCards() {
    const f = (location.pathname.split('/').pop() || '').toLowerCase();
    if (f.includes('report')) document.querySelector('#complaint-form .card')?.classList.add('sc-paper-card');
    else if (f.includes('login') || f.includes('signup')) document.querySelector('.sc-auth-split .card')?.classList.add('sc-paper-card');
    else if (f.includes('rate')) document.querySelector('main .card')?.classList.add('sc-paper-card');
    else if (f.includes('officer')) document.querySelector('.modal-content')?.classList.add('sc-paper-card');
  }

  /* 10. Auto-Updating Service Worker Registration (NO reload on first install!) */
  function registerSW() {
    if (!('serviceWorker' in navigator) || location.protocol !== 'https:') return;
    const hadController = !!navigator.serviceWorker.controller;
    window.addEventListener('load', () => {
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || reloading) return; // never reload first-time visitors!
        try {
          if (sessionStorage.getItem('sc_sw_reloaded') === '1') return;
          sessionStorage.setItem('sc_sw_reloaded', '1');
        } catch (e) {}
        reloading = true;
        window.location.reload();
      });

      navigator.serviceWorker.register('sw.js').then((reg) => {
        const promptUpdate = (worker) => {
          if (worker) worker.postMessage({ type: 'SKIP_WAITING' });
        };
        if (reg.waiting && hadController) promptUpdate(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && hadController) promptUpdate(nw);
          });
        });
        setTimeout(() => { try { sessionStorage.removeItem('sc_sw_reloaded'); } catch (e) {} }, 4000);
      }).catch(() => {});
    }, { once: true });
  }

  function boot() {
    injectDeskBackdrop();
    initGlobalLamp();
    initUnifiedNavbar();
    injectPageHeaderVignette();
    initHomePhoneCycle();
    initAuthFlip();
    warmChartDefaults();
    initDeskTilt();
    applyPaperCards();
    registerSW();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
