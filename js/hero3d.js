/**
 * SafeCity AI — Upgraded Realistic Low-Poly 3D Night City Hero (js/hero3d.js)
 * Purely decorative background canvas (pointer-events: none).
 * Features:
 *  - ACESFilmicToneMapping + SRGBColorSpace + RoomEnvironment reflections
 *  - Gradient night sky dome + stars + exponential fog
 *  - Procedural facade window emissiveMap + wet-road roughness map
 *  - Streetlight poles + additive light cones + moving instanced cars (headlights/taillights)
 *  - Safe emerald route line with moving light pulse + destination radar ring + amber/red risky route
 *  - UnrealBloomPass on MEDIUM/HIGH tier with automatic FPS downgrade
 *  - Pauses when hidden or scrolled offscreen; static CSS fallback if no WebGL / reduced motion
 */

const prefersReduced =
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

function detectTier() {
  const mobile = window.innerWidth <= 768 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const mem = navigator.deviceMemory || 4;
  const cores = navigator.hardwareConcurrency || 4;
  if (mobile || mem <= 2 || cores <= 2) return 'LOW';
  if (mem >= 8 && cores >= 6) return 'HIGH';
  return 'MEDIUM';
}

function createWindowTex(THREE) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 256, 512);
  for (let r = 0; r < 20; r++) {
    for (let col = 0; col < 8; col++) {
      const h = Math.sin(r * 17.3 + col * 39.7) * 43758.5453;
      const rnd = h - Math.floor(h);
      if (rnd > 0.6) {
        ctx.fillStyle = rnd > 0.86 ? '#67E8F9' : rnd > 0.72 ? '#FDE68A' : '#CBD5E1';
        ctx.globalAlpha = 0.55;
        ctx.fillRect(col * 32 + 7, r * 25 + 6, 15, 11);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRoadRoughTex(THREE) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#404040'; ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 24; i++) {
    const x = Math.random() * 128, y = Math.random() * 128, r = 10 + Math.random() * 20;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, 'rgba(15,15,15,0.85)');
    g.addColorStop(1, 'rgba(70,70,70,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

async function initHero3D() {
  const stage = document.getElementById('hero-3d-section');
  const canvas = document.getElementById('hero-3d-canvas');
  if (!stage || !canvas || prefersReduced || !hasWebGL()) return;

  let tier = detectTier();
  let THREE, RoomEnvironment, EffectComposer, RenderPass, UnrealBloomPass, OutputPass;
  try {
    const base = 'https://cdn.jsdelivr.net/npm/three@0.160.0';
    const [tMod, rmMod] = await Promise.all([
      import(`${base}/build/three.module.js`),
      import(`${base}/examples/jsm/environments/RoomEnvironment.js`)
    ]);
    THREE = tMod; RoomEnvironment = rmMod.RoomEnvironment;
    if (tier !== 'LOW') {
      const [ec, rp, ub, op] = await Promise.all([
        import(`${base}/examples/jsm/postprocessing/EffectComposer.js`),
        import(`${base}/examples/jsm/postprocessing/RenderPass.js`),
        import(`${base}/examples/jsm/postprocessing/UnrealBloomPass.js`),
        import(`${base}/examples/jsm/postprocessing/OutputPass.js`)
      ]);
      EffectComposer = ec.EffectComposer; RenderPass = rp.RenderPass;
      UnrealBloomPass = ub.UnrealBloomPass; OutputPass = op.OutputPass;
    }
  } catch (e) {
    return;
  }

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: tier === 'LOW', alpha: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.useLegacyLights = false;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, tier === 'HIGH' ? 1.5 : tier === 'MEDIUM' ? 1.25 : 1.0));
  renderer.setClearColor(0x070b14, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x070b14, 0.025);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 180);
  camera.position.set(0, 24, 42);

  let composer = null;
  function resize() {
    const r = stage.getBoundingClientRect();
    const w = Math.max(1, r.width), h = Math.max(1, r.height);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    if (composer) composer.setSize(w, h);
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  // Gradient sky dome + subtle stars
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(125, 20, 14),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'varying vec3 vP; void main(){ float h=clamp((normalize(vP).y+0.08)*1.5,0.0,1.0); gl_FragColor=vec4(mix(vec3(0.04,0.14,0.20),vec3(0.02,0.03,0.07),pow(h,0.75)),1.0); }'
    })
  );
  scene.add(sky);

  const starCount = tier === 'LOW' ? 140 : 320;
  const sp = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 70 + Math.random() * 35;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.random() * Math.PI * 0.42;
    sp[i * 3] = r * Math.sin(ph) * Math.cos(th);
    sp[i * 3 + 1] = 18 + r * Math.cos(ph);
    sp[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  scene.add(new THREE.Points(sGeo, new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.4, transparent: true, opacity: 0.7 })));

  // Lighting
  scene.add(new THREE.AmbientLight(0x1e3a5f, 1.1));
  const rim = new THREE.DirectionalLight(0x22d3ee, 1.25);
  rim.position.set(18, 28, -14);
  scene.add(rim);

  const winTex = createWindowTex(THREE);
  const roadRough = createRoadRoughTex(THREE);

  // Wet-road ground
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshStandardMaterial({ color: 0x060a14, roughness: 0.45, roughnessMap: roadRough, metalness: 0.35 })
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const grid = new THREE.GridHelper(110, 22, 0x164e63, 0x0f1f36);
  grid.position.y = 0.03;
  grid.material.transparent = true;
  grid.material.opacity = 0.42;
  scene.add(grid);

  // Instanced buildings with procedural window emissiveMap
  const coords = [];
  for (let gx = -5; gx <= 5; gx++) {
    for (let gz = -5; gz <= 4; gz++) {
      if (gx === -1 || gx === 0 || gz === 0) continue;
      const x = gx * 5, z = gz * 5;
      const h = 1.8 + (((Math.sin(gx * 12.98 + gz * 78.23) * 43758.5) % 1 + 1) % 1) * (Math.hypot(x, z) < 16 ? 11.5 : 7);
      coords.push({ x, z, h, w: 2.9 + Math.abs(Math.sin(gx * 3.1)) * 0.9, d: 2.9 + Math.abs(Math.cos(gz * 4.3)) * 0.9 });
    }
  }
  const bInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0x0b1526, roughness: 0.62, metalness: 0.3, emissive: 0xffffff, emissiveMap: winTex, emissiveIntensity: 0.85 }),
    coords.length
  );
  const dummy = new THREE.Object3D();
  coords.forEach((b, i) => {
    dummy.position.set(b.x, b.h / 2, b.z);
    dummy.scale.set(b.w, b.h, b.d);
    dummy.updateMatrix();
    bInst.setMatrixAt(i, dummy.matrix);
  });
  scene.add(bInst);

  // Streetlight poles + additive glow cones along safe avenue
  const coneGeo = new THREE.ConeGeometry(1.5, 3.0, 12, 1, true);
  const lampCones = [];
  for (let i = 0; i < 6; i++) {
    const z = -14 + i * 5.2;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 6), new THREE.MeshStandardMaterial({ color: 0x475569 }));
    pole.position.set(-2.3, 1.6, z);
    const cone = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
    cone.position.set(-2.3, 1.7, z);
    scene.add(pole, cone);
    lampCones.push(cone);
  }

  // Instanced moving cars (white headlights + red taillights)
  const carCount = tier === 'LOW' ? 5 : 10;
  const carInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.75, 0.38, 1.35), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.3 }), carCount);
  const hlInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.65, 0.14, 0.12), new THREE.MeshBasicMaterial({ color: 0xf8fafc }), carCount);
  const tlInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.65, 0.14, 0.12), new THREE.MeshBasicMaterial({ color: 0xef4444 }), carCount);
  const cars = Array.from({ length: carCount }, (_, i) => ({
    dir: i % 2 === 0 ? 1 : -1,
    speed: 4.5 + (i % 3) * 1.4,
    offset: (i * 7.1) % 50 - 25,
    lane: i % 2 === 0 ? -1.1 : 1.1
  }));
  scene.add(carInst, hlInst, tlInst);

  // Safe emerald route + pulse + radar ring + risky red dashed route
  const safeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2, 0.3, 16), new THREE.Vector3(-2, 0.3, 4),
    new THREE.Vector3(-2, 0.3, -6), new THREE.Vector3(-2, 0.3, -16)
  ]);
  const safeMat = new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.0 });
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(safeCurve, 40, 0.22, 8, false), safeMat));

  const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 14), new THREE.MeshBasicMaterial({ color: 0xa7f3d0, transparent: true, opacity: 0 }));
  scene.add(pulse);

  const radar = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.35, 36), new THREE.MeshBasicMaterial({ color: 0x14b8a6, side: THREE.DoubleSide, transparent: true, opacity: 0, blending: THREE.AdditiveBlending }));
  radar.rotation.x = -Math.PI / 2; radar.position.set(-2, 0.18, -16);
  scene.add(radar);

  const riskyPts = [new THREE.Vector3(-2, 0.28, 16), new THREE.Vector3(7, 0.28, 8), new THREE.Vector3(10, 0.28, -4), new THREE.Vector3(-2, 0.28, -16)];
  const riskyLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(new THREE.CatmullRomCurve3(riskyPts).getPoints(48)), new THREE.LineDashedMaterial({ color: 0xef4444, dashSize: 0.9, gapSize: 0.55, transparent: true, opacity: 0 }));
  riskyLine.computeLineDistances();
  scene.add(riskyLine);

  if (tier !== 'LOW' && EffectComposer) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(stage.clientWidth || 1280, stage.clientHeight || 720), 0.34, 0.5, 0.72));
    composer.addPass(new OutputPass());
  }

  let visible = true, hidden = document.hidden, ptrX = 0, ptrY = 0;
  window.addEventListener('pointermove', (e) => {
    ptrX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    ptrY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  }, { passive: true });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver((es) => {
      visible = es[0].isIntersecting;
      if (visible && !hidden && !rafId) rafId = requestAnimationFrame(render);
    }, { threshold: 0.05 }).observe(stage);
  }
  document.addEventListener('visibilitychange', () => {
    hidden = document.hidden;
    if (!hidden && visible && !rafId) rafId = requestAnimationFrame(render);
  });
  window.addEventListener('pagehide', () => { [winTex, roadRough, envTex].forEach((t) => t?.dispose()); });

  canvas.style.opacity = '1';
  const start = performance.now();
  let frames = 0, fpsChecked = false, rafId = null;

  function render(now) {
    rafId = null;
    if (!visible || hidden) return;
    const t = (now - start) * 0.001;

    if (!fpsChecked) {
      frames++;
      if (now - start > 2000) {
        fpsChecked = true;
        if ((frames * 1000) / (now - start) < 45 && tier !== 'LOW') {
          tier = 'LOW'; composer = null; renderer.setPixelRatio(1);
        }
      }
    }

    // Intro glide (~5s) then calm parallax orbit
    const intro = Math.min(1, t / 4.8);
    const ease = 1 - Math.pow(1 - intro, 3);
    const orbit = Math.sin(t * 0.14) * 3.8;
    camera.position.x = orbit + ptrX * 2.2;
    camera.position.y = (26 - ease * 11.5) - ptrY * 1.1;
    camera.position.z = (44 - ease * 18) ;
    camera.lookAt(0, 1.5, -2);

    // Streetlights flicker ON sequentially
    lampCones.forEach((c, i) => {
      const on = Math.max(0, Math.min(1, (t - 0.8 - i * 0.35) * 1.8));
      c.material.opacity = on * 0.2;
    });

    safeMat.opacity = Math.max(0, Math.min(0.95, (t - 1.6) * 0.6));
    pulse.material.opacity = safeMat.opacity;
    if (safeMat.opacity > 0.05) pulse.position.copy(safeCurve.getPoint((t * 0.28) % 1));

    const rp = (t * 0.65) % 1;
    radar.scale.setScalar(0.8 + rp * 4.5);
    radar.material.opacity = safeMat.opacity * (1 - rp) * 0.7;

    riskyLine.material.opacity = Math.max(0, Math.min(0.7, (t - 3.0) * 0.55));

    // Moving cars
    cars.forEach((c, i) => {
      const z = ((c.offset + t * c.speed * c.dir + 28) % 56 + 56) % 56 - 28;
      dummy.position.set(c.lane, 0.22, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      carInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(c.lane, 0.2, z + c.dir * 0.68);
      hlInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(c.lane, 0.2, z - c.dir * 0.68);
      tlInst.setMatrixAt(i, dummy.matrix);
    });
    carInst.instanceMatrix.needsUpdate = true;
    hlInst.instanceMatrix.needsUpdate = true;
    tlInst.instanceMatrix.needsUpdate = true;

    if (composer) composer.render();
    else renderer.render(scene, camera);
    rafId = requestAnimationFrame(render);
  }
  rafId = requestAnimationFrame(render);
}

if ('requestIdleCallback' in window) window.requestIdleCallback(initHero3D, { timeout: 900 });
else setTimeout(initHero3D, 150);
