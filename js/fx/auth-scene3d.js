/**
 * SafeCity AI — Lightweight Auth Split-View 3D Shield & City Horizon
 * Strictly LOW tier (DPR 1, no bloom, no shadows, pointer-events: none).
 * Graceful silent skip if WebGL is unavailable or prefers-reduced-motion is on.
 */
const prefersReduced =
  window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

async function initAuthScene() {
  const canvas = document.getElementById('auth-3d-canvas');
  if (!canvas || prefersReduced) return;
  let THREE;
  try {
    THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
  } catch (e) {
    return;
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'low-power' });
  } catch (e) {
    return;
  }
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const resize = () => {
    const r = canvas.parentElement.getBoundingClientRect();
    renderer.setSize(Math.max(1, r.width), Math.max(1, r.height), false);
    camera.aspect = Math.max(1, r.width) / Math.max(1, r.height);
    camera.updateProjectionMatrix();
  };

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x050912, 0.08);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 60);
  camera.position.set(0, 1.4, 8.2);
  resize();
  window.addEventListener('resize', resize, { passive: true });

  scene.add(new THREE.AmbientLight(0x1f3a5f, 1.5));
  const key = new THREE.DirectionalLight(0x22d3ee, 1.6);
  key.position.set(4, 5, 6);
  scene.add(key);

  // Wireframe + glowing core shield emblem
  const shieldGroup = new THREE.Group();
  shieldGroup.position.y = 0.65;
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.6);
  shape.quadraticCurveTo(1.25, 1.25, 1.25, 0.15);
  shape.quadraticCurveTo(1.2, -1.0, 0, -1.65);
  shape.quadraticCurveTo(-1.2, -1.0, -1.25, 0.15);
  shape.quadraticCurveTo(-1.25, 1.25, 0, 1.6);

  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.24, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 });
  geo.center();
  const core = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x0b2538, metalness: 0.85, roughness: 0.22, emissive: 0x0d9488, emissiveIntensity: 0.55 }));
  const wire = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.8 }));
  shieldGroup.add(core, wire);
  scene.add(shieldGroup);

  // Minimalist horizon skyline
  const bMat = new THREE.MeshStandardMaterial({ color: 0x0b1628, roughness: 0.7 });
  const bGeo = new THREE.BoxGeometry(0.55, 1, 0.55);
  const inst = new THREE.InstancedMesh(bGeo, bMat, 18);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 18; i++) {
    const h = 0.6 + ((Math.sin(i * 9.3) + 1) * 1.15);
    dummy.position.set((i - 8.5) * 0.68, -2.1 + h / 2, -2.6 - (i % 3) * 0.9);
    dummy.scale.set(1, h, 1);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  scene.add(inst);

  let rafId = null;
  let running = !document.hidden;
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running && !rafId) rafId = requestAnimationFrame(loop);
  });

  function loop(now) {
    rafId = null;
    if (!running) return;
    const t = now * 0.001;
    shieldGroup.rotation.y = Math.sin(t * 0.7) * 0.42;
    shieldGroup.position.y = 0.65 + Math.sin(t * 1.4) * 0.14;
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(loop);
  }
  rafId = requestAnimationFrame(loop);
}

if ('requestIdleCallback' in window) window.requestIdleCallback(initAuthScene, { timeout: 900 });
else setTimeout(initAuthScene, 180);
