/**
 * SafeCity AI — Shared Realistic 3D Header Visual Engine (js/fx/scene3d.js)
 * Powers a compact, warm-lit PBR 3D scene in the top banner of every inner page.
 * Strictly pointer-events: none, paused when off-screen/hidden, auto-lowers quality on phones,
 * and silently skips when WebGL is unavailable or prefers-reduced-motion is on.
 */

const prefersReduced =
  window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'));
  } catch (e) { return false; }
}

function getPageKey() {
  const f = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (f.includes('report')) return 'report';
  if (f.includes('track')) return 'track';
  if (f.includes('route')) return 'route';
  if (f.includes('heatmap')) return 'heatmap';
  if (f.includes('places')) return 'places';
  if (f.includes('sos')) return 'sos';
  if (f.includes('officer-dashboard')) return 'dashboard';
  if (f.includes('dashboard')) return 'dashboard';
  if (f.includes('about')) return 'about';
  if (f.includes('journey') || f.includes('profile') || f.includes('rate')) return 'phone';
  return null;
}

async function initPageScene3D() {
  if (prefersReduced || !hasWebGL()) return;
  const key = getPageKey();
  if (!key) return;

  const host = document.querySelector('.page-header') || document.querySelector('.sos-container');
  if (!host || host.querySelector('.sc-mini3d-canvas')) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'sc-mini3d-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'absolute', top: '0', right: '0', width: '280px', height: '100%',
    pointerEvents: 'none', zIndex: '0', opacity: '0', transition: 'opacity 0.6s ease'
  });
  host.style.position = host.style.position || 'relative';
  host.insertBefore(canvas, host.firstChild);

  let THREE, RoomEnvironment;
  try {
    const base = 'https://cdn.jsdelivr.net/npm/three@0.160.0';
    [THREE, { RoomEnvironment }] = await Promise.all([
      import(`${base}/build/three.module.js`),
      import(`${base}/examples/jsm/environments/RoomEnvironment.js`)
    ]);
  } catch (e) { canvas.remove(); return; }

  const isMob = window.innerWidth <= 768;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMob, alpha: true, powerPreference: 'low-power' });
  } catch (e) { canvas.remove(); return; }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMob ? 1.0 : 1.5));

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(34, 1, 0.2, 40);
  camera.position.set(0, 2.9, 5.2);
  camera.lookAt(0, 0.3, 0);

  // Warm key desk lamp light + cool rim
  scene.add(new THREE.AmbientLight(0x8aa8cc, 0.7));
  const lamp = new THREE.SpotLight(0xffd9a0, 26, 20, 0.65, 0.7);
  lamp.position.set(-2.6, 5.2, 3.0);
  scene.add(lamp);

  function resize() {
    const r = canvas.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  const actors = {};
  const g = new THREE.Group();
  scene.add(g);

  if (key === 'report') {
    // Glossy red map pin dropping onto a paper tile
    const paper = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.06, 2.0), new THREE.MeshStandardMaterial({ color: 0xefe6d5, roughness: 0.9 }));
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 24, 24), new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.14, clearcoat: 1 }));
    head.position.y = 1.15;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.75, 20), new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.14, clearcoat: 1 }));
    tip.rotation.x = Math.PI; tip.position.y = 0.52;
    const pin = new THREE.Group(); pin.add(head, tip);
    g.add(paper, pin); actors.pin = pin;
  } else if (key === 'track') {
    // 3 glass tokens lighting up in sequence
    const cols = [0x22d3ee, 0xf59e0b, 0x10b981];
    actors.tokens = cols.map((c, i) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.22, 24), new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.12, metalness: 0.2, clearcoat: 1, emissive: c, emissiveIntensity: 0.25 }));
      m.position.set((i - 1) * 1.25, 0.2, 0);
      g.add(m); return m;
    });
  } else if (key === 'route') {
    // Two raised route ribbons (emerald & amber) + moving glossy car
    const safe = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 0.24), new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.6 }));
    safe.position.set(0, 0.12, -0.35);
    const alt = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.08, 0.18), new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.35 }));
    alt.position.set(0, 0.1, 0.42); alt.rotation.y = 0.14;
    const car = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.26), new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, metalness: 0.7, roughness: 0.2 }));
    car.position.set(-1.2, 0.26, -0.35);
    g.add(safe, alt, car); actors.car = car;
  } else if (key === 'heatmap') {
    // Soft glowing heat columns rising from map spots
    const cols = [[ -0.9, 1.35, 0xef4444 ], [ -0.2, 0.85, 0xf59e0b ], [ 0.5, 1.15, 0x10b981 ], [ 1.1, 0.7, 0x22d3ee ]];
    actors.cols = cols.map(([x, h, c]) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, h, 18), new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: 0.55, roughness: 0.2, clearcoat: 1 }));
      m.position.set(x, h / 2, (Math.sin(x * 3) * 0.3));
      g.add(m); return m;
    });
  } else if (key === 'places') {
    // Bobbing glossy help pins
    const cols = [0x22d3ee, 0xef4444, 0x10b981, 0xa78bfa];
    actors.pins = cols.map((c, i) => {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.15, clearcoat: 1, emissive: c, emissiveIntensity: 0.35 }));
      m.position.set((i - 1.5) * 0.9, 0.7, 0);
      g.add(m); return m;
    });
  } else if (key === 'sos') {
    // Decorative glossy red emergency dome beside real HTML #sos-trigger-btn
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.12, 16, 36), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.95, roughness: 0.2 }));
    ring.rotation.x = Math.PI / 2;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.76, 28, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xef4444, roughness: 0.12, clearcoat: 1, emissive: 0x991b1b, emissiveIntensity: 0.45 }));
    g.add(ring, dome); actors.dome = dome;
  } else if (key === 'dashboard') {
    // 3 frosted glass blocks representing reports / in-progress / fixed
    const heights = [1.45, 0.95, 1.15], colors = [0x22d3ee, 0xf59e0b, 0x10b981];
    actors.bars = heights.map((h, i) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.68, h, 0.68), new THREE.MeshPhysicalMaterial({ color: colors[i], roughness: 0.18, metalness: 0.25, clearcoat: 1, emissive: colors[i], emissiveIntensity: 0.22 }));
      m.position.set((i - 1) * 1.0, h / 2, 0);
      g.add(m); return m;
    });
  } else if (key === 'about') {
    // 7 glass bars showing exact formula weights: 25/20/15/15/10/10/5
    const ws = [25, 20, 15, 15, 10, 10, 5];
    const cs = [0xef4444, 0xf59e0b, 0x22d3ee, 0x10b981, 0x38bdf8, 0x14b8a6, 0xa78bfa];
    ws.forEach((w, i) => {
      const h = (w / 25) * 1.85;
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.32, h, 0.32), new THREE.MeshPhysicalMaterial({ color: cs[i], roughness: 0.15, clearcoat: 1, emissive: cs[i], emissiveIntensity: 0.28 }));
      m.position.set((i - 3) * 0.48, h / 2, 0);
      g.add(m);
    });
  } else {
    // Mini angled phone model for journey / profile / rate
    const phone = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.2, 0.12), new THREE.MeshPhysicalMaterial({ color: 0x1e293b, metalness: 0.9, roughness: 0.25, clearcoat: 1 }));
    phone.position.y = 0.7; phone.rotation.set(-0.35, -0.35, 0);
    g.add(phone); actors.phone = phone;
  }

  let visible = true, hidden = document.hidden, rafId = null;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => {
      visible = es[0].isIntersecting;
      if (visible && !hidden && !rafId) rafId = requestAnimationFrame(loop);
    }).observe(host);
  }
  document.addEventListener('visibilitychange', () => {
    hidden = document.hidden;
    if (!hidden && visible && !rafId) rafId = requestAnimationFrame(loop);
  });

  canvas.style.opacity = '0.92';
  function loop(now) {
    rafId = null;
    if (!visible || hidden) return;
    const t = now * 0.001;
    g.rotation.y = Math.sin(t * 0.45) * 0.22;
    if (actors.pin) actors.pin.position.y = Math.abs(Math.sin(t * 2.2)) * 0.32;
    if (actors.tokens) actors.tokens.forEach((m, i) => { m.material.emissiveIntensity = (Math.floor(t * 1.1) % 3 === i) ? 1.1 : 0.15; });
    if (actors.car) actors.car.position.x = -1.3 + ((t * 0.85) % 2.6);
    if (actors.cols) actors.cols.forEach((m, i) => { m.scale.y = 0.85 + Math.sin(t * 2.1 + i) * 0.18; });
    if (actors.pins) actors.pins.forEach((m, i) => { m.position.y = 0.65 + Math.sin(t * 2.2 + i) * 0.18; m.rotation.y = t + i; });
    if (actors.dome) actors.dome.material.emissiveIntensity = 0.35 + Math.sin(t * 3.5) * 0.3;
    if (actors.bars) actors.bars.forEach((m, i) => { m.scale.y = 0.92 + Math.sin(t * 1.6 + i) * 0.08; });
    if (actors.phone) actors.phone.position.y = 0.65 + Math.sin(t * 1.4) * 0.1;
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(loop);
  }
  rafId = requestAnimationFrame(loop);
}

if ('requestIdleCallback' in window) window.requestIdleCallback(initPageScene3D, { timeout: 900 });
else setTimeout(initPageScene3D, 200);
