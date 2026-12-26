// Akkordblatt: aus Akkordnamen wird ein Übestück mit beiden Händen
// chart = { bars: [['C'], ['Am', 'G/H']], style, times }. Gespeichert wird international (B = H, Bb = B)
import { prepare, chordTones, parseChord, symText, symbolStyle, keyName, parsePitch, spell, QUAL } from './theory.js';
import { build, keyAfter, r4 } from './arrange.js';
import { now, playNote, stopAll, audio } from './audio.js';
import { icon, esc, sheet, toast } from './ui.js';

// ——— Akkordnamen lesen
/** Zusätze hinter dem Grundton auf die Akkordarten der App bringen. Seltenes wird einfacher, Unbekanntes bleibt null */
const PART = /^(?:maj|min|dim|aug|sus|add|omit|no|alt|dur|moll|ma|mi|m|j|b|#|♭|♯|\+|-|\/|\d|°|ø|\.)*$/i, EXACT = { '': '', maj: '', dur: '', m: 'm', moll: 'm', '°': 'dim', o: 'dim', '°7': 'dim7', o7: 'dim7', 'ø': 'm7b5', 'ø7': 'm7b5', '+': 'aug', sus: 'sus4', 4: 'sus4', 2: 'sus2', maj7: 'maj7' };
function kind(raw) {
  const q = raw.replace(/[(),*]/g, '').replace(/Ø/g, 'ø').replace(/º/g, '°').replace(/[Δ∆△^]7?/, 'maj7').replace(/^(maj|ma)(?![a-z])/i, 'maj').replace(/^M(?=\d|$)/, 'maj').replace(/^j(?=\d)/, 'maj').replace(/^(min|mi)(?!x)/i, 'm').replace(/^-?(moll|dur)$/i, (_, x) => x.toLowerCase()).replace(/^-(?=\d|$)/, 'm');
  if (Object.hasOwn(EXACT, q)) return [EXACT[q], false]; if (Object.hasOwn(QUAL, q)) return [q, false]; if (!PART.test(q)) return null;
  const x = q.replace(/add\d+|omit\d+|no\d+/gi, ''), seven = /7|9|11|13/.test(x.replace(/^m?6?\/9/, '')); let k;
  if (/sus/i.test(x)) k = /sus2$/i.test(x) ? 'sus2' : 'sus4'; else if (/^maj/.test(x)) k = seven ? 'maj7' : ''; else if (/^(dim|°|o)/i.test(x)) k = seven ? 'dim7' : 'dim'; else if (/^m/.test(x)) k = seven ? (/(b|♭|-)5|5-/.test(x) ? 'm7b5' : 'm7') : 'm'; else if (/^(aug|\+)/i.test(x)) k = 'aug'; else if (/^6/.test(x)) k = '6'; else if (/^9/.test(x)) k = '9'; else k = seven && !x.startsWith('/') ? '7' : '';
  return [k, true];
}
const cap = (L, a) => L.toUpperCase() + (a > 0 ? '#' : a < 0 ? 'b' : ''), accOf = (x) => (!x ? 0 : /^(is|#|♯)$/.test(x) ? 1 : -1);
/** Einen Akkordnamen lesen. intl: B heißt H. minor: kleine Buchstaben bedeuten Moll. null = kein Akkord */
export function readChord(tok, intl = false, minor = false) {
  tok = tok.replace(/^\((.*)\)$/, '$1');
  const m = /^([A-Ha-h])(is|es|s(?!us)|#|♯|b|♭)?(.*?)(?:\/([A-Ha-h])(is|es|s|#|♯|b|♭)?)?$/.exec(tok); if (!m) return null; const low = m[1] >= 'a'; if (low && !minor) return null;
  const name = (L, a) => { L = L.toUpperCase(); let n = accOf(a); if (L === 'H') L = 'B'; else if (L === 'B' && !a && !intl) n = -1; return cap(L, n); };
  if (/^s$/.test(m[2] || '') && !/[AEae]/.test(m[1])) return null; const k = kind(m[3]); if (!k) return null; let q = k[0]; if (low && (q === '' || q === '7')) q = q ? 'm7' : 'm'; // kleines a heißt a-Moll
  return { s: name(m[1], m[2]) + q + (m[4] ? '/' + name(m[4], m[5]) : ''), soft: k[1] };
}
const pcs = (s) => chordTones(s).map((n) => ((n.midi % 12) + 12) % 12), DIA = [0, 2, 4, 5, 7, 9, 11];
/** Tonart, in die die Akkorde am besten passen: { key, minor, fit } */
export function keyOfChords(bars) {
  const l = bars.flat(); let best = { key: 0, minor: false, fit: -1 }; if (!l.length) return best;
  for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6]) {
    const t = ((7 * k) % 12 + 12) % 12, set = DIA.map((x) => (x + t) % 12), home = (s) => { const r = pcs(s)[0], m = /^..?m(?!aj)/.test(s) || /^.m(?!aj)/.test(s); return !m && r === t ? 1 : m && r === (t + 9) % 12 ? 2 : 0; };
    const a = home(l[0]), z = home(l.at(-1)), fit = l.reduce((s, c) => { const p = pcs(c); return s + p.filter((x) => set.includes(x)).length / p.length; }, 0) / l.length + (a ? .06 : 0) + (z ? .08 : 0); if (fit > best.fit + 1e-9) best = { key: k, minor: (z || a) === 2, fit };
  }
  // Gleicher Klang, andere Schreibweise: Ges oder Fis? Die Namen der Akkorde entscheiden
  const lean = l.reduce((s, c) => s + parseChord(c).root.acc, 0), twin = best.key > 0 ? best.key - 12 : best.key + 12; if (Math.abs(twin) < 8 && lean * best.key < 0) best.key = twin;
  return best;
}
/** Wie viele Akkorde passen in einen Takt, und wie lange dauert jeder? */
export const SPLIT = { '4/4': [[4], [2, 2], [2, 1, 1], [1, 1, 1, 1]], '3/4': [[3], [2, 1], [1, 1, 1]], '6/8': [[3], [1.5, 1.5]] };
export const METERS = Object.keys(SPLIT), roomOf = (meter) => SPLIT[meter.join('/')].length;
export const refit = (bars, meter) => { const n = roomOf(meter); return bars.flatMap((b) => { const out = []; for (let i = 0; i < b.length; i += n) out.push(b.slice(i, i + n)); return out; }); };
/** Text mit Akkorden lesen. Liedtext, Kopfzeilen und Griffbilder bleiben draußen. { bars, soft, left } */
export function readText(text, meter = [4, 4]) {
  const HEAD = /^\s*(key|tonart|tuning|stimmung|capo|kapo|tempo|bpm|takt|time)\b\s*[:=.\d]/i, TAB = /^\s*[A-Ha-h]?\s*\|?[-\d|hpbx~/\\]*--[-\d|hpbx~/\\]*\s*$|(^|\s)[xX\d]{5,6}(\s|$)/, MARK = /^([|%/\-–>→.*]+|N\.?C\.?|\d{1,2}[.x]?|x\d{1,2}|\d+\/\d+)$/i;
  let left = 0; const flat = !/(^|[\s|[(])[A-H](is|es|[#b♯♭])?(m|7|\/|[\s|\])]|$)/m.test(text), raise = (x) => (flat && /^[a-h]/.test(x) ? x[0].toUpperCase() + x.slice(1) : x), chordy = flat && /(^|\s)[a-h](is|es|[#b♯♭])?m7?(\s|$)/m.test(text), R = (x, low) => readChord(chordy ? raise(x) : x, true, low);
  const parse = (l, low) => {
    if (HEAD.test(l) || TAB.test(l) || /^\s*\[[A-H]\]\s*$/.test(l)) return [];
    const inl = [...l.matchAll(/\[([^\]\s]+)\]/g)].map((m) => m[1]).filter((x) => R(x)); if (inl.length && /[^\s|\]]/.test(l.replace(/\[[^\]]*\]/g, ''))) return inl.map((x) => ({ x }));
    const t = l.replace(/\[[^\]]*\]/g, (m) => (R(m.slice(1, -1)) ? ` ${m.slice(1, -1)} ` : ' ')).replace(/^\s*[\p{L}\d .()-]+:(?!\|)\s/u, ' ').replace(/\(\s*(x\s*\d+|\d+\s*x)\s*\)/gi, ' $1 ').replace(/([x])\s+(\d)\b/gi, '$1$2').replace(/\|+\s*:/g, ' ⟦ ').replace(/:\s*\|+/g, ' ⟧ ').replace(/(\|+)/g, ' $1 ').replace(/(\S)\s+\/(?=[A-H])/g, '$1/').trim().split(/\s+/).filter(Boolean).map((x) => (/\(/.test(x) && !/\)/.test(x) ? x.replace(/^\(/, '') : /\)/.test(x) && !/\(/.test(x) ? x.replace(/\)$/, '') : x)).filter(Boolean).flatMap((x) => { const p = x.split(/[-–>→]/); return p.length > 1 && p.every((y) => y && R(y)) ? p : [x]; });
    let n = 0, bad = 0, odd = 0; const out = t.map((x) => { if (x === '⟦' || x === '⟧') return { bar: true, [x === '⟦' ? 'open' : 'close']: true }; const k = /^(?:x(\d)|(\d)x)$/i.exec(x); if (k) return { times: +(k[1] || k[2]) }; if (MARK.test(x)) return { bar: x[0] === '|', rep: x === '%' }; if (R(x, low)) { n++; return { x }; } bad++; if (/^[A-H]/.test(x) && /[\d#♯♭/]/.test(x)) odd++; return {}; });
    if (!n || (bad && (n < 2 || n < bad * 2)) || (low && n < 2 && !R(t.find((x) => R(x, low)), false))) return []; left += odd; return out;
  };
  const rows = text.split(/\r?\n/), big = rows.some((l) => parse(l, true).some((x) => x.x && /^\(?[A-H]/.test(x.x))); left = 0; const lines = rows.map((l) => parse(l, big)).filter((l) => l.length), all = lines.flat().filter((x) => x.x).map((x) => x.x);
  const make = (intl) => {
    let soft = 0, from = null; const bars = [];
    for (const l of lines) {
      const piped = l.some((x) => x.bar), start = bars.length; let cur = [], mult = 1, closed = false; const push = () => { if (cur.length) bars.push(cur); cur = []; };
      for (const x of l) {
        if (x.times) { mult = Math.max(2, Math.min(8, x.times)); continue; }
        if (x.bar) push(); if (x.open) from = bars.length; if (x.close) { closed = true; const a = from ?? start, n = (l.find((y) => y.times)?.times || 2) - 1, part = bars.slice(a); for (let i = 0; i < n; i++) bars.push(...part.map((b) => [...b])); from = null; }
        if (x.rep) { push(); if (bars.length) bars.push([...bars.at(-1)]); } else if (x.x) { const c = readChord(chordy ? raise(x.x) : x.x, intl, big); soft += c.soft ? 1 : 0; cur.push(c.s); if (!piped) push(); }
      }
      push(); if (mult > 1 && !closed) { const part = bars.slice(start); for (let i = 1; i < mult; i++) bars.push(...part.map((b) => [...b])); }
    }
    return { bars: refit(bars, meter), soft, left };
  };
  // B oder H? Kommt ein H vor, ist B unser B. Steht Bb da, ist B unser H. Sonst entscheidet die Tonart
  const de = all.some((x) => /^h|\/h/i.test(x) || /^[a-g](is|es)/i.test(x)), en = all.some((x) => /(^|\/)b[b♭]/i.test(x)), A = make(!de); if (de || en || !all.some((x) => /(^|\/)b/i.test(x))) return A;
  const B = make(false); return keyOfChords(B.bars).fit > keyOfChords(A.bars).fit + 1e-9 ? B : A;
}

// ——— Aus Akkorden ein Stück bauen
export const STYLES = [['ruhig', 'Lang halten'], ['schlag', 'Jeder Schlag'], ['pop', 'Pop'], ['brech', 'Ton für Ton'], ['wechsel', 'Bumm-tschak'], ['welle', 'Wellen']];
const to = (p, m) => ({ letter: p.letter, acc: p.acc, oct: p.oct + Math.round((m - p.midi) / 12), midi: m });
/** Töne der rechten Hand. Bei vier Tönen übernimmt die linke Hand den Grundton */
function upper(s) { const t = chordTones(s), { q } = parseChord(s), slash = s.includes('/'); return t.length > 4 ? [t[1], t[3], t[4]] : t.length > 3 && !slash && !/6/.test(q) ? t.slice(1) : /6/.test(q) ? [t[0], t[1], t[3]] : t.length > 3 ? [t[0], t[1], t[3]] : t; }
/** Kürzester Weg zum nächsten Griff: jede Lage prüfen, die nächste nehmen */
function grips(list, lo) {
  let prev = null; return list.map((s) => { const t = upper(s).map((p) => ((p.midi % 12) + 12) % 12), src = upper(s); let best = null, cost = 1e9;
    for (let base = lo; base <= lo + 13; base++) { const i = t.indexOf(base % 12); if (i < 0) continue; const ms = t.map((x) => base + ((x - base) % 12 + 12) % 12), v = ms.map((m, k) => to(src[k], m)).sort((a, b) => a.midi - b.midi), mid = v.reduce((a, p) => a + p.midi, 0) / v.length, c = Math.abs(mid - lo - 7) * (prev ? .25 : 1) + (prev ? v.reduce((a, p, k) => a + Math.abs(p.midi - prev[k].midi), 0) : 0); if (c < cost - 1e-9) { cost = c; best = v; } }
    return (prev = best); });
}
function bass(s, lo) {
  const t = chordTones(s), sl = s.split('/')[1], b = sl ? chordTones(sl)[0] : t[0], pc = ((b.midi % 12) + 12) % 12, m = lo + ((pc - lo) % 12 + 12) % 12, root = to(b, m), up = (n) => ({ n, iv: ((n.midi - m) % 12 + 12) % 12 });
  const f = t.map(up).filter((x) => x.iv >= 5 && x.iv <= 9).sort((a, z) => Math.abs(a.iv - 7) - Math.abs(z.iv - 7))[0]; return { root, fifth: f ? to(f.n, m + f.iv) : to(b, m + 12), oct: to(b, m + 12) };
}
/** Akkordblatt → Stück im Speicherformat */
export function compose(o) {
  const { bars: once, style = 'ruhig', times = 1 } = o.chart, all = Array.from({ length: Math.max(1, Math.min(times, Math.floor(256 / once.length))) }, () => once).flat(), L = (o.meter[0] * 4) / o.meter[1], M = o.meter.join('/'), { key } = keyOfChords(once), seg = [], list = [];
  all.forEach((b, i) => { let t = i * L; const sp = SPLIT[M][b.length - 1]; b.forEach((s, k) => { seg.push({ s, t, D: sp[k], last: i === all.length - 1 && k === b.length - 1 && all.length > 1 }); t += sp[k]; }); });
  const deep = style === 'welle', v = grips(seg.map((x) => x.s), deep ? 60 : 57), six = M === '6/8', add = (h, t, d, ps) => ps.forEach((p) => list.push({ t: r4(t), d, m: p.midi, h, f: 0, p }));
  seg.forEach(({ s, t, D, last }, i) => {
    const R = v[i], { root, fifth, oct } = bass(s, deep ? 36 : 41), run = (h, l, cyc) => { for (let k = 0; k < D * 2 - 1e-6; k++) add(h, t + k / 2, .5, [l[cyc[k % cyc.length]]]); }, wide = D % 1.5 === 0 && D !== 4;
    if (last || style === 'ruhig') { add('r', t, D, R); return add('l', t, D, [root]); }
    if (style === 'brech' && D <= 1) { add('r', t, D, R); return add('l', t, D, [root]); }
    if (style === 'schlag') { const q = six ? 1.5 : 1; for (let k = 0; k < D - 1e-6; k += q) add('r', t + k, Math.min(q, D - k), R); return add('l', t, D, [root]); }
    if (style === 'pop') { const l = { 4: [1.5, 1.5, 1], 3: [1.5, 1.5], 2: [1.5, .5] }[D] || [D]; let k = 0; for (const d of l) { add('r', t + k, d, R); k += d; } if (D === 4) { add('l', t, 3, [root]); return add('l', t + 3, 1, [root]); } return add('l', t, D, [root]); }
    if (style === 'brech' && D > 1) { run('r', R, wide ? [0, 1, 2, 1, 2, 1] : [0, 1, 2, 1]); return add('l', t, D, [root]); }
    if (deep) { run('l', [root, fifth, oct], wide ? [0, 1, 2, 1, 2, 1] : [0, 1, 2, 1]); if (D === 4) { add('r', t, 2, R); return add('r', t + 2, 2, R); } return add('r', t, D, R); }
    // Wechselbass: Bass auf den schweren Schlägen, der Griff dazwischen
    if (D <= 1) { add('r', t, D, R); return add('l', t, D, [root]); }
    if (six) { for (let k = 0; k < D - 1e-6; k += 1.5) { add('l', t + k, .5, [k ? fifth : root]); add('r', t + k + .5, .5, R); add('r', t + k + 1, .5, R); } return; }
    for (let k = 0; k < D - 1e-6; k++) (k === 0 || (k === 2 && D === 4) ? add('l', t + k, 1, [k ? fifth : root]) : add('r', t + k, 1, R));
  });
  const all2 = all.map((_, i) => [r4(i * L), L]), { id, title, bpm, meter } = o, chart = structuredClone(o.chart); // Kopie, sonst ändert die Schreibansicht das gespeicherte Stück mit
  return build(list, all2, { id, title, by: o.by || 'Aus Akkorden', bpm, key, meter, level: 99, sym: 'Akkorde', chart, chords: seg.map((x) => [r4(x.t), x.s]) });
}
/** Akkordblatt um n Halbtöne verschieben */
export function moveBars(bars, from, n) {
  const key = keyAfter(from, n), mv = (s) => { const { root, q } = parseChord(s), b = s.split('/')[1], one = (r) => { const p = parsePitch(spell(parsePitch(r.letter + (r.acc > 0 ? '#' : r.acc < 0 ? 'b' : '') + 4).midi + n, key)); return cap(p.letter, p.acc); }; return one(root) + q + (b ? '/' + one(parseChord(b).root) : ''); };
  return bars.map((b) => b.map(mv));
}
export const moveChart = (o, n) => (o.chart.bars.length ? compose({ ...o, chart: { ...o.chart, bars: moveBars(o.chart.bars, o.key, n) } }) : o);

// ——— Schreibansicht
const IDEAS = [['Vier Akkorde für hundert Lieder', 'C G Am F'], ['Nachdenklich', 'Am F C G'], ['Wie in den Fünfzigern', 'C Am F G'], ['Kanon', 'C G Am Em F C F G'], ['Spanisch', 'Am G F E'], ['Blues in zwölf Takten', 'C7 C7 C7 C7 F7 F7 C7 C7 G7 F7 C7 C7'], ['Jazz', 'Dm7 G7 Cmaj7 A7']];
const KINDS = [['', 'Dur'], ['m', 'Moll'], ['7', '7'], ['maj7', 'maj7'], ['m7', 'm7'], ['sus4', 'sus4'], ['sus2', 'sus2'], ['dim', '°']], FIT = [['', 0], ['m', 9], ['', 5], ['', 7], ['m', 2], ['m', 4]];
function about(o, go, label) {
  sheet(`<h2>Angaben zum Stück</h2><label class="f">Titel<input id="bt" maxlength="60" autocomplete="off" value="${esc(o.title)}"></label><div class="duo"><label class="f">Taktart<select id="bm">${METERS.map((m) => `<option ${m === o.meter.join('/') ? 'selected' : ''}>${m}</option>`).join('')}</select></label><label class="f">Durchgänge<select id="bn">${[1, 2, 3, 4].map((n) => `<option value="${n}" ${n === o.chart.times ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <label class="f">Tempo <b id="bb">${o.bpm}</b> Schläge pro Minute<input type="range" id="bp" min="40" max="180" step="2" value="${o.bpm}"></label><button class="btn wide" data-ok>${label}</button>`, (d, close) => { const q = (s) => d.querySelector(s); q('#bp').oninput = () => (q('#bb').textContent = q('#bp').value); q('[data-ok]').onclick = () => { const r = { title: q('#bt').value.trim() || 'Meine Akkorde', meter: q('#bm').value.split('/').map(Number), bpm: +q('#bp').value, times: +q('#bn').value }; close(); go(r); }; });
}
/** o: Angaben mit chart, save(Stück) speichert, back() verlässt */
export function editChart(app, o, save, back) {
  const C = o.chart, s = { more: C.bars.flat().some((x) => /\d|sus|maj|\//.test(x)), at: C.bars.length ? [C.bars.length - 1, C.bars.at(-1).length - 1] : null, add: true, same: false, bass: false }, undo = []; let timers = [], timer = 0, warned = false, dirty = false; audio();
  app.className = 'full'; app.innerHTML = `<div class="screen ed cb"><header class="top"><button class="ic" data-x aria-label="Speichern und schließen">${icon('back')}</button><button class="tt" data-head></button><button class="ic" data-undo aria-label="Rückgängig"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5L4 9l4 4M4 9h10a5.500 5.500 0 010 11h-3"/></svg></button><button class="ic" data-play aria-label="Anhören">${icon('ear')}</button><button class="fin" data-fin hidden>Fertig</button></header>
    <div class="tags" role="group" aria-label="Begleitung">${STYLES.map(([id, t]) => `<button data-st="${id}">${t}</button>`).join('')}</div><div class="cbs"></div>
    <div class="edt"><div class="lens fitc" role="group" aria-label="Akkorde, die dazu passen"></div><div class="lens roots" role="group" aria-label="Grundton">${'CDEFGAB'.split('').map((l) => `<button data-n="${l}">${symText(l)}</button>`).join('')}<button data-acc="1" aria-label="Kreuz">♯</button><button data-acc="-1" aria-label="Be">♭</button></div><div class="lens kinds" role="group" aria-label="Akkordart">${KINDS.map(([q, t]) => `<button data-q="${q}">${t}</button>`).join('')}</div>
      <button class="link" data-more></button><div class="acts"><button data-same></button><button data-bass>Basston</button><button data-rep></button><button data-del aria-label="Akkord löschen">${icon('trash')}</button></div></div></div>`;
  const $ = (q) => app.querySelector(q), $$ = (q) => [...app.querySelectorAll(q)], cur = () => (s.at ? C.bars[s.at[0]][s.at[1]] : null), live = () => app.contains($('.cb'));
  const store = () => { clearTimeout(timer); return C.bars.length && dirty ? save(compose(o)) : true; }, hidden = () => document.hidden && store();
  const keep = () => { undo.push(JSON.stringify([C.bars, s.at, o.meter])); if (undo.length > 80) undo.shift(); dirty = true; };
  const hear = (c = cur()) => { if (!c) return; stop(); const p = compose({ ...o, chart: { bars: [[c]], style: 'ruhig' } }); p.notes.forEach((n) => playNote(n[2], { dur: 1.1, vel: n[6] === 'l' ? .5 : .42 })); };
  const stop = () => { timers.forEach(clearTimeout); timers = []; stopAll(); $$('.cbar .on').forEach((b) => b.classList.remove('on')); $('[data-play]')?.setAttribute('aria-pressed', false); };
  const draw = () => {
    if (dirty) { clearTimeout(timer); timer = setTimeout(() => live() && store(), 1500); } const n = C.bars.length, k = keyOfChords(C.bars), max = roomOf(o.meter), c = cur(), full = s.at && C.bars[s.at[0]].length >= max;
    $('.tt').innerHTML = `<strong>${esc(o.title)}</strong><small>${o.meter.join('/')}, Tempo ${o.bpm}${n ? `, ${keyName(k.key, k.minor)}` : ''}${C.times > 1 ? `, ${C.times}-mal` : ''}</small>`;
    $('.cbs').innerHTML = n ? `<ol class="cbar">${C.bars.map((b, i) => `<li>${b.map((x, j) => `<button data-c="${i},${j}" aria-label="Takt ${i + 1}: ${esc(symText(x))}" aria-pressed="${!s.add && s.at[0] === i && s.at[1] === j}">${esc(symText(x))}</button>`).join('')}</li>`).join('')}<li class="plus"><button data-add aria-pressed="${s.add}" aria-label="Am Ende weiterschreiben">${icon('plus')}</button></li></ol><p class="edi" aria-live="polite">${s.bass ? 'Welcher Ton soll im Bass liegen? Tipp unten auf den Grundton.' : s.add ? (s.same ? 'Der nächste Akkord kommt in denselben Takt.' : 'Jeder neue Akkord bekommt einen Takt.') : `Takt ${s.at[0] + 1}: Tipp unten, um den Akkord zu ändern.`}</p>` : `<div class="cb0"><p>Fast jedes Lied lässt sich mit ein paar Akkorden begleiten. Schreib sie unten auf, ich mache daraus eine Übung für beide Hände.</p><button class="btn ghost wide" data-paste>Akkorde aus einem Text holen</button><h2 class="lh">Oder fang damit an</h2>${IDEAS.map(([t, l], i) => `<button class="idea" data-i="${i}"><strong>${t}</strong>${[...new Set(l.split(' '))].map((x) => esc(symText(x))).join(' ')}</button>`).join('')}</div>`;
    const t = ((7 * k.key) % 12 + 12) % 12; $('.fitc').innerHTML = FIT.map(([q, d]) => { const p = parsePitch(spell(60 + ((t + d) % 12), k.key)), x = cap(p.letter, p.acc) + q; return `<button data-f="${x}">${esc(symText(x))}</button>`; }).join(''); $$('[data-f]').forEach((b) => (b.onclick = () => chord(b.dataset.f)));
    $$('[data-st]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.st === C.style)); const q = c ? parseChord(c).q : null; $$('[data-q]').forEach((b) => { b.setAttribute('aria-pressed', b.dataset.q === q); b.disabled = !c; }); $$('[data-acc]').forEach((b) => (b.disabled = !c));
    $('[data-undo]').disabled = !undo.length; $('[data-fin]').hidden = !n; $('.cb').classList.toggle('few', !s.more); $('[data-more]').textContent = s.more ? 'Weniger Akkorde' : 'Mehr Akkorde'; $('[data-more]').setAttribute('aria-expanded', s.more); $('[data-play]').disabled = !n; $('[data-del]').disabled = !c; $('[data-same]').disabled = !c || full; $('[data-same]').textContent = s.add ? 'Gleicher Takt' : 'Takt teilen'; $('[data-same]').setAttribute('aria-pressed', s.add && s.same && !full); $('[data-bass]').disabled = !c; $('[data-bass]').setAttribute('aria-pressed', s.bass);
    $('[data-rep]').textContent = s.add ? 'Alles wiederholen' : 'Danach neu'; $('[data-rep]').disabled = !c || (s.add && n > 64);
    $$('[data-c]').forEach((b) => (b.onclick = () => { const [i, j] = b.dataset.c.split(',').map(Number); s.at = [i, j]; s.add = s.same = s.bass = false; hear(); draw(); }));
    $$('[data-i]').forEach((b) => (b.onclick = () => { keep(); C.bars = IDEAS[b.dataset.i][1].split(' ').map((x) => [x]); if (o.title === 'Meine Akkorde') o.title = IDEAS[b.dataset.i][0]; end(); draw(); play(); }));
    const ad = $('[data-add]'); if (ad) ad.onclick = () => { end(); draw(); }; const pa = $('[data-paste]'); if (pa) pa.onclick = paste; if (n) ($('.cbar [aria-pressed=true]'))?.scrollIntoView({ block: 'nearest' });
  };
  const end = () => { s.at = C.bars.length ? [C.bars.length - 1, C.bars.at(-1).length - 1] : null; s.add = true; s.same = s.bass = false; };
  const chord = (x) => { if (C.bars.length >= 128 && s.add && !s.same) return toast('Mehr als 128 Takte passen nicht auf ein Blatt.'); keep(); if (!s.add) C.bars[s.at[0]][s.at[1]] = x; else if (s.same && s.at && C.bars[s.at[0]].length < roomOf(o.meter)) { C.bars[s.at[0]].splice(++s.at[1], 0, x); s.same = false; } else { C.bars.push([x]); end(); } s.bass = false; hear(); draw(); };
  const change = (f) => { const c = cur(); if (!c) return; keep(); C.bars[s.at[0]][s.at[1]] = f(c); hear(); draw(); };
  const paste = () => sheet('<h2>Akkorde aus einem Text</h2><p class="cap">Kopier ein Lied mit Akkorden hier hinein. Ich lese nur die Akkorde, den Liedtext lasse ich weg. Stehen keine Taktstriche da, bekommt jeder Akkord einen Takt.</p><textarea id="ta" rows="7" aria-label="Text mit Akkorden" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="C  G  Am  F"></textarea><button class="btn wide" data-ok>Akkorde holen</button>', (d, close) => {
    d.querySelector('[data-ok]').onclick = () => { const r = readText(d.querySelector('#ta').value, o.meter); if (!r.bars.length) return toast('Darin habe ich keine Akkorde gefunden.'); keep(); C.bars = r.bars.slice(0, 128); close(); end(); draw(); toast(r.left ? `${C.bars.length} Takte. ${r.left > 1 ? `${r.left} Akkorde` : 'Einen Akkord'} konnte ich nicht lesen, schau kurz drüber.` : r.soft ? `${C.bars.length} Takte. ${r.soft > 1 ? `${r.soft} seltene Akkorde habe` : 'Einen seltenen Akkord habe'} ich vereinfacht.` : `${C.bars.length} ${C.bars.length > 1 ? 'Takte' : 'Takt'} geholt.`); };
  });
  const play = () => {
    stop(); if (!C.bars.length) return; const m = prepare(compose(o)), L = m.barBeats, a = s.add ? 0 : s.at[0], q = 60 / o.bpm, t0 = now() + .1; $('[data-play]').setAttribute('aria-pressed', true);
    m.notes.filter((n) => !n.tied && n.t >= a * L - 1e-3).forEach((n) => playNote(n.midi, { t: t0 + (n.t - a * L) * q, dur: (n.full || n.dur) * q * .95, vel: n.hand === 'r' ? .5 : .58 }));
    const cells = C.bars.flatMap((b, i) => b.map((_, j) => `${i},${j}`)); m.song.chords.forEach(([t], i) => { if (t >= a * L - 1e-3) timers.push(setTimeout(() => { $$('.cbar .on').forEach((b) => b.classList.remove('on')); const b = $(`[data-c="${cells[i % cells.length]}"]`); b?.classList.add('on'); b?.scrollIntoView({ block: 'nearest' }); }, (100 + (t - a * L) * q * 1000))); }); timers.push(setTimeout(stop, (m.end - a * L) * q * 1000 + 300));
  };
  $('[data-play]').onclick = () => (timers.length ? stop() : play());
  $$('[data-st]').forEach((b) => (b.onclick = () => { C.style = b.dataset.st; if (C.bars.length) dirty = true; draw(); if (C.bars.length) play(); }));
  $$('[data-n]').forEach((b) => (b.onclick = () => { if (s.bass) { s.bass = false; return change((c) => { const [a] = c.split('/'), r = cap(parseChord(a).root.letter, parseChord(a).root.acc); return r === b.dataset.n ? a : `${a}/${b.dataset.n}`; }); } chord(b.dataset.n); }));
  $$('[data-q]').forEach((b) => (b.onclick = () => change((c) => { const { root } = parseChord(c), l = c.split('/')[1]; return cap(root.letter, root.acc) + b.dataset.q + (l ? '/' + l : ''); })));
  // ♯ und ♭ gelten dem Basston, wenn es einen gibt, sonst dem Grundton. E♯ und C♭ schreibt niemand
  $$('[data-acc]').forEach((b) => (b.onclick = () => change((c) => { const [a, l] = c.split('/'), d = +b.dataset.acc, sh = (r) => { const n = r.acc === d ? 0 : d, x = cap(r.letter, n); return { 'E#': 'F', 'B#': 'C', Fb: 'E', Cb: 'B' }[x] || x; }; if (l) return `${a}/${sh(parseChord(l).root)}`; const p = parseChord(a); return sh(p.root) + p.q; })));
  $('[data-same]').onclick = () => { if (s.add) { s.same = !s.same; return draw(); } keep(); const [i, j] = s.at; C.bars[i].splice(j + 1, 0, C.bars[i][j]); s.at = [i, j + 1]; draw(); };
  $('[data-rep]').onclick = () => { keep(); if (s.add) { C.bars.push(...C.bars.map((b) => [...b])); end(); } else { const [i, j] = s.at; C.bars.splice(i + 1, 0, [C.bars[i][j]]); s.at = [i + 1, 0]; } draw(); };
  $('[data-more]').onclick = () => { s.more = !s.more; s.bass = false; draw(); };
  $('[data-bass]').onclick = () => { s.bass = !s.bass; draw(); };
  $('[data-del]').onclick = () => { keep(); const [i, j] = s.at; C.bars[i].splice(j, 1); if (!C.bars[i].length) C.bars.splice(i, 1); if (s.add || !C.bars.length) end(); else { const a = Math.min(i, C.bars.length - 1); s.at = [a, Math.min(j, C.bars[a].length - 1)]; } draw(); };
  $('[data-undo]').onclick = () => { const u = undo.pop(); if (u) { [C.bars, s.at, o.meter] = JSON.parse(u); end(); draw(); } };
  $('[data-head]').onclick = () => about(o, (r) => { if (C.bars.length) keep(); o.title = r.title; o.bpm = r.bpm; C.times = r.times; if (r.meter.join() !== o.meter.join()) { o.meter = r.meter; C.bars = refit(C.bars, r.meter); end(); } if (C.bars.length) dirty = true; draw(); }, 'Übernehmen');
  $('[data-x]').onclick = $('[data-fin]').onclick = () => { if (!store() && !warned) { warned = true; return; } removeEventListener('pagehide', store); document.removeEventListener('visibilitychange', hidden); stop(); back(!C.bars.length); };
  addEventListener('pagehide', store); document.addEventListener('visibilitychange', hidden); draw();
}
