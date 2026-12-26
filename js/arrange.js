// Eigene Stücke aufbereiten: Notenwerte, Pausen, leichte Fassung und geschätzte Stufe
// Note: [Beginn, Dauer, Taste, Name, Vorzeichen, Oktave, Hand, Finger, Takt, Haltebogen]
import { spell, parsePitch } from './theory.js';
const VALS = [4, 3, 2, 1.5, 1, .75, 2 / 3, .5, .375, 1 / 3, .25, 1 / 6, .125], EPS = .012;
export const r4 = (x) => Math.round(x * 1e4) / 1e4;
/** Eine Länge in schreibbare Notenwerte zerlegen, an Taktstrichen geteilt: [[Beginn, Dauer, Takt], …] */
export function pieces(t, len, bars) {
  const out = []; let guard = 0, b = 0;
  while (len > .06 && guard++ < 200) {
    while (b < bars.length - 1 && bars[b][0] + bars[b][1] <= t + EPS) b++;
    const [s, L] = bars[b], pos = t - s, room = Math.min(len, b < bars.length - 1 || pos < L - EPS ? L - pos : len), beat = Math.floor(pos + EPS) + 1 - pos, on = beat > 1 - EPS;
    let d = VALS.find((v) => Math.abs(v - room) < EPS && (on || v <= beat + EPS || Math.abs(pos % .5) < EPS));
    if (!d) { const lim = on ? room : Math.min(room, beat); d = VALS.find((v) => Math.abs(v - lim) < EPS) || VALS.find((v) => v <= lim + EPS); }
    if (!d) break; out.push([r4(t), r4(d), b]); t += d; len -= d;
  }
  return out;
}
/** Aus einfachen Tönen { t, d, m, h, f } ein fertiges Stück im Speicherformat bauen */
export function build(list, bars, head) {
  const notes = [], rests = [], hands = ['r', 'l'].filter((h) => list.some((n) => n.h === h)).join('');
  for (const n of list) { const p = n.p || parsePitch(spell(n.m, head.key)), ps = pieces(n.t, n.d, bars); ps.forEach(([t, d, b], i) => notes.push([t, d, n.m, p.letter, p.acc, p.oct, n.h, i ? 0 : n.f || 0, b, i < ps.length - 1 ? 1 : 0])); }
  for (const h of hands) {
    const on = notes.filter((n) => n[6] === h).map((n) => [n[0], n[0] + n[1]]).sort((a, b) => a[0] - b[0]); let i = 0, end = 0;
    bars.forEach(([s, L], b) => { end = Math.max(end, s); const gap = (x) => { if (x - end > .1) for (const [t, d] of pieces(end, x - end, bars)) rests.push([t, d, h, b]); }; for (; i < on.length && on[i][0] < s + L - EPS; i++) { gap(on[i][0]); end = Math.max(end, on[i][1]); } gap(s + L); });
  }
  notes.sort((a, b) => a[0] - b[0] || a[2] - b[2]);
  return { ...head, hands, notes, rests, bars };
}
/** Töne ohne Haltebogen-Teile: jeder gespielte Ton genau einmal, mit voller Länge */
export function played(o) {
  const open = new Map(), out = [];
  for (const [t, d, m, letter, acc, oct, h, f, , tie] of o.notes) { const k = h + m, w = open.get(k); if (w && Math.abs(w.t + w.d - t) < EPS) { w.d += d; if (!tie) open.delete(k); continue; } const n = { t, d, m, h, f, p: { letter, acc, oct } }; out.push(n); if (tie) open.set(k, n); else open.delete(k); }
  return out;
}
/** Leichte Fassung: rechts die Oberstimme ohne ganz schnelle Töne (ab vier pro Sekunde), links nur der Bass */
export function lite(o) {
  const all = played(o), out = [], two = o.hands.length > 1;
  const steady = (t, s) => { const x = (t - s) * 2; return Math.abs(x - Math.round(x)) < .03; };
  const barAt = (t) => { let i = o.bars.length - 1; while (i > 0 && o.bars[i][0] > t + EPS) i--; return i; };
  for (const h of o.hands) {
    const at = new Map(); all.filter((n) => n.h === h).forEach((n) => (at.get(n.t) || at.set(n.t, []).get(n.t)).push(n));
    let ev = [...at.entries()].sort((a, b) => a[0] - b[0]).map(([t, ns]) => { ns.sort((a, b) => a.m - b.m); return { ...(h === 'r' || !two ? ns[ns.length - 1] : ns[0]), t }; });
    if (h === 'r' || !two) { const sec = 60 / (o.bpm || 80), q = ev.filter((n, i) => steady(n.t, o.bars[barAt(n.t)][0]) || Math.min(n.t - (ev[i - 1]?.t ?? -9), (ev[i + 1]?.t ?? 1e9) - n.t) * sec > .25); if (q.length > ev.length * .3) ev = q; }
    else { // Bass: der erste Ton jedes halben Takts, wenn er sich ändert
      const seen = new Map(); for (const n of ev) { const b = barAt(n.t), [s, L] = o.bars[b], half = L >= 4 && n.t - s >= L / 2 - EPS ? 1 : 0, k = b * 2 + half, w = seen.get(k); if (!w || (n.m < w.m && n.t - w.t < 1 - EPS && w.t - s - (half * L) / 2 > EPS)) seen.set(k, n); }
      ev = [...seen.entries()].sort((a, b) => a[0] - b[0]).map((x) => x[1]).filter((n, i, l) => !i || barAt(n.t) !== barAt(l[i - 1].t) || n.m % 12 !== l[i - 1].m % 12);
    }
    ev.forEach((n, i) => { const nx = ev[i + 1]?.t ?? Infinity, [s, L] = o.bars[barAt(n.t)], gap = nx - n.t, bass = h === 'l' && two; out.push({ ...n, f: 0, d: bass ? Math.min(gap, s + L - n.t) : gap <= 1.01 || gap < n.d + .3 ? gap : Math.max(n.d, .5) }); });
  }
  const { notes, rests, bars, hands, id, ...head } = o;
  return { ...build(out, bars, head), id: id + '~' };
}
/** Vorzeichen nach dem Verschieben um n Halbtöne */
export const keyAfter = (key, n) => { if (!n) return key || 0; const k = ((((key || 0) + 7 * n + 5) % 12) + 12) % 12 - 5; return k; };
/** Ganzes Stück verschieben. Die Notennamen richten sich nach der neuen Tonart */
export function shift(o, n) {
  const key = keyAfter(o.key, n), src = o.src && { r: o.src.r.map(([d, m]) => [d, m.map((x) => x + n)]), l: o.src.l.map(([d, m]) => [d, m.map((x) => x + n)]) };
  return { ...o, key, ...(src ? { src } : {}), notes: o.notes.map(([t, d, m, , , , h, , b, tie]) => { const p = parsePitch(spell(m + n, key)); return [t, d, m + n, p.letter, p.acc, p.oct, h, 0, b, tie]; }) };
}
/** Kürzester Weg zur Tonart mit den wenigsten Vorzeichen */
export const easiest = (o) => [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5, 6].reduce((a, n) => (Math.abs(keyAfter(o.key, n)) < Math.abs(keyAfter(o.key, a)) ? n : a), 0);
/** Woran sich Schwierigkeit ablesen lässt, aus einem übersetzten Stück */
export function traits(c) {
  const ns = c.notes.filter((n) => !n.tied), s = 60 / (c.song.bpm || 80), by = { r: new Map(), l: new Map() };
  for (const n of ns) { const k = n.t.toFixed(3); (by[n.hand].get(k) || by[n.hand].set(k, []).get(k)).push(n.midi); }
  const top = (l) => { l.sort((a, b) => a - b); return l[Math.floor((l.length - 1) * .8)] || 0; }, rate = {}, jump = {}; let grip = 0, wide = 0, ev = 0;
  for (const h of 'rl') {
    const e = [...by[h].entries()].map(([t, m]) => [+t, m]).sort((a, b) => a[0] - b[0]), w = new Map(); e.forEach(([t]) => { const k = Math.floor((t * s) / 3); w.set(k, (w.get(k) || 0) + 1); });
    rate[h] = top([...w.values()]) / 3; jump[h] = e.length > 1 ? e.slice(1).reduce((a, [, m], i) => a + Math.min(12, Math.abs(m[m.length - 1] - e[i][1][e[i][1].length - 1])), 0) / (e.length - 1) : 0;
    for (const [, m] of e) { ev++; grip += m.length - 1; if (Math.max(...m) - Math.min(...m) >= 10) wide++; }
  }
  const ms = ns.map((n) => n.midi), cross = [...by.l.keys()].filter((k) => !by.r.has(k)).length;
  return [Math.log1p(rate.r), Math.log1p(rate.l), by.r.size && by.l.size ? 1 : 0, Math.min(3, grip / ev), Math.min(.5, wide / ev), Math.min(12, jump.r), Math.min(12, jump.l), Math.min(48, Math.max(...ms) - Math.min(...ms)) / 12, Math.min(1, ns.filter((n) => n.acc != null).length / ns.length * 4), Math.min(5, Math.abs(c.song.key || 0)), Math.min(1, cross / (by.l.size || 1)), Math.min(4, Math.log2(c.bars))];
}
const WEIGHT = [.978, 1.584, 1.089, 1.224, .555, .806, .442, .001, 1.531, .392, .718, 2.728, -.505]; // an den eingebauten Liedern angepasst, im Mittel 1,7 Stufen genau
/** Geschätzte Stufe von 1 bis 17, 17 heißt: schwerer als der Lernpfad */
export function gauge(c) { const x = [1, ...traits(c)].reduce((a, v, i) => a + v * WEIGHT[i], 0); return Math.max(1, Math.min(17, Math.round(x + Math.max(0, x - 9) * .3))); }
