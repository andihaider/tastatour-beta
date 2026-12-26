// Übeplan: ein Stück in Abschnitte teilen und Schritt für Schritt zusammensetzen
// Stand je Stück: store.d.parts[id] = { day, s: { 'von-bis': { n, day, due, gap } }, j: { 'x+y': 1 }, last }
import { eventsOf } from './theory.js';
import { store, dayKey, daysAgo } from './store.js';

const cache = new Map();
/** Abschnitte eines übersetzten Stücks: [{ a, b, key, no, twin }]. Gleiche Stellen tragen denselben key */
export function sections(c) {
  if (cache.has(c)) return cache.get(c);
  const bars = c.voices[0].bars, N = c.bars, up = N > 1 && bars[0].len < c.barBeats - 1e-6 ? 1 : 0, ev = eventsOf(c).length / N;
  let size = N <= 6 ? 2 : 4; while (size > 1 && ev * size > 44) size /= 2;
  const sig = bars.map((b, i) => c.notes.filter((n) => n.bar === i).map((n) => `${n.hand}${(n.t - b.start).toFixed(2)},${n.dur.toFixed(2)},${n.midi}`).sort().join(' '));
  // Der erste Abschnitt darf kürzer sein, wenn dadurch mehr gleiche Stellen zusammenfallen (Vorspiel). Nur ab zwei Treffern mehr, sonst gewinnt das gerade Raster
  const cut = (off) => {
    const l = []; let a = 0; for (let b = off || size + up; a < N; b += size) { b = Math.min(N, b); l.push([a, b - 1]); a = b; }
    const z = l[l.length - 1]; if (l.length > 1 && z[1] - z[0] + 1 <= size / 4) { l.pop(); l[l.length - 1][1] = z[1]; } return l;
  };
  const text = ([a, b]) => sig.slice(a, b + 1).join('|'), same = (l) => l.length - new Set(l.map(text)).size;
  let best = cut(0), top = same(best) + 1; for (let o = 1; o < size + up; o++) { if (o === up) continue; const l = cut(o), s = same(l); if (s > top) { best = l; top = s; } }
  const seen = new Map(), out = best.map(([a, b]) => { const t = text([a, b]), first = seen.get(t); if (!first) seen.set(t, { a, b, no: seen.size + 1 }); const f = first || seen.get(t); return { a, b, key: `${f.a}-${f.b}`, no: f.no, twin: !!first }; });
  cache.set(c, out); return out;
}
export const letter = (no) => (no <= 26 ? String.fromCharCode(64 + no) : `${letter(Math.floor((no - 1) / 26))}${letter(((no - 1) % 26) + 1)}`);
/** Übeschritte eines Abschnitts. slow: ab hier ist er langsam im Takt fertig */
export function rungs(c, { a, b }) {
  const on = ['r', 'l'].filter((h) => c.notes.some((n) => n.hand === h && !n.tied && n.bar >= a && n.bar <= b)); if (!on.length) return [];
  const hands = on.length > 1 ? 'b' : on[0], wait = (h, t) => ({ hands: h, mode: 'wait', speed: 1, t }), at = (v, t) => ({ hands, mode: 'tempo', speed: v, t });
  return [...(on.length > 1 ? [wait('r', 'Rechte Hand in Ruhe'), wait('l', 'Linke Hand in Ruhe'), wait('b', 'Beide Hände in Ruhe')] : [wait(hands, 'In Ruhe')]), at(.6, 'Langsam im Takt'), at(.8, 'Etwas schneller'), at(1, 'Volles Tempo')];
}
const SPEEDUP = 2; // nach „langsam im Takt“ kommen noch zwei Tempostufen
const stateOf = (id) => store.d.parts[id] || { day: dayKey(), s: {}, j: {} };
export const has = (id) => !!store.d.parts[id];
/** Überblick: verschiedene Abschnitte mit Stand */
export function overview(song, c) {
  const P = store.d.parts[song.id] || { s: {}, j: {} }, all = sections(c), list = all.filter((x) => !x.twin).map((x) => { const R = rungs(c, x), n = Math.min(R.length, P.s[x.key]?.n || 0); return { ...x, R, n, slow: n >= R.length - SPEEDUP, full: n >= R.length, due: P.s[x.key]?.due, at: all.filter((y) => y.key === x.key).map((y) => [y.a, y.b]) }; }).filter((x) => x.R.length);
  const sum = list.reduce((s, x) => s + x.R.length, 0), pairs = joins(all, list), J = pairs.reduce((s, p) => s + Math.min(2, P.j[p.key] || 0), 0) / 2, one = all.length > 1 ? 1 : 0;
  return { all, list, pairs, P, part: (list.reduce((s, x) => s + x.n, 0) + J + (one && P.all ? 1 : 0)) / (sum + pairs.length + one || 1), slow: list.filter((x) => x.slow).length, full: list.filter((x) => x.full).length, done: list.every((x) => x.full) && J === pairs.length && (!one || !!P.all) };
}
/** Übergänge zwischen Nachbarn, gleiche nur einmal */
function joins(all, list) {
  const out = [], ok = new Set(list.map((x) => x.key));
  for (let i = 0; i + 1 < all.length; i++) { const x = all[i], y = all[i + 1], key = `${x.key}+${y.key}`; if (ok.has(x.key) && ok.has(y.key) && !out.some((p) => p.key === key)) out.push({ key, a: x.a, b: y.b, mid: [x.b, y.a], x: x.no, y: y.no, kx: x.key, ky: y.key }); }
  return out;
}
/** Was als Nächstes dran ist: { k: 'fresh'|'rung'|'join'|'whole', … } */
export function nextUp(song, c, skip = '') {
  const o = overview(song, c), today = dayKey(), by = new Map(o.list.map((x) => [x.key, x])), rung = (x, n = x.n) => ({ k: 'rung', x, i: n, ...x.R[n], a: x.a, b: x.b });
  const due = o.list.filter((x) => x.slow && x.due && x.due <= today).sort((p, q) => (p.due < q.due ? -1 : 1))[0];
  // Höchstens zwei Auffrischungen am Tag, solange noch Neues offen ist
  if (due && (o.P.fr?.day !== today || o.P.fr.n < 2 || o.list.every((x) => x.slow))) return { ...rung(due, due.n - 1), k: 'fresh' };
  const j = o.pairs.find((p) => (o.P.j[p.key] || 0) < 2 && by.get(p.kx).slow && by.get(p.ky).slow);
  // Erst nur der letzte Takt davor und der erste danach, dann beide Abschnitte ganz
  if (j) { const [p, q] = [j.kx, j.ky].map((k) => by.get(k).R.at(-1).hands), small = !o.P.j[j.key] && j.b - j.a > 1; return { k: 'join', j, small, hands: p === q ? p : 'b', mode: 'tempo', speed: .6, t: small ? 'Der Übergang' : 'Zusammensetzen', a: small ? j.mid[0] : j.a, b: small ? j.mid[1] : j.b }; }
  const open = o.list.filter((x) => !x.slow), nx = open.find((x) => x.key !== skip) || open[0]; if (nx) return rung(nx);
  if (o.all.length > 1 && !o.P.all) return { k: 'all', hands: song.r && song.l ? 'b' : song.r ? 'r' : 'l', mode: 'tempo', speed: .6, t: 'Alles am Stück', a: 0, b: c.bars - 1 };
  const rest = o.list.filter((x) => !x.full).sort((p, q) => p.n - p.R.length - (q.n - q.R.length)), up = rest.find((x) => x.key !== skip) || rest[0]; if (up) return rung(up);
  return { k: 'whole' };
}
export const PASS = .85;
const later = (n) => dayKey(daysAgo(-n));
/** Ergebnis eintragen. Liefert true, wenn der Schritt geschafft ist */
export function mark(song, step, acc, tries = 1) {
  const P = stateOf(song.id), ok = acc >= PASS; if (!ok && !store.d.parts[song.id]) return false; // Erst der erste Erfolg beginnt den Plan
  store.d.parts[song.id] = P; delete P.off; P.last = dayKey(); if (ok) P.won = P.won?.day === dayKey() ? { day: dayKey(), n: P.won.n + 1 } : { day: dayKey(), n: 1 };
  if (step.k === 'join') { if (ok) P.j[step.j.key] = step.small ? 1 : 2; } else if (step.k === 'all') { if (ok) P.all = 1; }
  else if (step.x) {
    const s = (P.s[step.x.key] ||= { n: 0 }), L = step.x.R.length;
    if (step.k === 'fresh') { P.fr = { day: dayKey(), n: (P.fr?.day === dayKey() ? P.fr.n : 0) + 1 }; if (ok) { s.n = Math.max(s.n, step.i + 1); s.gap = Math.min(30, (s.gap || 1) * 2); s.due = later(s.gap); } else if (tries > 1 && s.drop !== dayKey()) { s.drop = dayKey(); s.n = Math.max(L - SPEEDUP - 1, s.n - 1); s.gap = 1; if (s.n < L - SPEEDUP) delete s.due; else s.due = later(1); } }
    else if (ok) { s.n = Math.max(s.n, step.i + 1); if (step.i >= L - SPEEDUP - 1) { s.gap = Math.max(1, s.gap || 1); s.due = later(s.gap); } }
    s.day = dayKey();
  }
  store.save(); return ok;
}
/** Heute genug geschafft, um den Block im Training abzuhaken? */
export const enough = (song, c) => { const w = store.d.parts[song.id]?.won; return w?.day === dayKey() && (w.n > 1 || nextUp(song, c).k === 'whole'); };
/** Läuft gerade ein Übeplan? Zuerst Fälliges, dann das Wunschlied, dann der zuletzt geübte. Nach einem Monat Pause ruht er */
export function activePlan(songById, compile) {
  const today = dayKey(), old = dayKey(daysAgo(30)), g = store.d.goal, l = [];
  for (const [id, P] of Object.entries(store.d.parts)) { const s = songById(id); if (!s || P.off || (P.last || P.day || '') < old) continue; const o = overview(s, compile(s)), due = o.list.some((x) => x.slow && x.due && x.due <= today); if (due || !o.done) l.push({ id, due, last: P.last || P.day || '' }); }
  return l.sort((a, b) => b.due - a.due || (b.id === g) - (a.id === g) || b.last.localeCompare(a.last))[0]?.id || null;
}
/** Nach dem Bearbeiten eines eigenen Stücks: Stand nur dort behalten, wo sich im Abschnitt nichts geändert hat */
export function carry(id, before, after) {
  const P = store.d.parts[id]; if (!P) return; if (!after) { delete store.d.parts[id]; return; }
  const sig = (c, k) => { const [a, b] = k.split('-').map(Number), v = c.voices[0].bars; return v[b] ? c.notes.filter((n) => n.bar >= a && n.bar <= b).map((n) => `${n.hand}${(n.t - v[a].start).toFixed(2)},${n.dur.toFixed(2)},${n.midi}`).sort().join(' ') : null; }, keys = new Set(sections(after).map((x) => x.key));
  for (const k in P.s) if (!keys.has(k) || sig(before, k) !== sig(after, k)) delete P.s[k];
  for (const k in P.j) if (k.split('+').some((x) => !P.s[x])) delete P.j[k];
  if (before.bars !== after.bars || Object.keys(P.s).length < overview(after.song, after).list.length) delete P.all; if (!Object.keys(P.s).length) delete store.d.parts[id];
}
