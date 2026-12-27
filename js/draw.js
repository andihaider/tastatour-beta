// Notensatz auf Canvas: Schlüssel, Notenköpfe, Balken, Pausen, Hilfslinien
import { hue, tint } from './look.js';
import { stepOf, nameP, compile, symText } from './theory.js';
// Safari vor Version 16 kennt keine abgerundeten Rechtecke
const C2 = globalThis.CanvasRenderingContext2D?.prototype;
if (C2 && !C2.roundRect) C2.roundRect = function (x, y, w, h, r = 0) { r = Math.max(0, Math.min([].concat(r)[0] || 0, w / 2, h / 2)); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };

export const COL = tint({ r: '#ad5722', l: '#2f6f9f', ink: '#24352c', ok: '#2f7d4f', miss: '#b3b5a4' });

// Band mit veränderlicher Strichstärke entlang einer weichen Kurve
function ribbon(pts) {
  const S = [], n = pts.length, P = (i) => pts[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 12; k++) {
    const t = k / 12, [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    S.push([0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
  }
  S.push(P(n - 1));
  const L = [], R = [];
  S.forEach((s, i) => {
    const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], q = Math.hypot(dx, dy) || 1, w = Math.max(0.02, s[2]) / 2;
    L.push([s[0] - (dy / q) * w, s[1] + (dx / q) * w]); R.push([s[0] + (dy / q) * w, s[1] - (dx / q) * w]);
  });
  const p = new Path2D();
  [...L, ...R.reverse()].forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}
const dot = (p, x, y, r) => { p.moveTo(x + r, y); p.arc(x, y, r, 0, 7); };
let G, F, Q;
function glyphs() {
  if (G) return;
  // Einheit = Linienabstand. G: 0 = zweite Linie von unten, F: 0 = zweite Linie von oben
  G = ribbon([[0.12, 0.5, .1], [-0.38, 0.28, .14], [-0.42, -0.35, .18], [0.1, -0.82, .26], [0.78, -0.5, .34], [0.98, 0.18, .34], [0.5, 0.86, .22], [-0.25, 1.0, .2], [-1.0, 0.62, .28], [-1.28, -0.2, .36], [-0.98, -1.2, .4], [-0.3, -2.05, .4], [0.35, -2.85, .34], [0.58, -3.7, .26], [0.4, -4.45, .16], [0.12, -4.5, .14], [-0.16, -3.9, .22], [-0.16, -2.9, .2], [0.08, -1.4, .16], [0.34, 0.2, .15], [0.55, 1.6, .15], [0.42, 2.35, .16], [-0.05, 2.65, .16], [-0.5, 2.4, .12]]);
  dot(G, -0.4, 2.12, 0.33);
  F = ribbon([[-0.95, 0.05, .1], [-0.85, -0.6, .14], [-0.25, -1.0, .2], [0.42, -0.72, .4], [0.62, 0.08, .46], [0.35, 1.05, .34], [-0.35, 1.95, .18], [-1.15, 2.5, .06]]);
  dot(F, -0.68, 0.02, 0.34); dot(F, 1.2, -0.5, 0.17); dot(F, 1.2, 0.5, 0.17);
  Q = ribbon([[-0.25, -1.45, .08], [0.22, -0.8, .36], [-0.12, -0.2, .42], [0.32, 0.5, .16], [-0.15, 0.42, .3], [-0.28, 0.85, .26], [0.12, 1.3, .06]]);
}
function put(ctx, path, x, y, s, col) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = col; ctx.fill(path); ctx.restore(); }

const FONT = 'ui-rounded, "SF Pro Rounded", system-ui, -apple-system, Roboto, sans-serif';
export const lowest = { r: 2, l: -10 }; // Stufe der untersten Linie (e4 bzw. g2)

/** Canvas auf Gerätepixel bringen. gross: Auf Tablets wird das ganze Bild größer gezeichnet, w und h schrumpfen entsprechend */
export function fit(cv, gross = false) {
  const r = Math.min(3, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
  if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
  const ctx = cv.getContext('2d'); ctx.setTransform(r, 0, 0, r, 0, 0); ctx.clearRect(0, 0, w, h);
  const z = gross ? Math.max(1, Math.min(1.6, w / 500, h / 260)) : 1; if (z > 1) ctx.scale(z, z);
  return { ctx, w: w / z, h: h / z, z };
}

export function layout(h, hands, names = true) {
  if (hands === 'b') {
    const sp = Math.max(6, Math.min(10, h / 24)), mid = h / 2;
    return { sp, base: { r: mid - sp * 3.9, l: mid + sp * 7.9 } };
  }
  const sp = Math.max(7, Math.min(12.5, h / 13.5));
  return { sp, base: { [hands]: h / 2 + sp * (names ? 1.7 : 2) } };
}

/** Breite von Schlüssel, Vorzeichen und Taktart */
export const headWidth = (sp, key = 0, meter = false) => sp * 3.6 + (key ? Math.abs(key) * sp * .95 + sp * .35 : 0) + (meter ? sp * 1.9 : 0);
const SIG = { 1: [10, 7, 11, 8, 5, 9, 6], '-1': [6, 9, 5, 8, 4, 7, 3] };

/** Waagerechte Lage der Zeitpunkte. Beim Notenblatt (only) bekommt jeder Taktanfang etwas Luft. */
export function xScale(c, v, sp) {
  if (!v.only) return (t) => v.x0 + (t - v.pos) * v.px;
  const bars = c.voices[0].bars, [a, b] = v.only, pad = sp * 2.1, span = bars[b].start + bars[b].len - bars[a].start, px = Math.max(8, (span * v.px - (b - a) * pad) / span);
  return (t, end) => { let i = a; while (i < b && (end ? bars[i].start + bars[i].len < t - 1e-6 : bars[i + 1].start <= t + 1e-6)) i++; return v.x0 + (t - v.pos) * px + (i - a) * pad; };
}
/** So viel Platz braucht ein Schlag, damit die meisten Silben nebeneinander passen */
export const textRoom = (l, size = 13) => { const r = l.slice(1).map((k, i) => ((l[i].s.length * .56 + .35) * size) / Math.max(.25, k.t - l[i].t)).sort((a, b) => a - b); return r.length ? Math.min(96, r[Math.floor((r.length - 1) * .9)]) : 0; };
/** v: { hands, names, fingers, pos, px, x0, state(note), key, caption, from, to } */
export function drawScore(ctx, w, h, c, v) {
  glyphs();
  const { sp, base } = layout(h, v.hands, v.names), hs = v.hands === 'b' ? ['r', 'l'] : [v.hands];
  const X = xScale(c, v, sp), Y = (hand, step) => base[hand] - ((step - lowest[hand]) * sp) / 2;
  const left = v.left ?? 0, key = v.key || 0;
  ctx.lineWidth = 1; ctx.strokeStyle = hue('#8d968a');
  for (const q of hs) for (let i = 0; i < 5; i++) { const y = Math.round(base[q] - i * sp) + .5; ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(w, y); ctx.stroke(); }
  const top = base[hs[0]] - 4 * sp, bot = base[hs[hs.length - 1]];
  // Taktstriche
  if (!v.free) c.voices[0].bars.forEach((b, i, all) => {
    if (v.only && (i < v.only[0] || i > v.only[1])) return;
    const lastBar = i === all.length - 1, end = b.start + b.len, gap = end - Math.max(b.start, ...c.notes.filter((n) => n.bar === i).map((n) => n.t));
    const x = v.only ? X(end, true) - (lastBar ? 6 : 0) + (i < v.only[1] ? sp * .1 : 0) : X(end) - Math.min(18, v.px * 0.3, gap * v.px * .5);
    if (x < left || x > w + 20) return;
    ctx.fillStyle = COL.ink; ctx.fillRect(x, top, lastBar ? 1.5 : 1.2, bot - top);
    if (lastBar) ctx.fillRect(x + 4, top, 3.5, bot - top);
  });
  for (const q of hs) {
    const groups = new Map();
    for (const n of c.notes) {
      if (n.hand !== q || (v.only && (n.bar < v.only[0] || n.bar > v.only[1]))) continue;
      const x = X(n.t); if (x < -60 || x > w + 60) continue;
      const k = n.t; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(n);
    }
    const list = [...groups.entries()].sort((a, b) => a[0] - b[0]).map(([t, ns]) => {
      const st = ns.map((n) => stepOf(n.p)), mid = lowest[q] + 4;
      const up = (Math.max(...st) + Math.min(...st)) / 2 < mid;
      return { t, ns, st, up, x: X(t), dur: ns[0].dur, col: v.state?.(ns[0]) || (v.plain ? COL.ink : COL[q]), dim: v.from !== undefined && (ns[0].bar < v.from || ns[0].bar > v.to) };
    });
    // Achtel und Sechzehntel eines Schlags mit Balken verbinden
    const beat = c.meter[1] === 8 ? 1.5 : 1;
    for (let i = 0; i < list.length;) {
      const run = [list[i]], win = Math.floor(list[i].t / beat + 1e-6); let j = i + 1;
      if (list[i].dur < 1) while (j < list.length && list[j].dur < 1 && Math.floor(list[j].t / beat + 1e-6) === win && Math.abs(list[j].t - list[j - 1].t - list[j - 1].dur) < 1e-3) run.push(list[j++]);
      if (run.length > 1) {
        const st = run.flatMap((g) => g.st), up = st.reduce((a, y) => a + y, 0) / st.length < lowest[q] + 4, tip = (g) => (up ? Math.min : Math.max)(...g.st.map((x) => Y(q, x)));
        // Balken folgt der Melodie, aber nie steiler als eineinhalb Zwischenräume; jeder Hals bleibt lang genug
        const a = run[0], z = run[run.length - 1], w = z.x - a.x || 1, inner = run.slice(1, -1).some((g) => (up ? tip(g) < Math.min(tip(a), tip(z)) : tip(g) > Math.max(tip(a), tip(z)))), rise = inner ? 0 : Math.max(-1.3 * sp, Math.min(1.3 * sp, (tip(z) - tip(a)) * .5)), d = up ? -1 : 1;
        const sixteen = run.some((g) => g.dur < .45 && Math.abs(g.dur - 1 / 3) > .01), len = (sixteen ? 3.5 : 3) * sp, off = run.map((g) => tip(g) + d * len - rise * ((g.x - a.x) / w)), y0 = up ? Math.min(...off) : Math.max(...off);
        run.forEach((g) => { g.up = up; g.beam = { y: y0 + rise * ((g.x - a.x) / w), run }; });
      }
      i = j;
    }
    // Bögen: von „(“ bis „)“, auf der Seite der Notenköpfe
    let from = null; const slurs = [];
    for (const g of list) { const m = g.ns.map((n) => n.art || '').join(''); if (m.includes('(')) from = g; if (m.includes(')') && (from || !slurs.length)) { const in_ = list.filter((x) => (!from || x.t >= from.t) && x.t <= g.t); slurs.push([from, g, in_, in_.every((x) => x.up)]); from = null; } }
    // Bogen läuft in die nächste Zeile weiter
    if (from) { const in_ = list.filter((x) => x.t >= from.t); slurs.push([from, null, in_, in_.every((x) => x.up)]); }
    for (const [a, z, in_, below] of slurs) {
      const edge = (g) => { const st = Y(q, below ? Math.min(...g.st) : Math.max(...g.st)); return below ? st + sp * .95 : Math.min(st - sp * .95, g.up && g.dur < 4 ? (g.beam ? g.beam.y : st - 3.3 * sp) - sp * .5 : 1e9); };
      const ex = (below ? Math.max : Math.min)(...in_.map(edge)), x1 = a ? a.x : left + headWidth(sp, key, v.showMeter) - sp, x2 = z ? z.x : w + sp, y1 = a ? edge(a) : ex, y2 = z ? edge(z) : ex, d = below ? 1 : -1, bow = Math.min(sp * 2.2, sp * .8 + Math.abs(x2 - x1) * .06), top = (below ? Math.max(ex, (y1 + y2) / 2) : Math.min(ex, (y1 + y2) / 2)) + d * bow * .75;
      ctx.fillStyle = v.plain ? COL.ink : COL[q]; ctx.globalAlpha = (a || z).dim ? .25 : .8; ctx.beginPath(); ctx.moveTo(x1, y1); const wd = x2 - x1, cy = top + (top - (y1 + y2) / 2) / 3;
      // Höhe des Bogens über jeder Note, damit Fingersatz und Namen ausweichen
      in_.forEach((g) => { let l = 0, h = 1; for (let i = 0; i < 12; i++) { const m = (l + h) / 2, x = 3 * (1 - m) ** 2 * m * .2 + 3 * (1 - m) * m * m * .8 + m ** 3; if (x * wd < g.x - x1) l = m; else h = m; } g.arc = (1 - l) ** 3 * y1 + 3 * (1 - l) * l * cy + l ** 3 * y2; g.slur = d; });
      ctx.bezierCurveTo(x1 + wd * .2, cy, x2 - wd * .2, cy, x2, y2); ctx.bezierCurveTo(x2 - wd * .2, cy + d * sp * .28, x1 + wd * .2, cy + d * sp * .28, x1, y1); ctx.fill(); ctx.globalAlpha = 1;
    }
    for (const g of list) {
      ctx.globalAlpha = g.dim ? .25 : 1; ctx.fillStyle = ctx.strokeStyle = g.col;
      const rx = sp * .66, ry = sp * .47, open = g.dur >= 2;
      const lo = Math.min(...g.st), hi = Math.max(...g.st);
      ctx.save(); ctx.fillStyle = hue('#8d968a');
      for (let s = lowest[q] - 2; s >= lo; s -= 2) ctx.fillRect(g.x - rx * 1.7, Y(q, s) - .6, rx * 3.4, 1.2);
      for (let s = lowest[q] + 10; s <= hi; s += 2) ctx.fillRect(g.x - rx * 1.7, Y(q, s) - .6, rx * 3.4, 1.2);
      ctx.restore();
      g.ns.forEach((n, i) => {
        const y = Y(q, g.st[i]), col = v.state?.(n) || g.col; ctx.fillStyle = ctx.strokeStyle = col;
        ctx.save(); ctx.translate(g.x, y); ctx.rotate(-.32); ctx.beginPath();
        if (open) { ctx.lineWidth = sp * .2; ctx.ellipse(0, 0, rx * .92, ry * .86, 0, 0, 7); ctx.stroke(); } else { ctx.ellipse(0, 0, rx, ry, 0, 0, 7); ctx.fill(); }
        ctx.restore();
        if ([.375, .75, 1.5, 3, 6].includes(g.dur)) { ctx.beginPath(); ctx.arc(g.x + rx * 1.75, y - (g.st[i] % 2 ? 0 : sp * .28), sp * .17, 0, 7); ctx.fill(); }
        if (n.art && i === (g.up ? 0 : g.ns.length - 1)) {
          const s1 = g.up ? 1 : -1, ay = y + s1 * sp * (g.st[i] % 2 === lowest[q] % 2 ? 1.5 : 1) * (g.up ? 1 : 1);
          if (n.art.includes('!')) { ctx.beginPath(); ctx.arc(g.x, g.st[i] <= lowest[q] - 2 || g.st[i] >= lowest[q] + 10 ? y + s1 * sp : ay, sp * .2, 0, 7); ctx.fill(); }
          if (n.art.includes('>')) { ctx.lineWidth = sp * .17; ctx.beginPath(); ctx.moveTo(g.x - sp * .6, ay - sp * .3); ctx.lineTo(g.x + sp * .6, ay); ctx.lineTo(g.x - sp * .6, ay + sp * .3); ctx.stroke(); }
        }
        if (n.acc != null) accidental(ctx, g.x - rx * 2.25 - (i % 2 && Math.abs(g.st[i] - g.st[i - 1]) < 5 && g.ns[i - 1].acc != null ? rx * 1.3 : 0), y, sp, n.acc);
      });
      g.ns.forEach((n, i) => { if (!n.next) return;
        const y = Y(q, g.st[i]), d = g.up ? 1 : -1, x1 = Math.min(X(n.next.t), w + 8); ctx.strokeStyle = g.col; ctx.lineWidth = sp * .16; ctx.beginPath();
        ctx.moveTo(g.x + rx * .9, y + d * sp * .6); ctx.quadraticCurveTo((g.x + x1) / 2, y + d * sp * 1.5, x1 - rx * .9, y + d * sp * .6); ctx.stroke(); });
      if (g.dur < 4) {
        const x = g.x + (g.up ? rx * .92 : -rx * .92), y0 = Y(q, g.up ? lo : hi); let y1 = g.beam ? g.beam.y : g.up ? Y(q, hi) - 3.3 * sp : Y(q, lo) + 3.3 * sp;
        g.sx = x; ctx.fillStyle = g.col; ctx.fillRect(x - .8, Math.min(y0, y1), 1.6, Math.abs(y1 - y0));
        if (g.dur < .9 && !g.beam) for (let f = 0; f < (g.dur < .4 && Math.abs(g.dur - 1 / 3) > .01 ? 2 : 1); f++) {
          const d = g.up ? 1 : -1, y2 = y1; y1 += d * f * sp * .8; ctx.lineWidth = sp * .2; ctx.strokeStyle = g.col; ctx.beginPath(); ctx.moveTo(x, y1);
          ctx.bezierCurveTo(x + sp * .1, y1 + d * sp * .9, x + sp * 1.1, y1 + d * sp * 1.1, x + sp * .7, y1 + d * sp * 2.2); ctx.stroke(); y1 = y2;
        }
      }
      if (g.beam && g.beam.run[g.beam.run.length - 1] === g) {
        const run = g.beam.run.filter((x) => x.sx !== undefined), d = g.up ? 0 : -sp * .45, two = (x) => x && x.dur < .45 && Math.abs(x.dur - 1 / 3) > .01, dy = (g.up ? 1 : -1) * sp * .78;
        const a0 = run[0], z0 = run[run.length - 1], at = (x) => a0.beam.y + (z0.beam.y - a0.beam.y) * ((x - a0.sx) / (z0.sx - a0.sx || 1)), band = (x1, x2, o) => { ctx.beginPath(); ctx.moveTo(x1, at(x1) + o); ctx.lineTo(x2, at(x2) + o); ctx.lineTo(x2, at(x2) + o + sp * .45); ctx.lineTo(x1, at(x1) + o + sp * .45); ctx.fill(); };
        ctx.fillStyle = v.plain ? COL.ink : COL[q]; band(a0.sx - .8, g.sx + .8, d);
        run.forEach((x, i) => { if (!two(x)) return; const nx = run[i + 1]; if (two(nx)) band(x.sx - .8, nx.sx + .8, d + dy); else if (!two(run[i - 1])) { const x1 = i ? x.sx - sp * .9 : x.sx; band(x1, x1 + sp * .9, d + dy); } });
        if (Math.abs(g.dur - 1 / 3) < .01 && run.length === 3) { ctx.font = `italic 800 ${Math.max(11, sp * 1.15)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('3', (run[0].sx + g.sx) / 2, (a0.beam.y + z0.beam.y) / 2 + (g.up ? -sp * .85 : sp * .95)); }
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const dot = (s) => (g.up ? 1 : -1) === s && g.ns.some((n) => /[!>]/.test(n.art || ''));
      if (v.fingers !== false && g.ns.some((n) => n.finger && !n.easy)) {
        const size = v.tiny ? sp * 1.25 : Math.max(11, sp * 1.15); ctx.font = `700 ${size}px ${FONT}`; ctx.fillStyle = hue('#566457');
        const fs = g.ns.map((n) => !n.easy && n.finger).filter(Boolean).reverse(), lh = Math.max(sp * 1.15, size * .9);
        const trip = g.beam && Math.abs(g.dur - 1 / 3) < .01 ? sp * 1.1 : 0, hi0 = Math.min(base[q] - 4 * sp, Y(q, hi) - sp, g.up && g.dur < 4 ? (g.beam ? g.beam.y - trip : Y(q, hi) - 3.3 * sp) : 1e9, dot(-1) ? Y(q, hi) - sp * 1.7 : 1e9), room = fs.length * lh + sp * .7;
        // Unter einen hohen Bogen passt der Fingersatz noch darunter
        const hiY = Math.max(g.slur === -1 && hi0 - g.arc < room ? Math.min(hi0, g.arc) : hi0, q === hs[0] ? sp * 1.6 + (fs.length - 1) * lh : 0);
        const loY = Math.max(base[q], Y(q, lo) + sp, !g.up && g.dur < 4 ? (g.beam ? g.beam.y : Y(q, lo) + 3.3 * sp) : -1e9, g.slur === 1 ? g.arc : -1e9, dot(1) ? Y(q, lo) + sp * 1.7 : -1e9);
        // Reicht der Platz unten nicht, rückt die Zahlenreihe neben den Hals nach oben
        const end = loY + sp * 1.1 + (fs.length - 1) * lh, over = q === 'l' && fs.length > 1 ? Math.max(0, end - (h - sp * .75)) : 0, sx = over ? sp * .5 : 0, loS = Math.max(loY + sp * 1.1 - over, Y(q, lo) + sp * 1.3);
        fs.forEach((f, i) => ctx.fillText(f, g.x + sx, q === 'r' ? hiY - sp * .9 - (fs.length - 1 - i) * lh : loS + i * lh));
      }
      if (v.names) {
        ctx.font = `800 ${Math.max(12, sp * 1.25)}px ${FONT}`; ctx.fillStyle = g.col;
        const txt = v.hands === 'b' && g.ns.length > 1 ? g.ns.map((n) => nameP(n.p)).join('') : g.ns.map((n) => nameP(n.p)).join(' ');
        const y = q === 'r' ? Math.max(base.r + sp * 1.9, Y(q, lo) + sp * 1.7, !g.up && g.dur < 4 ? (g.beam ? g.beam.y : Y(q, lo) + 3.3 * sp) + sp : 0, g.slur === 1 ? g.arc + sp * 1.1 : 0, dot(1) ? Y(q, lo) + sp * 2.6 : 0) : Math.min(base.l - 5.6 * sp, Y(q, hi) - sp * 1.6, g.up && g.dur < 4 ? (g.beam ? g.beam.y : Y(q, hi) - 3.3 * sp) - sp : 1e9, g.slur === -1 ? g.arc - sp * 1.1 : 1e9, dot(-1) ? Y(q, hi) - sp * 2.6 : 1e9);
        ctx.fillText(txt, g.x, y);
      }
      ctx.globalAlpha = 1;
    }
    for (const r of c.rests) if (r.hand === q && (!v.only || (r.bar >= v.only[0] && r.bar <= v.only[1]))) drawRest(ctx, r, X, base[q], sp, c.barBeats, w, v, c.meter[1] === 8);
  }
  if (v.chords) { ctx.font = `800 ${Math.max(16, sp * 1.7)}px ${FONT}`; ctx.fillStyle = COL.l; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; for (const k of v.chords) { const x = X(k.t); if (x > left - 60 && x < w + 40 && (!v.only || (k.t >= c.voices[0].bars[v.only[0]].start - 1e-6 && k.t < c.voices[0].bars[v.only[1]].start + c.voices[0].bars[v.only[1]].len - 1e-6))) ctx.fillText(symText(k.n), x - 6, sp * 1.3); } }
  // Liedtext: jede Silbe unter ihrem Ton, bei Platzmangel rückt sie etwas nach rechts. at: Stelle, an der gerade gespielt wird
  const sung = v.text?.length ? v.text : null, sy = sung && (v.hands === 'b' ? base.r + sp * (c.dyn && !v.names ? 3.2 : 4.05) : Math.min(h - 9, base[hs[0]] + sp * (hs[0] === 'l' ? 4.4 : v.names ? 4.5 : 3.1)));
  if (sung) {
    const fz = v.tiny ? sp * 1.4 : Math.max(13, sp * 1.45), F1 = `700 ${fz}px ${FONT}`; let end = -1e9, was = null; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = F1;
    sung.forEach((k, i) => {
      if (v.only && (k.bar < v.only[0] || k.bar > v.only[1])) return; const x0 = X(k.t); if (x0 < -80 || x0 > w + 80) return; const tw = ctx.measureText(k.s).width; let x = Math.max(x0 - Math.min(tw / 2, sp * 1.6), end + (was?.more ? 0 : fz * .32)); if (was?.more && x - end < fz * .7) x = end; const on = v.at !== undefined && v.at >= k.t - .03 && v.at < (sung[i + 1]?.t ?? c.end) - .03;
      if (was?.more && x - end > fz * .7) { ctx.fillStyle = hue('#566457'); ctx.fillText('-', (x + end) / 2 - fz * .17, sy); } ctx.globalAlpha = v.from !== undefined && (k.bar < v.from || k.bar > v.to) ? .25 : 1; ctx.fillStyle = on ? hue('#2f7d4f') : COL.ink; if (on) ctx.font = `850 ${fz}px ${FONT}`; ctx.fillText(k.s, x, sy); if (on) ctx.font = F1; ctx.globalAlpha = 1; end = x + tw; was = k;
    });
  }
  // Lautstärke zwischen den Systemen bzw. darunter
  if (c.dyn && !v.free) {
    // Mit Liedtext ist unter der Zeile kein Platz mehr: dann darüber, links neben dem Fingersatz
    const up = sung && (v.hands !== 'b' || v.names), y = up ? Math.max(sp, top - sp * 2.4) : v.hands === 'b' ? (base.r + base.l - 4 * sp) / 2 + (sung ? sp * 1.6 : 0) : Math.min(h - sp * .9, base[v.hands] + sp * (v.names && v.hands === 'r' ? 5 : 3.9)); ctx.fillStyle = ctx.strokeStyle = COL.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    c.dyn.forEach((k, i) => {
      if (v.only && (k.bar < v.only[0] || k.bar > v.only[1])) return; const x = X(k.t), x2 = X(k.end, true) - sp; if (x2 < left || x > w + 20) return;
      if (up && k.d.length === 1 && '<>'.includes(k.d)) return; if (k.d === '<' || k.d === '>') { const [a, b] = k.d === '<' ? [0, .45] : [.45, 0]; ctx.lineWidth = sp * .14; for (const m of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x, y + m * a * sp); ctx.lineTo(x2, y + m * b * sp); ctx.stroke(); } }
      else { ctx.font = `italic 800 ${Math.max(14, sp * 1.7)}px Georgia, "Times New Roman", serif`; ctx.fillText(k.d, x - sp * (up ? 2.7 : v.names ? 2.3 : .6), y); }
    });
  }
  // Wiederholungszeichen für Erklärbilder
  if (v.rep) { const x1 = X(0) - sp * 1.6, x2 = Math.min(w - 8, X(c.end) - sp * .4); ctx.fillStyle = COL.ink; for (const [x, s] of [[x1, 1], [x2, -1]]) { ctx.fillRect(s > 0 ? x - 4 : x, top, 4, bot - top); ctx.fillRect(x + s * 5 - .6, top, 1.4, bot - top); for (const k of [1.5, 2.5]) { ctx.beginPath(); ctx.arc(x + s * (5 + sp * .55), base[hs[0]] - k * sp, sp * .2, 0, 7); ctx.fill(); } } }
  if (v.caption) { ctx.font = `700 14px ${FONT}`; ctx.fillStyle = hue('#566457'); ctx.textAlign = 'center'; c.notes.forEach((n, i) => ctx.fillText(v.caption[i] || '', X(n.t), h - 12)); }
  // Schlüsselbereich deckt durchlaufende Noten ab
  const cw = left + headWidth(sp, key, v.showMeter);
  ctx.fillStyle = v.paper || hue('#fffdf8'); ctx.fillRect(0, 0, cw, h);
  if (!v.only && !v.still) { const gr = ctx.createLinearGradient(cw, 0, cw + 14, 0); gr.addColorStop(0, v.paper || hue('#fffdf8')); gr.addColorStop(1, (v.paper || hue('#fffdf8')) + '00'); ctx.fillStyle = gr; ctx.fillRect(cw, 0, 14, h); }
  ctx.strokeStyle = hue('#8d968a'); ctx.lineWidth = 1;
  for (const q of hs) {
    for (let i = 0; i < 5; i++) { const y = Math.round(base[q] - i * sp) + .5; ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(cw + 14, y); ctx.stroke(); }
    put(ctx, q === 'r' ? G : F, left + sp * 1.9, q === 'r' ? base[q] - sp : base[q] - 3 * sp, sp, COL.ink);
    if (key) SIG[Math.sign(key)].slice(0, Math.abs(key)).forEach((st, i) => accidental(ctx, left + sp * (4.05 + i * .95), Y(q, st - (q === 'l' ? 14 : 0)), sp, Math.sign(key), COL.ink));
    if (v.showMeter) {
      ctx.fillStyle = COL.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `900 ${sp * 2.3}px ${FONT}`;
      const x = cw - sp * .7; ctx.fillText(c.meter[0], x, base[q] - sp * 2.95); ctx.fillText(c.meter[1], x, base[q] - sp * .95);
    }
  }
  if (hs.length > 1) { ctx.fillStyle = COL.ink; ctx.fillRect(left, top, 2, bot - top); }
  return { clefRight: cw };
}

function accidental(ctx, x, y, sp, acc, col) {
  ctx.save(); if (col) ctx.strokeStyle = col; ctx.lineWidth = sp * .15; ctx.beginPath();
  if (acc === 2) { ctx.lineWidth = sp * .24; ctx.moveTo(x - sp * .38, y - sp * .38); ctx.lineTo(x + sp * .38, y + sp * .38); ctx.moveTo(x + sp * .38, y - sp * .38); ctx.lineTo(x - sp * .38, y + sp * .38); ctx.stroke(); }
  else if (acc === 1) {
    ctx.moveTo(x - sp * .2, y - sp * 1.15); ctx.lineTo(x - sp * .2, y + sp * 1.3); ctx.moveTo(x + sp * .22, y - sp * 1.3); ctx.lineTo(x + sp * .22, y + sp * 1.15); ctx.stroke();
    ctx.lineWidth = sp * .32; ctx.beginPath(); ctx.moveTo(x - sp * .52, y - sp * .28); ctx.lineTo(x + sp * .54, y - sp * .56); ctx.moveTo(x - sp * .52, y + sp * .56); ctx.lineTo(x + sp * .54, y + sp * .28); ctx.stroke();
  } else if (acc === 0) {
    ctx.moveTo(x - sp * .25, y - sp * 1.4); ctx.lineTo(x - sp * .25, y + sp * .62); ctx.moveTo(x + sp * .25, y - sp * .62); ctx.lineTo(x + sp * .25, y + sp * 1.4); ctx.stroke();
    ctx.lineWidth = sp * .3; ctx.beginPath(); ctx.moveTo(x - sp * .25, y - sp * .36); ctx.lineTo(x + sp * .25, y - sp * .58); ctx.moveTo(x - sp * .25, y + sp * .58); ctx.lineTo(x + sp * .25, y + sp * .36); ctx.stroke();
  } else for (let i = 0; i > acc; i--) { const o = x + i * sp * .55; ctx.beginPath();
    ctx.moveTo(o - sp * .3, y - sp * 1.9); ctx.lineTo(o - sp * .3, y + sp * .62); ctx.bezierCurveTo(o + sp * .7, y - sp * .1, o + sp * .5, y - sp * .9, o - sp * .3, y - sp * .25); ctx.stroke();
  }
  ctx.restore();
}
function drawRest(ctx, r, X, base, sp, barBeats, w, v, eight) {
  const one = (t, d, x = X(t)) => {
    if (x < -30 || x > w + 30) return;
    ctx.fillStyle = COL.ink; ctx.strokeStyle = COL.ink;
    if (d >= 4) ctx.fillRect(x - sp * .65, base - 3 * sp, sp * 1.3, sp * .5);
    else if (d === 2) ctx.fillRect(x - sp * .65, base - 2.5 * sp, sp * 1.3, sp * .5);
    else if (d === 1) put(ctx, Q, x, base - 2 * sp, sp, COL.ink);
    else { ctx.lineWidth = sp * .16; for (let i = 0; i < (d < .4 && Math.abs(d - 1 / 3) > .01 ? 2 : 1); i++) { const e = i * sp, o = -i * sp * .22; ctx.beginPath(); ctx.arc(x + o - sp * .3, base - 2.6 * sp + e, sp * .24, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + o - sp * .3, base - 2.4 * sp + e); ctx.quadraticCurveTo(x + o + sp * .2, base - 2.2 * sp + e, x + o + sp * .42, base - 2.8 * sp + e); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(x + sp * .42, base - 2.8 * sp); ctx.lineTo(x - (d < .4 ? sp * .3 : 0), base - (d < .4 ? 0 : .9) * sp); ctx.stroke(); }
  };
  ctx.globalAlpha = v.from !== undefined && (r.bar < v.from || r.bar > v.to) ? .25 : .75;
  if (r.dur === barBeats) one(r.t, 4, X(r.t + r.dur / 2) - v.px * .3);
  else if (r.dur < .5) one(r.t, r.dur);
  else { let t = r.t, d = r.dur; while (d > .2) { const f = Math.round((t % 1) * 4) % 4, max = eight ? 1.5 - Math.round((t % 1.5) * 4) / 4 : f % 2 ? .25 : f ? .5 : 4, p = [2, 1, .5, .25].find((x) => x <= max && x <= d + 1e-6); if (!p) break; one(t, p); t += p; d -= p; } } // erst auf den Schlag auffüllen, dann große Werte
  ctx.globalAlpha = 1;
}

/** Kleines Notenbeispiel für Erklärungen und Karteikarten */
const kept = new Set(); let tm;
/** Nach dem Drehen neu zeichnen */
export const redraw = (cv, f) => { cv._draw = f; kept.add(cv); f(); };
if (typeof addEventListener === 'function') addEventListener('resize', () => { clearTimeout(tm); tm = setTimeout(() => kept.forEach((c) => (c.isConnected ? c._draw() : kept.delete(c))), 120); });
export const snippet = (cv, o) => redraw(cv, () => cv.clientWidth && sketch(cv, o));
function sketch(cv, { notes, clef = 'g', names = false, caption, meter, key, plain = true, fingers = false, rep, dyn, bars = false }) {
  const hand = clef === 'f' ? 'l' : 'r', c = compile({ [hand]: notes, meter, dyn, key, id: 's' });
  const { ctx, w, h } = fit(cv), { sp } = layout(h, hand, names);
  const x0 = headWidth(sp, key, !!meter) + sp * (c.notes.some((n) => n.acc != null) ? 3.6 : 2), px = Math.min(64, (w - x0 - 8) / Math.max(1, c.end));
  drawScore(ctx, w, h, c, { hands: hand, names, fingers, pos: 0, px, x0: x0 + (c.notes.length === 1 && !c.rests.length ? (w - x0) * .3 : 0), ...(bars ? { only: [0, c.bars - 1] } : {}), plain, caption, rep, free: !dyn && !bars, still: true, key, showMeter: !!meter, paper: hue('#fffdf8') });
}
