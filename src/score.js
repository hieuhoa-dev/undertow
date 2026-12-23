// The soundtrack, synthesised offline from oscillators and noise. It reads the cut list, so
// every section restarts its bar on the edit and hits land on the picture.
const SR = 44100, TAIL = 4;
// Rendered as five overlapping reels at once (each offline context gets its own thread), then summed and limited.
export async function renderScore(cuts, BEAT, total) {
  const st = n => cuts.find(c => c.name === n).b0 * BEAT, marks = [0, st('title'), st('drone'), st('greatwave'), st('storm'), st('edge'), total], N = Math.ceil(total * SR);
  const reels = await Promise.all(marks.slice(1).map((e, i) => reel(cuts, BEAT, marks[i], e)));
  const out = new AudioBuffer({ length: N, numberOfChannels: 2, sampleRate: SR });
  for (let c = 0; c < 2; c++) { const d = out.getChannelData(c); reels.forEach((r, i) => { const s = r.getChannelData(c), o = Math.round(marks[i] * SR); for (let j = 0; j < s.length && o + j < N; j++) d[o + j] += s[j]; }); for (let j = 0; j < N; j++) d[j] = Math.tanh(d[j] * 1.45) * .93; for (let j = 0; j < 2000; j++) d[N - 1 - j] *= j / 2000; }
  return out;
}
function reel(cuts, BEAT, W0, W1) {
  const X = new OfflineAudioContext(2, Math.ceil((W1 - W0 + TAIL) * SR), SR), out = t => t < W0 - 1e-4 || t >= W1 - 1e-4;
  const at = {}; cuts.forEach(c => at[c.name] = [c.b0 * BEAT, c.b1 * BEAT]);
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const noise = X.createBuffer(1, SR * 3, SR); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
  const master = X.createGain(); master.gain.value = .60; const comp = X.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .14; master.connect(comp); comp.connect(X.destination);
  const ir = X.createBuffer(2, SR * 2.6, SR); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (rnd() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
  const verb = X.createConvolver(); verb.buffer = ir; const vg = X.createGain(); vg.gain.value = .5; verb.connect(vg); vg.connect(master);
  const G = (v, to = master) => { const g = X.createGain(); g.gain.value = v; g.connect(to); return g; };
  const bus = { drum: G(.95), bass: G(.52), lead: G(.5), pad: G(.42), fx: G(.75) }; const send = (n, v) => { const g = X.createGain(); g.gain.value = v; n.connect(g); g.connect(verb); };
  send(bus.lead, .35); send(bus.pad, .7); send(bus.fx, .45); send(bus.drum, .06);
  const env = (p, t, a, d, v, s = .0001) => { p.setValueAtTime(.0001, t); p.linearRampToValueAtTime(v, t + a); p.exponentialRampToValueAtTime(Math.max(s, .0001), t + a + d); };
  const osc = (type, f, t, dur, v, to, { a = .003, f1, det = 0, flt, q = 1 } = {}) => { if (out(t)) return; t -= W0; const o = X.createOscillator(), g = X.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); o.detune.value = det; env(g.gain, t, a, dur, v); let n = o; if (flt) { const l = X.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(flt[0], t); l.frequency.exponentialRampToValueAtTime(flt[1], t + dur); l.Q.value = q; o.connect(l); n = l; } n.connect(g); g.connect(to); o.start(t); o.stop(t + a + dur + .05); };
  const nz = (t, dur, v, to, { type = 'bandpass', f = 1000, f1, q = 1, a = .002 } = {}) => { if (out(t)) return; t -= W0; const s = X.createBufferSource(), b = X.createBiquadFilter(), g = X.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + a + dur); b.Q.value = q; env(g.gain, t, a, dur, v); s.connect(b); b.connect(g); g.connect(to); s.start(t, rnd() * 2); s.stop(t + a + dur + .05); };
  const mtof = m => 440 * 2 ** ((m - 69) / 12);
  const kick = (t, v = 1) => { osc('sine', 165, t, .26, .95 * v, bus.drum, { f1: 42 }); nz(t, .012, .4 * v, bus.drum, { type: 'highpass', f: 2500 }); };
  const snare = (t, v = 1) => { nz(t, .15, .55 * v, bus.drum, { f: 2100, q: .5 }); osc('triangle', 230, t, .09, .45 * v, bus.drum, { f1: 150 }); };
  const hat = (t, v = 1, d = .03) => nz(t, d, .17 * v, bus.drum, { type: 'highpass', f: 8200 });
  const taiko = (t, v = 1, p = 1) => { osc('sine', 118 * p, t, .55, .9 * v, bus.drum, { f1: 52 * p }); nz(t, .07, .35 * v, bus.drum, { f: 420, q: .7 }); osc('sine', 61 * p, t, .5, .35 * v, bus.fx); };
  const crash = (t, v = 1) => { nz(t, 1.5, .30 * v, bus.fx, { type: 'highpass', f: 4200 }); };
  const boom = (t, v = 1) => { osc('sine', 95, t, 1.5, .95 * v, bus.fx, { f1: 26 }); nz(t, .7, .4 * v, bus.fx, { type: 'lowpass', f: 900, f1: 80 }); };
  const whoosh = (t, d, v = 1, up = true) => nz(t, .12, .42 * v, bus.fx, { f: up ? 300 : 3600, f1: up ? 4200 : 220, q: 1.1, a: d });
  const roar = (t, d = 1.1, v = 1) => { if (out(t)) return; t -= W0; const s = X.createBufferSource(), sh = X.createWaveShaper(), g = X.createGain(), b1 = X.createBiquadFilter(), b2 = X.createBiquadFilter(); const cv = new Float32Array(257); for (let i = 0; i < 257; i++) cv[i] = Math.tanh((i / 128 - 1) * 4); sh.curve = cv; b1.type = b2.type = 'bandpass'; b1.Q.value = 2.5; b2.Q.value = 3; b1.frequency.setValueAtTime(260, t); b1.frequency.linearRampToValueAtTime(620, t + d * .3); b1.frequency.linearRampToValueAtTime(180, t + d); b2.frequency.setValueAtTime(900, t); b2.frequency.linearRampToValueAtTime(1500, t + d * .3); b2.frequency.linearRampToValueAtTime(600, t + d); s.buffer = noise; s.loop = true; const ng = X.createGain(); ng.gain.value = .35; s.connect(ng); ng.connect(sh); for (const [f, dt] of [[62, 0], [67, 9], [93, -14]]) { const o = X.createOscillator(), l = X.createOscillator(), lg = X.createGain(), og = X.createGain(); o.type = 'sawtooth'; o.detune.value = dt; o.frequency.setValueAtTime(f * .8, t); o.frequency.linearRampToValueAtTime(f * 1.9, t + d * .28); o.frequency.exponentialRampToValueAtTime(f * .55, t + d); l.frequency.value = 27 + dt; lg.gain.value = 22; l.connect(lg); lg.connect(o.frequency); og.gain.value = .5; o.connect(og); og.connect(sh); o.start(t); l.start(t); o.stop(t + d + .1); l.stop(t + d + .1); } sh.connect(b1); sh.connect(b2); b1.connect(g); b2.connect(g); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.85 * v, t + d * .14); g.gain.setValueAtTime(.85 * v, t + d * .5); g.gain.exponentialRampToValueAtTime(.001, t + d); g.connect(bus.fx); s.start(t); s.stop(t + d + .1); };
  // plucked string: Karplus-Strong rendered to a buffer, pitched per note
  const ksCache = {}; const pluck = (t, m, v = 1, bright = .5, len = .9, to = bus.lead) => { if (out(t)) return; t -= W0; const k = m + '_' + bright; if (!ksCache[k]) { const f = mtof(m), N = Math.round(SR / f), L = SR * 1.4 | 0, b = X.createBuffer(1, L, SR), d = b.getChannelData(0); const r = new Float32Array(N); let lp = 0; for (let i = 0; i < N; i++) { lp += bright * ((rnd() * 2 - 1) - lp) * 1.4; r[i] = lp; } let p = 0; for (let i = 0; i < L; i++) { const q = (p + 1) % N; d[i] = r[p]; r[p] = .9965 * (r[p] * .52 + r[q] * .48); p = q; } ksCache[k] = [b, f * N / SR]; } const s = X.createBufferSource(), g = X.createGain(); s.buffer = ksCache[k][0]; s.playbackRate.value = ksCache[k][1]; g.gain.setValueAtTime(.85 * v, t); g.gain.setTargetAtTime(0, t + len * .5, len * .25); s.connect(g); g.connect(to); s.start(t); s.stop(t + len + .5); };
  const bell = (t, m, v = 1, d = 2) => { const f = mtof(m); [[1, 1], [2.76, .4], [5.4, .18]].forEach(([r, a]) => osc('sine', f * r, t, d / Math.sqrt(r), .28 * a * v, bus.lead, { a: .004 })); };
  const pad = (t, d, ms, v = 1, c = [500, 1400]) => !out(t) && ms.forEach((m, i) => [-7, 6].forEach(dt => { const T = t; { const t = T - W0; const o = X.createOscillator(), g = X.createGain(), l = X.createBiquadFilter(), p = X.createStereoPanner(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = dt + i; l.type = 'lowpass'; l.frequency.setValueAtTime(c[0], t); l.frequency.linearRampToValueAtTime(c[1], t + d * .6); l.frequency.linearRampToValueAtTime(c[0], t + d); p.pan.value = dt / 12; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.12 * v, t + Math.min(1.2, d * .35)); g.gain.setValueAtTime(.12 * v, t + d * .75); g.gain.linearRampToValueAtTime(.0001, t + d); o.connect(l); l.connect(g); g.connect(p); p.connect(bus.pad); o.start(t); o.stop(t + d); } }));
  const reese = (t, m, d, v = 1, c = 700) => { [-11, 9].forEach(dt => osc('sawtooth', mtof(m), t, d, .30 * v, bus.bass, { det: dt, flt: [c, 160], q: 5, a: .006 })); osc('sine', mtof(m), t, d, .5 * v, bus.bass, { a: .006 }); };
  const stab = (t, ms, v = 1) => ms.forEach(m => { osc('sawtooth', mtof(m), t, .22, .13 * v, bus.lead, { flt: [3800, 500], a: .008 }); osc('square', mtof(m) * 1.004, t, .18, .06 * v, bus.lead, { flt: [2600, 500] }); });
  const siren = (t, f0, f1, d, v) => osc('triangle', f0, t, d, v, bus.fx, { f1, a: d * .4 });

  // D in-scale: D Eb G A C - dark and island-like. Ending opens to D major pentatonic.
  const RIFF = [62, null, 63, 62, 69, null, 67, 63, 62, null, 57, 60, 62, 63, null, 67], B8 = [38, 38, null, 38, 41, null, 38, 39, 38, null, 38, 36, 33, null, 36, 37];
  const groove = (name, { from = 0, to, drums = 1, bass = 1, lead = 1, tr = 0, dense = false, oct = 0 } = {}) => {
    const [a, b] = at[name]; const E = to !== undefined ? a + to : b; for (let i = 0; ; i++) { const t = a + from + i * BEAT / 4; if (t > E - .02) break; const s = i % 16, bar = Math.floor(i / 16);
      if (drums) { if ([0, 10].includes(s) || (dense && [3, 6].includes(s))) kick(t, drums); if (s === 4 || s === 12) snare(t, drums); if ([7, 9, 15].includes(s)) snare(t, .22 * drums); if (i % 2 === 0) hat(t, s % 4 === 2 ? 1.1 : .6, s % 8 === 6 ? .09 : .03); else if (dense) hat(t, .4); if (s === 0 || s === 6 || (dense && s === 11)) taiko(t, .45 * drums, s ? 1.25 : 1); if (bar % 2 === 1 && s > 11) taiko(t, .4 * drums, 1.6 - (s - 11) * .13); }
      if (i % 2 === 0) { const j = (i / 2) % 16, bn = B8[j], ln = RIFF[(j + (bar >> 1) * 0) % 16]; if (bass && bn) reese(t, bn + tr, BEAT * .46, bass, 520 + 500 * ((j * 5) % 7) / 7); if (lead && ln) { pluck(t, ln + tr + oct, .8 * lead, .55, .5); if (j % 4 === 0) pluck(t, ln + tr + oct - 12, .5 * lead, .4, .5); } } } };
  const hit = (t, v = 1) => { kick(t, v); boom(t, .7 * v); crash(t, .9 * v); };

  // I. abyss
  let [a, b] = at.abyss; pad(0, at.eye[0] + .3, [38, 45, 50], .9, [160, 480]); nz(.05, at.eye[1], .035, bus.fx, { type: 'lowpass', f: 420, a: 1.2 });
  [[.3, 74], [1.1, 81], [1.5, 79], [2.3, 75], [2.7, 74], [3.5, 69]].forEach(([t, m]) => bell(t, m, .8)); [.6, 1.9, 3.1].forEach(t => pluck(t, 50, .5, .25, 1.2));
  for (let i = 0; i < 16; i++) { const t = .4 + i * .23 + rnd() * .1; osc('sine', 500 + rnd() * 500, t, .07, .035, bus.fx, { f1: 1500 + rnd() * 600 }); }
  a = at.hook[0]; whoosh(a, .5, .4, false);[.70, .82].forEach((q, i) => { bell(a + q, 98 - i * 3, 1.0, .7); bell(a + q, 91, .6, .5); }); whoosh(a + 1.0, .42, 1.0); siren(a + 1.0, 200, 1500, .5, .15);
  a = at.eye[0]; boom(a + .34, .6);[.05, .8, 1.15].forEach(q => { osc('sine', 58, a + q, .2, .8, bus.fx, { f1: 38 }); osc('sine', 52, a + q + .16, .2, .6, bus.fx, { f1: 36 }); }); bell(a + .85, 63, .6, .6); roar(a + 1.45, 1.0, 1.15); whoosh(a + 1.5, .85, .9); for (let i = 0; i < 8; i++) taiko(a + 1.6 + i * .1, .25 + i * .08, 1.4 - i * .05);
  // II. open water
  a = at.title[0]; hit(a, 1.15); stab(a, [50, 57, 62, 69], 1.6); groove('title', { drums: .85, lead: .9 }); whoosh(a + .1, .7, .7); siren(a + 1.0, 900, 260, 1.4, .06); roar(a + 2.45, 1.0, .8); boom(a + 2.2, .8);
  a = at.hunt[0]; crash(a); groove('hunt', { dense: true }); roar(a + 1.9, 1.1, .7); [1.2, 2.0, 2.8].forEach(q => { nz(a + q, .05, .7, bus.fx, { f: 1700, q: 1 }); taiko(a + q, .8, .9); });
  a = at.panels[0];[0, .8, 1.6].forEach((q, i) => { hit(a + q, .8); stab(a + q, [[50, 57, 62], [51, 58, 63], [55, 62, 67]][i], 1.6); whoosh(a + q + .5, .25, .35); });
  // III. city
  a = at.city[0]; hit(a, .9); groove('city', { dense: true, oct: 12 }); siren(a + .7, 130, 420, .6, .3);[.5, 1.4, 2.3, 3.2].forEach(q => whoosh(a + q, .22, .55, false));
  groove('drone', { drums: .7, lead: .7, tr: 5 }); whoosh(at.drone[0], .3, .7, false);
  a = at.shoulder[0]; crash(a, .8); groove('shoulder', { dense: true, tr: 5, oct: 12 }); roar(a + .85, 1.2, 1); siren(a + .9, 2100, 2900, .5, .05);
  a = at.leap[0]; groove('leap', { to: .62, dense: true, tr: 7 }); whoosh(a + .2, .4, .8); hit(a + .62, 1.4); roar(a + .7, 1.6, 1); for (let i = 0; i < 22; i++) { const t = a + .7 + Math.pow(rnd(), 1.5) * 2; nz(t, .06 + rnd() * .1, .22 * (1 - (t - a) / 3.6), bus.fx, { f: 300 + rnd() * 1600, q: 1.5 }); } pad(a + .8, 2.2, [50, 57, 63, 67], .8, [500, 2600]); taiko(a + 2.7, 1); taiko(a + 3.0, 1.1, .9); kick(a + 3.3, 1); snare(a + 3.4, 1);
  // IV. wave
  a = at.greatwave[0]; hit(a, 1); nz(a, 1.2, .30, bus.fx, { type: 'lowpass', f: 300, f1: 1800, a: 1.6 }); pad(a, 2.9, [38, 50, 57, 63], 1.3, [300, 2200]); for (let i = 0; i < 7; i++) { taiko(a + i * BEAT, .7 + i * .05, i % 2 ? 1.2 : .9); if (i > 3) taiko(a + i * BEAT + BEAT / 2, .5, 1.4); }[62, 63, 67, 69, 72, 74, 75].forEach((m, i) => pluck(a + i * BEAT, m, 1, .6, .8));
  a = at.tube[0]; crash(a); groove('tube', { dense: true, to: 3.65 }); nz(a, 3.6, .11, bus.fx, { f: 700, f1: 1500, q: .6, a: .3 }); whoosh(a + 2.4, .7, .6); hit(a + 3.72, 1.2); roar(a + 3.72, 1.0, 1.2); nz(a + 3.8, .5, .7, bus.fx, { type: 'lowpass', f: 5000, f1: 300, a: .7 });
  // V. sonar
  [a, b] = at.sonar; pad(a, b - a + .2, [26, 38, 39], 1.1, [130, 330]); for (let t = a; t < b - .4; t += 1.6) { osc('sine', 1244, t, 1.3, .30, bus.fx, { a: .002 }); osc('sine', 1244, t + .4, 1, .09, bus.fx); } for (let t = a + .4; t < b - .3; t += .8) { osc('sine', 60, t, .18, .85, bus.fx, { f1: 40 }); osc('sine', 54, t + .17, .18, .6, bus.fx, { f1: 38 }); } osc('sawtooth', 70, a + 1.4, 1.6, .2, bus.fx, { f1: 48, flt: [500, 120], a: .4 }); whoosh(b - 1.2, 1.15, 1.1); siren(b - 1.2, 110, 880, 1.1, .16);
  // VI. storm
  a = at.storm[0]; hit(a, 1.2); nz(a, at.maw[1] - a, .10, bus.fx, { type: 'highpass', f: 2600, a: .1 }); groove('storm', { dense: true, tr: 0 });[.5, 1.7, 2.9].forEach(q => { nz(a + q, .9, .55, bus.fx, { type: 'lowpass', f: 3000, f1: 90 }); }); roar(a + 2.2, 1.1, .8);
  a = at.arch[0]; crash(a); groove('arch', { dense: true, tr: 1 }); whoosh(a + .1, 1.3, .8);[.3, 1.6].forEach(q => nz(a + q, .9, .5, bus.fx, { type: 'lowpass', f: 3000, f1: 90 })); boom(a + 1.9, 1);
  a = at.maw[0]; roar(a, 1.6, 1.25); for (let i = 0; i < 8; i++) taiko(a + i * BEAT / 2, .5 + i * .06, 1.5 - i * .07); pad(a, 1.6, [39, 45, 51], 1, [300, 1800]);
  // VII. strobe: a different band every beat
  a = at.strobe[0];[62, 63, 67, 69, 70, 72, 74, 75].forEach((m, i) => { const t = a + i * BEAT; kick(t, 1.1); snare(t + BEAT / 2, .8); hat(t + BEAT / 4, 1); hat(t + BEAT * .75, 1); reese(t, m - 24, BEAT * .9, 1, 900); const w = i % 8; if (w === 1) osc('sine', 1244, t, .35, .3, bus.fx); else if (w === 3) [0, 1, 2, 3].forEach(k => osc('square', mtof(m + 12 + [0, 7, 12, 19][k]), t + k * .09, .08, .12, bus.lead)); else if (w === 2 || w === 7) [0, 7, 12].forEach(k => pluck(t, m + k, 1, .7, .4)); else if (w === 6) [0, 7, 12].forEach(k => bell(t, m + k, .8, .5)); else stab(t, [m, m + 7, m + 12], 1.5); });
  // the edge: drums drop out exactly when the hull leaves the water
  a = at.edge[0]; groove('edge', { to: 1.5, dense: true, tr: 7 }); whoosh(a + .7, .8, .9); const te = at.turn[1]; crash(a + 1.5, 1); osc('sine', 80, a + 1.5, 1.6, .7, bus.fx, { f1: 30 }); nz(a + 1.6, te - a - 1.6, .06, bus.fx, { f: 500, f1: 900, q: .7, a: .6 }); pad(a + 1.55, 2.6, [50, 57, 62, 64], .9, [300, 1300]); roar(a + 2.5, 1.5, .5);
  [[1.9, 74], [2.5, 76], [3.1, 69]].forEach(([q, m]) => pluck(a + q, m, .8, .4, 1.4));
  a = at.turn[0]; pad(a, 3.0, [43, 50, 59, 62], 1, [300, 1500]);[[0, 71], [.4, 74], [.8, 76], [1.2, 78], [1.6, 81]].forEach(([q, m]) => pluck(a + q, m, .9, .4, 1.4)); osc('sine', 56, a + .3, .2, .7, bus.fx, { f1: 38 }); osc('sine', 56, a + 1.1, .2, .7, bus.fx, { f1: 38 }); whoosh(a + 1.62, .2, .9, false);
  a = at.return[0]; pad(a, 1.5, [45, 52, 57, 61], .9, [400, 2400]); for (let i = 0; i < 7; i++) bell(a + i * .17, [81, 83, 86, 88, 90, 93, 95][i], .35, .5); bell(a + 1.35, 98, 1.2, 2.5); bell(a + 1.35, 86, .9, 2.5); bell(a + 1.37, 93, .8, 2);
  // VIII. home
  a = at.bloom[0]; boom(a, .7); crash(a, .5); const end = at.sink[1];[[0, [38, 50, 57, 62, 66]], [2.8, [43, 50, 59, 62, 66]], [6.0, [47, 54, 59, 62, 69]], [8.4, [45, 52, 57, 61, 66]], [10.6, [38, 45, 50, 57, 66]]].forEach(([q, c], i, l) => pad(a + q, Math.min((l[i + 1]?.[0] ?? 12.4) - q + .5, end - a - q - .02), c, 1.15, [500, 2100]));
  const AR = [62, 69, 74, 76, 78, 76, 74, 69]; for (let i = 0; a + i * BEAT / 2 < at.sink[0] + 1.2; i++) { const t = a + .1 + i * BEAT / 2; pluck(t, AR[i % 8] + (i % 32 > 23 ? -2 : 0), .42, .3, .9); if (t > at.home[0] - .1) { if (i % 8 === 0) { kick(t, .5); taiko(t, .45); } if (i % 8 === 4) nz(t, .12, .14, bus.drum, { f: 1800, q: .6 }); if (i % 2 === 1) hat(t, .35); if (i % 8 === 5) kick(t, .35); } }
  a = at.home[0];[[0, 81], [.8, 78], [1.2, 76], [1.6, 74], [2.4, 76], [3.2, 78], [4.0, 81], [4.4, 83], [4.8, 86]].forEach(([q, m]) => { pluck(a + q, m, .95, .45, 1.6); bell(a + q, m, .32, 1.6); }); osc('sine', 150, a + 2.2, 1.6, .18, bus.fx, { f1: 230, a: .7 }); osc('sine', 225, a + 2.3, 1.5, .08, bus.fx, { f1: 340, a: .7 });
  a = at.sink[0]; whoosh(a + .7, .9, .4, false); bell(a + 1.6, 74, .7); bell(a + 2.2, 69, .6); bell(a + 2.8, 62, .5);
  return X.startRendering();
}
