// Max portfolio — two old Ionic marble columns, built in code with three.js.
// Build: esbuild src/main.js --bundle --minify --format=esm --outfile=../rome3d.min.js
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, MeshStandardMaterial,
  CylinderGeometry, LatheGeometry, BoxGeometry, TorusGeometry, SphereGeometry, TubeGeometry,
  CatmullRomCurve3, Vector2, Vector3, Color, HemisphereLight, DirectionalLight,
  CanvasTexture, RepeatWrapping, MirroredRepeatWrapping, SRGBColorSpace, ACESFilmicToneMapping, MathUtils, TextureLoader
} from 'three';

const doc = document.documentElement;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cv = document.createElement('canvas');
cv.className = 'c3d';
cv.setAttribute('aria-hidden', 'true');

let R;
try { R = new WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' }) } catch (e) { R = null }

main: {
  if (!R || !R.getContext()) break main;
  document.body.appendChild(cv);
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  R.outputColorSpace = SRGBColorSpace;
  R.toneMapping = ACESFilmicToneMapping;
  R.toneMappingExposure = 1.0;

  /* ---------- old marble texture (generated) ---------- */
  function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
  function vnoise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, o) { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); f *= 2; a *= .5 } return s }
  function marble(W, H, seed) {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    const bump = document.createElement('canvas'); bump.width = W; bump.height = H;
    const gb = bump.getContext('2d'), ib = gb.createImageData(W, H), db = ib.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const nx = x / W * 6 + seed, ny = y / H * (H / W) * 6;
      // wrap horizontally so the texture goes round the shaft without a seam
      const t = x / W, n1 = fbm(nx, ny, 4) * (1 - t) + fbm(nx - 6, ny, 4) * t;
      const vein = Math.pow(1 - Math.abs(Math.sin((ny * .9 + nx * .35 + n1 * 5) * 1.6)), 14);
      const stain = Math.max(0, fbm(nx * .35 + 3, ny * .35, 3) - .48) * 2.2;          // old dirt
      const streak = Math.max(0, fbm(nx * 2.5, ny * .12 + 7, 2) - .55) * 1.8;        // rain streaks
      const pit = hash(x * 3.1 + seed, y * 1.7) > .985 ? .35 : 0;                     // small pits
      let L = .93 - vein * .32 - stain * .32 - streak * .18 - pit + (n1 - .5) * .08;
      L = Math.max(.25, Math.min(1, L));
      const i = (y * W + x) * 4;
      d[i] = 255 * L; d[i + 1] = 255 * (L * .975); d[i + 2] = 255 * (L * .93); d[i + 3] = 255;
      const B = 255 * Math.max(0, Math.min(1, .7 + (n1 - .5) * .5 - pit * 1.6 - vein * .15));
      db[i] = db[i + 1] = db[i + 2] = B; db[i + 3] = 255;
    }
    // a few cracks
    g.putImageData(im, 0, 0); gb.putImageData(ib, 0, 0);
    let s = seed * 9301 + 49297; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let k = 0; k < 5; k++) {
      let x = rnd() * W, y = rnd() * H;
      g.beginPath(); gb.beginPath(); g.moveTo(x, y); gb.moveTo(x, y);
      for (let j = 0; j < 9; j++) { x += (rnd() - .5) * W * .05; y += H * (.015 + rnd() * .025); g.lineTo(x, y); gb.lineTo(x, y) }
      g.strokeStyle = 'rgba(70,58,45,.55)'; g.lineWidth = 1.2; g.stroke();
      gb.strokeStyle = 'rgba(0,0,0,.9)'; gb.lineWidth = 1.6; gb.stroke();
    }
    const map = new CanvasTexture(c); map.colorSpace = SRGBColorSpace; map.wrapS = map.wrapT = RepeatWrapping; map.anisotropy = 4;
    const bm = new CanvasTexture(bump); bm.wrapS = bm.wrapT = RepeatWrapping;
    return [map, bm];
  }
  const [mapA, bumpA] = marble(256, 512, 1.3);
  const stone = new MeshStandardMaterial({ map: mapA, bumpMap: bumpA, bumpScale: 2.2, roughness: .78, metalness: 0, color: 0xffffff });
  const shaftMat = stone.clone();
  shaftMat.map = mapA.clone(); shaftMat.bumpMap = bumpA.clone();
  shaftMat.map.needsUpdate = shaftMat.bumpMap.needsUpdate = true;

  /* ---------- one Ionic column (shaft radius 1) ---------- */
  const FL = 20; // flutes
  function shaftGeo() {
    const g = new CylinderGeometry(1, 1, 1, FL * 12, 24, true);
    g.translate(0, .5, 0);
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const a = Math.atan2(z, x), f = ((a / (Math.PI * 2)) * FL % 1 + 1) % 1; // 0..1 inside one flute
      const w = .84; // flute width (rest is fillet)
      const q = f < w ? Math.sqrt(Math.max(0, 1 - Math.pow((f - w / 2) / (w / 2), 2))) : 0;
      const ent = 1 - .1 * Math.pow(y, 1.4);           // entasis: thinner to the top
      const r = (1 - .15 * q) * ent;
      p.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
    }
    g.computeVertexNormals();
    return g;
  }
  function lathe(pts, seg = 64) { return new LatheGeometry(pts.map(v => new Vector2(v[0], v[1])), seg) }
  function n3(x, y, z) { return vnoise(x + z * 1.7, y - z * 2.3) }
  // old stone: push every vertex in or out a little, so edges look chipped and worn
  function worn(g, amp, f = 3.2) {
    const p = g.attributes.position, v = new Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n = n3(v.x * f + 11, v.y * f, v.z * f) * .7 + n3(v.x * f * 4, v.y * f * 4 + 5, v.z * f * 4) * .3;
      const chip = n > .72 ? (n - .72) * 3 : 0;                // deeper bites here and there
      const d = (n - .5) * amp - chip * amp * 2.2;
      const len = Math.hypot(v.x, v.y * .35, v.z) || 1;
      v.x += v.x / len * d; v.z += v.z / len * d; v.y += Math.sign(v.y) * d * .25;
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals(); return g;
  }
  function torus(r, t, y) { const m = new Mesh(worn(new TorusGeometry(r, t, 18, 96), .05), stone); m.rotation.x = Math.PI / 2; m.position.y = y; return m }

  function spiralTube(dir) {
    const pts = [], T = 2.3 * Math.PI * 2;
    for (let i = 0; i <= 80; i++) { const t = i / 80, a = -Math.PI / 2 + dir * t * T, r = .47 * (1 - t * .84); pts.push(new Vector3(Math.cos(a) * r, Math.sin(a) * r, 0)) }
    return new TubeGeometry(new CatmullRomCurve3(pts), 120, .042, 6, false);
  }

  function column() {
    const col = new Group();
    // base (Attic): plinth, torus, scotia, torus
    const base = new Group();
    const plinth = new Mesh(worn(new BoxGeometry(2.75, .42, 2.75, 22, 4, 22), .09), stone); plinth.position.y = -.86; base.add(plinth);
    base.add(torus(1.2, .15, -.5));
    base.add(new Mesh(worn(lathe([[1.16, -.4], [1.02, -.36], [.98, -.3], [1.02, -.24], [1.08, -.21]], 96), .04), stone));
    base.add(torus(1.04, .1, -.11));
    col.add(base);

    const shaft = new Mesh(shaftGeo(), shaftMat); col.add(shaft);

    const cap = new Group();
    cap.add(torus(.92, .075, .02));                                                   // astragal
    cap.add(new Mesh(worn(lathe([[.9, .06], [1.02, .1], [1.14, .2], [1.2, .32], [1.18, .4], [0, .4]], 96), .05), stone)); // echinus
    // egg-and-dart
    const egg = new SphereGeometry(.1, 12, 10);
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, m = new Mesh(egg, stone); m.scale.set(1, 1.25, .6); m.position.set(Math.cos(a) * 1.16, .27, Math.sin(a) * 1.16); m.rotation.y = -a + Math.PI / 2; cap.add(m) }
    // canalis (band between the volutes)
    const band = new Mesh(worn(new BoxGeometry(2.62, .36, 2.1, 20, 4, 16), .07), stone); band.position.y = .56; cap.add(band);
    // volutes: two bolsters with a spiral on each face
    [-1, 1].forEach(s => {
      const pul = new Mesh(worn(new CylinderGeometry(.5, .5, 2.12, 48, 12), .06), stone); pul.rotation.x = Math.PI / 2; pul.position.set(s * 1.31, .34, 0); cap.add(pul);
      const waist = new Mesh(new CylinderGeometry(.41, .41, .5, 40), stone); waist.rotation.x = Math.PI / 2; waist.position.set(s * 1.31, .34, 0); cap.add(waist);
      [-1, 1].forEach(f => {
        const sp = new Mesh(spiralTube(s * f), stone); sp.position.set(s * 1.31, .34, f * 1.07); if (f < 0) sp.rotation.y = Math.PI; cap.add(sp);
        const eye = new Mesh(new SphereGeometry(.08, 12, 10), stone); eye.position.set(s * 1.31, .34, f * 1.07); cap.add(eye);
      });
    });
    const aba = new Mesh(worn(new BoxGeometry(2.7, .16, 2.3, 22, 2, 18), .1), stone); aba.position.y = .82; cap.add(aba);
    const aba2 = new Mesh(new BoxGeometry(2.56, .06, 2.16), stone); aba2.position.y = .72; cap.add(aba2);
    col.add(cap);
    col.userData = { shaft, cap, base };
    return col;
  }

  /* ---------- real stone photos (3 variants to choose from) ---------- */
  const VAR = { a: { r: .55, n: .9 }, b: { r: .82, n: 2 }, c: { r: .93, n: 1.8 } };
  const TBASE = import.meta.url;
  const TL = new TextureLoader(), cache = {};
  let shaftRep = 2;
  function setTex(k) {
    if (!VAR[k]) k = 'b';
    const load = u => new Promise(res => TL.load(new URL(u, TBASE).href, res, undefined, () => res(null)));
    (cache[k] || (cache[k] = Promise.all([load('rome3d/tex/' + k + '-map.webp'), load('rome3d/tex/' + k + '-nrm.webp')]))).then(([m, n]) => {
      if (!m || !n) return;
      m.colorSpace = SRGBColorSpace;
      [m, n].forEach(t => { t.wrapS = t.wrapT = MirroredRepeatWrapping; t.anisotropy = R.capabilities.getMaxAnisotropy ? Math.min(8, R.capabilities.getMaxAnisotropy()) : 4 });
      const ms = m.clone(), ns = n.clone(); ms.repeat.set(2, shaftRep); ns.repeat.copy(ms.repeat); ms.needsUpdate = ns.needsUpdate = true;
      [[stone, m, n], [shaftMat, ms, ns]].forEach(([mat, a, b]) => {
        mat.map = a; mat.normalMap = b; mat.bumpMap = null; mat.normalScale.set(VAR[k].n, VAR[k].n); mat.roughness = VAR[k].r; mat.needsUpdate = true;
      });
      need = true;
    });
  }

  const scene = new Scene();
  const cam = new PerspectiveCamera(28, 1, 1, 200);
  cam.position.set(0, 0, 40);
  const hemi = new HemisphereLight(0xa9bce0, 0xb98256, .38); scene.add(hemi);
  const key = new DirectionalLight(0xffd6a0, 3.6); key.position.set(0, 4, 9); scene.add(key);
  const rim = new DirectionalLight(0xffb36b, 3.2); rim.position.set(0, 1, -12); scene.add(rim);
  const fill = new DirectionalLight(0x8fa6d8, .22); fill.position.set(0, 2, 14); scene.add(fill);

  const L = column(), Rr = column();
  scene.add(L, Rr); scene.traverse(o => { o.frustumCulled = false });

  /* ---------- fit the columns to the screen edges ---------- */
  const FOV = MathUtils.degToRad(cam.fov / 2);
  let k = 1, Hw = 1, W = 1, H = 1, rad = 1;
  function fit() {
    W = innerWidth; H = innerHeight;
    R.setSize(W, H, false); cv.style.width = W + 'px'; cv.style.height = H + 'px';
    cam.aspect = W / H; cam.updateProjectionMatrix();
    Hw = 2 * cam.position.z * Math.tan(FOV); k = Hw / H;
    const pr = document.querySelector('.col'); const cw = (pr && pr.offsetWidth) || Math.min(140, Math.max(64, W * .084));
    rad = (cw * .625 / 2) * k;
    const halfW = Hw / 2 * cam.aspect;
    const capHalf = 1.36 * rad;
    const mob = W <= 760;
    [L, Rr].forEach((c, i) => {
      const s = i ? 1 : -1;
      c.scale.setScalar(rad);
      c.position.x = s * (halfW - rad * (mob ? .7 : 1.02));   // shaft touches the screen edge
      const top = Hw / 2 - .95 * rad, bot = -Hw / 2 + 1.07 * rad;
      const sh = (top - bot) / rad;                                       // shaft length in column units
      c.userData.shaft.scale.y = sh; c.userData.cap.position.y = sh; c.userData.top = top; c.userData.bot = bot;
      c.userData.y0 = bot;
      shaftRep = sh / Math.PI; shaftMat.map.repeat.set(shaftMat.normalMap ? 2 : 1, shaftMat.normalMap ? shaftRep : sh / 6.3); if (shaftMat.normalMap) shaftMat.normalMap.repeat.copy(shaftMat.map.repeat); if (shaftMat.bumpMap) shaftMat.bumpMap.repeat.copy(shaftMat.map.repeat);
    });
    need = true;
  }
  addEventListener('resize', fit);

  /* ---------- light and motion ---------- */
  const sky = { hs: new Color(0xa9bce0), hg: new Color(0xb98256), k: new Color(0xffd6a0), r: new Color(0xffb36b) };
  const red = { hs: new Color(0xe0704f), hg: new Color(0x5e1509), k: new Color(0xffa070), r: new Color(0xff6a3a) };
  let need = true, p = 0, mx = 0, tmx = 0, sc = 0, tsc = 0, rise = RM ? 0 : 1, t0 = 0;
  addEventListener('scroll', () => { tsc = scrollY; need = true }, { passive: true });
  if (matchMedia('(pointer:fine)').matches && !RM) addEventListener('pointermove', e => { tmx = e.clientX / innerWidth - .5; need = true }, { passive: true });
  new MutationObserver(() => need = true).observe(doc, { attributes: true, attributeFilter: ['style'] });

  function frame(t) {
    requestAnimationFrame(frame);
    if (!t0 || doc.classList.contains('gating') || doc.classList.contains('entering')) t0 = t;
    const tp = parseFloat(doc.style.getPropertyValue('--p')) || 0;
    if (rise > 0) { rise = Math.max(0, 1 - (t - t0 - 150) / 1700); need = true }
    if (!need && Math.abs(tp - p) < .001 && Math.abs(tmx - mx) < .001 && Math.abs(tsc - sc) < .5) return;
    need = false;
    p += (tp - p) * .2; mx += (tmx - mx) * .08; sc += (tsc - sc) * (RM ? 1 : .12);
    hemi.color.copy(sky.hs).lerp(red.hs, p); hemi.groundColor.copy(sky.hg).lerp(red.hg, p);
    key.color.copy(sky.k).lerp(red.k, p); rim.color.copy(sky.r).lerp(red.r, p);
    const e = 1 - Math.pow(1 - (1 - rise), 3);
    const turn = RM ? 0 : sc * .0011;
    [L, Rr].forEach((c, i) => {
      const s = i ? 1 : -1;
      c.rotation.y = s * .55 + s * turn + mx * .5;
      c.position.y = c.userData.y0 - (1 - e) * (Hw + 2);
    });
    R.render(scene, cam);
  }
  fit();
  setTex('b');   // Max chose the old marble
  doc.classList.add('c3d-on');
  requestAnimationFrame(frame);
}
