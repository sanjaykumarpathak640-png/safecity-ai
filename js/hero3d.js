/**
 * SafeCity AI — Stylised Low-Poly 3D Night City Hero (Three.js ES module)
 * Purely decorative background canvas (pointer-events: none).
 * Story intro (~6s) then calm orbit, parallax, floating dust particles.
 * Uses InstancedMesh for buildings & windows, caps DPR, pauses offscreen/hidden,
 * and falls back cleanly to static CSS illustration on reduced motion or no WebGL.
 */

const prefersReducedMotion =
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'));
  } catch (e) {
    return false;
  }
}

function scheduleStart(fn) {
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(fn, { timeout: 1200 });
  } else {
    setTimeout(fn, 180);
  }
}

async function initHero3D() {
  const stage = document.getElementById('hero-3d-section');
  const canvas = document.getElementById('hero-3d-canvas');
  if (!stage || !canvas) return;
  if (prefersReducedMotion || !hasWebGL()) return;

  let THREE;
  try {
    THREE = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
  } catch (err) {
    // Graceful static CSS fallback if CDN is blocked/offline
    return;
  }

  const isMobile = window.innerWidth <= 768;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isMobile,
    alpha: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.0 : 1.5));
  renderer.setClearColor(0x070b14, 0);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x070b14, 0.028);

  const camera = new THREE.PerspectiveCamera(46, 1, 0.5, 160);
  camera.position.set(0, 26, 44);

  function resize() {
    const rect = stage.getBoundingClientRect();
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  // Soft city lighting
  scene.add(new THREE.AmbientLight(0x1e3a5f, 1.35));
  const rim = new THREE.DirectionalLight(0x22d3ee, 0.85);
  rim.position.set(16, 28, -12);
  scene.add(rim);
  const emeraldFill = new THREE.PointLight(0x10b981, 2.2, 55);
  emeraldFill.position.set(6, 5, 4);
  scene.add(emeraldFill);

  // Ground plane + faint road grid
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshStandardMaterial({ color: 0x060a13, roughness: 0.92, metalness: 0.1 })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const grid = new THREE.GridHelper(110, 22, 0x164e63, 0x0f1f36);
  grid.position.y = 0.02;
  grid.material.transparent = true;
  grid.material.opacity = 0.45;
  scene.add(grid);

  // Instanced low-poly night city buildings
  const cityPositions = [];
  const step = 5;
  for (let gx = -5; gx <= 5; gx++) {
    for (let gz = -5; gz <= 4; gz++) {
      // Keep central safe avenue & dark side street clear
      if (gx === -1 || gx === 0 || gz === 0) continue;
      if (Math.abs(gx) <= 1 && gz >= -1 && gz <= 2) continue;
      const x = gx * step;
      const z = gz * step;
      const dist = Math.hypot(x, z);
      const maxH = dist < 16 ? 11 : 7;
      const h = 1.8 + ((Math.sin(gx * 12.9898 + gz * 78.233) * 43758.5453) % 1 + 1) % 1 * maxH;
      const w = 2.8 + ((Math.sin(gx * 4.1 + gz * 7.3) + 1) * 0.45);
      const d = 2.8 + ((Math.cos(gx * 3.7 + gz * 5.9) + 1) * 0.45);
      cityPositions.push({ x, z, w, h, d });
    }
  }

  const buildingGeo = new THREE.BoxGeometry(1, 1, 1);
  const buildingMat = new THREE.MeshStandardMaterial({
    color: 0x0b1526,
    roughness: 0.68,
    metalness: 0.32
  });
  const buildings = new THREE.InstancedMesh(buildingGeo, buildingMat, cityPositions.length);
  const dummy = new THREE.Object3D();
  const bColor = new THREE.Color();

  // Instanced tiny lit windows
  const winData = [];
  cityPositions.forEach((b, i) => {
    dummy.position.set(b.x, b.h / 2, b.z);
    dummy.scale.set(b.w, b.h, b.d);
    dummy.updateMatrix();
    buildings.setMatrixAt(i, dummy.matrix);

    const shade = 0.04 + (i % 4) * 0.012;
    bColor.setRGB(shade, shade * 1.45, shade * 2.25);
    buildings.setColorAt(i, bColor);

    const rows = Math.max(1, Math.min(isMobile ? 2 : 4, Math.floor(b.h / 2.2)));
    for (let r = 0; r < rows; r++) {
      if ((i + r) % 2 !== 0) continue;
      const wy = 1.3 + r * 2.0;
      if (wy < b.h - 0.6) {
        winData.push({
          x: b.x + ((r % 2 === 0 ? -0.25 : 0.25) * b.w),
          y: wy,
          z: b.z + b.d / 2 + 0.04,
          warm: (i + r) % 3 === 0
        });
      }
    }
  });
  buildings.instanceMatrix.needsUpdate = true;
  if (buildings.instanceColor) buildings.instanceColor.needsUpdate = true;
  scene.add(buildings);

  const winGeo = new THREE.PlaneGeometry(0.46, 0.34);
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const windows = new THREE.InstancedMesh(winGeo, winMat, winData.length);
  const wColor = new THREE.Color();
  winData.forEach((w, i) => {
    dummy.position.set(w.x, w.y, w.z);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    windows.setMatrixAt(i, dummy.matrix);
    wColor.setHex(w.warm ? 0xfbbf24 : 0x67e8f9);
    windows.setColorAt(i, wColor);
  });
  windows.instanceMatrix.needsUpdate = true;
  if (windows.instanceColor) windows.instanceColor.needsUpdate = true;
  scene.add(windows);

  // Streetlights along the safe corridor (flicker ON one by one)
  const lampPts = [
    [-2.5, 16], [-2.5, 10], [-2.5, 4], [-2.5, -2], [-2.5, -8], [4, -10]
  ];
  const lampHeads = [];
  const lampGeo = new THREE.SphereGeometry(0.28, 8, 8);
  const poleGeo = new THREE.CylinderGeometry(0.05, 0.07, 2.3, 6);
  const poleMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  lampPts.forEach(([lx, lz]) => {
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(lx, 1.15, lz);
    scene.add(pole);
    const mat = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.08 });
    const head = new THREE.Mesh(lampGeo, mat);
    head.position.set(lx, 2.35, lz);
    scene.add(head);
    lampHeads.push(head);
  });

  // Safe route (emerald glowing line that draws itself from A to B)
  const safeCurvePts = [
    new THREE.Vector3(-2.5, 0.18, 17),
    new THREE.Vector3(-2.5, 0.18, 0),
    new THREE.Vector3(-2.5, 0.18, -10),
    new THREE.Vector3(6, 0.18, -10)
  ];
  const safeCurve = new THREE.CatmullRomCurve3(safeCurvePts, false, 'catmullrom', 0.15);
  const safeSampleCount = 90;
  const safePositions = safeCurve.getPoints(safeSampleCount);
  const safeLineGeo = new THREE.BufferGeometry().setFromPoints(safePositions);
  safeLineGeo.setDrawRange(0, 0);
  const safeLineMat = new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.95 });
  const safeLine = new THREE.Line(safeLineGeo, safeLineMat);
  scene.add(safeLine);

  // Subtle glowing ribbon tube for stronger visibility
  const safePulseSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0x6ee7b7, transparent: true, opacity: 0.95 })
  );
  scene.add(safePulseSphere);

  // Destination shield/radar ring at Point B
  const destRing = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 1.15, 32),
    new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0 })
  );
  destRing.rotation.x = -Math.PI / 2;
  destRing.position.set(6, 0.16, -10);
  scene.add(destRing);

  const originDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.55, 20),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.9 })
  );
  originDot.rotation.x = -Math.PI / 2;
  originDot.position.set(-2.5, 0.16, 17);
  scene.add(originDot);

  // Risky route (red dashed line along darker street)
  const riskyPts = [
    new THREE.Vector3(-2.5, 0.16, 17),
    new THREE.Vector3(-12.5, 0.16, 10),
    new THREE.Vector3(-12.5, 0.16, -10),
    new THREE.Vector3(6, 0.16, -10)
  ];
  const riskyGeo = new THREE.BufferGeometry().setFromPoints(riskyPts);
  const riskyMat = new THREE.LineDashedMaterial({
    color: 0xef4444,
    dashSize: 0.9,
    gapSize: 0.7,
    transparent: true,
    opacity: 0
  });
  const riskyLine = new THREE.Line(riskyGeo, riskyMat);
  riskyLine.computeLineDistances();
  scene.add(riskyLine);

  // Soft floating firefly/light-dust particles
  const pCount = isMobile ? 45 : 95;
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 65;
    pPos[i * 3 + 1] = 1.5 + Math.random() * 16;
    pPos[i * 3 + 2] = (Math.random() - 0.5) * 55;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0x67e8f9,
    size: isMobile ? 0.24 : 0.28,
    transparent: true,
    opacity: 0.52,
    depthWrite: false
  });
  const particles = new THREE.Points(pGeo, pMat);
  scene.add(particles);

  // Parallax state
  let pointerX = 0;
  let pointerY = 0;
  window.addEventListener('pointermove', (e) => {
    pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  }, { passive: true });

  // Pause rendering when tab hidden or hero scrolled out of view
  let isVisible = true;
  let isTabActive = !document.hidden;
  let rafId = null;

  const observer = new IntersectionObserver((entries) => {
    isVisible = entries[0]?.isIntersecting ?? true;
    if (isVisible && isTabActive && !rafId) startLoop();
  }, { threshold: 0.05 });
  observer.observe(stage);

  document.addEventListener('visibilitychange', () => {
    isTabActive = !document.hidden;
    if (isVisible && isTabActive && !rafId) startLoop();
  });

  // Fade canvas in cleanly
  canvas.classList.add('is-ready');

  const startTime = performance.now();
  const loopPeriod = 12.0; // 6s story intro + 6s calm hold before smooth replay

  function renderFrame(now) {
    rafId = null;
    if (!isVisible || !isTabActive) return;

    const elapsed = (now - startTime) / 1000;
    const t = elapsed < 6 ? elapsed : (elapsed < loopPeriod ? 6 : 6 + ((elapsed - 6) % 6));

    // 1. Camera glide-in (0–2.4s) then slow calm orbit + gentle parallax
    const glide = Math.min(1, elapsed / 2.6);
    const easedGlide = 1 - Math.pow(1 - glide, 3);
    const orbitAngle = Math.sin(elapsed * 0.14) * 0.36;
    const baseRadius = 38 - easedGlide * 9;
    const targetX = Math.sin(orbitAngle) * baseRadius + pointerX * 2.6;
    const targetY = 23 - easedGlide * 6.5 - pointerY * 1.4;
    const targetZ = Math.cos(orbitAngle) * baseRadius;

    camera.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), 0.06);
    camera.lookAt(0, 1.5, 0);

    // 2. Streetlights flicker ON one by one (1.2s–3.0s)
    lampHeads.forEach((h, i) => {
      const onset = 1.1 + i * 0.32;
      if (elapsed >= onset) {
        const flicker = elapsed < onset + 0.35 ? (Math.sin(elapsed * 42) > 0 ? 0.95 : 0.25) : 0.95;
        h.material.opacity = flicker;
      } else {
        h.material.opacity = 0.08;
      }
    });

    // 3. Glowing emerald safe route draws itself (2.0s–4.4s) + moving light pulse
    const drawProg = Math.min(1, Math.max(0, (elapsed - 2.0) / 2.2));
    safeLineGeo.setDrawRange(0, Math.floor(drawProg * (safeSampleCount + 1)));
    const pulseU = drawProg < 1 ? drawProg : ((elapsed * 0.28) % 1);
    const pulsePt = safeCurve.getPoint(Math.max(0.01, Math.min(0.99, pulseU)));
    safePulseSphere.position.copy(pulsePt);
    safePulseSphere.scale.setScalar(0.85 + Math.sin(elapsed * 6) * 0.18);

    // 4. Destination shield/radar ring pulse (appears after 3.9s)
    if (elapsed > 3.9) {
      const ringPhase = ((elapsed - 3.9) * 0.75) % 1;
      destRing.scale.setScalar(0.75 + ringPhase * 2.2);
      destRing.material.opacity = (1 - ringPhase) * 0.75;
    }

    // 5. Red dashed risky route fades in (4.6s–6.0s)
    const riskyProg = Math.min(1, Math.max(0, (elapsed - 4.6) / 1.4));
    riskyMat.opacity = riskyProg * 0.72;

    // Gentle floating particles drift
    particles.rotation.y = elapsed * 0.025;
    particles.position.y = Math.sin(elapsed * 0.4) * 0.35;

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(renderFrame);
  }

  function startLoop() {
    if (!rafId) rafId = requestAnimationFrame(renderFrame);
  }

  startLoop();
}

scheduleStart(initHero3D);
