/* Мед: WebGL без бібліотек. Екран залитий медом, він стікає вниз, згори лишаються тягучі краплі.
   Краплі заломлюють фото під собою й тягнуться за мишкою або пальцем. */
{
const root = document.documentElement, cv = document.getElementById("honey"), img = document.getElementById("heroImg"), hero = cv.parentElement;
const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
const N = 11;
const FS = `precision highp float;
uniform vec2 R;uniform float K,T,E,S;uniform vec4 D[${N}];uniform vec3 P;uniform sampler2D I;uniform vec4 B;uniform vec2 C;uniform vec2 O;
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float rad;
float field(vec2 p){
  float best=1e4,br=24.;
  float d=p.y-(S+7.*sin(p.x*.0083+1.)+4.*sin(p.x*.021+2.));
  for(int i=0;i<${N};i++){vec4 q=D[i];if(abs(p.x-q.x)>q.z*4.+30.)continue;
    float u=clamp(p.y/max(q.y,1.),0.,1.);
    float neck=mix(1.5,.5,smoothstep(0.,.62,u)),r=q.z*mix(neck,1.,smoothstep(.62,1.,u));
    r*=mix(1.,.55,clamp((q.y-330.)/500.,0.,1.));
    float dd=length(vec2(p.x-q.x,p.y-clamp(p.y,0.,q.y)))-r;if(dd<best){best=dd;br=r;}
    d=smin(d,dd,34.);}
  if(P.z>.5){float dd=length((p-P.xy)*vec2(1.,.86))-P.z;if(dd<best){best=dd;br=P.z;}d=smin(d,dd,16.);}
  float body=E-p.y+20.*sin(p.x*.011+T*.7)+12.*sin(p.x*.027-T);
  rad=mix(24.,min(br,24.),smoothstep(S-6.,S+46.,p.y)*smoothstep(-10.,40.,body));
  return smin(d,body,70.);}
float hgt(vec2 p,float d){float R0=rad,c=clamp(-d/R0,0.,1.);float h=R0*sqrt(max(1.-(1.-c)*(1.-c),0.));
  return h+smoothstep(0.,40.,-d)*13.*noise(vec2(p.x*.011,p.y*.006-T*.16));}
vec3 photo(vec2 p){vec2 q=(p-B.xy)/B.zw;vec3 g=vec3(.141,.09,.047);
  if(q.x<0.||q.y<0.||q.y>1.)return g;vec2 uv=O+q*C;return mix(g,texture2D(I,uv).rgb,smoothstep(0.,.36,q.x+step(R.x,760.)));}
void main(){
  vec2 p=vec2(gl_FragCoord.x,R.y*K-gl_FragCoord.y)/K;
  float d=field(p);
  if(d>26.){gl_FragColor=vec4(0);return;}
  float sh=.34*smoothstep(24.,-6.,d);
  if(d>1.2){gl_FragColor=vec4(0.,0.,0.,sh);return;}
  float h=hgt(p,d);vec2 e=vec2(1.5,0);
  float dx=field(p+e.xy),hx=hgt(p+e.xy,dx)-h;float dy=field(p+e.yx),hy=hgt(p+e.yx,dy)-h;
  vec3 n=normalize(vec3(-hx/1.5,-hy/1.5,1.));
  float th=h/24.;
  vec3 tr=exp(-th*vec3(.07,.62,2.7));
  vec3 bg=photo(p+n.xy*-26.);
  vec3 body=mix(vec3(1.,.70,.17),vec3(.90,.55,.055),smoothstep(.2,1.5,th));
  vec3 c=mix(bg*tr*1.25+vec3(.12,.05,0.),body,mix(smoothstep(.0,1.25,th)*.86,1.,smoothstep(16.,44.,-d)));
  float under=max(dot(n.xy,normalize(vec2(.35,.94))),0.);
  c+=vec3(.95,.62,.14)*pow(under,2.2)*.5;
  c*=1.-.42*pow(1.-n.z,1.6)*(1.-under);
  vec3 r=reflect(vec3(0.,0.,-1.),n);
  float win=smoothstep(.30,.40,-r.y)*smoothstep(.93,.80,-r.y)*smoothstep(.62,.46,abs(r.x+.30));
  float dot2=pow(max(dot(n,normalize(vec3(-.42,-.58,.75))),0.),120.);
  c+=vec3(1.,.95,.84)*(win*.62+dot2*.75);
  c+=vec3(1.,.82,.5)*pow(1.-n.z,3.)*.18;
  float a=smoothstep(1.2,-.6,d);
  gl_FragColor=vec4(min(c,1.)*a,a+sh*(1.-a));
}`;
const VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
let gl, U = {}, W = 0, H = 0, K = 1, drips = [], drop = { x: 0, y: 0, r: 0, v: 0 }, px = -999, pw = 0, E = -400, slab = 76, vis = true, raf = 0, last = 0, clock = 0, phase = "hold", dead = false;

function fail() { dead = true; root.classList.add("nogl"); root.classList.remove("pour", "gone"); cv.remove(); cancelAnimationFrame(raf); }
function init() {
  gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return false;
  const pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(o)); return false; }
    gl.attachShader(pr, o);
  }
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false; gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  for (const n of ["R", "K", "T", "E", "S", "D", "P", "B", "C", "O"]) U[n] = gl.getUniformLocation(pr, n);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([60, 38, 20]));
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return true;
}
function texture() { try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); size(); } catch (e) { console.warn(e); } }
/* де висять краплі: частка ширини, довжина від висоти, товщина */
const wide = [[.035, .15, 13], [.115, .19, 9], [.205, .13, 15], [.315, .17, 10], [.43, .13, 12], [.545, .27, 17], [.61, .16, 9], [.735, .22, 13], [.845, .40, 20], [.905, .21, 10], [.972, .29, 14]];
const slim = [[.05, .24, 9], [.17, .14, 6], [.29, .18, 10], [.42, .13, 6], [.53, .16, 8], [.66, .21, 11], [.76, .14, 6], [.87, .33, 13], [.965, .2, 8], [-1, 0, 1], [-1, 0, 1]];
function size() {
  const r = hero.getBoundingClientRect(), small = r.width <= 760; W = r.width; H = r.height;
  K = Math.min(devicePixelRatio || 1, small ? 1.75 : 1.5, 2000 / W); cv.width = Math.round(W * K); cv.height = Math.round(H * K);
  slab = small ? 58 : 72;
  const src = small ? slim : wide;
  drips = src.map(([x, l, w], i) => { const o = drips[i], rest = l * Math.min(H, 950); return { x: x < 0 ? -500 : x * W, rest, w, len: o ? Math.min(o.len, Math.max(rest * 1.3, phase === "rest" ? 0 : 1e4)) : 0, v: 0, s: i * 1.7 }; });
  gl.viewport(0, 0, cv.width, cv.height);
  const b = img.getBoundingClientRect(), bx = b.left - r.left, by = b.top - r.top, iw = img.naturalWidth || 3, ih = img.naturalHeight || 2;
  const sc = Math.max(b.width / iw, b.height / ih), cx = b.width / (iw * sc), cy = b.height / (ih * sc), pos = small ? [.46, .5] : [.5, .4];
  gl.uniform4f(U.B, bx, by, b.width, b.height); gl.uniform2f(U.C, cx, cy); gl.uniform2f(U.O, (1 - cx) * pos[0], (1 - cy) * pos[1]);
  gl.uniform2f(U.R, W, H); gl.uniform1f(U.K, K); gl.uniform1f(U.S, slab);
}
function step(dt) {
  clock += dt;
  if (phase === "fall") { fallT += dt; const u = Math.min(fallT / 1.75, 1); E = -120 + (H + 420) * u * u * (1.35 - .35 * u); if (u >= 1) phase = "rest"; }
  drips.forEach((d, i) => {
    let goal = d.rest * (1 + .05 * Math.sin(clock * .5 + d.s));
    const near = Math.exp(-Math.pow((d.x - px) / 90, 2)) * pw; goal += near * Math.min(90, d.rest * .55);
    if (phase === "hold") { d.len = 0; return; }
    const pull = E - 10;
    if (phase === "fall" && pull < d.rest * (1.5 + (i * 37 % 10) / 9)) { d.len = Math.max(d.len, pull); d.v = 0; return; }
    d.v += ((goal - d.len) * 9 - d.v * 5.2) * dt; d.len += d.v * dt;
  });
  /* час від часу одна крапля відривається */
  if (phase === "rest") {
    if (!drop.r && clock > (drop.next || (drop.next = clock + 2.5))) { const a = drips.filter(d => d.x > W * .5); const d = a[Math.random() * a.length | 0]; Object.assign(drop, { d, x: d.x, y: d.len, r: .6, v: 0 }); }
    if (drop.r) {
      const full = drop.d.w * .74;
      if (drop.r < full) { drop.r = Math.min(full, drop.r + dt * 9); drop.y = drop.d.len + drop.r * .9; }
      else { drop.v += 900 * dt; drop.y += drop.v * dt; if (drop.y > H + 60) { drop.r = 0; drop.next = clock + 4 + Math.random() * 5; } }
    }
  }
}
let fallT = 0;
function draw() {
  const D = new Float32Array(N * 4); drips.forEach((d, i) => D.set([d.x, Math.max(d.len, 0), d.w, 0], i * 4));
  gl.uniform4fv(U.D, D); gl.uniform1f(U.T, clock); gl.uniform1f(U.E, phase === "rest" ? H + 999 : E); gl.uniform3f(U.P, drop.x, drop.y, drop.r);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function loop(t) {
  raf = 0; if (dead) return;
  const dt = Math.min((t - last) / 1000 || .016, .05); last = t; step(dt); draw();
  if (vis && !document.hidden) raf = requestAnimationFrame(loop);
}
const run = () => { if (!raf && !dead && vis && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } };

if (!still && !window.__noPour) root.classList.add("pour");
if (!init()) fail();
else {
  size();
  cv.addEventListener("webglcontextlost", e => { e.preventDefault(); fail(); });
  const ready = Promise.all([document.fonts.ready, img.decode().catch(() => {})]);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let w0 = W, h0 = H;
  addEventListener("resize", () => { const r = hero.getBoundingClientRect(); if (dead || (r.width === w0 && Math.abs(r.height - h0) < 2)) return; w0 = r.width; h0 = r.height; size(); if (still) { drips.forEach(d => d.len = d.rest); draw(); } });
  if (still || window.__noPour) { phase = "rest"; drips.forEach(d => d.len = d.rest); draw(); ready.then(() => { texture(); drips.forEach(d => d.len = d.rest); draw(); if (!still) run(); }); }
  else {
    run();
    Promise.all([Promise.race([ready, wait(2600)]), wait(1350)]).then(() => {
      if (dead) return; if (img.complete && img.naturalWidth) texture(); else img.addEventListener("load", texture, { once: true });
      root.classList.add("gone"); setTimeout(() => { phase = "fall"; }, 160); setTimeout(() => root.classList.remove("pour"), 1150); setTimeout(() => root.classList.remove("gone"), 2600);
    });
  }
  if (!still) {
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; run(); }).observe(hero);
    document.addEventListener("visibilitychange", run);
    hero.addEventListener("pointermove", e => { const r = hero.getBoundingClientRect(); px = e.clientX - r.left; pw = Math.max(0, 1 - (e.clientY - r.top) / (H * .8)); }, { passive: true });
    hero.addEventListener("pointerleave", () => pw = 0);
  }
}
}
