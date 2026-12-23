// Sets: ocean, breaking tube wave, drowned city, paper abyss, sonar canyon, spray, rain, lettering.
import * as THREE from 'three';
import { mat, Build, M, V, C, G, hash, n1, lerp, clamp, ss, celMat, pathX } from './engine.js';
const u = v => ({ value: v });
const fa = (a, n) => new THREE.Float32BufferAttribute(a, n), ia = (a, n) => new THREE.InstancedBufferAttribute(new Float32Array(a), n);

// ---------- ocean ----------
export function makeOcean() {
  const N = 300, p = [], ix = [];
  const f = s => Math.sign(s) * (Math.abs(s) * 70 + Math.pow(Math.abs(s), 4.2) * 1400);
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) p.push(f(i / N * 2 - 1), 0, f(j / N * 2 - 1));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; ix.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', fa(p, 3)); g.setIndex(ix);
  const un = { uCtr: u(V()), uWA: u(V()), uWB: u(V()), uWC: u(V()), uWF: u(V()), uPat: u(0), uBoat: u(new THREE.Vector4()), uBst: u(new THREE.Vector4()), uFoam: u(.8), uGlow: u(0), uYaw: u(0) };
  const m = mat(`uniform vec3 uCtr; out vec2 vP; out float vFall;
  void main(){ vec2 p=position.xz+uCtr.xz; vP=p; float h=surfH(p); vec3 w=vec3(p.x,h,p.y); vFall=0.;
    float q=p.y-uEdge; if(q>0.){ float R=16.; float a=min(q/R,1.5708); w.z=uEdge+R*sin(a)+.10*max(0.,q-R*1.57); w.y=h*(1.-.8*smoothstep(0.,20.,q))-R*(1.-cos(a))-max(0.,q-R*1.57); vFall=q; }
    vO=w; vC=vec3(0);vE=0.;vId=0.;vX=vec4(0); finish(w,vec3(0,1,0)); }`, `
  in vec2 vP; in float vFall; uniform vec3 uWA,uWB,uWC,uWF; uniform int uPat; uniform vec4 uBoat,uBst; uniform float uFoam,uGlow;
  void main(){ vec2 p=vP; float ep=.25+vDep*.004; float h=surfH(p);
    vec3 N=normalize(vec3(h-surfH(p+vec2(ep,0)),ep,h-surfH(p+vec2(0,ep))));
    float far=smoothstep(60.,420.,vDep); float hn=clamp((h/max(uAmp,.05)+1.6)/3.6,0.,.92);
    float rip=fbm(p*.55+vec2(uT*.5,-uT*.3)); N=normalize(N+vec3(vn(p*1.1+uT)-.5,0.,vn(p*1.1-uT+9.)-.5)*.35*(1.-far));
    vec3 c; float em=0.;
    float t=hn+(fbm(p*.10+uT*.05)-.5)*.5;
    if(uPat==0){ // woodblock: stepped indigo bands with pale combed lines sliding down each face
      c=mix(uWA,uWB,smoothstep(.34,.36,t)); c=mix(c,uWC,smoothstep(.66,.68,t));
      float comb=t*7.+(rip-.5)*1.3; float w=fwidth(comb); float ln=smoothstep(.17+w,.17,abs(fract(comb)-.5))*(1.-smoothstep(.3,.8,w));
      c=mix(c,mix(uWC,uWF,.35),ln*.75*smoothstep(.2,.5,t));
    } else if(uPat==1){ // comic: cell-net highlights
      c=mix(uWA,uWB,smoothstep(.40,.42,t)); float v=voro(p*.16+vec2(rip*.8,0.),uT*1.2); float v2=voro(p*.16+vec2(rip*.8+.09,.09),uT*1.2);
      float aa=fwidth(v); c=mix(c,uWA,smoothstep(.10+aa,.06,v2)*(1.-far)*.8); c=mix(c,uWC,smoothstep(.09+aa,.045,v)*(1.-far));
    } else if(uPat==2){ c=mix(uWA,uWB,t); float s=vn(vec2(dot(p,vec2(.9,.4))*.18,dot(p,vec2(-.4,.9))*1.1)); c=mix(c,uWC,smoothstep(.66,.72,s)*(1.-far)); }
    else { // night: still ink with luminous current lines
      c=mix(uWA,uWB,smoothstep(.45,.47,t)); float k=fbm(p*.045+uT*.02)*9.+t*2.; float w=fwidth(k); float ln=smoothstep(.07+w,.07,abs(fract(k)-.5))*(1.-smoothstep(.3,.7,w)); c=mix(c,uWC,ln*.9); em=ln*uGlow; }
    // crest foam, torn into fingers
    float fg=vn(p*.9+vec2(uT*.4,0.))*.55+vn(p*2.6)*.3+vn(p*.3)*.35; float crest=smoothstep(uFoam,uFoam+.015,hn*.72+fg*.36-far*.03); 
    float lace=smoothstep(uFoam-.06,uFoam-.05,hn*.72+fg*.36)*step(.62,vn(p*3.2+3.))*(1.-far);
    float fo=max(crest,lace);
    // wake of the boat
    float bz=uBoat.z-p.y, lat=abs(p.x-pathX(p.y)); if(uPath.x==0.&&uPath.z==0.) lat=abs(p.x-uBoat.x);
    if(uBoat.w>0.&&bz>-2.){ float n=vn(p*vec2(1.6,.55))*.6+vn(p*3.1)*.4; float age=clamp(bz/170.,0.,1.);
      float core=step(lat,.9+bz*.02)*step(age*.95+.34,n+.12); float ax=1.1+max(bz,0.)*.17; float arm=step(abs(lat-ax-(n-.5)*1.5),.35+bz*.012)*step(age*1.1+.05,n+.2);
      float arm2=step(abs(lat-ax*.62-(n-.5)),.12+bz*.004)*step(age*1.6,n); fo=max(fo,max(core,max(arm,arm2))*uBoat.w); }
    if(uBst.w>0.){ float z=uBst.z-p.y, l=abs(p.x-uBst.x); float n=vn(p*vec2(.5,.2))*.6+vn(p*1.3)*.4; if(uPath.x!=0.) l=abs(p.x-pathX(p.y)+pathX(uBst.z)-uBst.x);
      if(z>-16.){ float age=clamp(z/150.,0.,1.); float ax=9.+max(z,0.)*.2; fo=max(fo,step(abs(l-ax-(n-.5)*7.),2.+z*.02)*step(age+.1,n+.25)*uBst.w); fo=max(fo,step(l,9.)*step(.52+age*.4,n)*uBst.w); } }
    if(vFall>0.){ float s=vn(vec2(p.x*.55,(p.y-uT*46.)*.045))*.65+vn(vec2(p.x*2.2,(p.y-uT*60.)*.09))*.35; float k=smoothstep(0.,14.,vFall); 
      c=mix(c,s>.62?uWC:(s>.4?uWB:uWA),k); fo=max(fo*(1.-k),step(.70-.16*smoothstep(0.,120.,vFall),s)*k); vec3 dn=normalize(cross(dFdx(vW),dFdy(vW))); N=normalize(mix(N,dn*sign(dn.z+.001),k)); }
    c=mix(c,uWF,fo); if(uGlow>0.) em=max(em,fo*uGlow*.08);
    emit(c,em,N,0.,1.,fo); }`, un);
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.un = un; return o;
}

// ---------- the breaking tube wave ----------
export function makeBarrel(beastUn) {
  const NU = 150, NV = 260, p = [], ix = [];
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) p.push(i / NU, j / NV, 0);
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i; ix.push(a, a + 1, a + NU + 1, a + 1, a + NU + 2, a + NU + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', fa(p, 3)); g.setIndex(ix);
  const un = { uR: u(15), uLip: u(2.9), uZ0: u(-60), uZ1: u(260), uPk: u(new THREE.Vector4(0, 1e5, 0, 0)), uSp: beastUn.uSp, uShad: u(0), uWA: u(V()), uWB: u(V()), uWC: u(V()), uWF: u(V()), uFing: u(1) };
  const m = mat(`uniform float uR,uLip,uZ0,uZ1; uniform vec4 uPk; out float vPhi; out float vU; out float vEnv;
  vec3 prof(float a,float z){ // a: 0..1
    float env=mix(1.,exp(-pow(abs(z-uPk.x)/uPk.y,2.)),step(uPk.y,9e4)); float R=uR*(.16+.84*env); float lip=mix(.9,uLip,smoothstep(.15,.95,env));
    vec3 q; if(a<.28){ float k=1.-a/.28; q=vec3(-k*120.,-1.2*sin(k*3.14)*.6,z); }
    else { float f=-1.5708+(a-.28)/.72*(lip+1.5708); float x=cos(f)*R*1.12; x*=f>1.5708?1.75:1.; q=vec3(x,R+sin(f)*R*(f>1.5708?.92+.08*sin(f):1.),z); }
    float n=vn(vec2(z*.09,a*6.))-.5; q.xy+=normalize(vec2(-q.x,uR-q.y)+.001)*n*1.6*smoothstep(.2,.4,a); q.y+=(vn(vec2(z*.05,uT*.6))-.5)*3.*smoothstep(.6,1.,a); q.y+=.5*sin(z*.13-uT*2.)*(1.-smoothstep(.2,.5,a)); return q; }
  void main(){ float z=mix(uZ0,uZ1,position.y), a=position.x; vec3 w=prof(a,z); vec3 du=prof(a+.004,z)-prof(a-.004,z), dv=prof(a,z+.4)-prof(a,z-.4);
    vPhi=a; vU=a; vEnv=mix(1.,exp(-pow(abs(z-uPk.x)/uPk.y,2.)),step(uPk.y,9e4)); vO=w; vC=vec3(0);vE=0.;vId=0.;vX=vec4(0); finish(w,normalize(cross(dv,du))); }`, `
  in float vPhi; in float vU; in float vEnv; uniform vec3 uWA,uWB,uWC,uWF; uniform vec3 uSp[25]; uniform float uShad,uFing,uR;
  float claw(float z,float t,float s){ float x=z*s; float i=floor(x), f=fract(x)-.5; float l=.35+.5*h11(i+7.); t/=l; if(t>1.) return 0.; f+=(h11(i)-.35)*.9*t*t; return step(abs(f),.5*sqrt(1.-t)*(1.-.25*t)); }
  void main(){ float z=vW.z, a=vU; float mx=1.-.16*uFing; float t=(a-mx)/(1.-mx);
    if(t>0.){ float k=max(claw(z+1.3*sin(uT*2.+z*.3),t,mix(.24,.34,step(20.,uR))*15./uR),claw(z+4.+sin(uT*3.),t*1.7,.8*15./uR)); if(k<.5) discard; }
    float wr=fbm(vec2(a*5.-uT*.5,z*.06)); float bs=15./uR; float s=z*.055*bs+a*1.7+wr*mix(1.9,1.1,step(20.,uR)); float q=fract(s*2.); 
    vec3 c=q<.44?uWA:q<.74?uWB:uWC; float ln=abs(fract(s*8.)-.5); float w=fwidth(s*8.); c=mix(c,mix(uWC,uWF,.6),smoothstep(.12+w,.12,ln)*(1.-smoothstep(.3,.8,w))*(.4+.6*step(.5,vn(vec2(a*9.-uT,z*.2)))));
    c=mix(c,uWA*.8,smoothstep(.42,.28,a)*.0);
    float sh=0.; if(uShad>0.){ float dm=1e3; for(int i=0;i<24;i++){ vec3 pa=vW-uSp[i],ba=uSp[i+1]-uSp[i]; float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.); float r=mix(7.5,1.,(float(i)+h)/24.); dm=min(dm,length(pa-ba*h)/r); }
      sh=smoothstep(1.62,1.5,dm+.12*(vn(vec2(z*.8,a*30.))-.5))*uShad; c=mix(c,vec3(.03,.03,.09),sh*.88); }
    float n=vn(vec2(z*.5,a*22.-uT*1.5))*.6+vn(vec2(z*1.7,a*60.-uT*3.))*.4; float fo=smoothstep(.50,.52,n*.55+smoothstep(.62,.98,a)*.62*vEnv-.08); fo=max(fo,step(.0,t));
    fo=max(fo,step(.80,n)*step(.3,a)); c=mix(c,uWF,fo*(1.-sh*.8));
    vec3 N=normalize(vN); if(dot(N,cameraPosition-vW)<0.) N=-N; emit(c,0.,N,0.,1.,fo); }`, un);
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.un = un; return o;
}

// ---------- drowned city ----------
const BOX = () => { const g = new THREE.InstancedBufferGeometry(), b = new THREE.BoxGeometry(1, 1, 1); g.index = b.index; g.attributes.position = b.attributes.position; g.attributes.normal = b.attributes.normal; return g; };
const boxMat = (un) => mat(`in vec4 iP; in vec4 iS; in vec4 iR; in vec3 iC; uniform vec4 uBoom; uniform float uChunk; out vec3 vSc; out vec3 vL; flat out float vK;
  mat3 rx(float a){float s=sin(a),c=cos(a);return mat3(1,0,0,0,c,s,0,-s,c);} mat3 ry(float a){float s=sin(a),c=cos(a);return mat3(c,0,-s,0,1,0,s,0,c);} mat3 rz(float a){float s=sin(a),c=cos(a);return mat3(c,s,0,-s,c,0,0,0,1);}
  void main(){ mat3 R=ry(iR.y)*rx(iR.x)*rz(iR.z); vec3 l=position*iS.xyz; vL=position; vSc=iS.xyz; vK=iS.w; vec3 o=iP.xyz;
    if(uChunk>.5&&uBoom.w>0.){ vec3 d=o-uBoom.xyz; float r=length(d); float t=max(0.,uBoom.w-max(0.,r-9.)*.012); float h=h11(iP.w*91.7); vec3 v=normalize(d*vec3(1.,1.,.7)+vec3((h-.5)*6.,3.,-1.))*(74./(1.+r*.08)+10.*h)+vec3((h-.5)*10.,6.*h,10.*h); 
      o+=v*t; o.y-=13.*t*t; float a=t*(2.+6.*h); R=rx(a)*rz(a*.7*(h-.5)*3.)*R; }
    vO=o; vC=iC; vE=0.; vId=fract(iP.w*.377); vX=vec4(iP.w); finish(R*l+o,R*normal); }`, `
  in vec3 vSc; in vec3 vL; flat in float vK; uniform float uLit;
  void main(){ vec3 c=vC; float em=0.; vec3 a=abs(vL); vec3 N=vN; float side=step(max(a.x,a.z),.4999)<.5?1.:0.;
    if(vK>.5&&a.y<.4999){ vec2 q=a.x>.4999?vec2(vL.z*vSc.z,vL.y*vSc.y):vec2(vL.x*vSc.x,vL.y*vSc.y); vec2 cs=vK<1.5?vec2(2.6,3.4):vK<2.5?vec2(40.,2.6):vec2(1.7,60.); vec2 g=q/cs; vec2 f=abs(fract(g)-.5); vec2 id=floor(g);
      vec2 fw=fwidth(g); float wn=step(f.x,.33)*step(f.y,.31); float fd=smoothstep(.25,.7,max(fw.x,fw.y)); float lit=step(.80,h21(id+vX.x*7.))*uLit;
      vec3 wc=mix(vC*vec3(.30,.24,.42),vec3(1.,.93,.45),lit); c=mix(c,wc,mix(wn,.42,fd)); em=wn*lit*.55*(1.-fd); 
      if(vL.y>.5-1.2/vSc.y) c=vC*1.1; 
      float gr=smoothstep(8.,0.,vW.y+3.*vn(q*.5)); c=mix(c,vec3(.10,.42,.40),gr*.75); em*=1.-gr; }
    emit(c,em,N,vId+floor(dot(vL,vec3(1.,2.,4.))*1.99)*.0,5.,0.); }`, { uBoom: u(new THREE.Vector4()), uChunk: u(0), uLit: u(1), ...un });
export function makeCity() {
  const P = [], S = [], R = [], Co = []; let k = 0;
  const box = (x, y, z, sx, sy, sz, c, w = 0, rx = 0, ry = 0, rz = 0) => { P.push(x, y, z, (++k * .618) % 1); S.push(sx, sy, sz, w); R.push(rx, ry, rz, 0); const q = C(c); Co.push(q.r, q.g, q.b); };
  const pal = ['#ff5d8f', '#ffd23f', '#3bceac', '#fff1d0', '#8a5cf6', '#ff8a4c', '#4cc9f0', '#f4a6c0'];
  G.uPath.value.set(...CITY_PATH);
  for (let z = -160; z < 1500; z += 27) for (const sd of [-1, 1]) for (let r = 0; r < 4; r++) {
    const h0 = hash(z * 1.3 + sd * 7 + r * 31), h1 = hash(z * 2.7 + sd * 3 + r * 17), h2 = hash(z * .7 + sd * 13 + r * 5);
    if (r > 0 && h2 < .18) continue;
    const w = 13 + h0 * 9, d = 13 + h2 * 9, H = (r === 0 ? 24 + h1 * 48 : 45 + h1 * 105) * (h0 > .9 ? 1.5 : 1);
    const x = pathX(z) + sd * (13.5 + w / 2 + h1 * 5 + r * 27), tl = (h1 - .5) * (h2 > .7 ? .34 : .09), tz = (h0 - .5) * .12;
    const c = pal[Math.floor(h2 * 7.99)], st = 1 + Math.floor(h1 * 2.99); box(x, H / 2 - 12, z, w, H, d, c, st, tz, 0, tl);
    const top = H - 12, sx = x - Math.sin(tl) * H / 2;
    if (h0 > .3) box(sx, top + 2, z, w * .5, 5, d * .5, '#fff1d0', 0, tz, 0, tl);
    if (h1 > .45) box(sx + w * .2, top + 9, z + 2, .7, 18, .7, '#2b1a4a', 0, tz, 0, tl);
    if (h2 > .55) box(sx - w * .25, top + 4, z - 3, 4, 6, 4, '#ff5d8f', 0, tz, 0, tl);
    if (r === 0) for (let b = 0; b < 3; b++) if (hash(z + b * 9.1 + sd) > .35) box(x - sd * (w / 2 + .8), 5 + b * 8 + h0 * 5, z + (h1 - .5) * d * .6, 2, 1, d * .5, '#fff1d0', 0); // balconies
  }
  for (let z = -60; z < 1500; z += 118) { if (Math.abs(z - 294) < 20) continue; const x = pathX(z), h = hash(z); box(x, 17 + h * 8, z, 60, 3.2, 6, h > .5 ? '#ff5d8f' : '#ffd23f', 0, 0, (h - .5) * .5, (h - .5) * .12); box(x, 20 + h * 8, z + 2.6, 60, 1, .5, '#2b1a4a', 0, 0, (h - .5) * .5, (h - .5) * .12); }
  for (let z = -100; z < 1500; z += 19) { const s = hash(z * 3.1) > .5 ? 1 : -1, x = pathX(z) + s * (8.5 + hash(z) * 3); box(x, 2, z, .5, 13, .5, '#2b1a4a', 0, 0, 0, (hash(z * 5) - .5) * .5); box(x - s * 1.2, 8, z, 2.6, 1.6, .4, hash(z * 2) > .5 ? '#ffd23f' : '#4cc9f0', 0, 0, .2, (hash(z * 5) - .5) * .5); }
  const g = BOX(); g.setAttribute('iP', ia(P, 4)); g.setAttribute('iS', ia(S, 4)); g.setAttribute('iR', ia(R, 4)); g.setAttribute('iC', ia(Co, 3)); g.instanceCount = k;
  const o = new THREE.Mesh(g, boxMat({})); o.frustumCulled = false; return o;
}
export const CITY_PATH = [11, .021, 5, .052];
export function makeTower(x, z) { // the one that gets eaten: same facade, pre-cut into chunks
  const P = [], S = [], R = [], Co = []; let k = 0; const s = 4.4;
  for (let j = 0; j < 15; j++) for (let i = 0; i < 5; i++) for (let l = 0; l < 5; l++) { if (i % 4 && l % 4 && j < 14) continue; P.push(x + (i - 2) * s, j * s - 6, z + (l - 2) * s, (++k * .618) % 1); S.push(s, s, s, 1); R.push(0, 0, 0, 0); const c = C(j % 5 === 4 ? '#fff1d0' : '#ff5d8f'); Co.push(c.r, c.g, c.b); }
  const g = BOX(); g.setAttribute('iP', ia(P, 4)); g.setAttribute('iS', ia(S, 4)); g.setAttribute('iR', ia(R, 4)); g.setAttribute('iC', ia(Co, 3)); g.instanceCount = k;
  const m = boxMat({}); m.uniforms.uChunk.value = 1; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.boom = m.uniforms.uBoom.value; return o;
}
export function makeRamp() { // toppled billboard the boat launches from
  const b = new Build(); b.add(new THREE.BoxGeometry(9, .8, 34), null, '#ffd23f'); for (let i = -3; i <= 3; i++) b.add(new THREE.BoxGeometry(9.1, .3, 1.6), M(0, .4, i * 4.6), '#2b1a4a'); b.add(new THREE.BoxGeometry(1, 14, 1), M(-3, -7, 14), '#2b1a4a'); b.add(new THREE.BoxGeometry(1, 14, 1), M(3, -7, 14), '#2b1a4a');
  const o = new THREE.Mesh(b.geo(), celMat(5)); o.frustumCulled = false; return o;
}

// ---------- paper abyss: a tunnel book ----------
export function makeAbyss() {
  const grp = new THREE.Group();
  const cols = ['#071430', '#0a2047', '#0f3160', '#15477a', '#1f6391', '#3283a4', '#55a5b4', '#86c5c2'];
  const b = new Build();
  cols.forEach((c, i) => {
    const s = new THREE.Shape(); s.moveTo(-160, -120); s.lineTo(160, -120); s.lineTo(160, 120); s.lineTo(-160, 120); s.closePath();
    const h = new THREE.Path(), R = 11.5 + i * 2.1, N = 110;
    for (let j = 0; j <= N; j++) { const a = -j / N * Math.PI * 2; const per = (f, p) => Math.sin(a * f + p); let r = R * (1 + .16 * per(2, i * 1.7) + .11 * per(3, i * 2.9) + .06 * per(7, i * 5) + .03 * per(16, i * 3)); const x = Math.cos(a) * r * 1.5, y = Math.sin(a) * r; j ? h.lineTo(x, y) : h.moveTo(x, y); }
    s.holes.push(h); b.add(new THREE.ShapeGeometry(s, 1), M(0, 0, i * 13), c, { id: i * .09 });
    // coral & kelp glued to the rim
    for (let k = 0; k < 9; k++) { const q = hash(i * 13 + k), a = -Math.PI / 2 + (q - .5) * 2.3, r = R * (1.0 + .12 * hash(k + i)); b.add(kelpGeo(hash(k * 3 + i) * 9, 36 + 8 * hash(i * 5 + k)), M(Math.cos(a) * r * 1.5, Math.sin(a) * r - 31.5, i * 13 - .7 - .3 * k / 9, 0, 0, (hash(k * 7 + i) - .5) * .5), hash(k + i * 2.2) > .8 ? '#e2574c' : hash(k + i * 4.1) > .7 ? '#d9a441' : cols[Math.min(7, i + 1)], { id: i * .09 + .03 + k * .005 }); }
  });
  const m = new THREE.Mesh(b.geo(), celMat(5)); m.frustumCulled = false; grp.add(m); return grp;
}
function kelpGeo(seed, h) {
  const s = new THREE.Shape(), n = 20, L = [], R = [];
  for (let i = 0; i <= n; i++) { const t = i / n, x = Math.sin(t * 4 + seed) * .9 * t, w = .38 * (1 - t * .8), y = t * h, o = i % 2 ? .75 * (1 - t * .6) : 0; L.push([x - w - o, y + o * .8]); R.push([x + w + (i % 2 ? 0 : .75 * (1 - t * .6)), y + .4]); }
  s.moveTo(...L[0]); L.slice(1).forEach(p => s.lineTo(...p)); R.reverse().forEach(p => s.lineTo(...p)); s.closePath(); return new THREE.ShapeGeometry(s, 1);
}
export function makeFish(n = 90) {
  const s = new THREE.Shape(); s.moveTo(1, 0); s.quadraticCurveTo(.3, .55, -.6, .06); s.lineTo(-1.15, .45); s.lineTo(-.95, 0); s.lineTo(-1.15, -.45); s.lineTo(-.6, -.06); s.quadraticCurveTo(.3, -.55, 1, 0);
  const b = new THREE.ShapeGeometry(s, 6), g = new THREE.InstancedBufferGeometry(); g.index = b.index; g.setAttribute('position', b.attributes.position); const a = []; for (let i = 0; i < n; i++) a.push(hash(i), hash(i + 50.5), hash(i * 3.3 + 9), hash(i * 7.7)); g.setAttribute('aR', ia(a, 4)); g.instanceCount = n;
  const un = { uC: u(V()), uRad: u(9), uMode: u(0), uFt: u(0), uCa: u(V(1, .5, .3)), uCb: u(V(1, .8, .4)), uSz: u(1), uEmF: u(0) };
  const m = mat(`in vec4 aR; uniform vec3 uC,uCa,uCb; uniform float uRad,uFt,uSz; uniform int uMode;
   vec3 at(float t){ if(uMode==0){ float a=aR.x*6.283+t*(.5+.5*aR.y); float r=uRad*(.55+.8*aR.z); return uC+vec3(cos(a)*r*1.2,(aR.w-.5)*uRad*1.3+sin(a*2.+aR.y*6.)*1.2,sin(a)*r*.55); }
     float T=fract(t*.32+aR.x); float x=uC.x+(aR.y-.5)*uRad*2.; x+=sign(x-uC.x)*13.; float z=uC.z+(aR.z-.5)*uRad*3.+T*34.; return vec3(x,uC.y-3.+sin(T*3.1416)*(7.+7.*aR.w)*1.4,z); }
   void main(){ vec3 p=at(uFt), d=normalize(at(uFt+.05)-p); vec3 up=abs(d.y)>.98?vec3(1,0,0):vec3(0,1,0); vec3 s=normalize(cross(d,up)); up=cross(s,d); float sz=uSz*(.5+.7*aR.w);
    float flap=sin(uFt*16.+aR.x*40.+position.x*2.)*.25*(1.-position.x); vec3 w=p+(d*position.x+up*position.y+s*flap)*sz; vO=position; vC=mix(uCa,uCb,step(.5,aR.y)); vE=0.; vId=aR.x*.8; vX=aR; finish(w,s); }`,
    `uniform float uEmF; void main(){ vec3 c=vC; if(length(vO.xy-vec2(.55,.1))<.09) c=vec3(.05); else c*=.8+.35*step(.5,fract(vO.x*3.)); emit(c,uEmF,vec3(0,.3,-1),vId,6.1,0.); }`, un);
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.un = un; return o;
}

// ---------- sonar canyon ----------
export function makeCanyon() {
  const N = 260, g = new THREE.PlaneGeometry(420, 700, N, N * 1.4 | 0); g.rotateX(-Math.PI / 2);
  const m = mat(`float H(vec2 p){ float a=abs(p.x-14.*sin(p.y*.02)); float r=1.-abs(2.*fbm(p*.017)-1.); float s=vn(p*.05+3.); return -46.+r*r*22.+smoothstep(14.,70.,a)*(34.+30.*s)+pow(s,3.)*16.; }
  void main(){ vec3 w=position; w.y=H(w.xz); vec3 n=vec3(H(w.xz-vec2(1,0))-H(w.xz+vec2(1,0)),2.,H(w.xz-vec2(0,1))-H(w.xz+vec2(0,1))); vO=w;vC=vec3(.1);vE=0.;vId=.5;vX=vec4(0); finish(w,normalize(n)); }`, `void main(){ emit(vC,0.,vN,.5,5.,0.); }`);
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}

// ---------- spray: stateless, so any frame can be drawn cold ----------
const quadGeo = (n, seed = 0) => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', fa([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const a = []; for (let i = 0; i < n; i++) a.push(hash(i + seed), hash(i * 1.7 + 50.5 + seed), hash(i * 3.3 + 9 + seed), hash(i * 7.7 + seed)); g.setAttribute('aR', ia(a, 4)); g.instanceCount = n; return g; };
const blobFrag = `uniform vec3 uCol; void main(){ float r=length(vO.xy); float a=atan(vO.y,vO.x); if(r>.72+.24*vn(vec2(a*1.6+vX.x*50.,vX.y*20.))) discard; emit(uCol,vE,vec3(0,1,0),vX.x,2.,1.); }`;
const bill = `vec3 bb(vec3 w,float s,vec3 v){ vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vec2 d=vec2(dot(v,R),dot(v,U)); float l=length(d); d=l>.01?d/l:vec2(0,1); float st=1.+min(l*.035,1.6); float cd=length(w-cameraPosition); s=min(s,cd*.028)*smoothstep(3.,7.,cd); vec2 q=position.xy*s; return w+(R*d.x+U*d.y)*q.y*st+(R*d.y-U*d.x)*q.x; }`;
export function makeSpray(n = 1500) {
  const un = { uB: u(V()), uV: u(60), uAm: u(1), uCol: u(V(1, 1, 1)), uGrd: u(1) };
  const m = mat(`in vec4 aR; uniform vec3 uB; uniform float uV,uAm,uGrd; ${bill}
  void main(){ float life=.45+.75*aR.w; float a=fract(uT/life+aR.x)*life; float z=uB.z-uV*a-1.; vec2 bp=vec2(uGrd>.5?pathX(z)-pathX(uB.z)+uB.x:uB.x,z); float s=aR.y>.5?1.:-1.; float tail=step(.62,aR.z);
    vec3 v=mix(vec3(s*(5.+11.*aR.z),4.+9.*fract(aR.w*7.),uV*.34),vec3((aR.y-.5)*5.,9.+9.*aR.w,uV*.22),tail)*mix(.6,1.,uAm);
    vec3 w=vec3(bp.x+s*.8*(1.-tail),(uGrd>.5?surfH(bp):uB.y)+.1,z+(1.-tail)*(1.+4.*aR.y)); w+=v*a; w.y-=15.*a*a; float sz=(.09+.36*pow(fract(aR.x*17.),3.))*uAm*(1.-pow(a/life,3.))*smoothstep(0.,.06,a); if(fract(aR.x*31.)>uAm) sz=0.;
    vO=position; vC=vec3(1); vE=0.; vId=aR.x*.7+.1; vX=aR; v.y-=30.*a; v.z-=uV*.6; finish(bb(w,sz,v),vec3(0,1,0)); }`, blobFrag, un);
  const o = new THREE.Mesh(quadGeo(n), m); o.frustumCulled = false; o.un = un; return o;
}
export function makeBurst(n = 700, seed = 0) {
  const un = { uP: u(V()), uBt: u(-1), uS: u(1), uDir: u(V(0, 1, 0)), uCol: u(V(1, 1, 1)), uWide: u(1), uGr: u(14) };
  const m = mat(`in vec4 aR; uniform vec3 uP,uDir; uniform float uBt,uS,uWide,uGr; ${bill}
  void main(){ float t=uBt-aR.w*.22; float a=aR.x*6.283; float r=pow(aR.y,.6); vec3 v=vec3(cos(a)*r*uWide*13.,(1.15-r*.62)*(9.+13.*aR.z),sin(a)*r*uWide*13.)*pow(uS,.42)*1.2+uDir*(6.+14.*aR.z); 
    vec3 w=uP+vec3(cos(a),0,sin(a))*r*uS*2.4+v*max(t,0.)/(1.+t*.5); w.y-=uGr*t*t; float sz=(.08+.95*pow(fract(aR.x*17.),6.))*pow(uS,.55)*smoothstep(0.,.05,t)*(1.-smoothstep(1.,2.6,t)); if(uBt<0.) sz=0.;
    vO=position; vC=vec3(1); vE=0.; vId=aR.x*.7+.1; vX=aR; v.y-=2.*uGr*t; finish(bb(w,sz,v),vec3(0,1,0)); }`, blobFrag, un);
  const o = new THREE.Mesh(quadGeo(n, seed), m); o.frustumCulled = false; o.un = un; return o;
}
export function makeRain(n = 1300) {
  const un = { uC: u(V()), uCol: u(V(1, 1, 1)), uWind: u(V(.35, -1, -.5)), uLen: u(2.6), uBox: u(70), uSpd: u(90), uW: u(.03), uKind: u(0) };
  const m = mat(`in vec4 aR; uniform vec3 uC,uWind; uniform float uLen,uBox,uSpd,uW,uKind;
  void main(){ vec3 d=normalize(uWind); vec3 p=aR.xyz*uBox+d*uSpd*uT*(.7+.6*aR.w); p=mod(p-uC+uBox*.5,uBox)-uBox*.5+uC; vec3 s=normalize(cross(d,cameraPosition-p));
    vec3 w=p+d*position.y*uLen*(.5+aR.w)+s*position.x*uW*(.5+aR.w)*(1.-.0*position.y); if(uKind>.5){ float r=uW*(.4+aR.w); vec3 R=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),U=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); w=p+(R*position.x+U*position.y)*r; }
    if(length(p-cameraPosition)<3.) w=vec3(0,-1e4,0); vO=position;vC=vec3(1);vE=0.;vId=aR.x;vX=aR; finish(w,vec3(0,1,0)); }`, `uniform vec3 uCol; uniform float uKind; void main(){ if(uKind>.5){ float r=length(vO.xy); if(r>1.||r<.66) discard; } emit(uCol,0.,vec3(0,1,0),vX.x,6.1,0.); }`, un);
  const o = new THREE.Mesh(quadGeo(n, 77), m); o.frustumCulled = false; o.un = un; return o;
}

// ---------- hand lettering ----------
export function textTex(str, { font = 'Bangers', fill = '#ffd23f', edge = '#1a1030', edge2 = '#fff8e6', skew = -.12, size = 200, arc = .12 } = {}) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 400; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.font = `${size}px ${font}`;
  const w = [...str].map(s => x.measureText(s).width * 1.06), W = w.reduce((a, b) => a + b, 0), k = Math.min(1, 880 / W);
  for (const [lw, st] of [[70, edge2], [44, edge], [0, fill]]) { let p = -W / 2; [...str].forEach((s, i) => { const cx = p + w[i] / 2; p += w[i]; const q = cx / W; x.save(); x.translate(512 + cx * k, 200 + arc * 400 * q * q * 1.4 - (i % 2 ? 9 : -9)); x.transform(1, q * .25, skew, 1, 0, 0); x.scale(k, k * (1 + .35 * Math.abs(q))); if (lw) { x.lineWidth = lw; x.strokeStyle = st; x.strokeText(s, 0, 0); } else { x.fillStyle = fill; x.fillText(s, 0, 0); } x.restore(); }); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
export function makeLetter(tex, w = 20) {
  const un = { tT: u(tex) }; const m = mat(`out vec2 vUv; void main(){ vUv=uv; vO=position;vC=vec3(1);vE=0.;vId=.33;vX=vec4(0); vec4 w=modelMatrix*vec4(position,1.); finish(w.xyz,vec3(0,1,0)); }`, `in vec2 vUv; uniform sampler2D tT; void main(){ vec2 q=gl_FrontFacing?vUv:vec2(1.-vUv.x,vUv.y); vec4 c=texture(tT,q); if(c.a<.5) discard; emit(c.rgb/c.a,.0,vec3(0,1,0),.33,6.1,0.); }`, un);
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, w * .39), m); o.frustumCulled = false; o.un = un; return o;
}
export function titleTex(str) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 512); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = '300px "Dela Gothic One"'; const w = x.measureText(str).width; x.translate(1024, 420); x.scale(1980 / w, 1.55); x.fillText(str, 0, 0);
  const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t;
}
