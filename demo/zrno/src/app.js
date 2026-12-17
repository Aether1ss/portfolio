// ZRNO — fictional cafe demo. 3D drinks built from code (no model files).
// Build: esbuild src/app.js --bundle --minify --format=esm --outfile=app.min.js
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- textures drawn on canvas ---------- */
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

const FOAM = '#f3e6d2';
function baseCoffee(ctx, S, inner, edge) {
  const g = ctx.createRadialGradient(S / 2, S / 2, S * 0.05, S / 2, S / 2, S / 2);
  g.addColorStop(0, inner); g.addColorStop(0.78, edge); g.addColorStop(0.93, '#c9a27a'); g.addColorStop(1, '#e9d5b9');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
}
function soft(ctx, fn, color, blur = 6) { ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = blur; ctx.fillStyle = color; fn(); ctx.restore(); }
function heartPath(ctx, cx, cy, s) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + 0.95 * s);
  ctx.bezierCurveTo(cx - 1.25 * s, cy + 0.35 * s, cx - 1.15 * s, cy - 0.85 * s, cx - 0.42 * s, cy - 0.82 * s);
  ctx.bezierCurveTo(cx - 0.12 * s, cy - 0.8 * s, cx, cy - 0.55 * s, cx, cy - 0.42 * s);
  ctx.bezierCurveTo(cx, cy - 0.55 * s, cx + 0.12 * s, cy - 0.8 * s, cx + 0.42 * s, cy - 0.82 * s);
  ctx.bezierCurveTo(cx + 1.15 * s, cy - 0.85 * s, cx + 1.25 * s, cy + 0.35 * s, cx, cy + 0.95 * s);
  ctx.closePath();
}
const ART = {
  heart: (ctx, S) => {
    baseCoffee(ctx, S, '#9a6338', '#6e3f1f');
    soft(ctx, () => { heartPath(ctx, S / 2, S / 2 + 6, S * 0.27); ctx.fill(); }, FOAM, 10);
    ctx.strokeStyle = 'rgba(122,74,40,.55)'; ctx.lineWidth = 5;
    for (const k of [0.78, 0.56, 0.34]) { heartPath(ctx, S / 2, S / 2 + 6 + (1 - k) * 34, S * 0.27 * k); ctx.stroke(); }
    ctx.strokeStyle = '#8a5530'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(S / 2, S * 0.27); ctx.lineTo(S / 2, S * 0.74); ctx.stroke();
  },
  rosetta: (ctx, S) => {
    baseCoffee(ctx, S, '#a06a3d', '#704222');
    const n = 9;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), y = S * (0.74 - t * 0.48), w = S * (0.36 - t * 0.25);
      soft(ctx, () => { ctx.beginPath(); ctx.ellipse(S / 2, y, w, S * 0.05, 0, 0, TAU); ctx.fill(); }, FOAM, 4);
      ctx.fillStyle = '#8f5a32'; ctx.beginPath(); ctx.ellipse(S / 2, y - S * 0.028, w * 0.92, S * 0.034, 0, 0, TAU); ctx.fill();
    }
    soft(ctx, () => { ctx.beginPath(); ctx.arc(S / 2, S * 0.22, S * 0.035, 0, TAU); ctx.fill(); }, FOAM, 4);
    ctx.strokeStyle = '#8a5530'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(S / 2, S * 0.18); ctx.lineTo(S / 2, S * 0.8); ctx.stroke();
  },
  tulip: (ctx, S) => {
    baseCoffee(ctx, S, '#9c6539', '#6b3d1d');
    const b = [[0.66, 0.19], [0.47, 0.15], [0.31, 0.11]];
    b.forEach(([y, r], i) => {
      soft(ctx, () => { ctx.beginPath(); ctx.arc(S / 2, S * y, S * r, 0, TAU); ctx.fill(); }, FOAM, 6);
      if (i < b.length) { ctx.strokeStyle = 'rgba(130,80,45,.6)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(S / 2, S * y + S * r * 0.25, S * r * 0.75, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    });
    ctx.strokeStyle = '#8a5530'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(S / 2, S * 0.18); ctx.lineTo(S / 2, S * 0.86); ctx.stroke();
  },
  crema: (ctx, S) => {
    const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0, '#d39a5a'); g.addColorStop(0.6, '#a8692f'); g.addColorStop(0.95, '#6d3a17'); g.addColorStop(1, '#4a2410');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    const r = rnd(7);
    for (let i = 0; i < 140; i++) { ctx.fillStyle = `rgba(${r() > .5 ? '90,45,18' : '235,190,130'},${0.08 + r() * 0.15})`; ctx.beginPath(); ctx.ellipse(S / 2 + (r() - .5) * S * .8, S / 2 + (r() - .5) * S * .8, 2 + r() * 10, 1 + r() * 3, r() * TAU, 0, TAU); ctx.fill(); }
  },
  cocoa: (ctx, S) => {
    const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0, '#5a2f1a'); g.addColorStop(0.9, '#3d1f10'); g.addColorStop(1, '#2a150b');
    ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
    const r = rnd(3);
    for (let i = 0; i < 900; i++) { ctx.fillStyle = `rgba(120,70,40,${r() * 0.5})`; const a = r() * TAU, d = Math.sqrt(r()) * S * 0.33; ctx.fillRect(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, 2, 2); }
  },
  swirl: (ctx, S) => {
    ctx.fillStyle = '#e8d6bd'; ctx.fillRect(0, 0, S, S);
    ctx.strokeStyle = 'rgba(140,88,50,.55)'; ctx.lineCap = 'round';
    for (let k = 0; k < 2; k++) { ctx.lineWidth = 14 - k * 6; ctx.beginPath();
      for (let a = 0; a < TAU * 2.6; a += 0.05) { const rr = 8 + a * 15 + k * 10; const x = S / 2 + Math.cos(a + k) * rr, y = S / 2 + Math.sin(a + k) * rr; a ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); }
  },
};
const artCache = {};
const artTex = k => artCache[k] || (artCache[k] = canvasTex(512, 512, (c, S) => ART[k](c, S)));
const gradTex = stops => canvasTex(4, 256, (c, w, h) => { const g = c.createLinearGradient(0, h, 0, 0); stops.forEach(([o, col]) => g.addColorStop(o, col)); c.fillStyle = g; c.fillRect(0, 0, w, h); });
const blobTex = canvasTex(128, 128, (c, S) => { const g = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, S, S); });
const shadowTex = canvasTex(128, 128, (c, S) => { const g = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.55, 'rgba(0,0,0,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, S, S); });

/* ---------- materials ---------- */
const ceramic = color => new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.12, side: THREE.DoubleSide });
const glassMat = () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.16, envMapIntensity: 1.6, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.05 });

/* ---------- vessel shapes (lathe outlines) ---------- */
function shape({ h, rb, rt, belly = 0, pow = 0.8 }) { return t => rb + (rt - rb) * Math.pow(t, pow) + belly * Math.sin(Math.PI * t); }
function vessel({ h, r, th, mat, foot = 0.015 }) {
  const n = 28, pts = [], base = th * 1.6;
  pts.push(new THREE.Vector2(0.001, 0), new THREE.Vector2(r(0) - 0.03, 0), new THREE.Vector2(r(0), foot));
  for (let i = 1; i <= n; i++) { const t = i / n; pts.push(new THREE.Vector2(r(t), foot + t * (h - foot))); }
  pts.push(new THREE.Vector2(r(1) - th * 0.5, h + th * 0.35));
  for (let i = n; i >= 0; i--) { const t = i / n; pts.push(new THREE.Vector2(r(t) - th, base + t * (h - base))); }
  pts.push(new THREE.Vector2(0.001, base));
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 72), mat);
  m.userData.inner = t => ({ y: base + t * (h - base), r: r(t) - th });
  return m;
}
function handle(group, r, h, mat, { at = 0.55, R = 0.15, tube = 0.032, sy = 1.15 } = {}) {
  const arc = Math.PI * 1.3;
  const m = new THREE.Mesh(new THREE.TorusGeometry(R, tube, 14, 48, arc), mat);
  m.rotation.z = -arc / 2; m.scale.y = sy;
  m.position.set(r(at) + R * 0.62, h * at, 0);
  group.add(m);
}
function saucer(mat, R = 0.78) {
  const pts = [[0.001, 0], [R * 0.6, 0.004], [R * 0.66, 0.02], [R * 0.96, 0.075], [R, 0.09], [R * 0.97, 0.095], [R * 0.64, 0.04], [R * 0.4, 0.034], [0.001, 0.034]].map(p => new THREE.Vector2(p[0], p[1]));
  return new THREE.Mesh(new THREE.LatheGeometry(pts, 72), mat);
}
function surface(v, fill, tex) {
  const { y, r } = v.userData.inner(fill);
  const m = new THREE.Mesh(new THREE.CircleGeometry(r - 0.002, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42 }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.rotation.z = Math.PI; return m;
}
function liquidBody(v, fill, tex, top) {
  const pts = [], n = 20;
  for (let i = 0; i <= n; i++) { const t = (i / n) * fill; const p = v.userData.inner(t); pts.push(new THREE.Vector2(p.r - 0.004, p.y)); }
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, side: THREE.DoubleSide })));
  g.add(surface(v, fill, top));
  return g;
}
function shadow(R) { const m = new THREE.Mesh(new THREE.PlaneGeometry(R * 3, R * 3), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = -0.002; m.renderOrder = -1; return m; }

/* ---------- drinks ---------- */
const BUILD = {
  espresso() {
    const g = new THREE.Group(), mat = ceramic(0xf1e7da), r = shape({ h: 0.42, rb: 0.2, rt: 0.3, belly: 0.03 });
    const v = vessel({ h: 0.42, r, th: 0.028, mat }); v.position.y = 0.06;
    v.add(surface(v, 0.78, artTex('crema')));
    const s = saucer(mat, 0.56); g.add(s, v); handle(v, r, 0.42, mat, { at: 0.5, R: 0.09, tube: 0.024 });
    g.add(shadow(0.56)); g.userData.top = 0.06 + v.userData.inner(0.78).y; return g;
  },
  cappuccino() {
    const g = new THREE.Group(), mat = ceramic(0xc4673d), r = shape({ h: 0.62, rb: 0.3, rt: 0.56, belly: 0.03, pow: 0.7 });
    const v = vessel({ h: 0.62, r, th: 0.03, mat }); v.position.y = 0.06;
    v.add(surface(v, 0.9, artTex('heart')));
    const inside = new THREE.Mesh(new THREE.CircleGeometry(0.2, 32), ceramic(0xf3e7d8)); // pale glaze inside rim is implied by lathe; keep simple
    inside.visible = false; v.add(inside);
    g.add(saucer(ceramic(0xefe3d3), 0.86), v); handle(v, r, 0.62, mat, { at: 0.55, R: 0.14 });
    g.add(shadow(0.86)); g.userData.top = 0.06 + v.userData.inner(0.9).y; return g;
  },
  flatwhite() {
    const g = new THREE.Group(), mat = ceramic(0x2b211b), r = shape({ h: 0.5, rb: 0.27, rt: 0.45, belly: 0.05, pow: 0.9 });
    const v = vessel({ h: 0.5, r, th: 0.03, mat }); v.position.y = 0.06;
    v.add(surface(v, 0.9, artTex('tulip')));
    g.add(saucer(mat, 0.74), v); handle(v, r, 0.5, mat, { at: 0.55, R: 0.12 });
    g.add(shadow(0.74)); g.userData.top = 0.06 + v.userData.inner(0.9).y; return g;
  },
  latte() {
    const g = new THREE.Group(), r = shape({ h: 1.05, rb: 0.3, rt: 0.36, pow: 1 });
    const v = vessel({ h: 1.05, r, th: 0.02, mat: glassMat(), foot: 0.05 });
    g.add(liquidBody(v, 0.88, gradTex([[0, '#3b1f10'], [0.18, '#6d3e1e'], [0.32, '#b88a5f'], [0.5, '#e2cdb1'], [0.86, '#ecdcc6'], [1, '#f6ecdf']]), artTex('rosetta')));
    g.add(v); handle(g, r, 1.05, glassMat(), { at: 0.55, R: 0.14, tube: 0.028, sy: 1.3 });
    g.add(shadow(0.4)); g.userData.top = v.userData.inner(0.88).y; return g;
  },
  iced() {
    const g = new THREE.Group(), r = shape({ h: 1.0, rb: 0.3, rt: 0.42, pow: 1 });
    const v = vessel({ h: 1.0, r, th: 0.02, mat: glassMat(), foot: 0.06 });
    g.add(liquidBody(v, 0.82, gradTex([[0, '#efe2cf'], [0.4, '#e2c9a6'], [0.62, '#a5703f'], [0.85, '#6a3a19'], [1, '#c39a6c']]), artTex('swirl')));
    const ice = new THREE.MeshPhysicalMaterial({ color: 0xeef6f8, roughness: 0.08, transparent: true, opacity: 0.55, clearcoat: 1, envMapIntensity: 1.5 });
    const R = rnd(11);
    for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.17, 0.17, 3, 0.035), ice); const a = i / 5 * TAU; c.position.set(Math.cos(a) * 0.17, v.userData.inner(0.82).y - 0.03 + R() * 0.05 - (i % 2) * 0.08, Math.sin(a) * 0.17); c.rotation.set(R() * 3, R() * 3, R() * 3); g.add(c); }
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.25, 16), new THREE.MeshStandardMaterial({ color: 0xc4673d, roughness: 0.5 }));
    straw.position.set(0.1, 0.72, -0.05); straw.rotation.z = -0.22; g.add(straw);
    g.add(v); g.add(shadow(0.45)); g.userData.top = v.userData.inner(0.82).y; return g;
  },
  cocoa() {
    const g = new THREE.Group(), mat = ceramic(0xe9dcc8), r = shape({ h: 0.66, rb: 0.32, rt: 0.42, belly: 0.06, pow: 1 });
    const v = vessel({ h: 0.66, r, th: 0.032, mat }); v.position.y = 0.02;
    v.add(surface(v, 0.88, artTex('cocoa')));
    const mm = new THREE.MeshStandardMaterial({ color: 0xf8efe6, roughness: 0.85 }), R = rnd(5), y = v.userData.inner(0.88).y;
    for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.08, 0.1, 3, 0.03), mm); const a = R() * TAU, d = R() * 0.22; c.position.set(Math.cos(a) * d, y + 0.02, Math.sin(a) * d); c.rotation.set(R(), R() * 3, R()); v.add(c); }
    g.add(v); handle(v, r, 0.66, mat, { at: 0.52, R: 0.15 });
    g.add(shadow(0.5)); g.userData.top = 0.02 + v.userData.inner(0.88).y; return g;
  },
};

/* ---------- steam ---------- */
function steam(group, top, count = 12) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0, color: 0xfff6ea }));
    s.userData = { life: i / count, sp: 0.18 + Math.random() * 0.1, x: (Math.random() - 0.5) * 0.25, ph: Math.random() * TAU };
    group.add(s); parts.push(s);
  }
  group.userData.steam = { parts, top };
}
function tickSteam(group, dt, t, k = 1) {
  const st = group.userData.steam; if (!st) return;
  for (const s of st.parts) {
    const u = s.userData; u.life += dt * u.sp; if (u.life > 1) { u.life -= 1; u.x = (Math.random() - 0.5) * 0.25; }
    const L = u.life;
    s.position.set(u.x * 0.7 + Math.sin(t * 1.3 + u.ph + L * 4) * 0.07 * L, st.top + 0.04 + L * 0.7, 0);
    const sc = 0.12 + L * 0.32; s.scale.set(sc, sc * 1.5, 1);
    s.material.opacity = Math.sin(Math.PI * L) * 0.11 * k;
  }
}

function mkClock() { let l = performance.now(); return { getDelta() { const n = performance.now(), d = (n - l) / 1000; l = n; return d; } }; }

/* ---------- renderer helper ---------- */
function makeStage(canvas, { fov = 30 } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { canvas.closest('[data-gl]')?.classList.add('nogl'); return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 760 ? 1.6 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const key = new THREE.DirectionalLight(0xffd7b0, 2.4); key.position.set(-2.5, 3.5, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffa66a, 1.6); rim.position.set(3, 1.5, -2.5); scene.add(rim);
  scene.add(new THREE.AmbientLight(0xffe8d2, 0.35));
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 50);
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(canvas); resize();
  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { rootMargin: '100px' }).observe(canvas);
  return { renderer, scene, camera, get visible() { return visible; } };
}

/* ================= HERO: one cappuccino, pinned while it tilts ================= */
function hero() {
  const canvas = document.getElementById('hero-gl'), pin = document.getElementById('salka');
  const S = makeStage(canvas, { fov: 28 }); if (!S) return;
  const { renderer, scene, camera } = S;
  const cup = BUILD.cappuccino(); const holder = new THREE.Group(); holder.add(cup); scene.add(holder);
  steam(cup, cup.userData.top, 14);
  cup.position.y = -0.35;
  let mx = 0, my = 0, tx = 0, ty = 0, prog = 0, intro = 1;
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; }, { passive: true });
  function progress() { const r = pin.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight), 0, 1); }
  const clock = mkClock(); let t = 0;
  (function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05); t += dt;
    if (!S.visible) return;
    if (intro > 0 && intro < 1) intro = Math.min(1, intro + dt / 1.6);
    const e = 1 - Math.pow(1 - intro, 4);
    mx = lerp(mx, tx, 0.05); my = lerp(my, ty, 0.05);
    prog = lerp(prog, progress(), RM ? 1 : 0.12);
    const wide = camera.aspect > 1;
    camera.position.set(0, 0.55, wide ? 4.3 : Math.min(10, 4.4 / camera.aspect)); camera.lookAt(0, 0.1, 0);
    holder.position.y = lerp(-1.4, 0, e) + (RM ? 0 : Math.sin(t * 1.1) * 0.025) - prog * 0.15;
    holder.rotation.y = lerp(-2.2, 0, e) + mx * 0.6 + prog * 0.5 + (RM ? 0 : Math.sin(t * 0.5) * 0.08);
    holder.rotation.x = 0.12 + my * 0.15 + prog * 0.95;
    holder.scale.setScalar(lerp(0.85, 1, e) * (1 + prog * 0.18));
    tickSteam(cup, RM ? 0 : dt, t, (1 - prog * 1.4) * e);
    pin.style.setProperty('--p', prog.toFixed(3));
    renderer.render(scene, camera);
  })();
}

/* ================= DRINK PICKER: models on a ring ================= */
function picker() {
  const root = document.getElementById('picker'), canvas = document.getElementById('pick-gl');
  const items = [...root.querySelectorAll('[data-drink]')];
  const N = items.length, R = 3.6;
  const S = makeStage(canvas, { fov: 30 });
  let sel = 0, ang = 0, vel = 0, spin = 0;
  const models = [];
  if (S) {
    const ring = new THREE.Group(); ring.position.z = -R; S.scene.add(ring);
    items.forEach((it, i) => {
      const m = BUILD[it.dataset.drink](); const a = i / N * TAU;
      const pivot = new THREE.Group(); pivot.position.set(Math.sin(a) * R, 0, Math.cos(a) * R); pivot.rotation.y = a;
      const holder = new THREE.Group(); holder.add(m); pivot.add(holder); ring.add(pivot);
      const box = new THREE.Box3().setFromObject(m), sz = box.getSize(new THREE.Vector3());
      const sc = Math.min(1.12 / sz.y, 1.75 / Math.max(sz.x, sz.z)); m.scale.setScalar(sc); m.position.y = -box.min.y * sc - 0.55;
      if (it.dataset.drink !== 'iced') steam(m, m.userData.top, 10);
      models.push(holder);
    });
    S.ring = ring;
  }
  const stage = root.querySelector('.stage');
  function show(i, dir) {
    i = (i + N) % N; if (i === sel && dir !== 0) return;
    const diff = ((i - sel + N + N / 2) % N) - N / 2; sel = i;
    spin += diff >= 0 ? 1 : -1;
    root.style.setProperty('--tint', items[i].dataset.tint);
    root.dataset.sel = i;
    items.forEach((it, k) => { it.setAttribute('aria-pressed', String(k === i)); it.closest('li')?.classList.toggle('on', k === i); });
    root.querySelectorAll('.card').forEach((c, k) => c.classList.toggle('on', k === i));
    root.querySelector('.count b').textContent = String(i + 1).padStart(2, '0');
    root.style.setProperty('--prog', (i / (N - 1)).toFixed(3));
  }
  items.forEach((it, i) => it.addEventListener('click', () => show(i)));
  root.querySelector('.prev').onclick = () => show(sel - 1);
  root.querySelector('.next').onclick = () => show(sel + 1);
  root.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { show(sel + 1); e.preventDefault(); } if (e.key === 'ArrowLeft') { show(sel - 1); e.preventDefault(); } });
  // swipe / drag
  let sx = null, sy = 0, drag = 0;
  stage.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; drag = 0; });
  addEventListener('pointermove', e => { if (sx !== null) drag = (e.clientX - sx); }, { passive: true });
  addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null; drag = 0; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(sel + (dx < 0 ? 1 : -1)); });
  show(0, 0);
  if (!S) return;
  const clock = mkClock(); let t = 0, spun = 0, sp = 0;
  (function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05); t += dt;
    if (!S.visible) return;
    const wide = S.camera.aspect > 1;
    S.camera.position.set(0, 1.0, wide ? 4.4 : 5.2); S.camera.lookAt(0, 0.05, 0);
    // spring the ring to the chosen drink (keeps velocity when interrupted)
    let target = -sel / N * TAU; while (target - ang > Math.PI) target -= TAU; while (target - ang < -Math.PI) target += TAU;
    if (RM) { ang = target; vel = 0; } else { const k = 90, c = 2 * Math.sqrt(k) * 0.95; vel += ((target - ang) * k - vel * c) * dt; ang += vel * dt; }
    S.ring.rotation.y = ang + drag * 0.0012;
    if (RM) spun = spin; else { sp += ((spin - spun) * 60 - sp * 13) * dt; spun += sp * dt; }
    models.forEach((m, i) => {
      const on = i === sel; m.userData.s = lerp(m.userData.s ?? 0.75, on ? 1 : 0.72, 0.08);
      m.scale.setScalar(m.userData.s);
      const face = -(m.parent.rotation.y + S.ring.rotation.y);
      m.rotation.y = on ? face + spun * TAU * 0.5 + (RM ? 0 : Math.sin(t * 0.6) * 0.25) - 0.35 : face - 0.35 + t * 0.15;
      m.rotation.x = 0;
      let da = (m.parent.rotation.y + S.ring.rotation.y) % TAU; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU;
      m.visible = Math.abs(da) < 1.35;
      m.position.y = on && !RM ? Math.sin(t * 1.2) * 0.03 : 0;
      tickSteam(m.children[0], RM ? 0 : dt, t, on ? 0.8 : 0);
    });
    S.renderer.render(S.scene, S.camera);
  })();
}


/* ================= TERRACE: day photo, lit up at night ================= */
// Photo config. Light positions are in image coordinates (0..1 from the top-left).
const PHOTO = {
  src: 'img/terrace.jpg', w: 782, h: 1280, focus: [0.5, 0.56],
  // lamps, lanterns and candles: [x, y, size] in image coordinates (0..1 from the top-left)
  lights: [
    [0.217, 0.574, 1.8], [0.265, 0.600, 1.6], [0.419, 0.603, 1.8], [0.096, 0.523, 1.0],
    [0.266, 0.862, 1.4], [0.510, 0.939, 1.2], [0.284, 0.827, 1.0], [0.211, 0.706, .8], [0.472, 0.723, .8],
    [0.364, 0.873, .8], [0.758, 0.773, .8], [0.602, 0.741, .7],
  ],
  // hanging lanterns that sway: [x, y, radius, pivotY]
  sway: [[0.217, 0.574, 0.045, 0.535], [0.265, 0.600, 0.04, 0.565], [0.419, 0.603, 0.045, 0.548]],
};
const SUN = [[7.5, 16.25], [6.9, 17], [6, 17.75], [6, 19.5], [5.25, 20.15], [4.9, 20.65], [5.15, 20.6], [5.85, 19.9], [6.6, 18.9], [7.25, 17.85], [7, 16.15], [7.6, 15.9]];
function isNightNow(d = new Date()) { const [r, s] = SUN[d.getMonth()]; const h = d.getHours() + d.getMinutes() / 60; return h < r - 0.3 || h > s + 0.3; }

const VERT = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const FRAG = `precision highp float;varying vec2 v;
uniform sampler2D T;uniform vec2 R,I,F,M;uniform float t,N,Z,MO;uniform vec4 L[24];uniform int C;uniform vec4 S[4];
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
void main(){
  float ra=R.x/R.y,ia=I.x/I.y;vec2 s=ra>ia?vec2(1.,ia/ra):vec2(ra/ia,1.);
  vec2 hf=.5*s/Z+.006;vec2 uv=(vec2(v.x,1.-v.y)-.5)*s/Z+clamp(F+(M-.5)*.01*s,hf,1.-hf);
  // lanterns sway around the point they hang from
  for(int i=0;i<4;i++){vec4 w=S[i];if(w.z<=0.)continue;vec2 c=vec2(w.x,w.y),pv=vec2(w.x,w.w);
    vec2 d=(uv-c)*vec2(ia,1.);float k=smoothstep(w.z,w.z*.55,length(d));
    float a=(sin(t*1.1+float(i)*1.7)*.05+sin(t*.43+float(i))*.025)*k;
    vec2 q=(uv-pv)*vec2(ia,1.);q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;uv=pv+q/vec2(ia,1.);}
  // the sea moves a little
  float sea=smoothstep(.578,.59,uv.y)*smoothstep(.72,.66,uv.y)*smoothstep(.3,.42,uv.x);
  uv.x+=sea*(n(vec2(uv.x*40.,uv.y*260.-t*.6))-.5)*.004;
  uv=clamp(uv,.001,.999);
  vec3 c=texture2D(T,uv).rgb;
  float lum=dot(c,vec3(.299,.587,.114));
  float sky=smoothstep(.6,.565,uv.y)*smoothstep(.05,.12,lum);
  float glint=sea*pow(n(vec2(uv.x*90.+t*.3,uv.y*500.-t*1.2)),6.)*1.4;
  // evening (day for the visitor): lift the light, warm sunset sky, sun on the water
  vec3 day=1.-exp(-c*2.3);
  vec3 sun=mix(vec3(.98,.68,.45),vec3(.42,.58,.78),smoothstep(.58,.05,uv.y));
  day=mix(day,sun*(.55+lum*1.4),sky*.8);
  day+=vec3(1.,.75,.5)*(glint*.5+sea*.06);
  day+=vec3(1.,.8,.55)*.05*(.8+.2*sin(t*.6))*smoothstep(.8,0.,distance(uv,vec2(.75,.5)));
  // night: deep sky, stars, warm lamps and candles
  vec3 nb=c*vec3(.55,.55,.68);
  vec3 skyc=mix(vec3(.05,.06,.12),vec3(.012,.015,.035),smoothstep(.58,.0,uv.y));
  float st=step(.9965,h(floor(uv*vec2(I.x/2.,I.y/2.))))*(.45+.55*sin(t*1.7+h(floor(uv*400.))*50.))*smoothstep(.5,.2,uv.y);
  nb=mix(nb,skyc+st+c*.12,sky);
  nb+=vec3(.55,.6,.8)*glint*.18;
  vec3 W=vec3(1.,.62,.3);vec3 il=vec3(0.),gl=vec3(0.);
  for(int i=0;i<24;i++){if(i>=C)break;vec4 l=L[i];vec2 d=(uv-l.xy)*vec2(ia,1.);float dd=dot(d,d);float r=.011*l.z;
    float fl=.88+.12*sin(t*11.+float(i)*3.7)*sin(t*3.1+float(i)*1.3);float on=l.w*fl;
    il+=W*on*(exp(-dd/(r*r*500.))*.07+exp(-dd/(r*r*30.))*.22);
    gl+=W*on*(exp(-dd/(r*r*1.5))*.9+exp(-dd/(r*r*9.))*.2);}
  vec2 dm=(uv-M)*vec2(ia,1.);il+=W*MO*exp(-dot(dm,dm)/.012)*.3;
  vec3 night=nb+c*il*(1.-sky)*1.6+gl;
  night=night/(1.+night*.2);
  vec3 col=mix(day,night,N);
  col+=(h(v*R+t)-.5)*.02;
  gl_FragColor=vec4(col,1.);}`;

function terrace() {
  const sec = document.getElementById('top'), panel = document.getElementById('photo'), canvas = document.getElementById('terrace-gl'), img = document.getElementById('terrace-img');
  const btn = document.getElementById('lights'), btnT = document.getElementById('lights-text'), when = document.getElementById('when-text');
  const TXT = {
    sk: { day: h => `U vás je deň (${h}), u nás zapadá slnko.`, night: h => `U vás je večer (${h}), tak sme zapálili sviečky.`, on: 'Ukázať večer', off: 'Ukázať západ slnka' },
    ua: { day: h => `У вас зараз день (${h}), а в нас сідає сонце.`, night: h => `У вас вечір (${h}), тож ми запалили свічки.`, on: 'Показати вечір', off: 'Показати захід сонця' },
  };
  const autoNight = isNightNow(); let night = autoNight;
  const lang = () => document.body.classList.contains('ua') ? 'ua' : 'sk';
  function label() {
    const d = new Date(), hh = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'), T = TXT[lang()];
    when.textContent = autoNight ? T.night(hh) : T.day(hh);
    btnT.textContent = night ? T.off : T.on; btn.setAttribute('aria-pressed', String(night));
  }
  label(); document.addEventListener('zrno:lang', label);
  let gl;
  try { gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false }); } catch (e) {}
  if (!gl) { // no WebGL: plain photo, darkened at night
    btn.onclick = () => { night = !night; img.style.filter = night ? 'brightness(.35) sepia(.4) hue-rotate(-10deg)' : ''; label(); };
    if (night) img.style.filter = 'brightness(.35) sepia(.4) hue-rotate(-10deg)';
    return;
  }
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const pa = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(pa); gl.vertexAttribPointer(pa, 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['T', 'R', 'I', 'F', 'M', 't', 'N', 'Z', 'MO', 'L', 'C', 'S'].forEach(k => U[k] = gl.getUniformLocation(pr, k));
  const tex = gl.createTexture();
  function upload() {
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(p => gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    sec.classList.add('gl');
  }
  img.complete && img.naturalWidth ? upload() : img.addEventListener('load', upload);
  const swayArr = new Float32Array(16); PHOTO.sway.forEach((w, i) => swayArr.set(w, i * 4));
  const n = Math.min(24, PHOTO.lights.length), on = new Float32Array(n).fill(night ? 1 : 0), arr = new Float32Array(24 * 4);
  let N = night ? 1 : 0, mx = .5, my = .5, tmx = .5, tmy = .5, mo = 0, tmo = 0, switchT = -10, visible = true;
  new IntersectionObserver(es => visible = es[0].isIntersecting).observe(sec);
  const fine = matchMedia('(pointer:fine)').matches;
  panel.addEventListener('pointermove', e => { const r = panel.getBoundingClientRect(); tmx = (e.clientX - r.left) / r.width; tmy = (e.clientY - r.top) / r.height; tmo = fine ? 1 : 0; });
  panel.addEventListener('pointerleave', () => { tmo = 0; });
  btn.onclick = () => { night = !night; switchT = performance.now() / 1000; label(); };
  function resize() { const dpr = Math.min(devicePixelRatio, 1.75); canvas.width = Math.round(canvas.clientWidth * dpr); canvas.height = Math.round(canvas.clientHeight * dpr); }
  new ResizeObserver(resize).observe(canvas); resize();
  const t0 = performance.now() / 1000;
  (function loop() {
    requestAnimationFrame(loop);
    if (!visible || !sec.classList.contains('gl')) return;
    const t = performance.now() / 1000 - t0, now = t + t0;
    N += ((night ? 1 : 0) - N) * (RM ? 1 : 0.035);
    mx += (tmx - mx) * .08; my += (tmy - my) * .08; mo += (tmo * (night ? 1 : 0) - mo) * .06;
    // image-space mouse (approximation of the cover mapping)
    const ra = canvas.width / canvas.height, ia = PHOTO.w / PHOTO.h, sx = ra > ia ? 1 : ra / ia, sy = ra > ia ? ia / ra : 1;
    const z = RM ? 1.02 : 1.03 + 0.02 * Math.sin(t * 0.08);
    const hx = .5 * sx / z + .006, hy = .5 * sy / z + .006, fx = clamp(PHOTO.focus[0], hx, 1 - hx), fy = clamp(PHOTO.focus[1], hy, 1 - hy);
    const imx = (mx - .5) * sx / z + fx, imy = (my - .5) * sy / z + fy;
    for (let i = 0; i < n; i++) {
      const L = PHOTO.lights[i];
      // bulbs switch on one by one from left to right, off all together
      const target = night ? (RM || now - switchT > i * 0.12 + 0.2 ? 1 : 0) : 0.15;
      const near = Math.hypot((imx - L[0]) * ia, imy - L[1]);
      on[i] += ((target * (1 + 0.6 * Math.max(0, 1 - near / 0.06) * mo)) - on[i]) * (target ? 0.12 : 0.08);
      arr.set([L[0], L[1], L[2], on[i]], i * 4);
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1i(U.T, 0); gl.uniform2f(U.R, canvas.width, canvas.height); gl.uniform2f(U.I, PHOTO.w, PHOTO.h);
    gl.uniform2f(U.F, PHOTO.focus[0], PHOTO.focus[1]); gl.uniform2f(U.M, imx, imy);
    gl.uniform1f(U.t, RM ? 0 : t); gl.uniform1f(U.N, N); gl.uniform1f(U.Z, z); gl.uniform1f(U.MO, mo);
    gl.uniform4fv(U.L, arr); gl.uniform1i(U.C, n); gl.uniform4fv(U.S, swayArr);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  })();
}

/* ================= loader ================= */
function loader() {
  const L = document.getElementById('loader'), sec = document.getElementById('top');
  const done = () => { sec.classList.add('go'); };
  if (!L || document.documentElement.classList.contains('seen')) { L && L.remove(); done(); return; }
  const fill = document.getElementById('fill'), pct = document.getElementById('pct'), img = document.getElementById('terrace-img');
  let real = 0, shown = 0; const start = performance.now();
  const ready = Promise.all([img.decode ? img.decode().catch(() => {}) : null, document.fonts ? document.fonts.ready : null]);
  ready.then(() => real = 1);
  (function tick() {
    const el = (performance.now() - start) / 1000;
    const goal = Math.min(real ? 100 : 88, el / 1.6 * 100);
    shown += (goal - shown) * 0.12;
    pct.textContent = Math.round(shown); fill.style.setProperty('--lv', shown.toFixed(1) + '%');
    if (shown > 99.4 && real) { pct.textContent = 100; L.classList.add('out'); setTimeout(done, 250); setTimeout(() => L.remove(), 1100); return; }
    requestAnimationFrame(tick);
  })();
}

loader();
terrace();
hero();
picker();
