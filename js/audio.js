// Klang: Klavierton wird berechnet (keine Sample-Dateien nötig), dazu das Metronom
let ctx, out, broke, still = 0, lastT = -1;
const buffers = new Map();
export const now = () => performance.now() / 1000;

export function audio() {
  if (!ctx) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* nur Safari: Ton auch bei Stummschalter */ }
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    // Siri, Anruf oder Kopfhörerwechsel halten den Ton an, manchmal ohne dass die Seite verschwindet
    ctx.onstatechange = () => { if (ctx.state === 'running' || document.hidden) return; ctx.resume().catch(() => {}); setTimeout(() => ctx.state !== 'running' && !document.hidden && broke?.(), 500); };
    addEventListener('touchend', () => ctx.state !== 'running' && ctx.resume().catch(() => {}), { passive: true });
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    out = ctx.createGain(); out.gain.value = 0.9;
    const rev = ctx.createConvolver(), wet = ctx.createGain(), n = ctx.sampleRate * 1.1;
    const ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { lp += ((Math.random() * 2 - 1) - lp) * (.55 - .42 * i / n); d[i] = lp * Math.exp((-6.5 * i) / n) * (i < 400 ? i / 400 : 1); } }
    rev.buffer = ir; wet.gain.value = 0.16;
    out.connect(comp); out.connect(rev); rev.connect(wet); wet.connect(comp); comp.connect(ctx.destination);
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return ctx;
}
/** Wird gerufen, wenn der Ton stehen bleibt und nicht von allein zurückkommt */
export const onBreak = (f) => (broke = f);
/** Einmal je Sekunde: Läuft die Audio-Uhr wirklich? Manche iPhones melden „läuft“ und stehen trotzdem */
export function pulse() {
  if (!ctx || ctx.state !== 'running') return; still = ctx.currentTime === lastT ? still + 1 : 0; lastT = ctx.currentTime;
  if (still === 2) ctx.suspend().then(() => ctx.resume()).catch(() => {}); else if (still === 5) { still = 0; broke?.(); }
}
/** Verzögerung der Tonausgabe in Sekunden, zum Beispiel bei Bluetooth-Kopfhörern */
export const outLag = () => { const x = ctx?.outputLatency; return x > .04 && x < 2 ? Math.min(.35, x) : 0; };
/** Zeit der Seite → Zeit der Audio-Uhr */
const at = (t) => (t ? Math.max(ctx.currentTime, ctx.currentTime + t - now()) : ctx.currentTime);

/**
 * Ein Klavierton: Saiten mit leicht gespreizten Obertönen, Anschlagpunkt bei einem Achtel der Saite,
 * zwei bis drei verstimmte Saiten je Taste (Schwebung), schneller und langsamer Ausklang, Hammer und Holz.
 * Stärke und Ausklang der Obertöne sind an Messungen eines echten Flügels angelehnt: oben fast nur der Grundton, unten kaum Grundton,
 * langer zweiter Ausklang. Gerechnet wird mit 24 kHz, darüber hat ein Klavierton nichts Hörbares: halber Speicher, halbe Rechenzeit.
 */
let sound = 'fluegel';
export const setSound = (s) => { if (s !== sound) { sound = s; for (const k of buffers.keys()) if (typeof k === 'number') buffers.delete(k); } };
/** Freispielbare Klänge: [Obertöne, Ausklang, Anschlag] */
const EXTRA = {
  spieluhr: { h: [[1, 1], [3.98, .35], [6.9, .12], [2, .1]], life: 1.5, up: 12 },
  epiano: { h: [[1, 1], [2, .16], [3, .05], [7.02, .1, .12], [14, .04, .06]], life: 2.6, trem: 4.6 },
  orgel: { h: [[.5, .35], [1, 1], [1.5, .3], [2, .55], [3, .28], [4, .3], [6, .1]], life: 40, soft: .02 },
  cembalo: { h: Array.from({ length: 22 }, (_, i) => [i + 1, (i % 2 ? .8 : 1) / (1 + i * .22)]), life: 1.1, bright: 1 },
};
function other(midi) {
  const X = EXTRA[sound], sr = ctx.sampleRate, f = 440 * 2 ** ((midi + (X.up || 0) - 69) / 12), len = Math.floor(sr * 3.2), buf = ctx.createBuffer(2, len, sr), D = [buf.getChannelData(0), buf.getChannelData(1)], life = X.life * 2 ** ((60 - midi) / 30);
  for (const [r, amp, q] of X.h) { const w = (2 * Math.PI * f * r) / sr; if (f * r > sr * .44) continue; const k = Math.exp(-1 / (sr * (q || life / (X.bright ? 1 + r * .1 : 1)))); let e = amp, c = 2 * Math.cos(w), a = 0, b = -Math.sin(w); for (let i = 0; i < len; i++) { const p = X.trem ? .22 * Math.sin((2 * Math.PI * X.trem * i) / sr) : 0; D[0][i] += a * e * (1 - p); D[1][i] += a * e * (1 + p); const n = c * a - b; b = a; a = n; e *= k; } }
  let max = 0; for (const d of D) for (let i = 0; i < len; i += 2) max = Math.max(max, Math.abs(d[i])); const at = Math.floor(sr * (X.soft || .002));
  for (const d of D) for (let i = 0; i < len; i++) { d[i] *= (sound === 'orgel' ? .3 : .45) / max; if (i < at) d[i] *= i / at; if (i > len - 3000) d[i] *= (len - i) / 3000; }
  buffers.set(midi, buf); return buf;
}
function tone(midi) {
  if (buffers.has(midi)) return buffers.get(midi);
  if (EXTRA[sound]) return other(midi);
  const sr = 24000, f = 440 * 2 ** ((midi - 69) / 12), len = Math.floor(sr * Math.max(2, Math.min(7.5, 8 - (midi - 40) * .1)));
  const buf = ctx.createBuffer(2, len, sr), D = [buf.getChannelData(0), buf.getChannelData(1)];
  const B = 0.00012 * 2 ** ((midi - 48) / 9), life = 4.2 * 2 ** ((48 - midi) / 20), slope = 0.16 + Math.max(0, midi - 45) * 0.0088, thin = 10 ** (-Math.max(0, Math.min(20, (midi - 60) * 1.02)) / 20), ground = Math.max(.1, Math.min(1, (midi - 21) / 24)), pan = Math.max(-1, Math.min(1, (midi - 62) / 30));
  const strings = midi < 45 ? [[-.25, .5], [.25, .5]] : [[-.55, .36], [.1, .34], [.6, .3]]; // Verstimmung in Cent, Anteil
  let seed = midi * 7919; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1; // gleiche Taste, gleicher Klang
  for (let h = 1; h <= 22; h++) {
    const fh = f * h * Math.sqrt(1 + B * h * h); if (fh > Math.min(sr * .44, 9000)) break;
    const amp = Math.exp(-(h - 1) * slope) * (.25 + .75 * Math.abs(Math.sin((Math.PI * h) / 7.6))) / Math.sqrt(h) * (h === 1 ? ground : thin);
    if (amp < .0015) continue;
    const quick = life * .16 / (1 + .06 * h), long = life / (1 + .12 * h), end = Math.min(len, Math.floor(sr * long * Math.max(1, Math.log(amp * .28 / 2e-5)))), k1 = Math.exp(-1 / (sr * quick)), k2 = Math.exp(-1 / (sr * long));
    strings.forEach(([ct, g], si) => {
      const w = (2 * Math.PI * fh * 2 ** (ct / 1200)) / sr, c = 2 * Math.cos(w), ph = rnd() * .6; let a = Math.sin(ph), b = Math.sin(ph - w), e1 = .72, e2 = .28;
      const side = pan * .28 + (si - (strings.length - 1) / 2) * .16, gl = amp * g * (1 - side), gr = amp * g * (1 + side), L = D[0], R = D[1];
      for (let i = 0; i < end; i++) { const x = a * (e1 + e2); L[i] += x * gl; R[i] += x * gr; const n = c * a - b; b = a; a = n; e1 *= k1; e2 *= k2; }
    });
  }
  let max = 0; for (const d of D) for (let i = 0; i < len; i += 3) max = Math.max(max, Math.abs(d[i]));
  // Hammer: kurzes, dumpfes Geräusch, in der Höhe deutlicher
  for (const d of D) { let lp = 0, lp2 = 0; const n = Math.floor(sr * .05), k = .05 + (midi - 36) * .003; for (let i = 0; i < n; i++) { lp += (rnd() - lp) * k; lp2 += (lp - lp2) * .3; d[i] += lp2 * max * (.5 + (midi - 36) * .012) * Math.exp(-i / (sr * .008)); } }
  const at = Math.floor(sr * (midi < 60 ? .003 : .0015));
  for (const d of D) for (let i = 0; i < len; i++) { d[i] *= .55 / max; if (i < at) d[i] *= i / at; if (i > len - 9000) d[i] *= (len - i) / 9000; }
  buffers.set(midi, buf);
  return buf;
}
/** Töne vorab berechnen, einer nach dem anderen, damit nichts ruckelt */
export function warm(midis) {
  audio(); const todo = [...new Set(midis)].filter((m) => !buffers.has(m)); todo.splice(0, 3).forEach(tone);
  const next = () => { const m = todo.shift(); if (m === undefined) return; tone(m); setTimeout(next, 8); }; setTimeout(next, 30);
}

const active = new Set();
export function playNote(midi, { t = 0, dur = 0.6, vel = 0.8 } = {}) {
  audio();
  const src = ctx.createBufferSource(), g = ctx.createGain(), lp = ctx.createBiquadFilter(), start = at(t);
  // leise klingt nicht nur leiser, sondern auch weicher
  lp.type = 'lowpass'; lp.Q.value = .3; lp.frequency.value = Math.min(16000, 250 + 450 * Math.max(0, Math.min(1, (72 - midi) / 36)) + 440 * 2 ** ((midi - 69) / 12) * (1.6 + 9.5 * vel * vel));
  src.buffer = tone(midi);
  g.gain.setValueAtTime(vel, start);
  g.gain.setValueAtTime(vel, start + dur);
  g.gain.setTargetAtTime(0, start + dur, midi < 55 ? .075 : .05); // Dämpfer: Bass klingt länger nach
  src.connect(lp); lp.connect(g); g.connect(out); src.start(start); src.stop(start + dur + 0.45);
  const h = { stop() { try { g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, ctx.currentTime, 0.03); src.stop(ctx.currentTime + 0.15); } catch { /* schon zu Ende */ } } };
  active.add(h); src.onended = () => active.delete(h);
  return h;
}
export const stopAll = () => { active.forEach((h) => h.stop()); active.clear(); };

/** Für eigene Klänge (Begleitband): Puffer abspielen, Zeit wie bei playNote */
export function playBuffer(make, key, { t = 0, vel = .8, dur = 0 } = {}) {
  audio(); const id = 'x:' + key; let b = buffers.get(id); if (!b) { const [l, r = l] = make(ctx.sampleRate); b = ctx.createBuffer(2, l.length, ctx.sampleRate); b.getChannelData(0).set(l); b.getChannelData(1).set(r); buffers.set(id, b); }
  const src = ctx.createBufferSource(), g = ctx.createGain(), s = at(t); src.buffer = b; g.gain.setValueAtTime(vel, s); if (dur) g.gain.setTargetAtTime(0, s + dur, .03); src.connect(g); g.connect(out); src.start(s); if (dur) src.stop(s + dur + .25);
  const h = { stop() { try { g.gain.cancelScheduledValues(0); g.gain.setTargetAtTime(0, ctx.currentTime, .02); src.stop(ctx.currentTime + .1); } catch { /* schon zu Ende */ } } }; active.add(h); src.onended = () => active.delete(h); return h;
}

/** Klick oberhalb 5 kHz: stört die Tonerkennung nicht */
export function click(t = 0, strong = false) {
  audio();
  const o = ctx.createOscillator(), g = ctx.createGain(), s = at(t);
  o.frequency.value = strong ? 7200 : 5600;
  g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(strong ? 0.5 : 0.3, s + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0008, s + 0.045);
  o.connect(g); g.connect(ctx.destination); o.start(s); o.stop(s + 0.05);
  const h = { stop() { try { o.stop(); } catch { /* schon zu Ende */ } } };
  active.add(h); o.onended = () => active.delete(h);
}
let hushMic = null; export const onChime = (f) => (hushMic = f);
export function chime(good = true) {
  const t = now(); hushMic?.(.9);
  (good ? [72, 76, 79, 84] : [64, 60]).forEach((m, i) => playNote(m, { t: t + i * 0.09, dur: 0.35, vel: 0.35 }));
}

/** Kurzer Antwortton: steigt mit der Serie, bei Fehlern weich und tief */
export function ding(ok, n = 1) {
  const S = [72, 74, 76, 79, 81, 84, 86, 88, 91], i = Math.min(n - 1, 5), t = now(); hushMic?.(.35);
  (ok ? [S[i], S[i + 2]] : [57, 53]).forEach((m, k) => playNote(m, { t: t + k * .08, dur: ok ? .16 : .2, vel: ok ? .32 : .3 }));
}

/** Applaus aus vielen kleinen Klatschern, leise genug fürs Wohnzimmer */
export function clap(sec = 2) {
  const ctx = audio(), len = Math.round(sec * ctx.sampleRate), b = ctx.createBuffer(2, len, ctx.sampleRate), n = Math.round(sec * 70), one = Math.round(.028 * ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) { const p = Math.random(), at = Math.floor(p * (len - one)), v = (.25 + Math.random() * .75) * Math.min(1, p * 8, (1 - p) * 2.5); let y = 0; for (let k = 0; k < one; k++) { y += ((Math.random() * 2 - 1) - y) * .45; d[at + k] += y * v * Math.exp(-k / one * 5); } } }
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = .28; s.connect(g).connect(ctx.destination); s.start(); hushMic?.(sec + .1);
  const h = { stop: () => { try { g.gain.setTargetAtTime(0, ctx.currentTime, .05); s.stop(ctx.currentTime + .3); } catch { /* schon aus */ } } }; active.add(h); s.onended = () => active.delete(h);
}
