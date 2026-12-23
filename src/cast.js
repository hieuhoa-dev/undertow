// The courier, the boat, the lamp, and the thing that wants it back.
import * as THREE from 'three';
import { mat, Build, M, V, C, G, hash, lerp, clamp, ss, celMat, mixV } from './engine.js';
const u = v => ({ value: v });
const cyl = (r0, r1, h, n = 12, a = 1, open = false) => new THREE.CylinderGeometry(r0, r1, h, n, a, open), sph = (r, a = 18, b = 12) => new THREE.SphereGeometry(r, a, b), box = (...a) => new THREE.BoxGeometry(...a);
const loft = (nz, nu, f) => { const p = [], ix = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nu; i++) p.push(...f(j / nz, i / nu)); for (let j = 0; j < nz; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; ix.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
const tube = (pts, r, n = 20, k = 7) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, k);

const RED = '#e8432e', NAVY = '#1b2a52', CREAM = '#f7e6c4', TEAL = '#1fa39a', YEL = '#f6b93b';

function boatGeo() {
  const b = new Build();
  const w = t => 1.05 * Math.pow(Math.max(0, 1 - Math.pow(t, 3.2)), .7) * (.78 + .22 * Math.min(1, t * 5)) + .03, zz = t => lerp(-3, 4.1, t), sh = t => .72 + 1.25 * Math.pow(t, 4) + .12 * (1 - t), kl = t => -.38 + 1.55 * Math.pow(t, 5);
  const sec = (t, s, k = 1) => { const a = (s - .5) * Math.PI, x = Math.sin(a) * w(t) * k; return [x, lerp(kl(t), sh(t), Math.pow(Math.abs(Math.sin(a)), 2.2)), zz(t)]; };
  const mid = .62;
  b.add(loft(34, 12, (t, s) => sec(t, lerp(1 - mid + .12, mid - .12, s))), null, CREAM, { id: .11 });
  for (const q of [0, 1]) b.add(loft(34, 8, (t, s) => { const r = q ? lerp(mid - .12, 1, s) : lerp(1 - mid + .12, 0, s); return sec(t, r, 1.005); }), null, RED, { id: .12 });
  b.add(loft(30, 2, (t, s) => [(s - .5) * 2 * w(t) * .96, sh(t) - .1, zz(t)]), null, '#d9a05b', { id: .14 });
  for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(V(s * w(t), sh(t), zz(t))); } b.add(tube(pts, .085, 30, 6), null, NAVY, { id: .15 }); }
  b.add(box(1.9, 1.05, .12), M(0, .25, -3), NAVY);
  // painted eyes on the prow, as on boats from Hoi An
  for (const s of [-1, 1]) { const t = .80, x = s * (w(t) * .93), y = lerp(kl(t), sh(t), .66); b.add(sph(.36, 20, 10), M(x, y, zz(t), 0, s * .42, 0, .16, .82, 1.15), '#fffaf0', { id: .2 }); b.add(sph(.2, 16, 8), M(x + s * .055, y, zz(t) + .05, 0, s * .42, 0, .16, 1, 1), '#16122a', { id: .21 }); }
  // outriggers
  for (const s of [-1, 1]) { b.add(new THREE.CapsuleGeometry(.2, 3.8, 5, 10), M(s * 2.25, -.05, -.5, Math.PI / 2 - .04, 0, 0), TEAL, { id: .3 + s * .01 }); b.add(new THREE.ConeGeometry(.2, 1.3, 10), M(s * 2.25, .1, 2.2, Math.PI / 2 - .18, 0, 0), CREAM); for (const z of [-1.7, .8]) b.add(tube([V(s * .85, .68, z), V(s * 1.6, .95, z), V(s * 2.25, .05, z)], .075, 10, 6), null, NAVY); }
  // turbine
  b.add(new THREE.TorusGeometry(.78, .15, 10, 26), M(0, 1.35, -3.1), YEL); b.add(new THREE.TorusGeometry(.78, .06, 8, 26), M(0, 1.35, -3.32), NAVY); b.add(cyl(.74, .66, .1, 20), M(0, 1.35, -3.1, Math.PI / 2), '#9ff3ff', { em: .8 }); for (let i = 0; i < 6; i++) b.add(box(.12, 1.4, .1), M(0, 1.35, -3.2, 0, 0, i * Math.PI / 6), NAVY, { id: .4 });
  b.add(box(.22, 1.1, 1.0), M(0, .95, -2.8), NAVY);
  for (const s of [-1, 1]) b.add(loft(6, 1, (t, q) => [s * (.75 + .75 * t), 1.5 + 1.5 * t, -3.3 - .9 * t + (q - .5) * (1.1 - .6 * t)]), null, RED);
  // console + lamp crane + cargo
  b.add(box(.55, 1.15, .35), M(0, 1.1, .75, -.25), CREAM); b.add(cyl(.05, .05, 1.35, 8), M(0, 1.72, .62, 0, 0, Math.PI / 2), NAVY);
  b.add(tube([V(.55, .7, -2.2), V(.6, 2.3, -2.5), V(.45, 3.5, -2.95), V(.1, 3.75, -3.7), V(0, 3.5, -4.15)], .075, 24, 7), null, NAVY);
  b.add(box(.75, .5, .7), M(.3, .95, 2.05, 0, .3), '#c9853f'); b.add(box(.5, .4, .5), M(-.35, .9, 1.75, 0, -.2), TEAL); b.add(new THREE.TorusGeometry(.3, .09, 6, 16), M(-.25, .98, 2.5, Math.PI / 2), YEL);
  return b.geo();
}

export class Boat {
  constructor(scene) {
    this.root = new THREE.Group(); scene.add(this.root); this.mats = [];
    const cm = (c = 3) => { const m = celMat(c); this.mats.push(m); return m; };
    const mesh = (b, par = this.root, m = cm()) => { const o = new THREE.Mesh(b.geo(), m); o.frustumCulled = false; par.add(o); return o; };
    this.hull = new THREE.Mesh(boatGeo(), cm()); this.root.add(this.hull); this.hull.frustumCulled = false;
    this.flame = mesh(new Build().add(new THREE.ConeGeometry(.5, 1, 10, 1, true), M(0, 0, -.5, -Math.PI / 2), '#9ff3ff', { em: 1 }).add(new THREE.ConeGeometry(.28, .8, 10, 1, true), M(0, 0, -.4, -Math.PI / 2), '#ffffff', { em: 1 })); this.flame.position.set(0, 1.35, -3.3);
    // courier
    const J = new THREE.Group(); this.root.add(J); this.J = J;
    const limb = (r0, r1, c, id) => { const m = mesh(new Build().add(cyl(r1, r0, 1, 10), M(0, .5, 0), c, { id }).add(sph(r1 * 1.02, 10, 8), M(0, 1, 0), c, { id }).add(sph(r0, 10, 8), null, c, { id }), J); return m; };
    this.th = [0, 1].map(i => limb(.17, .14, NAVY, .5 + i * .02)); this.sh = [0, 1].map(i => limb(.14, .11, NAVY, .5 + i * .02)); this.ua = [0, 1].map(i => limb(.13, .11, TEAL, .6 + i * .02)); this.fo = [0, 1].map(i => limb(.11, .09, CREAM, .64 + i * .02));
    this.ft = [0, 1].map(() => mesh(new Build().add(sph(.18), M(0, .1, .1, 0, 0, 0, 1, .75, 1.6), RED), J)); this.ha = [0, 1].map(() => mesh(new Build().add(sph(.135), null, YEL), J));
    this.to = mesh(new Build().add(new THREE.LatheGeometry([[.001, 1.0], [.2, .98], [.31, .8], [.33, .45], [.44, .1], [.62, -.32], [.56, -.33], [.3, .1]].map(a => new THREE.Vector2(...a)), 18), null, TEAL).add(new THREE.TorusGeometry(.6, .05, 6, 20), M(0, -.31, 0, Math.PI / 2), CREAM).add(box(.5, .55, .28), M(0, .5, -.38, .1), '#c9853f').add(cyl(.05, .05, .7, 6), M(0, .82, -.4, 0, 0, 1.57), CREAM), J);
    this.hd = mesh(new Build().add(sph(.33, 20, 14), M(0, .3, 0), '#e9a477').add(new THREE.TorusGeometry(.27, .13, 8, 18), M(0, .03, 0, Math.PI / 2), RED)
      .add(sph(.3, 14, 10), M(0, .28, -.09, 0, 0, 0, 1.12, 1.05, 1), '#2a1a33').add(new THREE.ConeGeometry(.98, .56, 26, 1, false), M(0, .72, 0), YEL).add(new THREE.TorusGeometry(.97, .03, 5, 26), M(0, .445, 0, Math.PI / 2), '#b9721c').add(new THREE.ConeGeometry(.5, .29, 26, 1, true), M(0, .865, 0), '#fbd277')
      .add(cyl(.13, .13, .1, 14), M(.13, .34, .3, Math.PI / 2, 0, -.2), NAVY).add(cyl(.13, .13, .1, 14), M(-.13, .34, .3, Math.PI / 2, 0, .2), NAVY).add(cyl(.095, .095, .12, 14), M(.13, .34, .305, Math.PI / 2, 0, -.2), '#c8fbff', { em: .5 }).add(cyl(.095, .095, .12, 14), M(-.13, .34, .305, Math.PI / 2, 0, .2), '#c8fbff', { em: .5 }).add(box(.14, .03, .05), M(0, .13, .32), '#7a3328'), J);
    // scarf ribbons (world space)
    this.scN = 22; this.sc = [0, 1].map(k => { const g = new THREE.BufferGeometry(), n = this.scN; g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(n * 6).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); const c = [], e = [], id = [], ix = []; for (let i = 0; i < n; i++) for (let q = 0; q < 2; q++) { const col = C(i > n - 4 ? CREAM : RED); c.push(col.r, col.g, col.b); e.push(0); id.push(.77 + k * .04); } for (let i = 0; i < n - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute('aC', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(e, 1)); g.setAttribute('aI', new THREE.Float32BufferAttribute(id, 1)); g.setIndex(ix); const m = new THREE.Mesh(g, cm()); m.frustumCulled = false; scene.add(m); return m; });
    this.eye = V(); this.p = V();
  }
  set visible(v) { this.root.visible = v; this.sc.forEach(s => s.visible = v); }
  ik(a, b, l1, l2, pole) { const d = b.clone().sub(a); let L = d.length(); const mx = (l1 + l2) * .999; if (L > mx) { b = a.clone().add(d.multiplyScalar(mx / L)); L = mx; } const dir = b.clone().sub(a).normalize(), x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); const p = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize(); return [a.clone().add(dir.multiplyScalar(x)).add(p.multiplyScalar(h)), b]; }
  seg(m, a, b) { m.position.copy(a); const d = b.clone().sub(a), L = d.length(); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.multiplyScalar(1 / L)); m.scale.set(1, L, 1); }
  // pose: hip, lean (pitch), side, twist, yaw/pitch of head, hand & foot targets - all boat-local
  pose(o = {}) {
    const p = { hip: V(0, 1.45, -.35), lean: .55, side: 0, twist: 0, yaw: 0, nod: -.3, hl: V(.5, 1.76, .6), hr: V(-.5, 1.76, .6), fl: V(.42, .72, -.75), fr: V(-.42, .72, .0), ...o };
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(p.lean, p.twist, p.side, 'YXZ')); this.to.position.copy(p.hip); this.to.quaternion.copy(q);
    const at = (x, y, z) => V(x, y, z).applyQuaternion(q).add(p.hip); const neck = at(0, 1.02, .02);
    this.hd.position.copy(neck); this.hd.quaternion.setFromEuler(new THREE.Euler(p.lean * .45 + p.nod, p.twist * .6 + p.yaw, p.side * .5, 'YXZ'));
    [p.hl, p.hr].forEach((h, i) => { const s = i ? -1 : 1, a = at(s * .31, .84, 0), [e, w] = this.ik(a, h, .54, .52, V(s * .9, -.6, -.5)); this.seg(this.ua[i], a, e); this.seg(this.fo[i], e, w); this.ha[i].position.copy(w); });
    [p.fl, p.fr].forEach((f, i) => { const s = i ? -1 : 1, a = at(s * .17, .02, 0), [k, w] = this.ik(a, f, .6, .6, V(s * .35, .1, 1)); this.seg(this.th[i], a, k); this.seg(this.sh[i], k, w); this.ft[i].position.copy(w); });
    this.neckL = neck; return this;
  }
  place(pos, { yaw = 0, pitch = 0, roll = 0, thrust = 1, wind = V(0, .05, -1), t = 0, flap = 1, len = 3.6 } = {}) {
    this.root.position.copy(pos); this.root.rotation.set(-pitch, yaw, roll, 'YXZ'); this.root.updateMatrixWorld(true); this.p.copy(pos);
    this.flame.scale.set(thrust > .01 ? 1 : .001, thrust > .01 ? 1 : .001, Math.max(.001, thrust * (3 + 1.4 * hash(Math.floor(t * 24))))); this.flame.visible = thrust > .01;
    const a = this.root.localToWorld(this.neckL.clone().add(V(0, .08, -.24))), d = wind.clone().normalize(), up = V(0, 1, 0), side = d.clone().cross(up).normalize(), n = this.scN;
    this.sc.forEach((m, k) => { const P = m.geometry.attributes.position, L = len * (k ? .8 : 1); for (let i = 0; i < n; i++) { const s = i / (n - 1), am = s * (.25 + .75 * s) * flap; const w = Math.sin(s * 7.5 - t * 17 + k * 1.7), w2 = Math.sin(s * 5.2 - t * 13 + k * 2.9); const c = a.clone().addScaledVector(d, s * L).addScaledVector(up, w * .42 * am - (1 - flap) * s * s * L * .8 + (k ? -.12 : .1) * s).addScaledVector(side, w2 * .45 * am + (k ? .35 : -.2) * s); const hw = .15 * (1 - .25 * s), tw = .5 * Math.sin(s * 6 - t * 9 + k); const o = up.clone().multiplyScalar(Math.cos(tw)).addScaledVector(side, Math.sin(tw)).multiplyScalar(hw); P.setXYZ(i * 2, c.x + o.x, c.y + o.y, c.z + o.z); P.setXYZ(i * 2 + 1, c.x - o.x, c.y - o.y, c.z - o.z); } P.needsUpdate = true; });
    return this;
  }
  hook(t = 0, sway = 1) { return this.root.localToWorld(V(Math.sin(t * 5) * .22 * sway, 2.75 + Math.abs(Math.sin(t * 9)) * .06, -4.2 - .35 * sway + Math.sin(t * 7) * .2 * sway)); }
}

export function makeLamp() {
  const g = new Build(); g.add(sph(.36, 20, 14), null, '#ffe9a0', { em: 1, id: .9 }).add(sph(.2, 14, 10), null, '#ffffff', { em: 1, id: .9 });
  for (let i = 0; i < 6; i++) g.add(new THREE.TorusGeometry(.46, .035, 5, 18, Math.PI), M(0, 0, 0, 0, i * Math.PI / 3, Math.PI / 2), NAVY, { id: .92 }); g.add(cyl(.2, .26, .14, 12), M(0, .48, 0), NAVY).add(cyl(.26, .2, .14, 12), M(0, -.48, 0), NAVY).add(new THREE.TorusGeometry(.14, .035, 6, 14), M(0, .66, 0), NAVY);
  const o = new THREE.Mesh(g.geo(), celMat(7)); o.frustumCulled = false; return o;
}

// ---------- beast ----------
const BEAST_FRAG = `
  uniform vec3 uBInk,uBScr; uniform vec4 uFlood; uniform float uBoil; in vec2 vS; flat in float vReg;
  float scal(vec2 p,out float rim){ // seigaiha: overlapping wave scales
    float best=9.; rim=0.; vec2 q=p; float row=floor(q.y); float v=0.; for(int k=1;k>=-1;k--){ float r=row+float(k); vec2 c=vec2(floor(q.x-.5*mod(r,2.))+.5+.5*mod(r,2.),r); float d=length((q-c)*vec2(1.,.72)); if(d<.72){ v=h21(c); rim=d/.72; } } return v; }
  void main(){ vec3 N=normalize(vN); if(dot(N,cameraPosition-vW)<0.) N=-N; float li=dot(N,uSun)*.5+.5; vec3 c; float em=0.;
    float b=floor(uClock*8.)*3.7*uBoil; vec3 l=uLamp-vW; float lp=uLampI/(1.+dot(l,l)*.02);
    if(vReg<.5||vReg>4.5){ float s1=vn(vec2(vS.y*26.+b,vS.x*5.+b)), s2=vn(vec2(vS.y*60.+b*2.,vS.x*13.)); float s=s1*.62+s2*.38; float th=mix(.80,.50,smoothstep(.42,.95,li+lp*.4)); float w=fwidth(s); 
        c=mix(uBInk,uBScr,smoothstep(th,th+.03+w*.5,s)*(vReg>4.5?.75:1.)); }
    else if(vReg<1.5){ float s=vn(vec2(vO.x*1.1+b,vO.z*.5)); c=mix(vec3(.62,.05,.13),vec3(.95,.22,.2),step(.5,s)); c=mix(c,vec3(.12,.0,.06),smoothstep(3.,-6.,vO.z)); }
    else if(vReg<2.5){ c=vec3(.99,.95,.82); c=mix(c,vec3(.86,.70,.5),smoothstep(.45,.1,vS.x)); }
    else c=uBScr;
    float d=distance(vW,uFlood.xyz)+3.*vn(vW.xz*.4); float fl=smoothstep(uFlood.w,uFlood.w-1.5,d);
    if(fl>0.&&(vReg<1.||vReg>4.5)){ float rim; vec2 q=vReg<.5?vec2(vS.y*22.,vS.x*54.):vec2(vS.y*9.,vS.x*22.); float v=scal(q,rim);
      vec3 k=v<.45?vec3(.09,.17,.42):v<.8?vec3(.10,.42,.56):vec3(.96,.45,.28); k=mix(k,vec3(.99,.84,.50),smoothstep(.80,.86,rim)); k=mix(k,k*.65,smoothstep(.5,.0,rim)*.5);
      float under=smoothstep(-.35,-.6,N.y); k=mix(k,vec3(.98,.88,.68),under); float sp=step(.93,h21(floor(q)))*step(rim,.4); k=mix(k,vec3(.75,1.,.9),sp); 
      if(vReg>4.5){ k=mix(vec3(.96,.38,.27),vec3(1.,.80,.42),smoothstep(.2,.9,vS.x)); k*=.75+.35*step(.35,abs(fract(vS.y*40.)-.5)*2.); em=.10; }
      c=mix(c,k,fl); em=max(em,sp*.9*fl); }
    if(uFlood.w>0.) { float r=smoothstep(1.7,0.,abs(d-uFlood.w))*step(uFlood.w,160.); c=mix(c,vec3(1.,.93,.6),r); em=max(em,r*.55); }
    vec2 wq=vec2(vS.x*46.,vS.y*18.), ww=fwidth(wq), ws=abs(fract(wq)-.5); float wire=max(smoothstep(ww.x*1.5,ww.x*.5,ws.x)*step(ww.x,.5),.6*smoothstep(ww.y*1.3,ww.y*.4,ws.y)*step(ww.y,.4)); if(vReg>.5&&vReg<4.5) wire=0.; // for the sonar style
    emit(c,em,N,vId,4.,wire); }`;

export class Beast {
  constructor(scene) {
    const sp = []; for (let i = 0; i < 25; i++) sp.push(V(0, 0, -i * 4));
    this.un = { uSp: u(sp), uSide: u(V(1, 0, 0)), uBInk: u(V(.05, .04, .09)), uBScr: u(V(.95, .92, .85)), uFlood: u(new THREE.Vector4(0, 0, 0, -10)), uBoil: u(1), uFat: u(1) };
    this.g = new THREE.Group(); scene.add(this.g); this.L = 104;
    // body: tube + fins, all bent along the spine in the vertex shader
    const P = [], R = [], ix = []; const NU = 150, NA = 26; let o = 0;
    const strip = (nu, nv, f, reg) => { for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { P.push(...f(i / nu, j / nv)); R.push(reg); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = o + i * (nv + 1) + j; ix.push(a, a + 1, a + nv + 1, a + 1, a + nv + 2, a + nv + 1); } o += (nu + 1) * (nv + 1); };
    strip(NU, NA, (a, b) => [a, b, 0], 0); // (u, angle, lift)
    strip(NU, 5, (a, b) => [.02 + a * .95, .25, b], 5);  // dorsal sail
    strip(70, 5, (a, b) => [.38 + a * .6, .75, b], 5); // ventral
    for (const s of [0, .5]) strip(26, 8, (a, b) => [.05 + a * .085, s, b + 2], 5); // pectorals
    for (const s of [0, .5]) strip(18, 6, (a, b) => [.42 + a * .05, s, b * .55 + 2], 5);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aReg', new THREE.Float32BufferAttribute(R, 1)); g.setIndex(ix);
    this.body = new THREE.Mesh(g, mat(`in float aReg; uniform vec3 uSp[25]; uniform vec3 uSide; uniform float uBoil,uFat; out vec2 vS; flat out float vReg;
    vec3 sp(float t){ t=clamp(t,0.,1.)*24.; int i=int(min(floor(t),23.)); float f=t-float(i); vec3 a=uSp[max(i-1,0)],b=uSp[i],c=uSp[i+1],d=uSp[min(i+2,24)]; return .5*((2.*b)+(-a+c)*f+(2.*a-5.*b+4.*c-d)*f*f+(-a+3.*b-3.*c+d)*f*f*f); }
    float rad(float u){ return (6.4+1.5*sin(clamp(u*4.,0.,1.)*3.14159))*pow(max(1.-u,0.),.62)*uFat+.35; }
    void main(){ float U=position.x,a=position.y*6.28318,k=position.z; vec3 p=sp(U),T=normalize(sp(U-.012)-sp(U+.012)); vec3 N=normalize(cross(T,uSide)); vec3 B=normalize(cross(N,T)); float r=rad(U); 
      vec3 dir=B*cos(a)*.92+N*sin(a)*1.06; vec3 w=p; vec3 nn=normalize(B*cos(a)+N*sin(a)); float bo=floor(uClock*8.)*uBoil;
      if(aReg<.5){ w+=dir*r*(1.+.05*sin(U*150.)*step(.3,sin(a)))+nn*uBoil*(vn(vec2(U*70.+bo*3.,position.y*14.+bo))-.5)*1.1; }
      else if(k<2.){ float sk=abs(fract(U*30.)-.5)*2.; float H=(5.2*sin(clamp(U*1.25,0.,1.)*2.6+.35)*(.55+.45*sk)+ (sin(a)<0.?-1.5:0.))*(1.-.25*U)*uFat+3.5*smoothstep(.86,1.,U); H=max(H,.2); w+=dir*(r*.9+k*H)-T*k*H*.75+B*sin(U*60.-uT*6.+k*2.)*k*.5; nn=B; }
      else { k-=2.; float s=cos(a); float fr=abs(fract((U-.05)*70.)-.5)*2.; float fl=sin(uT*2.6-k*1.6)*.55; w+=B*s*(r*.8+k*15.*(.8+.2*fr))-T*k*k*13.+N*(fl*k*k*9.-1.5); nn=N; }
      vS=vec2(U,position.y+k*.13); vReg=aReg; vO=w;vC=vec3(0);vE=0.;vId=aReg>.5?.62+.05*step(1.9,position.z):.6;vX=vec4(0); finish(w,nn); }`, BEAST_FRAG, this.un)); this.body.frustumCulled = false; this.g.add(this.body);
    // head
    const hm = mat(`in float aReg; in vec2 aS; uniform float uBoil; out vec2 vS; flat out float vReg; void main(){ vO=position; vec3 p=position; float bo=floor(uClock*8.)*uBoil; if(aReg<.5) p+=normal*(vn3(position*.55+bo*3.1)-.5)*.9*uBoil; vec4 w=modelMatrix*vec4(p,1.); vS=aS; vReg=aReg; vC=vec3(0);vE=0.; vId=aReg>1.5?.7+.013*mod(aS.y,17.):aReg>.5?.66:.6; vX=vec4(0); finish(w.xyz,mat3(modelMatrix)*normal); }`, BEAST_FRAG, this.un);
    this.head = new THREE.Group(); this.g.add(this.head); this.jaw = new THREE.Group(); this.head.add(this.jaw); this.jaw.position.set(0, -.6, -4.5);
    const HB = () => { const p = [], n = [], r = [], s = []; return { add(geo, reg, sf, m) { let q = geo.index ? geo.toNonIndexed() : geo; const uv = q.attributes.uv; if (m) q.applyMatrix4(m); const P = q.attributes.position; p.push(...P.array); n.push(...q.attributes.normal.array); for (let i = 0; i < P.count; i++) { r.push(reg); const v = sf(P.getX(i), P.getY(i), P.getZ(i), uv ? uv.getY(i) : 0); s.push(...v); } return this; }, mesh() { const g = new THREE.BufferGeometry(), f = (a, k) => new THREE.Float32BufferAttribute(a, k); g.setAttribute('position', f(p, 3)); g.setAttribute('normal', f(n, 3)); g.setAttribute('aReg', f(r, 1)); g.setAttribute('aS', f(s, 2)); const o = new THREE.Mesh(g, hm); o.frustumCulled = false; return o; } }; };
    const Wd = z => z > 0 ? 7.7 * Math.pow(Math.max(0, 1 - Math.pow(z / 14, 2.7)), .55) : 7.7 - .012 * z * z, Hg = z => lerp(7.6, 2.3, ss(-3, 13, z)) + 1.5 * Math.exp(-(((z - 3.2) / 2.2) ** 2)) - 1.0 * Math.exp(-(((z - 8) / 2) ** 2)), skin = (x, y, z) => [(-z + 14) * .012, Math.atan2(y, x) / 6.28 + .5];
    const up = HB(), z0 = -7, z1 = 13.99;
    up.add(loft(44, 30, (t, s) => { const z = lerp(z0, z1, 1 - (1 - t) ** 1.5), a = s * Math.PI; return [Math.cos(a) * Wd(z), Math.sin(a) ** .85 * Hg(z) * (z > 13 ? Math.sqrt(Math.max(0, 14 - z)) : 1), z]; }), 0, skin);
    up.add(loft(30, 20, (t, s) => { const z = lerp(z0, z1, 1 - (1 - t) ** 1.5), a = s * Math.PI; return [Math.cos(a) * Wd(z) * .97, Math.sin(a) * Hg(z) * .45 * (z > 13 ? 14 - z : 1), z]; }), 1, () => [0, 0]);
    const jw = HB(), O = 4.5, Wj = z => Wd(z * .94) * 1.05;
    jw.add(loft(40, 26, (t, s) => { const z = lerp(-3, 14.8, 1 - (1 - t) ** 1.5), a = s * Math.PI; return [Math.cos(a) * Wj(z), -(Math.sin(a) ** .8) * lerp(5.4, 2.6, ss(-2, 13, z)) * (z > 13.8 ? 14.8 - z : 1), z + O]; }), 0, (x, y, z) => skin(x, y, z - O));
    jw.add(loft(30, 20, (t, s) => { const z = lerp(-3, 14.8, 1 - (1 - t) ** 1.5), a = s * Math.PI; return [Math.cos(a) * Wj(z) * .97, -Math.sin(a) * 2.2 * (z > 13.8 ? 14.8 - z : 1), z + O]; }), 1, (x, y, z) => [0, 0]);
    let id = 0; const tooth = (B, x, y, z, len, dn, out) => { const g = new THREE.ConeGeometry(.24 + len * .11, len, 7, 5); g.translate(0, len / 2, 0); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const h = P.getY(i) / len; P.setZ(i, P.getZ(i) - h * h * len * .28); } g.computeVertexNormals(); const k = ++id; B.add(g, 2, (a, b, c, v) => [v, k], M(x, y, z, dn ? Math.PI - .12 : .12, 0, (dn ? 1 : -1) * out * .10)); };
    for (const s of [-1, 1]) for (let i = 0; i < 11; i++) { const t = i / 10.6, z = 13.4 * Math.sin((t * .97 + .02) * Math.PI / 2) - .2, h = hash(i * 3.1 + s); tooth(up, s * Wd(z) * .93, .1, z, 1.3 + 2.3 * h + (i === 7 ? 2 : 0), true, s); const zj = 14 * Math.sin((t * .97 + .03) * Math.PI / 2); tooth(jw, s * Wj(zj) * .92, -.2, zj + O, 1.5 + 2.8 * hash(i * 5.3 + s * 2) + (i === 8 ? 2.4 : 0), false, s); }
    // brow ridges, frill, chin barbs
    for (const s of [-1, 1]) { up.add(new THREE.SphereGeometry(1, 14, 10), 0, skin, M(s * 5.4, 6.2, 4.6, .25, s * .5, -s * .55, 2.7, .95, 2.4)); for (let i = 0; i < 6; i++) { const a = .15 + i * .3; up.add(new THREE.ConeGeometry(.75, 8 + 3 * Math.sin(i * 1.3), 5), 5, (x, y, z, v) => [v, i * .1], M(s * Math.cos(a) * 8.8, Math.sin(a) * 8.2, -7.5, -1.05 * Math.sin(a) - .25, 0, -s * (1.2 - a * .8), 1, 1, .4)); } for (let i = 0; i < 3; i++) jw.add(new THREE.ConeGeometry(.45, 4 - i * .8, 5), 0, skin, M(s * (1.2 + i * 1.8), -4.2, O + 9 - i * 3, 2.6, 0, s * .3)); }
    this.up = up.mesh(); this.head.add(this.up); this.jw = jw.mesh(); this.jaw.add(this.jw);
    // eyes
    this.eu = { uPup: u(.3), uLid: u(1), uEyeC: u(V(1, .86, .35)), uLook: u(new THREE.Vector2()) };
    const em = mat(`out vec3 vQ; void main(){ vO=position; vQ=normalize(position); vC=vec3(0);vE=0.;vId=.9;vX=vec4(0); vec4 w=modelMatrix*vec4(position,1.); finish(w.xyz,mat3(modelMatrix)*normal); }`, `in vec3 vQ; uniform float uPup,uLid; uniform vec3 uEyeC,uBInk; uniform vec2 uLook;
      void main(){ vec3 q=normalize(vQ); vec2 e=vec2(q.x,q.y)-uLook; float r=length(e); vec3 c=uEyeC; float em=.75; float a=atan(e.y,e.x); c=mix(c,uEyeC*vec3(1.,.45,.25),smoothstep(.45,.75,r+.10*vn(vec2(a*9.,1.)))); c=mix(c,uEyeC*vec3(.75,.2,.2),smoothstep(.55,.5,vn(vec2(a*14.,r*1.5)))*.5*step(.2,r)); 
      float pu=length(e*vec2(1./max(uPup,.02),1./.62)); if(pu<1.){ c=vec3(.03,.02,.05); em=0.; } if(length(e-vec2(-.16,.24))<.08){ c=vec3(1.); em=1.; } if(r>.80||abs(q.y-.05)>uLid){ c=uBInk; em=0.; } emit(c,em,vN,.9,4.,0.); }`, { ...this.eu, uBInk: this.un.uBInk });
    this.eyes = [-1, 1].map(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(1.75, 30, 22), em); e.position.set(s * 5.9, 4.7, 5.2); e.rotation.set(-.12, s * .95, 0); e.frustumCulled = false; this.head.add(e); return e; });
    // lure stalk
    this.bz = [V(0, 7.5, 2), V(0, 16, 1), V(0, 19, 12), V(0, 12, 17)]; const lu = { uBz: u(this.bz.map(v => v.clone())) }; this.lu = lu;
    this.stalk = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8, 30, true), mat(`uniform vec3 uBz[4]; uniform vec3 uBInk,uBScr; out vec2 vS; flat out float vReg; void main(){ float t=position.y+.5,i=1.-t; vec3 p=i*i*i*uBz[0]+3.*i*i*t*uBz[1]+3.*i*t*t*uBz[2]+t*t*t*uBz[3]; vec3 T=normalize(3.*i*i*(uBz[1]-uBz[0])+6.*i*t*(uBz[2]-uBz[1])+3.*t*t*(uBz[3]-uBz[2])); vec3 X=vec3(1,0,0),Y=normalize(cross(T,X)); float r=mix(.75,.2,t)*(1.+.12*sin(t*70.)); vec3 q=X*position.x+Y*position.z; vS=vec2(t*.3,uv.x); vReg=0.; vO=position;vC=vec3(0);vE=0.;vId=.64;vX=vec4(0); vec4 w=modelMatrix*vec4(p+q*r,1.); finish(w.xyz,mat3(modelMatrix)*q); }`, BEAST_FRAG, { ...this.un, ...lu })); this.stalk.frustumCulled = false; this.head.add(this.stalk);
  }
  // path(d): world position at distance d behind the neck
  set(path, { jaw = .5, pitch = 0, yaw = 0, roll = 0, lid = 1, pup = .3, sway = 0, len = this.L, look = [0, 0] } = {}) {
    const s = this.un.uSp.value; for (let i = 0; i < 25; i++) s[i].copy(path(i / 24 * len));
    const f = path(0).sub(path(5)).normalize(), side = this.un.uSide.value; if (Math.abs(side.x) > .9) side.x = f.z < 0 ? -1 : 1; const up = f.clone().cross(side).normalize(), sd = up.clone().cross(f); const m = new THREE.Matrix4().makeBasis(sd, up, f);
    this.head.quaternion.setFromRotationMatrix(m).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-pitch, yaw, roll, 'YXZ'))); this.head.position.copy(s[0]).addScaledVector(f, 5);
    this.jaw.rotation.x = jaw; this.eu.uLid.value = lid; this.eu.uPup.value = pup; this.eu.uLook.value.set(...look);
    const b = this.lu.uBz.value; b.forEach((v, i) => { v.copy(this.bz[i]); if (i > 1) { v.x += Math.sin(sway * 1.3) * 1.6 * (i - 1); v.y += Math.sin(sway * 1.9 + 1) * .9; } }); this.head.updateMatrixWorld(true); return this;
  }
  tip() { return this.head.localToWorld(this.lu.uBz.value[3].clone()); }
}
