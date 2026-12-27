// Klavieraufnahme → Töne. Rechenweg von „Transkun“ (Yujia Yan, Frank Cwitkowitz, Zhiyao Duan, MIT-Lizenz, siehe modell/LIZENZ.txt).
// Diese Datei kennt nur Zahlen: Klangbild, Netz (über onnxruntime-web), Auswahl der Töne. Kein DOM, läuft auch im Worker und in Node.
export const SR = 44100, HOP = 1024, WIN = 4096, T = Math.ceil(16 * SR / HOP) + 1, MEL = 229, SYM = 90, GROUP = 15, STEP = Math.ceil(8 * SR / HOP);
const NEED = Math.ceil(16 * SR), PAD = 8 * SR, pitch = (s) => (s < 2 ? [-64, -67][s] : s + 19);
/** Wie viele Stücke zu 16 Sekunden (alle 8 Sekunden eins) */
export const parts = (len) => Math.ceil((len + 2 * PAD) / (STEP * HOP));

// ---- Klangbild
let TAB; const tab = () => TAB ||= (() => {
  const w = [Float32Array.from({ length: WIN }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / WIN))];
  const S = [0.23673050105571747, 0.30765897035598755, 0.6513311266899109, 0.336031436920166, 0.22925055027008057], C = [0.3427625298500061, 0.4463801681995392, 0.49210235476493835, 0.5828545093536377, 0.720033586025238];
  S.forEach((s, k) => w.push(Float32Array.from({ length: WIN }, (_, i) => Math.exp(-.5 * ((i - WIN * C[k]) / (s * WIN / 2)) ** 2))));
  // Dreiecke auf der Mel-Achse (HTK), wie in torchaudio
  const hz = (m) => 700 * (10 ** (m / 2595) - 1), me = (f) => 2595 * Math.log10(1 + f / 700), a = me(30), b = me(8000), p = Array.from({ length: MEL + 2 }, (_, i) => hz(a + (b - a) * i / (MEL + 1))), F = SR / 2 / (WIN / 2);
  const mel = Array.from({ length: MEL }, (_, k) => { const lo = Math.max(0, Math.ceil(p[k] / F)), hi = Math.floor(p[k + 2] / F), v = []; for (let i = lo; i <= hi; i++) v.push(Math.max(0, Math.min((i * F - p[k]) / (p[k + 1] - p[k]), (p[k + 2] - i * F) / (p[k + 2] - p[k + 1])))); return [lo, Float32Array.from(v)]; });
  const cos = new Float64Array(WIN / 2), sin = new Float64Array(WIN / 2), rev = new Uint16Array(WIN); for (let i = 0; i < WIN / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / WIN); sin[i] = -Math.sin(2 * Math.PI * i / WIN); } for (let i = 0; i < WIN; i++) rev[i] = (rev[i >> 1] >> 1) | (i & 1 ? WIN / 2 : 0);
  return { w, mel, cos, sin, rev };
})();
function fft(re, im) {
  const { cos, sin, rev } = tab(); for (let i = 0; i < WIN; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let s = 2; s <= WIN; s <<= 1) { const h = s >> 1, d = WIN / s; for (let i = 0; i < WIN; i += s) for (let k = 0, x = i; k < h; k++, x++) { const c = cos[k * d], q = sin[k * d], y = x + h, a = re[y] * c - im[y] * q, b = re[y] * q + im[y] * c; re[y] = re[x] - a; im[y] = im[x] - b; re[x] += a; im[x] += b; } }
}
/** Klangbild des n-ten Stücks: ch = Kanäle (Float32Array, 44,1 kHz). null, wenn das Stück still ist */
export function picture(ch, n) {
  const { w, mel } = tab(), from = n * STEP * HOP - PAD - WIN / 2, len = ch[0].length, C = ch.length, H = WIN / 2 + 1; let sum = 0, sq = 0; const lim = NEED;
  // Mittelwert und Streuung über alle (überlappenden) Fenster
  const at = (c, i) => { const k = i - WIN / 2; if (k < 0 || k >= lim) return 0; const j = from + i; return j >= 0 && j < len ? c[j] : 0; }, all = (T - 1) * HOP + WIN;
  for (const c of ch) for (let i = 0; i < all; i++) { const v = at(c, i); if (v) { const k = Math.min(T - 1, Math.floor(i / HOP)) - Math.max(0, Math.ceil((i - WIN + 1) / HOP)) + 1; sum += v * k; sq += v * v * k; } }
  const N = C * T * WIN, m = sum / N, sd = Math.sqrt(Math.max(0, sq / N - m * m)); if (sd < 1e-5) return null;
  const out = new Float32Array(T * MEL * 6), re = new Float64Array(WIN), im = new Float64Array(WIN), pw = [new Float32Array(H), new Float32Array(H)], fr = new Float32Array(WIN), L = Math.log(1e-5), g = 1 / (sd + 1e-8);
  for (let t = 0; t < T; t++) for (let p = 0; p < 3; p++) {
    pw[0].fill(0); pw[1].fill(0);
    for (const c of ch) {
      if (!p || C > 1) for (let i = 0; i < WIN; i++) fr[i] = (at(c, t * HOP + i) - m) * g;
      const a = w[p * 2], b = w[p * 2 + 1]; for (let i = 0; i < WIN; i++) { re[i] = fr[i] * a[i]; im[i] = fr[i] * b[i]; } fft(re, im);
      // Zwei echte Signale in einer Rechnung: wieder trennen
      for (let k = 0; k < H; k++) { const j = (WIN - k) & (WIN - 1), ar = (re[k] + re[j]) / 2, ai = (im[k] - im[j]) / 2, br = (im[k] + im[j]) / 2, bi = (re[j] - re[k]) / 2; pw[0][k] += ar * ar + ai * ai; pw[1][k] += br * br + bi * bi; }
    }
    for (let q = 0; q < 2; q++) for (let k = 0; k < MEL; k++) { const [lo, v] = mel[k]; let s = 0; for (let i = 0; i < v.length; i++) s += v[i] * pw[q][lo + i]; out[(t * MEL + k) * 6 + p * 2 + q] = (Math.log(s / WIN / C + 1e-5) - L) / -L; }
  }
  return out;
}

// ---- Auswahl: bester Weg je Taste (Semi-CRF), danach Anschlag und genaue Zeiten nur für die gefundenen Töne
/** S[Beginn][Ende] einer Taste → Zeiger: wohin springt der beste Weg von jedem Zeitpunkt (-1 = einen Schritt weiter) */
export function trace(S, diag, o = 0, d = 0) {
  const q = new Float64Array(T), next = new Int16Array(T).fill(-1), hit = new Uint8Array(T); for (let i = 0; i < T; i++) hit[i] = diag[d + i] > 0 ? 1 : 0; q[T - 1] = Math.max(0, diag[d + T - 1]);
  for (let b = T - 2; b >= 0; b--) { let best = q[b + 1], w = -1; const row = o + b * T; for (let e = b + 1; e < T; e++) { const v = q[e] + S[row + e]; if (v > best) { best = v; w = e; } } next[b] = w; q[b] = best + (hit[b] ? diag[d + b] : 0); }
  return { next, hit };
}
const walk = ({ next, hit }, from, fn) => { let j = from; while (j < T - 1) { if (hit[j]) fn(j, j); if (next[j] < 0) j++; else { fn(j, next[j]); j = next[j]; } } if (hit[T - 1]) fn(T - 1, T - 1); };
const mean = (l) => (Math.abs(l) < 1e-3 ? .5 + l / 12 : 1 / (1 - Math.exp(-l)) - 1 / l), clip = (x) => Math.max(-.5, Math.min(.5, x));
/** Ein Stück durchs Netz. net = { body, score, heads } (async Funktionen mit Float32Array). Ergebnis klein genug zum Verschicken */
export async function listen(x, net) {
  const h = await net.body(x), rows = h.length / SYM / 256, out = [];
  for (let g = 0; g < SYM; g += GROUP) {
    const { ctx, S, diag } = await net.score(h.subarray(g * rows * 256, (g + GROUP) * rows * 256)), keys = [], idx = [];
    for (let s = 0; s < GROUP; s++) {
      const t = trace(S, diag, s * T * T, s * T), seen = new Map(), ends = new Uint8Array(T);
      // Alle Wege, die für irgendeinen Anfang im ersten Teil in Frage kommen; sie laufen schnell zusammen
      for (let j = 0; j < T - STEP; j++) { let k = j; while (k < T && !ends[k]) { ends[k] = 1; if (t.hit[k]) { seen.set(k * T + k, idx.length); idx.push([s, k, k]); } if (k === T - 1) break; if (t.next[k] < 0) k++; else { seen.set(k * T + t.next[k], idx.length); idx.push([s, k, t.next[k]]); k = t.next[k]; } } }
      keys.push({ ...t, seen });
    }
    const a = new Float32Array(idx.length * 768); idx.forEach(([s, b, e], i) => { const p = (s * T + b) * 256, q = (s * T + e) * 256; for (let k = 0; k < 256; k++) { const u = ctx[p + k], v = ctx[q + k]; a[i * 768 + k] = u; a[i * 768 + 256 + k] = v; a[i * 768 + 512 + k] = u * v; } });
    const r = idx.length ? await net.heads(a, idx.length) : null;
    keys.forEach((k) => { const at = {}; for (const [id, i] of k.seen) at[id] = [r.vel[i], clip((mean(r.of[i * 4]) - .5) / .99), clip((mean(r.of[i * 4 + 1]) - .5) / .99), r.of[i * 4 + 2] > 0, r.of[i * 4 + 3] > 0]; out.push({ next: k.next, hit: k.hit, at }); });
  }
  return out;
}
/** Alle Stücke der Reihe nach zusammensetzen → [{ on, off, m, v }] in Sekunden, Pedal unter m < 0 */
export function join(all) {
  const by = Array.from({ length: SYM }, () => []), start = Array(SYM).fill(Math.floor(PAD / HOP)), fd = HOP / SR, last = Math.round(NEED / HOP);
  all.forEach((seg, n) => {
    const t0 = n * STEP * HOP / SR - 8;
    for (let s = 0; s < SYM; s++) {
      let lastP = 0, end = 0; const l = by[s];
      if (seg) walk(seg[s], start[s], (b, e) => {
        const r = seg[s].at[b * T + e]; if (!r) return; const on = b > 0 || r[3], off = e < last || r[4]; let a = Math.max((b + r[1]) * fd, end), z = Math.max((e + r[2]) * fd, a + 1e-8); end = z; if (off) lastP = e;
        a = Math.max(a + t0, 0); z = Math.max(z + t0, a); const p = l[l.length - 1];
        if (p && a < p.off) { if (on) l[l.length - 1] = { on: a, off: z, m: pitch(s), v: r[0], done: off }; else { p.done = off; p.off = Math.max(p.off, z); } return; }
        if (on) l.push({ on: a, off: z, m: pitch(s), v: r[0], done: off });
      });
      start[s] = Math.max(lastP - STEP, 0);
    }
  });
  const out = []; for (const l of by) { if (l.length) l[l.length - 1].done = true; const k = l.filter((n) => n.done).sort((a, b) => a.on - b.on || a.off - b.off); k.forEach((n, i) => { if (k[i + 1] && n.off > k[i + 1].on) n.off = k[i + 1].on; if (n.on < n.off) out.push({ on: n.on, off: n.off, m: n.m, v: n.v }); }); }
  return out.sort((a, b) => a.on - b.on || a.m - b.m);
}
/** Netz aus drei Sitzungen von onnxruntime. bodyOrt darf auf der Grafikkarte laufen */
export const netOf = (ort, body, score, heads) => ({
  async body(x) { const r = await body.run({ x: new ort.Tensor('float32', x, [1, T, MEL, 6]) }), o = r.h.data.slice(); return o; },
  async score(h) { const r = await score.run({ h: new ort.Tensor('float32', h.slice(), [GROUP, h.length / GROUP / 256, 256]) }); return { ctx: r.ctx.data, S: r.S.data, diag: r.diag.data }; },
  async heads(a, n) { const r = await heads.run({ a: new ort.Tensor('float32', a, [n, 768]) }); return { vel: r.vel.data, of: r.of.data }; },
});
// ---- Obertöne aussortieren: ein Ton genau eine Oktave über einem lauteren, der nur in dessen Klang steckt
const F0 = (m) => 440 * 2 ** ((m - 69) / 12);
function partials(x, t, m) {
  const n = 8192, a = Math.round((t + .03) * SR); if (a + n > x.length) return null; const f = F0(m), out = [];
  for (let k = 1; k <= 8 && f * k < 9000; k++) { let best = 1e-6; for (let d = -2; d <= 4; d++) { const w = 2 * Math.PI * f * k * (1 + d * .003) / SR, c = 2 * Math.cos(w); let p = 0, q = 0; for (let i = 0; i < n; i++) { const s = x[a + i] * (.5 - .5 * Math.cos(2 * Math.PI * i / n)) + c * p - q; q = p; p = s; } best = Math.max(best, Math.sqrt(Math.max(0, p * p + q * q - c * p * q))); } out.push(best); }
  return out.length < 4 ? null : out;
}
export const GHOST = { eo: -1.6, two: -1.43, four: -.73, dv: -.258, b: -.25 };
/** x = mono 44,1 kHz. Gibt die Töne ohne solche Obertöne zurück */
export function clean(notes, x) {
  const p = new Map(); let k = 0; const by = new Map(); notes.forEach((n) => (by.get(n.m) || by.set(n.m, []).get(n.m)).push(n));
  for (const n of notes) {
    if (n.m < 33) continue; const low = (by.get(n.m - 12) || []).find((q) => Math.abs(q.on - n.on) < .03); if (!low) continue; const h = partials(x, Math.max(n.on, low.on), low.m); if (!h) continue;
    let e = 0, o = 0; for (let i = 0; i + 1 < h.length; i += 2) { o += h[i]; e += h[i + 1]; } const z = GHOST.eo * Math.log(e / o) + GHOST.two * Math.log(h[1] / h[0]) + GHOST.four * Math.log(h[3] / h[2]) + GHOST.dv * (n.v - low.v) + GHOST.b; const q = 1 / (1 + Math.exp(-z)); p.set(n, q); if (q > .9) k++;
  }
  // Echte Klaviere bleiben unberührt (dort sind es fast immer echte Oktaven). Erst wenn eine Aufnahme auffällig viele hat, wird gefiltert
  // Was übrig bleibt und zweifelhaft ist, bekommt u: die Seite zeigt es an
  const mark = (l) => l.map((n) => ((p.get(n) || 0) > .6 || (n.off - n.on < .06 && n.v < 40) ? { ...n, u: true } : n));
  if (k <= Math.max(2, notes.length * .02)) return mark(notes); const lim = k > notes.length * .05 ? .7 : .95;
  // Eine Taste, die fast immer denselben Oberton mitbringt: das ist ihr Klang, keine Oktave
  const always = (m) => { const l = by.get(m - 12) || []; if (l.length < 4) return false; const w = (by.get(m) || []).filter((n) => p.get(n) > .3).length; return w >= l.length * .75; }, hab = new Map(); for (const m of by.keys()) hab.set(m, always(m));
  return mark(notes.filter((n) => { const q = p.get(n) || 0; return !(q > (hab.get(n.m) ? .3 : n.off - n.on < .08 ? Math.min(lim, .5) : lim)); }));
}
/** Anteil der Augenblicke, in denen die gefundenen Töne den Klang kaum erklären. Klavier allein: höchstens .06, mit Stimme oder Schlagzeug ab .19 */
export function other(notes, x, fft) {
  const N = 8192, re = new Float64Array(N), im = new Float64Array(N), out = [], D = x.length / SR, F = N / SR;
  for (let k = 0; k < 80; k++) {
    const t = ((k + .5) / 80) * (D - .3), a = Math.floor(t * SR); if (a < 0 || a + N > x.length) continue; let e = 0; for (let i = 0; i < N; i++) { const v = x[a + i] * (.5 - .5 * Math.cos((2 * Math.PI * i) / N)); re[i] = v; im[i] = 0; e += v * v; } if (e / N < 1e-6) continue; fft(re, im, N);
    const ok = new Uint8Array(N / 2); for (const n of notes) if (n.on < t + .16 && n.off > t - .6) for (let f = F0(n.m), h = 1; h < 16 && f * h < 6000; h++) for (let i = Math.floor(f * h * .985 * F - 1), z = Math.ceil(f * h * Math.sqrt(1 + .0004 * h * h) * 1.015 * F + 1); i <= z; i++) ok[i] = 1;
    let s = 0, u = 0; for (let i = Math.round(70 * F); i < 6000 * F; i++) { const p = Math.hypot(re[i], im[i]); s += p; if (ok[i]) u += p; } out.push(u / s);
  }
  return out.length ? out.filter((v) => v < .3).length / out.length : 0;
}
