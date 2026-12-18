// Max portfolio — hero: a dark laptop built in code; its screen shows the works.
// Build: esbuild src/main.js --bundle --minify --format=esm --outfile=../hero3d.min.js
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';

const stage=document.getElementById('stage');
const cv=stage.querySelector('canvas');
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const WORKS=[
  {key:'zrno',href:'demo/zrno/',ua:true},
  {key:'ambra',href:'demo/ambra/',ua:true},
  {key:'excel',href:'excel/ukazka.html#po',ua:false}
];
const lang=()=>document.body.classList.contains('ua')?'ua':'sk';

let R;
try{R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){R=null}
main:{
if(!R||!R.getContext()){stage.classList.add('nogl');break main}
R.setPixelRatio(Math.min(2,devicePixelRatio||1));
R.outputColorSpace=THREE.SRGBColorSpace;
R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;

const scene=new THREE.Scene();
const pm=new THREE.PMREMGenerator(R);
scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;
scene.environmentIntensity=.5;

const cam=new THREE.PerspectiveCamera(28,1,.1,60);

/* ---------- materials ---------- */
const alu=new THREE.MeshPhysicalMaterial({color:0x17140f,metalness:.88,roughness:.4,clearcoat:.35,clearcoatRoughness:.35});
const aluLite=new THREE.MeshPhysicalMaterial({color:0x1d1915,metalness:.8,roughness:.28,clearcoat:.6,clearcoatRoughness:.2});
const well=new THREE.MeshStandardMaterial({color:0x0c0b0a,roughness:.7,metalness:.25});
const keyM=new THREE.MeshStandardMaterial({color:0x151311,roughness:.5,metalness:.1});
const glass=new THREE.MeshBasicMaterial({color:0x040404});
const rubber=new THREE.MeshStandardMaterial({color:0x080808,roughness:.9});

/* ---------- laptop ---------- */
const W=3.04,D=2.12,H=.1,LT=.065,LD=2.02;
const laptop=new THREE.Group();scene.add(laptop);
const rig=new THREE.Group();laptop.add(rig);rig.position.z=.15;

const base=new THREE.Mesh(new RoundedBoxGeometry(W,H,D,4,.07),alu);base.position.y=H/2;rig.add(base);
// keyboard well
const kw=new THREE.Mesh(new RoundedBoxGeometry(2.66,.012,1.02,2,.02),well);kw.position.set(0,H-.002,-.3);rig.add(kw);
// keys (instanced)
const kg=new RoundedBoxGeometry(1,.028,1,2,.12);
const keys=[];const KW=2.56/14;
for(let r=0;r<5;r++){for(let c=0;c<14;c++)keys.push([-1.28+KW*(c+.5),-.74+r*.17,KW-.03,.135])}
// bottom row: small keys, space bar, arrows
const bx=[[1,1],[1,1],[1.2,1],[5.6,1],[1.2,1],[1,1],[1,.5],[1,.5],[1,.5]];
let x0=-1.28;const row5=-.74+5*.17-.005;
bx.forEach(([w])=>{const ww=KW*w;keys.push([x0+ww/2,row5,ww-.03,.13]);x0+=ww});
const im=new THREE.InstancedMesh(kg,keyM,keys.length);
const mm=new THREE.Matrix4();
keys.forEach((k,i)=>{mm.compose(new THREE.Vector3(k[0],H+.012,k[1]),new THREE.Quaternion(),new THREE.Vector3(k[2],1,k[3]));im.setMatrixAt(i,mm)});
rig.add(im);
// trackpad
const tp=new THREE.Mesh(new RoundedBoxGeometry(1.2,.006,.72,2,.04),aluLite);tp.position.set(0,H+.0005,.56);rig.add(tp);
// front lip notch + feet
const lip=new THREE.Mesh(new RoundedBoxGeometry(.5,.02,.05,2,.01),well);lip.position.set(0,H-.004,D/2-.012);rig.add(lip);
[[-1.3,-.9],[1.3,-.9],[-1.3,.9],[1.3,.9]].forEach(([x,z])=>{const f=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.02,20),rubber);f.position.set(x,-.006,z);rig.add(f)});
// hinge
const hinge=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,2.5,24),alu);hinge.rotation.z=Math.PI/2;hinge.position.set(0,H+.01,-D/2+.04);rig.add(hinge);

// lid: pivots at the hinge; closed it lies on the base
const lid=new THREE.Group();lid.position.set(0,H+.01,-D/2+.04);rig.add(lid);
const shell=new THREE.Mesh(new RoundedBoxGeometry(W,LT,LD,4,.03),alu);shell.position.set(0,LT/2,LD/2);lid.add(shell);
const bez=new THREE.Mesh(new THREE.PlaneGeometry(W-.014,LD-.014),glass);bez.rotation.x=Math.PI/2;bez.position.set(0,-.001,LD/2);lid.add(bez);
// screen: two works crossfade with a wipe
const SW=2.8,SH=1.75;
const uni={tA:{value:null},tB:{value:null},p:{value:1},on:{value:0},t:{value:0}};
const scr=new THREE.Mesh(new THREE.PlaneGeometry(SW,SH),new THREE.ShaderMaterial({uniforms:uni,toneMapped:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D tA,tB;uniform float p,on,t;varying vec2 v;
  void main(){vec2 uv=vec2(v.x,v.y);
    float e=p*1.3-.15;float k=smoothstep(e-.12,e+.12,uv.x+(uv.y-.5)*.18);
    vec3 a=texture2D(tA,uv).rgb,b=texture2D(tB,uv).rgb;vec3 c=mix(b,a,k);
    float seam=exp(-pow((uv.x+(uv.y-.5)*.18-e)/.02,2.))*step(.001,p)*step(p,.999);
    c+=seam*vec3(1.,.55,.28)*.5;
    float rv=smoothstep(0.,.55,on)*.54;float line=1.-smoothstep(rv-.025,rv,abs(uv.y-.5));
    c*=line*smoothstep(0.,.25,on);c+=exp(-pow((abs(uv.y-.5)-rv)/.006,2.))*(1.-smoothstep(.4,.6,on))*vec3(1.,.8,.6)*.6;
    c+=vec3(.012,.008,.006)*on;
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`}));
// plane faces +z; rotate so it faces -y when the lid is closed (= toward the user when open)
scr.rotation.x=Math.PI/2;scr.position.set(0,-.002,LD/2+.035);lid.add(scr);
// a warm spill from the screen onto the keys
const spill=new THREE.PointLight(0xffc89a,0,3.2,1.6);spill.position.set(0,.6,.5);rig.add(spill);

// soft floor shadow (painted, no shadow maps)
const sc=document.createElement('canvas');sc.width=sc.height=256;const sx=sc.getContext('2d');
const gr=sx.createRadialGradient(128,128,10,128,128,128);gr.addColorStop(0,'rgba(0,0,0,.75)');gr.addColorStop(.55,'rgba(0,0,0,.35)');gr.addColorStop(1,'rgba(0,0,0,0)');
sx.fillStyle=gr;sx.fillRect(0,0,256,256);
const shadow=new THREE.Mesh(new THREE.PlaneGeometry(4.6,3.4),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sc),transparent:true,depthWrite:false}));
shadow.rotation.x=-Math.PI/2;shadow.position.y=-.02;laptop.add(shadow);

/* ---------- light ---------- */
const key=new THREE.DirectionalLight(0xffd9b8,2.1);key.position.set(-4,6,4);scene.add(key);
const rim=new THREE.DirectionalLight(0xff9a5c,3.2);rim.position.set(5,2.5,-5);scene.add(rim);
const rim2=new THREE.DirectionalLight(0xffb27a,1.2);rim2.position.set(-5,1.5,-4);scene.add(rim2);
scene.add(new THREE.HemisphereLight(0x3a2c22,0x050403,.6));

/* ---------- textures ---------- */
const TL=new THREE.TextureLoader();const tex={};
function texFor(i,l){const k=WORKS[i].key+(l==='ua'?'-ua':'');if(tex[k])return tex[k];
  const t=TL.load('assets/works/'+WORKS[i].key+'-cover'+(l==='ua'?'-ua':'')+'.webp',()=>{needs=true});
  t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());t.minFilter=THREE.LinearMipmapLinearFilter;return tex[k]=t}
let cur=0,lng=lang();
uni.tA.value=uni.tB.value=texFor(0,lng);
WORKS.forEach((w,i)=>{if(i)texFor(i,lng)});

/* ---------- caption ---------- */
const cap=document.getElementById('cap'),dots=[...stage.querySelectorAll('.dots button')],items=[...cap.querySelectorAll('[data-w]')];
function href(i){const w=WORKS[i];return w.href+(w.ua&&lang()==='ua'?'#ua':'')}
function showCap(i){items.forEach((x,j)=>x.classList.toggle('on',j===i));dots.forEach((x,j)=>{x.setAttribute('aria-current',String(j===i));x.classList.toggle('on',j===i)});cap.setAttribute('href',href(i));
  dots.forEach(d=>{const b=d.querySelector('i');b.style.animation='none';void b.offsetWidth;b.style.animation=''})}

/* ---------- size ---------- */
function size(){const r=cv.getBoundingClientRect();const w=Math.max(1,r.width),h=Math.max(1,r.height);R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
  const f=Math.tan(THREE.MathUtils.degToRad(cam.fov/2)),wide=cam.aspect>1.5;const needW=wide?5.8:5.2,needH=wide?3.35:3.5;const dist=Math.max(needH/2/f,needW/2/(f*cam.aspect));
  baseX=wide?Math.min(.17*2*dist*f*cam.aspect,2.2):0;
  const dir=new THREE.Vector3(0,.3,1).normalize();cam.position.copy(dir.multiplyScalar(dist)).add(new THREE.Vector3(0,.66,0));cam.lookAt(0,.66,0);needs=true}
addEventListener('resize',size);

/* ---------- motion ---------- */
let warm=false,baseX=0,needs=true,vis=true,t0=0,px=0,py=0,ax=0,ay=0,sp=0,swT=0,swFrom=0,next=0,started=false;
const OPEN=1.84,CYCLE=4800,SWD=1100;
const eio=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,eo=x=>1-Math.pow(1-x,3);
addEventListener('pointermove',e=>{px=e.clientX/innerWidth*2-1;py=e.clientY/innerHeight*2-1},{passive:true});
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
function hitScreen(e){const r=cv.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(ndc,cam);return ray.intersectObject(scr).length>0}
cv.addEventListener('pointermove',e=>{cv.style.cursor=hitScreen(e)?'pointer':''});
cv.addEventListener('click',e=>{if(hitScreen(e))location.href=href(cur)});
function go(i,manual){if(i===cur&&!manual)return;const l=lang();uni.tA.value=texFor(cur,l);uni.tB.value=texFor(i,l);cur=i;swT=performance.now();uni.p.value=RM?1:0;showCap(i);next=performance.now()+CYCLE;needs=true}
dots.forEach((d,i)=>d.addEventListener('click',()=>{if(i!==cur)go(i,true)}));
addEventListener('langchange',()=>{lng=lang();uni.tA.value=uni.tB.value=texFor(cur,lng);WORKS.forEach((w,i)=>texFor(i,lng));cap.setAttribute('href',href(cur));needs=true});
new IntersectionObserver(e=>{vis=e[0].isIntersecting;if(vis)loop()},{threshold:0}).observe(stage);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){next=performance.now()+CYCLE;loop()}});

let raf=0;
function loop(){if(raf)return;raf=requestAnimationFrame(frame)}
function frame(now){raf=0;if(!vis||document.hidden)return;
  if(!warm){warm=true;lid.rotation.x=0;laptop.rotation.y=-1.14;laptop.position.y=-.25;R.render(scene,cam);loop();return}
  if(!started){started=true;t0=now;next=now+(RM?CYCLE:2600+CYCLE);showCap(0);stage.classList.add('live')}
  const t=(now-t0)/1000;
  // intro: lid opens, laptop turns to face you, screen wakes
  const o=RM?1:eio(Math.min(1,Math.max(0,(t-.35)/1.9)));
  const turn=RM?1:eo(Math.min(1,t/2.6));
  const on=RM?1:Math.min(1,Math.max(0,(t-1.55)/.9));
  // scroll: the lid closes a little as the hero leaves
  const hh=stage.parentElement.getBoundingClientRect();const s=Math.min(1,Math.max(0,-hh.top/(hh.height*.9)));
  sp+=(s-sp)*.12;
  ax+=((RM?0:px)-ax)*.05;ay+=((RM?0:py)-ay)*.05;
  lid.rotation.x=-(OPEN*o)*(1-.38*sp);
  laptop.rotation.y=-.24-(.9*(1-turn))+ax*.18;
  laptop.rotation.x=ay*.05+sp*.12;
  laptop.position.y=(RM?0:Math.sin(t*.9)*.03)-(1-turn)*.25;laptop.position.x=baseX;
  uni.on.value=on;spill.intensity=on*1.4;
  if(swT){const k=Math.min(1,(now-swT)/SWD);uni.p.value=RM?1:eio(k);if(k>=1){swT=0;uni.tA.value=uni.tB.value}}
  if(now>next&&!swT){go((cur+1)%WORKS.length)}
  R.render(scene,cam);
  loop();
}
size();loop();
}
