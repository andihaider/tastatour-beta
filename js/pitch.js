// Tonerkennung: hört, ob die erwarteten Töne gespielt werden.
// Rein rechnerisch (kein Browser nötig), damit test/listen.test.mjs sie mit Aufnahmen prüfen kann.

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
const pc = (m) => ((m % 12) + 12) % 12;

// ——— Klangzerlegung: Welche Tasten erklären das, was seit dem Anschlag neu dazukam?
const OVER = [12, 19, 24, 28, 31, 36], LOW = 33, HIGH = 98, BINS = 860, ITER = 26;
// Klangfarben je Ton: dumpf, normal, hell und „Grundton fehlt“ (kleine Mikrofone hören Bässe kaum)
const TIMBRE = [[1.5, 1], [.75, 1], [.3, 1], [.45, .15]];
/** Schwellen, abgestimmt mit test/real.test.mjs */
export const T = { wait: .085, frames: 2, keep: .85, weak: .16, extra: .5, extraLow: 1.1, lentLow: .8, harm: .5, old: .5, tell: 1.6, thump: 55, nov: .16, mono: .95, share: .06, shareLate: .1, shareOther: .16, floor: .03, ring: 1.6, softExtra: .4, rose: 1.15, near: 1.3, nearMin: .04, miss: -.3, asks: 2, now: 1, shift: 1, lift: 420, liftMax: 8, liftBelow: 60, liftEx: 1.5, liftFrom: 0 };
/** Gewichte für die Frage „Fehlt ein Ton im Griff?“, gelernt aus 15000 Griffen mit und ohne Fehler, acht Klängen und fünf nachgebauten Mikrofonen. Reihenfolge wie in _gap */
const GAP = [-4.75, 2.17, -1.62, .89, -.07, -.39, -.38, -.4, .27, -.84, 1.22, -.16, -.21, -.43, -.26, .97, -.52, -.33, 2.08, .42, 1.47];
const HARM = { 12: 2, 19: 3, 24: 4, 28: 5, 31: 6, 36: 8 }, ln = (x) => Math.log(Math.max(x, 1e-7)), clip = (x, a, b) => Math.max(a, Math.min(b, x));
class Unmix {
  constructor(sr) {
    this.a0 = Math.round((75 * FFT_N) / sr); this.a1 = Math.min(BINS, Math.round((4700 * FFT_N) / sr));
    const lobe = (d) => { const x = Math.abs(d) / 2; if (x < 1e-6) return 1; if (Math.abs(x - 1) < 1e-6) return .5; return x >= 2 ? 0 : Math.abs(Math.sin(Math.PI * x) / (Math.PI * x) / (1 - x * x)); };
    this.t = [];
    for (let m = LOW; m <= HIGH; m++) for (const [b, first] of TIMBRE) {
      const map = new Map(), f = midiHz(m);
      for (let h = 1; h <= 12; h++) {
        const k = (f * h * Math.sqrt(1 + .0004 * h * h) * FFT_N) / sr; if (k > this.a1) break;
        const amp = Math.exp(-(h - 1) * b) * (h === 1 ? first : 1), wide = 1 + k * .0022; // kleine Verstimmung erlauben
        for (let q = Math.ceil(k - 4 * wide); q <= k + 4 * wide; q++) if (q >= this.a0 && q < this.a1) map.set(q, (map.get(q) || 0) + amp * lobe((q - k) / wide));
      }
      const ks = [...map.keys()], sum = [...map.values()].reduce((a, v) => a + v, 0) || 1;
      this.t.push({ m, k: Int32Array.from(ks), v: Float32Array.from(ks, (q) => map.get(q) / sum) });
    }
    // Geräuschanteile (Hammer, Tastenboden, Rauschen) dürfen nicht als Taste gelten
    for (const c of [100, 170, 270, 420, 650, 1000, 1600, 2600, 4000]) {
      const mid = (c * FFT_N) / sr, sg = (Math.max(T.thump, c * .22) * FFT_N) / sr, ks = []; for (let q = this.a0; q < this.a1; q++) if (Math.abs(q - mid) < 3 * sg) ks.push(q);
      const v = ks.map((q) => Math.exp(-(((q - mid) / sg) ** 2) / 2)), sum = v.reduce((a, x) => a + x, 0); this.t.push({ m: -1, k: Int32Array.from(ks), v: Float32Array.from(v, (x) => x / sum) });
    }
    this.h = new Float32Array(this.t.length); this.y = new Float32Array(BINS); this.r = new Float32Array(BINS);
  }
  /** Stärke je Taste (Index = MIDI − LOW) */
  run(spec) {
    const { t, h, y, r, a0, a1 } = this; let tot = 0; for (let k = a0; k < a1; k++) tot += spec[k];
    const out = new Float32Array(HIGH - LOW + 1); if (tot < 1e-9) return out;
    const eps = tot * 1e-5, sparse = .06; h.fill(tot / t.length);
    for (let it = 0; it < ITER; it++) {
      y.fill(eps); for (let i = 0; i < t.length; i++) { const g = h[i]; if (g < eps * .01) continue; const { k, v } = t[i]; for (let j = 0; j < k.length; j++) y[k[j]] += g * v[j]; }
      for (let k = a0; k < a1; k++) r[k] = spec[k] / y[k];
      for (let i = 0; i < t.length; i++) { if (h[i] < eps * .01) continue; const { k, v } = t[i]; let q = 0; for (let j = 0; j < k.length; j++) q += v[j] * r[k[j]]; h[i] *= q / (1 + sparse); }
    }
    for (let i = 0; i < t.length; i++) if (t[i].m > 0) out[t[i].m - LOW] += h[i];
    return out;
  }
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
    this.mag = new Float32Array(FFT_N / 2);
    this.nsdf = new Float32Array(2048);
    this.octaveFree = true;
    this.unmix = new Unmix(this.sr);
    this.reset();
  }

  /** Auf ein verstimmtes Klavier einstellen */
  tune(cents) { this.cents = cents; this.sr = this.rate / 2 ** (cents / 1200); this.unmix = new Unmix(this.sr); }

  reset() {
    this.expected = [];
    this.prevSet = new Set();   // Tonklassen des letzten Treffers
    this.env = [];              // Pegelverlauf für Anschläge
    this.noise = 0.002;
    this.onsetT = -1; this.usedOnset = -1; this.wrongOnset = -1;
    this.lastHitT = -1;
    this.okFrames = 0; this.badFrames = 0; this.badMidi = -1;
    this.ring = [];             // zuletzt gespielte Töne, die noch klingen können: { m, t }
    this.trace = [];            // Verlauf der erwarteten Grundtöne vor dem Anschlag
    this.peakDb = -120; this.inJump = false;
    this.past = [];             // Klangbilder der letzten Augenblicke
    this.before = null; this.fit = null;
  }

  /** Nächste erwartete Töne (MIDI-Nummern). */
  expect(midis) {
    this.expected = [...midis];
    this.okFrames = 0; this.badFrames = 0;
    this.trace = []; this.asked = 0; this.askT = -1;
  }

  process(buf, t) {
    const n = buf.length;
    let sum = 0;
    for (let i = n - 2048; i < n; i++) sum += buf[i] * buf[i];
    const rms = (this.rms = Math.sqrt(sum / 2048));
    // Grundrauschen: fällt schnell, steigt langsam
    this.noise += (rms - this.noise) * (rms < this.noise ? 0.2 : 0.0015);
    const gate = Math.max(0.0012, Math.min(this.noise * 2.2, 0.02));
    const loud = rms > gate;
    const onset = this._onset(buf, t, gate);
    if (onset) { this.onsetT = t; this.gapN = this.gapSum = this.gapAll = this.lackN = 0; this.okFrames = 0; this.badFrames = 0; }

    const out = { rms, loud, onset, mono: null, hit: null, wrong: null, missing: null };
    if (!loud) { this.okFrames = 0; return out; }

    const mono = this._mono(buf);
    out.mono = mono;
    if (!this.expected.length) return out;

    const exp = this.expected;
    this.ring = this.ring.filter((r) => t - r.t < 5);
    this._spectrum(buf, 4096);
    if (onset) { this.before = this.past.filter((x) => x.t < t - 0.03).pop()?.s || null; this.held = this.before ? this.unmix.run(this.before) : null; }
    this.past.push({ t, s: this.mag.slice(0, BINS) }); if (this.past.length > 14) this.past.shift();
    this.trace.push({ t, v: exp.map((m) => this._partial(midiHz(m))) });
    if (this.trace.length > 40) this.trace.shift();
    const sinceOnset = t - this.onsetT, freshOnset = this.onsetT > this.usedOnset;
    const allOld = exp.every((m) => this.prevSet.has(pc(m)));
    // Ohne neuen Anschlag zählt nur ein eindeutig neuer Einzelton (gebunden gespielt)
    const glide = !freshOnset && exp.length === 1 && !allOld && mono && mono.clarity > 0.93 && t - this.lastHitT > 0.05;
    const take = (at) => {
      this.usedOnset = this.wrongOnset = this.onsetT;
      this.prevSet = new Set(exp.map(pc));
      this.ring = this.ring.filter((r) => !exp.includes(r.m)).concat(exp.map((m) => ({ m, t })));
      this.lastHitT = t; this.okFrames = 0; this.expected = [];
      // Abweichung von der Stimmung, nur aus klaren Einzeltönen der Mittellage
      const off = exp.length === 1 && mono?.clarity > .95 && exp[0] > 47 && exp[0] < 80 ? (mono.midi - Math.round(mono.midi)) * 100 + this.cents : null;
      out.hit = { t: at, off };
      return out;
    };
    if (glide) {
      this.okFrames = this._matches(exp[0], mono) ? this.okFrames + 1 : 0;
      if (this.okFrames >= 2) return take(t - 0.06);
      return out;
    }
    // Anschlag im Nachklang überhört? Dann verrät ihn der neue Ton selbst
    if (!freshOnset && (this.tick = (this.tick || 0) + 1) % 2) {
      const ref = this.past.find((x) => x.t > t - 0.15 && x.t > this.usedOnset + 0.09); if (!ref || t - ref.t < 0.08) return out;
      let up = 0, all = 1e-9; for (let k = 12; k < BINS; k++) { up += Math.max(0, this.mag[k] - ref.s[k] * 1.05); all += ref.s[k]; }
      if (up / all < T.nov) { this.okFrames = 0; return out; }
      this.before = ref.s; this.held = null; const j = this._judge(exp);
      this.okFrames = j.ok && j.ex < T.softExtra && !(exp.length > 1 && this.asked < T.asks && this._gap(exp.map((m) => m + j.o)).z > T.miss) ? this.okFrames + 1 : 0;
      return this.okFrames >= 2 ? take(t - 0.1) : out;
    }
    if (!freshOnset || sinceOnset < T.wait || sinceOnset > 0.6) return out;
    let j = this._judge(exp, mono, sinceOnset), g = j.ok && exp.length > 1 ? this._gap(exp.map((m) => m + j.o)) : null;
    // Kleine Mikrofone schneiden den Bass ab: Bleibt ein Griff zu schwach, noch einmal mit angehobenen Tiefen hinhören
    if (!j.ok && exp.length > T.liftFrom && Math.min(...exp) < T.liftBelow && !(j.ex > T.liftEx)) this._lifted(() => { const k = this._judge(exp, mono, sinceOnset); if (k.ok) { j = k; g = this._gap(exp.map((m) => m + j.o)); } });
    // Griffe: Klingt ein Ton nur als Oberton eines tieferen mit? Höchstens zweimal nachfragen, dann gilt der Griff
    if (g && (this.askT === this.onsetT || this.asked < T.asks)) {
      this.gapSum += g.z; this.gapAll++; const z = Math.max(g.z * T.now, this.gapSum / this.gapAll);
      if (z > T.miss) { if (this.askT !== this.onsetT) { this.askT = this.onsetT; this.asked++; } this.okFrames = 0; if (++this.gapN === 6) out.missing = exp[g.i]; return out; }
    }
    this.okFrames = j.ok ? this.okFrames + 1 : 0;
    if (this.okFrames >= T.frames) return take(sinceOnset < 0.35 ? this.onsetT : t - 0.06);
    // Ein Ton des Griffs ist gar nicht zu hören, und nichts Falsches klingt: sagen, welcher
    if (exp.length > 1 && !j.ok && !j.extra && j.lack >= 0 && sinceOnset > .2 && this.lackN >= 0) { this.lackN = j.lack === this.lackI ? this.lackN + 1 : 1; this.lackI = j.lack; if (this.lackN === 5) { out.missing = exp[j.lack]; this.lackN = -1; } }
    // Falscher Ton: über mehrere Bilder derselbe, deutlich stärker als das Erwartete
    if (j.extra && this.onsetT > this.wrongOnset && sinceOnset > 0.1) {
      this.badFrames = j.extra === this.badMidi ? this.badFrames + 1 : 1; this.badMidi = j.extra;
      if (this.badFrames >= 4) { this.wrongOnset = this.onsetT; this.badFrames = 0; out.wrong = { midi: j.extra, t: this.onsetT }; }
    } else this.badFrames = 0;
    return out;
  }

  /** Hat der neue Klang bei dieser Taste mindestens zwei echte Teiltonspitzen? */
  _real(d, m) {
    const f = midiHz(m), p = [1, 2, 3].map((h) => { const k = Math.round((f * h * FFT_N) / this.sr); let v = 0, at = k; for (let q = k - 2; q <= k + 2; q++) if (d[q] > v) { v = d[q]; at = q; } return at > 0 && d[at] >= (d[at - 1] || 0) && d[at] >= (d[at + 1] || 0) ? v : 0; });
    const mx = Math.max(...p); return p.filter((x) => x > mx * .08).length > 1;
  }

  /** Passt das, was seit dem Anschlag neu klingt, genau zu den erwarteten Tasten? */
  _judge(exp, mono, since = 0) {
    const { mag, before, held } = this, d = (this.diff ||= new Float32Array(BINS)); d.fill(0);
    let sum = 0; for (let k = 12; k < BINS; k++) { d[k] = Math.max(0, mag[k] - (before ? before[k] * T.keep : 0)); sum += mag[k]; }
    if (this.max < this.rms * 0.12) return { ok: false };
    const a = (this.fit = this.unmix.run(d)), at = (m) => (m < LOW || m > HIGH ? 0 : a[m - LOW]), old = (m) => (held ? held[m - LOW] : 0);
    // Einzelton: Die Periodenmessung trennt tiefe Nachbartasten schärfer als das Klangbild
    const sure = exp.length === 1 && mono && mono.clarity > .9 && Math.abs(mono.midi - Math.round(mono.midi)) < .4 ? Math.round(mono.midi) : null;
    if (sure !== null && mono.clarity > T.mono && (sure - exp[0]) % 12 && !this.ring.some((r) => (r.m - sure) % 12 === 0)) return { ok: false, extra: sure, low: 0, ex: 9, m: sure };
    let best = { ok: false };
    for (const o of this.octaveFree ? [0, 12, -12] : [0]) {
      const set = exp.map((m) => m + o), val = set.map(at), top = Math.max(...val);
      // Klingt der Griff in seiner eigenen Lage stärker, wurde er nicht eine Oktave versetzt gespielt: Sonst ginge ein tiefes C allein als „C und E, eine Oktave höher“ durch
      if (o && exp.length > 1 && exp.some((m) => !set.includes(m) && at(m) > top * T.shift && at(m) > old(m) * T.old)) continue;
      // Steckt ein Ton in den Obertönen eines tieferen aus demselben Griff, genügt es, dass er lauter wurde
      // … außer eine Nachbartaste klingt neu und stärker als er selbst: Dann war es ein Fehlgriff
      const beside = (i) => [-2, -1, 1, 2].some((k) => { const m = set[i] + k; return !set.some((e) => (m - e) % 12 === 0) && at(m) > Math.max(val[i] * T.near, top * T.nearMin) && this._real(d, m); });
      let lent = false; const low = Math.min(...val.map((v, i) => (!o && v < top * .3 && !beside(i) && ((set.some((e) => OVER.includes(set[i] - e)) && this._rose(i, T.rose)) || (v > top * T.floor && this.ring.some((r) => r.m === set[i] || OVER.includes(r.m - set[i]) || OVER.includes(set[i] - r.m)) && this._rose(i, T.ring))) ? ((lent = true), top * .3) : v))); if (top <= 0) continue;
      let extra = 0, ex = 0; const hiest = Math.max(...set);
      for (let m = LOW; m <= HIGH; m++) {
        if (set.some((e) => (m - e) % 12 === 0)) continue;
        let v = at(m); if (v < old(m) * T.old) continue;
        if (sure !== null && (sure - exp[0]) % 12 === 0 && Math.abs(m - sure) < 3) continue; if (m > hiest + 9) v *= .6; if (v > extra && !this._real(d, m)) v *= .4; if (set.some((e) => m - e === 19 || m - e === 28 || m - e === 31)) v *= T.harm;
        if (v > extra) { extra = v; ex = m; }
      }
      // Der neue Ton muss einen echten Anteil am Gesamtklang haben, sonst ist es nur Nachhall
      const share = top / sum > (sure !== null && (sure - exp[0]) % 12 ? T.shareOther : since > .2 ? T.shareLate : T.share);
      const ok = share && low >= top * T.weak && extra <= top * T.extra && extra <= low * (lent ? T.lentLow : T.extraLow);
      if (!o || ok) best = { ok, extra: !ok && extra > top * T.tell ? ex : 0, low: low / top, ex: extra / top, m: ex, o, lack: low < top * T.weak && share ? val.indexOf(Math.min(...val)) : -1 };
      if (ok) break;
    }
    return (this.last = best);
  }

  /** Etwas mit angehobenen Tiefen ausführen, danach ist alles wie vorher */
  _lifted(fn) {
    const { mag, before, held } = this, G = (this.gain ||= Float32Array.from({ length: BINS }, (_, k) => Math.min(T.liftMax, Math.sqrt(1 + (T.lift / Math.max(40, (k * this.sr) / FFT_N)) ** 4)))), up = (x, to) => { for (let k = 0; k < BINS; k++) to[k] = x[k] * G[k]; return to; };
    this.mag = up(mag, (this.magL ||= new Float32Array(BINS)));
    if (before) { if (this.fromL !== before) { this.beforeL = up(before, new Float32Array(BINS)); this.heldL = this.unmix.run(this.beforeL); this.fromL = before; } this.before = this.beforeL; this.held = this.heldL; }
    fn(); this.mag = mag; this.before = before; this.held = held;
  }

  /** Der Ton im Griff, der am ehesten fehlt: { z: wie sicher, i: welcher }. Vergleicht seine Teiltöne mit den Nachbarteiltönen des tieferen Tons, in dem er sich verstecken könnte */
  _gap(set) {
    const { diff, mag, fit } = this, line = (X, m) => Array.from({ length: 12 }, (_, q) => { const h = q + 1, k = (midiHz(m) * h * Math.sqrt(1 + .0004 * h * h) * FFT_N) / this.sr; if (k > 850) return 0; const w = 1 + k * .004; let v = 0; for (let b = Math.round(k - w); b <= k + w; b++) v = Math.max(v, X[b] || 0); return v; });
    const D = set.map((m) => line(diff, m)), val = set.map((m) => (m < LOW || m > HIGH ? 0 : fit[m - LOW])), top = Math.max(...val) || 1, peak = Math.max(...D.map((x) => Math.max(x[0], x[1], x[2]))), rg = this.ring.map((r) => r.m);
    let best = { z: -99, i: 0 }; this.seen = [];
    set.forEach((m, i) => {
      const c = {}; let h0 = 99;
      set.forEach((b, j) => {
        const h = HARM[m - b]; if (!h) return; h0 = Math.min(h0, h);
        const A = D[j], free = (n) => { if (n % h === 0) return false; const f = b + 12 * Math.log2(n); for (let k = 0; k < set.length; k++) { if (k === i || k === j) continue; for (let q = 1; q < 9; q++) if (Math.abs(f - set[k] - 12 * Math.log2(q)) <= .6) return false; } return A[n - 1] > 0; };
        for (let r = 1; r < 4; r++) {
          const n = h * r; if (n > 12 || A[n - 1] <= 0) continue; const pts = [];
          for (let k = n - 1; k > 0; k--) if (free(k)) { pts.push(ln(A[k - 1])); break; }
          for (let k = n + 1; k < 13; k++) if (free(k)) { pts.push(ln(A[k - 1])); break; }
          if (pts.length) c[r] = Math.min(c[r] ?? 9, ln(A[n - 1]) - pts.reduce((a, x) => a + x, 0) / pts.length);
        }
      });
      const cs = Object.values(c), cov = cs.length ? 1 : 0, own = clip(ln(Math.max(D[i][0], D[i][1], D[i][2])) - ln(peak), -6, 0), v = val[i] > 0 ? clip(ln(val[i] / top), -5, 0) : -5, full = line(mag, m), fresh = [0, 1, 2].map((k) => (full[k] > 0 ? clip(ln(D[i][k]) - ln(full[k]), -4, 0) : 0));
      const again = rg.includes(m) ? 1 : 0, over = rg.some((r) => HARM[r - m] || HARM[m - r]) ? 1 : 0, H = h0 > 90 ? 0 : h0;
      const f = [1, cov, v, v * cov, own, own * cov, ...[1, 2, 3].map((r) => clip(c[r] ?? 0, -3, 3)), cov ? clip(Math.max(...cs), -3, 3) : 0, ...fresh, again, over, again * fresh[0], over * fresh[0], H === 2 ? 1 : 0, H === 3 ? 1 : 0, H >= 4 ? 1 : 0, (m - 60) / 12];
      this.seen.push(f); const z = f.reduce((a, x, k) => a + x * GAP[k], 0); if (z > best.z) best = { z, i };
    });
    return best;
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

  _spectrum(buf, W) {
    const { re, im, mag } = this, off = buf.length - W, w = W === 8192 ? this.w8 : this.w4;
    re.fill(0); im.fill(0);
    for (let i = 0; i < W; i++) re[i] = buf[off + i] * w[i];
    this.fft.run(re, im);
    let max = 0;
    for (let k = 0; k < FFT_N / 2; k++) {
      mag[k] = (Math.hypot(re[k], im[k]) * 4) / W;
      if (k > 8 && k < 800 && mag[k] > max) max = mag[k];
    }
    this.max = max;
  }

  // Stärke eines Teiltons nahe hz – zählt nur voll, wenn dort wirklich eine Spitze sitzt
  _partial(hz) {
    const k0 = (hz * FFT_N) / this.sr, tol = Math.max(1.2, k0 * 0.017);
    const a = Math.max(1, Math.round(k0 - tol)), b = Math.min(FFT_N / 2 - 2, Math.round(k0 + tol));
    let v = 0, at = a;
    for (let k = a; k <= b; k++) if (this.mag[k] > v) { v = this.mag[k]; at = k; }
    const peak = this.mag[at] >= this.mag[at - 1] && this.mag[at] >= this.mag[at + 1];
    return peak ? v : v * 0.25;
  }

  // Ist der i-te erwartete Ton seit dem Anschlag wirklich lauter geworden?
  _rose(i, factor) {
    const before = this.trace.filter((x) => x.t < this.onsetT - 0.012 && x.t > this.onsetT - 0.25).pop();
    return !before || this.trace[this.trace.length - 1].v[i] > before.v[i] * factor;
  }

  /** Gebundener Einzelton: Die klare Tonhöhe ist die erwartete */
  _matches(e, mono) {
    const d = mono.midi - e, r = Math.round(d);
    return Math.abs(d - r) < 0.42 && (r === 0 || (this.octaveFree && r % 12 === 0));
  }
}
