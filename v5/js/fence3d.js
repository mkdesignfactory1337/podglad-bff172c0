/* MK Design Factory v5 · „Od kreski do ogrodzenia”
   Scena 3D sterowana przewijaniem: rysunek (krawędzie + wymiary) -> lamele dolatują -> zmierzch i LED -> pakiet.
   Bez interakcji poza przewijaniem i delikatną paralaksą kursora. Renderuje tylko, gdy sekcja jest widoczna. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const sec = document.getElementById('od-kreski');
if (sec) init();

function init() {
  const stick = sec.querySelector('.r3d-stick'), host = sec.querySelector('.r3d-canvas');
  const steps = [...sec.querySelectorAll('.r3d-steps li')], bar = sec.querySelector('.r3d-prog i');
  const labs = [...sec.querySelectorAll('.r3d-lab')], fin = sec.querySelector('.r3d-fin');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(max-width: 760px)').matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { sec.classList.add('r3d-off'); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !mobile;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  // tekstury proceduralne: ziarno betonu, szczotkowany metal
  const noiseTex = (n, fn) => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); const d = g.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const v = fn(i % n, (i / n) | 0); d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; }
    g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const rnd2 = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
  const concrete = noiseTex(256, (x, y) => 196 + (rnd2(x, y) - .5) * 46 + (rnd2(x >> 3, y >> 3) - .5) * 30 - (rnd2(x, y) > .985 ? 70 : 0));
  concrete.colorSpace = THREE.SRGBColorSpace;
  const brushed = noiseTex(256, (x, y) => 150 + (rnd2(3, y) - .5) * 60 + (rnd2(x, y) - .5) * 20);
  const cam = new THREE.PerspectiveCamera(mobile ? 42 : 32, 1, 0.1, 100);

  // światła
  const hemi = new THREE.HemisphereLight(0xf2efe6, 0x2a2b27, 1.1); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff4e6, 2.2);
  key.position.set(-4, 7, 6); key.castShadow = !mobile;
  key.shadow.mapSize.set(2048, 2048); key.shadow.camera.left = -6; key.shadow.camera.right = 6;
  key.shadow.camera.top = 4; key.shadow.camera.bottom = -2; key.shadow.bias = -0.0004; key.shadow.radius = 4;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fb0c8, 0.0); rim.position.set(5, 3, -6); scene.add(rim);

  // kolory marki
  const C = { grafit: 0x41433f, beton: 0xb9b4a9, bez: 0xe9e4da, oliwka: 0xa3a793, led: 0xffc983 };

  // ogrodzenie: 3 przęsła z poziomych profili + słupki betonowe
  const N = 3, W = 2.4, H = 1.6, POST = 0.14, PH = 1.86, SL_H = 0.085, GAP = 0.025;
  const total = N * W + POST;
  const x0 = -total / 2;
  const fence = new THREE.Group(); scene.add(fence);
  const solids = [], edges = [], slats = [], leds = [];

  const matSlat = new THREE.MeshStandardMaterial({ color: C.grafit, roughnessMap: brushed, roughness: 0.55, metalness: 0.45, transparent: true, opacity: 0 });
  const matPost = new THREE.MeshStandardMaterial({ color: 0xd4cfc4, map: concrete, roughnessMap: concrete, bumpMap: concrete, bumpScale: 0.6, roughness: 0.95, metalness: 0, transparent: true, opacity: 0 });
  const matLed = new THREE.MeshStandardMaterial({ color: 0x3a3428, emissive: C.led, emissiveIntensity: 0, roughness: 0.4 });

  function part(geo, mat, x, y, z, kind) {
    const m = new THREE.Mesh(geo, mat.clone()); m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = !mobile; fence.add(m);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({ color: C.bez, transparent: true, opacity: 0 }));
    e.position.copy(m.position); fence.add(e);
    const o = { m, e, home: m.position.clone(), kind, k: solids.length };
    solids.push(o); edges.push(e); return o;
  }
  const gPost = new THREE.BoxGeometry(POST, PH, POST);
  for (let i = 0; i <= N; i++) {
    const p = part(gPost, matPost, x0 + POST / 2 + i * W, PH / 2, 0, 'post');
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.018, PH * 0.62, 0.012), matLed.clone());
    led.position.set(p.home.x, PH * 0.52, POST / 2 + 0.007); fence.add(led); leds.push(led);
  }
  const slatLen = W - POST - 0.012;
  const gSlat = new THREE.BoxGeometry(slatLen, SL_H, 0.03);
  const rows = Math.floor((H - 0.08) / (SL_H + GAP));
  for (let s = 0; s < N; s++) for (let r = 0; r < rows; r++) {
    const o = part(gSlat, matSlat, x0 + POST + s * W + slatLen / 2 + 0.006 - POST / 2 + POST / 2, 0.1 + SL_H / 2 + r * (SL_H + GAP), 0, 'slat');
    const rnd = (n) => (Math.sin((s * 31 + r * 17 + n) * 12.9898) * 43758.5453) % 1;
    o.from = new THREE.Vector3(o.home.x + rnd(1) * 1.6, o.home.y + 2.2 + Math.abs(rnd(2)) * 1.8, o.home.z + 2.5 + Math.abs(rnd(3)) * 2.5);
    o.rot = new THREE.Euler(rnd(4) * 1.2, rnd(5) * 0.9, rnd(6) * 0.8);
    o.delay = (s * rows + r) / (N * rows);
    slats.push(o);
  }

  // podłoże: cień + pas żwiru/betonu
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(total + 0.6, 0.7),
    new THREE.MeshStandardMaterial({ color: 0xd9d4c8, roughness: 1, transparent: true, opacity: 0 }));
  strip.rotation.x = -Math.PI / 2; strip.position.set(0, 0.002, 0.1); strip.receiveShadow = true; scene.add(strip);
  // poświata LED na ziemi
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,200,130,1)'); r.addColorStop(1, 'rgba(255,200,130,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const glows = leds.map(l => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.9),
    new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.rotation.x = -Math.PI / 2; m.position.set(l.position.x, 0.004, 0.42); scene.add(m); return m; });

  // halo wokół pasków LED (sztuczny bloom, tani)
  const halos = leds.map(l => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, PH * 0.78),
    new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.position.set(l.position.x, l.position.y, POST / 2 + 0.03); fence.add(m); return m; });

  // arkusze pakietu wypływające w kroku 4
  const sheetTex = (no, title, kind) => { const c = document.createElement('canvas'); c.width = 512; c.height = 362; const g = c.getContext('2d');
    g.fillStyle = '#f1eee6'; g.fillRect(0, 0, 512, 362); g.strokeStyle = '#242522'; g.lineWidth = 2; g.strokeRect(14, 14, 484, 334);
    g.lineWidth = 1.2; g.strokeStyle = '#3a3b37';
    if (kind === 0) { const gr = g.createLinearGradient(0, 30, 0, 270); gr.addColorStop(0, '#9aa6ae'); gr.addColorStop(1, '#5d6256'); g.fillStyle = gr; g.fillRect(28, 28, 456, 238);
      g.fillStyle = '#2b2c29'; for (let i = 0; i < 9; i++) g.fillRect(60, 150 + i * 12, 390, 8); g.fillStyle = '#cfc9bd'; [60, 190, 320, 446].forEach(x => g.fillRect(x - 6, 140, 12, 118)); }
    if (kind === 1) { for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(50, 90 + i * 15); g.lineTo(460, 90 + i * 15); g.stroke(); }
      [50, 185, 320, 455].forEach(x => g.strokeRect(x - 5, 80, 10, 160)); g.strokeStyle = '#777b6a'; g.beginPath(); g.moveTo(50, 262); g.lineTo(460, 262); g.stroke(); }
    if (kind === 2) for (let i = 0; i < 9; i++) { g.fillStyle = '#242522'; g.fillRect(40, 50 + i * 24, 220 - (i * 37) % 90, 8); g.fillStyle = '#777b6a'; g.fillRect(400, 50 + i * 24, 70, 8); g.fillStyle = '#d9d4c8'; g.fillRect(40, 64 + i * 24, 430, 1); }
    if (kind === 3) { for (let i = 0; i < 6; i++) { g.fillStyle = '#242522'; g.fillRect(40, 60 + i * 30, 200, 9); g.fillStyle = 'rgba(36,37,34,.25)'; g.fillRect(360, 58 + i * 30, 110, 13); } g.fillStyle = '#242522'; g.fillRect(40, 250, 430, 2); }
    g.fillStyle = '#f1eee6'; g.fillRect(300, 290, 198, 58); g.strokeStyle = '#242522'; g.lineWidth = 1.5; g.strokeRect(300, 290, 198, 58);
    g.fillStyle = '#777b6a'; g.font = '500 16px "IBM Plex Mono", monospace'; g.fillText('ARK. ' + no, 312, 312);
    g.fillStyle = '#242522'; g.font = '600 18px "Instrument Sans", sans-serif'; g.fillText(title, 312, 336);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const SH = [['01', 'Wizualizacja'], ['02', 'Rysunki'], ['03', 'Materiały'], ['04', 'Wycena']];
  const sheets = SH.map((a, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.884),
      new THREE.MeshBasicMaterial({ map: sheetTex(a[0], a[1], i), transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false }));
    m.visible = false; scene.add(m);
    return { m, x: x0 + 0.9 + i * 1.85, y: PH + 0.75 + (i % 2) * 0.32, z: -0.9 - (i % 2) * 0.5, rx: -0.08, ry: 0.35 - i * 0.12, rz: (i % 2 ? 0.06 : -0.05) }; });

  // linie wymiarowe (3D) + etykiety HTML
  const dimMat = new THREE.LineBasicMaterial({ color: C.oliwka, transparent: true, opacity: 0 });
  const dims = new THREE.Group(); scene.add(dims);
  const L = (pts) => { const g = new THREE.BufferGeometry().setFromPoints(pts.map(p => new THREE.Vector3(...p))); const l = new THREE.Line(g, dimMat); dims.add(l); return l; };
  const zf = 0.55, yb = -0.0;
  L([[x0, yb, zf], [x0 + total, yb, zf]]); L([[x0, yb - 0.08, zf], [x0, yb + 0.08, zf]]); L([[x0 + total, yb - 0.08, zf], [x0 + total, yb + 0.08, zf]]);
  for (let i = 1; i < N; i++) L([[x0 + POST / 2 + i * W, yb - 0.05, zf], [x0 + POST / 2 + i * W, yb + 0.05, zf]]);
  const xl = x0 - 0.35; L([[xl, 0, 0], [xl, PH, 0]]); L([[xl - 0.08, 0, 0], [xl + 0.08, 0, 0]]); L([[xl - 0.08, PH, 0], [xl + 0.08, PH, 0]]);
  const anchors = [new THREE.Vector3(0, yb, zf), new THREE.Vector3(xl, PH / 2, 0), new THREE.Vector3(x0 + POST / 2 + W / 2, PH + 0.18, 0)];
  const tl = [new THREE.Vector3(x0 + POST / 2 + W, PH + 0.08, 0)];
  L([[x0 + POST / 2, PH + 0.12, 0], [x0 + POST / 2 + W, PH + 0.12, 0]]);

  // stan
  let w = 1, h = 1, prog = 0, target = 0, visible = false, mx = 0, my = 0, smx = 0, smy = 0, t0 = performance.now();
  const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  function size() {
    const r = host.getBoundingClientRect(); w = Math.max(1, r.width); h = Math.max(1, r.height);
    renderer.setSize(w, h, false); cam.aspect = w / h;
    // desktop: scena w prawej części (tekst po lewej), telefon: niżej (tekst u góry)
    if (mobile) cam.setViewOffset(w, h, 0, -h * 0.07, w, h); else cam.setViewOffset(w, h, -w * 0.13, -h * 0.02, w, h);
    cam.updateProjectionMatrix();
  }
  function readScroll() {
    const r = sec.getBoundingClientRect(), span = sec.offsetHeight - innerHeight;
    target = Math.min(1, Math.max(0, -r.top / Math.max(1, span)));
  }

  const v = new THREE.Vector3();
  function frame(now) {
    if (!visible) return;
    requestAnimationFrame(frame);
    prog += (target - prog) * (reduce ? 1 : 0.09);
    const p = prog, tt = (now - t0) / 1000;
    const a = ease(0.0, 0.2, p), b = ease(0.2, 0.6, p), c = ease(0.6, 0.82, p), d = ease(0.82, 0.98, p);

    // krawędzie: rysunek
    solids.forEach((o, i) => {
      const k = ease(i / solids.length * 0.6, i / solids.length * 0.6 + 0.4, a);
      o.e.material.opacity = k * (1 - 0.82 * b);
    });
    // słupki stają się bryłą razem z lamelami
    solids.filter(o => o.kind === 'post').forEach(o => { o.m.material.opacity = ease(0, 0.35, b); });
    // lamele dolatują
    slats.forEach(o => {
      const k = ease(o.delay * 0.7, o.delay * 0.7 + 0.3, b);
      o.m.position.lerpVectors(o.from, o.home, k);
      o.m.rotation.set(o.rot.x * (1 - k), o.rot.y * (1 - k), o.rot.z * (1 - k));
      o.m.material.opacity = Math.min(1, k * 1.6);
      o.m.visible = k > 0.001;
      o.e.position.copy(o.home);
    });
    ground.material.opacity = 0.32 * b;
    strip.material.opacity = 0.9 * b;
    // zmierzch + LED
    key.intensity = 2.2 - 1.3 * c; hemi.intensity = 1.1 - 0.55 * c; hemi.groundColor.setRGB(0.16 - 0.08 * c, 0.17 - 0.07 * c, 0.15 + 0.06 * c); hemi.color.setRGB(0.95 - 0.45 * c, 0.94 - 0.38 * c, 0.9 - 0.15 * c);
    scene.environmentIntensity = 0.55 - 0.3 * c; rim.intensity = 2.2 * c;
    key.color.setHSL(0.09, 0.5 * c + 0.1, 0.92 - 0.1 * c);
    leds.forEach((l, i) => l.material.emissiveIntensity = 4.5 * ease(i * 0.12, i * 0.12 + 0.55, c));
    halos.forEach((g, i) => g.material.opacity = 0.55 * ease(i * 0.12, i * 0.12 + 0.55, c));
    glows.forEach((g, i) => g.material.opacity = 0.95 * ease(i * 0.12, i * 0.12 + 0.55, c));
    sheets.forEach((sh, i) => { const k = ease(i * 0.18, i * 0.18 + 0.5, d); sh.m.material.opacity = k;
      sh.m.position.set(sh.x, sh.y - 1.4 * (1 - k) + (reduce ? 0 : Math.sin(tt * 0.8 + i * 1.7) * 0.05), sh.z);
      sh.m.rotation.set(sh.rx + (reduce ? 0 : Math.sin(tt * 0.6 + i) * 0.03), sh.ry, sh.rz * (0.4 + 0.6 * k)); sh.m.visible = k > 0.002; });
    dimMat.opacity = a * (1 - 0.6 * c) * (1 - 0.8 * d);

    // kamera: powolny obrót wokół + paralaksa kursora + unoszenie
    smx += (mx - smx) * 0.05; smy += (my - smy) * 0.05;
    const ang = (mobile ? -0.32 + p * 0.42 : -0.55 + p * 0.8) + (reduce ? 0 : smx * 0.12);
    const rad = (mobile ? 23 : 13.4) - (mobile ? 2 : 1.1) * b + 0.8 * d;
    cam.position.set(Math.sin(ang) * rad, 1.55 + 0.9 * (1 - b) + (reduce ? 0 : -smy * 0.25), Math.cos(ang) * rad);
    cam.lookAt(0, 0.82 + 0.25 * (1 - b), 0);
    fence.position.y = reduce ? 0 : (Math.sin(tt * 0.9) * 0.04 + 0.05) * (1 - b);   // unosi się tylko jako rysunek, potem ląduje

    renderer.render(scene, cam);

    // etykiety wymiarów
    labs.forEach((el, i) => {
      v.copy(i < anchors.length ? anchors[i] : tl[0]).project(cam);
      el.style.transform = `translate(${(v.x * 0.5 + 0.5) * w}px, ${(-v.y * 0.5 + 0.5) * h}px) translate(-50%,-50%)`;
      el.style.opacity = (a * (1 - 0.6 * c) * (1 - d)).toFixed(3);
    });
    // kroki + pasek postępu
    const st = p < 0.2 ? 0 : p < 0.6 ? 1 : p < 0.82 ? 2 : 3;
    steps.forEach((li, i) => li.classList.toggle('on', i === st));
    steps.forEach((li, i) => li.classList.toggle('done', i < st));
    if (bar) bar.style.transform = `scaleY(${p})`;
    if (fin) fin.classList.toggle('on', d > 0.35);
  }

  addEventListener('resize', () => { size(); readScroll(); });
  addEventListener('scroll', readScroll, { passive: true });
  if (!reduce && matchMedia('(hover: hover)').matches) {
    stick.addEventListener('pointermove', e => { const r = stick.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width * 2 - 1; my = (e.clientY - r.top) / r.height * 2 - 1; });
    stick.addEventListener('pointerleave', () => { mx = my = 0; });
  }
  new IntersectionObserver(([e]) => {
    const was = visible; visible = e.isIntersecting;
    if (visible && !was) { size(); readScroll(); requestAnimationFrame(frame); }
  }, { rootMargin: '200px 0px' }).observe(sec);
  size(); readScroll();
  sec.classList.add('r3d-on');
  window.__r3d = { setP: x => { target = prog = x; }, renderer, scene };
}
