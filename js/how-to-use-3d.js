/**
 * SafeCity AI — "How to Use" Cinematic Scroll-Driven 3D Film
 * Three.js 0.160.0 + JSM addons (RoomEnvironment, RoundedBoxGeometry, EffectComposer,
 * UnrealBloomPass, FXAAShader, OutputPass) + GSAP 3.12.5 ScrollTrigger (cdn.jsdelivr.net).
 *
 * Strictly decorative canvas (pointer-events: none). Auto quality tiers (HIGH / MEDIUM / LOW)
 * with runtime FPS downgrade, tab visibility pause, texture disposal, optional WebAudio sound
 * (OFF by default), and instant non-3D CSS fallback for no WebGL / prefers-reduced-motion.
 */

const STEP_TOOLTIPS = [
  'Report hazards with photo & pin',
  'Track status with a unique code',
  'Officer verifies repair with proof',
  'Route lighting score updates live',
  'Compare 7-factor safer vs risky routes',
  'SOS siren, GPS alert & 112/1091'
];

const prefersReduced =
  window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'));
  } catch (e) {
    return false;
  }
}

function detectTier() {
  const isMobile = window.innerWidth <= 860 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const mem = navigator.deviceMemory || 4;
  const cores = navigator.hardwareConcurrency || 4;
  if (isMobile || mem <= 2 || cores <= 2) return 'LOW';
  if (mem >= 8 && cores >= 6) return 'HIGH';
  return 'MEDIUM';
}

function activateFallback() {
  document.body.classList.add('htu-fallback-mode');
  document.getElementById('htu-loader')?.classList.add('is-done');
}

/* Word-by-word heading reveal */
function splitHeadings() {
  if (prefersReduced) return;
  document.querySelectorAll('.htu-heading').forEach((el) => {
    if (el.dataset.split) return;
    el.dataset.split = '1';
    let idx = 0;
    Array.from(el.childNodes).forEach((node) => {
      if (node.nodeType === 3) {
        const frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach((p) => {
          if (!p) return;
          if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(p));
          else {
            const w = document.createElement('span');
            w.className = 'htu-word';
            const inner = document.createElement('span');
            inner.textContent = p;
            inner.style.setProperty('--wd', `${idx * 65}ms`);
            idx++;
            w.appendChild(inner);
            frag.appendChild(w);
          }
        });
        el.replaceChild(frag, node);
      }
    });
  });
}

/* Pill navigation, sliding indicator, tooltips & progress bar */
function wireNavigation() {
  const pillNav = document.querySelector('.htu-pill-nav');
  const pillBtns = Array.from(document.querySelectorAll('.htu-pill-btn'));
  const sections = Array.from(document.querySelectorAll('.htu-step-section'));
  const closingSec = document.querySelector('.htu-closing-section');
  const progressBar = document.getElementById('htu-progress-bar');

  pillBtns.forEach((b, i) => {
    if (STEP_TOOLTIPS[i]) b.setAttribute('title', STEP_TOOLTIPS[i]);
    if (!b.querySelector('.htu-pill-fill')) {
      const f = document.createElement('span');
      f.className = 'htu-pill-fill';
      b.appendChild(f);
    }
  });

  // Sliding active pill highlight
  let slider = null;
  if (pillNav) {
    slider = document.createElement('span');
    slider.className = 'htu-pill-slider';
    slider.setAttribute('aria-hidden', 'true');
    pillNav.appendChild(slider);
  }

  let activeStep = 0;

  function moveSlider(idx) {
    const btn = pillBtns[idx];
    if (!slider || !btn || !pillNav) return;
    slider.style.width = `${btn.offsetWidth}px`;
    slider.style.transform = `translate3d(${btn.offsetLeft}px, 0, 0)`;
  }

  function setActiveUI(idx, stepProgress = 0) {
    activeStep = Math.max(0, Math.min(sections.length - 1, idx));
    pillBtns.forEach((b, i) => {
      b.classList.toggle('active', i === activeStep);
      const fill = b.querySelector('.htu-pill-fill');
      if (fill) fill.style.width = i < activeStep ? '100%' : i === activeStep ? `${Math.round(stepProgress * 100)}%` : '0%';
    });
    sections.forEach((s, i) => s.classList.toggle('is-active', i === activeStep));
    moveSlider(activeStep);
    const ap = pillBtns[activeStep];
    if (ap && ap.scrollIntoView && window.innerWidth <= 860) {
      ap.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    }
  }

  function jumpToStep(idx) {
    const clamped = Math.max(0, Math.min(sections.length - 1, idx));
    sections[clamped]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActiveUI(clamped, 0.15);
  }

  pillBtns.forEach((btn, i) => btn.addEventListener('click', () => jumpToStep(i)));
  window.addEventListener('resize', () => moveSlider(activeStep), { passive: true });

  window.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); jumpToStep(activeStep + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); jumpToStep(activeStep - 1); }
  });

  window.addEventListener('scroll', () => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (progressBar) {
      progressBar.style.width = `${Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100)).toFixed(2)}%`;
    }
  }, { passive: true });

  requestAnimationFrame(() => setActiveUI(0, 0));
  return { setActiveUI, jumpToStep, sections, closingSec };
}

/* ==========================================================================
   Procedural Textures (Windows, Wet Road, Glow Sprite)
   ========================================================================== */
function createWindowTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, 256, 512);
  const cols = 8, rows = 20;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const hash = Math.sin(r * 19.1 + col * 43.7) * 43758.5453;
      const rand = hash - Math.floor(hash);
      if (rand > 0.56) {
        const hue = rand > 0.85 ? '#67E8F9' : rand > 0.72 ? '#FDE68A' : '#CBD5E1';
        ctx.fillStyle = hue;
        ctx.globalAlpha = 0.45 + (rand - 0.5) * 1.1;
        ctx.fillRect(col * 32 + 7, r * 25 + 6, 16, 12);
      }
    }
  }
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createRoadRoughnessTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#484848'; // subtle wet sheen
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) {
    const x = Math.random() * 256, y = Math.random() * 256;
    const rad = 14 + Math.random() * 34;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, 'rgba(20,20,20,0.85)'); // wetter puddle patches
    g.addColorStop(1, 'rgba(90,90,90,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function createGlowSpriteTex(THREE, colorHex) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.28, colorHex);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/* ==========================================================================
   Crisp Animated 1024×2048 Phone Screen UI Renderer (CanvasTexture)
   ========================================================================== */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTapRipple(ctx, x, y, p) {
  if (p <= 0 || p >= 1) return;
  ctx.save();
  ctx.strokeStyle = `rgba(255,255,255,${(1 - p) * 0.7})`;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(x, y, 22 + p * 85, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawPhoneScreen(ctx, stepIndex, t) {
  const W = 1024, H = 2048;
  ctx.clearRect(0, 0, W, H);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#071122');
  bg.addColorStop(0.6, '#050b16');
  bg.addColorStop(1, '#03060c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle screen top glow
  const sg = ctx.createRadialGradient(512, 160, 10, 512, 160, 540);
  const accentColors = ['#F59E0B', '#22D3EE', '#10B981', '#10B981', '#14B8A6', '#EF4444'];
  const ac = accentColors[stepIndex] || '#22D3EE';
  sg.addColorStop(0, ac + '28');
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sg;
  ctx.fillRect(0, 0, W, 620);

  // Status bar
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '700 32px Inter, sans-serif';
  ctx.fillText('SafeCity AI', 74, 152);
  ctx.fillStyle = ac;
  ctx.beginPath(); ctx.arc(W - 86, 140, 14, 0, Math.PI * 2); ctx.fill();

  const titles = [
    'Report a Problem',
    'Complaint Tracking',
    'Officer Console',
    'Safety Score Loop',
    'SafeRoute Compare',
    'Emergency SOS'
  ];
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 66px "Space Grotesk", Inter, sans-serif';
  ctx.fillText(titles[stepIndex] || 'SafeCity AI', 72, 266);

  const cycle = (t * 0.45) % 1;

  if (stepIndex === 0) {
    // 01: Report Form with typing, shutter flash, dropping pin & submit tap ripple
    const cats = ['Streetlight', 'Pothole', 'Drainage', 'Garbage'];
    cats.forEach((label, i) => {
      const cx = 72 + (i % 2) * 448, cy = 326 + Math.floor(i / 2) * 116;
      const sel = i === 0;
      ctx.fillStyle = sel ? 'rgba(245,158,11,0.22)' : 'rgba(255,255,255,0.06)';
      ctx.strokeStyle = sel ? '#F59E0B' : 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 4;
      roundRect(ctx, cx, cy, 416, 92, 46);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = sel ? '#FDE68A' : '#CBD5E1';
      ctx.font = '600 40px Inter, sans-serif';
      ctx.fillText(label, cx + 48, cy + 60);
    });

    // Photo thumbnail + shutter flash
    roundRect(ctx, 72, 600, 880, 350, 36);
    ctx.fillStyle = '#0d1a2f'; ctx.fill();
    ctx.strokeStyle = 'rgba(34,211,238,0.5)'; ctx.lineWidth = 4;
    ctx.setLineDash([18, 12]); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#67E8F9';
    ctx.font = '600 40px Inter, sans-serif';
    const note = 'Dark streetlight near Boring Rd';
    const typed = note.slice(0, Math.max(8, Math.floor(((t * 0.7) % 1) * (note.length + 6))));
    ctx.fillText('streetlight_proof.jpg', 132, 740);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 32px Inter, sans-serif';
    ctx.fillText(typed + (Math.sin(t * 8) > 0 ? '|' : ''), 132, 818);
    if (cycle > 0.45 && cycle < 0.56) {
      ctx.fillStyle = `rgba(255,255,255,${(0.56 - cycle) * 4.5})`;
      roundRect(ctx, 72, 600, 880, 350, 36); ctx.fill();
    }

    // Mini map + dropping pin
    roundRect(ctx, 72, 998, 880, 410, 36);
    ctx.fillStyle = '#0a1526'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.09)'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(72, 1205); ctx.lineTo(952, 1205); ctx.moveTo(512, 998); ctx.lineTo(512, 1408); ctx.stroke();
    const dropY = 1170 - Math.abs(Math.sin(t * 2.5)) * 34;
    ctx.fillStyle = 'rgba(239,68,68,0.28)';
    ctx.beginPath(); ctx.arc(512, 1205, 48 + Math.sin(t * 4) * 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath(); ctx.arc(512, dropY, 34, 0, Math.PI * 2); ctx.fill();

    // Severity chips 1–5
    ctx.fillStyle = '#94A3B8'; ctx.font = '600 36px Inter, sans-serif';
    ctx.fillText('Severity (1–5)', 72, 1490);
    const scols = ['#10B981', '#14B8A6', '#F59E0B', '#F97316', '#EF4444'];
    for (let i = 0; i < 5; i++) {
      const sx = 72 + i * 178;
      ctx.fillStyle = i === 3 ? scols[i] : 'rgba(255,255,255,0.08)';
      roundRect(ctx, sx, 1528, 152, 102, 51); ctx.fill();
      ctx.fillStyle = i === 3 ? '#070B14' : '#CBD5E1';
      ctx.font = '700 42px Inter, sans-serif';
      ctx.fillText(String(i + 1), sx + 64, 1594);
    }

    // Submit button + ripple
    const g = ctx.createLinearGradient(72, 1718, 952, 1848);
    g.addColorStop(0, '#14B8A6'); g.addColorStop(1, '#22D3EE');
    ctx.fillStyle = g;
    roundRect(ctx, 72, 1718, 880, 128, 32); ctx.fill();
    ctx.fillStyle = '#03131A'; ctx.font = '700 46px "Space Grotesk", sans-serif';
    ctx.fillText('Submit Report', 345, 1798);
    drawTapRipple(ctx, 512, 1782, (cycle * 1.4) % 1);
  } else if (stepIndex === 1) {
    // 02: Tracking code counting in + animated timeline
    roundRect(ctx, 72, 340, 880, 310, 40);
    ctx.fillStyle = 'rgba(34,211,238,0.12)'; ctx.fill();
    ctx.strokeStyle = 'rgba(34,211,238,0.45)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#67E8F9'; ctx.font = '600 34px Inter, sans-serif';
    ctx.fillText('UNIQUE TRACKING CODE', 124, 428);
    const num = 1001 + Math.floor(cycle * 8);
    ctx.fillStyle = '#F8FAFC'; ctx.font = '700 92px "JetBrains Mono", monospace';
    ctx.fillText(`SC-2026-${num}`, 124, 560);

    const rows = [
      ['Submitted', 'Verified location & photo attached', '#10B981', true],
      ['In Progress', 'Assigned to Patna Municipal crew', '#F59E0B', cycle > 0.35],
      ['Fixed', 'Pending after-repair photo proof', '#64748B', false]
    ];
    rows.forEach(([title, sub, col, on], i) => {
      const y = 780 + i * 250;
      if (i < 2) {
        ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(148, y + 40); ctx.lineTo(148, y + 250); ctx.stroke();
      }
      ctx.fillStyle = on ? col : 'rgba(255,255,255,0.14)';
      ctx.beginPath(); ctx.arc(148, y + 24, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = on ? '#F8FAFC' : '#94A3B8';
      ctx.font = '700 48px "Space Grotesk", sans-serif';
      ctx.fillText(title, 224, y + 28);
      ctx.fillStyle = '#94A3B8'; ctx.font = '500 32px Inter, sans-serif';
      ctx.fillText(sub, 224, y + 84);
    });
  } else if (stepIndex === 2) {
    // 03: Officer Console with before/after + save tap ripple
    roundRect(ctx, 72, 340, 880, 176, 32);
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fill();
    ctx.fillStyle = '#F8FAFC'; ctx.font = '700 44px Inter, sans-serif';
    ctx.fillText('SC-2026-1002 • Streetlight', 118, 420);
    ctx.fillStyle = '#10B981'; ctx.font = '600 34px Inter, sans-serif';
    ctx.fillText('Status: Verified Fixed', 118, 476);

    // Before / After pair
    roundRect(ctx, 72, 570, 420, 420, 32);
    ctx.fillStyle = '#1d1216'; ctx.fill();
    ctx.strokeStyle = 'rgba(239,68,68,0.5)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#FCA5A5'; ctx.font = '700 38px Inter, sans-serif';
    ctx.fillText('BEFORE', 196, 650);
    ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.arc(282, 815, 76, 0, Math.PI * 2); ctx.fill();

    roundRect(ctx, 532, 570, 420, 420, 32);
    ctx.fillStyle = '#0d231c'; ctx.fill();
    ctx.strokeStyle = 'rgba(16,185,129,0.65)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#6EE7B7'; ctx.font = '700 38px Inter, sans-serif';
    ctx.fillText('AFTER', 672, 650);
    ctx.fillStyle = '#FDE68A'; ctx.beginPath(); ctx.arc(742, 815, 76, 0, Math.PI * 2); ctx.fill();

    roundRect(ctx, 72, 1080, 880, 220, 32);
    ctx.fillStyle = 'rgba(16,185,129,0.1)'; ctx.fill();
    ctx.fillStyle = '#A7F3D0'; ctx.font = '600 36px Inter, sans-serif';
    ctx.fillText('After-repair photo verified ✓', 124, 1175);
    ctx.fillStyle = '#94A3B8'; ctx.font = '500 30px Inter, sans-serif';
    ctx.fillText('Penalty auto-removed from nearby routes', 124, 1236);

    ctx.fillStyle = '#10B981';
    roundRect(ctx, 72, 1690, 880, 128, 32); ctx.fill();
    ctx.fillStyle = '#031a12'; ctx.font = '700 46px "Space Grotesk", sans-serif';
    ctx.fillText('Save & Publish Fix', 298, 1770);
    drawTapRipple(ctx, 512, 1754, (cycle * 1.3) % 1);
  } else if (stepIndex === 3) {
    // 04: Score Ring counting up + lighting factor filling
    const score = 62 + Math.round((Math.sin(t * 1.1) * 0.5 + 0.5) * 23);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 36;
    ctx.beginPath(); ctx.arc(512, 690, 250, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#10B981'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(512, 690, 250, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (score / 100)); ctx.stroke();
    ctx.fillStyle = '#F8FAFC'; ctx.font = '700 138px "Space Grotesk", sans-serif';
    ctx.fillText(String(score), 426, 730);
    ctx.fillStyle = '#6EE7B7'; ctx.font = '600 36px Inter, sans-serif';
    ctx.fillText('CORRIDOR SCORE UP', 318, 818);

    const bars = [
      ['Lighting (20%)', 0.55 + (score - 62) / 60, '#10B981'],
      ['Incident History (25%)', 0.72, '#22D3EE'],
      ['Help Access (15%)', 0.84, '#14B8A6'],
      ['Road Condition (10%)', 0.76, '#F59E0B']
    ];
    bars.forEach(([label, pct, col], i) => {
      const y = 1120 + i * 150;
      ctx.fillStyle = '#CBD5E1'; ctx.font = '600 34px Inter, sans-serif';
      ctx.fillText(label, 72, y);
      roundRect(ctx, 72, y + 26, 880, 32, 16);
      ctx.fillStyle = 'rgba(255,255,255,0.09)'; ctx.fill();
      roundRect(ctx, 72, y + 26, Math.max(40, Math.min(880, 880 * pct)), 32, 16);
      ctx.fillStyle = col; ctx.fill();
    });

    roundRect(ctx, 72, 1740, 880, 120, 28);
    ctx.fillStyle = 'rgba(16,185,129,0.14)'; ctx.fill();
    ctx.fillStyle = '#6EE7B7'; ctx.font = '600 34px Inter, sans-serif';
    ctx.fillText('Streetlight fixed — penalty removed', 162, 1812);
  } else if (stepIndex === 4) {
    // 05: Route Comparison cards
    const cards = [
      { label: 'Route A • Bailey Rd', badge: 'SAFER ROUTE', score: 84, col: '#10B981', y: 340, sub: 'Police stn 280m • Well lit' },
      { label: 'Route B • Dark Alley', badge: 'HIGHER CAUTION', score: 58, col: '#F59E0B', y: 920, sub: '2 broken streetlights nearby' }
    ];
    cards.forEach((c) => {
      roundRect(ctx, 72, c.y, 880, 500, 40);
      ctx.fillStyle = c.col + '16'; ctx.fill();
      ctx.strokeStyle = c.col + '88'; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = c.col; ctx.font = '700 32px Inter, sans-serif';
      ctx.fillText(c.badge, 122, c.y + 84);
      ctx.fillStyle = '#F8FAFC'; ctx.font = '700 50px "Space Grotesk", sans-serif';
      ctx.fillText(c.label, 122, c.y + 162);
      ctx.fillStyle = '#CBD5E1'; ctx.font = '500 34px Inter, sans-serif';
      ctx.fillText(c.sub, 122, c.y + 232);
      ctx.strokeStyle = c.col; ctx.lineWidth = 22;
      ctx.beginPath(); ctx.arc(810, c.y + 300, 88, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (c.score / 100)); ctx.stroke();
      ctx.fillStyle = '#F8FAFC'; ctx.font = '700 56px "Space Grotesk", sans-serif';
      ctx.fillText(String(c.score), 776, c.y + 320);
    });
    ctx.fillStyle = '#67E8F9'; ctx.font = '600 34px Inter, sans-serif';
    ctx.fillText('7 weighted factors • Live explainable score', 150, 1590);
  } else {
    // 06: SOS countdown ring draining + action buttons
    const rem = 10 - Math.floor((t * 1.1) % 10);
    const frac = rem / 10;
    const gr = ctx.createRadialGradient(512, 690, 20, 512, 690, 260);
    gr.addColorStop(0, '#FF8A8A'); gr.addColorStop(0.55, '#EF4444'); gr.addColorStop(1, '#7F1D1D');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(512, 690, 210, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 22;
    ctx.beginPath(); ctx.arc(512, 690, 255, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#FCA5A5'; ctx.lineWidth = 22;
    ctx.beginPath(); ctx.arc(512, 690, 255, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '800 132px "Space Grotesk", sans-serif';
    ctx.fillText(String(rem), rem < 10 ? 470 : 426, 738);

    const btns = [
      ['Send SMS + GPS Link', '#22D3EE', '#03131A'],
      ['Share via WhatsApp', '#10B981', '#031A12'],
      ['Call 112 / 1091 Now', '#EF4444', '#FFFFFF']
    ];
    btns.forEach(([txt, bgc, fgc], i) => {
      roundRect(ctx, 72, 1140 + i * 170, 880, 132, 34);
      ctx.fillStyle = bgc; ctx.fill();
      ctx.fillStyle = fgc; ctx.font = '700 44px "Space Grotesk", sans-serif';
      ctx.fillText(txt, 256, 1222 + i * 170);
    });
  }
}

/* ==========================================================================
   Main 3D Film Engine
   ========================================================================== */
async function initHowToUse3D() {
  splitHeadings();
  const nav = wireNavigation();
  const loaderEl = document.getElementById('htu-loader');

  if (prefersReduced || !hasWebGL()) {
    activateFallback();
    return;
  }

  let tier = detectTier();
  let THREE, gsapMod, ScrollTrigger, RoomEnvironment, RoundedBoxGeometry,
      EffectComposer, RenderPass, UnrealBloomPass, ShaderPass, FXAAShader, OutputPass;

  try {
    const base = 'https://cdn.jsdelivr.net/npm/three@0.160.0';
    const [tMod, gMod, stMod, roomMod, rboxMod] = await Promise.all([
      import(`${base}/build/three.module.js`),
      import('https://cdn.jsdelivr.net/npm/gsap@3.12.5/index.js'),
      import('https://cdn.jsdelivr.net/npm/gsap@3.12.5/ScrollTrigger.js'),
      import(`${base}/examples/jsm/environments/RoomEnvironment.js`),
      import(`${base}/examples/jsm/geometries/RoundedBoxGeometry.js`)
    ]);
    THREE = tMod; gsapMod = gMod; ScrollTrigger = stMod;
    RoomEnvironment = roomMod.RoomEnvironment;
    RoundedBoxGeometry = rboxMod.RoundedBoxGeometry;

    if (tier !== 'LOW') {
      const [ec, rp, ub, sp, fx, op] = await Promise.all([
        import(`${base}/examples/jsm/postprocessing/EffectComposer.js`),
        import(`${base}/examples/jsm/postprocessing/RenderPass.js`),
        import(`${base}/examples/jsm/postprocessing/UnrealBloomPass.js`),
        import(`${base}/examples/jsm/postprocessing/ShaderPass.js`),
        import(`${base}/examples/jsm/shaders/FXAAShader.js`),
        import(`${base}/examples/jsm/postprocessing/OutputPass.js`)
      ]);
      EffectComposer = ec.EffectComposer; RenderPass = rp.RenderPass;
      UnrealBloomPass = ub.UnrealBloomPass; ShaderPass = sp.ShaderPass;
      FXAAShader = fx.FXAAShader; OutputPass = op.OutputPass;
    }
  } catch (err) {
    activateFallback();
    return;
  }

  const gsap = gsapMod.gsap || gsapMod.default;
  const ST = ScrollTrigger.ScrollTrigger || ScrollTrigger.default;
  if (gsap && ST) gsap.registerPlugin(ST);

  const canvas = document.getElementById('htu-3d-canvas');
  if (!canvas) return;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: tier === 'LOW', alpha: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.useLegacyLights = false;
  renderer.shadowMap.enabled = tier === 'HIGH';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const maxDpr = tier === 'HIGH' ? 1.5 : tier === 'MEDIUM' ? 1.25 : 1.0;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x060b16, 0.019);

  // Environment reflections for metal & glass
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.4, 220);

  // Gradient Night Sky Dome + Moon + Stars
  const skyUniforms = {
    topColor: { value: new THREE.Color(0x040711) },
    bottomColor: { value: new THREE.Color(0x0f2d3f) }
  };
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(140, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: skyUniforms,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 topColor; uniform vec3 bottomColor; varying vec3 vP; void main(){ float h = clamp((normalize(vP).y + 0.12) * 1.4, 0.0, 1.0); gl_FragColor = vec4(mix(bottomColor, topColor, pow(h, 0.72)), 1.0); }'
    })
  );
  scene.add(skyDome);

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xe2f1ff })
  );
  moon.position.set(-34, 42, -78);
  scene.add(moon);

  const starCount = tier === 'LOW' ? 180 : 420;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 80 + Math.random() * 45;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.random() * Math.PI * 0.42;
    starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    starPos[i * 3 + 1] = 16 + r * Math.cos(ph);
    starPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xdbeafe, size: 0.45, transparent: true, opacity: 0.78 }));
  scene.add(stars);

  // Lights
  const ambient = new THREE.AmbientLight(0x1f3557, 0.85);
  scene.add(ambient);
  const keyLight = new THREE.DirectionalLight(0x9bd6ff, 1.9);
  keyLight.position.set(-14, 24, 16);
  keyLight.castShadow = tier === 'HIGH';
  if (keyLight.castShadow) {
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -22; keyLight.shadow.camera.right = 22;
    keyLight.shadow.camera.top = 22; keyLight.shadow.camera.bottom = -22;
    keyLight.shadow.bias = -0.0005;
  }
  scene.add(keyLight);

  // Disposable textures
  const winTex = createWindowTexture(THREE);
  const roadRough = createRoadRoughnessTexture(THREE);
  const amberGlowTex = createGlowSpriteTex(THREE, '#FDE68A');
  const redGlowTex = createGlowSpriteTex(THREE, '#EF4444');
  const greenGlowTex = createGlowSpriteTex(THREE, '#10B981');

  // Patna City Diorama
  const city = new THREE.Group();
  city.position.set(0, -4.6, -2.5);
  scene.add(city);

  const groundMat = new THREE.MeshStandardMaterial({ color: 0x070d19, roughness: 0.75, metalness: 0.15 });
  const ground = new THREE.Mesh(new THREE.BoxGeometry(66, 0.6, 56), groundMat);
  ground.position.y = -0.3;
  ground.receiveShadow = true;
  city.add(ground);

  // Ganga river strip + shimmer
  const riverMat = new THREE.MeshPhysicalMaterial({ color: 0x072436, roughness: 0.16, metalness: 0.75, emissive: 0x063044, emissiveIntensity: 0.35 });
  const river = new THREE.Mesh(new THREE.PlaneGeometry(66, 7.5), riverMat);
  river.rotation.x = -Math.PI / 2;
  river.position.set(0, 0.03, -14.5);
  city.add(river);

  // Bridge over Ganga
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.45, 9.5), new THREE.MeshStandardMaterial({ color: 0x1a263a, roughness: 0.6 }));
  bridge.position.set(-4, 0.9, -14.5);
  bridge.castShadow = true;
  city.add(bridge);

  // Gandhi Maidan open park + low-poly trees
  const park = new THREE.Mesh(new THREE.PlaneGeometry(11, 8), new THREE.MeshStandardMaterial({ color: 0x0b2a1e, roughness: 0.9 }));
  park.rotation.x = -Math.PI / 2; park.position.set(9.5, 0.04, 1);
  city.add(park);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x124c34, roughness: 0.85 });
  const treeCoords = [[5.5,-2],[6.5,4],[13,-2],[13.5,3.5],[9.5,4.2],[12,0.5]];
  treeCoords.forEach(([tx, tz]) => {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.9, 6), trunkMat);
    tr.position.set(tx, 0.45, tz);
    const lf = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.8, 7), leafMat);
    lf.position.set(tx, 1.65, tz);
    city.add(tr, lf);
  });

  // Wet asphalt roads + dashed lane markings
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x0c1322, roughness: 0.42, roughnessMap: roadRough, metalness: 0.35 });
  const roadMain = new THREE.Mesh(new THREE.PlaneGeometry(58, 3.6), roadMat);
  roadMain.rotation.x = -Math.PI / 2; roadMain.position.set(0, 0.05, 0); roadMain.receiveShadow = true;
  const roadCross = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 30), roadMat);
  roadCross.rotation.x = -Math.PI / 2; roadCross.position.set(-4, 0.055, 2); roadCross.receiveShadow = true;
  city.add(roadMain, roadCross);

  const dashGeo = new THREE.PlaneGeometry(1.1, 0.14);
  const dashMat = new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.55 });
  const dashInst = new THREE.InstancedMesh(dashGeo, dashMat, 22);
  const dm = new THREE.Object3D();
  for (let i = 0; i < 22; i++) {
    dm.position.set(-22 + i * 2.1, 0.065, 0);
    dm.rotation.set(-Math.PI / 2, 0, 0);
    dm.updateMatrix();
    dashInst.setMatrixAt(i, dm.matrix);
  }
  city.add(dashInst);

  // Instanced buildings with procedural window emissiveMap + rooftop details
  const bData = [];
  for (let gx = -5; gx <= 5; gx++) {
    for (let gz = -2; gz <= 2; gz++) {
      if (gz === 0 || gx === -1 || (gx >= 1 && gx <= 3 && Math.abs(gz) <= 1)) continue;
      const x = gx * 4.2 + (Math.random() - 0.5) * 0.4;
      const z = gz * 4.2 + (gz > 0 ? 1.2 : -1.2);
      const h = 2.0 + Math.abs(Math.sin(gx * 4.7 + gz * 2.1)) * 6.4;
      bData.push({ x, z, h, w: 2.2 + Math.random() * 0.9, d: 2.2 + Math.random() * 0.9 });
    }
  }
  const bGeo = new RoundedBoxGeometry(1, 1, 1, 2, 0.08);
  const bMat = new THREE.MeshStandardMaterial({
    color: 0x0f1a2d,
    roughness: 0.58,
    metalness: 0.25,
    emissive: 0xffffff,
    emissiveMap: winTex,
    emissiveIntensity: 0.95
  });
  const bInst = new THREE.InstancedMesh(bGeo, bMat, bData.length);
  bInst.castShadow = tier === 'HIGH';
  bInst.receiveShadow = true;

  const tankGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.35, 8);
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
  const tankInst = new THREE.InstancedMesh(tankGeo, tankMat, bData.length);

  bData.forEach((b, i) => {
    dm.position.set(b.x, b.h / 2, b.z);
    dm.rotation.set(0, 0, 0);
    dm.scale.set(b.w, b.h, b.d);
    dm.updateMatrix();
    bInst.setMatrixAt(i, dm.matrix);

    dm.position.set(b.x + 0.3, b.h + 0.18, b.z - 0.2);
    dm.scale.set(1, 1, 1);
    dm.updateMatrix();
    tankInst.setMatrixAt(i, dm.matrix);
  });
  city.add(bInst, tankInst);

  // Patna Junction landmark block
  const station = new THREE.Mesh(
    new RoundedBoxGeometry(5.6, 2.2, 3.0, 2, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x16243b, roughness: 0.5, metalness: 0.25, emissive: 0x0ea5e9, emissiveIntensity: 0.22 })
  );
  station.position.set(-13.5, 1.1, 4.8);
  station.castShadow = tier === 'HIGH';
  city.add(station);

  // Streetlights (poles + heads + additive light cone + glow sprite)
  const lamps = [];
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.35 });
  const coneGeo = new THREE.ConeGeometry(1.7, 3.2, 16, 1, true);
  for (let i = 0; i < 6; i++) {
    const lx = -10.5 + i * 4.1;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.3, 6), poleMat);
    pole.position.set(lx, 1.65, -2.05);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfde68a }));
    head.position.set(lx, 3.35, -1.9);
    const cone = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({
      color: 0xfde68a, transparent: true, opacity: 0.14, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    cone.position.set(lx, 1.75, -1.9);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: amberGlowTex, color: 0xfde68a, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    sprite.scale.set(2.2, 2.2, 1);
    sprite.position.set(lx, 3.35, -1.9);
    city.add(pole, head, cone, sprite);
    lamps.push({ head, cone, sprite });
  }

  // Selective real PointLight near the action streetlight
  const actionLight = new THREE.PointLight(0xfde68a, 4.5, 13, 1.6);
  actionLight.position.set(-2.3, 3.2, -1.8);
  city.add(actionLight);

  // Instanced moving cars (headlights + taillights)
  const carCount = tier === 'LOW' ? 4 : 9;
  const carGeo = new THREE.BoxGeometry(1.1, 0.42, 0.56);
  const carMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 });
  const carInst = new THREE.InstancedMesh(carGeo, carMat, carCount);
  const hlGeo = new THREE.BoxGeometry(0.12, 0.14, 0.48);
  const hlMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const tlMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const hlInst = new THREE.InstancedMesh(hlGeo, hlMat, carCount);
  const tlInst = new THREE.InstancedMesh(hlGeo, tlMat, carCount);
  const cars = Array.from({ length: carCount }, (_, i) => ({
    dir: i % 2 === 0 ? 1 : -1,
    speed: 3.4 + (i % 3) * 1.15,
    offset: (i * 5.8) % 44 - 22,
    lane: i % 2 === 0 ? 0.85 : -0.85
  }));
  city.add(carInst, hlInst, tlInst);

  // Story actors: pin, crew van, repair wave, safe/risky routes, SOS rings & arcs
  const pinMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.6 });
  const pin = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 1), pinMat);
  pin.position.set(-2.3, 3.6, -1.8);
  city.add(pin);

  const vanMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0ea5e9, emissiveIntensity: 1.1, transparent: true, opacity: 0 });
  const crewVan = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.72, 0.78, 2, 0.1), vanMat);
  crewVan.position.set(-10, 0.45, -0.75);
  city.add(crewVan);

  const waveRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.85, 36), new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0, blending: THREE.AdditiveBlending }));
  waveRing.rotation.x = -Math.PI / 2;
  waveRing.position.set(-2.3, 0.12, -1.8);
  city.add(waveRing);

  const safeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-12, 0.35, 0.6), new THREE.Vector3(-4, 0.35, 0.4),
    new THREE.Vector3(4, 0.35, 0.6), new THREE.Vector3(11, 0.35, 1.0)
  ]);
  const safeLineMat = new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0 });
  city.add(new THREE.Mesh(new THREE.TubeGeometry(safeCurve, 42, 0.16, 8, false), safeLineMat));

  const riskyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-12, 0.35, 0.6), new THREE.Vector3(-4, 0.35, 6.2),
    new THREE.Vector3(5, 0.35, 5.8), new THREE.Vector3(11, 0.35, 1.0)
  ]);
  const riskyMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0 });
  city.add(new THREE.Mesh(new THREE.TubeGeometry(riskyCurve, 34, 0.1, 6, false), riskyMat));

  const pulseDot = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), new THREE.MeshBasicMaterial({ color: 0xa7f3d0, transparent: true, opacity: 0 }));
  city.add(pulseDot);

  const policeBeacon = new THREE.Sprite(new THREE.SpriteMaterial({ map: greenGlowTex, color: 0x10b981, transparent: true, opacity: 0, blending: THREE.AdditiveBlending }));
  policeBeacon.position.set(2, 1.8, -3.6); policeBeacon.scale.set(2.4, 2.4, 1);
  city.add(policeBeacon);

  const sosRing = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.98, 42), new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0, blending: THREE.AdditiveBlending }));
  sosRing.rotation.x = -Math.PI / 2;
  sosRing.position.set(0, 0.14, 0);
  city.add(sosRing);

  const sosArcMat = new THREE.LineBasicMaterial({ color: 0xff6b6b, transparent: true, opacity: 0 });
  const arcFam = new THREE.Line(new THREE.BufferGeometry().setFromPoints(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0,0.4,0), new THREE.Vector3(4,6,-2), new THREE.Vector3(8,1.5,-4)).getPoints(28)), sosArcMat);
  const arcPol = new THREE.Line(new THREE.BufferGeometry().setFromPoints(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0,0.4,0), new THREE.Vector3(-4,5.5,-3), new THREE.Vector3(-9,1.4,-4)).getPoints(28)), sosArcMat);
  city.add(arcFam, arcPol);

  // ========================================================================
  // Realistic Beveled Smartphone (Metal Frame + Clearcoat Glass + Camera Island)
  // ========================================================================
  const phoneGroup = new THREE.Group();
  const isMob = window.innerWidth <= 860;
  phoneGroup.position.set(isMob ? 0 : 2.9, isMob ? 1.8 : 0.35, isMob ? 2.5 : 4.2);
  phoneGroup.scale.setScalar(isMob ? 0.56 : 0.88);
  scene.add(phoneGroup);

  const metalMat = new THREE.MeshPhysicalMaterial({ color: 0x1e293b, metalness: 1.0, roughness: 0.28, clearcoat: 0.5 });
  const body = new THREE.Mesh(new RoundedBoxGeometry(3.15, 6.25, 0.3, 4, 0.26), metalMat);
  body.castShadow = tier === 'HIGH';
  phoneGroup.add(body);

  // Side buttons
  const sideBtn = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.68, 0.1), metalMat);
  sideBtn.position.set(1.6, 1.05, 0);
  phoneGroup.add(sideBtn);

  // Camera island on back
  const camIsland = new THREE.Mesh(new RoundedBoxGeometry(1.1, 1.1, 0.12, 3, 0.18), new THREE.MeshPhysicalMaterial({ color: 0x0b1220, metalness: 0.9, roughness: 0.2 }));
  camIsland.position.set(-0.7, 2.1, -0.18);
  phoneGroup.add(camIsland);

  // Screen canvas (1024×2048 crisp UI + emissive + clearcoat glass layer)
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 1024; screenCanvas.height = 2048;
  const sctx = screenCanvas.getContext('2d');
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  drawPhoneScreen(sctx, 0, 0);

  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.86, 5.88),
    new THREE.MeshBasicMaterial({ map: screenTex })
  );
  screenMesh.position.z = 0.156;
  phoneGroup.add(screenMesh);

  // Glass clearcoat overlay for realistic environment reflections
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.88, 5.92),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, roughness: 0.05, metalness: 0.1, clearcoat: 1.0, clearcoatRoughness: 0.04, reflectivity: 1.0 })
  );
  glass.position.z = 0.162;
  phoneGroup.add(glass);

  // Dynamic Island notch
  const notch = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.18, 0.03, 2, 0.08), new THREE.MeshBasicMaterial({ color: 0x02040a }));
  notch.position.set(0, 2.74, 0.168);
  phoneGroup.add(notch);

  // Faint colored light cast from phone screen onto city beneath
  const screenLight = new THREE.PointLight(0xf59e0b, 2.2, 10);
  screenLight.position.set(0, -1.5, 2.2);
  phoneGroup.add(screenLight);

  // Post-processing (EffectComposer + Bloom + Vignette/FilmGrain + FXAA) for MEDIUM/HIGH
  let composer = null, bloomPass = null;
  function buildComposer() {
    if (tier === 'LOW' || !EffectComposer) { composer = null; return; }
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.36, 0.55, 0.72);
    composer.addPass(bloomPass);
    const fxaa = new ShaderPass(FXAAShader);
    fxaa.material.uniforms['resolution'].value.set(1 / (window.innerWidth * renderer.getPixelRatio()), 1 / (window.innerHeight * renderer.getPixelRatio()));
    composer.addPass(fxaa);
    const vignetteGrain = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uTime: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform sampler2D tDiffuse; uniform float uTime; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); float d = distance(vUv, vec2(0.5)); c.rgb *= mix(1.0, 0.78, smoothstep(0.45, 0.95, d)); float n = fract(sin(dot(vUv + uTime * 0.01, vec2(12.9898,78.233))) * 43758.5453); c.rgb += (n - 0.5) * 0.018; gl_FragColor = c; }'
    });
    composer.addPass(vignetteGrain);
    composer.addPass(new OutputPass());
    composer.__vg = vignetteGrain;
  }
  buildComposer();

  // Camera shots per step
  const shots = [
    { pos: [1.4, 3.8, 15.8], look: [1.2, -0.8, -0.5], fov: 42 }, // 01 Report
    { pos: [0.2, 4.9, 14.8], look: [0.9, -0.5, -0.6], fov: 40 }, // 02 Track
    { pos: [2.6, 4.2, 15.4], look: [1.2, -0.7, -0.4], fov: 41 }, // 03 Officer fix
    { pos: [-1.0, 6.2, 16.4], look: [0.5, -1.2, -1.0], fov: 44 }, // 04 Score wave
    { pos: [0.8, 8.2, 17.8], look: [0.2, -2.0, -1.4], fov: 45 }, // 05 Safe route
    { pos: [1.2, 4.6, 14.5], look: [1.2, -0.6, 0.0], fov: 40 }, // 06 SOS
    { pos: [0.0, 9.5, 22.0], look: [0.0, -1.8, -2.0], fov: 46 }  // Closing pullback
  ];
  const screenColors = [0xf59e0b, 0x22d3ee, 0x10b981, 0x10b981, 0x14b8a6, 0xef4444];

  let currentStep = 0;
  let closingMode = false;
  let duskMode = false;
  let ptrX = 0, ptrY = 0;

  if (ST) {
    nav.sections.forEach((sec, idx) => {
      ST.create({
        trigger: sec,
        start: 'top center',
        end: 'bottom center',
        onEnter: () => { currentStep = idx; closingMode = false; nav.setActiveUI(idx, 0.1); },
        onEnterBack: () => { currentStep = idx; closingMode = false; nav.setActiveUI(idx, 0.9); },
        onUpdate: (self) => { if (!closingMode) nav.setActiveUI(idx, self.progress); }
      });
    });
    if (nav.closingSec) {
      ST.create({
        trigger: nav.closingSec,
        start: 'top 65%',
        onEnter: () => { closingMode = true; },
        onLeaveBack: () => { closingMode = false; }
      });
    }
  }

  // Night <-> Dusk toggle
  const toggleBtn = document.getElementById('htu-light-toggle');
  toggleBtn?.addEventListener('click', () => {
    duskMode = !duskMode;
    document.body.classList.toggle('htu-dusk', duskMode);
    toggleBtn.innerHTML = duskMode
      ? '<i class="fa-solid fa-moon"></i> Streetlights off'
      : '<i class="fa-solid fa-lightbulb"></i> Streetlights on';
    if (gsap) {
      gsap.to(skyUniforms.topColor.value, { r: duskMode ? 0.14 : 0.015, g: duskMode ? 0.16 : 0.027, b: duskMode ? 0.28 : 0.066, duration: 0.7 });
      gsap.to(skyUniforms.bottomColor.value, { r: duskMode ? 0.42 : 0.06, g: duskMode ? 0.25 : 0.17, b: duskMode ? 0.22 : 0.24, duration: 0.7 });
      gsap.to(ambient, { intensity: duskMode ? 1.85 : 0.85, duration: 0.7 });
      gsap.to(keyLight, { intensity: duskMode ? 2.4 : 1.9, duration: 0.7 });
    }
    scene.fog.color.setHex(duskMode ? 0x1c2036 : 0x060b16);
  });

  // Optional WebAudio Sound Toggle (OFF by default, never autoplay)
  let audioCtx = null, humGain = null, soundOn = false;
  const soundBtn = document.getElementById('htu-sound-toggle');
  soundBtn?.addEventListener('click', () => {
    soundOn = !soundOn;
    soundBtn.innerHTML = soundOn ? '<i class="fa-solid fa-volume-high"></i> Sound on' : '<i class="fa-solid fa-volume-xmark"></i> Sound off';
    if (soundOn) {
      try {
        if (!audioCtx) {
          audioCtx = new (window.AudioContext || window.webkitAudioContext)();
          const osc = audioCtx.createOscillator();
          humGain = audioCtx.createGain();
          osc.type = 'sine'; osc.frequency.value = 68;
          humGain.gain.value = 0.025;
          osc.connect(humGain); humGain.connect(audioCtx.destination);
          osc.start();
        }
        audioCtx.resume();
        if (humGain) humGain.gain.value = 0.025;
      } catch (e) {}
    } else if (humGain) {
      humGain.gain.value = 0;
    }
  });

  // Desktop mouse tilt + Mobile device orientation (only after tap)
  window.addEventListener('pointermove', (e) => {
    ptrX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    ptrY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  }, { passive: true });
  document.addEventListener('click', () => {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission().then((st) => {
        if (st === 'granted') {
          window.addEventListener('deviceorientation', (e) => {
            ptrX = Math.max(-1, Math.min(1, (e.gamma || 0) / 30));
            ptrY = Math.max(-1, Math.min(1, ((e.beta || 45) - 45) / 30));
          }, { passive: true });
        }
      }).catch(() => {});
    }
  }, { once: true });

  window.addEventListener('resize', () => {
    const mobileNow = window.innerWidth <= 860;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    if (composer) composer.setSize(window.innerWidth, window.innerHeight);
    phoneGroup.position.set(mobileNow ? 0 : 2.9, mobileNow ? 1.8 : 0.35, mobileNow ? 2.5 : 4.2);
    phoneGroup.scale.setScalar(mobileNow ? 0.56 : 0.88);
  }, { passive: true });

  // Pause on hidden tab + dispose on unload
  let running = !document.hidden;
  let rafId = null;
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running && !rafId) rafId = requestAnimationFrame(render);
  });
  window.addEventListener('pagehide', () => {
    [winTex, roadRough, amberGlowTex, redGlowTex, greenGlowTex, screenTex, envTex].forEach((t) => t?.dispose());
    audioCtx?.close?.();
  });

  // Hide thin loader & fade canvas in immediately
  canvas.classList.add('is-ready');
  loaderEl?.classList.add('is-done');

  // First-2-second FPS watcher for automatic tier downgrade
  let frames = 0, fpsStart = performance.now(), fpsChecked = false;
  let lastDraw = 0;

  function render(now) {
    rafId = null;
    if (!running) return;
    const t = now * 0.001;

    if (!fpsChecked) {
      frames++;
      if (now - fpsStart > 2000) {
        fpsChecked = true;
        const fps = (frames * 1000) / (now - fpsStart);
        if (fps < 45 && tier !== 'LOW') {
          tier = 'LOW';
          renderer.shadowMap.enabled = false;
          keyLight.castShadow = false;
          renderer.setPixelRatio(1);
          composer = null;
        }
      }
    }

    // Animated phone screen (~30 fps active)
    if (now - lastDraw > 34) {
      drawPhoneScreen(sctx, currentStep, t);
      screenTex.needsUpdate = true;
      lastDraw = now;
    }

    // Screen-matching ambient light & bloom boost on SOS
    screenLight.color.setHex(screenColors[currentStep] || 0x22d3ee);
    if (bloomPass) {
      bloomPass.strength += ((currentStep === 5 ? 0.56 : closingMode ? 0.48 : 0.34) - bloomPass.strength) * 0.08;
    }

    // Cinematic camera blend + gentle handheld drift
    const shot = closingMode ? shots[6] : shots[currentStep];
    const driftX = Math.sin(t * 0.65) * 0.14;
    const driftY = Math.cos(t * 0.5) * 0.09;
    camera.position.x += (shot.pos[0] + ptrX * 0.55 + driftX - camera.position.x) * 0.045;
    camera.position.y += (shot.pos[1] - ptrY * 0.32 + driftY - camera.position.y) * 0.045;
    camera.position.z += (shot.pos[2] - camera.position.z) * 0.045;
    camera.fov += (shot.fov - camera.fov) * 0.05;
    camera.updateProjectionMatrix();
    camera.lookAt(window.innerWidth <= 860 ? 0 : shot.look[0], shot.look[1], shot.look[2]);

    // Phone breathing & tilt
    phoneGroup.rotation.y += ((currentStep % 2 === 0 ? -0.22 : 0.16) + ptrX * 0.18 - phoneGroup.rotation.y) * 0.06;
    phoneGroup.rotation.x += (0.04 + ptrY * 0.08 - phoneGroup.rotation.x) * 0.06;
    phoneGroup.position.y += ((window.innerWidth <= 860 ? 1.8 : 0.35) + Math.sin(t * 1.25) * 0.15 - phoneGroup.position.y) * 0.06;

    // Shimmering Ganga river
    riverMat.emissiveIntensity = 0.28 + Math.sin(t * 1.8) * 0.1;

    // Moving cars with headlights/taillights
    cars.forEach((c, i) => {
      const x = ((c.offset + t * c.speed * c.dir + 30) % 60 + 60) % 60 - 30;
      dm.position.set(x, 0.26, c.lane);
      dm.rotation.set(0, c.dir > 0 ? 0 : Math.PI, 0);
      dm.scale.set(1, 1, 1);
      dm.updateMatrix();
      carInst.setMatrixAt(i, dm.matrix);
      dm.position.set(x + c.dir * 0.56, 0.24, c.lane);
      hlInst.setMatrixAt(i, dm.matrix);
      dm.position.set(x - c.dir * 0.56, 0.24, c.lane);
      tlInst.setMatrixAt(i, dm.matrix);
    });
    carInst.instanceMatrix.needsUpdate = true;
    hlInst.instanceMatrix.needsUpdate = true;
    tlInst.instanceMatrix.needsUpdate = true;

    // Streetlight & step-linked story FX
    const lampAlpha = duskMode ? 0.35 : 0.92;
    lamps.forEach((l, i) => {
      const isBroken = currentStep === 0 && i === 2;
      const op = isBroken ? (Math.sin(t * 20) > 0.25 ? 0.12 : 0.0) : currentStep === 3 ? Math.min(1, lampAlpha + Math.sin(t * 2.5 - i * 0.7) * 0.25) : lampAlpha;
      l.cone.material.opacity = op * 0.16;
      l.sprite.material.opacity = op * 0.9;
      l.head.material.color.setHex(currentStep === 3 || closingMode ? 0x6ee7b7 : 0xfde68a);
      l.cone.material.color.setHex(currentStep === 3 || closingMode ? 0x10b981 : 0xfde68a);
    });
    actionLight.intensity = (currentStep === 0 && Math.sin(t * 20) < 0.25) ? 0.2 : (currentStep === 3 ? 6.5 : 4.2);
    actionLight.color.setHex(currentStep === 3 ? 0x10b981 : 0xfde68a);

    pinMat.color.setHex(currentStep >= 2 ? 0x10b981 : 0xef4444);
    pinMat.emissive.setHex(currentStep >= 2 ? 0x10b981 : 0xef4444);
    pin.position.y = currentStep === 0 ? 3.5 + Math.abs(Math.sin(t * 3.8)) * 0.85 : 3.2;
    pin.rotation.y = t * 1.9;

    vanMat.opacity += ((currentStep === 2 ? 0.95 : 0) - vanMat.opacity) * 0.08;
    if (currentStep === 2) crewVan.position.x = -10 + ((t * 2.4) % 8.2);

    if (currentStep === 3) {
      const wp = (t * 0.75) % 1;
      waveRing.scale.setScalar(0.8 + wp * 9.0);
      waveRing.material.opacity = (1 - wp) * 0.8;
    } else waveRing.material.opacity = 0;

    const showRoutes = currentStep === 4 ? 1 : 0;
    safeLineMat.opacity += (showRoutes * 0.95 - safeLineMat.opacity) * 0.08;
    riskyMat.opacity += (showRoutes * 0.72 - riskyMat.opacity) * 0.08;
    pulseDot.material.opacity += (showRoutes * 0.98 - pulseDot.material.opacity) * 0.08;
    policeBeacon.material.opacity += (showRoutes * 0.95 - policeBeacon.material.opacity) * 0.08;
    if (currentStep === 4) pulseDot.position.copy(safeCurve.getPoint((t * 0.32) % 1));

    const showSos = currentStep === 5 ? 1 : 0;
    sosArcMat.opacity += (showSos * 0.85 - sosArcMat.opacity) * 0.1;
    if (currentStep === 5) {
      const sp = (t * 1.15) % 1;
      sosRing.scale.setScalar(0.8 + sp * 9.5);
      sosRing.material.opacity = (1 - sp) * 0.88;
    } else sosRing.material.opacity = 0;

    if (composer) {
      composer.__vg.uniforms.uTime.value = t;
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
    rafId = requestAnimationFrame(render);
  }

  rafId = requestAnimationFrame(render);
}

// Instant UI; defer 3D initialization until after first paint
if ('requestIdleCallback' in window) window.requestIdleCallback(initHowToUse3D, { timeout: 600 });
else setTimeout(initHowToUse3D, 120);
