import * as THREE from 'three';
import { NOISE, OCEAN, VERT_HEAD, FRAG_HEAD } from './glsl.js';
import { COMPOSITE, BLUR, FINAL } from './composite.js';
THREE.ColorManagement.enabled = false;

// ---------- maths ----------
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const C = h => new THREE.Color(h);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const lin = (a, b, x) => clamp((x - a) / (b - a));
export const outQ = x => 1 - (1 - clamp(x)) ** 3;
export const inQ = x => clamp(x) ** 3;
export const outBack = x => { x = clamp(x) - 1; return 1 + 2.7 * x ** 3 + 1.7 * x ** 2; };
export const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const n1 = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), u) * 2 - 1; };
export const mixV = (a, b, t) => a.clone().lerp(b, t);

// ---------- shared uniforms ----------
const u = v => ({ value: v });
export const G = {
  uT: u(0), uAmp: u(1), uPath: u(new THREE.Vector4(0, .02, 0, .05)), uBulge: u(new THREE.Vector4(0, 0, 0, 1)), uEdge: u(1e6),
  uSun: u(V(0, 1, 0)), uLamp: u(V()), uLampI: u(0), uClock: u(0),
};
// JS twin of the GLSL ocean
const wv = (x, z, dx, dz, k, w, f) => Math.exp(Math.sin((dx * x + dz * z) * k - w * G.uT.value + f) - 1);
export function waveH(x, z) {
  return (1.9 * wv(x, z, .28, .96, .085, 1.9, 0) + 1.2 * wv(x, z, -.6, .8, .14, 2.4, 1.3) + .7 * wv(x, z, .86, .5, .23, 3, 2.1)
    + .35 * wv(x, z, -.95, -.3, .41, 4, 4) - 1.93) * G.uAmp.value;
}
export const pathX = z => { const p = G.uPath.value; return p.x * Math.sin(z * p.y) + p.z * Math.sin(z * p.w + 1); };

export function mat(vert, frag, uniforms = {}, opt = {}) {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, side: THREE.DoubleSide, ...opt,
    uniforms: { ...G, ...uniforms },
    vertexShader: VERT_HEAD + NOISE + OCEAN + 'uniform float uClock;' + vert,
    fragmentShader: FRAG_HEAD + NOISE + OCEAN + frag,
  });
}

// ---------- vertex-coloured geometry builder ----------
export class Build {
  constructor() { this.p = []; this.n = []; this.c = []; this.e = []; this.i = []; this.k = 0; }
  add(geo, m, color, { em = 0, id = null } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); if (m) g.applyMatrix4(m);
    const c = C(color), n = g.attributes.position.count; if (id === null) id = (++this.k * .0731) % 1;
    this.p.push(...g.attributes.position.array); this.n.push(...g.attributes.normal.array);
    for (let j = 0; j < n; j++) { this.c.push(c.r, c.g, c.b); this.e.push(em); this.i.push(id); }
    return this;
  }
  geo() {
    const g = new THREE.BufferGeometry(), f = (a, s) => new THREE.Float32BufferAttribute(a, s);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('aC', f(this.c, 3)); g.setAttribute('aE', f(this.e, 1)); g.setAttribute('aI', f(this.i, 1)); return g;
  }
}
export const M = (px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V(px, py, pz), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
export const celMat = (cls = 3, extra = {}) => mat(`
  in vec3 aC; in float aE; in float aI; uniform float uId;
  void main(){ vO=position; vC=aC; vE=aE; vId=aI+uId; vX=vec4(0); vec4 w=modelMatrix*vec4(position,1.); finish(w.xyz,mat3(modelMatrix)*normal); }`, `
  void main(){ emit(vC,vE,gl_FrontFacing?vN:-vN,vId,${cls.toFixed(1)},0.); }`, { uId: { value: 0 }, ...extra });

// ---------- renderer ----------
export class Engine {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false; r.setPixelRatio(1);
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(50, 1.78, .1, 3000);
    this.quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)));
    this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera();
    const vs = 'out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
    const sm = (f, un) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: f, uniforms: un, depthTest: false, depthWrite: false });
    const v3 = () => u(V()), v4 = () => u(new THREE.Vector4());
    this.comp = sm(COMPOSITE, {
      tAlb: u(null), tNrm: u(null), tMat: u(null), tTitle: u(null), uRes: u(new THREE.Vector2()), uInvPV: u(new THREE.Matrix4()), uEye: v3(), uFoc: u(1),
      uStyle: u(0), uClock: G.uClock, uFilm: u(0), uSkyA: v3(), uSkyB: v3(), uSkyC: v3(), uSunCol: v3(), uInk: v3(), uPaper: v3(), uShade: v3(), uSun: G.uSun, uSunP: v4(),
      uFog: v4(), uFogD: u(0), uFogY: u(0), uPing: v4(), uSpeed: u(0), uSpeedC: u(new THREE.Vector2()), uImpact: u(0), uBolt: u(0), uTitle: v4(), uTitleCol: v3(), uTitleMin: u(0),
      uEdgeA: v3(), uEdgeB: v3(), uEdgeC: v3(), uEdgeD: v3(), uRag: u(0), uGutter: u(0), uAz: u(0),
    });
    this.blur = sm(BLUR, { tSrc: u(null), uStep: u(new THREE.Vector2()), uPre: u(0) });
    this.fin = sm(FINAL, { tCol: u(null), tB1: u(null), tB2: u(null), tB3: u(null), uRes: u(new THREE.Vector2()), uClock: G.uClock, uBloom: u(1), uFade: u(0), uFadeCol: v3(), uVig: u(.25), uAber: u(0) });
  }
  size(w, h) {
    if (this.w === w && this.h === h) return; this.w = w; this.h = h;
    for (const k of ['g', 'c', 'b1', 'b1t', 'b2', 'b2t', 'b3', 'b3t']) this[k]?.dispose();
    this.r.setSize(w, h, false);
    const N = THREE.NearestFilter, L = THREE.LinearFilter;
    this.g = new THREE.WebGLRenderTarget(w, h, { count: 3, minFilter: N, magFilter: N, type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: true });
    this.g.textures[1].type = THREE.HalfFloatType;
    const rt = (d) => new THREE.WebGLRenderTarget(Math.max(1, w / d | 0), Math.max(1, h / d | 0), { minFilter: L, magFilter: L, depthBuffer: false });
    this.c = rt(1); this.b1 = rt(4); this.b1t = rt(4); this.b2 = rt(8); this.b2t = rt(8); this.b3 = rt(20); this.b3t = rt(20);
  }
  pass(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.qs, this.qc); }
  begin() { this.r.setRenderTarget(this.c); this.r.setClearColor(0x0d0b14, 0); this.r.clear(true, false, false); }
  // draw the current scene state through one style into one panel of the frame
  view(look) {
    const { r, cam, comp } = this, U = comp.uniforms;
    cam.aspect = this.w / this.h; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    r.setRenderTarget(this.g); r.setClearColor(0x000000, 0); r.clear(true, true, false); r.render(this.scene, cam);
    U.tAlb.value = this.g.textures[0]; U.tNrm.value = this.g.textures[1]; U.tMat.value = this.g.textures[2];
    U.uRes.value.set(this.w, this.h); U.uEye.value.copy(cam.position); U.uFoc.value = this.h * .5 / Math.tan(cam.fov * Math.PI / 360);
    U.uInvPV.value.copy(cam.matrixWorld).multiply(cam.projectionMatrixInverse);
    for (const k in look) {
      const t = U[k]; if (!t) continue; const v = look[k];
      if (typeof v === 'number') t.value = v; else if (typeof v === 'string') { const c = C(v); t.value.set(c.r, c.g, c.b); }
      else if (Array.isArray(v)) t.value.set(...v); else t.value = v;
    }
    this.pass(comp, this.c);
  }
  end(o) {
    const B = this.blur.uniforms, F = this.fin.uniforms;
    const go = (src, a, b, pre, k = 1) => { B.tSrc.value = src.texture; B.uPre.value = pre; B.uStep.value.set(k / a.width, 0); this.pass(this.blur, a); B.tSrc.value = a.texture; B.uPre.value = 0; B.uStep.value.set(0, k / a.height); this.pass(this.blur, b); };
    go(this.c, this.b1t, this.b1, 1); go(this.b1, this.b2t, this.b2, 0, 1.3); go(this.b2, this.b3t, this.b3, 0, 1.5);
    F.tCol.value = this.c.texture; F.tB1.value = this.b1.texture; F.tB2.value = this.b2.texture; F.tB3.value = this.b3.texture; F.uRes.value.set(this.w, this.h);
    F.uBloom.value = o.bloom ?? 1; F.uFade.value = o.fade ?? 0; const fc = C(o.fadeCol ?? '#000'); F.uFadeCol.value.set(fc.r, fc.g, fc.b); F.uVig.value = o.vig ?? .25; F.uAber.value = o.aber ?? 0;
    this.pass(this.fin, null);
  }
}
