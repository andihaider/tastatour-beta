// Vom Ton in Sekunden zum Takt: Schläge finden, Taktart bestimmen, Zeiten in Schläge umrechnen.
// Das Taktgefühl kommt vom Netz „Beat This!“ (Foscarin, Schlüter, Widmer, JKU Linz, MIT-Lizenz, siehe modell/LIZENZ.txt). Kein DOM.
const N = 1024, HOP = 441, BINS = 128, CHUNK = 1500, EDGE = 6;
let M; const mels = () => M ||= (() => {
  // Slaney-Skala wie in librosa/torchaudio
  const hz = (m) => (m < 15 ? m * 200 / 3 : 1000 * Math.exp((m - 15) * Math.log(6.4) / 27)), me = (f) => (f < 1000 ? f * 3 / 200 : 15 + Math.log(f / 1000) * 27 / Math.log(6.4)), a = me(30), b = me(11000), p = Array.from({ length: BINS + 2 }, (_, i) => hz(a + (b - a) * i / (BINS + 1))), F = 22050 / N;
  return Array.from({ length: BINS }, (_, k) => { const v = []; for (let i = 0; i <= N / 2; i++) { const w = Math.min((i * F - p[k]) / (p[k + 1] - p[k]), (p[k + 2] - i * F) / (p[k + 2] - p[k + 1])); if (w > 0) v.push([i, w]); } return v; });
})();
export function fft(re, im, n) { for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } } for (let s = 2; s <= n; s <<= 1) { const h = s / 2; for (let k = 0; k < h; k++) { const c = Math.cos(2 * Math.PI * k / s), q = -Math.sin(2 * Math.PI * k / s); for (let i = k; i < n; i += s) { const j = i + h, a = re[j] * c - im[j] * q, b = re[j] * q + im[j] * c; re[j] = re[i] - a; im[j] = im[i] - b; re[i] += a; im[i] += b; } } } }
/** Klangbild fürs Taktnetz, 50 Bilder je Sekunde. x = mono, 44,1 kHz */
export function pulse(x) {
  const L = x.length >> 1, y = new Float32Array(L), K = 15, w = Float64Array.from({ length: 2 * K + 1 }, (_, i) => { const n = i - K, s = n ? Math.sin(Math.PI * n / 2) / (Math.PI * n) : .5; return s * (.54 + .46 * Math.cos(Math.PI * n / (K + 1))); });
  for (let i = 0; i < L; i++) { let s = 0; for (let k = -K; k <= K; k++) s += (x[2 * i + k] || 0) * w[k + K]; y[i] = s; }
  const F = Math.floor(L / HOP) + 1, out = new Float32Array(F * BINS), re = new Float64Array(N), im = new Float64Array(N), win = Float64Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N)), mag = new Float64Array(N / 2 + 1), at = (i) => y[i < 0 ? -i : i >= L ? 2 * L - 2 - i : i] || 0;
  for (let f = 0; f < F; f++) { for (let i = 0; i < N; i++) { re[i] = at(f * HOP - N / 2 + i) * win[i]; im[i] = 0; } fft(re, im, N); for (let i = 0; i <= N / 2; i++) mag[i] = Math.hypot(re[i], im[i]) / 32; mels().forEach((v, k) => { let s = 0; for (const [i, g] of v) s += g * mag[i]; out[f * BINS + k] = Math.log1p(1000 * s); }); }
  return out;
}
/** Netz in Stücken zu 30 Sekunden. run(Float32Array 1500×128) → { beat, down } */
export async function feel(spec, run) {
  const F = spec.length / BINS, beat = new Float32Array(F).fill(-20), down = new Float32Array(F).fill(-20), step = CHUNK - 2 * EDGE, from = []; for (let s = -EDGE; s < F - EDGE; s += step) from.push(s); if (F > step) from[from.length - 1] = F - (CHUNK - EDGE);
  for (const s of from.reverse()) { const x = new Float32Array(CHUNK * BINS), a = Math.max(0, s), b = Math.min(F, s + CHUNK); x.set(spec.subarray(a * BINS, b * BINS), (a - s) * BINS); const r = await run(x); for (let i = EDGE; i < CHUNK - EDGE; i++) if (s + i >= 0 && s + i < F) { beat[s + i] = r.beat[i]; down[s + i] = r.down[i]; } }
  return { beat, down };
}

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/** Gleichzeitig gemeinte Töne zusammenfassen: [{ t, w, ns }] */
export function groups(notes, tol = .045) { const out = []; for (const n of [...notes].sort((a, b) => a.on - b.on)) { const g = out[out.length - 1]; if (g && n.on - g.first < tol) { g.ns.push(n); g.w += n.v; g.s += n.on * n.v; g.t = g.s / g.w; } else out.push({ first: n.on, t: n.on, s: n.on * n.v, w: n.v, ns: [n] }); } return out; }
const R = 100; // Raster der Suche: 10 ms
/** Schläge: gleichmäßiger Weg durch das, was Netz und Anschläge sagen → Zeiten in Sekunden */
export function beats(notes, net, o = {}) {
  const gs = groups(notes); if (gs.length < 2) return []; const end = Math.max(...notes.map((n) => n.on)) + .3, F = Math.ceil(end * R) + 1, L = new Float32Array(F), hit = new Float32Array(F), med = [...gs].map((g) => g.w).sort((a, b) => a - b)[gs.length >> 1];
  for (const g of gs) { const c = Math.round(g.t * R); for (let k = -4; k <= 4; k++) if (c + k >= 0 && c + k < F) hit[c + k] = Math.max(hit[c + k], Math.min(1.6, .6 + .5 * g.w / med) * (1 - Math.abs(k) / 5)); }
  for (let i = 0; i < F; i++) { const p = i / R * 50, a = Math.floor(p), b = net ? net.beat[a] + (net.beat[Math.min(net.beat.length - 1, a + 1)] - net.beat[a]) * (p - a) : 0; L[i] = (net ? clamp(b, -3.2, 5) : -.4) + (o.hit ?? 1.2) * hit[i]; }
  // Zustand: (Zeitpunkt, Abstand). Abstände logarithmisch, 38 bis 240 Schläge je Minute
  const P = []; for (let p = 25; p < 160; p = Math.max(p + 1, Math.round(p * 1.025))) P.push(p); const pn = P.length, V = new Float32Array(F * pn), B = new Int16Array(F * pn).fill(-1), lam = o.lam ?? 22, G = o.gap ? o.gap * R : 0, pri = P.map((p) => -.35 * Math.log2(p / 60) ** 2 - (G ? 14 * Math.max(0, Math.abs(Math.log2(p / G)) - .32) : 0)), W = 7;
  const cost = P.map((p) => P.map((q) => lam * Math.abs(Math.log(p / q))));
  for (let t = 0; t < F; t++) for (let i = 0; i < pn; i++) { const s = t - P[i]; let best = pri[i] * 2 - s * 0 - Math.max(0, t - gs[0].t * R) * .02, w = -1; if (s >= 0) for (let j = Math.max(0, i - W); j <= Math.min(pn - 1, i + W); j++) { const v = V[s * pn + j] - cost[i][j]; if (v > best) { best = v; w = j; } } V[t * pn + i] = best + L[t] + pri[i] * .3; B[t * pn + i] = w; }
  let bt = F - 1, bi = 0, bv = -1e9; for (let t = Math.max(0, F - 160); t < F; t++) for (let i = 0; i < pn; i++) if (V[t * pn + i] > bv) { bv = V[t * pn + i]; bt = t; bi = i; }
  const out = [], way = []; let t = bt, i = bi; while (t >= 0) { out.push(t / R); way.push(P[i]); const j = B[t * pn + i]; if (j < 0) break; t -= P[i]; i = j; } out.reverse();
  // Zweiter Durchgang mit dem Tempo, das die meiste Zeit gilt: verhindert Sprünge zwischen Takt, Schlag und halbem Schlag
  if (!o.gap && way.length > 8) { let g = 0, c = -1; for (const p of way) { const n = way.reduce((a, q) => a + (Math.abs(Math.log2(p / q)) < .2 ? q : 0), 0); if (n > c) { c = n; g = p; } } return beats(notes, net, { ...o, gap: g / R }); }
  // Auf den nächsten Anschlag rücken, sonst sanft zwischen den Nachbarn
  const fine = out.map((x) => { let b = null; for (const g of gs) { const d = Math.abs(g.t - x); if (d < .07 && (!b || d < b.d)) b = { d, t: g.t }; } return b ? b.t : null; });
  const res = out.map((x, k) => { if (fine[k] !== null) return fine[k]; let a = k - 1, b = k + 1; while (a >= 0 && fine[a] === null) a--; while (b < out.length && fine[b] === null) b++; if (a >= 0 && b < out.length && b - a < 9) return fine[a] + (fine[b] - fine[a]) * (k - a) / (b - a); return x; });
  // Bis vor den ersten und hinter den letzten Ton verlängern
  const first = gs[0].t, last = gs[gs.length - 1].t; while (res[0] > first + .06) res.unshift(res[0] - (res[1] - res[0])); while (res[res.length - 1] < last + .01) res.push(2 * res[res.length - 1] - res[res.length - 2]);
  return res.filter((x, k) => !k || x > res[k - 1] + .05);
}
/** Sekunden → Schläge (Schlag 0 = erster Eintrag) */
export function toBeat(bs) { return (t) => { let a = 0, b = bs.length - 1; if (t <= bs[0]) return (t - bs[0]) / (bs[1] - bs[0]); if (t >= bs[b]) return b + (t - bs[b]) / (bs[b] - bs[b - 1]); while (b - a > 1) { const m = (a + b) >> 1; if (bs[m] <= t) a = m; else b = m; } return a + (t - bs[a]) / (bs[b] - bs[a]); }; }
/** Taktart und Auftakt: welcher Schlag ist die Eins? → { n: Schläge je Takt, at: Nummer der ersten Eins, triple } */
export function meterOf(bs, notes, net) {
  const f = toBeat(bs), gs = groups(notes), W = bs.map((t) => { if (!net) return 0; const c = Math.round(t * 50); let m = -9; for (let k = -2; k <= 2; k++) m = Math.max(m, net.down[c + k] ?? -9); return clamp(m, -4, 4); }), A = bs.map(() => 0);
  // Betonung aus den Tönen: tiefer Bass, viele Töne, lange Töne
  for (const g of gs) { const b = f(g.t), k = Math.round(b); if (Math.abs(b - k) < .12 && k >= 0 && k < A.length) A[k] += .25 * g.ns.length + (Math.min(...g.ns.map((n) => n.m)) < 50 ? .6 : 0) + .3 * Math.min(2, Math.max(...g.ns.map((n) => f(n.off) - b))); }
  const mean = (l) => l.reduce((a, x) => a + x, 0) / (l.length || 1);
  // Wiederholung: Im Dreiertakt kehren Betonung und Rhythmus alle drei Schläge wieder. Neben dem Netz zählt das nur halb
  const N = bs.length, pat = bs.map(() => [0, 0, 0, 0]), m0 = mean(A), dev = A.map((a) => a - m0), pow = mean(dev.map((v) => v * v)) || 1; for (const g of gs) { const b = f(g.t), k = Math.floor(b + .06); if (k >= 0 && k < N) pat[k][Math.min(3, Math.max(0, Math.round((b - k) * 4)))] = 1 + .3 * Math.min(3, g.ns.length); }
  const again = (l) => { let s = 0, d = 0, c = 0; for (let k = 0; k + l < N; k++) { s += dev[k] * dev[k + l]; let lo = 0, hi = 0; for (let j = 0; j < 4; j++) { lo += Math.min(pat[k][j], pat[k + l][j]); hi += Math.max(pat[k][j], pat[k + l][j]); } if (hi) { d += lo / hi; c++; } } return N - l < 4 ? 0 : (1.2 * s) / (N - l) / pow + (2.5 * d) / (c || 1); }, rep = (n) => (N < 12 ? 0 : (again(n) + .4 * again(2 * n)) * (net ? .5 : 1));
  let best = null;
  for (const n of [4, 3, 2]) for (let at = 0, re = rep(n); at < n; at++) { const on = [], off = []; bs.forEach((_, k) => ((k - at) % n === 0 ? on : off).push(W[k] + A[k] * .8)); const c = mean(on) - mean(off) + re + (n === 2 ? -.7 : 0) + (n === 4 ? .3 : 0); if (!best || c > best.c) best = { c, n, at }; }
  let two = 0, three = 0; const by = new Map(); for (const g of gs) { const b = f(g.t), k = Math.floor(b + .06); (by.get(k) || by.set(k, []).get(k)).push(b - k); }
  for (const l of by.values()) { const e = (g) => l.reduce((a, x) => a + Math.abs(x - Math.round(x * g) / g), 0) / l.length; if (l.every((x) => x < .1)) continue; const a = Math.min(e(2) + .01, e(4) + .025), b = e(3) + .012; if (b < a) three++; else two++; }
  return { ...best, triple: three > two * 2 && three > 4 };
}
const gapOf = (l) => l.slice(1).map((x, i) => x - l[i]).sort((a, b) => a - b)[(l.length - 1) >> 1];
/** Jeden Schlag in n teilen und auf nahe Anschläge rücken */
function split(bs, n, gs) {
  const out = []; bs.forEach((t, i) => { for (let k = 0; k < n; k++) if (i < bs.length - 1) out.push(t + (bs[i + 1] - t) * k / n); }); out.push(bs[bs.length - 1]); const near = gapOf(out) * .16;
  return out.map((t) => { let b = null; for (const g of gs) { const d = Math.abs(g.t - t); if (d < near && (!b || d < b.d)) b = { d, t: g.t }; } return b ? b.t : t; }).filter((x, i, f) => !i || x > f[i - 1] + .02);
}
/** Taktplan: { bs: Schläge in Sekunden, k: Viertel je Schlag, num, den, at: Nummer der ersten Eins } */
export function plan(notes, net, o = {}) {
  if (!notes.length) return null; let bs = beats(notes, net, { hit: 2.5, ...o }); if (bs.length < 2) return null; const me = meterOf(bs, notes, net), gs = groups(notes), f = toBeat(bs), bpm = 60 / gapOf(bs); let { at } = me, num = me.n, den = 4, k = 1;
  const fine = () => { let q = 0; const by = new Map(); for (const g of gs) { const b = f(g.t), i = Math.floor(b + .06); (by.get(i) || by.set(i, []).get(i)).push(b - i); } for (const l of by.values()) if (l.some((x) => Math.abs(x - .5) > .14 && x > .1 && x < .92)) q++; return q / by.size; };
  const plain = () => gs.every((g) => { const b = f(g.t); return Math.abs(b - Math.round(b)) < .2; });
  if (bpm > 165 && plain()) {
    // Schläge zu fein: Achtel statt Viertel schreiben. Zwei Vierertakte gehören zusammen, die lautere Eins gewinnt
    k = .5; if (me.n === 3) den = 8; else { num = 4; if (me.n === 4) { const sum = [0, 0], c = [0, 0]; bs.forEach((t, i) => { if (i < at || (i - at) % 4) return; const h = ((i - at) / 4) % 2, v = net ? Math.max(...[-2, -1, 0, 1, 2].map((d) => net.down[Math.round(t * 50) + d] ?? -9)) : 0, g = gs.find((g) => Math.abs(g.t - t) < .05); sum[h] += v + (g ? .4 * g.ns.length + (Math.min(...g.ns.map((n) => n.m)) < 50 ? .5 : 0) : 0); c[h]++; }); if (c[1] && sum[1] / c[1] > sum[0] / c[0] + .3) at += 4; } }
  } else if (me.triple && bpm < 75) { bs = split(bs, 3, gs); num = 3; at *= 3; } else if (me.triple) { k = 1.5; den = 8; num = me.n * 3; }
  else if (bpm < 72 && fine() < .12) { bs = split(bs, 2, gs); num = me.n === 3 ? 3 : 4; at *= 2; }
  return { bs, k, num, den, at };
}
/** Schläge je Takt in diesem Plan */
export const perBar = (p) => Math.round((p.num * 4) / p.den / p.k);
/** Doppelt so viele Schläge (n = 2) oder halb so viele (n = .5). null: geht nicht */
export function level(p, n, notes) {
  if (n === 2) { const bs = split(p.bs, 2, groups(notes)); return 60 / gapOf(bs) > 340 ? null : { ...p, bs, at: (p.at * 2) % perBar(p) }; }
  const h = p.at % 2, bs = p.bs.filter((_, i) => i % 2 === h); if (h) bs.unshift(2 * bs[0] - bs[1]); return bs.length < 3 || 60 / gapOf(bs) < 24 ? null : { ...p, bs, at: Math.floor(p.at / 2) % perBar(p) + (h ? 1 : 0) };
}
/** Taktarten, die zu diesen Schlägen passen */
export const METERS = (p) => (p.k === 1.5 ? [[6, 8], [9, 8], [12, 8]] : p.k === .5 ? [[2, 4], [3, 4], [4, 4], [3, 8], [6, 8]] : [[2, 4], [3, 4], [4, 4]]);
export const setMeter = (p, [num, den]) => { const q = { ...p, num, den }; q.at %= perBar(q); return q; };
/** Die Eins um einen Schlag weiterschieben */
export const moveOne = (p) => ({ ...p, at: (p.at + 1) % perBar(p) });
/** Viertel seit Beginn des ersten Takts, für eine Zeit in Sekunden, und zurück */
export function clock(p, first) {
  const f = toBeat(p.bs), L = (p.num * 4) / p.den, a = p.at * p.k; let pre = 0; while (f(first) * p.k - a + pre * L < -.05) pre++; const n = p.bs.length - 1, back = (b) => { const i = Math.max(0, Math.min(n - 1, Math.floor(b))); return p.bs[i] + (p.bs[i + 1] - p.bs[i]) * (b - i); };
  return { pos: (t) => f(t) * p.k - a + pre * L, sec: (q) => back((q + a - pre * L) / p.k) };
}
/** Töne nach Plan aufschreiben → Rohdaten in Schlägen, wie sie midi.js braucht */
export function lay(notes, p) {
  const gs = groups(notes), c = clock(p, gs[0].t), out = []; for (const g of gs) { const t = c.pos(g.t); for (const n of g.ns) out.push({ t: Math.max(0, t), d: Math.max(.05, c.pos(n.off) - t), m: n.m, v: n.v, on: n.on, fh: n.fh }); }
  return { parts: [{ track: 0, ch: 0, prog: 0, name: '', notes: out }], tempo: [[0, (60 / gapOf(p.bs)) * p.k]], meters: [[0, p.num, p.den]], keys: [], last: Math.max(...out.map((n) => n.t + n.d)), grid: p.bs };
}
export function notate(notes, net, o) { const p = plan(notes, net, o); return p && lay(notes, p); }
