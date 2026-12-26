// Übungen, die jedes Mal neu entstehen: Blattspiel, Tonleitern, Arpeggien, Rhythmen
import { midi, parsePitch, write, above, keyAcc, tonicOf, fifthsOf, keyName, rootP, nameP, scaleTones, chordTones, chordName, voicing, MODES } from './theory.js';
export const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const fmt = (d) => (Math.abs(d * 3 - Math.round(d * 3)) < 1e-9 && Math.abs(d * 4 - Math.round(d * 4)) > 1e-9 ? `${Math.round(d * 3)}/3` : String(+d.toFixed(4)));

// ——— Fingersätze: erster Ton, Stufen 2 bis 7, Grundton in der Mitte, oberster Ton
const FS = {
  std: { r: '1|231234|1|5', l: '5|432132|1|1' }, f: { r: '1|234123|1|4', l: '5|432132|1|1' }, b: { r: '1|231234|1|5', l: '4|321432|1|1' },
  bb: { r: '2|123123|4|4', l: '3|214321|3|3' }, eb: { r: '3|123412|3|3', l: '3|214321|3|3' }, ab: { r: '3|412312|3|3', l: '3|214321|3|3' },
  db: { r: '2|312341|2|2', l: '3|214321|3|3' }, fs: { r: '2|341231|2|2', l: '4|321321|4|4' },
  fsm: { r: '3|412312|3|3', l: '4|321321|4|4' }, bbm: { r: '2|123123|4|4', l: '2|132143|2|2' }, ebm: { r: '3|123412|3|3', l: '2|143213|2|2' }, csm: { r: '3|412312|3|3', l: '3|214321|3|3' }, gsm: { r: '3|412312|3|3', l: '3|213214|3|3' },
};
const fsOf = (t, minor, mode) => (minor ? { b: 'b', f: 'f', bb: 'bbm', eb: 'ebm', 'd#': 'ebm', 'f#': 'fsm', 'c#': 'csm', 'g#': mode === 'moll' ? 'gsm' : 'csm', ab: mode === 'moll' ? 'gsm' : 'csm' } : { f: 'f', b: 'b', cb: 'b', bb: 'bb', eb: 'eb', ab: 'ab', db: 'db', 'c#': 'db', 'f#': 'fs', gb: 'fs' })[t] || 'std';
const octFor = (t, lo) => { let o = 1; while (midi(t + o) < lo) o++; return o; };
/** Notenliste [name, finger] auf Takte verteilen, letzter Ton füllt auf */
function bars(list, unit, beats = 4) {
  const out = [[]]; let t = 0;
  list.forEach(([n, f], i) => {
    const last = i === list.length - 1, d = last ? beats - (t % beats) : unit;
    out[out.length - 1].push(`${n}:${fmt(d)}${f ? `'${f}` : ''}`); t += d;
    if (!last && Math.abs(t / beats - Math.round(t / beats)) < 1e-6) { t = Math.round(t / beats) * beats; out.push([]); }
  });
  return out.map((b) => b.join(' ')).join(' | ');
}
const updown = (a) => [...a, ...a.slice(0, -1).reverse()];

/** Tonleiter. mode: dur, moll, harm, mel, blues …; hands r|l|b */
export function scaleSong(tonic, mode = 'dur', { oct = 1, hands = 'b', unit = 1, bpm = 72 } = {}) {
  const minor = ['moll', 'harm', 'mel', 'dorisch', 'phrygisch', 'pentamoll', 'blues'].includes(mode), M = MODES[mode], seven = M.iv.length === 7;
  const fs = FS[fsOf(tonic, minor, mode)];
  const line = (h, lo) => {
    const o0 = octFor(tonic, lo), [a, mid, m, z] = fs[h].split('|'), up = [];
    for (let o = 0; o < oct; o++) scaleTones(tonic, mode, o0 + o).forEach((p, i) => up.push([write(p), seven ? (i ? mid[i - 1] : o ? m : a) : mode === 'blues' && tonic === 'c' && h === 'r' ? '123412'[i] : '']));
    up.push([write(rootP(tonic, o0 + oct)), seven ? z : '']);
    if (mode !== 'mel') return updown(up);
    if (h === 'r' && ['f#', 'c#'].includes(tonic)) for (let k = 0; k < oct; k++) [...'3412341'].forEach((x, i) => (up[k * 7 + i][1] = i ? '412341'[i - 1] : '3'));
    const down = []; for (let o = 0; o < oct; o++) scaleTones(tonic, 'moll', o0 + o).forEach((p, i) => down.push([write(p), i ? mid[i - 1] : o ? m : a]));
    return [...up, ...down.reverse()];
  };
  const key = ['dorisch', 'phrygisch', 'lydisch', 'mixo'].includes(mode) ? 0 : fifthsOf(tonic, minor);
  const two = oct > 1, title = mode === 'dur' ? keyName(key) : `${minor && seven ? nameP(rootP(tonic)).toLowerCase() : nameP(rootP(tonic))} ${M.n}`;
  return { id: 'gen', title: `${title}, ${oct} ${two ? 'Oktaven' : 'Oktave'}`, by: 'Technik', bpm, key: Math.abs(key) > 7 ? 0 : key,
    ...(hands !== 'l' ? { r: bars(line('r', two ? 49 : 59), unit) } : {}), ...(hands !== 'r' ? { l: bars(line('l', two ? 37 : 47), unit) } : {}) };
}
/** Arpeggio (gebrochener Akkord über Oktaven) */
export function arpSong(ch, { oct = 1, hands = 'b', unit = 1, bpm = 66 } = {}) {
  const t0 = chordTones(ch, 4), four = t0.length === 4, black = t0[0].acc !== 0, minor = /^..?m(?!aj)/.test(ch), tonic = t0[0].letter + (t0[0].acc > 0 ? '#' : t0[0].acc < 0 ? 'b' : '');
  const allBlack = !four && t0.every((x) => [1, 3, 6, 8, 10].includes(midi(write(x)) % 12)), sp = !four && { 'bb-': { r: ['2', '31', '2', '2'], l: ['3', '21', '3', '3'] }, 'bb+': { r: ['4', '12', '4', '4'], l: ['3', '21', '3', '3'] } }[tonic + (minor ? '-' : '+')];
  const F = sp ? sp : allBlack ? { r: ['1', '23', '1', '5'], l: ['5', '32', '1', '1'] } : four ? { r: ['1', '234', '1', '5'], l: ['5', '432', '1', '1'] } : black ? { r: ['4', '12', '4', '4'], l: ['2', '14', '2', '2'] } : { r: ['1', '23', '1', '5'], l: ['5', t0[1].acc > 0 ? '32' : '42', '1', '1'] };
  const line = (h, lo) => { const o0 = octFor(tonic, lo), up = []; for (let o = 0; o < oct; o++) chordTones(ch, o0 + o).forEach((p, i) => up.push([write(p), i ? F[h][1][i - 1] : o ? F[h][2] : F[h][0]])); up.push([write(rootP(tonic, o0 + oct)), F[h][3]]); return updown(up); };
  let key = four ? 0 : fifthsOf(tonic, minor); if (key < -7) key = 0;
  return { id: 'gen', title: `Arpeggio ${chordName(ch)}`, by: 'Technik', bpm, key, ...(hands !== 'l' ? { r: bars(line('r', oct > 1 ? 49 : 59), unit) } : {}), ...(hands !== 'r' ? { l: bars(line('l', oct > 1 ? 37 : 47), unit) } : {}) };
}
export function chromSong({ oct = 1, hands = 'b', unit = .5, bpm = 72 } = {}) {
  const N = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
  const line = (o0, f) => { const up = []; for (let o = 0; o < oct; o++) N.forEach((n, i) => up.push([n + (o0 + o), o && !i && f[12] ? f[12] : f[i]])); up.push(['c' + (o0 + oct), f[12] || f[0]]); return updown(up); };
  return { id: 'gen', title: 'Chromatische Tonleiter', by: 'Technik', bpm, ...(hands !== 'l' ? { r: bars(line(4, '1313123131312'), unit) } : {}), ...(hands !== 'r' ? { l: bars(line(oct > 1 ? 2 : 3, '131321313132'), unit) } : {}) };
}
/** Hanon Nr. 1: jede Hand wandert Stufe für Stufe */
export function hanon({ unit = .25, steps = 7, bpm = 60 } = {}) {
  const W = 'cdefgab', at = (d, o) => W[((d % 7) + 7) % 7] + (o + Math.floor(d / 7)), P = [0, 2, 3, 4, 5, 4, 3, 2], fr = [1, 2, 3, 4, 5, 4, 3, 2], fl = [5, 4, 3, 2, 1, 2, 3, 4];
  const mk = (o, f) => { const l = []; for (let s = 0; s < steps; s++) P.forEach((p, i) => l.push([at(s + p, o), f[i]])); l.push([at(steps, o), f[0]]); return bars(l, unit); };
  return { id: 'gen', title: 'Hanon Nr. 1', by: 'Charles-Louis Hanon', bpm, r: mk(4, fr), l: mk(3, fl) };
}
/** Kadenz als Akkordfolge in enger Lage, links Grundton */
export function cadence(chords, { key = 0, bpm = 66, title = 'Kadenz', hands = 'b', lo = 59 } = {}) {
  const v = (s) => voicing(s, lo).map(write).join('+'), root = (s) => { const n = chordTones(s, 3)[0]; if (n.midi > 54) n.oct--; return write(n); };
  return { id: 'gen', title, by: 'Harmonie', bpm, key, sym: chords.join(' | '), ...(hands !== 'l' ? { r: chords.map((c) => v(c) + ':4').join(' | ') } : {}), ...(hands !== 'r' ? { l: chords.map((c) => root(c) + ':4').join(' | ') } : {}) };
}

// ——— Blattspiel. Die Stufen folgen dem üblichen Aufbau großer Klavierprüfungen
const C4 = { a: [[1], [1], [1], [2]], b: [[1], [1], [.5, .5], [.5, .5], [2]], c: [[1], [1], [.5, .5], [1.5, .5], [2], [3]], d: [[1], [.5, .5], [1.5, .5], [2], [.5, .25, .25], [.25, .25, .5]], e: [[1], [.5, .5], [.5, 1, .5], [1.5, .5], [.25, .25, .25, .25], [2], [.75, .25]], f: [[1], [.5, .5], [1 / 3, 1 / 3, 1 / 3], [.5, 1, .5], [.75, .25], [.25, .25, .25, .25], [2]] };
const C6 = [[1.5], [.5, .5, .5], [.5, .5, .5], [1, .5], [1, .5]];
const SL = [null,
  { hands: 'r', keys: [0], cells: 'a', leap: 0, bars: 4, bpm: 60 },
  { hands: 'r', keys: [0], cells: 'a', leap: .25, bars: 4, bpm: 63 },
  { hands: 'r', keys: [0], cells: 'b', leap: .25, bars: 4, bpm: 66, meters: [[4, 4], [3, 4]] },
  { hands: 'alt', keys: [0], cells: 'b', leap: .3, bars: 4, bpm: 66, meters: [[4, 4], [3, 4]] },
  { hands: 'b', keys: [0], cells: 'a', leap: .25, bars: 4, left: ['whole'], bpm: 63, near: true },
  { hands: 'b', keys: [0, 1, -1], cells: 'b', leap: .3, bars: 6, left: ['whole', 'half'], bpm: 66, meters: [[4, 4], [3, 4]] },
  { hands: 'b', keys: [0, 1, -1], cells: 'c', leap: .3, bars: 8, left: ['half', 'walk'], wide: 1, bpm: 69, meters: [[4, 4], [3, 4]], minor: .35 },
  { hands: 'b', keys: [1, 2, 3, -1, -2, -3], cells: 'c', leap: .35, bars: 8, left: ['half', 'block', 'broken'], wide: 2, two: .15, bpm: 69, meters: [[4, 4], [3, 4]], minor: .35 },
  { hands: 'b', keys: [1, 2, 3, -1, -2, -3], cells: 'd', leap: .35, bars: 8, left: ['broken', 'waltz', 'walk'], wide: 3, two: .15, chrom: .1, bpm: 72, meters: [[4, 4], [3, 4], [6, 8]], minor: .4 },
  { hands: 'b', keys: [0, 2, 3, -2, -3], cells: 'd', leap: .4, bars: 8, left: ['alberti', 'waltz', 'broken'], wide: 3, two: .2, chrom: .15, bpm: 72, meters: [[4, 4], [3, 4], [6, 8]], minor: .4 },
  { hands: 'b', keys: [3, 4, -3, -4], cells: 'e', leap: .4, bars: 8, left: ['alberti', 'block', 'walk'], wide: 3, two: .3, chrom: .15, bpm: 76, meters: [[4, 4], [3, 4], [6, 8]], minor: .45 },
  { hands: 'b', keys: [2, 3, 4, -2, -3, -4], cells: 'e', leap: .45, bars: 12, left: ['alberti', 'waltz', 'walk'], wide: 4, two: .3, chrom: .2, bpm: 80, meters: [[4, 4], [3, 4], [6, 8]], minor: .45 },
  { hands: 'b', keys: [3, 4, -3, -4], cells: 'f', leap: .45, bars: 12, left: ['alberti', 'block', 'walk'], wide: 4, two: .35, chrom: .2, bpm: 80, meters: [[4, 4], [3, 4], [5, 4]], minor: .5 },
  { hands: 'b', keys: [4, 5, -4, -5], cells: 'f', leap: .5, bars: 12, left: ['alberti', 'waltz', 'walk'], wide: 4, two: .4, chrom: .25, bpm: 84, meters: [[4, 4], [3, 4], [6, 8], [5, 4]], minor: .5 },
  { hands: 'b', keys: [4, 5, 6, -4, -5], cells: 'f', leap: .5, bars: 16, left: ['alberti', 'block', 'walk'], wide: 4, two: .45, chrom: .25, bpm: 88, meters: [[4, 4], [3, 4], [6, 8], [5, 4]], minor: .5 },
  { hands: 'b', keys: [-6, -5, -4, -3, 3, 4, 5, 6], cells: 'f', leap: .55, bars: 16, left: ['alberti', 'block', 'walk'], wide: 4, two: .5, chrom: .3, bpm: 96, meters: [[4, 4], [3, 4], [6, 8], [5, 4]], minor: .5 },
];
const PROG = { 4: [[0, 3, 4, 0], [0, 4, 4, 0], [0, 5, 4, 0], [0, 1, 4, 0]], 6: [[0, 3, 0, 1, 4, 0], [0, 5, 3, 1, 4, 0]], 8: [[0, 3, 4, 0, 5, 1, 4, 0], [0, 4, 5, 3, 0, 3, 4, 0], [0, 5, 1, 4, 0, 3, 4, 0]] };
PROG[12] = PROG[4].flatMap((a) => PROG[8].map((b) => [...a, ...b])); PROG[16] = PROG[8].flatMap((a) => PROG[8].map((b) => [...a, ...b]));

export function sightSong(lv) {
  const P = SL[Math.max(1, Math.min(16, lv))], minor = Math.random() < (P.minor || 0), meter = pick(P.meters || [[4, 4]]), six = meter[1] === 8, len = (meter[0] * 4) / meter[1];
  const key = pick(P.keys), tonic = tonicOf(key, minor), prog = pick(PROG[P.bars].filter((x) => !P.near || !x.includes(5))), hands = P.hands === 'rl' ? pick(['r', 'l']) : P.hands;
  const rt = rootP(tonic, octFor(tonic, (P.wide || 0) > 2 ? 59 : 60)), lt = rootP(tonic, octFor(tonic, hands === 'b' ? 41 : 48));
  // Stufe → Ton; in Moll wird die 7. Stufe über der Dominante erhöht
  const tone = (base, d, dom) => { const i = 'cdefgab'.indexOf(base.letter) + d, letter = 'cdefgab'[((i % 7) + 7) % 7]; let acc = keyAcc(letter, key); if (minor && dom && ((d % 7) + 7) % 7 === 6) acc++; return { letter, acc, oct: base.oct + Math.floor(i / 7) }; };
  const cells = (max, at, final) => { const pool = six ? C6 : C4[P.cells]; for (let k = 0; k < 40; k++) { const c = pick(pool), l = c.reduce((a, b) => a + b, 0); if (l <= max + 1e-6 && !(l > 1 && !six && at % 1)) return c; } return [Math.min(max, final ? max : 1)]; };
  const lo = P.wide && midi(write(rt)) > 61 ? -1 : 0, hi = 4 + (P.wide || 0);
  let d = pick([0, 2, 4]);
  const melody = (base, bi, root) => {
    const dom = root === 4, ct = (x) => [0, 2, 4].includes((((x - root) % 7) + 7) % 7), out = [];
    if (bi === prog.length - 1) { d = d > 5 ? 7 : 0; return [{ d, dur: len, dom }]; }
    for (let t = 0; t < len - 1e-6;) for (const dur of cells(len - t, t)) {
      const strong = Math.abs(t % (six ? 1.5 : 1)) < 1e-6;
      if (out.length || bi) {
        let c;
        if (strong && !ct(d)) c = [d - 1, d + 1].filter(ct);
        else if (Math.random() < P.leap) c = [d - 3, d - 2, d + 2, d + 3, ...(P.wide > 2 ? [d - 5, d + 5] : [])].filter(ct);
        else c = Math.random() < .08 ? [d] : [d - 1, d + 1];
        c = c.filter((x) => x >= lo && x <= hi); if (!c.length) c = [d + (d >= hi ? -1 : 1)];
        d = pick(c);
      }
      out.push({ d, dur, dom, strong }); t += dur;
    }
    return out;
  };
  const say = (base, ns, all) => ns.map((n, i) => {
    let p = tone(base, n.d, n.dom); const nx = ns[i + 1];
    if (P.chrom && !n.strong && nx && nx.d === n.d + 1 && Math.random() < P.chrom && p.acc < 1) { const q = tone(base, nx.d, nx.dom); if (midi(write(q)) - midi(write(p)) === 2) p = { ...p, acc: p.acc + 1 }; }
    let s = write(p);
    if (P.two && n.strong && n.dur >= 1 && Math.random() < P.two && n.d - 2 >= lo) s = `${write(tone(base, n.d - 2, n.dom))}+${s}`;
    return `${s}:${fmt(n.dur)}${all && i === 0 && !P.wide ? `'${base === lt ? 5 - n.d : n.d + 1}` : ''}`;
  }).join(' ');
  const R = [], L = [], style = pick(P.left || ['whole']);
  let walk = 0;
  prog.forEach((root, bi) => {
    const last = bi === prog.length - 1, rest = `r:${len}`;
    if (hands !== 'b') {
      const which = hands === 'alt' ? (last ? 'r' : bi % 2 ? 'l' : 'r') : hands, base = which === 'r' ? rt : lt, m = say(base, melody(base, bi, root), bi === 0 || hands === 'alt');
      R.push(which === 'r' ? m : rest); L.push(which === 'l' ? m : rest); return;
    }
    R.push(say(rt, melody(rt, bi, root), bi === 0));
    const dom = root === 4; let b = root > 3 && !P.near ? root - 7 : root; if (!P.near && midi(write(tone(lt, b, dom))) > 50) b -= 7; if (midi(write(tone(lt, b, dom))) < (lv < 8 ? 41 : 37)) b += 7; // unter dem F liest man erst ab Stufe 8
    const x = (k) => write(tone(lt, b + k, dom)), beats = six ? 2 : meter[0], u = six ? 1.5 : 1;
    if (last || style === 'whole') L.push(style === 'whole' || !P.two ? `${x(0)}:${len}` : `${x(0)}+${x(4)}:${len}`);
    else if (style === 'half') L.push(six ? `${x(0)}:1.5 ${x(4)}:1.5` : beats === 3 ? `${x(0)}:2 ${x(4)}:1` : beats === 5 ? `${x(0)}:3 ${x(4)}:2` : beats === 2 ? `${x(0)}:1 ${x(4)}:1` : `${x(0)}:2 ${x(4)}:2`);
    else if (style === 'block') L.push(beats === 4 ? `${x(0)}+${x(2)}+${x(4)}:2 ${x(0)}+${x(2)}+${x(4)}:2` : `${x(0)}+${x(2)}+${x(4)}:${len}`);
    else if (style === 'broken') L.push(six ? `${x(0)}:.5 ${x(2)}:.5 ${x(4)}:.5 ${x(0)}:.5 ${x(2)}:.5 ${x(4)}:.5` : [0, 4, 2, 4, 2].slice(0, beats).map((k) => `${x(k)}:1`).join(' '));
    else if (style === 'waltz') L.push(six ? `${x(0)}:1 ${x(2)}+${x(4)}:.5 ${x(0)}:1 ${x(2)}+${x(4)}:.5` : [`${x(0)}:1`, ...Array(beats - 1).fill(`${x(2)}+${x(4)}:1`)].join(' '));
    else if (style === 'alberti') L.push(six ? `${x(0)}:.5 ${x(4)}:.5 ${x(2)}:.5 ${x(0)}:.5 ${x(4)}:.5 ${x(2)}:.5` : Array.from({ length: beats }, (_, i) => (i % 2 ? `${x(2)}:.5 ${x(4)}:.5` : `${x(0)}:.5 ${x(4)}:.5`)).join(' '));
    else { const nx = prog[bi + 1], pat = [0, 2, 4, nx > root ? 2 : 1, 0]; L.push(Array.from({ length: beats }, (_, i) => `${x(pat[i])}:${u}`).join(' ')); }
    walk++;
  });
  return { id: 'gen', title: `${keyName(key, minor)}, ${meter[0]}/${meter[1]}`, by: 'Neu für dich geschrieben', bpm: six ? P.bpm * 1.3 : P.bpm, meter, key, sight: lv,
    ...(hands !== 'l' ? { r: R.join(' | ') } : {}), ...(hands !== 'r' ? { l: L.join(' | ') } : {}) };
}

// ——— Rhythmus nach Stufen
const RL = [null,
  [[[1], [1], [1], [2]]], [[[1], [1], [2], [2], [4]]], [[[1], [1], [.5, .5], [2]]], [[[1], [.5, .5], [2], ['r1']], [3, 4]], [[[1], [.5, .5], [1.5, .5], [2]]], [[[1], [.5, .5], [1.5, .5], ['r.5', .5]], [3, 4]],
  [[[1], [.5, .5], [.25, .25, .25, .25], [2]]], [[[1.5], [.5, .5, .5], [1, .5]], [6, 8]], [[[1], [.5, .25, .25], [.25, .25, .5], [.5, .5]]], [[[1], [.5, 1, .5], [.5, .5], [1.5, .5]]], [[[1], [1 / 3, 1 / 3, 1 / 3], [.5, .5]]],
  [[[1], [.75, .25], [.5, .25, .25], ['r.5', .5]]], [[[.5, 1, .5], ['r.5', .5], [.5, 1, 1, .5], [.5, .5]]], [[[1], [1 / 3, 1 / 3, 1 / 3], [.25, .25, .25, .25], [.5, .5]]], [[[1], [.5, .5], [1.5, .5], [.25, .25, .5]], [5, 4]], [[[.25, .5, .25], [.75, .25], ['r.25', .25, .5], [1 / 3, 1 / 3, 1 / 3], [.5, 1, .5]]],
];
export function rhythmStep(lv) {
  const [cells, meter = [4, 4]] = RL[Math.max(1, Math.min(16, lv))], len = (meter[0] * 4) / meter[1], out = [], D = (x) => Math.abs(+String(x).replace('r', ''));
  for (let b = 0; b < 2; b++) { let left = len, g = 0; while (left > 1e-6 && g++ < 200) { const c = pick(cells), l = c.reduce((a, x) => a + D(x), 0); if (l > left + 1e-6 || (left === len && String(c[0])[0] === 'r')) continue; out.push(...c.map((x) => (typeof x === 'string' ? 'r' + fmt(D(x)) : fmt(x)))); left -= l; } }
  return { t: 'rhythm', r: out.join(' '), bpm: 66 + lv * 1.5, meter };
}
