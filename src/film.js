// UNDERTOW - the edit. Everything here is a pure function of time: no state survives between frames.
import * as THREE from 'three';
import { Engine, V, C, G, clamp, lerp, ss, lin, outQ, inQ, outBack, hash, n1, mixV, waveH, pathX, Build, M, celMat } from './engine.js';
import { STYLE } from './composite.js';
import { Boat, Beast, makeLamp } from './cast.js';
import * as W from './world.js';

export const BEAT = .4;               // 150 bpm: every cut lands on a beat
const vec = h => { const c = C(h); return [c.r, c.g, c.b]; };
const fog = (h, d) => [...vec(h), d];

const BASE = {
  uStyle: 0, uSkyA: '#f6dcb0', uSkyB: '#efb98a', uSkyC: '#2f5f8f', uSunCol: '#e23d28', uSunP: [.15, 1, 0, 0], uInk: '#14213f', uPaper: '#f3e6c8', uShade: '#8296bd',
  uFog: fog('#f0dcb8', .0035), uFogD: 60, uPing: [0, 0, 0, 0], uSpeed: 0, uSpeedC: [0, 0], uImpact: 0, uBolt: 0, uTitle: [0, 0, 1, 0], uTitleCol: '#e23d28', uTitleMin: 1e9,
  uEdgeA: [0, 0, -9], uEdgeB: [0, 0, -9], uEdgeC: [0, 0, -9], uEdgeD: [0, 0, -9], uRag: 0, uGutter: 0, uFilm: 0,
};
const LOOK = {
  wood: { ...BASE },
  wave: { ...BASE, uSkyA: '#f4d9a8', uSkyB: '#e9c9a0', uSkyC: '#c77f5c', uSunP: [.0, 1, 0, 0], uFog: fog('#efd9b4', .0028) },
  comic: { ...BASE, uStyle: 1, uSkyA: '#ffe45c', uSkyB: '#ff7a59', uSkyC: '#1aa7c4', uSunCol: '#fff4d2', uSunP: [.2, 1, 0, 0], uInk: '#170d33', uPaper: '#fff8e6', uShade: '#7446c9', uFog: fog('#ffb38a', .0042), uFogD: 70 },
  paper: { ...BASE, uStyle: 2, uSkyA: '#8fd0c8', uSkyB: '#c9ead2', uSunP: [0, 0, 0, 0], uShade: '#5d6f9c', uFog: fog('#2f86a4', .004), uFogD: 40, uInk: '#071430' },
  sonar: { ...BASE, uStyle: 3, uSkyA: '#03100f', uSkyB: '#22cfa4', uSkyC: '#d6ff7a', uSunCol: '#ff5a45', uSunP: [0, 0, 0, 0] },
  sumi: { ...BASE, uStyle: 4, uInk: '#121019', uPaper: '#ebe6da', uSunP: [0, 0, 0, 0], uFog: fog('#999999', .006), uFogD: 40, uSunCol: '#e23d28' },
  night: { ...BASE, uSkyA: '#4b93b0', uSkyB: '#1f4688', uSkyC: '#0e1d52', uSunCol: '#ffe9b8', uSunP: [.17, 0, .9, 1], uInk: '#0a1030', uShade: '#5b6bb0', uFog: fog('#3f83a8', .003) },
  dusk: { ...BASE, uSkyA: '#ffb25e', uSkyB: '#e2543f', uSkyC: '#2a1d57', uSunCol: '#fff0c0', uSunP: [.24, .8, 0, 0], uInk: '#1a1038', uShade: '#7d5a9c', uFog: fog('#ee8a55', .003) },
  bit: { ...BASE, uStyle: 5, uInk: '#0b2b2e', uPaper: '#ffd8c2', uSunP: [.2, 0, 0, 0] },
};
const SEA = {
  wood: ['#12305e', '#2a6797', '#8fc0c4', '#f8eed8', 0], comic: ['#1531a8', '#129fd6', '#d2fff4', '#fffdf4', 1], sumi: ['#111111', '#444444', '#cfcfcf', '#ffffff', 2],
  night: ['#0a1848', '#12397a', '#86f3e2', '#eafff6', 3], dusk: ['#23134f', '#6a2a63', '#f28a55', '#fff0cf', 0],
};
const BINK = { ink: ['#0d0a17', '#f2ead6'], comic: ['#1a0f3a', '#ff4f8b'], sumi: ['#08070b', '#d8d2c4'], wood: ['#0d1026', '#f3e6c8'], paper: ['#0a1c40', '#17406b'], dusk: ['#140b2b', '#ffb25e'] };

export class Film {
  constructor(canvas) {
    const E = this.E = new Engine(canvas), S = E.scene;
    const add = o => { S.add(o); return o; };
    this.sea = add(W.makeOcean()); this.boat = new Boat(S); this.beast = new Beast(S); this.lamp = add(makeLamp());
    this.barrel = add(W.makeBarrel(this.beast.un)); this.city = add(W.makeCity()); this.tower = add(W.makeTower(-6.4, 236)); this.ramp = add(W.makeRamp());
    this.abyss = add(W.makeAbyss()); this.fish = add(W.makeFish()); this.canyon = add(W.makeCanyon());
    this.spray = add(W.makeSpray()); this.bu = [0, 1, 2].map(i => add(W.makeBurst(620, i * 1000))); this.rain = add(W.makeRain());
    this.sfx = [0, 1].map(() => add(W.makeLetter(null, 20)));
    const hk = new Build().add(new THREE.TorusGeometry(.75, .11, 8, 22, Math.PI * 1.35), M(0, 0, 0, 0, 0, Math.PI * .95), '#d9a441', { id: .8 }).add(new THREE.CylinderGeometry(.07, .07, 60, 6), M(.72, 30.2, 0), '#f7e6c4', { id: .82 }).add(new THREE.SphereGeometry(.2), M(.72, .3, 0), '#e8432e', { id: .84 }); this.hook = add(new THREE.Mesh(hk.geo(), celMat(3))); this.hook.frustumCulled = false;
    this.all = [this.sea, this.beast.g, this.lamp, this.barrel, this.city, this.tower, this.ramp, this.abyss, this.fish, this.canyon, this.spray, ...this.bu, this.rain, ...this.sfx, this.hook];
    this.edit(); this.total = this.cuts[this.cuts.length - 1].b1 * BEAT;
  }
  type() { // needs fonts loaded
    const o = this.E.comp.uniforms; o.tTitle.value = W.titleTex('UNDERTOW');
    this.tx = { krak: W.textTex('KRAAKK!', { fill: '#ffe14d', edge: '#170d33' }), vroom: W.textTex('VRRRMM', { fill: '#ff4f8b', arc: 0 }), skrr: W.textTex('SKREEE', { fill: '#7af5ff' }) };
  }
  reset() {
    this.all.forEach(o => o.visible = false); this.boat.visible = false; this.boat.pose();
    G.uAmp.value = 1; G.uPath.value.set(0, .02, 0, .05); G.uBulge.value.set(0, 0, 0, 1); G.uEdge.value = 1e6; G.uLampI.value = 0; G.uSun.value.set(.3, .5, .6).normalize();
    const s = this.sea.un; s.uBoat.value.set(0, 0, 0, 0); s.uBst.value.set(0, 0, 0, 0); s.uFoam.value = .8; s.uGlow.value = 0;
    this.bu.forEach(b => { b.un.uBt.value = -1; b.un.uDir.value.set(0, 1, 0); b.un.uGr.value = 14; b.un.uWide.value = 1; }); this.spray.un.uAm.value = 1; this.spray.un.uGrd.value = 1; this.spray.un.uV.value = 60;
    const b = this.beast.un; b.uFlood.value.set(0, 0, 0, -10); b.uBoil.value = 1; b.uSide.value.set(1, 0, 0); b.uFat.value = 1; this.beast.eu.uEyeC.value.set(1, .86, .35);
    this.barrel.un.uShad.value = 0; this.tower.boom.set(0, 0, 0, 0); this.lamp.scale.setScalar(1); this.lamp.rotation.set(0, 0, 0); this.abyss.position.z = 0; this.sfx.forEach(o => o.scale.setScalar(1)); this.boat.root.scale.setScalar(1);
    this.rain.un.uKind.value = 0; this.fish.un.uMode.value = 0; this.fish.un.uEmF.value = 0; this.hook.rotation.set(0, 0, 0);
  }
  seaLook(k) { const p = SEA[k], s = this.sea.un, b = this.barrel.un; ['uWA', 'uWB', 'uWC', 'uWF'].forEach((n, i) => { const c = C(p[i]); s[n].value.set(c.r, c.g, c.b); b[n].value.set(c.r, c.g, c.b); }); s.uPat.value = p[4]; const f = C(p[3]); this.spray.un.uCol.value.set(f.r, f.g, f.b); this.bu.forEach(o => o.un.uCol.value.set(f.r, f.g, f.b)); }
  ink(k) { const [a, b] = BINK[k]; const c = C(a), d = C(b); this.beast.un.uBInk.value.set(c.r, c.g, c.b); this.beast.un.uBScr.value.set(d.r, d.g, d.b); }
  cam(p, at, fov = 50, roll = 0, sh = 0, t = 0) {
    const c = this.E.cam, q = t * 11; c.position.copy(p).add(V(n1(q) * sh, n1(q + 40) * sh, n1(q + 80) * sh * .5)); c.up.set(0, 1, 0); c.fov = fov * (this.E.w / this.E.h < 1.6 ? 1.1 : 1); c.near = .15; c.lookAt(at.clone().add(V(n1(q + 11) * sh * .6, n1(q + 51) * sh * .6, 0))); c.rotateZ(roll + n1(q * .7 + 9) * sh * .02);
  }
  // boat skimming the swell along the path, at world time T
  ride(T, { v = 60, z0 = 0, lift = 0, pose = {}, thrust = 1, wake = 1, spray = 1, sway = 1, lampI = .25, extraRoll = 0, pitch = 0, vis = true, z = z0 + v * T } = {}) {
    G.uT.value = T; const x = pathX(z), h = (waveH(x, z + 2.5) + waveH(x, z - 2.5) + waveH(x, z)) / 3; const y = h + .35 + .25 * Math.abs(Math.sin(T * 9)) + lift; const dx = (pathX(z + 1) - pathX(z - 1)) / 2, ddx = (pathX(z + 3) + pathX(z - 3) - 2 * x) / 9;
    const sl = (waveH(x, z + 3) - waveH(x, z - 3)) / 6; const pos = V(x, y, z); const roll = clamp(-ddx * v * v * .011, -.75, .75) + extraRoll; const Tq = Math.floor(T * 12) / 12;
    this.boat.visible = vis; this.boat.pose({ side: -roll * .35, ...pose }); this.boat.place(pos, { yaw: Math.atan(dx), pitch: sl * .7 + .10 + pitch, roll, thrust, t: Tq, wind: V(-dx * .7 + Math.sin(Tq * 5) * .15, .16, -1) });
    this.sea.un.uBoat.value.set(x, y, z, wake); this.spray.visible = spray > 0; this.spray.un.uB.value.copy(pos); this.spray.un.uV.value = v; this.spray.un.uAm.value = spray;
    this.hang(this.boat.hook(T, sway), lampI); return pos;
  }
  hang(p, I = .25, s = 1) { this.lamp.visible = true; this.lamp.position.copy(p); this.lamp.scale.setScalar(s); G.uLamp.value.copy(p); G.uLampI.value = I; }
  hunt(z, T, { y = 1, hump = 7, freq = .085, jaw = .5, pitch = 0, dive = 0, wake = 1, x = 0, ...o } = {}) { // serpent swimming the same line
    this.beast.g.visible = true; const f = d => V(pathX(z - d) + x + Math.sin(d * .05 - T * 3) * d * .07, y - Math.min(1, d / 14) * 5 + (Math.sin(d * freq - T * 5) - .2) * hump * Math.min(1, d / 26) - dive * d, z - d);
    this.beast.set(f, { jaw, pitch, sway: T * 3, ...o }); this.sea.un.uBst.value.set(f(0).x, 0, z, wake); return f(0);
  }
  burst(i, p, t, s = 1, dir, gr) { const b = this.bu[i]; b.visible = true; b.un.uP.value.copy(p); b.un.uBt.value = t; b.un.uS.value = s; if (dir) b.un.uDir.value.copy(dir); if (gr) b.un.uGr.value = gr; }
  view(look, o = {}) { this.E.view({ ...look, uAz: this.az ?? 0, ...o }); }

  edit() {
    const back = { yaw: 2.3, twist: .75, nod: -.05, lean: .35, hr: V(-.5, 1.76, .6), hl: V(.75, 1.5, -.9) };
    const low = { hip: V(0, 1.2, -.5), lean: .95, nod: -.75 };
    const cuts = [];
    let b = 0; const shot = (name, len, draw, o = {}) => { cuts.push({ name, b0: b, b1: b + len, draw, ...o }); b += len; };

    // ---- I. paper: the theft -------------------------------------------------
    const sleeper = (t, o = {}) => { this.beast.g.visible = true; this.ink('paper'); this.beast.un.uBoil.value = 0; this.beast.set(d => V(Math.sin(d * .04) * 14, -13 - d * .25, 52 + d), { jaw: .03, pitch: -.12, lid: .0, sway: t * .5, ...o }); };
    shot('abyss', 10, (t, k) => {
      this.abyss.visible = this.fish.visible = true; G.uSun.value.set(-.4, .7, -.6).normalize(); sleeper(t); const tip = this.beast.tip().add(V(0, -.9, 0)); this.hang(tip, .9, 1.7);
      this.fish.un.uC.value.copy(tip); this.fish.un.uRad.value = 9; this.fish.un.uFt.value = t; this.fish.un.uCa.value.set(1, .55, .32); this.fish.un.uCb.value.set(1, .86, .55); this.fish.un.uSz.value = .75;
      const e = ss(0, 1, k); this.cam(V(lerp(-9, 1, e), lerp(5, 0, e), lerp(-42, 2, e * .6 + k * .4)), V(0, lerp(-3, -1.5, e), 40), 46, lerp(-.06, 0, e)); this.view(LOOK.paper);
    }, { fade: t => 1 - ss(0, .5, t), bloom: 1.5 });
    shot('hook', 4, (t, k) => {
      this.abyss.visible = this.fish.visible = this.hook.visible = true; G.uSun.value.set(-.4, .7, -.6).normalize(); sleeper(t + 4); const yank = inQ(lin(1.05, 1.6, t)); const tip = this.beast.tip().add(V(0, -.9, 0)); const up = yank * 26; const lp = tip.clone().add(V(0, up + (t > .72 && t < 1.05 ? Math.sin((t - .72) * 30) * .15 : 0), 0));
      this.hang(lp, .9, 1.5); const h = lerp(16, .55, outBack(lin(0, .7, t))) + (t > .7 ? 0 : 0); this.hook.position.copy(lp).add(V(-.1, h + .45, 0)); this.hook.rotation.y = .4 + (1 - lin(0, .7, t)) * 4;
      this.fish.un.uC.value.copy(tip); this.fish.un.uRad.value = 9 + yank * 14; this.fish.un.uFt.value = 4 + t * (1 + yank * 3); this.fish.un.uSz.value = .75;
      this.cam(tip.clone().add(V(-3.5 + t, -1.5, -9 + t * .8)), tip.clone().add(V(0, .6 + up * .55, 0)), 48, .07, .12 * lin(.7, .8, t), t); this.view(LOOK.paper);
    }, { bloom: 1.5 });
    shot('eye', 6, (t, k) => {
      G.uSun.value.set(-.3, .6, -.7).normalize(); const op = outBack(lin(.35, .75, t)), lunge = inQ(lin(1.55, 2.4, t)); this.abyss.visible = true;
      this.beast.g.visible = true; this.ink('ink'); this.beast.un.uBoil.value = lin(.3, .8, t); this.beast.set(d => V(Math.sin(d * .04) * 14, -10 - d * .1, 52 + d - lunge * 40), { jaw: .06 + outBack(lin(1.5, 1.85, t)) * 1.0, pitch: .1 + .28 * lin(1.5, 1.9, t), lid: op * .62, pup: lerp(.62, .10, ss(.8, 1.05, t)), sway: t * 6 * lin(1.4, 1.6, t) });
      this.hang(V(0, -99, 0), .0); const ey = this.beast.eyes[0].getWorldPosition(V()); const p0 = ey.clone().add(V(1.0, .5, -8.5 + t)), e = ss(1.35, 1.7, t); this.abyss.position.z = 34 * e;
      this.cam(mixV(p0, V(3, -5, 1), e), mixV(ey, V(0, -7, 50), e), lerp(40, 62, e), lerp(-.14, .05, e), .05 + .7 * lin(1.5, 1.7, t), t); this.view(LOOK.paper, { uSkyA: '#0a2047', uSkyB: '#123763', uFogD: 60, uSpeed: e * .8, uInk: '#071430' });
    }, { bloom: .9, aber: t => lin(1.5, 2.2, t) * 1.2 });

    // ---- II. woodblock: open water -------------------------------------------
    shot('title', 9, (t, k) => {
      this.sea.visible = true; this.seaLook('wood'); this.ink('wood'); G.uAmp.value = 1.1; G.uSun.value.set(-.16, .2, -1).normalize(); const L = 3.6; // slow-mo through the apex
      const s = t < 1.0 ? .3 + t * 1.2 : t < 2.7 ? 1.5 + (t - 1.0) * .27 : 1.959 + (t - 2.7) * 1.0; const T = 20 + s; const z = lerp(-118, 26, s / 2.67); const j = lin(.38, 2.2, s), y = 4 * j * (1 - j);
      this.ride(T, { z, v: 54, wake: s < .4 ? 1 : 0, spray: s < .55 ? 1 : 0, pose: { hip: V(0, lerp(1.5, 1.25, j), -.4), lean: .4, side: .15, hl: V(1.5, 2.6 + .1 * Math.sin(t * 20), -.6), nod: -.25 }, thrust: 1.2 });
      const h0 = waveH(0, z); const by = Math.max(h0 + .4, 0) * (1 - Math.min(1, y * 6)) + y * 14.5 + lerp(.6, 1.5, j); const pos = V(lerp(-9, -1.5, k), by, z); this.boat.place(pos, { yaw: .10, pitch: lerp(.5, -.32, j) * (y > 0 ? 1 : .2), roll: .32 * Math.sin(j * 3.1), thrust: 1.3, t: Math.floor(T * 12) / 12, wind: V(.2, .1, -1) });
      this.sea.un.uBoat.value.x = -9; this.hang(this.boat.hook(T), .3); this.burst(0, V(-7.6, 0, -97), s - .36, 1.5, V(0, 1, .6)); const q = s - 1.55; this.beast.g.visible = q > 0;
      if (q > 0) { G.uBulge.value.set(-20, -112, 9 * ss(0, .4, q), 20); this.beast.set(d => V(-20 - d * .05, lerp(-34, 17, outQ(q / .8)) - d * .62, -112 + q * 30 - d * .75), { jaw: 1.0 * lin(.1, .6, q), pitch: .15, sway: T * 4 }); this.burst(1, V(-20, 2, -100), q - .05, 6); }
      this.cam(V(1.5, 2.4 + waveH(1.5, 8) * .4, 9), V(lerp(-6, -3, k), lerp(9, 13, ss(0, 1, k)), -60), 56, lerp(-.05, .03, k), .1, t);
      this.view(LOOK.wood, { uSunP: [.30, 1, 0, 0], uTitle: [0, .19, 1.62, ss(.15, .95, t)], uTitleMin: 420, uTitleCol: '#14213f', uSpeed: ss(3.0, 3.5, t) * .7 });
    });
    shot('hunt', 8, (t, k) => {
      this.sea.visible = true; this.seaLook('wood'); this.ink('wood'); G.uAmp.value = 1.25; G.uPath.value.set(7, .02, 2, .06); G.uSun.value.set(-.5, .34, -.75).normalize(); const T = 40 + t; const p = this.ride(T, { v: 58, pose: t > 1.0 && t < 2.1 ? back : low });
      const gap = lerp(46, 24, ss(0, 1, k)); const h = this.hunt(p.z - gap, T, { y: lerp(-2, 4, ss(0, .4, k)), jaw: .25 + .75 * Math.pow(Math.abs(Math.sin(t * 3.93)), 2), pitch: -.04 }); this.burst(0, V(h.x + 7, 0, h.z + 4), (t * 1.25) % 1, 3); this.burst(1, V(h.x - 7, 0, h.z + 4), (t * 1.25 + .5) % 1, 3);
      const a = lerp(-.5, .55, ss(0, 1, k)); this.cam(V(p.x + Math.sin(a) * 13, Math.max(waveH(p.x, p.z + 11) + 1.2, 1.4 + 1.2 * k), p.z + Math.cos(a) * 12), p.clone().add(V(0, 3.4, -9)), 58, .10 * Math.sin(t * 1.7), .22, t); this.view(LOOK.wood, { uSpeed: .35 });
    });
    shot('panels', 6, (t) => { // three boxes slam in, each its own medium
      const T = 60 + t; const slam = b => outBack(lin(b, b + .22, t)); const sk = .16; const n = V(1, sk, 0).normalize();
      const run = (T) => { this.reset(); this.sea.visible = true; G.uPath.value.set(5, .03, 2, .06); G.uSun.value.set(.5, .5, .6).normalize(); };
      // A: courier
      run(); this.seaLook('comic'); const look = t > .5; let p = this.ride(T, { v: 60, pose: look ? { ...back, yaw: 1.7, nod: -.3 } : { ...low, nod: -.8 }, spray: .6 }); let hd = this.boat.hd.getWorldPosition(V()).add(V(0, .32, 0));
      { const cp = hd.clone().add(look ? V(3.0, -.45, -.9) : V(1.5, -.55, 2.7)), dir = hd.clone().sub(cp).normalize(), rt = dir.clone().cross(V(0, 1, 0)); this.cam(cp, hd.clone().addScaledVector(rt, look ? .95 * ss(.62, .85, t) : .1), 36, .12, .05, t); } this.view(LOOK.comic, { uSpeed: .5 });
      // B: the eye
      if (t > .8) { run(); G.uT.value = T; this.ink('sumi'); this.sea.visible = false; this.beast.g.visible = true; this.beast.eu.uEyeC.value.set(1, .82, .2); this.beast.set(d => V(0, 0, -d), { jaw: .3, lid: .75, pup: .10 + .05 * Math.sin(t * 9), look: [.12 * Math.sin(t * 3), 0] }); const e = this.beast.eyes[1].getWorldPosition(V()); this.cam(e.clone().add(V(4.6, .3, 7.5 - t)), e.clone().add(V(.2, .1, 0)), 34, -.2, .1, t); const o = lerp(1.3, 0, slam(.8));
        this.view(LOOK.sumi, { uEdgeA: [n.x, n.y, -.235], uEdgeB: [-n.x, -n.y, -.245 + 0], uEdgeC: [0, 1, -9 + 0], uEdgeD: [0, -1, -.5 + o * 1.0], uGutter: 9 }); }
      // C: the lamp
      if (t > 1.6) { run(); this.seaLook('wood'); this.ink('wood'); p = this.ride(T, { v: 60, spray: .8, lampI: .7, pose: low }); this.hunt(p.z - 26, T, { y: 4, jaw: 1.05 }); const l = this.lamp.position; this.cam(l.clone().add(V(-3.3, .5, 3.2)), l.clone().add(V(1.9, .3, -4)), 44, .1, .12, t); const o = lerp(1.2, 0, slam(1.6)); this.view(LOOK.wood, { uEdgeA: [n.x, n.y, .27 + o], uGutter: 9 }); }
    });

    // ---- III. comic: the drowned city ----------------------------------------
    const city = () => { this.sea.visible = this.city.visible = true; this.seaLook('comic'); this.ink('comic'); G.uPath.value.set(...W.CITY_PATH); G.uAmp.value = .35; G.uSun.value.set(.6, .55, -.25).normalize(); this.sea.un.uFoam.value = .86; };
    shot('city', 10, (t, k) => {
      city(); const v = 78, z0 = 300; const T = 4 + t; const p = this.ride(T, { v, z0, pose: low, spray: .7 }); const cz = p.z - lerp(7.5, 11, ss(0, .7, k)); const sw = Math.sin(t * 1.4); const cx = pathX(cz) * .8 + p.x * .2 + sw * 2;
      const ddx = (pathX(p.z + 6) + pathX(p.z - 6) - 2 * p.x) / 36; this.cam(V(cx, lerp(9, 3.7, ss(0, .35, k)) + 2 * ss(.75, 1, k), cz), V(lerp(p.x, pathX(p.z + 40), .5), 4.4, p.z + 22), lerp(62, 78, ss(0, .5, k)), clamp(ddx * 38, -.4, .4), .18, t);
      const a = this.sfx[0]; if (t > .8 && t < 2.2) { a.visible = true; a.un.tT.value = this.tx?.vroom; const q = p.z + 17 + (t - .8) * 16; a.position.set(pathX(q) + 9.5, 9, q); a.rotation.set(0, Math.PI + .35, .1); a.scale.setScalar(outBack(lin(.8, 1.0, t)) * (1.0 + .03 * Math.sin(t * 50))); }
      this.view(LOOK.comic, { uSpeed: .55 });
    }, { aber: () => .5 });
    shot('drone', 6, (t, k) => {
      city(); const T = 9 + t, p = this.ride(T, { v: 66, z0: 120, pose: t > .8 ? back : low }); this.hunt(p.z - lerp(46, 23, ss(0, 1, k)), T, { y: lerp(-1, 3, k), hump: 3.5, jaw: .3 + .7 * ss(.55, .8, k), pitch: .1 });
      const a = lerp(.5, -.35, k); const c = this.E.cam; this.cam(V(p.x + 6, lerp(74, 46, ss(0, 1, k)), p.z - 20), V(p.x, 0, p.z - 9), 52, 0, .2, t); c.rotateZ(a); this.view(LOOK.comic, { uFogD: 200 });
    });
    shot('shoulder', 6, (t, k) => {
      city(); G.uSun.value.set(.55, .5, .5).normalize(); const T = 14 + t, p = this.ride(T, { v: 74, z0: 40, pose: back }); const h = this.hunt(p.z - lerp(34, 17, inQ(k)), T, { y: 7, hump: 6, jaw: .35 + .6 * ss(.45, .7, k), pitch: -.02, roll: .3 * Math.sin(t * 4) });
      this.burst(0, V(h.x + 11, 0, h.z + 5), (t * 1.4) % 1.2, 1.8); this.burst(1, V(h.x - 11, 0, h.z + 5), (t * 1.4 + .6) % 1.2, 1.8);
      const a = this.sfx[0]; if (t > .9) { a.visible = true; a.un.tT.value = this.tx?.skrr; a.position.set(h.x - 13, 19, h.z + 12); a.rotation.set(0, .25, -.14); a.scale.setScalar(outBack(lin(.9, 1.1, t)) * (1.15 + .05 * Math.sin(t * 60))); }
      this.cam(V(p.x + lerp(4.5, -3.5, k), 1.7 + k, p.z + 9.5), V(h.x * .4 + p.x * .6, 5.8, p.z - 10), 74, .16 * Math.sin(t * 2.3), .3, t); this.view(LOOK.comic, { uSunP: [0, 1, 0, 0], uSpeed: .6 });
    }, { aber: () => .5 });
    shot('leap', 9, (t, k) => {
      city(); G.uPath.value.set(0, .02, 0, .05); G.uPath.value.set(...W.CITY_PATH); const s = t < .8 ? t : t < 2.7 ? .8 + (t - .8) * .36 : 1.484 + (t - 2.7); const T = 20 + s; G.uT.value = T; const zt = 236, x0 = pathX(zt) + 1; // tower
      this.tower.visible = this.ramp.visible = true; G.uSun.value.set(.30, .55, .75).normalize(); this.ramp.position.set(x0, 5.5, zt + 34); this.ramp.rotation.set(-.42, 0, 0); this.city.visible = true;
      const z = zt - 8 + s * 66; const rampEnd = zt + 49, on = lin(zt + 18, rampEnd, z), f = Math.max(0, z - rampEnd) / 66; let y = on < 1 ? .6 + on * 13.4 : 14 + 22 * f - 21 * f * f; 
      this.boat.visible = true; const Tq = Math.floor(T * 12) / 12; const air = lin(rampEnd, rampEnd + 10, z); this.boat.pose(air > 0 ? { hip: V(0, 1.75, -.35), lean: .15, twist: .5, yaw: 1.5 * air, hl: V(1.6, 2.9 + .2 * Math.sin(Tq * 20), -.7), fl: V(.42, .8, -.9), fr: V(-.42, .9, .1) } : low); const pos = V(lerp(x0, 5, ss(rampEnd, rampEnd + 70, z)), y, z);
      this.boat.place(pos, { pitch: air > 0 ? lerp(.42, -.2, ss(0, 1, f * 1.1)) : .42 * lin(0, .2, on), roll: .5 * ss(0, .8, f), yaw: .1 * f, thrust: 1.3, t: Tq, wind: V(.1, .1 - f * .5, -1) }); this.hang(this.boat.hook(T), .3); this.spray.visible = air < .2; this.spray.un.uB.value.copy(pos); this.spray.un.uGrd.value = 0; this.spray.un.uV.value = 66;
      const hit = s - .62; this.tower.boom.set(x0, 22, zt - 4, Math.max(0, hit)); const hz = zt - 34 + s * 50; this.beast.g.visible = true; this.beast.set(d => V(x0 + Math.sin(d * .06) * 5, lerp(8, 23, ss(.1, .9, s)) - d * .32 + Math.sin(d * .1 - T * 3) * 2, hz - d * .9), { jaw: .2 + .95 * lin(.5, .8, s), pitch: .1, sway: T * 4, roll: .2 * Math.sin(T * 2) });
      this.burst(0, V(x0, 2, zt - 4), hit, 6); this.burst(1, V(x0, 30, zt + 6), hit, 3, V(0, .3, 1)); const a = this.sfx[0]; if (hit > 0 && t < 3.1) { a.visible = true; a.un.tT.value = this.tx?.krak; a.position.set(x0 + 9, 34, zt + 44); a.rotation.set(0, .05, .12); a.scale.setScalar(outBack(lin(0, .1, hit)) * (1.35 + .1 * hit)); }
      this.cam(V(lerp(3, 7, k), lerp(4, 9, ss(.2, .7, k)), zt + lerp(80, 108, ss(.1, 1, k))), mixV(V(x0 + 6, lerp(9, 22, ss(.15, .6, k)), zt + 34), pos.z < zt + 76 ? pos : V(6, 20, zt + 76), .42 * (1 - ss(.72, .9, k))), 62, lerp(.12, -.10, k), .15 + 1.2 * Math.max(0, 1 - Math.abs(hit - .06) * 8), t);
      this.view(LOOK.comic, { uSunP: [0, 1, 0, 0], uImpact: hit > 0 && hit < .10 ? 1 : 0, uSunCol: '#ffe14d', uSpeed: hit > 0 ? .4 : .7 });
    }, { aber: () => .4 });

    // ---- IV. woodblock: the great wave ----------------------------------------
    shot('greatwave', 7, (t, k) => {
      this.barrel.visible = this.sea.visible = true; this.seaLook('wood'); G.uAmp.value = .8; const T = 30 + t; G.uT.value = T; const B = this.barrel.un; B.uR.value = lerp(27, 31, k); B.uLip.value = lerp(1.7, 2.75, ss(0, 1, k)); B.uZ0.value = -190; B.uZ1.value = 230; B.uPk.value.set(18, 105, 0, 0); B.uFing.value = 1.25; G.uSun.value.set(-.6, .5, -.3).normalize(); this.sea.un.uCtr.value.set(0, 0, 0);
      const z = lerp(-40, 78, k), a = .55 - .2 * Math.sin(k * 3), R = B.uR.value; const x = Math.cos(-1.5708 + a) * R * 1.12, y = R - Math.cos(a) * R + 1.0; this.boat.visible = true; this.boat.pose(low); this.boat.place(V(x, y, z), { roll: a * .85, pitch: .05 + .1 * Math.sin(t * 5), thrust: 1.3, t: Math.floor(T * 12) / 12 }); this.boat.root.scale.setScalar(2.2); this.boat.root.updateMatrixWorld(true); this.hang(this.boat.hook(T), .3, 2.2); this.spray.visible = true; this.spray.un.uB.value.set(x, y, z); this.spray.un.uGrd.value = 0; this.spray.un.uV.value = 41; this.spray.un.uAm.value = .9;
      this.rain.visible = true; const r = this.rain.un; r.uKind.value = 1; r.uW.value = .28; r.uBox.value = 130; r.uC.value.set(-30, 45, 20); r.uSpd.value = 16; r.uWind.value.set(-.8, -.6, .1); r.uCol.value.set(.97, .93, .84);
      this.cam(V(lerp(-74, -58, k), lerp(6, 9, k), lerp(122, 128, k)), V(lerp(-10, -6, k), 25, 20), 48, .02, .1, t); this.view(LOOK.wave, { uSunP: [0, 1, 0, 0] });
    });
    shot('tube', 12, (t, k) => {
      this.barrel.visible = true; this.seaLook('wood'); this.ink('wood'); const T = 34 + t; G.uT.value = T; const v = 62, z = v * t, B = this.barrel.un, R = 15; B.uR.value = R; B.uLip.value = lerp(2.85, 3.3, k); B.uZ0.value = z - 150; B.uZ1.value = z + 330; B.uPk.value.set(0, 1e5, 0, 0); B.uFing.value = 1; G.uSun.value.set(-.75, .32, .5).normalize();
      const a = .15 + .75 * Math.sin(t * 1.55), ph = -1.5708 + a; const at = (a, r = 0) => V(Math.sin(a) * (R - r) * 1.12, R - Math.cos(a) * (R - r), 0); const bp = at(a, .9); bp.z = z; const punch = t - 3.75;
      this.boat.visible = true; this.boat.pose(t > 1.4 && t < 2.6 ? back : low); this.boat.place(bp, { roll: a * .95, yaw: .25 * Math.cos(t * 1.55), pitch: .04, thrust: 1.3, t: Math.floor(T * 12) / 12 }); this.hang(this.boat.hook(T), .5); this.spray.visible = true; this.spray.un.uB.value.copy(bp); this.spray.un.uGrd.value = 0; this.spray.un.uV.value = v; this.spray.un.uAm.value = .8;
      const gap = lerp(-34, -6, ss(.05, .6, k)) + 30 * Math.max(0, punch) * 0; const out = ss(0, .8, punch); this.beast.g.visible = punch > -.12; B.uShad.value = ss(.4, .9, t);
      this.beast.set(d => { const q = z + gap + 12 - d; const A = 1.55 + .5 * Math.sin(d * .045 - t * 2.4) - out * Math.exp(-d / 20) * .4, rr = -(9.5 - 13 * out * Math.exp(-d / 16)); const w = at(A, rr); return V(w.x, w.y, q); }, { jaw: .2 + .9 * out, sway: T * 4, yaw: -.9 * out, roll: .4, pitch: 0 });
      if (punch > -.1) this.burst(0, V(...at(1.45, 1).toArray().slice(0, 2), z + 4), punch, 4, V(-1.4, 0, .6));
      const o = lerp(Math.PI * .86, Math.PI * 2.06, ss(.28, .74, k)); const D = lerp(11, 13, k); const ca = at(a * .55, 5.0); this.cam(V(ca.x + Math.sin(o) * -3.2 - 1.5, ca.y + 1.2, z - Math.cos(o) * D), V(lerp(bp.x, 3, .4), bp.y + 3.2, z + Math.cos(o) * 4), 78, -a * .42 * Math.cos(o), .16, t); this.view(LOOK.wood, { uSunP: [.2, 1, 0, 0], uFog: fog('#f3e2c0', .0045), uFogD: 40, uSpeed: .4 });
    }, { fade: t => ss(4.45, 4.8, t), fadeCol: '#f3e6c8' });

    // ---- V. sonar: held under --------------------------------------------------
    shot('sonar', 11, (t, k) => {
      this.canyon.visible = true; const T = 50 + t; G.uT.value = T; const pz = -40 + t * 13, p = V(14 * Math.sin(pz * .02), lerp(6, -13, outQ(t / 2.4)) + 24 * inQ(lin(3.2, 4.4, t)), pz);
      this.boat.visible = true; this.boat.pose({ hip: V(0, 1.6, -.6), lean: .3, hl: V(.6, 2.2, .3) }); this.boat.place(p, { pitch: lerp(-.8, .05, ss(0, 1.6, t)) + .9 * ss(3.1, 3.6, t), roll: .5 * Math.sin(t * 1.3), yaw: .2, thrust: t > 3.1 ? 1.4 : .25, t: T * .4, wind: V(.2, .6, -.7), len: 3 }); this.hang(this.boat.hook(T * .4), .5);
      const ping = t % 1.6; const an = t * .62 + 2.2; this.beast.g.visible = true; this.beast.un.uBoil.value = 0; this.beast.set(d => { const a = an - d * .0215, R = lerp(38, 17, k) + d * .07; return V(p.x + Math.sin(a) * R, p.y + 3 + 7 * Math.sin(a * 2 + 1) - d * .03, p.z + Math.cos(a) * R); }, { jaw: .25 + .7 * ss(.7, .95, k), pitch: 0, sway: T });
      { const s = this.beast.un.uSide.value; const f = this.beast.un.uSp.value[0].clone().sub(this.beast.un.uSp.value[1]).normalize(); s.copy(V(0, 1, 0).cross(f).normalize()); const mm = this.beast; mm.head.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(s, f.clone().cross(s), f)); mm.head.updateMatrixWorld(true); }
      this.rain.visible = true; const r = this.rain.un; r.uKind.value = 1; r.uW.value = .16; r.uBox.value = 60; r.uC.value.copy(p); r.uSpd.value = 7; r.uWind.value.set(.05, 1, 0); r.uCol.value.set(1, 1, 1);
      const o = lerp(-.7, .8, k); this.cam(p.clone().add(V(Math.sin(o) * lerp(50, 62, k), lerp(20, 30, k), -Math.cos(o) * lerp(50, 62, k))), p.clone().add(V(0, 1, 6)), 56, .06, .05, t); this.view(LOOK.sonar, { uPing: [p.x, p.y, p.z, ping * 115] });
    }, { bloom: 1.5, vig: .5, fade: t => Math.max(1 - lin(0, .25, t), 0), fadeCol: '#f3e6c8' });

    // ---- VI. ink: the storm ----------------------------------------------------
    const storm = (T, amp = 4.2) => { this.sea.visible = this.rain.visible = true; this.seaLook('sumi'); this.ink('sumi'); G.uAmp.value = amp; G.uT.value = T; G.uSun.value.set(.5, .55, .5).normalize(); this.sea.un.uFoam.value = .76; const r = this.rain.un; r.uKind.value = 0; r.uW.value = .035; r.uLen.value = 3.4; r.uBox.value = 80; r.uSpd.value = 95; r.uWind.value.set(.4, -1, -.55); r.uCol.value.set(.97, .97, .97); };
    shot('storm', 9, (t, k) => {
      const T = 71 + t; storm(T); G.uSun.value.set(-.35, .5, .8).normalize(); const p = this.ride(T, { v: 44, pose: t > 1.2 && t < 2.3 ? back : low, lampI: .5 }); this.burst(0, V(p.x, p.y - 1, p.z - 3), t - .02, 2.4, V(0, 1, 1)); this.hunt(p.z - lerp(58, 34, k), T, { y: 9, hump: 9, jaw: .3 + .7 * Math.abs(Math.sin(t * 3)), pitch: .1 }); this.rain.un.uC.value.copy(p);
      const cz = p.z + lerp(-2, 9, k), cx = p.x + lerp(21, 17, k); this.cam(V(cx, Math.max(p.y + lerp(1.5, 7, k), waveH(cx, cz) + lerp(1.6, 3, k), waveH((cx + p.x) / 2, (cz + p.z) / 2) + 2.2), cz), p.clone().add(V(-1, 3.4, -3 - 5 * k)), 58, -.12 + .1 * k, .25, t);
      const fl = [.5, 1.7, 2.9].map(q => t - q).find(q => q > 0 && q < .28); this.view(LOOK.sumi, { uBolt: fl !== undefined ? .3 + t * .2 : 0 });
    });
    shot('arch', 7, (t, k) => {
      const T = 82 + t; storm(T, 2.6); const p = this.ride(T, { v: 50, pose: { ...low, nod: -1.1, lean: .7 }, lampI: .5 }); this.rain.un.uC.value.copy(p); const c = V(p.x, -6, p.z + 26 - 26 * k); const adv = t * .62 + .12; this.beast.g.visible = true; this.beast.un.uSide.value.set(0, 0, 1);
      this.beast.set(d => { const a = Math.PI * adv - d * .0333; return V(c.x + Math.cos(a) * 31, c.y + Math.sin(a) * 35, c.z + Math.sin(a * .5) * 4); }, { jaw: .7, pitch: 0, sway: T * 3 }); { const f = this.beast.un.uSp.value[0].clone().sub(this.beast.un.uSp.value[1]).normalize(), s = V(0, 0, 1); this.beast.head.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(s, f.clone().cross(s), f)); this.beast.head.updateMatrixWorld(true); }
      const e = Math.PI * adv; this.burst(0, V(c.x + 31, 0, c.z), t + .1, 5); if (e > 2.9) this.burst(1, V(c.x - 31, 0, c.z), (e - 2.95) / 1.95, 7); const cz = p.z - lerp(17, 12, k); this.cam(V(p.x + 3 * Math.sin(t), Math.max(p.y + 1.4, waveH(p.x, cz) + 1.5), cz), V(p.x, lerp(9, 14, ss(0, .6, k)), p.z + 20), 76, .08 * Math.sin(t * 2), .3, t);
      const fl = [.3, 1.6].map(q => t - q).find(q => q > 0 && q < .3); this.view(LOOK.sumi, { uBolt: fl !== undefined ? .5 + t * .2 : 0, uSpeed: .4, uSpeedC: [0, -.12] });
    });
    shot('maw', 4, (t, k) => { // from behind the teeth
      const T = 90 + t; storm(T, 1.8); const p = this.ride(T, { v: 52, pose: back, lampI: .6 }); this.rain.un.uC.value.copy(p); const h = this.hunt(p.z - lerp(27, 17.5, k), T, { y: 5, hump: 5, jaw: lerp(.72, .36, inQ(k)), pitch: .10 }); const c = this.beast.head.localToWorld(V(0, .3, -1.5)); this.cam(c, p.clone().add(V(0, 3.4, 0)), 88, .05 * Math.sin(t * 8), .12, t); this.view(LOOK.sumi, { uFogD: 30 });
    }, { aber: () => .8 });

    // ---- VII. every medium at once, then the end of the sea ----------------------
    shot('strobe', 8, (t, k) => { // one unbroken camera move, one style per beat
      const i = Math.min(7, Math.floor(t / BEAT + 1e-4)); const st = ['comic', 'sonar', 'wood', 'bit', 'sumi', 'comic', 'night', 'dusk'][i]; const T = 100 + t; this.sea.visible = true; G.uPath.value.set(9, .024, 4, .055); G.uAmp.value = 1.1; G.uSun.value.set(.25, .22, 1).normalize(); this.seaLook(SEA[st] ? st : st === 'bit' ? 'sumi' : 'wood'); this.ink(BINK[st] ? st : 'ink'); if (st === 'sonar') this.beast.un.uBoil.value = 0;
      const p = this.ride(T, { v: 84, z0: -7000, pose: k > .5 ? back : low, lampI: .4 }); this.hunt(p.z - lerp(30, 19, k), T, { y: 5, hump: 3, jaw: .55 + .35 * Math.sin(t * 7.85), pitch: -.08 }); const o = lerp(2.75, .35, ss(0, 1, k)); this.cam(V(p.x + Math.sin(o) * lerp(13, 11, k), 3.4 + 3 * Math.sin(k * 3.14), p.z + Math.cos(o) * lerp(17, 12, k)), p.clone().add(V(0, 3.4, -4)), 70, .16 * Math.sin(t * 2), .3, t);
      this.view(LOOK[st], { uSpeed: st === 'sonar' || st === 'bit' ? 0 : .8, uPing: [p.x, p.y, p.z, (t % .4) * 200 + 20], ...(st === 'night' ? { uSunP: [.17, 0, .9, 1] } : {}) });
    }, { aber: t => (t >= 1.2 && t < 1.6 ? 0 : .6) });
    const EDGE = 0; const fall = () => { this.sea.visible = true; this.seaLook('dusk'); this.ink('dusk'); G.uEdge.value = EDGE; G.uAmp.value = .7; G.uSun.value.set(0, .10, 1).normalize(); };
    const flight = s => { const f = s; return V(0, 2 + 15 * f - 5.2 * f * f, EDGE + 4 + f * 27); };
    shot('edge', 10, (t, k) => {
      fall(); const s = t < 1.5 ? (t - 1.5) * 1.0 : (t - 1.5) * .34; const T = 130 + t * .8; G.uT.value = T; const run = s < 0; const z = run ? s * 62 + 4 : 0; let p;
      if (run) p = this.ride(T, { z, v: 62, pose: low, lift: .4 }); else { p = flight(s); this.boat.visible = true; this.boat.pose({ hip: V(0, 1.75, -.4), lean: .2, hl: V(1.5, 2.6, .2), hr: V(-1.4, 2.7, -.2), nod: -.2, fl: V(.42, .9, -.8), fr: V(-.42, .95, 0) }); this.boat.place(p, { pitch: lerp(.38, 0, ss(0, 1, s)), roll: -.15 * s, thrust: .9, t: Math.floor(t * 12) / 12 * .6, wind: V(.15, .1, -1) }); this.hang(this.boat.hook(t * .5), .4); }
      const bs = t - 2.15; const bz = bs < 0 ? p.z - lerp(52, 30, t / 2.15) : 0; if (bs < 0) this.hunt(bz, T, { y: 2, jaw: .5, pitch: .1 }); else { const q = bs * .43; this.beast.g.visible = true; const hp = u => V(0, -3 + 25 * u - 6 * u * u, -24 + u * 30); this.beast.set(d => { const a = q - d / 34; const w = a > 0 ? hp(a) : V(0, -3 + a * 9 + Math.sin(d * .09 - t * 2) * 2, -24 + a * 34); return w; }, { jaw: lerp(.4, 1.1, lin(0, .8, q)), pitch: .1, sway: t * 3 }); this.burst(0, V(0, 0, -16), bs * .7, 7); }
      const e = ss(.36, .62, k); this.cam(mixV(V(lerp(9, 6, k), 5.5, -46 + t * 8), V(54, 6, 34), e), mixV(V(0, 4, 40), V(0, 9, 12), e), lerp(64, 52, e), lerp(.08, -.03, e), .12, t); this.view(LOOK.dusk, { uSunP: [.26, .8, 0, 0], uFog: fog('#ffb25e', .0065), uSpeed: run ? .5 : 0 });
    });
    shot('turn', 7, (t, k) => { // she stops running
      fall(); this.sea.visible = false; const s = .85 + t * .10; const p = flight(s); G.uT.value = 140 + t * .4; const thr = ss(1.55, 1.85, t), wind = ss(.9, 1.5, t); const Tq = Math.floor(t * 12) / 12; this.boat.visible = true; const hold = mixV(mixV(V(-.25, 2.3, .55), V(-1.05, 2.9, .75), wind), V(.15, 3.3, -1.55), thr);
      this.boat.pose({ hip: V(0, 1.62, -.5), lean: lerp(lerp(.05, .25, wind), -.32, thr), twist: lerp(Math.PI * .55, Math.PI * .86, wind), yaw: .35, nod: lerp(.25, -.05, wind), hl: V(.45, 2.0, .35).lerp(V(.5, 2.7, -1.4), wind), hr: hold, fl: V(-.4, .72, -1.1), fr: V(.4, .72, -.1) }); this.boat.place(p, { pitch: .05, roll: .12, thrust: .2, t: Tq * .7, wind: V(.35, .25, -1), len: 4.2 });
      const fly = Math.max(0, t - 1.78); const hw = this.boat.root.localToWorld(hold.clone().add(V(0, -.35, 0))); this.hang(hw.add(V(0, fly * 7 - fly * fly * 3, -fly * 16)), 1.1, .8); this.beast.g.visible = true; this.beast.set(d => V(-6 + Math.sin(d * .05) * 6, p.y - 7 - d * .5, p.z - 34 + t * 2.4 - d * .8), { jaw: 1.05, pitch: .3, sway: t * 3, pup: .12 });
      const hd = this.boat.hd.getWorldPosition(V()); this.cam(V(p.x + lerp(4.6, 5.6, k), hd.y + .2, p.z + lerp(4.4, 5.6, k)), hd.clone().add(V(-1.2, -.1, -4.0)), 46, -.05, .04, t); this.view(LOOK.dusk, { uSunP: [0, .8, 0, 0], uSkyA: '#e2543f', uSkyB: '#7a2a5e', uSkyC: '#2a1d57' });
    }, { bloom: 1.5 });
    shot('return', 5, (t, k) => {
      fall(); this.sea.visible = false; G.uT.value = 145 + t; this.beast.g.visible = true; const o = V(0, 0, 60); this.beast.set(d => V(Math.sin(d * .05) * 6, -d * .5, 60 - d * .8), { jaw: lerp(1.05, .35, ss(.5, 1, k)), pitch: .2, sway: t * 1.5, pup: lerp(.1, .55, ss(.55, .8, k)) }); const tip = this.beast.tip().add(V(0, -.75, 0)); const u = lin(0, 1.35, t); const from = tip.clone().add(V(4, -7, 34)); const l = mixV(from, tip, u); l.y += 9 * 4 * u * (1 - u) * .7; this.lamp.visible = true; this.hang(l, 1.2, 1.5); this.lamp.rotation.set(u * 14 * (1 - .0), u * 5, 0); if (u >= 1) this.lamp.rotation.set(0, 0, .25 * Math.sin((t - 1.35) * 16) * Math.exp(-(t - 1.35) * 3));
      const e = ss(.35, 1, u); this.cam(mixV(l.clone().add(V(2.5, 1.2, 7)), tip.clone().add(V(4.5, .6, 15)), e), mixV(l, tip.clone().add(V(0, -3.2, -3)), e), 52, lerp(.3, 0, e), .05, t); this.view(LOOK.dusk, { uSunP: [0, .8, 0, 0], uSkyA: '#e2543f', uSkyB: '#7a2a5e', uSkyC: '#2a1d57', uSpeed: .5 * (1 - e) });
    }, { bloom: 1.6 });

    // ---- VIII. colour comes back --------------------------------------------------
    shot('bloom', 7, (t, k) => {
      this.sea.visible = false; this.ink('dusk'); G.uT.value = 150 + t; G.uSun.value.set(.35, .6, .75).normalize(); this.beast.g.visible = true; const f = Math.pow(lin(.1, 2.0, t), 1.7) * .8; this.beast.set(d => V(Math.sin(d * .06 + 1) * d * .22, -d * .34 + Math.sin(d * .08 - t * 2) * d * .10, -d * .92), { jaw: lerp(.35, .06, ss(0, .5, k)), pitch: .10, sway: t, pup: .55, lid: lerp(.6, .75, k) }); const tip = this.beast.tip().add(V(0, -.75, 0)); this.hang(tip, 1.3, 1.7); this.beast.un.uFlood.value.set(tip.x, tip.y, tip.z, f * 130); this.beast.un.uBoil.value = 1 - ss(.1, .5, k);
      const o = lerp(.55, -.75, ss(0, 1, k)), D = lerp(20, 40, ss(0, 1, k)); this.cam(V(Math.sin(o) * D, lerp(9, 15, k), 14 + Math.cos(o) * D), V(0, lerp(7, 3, k), lerp(6, -10, k)), 54, lerp(-.08, .04, k), .03, t); const m = ss(.02, .55, k), pur = { uSkyA: '#6a46b4', uSkyB: '#44308c', uSkyC: '#22185a' }; const a = LOOK.dusk, n = LOOK.night; const a0 = { uSkyA: '#e2543f', uSkyB: '#7a2a5e', uSkyC: '#2a1d57' }; const mx = q => '#' + (m < .5 ? C(a0[q]).lerp(C(pur[q]), m * 2) : C(pur[q]).lerp(C(n[q]), m * 2 - 1)).getHexString();
      this.view(LOOK.night, { uSkyA: mx('uSkyA'), uSkyB: mx('uSkyB'), uSkyC: mx('uSkyC'), uSunP: [0, 0, m, 0] });
    }, { bloom: 1.7 });
    const home = (t, o = {}) => { // she rides on its brow
      this.sea.visible = true; this.seaLook('night'); G.uAmp.value = .45; G.uT.value = 160 + t; G.uSun.value.set(.10, .20, 1).normalize(); this.sea.un.uGlow.value = .9; this.sea.un.uFoam.value = .9; const v = 17, z = v * t; this.beast.g.visible = true; this.ink('dusk'); this.beast.un.uBoil.value = 0; this.beast.un.uFlood.value.set(0, 0, z, 999);
      const dv = o.dive || 0; this.beast.set(d => V(Math.sin(d * .045 - t * .8) * d * .16, 1.6 + Math.sin(t * 1.6) * .5 - 2.5 * Math.min(1, d / 18) + Math.sin(d * .10 - t * 2) * 5.2 * Math.min(1, d / 34) - dv * (1 - d / 160), z - d), { jaw: .07, pitch: .02 - dv * .02, sway: t * .7, pup: .34, lid: .62 }); this.sea.un.uBst.value.set(0, 0, z, .8);
      const H = this.beast.head; const bp = H.localToWorld(V(0, 8.0, -4.6)); this.boat.visible = true; this.boat.pose({ hip: V(0, 1.02, -.3), lean: -.05, nod: -.12, yaw: .25 * Math.sin(t * .8), hl: V(.55, .95, -.5), hr: V(-.35, 1.15, .45), fl: V(.35, .75, .75), fr: V(-.35, .75, .65) }); this.boat.root.scale.setScalar(1.35); this.boat.place(bp, { pitch: .03, thrust: 0, t: t * .45, wind: V(.2, -.05, -1), flap: .6, len: 3.2 }); const tip = this.beast.tip().add(V(0, -.75, 0)); this.hang(tip, 1.2, 1.7); return { tip, z, bp };
    };
    shot('home', 14, (t, k) => {
      const { tip, z, bp } = home(t); this.fish.visible = true; const F = this.fish.un; F.uMode.value = 1; F.uC.value.set(0, 0, z - 30); F.uRad.value = 17; F.uFt.value = t; F.uSz.value = 1.5; F.uCa.value.set(1, .72, .35); F.uCb.value.set(.55, 1, .92); F.uEmF.value = .55;
      const o = lerp(-.35, -2.55, ss(0, 1, k)), D = lerp(34, 46, Math.sin(k * 3.14)); this.cam(V(Math.sin(o) * D, lerp(5, 17, ss(.2, 1, k)), z + 4 + Math.cos(o) * D), V(0, lerp(8, 11, k), z + lerp(4, 10, k)), 50, 0, .02, t); this.view(LOOK.night);
    }, { bloom: 1.6 });
    shot('sink', 9, (t, k) => { // back down to where it began
      const e = inQ(lin(0, 2.2, t)); const { tip } = home(5.6 + t, { dive: 0 }); const w = ss(.42, .60, k); this.cam(tip.clone().add(V(lerp(-8, 0, ss(0, .7, k)), lerp(3, 0, k), lerp(19, 6.5, ss(0, .75, k)))), tip, 48, 0, .01, t); this.boat.visible = true; this.view(LOOK.night);
      if (k > .22) { this.reset(); this.abyss.visible = this.fish.visible = true; G.uSun.value.set(-.4, .7, -.6).normalize(); sleeper(t); const tp = this.beast.tip().add(V(0, -.9, 0)); this.hang(tp, .9, 1.7); const F = this.fish.un; F.uC.value.copy(tp); F.uRad.value = 9; F.uFt.value = t; F.uCa.value.set(1, .55, .32); F.uCb.value.set(1, .86, .55); F.uSz.value = .75; this.cam(tp.clone().add(V(0, 0, lerp(-7, -17, ss(.22, 1, k)))), tp, 48);
        const r = lerp(-.75, 1.4, ss(.22, .72, k)); this.view(LOOK.paper, { uEdgeA: [0, -1, -r + .0], uRag: 1 }); }
    }, { bloom: 1.6, fade: t => ss(2.9, 3.6, t) });
    this.cuts = cuts;
    // each shot's median heading, so the sky's wrap-around seam always sits behind the camera
    this.E.w ??= 1920; this.E.h ??= 1080; const v = this.E.view; this.E.view = () => {}; this.sfxReady = false;
    for (const c of cuts) { this.reset(); const L = (c.b1 - c.b0) * BEAT; c.draw(L * .5, .5); const d = this.E.cam.getWorldDirection(V()); c.az = Math.atan2(d.x, d.z); }
    delete this.E.view; this.E.w = this.E.h = undefined;
  }
  at(t) { t = ((t % this.total) + this.total) % this.total; const c = this.cuts.find(c => t < c.b1 * BEAT - 1e-6) || this.cuts[this.cuts.length - 1]; return [c, t - c.b0 * BEAT]; }
  render(t) {
    const [c, lt] = this.at(t); this.az = c.az; G.uClock.value = t; this.reset(); this.E.begin();
    // keep the ocean grid under the camera: shots may run anywhere along z
    const view = this.E.view; this.E.view = (l) => { const p = this.E.cam.position, d = this.E.cam.getWorldDirection(V()); if (c.name !== 'greatwave') this.sea.un.uCtr.value.set(p.x + d.x * 18, 0, p.z + d.z * 18); view.call(this.E, l); };
    c.draw(lt, lt / ((c.b1 - c.b0) * BEAT)); delete this.E.view;
    this.E.end({ bloom: c.bloom ?? .9, vig: c.vig ?? .22, fade: c.fade?.(lt) ?? 0, fadeCol: c.fadeCol, aber: c.aber?.(lt) ?? 0 });
  }
}
