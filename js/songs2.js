// Stücke ab Stufe 9. Alle gemeinfrei oder eigens für Tastatour geschrieben.
import { transpose, voicing, write } from './theory.js';
const x = (n, s) => Array(n).fill(s).join(' | ');
const lead = (o) => ({ ...o, l: o.sym.split('|').map((b) => { const c = b.trim().split(/\s+/), d = 4 / c.length; return c.map((k) => `${voicing(k, 48).map(write).join('+')}:${d}`).join(' '); }).join(' | ') });

// ——— Bach, Präludium in C: jeder Takt fünf Töne
const PRE = `c4 e4 g4 c5 e5|c4 d4 a4 d5 f5|b3 d4 g4 d5 f5|c4 e4 g4 c5 e5|c4 e4 a4 e5 a5|c4 d4 f#4 a4 d5|b3 d4 g4 d5 g5|b3 c4 e4 g4 c5|a3 c4 e4 g4 c5|d3 a3 d4 f#4 c5|g3 b3 d4 g4 b4|g3 bb3 e4 g4 c#5|f3 a3 d4 a4 d5|f3 ab3 d4 f4 b4|e3 g3 c4 g4 c5|e3 f3 a3 c4 f4|d3 f3 a3 c4 f4|g2 d3 g3 b3 f4|c3 e3 g3 c4 e4|c3 g3 bb3 c4 e4|f2 f3 a3 c4 e4|f#2 c3 a3 c4 eb4|ab2 f3 b3 c4 d4|g2 f3 g3 b3 d4|g2 e3 g3 c4 e4|g2 d3 g3 c4 f4|g2 d3 g3 b3 f4|g2 eb3 a3 c4 f#4|g2 e3 g3 c4 g4|g2 d3 g3 c4 f4|g2 d3 g3 b3 f4|c2 c3 g3 bb3 e4`.split('|').map((b) => b.split(' '));
const preR = PRE.map(([, , a, b, c]) => `r:.5 ${a} ${b} ${c} ${a} ${b} ${c} r:.5 ${a} ${b} ${c} ${a} ${b} ${c}`).join(' | ') + ' | r:.5 f3 a3 c4 f4 c4 a3 c4 a3 f3 a3 f3 d3 f3 d3 | r:.5 g4 b4 d5 f5 d5 b4 d5 b4 g4 b4 d4 f4 e4 d4 | e4+g4+c5:4';
const preL = PRE.map(([a, b]) => `${a} ${b} r:1.5 ${a} ${b} r:1.5`).join(' | ') + ' | c2 c3 r:3.5 | c2 b2 r:3.5 | c2+c3:4';

// ——— Beethoven, Für Elise mit Mittelteil
const E1 = "e5'5 d#5'4 e5'5 b4'2 d5'4 c5'3", E2 = "a4:1'1 r c4'1 e4'2 a4'4", E3 = "b4:1'5 r e4'1 g#4'2 b4'4", E3b = "b4:1'5 r e4'1 c5'3 b4'2", E4 = "c5:1'5 r e4'1 e5'5 d#5'4";
const LA = "a2'5 e3'2 a3'1 r:1.5", LE = "e2'5 e3'2 g#3'1 r:1.5";

// ——— Akkordfolge, gebrochen
const AR = { Am: ['a3 c4 e4 a4 e4 c4', 'a2'], C: ['g3 c4 e4 g4 e4 c4', 'c3'], D: ['a3 d4 f#4 a4 f#4 d4', 'd3'], F: ['a3 c4 f4 a4 f4 c4', 'f2'], E: ['g#3 b3 e4 g#4 e4 b3', 'e2'] }, SO = 'Am C D F Am C E E Am C D F Am E Am'.split(' ');
const wieg = { r: 'e4:.5 e4:.5 | g4:1.5 e4:.5 e4 | g4:2 e4:.5 g4:.5 | c5 b4:1.5 a4:.5 | a4 g4 d4:.5 e4:.5 | f4 d4 d4:.5 e4:.5 | f4:2 d4:.5 f4:.5 | b4:.5 a4:.5 g4 b4 | c5:2 c4:.5 c4:.5 | c5:2 a4:.5 f4:.5 | g4:2 e4:.5 c4:.5 | f4 g4 a4 | g4:2 c4:.5 c4:.5 | c5:2 a4:.5 f4:.5 | g4:2 e4:.5 c4:.5 | f4 e4 d4 | c4:2',
  l: `r | ${'C C C C G G G C F C F C F C G'.split(' ').map((c) => ({ C: 'c3 e3+g3 e3+g3', G: 'g2 d3+f3 d3+f3', F: 'f2 c3+a3 c3+a3' }[c])).join(' | ')} | c3 e3+g3` };
const blL = { C: 'c3+g3:.5 c3+g3:.5 c3+a3:.5 c3+a3:.5 c3+bb3:.5 c3+bb3:.5 c3+a3:.5 c3+a3:.5', F: 'f2+c3:.5 f2+c3:.5 f2+d3:.5 f2+d3:.5 f2+eb3:.5 f2+eb3:.5 f2+d3:.5 f2+d3:.5', G: 'g2+d3:.5 g2+d3:.5 g2+e3:.5 g2+e3:.5 g2+f3:.5 g2+f3:.5 g2+e3:.5 g2+e3:.5' };
const st = { C: 'c3 g3+c4 g2 g3+c4', CG: 'c3 g3+c4 g2 f3+b3', D: 'd3 f#3+c4 a2 f#3+c4', G: 'g2 f3+b3 g2 f3+b3' };
const alb = { C: "c3'5 g3'1 e3'3 g3'1", G: "b2'5 g3'1 d3'3 g3'1" }, a2 = (a, b = a) => `${alb[a]} ${alb[b]}`;
const JK = "c4 d4 e4 c4 | c4 d4 e4 c4 | e4 f4 g4:2 | e4 f4 g4:2 | g4:.5 a4:.5 g4:.5 f4:.5 e4 c4 | g4:.5 a4:.5 g4:.5 f4:.5 e4 c4 | c4 g3 c4:2 | c4 g3 c4:2", oct = (s, d) => s.replace(/([a-g])(\d)(?=[: ]|$)/g, (_, a, b) => a + (+b + d));

export const SONGS2 = [
  // ——— Stufe 9
  { id: 'largo', title: 'Largo aus der Neuen Welt', by: 'Antonín Dvořák', level: 9, bpm: 60, key: 2,
    r: "f#4:1.5'3 a4:.5'5 a4:2 | f#4:1.5'3 e4:.5'2 d4:2'1 | e4:1.5'2 f#4:.5'3 a4:1.5'5 f#4:.5'3 | e4:4'2 | f#4:1.5'3 a4:.5'5 a4:2 | f#4:1.5'3 e4:.5'2 d4:2'1 | e4:1.5'2 f#4:.5'3 e4:1.5'2 d4:.5'1 | d4:4'1",
    l: "d3+a3:4'51 | b2+f#3:4'51 | a2+e3:4'51 | a2+e3:4'51 | d3+a3:4'51 | b2+f#3:4'51 | a2+e3:4'51 | d3+a3:4'51" },
  { id: 'morgen', title: 'Morgenstimmung (vereinfacht)', by: 'Edvard Grieg', level: 9, bpm: 84, key: 4, meter: [6, 8], unit: .5,
    r: "b4'5 g#4'3 f#4'2 e4'1 f#4'2 g#4'3 | b4 g#4 f#4 e4 f#4 g#4 | b4'4 g#4'2 b4'4 c#5'5 g#4'2 c#5'5 | b4'5 g#4'3 f#4'2 e4:1.5'1 | b4'5 g#4 f#4 e4 f#4 g#4 | b4 g#4 f#4 e4 f#4 g#4 | b4'4 g#4'2 b4'4 c#5'5 b4'4 g#4'2 | f#4:1.5'2 e4:1.5'1",
    l: "e3+b3:3'51 | e3+b3:3 | c#3+g#3:3'51 | e3+b3:3'51 | e3+b3:3 | e3+b3:3 | a2+e3:3'51 | b2+a3:1.5'51 e3+g#3:1.5'53" },
  transpose({ id: 'wiegenlied', title: 'Guten Abend, gut’ Nacht', by: 'Johannes Brahms', level: 9, bpm: 84, meter: [3, 4], pickup: 1, ...wieg }, 5, -1),
  // ——— Stufe 10
  { id: 'bergkoenig', title: 'In der Halle des Bergkönigs', by: 'Edvard Grieg', level: 10, bpm: 100, unit: .5,
    r: x(2, "a4'1 b4'2 c5'3 d5'4 e5'5 c5'3 e5:1'5 | d#5'4 b4'2 d#5:1'4 d5'4 bb4'2 d5:1'4 | a4'1 b4'2 c5'3 d5'1 e5'2 c5'1 e5'2 a5'5 | g5'4 e5'2 c5'1 e5'2 g5:2'4") + " | a4+e5+a5:4'125",
    l: x(2, "a2:1'5 e3:1'1 a2:1 e3:1 | b2:1'5 f#3:1'1 bb2:1'5 f3:1'1 | a2:1'5 e3:1'1 a2:1 e3:1 | c3:1'5 g3:1'1 c3:1 g3:1") + " | a2+e3:4'51" },
  { id: 'glocken', title: 'Glockenlied (vereinfacht)', by: 'Mykola Leontowytsch', level: 10, bpm: 138, key: -2, meter: [3, 4],
    r: `${x(8, "bb4'4 a4:.5'3 bb4:.5'4 g4'2")} | ${x(4, "d5'5 c5:.5'4 d5:.5'5 bb4'3")} | ${x(4, "bb4'4 a4:.5'3 bb4:.5'4 g4'2")} | g4+bb4+d5:3'135`,
    l: `${x(4, 'r:3')} | ${x(3, "g3:3'1 | f3:3'2 | eb3:3'3 | d3:3'4")} | g2+d3:3'51` },
  // ——— Stufe 11
  { id: 'albertiode', title: 'Ode mit Alberti-Bass', by: 'Beethoven, Begleitung Tastatour', level: 11, bpm: 92,
    r: "e4'3 e4 f4 g4'5 | g4 f4 e4 d4 | c4'1 c4 d4 e4 | e4:1.5'3 d4:.5 d4:2 | e4'3 e4 f4 g4 | g4 f4 e4 d4 | c4'1 c4 d4 e4 | d4:1.5'2 c4:.5 c4:2",
    l: [a2('C'), a2('G'), a2('C'), a2('C', 'G'), a2('C'), a2('G'), a2('C'), `${alb.G} c3:2'5`].map((b) => b.replace(/([a-g]\d)(?!:)/g, '$1:.5')).join(' | ') },
  { id: 'sonne', title: 'Aufgehende Sonne', by: 'nach einer alten Folk-Akkordfolge', level: 11, bpm: 108, meter: [6, 8], unit: .5, sym: SO.join(' | ') + ' | Am', r: SO.map((c) => AR[c][0]).join(' | ') + ' | a3+c4+e4+a4:3', l: SO.map((c) => AR[c][1] + ':3').join(' | ') + ' | a2:3' },
  lead({ id: 'abend', title: 'Abend am Fluss', by: 'Tastatour', level: 11, bpm: 80, sym: 'Am | F | C | G | Am | F | G | C', r: "e5:2'5 c5'3 d5'4 | c5:3'3 a4'2 | g4:2'1 c5'3 e5'5 | d5:4'4 | e5:2'5 c5'3 d5'4 | f5:2'5 e5'4 c5'2 | d5'4 c5'3 b4'2 g4'1 | c5:4'4" }),
  // ——— Stufe 12
  { id: 'blaumontag', title: 'Blauer Montag', by: 'Tastatour', level: 12, bpm: 104, sym: 'C7 | C7 | C7 | C7 | F7 | F7 | C7 | C7 | G7 | F7 | C7 | C7',
    r: "r:.5 g4:.5'1 bb4:.5'3 g4:.5'1 c5:2'4 | r:.5 g4:.5'1 bb4:.5'3 g4:.5'1 c5:2'4 | r:.5 g4:.5'1 bb4:.5'3 c5:.5'4 eb5'5 c5'4 | bb4:.5'3 g4:.5'1 bb4:3'3 | r:.5 c5:.5'1 eb5:.5'3 c5:.5'1 f5:2'4 | eb5:.5'3 c5:.5'1 eb5:3'3 | r:.5 g4:.5'1 bb4:.5'3 g4:.5'1 c5:2'4 | bb4:.5'3 g4:.5'1 f4'1 eb4:2'2 | g4:.5'1 bb4:.5'2 d5'4 f5:2'5 | eb5:.5'5 c5:.5'3 a4:3'1 | c5:.5'4 bb4:.5'3 g4:.5'1 f4:.5'2 f#4:.5'3 g4:1.5'4 | c4+g4+c5:4'125",
    l: 'C C C C F F C C G F C'.split(' ').map((c) => blL[c]).join(' | ') + ' | c3+bb3:4', small: { l: x(1, 'C C C C F F C C G F C'.split(' ').map((c) => ({ C: "c3+g3'51 c3+g3 c3+g3 c3+g3", F: "f2+c3'51 f2+c3 f2+c3 f2+c3", G: "g2+d3'51 g2+d3 g2+d3 g2+d3" }[c])).join(' | ')) + " | c3+g3:4'51" } },
  // ——— Stufe 13
  { id: 'entertainer', note: 'In doppelten Notenwerten geschrieben. Im Original steht der Ragtime im Zweivierteltakt mit Sechzehnteln.', title: 'The Entertainer (Thema)', by: 'Scott Joplin', level: 13, bpm: 96, pickup: 1, unit: .5,
    r: "d4'2 d#4'3 | e4'1 c5:1'5 e4'1 c5:1'5 e4'1 c5'5~ | c5:2.5'3 c5'1 d5'2 d#5'3 | e5'4 c5'1 d5'2 e5:1'4 b4'1 d5:1'3 | c5:3'2 d4'2 d#4'3 | e4'1 c5:1'5 e4'1 c5:1'5 e4'1 c5'5~ | c5:3'5 a4'3 g4'2 | f#4'1 a4'2 c5'3 e5:1'5 d5'4 c5'3 a4'1 | d5:3'4 d4'2 d#4'3 | e4'1 c5:1'5 e4'1 c5:1'5 e4'1 c5'5~ | c5:2.5'3 c5'1 d5'2 d#5'3 | e5'4 c5'1 d5'2 e5:1'4 b4'1 d5:1'3 | c5:3'2 c5'1 d5'2 | e5'4 c5'1 d5'2 e5:1'4 c5'1 d5'2 c5'1 | e5'4 c5'1 d5'2 e5:1'4 c5'1 d5'2 c5'1 | e5'4 c5'1 d5'2 e5:1'4 b4'1 d5:1'3 | c5:3'2",
    l: ['r:1', ...['C', 'C', 'CG', 'C', 'C', 'C', 'D', 'G', 'C', 'C', 'CG', 'C', 'C', 'C', 'CG'].map((k) => st[k].split(' ').map((n) => n + ':1').join(' ')), 'c3:1 g3+c4:1 c3:1'].join(' | ') },
  { id: 'jesu', title: 'Jesu, bleibet meine Freude', by: 'Johann Sebastian Bach', level: 13, bpm: 66, key: 1, meter: [3, 4], unit: 1 / 3,
    r: "r g4'1 a4'2 b4'3 d5'5 c5'4 c5'3 e5'5 d5'4 | d5'3 g5'5 f#5'4 g5'5 d5'3 b4'2 g4'1 a4'2 b4'3 | c5'1 d5'2 e5'3 d5'2 c5'1 b4'3 a4'2 b4'3 g4'1 | f#4'2 g4'3 a4'4 d4'1 f#4'2 a4'3 c5'5 b4'4 a4'3 | b4'4 g4'1 a4'2 b4'3 d5'5 c5'4 c5'3 e5'5 d5'4 | d5'3 g5'5 f#5'4 g5'5 d5'3 b4'2 g4'1 a4'2 b4'3 | e4'1 d5'5 c5'4 b4'2 a4'1 g4'3 d4'1 g4'4 f#4'3 | g4:3'4",
    l: "g2+d3:3'51 | b2:3'3 | c3:3'2 | d3:3'1 | g2+d3:3'51 | e3:3'1 | c3:1'2 d3:2'1 | g2+d3:3'51" },
  { id: 'elise2', note: 'In doppelten Notenwerten geschrieben, damit es sich leichter liest. Im Original steht das Stück im Dreiachteltakt.', title: 'Für Elise mit Mittelteil', by: 'Ludwig van Beethoven', level: 13, bpm: 116, meter: [3, 4], unit: .5, pickup: 1,
    r: ["e5'5 d#5'4", E1, E2, E3, E4, E1, E2, E3b, "a4:1'1 r b4'2 c5'3 d5'4", "e5:1.5'5 g4'1 f5'5 e5'4", "d5:1.5'4 f4'1 e5'5 d5'4", "c5:1.5'4 e4'1 d5'5 c5'4", "b4:1'3 r e4'1 e5'5 d#5'4", E1, E2, E3, E4, E1, E2, E3b, "a4:2'1"].join(' | '),
    l: ['r:1', 'r:3', LA, LE, LA, 'r:3', LA, LE, LA, "c3'5 g3'2 c4'1 r:1.5", "g2'5 g3'2 b3'1 r:1.5", "a2'5 e3'2 a3'1 r:1.5", "e2'5 e3'2 e4'1 r:1.5", 'r:3', LA, LE, LA, 'r:3', LA, LE, "a2'5 e3'2 a3:1'1"].join(' | ') },
  // ——— Stufe 14
  { id: 'jakobkanon', title: 'Bruder Jakob als Kanon', by: 'Volkslied (Frankreich)', level: 14, bpm: 88, r: oct(JK, 1) + ' | c5:4 | c5:4', l: 'r:4 | r:4 | ' + oct(JK, -1) },
  { id: 'invention', title: 'Invention Nr. 1 (Anfang)', by: 'Johann Sebastian Bach', level: 14, bpm: 63, unit: .25,
    r: "r c4'1 d4'2 e4'3 f4'4 d4'2 e4'3 c4'1 g4:.5'2 c5:.5'4 b4:.5'3 c5:.5'4 | d5'5 g4'1 a4'2 b4'3 c5'4 a4'2 b4'3 g4'1 d5:.5'2 g5:.5'5 f5:.5'4 g5:.5'5 | e5'3 a5'5 g5'4 f5'3 e5'2 g5'4 f5'3 a5'5 g5'4 f5'3 e5'2 d5'1 c5'2 e5'4 d5'3 f5'5 | e5'4 d5'3 c5'2 b4'1 a4'2 c5'4 b4'3 d5'5 c5'4 b4'3 a4'2 g4'1 f#4'2 a4'4 g4'3 b4'5 | a4:.5'3 d4:.5'1 c5:.75'4 d5'5 b4:2'3",
    l: "r:2 r c3'5 d3'4 e3'3 f3'2 d3'4 e3'3 c3'5 | g3:.5'1 g2:.5'5 r:1 r g3'5 a3'4 b3'3 c4'2 a3'4 b3'3 g3'5 | c4:.5'1 b3:.5'2 c4:.5'1 d4:.5'2 e4:.5'1 g3:.5'5 a3:.5'4 b3:.5'3 | c4:.5'2 e3:.5'5 f#3:.5'4 g3:.5'3 a3:.5'2 b3:.5'1 c4:1'2 | c4'1 d3'5 e3'4 f#3'3 g3'2 e3'4 f#3'3 d3'5 g3:2'2" },
  { id: 'praeludium2', title: 'Präludium in C (vollständig)', by: 'Johann Sebastian Bach', level: 14, bpm: 66, unit: .25, r: preR, l: preL },
  // ——— Stufe 15
  { id: 'seemann', title: 'Drunken Sailor', by: 'Shanty (Irland)', level: 15, bpm: 112, sym: 'Dm | Dm | C | C | Dm | Dm | C | Dm',
    r: "a4'5 a4:.5 a4:.5 a4 a4:.5 a4:.5 | a4'5 d4'1 f4'3 a4'5 | g4'5 g4:.5 g4:.5 g4 g4:.5 g4:.5 | g4'5 c4'1 e4'3 g4'5 | a4'2 a4:.5 a4:.5 a4 a4:.5 a4:.5 | a4'1 b4'2 c5'3 d5'5 | c5'4 a4'2 g4'1 e4'2 | d4:2'1 d4:2'1",
    l: `${x(2, "d3:2'5 a3:2'1")} | ${x(2, "c3:2'5 g3:2'1")} | ${x(2, "d3:2'5 a3:2'1")} | c3:2'5 g3:2'1 | d3+a3:4'51` },
  { id: 'blauestunde', title: 'Blaue Stunde', by: 'Tastatour', level: 15, bpm: 96, sym: 'Dm7 | G7 | Cmaj7 | A7 | Dm7 | G7 | Cmaj7 | Cmaj7',
    r: "r:.5 f4:.5'1 a4:.5'2 c5:.5'3 e5'5 d5'4 | b4:1.5'2 d5:.5'4 g4:2'1 | r:.5 e4:.5'1 g4:.5'2 b4:.5'3 d5'5 c5'3 | c#5:1.5'4 e5:.5'5 a4:2'1 | r:.5 f4:.5'1 a4:.5'2 c5:.5'3 f5'5 e5'4 | d5:.5'3 b4:.5'1 ab4:.5'2 f4:.5'1 d5:2'4 | c5:.5'4 b4:.5'3 g4:.5'2 e4:.5'1 d5:2'5 | c5+e5+g5:4'135",
    l: "d3+f3+c4:4'521 | d3+f3+b3:4'521 | c3+e3+b3:4'521 | a2+g3:4'51 | d3+f3+c4:4'521 | d3+f3+b3:4'521 | c3+e3+b3:4'521 | c3+g3+b3:4'521", small: { l: "f3+c4:4'51 | f3+b3:4'41 | e3+b3:4'51 | g3+c#4:4'41 | f3+c4:4'51 | f3+b3:4'41 | e3+b3:4'51 | e3+b3:4'51" } },
  { id: 'scarborough', title: 'Scarborough Fair', by: 'Volkslied (England)', level: 15, bpm: 108, meter: [3, 4], sym: 'Dm | Dm | C | Dm | F | Dm | C | Dm | Dm | Dm | F | Dm | C | Dm | C | C | Dm', dyn: 'p | - | - | - | mf | - | - | - | - | f | - | - | > | p | - | - | -',
    r: "d4:2'1 d4'1 | a4'5 a4'5 a4'5 | e4:1.5'2 f4:.5'3 e4'2 | d4:3'1 | r a4'1 c5'3 | d5:2'4 c5'3 | a4'1 b4'2 g4'1 | a4:3'2 | r:2 d5'5 | d5:2'5 d5'5 | c5:2'4 a4'2 | a4'4 g4'3 f4'2 | e4'3 c4:2'1 | d4:2'2 a4'5 | g4:2'4 f4'3 | e4'2 d4'1 c4'1 | d4:3'2",
    l: "d3'5 a3:2'1 | d3'5 a3:2'1 | c3'5 g3:2'1 | d3'5 a3:2'1 | f3'5 c4:2'1 | d3'5 a3:2'1 | c3'5 g3:2'1 | d3'5 a3:2'1 | d3'5 a3:2'1 | d3'5 a3:2'1 | f3'5 c4:2'1 | d3'5 a3:2'1 | c3'5 g3:2'1 | d3'5 a3:2'1 | c3'5 g3:2'1 | c3'5 g3:2'1 | d3+a3:3'51" },
  // ——— Stufe 16
  { id: 'sonatefacile', title: 'Sonata facile (Themenanfang)', by: 'Wolfgang Amadeus Mozart', level: 16, bpm: 112,
    r: "c5:2'1 e5'3 g5'5 | b4:1.5'2 c5:.25'3 d5:.25'4 c5'3 r | a5:2'3 g5'2 c6'5 | g5'4 f5:.5'3 e5:.25'2 f5:.25'3 e5'2 r | a4:.5'1 b4:.25'2 c5:.25'3 d5:.25'1 e5:.25'2 f5:.25'3 g5:.25'4 a5:.25'5 g5:.25'4 f5:.25'3 e5:.25'2 d5:.25'1 c5:.25'4 b4:.25'3 a4:.25'2 | g4:.5'1 a4:.25'2 b4:.25'3 c5:.25'1 d5:.25'2 e5:.25'3 f5:.25'4 g5:.25'5 f5:.25'4 e5:.25'3 d5:.25'2 c5:.25'1 b4:.25'4 a4:.25'3 g4:.25'2 | f4:.5'1 g4:.25'2 a4:.25'3 b4:.25'1 c5:.25'2 d5:.25'3 e5:.25'4 f5:.25'5 e5:.25'4 d5:.25'3 c5:.25'2 b4:.25'1 a4:.25'4 g4:.25'3 f4:.25'2 | e4:.5'1 f4:.25'2 g4:.25'3 a4:.25'1 b4:.25'2 c5:.25'3 d5:.25'4 e5:.25'5 d5:.25'4 c5:.25'3 b4:.25'2 a4:.25'1 g4:.25'3 f4:.25'2 e4:.25'1 | c4+e4+c5:4'125",
    l: `${["c4'5 g4'1 e4'3 g4'1 c4'5 g4'1 e4'3 g4'1", "d4'4 g4'1 f4'2 g4'1 c4'5 g4'1 e4'3 g4'1", "c4'5 a4'1 f4'2 a4'1 c4'5 g4'1 e4'3 g4'1", "b3'5 g4'1 d4'3 g4'1 c4'4 g4'1 e4'2 g4'1"].map((b) => b.replace(/(\d)'/g, "$1:.5'")).join(' | ')} | f3+a3+c4:4'531 | e3+g3+c4:4'521 | d3+f3+a3:4'531 | c3+e3+g3:4'531 | c3+g3:4'51` },
  { id: 'gymnopedie', title: 'Gymnopédie Nr. 1 (Anfang)', by: 'Erik Satie', level: 16, bpm: 72, key: 2, meter: [3, 4],
    r: `${x(4, 'r:3')} | r f#5'3 a5'5 | g5'4 f#5'3 c#5'1 | b4'1 c#5'2 d5'3 | a4:3'1 | f#4:3'1~ | f#4:3~ | f#4:3~ | f#4:3 | r f#5'3 a5'5 | g5'4 f#5'3 c#5'1 | b4'1 c#5'2 d5'3 | a4:3'1`,
    l: x(8, "g2'5 b3+d4+f#4:2'521 | d2'5 a3+c#4+f#4:2'521") },
  { id: 'mondschein', title: 'Mondscheinsonate (Einleitung)', by: 'Ludwig van Beethoven', level: 16, bpm: 54, key: 4, unit: 1 / 3,
    r: `${x(2, Array(4).fill("g#3'1 c#4'2 e4'5").join(' '))} | a3'1 c#4'2 e4'5 a3 c#4 e4 a3'1 d4'2 f#4'5 a3 d4 f#4 | g#3'1 b#3'2 f#4'5 g#3'1 c#4'3 e4'5 g#3'1 c#4'2 d#4'4 f#3'1 b#3'3 d#4'5 | e3'1 g#3'2 c#4'5 ${Array(3).fill("g#3'1 c#4'2 e4'5").join(' ')} | g#3+c#4+e4:4'125`,
    l: "c#2+c#3:4'51 | b2:4'4 | a2:2'5 f#2:2'5 | g#2:2'5 g#2:2 | c#2+c#3:4'51 | c#2+c#3:4'51" },
];
