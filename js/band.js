// Die Band: berechnetes Schlagzeug, Bass und Akkorde in verschiedenen Stilen
import { chordTones, voicing, parseChord, pcOf } from './theory.js';
import { playNote, playBuffer } from './audio.js';
import { SPLIT } from './blatt.js';

// ——— Klänge (je eine Funktion: Abtastrate → Kanäle)
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
const buf = (sr, sec, f) => { const n = Math.floor(sr * sec), a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = f(i / sr, i); const e = Math.min(200, n); for (let i = 0; i < e; i++) a[n - 1 - i] *= i / e; let m = 0; for (const x of a) m = Math.max(m, Math.abs(x)); for (let i = 0; i < n; i++) a[i] /= m || 1; return a; };
/** Rauschen, unter fc Hertz abgeschnitten */
const hiss = (sr, seed, fc) => { const r = rng(seed), k = Math.exp((-2 * Math.PI * fc) / sr); let y = 0, x0 = 0; return () => { const x = r(); y = k * (y + x - x0); x0 = x; return y; }; };
const metal = (t, f) => [1, 1.34, 1.79, 2.13, 2.66, 3.05].reduce((a, m) => a + Math.sign(Math.sin(2 * Math.PI * f * m * t)), 0) / 6;
export const DRUM = {
  kick: (sr) => { const r = rng(3); let p = 0; return [buf(sr, .34, (t) => { p += (2 * Math.PI * (47 + 115 * Math.exp(-t * 38))) / sr; return Math.tanh(1.7 * Math.sin(p)) * Math.exp(-t * 11) + r() * .22 * Math.exp(-t * 420); })]; },
  snare: (sr) => { const n = hiss(sr, 11, 1400); return [buf(sr, .24, (t) => (Math.sin(2 * Math.PI * 186 * t) + .6 * Math.sin(2 * Math.PI * 331 * t)) * .5 * Math.exp(-t * 32) + n() * .85 * Math.exp(-t * 19))]; },
  rim: (sr) => { const n = hiss(sr, 5, 2500); return [buf(sr, .07, (t) => (Math.sin(2 * Math.PI * 1720 * t) + .7 * Math.sin(2 * Math.PI * 815 * t)) * Math.exp(-t * 95) + n() * .3 * Math.exp(-t * 300))]; },
  hat: (sr) => { const n = hiss(sr, 7, 7200); return [buf(sr, .07, (t) => (n() + .25 * metal(t, 3150)) * Math.exp(-t * 75))]; },
  open: (sr) => { const n = hiss(sr, 9, 6500); return [buf(sr, .36, (t) => (n() + .3 * metal(t, 3150)) * Math.exp(-t * 11))]; },
  ride: (sr) => { const n = hiss(sr, 13, 6000); return [buf(sr, .9, (t) => (.55 * metal(t, 2210) + n() * .45) * (.75 * Math.exp(-t * 26) + .25 * Math.exp(-t * 4.5)))]; },
  crash: (sr) => { const n = hiss(sr, 17, 3800); return [buf(sr, 1.6, (t) => (n() + .35 * metal(t, 1890)) * Math.exp(-t * 3.4))]; },
  brush: (sr) => { const n = hiss(sr, 19, 2600); return [buf(sr, .3, (t) => n() * Math.min(1, t * 26) * Math.exp(-t * 13))]; },
  shake: (sr) => { const n = hiss(sr, 23, 6800); return [buf(sr, .11, (t) => n() * Math.min(1, t * 60) * Math.exp(-t * 42))]; },
  tom: (sr) => { let p = 0; return [buf(sr, .36, (t) => { p += (2 * Math.PI * (98 + 42 * Math.exp(-t * 22))) / sr; return Math.sin(p) * Math.exp(-t * 10); })]; },
};
const LOUD = { kick: .46, snare: .4, rim: .27, hat: .25, open: .2, ride: .25, crash: .22, brush: .26, shake: .22, tom: .38 };
/** Gezupfter Bass: Grundton, warme Obertöne, kurzes Schnarren am Anfang */
const string = (m) => (sr) => { const f = 440 * 2 ** ((m - 69) / 12); return [buf(sr, 2.2, (t) => { let y = 0; for (let h = 1; h < 9; h++) y += (Math.sin(2 * Math.PI * f * h * t) * Math.exp(-t * (1.4 + h * .95))) / h ** .8; return y * Math.min(1, t * 260); })]; };
export const hit = (name, t, v = 1) => playBuffer(DRUM[name], name, { t, vel: LOUD[name] * v });
export const pluck = (m, t, dur, v = 1) => playBuffer(string(m), 'b' + m, { t, dur, vel: .33 * v });

// ——— Stile. Zeiten in Schlägen; swing: die zweite Achtel kommt später
const every = (step, n, f = () => 1) => Array.from({ length: Math.round(n / step) }, (_, i) => [i * step, f(i)]);
export const GROOVES = {
  ballade: { n: 'Ballade', beats: 4, bpm: 72, d: { hat: every(.5, 4, (i) => (i % 2 ? .55 : .9)), kick: [[0, .9], [2.5, .5]], rim: [[1, .8], [3, .9]] }, bass: (b) => [[0, b.root, 2.4], [2.5, b.root, 1.4, .8]], comp: [[0, 3.9, .3]] },
  pop: { n: 'Pop', beats: 4, bpm: 96, d: { hat: every(.5, 4, (i) => (i % 2 ? .6 : 1)), kick: [[0, 1], [1.5, .7], [2, .9]], snare: [[1, .9], [3, 1]] }, bass: (b) => [[0, b.root, 1.4], [1.5, b.root, .45, .8], [2, b.root, 1.4], [3.5, b.fifth, .45, .75]], comp: [[0, 1.4, .3], [1.5, 1.4, .24], [3, .9, .26]] },
  rock: { n: 'Rock', beats: 4, bpm: 118, d: { hat: every(.5, 4, (i) => (i % 2 ? .75 : 1.1)), kick: [[0, 1.1], [2, 1], [2.5, .8]], snare: [[1, 1.1], [3, 1.15]] }, bass: (b) => every(.5, 4).map(([t]) => [t, b.root, .42, t % 1 ? .75 : .95]), comp: [[0, 1.9, .24], [2, .45, .2], [2.5, 1.4, .22]] },
  shuffle: { n: 'Blues', beats: 4, bpm: 104, swing: true, d: { ride: every(.5, 4, (i) => (i % 2 ? .6 : 1)), kick: [[0, .9], [2, .8]], snare: [[1, .85], [3, .95]] }, bass: (b) => [[0, b.root, .9], [1, b.third, .9, .85], [2, b.fifth, .9, .9], [3, b.sixth, .9, .85]], comp: [[.5, .4, .24], [2.5, .4, .24]] },
  swing: { n: 'Swing', beats: 4, bpm: 132, swing: true, d: { ride: [[0, .9], [1, 1.05], [1.5, .6], [2, .9], [3, 1.05], [3.5, .6]], hat: [[1, .9], [3, .9]], brush: [[1, .5], [3, .5]] }, bass: (b) => [[0, b.root, .92], [1, b.third, .92, .85], [2, b.fifth, .92, .9], [3, b.lead, .92, .85]], comp: [[0, .4, .24], [1.5, .4, .22]] },
  bossa: { n: 'Bossa Nova', beats: 4, bpm: 124, d: { shake: every(.5, 4, (i) => (i % 2 ? .7 : 1)), kick: [[0, .6], [1.5, .45], [2, .6], [3.5, .45]], rim: [[0, .8], [1.5, .8], [3, .8]] }, d2: { rim: [[1, .8], [2.5, .8]] }, bass: (b) => [[0, b.root, 1.4], [1.5, b.fifth, .45, .8], [2, b.fifth, 1.4, .9], [3.5, b.root, .45, .75]], comp: [[0, .9, .22], [1.5, .9, .24], [3, .4, .2]] },
  walzer: { n: 'Walzer', meter: '3/4', beats: 3, bpm: 138, d: { kick: [[0, .7]], brush: [[1, .8], [2, .7]], hat: [[1, .5], [2, .5]] }, bass: (b, i) => [[0, i % 2 ? b.fifth : b.root, .95]], comp: [[1, .6, .24], [2, .6, .21]] },
  sechs: { n: 'Sechsachtel', meter: '6/8', pulse: 1.5, beats: 3, bpm: 84, d: { hat: every(.5, 3, (i) => (i % 3 ? .55 : 1)), kick: [[0, 1], [1, .5]], snare: [[1.5, .9]] }, bass: (b, i) => [[0, b.root, 1.4], [1.5, i % 2 ? b.root : b.fifth, .95, .85], [2.5, b.fifth, .45, .7]], comp: [[0, 1.45, .28], [1.5, 1.45, .24]] },
  reggae: { n: 'Reggae', beats: 4, bpm: 78, d: { hat: every(.5, 4, (i) => (i % 2 ? .9 : .5)), kick: [[2, 1]], rim: [[2, .9]] }, bass: (b) => [[0, b.root, .9], [1.5, b.root, .4, .8], [2, b.third, .4, .85], [2.5, b.fifth, .9, .9]], comp: [[.5, .22, .3], [1.5, .22, .3], [2.5, .22, .3], [3.5, .22, .3]] },
};
/** Basstöne zu einem Akkord, next: folgender Akkord für den Leitton auf der letzten Zählzeit */
export function bassOf(s, next = s) {
  const low = (pc) => 40 + ((pc - 40) % 12 + 12) % 12, own = chordTones(s).map((t) => pcOf(t.midi)), sl = s.split('/')[1], root = low(sl ? pcOf(chordTones(sl)[0].midi) : own[0]), up = (pc) => { const m = low(pc); return m < root ? m + 12 : m; }, { q } = parseChord(s);
  const to = low(pcOf(chordTones(next)[0].midi)), third = up(own[1]), fifth = up(own[2]);
  return { root, third, fifth, sixth: up((own[0] + (/^m(?!aj)|dim/.test(q) ? 10 : 9)) % 12), lead: to + (Math.abs(to + 1 - fifth) <= Math.abs(to - 1 - fifth) ? 1 : -1) };
}
/** Welcher Stil zu einem Stück passt, null: keiner */
export const styleFor = (song) => { const m = (song.meter || [4, 4]).join('/'); return { '3/4': 'walzer', '6/8': 'sechs' }[m] || (m === '4/4' || m === '2/4' ? (song.bpm < 84 ? 'ballade' : song.bpm < 116 ? 'pop' : 'rock') : null); };
/** Wo die Akkorde im Takt beginnen: wie im Akkordblatt, letzter Wert ist das Taktende */
export const starts = (g, n) => { const G = GROOVES[g], l = SPLIT[G.meter || '4/4'][n - 1] || Array(n).fill(G.beats / n); let t = 0; return [0, ...l.map((d) => (t += d))]; };
/** So viele Takte lang steht der Akkord schon: dann darf der Bass zur Quinte wechseln */
export const same = (bars, i, n = bars.length) => { let k = 0; while (k < n && k < i && bars[(i - k - 1) % bars.length].length === 1 && bars[(i - k - 1) % bars.length][0] === bars[i % bars.length][0]) k++; return k; };
/** Einen Takt spielen. chords: 1 bis 4 Akkorde, at(schlag) → Zeit, on: { drums, bass, comp }, n: Taktnummer, end: letzter Takt der Runde */
export function playBar(g, chords, next, at, on, n = 0, end = false) {
  const G = GROOVES[g], sw = (b) => (G.swing && Math.abs((b % 1) - .5) < .01 ? b + 1 / 6 : b), S = on.at || starts(g, chords.length), LEN = on.len || G.beats, of = (b) => Math.max(0, S.findLastIndex((x, i) => i < chords.length && x <= b + 1e-6)), rate = at(1) - at(0);
  if (on.drums) {
    const D = n % 2 && G.d2 ? { ...G.d, ...G.d2 } : G.d; for (const [k, l] of Object.entries(D)) for (const [b, v] of l) if (b < LEN - .01 && !(end && b >= G.beats - 1 && k !== 'hat' && k !== 'ride' && k !== 'shake')) hit(k, at(sw(b)), v * (.94 + ((n * 7 + b * 13) % 5) * .03));
    // Kleiner Übergang am Ende jeder Runde, danach ein Becken
    if (end) [[G.beats - 1, 'snare', .7], [G.beats - .5, G.beats === 3 || g === 'ballade' || g === 'bossa' ? 'rim' : 'tom', .8]].forEach(([b, k, v]) => hit(k, at(sw(b)), v)); if (n && !on.first && on.top) hit('crash', at(0), .8);
  }
  // Jeder Akkord setzt genau auf seinem Platz ein, auch wenn das Muster dort keinen Ton hat
  const fill = (l) => [...l, ...S.slice(1, -1).filter((x) => !l.some((e) => Math.abs(e[0] - x) < .01)).map((x) => [x])].sort((a, b) => a[0] - b[0]), alt = chords[0].includes('/') ? 0 : on.same || 0;
  if (on.bass) { const P = fill(G.bass(bassOf(chords[0], next), alt)).filter((x) => x[0] < LEN - .01); P.forEach(([b, , d = 9, v = .9], k) => { const i = of(b), B = bassOf(chords[i], chords[i + 1] || next), l = G.bass(B, alt).find((x) => x[0] === b); pluck(l && b !== S[i] || !i && l ? l[1] : B.root, at(sw(b)), Math.min(d, S[i + 1] - b, (P[k + 1]?.[0] ?? LEN) - b) * rate, v); }); }
  if (on.comp) { const P = fill(G.comp).filter((x) => x[0] < LEN - .01); P.forEach(([b, d = 9, v = .25], k) => { const i = of(b); voicing(chords[i], 53).slice(-4).forEach((x) => playNote(x.midi, { t: at(sw(b)), dur: Math.min(d, S[i + 1] - b, (P[k + 1]?.[0] ?? LEN) - b) * rate, vel: v * 1.45 })); }); }
}
