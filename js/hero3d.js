/**
 * SafeCity AI — Home Hero Calm Photoreal Desk Scene (js/hero3d.js)
 * Single calm shot matching How to Use: warm walnut table (CC0 Poly Haven PBR),
 * desk lamp SpotLight with soft shadows, real-looking smartphone displaying SafeCity AI,
 * folded Patna paper map, glowing toy streetlight, gentle drift & mouse parallax.
 * Strictly pointer-events: none; falls back to CSS backdrop if no WebGL / reduced motion.
 */

const prefersReduced =
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'));
  } catch (e) { return false; }
}

function drawHomeScreen(ctx) {
  const W = 512, H = 1024;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#071326'); g.addColorStop(1, '#040812');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#E2E8F0'; ctx.font = '700 28px Inter, sans-serif';
  ctx.fillText('SafeCity AI', 40, 82);
  ctx.fillStyle = '#10B981'; ctx.beginPath(); ctx.arc(462, 72, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#F8FAFC'; ctx.font = '700 44px "Space Grotesk", sans-serif';
  ctx.fillText('Safer Routes.', 40, 180);
  ctx.fillStyle = '#22D3EE'; ctx.fillText('Patna Live.', 40, 232);

  // Route card
  ctx.fillStyle = 'rgba(16,185,129,0.16)'; ctx.fillRect(40, 290, 432, 220);
  ctx.strokeStyle = '#10B981'; ctx.lineWidth = 4; ctx.strokeRect(40, 290, 432, 220);
  ctx.fillStyle = '#6EE7B7'; ctx.font = '700 22px Inter, sans-serif';
  ctx.fillText('RECOMMENDED • SAFER ROUTE', 64, 344);
  ctx.fillStyle = '#fff'; ctx.font = '700 32px sans-serif';
  ctx.fillText('Bailey Road Corridor', 64, 398);
  ctx.fillStyle = '#A7F3D0'; ctx.font = '600 24px sans-serif';
  ctx.fillText('Score: 84 / 100 • Well Lit', 64, 456);

  // Action tiles
  [['Report Hazard', '#F59E0B', 560], ['Track Status', '#22D3EE', 690], ['Emergency SOS', '#EF4444', 820]].forEach(([t, c, y]) => {
    ctx.fillStyle = c + '22'; ctx.fillRect(40, y, 432, 98);
    ctx.strokeStyle = c; ctx.lineWidth = 3; ctx.strokeRect(40, y, 432, 98);
    ctx.fillStyle = '#fff'; ctx.font = '700 28px sans-serif'; ctx.fillText(t, 76, y + 60);
  });
}

function drawMiniMap(ctx) {
  ctx.fillStyle = '#EFE6D5'; ctx.fillRect(0, 0, 512, 384);
  ctx.fillStyle = '#A8C9D8'; ctx.fillRect(0, 42, 512, 58);
  ctx.fillStyle = '#C9DEC0'; ctx.fillRect(250, 130, 110, 74);
  ctx.strokeStyle = '#CFC3AC'; ctx.lineWidth = 7;
  for (let y = 140; y < 350; y += 64) { ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(492, y); ctx.stroke(); }
  ctx.strokeStyle = '#10B981'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(80, 290); ctx.lineTo(180, 220); ctx.lineTo(400, 220); ctx.stroke();
  ctx.fillStyle = '#4A3F32'; ctx.font = '700 16px sans-serif';
  ctx.fillText('PATNA', 38, 344); ctx.fillText('GANDHI MAIDAN', 248, 174);
}

async function initHeroDesk() {
  const stage = document.getElementById('hero-3d-section');
  const canvas = document.getElementById('hero-3d-canvas');
  if (!stage || !canvas || prefersReduced || !hasWebGL()) return;

  const isMob = window.innerWidth <= 860;
  let THREE, RoomEnvironment, RoundedBoxGeometry;
  try {
    const base = 'https://cdn.jsdelivr.net/npm/three@0.160.0';
    [THREE, { RoomEnvironment }, { RoundedBoxGeometry }] = await Promise.all([
      import(`${base}/build/three.module.js`),
      import(`${base}/examples/jsm/environments/RoomEnvironment.js`),
      import(`${base}/examples/jsm/geometries/RoundedBoxGeometry.js`)
    ]);
  } catch (e) { return; }

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMob, alpha: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.useLegacyLights = false;
  renderer.shadowMap.enabled = !isMob;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMob ? 1.0 : 1.5));

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0c0907);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex; pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 80);
  function resize() {
    const r = stage.getBoundingClientRect();
    camera.aspect = Math.max(1, r.width) / Math.max(1, r.height);
    camera.updateProjectionMatrix();
    renderer.setSize(Math.max(1, r.width), Math.max(1, r.height), false);
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  // Warm top-left desk lamp + cool subtle fill
  scene.add(new THREE.AmbientLight(0x6e8cb5, 0.35));
  const lamp = new THREE.SpotLight(0xffd9a0, 48, 40, Math.PI * 0.42, 0.65, 1.3);
  lamp.position.set(-7, 11, -4);
  if (!isMob) { lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.radius = 5; }
  scene.add(lamp);

  // CC0 Walnut Desk
  const loader = new THREE.TextureLoader();
  const maxA = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const load = (u, srgb) => {
    const t = loader.load(u); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.5, 2.5); t.anisotropy = maxA;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const dTex = load('assets/textures/walnut_diff.jpg', true);
  const nTex = load('assets/textures/walnut_nor.jpg', false);
  const rTex = load('assets/textures/walnut_rough.jpg', false);
  const desk = new THREE.Mesh(
    new THREE.PlaneGeometry(38, 28),
    new THREE.MeshStandardMaterial({ map: dTex, normalMap: nTex, roughnessMap: rTex, roughness: 0.72, metalness: 0.05 })
  );
  desk.rotation.x = -Math.PI / 2; desk.receiveShadow = true;
  scene.add(desk);

  // Patna paper map
  const mc = document.createElement('canvas'); mc.width = 512; mc.height = 384; drawMiniMap(mc.getContext('2d'));
  const mTex = new THREE.CanvasTexture(mc); mTex.colorSpace = THREE.SRGBColorSpace;
  const map = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.03, 4.2), new THREE.MeshStandardMaterial({ map: mTex, roughness: 0.92 }));
  map.position.set(2.6, 0.015, -0.4); map.rotation.y = -0.18; map.receiveShadow = true;
  scene.add(map);

  // Glowing toy streetlight
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.3, 8), new THREE.MeshStandardMaterial({ color: 0x263244, metalness: 0.8 }));
  pole.position.set(2.2, 0.65, -0.5);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), new THREE.MeshStandardMaterial({ color: 0xffe4b5, emissive: 0xffd27d, emissiveIntensity: 2.4 }));
  bulb.position.set(2.2, 1.34, -0.5);
  const toyLight = new THREE.PointLight(0xffd27d, 2.8, 7, 1.8);
  toyLight.position.set(2.2, 1.25, -0.5);
  scene.add(pole, bulb, toyLight);

  // Smartphone lying on desk
  const sc = document.createElement('canvas'); sc.width = 512; sc.height = 1024; drawHomeScreen(sc.getContext('2d'));
  const sTex = new THREE.CanvasTexture(sc); sTex.colorSpace = THREE.SRGBColorSpace; sTex.anisotropy = maxA;
  const phone = new THREE.Group();
  phone.position.set(-1.7, 0.14, 0.25); phone.rotation.set(-Math.PI / 2, 0, 0.16);
  const body = new THREE.Mesh(new RoundedBoxGeometry(2.1, 4.3, 0.18, 3, 0.2), new THREE.MeshPhysicalMaterial({ color: 0x1c2430, metalness: 1, roughness: 0.26 }));
  body.castShadow = !isMob;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 4.08), new THREE.MeshBasicMaterial({ map: sTex }));
  screen.position.z = 0.095;
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 4.1), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, clearcoat: 1, roughness: 0.04 }));
  glass.position.z = 0.1;
  phone.add(body, screen, glass);
  scene.add(phone);

  let visible = true, hidden = document.hidden, ptrX = 0, ptrY = 0, rafId = null;
  window.addEventListener('pointermove', (e) => {
    ptrX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    ptrY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  }, { passive: true });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => {
      visible = es[0].isIntersecting;
      if (visible && !hidden && !rafId) rafId = requestAnimationFrame(loop);
    }, { threshold: 0.05 }).observe(stage);
  }
  document.addEventListener('visibilitychange', () => {
    hidden = document.hidden;
    if (!hidden && visible && !rafId) rafId = requestAnimationFrame(loop);
  });
  window.addEventListener('pagehide', () => { [dTex, nTex, rTex, mTex, sTex, envTex].forEach((t) => t?.dispose()); });

  canvas.style.opacity = '0.42'; // keeps hero headline ultra-readable
  function loop(now) {
    rafId = null;
    if (!visible || hidden) return;
    const t = now * 0.001;
    camera.position.set(Math.sin(t * 0.18) * 1.1 + ptrX * 0.85, 11.8 - ptrY * 0.4, 5.2 + Math.cos(t * 0.15) * 0.6);
    camera.lookAt(0.4, 0, -0.2);
    phone.position.y = 0.14 + Math.sin(t * 1.2) * 0.03;
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(loop);
  }
  rafId = requestAnimationFrame(loop);
}

if ('requestIdleCallback' in window) window.requestIdleCallback(initHeroDesk, { timeout: 900 });
else setTimeout(initHeroDesk, 150);
