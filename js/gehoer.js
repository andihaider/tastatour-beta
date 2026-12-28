// Das Ohr: sagt für jede einzelne Taste, ob sie gerade angeschlagen wurde. Ein kleines Rechennetz, trainiert mit vielen
// Klaviersounds, Räumen, nachgebauten Handymikrofonen und laufendem Fernseher. Alles passiert auf dem Gerät, nichts wird verschickt.
// Vergleicht den Klang jetzt mit dem vor einer Zehntel- und zwei Zehntelsekunden, an den Stellen der Obertöne.
import { NETZ } from './gehoernetz.js';
const N = 8192, LO = 19, STEP = 3, NB = (118 - LO) * STEP + 1, HARM = [-12, 0, 7, 12, 19, 24, 28, 31, 36], OFF = [-3, -2, -1, 0, 1, 2, 3], EPS = 1e-5, DEEP = 7;
export const FEAT = HARM.length * OFF.length * 4 + 1, LOW = 33, HIGH = 98;
const net = NETZ && (() => {
  const raw = Uint8Array.from(atob(NETZ.w), (c) => c.charCodeAt(0)), q = new Int16Array(raw.buffer); let at = 0;
  return NETZ.size.slice(1).map((n, i) => { const m = NETZ.size[i], w = Float32Array.from(q.subarray(at, at + n * m), (x) => x * NETZ.scale[i * 2]); at += n * m; const b = Float32Array.from(q.subarray(at, at + n), (x) => x * NETZ.scale[i * 2 + 1]); at += n; return { n, m, w, b }; });
})();
export class Ohr {
  constructor(sr) { this.tune(sr); this.past = []; this.x = new Float32Array(FEAT); this.memo = new Map(); this.full = false; }
  /** sr: Abtastrate, bei verstimmten Klavieren entsprechend umgerechnet */
  tune(sr) {
    this.at = Array.from({ length: NB }, (_, i) => { const k = (440 * 2 ** ((LO + i / STEP - 69) / 12) * N) / sr; return [k, Math.ceil(k * 2 ** (-1 / 72)), Math.floor(k * 2 ** (1 / 72))]; });
  }
  _map(mag) { const o = new Float32Array(NB); for (let i = 0; i < NB; i++) { const [k, a, b] = this.at[i], f = Math.floor(k); if (f + 1 >= mag.length) break; let v = mag[f] + (mag[f + 1] - mag[f]) * (k - f); for (let q = a; q <= b; q++) if (mag[q] > v) v = mag[q]; o[i] = Math.log(v + EPS); } return o; }
  /** Neues Bild: Spektrum aus den letzten 4096 und aus den letzten 8192 Samples */
  push(m4, m8, t) {
    this.memo.clear(); const now = { t, m: this._map(m4) }; let top = -99; for (const v of now.m) top = Math.max(top, v); now.top = top; this.past.push(now); while (this.past[0].t < t - .26) this.past.shift();
    const near = (d) => this.past.reduce((a, x) => (Math.abs(x.t - t + d) < Math.abs(a.t - t + d) ? x : a)), a = near(.1), b = near(.2);
    this.maps = [now.m, this._map(m8), a.m, b.m]; this.top = Math.max(now.top, a.top, b.top); this.full = t - this.past[0].t > .18;
  }
  /** Eingangswerte für eine Taste, jeweils 0 (still) bis 1 (lautester Teilton) */
  feats(m) {
    const { x, maps, top } = this; let i = 0;
    for (const M of maps) for (const h of HARM) { const c = Math.round((m + h - LO) * STEP); for (const o of OFF) { const v = c + o < 0 || c + o >= NB ? -DEEP : M[c + o] - top; x[i++] = v < -DEEP ? 0 : 1 + v / DEEP; } }
    x[i] = (m - 60) / 40; return x;
  }
  /** Wie sicher wurde diese Taste in den letzten zwei Zehntelsekunden angeschlagen? 0 bis 1 */
  prob(m) { return 1 / (1 + Math.exp(-this.logit(m))); }
  /** Dasselbe als offene Zahl: 0 heißt halb und halb, 5 so gut wie sicher */
  logit(m) {
    if (m < LOW || m > HIGH || !this.full) return -12; const seen = this.memo.get(m); if (seen !== undefined) return seen; let v = this.feats(m);
    net.forEach(({ n, m: from, w, b }, l) => { const o = new Float32Array(n), last = l === net.length - 1; for (let i = 0; i < n; i++) { let s = b[i]; for (let j = 0, k = i * from; j < from; j++, k++) s += w[k] * v[j]; o[i] = last ? s : s > 0 ? s : 0; } v = o; });
    this.memo.set(m, v[0]); return v[0];
  }
}
