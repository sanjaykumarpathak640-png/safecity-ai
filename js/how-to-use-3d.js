/**
 * SafeCity AI — "How to Use" Photoreal Top-Down Desk Scene
 * Real CC0 walnut PBR textures + CC0 HDRI reflections (Poly Haven) + warm desk lamp
 * soft shadows + crisp real HTML phone screen via CSS3DRenderer (with 1536×3072 CanvasTexture fallback).
 * Strictly pointer-events: none on all WebGL/CSS3D layers.
 */

const STEP_TOOLTIPS = [
  'Report a problem',
  'Get a tracking code',
  'Officer fixes with proof',
  'Safety score updates',
  'Compare safe routes',
  'SOS emergency help'
];

const prefersReduced =
  window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'));
  } catch (e) { return false; }
}

function detectTier() {
  const mobile = window.innerWidth <= 860 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const mem = navigator.deviceMemory || 4;
  const cores = navigator.hardwareConcurrency || 4;
  if (mobile || mem <= 2 || cores <= 2) return 'LOW';
  if (mem >= 8 && cores >= 6) return 'HIGH';
  return 'MEDIUM';
}

function activateFallback() {
  document.body.classList.add('htu-fallback-mode');
  document.getElementById('htu-loader')?.classList.add('is-done');
}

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
            const w = document.createElement('span'); w.className = 'htu-word';
            const inner = document.createElement('span'); inner.textContent = p;
            inner.style.setProperty('--wd', `${idx * 65}ms`); idx++;
            w.appendChild(inner); frag.appendChild(w);
          }
        });
        el.replaceChild(frag, node);
      }
    });
  });
}

function wireNav() {
  const pillNav = document.querySelector('.htu-pill-nav');
  const pillBtns = Array.from(document.querySelectorAll('.htu-pill-btn'));
  const sections = Array.from(document.querySelectorAll('.htu-step-section'));
  const closingSec = document.querySelector('.htu-closing-section');
  const progressBar = document.getElementById('htu-progress-bar');

  pillBtns.forEach((b, i) => {
    if (STEP_TOOLTIPS[i]) b.title = STEP_TOOLTIPS[i];
    if (!b.querySelector('.htu-pill-fill')) {
      const f = document.createElement('span'); f.className = 'htu-pill-fill'; b.appendChild(f);
    }
  });

  let slider = null;
  if (pillNav) {
    slider = document.createElement('span'); slider.className = 'htu-pill-slider';
    slider.setAttribute('aria-hidden', 'true'); pillNav.appendChild(slider);
  }
  let activeStep = 0;

  function moveSlider(i) {
    const b = pillBtns[i];
    if (!slider || !b) return;
    slider.style.width = `${b.offsetWidth}px`;
    slider.style.transform = `translate3d(${b.offsetLeft}px, 0, 0)`;
  }

  function setActiveUI(i, prog = 0) {
    activeStep = Math.max(0, Math.min(sections.length - 1, i));
    pillBtns.forEach((b, k) => {
      b.classList.toggle('active', k === activeStep);
      const fill = b.querySelector('.htu-pill-fill');
      if (fill) fill.style.width = k < activeStep ? '100%' : k === activeStep ? `${Math.round(prog * 100)}%` : '0%';
    });
    sections.forEach((s, k) => s.classList.toggle('is-active', k === activeStep));
    moveSlider(activeStep);
    if (window.innerWidth <= 860 && pillBtns[activeStep]?.scrollIntoView) {
      pillBtns[activeStep].scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    }
  }

  function jumpToStep(i) {
    const c = Math.max(0, Math.min(sections.length - 1, i));
    sections[c]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActiveUI(c, 0.15);
  }

  pillBtns.forEach((b, i) => b.addEventListener('click', () => jumpToStep(i)));
  window.addEventListener('resize', () => moveSlider(activeStep), { passive: true });
  window.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); jumpToStep(activeStep + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); jumpToStep(activeStep - 1); }
  });
  window.addEventListener('scroll', () => {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (progressBar) progressBar.style.width = `${Math.min(100, (window.scrollY / max) * 100).toFixed(2)}%`;
  }, { passive: true });

  requestAnimationFrame(() => setActiveUI(0, 0));
  return { setActiveUI, sections, closingSec };
}

/* Crisp Real HTML UI Templates for the CSS3D Phone Screen */
const SCREEN_HTML = [
  // 01 Report
  `<div class="htu-scr-notch"></div>
   <div class="htu-scr-status"><span>SafeCity AI</span><span class="htu-scr-dot" style="background:#F59E0B;"></span></div>
   <div class="htu-scr-title">Report a Problem</div>
   <div style="margin-bottom:8px;"><span class="htu-scr-chip amber">Streetlight</span><span class="htu-scr-chip">Pothole</span><span class="htu-scr-chip">Drainage</span><span class="htu-scr-chip">Garbage</span></div>
   <div class="htu-scr-box" style="border-style:dashed;border-color:rgba(34,211,238,0.45);text-align:center;padding:20px 10px;">
     <div style="color:#67E8F9;font-size:12px;font-weight:700;margin-bottom:4px;">Photo attached</div>
     <div style="font-size:11px;color:#94A3B8;">boring_road_lamp.jpg</div>
   </div>
   <div class="htu-scr-box" style="height:120px;position:relative;background:#0a1526;">
     <div style="position:absolute;inset:0;background:linear-gradient(to right,transparent 48%,rgba(255,255,255,0.08) 49%,rgba(255,255,255,0.08) 51%,transparent 52%),linear-gradient(to bottom,transparent 48%,rgba(255,255,255,0.08) 49%,rgba(255,255,255,0.08) 51%,transparent 52%);"></div>
     <div style="position:absolute;left:50%;top:50%;width:16px;height:16px;border-radius:50%;background:#EF4444;transform:translate(-50%,-50%);box-shadow:0 0 18px #EF4444;"></div>
     <div style="position:absolute;bottom:8px;left:10px;font-size:10px;color:#94A3B8;">Patna • Boring Road</div>
   </div>
   <div style="font-size:11px;color:#94A3B8;margin:4px 0 6px;">Severity level</div>
   <div style="display:flex;gap:6px;margin-bottom:14px;">
     <span style="flex:1;text-align:center;padding:6px 0;border-radius:999px;background:rgba(255,255,255,0.07);font-size:11px;">1</span>
     <span style="flex:1;text-align:center;padding:6px 0;border-radius:999px;background:rgba(255,255,255,0.07);font-size:11px;">2</span>
     <span style="flex:1;text-align:center;padding:6px 0;border-radius:999px;background:rgba(255,255,255,0.07);font-size:11px;">3</span>
     <span style="flex:1;text-align:center;padding:6px 0;border-radius:999px;background:#F97316;color:#050a14;font-weight:800;font-size:11px;">4</span>
     <span style="flex:1;text-align:center;padding:6px 0;border-radius:999px;background:rgba(255,255,255,0.07);font-size:11px;">5</span>
   </div>
   <div class="htu-scr-cta">Submit Report</div>`,
  // 02 Track
  `<div class="htu-scr-notch"></div>
   <div class="htu-scr-status"><span>SafeCity AI</span><span class="htu-scr-dot" style="background:#22D3EE;"></span></div>
   <div class="htu-scr-title">Complaint Tracking</div>
   <div class="htu-scr-box" style="border-color:rgba(34,211,238,0.45);background:rgba(34,211,238,0.1);padding:16px;">
     <div style="font-size:10px;letter-spacing:0.12em;color:#67E8F9;font-weight:700;">UNIQUE CODE</div>
     <div style="font-family:'JetBrains Mono',monospace;font-size:24px;font-weight:800;margin-top:4px;color:#fff;">SC-2026-1001</div>
   </div>
   <div class="htu-scr-box" style="display:flex;flex-direction:column;gap:18px;padding:18px 14px;flex:1;">
     <div style="display:flex;gap:12px;align-items:center;"><span style="width:16px;height:16px;border-radius:50%;background:#10B981;box-shadow:0 0 12px #10B981;"></span><div><div style="font-weight:700;font-size:13px;">Submitted</div><div style="font-size:11px;color:#94A3B8;">Photo &amp; pin verified</div></div></div>
     <div style="display:flex;gap:12px;align-items:center;"><span style="width:16px;height:16px;border-radius:50%;background:#F59E0B;"></span><div><div style="font-weight:700;font-size:13px;">In Progress</div><div style="font-size:11px;color:#94A3B8;">Crew assigned in Patna</div></div></div>
     <div style="display:flex;gap:12px;align-items:center;opacity:0.55;"><span style="width:16px;height:16px;border-radius:50%;background:#64748B;"></span><div><div style="font-weight:700;font-size:13px;">Fixed</div><div style="font-size:11px;color:#94A3B8;">Pending after photo</div></div></div>
   </div>`,
  // 03 Officer fix
  `<div class="htu-scr-notch"></div>
   <div class="htu-scr-status"><span>Officer Console</span><span class="htu-scr-dot"></span></div>
   <div class="htu-scr-title">Verify Repair Proof</div>
   <div class="htu-scr-box">
     <div style="font-size:12px;font-weight:700;">SC-2026-1001 • Streetlight</div>
     <div style="font-size:11px;color:#6EE7B7;margin-top:4px;">Status: Verified Fixed</div>
   </div>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
     <div class="htu-scr-box" style="text-align:center;border-color:rgba(239,68,68,0.45);background:#1a1015;padding:28px 8px;">
       <div style="font-size:10px;color:#FCA5A5;font-weight:700;">BEFORE</div>
       <div style="font-size:11px;color:#94A3B8;margin-top:6px;">Dark pole</div>
     </div>
     <div class="htu-scr-box" style="text-align:center;border-color:rgba(16,185,129,0.55);background:#0c221b;padding:28px 8px;">
       <div style="font-size:10px;color:#6EE7B7;font-weight:700;">AFTER</div>
       <div style="font-size:11px;color:#A7F3D0;margin-top:6px;">Lit &amp; tested</div>
     </div>
   </div>
   <div class="htu-scr-box" style="font-size:11px;color:#A7F3D0;background:rgba(16,185,129,0.09);border-color:rgba(16,185,129,0.35);">✓ After-repair photo attached. Nearby route penalty will be removed automatically.</div>
   <div class="htu-scr-cta" style="background:linear-gradient(135deg,#10B981,#059669);color:#02160f;">Save &amp; Mark Fixed</div>`,
  // 04 Score up
  `<div class="htu-scr-notch"></div>
   <div class="htu-scr-status"><span>Safety Engine</span><span class="htu-scr-dot"></span></div>
   <div class="htu-scr-title">Score Updated Live</div>
   <div style="width:136px;height:136px;border-radius:50%;border:10px solid #10B981;margin:8px auto 14px;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 0 28px rgba(16,185,129,0.32);">
     <span style="font-family:'Space Grotesk',sans-serif;font-size:38px;font-weight:800;line-height:1;color:#fff;">85</span>
     <span style="font-size:9px;color:#6EE7B7;letter-spacing:0.1em;margin-top:3px;">+17 POINTS</span>
   </div>
   <div class="htu-scr-box">
     <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;"><span>Lighting (20%)</span><strong style="color:#6EE7B7;">88</strong></div>
     <div style="height:6px;border-radius:99px;background:rgba(255,255,255,0.1);margin-bottom:10px;"><div style="width:88%;height:100%;border-radius:99px;background:#10B981;"></div></div>
     <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;"><span>Incident History (25%)</span><strong style="color:#67E8F9;">76</strong></div>
     <div style="height:6px;border-radius:99px;background:rgba(255,255,255,0.1);margin-bottom:10px;"><div style="width:76%;height:100%;border-radius:99px;background:#22D3EE;"></div></div>
     <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;"><span>Help Access (15%)</span><strong>84</strong></div>
     <div style="height:6px;border-radius:99px;background:rgba(255,255,255,0.1);"><div style="width:84%;height:100%;border-radius:99px;background:#14B8A6;"></div></div>
   </div>
   <div class="htu-scr-box" style="text-align:center;font-size:11px;color:#6EE7B7;border-color:rgba(16,185,129,0.4);background:rgba(16,185,129,0.1);">Streetlight fixed — penalty removed</div>`,
  // 05 Safe route
  `<div class="htu-scr-notch"></div>
   <div class="htu-scr-status"><span>SafeRoute AI</span><span class="htu-scr-dot"></span></div>
   <div class="htu-scr-title">Compare Routes</div>
   <div class="htu-scr-box" style="border-color:rgba(16,185,129,0.55);background:rgba(16,185,129,0.11);padding:14px;">
     <div style="display:flex;justify-content:space-between;align-items:center;">
       <div><span class="htu-scr-chip green" style="margin-bottom:4px;">SAFER ROUTE</span><div style="font-weight:700;font-size:14px;">Route A • Bailey Rd</div><div style="font-size:11px;color:#A7F3D0;">Police stn 280m • Well lit</div></div>
       <div style="width:48px;height:48px;border-radius:50%;border:5px solid #10B981;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px;">84</div>
     </div>
   </div>
   <div class="htu-scr-box" style="border-color:rgba(245,158,11,0.45);background:rgba(245,158,11,0.09);padding:14px;">
     <div style="display:flex;justify-content:space-between;align-items:center;">
       <div><span class="htu-scr-chip amber" style="margin-bottom:4px;">CAUTION</span><div style="font-weight:700;font-size:14px;">Route B • Side Lane</div><div style="font-size:11px;color:#FDE68A;">2 broken streetlights nearby</div></div>
       <div style="width:48px;height:48px;border-radius:50%;border:5px solid #F59E0B;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px;">58</div>
     </div>
   </div>
   <div style="font-size:11px;color:#94A3B8;text-align:center;margin-top:8px;">Scored live with 7 weighted civic factors</div>
   <div class="htu-scr-cta">Start Safer Navigation</div>`,
  // 06 SOS
  `<div class="htu-scr-notch"></div>
   <div class="htu-scr-status"><span>Emergency SOS</span><span class="htu-scr-dot" style="background:#EF4444;"></span></div>
   <div class="htu-scr-title">Help, One Tap Away</div>
   <div style="width:120px;height:120px;border-radius:50%;margin:10px auto 16px;background:radial-gradient(circle at 35% 30%,#ff8a8a,#ef4444,#7f1d1d);border:5px solid #FCA5A5;display:flex;align-items:center;justify-content:center;font-family:'Space Grotesk',sans-serif;font-weight:800;font-size:32px;color:#fff;box-shadow:0 0 32px rgba(239,68,68,0.6);">SOS</div>
   <div style="display:flex;flex-direction:column;gap:8px;margin-top:auto;">
     <div style="padding:11px;border-radius:12px;background:#22D3EE;color:#03131A;font-weight:700;text-align:center;font-size:12px;">Send SMS + GPS Location</div>
     <div style="padding:11px;border-radius:12px;background:#10B981;color:#02160f;font-weight:700;text-align:center;font-size:12px;">Share on WhatsApp</div>
     <div style="padding:11px;border-radius:12px;background:#EF4444;color:#fff;font-weight:700;text-align:center;font-size:12px;">Call 112 / 100 / 1091</div>
   </div>`
];

/* Draw dynamic folded Patna paper map */
function drawPatnaPaperMap(ctx, step) {
  const W = 1024, H = 768;
  // Warm aged paper base
  ctx.fillStyle = '#EFE6D5';
  ctx.fillRect(0, 0, W, H);
  // Fold crease lines
  ctx.strokeStyle = 'rgba(100, 82, 58, 0.16)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(W/2, 0); ctx.lineTo(W/2, H); ctx.moveTo(0, H/2); ctx.lineTo(W, H/2); ctx.stroke();

  // Ganga river strip
  ctx.fillStyle = '#A8C9D8';
  ctx.beginPath();
  ctx.moveTo(0, 110); ctx.bezierCurveTo(300, 70, 680, 145, W, 92);
  ctx.lineTo(W, 185); ctx.bezierCurveTo(680, 232, 300, 160, 0, 200);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4B7184'; ctx.font = 'italic 600 22px Georgia, serif';
  ctx.fillText('Ganga River', 680, 152);

  // Gandhi Maidan green ground
  ctx.fillStyle = '#C9DEC0';
  ctx.fillRect(510, 240, 210, 140);
  ctx.fillStyle = '#385C3A'; ctx.font = '700 18px Inter, sans-serif';
  ctx.fillText('GANDHI MAIDAN', 536, 316);

  // Streets grid
  ctx.strokeStyle = '#CFC3AC'; ctx.lineWidth = 10;
  for (let y = 260; y <= 680; y += 95) { ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(980, y); ctx.stroke(); }
  for (let x = 120; x <= 900; x += 140) { ctx.beginPath(); ctx.moveTo(x, 210); ctx.lineTo(x, 730); ctx.stroke(); }

  // Main arterial Bailey Road
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 22;
  ctx.beginPath(); ctx.moveTo(80, 460); ctx.lineTo(940, 460); ctx.stroke();
  ctx.fillStyle = '#4A3F32'; ctx.font = '700 20px Inter, sans-serif';
  ctx.fillText('PATNA JUNCTION', 110, 610);
  ctx.fillText('BAILEY ROAD', 350, 444);

  // Step-reactive map ink
  if (step === 0 || step === 1) {
    ctx.fillStyle = '#EF4444';
    ctx.beginPath(); ctx.arc(410, 460, 20, 0, Math.PI * 2); ctx.fill();
  } else if (step === 2) {
    ctx.fillStyle = '#10B981';
    ctx.beginPath(); ctx.arc(410, 460, 20, 0, Math.PI * 2); ctx.fill();
  } else if (step === 3) {
    ctx.strokeStyle = 'rgba(16,185,129,0.75)'; ctx.lineWidth = 26;
    ctx.beginPath(); ctx.moveTo(150, 460); ctx.lineTo(740, 460); ctx.stroke();
    ctx.fillStyle = '#10B981';
    ctx.beginPath(); ctx.arc(410, 460, 22, 0, Math.PI * 2); ctx.fill();
  } else if (step === 4) {
    // Amber dashed risky route
    ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 10; ctx.setLineDash([18, 12]);
    ctx.beginPath(); ctx.moveTo(180, 560); ctx.lineTo(420, 610); ctx.lineTo(740, 550); ctx.stroke();
    ctx.setLineDash([]);
    // Emerald safer route
    ctx.strokeStyle = '#10B981'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(180, 560); ctx.lineTo(260, 460); ctx.lineTo(620, 460); ctx.lineTo(740, 550); ctx.stroke();
  } else if (step === 5) {
    ctx.strokeStyle = 'rgba(239,68,68,0.6)'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(410, 460, 60, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(410, 460, 110, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.arc(410, 460, 20, 0, Math.PI * 2); ctx.fill();
  }
}

function createContactShadowTex(THREE) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 18, 128, 128, 122);
  g.addColorStop(0, 'rgba(0,0,0,0.72)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.34)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

function createNotebookTex(THREE) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 640;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FAF5EB'; ctx.fillRect(0, 0, 512, 640);
  ctx.strokeStyle = '#D6E2EC'; ctx.lineWidth = 2;
  for (let y = 70; y < 620; y += 36) { ctx.beginPath(); ctx.moveTo(28, y); ctx.lineTo(484, y); ctx.stroke(); }
  ctx.fillStyle = '#2B3A4A'; ctx.font = 'italic 600 28px Georgia, serif';
  ctx.fillText('SafeCity Checklist', 42, 60);
  ctx.font = '22px Georgia, serif';
  ['• Report dark poles', '• Verify after photo', '• Update road score', '• Compare safe route', '• Test SOS 112'].forEach((t, i) => {
    ctx.fillText(t, 42, 134 + i * 72);
  });
  return new THREE.CanvasTexture(c);
}

function createStickyTex(THREE) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FEF08A'; ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#713F12'; ctx.font = '700 22px Inter, sans-serif';
  ctx.fillText('TRACK CODE:', 26, 68);
  ctx.fillStyle = '#1E293B'; ctx.font = '800 32px monospace';
  ctx.fillText('SC-2026', 26, 126);
  ctx.fillText('-1001', 26, 168);
  return new THREE.CanvasTexture(c);
}

async function initPhotorealDesk() {
  splitHeadings();
  const nav = wireNav();
  const loaderEl = document.getElementById('htu-loader');

  if (prefersReduced || !hasWebGL()) { activateFallback(); return; }

  let tier = detectTier();
  let THREE, gsapMod, ScrollTrigger, RoomEnvironment, RoundedBoxGeometry, RGBELoader, CSS3DRenderer, CSS3DObject;
  try {
    const base = 'https://cdn.jsdelivr.net/npm/three@0.160.0';
    const [tMod, gMod, stMod, rmMod, rbMod, rgbeMod, cssMod] = await Promise.all([
      import(`${base}/build/three.module.js`),
      import('https://cdn.jsdelivr.net/npm/gsap@3.12.5/index.js'),
      import('https://cdn.jsdelivr.net/npm/gsap@3.12.5/ScrollTrigger.js'),
      import(`${base}/examples/jsm/environments/RoomEnvironment.js`),
      import(`${base}/examples/jsm/geometries/RoundedBoxGeometry.js`),
      import(`${base}/examples/jsm/loaders/RGBELoader.js`),
      import(`${base}/examples/jsm/renderers/CSS3DRenderer.js`)
    ]);
    THREE = tMod; gsapMod = gMod; ScrollTrigger = stMod;
    RoomEnvironment = rmMod.RoomEnvironment; RoundedBoxGeometry = rbMod.RoundedBoxGeometry;
    RGBELoader = rgbeMod.RGBELoader; CSS3DRenderer = cssMod.CSS3DRenderer; CSS3DObject = cssMod.CSS3DObject;
  } catch (e) { activateFallback(); return; }

  const gsap = gsapMod.gsap || gsapMod.default;
  const ST = ScrollTrigger.ScrollTrigger || ScrollTrigger.default;
  if (gsap && ST) gsap.registerPlugin(ST);

  const canvas = document.getElementById('htu-3d-canvas');
  const cssWrap = document.getElementById('htu-css3d-wrap');
  if (!canvas) return;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: tier !== 'LOW', powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.useLegacyLights = false;
  renderer.shadowMap.enabled = tier !== 'LOW';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, tier === 'HIGH' ? 1.5 : tier === 'MEDIUM' ? 1.25 : 1.0));
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  // Crisp CSS3D Renderer synced to the exact phone screen
  let cssRenderer = null, cssScene = null, cssObj = null, screenEl = null;
  if (cssWrap && CSS3DRenderer) {
    cssRenderer = new CSS3DRenderer();
    cssRenderer.setSize(window.innerWidth, window.innerHeight);
    cssRenderer.domElement.style.pointerEvents = 'none';
    cssWrap.appendChild(cssRenderer.domElement);
    cssScene = new THREE.Scene();

    screenEl = document.createElement('div');
    screenEl.className = 'htu-live-screen';
    screenEl.innerHTML = SCREEN_HTML[0];
    cssObj = new CSS3DObject(screenEl);
    cssScene.add(cssObj);
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x100b08);
  const camera = new THREE.PerspectiveCamera(30, window.innerWidth / window.innerHeight, 0.5, 100);

  // Environment reflections: real CC0 HDRI on HIGH/MEDIUM, RoomEnvironment fallback
  const pmrem = new THREE.PMREMGenerator(renderer);
  let envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  if (tier !== 'LOW') {
    new RGBELoader().load('assets/hdri/lebombo_1k.hdr', (hdr) => {
      const e = pmrem.fromEquirectangular(hdr).texture;
      envTex.dispose(); envTex = e; scene.environment = envTex;
      hdr.dispose(); pmrem.dispose();
    }, undefined, () => pmrem.dispose());
  } else pmrem.dispose();

  // Lighting: Warm top-left desk lamp SpotLight + cool subtle fill
  const ambient = new THREE.AmbientLight(0x8aa8cc, 0.35);
  scene.add(ambient);

  const lampLight = new THREE.SpotLight(0xffd9a0, 58, 42, Math.PI * 0.38, 0.65, 1.35);
  lampLight.position.set(-7.5, 11.5, -5.5);
  lampLight.castShadow = tier !== 'LOW';
  if (lampLight.castShadow) {
    const sm = tier === 'HIGH' ? 2048 : 1024;
    lampLight.shadow.mapSize.set(sm, sm);
    lampLight.shadow.radius = 5;
    lampLight.shadow.bias = -0.0003;
  }
  scene.add(lampLight);

  const coolFill = new THREE.DirectionalLight(0x7da8d6, 0.55);
  coolFill.position.set(10, 6, 8);
  scene.add(coolFill);

  // Table with REAL CC0 Walnut Veneer PBR texture set
  const tLoader = new THREE.TextureLoader();
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const loadTex = (url, isColor) => {
    const t = tLoader.load(url);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2.4, 2.4);
    t.anisotropy = maxAniso;
    if (isColor) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const woodDiff = loadTex('assets/textures/walnut_diff.jpg', true);
  const woodNor = loadTex('assets/textures/walnut_nor.jpg', false);
  const woodRough = loadTex('assets/textures/walnut_rough.jpg', false);

  const table = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 26),
    new THREE.MeshStandardMaterial({ map: woodDiff, normalMap: woodNor, roughnessMap: woodRough, roughness: 0.72, metalness: 0.05 })
  );
  table.rotation.x = -Math.PI / 2;
  table.receiveShadow = true;
  scene.add(table);

  // Folded Patna paper map lying beside the phone
  const mapCanvas = document.createElement('canvas'); mapCanvas.width = 1024; mapCanvas.height = 768;
  const mctx = mapCanvas.getContext('2d');
  drawPatnaPaperMap(mctx, 0);
  const mapTex = new THREE.CanvasTexture(mapCanvas); mapTex.colorSpace = THREE.SRGBColorSpace; mapTex.anisotropy = maxAniso;
  const mapMesh = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.03, 4.2), new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.92 }));
  mapMesh.position.set(3.8, 0.015, 0.25);
  mapMesh.rotation.y = -0.14;
  mapMesh.receiveShadow = true; mapMesh.castShadow = true;
  scene.add(mapMesh);

  // Toy Streetlight standing on the paper map
  const streetPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.35, 10), new THREE.MeshStandardMaterial({ color: 0x263244, metalness: 0.85, roughness: 0.3 }));
  streetPole.position.set(3.55, 0.68, 0.15); streetPole.castShadow = true;
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffe4b5, emissive: 0xffd27d, emissiveIntensity: 2.2 });
  const streetBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), bulbMat);
  streetBulb.position.set(3.55, 1.38, 0.15);
  const toyLight = new THREE.PointLight(0xffd27d, 2.2, 6, 1.8);
  toyLight.position.set(3.55, 1.3, 0.15);
  scene.add(streetPole, streetBulb, toyLight);

  // Sticky note (pops in on step 02)
  const stickyTex = createStickyTex(THREE);
  const sticky = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshStandardMaterial({ map: stickyTex, roughness: 0.95 }));
  sticky.rotation.set(-Math.PI / 2, 0, 0.22);
  sticky.position.set(1.9, 0.025, 2.2);
  sticky.visible = false;
  scene.add(sticky);

  // Props (HIGH / MEDIUM tiers)
  const disposable = [woodDiff, woodNor, woodRough, mapTex, stickyTex];
  if (tier !== 'LOW') {
    const nbTex = createNotebookTex(THREE); disposable.push(nbTex);
    const notebook = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 3.2), new THREE.MeshStandardMaterial({ map: nbTex, roughness: 0.88 }));
    notebook.position.set(5.4, 0.08, -3.1); notebook.rotation.y = 0.24;
    notebook.castShadow = true; notebook.receiveShadow = true;
    scene.add(notebook);

    // Ceramic coffee mug
    const mugMat = new THREE.MeshPhysicalMaterial({ color: 0xe7dfd3, roughness: 0.2, clearcoat: 0.9 });
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.52, 0.95, 24), mugMat);
    mug.position.set(-1.3, 0.48, -3.0); mug.castShadow = true;
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), new THREE.MeshStandardMaterial({ color: 0x24130b, roughness: 0.08 }));
    coffee.rotation.x = -Math.PI / 2; coffee.position.set(-1.3, 0.92, -3.0);
    scene.add(mug, coffee);

    // Brushed metal pen
    const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.1, 12), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.22 }));
    pen.rotation.set(Math.PI / 2, 0, -0.42); pen.position.set(3.2, 0.06, -2.5); pen.castShadow = true;
    scene.add(pen);
  }

  // Red SOS ripple ring across the table surface
  const sosRing = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.12, 48),
    new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false })
  );
  sosRing.rotation.x = -Math.PI / 2; sosRing.position.set(0.6, 0.03, 0.2);
  scene.add(sosRing);

  // ========================================================================
  // Realistic Smartphone lying on the Walnut Desk
  // ========================================================================
  const phoneGroup = new THREE.Group();
  const isMob = window.innerWidth <= 860;
  phoneGroup.position.set(isMob ? 0 : 0.7, 0.14, isMob ? -0.9 : 0.25);
  phoneGroup.rotation.set(-Math.PI / 2 + 0.02, 0, -0.08);
  phoneGroup.scale.setScalar(isMob ? 0.78 : 0.96);
  scene.add(phoneGroup);

  const shadowTex = createContactShadowTex(THREE); disposable.push(shadowTex);
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 5.4),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.78, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI / 2; contactShadow.position.set(0.08, 0.02, 0.1);
  scene.add(contactShadow);

  const body = new THREE.Mesh(
    new RoundedBoxGeometry(2.18, 4.46, 0.19, 4, 0.22),
    new THREE.MeshPhysicalMaterial({ color: 0x1e2530, metalness: 1.0, roughness: 0.25, clearcoat: 0.6 })
  );
  body.castShadow = tier !== 'LOW';
  phoneGroup.add(body);

  // Side buttons
  const btn = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.52, 0.06), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 1, roughness: 0.25 }));
  btn.position.set(1.1, 0.7, 0); phoneGroup.add(btn);

  // Back camera island
  const island = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.8, 0.08, 2, 0.14), new THREE.MeshPhysicalMaterial({ color: 0x0b0f18, metalness: 0.9, roughness: 0.2 }));
  island.position.set(-0.48, 1.45, -0.12); phoneGroup.add(island);

  // Clearcoat glass front (subtle reflection sheen)
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.04, 4.24),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.06, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.03 })
  );
  glass.position.z = 0.098; phoneGroup.add(glass);

  // Phone screen colored light onto the walnut table (key when lamp is OFF!)
  const screenGlow = new THREE.PointLight(0xf59e0b, 1.4, 8, 1.8);
  screenGlow.position.set(0, 0, 1.1); phoneGroup.add(screenGlow);

  // Sync CSS3D real HTML screen to match exact 2.04×4.24 WebGL screen plane
  const cssScale = 2.04 / 300;
  if (cssObj) cssObj.scale.setScalar(cssScale);

  const screenColors = [0xf59e0b, 0x22d3ee, 0x10b981, 0x10b981, 0x14b8a6, 0xef4444];
  let currentStep = 0;
  let lastPaintedStep = -1;
  let lampOn = true;
  let closingMode = false;
  let ptrX = 0, ptrY = 0;

  function applyStep(idx) {
    currentStep = idx;
    if (lastPaintedStep !== idx) {
      lastPaintedStep = idx;
      if (screenEl) screenEl.innerHTML = SCREEN_HTML[idx] || SCREEN_HTML[0];
      drawPatnaPaperMap(mctx, idx);
      mapTex.needsUpdate = true;
      sticky.visible = idx >= 1;
      screenGlow.color.setHex(screenColors[idx] || 0x22d3ee);
    }
  }

  if (ST) {
    nav.sections.forEach((sec, idx) => {
      ST.create({
        trigger: sec, start: 'top center', end: 'bottom center',
        onEnter: () => { closingMode = false; applyStep(idx); nav.setActiveUI(idx, 0.15); },
        onEnterBack: () => { closingMode = false; applyStep(idx); nav.setActiveUI(idx, 0.85); },
        onUpdate: (self) => { if (!closingMode) nav.setActiveUI(idx, self.progress); }
      });
    });
    if (nav.closingSec) {
      ST.create({ trigger: nav.closingSec, start: 'top 65%', onEnter: () => { closingMode = true; }, onLeaveBack: () => { closingMode = false; } });
    }
  }

  // Lamp on / off toggle (smooth 0.8s animation)
  const toggleBtn = document.getElementById('htu-light-toggle');
  toggleBtn?.addEventListener('click', () => {
    lampOn = !lampOn;
    document.body.classList.toggle('htu-lamp-off', !lampOn);
    toggleBtn.innerHTML = lampOn ? '<i class="fa-solid fa-lightbulb"></i> Lamp on' : '<i class="fa-solid fa-moon"></i> Lamp off';
    if (gsap) {
      gsap.to(lampLight, { intensity: lampOn ? 58 : 2.5, duration: 0.8, ease: 'power2.inOut' });
      gsap.to(ambient, { intensity: lampOn ? 0.35 : 0.12, duration: 0.8 });
      gsap.to(coolFill, { intensity: lampOn ? 0.55 : 0.9, duration: 0.8 });
      gsap.to(screenGlow, { intensity: lampOn ? 1.4 : 6.5, duration: 0.8 });
    } else {
      lampLight.intensity = lampOn ? 58 : 2.5;
      screenGlow.intensity = lampOn ? 1.4 : 6.5;
    }
  });

  window.addEventListener('pointermove', (e) => {
    ptrX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    ptrY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  }, { passive: true });

  window.addEventListener('resize', () => {
    const m = window.innerWidth <= 860;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    if (cssRenderer) cssRenderer.setSize(window.innerWidth, window.innerHeight);
    phoneGroup.scale.setScalar(m ? 0.78 : 0.96);
  }, { passive: true });

  let running = !document.hidden, rafId = null;
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running && !rafId) rafId = requestAnimationFrame(render);
  });
  window.addEventListener('pagehide', () => { disposable.forEach((t) => t?.dispose()); envTex?.dispose(); });

  canvas.classList.add('is-ready');
  loaderEl?.classList.add('is-done');
  let frames = 0, fpsStart = performance.now(), fpsChecked = false;

  const wp = new THREE.Vector3(), wq = new THREE.Quaternion();
  const stepZ = [-0.08, -0.02, -0.11, -0.04, -0.09, 0.0];

  function render(now) {
    rafId = null;
    if (!running) return;
    const t = now * 0.001;

    if (!fpsChecked) {
      frames++;
      if (now - fpsStart > 2000) {
        fpsChecked = true;
        if ((frames * 1000) / (now - fpsStart) < 45 && tier !== 'LOW') {
          tier = 'LOW'; lampLight.castShadow = false; renderer.shadowMap.enabled = false; renderer.setPixelRatio(1);
        }
      }
    }

    // Almost top-down camera (75° product-photo look) + subtle parallax
    const m = window.innerWidth <= 860;
    const cx = (closingMode ? 0.5 : m ? 0 : currentStep === 4 ? 1.4 : 0.1) + ptrX * 0.4;
    const cy = closingMode ? 14.2 : currentStep === 5 ? 9.8 : m ? 13.8 : 11.4;
    const cz = (closingMode ? 4.4 : m ? 3.2 : 2.9) + ptrY * 0.25;
    camera.position.x += (cx - camera.position.x) * 0.05;
    camera.position.y += (cy - camera.position.y) * 0.05;
    camera.position.z += (cz - camera.position.z) * 0.05;
    camera.lookAt(m ? 0.2 : 0.8, 0.05, m ? -0.4 : 0.2);

    // Gentle phone breathing + tilt per step
    const lift = 0.15 + Math.sin(t * 1.4) * 0.04 + (currentStep === 5 ? 0.2 : 0);
    phoneGroup.position.x += ((m ? 0 : 0.7) - phoneGroup.position.x) * 0.06;
    phoneGroup.position.y += (lift - phoneGroup.position.y) * 0.06;
    phoneGroup.rotation.z += ((stepZ[currentStep] || -0.06) + ptrX * 0.03 - phoneGroup.rotation.z) * 0.06;
    contactShadow.position.set(phoneGroup.position.x + 0.1, 0.018, phoneGroup.position.z + 0.12);
    contactShadow.material.opacity = 0.84 - (lift - 0.12) * 0.8;

    // Toy streetlight off in step 01, warm glow in step 03+
    const lampLit = currentStep === 0 ? (Math.sin(t * 18) > 0.4 ? 0.25 : 0.0) : currentStep === 1 ? 0.1 : 1.0;
    bulbMat.emissiveIntensity = lampLit * 2.4;
    toyLight.intensity = lampLit * (currentStep >= 3 ? 3.0 : 2.2);

    // SOS red pulse ripple across table surface
    if (currentStep === 5) {
      const p = (t * 0.8) % 1;
      sosRing.scale.setScalar(1.0 + p * 4.2);
      sosRing.material.opacity = (1 - p) * 0.65;
    } else sosRing.material.opacity = 0;

    // Sync CSS3D real HTML screen pixel-perfectly to the WebGL phone
    if (cssObj && cssRenderer) {
      phoneGroup.getWorldPosition(wp);
      phoneGroup.getWorldQuaternion(wq);
      cssObj.position.copy(wp);
      cssObj.quaternion.copy(wq);
      cssObj.translateZ(0.104);
      cssObj.scale.setScalar(cssScale * phoneGroup.scale.x);
      cssRenderer.render(cssScene, camera);
    }

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(render);
  }
  rafId = requestAnimationFrame(render);
}

if ('requestIdleCallback' in window) window.requestIdleCallback(initPhotorealDesk, { timeout: 600 });
else setTimeout(initPhotorealDesk, 120);
