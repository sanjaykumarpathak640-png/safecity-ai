/**
 * SafeCity AI — "How to Use" Scroll-Driven 3D Story
 * Three.js (0.160.0 ES module) + GSAP 3 + ScrollTrigger from cdn.jsdelivr.net
 * Features:
 *  - Mini low-poly Patna night city diorama (instanced buildings, windows, streetlights,
 *    Ganga river strip, Gandhi Maidan ground, Patna Junction landmark)
 *  - Beveled 3D smartphone with dynamic CanvasTexture mockups for all 6 steps
 *  - Cinematic scroll-linked camera moves, step animations, pill navigator, keyboard arrows
 *  - "Streetlights on / off" toggle (Night vs Dusk)
 *  - Clean non-3D CSS fallback when WebGL is unavailable or prefers-reduced-motion is on
 */

const STEP_LABELS = [
  '01 Report', '02 Track', '03 Officer fix', '04 Score updates', '05 Safe route', '06 SOS'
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

function activateFallback() {
  document.body.classList.add('htu-fallback-mode');
}

function wireStaticNavigation(onJump) {
  const pillBtns = Array.from(document.querySelectorAll('.htu-pill-btn'));
  const sections = Array.from(document.querySelectorAll('.htu-step-section'));
  const progressBar = document.getElementById('htu-progress-bar');

  let activeStep = 0;

  function setActiveUI(idx) {
    activeStep = Math.max(0, Math.min(sections.length - 1, idx));
    pillBtns.forEach((b, i) => b.classList.toggle('active', i === activeStep));
    sections.forEach((s, i) => s.classList.toggle('is-active', i === activeStep));
    const activePill = pillBtns[activeStep];
    if (activePill && activePill.scrollIntoView) {
      activePill.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    }
  }

  function jumpToStep(idx) {
    const clamped = Math.max(0, Math.min(sections.length - 1, idx));
    sections[clamped]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActiveUI(clamped);
    if (onJump) onJump(clamped);
  }

  pillBtns.forEach((btn, i) => {
    btn.addEventListener('click', () => jumpToStep(i));
  });

  window.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      jumpToStep(activeStep + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      jumpToStep(activeStep - 1);
    }
  });

  window.addEventListener('scroll', () => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (progressBar) {
      progressBar.style.width = `${Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100)).toFixed(2)}%`;
    }
  }, { passive: true });

  setActiveUI(0);
  return { setActiveUI, jumpToStep, sections };
}

/* ==========================================================================
   Dynamic 512×1024 Phone Screen Mockup Renderer (CanvasTexture)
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

function drawPhoneScreen(ctx, stepIndex, phase = 0.5) {
  const W = 512, H = 1024;
  // Background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#070E1D');
  bg.addColorStop(1, '#040812');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle status bar
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 20px Inter, sans-serif';
  ctx.fillText('SafeCity AI', 36, 70);
  ctx.fillStyle = '#10B981';
  ctx.beginPath();
  ctx.arc(W - 44, 62, 7, 0, Math.PI * 2);
  ctx.fill();

  const stepTitles = [
    'Report a Problem',
    'Complaint Tracking',
    'Officer Console',
    'Safety Score Loop',
    'SafeRoute Compare',
    'Emergency SOS'
  ];
  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 34px "Space Grotesk", Inter, sans-serif';
  ctx.fillText(stepTitles[stepIndex] || 'SafeCity AI', 36, 134);

  if (stepIndex === 0) {
    // 01: Report Form
    const cats = ['Streetlight', 'Pothole', 'Drainage', 'Garbage'];
    cats.forEach((label, i) => {
      const cx = 36 + (i % 2) * 224;
      const cy = 166 + Math.floor(i / 2) * 58;
      ctx.fillStyle = i === 0 ? 'rgba(245,158,11,0.22)' : 'rgba(255,255,255,0.06)';
      ctx.strokeStyle = i === 0 ? '#F59E0B' : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      roundRect(ctx, cx, cy, 208, 46, 23);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = i === 0 ? '#FCD34D' : '#CBD5E1';
      ctx.font = '600 21px Inter, sans-serif';
      ctx.fillText(label, cx + 22, cy + 30);
    });

    // Photo thumbnail mockup
    roundRect(ctx, 36, 306, 440, 175, 18);
    ctx.fillStyle = '#0F1B30';
    ctx.fill();
    ctx.strokeStyle = 'rgba(34,211,238,0.45)';
    ctx.setLineDash([8, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#22D3EE';
    ctx.font = '600 22px Inter, sans-serif';
    ctx.fillText('Photo attached: streetlight.jpg', 78, 402);

    // Mini map with bouncing red pin
    roundRect(ctx, 36, 510, 440, 210, 18);
    ctx.fillStyle = '#0B1628';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(36, 615); ctx.lineTo(476, 615);
    ctx.moveTo(256, 510); ctx.lineTo(256, 720);
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(256, 598 - Math.abs(Math.sin(phase * Math.PI * 2)) * 12, 18, 0, Math.PI * 2);
    ctx.fill();

    // Severity chips 1–5
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 20px Inter, sans-serif';
    ctx.fillText('Severity Level', 36, 768);
    const sevColors = ['#10B981', '#14B8A6', '#F59E0B', '#F97316', '#EF4444'];
    for (let i = 0; i < 5; i++) {
      const sx = 36 + i * 88;
      ctx.fillStyle = i === 3 ? sevColors[i] : 'rgba(255,255,255,0.08)';
      roundRect(ctx, sx, 788, 76, 52, 26);
      ctx.fill();
      ctx.fillStyle = i === 3 ? '#071018' : '#E2E8F0';
      ctx.font = '700 22px Inter, sans-serif';
      ctx.fillText(String(i + 1), sx + 32, 822);
    }

    // Submit button
    const pressed = phase > 0.65;
    const btnGrad = ctx.createLinearGradient(36, 875, 476, 875);
    btnGrad.addColorStop(0, '#14B8A6');
    btnGrad.addColorStop(1, '#22D3EE');
    ctx.fillStyle = btnGrad;
    roundRect(ctx, 36 + (pressed ? 6 : 0), 878 + (pressed ? 4 : 0), 440 - (pressed ? 12 : 0), 74, 18);
    ctx.fill();
    ctx.fillStyle = '#03131A';
    ctx.font = '700 26px Inter, sans-serif';
    ctx.fillText(pressed ? 'Submitting...' : 'Submit Report', 168, 924);

  } else if (stepIndex === 1) {
    // 02: Tracking code card + 3-step timeline
    roundRect(ctx, 36, 178, 440, 200, 22);
    ctx.fillStyle = 'rgba(16,185,129,0.12)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(16,185,129,0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 20px Inter, sans-serif';
    ctx.fillText('YOUR TRACKING CODE', 132, 232);
    ctx.fillStyle = '#22D3EE';
    ctx.font = '700 44px "JetBrains Mono", monospace';
    ctx.fillText('SC-2026-1001', 90, 298);
    ctx.fillStyle = '#FCD34D';
    ctx.font = '600 22px Inter, sans-serif';
    ctx.fillText('Status: Pending Verification', 112, 344);

    // 3-step timeline
    const steps = ['Submitted', 'In progress', 'Fixed & verified'];
    steps.forEach((lbl, i) => {
      const y = 468 + i * 145;
      if (i < 2) {
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(78, y + 24);
        ctx.lineTo(78, y + 128);
        ctx.stroke();
      }
      ctx.fillStyle = i === 0 ? '#10B981' : 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.arc(78, y, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i === 0 ? '#F8FAFC' : '#64748B';
      ctx.font = '700 28px "Space Grotesk", Inter, sans-serif';
      ctx.fillText(lbl, 128, y + 9);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '400 20px Inter, sans-serif';
      ctx.fillText(i === 0 ? 'Logged at Bailey Road, Patna' : 'Awaiting next update', 128, y + 42);
    });

  } else if (stepIndex === 2) {
    // 03: Officer console + before/after proof
    roundRect(ctx, 36, 178, 440, 120, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fill();
    ctx.fillStyle = '#22D3EE';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText('SC-2026-1002', 62, 222);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 22px Inter, sans-serif';
    ctx.fillText('Broken Streetlight · Bailey Rd', 62, 264);

    // Status dropdown set to Fixed
    roundRect(ctx, 36, 330, 440, 74, 16);
    ctx.fillStyle = 'rgba(16,185,129,0.16)';
    ctx.fill();
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#6EE7B7';
    ctx.font = '700 24px Inter, sans-serif';
    ctx.fillText('Status:  Fixed & Verified  ▾', 62, 376);

    // Before / After photo pair
    ['BEFORE', 'AFTER PROOF'].forEach((tag, i) => {
      const px = 36 + i * 230;
      roundRect(ctx, px, 448, 210, 260, 18);
      ctx.fillStyle = i === 0 ? '#1F1320' : '#0D2A24';
      ctx.fill();
      ctx.strokeStyle = i === 0 ? 'rgba(239,68,68,0.5)' : 'rgba(16,185,129,0.6)';
      ctx.stroke();
      ctx.fillStyle = i === 0 ? '#FCA5A5' : '#6EE7B7';
      ctx.font = '700 18px "JetBrains Mono", monospace';
      ctx.fillText(tag, px + 20, 488);
      ctx.fillStyle = i === 0 ? '#475569' : '#FDE68A';
      ctx.beginPath();
      ctx.arc(px + 105, 580, i === 0 ? 22 : 34, 0, Math.PI * 2);
      ctx.fill();
    });

    // Save button
    ctx.fillStyle = '#10B981';
    roundRect(ctx, 36, 765, 440, 76, 18);
    ctx.fill();
    ctx.fillStyle = '#031A12';
    ctx.font = '700 26px Inter, sans-serif';
    ctx.fillText('Save Verification Proof', 102, 812);

  } else if (stepIndex === 3) {
    // 04: Score ring animating up + Lighting factor bar
    const score = Math.round(65 + Math.min(1, phase * 1.15) * 15);
    const cx = 256, cy = 356, rad = 128;
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#10B981';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, rad, -Math.PI / 2, -Math.PI / 2 + (score / 100) * Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 78px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(score), cx, cy + 20);
    ctx.fillStyle = '#6EE7B7';
    ctx.font = '600 22px Inter, sans-serif';
    ctx.fillText('SAFETY SCORE', cx, cy + 62);
    ctx.textAlign = 'left';

    // Lighting bar filling up
    ctx.fillStyle = '#E2E8F0';
    ctx.font = '600 24px Inter, sans-serif';
    ctx.fillText('Lighting Quality', 36, 578);
    ctx.fillStyle = '#10B981';
    ctx.fillText(`${Math.round(58 + Math.min(1, phase * 1.1) * 28)} / 100`, 365, 578);
    roundRect(ctx, 36, 600, 440, 26, 13);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    roundRect(ctx, 36, 600, 440 * (0.58 + Math.min(1, phase * 1.1) * 0.28), 26, 13);
    ctx.fillStyle = '#10B981';
    ctx.fill();

    // Notice pill
    roundRect(ctx, 36, 680, 440, 120, 18);
    ctx.fillStyle = 'rgba(16,185,129,0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(16,185,129,0.4)';
    ctx.stroke();
    ctx.fillStyle = '#A7F3D0';
    ctx.font = '600 22px Inter, sans-serif';
    ctx.fillText('Streetlight fixed — penalty', 68, 732);
    ctx.fillText('removed automatically.', 68, 766);

  } else if (stepIndex === 4) {
    // 05: Two route cards (Route A green, Route B amber)
    const cards = [
      { name: 'Route A · Fraser Rd', score: '83', color: '#10B981', badge: 'Safer Route', bars: [0.85, 0.9, 0.8] },
      { name: 'Route B · Bailey Rd', score: '65', color: '#F59E0B', badge: 'Alternate', bars: [0.62, 0.68, 0.6] }
    ];
    cards.forEach((c, i) => {
      const y = 180 + i * 338;
      roundRect(ctx, 36, y, 440, 300, 22);
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fill();
      ctx.strokeStyle = c.color;
      ctx.lineWidth = i === 0 ? 3 : 1.5;
      ctx.stroke();

      ctx.fillStyle = c.color;
      ctx.font = '700 20px Inter, sans-serif';
      ctx.fillText(c.badge.toUpperCase(), 62, y + 48);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '700 26px "Space Grotesk", sans-serif';
      ctx.fillText(c.name, 62, y + 92);

      // Ring score
      ctx.strokeStyle = c.color;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(406, y + 78, 42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '700 30px "Space Grotesk", sans-serif';
      ctx.fillText(c.score, 386, y + 89);

      // Mini factor bars
      ['Lighting', 'Help Access', 'Road'].forEach((fl, fi) => {
        const by = y + 150 + fi * 44;
        ctx.fillStyle = '#94A3B8';
        ctx.font = '500 18px Inter, sans-serif';
        ctx.fillText(fl, 62, by);
        roundRect(ctx, 190, by - 14, 250, 14, 7);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fill();
        roundRect(ctx, 190, by - 14, 250 * c.bars[fi], 14, 7);
        ctx.fillStyle = c.color;
        ctx.fill();
      });
    });

  } else {
    // 06: SOS pressed, countdown ring, Send alert panel
    const cx = 256, cy = 345;
    ctx.fillStyle = 'rgba(239,68,68,0.16)';
    ctx.beginPath();
    ctx.arc(cx, cy, 145 + Math.sin(phase * Math.PI * 4) * 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(cx, cy, 108, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 54px "Space Grotesk", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SOS', cx, cy + 12);
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText('10s · SIREN', cx, cy + 52);
    ctx.textAlign = 'left';

    // Send alert buttons
    const btns = [
      { label: 'Send SMS + Location', color: '#22D3EE', txt: '#03131A' },
      { label: 'Send via WhatsApp', color: '#10B981', txt: '#031A12' },
      { label: 'Call 112 / 1091', color: '#EF4444', txt: '#FFFFFF' }
    ];
    btns.forEach((b, i) => {
      const y = 555 + i * 108;
      roundRect(ctx, 36, y, 440, 82, 18);
      ctx.fillStyle = b.color;
      ctx.fill();
      ctx.fillStyle = b.txt;
      ctx.font = '700 25px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.label, 256, y + 50);
      ctx.textAlign = 'left';
    });
  }
}

/* ==========================================================================
   Main 3D Scene Initialization (Deferred After First Paint)
   ========================================================================== */
async function initHowToUse3D() {
  const nav = wireStaticNavigation();

  if (prefersReduced || !hasWebGL()) {
    activateFallback();
    return;
  }

  let THREE, gsapMod, ScrollTrigger;
  try {
    [THREE, gsapMod, ScrollTrigger] = await Promise.all([
      import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js'),
      import('https://cdn.jsdelivr.net/npm/gsap@3.12.5/index.js'),
      import('https://cdn.jsdelivr.net/npm/gsap@3.12.5/ScrollTrigger.js')
    ]);
  } catch (e) {
    activateFallback();
    return;
  }

  const gsap = gsapMod.gsap || gsapMod.default || window.gsap;
  const ST = ScrollTrigger.ScrollTrigger || ScrollTrigger.default;
  if (gsap && ST) gsap.registerPlugin(ST);

  const canvas = document.getElementById('htu-3d-canvas');
  if (!canvas) return;

  const isMobile = window.innerWidth <= 860;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isMobile,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.0 : 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x060a13, 0.022);

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.5, 180);
  camera.position.set(1.5, 4.8, 17);

  // Lighting (toggled between Night and Dusk)
  const ambient = new THREE.AmbientLight(0x1f3557, 1.25);
  scene.add(ambient);
  const keyLight = new THREE.DirectionalLight(0x7dd3fc, 1.3);
  keyLight.position.set(10, 18, 14);
  scene.add(keyLight);

  // Mini "Patna Night City" Diorama Group
  const city = new THREE.Group();
  city.position.set(isMobile ? 0 : 2.5, -5.2, -7.5);
  scene.add(city);

  // Ground plane
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x070d19, roughness: 0.9, metalness: 0.15 });
  const ground = new THREE.Mesh(new THREE.BoxGeometry(58, 0.4, 42), groundMat);
  ground.position.y = -0.2;
  city.add(ground);

  // Ganga River strip along the back edge
  const riverMat = new THREE.MeshStandardMaterial({
    color: 0x0a2540,
    emissive: 0x0e3a5c,
    emissiveIntensity: 0.55,
    roughness: 0.2,
    metalness: 0.75
  });
  const river = new THREE.Mesh(new THREE.BoxGeometry(58, 0.12, 7.5), riverMat);
  river.position.set(0, 0.01, -17);
  city.add(river);

  // Gandhi Maidan open green ground landmark
  const maidan = new THREE.Mesh(
    new THREE.BoxGeometry(9.5, 0.08, 7.5),
    new THREE.MeshStandardMaterial({ color: 0x0a2f26, emissive: 0x064e3b, emissiveIntensity: 0.45, roughness: 0.9 })
  );
  maidan.position.set(9.5, 0.04, -5.5);
  city.add(maidan);

  // Patna Junction station block landmark
  const station = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 2.2, 3.6),
    new THREE.MeshStandardMaterial({ color: 0x16243d, emissive: 0x1e3a5f, emissiveIntensity: 0.35, roughness: 0.6 })
  );
  station.position.set(-9, 1.1, 7.5);
  city.add(station);

  // Faint road grid lines
  const grid = new THREE.GridHelper(52, 16, 0x164e63, 0x0f1f36);
  grid.position.y = 0.03;
  grid.material.transparent = true;
  grid.material.opacity = 0.45;
  city.add(grid);

  // Instanced low-poly buildings + lit windows
  const blocks = [];
  for (let gx = -5; gx <= 5; gx++) {
    for (let gz = -2; gz <= 2; gz++) {
      // Keep main roads, Gandhi Maidan, and Patna Junction clear
      if (gx === 0 || gz === 0) continue;
      if (gx >= 2 && gx <= 4 && gz <= -1) continue;
      if (gx <= -2 && gx >= -3 && gz >= 1) continue;
      const x = gx * 4.2;
      const z = gz * 4.2;
      const h = 1.6 + (((gx * 7 + gz * 13) & 7) * 0.65);
      blocks.push({ x, z, w: 2.6, d: 2.6, h });
    }
  }

  const bGeo = new THREE.BoxGeometry(1, 1, 1);
  const bMat = new THREE.MeshStandardMaterial({ color: 0x0e192d, roughness: 0.65, metalness: 0.3 });
  const bMesh = new THREE.InstancedMesh(bGeo, bMat, blocks.length);
  const dummy = new THREE.Object3D();
  const winPts = [];

  blocks.forEach((b, i) => {
    dummy.position.set(b.x, b.h / 2, b.z);
    dummy.scale.set(b.w, b.h, b.d);
    dummy.updateMatrix();
    bMesh.setMatrixAt(i, dummy.matrix);
    for (let r = 0; r < Math.floor(b.h / 1.4); r++) {
      if ((i + r) % 2 === 0) {
        winPts.push({ x: b.x + (r % 2 === 0 ? -0.5 : 0.5), y: 0.9 + r * 1.2, z: b.z + b.d / 2 + 0.04, warm: i % 3 === 0 });
      }
    }
  });
  bMesh.instanceMatrix.needsUpdate = true;
  city.add(bMesh);

  const winGeo = new THREE.PlaneGeometry(0.42, 0.32);
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const winMesh = new THREE.InstancedMesh(winGeo, winMat, winPts.length);
  const col = new THREE.Color();
  winPts.forEach((w, i) => {
    dummy.position.set(w.x, w.y, w.z);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    winMesh.setMatrixAt(i, dummy.matrix);
    col.setHex(w.warm ? 0xfbbf24 : 0x67e8f9);
    winMesh.setColorAt(i, col);
  });
  winMesh.instanceMatrix.needsUpdate = true;
  if (winMesh.instanceColor) winMesh.instanceColor.needsUpdate = true;
  city.add(winMesh);

  // Instanced streetlights along safe avenue
  const lampCoords = [
    [-7, 2.2], [-3, 2.2], [0.5, 2.2], [4, 2.2], [7.5, 2.2], [9.5, -1.5]
  ];
  const poleGeo = new THREE.CylinderGeometry(0.05, 0.06, 1.8, 6);
  const poleMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
  const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampCoords.length);
  const lamps = [];
  const headGeo = new THREE.SphereGeometry(0.24, 8, 8);
  lampCoords.forEach(([x, z], i) => {
    dummy.position.set(x, 0.9, z);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);
    const lMat = new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.9 });
    const head = new THREE.Mesh(headGeo, lMat);
    head.position.set(x, 1.9, z);
    city.add(head);
    lamps.push(head);
  });
  poles.instanceMatrix.needsUpdate = true;
  city.add(poles);

  // Broken streetlight pin (red -> emerald green in step 3)
  const pinMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const pin = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), pinMat);
  pin.position.set(0.5, 3.2, 2.2);
  city.add(pin);

  // Floating tracking code sprite (Step 2)
  const codeCanvas = document.createElement('canvas');
  codeCanvas.width = 256; codeCanvas.height = 64;
  const cctx = codeCanvas.getContext('2d');
  cctx.fillStyle = 'rgba(7,12,24,0.92)';
  roundRect(cctx, 4, 8, 248, 48, 24);
  cctx.fill();
  cctx.strokeStyle = '#22D3EE';
  cctx.lineWidth = 3;
  cctx.stroke();
  cctx.fillStyle = '#67E8F9';
  cctx.font = '700 24px monospace';
  cctx.fillText('SC-2026-1001', 36, 40);
  const codeSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(codeCanvas), transparent: true, opacity: 0 }));
  codeSprite.position.set(0.5, 4.9, 2.2);
  codeSprite.scale.set(4.2, 1.05, 1);
  city.add(codeSprite);

  // Tiny crew van moving to the pin (Step 3)
  const crewVan = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.55, 0.65),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0 })
  );
  crewVan.position.set(-10, 0.35, 1.0);
  city.add(crewVan);

  // Expanding emerald repair wave ring (Step 4)
  const waveRing = new THREE.Mesh(
    new THREE.RingGeometry(0.6, 0.95, 32),
    new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0 })
  );
  waveRing.rotation.x = -Math.PI / 2;
  waveRing.position.set(0.5, 0.14, 2.2);
  city.add(waveRing);

  // Safe route & risky route lines (Step 5)
  const safePts = [
    new THREE.Vector3(-9, 0.18, 7.5),
    new THREE.Vector3(-9, 0.18, 2.0),
    new THREE.Vector3(0.5, 0.18, 2.0),
    new THREE.Vector3(9.5, 0.18, -5.5)
  ];
  const safeCurve = new THREE.CatmullRomCurve3(safePts, false, 'catmullrom', 0.12);
  const safeLineGeo = new THREE.BufferGeometry().setFromPoints(safeCurve.getPoints(64));
  const safeLineMat = new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0 });
  const safeLine = new THREE.Line(safeLineGeo, safeLineMat);
  city.add(safeLine);

  const pulseDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0 })
  );
  city.add(pulseDot);

  const riskyPts = [
    new THREE.Vector3(-9, 0.16, 7.5),
    new THREE.Vector3(-3, 0.16, -9),
    new THREE.Vector3(9.5, 0.16, -5.5)
  ];
  const riskyGeo = new THREE.BufferGeometry().setFromPoints(riskyPts);
  const riskyMat = new THREE.LineDashedMaterial({ color: 0xf59e0b, dashSize: 0.7, gapSize: 0.5, transparent: true, opacity: 0 });
  const riskyLine = new THREE.Line(riskyGeo, riskyMat);
  riskyLine.computeLineDistances();
  city.add(riskyLine);

  // Help point beacons near safer route (police + hospital)
  const policeBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.3, 12), new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0 }));
  policeBeacon.position.set(2.5, 0.8, 0.2);
  city.add(policeBeacon);
  const hospBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.3, 12), new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0 }));
  hospBeacon.position.set(7.5, 0.8, -1.5);
  city.add(hospBeacon);

  // SOS pulse ring + family/police lines (Step 6)
  const sosRing = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 0.85, 32),
    new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0 })
  );
  sosRing.rotation.x = -Math.PI / 2;
  sosRing.position.set(0.5, 0.22, 2.2);
  city.add(sosRing);

  const sosFamilyGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0.5, 0.5, 2.2),
    new THREE.Vector3(-9, 1.2, 7.5)
  ]);
  const sosFamilyLine = new THREE.Line(sosFamilyGeo, new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0 }));
  city.add(sosFamilyLine);

  const sosPoliceGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0.5, 0.5, 2.2),
    new THREE.Vector3(2.5, 1.2, 0.2)
  ]);
  const sosPoliceLine = new THREE.Line(sosPoliceGeo, new THREE.LineBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0 }));
  city.add(sosPoliceLine);

  /* ==========================================================================
     Realistic 3D Smartphone with Rounded Beveled Chassis & CanvasTexture Screen
     ========================================================================== */
  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(isMobile ? 0 : 2.9, isMobile ? 1.85 : 0.2, isMobile ? 2.5 : 4.2);
  phoneGroup.scale.setScalar(isMobile ? 0.62 : 0.92);
  scene.add(phoneGroup);

  const bodyShape = new THREE.Shape();
  const pw = 1.65, ph = 3.35, pr = 0.28;
  bodyShape.moveTo(-pw + pr, -ph);
  bodyShape.lineTo(pw - pr, -ph);
  bodyShape.quadraticCurveTo(pw, -ph, pw, -ph + pr);
  bodyShape.lineTo(pw, ph - pr);
  bodyShape.quadraticCurveTo(pw, ph, pw - pr, ph);
  bodyShape.lineTo(-pw + pr, ph);
  bodyShape.quadraticCurveTo(-pw, ph, -pw, ph - pr);
  bodyShape.lineTo(-pw, -ph + pr);
  bodyShape.quadraticCurveTo(-pw, -ph, -pw + pr, -ph);

  const chassisGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.06,
    bevelThickness: 0.06
  });
  chassisGeo.center();
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x162238,
    metalness: 0.78,
    roughness: 0.24
  });
  phoneGroup.add(new THREE.Mesh(chassisGeo, chassisMat));

  // Screen CanvasTexture
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 512;
  screenCanvas.height = 1024;
  const sctx = screenCanvas.getContext('2d');
  drawPhoneScreen(sctx, 0, 0.3);
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;

  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.02, 6.12),
    new THREE.MeshBasicMaterial({ map: screenTex })
  );
  screenMesh.position.z = 0.175;
  phoneGroup.add(screenMesh);

  // Subtle camera notch pill
  const notch = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.17),
    new THREE.MeshBasicMaterial({ color: 0x020617 })
  );
  notch.position.set(0, 2.86, 0.185);
  phoneGroup.add(notch);

  // Streetlights on / off (Night vs Dusk) toggle
  let duskMode = false;
  const toggleBtn = document.getElementById('htu-light-toggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      duskMode = !duskMode;
      document.body.classList.toggle('htu-dusk', duskMode);
      toggleBtn.innerHTML = duskMode
        ? '<i class="fa-solid fa-moon"></i> Streetlights off'
        : '<i class="fa-solid fa-lightbulb"></i> Streetlights on';
      ambient.intensity = duskMode ? 2.4 : 1.25;
      keyLight.color.setHex(duskMode ? 0xfdba74 : 0x7dd3fc);
      keyLight.intensity = duskMode ? 1.8 : 1.3;
      scene.fog.color.setHex(duskMode ? 0x131b2e : 0x060a13);
      groundMat.color.setHex(duskMode ? 0x162038 : 0x070d19);
    });
  }

  // Step state controlled by ScrollTrigger
  let currentStep = 0;
  let stepProgress = 0;

  const targetPhoneRot = [
    { y: -0.26, x: 0.04 },
    { y: 0.18, x: -0.02 },
    { y: -0.22, x: 0.03 },
    { y: 0.15, x: 0.0 },
    { y: -0.18, x: -0.04 },
    { y: 0.0, x: 0.05 }
  ];

  const targetCam = [
    { x: 1.4, y: 4.5, z: 16.5 },
    { x: 0.6, y: 5.2, z: 15.6 },
    { x: 2.2, y: 4.8, z: 16.0 },
    { x: -0.8, y: 5.4, z: 16.2 },
    { x: 0.8, y: 6.4, z: 17.5 },
    { x: 1.2, y: 5.0, z: 16.0 }
  ];

  if (ST) {
    nav.sections.forEach((sec, idx) => {
      ST.create({
        trigger: sec,
        start: 'top center',
        end: 'bottom center',
        onEnter: () => { currentStep = idx; nav.setActiveUI(idx); },
        onEnterBack: () => { currentStep = idx; nav.setActiveUI(idx); },
        onUpdate: (self) => {
          if (currentStep === idx) stepProgress = self.progress;
        }
      });
    });
  }

  // Parallax + Resize + Visibility pause
  let ptrX = 0, ptrY = 0;
  window.addEventListener('pointermove', (e) => {
    ptrX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    ptrY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  }, { passive: true });

  window.addEventListener('resize', () => {
    const mobileNow = window.innerWidth <= 860;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    phoneGroup.position.set(mobileNow ? 0 : 2.9, mobileNow ? 1.85 : 0.2, mobileNow ? 2.5 : 4.2);
    phoneGroup.scale.setScalar(mobileNow ? 0.62 : 0.92);
  }, { passive: true });

  let tabActive = !document.hidden;
  let rafId = null;
  document.addEventListener('visibilitychange', () => {
    tabActive = !document.hidden;
    if (tabActive && !rafId) rafId = requestAnimationFrame(render);
  });

  canvas.classList.add('is-ready');
  let lastDraw = 0;

  function render(now) {
    rafId = null;
    if (!tabActive) return;

    const t = now * 0.001;

    // Redraw phone screen smoothly (~12 fps cap keeps CPU super light)
    if (now - lastDraw > 85) {
      drawPhoneScreen(sctx, currentStep, (Math.sin(t * 1.4) + 1) * 0.5);
      screenTex.needsUpdate = true;
      lastDraw = now;
    }

    // Smooth phone float & rotation
    const prt = targetPhoneRot[currentStep] || targetPhoneRot[0];
    phoneGroup.rotation.y += (prt.y + ptrX * 0.16 - phoneGroup.rotation.y) * 0.07;
    phoneGroup.rotation.x += (prt.x + ptrY * 0.08 - phoneGroup.rotation.x) * 0.07;
    phoneGroup.position.y += ((window.innerWidth <= 860 ? 1.85 : 0.2) + Math.sin(t * 1.3) * 0.16 - phoneGroup.position.y) * 0.08;

    // Smooth camera move between steps
    const tc = targetCam[currentStep] || targetCam[0];
    camera.position.x += (tc.x + ptrX * 0.55 - camera.position.x) * 0.05;
    camera.position.y += (tc.y - ptrY * 0.35 - camera.position.y) * 0.05;
    camera.position.z += (tc.z - camera.position.z) * 0.05;
    camera.lookAt(window.innerWidth <= 860 ? 0 : 1.5, -0.4, 0);

    // Step-specific Patna diorama animations
    const lampBase = duskMode ? 0.28 : 0.92;
    lamps.forEach((l, i) => {
      if (currentStep === 0 && i === 2) {
        l.material.opacity = Math.sin(t * 18) > 0.2 ? 0.12 : 0.02; // broken lamp dark/flickering
      } else if (currentStep === 3) {
        l.material.opacity = Math.min(1, lampBase + Math.sin(t * 2 - i * 0.6) * 0.25);
        l.material.color.setHex(0x6ee7b7);
      } else {
        l.material.opacity = lampBase;
        l.material.color.setHex(0xfde68a);
      }
    });

    // Pin color & bounce
    pinMat.color.setHex(currentStep >= 2 ? 0x10b981 : 0xef4444);
    pin.rotation.y = t * 1.8;
    pin.position.y = currentStep === 0 ? 3.2 + Math.abs(Math.sin(t * 4)) * 0.9 : 3.0;

    // Step 2 floating tracking code
    codeSprite.material.opacity += ((currentStep === 1 ? 1 : 0) - codeSprite.material.opacity) * 0.1;

    // Step 3 crew van motion
    crewVan.material.opacity += ((currentStep === 2 ? 1 : 0) - crewVan.material.opacity) * 0.1;
    if (currentStep === 2) {
      crewVan.position.x = -8 + ((t * 2.2) % 8.5);
    }

    // Step 4 emerald repair wave ring
    if (currentStep === 3) {
      const wp = (t * 0.8) % 1;
      waveRing.scale.setScalar(0.8 + wp * 6.5);
      waveRing.material.opacity = (1 - wp) * 0.85;
    } else {
      waveRing.material.opacity = 0;
    }

    // Step 5 safe & risky route lines + help beacons
    const showRoutes = currentStep === 4 ? 1 : 0;
    safeLineMat.opacity += (showRoutes * 0.95 - safeLineMat.opacity) * 0.08;
    riskyMat.opacity += (showRoutes * 0.72 - riskyMat.opacity) * 0.08;
    pulseDot.material.opacity += (showRoutes * 0.95 - pulseDot.material.opacity) * 0.08;
    policeBeacon.material.opacity += (showRoutes * 0.9 - policeBeacon.material.opacity) * 0.08;
    hospBeacon.material.opacity += (showRoutes * 0.9 - hospBeacon.material.opacity) * 0.08;
    if (currentStep === 4) {
      pulseDot.position.copy(safeCurve.getPoint((t * 0.3) % 1));
    }

    // Step 6 SOS pulse + family/police rays
    const showSos = currentStep === 5 ? 1 : 0;
    sosFamilyLine.material.opacity += (showSos * 0.85 - sosFamilyLine.material.opacity) * 0.1;
    sosPoliceLine.material.opacity += (showSos * 0.85 - sosPoliceLine.material.opacity) * 0.1;
    if (currentStep === 5) {
      const sp = (t * 1.1) % 1;
      sosRing.scale.setScalar(0.7 + sp * 7.2);
      sosRing.material.opacity = (1 - sp) * 0.9;
    } else {
      sosRing.material.opacity = 0;
    }

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(render);
  }

  rafId = requestAnimationFrame(render);
}

// Defer heavy 3D initialization until after first paint so text & pill nav appear instantly
if ('requestIdleCallback' in window) {
  window.requestIdleCallback(initHowToUse3D, { timeout: 900 });
} else {
  setTimeout(initHowToUse3D, 150);
}
