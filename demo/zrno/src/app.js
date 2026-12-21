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

/* ---------- latte art, drawn like real milk foam on crema ---------- */
// Soft fills and lines through the shadow trick: works in every browser (no ctx.filter needed).
function blurDraw(ctx, path, color, blur, w = 0) {
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = blur; ctx.shadowOffsetX = 6000; ctx.translate(-6000 / ctx.getTransform().a, 0);
  ctx.fillStyle = ctx.strokeStyle = '#000'; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; path(); w ? ctx.stroke() : ctx.fill(); ctx.restore();
}
function crema(ctx, S, { c0 = '#c98f52', c1 = '#a3602b', c2 = '#74390f', c3 = '#3f1d08', seed = 1, flecks = 1, light = 'rgba(214,160,100,.16)', dark = 'rgba(80,35,10,.22)' } = {}) {
  const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, c0); g.addColorStop(0.5, c1); g.addColorStop(0.86, c2); g.addColorStop(1, c3);
  ctx.fillStyle = g; ctx.fillRect(0, 0, S, S);
  const r = rnd(seed);
  for (let i = 0; i < 80; i++) { const a = r() * TAU, d = Math.sqrt(r()) * S * 0.48, x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d, rr = S * (0.015 + r() * 0.04); blurDraw(ctx, () => { ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); }, r() > 0.5 ? light : dark, S * 0.05); }
  for (let i = 0; i < 6000 * flecks; i++) { // tiger flecks, denser towards the rim
    const a = r() * TAU, d = Math.pow(r(), 0.45) * S * 0.5, x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d, rr = (0.7 + r() * 2) * S / 1024;
    ctx.fillStyle = `rgba(${r() > 0.25 ? '55,22,5' : '240,196,138'},${(0.12 + r() * 0.5) * (0.25 + d / (S * 0.5))})`; ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.fill();
  }
}
function foam(ctx, S, path) {
  blurDraw(ctx, path, 'rgba(226,196,156,.95)', S * 0.014); // creamy halo where the milk meets the crema
  blurDraw(ctx, path, 'rgba(251,245,236,1)', S * 0.004);
}
const brown = (ctx, S, path, a = 0.8, w = 1) => blurDraw(ctx, path, `rgba(146,84,38,${a})`, S * 0.0035, S * 0.005 * w);
function heartPath(ctx, cx, cy, s) {
  ctx.beginPath(); ctx.moveTo(cx, cy + 0.95 * s);
  ctx.bezierCurveTo(cx - 1.25 * s, cy + 0.35 * s, cx - 1.15 * s, cy - 0.85 * s, cx - 0.42 * s, cy - 0.82 * s);
  ctx.bezierCurveTo(cx - 0.12 * s, cy - 0.8 * s, cx, cy - 0.55 * s, cx, cy - 0.42 * s);
  ctx.bezierCurveTo(cx, cy - 0.55 * s, cx + 0.12 * s, cy - 0.8 * s, cx + 0.42 * s, cy - 0.82 * s);
  ctx.bezierCurveTo(cx + 1.15 * s, cy - 0.85 * s, cx + 1.25 * s, cy + 0.35 * s, cx, cy + 0.95 * s); ctx.closePath();
}
const ART = {
  heart: (ctx, S) => { // layered heart: inner outlines converge at the tip, like a real pour
    crema(ctx, S, { seed: 2, c0: '#b87a40', c1: '#9a5626', c2: '#6c330e' });
    const cx = S / 2, tip = S * 0.76, s0 = S * 0.29;
    foam(ctx, S, () => heartPath(ctx, cx, tip - 0.95 * s0, s0));
    for (const k of [0.8, 0.62, 0.45, 0.3]) { const s = s0 * k; brown(ctx, S, () => heartPath(ctx, cx + (1 - k) * S * 0.006, tip - 0.95 * s - S * 0.012, s), 0.55 + (1 - k) * 0.3, 0.9); }
    brown(ctx, S, () => { ctx.beginPath(); ctx.moveTo(cx, S * 0.27); ctx.quadraticCurveTo(cx + S * 0.008, S * 0.55, cx, tip + S * 0.03); }, 0.9, 1.1);
  },
  rosetta: (ctx, S) => { // stacked wavy leaves with a pull-through stem
    crema(ctx, S, { seed: 4, c0: '#b87a40', c1: '#9a5626', c2: '#6c330e' });
    const cx = S / 2, n = 11, L = [];
    for (let i = 0; i < n; i++) { const t = i / (n - 1); L.push({ y: S * (0.74 - t * 0.47), w: S * (0.34 - t * 0.25), h: S * (0.06 - t * 0.02) }); }
    L.forEach(l => foam(ctx, S, () => { ctx.beginPath(); ctx.ellipse(cx, l.y, l.w, l.h, 0, 0, TAU); }));
    L.forEach((l, i) => i && brown(ctx, S, () => { ctx.beginPath(); for (let a = 0; a <= 1; a += 0.04) { const th = Math.PI * (1.08 + a * 0.84), x = cx + Math.cos(th) * l.w * 0.96, y = l.y + Math.sin(th) * l.h * 0.9 + Math.sin(a * 18) * S * 0.002; a ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } }, 0.75, 0.8));
    foam(ctx, S, () => heartPath(ctx, cx, S * 0.22, S * 0.05));
    brown(ctx, S, () => { ctx.beginPath(); ctx.moveTo(cx, S * 0.17); ctx.quadraticCurveTo(cx - S * 0.01, S * 0.5, cx, S * 0.82); }, 0.9, 1);
  },
  tulip: (ctx, S) => { // three pushed blobs
    crema(ctx, S, { seed: 6, c0: '#b87a40', c1: '#9a5626', c2: '#6c330e' });
    const cx = S / 2, b = [[0.66, 0.2, 0.16], [0.46, 0.15, 0.12], [0.31, 0.105, 0.085]];
    b.forEach(([y, rx, ry]) => foam(ctx, S, () => { ctx.beginPath(); ctx.ellipse(cx, S * y, S * rx, S * ry, 0, 0, TAU); }));
    b.forEach(([y, rx, ry], i) => { if (i === b.length - 1) return; for (const k of [0.78, 0.55]) brown(ctx, S, () => { ctx.beginPath(); ctx.ellipse(cx, S * y + S * ry * (1 - k) * 0.9, S * rx * k, S * ry * k, 0, Math.PI * 1.08, Math.PI * 1.92); }, 0.7, 0.8); });
    brown(ctx, S, () => { ctx.beginPath(); ctx.moveTo(cx, S * 0.2); ctx.quadraticCurveTo(cx + S * 0.008, S * 0.55, cx, S * 0.87); }, 0.9, 1);
  },
  crema: (ctx, S) => { // espresso: hazelnut crema with tiger stripes
    crema(ctx, S, { c0: '#d9a062', c1: '#b8743a', c2: '#83461a', c3: '#4a220a', seed: 8, flecks: 1.6, light: 'rgba(236,190,128,.45)' });
    const r = rnd(12);
    for (let i = 0; i < 26; i++) { const a0 = r() * TAU, rr = S * (0.12 + r() * 0.3); brown(ctx, S, () => { ctx.beginPath(); ctx.arc(S / 2, S / 2, rr, a0, a0 + 0.4 + r() * 0.8); }, 0.25 + r() * 0.2, 1.5 + r() * 2); }
  },
  cocoa: (ctx, S) => { // glossy chocolate with cocoa dust and tiny bubbles at the rim
    crema(ctx, S, { c0: '#6a3a20', c1: '#55291a', c2: '#3d1d10', c3: '#24100a', seed: 3, flecks: 0.6, light: 'rgba(130,75,45,.4)', dark: 'rgba(25,10,5,.4)' });
    const r = rnd(5);
    for (let i = 0; i < 4000; i++) { const a = r() * TAU, d = Math.sqrt(r()) * S * 0.3; ctx.fillStyle = `rgba(150,95,60,${r() * 0.55})`; ctx.fillRect(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d, 2.4, 2.4); }
    for (let i = 0; i < 160; i++) { const a = r() * TAU, d = S * (0.44 + r() * 0.05), x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d, rr = S * (0.003 + r() * 0.008); ctx.strokeStyle = 'rgba(200,150,120,.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.stroke(); }
  },
  swirl: (ctx, S) => { // cold foam with coffee marbling
    ctx.fillStyle = '#eadbc5'; ctx.fillRect(0, 0, S, S);
    const r = rnd(9);
    for (let k = 0; k < 3; k++) brown(ctx, S, () => { ctx.beginPath(); for (let a = 0; a < TAU * 2.4; a += 0.04) { const rr = S * (0.02 + a * 0.028 + k * 0.02), x = S / 2 + Math.cos(a + k * 2) * rr, y = S / 2 + Math.sin(a + k * 2) * rr; a ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } }, 0.35 - k * 0.08, 5 - k);
    for (let i = 0; i < 3000; i++) { ctx.fillStyle = `rgba(${r() > .5 ? '255,255,255' : '150,100,60'},${r() * 0.2})`; ctx.beginPath(); ctx.arc(r() * S, r() * S, 1 + r() * 2, 0, TAU); ctx.fill(); }
  },
};
const artCache = {};
function microfoam(ctx, S, k) {
  const r = rnd(k.length * 31);
  for (let i = 0; i < 9000; i++) { ctx.fillStyle = r() > .5 ? 'rgba(255,250,240,.10)' : 'rgba(70,35,15,.07)'; ctx.beginPath(); ctx.arc(r() * S, r() * S, (0.5 + r() * 1.6) * S / 1024, 0, TAU); ctx.fill(); }
}
const artTex = k => artCache[k] || (artCache[k] = canvasTex(1024, 1024, (c, S) => { ART[k](c, S); microfoam(c, S, k); }));
// liquid seen through glass: soft layers with streaks where coffee sinks into milk
function marbleTex(stops, { seed = 1, streaks = 40, col = 'rgba(90,45,18,.5)', from = 0.3, to = 0.75 } = {}) {
  return canvasTex(512, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, h, 0, 0); stops.forEach(([o, cc]) => g.addColorStop(o, cc)); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const r = rnd(seed);
    c.lineCap = 'round'; c.strokeStyle = col;
    for (let i = 0; i < streaks; i++) { const x0 = r() * w, y0 = h * (1 - to) + r() * h * (to - from) * 0.3, len = h * (0.06 + r() * 0.28), sw = 5 + r() * 12, drift = (r() - 0.5) * 16;
      for (let k = 5; k >= 1; k--) { c.globalAlpha = 0.11; c.lineWidth = sw * k / 2.5; c.beginPath(); c.moveTo(x0, y0); c.bezierCurveTo(x0 + drift, y0 + len * 0.3, x0 - drift, y0 + len * 0.7, x0 + drift * 0.5, y0 + len * (0.55 + k * 0.09)); c.stroke(); } }
    c.globalAlpha = 1;
  });
}
const gradTex = stops => canvasTex(4, 256, (c, w, h) => { const g = c.createLinearGradient(0, h, 0, 0); stops.forEach(([o, col]) => g.addColorStop(o, col)); c.fillStyle = g; c.fillRect(0, 0, w, h); });
const blobTex = canvasTex(128, 128, (c, S) => { const g = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, S, S); });
const shadowTex = canvasTex(128, 128, (c, S) => { const g = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(.55, 'rgba(0,0,0,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, S, S); });

/* ---------- materials ---------- */
const glassMat = (o = 0.12) => new THREE.MeshPhysicalMaterial({ color: 0xfffaf2, roughness: 0.03, metalness: 0, transparent: true, opacity: o, envMapIntensity: 2.2, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.03, specularIntensity: 1 });
const steel = () => new THREE.MeshStandardMaterial({ color: 0xe6e1d9, metalness: 1, roughness: 0.17, envMapIntensity: 1.4, side: THREE.DoubleSide });

/* ---------- profile helpers ---------- */
// Resample a polyline so the points are evenly spaced: lathe UVs then follow real length, so speckles are not stretched.
function resample(src, n) {
  const P = src.map(p => new THREE.Vector2(p[0], p[1])), L = [0];
  for (let i = 1; i < P.length; i++) L.push(L[i - 1] + P[i].distanceTo(P[i - 1]));
  const total = L[L.length - 1], out = [];
  for (let k = 0, j = 1; k <= n; k++) {
    const d = (k / n) * total; while (j < P.length - 1 && L[j] < d) j++;
    const t = (d - L[j - 1]) / (L[j] - L[j - 1] || 1); out.push(P[j - 1].clone().lerp(P[j], clamp(t, 0, 1)));
  }
  return { pts: out, len: total };
}
function shape({ rb, rt, belly = 0, pow = 0.8 }) { return t => rb + (rt - rb) * Math.pow(t, pow) + belly * Math.sin(Math.PI * t); }

// Speckled stoneware glaze, drawn to scale so 1 px is square on the model.
// v runs along the profile (0 = bottom centre), u around the cup (0.5 = front).
function glazeTex(color, circ, len, { clayTo = 0, clay = '#c49a72', logo = false, dark = false, speck = 1, seed = 9 } = {}) {
  const w = 1024, h = clamp(Math.round(w * len / circ), 96, 1024);
  return canvasTex(w, h, (c) => {
    c.fillStyle = color; c.fillRect(0, 0, w, h);
    const r = rnd(seed), sx = 1;
    // soft cloudy variation in the glaze
    for (let i = 0; i < 40; i++) { const g = c.createRadialGradient(r() * w, r() * h, 0, r() * w, r() * h, 30 + r() * 90); g.addColorStop(0, dark ? 'rgba(255,240,220,.035)' : 'rgba(255,255,255,.06)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    const n = Math.round(w * h / 160 * speck);
    for (let i = 0; i < n; i++) {
      const big = r() > 0.94, s = big ? 1.4 + r() * 1.6 : 0.5 + r() * 0.9;
      c.fillStyle = dark ? `rgba(255,236,210,${0.08 + r() * 0.16})` : `rgba(${r() > .3 ? '70,40,22' : '120,80,50'},${0.12 + r() * (big ? 0.5 : 0.3)})`;
      c.beginPath(); c.ellipse(r() * w, r() * h, s * sx, s, 0, 0, TAU); c.fill();
    }
    if (clayTo > 0) { // bare clay foot with a wavy dipped-glaze edge
      const edge = x => h * (1 - clayTo) + Math.sin(x * 0.018) * 3 + Math.sin(x * 0.067 + 1) * 1.8;
      c.fillStyle = clay; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 4) c.lineTo(x, edge(x)); c.lineTo(w, h); c.closePath(); c.fill();
      for (let i = 0; i < 2500; i++) { const x = r() * w, y = edge(x) + 2 + r() * h * clayTo; c.fillStyle = `rgba(${r() > .5 ? '255,235,210' : '100,60,35'},${r() * 0.3})`; c.fillRect(x, y, 1.4, 1.4); }
      c.strokeStyle = 'rgba(30,15,5,.28)'; c.lineWidth = 2.2; c.beginPath(); for (let x = 0; x <= w; x += 4) { const y = edge(x) - 1; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    }
    if (logo) { // small stamped wordmark on the front
      const px = w / circ, fs = Math.round(0.05 * px), y = h * 0.42;
      c.font = `800 ${fs}px "Unbounded", "Arial Black", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      if ('letterSpacing' in c) c.letterSpacing = `${Math.round(fs * 0.08)}px`;
      c.fillStyle = dark ? 'rgba(0,0,0,.35)' : 'rgba(255,255,255,.28)'; c.fillText('ZRNO', w / 2, y + 1.5);
      c.fillStyle = dark ? 'rgba(243,230,210,.55)' : 'rgba(60,25,10,.42)'; c.fillText('ZRNO', w / 2, y);
    }
  });
}
const glaze = (map, rough = 0.28) => new THREE.MeshPhysicalMaterial({ map, roughness: rough, clearcoat: 0.85, clearcoatRoughness: 0.1, envMapIntensity: 1 });

/* ---------- cup: outer wall with foot, rolled rim, glazed inside ---------- */
function frostMat(to) { // condensation haze on a cold glass, strongest below the liquid line
  const a = canvasTex(256, 512, (c, w, h) => { const g = c.createLinearGradient(0, h, 0, 0); g.addColorStop(0, '#555'); g.addColorStop(to * 0.9, '#4a4a4a'); g.addColorStop(to, '#1c1c1c'); g.addColorStop(1, '#151515'); c.fillStyle = g; c.fillRect(0, 0, w, h); const r = rnd(13); for (let i = 0; i < 3500; i++) { const y = h * (1 - r() * to); c.fillStyle = `rgba(255,255,255,${r() * 0.5})`; c.beginPath(); c.arc(r() * w, y, 0.5 + r() * 1.5, 0, TAU); c.fill(); } });
  a.colorSpace = THREE.NoColorSpace; const m = glassMat(0.55); m.alphaMap = a; m.roughness = 0.25; return m;
}
function vessel({ h, r, th, outer, inner = '#f3e8d9', foot = 0.016, logo = false, dark = false, clay = '#c49a72', glass = false, frost = 0 }) {
  const n = 40, base = Math.max(th * 1.7, foot + 0.02), r0 = r(0);
  const out = [[0.001, 0.012], [r0 * 0.74, 0.012], [r0 * 0.78, 0], [r0 * 0.9, 0], [r0 * 0.96, 0.004]];
  for (let i = 0; i <= n; i++) { const t = i / n; out.push([r(t), foot + t * (h - foot)]); }
  const g = new THREE.Group(), O = resample(out, 90), circ = TAU * (r0 + r(1)) / 2;
  const clayTo = glass ? 0 : (() => { let d = 0; for (let i = 1; i < O.pts.length; i++) { d += O.pts[i].distanceTo(O.pts[i - 1]); if (O.pts[i].y > foot + 0.035) return d / O.len; } return 0; })();
  const outerMat = glass ? (frost ? frostMat(frost) : glassMat()) : glaze(glazeTex(outer, circ, O.len, { clayTo, logo, dark, clay }));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(O.pts, 128, Math.PI), outerMat));
  // inside, from the rim down to the bottom centre
  const inn = [];
  for (let i = n; i >= 0; i--) { const t = i / n; inn.push([r(t) - th, base + t * (h - base)]); }
  inn.push([0.001, base]);
  const I = resample(inn, 70);
  const innerMat = glass ? glassMat(0.06) : glaze(glazeTex(inner, circ, I.len, { speck: 0.5, seed: 3 }), 0.22);
  g.add(new THREE.Mesh(new THREE.LatheGeometry(I.pts, 128, Math.PI), innerMat));
  // rolled rim: the glaze breaks lighter on the edge
  const rimCol = new THREE.Color(glass ? 0xffffff : outer).lerp(new THREE.Color(inner), 0.45);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r(1) - th / 2, th / 2, 14, 128), glass ? glassMat(0.3) : new THREE.MeshPhysicalMaterial({ color: rimCol, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 }));
  rim.rotation.x = Math.PI / 2; rim.position.y = h; g.add(rim);
  if (glass) { // thick glass base
    const b = new THREE.Mesh(new THREE.CylinderGeometry(r0 - 0.012, r0 - 0.006, base - 0.004, 64), glassMat(0.22)); b.position.y = base / 2; g.add(b);
  }
  g.userData.inner = t => ({ y: base + t * (h - base), r: r(t) - th });
  g.userData.mat = outerMat;
  return g;
}
// handle: a tube along a curve, flattened, ends sunk into the wall
function handle(v, r, h, mat, { a1 = 0.78, a2 = 0.3, out = 0.2, tube = 0.034, flat = 0.72 } = {}) {
  const top = h * a1, bot = h * a2, mid = (top + bot) / 2, ry = (top - bot) / 2, base = (r(a1) + r(a2)) / 2;
  const cx = base + out * 0.42, rx = out * 0.62, pts = [new THREE.Vector3(r(a1) - 0.03, top, 0)];
  for (let i = 0; i <= 16; i++) { const th = Math.PI * 0.62 - (i / 16) * Math.PI * 1.24; pts.push(new THREE.Vector3(cx + Math.cos(th) * rx, mid + Math.sin(th) * ry * 1.04, 0)); }
  pts.push(new THREE.Vector3(r(a2) - 0.03, bot, 0));
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 96, tube, 18, false); geo.scale(1, 1, flat);
  const m = new THREE.Mesh(geo, mat); v.add(m); return m;
}
function saucer(color, R = 0.78, { dark = false } = {}) {
  const prof = [[0.001, 0.008], [R * 0.4, 0.008], [R * 0.42, 0], [R * 0.5, 0], [R * 0.53, 0.012], [R * 0.86, 0.05], [R * 0.98, 0.082], [R * 1.005, 0.094], [R * 0.985, 0.104], [R * 0.93, 0.1], [R * 0.72, 0.058], [R * 0.6, 0.04], [R * 0.565, 0.046], [R * 0.54, 0.04], [R * 0.5, 0.032], [0.001, 0.032]];
  const S = resample(prof, 120);
  const m = new THREE.Mesh(new THREE.LatheGeometry(S.pts, 128, Math.PI), glaze(glazeTex(color, TAU * R * 0.7, S.len, { dark, seed: 21, speck: 0.8 }), 0.24));
  m.userData.well = 0.032; return m;
}
// latte art / crema surface: slightly domed, with a thin ring where it meets the cup
const foamBump = canvasTex(512, 512, (c, S) => { c.fillStyle = '#808080'; c.fillRect(0, 0, S, S); const r = rnd(17); for (let i = 0; i < 9000; i++) { c.fillStyle = r() > .5 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.3)'; c.beginPath(); c.arc(r() * S, r() * S, 0.6 + r() * 1.6, 0, TAU); c.fill(); } });
function surface(v, fill, tex, { dome = 0.014, ring = '#ead9c1', tube = 0.011 } = {}) {
  const { y, r } = v.userData.inner(fill), g = new THREE.Group();
  const geo = new THREE.RingGeometry(0.0005, r - 0.002, 112, 16), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getY(i)) / r; p.setZ(i, dome * (1 - d * d)); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map: tex, bumpMap: foamBump, bumpScale: 0.35, roughness: 0.5, envMapIntensity: 0.55 }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI; g.add(m);
  if (ring) { const t = new THREE.Mesh(new THREE.TorusGeometry(r - tube * 0.7, tube, 10, 112), new THREE.MeshStandardMaterial({ color: ring, roughness: 0.6 })); t.rotation.x = Math.PI / 2; g.add(t); }
  g.position.y = y; return g;
}
function liquidBody(v, fill, tex, top, opts) {
  const pts = [], n = 24;
  for (let i = 0; i <= n; i++) { const t = (i / n) * fill; const p = v.userData.inner(t); pts.push(new THREE.Vector2(p.r - 0.004, p.y)); }
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 96), new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.25, clearcoat: 0.4, side: THREE.DoubleSide })));
  g.add(surface(v, fill, top, opts));
  return g;
}
function contact(R, y, o = 0.85) { const m = shadow(R * 0.95); m.material.opacity = o; m.position.y = y + 0.002; return m; }
function shadow(R) { const m = new THREE.Mesh(new THREE.PlaneGeometry(R * 3, R * 3), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = -0.002; m.renderOrder = -1; return m; }

/* ---------- small props ---------- */
function spoon(len = 0.36, bowlW = 0.055) {
  const g = new THREE.Group(), mat = steel();
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 16, 0, TAU, Math.PI / 2, Math.PI / 2), mat);
  bowl.scale.set(bowlW, bowlW * 0.24, bowlW * 1.45); bowl.position.y = bowlW * 0.24; g.add(bowl);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(1, 0.028, 8, 48), mat); lip.scale.set(bowlW, bowlW * 1.45, 1); lip.rotation.x = Math.PI / 2; lip.position.y = bowlW * 0.24; g.add(lip);
  const s = new THREE.Shape(), w0 = bowlW * 0.2, w1 = bowlW * 0.14, w2 = bowlW * 0.36;
  s.moveTo(-w0, 0); s.lineTo(-w1, len * 0.45); s.quadraticCurveTo(-w2 * 1.1, len * 0.85, -w2 * 0.8, len * 0.96); s.quadraticCurveTo(0, len * 1.03, w2 * 0.8, len * 0.96); s.quadraticCurveTo(w2 * 1.1, len * 0.85, w1, len * 0.45); s.lineTo(w0, 0); s.closePath();
  const hg = new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 3, curveSegments: 16 });
  hg.rotateX(-Math.PI / 2); // handle runs along -z, flat
  const hm = new THREE.Mesh(hg, mat); hm.position.set(0, bowlW * 0.24, -bowlW * 1.38); hm.rotation.x = 0.12; g.add(hm);
  return g;
}
function sugarCube(seed = 1) {
  const tex = canvasTex(128, 128, (c, S) => { c.fillStyle = '#f6f1ea'; c.fillRect(0, 0, S, S); const r = rnd(seed); for (let i = 0; i < 700; i++) { c.fillStyle = r() > .5 ? 'rgba(255,255,255,.9)' : 'rgba(170,150,130,.35)'; c.fillRect(r() * S, r() * S, 2, 2); } });
  const m = new THREE.Mesh(new RoundedBoxGeometry(0.075, 0.07, 0.075, 2, 0.008), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95, bumpMap: tex, bumpScale: 0.5 }));
  return m;
}
function biscuit() {
  const tex = canvasTex(256, 256, (c, S) => {
    c.fillStyle = '#9c5d28'; c.fillRect(0, 0, S, S); const r = rnd(4);
    for (let i = 0; i < 1200; i++) { c.fillStyle = `rgba(${r() > .5 ? '90,45,15' : '235,175,110'},${r() * 0.35})`; c.fillRect(r() * S, r() * S, 2, 2); }
    c.strokeStyle = 'rgba(80,40,12,.5)'; c.lineWidth = 3; c.strokeRect(18, 18, S - 36, S - 36);
    c.font = '700 40px Georgia, serif'; c.fillStyle = 'rgba(80,40,12,.45)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ZRNO', S / 2, S / 2);
  });
  const m = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.024, 0.15, 2, 0.008), new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 1.2, roughness: 0.85 }));
  return m;
}
function coaster(R = 0.6) {
  const top = canvasTex(512, 512, (c, S) => {
    c.fillStyle = '#7b4a2a'; c.fillRect(0, 0, S, S); const r = rnd(8);
    for (let i = 0; i < 160; i++) { const y = r() * S, a = 0.12 + r() * 0.25; c.strokeStyle = `rgba(${r() > .5 ? '45,22,10' : '160,105,65'},${a})`; c.lineWidth = 0.8 + r() * 2.5; c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= S; x += 16) c.lineTo(x, y + Math.sin(x * 0.012 + i) * 6 + Math.sin(x * 0.05 + i * 2) * 1.5); c.stroke(); }
  });
  const side = new THREE.MeshStandardMaterial({ color: 0x5e3720, roughness: 0.7 });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.99, 0.04, 96), [side, new THREE.MeshStandardMaterial({ map: top, roughness: 0.62 }), side]);
  m.position.y = 0.02; m.userData.top = 0.04; return m;
}
function stripedStraw(len = 1.25, rad = 0.022) {
  const tex = canvasTex(128, 512, (c, w, h) => { c.fillStyle = '#f6efe4'; c.fillRect(0, 0, w, h); c.fillStyle = '#c4673d'; for (let y = -w; y < h + w; y += 44) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y + 40); c.lineTo(w, y + 60); c.lineTo(0, y + 20); c.closePath(); c.fill(); } });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 2.5);
  return new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, len, 24, 1, true), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, side: THREE.DoubleSide }));
}
function droplets(v, r, h, from, to, count, seed) {
  const geo = new THREE.SphereGeometry(1, 10, 8), mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.02, transparent: true, opacity: 0.4, clearcoat: 1, envMapIntensity: 2.5 });
  const im = new THREE.InstancedMesh(geo, mat, count), R = rnd(seed), M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const t = from + R() * (to - from), a = R() * TAU, rr = r(t) + 0.004, big = R() > 0.9, sz = big ? 0.008 + R() * 0.005 : 0.003 + R() * 0.0035;
    p.set(Math.sin(a) * rr, 0.06 + t * (h - 0.06), Math.cos(a) * rr);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a); s.set(sz, sz * (big ? 1.35 : 1), sz * 0.45);
    M.compose(p, q, s); im.setMatrixAt(i, M);
  }
  return im;
}
function marshmallow(col) {
  const pts = [[0.001, 0], [0.045, 0], [0.058, 0.008], [0.062, 0.025], [0.062, 0.055], [0.056, 0.072], [0.04, 0.08], [0.001, 0.08]].map(p => new THREE.Vector2(p[0], p[1]));
  return new THREE.Mesh(new THREE.LatheGeometry(pts, 32), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.8, sheen: 1, sheenColor: 0xffffff, sheenRoughness: 0.6 }));
}
function chocoPiece() {
  const tex = canvasTex(128, 128, (c, S) => { c.fillStyle = '#3a1d0e'; c.fillRect(0, 0, S, S); c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 4; c.beginPath(); c.moveTo(S / 2, 0); c.lineTo(S / 2, S); c.moveTo(0, S / 2); c.lineTo(S, S / 2); c.stroke(); c.strokeStyle = 'rgba(255,220,180,.12)'; c.lineWidth = 2; c.strokeRect(6, 6, S - 12, S - 12); });
  return new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.03, 0.17, 2, 0.008), new THREE.MeshPhysicalMaterial({ map: tex, bumpMap: tex, bumpScale: 1, roughness: 0.35, clearcoat: 0.3 }));
}

/* ---------- drinks ---------- */
const BUILD = {
  espresso() {
    const g = new THREE.Group(), r = shape({ rb: 0.19, rt: 0.29, belly: 0.035 });
    const sc = saucer('#efe5d7', 0.58), v = vessel({ h: 0.42, r, th: 0.03, outer: '#efe5d7', logo: true, clay: '#cfae8b' });
    v.position.y = sc.userData.well; v.add(surface(v, 0.78, artTex('crema'), { dome: 0.006, ring: '#7a4320', tube: 0.008 }));
    handle(v, r, 0.42, glaze(glazeTex('#efe5d7', 1, 0.3, { speck: .5 })), { a1: 0.74, a2: 0.34, out: 0.13, tube: 0.03, flat: 0.62 });
    const sp = spoon(0.26, 0.04); sp.position.set(-0.12, 0.066, 0.43); sp.rotation.set(0, -Math.PI / 2 - 0.3, 0);
    const c1 = sugarCube(2); c1.position.set(0.33, 0.094, 0.24); c1.rotation.y = 0.4;
    g.add(sc, v, sp, c1, contact(0.22, sc.userData.well), shadow(0.58)); g.userData.top = v.position.y + v.userData.inner(0.78).y; return g;
  },
  cappuccino() {
    const g = new THREE.Group(), r = shape({ rb: 0.29, rt: 0.56, belly: 0.03, pow: 0.7 }), col = '#c4673d';
    const sc = saucer('#efe3d3', 0.88), v = vessel({ h: 0.62, r, th: 0.032, outer: col, logo: true, clay: '#d3a984' });
    v.position.y = sc.userData.well; v.add(surface(v, 0.9, artTex('heart')));
    handle(v, r, 0.62, glaze(glazeTex(col, 1, 0.4, { seed: 5 })), { a1: 0.8, a2: 0.36, out: 0.17, tube: 0.046, flat: 0.6 });
    const sp = spoon(0.4, 0.058); sp.position.set(-0.17, 0.058, 0.62); sp.rotation.set(0, -Math.PI / 2 - 0.3, 0);
    g.add(sc, v, sp, contact(0.32, sc.userData.well), shadow(0.88)); g.userData.top = v.position.y + v.userData.inner(0.9).y; return g;
  },
  flatwhite() {
    const g = new THREE.Group(), r = shape({ rb: 0.26, rt: 0.45, belly: 0.05, pow: 0.9 }), col = '#2b221c';
    const sc = saucer('#1f1813', 0.76, { dark: true }), v = vessel({ h: 0.5, r, th: 0.03, outer: col, inner: '#f1e6d6', logo: true, dark: true, clay: '#8a6a52' });
    v.position.y = sc.userData.well; v.add(surface(v, 0.9, artTex('tulip')));
    handle(v, r, 0.5, glaze(glazeTex(col, 1, 0.4, { dark: true })), { a1: 0.78, a2: 0.36, out: 0.15, tube: 0.04, flat: 0.6 });
    const b = biscuit(); b.position.set(-0.28, 0.086, 0.5); b.rotation.set(-0.12, 0.35, 0);
    g.add(sc, v, b, contact(0.29, sc.userData.well), shadow(0.76)); g.userData.top = v.position.y + v.userData.inner(0.9).y; return g;
  },
  latte() {
    const g = new THREE.Group(), r = shape({ rb: 0.3, rt: 0.36, pow: 1 });
    const sc = saucer('#efe3d3', 0.62), v = vessel({ h: 1.05, r, th: 0.022, glass: true, foot: 0.06 }); v.position.y = sc.userData.well;
    v.add(liquidBody(v, 0.88, marbleTex([[0, '#3b1f10'], [0.16, '#5e3218'], [0.3, '#a8784c'], [0.46, '#dcc3a3'], [0.84, '#ecdcc6'], [1, '#f7eee2']], { seed: 3, streaks: 0 }), artTex('rosetta'), { dome: 0.02, ring: '#f4ead9', tube: 0.014 }));
    handle(v, r, 1.05, glassMat(0.2), { a1: 0.76, a2: 0.3, out: 0.17, tube: 0.03 });
    g.add(sc, v, contact(0.32, sc.userData.well, 0.6), shadow(0.62)); g.userData.top = v.position.y + v.userData.inner(0.88).y; return g;
  },
  iced() {
    const g = new THREE.Group(), r = shape({ rb: 0.3, rt: 0.42, pow: 1 });
    const co = coaster(0.56), v = vessel({ h: 1.0, r, th: 0.022, glass: true, foot: 0.07, frost: 0.8 }); v.position.y = co.userData.top;
    v.add(liquidBody(v, 0.82, marbleTex([[0, '#f1e6d6'], [0.38, '#e6d2b5'], [0.56, '#a5703f'], [0.8, '#5a2f14'], [1, '#7a4421']], { seed: 7, streaks: 34, col: 'rgba(95,48,18,.55)', from: 0.2, to: 0.62 }), artTex('swirl'), { dome: 0.004, ring: '#c9a37b', tube: 0.008 }));
    const ice = new THREE.MeshPhysicalMaterial({ color: 0xf2f8fa, roughness: 0.12, transparent: true, opacity: 0.5, clearcoat: 1, envMapIntensity: 1.8, bumpMap: foamBump, bumpScale: 0.4 });
    const R = rnd(11), y = v.userData.inner(0.82).y;
    const ice0 = [[0.13, -0.16], [-0.12, -0.13], [0.02, -0.09], [0.15, -0.02], [-0.15, 0.0], [0.0, 0.03], [0.1, 0.08], [-0.08, 0.1], [0.02, 0.15]];
    ice0.forEach(([d, dy], i) => { const s = 0.12 + R() * 0.05; const c = new THREE.Mesh(new RoundedBoxGeometry(s, s * (0.8 + R() * 0.35), s * (0.9 + R() * 0.2), 3, 0.028), ice); const a = i * 2.39 + R() * 0.5, rr = Math.abs(d) + 0.04; c.position.set(Math.cos(a) * rr, y + dy, Math.sin(a) * rr); c.rotation.set(R() * 3, R() * 3, R() * 3); v.add(c); });
    const st = stripedStraw(1.2); st.position.set(0.1, 0.78, -0.06); st.rotation.z = -0.22; v.add(st);
    v.add(droplets(v, r, 1.0, 0.06, 0.8, 150, 31));
    g.add(co, v, contact(0.33, co.userData.top, 0.6), shadow(0.56)); g.userData.top = v.position.y + y; return g;
  },
  cocoa() {
    const g = new THREE.Group(), r = shape({ rb: 0.31, rt: 0.42, belly: 0.06, pow: 1 }), col = '#e6d6bf';
    const co = coaster(0.62), v = vessel({ h: 0.66, r, th: 0.034, outer: col, inner: '#f3ebe0', logo: true, clay: '#b98b62' }); v.position.y = co.userData.top;
    const y = v.userData.inner(0.88).y; v.add(surface(v, 0.88, artTex('cocoa'), { dome: 0.008, ring: '#4a2614', tube: 0.01 }));
    const R = rnd(5);
    for (let i = 0; i < 7; i++) { const m = marshmallow(i % 3 ? 0xfaf3ea : 0xf6d9d6); const a = R() * TAU, d = Math.sqrt(R()) * 0.24; m.position.set(Math.cos(a) * d, y - 0.02, Math.sin(a) * d); m.rotation.set((R() - .5) * 1.4, R() * 3, (R() - .5) * 1.4); v.add(m); }
    handle(v, r, 0.66, glaze(glazeTex(col, 1, 0.4, { seed: 7 })), { a1: 0.78, a2: 0.3, out: 0.2, tube: 0.052, flat: 0.62 });
    const ch = chocoPiece(); ch.position.set(-0.05, co.userData.top + 0.016, 0.5); ch.rotation.y = 0.5;
    g.add(co, v, ch, contact(0.34, co.userData.top), shadow(0.62)); g.userData.top = v.position.y + y; return g;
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
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const key = new THREE.DirectionalLight(0xffd7b0, 2.4); key.position.set(-2.5, 3.5, 3); scene.add(key);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.015; key.shadow.radius = 4;
  Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 0.5, far: 12 });
  const rim = new THREE.DirectionalLight(0xffa66a, 1.6); rim.position.set(3, 1.5, -2.5); scene.add(rim);
  scene.add(new THREE.AmbientLight(0xffe8d2, 0.35));
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 50);
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(canvas); resize();
  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { rootMargin: '100px' }).observe(canvas);
  const shade = o => o.traverse(m => { if (!m.isMesh || m.isSprite) return; const tr = [].concat(m.material).some(x => x.transparent); m.castShadow = !tr; m.receiveShadow = !tr; });
  return { renderer, scene, camera, shade, get visible() { return visible; } };
}

/* ================= HERO: one cappuccino, pinned while it tilts ================= */
function hero() {
  const canvas = document.getElementById('hero-gl'), pin = document.getElementById('salka');
  const S = makeStage(canvas, { fov: 28 }); if (!S) return;
  const { renderer, scene, camera } = S;
  const cup = BUILD.cappuccino(); const holder = new THREE.Group(); holder.add(cup); scene.add(holder); S.shade(cup);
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
      const m = BUILD[it.dataset.drink](); S.shade(m); const a = i / N * TAU;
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
      m.rotation.y = on ? face + spun * TAU + (RM ? 0 : Math.sin(t * 0.6) * 0.25) - 0.35 : face - 0.35 + t * 0.15;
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
    en: { day: h => `It’s daytime for you (${h}), and the sun is setting here.`, night: h => `It’s evening for you (${h}), so we’ve lit the candles.`, on: 'Show evening', off: 'Show sunset' },
  };
  const autoNight = isNightNow(); let night = autoNight;
  const lang = () => document.body.classList.contains('ua') ? 'ua' : document.body.classList.contains('en') ? 'en' : 'sk';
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
  document.documentElement.style.overflow = 'hidden';
  const wave = document.getElementById('lwave'), pct = document.getElementById('pct'), img = document.getElementById('terrace-img');
  let real = 0, shown = 0, last = performance.now(); const start = last, MIN = 2.6;
  const ready = Promise.all([img.decode ? img.decode().catch(() => {}) : null, document.fonts ? document.fonts.ready : null]);
  ready.then(() => real = 1); setTimeout(() => real = 1, 8000);
  (function tick() {
    const now = performance.now(), el = (now - start) / 1000, dt = Math.min((now - last) / 1000, 0.5); last = now;
    const goal = Math.min(real ? 100 : 90, Math.max(0, el - 0.5) / (MIN - 0.5) * 100);
    shown += (goal - shown) * (1 - Math.exp(-dt * 7)); if (goal === 100 && shown > 99) shown = 100;
    pct.textContent = Math.round(shown);
    wave.setAttribute('transform', `translate(0 ${(162 - shown / 100 * 104).toFixed(1)})`);
    if (shown > 96) L.classList.add('full');
    if (shown > 99.5 && real) {
      pct.textContent = 100;
      setTimeout(() => { L.classList.add('out'); document.documentElement.style.overflow = ''; setTimeout(done, 300); setTimeout(() => L.remove(), 1300); }, 650);
      return;
    }
    requestAnimationFrame(tick);
  })();
}

// the 3D scenes sit below the fold: build them while the loader is showing, one at a time
loader();
terrace();
setTimeout(hero, 600);
setTimeout(picker, 1400);
