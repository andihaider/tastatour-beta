// Notennamen (deutsch: H statt B), Notensystem-Positionen, Tonfolgen einlesen
import { complete } from './fingering.js';
const STEP = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const DE = ['C', 'Cis', 'D', 'Dis', 'E', 'F', 'Fis', 'G', 'Gis', 'A', 'B', 'H'];
export const nameOf = (m) => DE[((m % 12) + 12) % 12];
export const isBlack = (m) => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);
export const pcOf = (m) => ((m % 12) + 12) % 12;
/** Deutscher Name eines geschriebenen Tons: b→H, bb→B, eb→Es, f#→Fis */
export function nameP({ letter, acc }) {
  if (letter === 'b') return ['Heses', 'B', 'H', 'His', 'Hisis'][acc + 2];
  const L = letter.toUpperCase();
  return acc > 0 ? L + 'is'.repeat(acc) : acc < 0 ? (letter === 'e' || letter === 'a' ? L + 's' : L + 'es') + 'es'.repeat(-acc - 1) : L;
}

/** "f#4" → { midi, letter, acc, oct } */
export function parsePitch(s) {
  const m = /^([a-g])(##|#|bb|b)?(\d)$/.exec(s);
  if (!m) throw new Error('Unbekannter Ton: ' + s);
  const acc = { '##': 2, '#': 1, bb: -2, b: -1 }[m[2]] || 0;
  return { midi: 12 * (+m[3] + 1) + STEP[m[1]] + acc, letter: m[1], oct: +m[3], acc };
}
export const midi = (s) => parsePitch(s).midi;
export const write = (p) => p.letter + ({ 2: '##', 1: '#', '-1': 'b', '-2': 'bb' }[p.acc] || '') + p.oct;
const SHARPS = 'fcgdaeb';
/** Vorzeichen eines Buchstabens in der Tonart (fifths: + Kreuze, − Bes) */
export const keyAcc = (letter, fifths) => { const i = SHARPS.indexOf(letter); return fifths > 0 ? (i < fifths ? 1 : 0) : fifths < 0 ? (6 - i < -fifths ? -1 : 0) : 0; };
/** MIDI-Nummer → Schreibweise mit Kreuz (oder ♭ für B) */
export function spell(m, fifths) {
  if (fifths !== undefined) {
    for (const letter of 'cdefgab') { const acc = keyAcc(letter, fifths); if (pcOf(STEP[letter] + acc) === pcOf(m)) return write({ letter, acc, oct: Math.floor((m - acc) / 12) - 1 }); }
    const n = (fifths < 0 ? ['c', 'db', 'd', 'eb', 'e', 'f', 'gb', 'g', 'ab', 'a', 'bb', 'b'] : ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'])[pcOf(m)];
    return n + (Math.floor(m / 12) - 1);
  }
  const n = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'bb', 'b'][pcOf(m)];
  return n + (Math.floor(m / 12) - 1);
}
/** Stufe im Notensystem, c4 = 0, jede weiße Taste +1 */
export const stepOf = (p) => (p.oct - 4) * 7 + 'cdefgab'.indexOf(p.letter);

const whiteSteps = (from, to) => { let n = 0; for (let m = from; m < to; m++) if (!isBlack(m)) n++; return n; };

/** Eine Stimme einlesen: "c4 d4:2 e4+g4:.5'3 r:1 | …" */
export function parseVoice(str, { hand, unit = 1, pos, pickup = 0, barBeats }) {
  const notes = [], rests = [], bars = [];
  let t = pickup ? barBeats - pickup : 0;
  str.split('|').forEach((bar, bi) => {
    const start = t;
    for (const tok of bar.trim().split(/\s+/).filter(Boolean)) {
      const m = /^([a-g#b\d+]+|r)(?::([\d./]+))?(?:'([\d]+))?(~)?([!>()]*)$/.exec(tok);
      if (!m) throw new Error('Unlesbar: ' + tok);
      const dur = m[2] ? (m[2].includes('/') ? m[2].split('/').reduce((a, b) => a / b) : +m[2]) : unit;
      if (m[1] === 'r') rests.push({ t, dur, hand, bar: bi });
      else m[1].split('+').forEach((s, i, all) => {
        const p = parsePitch(s);
        let finger = m[3] ? +m[3][i] || 0 : 0;
        if (!finger && pos && !p.acc) {
          const d = p.midi >= pos ? whiteSteps(pos, p.midi) : -1;
          if (d >= 0 && d < 5) finger = hand === 'r' ? d + 1 : 5 - d;
        }
        notes.push({ t, dur, midi: p.midi, p, hand, finger, bar: bi, tie: !!m[4], ...(m[5] ? { art: m[5] } : {}) });
      });
      t += dur;
    }
    bars.push({ start, len: t - start });
  });
  return { notes, rests, bars, end: t };
}

const cache = new Map();
/** Lied → Noten, nach Zeit gruppierte Ereignisse, Takte */
export function compile(song) {
  if (cache.has(song)) return cache.get(song);
  if (song.data) { const d = song.data(); ties(d.notes); accidentals(d.notes, song.key || 0); complete(d.notes); cache.set(song, d); return d; }
  const [num, den] = song.meter || [4, 4];
  const barBeats = (num * 4) / den;
  const o = { unit: song.unit, pickup: song.pickup, barBeats };
  const vs = [];
  if (song.r) vs.push(parseVoice(song.r, { ...o, hand: 'r', pos: song.posR && midi(song.posR) }));
  if (song.l) vs.push(parseVoice(song.l, { ...o, hand: 'l', pos: song.posL && midi(song.posL) }));
  const c = {
    song, barBeats, meter: [num, den],
    notes: vs.flatMap((v) => v.notes).sort((a, b) => a.t - b.t || a.midi - b.midi),
    rests: vs.flatMap((v) => v.rests),
    bars: Math.max(...vs.map((v) => v.bars.length)),
    end: Math.max(...vs.map((v) => v.end)), voices: vs,
  };
  if (song.band) c.band = symbols(song.band, vs[0].bars);
  if (song.dyn) dynamics(c, song.dyn);
  if (song.sym) c.chords = symbols(song.sym, vs[0].bars);
  ties(c.notes); accidentals(c.notes, song.key || 0);
  // Blattspiel und Notenbeispiele bleiben ohne Zahlen
  if (song.level) complete(c.notes);
  cache.set(song, c);
  return c;
}
/** Eigenes Stück im Speicherformat zum Zeichnen aufbereiten, ohne es zu merken */
export function prepare(o) {
  const bars = o.bars.map(([start, len]) => ({ start, len })), notes = o.notes.map(([t, dur, m, letter, acc, oct, hand, finger, bar, tie]) => ({ t, dur, midi: m, p: { midi: m, letter, acc, oct }, hand, finger, bar, tie: !!tie })); ties(notes); accidentals(notes, o.key || 0);
  return { song: o, barBeats: (o.meter[0] * 4) / o.meter[1], meter: o.meter, notes, rests: o.rests.map(([t, dur, hand, bar]) => ({ t, dur, hand, bar })), bars: bars.length, end: bars.at(-1).start + bars.at(-1).len, voices: [{ bars, notes, rests: [] }], ...(o.chords ? { chords: o.chords.map(([t, n]) => ({ t, n })) } : {}) };
}
const LOUD = { pp: .34, p: .45, mp: .58, mf: .7, f: .86, ff: 1 };
/** Lautstärke je Takt: "p | - | < | f". < und > führen zum nächsten Zeichen */
function dynamics(c, str) {
  const bars = c.voices[0].bars, L = str.split('|').map((x) => x.trim()); c.dyn = []; let cur = .7;
  L.forEach((d, i) => { if (d && d !== '-' && bars[i]) c.dyn.push({ t: bars[i].start, end: bars[i].start + bars[i].len, d, bar: i }); });
  const at = bars.map((_, i) => { const d = L[i]; if (LOUD[d]) return [cur = LOUD[d], cur]; if (d === '<' || d === '>') { let k = i; while (L[k] === d) k++; const to = LOUD[L[k]] ?? cur * (d === '<' ? 1.3 : .75), a = cur; let n = k - i; cur = a + (to - a) / n; return [a, cur]; } return [cur, cur]; });
  for (const n of c.notes) { const b = bars[n.bar], [x, y] = at[n.bar] || [.7, .7]; n.loud = x + (y - x) * ((n.t - b.start) / b.len); }
}
/** Akkordsymbole je Takt gleichmäßig verteilen: "C | F G | C" */
function symbols(str, bars) {
  return str.split('|').flatMap((b, i) => { const l = b.trim().split(/\s+/).filter((x) => x && x !== '-'); return l.map((n, k) => ({ t: bars[i].start + (bars[i].len / l.length) * k, n })); });
}
/** Haltebögen verbinden: gespielt wird nur der erste Ton, er klingt über alle weiteren */
export function ties(notes) {
  for (const n of notes) if (n.tie) {
    const x = notes.find((m) => m.hand === n.hand && m.midi === n.midi && Math.abs(m.t - n.t - n.dur) < 1e-3);
    if (x) { n.next = x; x.tied = true; } else n.tie = false;
  }
  for (const n of notes) if (n.next && !n.tied) { n.full = n.dur; for (let x = n.next; x; x = x.next) { n.full += x.dur; x.head = n; } }
}
/** Welche Vorzeichen müssen vor der Note stehen? Gilt je Takt und System. */
function accidentals(notes, key) {
  const seen = new Map();
  for (const n of [...notes].sort((a, b) => a.t - b.t)) {
    const k = n.bar + n.hand + n.p.letter + n.p.oct, cur = seen.has(k) ? seen.get(k) : keyAcc(n.p.letter, key);
    n.acc = n.p.acc !== cur && !n.tied ? n.p.acc : null; seen.set(k, n.p.acc);
  }
}
/** Zu spielende Ereignisse für gewählte Hände und Takte */
export function eventsOf(c, hands = 'b', from = 0, to = Infinity) {
  const map = new Map();
  for (const n of c.notes) {
    if (n.tied || (hands !== 'b' && n.hand !== hands) || n.bar < from || n.bar > to) continue;
    const k = n.t.toFixed(3);
    if (!map.has(k)) map.set(k, { t: n.t, bar: n.bar, notes: [] });
    map.get(k).notes.push(n);
  }
  return [...map.values()].sort((a, b) => a.t - b.t);
}

// ——— Akkorde. Schreibweise im Code international (b = H, bb = B), angezeigt wird deutsch
export const QUAL = {
  '': { iv: [0, 4, 7], n: 'Dur' }, m: { iv: [0, 3, 7], n: 'Moll' }, dim: { iv: [0, 3, 6], n: 'vermindert' }, aug: { iv: [0, 4, 8], n: 'übermäßig' },
  7: { iv: [0, 4, 7, 10], n: 'Dominantseptakkord' }, maj7: { iv: [0, 4, 7, 11], n: 'Dur mit großer Septime' }, m7: { iv: [0, 3, 7, 10], n: 'Moll mit kleiner Septime' },
  m7b5: { iv: [0, 3, 6, 10], n: 'halbvermindert' }, dim7: { iv: [0, 3, 6, 9], n: 'vermindert mit Septime' }, sus4: { iv: [0, 5, 7], st: [0, 3, 4], n: 'Quartvorhalt' },
  sus2: { iv: [0, 2, 7], st: [0, 1, 4], n: 'Sekundvorhalt' }, 6: { iv: [0, 4, 7, 9], st: [0, 2, 4, 5], n: 'Dur mit Sexte' }, 9: { iv: [0, 4, 7, 10, 14], n: 'Septnonakkord' },
  add9: { iv: [0, 4, 7, 14], st: [0, 2, 4, 8], n: 'Dur mit None' }, m6: { iv: [0, 3, 7, 9], st: [0, 2, 4, 5], n: 'Moll mit Sexte' }, maj9: { iv: [0, 4, 7, 11, 14], n: 'Dur mit Septime und None' }, m9: { iv: [0, 3, 7, 10, 14], n: 'Moll mit Septime und None' },
};
const LET = 'cdefgab';
/** Ton über einem Grundton: Buchstabenabstand und Halbtöne ergeben die richtige Schreibweise */
export function above(root, steps, semis) {
  const i = LET.indexOf(root.letter) + steps, letter = LET[((i % 7) + 7) % 7], oct = root.oct + Math.floor(i / 7);
  const target = parsePitch(write(root)).midi + semis, acc = target - (12 * (oct + 1) + STEP[letter]);
  return { letter, acc, oct, midi: target };
}
/** Der Basston hinter dem Schrägstrich ("C/E") gehört nicht zum Akkord selbst */
export function parseChord(s) {
  s = s.split('/')[0];
  const m = /^([A-Ga-g])(#|b)?(.*)$/.exec(s); if (!m || !QUAL[m[3]]) throw new Error('Unbekannter Akkord: ' + s);
  return { root: { letter: m[1].toLowerCase(), acc: m[2] === '#' ? 1 : m[2] ? -1 : 0, oct: 4 }, q: m[3] };
}
/** Töne eines Akkords ab Oktave, inv = Umkehrung */
export function chordTones(s, oct = 4, inv = 0) {
  const { root, q } = parseChord(s), Q = QUAL[q]; root.oct = oct;
  const ns = Q.iv.map((v, i) => above(root, Q.st ? Q.st[i] : i * 2, v));
  for (let i = 0; i < inv; i++) { const n = ns.shift(); ns.push({ ...n, oct: n.oct + 1, midi: n.midi + 12 }); }
  return ns;
}
/** Enge Lage mit allen Tönen ab lo (weiche Wege zwischen Akkorden) */
export function voicing(s, lo = 48) {
  return chordTones(s, 3).map((n) => { while (n.midi < lo) { n.midi += 12; n.oct++; } while (n.midi >= lo + 12) { n.midi -= 12; n.oct--; } return n; }).sort((a, b) => a.midi - b.midi);
}
/** intl: true zeigt Akkordsymbole englisch (B statt H, B♭ statt B) */
export const symbolStyle = { intl: false };
export const symText = (s) => { const { root, q } = parseChord(s), L = root.letter === 'b' && !symbolStyle.intl ? (root.acc < 0 ? 'B' : 'H') : root.letter.toUpperCase() + (root.acc > 0 ? '♯' : root.acc < 0 ? '♭' : ''); return L + ({ dim: '°', dim7: '°7', aug: '+', m7b5: 'ø', maj7: 'maj7' }[q] ?? q) + (s.includes('/') ? '/' + symText(s.split('/')[1]) : ''); };
/** "a-Moll", "Es-Dur" */
export const chordName = (s) => { const { root, q } = parseChord(s), n = nameP(root); return q === 'm' ? `${n.toLowerCase()}-Moll` : q === '' ? `${n}-Dur` : `${n} ${QUAL[q].n}`; };

// ——— Tonarten: Grundton zu Vorzeichenzahl
const MAJ = ['cb', 'gb', 'db', 'ab', 'eb', 'bb', 'f', 'c', 'g', 'd', 'a', 'e', 'b', 'f#', 'c#'], MIN = ['ab', 'eb', 'bb', 'f', 'c', 'g', 'd', 'a', 'e', 'b', 'f#', 'c#', 'g#', 'd#', 'a#'];
export const tonicOf = (fifths, minor) => (minor ? MIN : MAJ)[fifths + 7];
export const fifthsOf = (tonic, minor) => (minor ? MIN : MAJ).indexOf(tonic) - 7;
export const rootP = (t, oct = 4) => ({ letter: t[0], acc: t[1] === '#' ? 1 : t[1] === 'b' ? -1 : 0, oct });
export const keyName = (fifths, minor) => { const n = nameP(rootP(tonicOf(fifths, minor))); return minor ? `${n.toLowerCase()}-Moll` : `${n}-Dur`; };
export const MODES = {
  dur: { iv: [0, 2, 4, 5, 7, 9, 11], n: 'Dur' }, moll: { iv: [0, 2, 3, 5, 7, 8, 10], n: 'natürlich Moll' }, harm: { iv: [0, 2, 3, 5, 7, 8, 11], n: 'harmonisch Moll' }, mel: { iv: [0, 2, 3, 5, 7, 9, 11], n: 'melodisch Moll' },
  dorisch: { iv: [0, 2, 3, 5, 7, 9, 10], n: 'Dorisch' }, phrygisch: { iv: [0, 1, 3, 5, 7, 8, 10], n: 'Phrygisch' }, lydisch: { iv: [0, 2, 4, 6, 7, 9, 11], n: 'Lydisch' }, mixo: { iv: [0, 2, 4, 5, 7, 9, 10], n: 'Mixolydisch' },
  pentadur: { iv: [0, 2, 4, 7, 9], st: [0, 1, 2, 4, 5], n: 'Dur-Pentatonik' }, pentamoll: { iv: [0, 3, 5, 7, 10], st: [0, 2, 3, 4, 6], n: 'Moll-Pentatonik' }, blues: { iv: [0, 3, 5, 6, 7, 10], st: [0, 2, 3, 4, 4, 6], n: 'Blues-Tonleiter' },
};
export const scaleTones = (tonic, mode, oct = 4) => { const M = MODES[mode], r = rootP(tonic, oct); return M.iv.map((v, i) => above(r, M.st ? M.st[i] : i, v)); };
/** Dreiklang auf Stufe 1–7 einer Tonart, seventh = mit Septime */
export function degreeChord(fifths, minor, deg, seventh = false) {
  const sc = scaleTones(tonicOf(fifths, minor), minor ? 'harm' : 'dur'), n = nameP2(sc[deg - 1]);
  const q = minor ? [['m', 'm7'], ['dim', 'm7b5'], ['', 'maj7'], ['m', 'm7'], ['', '7'], ['', 'maj7'], ['dim', 'dim7']] : [['', 'maj7'], ['m', 'm7'], ['m', 'm7'], ['', 'maj7'], ['', '7'], ['m', 'm7'], ['dim', 'm7b5']];
  if (minor && deg === 3) return nameP2(scaleTones(tonicOf(fifths, true), 'moll')[2]) + q[2][+seventh];
  return n + q[deg - 1][+seventh];
}
const nameP2 = (p) => p.letter.toUpperCase() + (p.acc === 1 ? '#' : p.acc === -1 ? 'b' : '');
export const ROMAN = (minor) => (minor ? ['i', 'ii°', 'III', 'iv', 'V', 'VI', 'vii°'] : ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']);
/** Ganzes Stück in eine andere Tonart setzen (Halbtöne aufwärts, Tonart als Quintenzahl) */
export function transpose(song, semis, key, extra = {}) {
  const from = song.key || 0, d = LET.indexOf(tonicOf(key)[0]) - LET.indexOf(tonicOf(from)[0]);
  const st = d + 7 * Math.round((semis - (parsePitch(tonicOf(key) + 4).midi - parsePitch(tonicOf(from) + 4).midi)) / 12);
  const mv = (str) => str && str.replace(/([a-g](?:##|#|bb|b)?\d)/g, (x) => { const p = parsePitch(x); return write(above(p, st, semis)); }).replace(/'\d+/g, '');
  return { ...song, r: mv(song.r), l: mv(song.l), posR: undefined, posL: undefined, sym: undefined, key, ...extra };
}
