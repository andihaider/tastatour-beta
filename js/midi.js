// MIDI-Dateien (.mid) lesen und als Noten aufschreiben: Raster finden, Hände trennen, Tonart bestimmen
import { build, r4 } from './arrange.js';
const fail = (user) => Object.assign(new Error(user), { user });

/** Rohdaten: Töne in Schlägen, dazu Tempo, Taktart, Tonart */
export function readMidi(buf) {
  const v = new DataView(buf), id = (p) => String.fromCharCode(...new Uint8Array(buf, p, 4)); let p = 0;
  if (buf.byteLength < 14) throw fail('Die Datei ist beschädigt. Lade sie noch einmal herunter.');
  if (id(0) === 'RIFF') { p = 20; if (buf.byteLength < 34) throw fail('Die Datei ist beschädigt. Lade sie noch einmal herunter.'); }
  if (id(p) !== 'MThd') throw fail('Das ist keine MIDI-Datei.');
  const div = v.getUint16(p + 12), count = v.getUint16(p + 10); if (div & 0x8000 || !div) throw fail('Diese MIDI-Datei hat keinen Takt, darum kann ich keine Noten daraus machen.');
  p += 8 + v.getUint32(p + 4); const parts = new Map(), tempo = [], meters = [], keys = []; let last = 0;
  for (let n = 0; n < count && p + 8 <= buf.byteLength; n++) {
    const len = v.getUint32(p + 4), stop = Math.min(buf.byteLength, p + 8 + len), track = id(p) === 'MTrk'; p += 8; if (!track) { p = stop; n--; continue; }
    let t = 0, run = 0, name = ''; const on = new Map(), prog = {}, vl = () => { let x = 0, b, g = 0; do { b = v.getUint8(p++); x = x * 128 + (b & 127); } while (b & 128 && g++ < 4); return x; };
    const part = (ch) => { const k = n + '/' + ch; if (!parts.has(k)) parts.set(k, { track: n, ch, prog: prog[ch] ?? 0, notes: [] }); const q = parts.get(k); q.name = name; return q; };
    const off = (ch, m) => { const k = ch * 128 + m, l = on.get(k); if (!l?.length) return; const s = l.shift(); if (t > s.t) part(ch).notes.push({ t: s.t / div, d: (t - s.t) / div, m, v: s.v }); };
    try {
      while (p < stop) {
        t += vl(); let st = v.getUint8(p); if (st & 128) p++; else st = run;
        if (st === 0xff) {
          const type = v.getUint8(p++), l = vl(), at = p; p += l;
          if (type === 3) name = new TextDecoder().decode(new Uint8Array(buf, at, l)).trim();
          else if (type === 0x51 && l > 2) tempo.push([t / div, 6e7 / (v.getUint8(at) * 65536 + v.getUint16(at + 1))]);
          else if (type === 0x58 && l > 1) meters.push([t / div, v.getUint8(at) || 4, 2 ** v.getUint8(at + 1)]);
          else if (type === 0x59 && l > 1) keys.push(v.getInt8(at)); else if (type === 0x2f) break;
          continue;
        }
        if (st === 0xf0 || st === 0xf7) { p += vl(); continue; }
        if (!(st & 128)) throw 0; run = st; const ch = st & 15, k = st >> 4, a = v.getUint8(p++), b = k === 12 || k === 13 ? 0 : v.getUint8(p++);
        if (k === 9 && b) { const q = ch * 128 + a; (on.get(q) || on.set(q, []).get(q)).push({ t, v: b }); } else if (k === 9 || k === 8) off(ch, a); else if (k === 12) prog[ch] = a;
      }
    } catch { /* abgeschnittene Spur: nehmen, was da ist */ }
    for (const [k, l] of on) while (l.length) { t = Math.max(t, l[0].t + div); off(k >> 7, k & 127); }
    last = Math.max(last, t / div); p = stop;
  }
  for (const q of parts.values()) q.notes = q.notes.filter((n) => n.m >= 21 && n.m <= 108); // was kein Klavier hat, bleibt weg
  return { parts: [...parts.values()].filter((q) => q.ch !== 9 && q.notes.length), tempo, meters, keys, last };
}
const mean = (l) => l.reduce((a, n) => a + n.m, 0) / l.length;
/** Welche Spuren gehören zum Klavier? Eine bleibt eine, sonst rechts und links */
function choose(parts) {
  const piano = parts.filter((q) => q.prog < 8); let l = piano.length ? piano : parts;
  const named = (re) => l.find((q) => re.test(q.name || '')), R = named(/\b(right|rh|r\.h\.|rechts|rechte)\b/i), L = named(/\b(left|lh|l\.h\.|links|linke)\b/i);
  if (R && L && R !== L) return [R, L];
  // Gesang gehört nicht zum Klavier, wenn noch etwas anderes da ist
  const spielt = l.filter((q) => !/gesang|voc|voice|sing|sopran|alto|tenor|choir|chor|lead|melod/i.test(q.name || '')); if (l.length > 2 && spielt.length) l = spielt;
  l = [...l].sort((a, b) => b.notes.length - a.notes.length); if (l.length > 1 && l[1].notes.length < l[0].notes.length * .04) l = l.slice(0, 1);
  return l.slice(0, 2).sort((a, b) => mean(b.notes) - mean(a.notes));
}
/** Eine Spur auf zwei Hände verteilen: kleine Griffe, wenig Wandern, Lücken nutzen */
export function splitHands(notes) {
  if (Math.min(...notes.map((n) => n.m)) >= 57) return notes.map((n) => ({ ...n, h: 'r' }));
  if (Math.max(...notes.map((n) => n.m)) <= 57) return notes.map((n) => ({ ...n, h: 'l' }));
  const at = new Map(); notes.forEach((n) => (at.get(n.t) || at.set(n.t, []).get(n.t)).push(n)); const ev = [...at.keys()].sort((a, b) => a - b).map((t) => at.get(t).sort((a, b) => a.m - b.m));
  // Bester Weg über alle Griffe: Zustand ist die Lage beider Hände
  let states = [{ c: 0, l: 48, r: 69, hl: [], hr: [], prev: null, k: 0 }];
  const grip = (g) => { const s = g[g.length - 1].m - g[0].m; return (s > 12 ? (s - 12) * 2.5 : 0) + (g.length > 5 ? 20 : 0); }, mid = (g) => (g[0].m + g[g.length - 1].m) / 2, go = (x, c) => { const d = Math.abs(x - c); return d * .12 + Math.max(0, d - 5) * .3; };
  // Hält eine Hand noch Töne, kommt sie nur eine Oktave weit
  const hold = (h, g) => h.reduce((a, n) => Math.max(a, Math.abs(g[0].m - n.m), Math.abs(g[g.length - 1].m - n.m)), 0), stretch = (h, g) => { const s = hold(h, g); return s > 12 ? 4 + (s - 12) * .5 : 0; };
  for (const e of ev) {
    const next = new Map(), t = e[0].t;
    for (const s of states) for (let k = 0; k <= e.length; k++) {
      const a = e.slice(0, k), b = e.slice(k); let c = s.c, l = s.l, r = s.r, hl = s.hl.filter((n) => n.t + n.d > t + .15), hr = s.hr.filter((n) => n.t + n.d > t + .15);
      if (a.length) { const x = mid(a); c += grip(a) + stretch(hl, a) + go(x, s.l) + Math.max(0, a[a.length - 1].m - 62) * .5; l = s.l + (x - s.l) * .5; hl = hl.concat(a); }
      if (b.length) { const x = mid(b); c += grip(b) + stretch(hr, b) + go(x, s.r) + Math.max(0, 57 - b[0].m) * .5; r = s.r + (x - s.r) * .5; hr = hr.concat(b); }
      if (l > r - 3) c += 8; if (a.length && b.length) c -= Math.min(6, b[0].m - a[a.length - 1].m) * .3;
      const key = Math.round(l / 2) + ',' + Math.round(r / 2), w = next.get(key); if (!w || c < w.c) next.set(key, { c, l, r, hl, hr, k, prev: s });
    }
    states = [...next.values()].sort((a, b) => a.c - b.c).slice(0, 24);
  }
  let s = states[0]; const out = []; for (let i = ev.length - 1; i >= 0; i--, s = s.prev) ev[i].forEach((n, j) => out.push({ ...n, h: j < s.k ? 'l' : 'r' }));
  return out;
}
const GRID = [[1, 0], [2, .008], [4, .018], [3, .024], [6, .05], [8, .055]];
/** Einsätze je Schlag und Hand auf das einfachste passende Raster setzen */
function snap(notes) {
  const beats = new Map(); let err = 0; for (const n of notes) { const b = Math.floor(n.t + .07); (beats.get(b) || beats.set(b, []).get(b)).push(n); }
  for (const [b, ns] of beats) {
    let best = null; for (const [g, pen] of GRID) { const e = ns.reduce((a, n) => a + Math.abs((n.t - b) - Math.round((n.t - b) * g) / g), 0) / ns.length; if (!best || e + pen < best.c) best = { c: e + pen, g, e }; }
    err += best.e * ns.length; for (const n of ns) { n.end = n.t + n.d; n.g = best.g; n.t = r4(b + Math.round((n.t - b) * best.g) / best.g); }
  }
  return err / notes.length;
}
/** Tonart mit den wenigsten Vorzeichen im Stück */
function keyOf(notes, given) {
  // Der Leitton in Moll zählt kaum als fremd, dafür spricht der Dreiklang auf dem Grundton für seine Tonart
  const w = Array(12).fill(0); notes.forEach((n) => (w[n.m % 12] += Math.min(2, n.d) + .3)); const sum = w.reduce((a, b) => a + b, 0), tri = (r, t) => (w[r] + w[(r + t) % 12] * .6 + w[(r + 7) % 12]) / sum;
  const out = (k) => { const maj = (k * 7 + 84) % 12, min = (maj + 9) % 12, s = new Set([0, 2, 4, 5, 7, 9, 11].map((x) => (x + maj) % 12)); return w.reduce((a, x, i) => a + (s.has(i) ? 0 : i === (min + 11) % 12 ? .35 * x : i === (min + 9) % 12 ? .7 * x : x), 0) / sum - .5 * Math.max(tri(maj, 4), tri(min, 3)); };
  let best = 0, c = 9; for (let k = -6; k <= 6; k++) { const x = out(k) + Math.abs(k) * .008; if (x < c) { c = x; best = k; } }
  return given && Math.abs(given) <= 7 && out(given) < c + .08 ? given : best;
}
export const parseMidi = (buf, name) => write(readMidi(buf), name);
/** Rohdaten in Schlägen → Stück der App. Auch für Töne aus einer Aufnahme (hoeren.js) */
export function write(raw, name = 'Stück', more = {}) {
  const pick = choose(raw.parts); if (!pick.length) throw fail('In der Datei sind keine Noten.');
  const ohne = raw.parts.filter((q) => !pick.includes(q)).map((q, i) => q.name?.trim() || `Spur ${i + 1}`).slice(0, 4).map((x) => x.slice(0, 30));
  let list = pick.length > 1 ? pick.flatMap((q, i) => q.notes.map((n) => ({ ...n, h: i ? 'l' : 'r' }))) : pick[0].notes.map((n) => ({ ...n, h: 'r' }));
  if (list.length > 12000) throw fail('Das Stück ist zu lang.');
  list.sort((a, b) => a.t - b.t || a.m - b.m); const loose = snap(list.filter((n) => n.h === 'r').concat()) * 1; const looseL = list.some((n) => n.h === 'l') ? snap(list.filter((n) => n.h === 'l')) : 0;
  if (pick.length < 2) list = splitHands(list).map((n) => (n.fh ? { ...n, h: n.fh } : n));
  // Takte: Taktwechsel gelten ab ihrem Zeitpunkt
  const M = raw.meters.length ? [...raw.meters] : [[0, 4, 4]]; if (M[0][0] > 0) M.unshift([0, 4, 4]);
  const end = Math.max(...list.map((n) => n.t + .1)); let bars = [], s = 0, i = 0; const meter = [M[0][1], M[0][2]];
  if (!(end < 20000) || M.some(([, a, b]) => !((a * 4) / b >= .1))) throw fail('Die Datei ist beschädigt. Lade sie noch einmal herunter.');
  while (s < end) { while (i < M.length - 1 && M[i + 1][0] <= s + .01) i++; const L = (M[i][1] * 4) / M[i][2]; bars.push([r4(s), L]); s += L; }
  const first = list.reduce((a, n) => Math.min(a, n.t), 1e9), skip = bars.filter(([a, L]) => a + L <= first + .01).length; if (skip) { const d = bars[skip][0]; bars = bars.slice(skip).map(([a, L]) => [r4(a - d), L]); list.forEach((n) => { n.t = r4(n.t - d); n.end -= d; }); }
  // Notenlängen: bis zum nächsten Ton derselben Hand, wenn der Ton ungefähr so lange klingt
  const close = bars[bars.length - 1][0] + bars[bars.length - 1][1], seen = new Set();
  list = list.filter((n) => { const k = n.t + '/' + n.m; return !seen.has(k) && seen.add(k); });
  for (const h of 'rl') {
    const at = new Map(); list.filter((n) => n.h === h).forEach((n) => (at.get(n.t) || at.set(n.t, []).get(n.t)).push(n)); const ts = [...at.keys()].sort((a, b) => a - b);
    ts.forEach((t, k) => {
      const ns = at.get(t), nx = ts[k + 1] ?? close, gap = nx - t, len = Math.min(...ns.map((n) => n.end - t)); let d;
      if (len > gap + .4 && len > 1.4 && k < ts.length - 1) { const same = Math.min(...ns.map((n) => list.reduce((a, x) => (x.m === n.m && x.t > t + .01 ? Math.min(a, x.t - t) : a), 1e9))); d = Math.min(Math.round(len), same, close - t); if (d < gap) d = gap; } // liegt unter den nächsten Tönen weiter
      else if (gap <= 1.01 || len > gap * .6) d = gap; else { const g = ns[0].g === 3 || ns[0].g === 6 ? 3 : 2, e = Math.max(1 / g, Math.ceil((t + len - .15) * g) / g - t); d = Math.min(gap, e); }
      if (k === ts.length - 1) d = Math.min(close - t, Math.max(d, .5));
      ns.forEach((n) => (n.d = r4(d)));
    });
  }
  const dur = raw.tempo.sort((a, b) => a[0] - b[0]).map(([t, b], k, l) => [(l[k + 1]?.[0] ?? Math.max(raw.last, t + 1)) - t, b]).sort((a, b) => b[0] - a[0])[0]?.[1] || 80;
  const rough = Math.max(loose, looseL) > .035, title = name.replace(/\.[^.]+$/, '').replace(/[_]+|\s+/g, ' ').replace(/ ?- ?(?=\S)/g, (x) => (x.trim() === x ? ' ' : ' - ')).trim() || 'Stück';
  return build(list, bars, { id: 'own-' + Date.now().toString(36), title: (title[0].toUpperCase() + title.slice(1)).slice(0, 80), by: 'Eigene Noten', level: 99, bpm: Math.round(Math.max(20, Math.min(300, dur))), key: keyOf(list, raw.keys[0]), meter, rough: rough || undefined, ...(ohne.length ? { ohne } : {}), ...more });
}
