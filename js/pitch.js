// Tonerkennung: hört, ob die erwarteten Töne gespielt werden. Welche Taste klingt, sagt das Ohr (js/gehoer.js), hier wird daraus Treffer, Fehlgriff oder Lücke.
// Rein rechnerisch (kein Browser nötig), damit test/ohr.test.mjs sie mit Aufnahmen prüfen kann.

import { Ohr, LOW, HIGH } from './gehoer.js';
const FFT_N = 8192;

export class FFT {
  constructor(n) {
    this.n = n;
    this.cos = new Float32Array(n / 2);
    this.sin = new Float32Array(n / 2);
    for (let i = 0; i < n / 2; i++) {
      this.cos[i] = Math.cos((2 * Math.PI * i) / n);
      this.sin[i] = Math.sin((2 * Math.PI * i) / n);
    }
    this.rev = new Uint32Array(n);
    const bits = Math.log2(n);
    for (let i = 0; i < n; i++) {
      let r = 0;
      for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b);
      this.rev[i] = r;
    }
  }
  run(re, im) {
    const { n, cos, sin, rev } = this;
    for (let i = 0; i < n; i++) {
      const j = rev[i];
      if (j > i) {
        let t = re[i]; re[i] = re[j]; re[j] = t;
        t = im[i]; im[i] = im[j]; im[j] = t;
      }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const half = len >> 1, step = n / len;
      for (let i = 0; i < n; i += len) {
        for (let k = 0, t = 0; k < half; k++, t += step) {
          const a = i + k, b = a + half;
          const xr = re[b] * cos[t] + im[b] * sin[t];
          const xi = im[b] * cos[t] - re[b] * sin[t];
          re[b] = re[a] - xr; im[b] = im[a] - xi;
          re[a] += xr; im[a] += xi;
        }
      }
    }
  }
}

const hann = (n) => Float32Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (n - 1)));
export const midiHz = (m) => 440 * 2 ** ((m - 69) / 12);

/** Schwellen, abgestimmt mit test/ohr.test.mjs. hit: Ton sitzt, step: je Fehlversuch nachsichtiger, over: steckt in den Obertönen eines anderen, latch: so lange wartet ein Griff auf seine übrigen Töne */
export const T = { hit: .45, hits: 2, step: .13, least: .1, least1: .3, over: .15, latch: 1.4, rest: .4, rearm: .34, wrong: .9, wrongN: 5, wait: .22, late: .55, gate: .0009, calOwn: 2, calGap: 0, calMid: .2, calStep: 1, calCap: 1, rival: 0, trust: 3, soft: .05, fresh: 9, loud: .4 };
const HARM = [12, 19, 24, 28, 31, 34, 36], ln = (p) => Math.log(p / (1 - p)), NEAR = [-24, -19, -12, -7, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 7, 12, 19, 24];

/** Kalibrierung: Jede Taste einmal allein spielen. Gemerkt wird, wie deutlich das Ohr sie auf diesem Instrument hört und welche anderen Tasten sie vortäuscht */
export class Calib {
  constructor(sr, cents = 0) { this.L = new NoteListener(sr, cents); this.L.octaveFree = false; this.k = {}; this.m = null; }
  want(m) { this.m = m; this.at = -1; this.top = null; this.L.expect([m]); }
  /** true, sobald die gesuchte Taste sitzt. Sonst r.wrong wie beim Spielen */
  feed(buf, t) {
    if (this.m === null) return false; const { L, m } = this, r = (this.r = L.process(buf, t)), o = L.ohr;
    if (r.onset && this.at < 0) this.top = null; this.top ||= [-12, ...NEAR.map(() => -12)];
    this.top[0] = Math.max(this.top[0], o.logit(m)); NEAR.forEach((d, i) => (this.top[i + 1] = Math.max(this.top[i + 1], o.logit(m + d))));
    if (r.hit && this.at < 0) this.at = t; if (this.at < 0 || t - this.at < .14) return false;
    this.k[m] = this.top.map((x) => Math.round(x * 10) / 10); this.m = null; return true;
  }
  result() { return { v: 2, k: this.k, typ: this.L.typ }; }
}

export class NoteListener {
  /** buf an process() muss die letzten 8192 Samples enthalten. */
  static SIZE = FFT_N;

  /** cents: wie weit das Klavier neben A = 440 Hz gestimmt ist (minus = zu tief) */
  constructor(sampleRate, cents = 0) {
    this.rate = sampleRate; this.cents = cents;
    this.sr = sampleRate / 2 ** (cents / 1200); // so rechnet alles andere weiter in reinen Tönen
    this.fft = new FFT(FFT_N);
    this.fftS = new FFT(1024);
    this.w8 = hann(8192); this.w4 = hann(4096); this.w1 = hann(1024);
    this.re = new Float32Array(FFT_N); this.im = new Float32Array(FFT_N);
    this.sr1 = new Float32Array(1024); this.si1 = new Float32Array(1024);
    this.mag = new Float32Array(FFT_N / 2); this.mag8 = new Float32Array(FFT_N / 2);
    this.nsdf = new Float32Array(2048);
    this.octaveFree = true;
    this.ohr = new Ohr(this.sr);
    this.reset();
  }

  /** Ergebnis aus Calib übernehmen, null vergisst es wieder */
  calibrate(c) { if (c?.typ) this.typ ||= c.typ; const k = c?.v === 2 ? c.k : {}, ks = Object.keys(k).map(Number).sort((a, b) => a - b); this.cal = ks.length > 7 ? (m) => { const lo = ks.filter((x) => x <= m).pop() ?? ks[0], hi = ks.find((x) => x >= m) ?? ks[ks.length - 1], w = hi === lo ? 0 : (m - lo) / (hi - lo); return k[lo].map((v, i) => v * (1 - w) + k[hi][i] * w); } : null; }
  /** Schwelle für einen Ton im Griff, wenn das Instrument bekannt ist: zwischen „wirklich gespielt“ und dem, was die anderen Töne des Griffs vortäuschen */
  _need(m, set, rest) {
    const own = this.cal(m)[0]; let fake = -4; for (const e of set) { const i = NEAR.indexOf(m - e); if (i >= 0) fake = Math.max(fake, this.cal(e)[i + 1]); }
    const x = Math.min(own - T.calOwn, Math.max(fake + T.calGap, own * T.calMid + fake * (1 - T.calMid))) - rest; return Math.max(-2.4, Math.min(2.5, x));
  }

  /** Auf ein verstimmtes Klavier einstellen */
  tune(cents) { this.cents = cents; this.sr = this.rate / 2 ** (cents / 1200); this.ohr.tune(this.sr); }

  reset() {
    this.expected = [];
    this.env = [];              // Pegelverlauf für Anschläge
    this.noise = 0.002; this.typ = 0; // übliche Lautstärke eines Treffers
    this.onsetT = -1; this.usedOnset = -1;
    this.lastHitT = -9; this.peakDb = -120; this.inJump = false;
    this.stimm = null;
    this.old = new Set();       // Tasten des letzten Treffers, die erst wieder leiser werden müssen
    this.expect([]);
  }

  /** Nächste erwartete Töne (MIDI-Nummern). */
  expect(midis) {
    this.expected = [...midis];
    this.gots = {}; this.got = new Map(); // eingerastete Töne je Oktavlage: Stelle im Griff → { m: gehörte Taste, t }
    this.run = new Map();       // Bilder in Folge, je Taste
    this.tries = 0; this.tryT = -9; this.saidT = -9; this.badT = -9;
  }

  process(buf, t) {
    const n = buf.length;
    let sum = 0;
    for (let i = n - 2048; i < n; i++) sum += buf[i] * buf[i];
    const rms = (this.rms = Math.sqrt(sum / 2048));
    // Grundrauschen: fällt schnell, steigt langsam
    this.noise += (rms - this.noise) * (rms < this.noise ? 0.2 : 0.0015);
    const gate = Math.max(0.0012, Math.min(this.noise * 2.2, 0.02)), onset = this._onset(buf, t, gate);
    if (onset) this.onsetT = t;
    const out = { rms, loud: rms > gate, onset, mono: null, hit: null, wrong: null, missing: null, off: null };
    if (out.loud) out.mono = this._mono(buf);
    // Abweichung von der Stimmung, nur aus klaren Einzeltönen der Mittellage und erst, wenn der Ton eine Weile steht
    if (this.stimm) { const { m, t: seit } = this.stimm, x = out.mono, r = x && Math.round(x.midi); if (t - seit > .5 || (onset && t - seit > .1)) this.stimm = null; else if (t - seit > .12 && x?.clarity > .95 && (r - m) % 12 === 0) { out.off = (x.midi - r) * 100 + this.cents; this.stimm = null; } }
    const { ohr, expected: exp, run } = this; let got = this.got;
    this._spectrum(buf, 4096, this.mag); this._spectrum(buf, 8192, this.mag8); ohr.push(this.mag, this.mag8, t);
    if (!exp.length || rms < Math.max(T.gate, this.typ * T.soft)) return out; // viel leiser als dein Spiel: Fernseher, Stimmen, Nebenzimmer
    // Was vom letzten Griff noch klingt, zählt erst nach einem neuen Anschlag wieder
    for (const m of this.old) if (ohr.prob(m) < T.rest || (t - this.lastHitT > T.rearm && this.onsetT > this.lastHitT + .06)) this.old.delete(m);

    // Jeder Ton rastet für sich ein, egal in welcher Reihenfolge und wie weit die Hände auseinanderliegen
    for (const g of Object.values(this.gots)) for (const [i, x] of g) if (t - x.t > T.latch) g.delete(i);
    if (t - this.tryT > T.late && onset) { this.tryT = t; this.tries++; }
    const soft = Math.max(0, this.tries - 1) * T.step, count = (m, ok) => { const c = ok ? (run.get(m) || 0) + 1 : 0; run.set(m, c); return c; };
    let best = null;
    for (const o of this.octaveFree ? [0, 12, -12] : [0]) {
      const lage = (this.gots[o] ||= new Map()), set = exp.map((m) => m + o), p = set.map((m) => (this.old.has(m) || (o && this.old.has(m - o)) ? 0 : ohr.prob(m))); // klingt die Taste selbst noch nach, zählt auch ihre Oktave nicht
      set.forEach((m, i) => {
        // Ein Ton in den Obertönen eines tieferen ist schwer zu trennen: Sitzt der tiefere, genügt weniger
        const under = set.some((e, j) => j !== i && HARM.includes(m - e) && (lage.has(j) || p[j] > T.hit));
        const frei = ln(Math.min(.97, Math.max(exp.length > 1 ? T.least : T.least1, (under ? T.over : T.hit) - soft + (o ? .12 : 0))));
        const need = this.cal && !o ? Math.min(frei + T.calCap, this._need(m, set.filter((e) => e !== m), Math.max(0, this.tries - 1) * T.calStep)) : frei; // Einmessen macht höchstens etwas strenger, nie taub
        // Liegt eine Nachbartaste, die nicht dazugehört, klar vorn, wurde wohl die gedrückt
        const l = p[i] ? ohr.logit(m) : -12, rival = l > need && this.tries < T.trust && [-2, -1, 1, 2].some((d) => !set.some((e) => (m + d - e) % 12 === 0) && ohr.logit(m + d) > l + T.rival);
        // Stark verstimmt liegt ein Ton fast zwischen zwei Tasten: Beim Einzelton entscheidet dann die gemessene Tonhöhe
        const klar = exp.length === 1 && !o && p[i] > .2 && out.mono?.clarity > .95 && Math.abs(out.mono.midi - m) < .46;
        if (count(m, (klar || (l > need && !rival)) && t - this.onsetT < T.fresh) >= T.hits && !lage.has(i)) lage.set(i, { m, t, p: p[i] });
      });
      if (!best || Math.max(...p) > best.top) best = { o, p, top: Math.max(...p) };
      if (!o || lage.size > got.size) got = this.got = lage;
      if (got.size === exp.length) break;
    }
    if (got.size === exp.length) {
      const at = this.onsetT > t - .35 && this.onsetT > this.usedOnset ? this.onsetT : t - .08;
      this.stimm = exp.length === 1 && exp[0] > 47 && exp[0] < 80 ? { m: exp[0], t } : null;
      this.old = new Set([...got.values()].map((g) => g.m)); this.lastHitT = t; this.typ += (Math.min(rms, this.typ * 3 || rms) - this.typ) * (this.typ ? .15 : .7); this.usedOnset = this.onsetT; this.expected = [];
      this.via = [...got.values()].map((g) => g.m + ':' + g.p.toFixed(2)).join(' '); out.hit = { t: at }; return out;
    }
    // Falscher Ton: über mehrere Bilder dieselbe Taste, sehr sicher, und kein Oberton von etwas Richtigem
    if (t - this.lastHitT > T.wait && t - this.badT > .5 && this.onsetT > t - .4 && rms > this.typ * T.loud) { // leiser als dein Spiel ist es eher der Fernseher
      const mine = (m) => exp.some((e) => (m - e) % 12 === 0), near = (m) => [...got.values()].some((g) => HARM.includes(m - g.m) || HARM.includes(g.m - m)); let bad = 0, top = T.wrong;
      for (let m = LOW; m <= HIGH; m++) { if (mine(m) || this.old.has(m) || near(m)) { run.set(-m, 0); continue; } const v = ohr.prob(m), c = v > T.wrong ? (run.get(-m) || 0) + 1 : 0; run.set(-m, c); if (c >= T.wrongN && v > top) { top = v; bad = m; } }
      if (bad && best.top < .5) { this.badT = t; out.wrong = { midi: bad, t: this.onsetT }; return out; }
    }
    // Ein Teil des Griffs sitzt, der Rest bleibt still: erst ab dem zweiten Versuch sagen, welcher Ton fehlt
    if (got.size && this.tries > 1 && t - this.tryT > .4 && t - this.tryT < 1 && this.saidT < this.tryT) { this.saidT = t; out.missing = exp[exp.findIndex((_, i) => !got.has(i))]; }
    return out;
  }

  // Anschlag: Pegelsprung oder viele neue Teiltöne zwischen 80 und 2200 Hz.
  // Das Metronom klickt weit darüber und löst deshalb nichts aus.
  _onset(buf, t, gate) {
    const { sr1, si1, w1 } = this, off = buf.length - 1024;
    for (let i = 0; i < 1024; i++) { sr1[i] = buf[off + i] * w1[i]; si1[i] = 0; }
    this.fftS.run(sr1, si1);
    const lo = Math.max(1, Math.round((80 * 1024) / this.sr)), hi = Math.round((2200 * 1024) / this.sr);
    let e = 0;
    const cur = new Float32Array(hi - lo);
    for (let k = lo; k < hi; k++) {
      const p = sr1[k] * sr1[k] + si1[k] * si1[k];
      e += p; cur[k - lo] = Math.sqrt(p) / 256;
    }
    const db = 10 * Math.log10(e / (256 * 256) + 1e-12);
    const env = this.env;
    env.push({ t, db, cur });
    while (env.length && env[0].t < t - 0.16) env.shift();
    // Obere Hüllkurve (35 ms): Schwebungen zwischen tiefen Tönen sehen sonst wie Anschläge aus
    let dip = Infinity;
    for (let i = 0; i < env.length; i++) {
      if (env[i].t > t - 0.045) break;
      let top = -Infinity;
      for (let j = i; j < env.length - 1 && env[j].t <= env[i].t + 0.035; j++) top = Math.max(top, env[j].db);
      dip = Math.min(dip, top);
    }
    // Neue Teiltöne gegenüber allem, was in den 25–110 ms davor schon klang
    let up = 0, tot = 1e-9;
    const past = env.filter((f) => f.t < t - 0.022 && f.t > t - 0.11);
    for (let k = 0; k < cur.length; k++) {
      let ref = 0;
      for (const f of past) ref = Math.max(ref, f.cur[k], (f.cur[k - 1] || 0) * 0.8, (f.cur[k + 1] || 0) * 0.8);
      up += Math.max(0, cur[k] - ref * 1.2); tot += cur[k];
    }
    // Pegel der letzten Sekunde: ein Anschlag muss sich vom Ausklang abheben
    this.peakDb = Math.max(db, (this.peakDb ?? -120) - 0.25);
    const above = db > 20 * Math.log10(gate) - 3 && db > this.peakDb - 24;
    // Ausklang wird nie lauter: Übersteigt der Pegel alles kurz davor, wurde neu angeschlagen
    const over = db - Math.max(-120, ...past.map((f) => f.db));
    const jump = past.length > 1 && (db - dip > 4 || up / tot > 0.34 || over > 2.2);
    const isOn = above && jump && !this.inJump && t - this.onsetT > 0.1;
    this.inJump = above && jump;
    return isOn;
  }

  // McLeod-Verfahren: Tonhöhe eines einzelnen Tons
  _mono(buf) {
    const W = 4096, off = buf.length - W, { re, im, nsdf } = this;
    re.fill(0); im.fill(0);
    let mean = 0;
    for (let i = 0; i < W; i++) mean += buf[off + i];
    mean /= W;
    for (let i = 0; i < W; i++) re[i] = buf[off + i] - mean;
    const x = re.slice(0, W);
    this.fft.run(re, im);
    for (let k = 0; k < FFT_N; k++) { re[k] = re[k] * re[k] + im[k] * im[k]; im[k] = 0; }
    this.fft.run(re, im);
    let m = 0;
    for (let i = 0; i < W; i++) m += 2 * x[i] * x[i];
    const maxLag = Math.min(2047, Math.floor(this.sr / 50));
    for (let lag = 0; lag <= maxLag; lag++) {
      nsdf[lag] = m > 0 ? (2 * re[lag]) / FFT_N / m : 0;
      m -= x[lag] * x[lag] + x[W - 1 - lag] * x[W - 1 - lag];
    }
    const minLag = Math.floor(this.sr / 2200);
    const peaks = [];
    let i = 1;
    while (i < maxLag && nsdf[i] > 0) i++;
    let best = 0, cur = -1;
    for (; i < maxLag; i++) {
      if (nsdf[i] > 0) {
        if (i >= minLag && nsdf[i] > nsdf[i - 1] && nsdf[i] >= nsdf[i + 1] && (cur < 0 || nsdf[i] > nsdf[cur])) cur = i;
      } else if (cur >= 0) { peaks.push(cur); cur = -1; }
    }
    if (cur >= 0) peaks.push(cur);
    for (const p of peaks) best = Math.max(best, nsdf[p]);
    if (best < 0.5) return null;
    const p = peaks.find((q) => nsdf[q] >= best * 0.93);
    const a = nsdf[p - 1], b = nsdf[p], c = nsdf[p + 1];
    const lag = p + (0.5 * (a - c)) / (a - 2 * b + c || 1);
    return { midi: 69 + 12 * Math.log2(this.sr / lag / 440), clarity: b };
  }

  _spectrum(buf, W, mag) {
    const { re, im } = this, off = buf.length - W, w = W === 8192 ? this.w8 : this.w4;
    re.fill(0); im.fill(0);
    for (let i = 0; i < W; i++) re[i] = buf[off + i] * w[i];
    this.fft.run(re, im);
    for (let k = 0; k < FFT_N / 2; k++) mag[k] = (Math.hypot(re[k], im[k]) * 4) / W;
  }
}
