// Player: pre-warms every shot, then drives film time from the audio clock (or the wall clock when silent).
import { Film, BEAT } from './film.js';
import { renderScore } from './score.js';
const $ = i => document.getElementById(i), canvas = $('c');
let film; try { film = new Film(canvas); } catch (e) { console.error(e); $('err').hidden = false; $('intro').hidden = true; throw e; }
await Promise.all([document.fonts.load('80px Bangers'), document.fonts.load('80px "Dela Gothic One"')]).catch(() => { }); film.type(); window.film = film;

let scale = 1, t = 0, playing = false, sound = false, last = 0, src = null, ctx = null, t0 = 0, buf = null, cut = null;
const POSTER = 8 + 2.74;
function fit() { // hold a cinematic frame on any window, letterboxing tall ones
  const W = innerWidth, H = innerHeight, a = Math.min(2.39, Math.max(16 / 9, W / H)); const w = Math.min(W, H * a), h = w / a; canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  const dpr = Math.min(devicePixelRatio || 1, 2), cap = Math.min(1, Math.sqrt(2.6e6 / (w * h * dpr * dpr))); film.E.size(Math.max(2, Math.round(w * dpr * cap * scale)), Math.max(2, Math.round(h * dpr * cap * scale)));
}
const draw = () => film.render(t);
if (!location.search.includes('test')) {
  // compile every shader and upload every mesh before the first frame, so no cut hitches
  film.E.size(256, 144); const n = film.cuts.length; for (let i = 0; i < n; i++) { const c = film.cuts[i]; for (const k of [.1, .5, .9]) film.render((c.b0 + (c.b1 - c.b0) * k) * BEAT); $('go').textContent = `Inking frames ${Math.round((i + 1) / n * 100)}%`; await new Promise(r => setTimeout(r)); }
}
const score = location.search.includes('test') ? null : renderScore(film.cuts, BEAT, film.total).then(b => buf = b).catch(e => console.warn('score', e));
fit(); t = POSTER; draw(); addEventListener('resize', () => { fit(); if (!playing) draw(); });
$('go').disabled = false; $('go').textContent = 'Play with sound'; $('mute0').hidden = false; window.ready = true;

const stopSrc = () => { if (src) { src.onended = null; try { src.stop(); } catch { } src = null; } };
function startSrc() { stopSrc(); if (!sound || !playing || !buf || !ctx) return; src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(ctx.destination); t0 = ctx.currentTime + .03 - t; src.start(ctx.currentTime + .03, t % film.total); }
async function setSound(on) { sound = on; $('sndi').style.opacity = on ? 1 : .15; $('snd').setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on'); if (!on) return stopSrc(); try { ctx ??= new AudioContext(); await ctx.resume(); } catch { return; } if (!buf) await score; if (sound) startSrc(); }
function setPlay(on) { playing = on; $('ppi').setAttribute('d', on ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4l13 8-13 8z'); $('pp').setAttribute('aria-label', on ? 'Pause' : 'Play'); last = performance.now(); on ? startSrc() : stopSrc(); if (on) requestAnimationFrame(tick); wake(); }
let acc = 0, cnt = 0;
function tick(now) {
  if (!playing) return; const dt = (now - last) / 1000; last = now;
  if (src) t = Math.max(0, ctx.currentTime - (ctx.outputLatency || 0) - t0); else t += Math.min(dt, .1);
  if (t >= film.total) { if (src) t0 += film.total; t -= film.total; }
  const c = film.at(t)[0]; if (dt < .25) { acc += dt; cnt++; }
  if (c !== cut) { cut = c; if (cnt > 25) { const ms = acc / cnt * 1000; const s = ms > 24 ? Math.max(.45, scale * .82) : ms < 17.2 && scale < 1 ? Math.min(1, scale * 1.06) : scale; if (Math.abs(s - scale) > .02) { scale = s; fit(); } acc = cnt = 0; } } // resize only on a cut
  draw(); if (document.activeElement !== $('seek') || !seeking) $('seek').value = t / film.total * 1000; requestAnimationFrame(tick);
}
let seeking = false, idle; const wake = () => { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => playing && !seeking && document.body.classList.add('idle'), 2200); };
const begin = s => { $('intro').hidden = true; $('bar').hidden = false; t = 0; playing = true; setPlay(true); setSound(s); };
$('go').onclick = () => begin(true); $('mute0').onclick = () => begin(false);
$('pp').onclick = () => setPlay(!playing); $('snd').onclick = () => setSound(!sound);
$('fs').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch?.(() => { });
$('seek').oninput = e => { seeking = true; t = Math.min(e.target.value / 1000 * film.total, film.total - .01); stopSrc(); if (!playing) draw(); }; $('seek').onchange = () => { seeking = false; startSrc(); wake(); };
canvas.onclick = () => $('intro').hidden && setPlay(!playing); addEventListener('pointermove', wake);
addEventListener('keydown', e => { if (!$('intro').hidden) return; const k = e.key.toLowerCase(); if (k === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); setPlay(!playing); } else if (k === 'm') setSound(!sound); else if (k === 'f') $('fs').click(); else if (e.target.id !== 'seek' && (k === 'arrowleft' || k === 'arrowright')) { t = (t + (k === 'arrowleft' ? -3 : 3) + film.total) % film.total; startSrc(); if (!playing) draw(); } wake(); });
let was = false; document.addEventListener('visibilitychange', () => { if (document.hidden) { was = playing; if (playing) setPlay(false); } else if (was) setPlay(true); });
