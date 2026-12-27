// Fingersätze suchen: für jede Hand der bequemste Weg durch das ganze Stück, auch mit Akkorden.
// Links wird gespiegelt gerechnet: Um das D gespiegelt liegen schwarze und weiße Tasten genau gleich.
const BLACK = new Set([1, 3, 6, 8, 10]), black = (m) => BLACK.has(((m % 12) + 12) % 12);
const SPAN = { 12: 9, 13: 11, 14: 12, 15: 14, 23: 4, 24: 6, 25: 10, 34: 3, 35: 6, 45: 4 }, EASY = { 12: 2, 13: 4, 14: 5.5, 15: 7.5, 23: 2, 24: 3.6, 25: 5.6, 34: 1.8, 35: 3.7, 45: 2 };
const OFF = [0, 0, 2, 4, 5.6, 7.5];
const combos = (k, from = 1) => (k === 0 ? [[]] : Array.from({ length: 6 - from }, (_, i) => from + i).flatMap((f) => combos(k - 1, f + 1).map((r) => [f, ...r])));
const SETS = [null, 1, 2, 3, 4, 5].map((k) => k && combos(k));
/** Wie bequem liegt ein Griff in sich? */
function shape(ms, fs) {
  let c = 0;
  ms.forEach((m, i) => { if (black(m) && fs[i] === 1) c += ms.length > 1 ? 1 : 2.6; if (black(m) && fs[i] === 5) c += .8; if (fs[i] === 4) c += .15; });
  for (let i = 1; i < ms.length; i++) { const k = `${fs[i - 1]}${fs[i]}`, d = ms[i] - ms[i - 1]; c += Math.abs(d - EASY[k]) * .45 + Math.max(0, d - SPAN[k]) * 6; if (k === '45' && d > 3) c += 1.6; }
  if (ms.length > 1) { const d = ms.at(-1) - ms[0], k = `${fs[0]}${fs.at(-1)}`; c += Math.abs(d - EASY[k]) * .25 + Math.max(0, d - SPAN[k]) * 4; }
  if (ms.length === 3 && ms[2] - ms[0] >= 6 && fs[0] === 1 && fs[2] === 5) c -= .8;
  return c;
}
/** Weg von Ton zu Ton: Nachbarfinger, Untersetzen, Übersetzen oder die Hand versetzen */
function step(a, f, b, g, calm) {
  const d = b - a, up = Math.sign(d), n = Math.abs(d), h = calm ? .4 : 1; if (!d) return f === g ? 0 : 1.6;
  if (Math.sign(g - f) === up) { const k = f < g ? `${f}${g}` : `${g}${f}`; const x = n - EASY[k]; return (x < 0 ? -x * .6 : x * (k[0] === '1' ? .35 : .6)) + Math.max(0, n - SPAN[k]) * 3 * h; }
  if (up > 0 && g === 1 && f > 1 && f < 5 && n < 5) return 2 + n * .35 + (black(b) ? 3 : 0) + (f === 2 ? .4 : 0);
  if (up < 0 && f === 1 && g > 1 && g < 5 && n < 5) return 2 + n * .35 + (black(a) ? 3 : 0) + (g === 2 ? .4 : 0);
  return (5.5 + n * .2 + (f === g ? 2 : 0)) * h;
}
const hand = (ms, fs) => ms.reduce((s, m, i) => s + m - OFF[fs[i]], 0) / ms.length;
function move(A, f, B, g) {
  if (A.ms.length === 1 && B.ms.length === 1) return step(A.ms[0], f[0], B.ms[0], g[0], A.calm);
  let c = Math.min(6, Math.abs(hand(A.ms, f) - hand(B.ms, g)) * (A.calm ? .25 : .5));
  B.ms.forEach((m, i) => { const k = A.ms.indexOf(m); if (k >= 0 && f[k] !== g[i]) c += B.held.has(m) ? 60 : 1.2; });
  return c;
}
/** Dieselbe Taste kurz danach mit einem anderen Finger: unruhig, nur wenn es sich lohnt */
function again(p, e, s) { let c = 0, q = p; for (let k = 0; k < 6 && q?.f; k++, q = q.prev) { let hit = false; e.ms.forEach((m, i) => { const j = q.ms.indexOf(m); if (j >= 0) { hit = true; if (q.f[j] !== s[i]) c += k < 4 ? 2.2 : 1; } }); if (hit) break; } return c; }
/** ev: [{ ms: aufsteigende Töne, calm: davor war Zeit, held: Töne, die noch liegen, fix: vorgegebene Finger }] → Finger je Ereignis */
function solve(ev) {
  let best = [{ c: 0, f: null, prev: null }], last = null;
  for (const e of ev) {
    const sets = SETS[Math.min(5, e.ms.length)].filter((s) => !e.fix || e.fix.every((x, i) => !x || x === s[i])), pool = sets.length ? sets : SETS[Math.min(5, e.ms.length)];
    best = pool.map((s) => { const own = shape(e.ms, s); let b = null; for (const p of best) { const c = p.c + own + (p.f ? move({ ...last, calm: e.calm }, p.f, e, s) + again(p, e, s) : 0); if (!b || c < b.c) b = { c, f: s, prev: p, ms: e.ms }; } return b; });
    last = e;
  }
  let p = best.reduce((a, b) => (b.c < a.c ? b : a)); const out = []; while (p?.f) { out.unshift(p.f); p = p.prev; } return out;
}
/** Fehlende Finger in einem eingelesenen Stück ergänzen. Vorhandene Fingersätze bleiben und lenken den Weg. */
export function complete(notes) {
  for (const h of ['r', 'l']) {
    const all = notes.filter((n) => n.hand === h && !n.tied); if (!all.length || all.every((n) => n.finger)) continue;
    const at = new Map(); for (const n of all) { const k = n.t.toFixed(3); at.has(k) ? at.get(k).push(n) : at.set(k, [n]); }
    const flip = (m) => (h === 'l' ? 124 - m : m), ev = []; let end = 0, before = null;
    for (const k of [...at.keys()].sort((a, b) => a - b)) {
      const ns = at.get(k).sort((a, b) => flip(a.midi) - flip(b.midi)); if (ns.length > 5) continue;
      ev.push({ ns, ms: ns.map((n) => flip(n.midi)), fix: ns.some((n) => n.finger) ? ns.map((n) => n.finger) : null, calm: !before || ns[0].t - end > .2 || ns[0].t - before[0].t >= 2, held: new Set() });
      end = Math.max(...ns.map((n) => n.t + (n.full || n.dur))); before = ns;
    }
    // Abschnitte: Nach einer Pause setzt die Hand neu an, der Weg bleibt trotzdem zusammenhängend
    solve(ev).forEach((f, i) => ev[i].ns.forEach((n, k) => { if (!n.finger) { n.finger = f[k]; n.auto = true; } }));
    tidy(ev, h);
  }
}
const white = (n) => (n.p.oct - 4) * 7 + 'cdefgab'.indexOf(n.p.letter);
/** Wie in gedruckten Ausgaben: Zahlen nur dort, wo die Hand sich bewegt. easy = im Notenbild weglassen */
function tidy(ev, h) {
  const seen = [], pos = (n) => white(n) + (h === 'l' ? n.finger : -n.finger); let last = null;
  for (const e of ev) {
    const key = e.ns.map((n) => n.midi + ':' + n.finger).join(), one = e.ns.length === 1;
    if (e.ns.every((n) => n.auto) && last && (seen.includes(key) || (one && last.ns.length === 1 && !e.calm && pos(last.ns[0]) === pos(e.ns[0])))) e.ns.forEach((n) => (n.easy = true));
    seen.push(key); if (seen.length > 10) seen.shift(); last = e;
  }
}
