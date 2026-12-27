// Tiefste Taste: erkennt einen einzelnen tiefen Ton über das Mikrofon, auch unter dem Tonumfang der Lieder (dort hört pitch.js auf).
// Handy-Mikrofone verschlucken den Grundton fast ganz. Darum zählen hier nur die Obertöne: Ihr Abstand verrät die Taste.
// Rein rechnerisch (kein Browser nötig), damit test/tief.test.mjs sie prüfen kann
import { FFT, midiHz } from './pitch.js';

const N = 32768, FROM = 75, TO = 1500, LOWEST = 21, HIGHEST = 72;
/** Darunter war es kein Ton, sondern ein Geräusch */
const KLAR = .016;
/** Saiten sind steif: Je höher der Oberton, desto mehr liegt er über dem Vielfachen */
const STEIF = [0, .00015, .0003, .0005, .0008], CENTS = [-36, -24, -12, 0, 12, 24, 36];

export class Tiefton {
  /** So viele Samples braucht read(): etwa 0,7 Sekunden ab dem Anschlag */
  static SIZE = N;
  constructor(sampleRate) {
    this.bin = sampleRate / N; this.fft = new FFT(N); this.re = new Float32Array(N); this.im = new Float32Array(N);
    this.win = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos((2 * Math.PI * i) / (N - 1)));
    this.a = Math.floor(FROM / this.bin); this.b = Math.ceil(TO / this.bin); this.s = new Float32Array(this.b + 4);
  }
  /** Welche Taste klingt? { midi, score, of } oder null, wenn es still ist. of: Wertung je Taste */
  read(buf) {
    const { re, im, s, a, b } = this; im.fill(0); for (let i = 0; i < N; i++) re[i] = buf[buf.length - N + i] * this.win[i];
    this.fft.run(re, im); let top = 0; for (let k = 0; k < b + 4; k++) { s[k] = Math.hypot(re[k], im[k]); if (k >= a) top = Math.max(top, s[k]); } if (top < 1e-3) return null;
    // Klangfarbe herausrechnen: jede Stelle im Verhältnis zu ihrer Umgebung, sonst gewinnt immer der lauteste Oberton
    const W = Math.round(90 / this.bin), sum = new Float64Array(b + 5); for (let k = 0; k < b + 4; k++) sum[k + 1] = sum[k] + s[k] * s[k];
    const f = new Float32Array(b + 4); for (let k = a; k < b; k++) { const l = Math.max(0, k - W), h = Math.min(b + 3, k + W); f[k] = Math.min(3, s[k] / (Math.sqrt((sum[h] - sum[l]) / (h - l)) + top * .002)); }
    // Spitzen im Klangbild. Eine Taste muss möglichst alle erklären (sonst gewänne ein Oberton) und keine großen Lücken lassen (sonst gewänne die Oktave darunter)
    const P = []; for (let k = a + 1; k < b - 1; k++) if (f[k] > .55 && s[k] >= s[k - 1] && s[k] > s[k + 1]) { const d = (s[k - 1] - s[k + 1]) / (2 * (s[k - 1] - 2 * s[k] + s[k + 1])) || 0; P.push([(k + d) * this.bin, f[k] * Math.sqrt(s[k] / top)]); }
    let total = 1e-9; for (const p of P) total += p[1]; const all = [];
    for (let m = LOWEST; m <= HIGHEST; m++) {
      let best = 0;
      for (const c of CENTS) for (const B of STEIF) {
        const f0 = midiHz(m + c / 100), got = new Map(); let sum = 0, h = 1;
        for (const [hz, v] of P) { while (h < 60 && (h + .5) * f0 * Math.sqrt(1 + B * (h + .5) ** 2) < hz) h++; const d = Math.abs(hz - h * f0 * Math.sqrt(1 + B * h * h)) / (1.1 * this.bin + hz * .002); if (d < 1.5) { const g = v * Math.min(1, 1.5 - d); sum += g; got.set(h, Math.max(got.get(h) || 0, g)); } }
        let on = 0, n = 0; for (let k = 1; k * f0 < 900 && k < 26; k++) { if (k * f0 < 130) continue; n++; if (got.get(k) > .006 * total) on++; }
        best = Math.max(best, (sum / total) ** 3 * (n ? on / n : 0));
      }
      all.push([best, m]);
    }
    const of = new Map(all.map(([v, m]) => [m, v])); all.sort((x, y) => y[0] - x[0]); return { midi: all[0][1], score: all[0][0], of };
  }
  /** Wer zuhört, liest zweimal im Abstand von etwa 0,2 Sekunden und glaubt es erst, wenn beide Male ja herauskommt: Gerede wechselt die Höhe, eine Saite nicht.
   *  War es genau diese Taste? Dumpfe Klaviere klingen manchmal eine Oktave höher, das zählt, wenn die gesuchte Taste fast genauso gut passt */
  static ist(r, m) { return !!r && r.score > KLAR && (r.midi === m || (r.midi === m + 12 && r.of.get(m) > r.score * .55)); }
}
