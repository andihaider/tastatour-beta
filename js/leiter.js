// Leiter zum Wunschlied: sucht unter allen Liedern Zwischenstücke, die genau das üben, was das Ziel verlangt, vom Leichten zum Schweren.
// Hängt nur von den Noten ab, nicht vom Lernstand. So bleibt die Leiter stehen, während man sie hochklettert
import { SONGS, hardness, isXmas } from './songs.js';
import { compile } from './theory.js';
import { needs, home } from './bedarf.js';
import { store } from './store.js';
import { stageNow } from './game.js';

const SKIP = new Set(['beide', 'key', 'lang']), facts = new Map(), done = new WeakMap(); let N = null;
/** Was ein Lied verlangt, dazu Tonart, Taktart und Bewegung. Je Lied einmal gerechnet */
export function factsOf(s) {
  if (facts.has(s.id) && !s.own) return facts.get(s.id); const c = compile(s), l = needs(c), notes = c.notes.filter((n) => !n.tied), rate = (h) => notes.filter((n) => n.hand === h).length / Math.max(1, c.end);
  const f = { ids: new Set(l.map((x) => x.id)), name: Object.fromEntries(l.map((x) => [x.id, x.title])), key: s.key || 0, moll: home(c)[1] === 'moll', meter: c.meter.join('/'), two: !!(s.r && s.l), r: rate('r'), l: rate('l') }; facts.set(s.id, f); return f;
}
export const levelOf = (s) => (s.own ? Math.min(17, hardness(s)) : s.level || hardness(s));
/** Alle Lieder einmal lesen, in kleinen Häppchen, damit das Bild nicht stockt */
export async function ready() { let t = performance.now(); for (const s of SONGS) { factsOf(s); if (performance.now() - t > 12) { await new Promise((r) => setTimeout(r)); t = performance.now(); } } }
const rare = (id) => { if (!N) { N = {}; for (const s of SONGS) for (const k of factsOf(s).ids) N[k] = (N[k] || 0) + 1; } return Math.log(SONGS.length / (N[id] || 1)) * (id === 'weit' ? .5 : 1); };
const root = (id) => id.replace(/\d+$/, '').replace('links', '');
/** [{ song, ids: was es übt, neu: was davon hier zum ersten Mal kommt, why }] */
export function ladder(goal) {
  if (done.has(goal)) return done.get(goal); const g = factsOf(goal), top = levelOf(goal), want = [...g.ids].filter((k) => !SKIP.has(k)), have = new Set(), out = [], n = top < 4 ? 1 : top < 7 ? 2 : top < 10 ? 3 : top < 13 ? 4 : 5, from = Math.max(1, top - 2 - n * 1.6);
  for (let i = 0; i < n; i++) {
    const lo = from + ((top - from) * i) / n, hi = from + ((top - from) * (i + 1)) / n; let best = null;
    for (const s of SONGS) {
      const lv = s.level; if (!(lv >= lo - .01 && lv < hi - .01) || s.id === goal.id || root(s.id) === root(goal.id) || out.some((x) => x.song.id === s.id || root(x.song.id) === root(s.id))) continue;
      const f = factsOf(s), hit = want.filter((k) => f.ids.has(k)); let v = 0; for (const k of hit) v += rare(k) * (have.has(k) ? .45 : 1);
      v += (f.meter === g.meter ? .5 : 0) + (f.moll === g.moll ? .5 : 0) + (f.key === g.key ? .5 : Math.abs(f.key - g.key) < 2 ? .2 : 0) + (f.two === g.two ? .3 : 0) - .35 * Math.min(2, Math.abs(f.l - g.l)) - .2 * Math.min(2, Math.abs(f.r - g.r)) - .12 * [...f.ids].filter((k) => !g.ids.has(k)).length - (isXmas(s) && !isXmas(goal) ? 1 : 0);
      if (!best || v > best.v) best = { v, song: s, ids: hit, f };
    }
    if (!best) continue; const neu = best.ids.filter((k) => !have.has(k)).sort((a, b) => rare(b) - rare(a)), old = best.ids.filter((k) => have.has(k)).sort((a, b) => rare(b) - rare(a)); neu.forEach((k) => have.add(k));
    const why = [...neu, ...old].slice(0, 2).map((k) => g.name[k]); if (why.length < 2 && best.f.moll === g.moll && best.f.key === g.key) why.push('Gleiche Tonart'); else if (why.length < 2 && best.f.meter === g.meter && g.meter !== '4/4') why.push('Gleicher Takt');
    out.push({ song: best.song, ids: best.ids, neu, why: why.join(', ') || 'Macht deine Hände sicherer' });
  }
  done.set(goal, out); return out;
}
/** Sprossen für diesen Spieler: was weit unter der eigenen Stufe liegt und nie gespielt wurde, fällt weg. ok = sitzt mit zwei Sternen */
export const rungs = (goal) => ladder(goal).map((x) => ({ ...x, stars: store.d.songs[x.song.id]?.stars || 0 })).filter((x) => x.stars || x.song.level > stageNow() - 4).map((x) => ({ ...x, ok: x.stars > 1 }));
export const nextRung = (goal) => rungs(goal).find((x) => !x.ok);
