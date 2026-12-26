// Welcher Akkord ist das? Gedrückte Töne → Name, Umkehrung, Schreibweise
import { QUAL, chordTones, symText, chordName, nameP, nameOf, pcOf, spell, parsePitch } from './theory.js';
const ROOTS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'], MOLL = { 1: 'C#', 3: 'Eb', 8: 'G#' };
// Schlichte Akkorde zuerst: Bei Gleichstand gewinnt die einfachere Deutung
const COST = { '': 0, m: 0, 7: .3, m7: .4, maj7: .4, dim: .6, sus4: .7, sus2: .9, aug: .8, m7b5: .9, dim7: .7, 6: .8, m6: 1, add9: .8, 9: .7, maj9: .8, m9: .8 };
/** ms: MIDI-Nummern. → { sym, inv, tones, name, text } oder null, wenn kein Akkord der App passt */
export function whatChord(ms) {
  const l = [...new Set(ms)].sort((a, b) => a - b), pcs = [...new Set(l.map(pcOf))]; if (pcs.length < 3) return null;
  const bass = pcOf(l[0]); let best = null;
  for (let r = 0; r < 12; r++) for (const [q, Q] of Object.entries(QUAL)) {
    const want = Q.iv.map((v) => (v + r) % 12), miss = want.filter((p) => !pcs.includes(p)), extra = pcs.filter((p) => !want.includes(p)); if (extra.length) continue;
    // Nur die Quinte darf fehlen, und nur bei Akkorden mit Septime
    if (miss.length > 1 || (miss.length && (miss[0] !== (r + 7) % 12 || Q.iv.length < 4 || !Q.iv.includes(7) || /6|add/.test(q)))) continue;
    const c = COST[q] + (bass === r ? 0 : /sus|6|aug|dim7/.test(q) ? 1.2 : .55) + miss.length * .9; if (!best || c < best.c) best = { c, r, q };
  }
  if (!best) return null;
  const minor = /^m(?!aj)|dim/.test(best.q), root = (minor && MOLL[best.r]) || ROOTS[best.r], sym = root + best.q, own = chordTones(sym), inv = own.findIndex((t) => pcOf(t.midi) === bass);
  const tones = l.map((m) => { const t = own.find((x) => pcOf(x.midi) === pcOf(m)); return { letter: t.letter, acc: t.acc, oct: t.oct + Math.round((m - t.midi) / 12), midi: m }; });
  const full = inv > 0 ? `${sym}/${root2(own[inv])}` : sym;
  return { sym, full, inv, tones, name: chordName(sym), text: symText(full) };
}
const root2 = (q) => { const p = Math.abs(q.acc) > 1 ? parsePitch(spell(q.midi)) : q; return p.letter.toUpperCase() + (p.acc > 0 ? '#' : p.acc < 0 ? 'b' : ''); };
const IV = ['Prime', 'kleine Sekunde', 'große Sekunde', 'kleine Terz', 'große Terz', 'Quarte', 'Tritonus', 'Quinte', 'kleine Sexte', 'große Sexte', 'kleine Septime', 'große Septime', 'Oktave'];
const LAGE = ['Grundstellung', '1. Umkehrung', '2. Umkehrung', '3. Umkehrung', 'None im Bass'];
/** Zwei Töne so schreiben, dass der Name zum Abstand passt: C und Es sind eine Terz, C und Dis wären eine Sekunde */
const STEPS = [[0], [1], [1], [2], [2], [3], [3, 4], [4], [5], [5], [6], [6]], LET = 'cdefgab', PC = [0, 2, 4, 5, 7, 9, 11];
function pair(a, b) {
  let best = null; const d = (b - a) % 12;
  for (let i = 0; i < 7; i++) for (const x of [0, 1, -1]) { if (((PC[i] + x) % 12 + 12) % 12 !== pcOf(a)) continue;
    for (const st of STEPS[d]) { const j = (i + st) % 7, y = ((pcOf(b) - PC[j] + 18) % 12) - 6; if (Math.abs(y) > 1) continue; const p = [[i, x, a], [j, y, b]], c = Math.abs(x) + Math.abs(y) + p.reduce((s, [k, q]) => s + (q === 1 && (k === 2 || k === 6) || q === -1 && (k === 0 || k === 3) ? .8 : 0), 0) + (x * y < 0 ? 1 : 0); if (!best || c < best.c - 1e-9) best = { c, p }; } }
  return best ? best.p.map(([k, acc, m]) => ({ letter: LET[k], acc, oct: Math.floor((m - acc) / 12) - 1, midi: m })) : [a, b].map((m) => parsePitch(spell(m)));
}
/** Alles, was die Anzeige braucht: große Überschrift, eine Zeile Erklärung, Noten */
export function describe(ms) {
  const l = [...new Set(ms)].sort((a, b) => a - b); if (!l.length) return null;
  const c = whatChord(l); if (c) return { big: c.text, line: `${c.name}, ${LAGE[/^(add9)$/.test(c.sym.replace(/^[A-G][#b]?/, '')) && c.inv === 3 ? 4 : c.inv]}`, tones: c.tones, sym: c.sym };
  const tones = l.length === 2 ? pair(...l) : l.map((m) => parsePitch(spell(m)));
  if (l.length === 1) return { big: nameOf(l[0]), line: 'Ein einzelner Ton', tones };
  if (l.length === 2) { const d = l[1] - l[0], o = Math.floor((d - 1) / 12); return { big: tones.map(nameP).join(' '), line: d <= 12 ? IV[d] : `${IV[d - 12 * o]} plus ${o === 1 ? 'eine Oktave' : `${o} Oktaven`}`, tones }; }
  const pcs = [...new Set(l.map(pcOf))]; return { big: tones.slice(0, 6).map(nameP).join(' '), line: pcs.length === 1 ? 'Ein Ton in mehreren Oktaven' : pcs.length === 2 ? 'Zwei verschiedene Töne, ein Akkord braucht drei' : 'Dafür kenne ich keinen Akkordnamen', tones };
}
