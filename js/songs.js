// Alle Lieder sind gemeinfrei oder eigens für Tastatour geschrieben.
// Schreibweise: Ton:Dauer'Finger, Dauer in Vierteln (Standard 1 bzw. unit), r = Pause, | = Taktstrich
import { SONGS2 } from './songs2.js';
import { SONGS3 } from './songs3.js';
import { SONGS4 } from './songs4.js';
import { SONGS5 } from './songs5.js';
import { SONGS6 } from './songs6.js';
import { SONGS7 } from './songs7.js';
import { SONGS8 } from './songs8.js';
import { TEXTE } from './texte.js';
import { SONGS9, ETUDES9 } from './songs9.js';
import { SONGS10 } from './songs10.js';
import { compile } from './theory.js';
import { lite, gauge } from './arrange.js';
import { store } from './store.js';
const twice = (s) => `${s} | ${s}`;

// Bach: gebrochene Akkorde, links zwei Töne, rechts drei im Wechsel
const PRE = [
  ['c4 e4', 'g4 c5 e5'], ['c4 d4', 'a4 d5 f5'], ['b3 d4', 'g4 d5 f5'], ['c4 e4', 'g4 c5 e5'],
  ['c4 e4', 'a4 e5 a5'], ['c4 d4', 'f#4 a4 d5'], ['b3 d4', 'g4 d5 g5'], ['b3 c4', 'e4 g4 c5'],
];

export const SONGS = [
  // ——— Etappe 1
  { id: 'freunde', title: 'Drei Freunde', by: 'Tastatour', level: 1, bpm: 80, posR: 'c4',
    r: 'c4 d4 e4:2 | e4 d4 c4:2 | c4 d4 e4 d4 | c4:4' },
  { id: 'treppe', title: 'Treppenhaus', by: 'Tastatour', level: 1, bpm: 84, posR: 'c4',
    r: 'c4 d4 e4 f4 | g4:4 | g4 f4 e4 d4 | c4:4 | c4 e4 g4 e4 | d4 f4 g4:2 | g4 f4 e4 d4 | c4:4' },
  { id: 'mary', title: 'Mary hat ein kleines Lamm', by: 'Kinderlied', level: 1, bpm: 92, posR: 'c4',
    r: 'e4 d4 c4 d4 | e4 e4 e4:2 | d4 d4 d4:2 | e4 g4 g4:2 | e4 d4 c4 d4 | e4 e4 e4 e4 | d4 d4 e4 d4 | c4:4' },
  // ——— Etappe 2
  { id: 'ode1', title: 'Ode an die Freude (Anfang)', by: 'Ludwig van Beethoven', level: 2, bpm: 96, posR: 'c4',
    r: "e4 e4 f4 g4 | g4 f4 e4 d4 | c4 c4 d4 e4 | e4 d4 d4:2 | e4 e4 f4 g4 | g4 f4 e4 d4 | c4 c4 d4 e4 | d4 c4 c4:2" },
  { id: 'haenschen', title: 'Hänschen klein', by: 'Volkslied', level: 2, bpm: 100, posR: 'c4',
    r: 'g4 e4 e4:2 | f4 d4 d4:2 | c4 d4 e4 f4 | g4 g4 g4:2 | g4 e4 e4:2 | f4 d4 d4:2 | c4 e4 g4 g4 | c4:4 | d4 d4 d4 d4 | d4 e4 f4:2 | e4 e4 e4 e4 | e4 f4 g4:2 | g4 e4 e4:2 | f4 d4 d4:2 | c4 e4 g4 g4 | c4:4' },
  { id: 'jingle1', title: 'Jingle Bells (Refrain)', by: 'James Lord Pierpont', level: 2, bpm: 108, posR: 'c4',
    r: "e4 e4 e4:2 | e4 e4 e4:2 | e4 g4 c4 d4 | e4:4 | f4 f4 f4 f4 | f4 e4 e4:2 | e4 d4 d4 e4 | d4:2 g4:2 | e4 e4 e4:2 | e4 e4 e4:2 | e4 g4 c4 d4 | e4:4 | f4 f4 f4 f4 | f4 e4 e4:2 | g4 g4 f4 d4 | c4:4" },
  // ——— Etappe 3
  { id: 'summ', title: 'Summ, summ, summ', by: 'Kinderlied', level: 3, bpm: 84, posR: 'c4',
    r: `g4 f4 e4:2 | d4:.5 e4:.5 f4:.5 d4:.5 c4:2 | ${twice('e4:.5 f4:.5 g4:.5 e4:.5 d4:.5 e4:.5 f4:.5 d4:.5')} | g4 f4 e4:2 | d4:.5 e4:.5 f4:.5 d4:.5 c4:2` },
  { id: 'entchen', title: 'Alle meine Entchen', by: 'Kinderlied', level: 3, bpm: 104,
    r: "c4'1 d4'2 e4'3 f4'4 | g4:2'5 g4:2'5 | a4'5 a4'5 a4'5 a4'5 | g4:4'4 | a4'5 a4'5 a4'5 a4'5 | g4:4'4 | f4'4 f4'4 f4'4 f4'4 | e4:2'3 e4:2'3 | d4'2 d4'2 d4'2 d4'2 | c4:4'1" },
  { id: 'saints1', title: 'When the Saints', by: 'Spiritual', level: 3, bpm: 116, posR: 'c4', pickup: 3,
    r: 'c4 e4 f4 | g4:4 | r c4 e4 f4 | g4:4 | r c4 e4 f4 | g4:2 e4:2 | c4:2 e4:2 | d4:4 | r e4 e4 d4 | c4:3 c4 | e4:2 g4 g4 | g4 f4:3 | r:2 e4 f4 | g4:2 e4:2 | c4:2 d4:2 | c4:4' },
  { id: 'weihnachtsmann', title: 'Morgen kommt der Weihnachtsmann', by: 'Volksweise', level: 3, bpm: 96,
    r: "c4'1 c4'1 g4'4 g4'4 | a4'5 a4'5 g4:2'4 | f4'4 f4'4 e4'3 e4'3 | d4'2 d4'2 c4:2'1 | g4'5 g4'5 f4'4 f4'4 | e4'3 e4'3 d4:2'2 | g4'5 g4'5 f4'4 f4'4 | e4'3 e4'3 d4:2'2 | c4'1 c4'1 g4'4 g4'4 | a4'5 a4'5 g4:2'4 | f4'4 f4'4 e4'3 e4'3 | d4'2 d4'2 c4:2'1" },
  { id: 'schaukel', title: 'Schaukelwalzer', by: 'Tastatour', level: 3, bpm: 104, meter: [3, 4], posR: 'c4',
    r: 'c4 e4 e4 | d4 f4 f4 | e4 g4 f4 | e4:3 | c4 e4 e4 | d4 f4 f4 | g4 f4 d4 | c4:3' },
  // ——— Etappe 4 (linke Hand)
  { id: 'links1', title: 'Links um', by: 'Tastatour', level: 4, bpm: 84, posL: 'c3',
    l: 'c3 d3 e3:2 | e3 f3 g3:2 | g3 f3 e3 d3 | c3:4 | g3 e3 c3 e3 | f3 d3 e3:2 | g3 f3 e3 d3 | c3:4' },
  { id: 'odelinks', title: 'Ode, aber mit links', by: 'Ludwig van Beethoven', level: 4, bpm: 88, posL: 'c3',
    l: 'e3 e3 f3 g3 | g3 f3 e3 d3 | c3 c3 d3 e3 | e3:1.5 d3:.5 d3:2 | e3 e3 f3 g3 | g3 f3 e3 d3 | c3 c3 d3 e3 | d3:1.5 c3:.5 c3:2' },
  // ——— Etappe 5 (beide Hände)
  { id: 'pingpong', title: 'Pingpong', by: 'Tastatour', level: 5, bpm: 88, posR: 'c4', posL: 'c3',
    r: 'r:4 | e4 d4 c4:2 | r:4 | g4 f4 e4:2 | r:4 | e4 f4 g4:2 | r:2 g4 e4 | c4:4',
    l: 'c3 d3 e3:2 | r:4 | e3 f3 g3:2 | r:4 | g3 f3 e3:2 | r:4 | c3 e3 r:2 | c3:4' },
  { id: 'spiegel', title: 'Spiegelbild', by: 'Tastatour', level: 5, bpm: 72, posR: 'c4', posL: 'c3',
    r: 'c4 d4 e4 f4 | g4:4 | g4 f4 e4 d4 | c4:4 | c4 e4 g4:2 | g4 e4 c4:2',
    l: 'g3 f3 e3 d3 | c3:4 | c3 d3 e3 f3 | g3:4 | g3 e3 c3:2 | c3 e3 g3:2' },
  { id: 'ode', title: 'Ode an die Freude', by: 'Ludwig van Beethoven', level: 5, bpm: 96, posR: 'c4', posL: 'c3',
    r: "e4 e4 f4 g4 | g4 f4 e4 d4 | c4 c4 d4 e4 | e4:1.5 d4:.5 d4:2 | e4 e4 f4 g4 | g4 f4 e4 d4 | c4 c4 d4 e4 | d4:1.5 c4:.5 c4:2 | d4 d4 e4 c4 | d4 e4:.5 f4:.5 e4 c4 | d4 e4:.5 f4:.5 e4 d4 | c4 d4 g3:2'1 | e4 e4 f4 g4 | g4 f4 e4 d4 | c4 c4 d4 e4 | d4:1.5 c4:.5 c4:2",
    l: 'c3:4 | g3:4 | c3:4 | g3:4 | c3:4 | g3:4 | c3:4 | g3:2 c3:2 | g3:4 | g3:2 c3:2 | g3:2 c3:2 | e3 d3 r:2 | c3:4 | g3:4 | c3:4 | g3:2 c3:2' },
  { id: 'jakob', title: 'Bruder Jakob', by: 'Volkslied (Frankreich)', level: 5, bpm: 100, posL: 'c3',
    r: "c4'1 d4'2 e4'3 c4'1 | c4'1 d4'2 e4'3 c4'1 | e4'3 f4'4 g4:2'5 | e4'3 f4'4 g4:2'5 | g4:.5'4 a4:.5'5 g4:.5'4 f4:.5'3 e4'2 c4'1 | g4:.5'4 a4:.5'5 g4:.5'4 f4:.5'3 e4'2 c4'1 | c4'3 g3'1 c4:2'3 | c4'3 g3'1 c4:2'3",
    l: 'c3:2 g3:2 | c3:2 g3:2 | c3:2 g3:2 | c3:2 g3:2 | c3:2 g3:2 | c3:2 g3:2 | c3:4 | c3:4' },
  { id: 'jingle', title: 'Jingle Bells mit Bass', by: 'James Lord Pierpont', level: 5, bpm: 108, posR: 'c4', posL: 'c3',
    r: 'e4 e4 e4:2 | e4 e4 e4:2 | e4 g4 c4:1.5 d4:.5 | e4:4 | f4 f4 f4:1.5 f4:.5 | f4 e4 e4 e4:.5 e4:.5 | e4 d4 d4 e4 | d4:2 g4:2 | e4 e4 e4:2 | e4 e4 e4:2 | e4 g4 c4:1.5 d4:.5 | e4:4 | f4 f4 f4:1.5 f4:.5 | f4 e4 e4 e4:.5 e4:.5 | g4 g4 f4 d4 | c4:4',
    l: 'c3:2 g3:2 | c3:2 g3:2 | c3:2 g3:2 | c3:4 | f3:4 | c3:4 | d3:4 | g3:4 | c3:2 g3:2 | c3:2 g3:2 | c3:2 g3:2 | c3:4 | f3:4 | c3:4 | g3:4 | c3:4' },
  // ——— Etappe 6 (Akkorde)
  { id: 'pop', title: 'Vier Pop-Akkorde', by: 'Tastatour', level: 6, bpm: 84,
    r: "e5:2'3 g5:2'5 | d5:2'2 g5:2'5 | c5:2'1 e5:2'3 | c5:2'1 f5:2'4 | e5'3 d5'2 c5'1 d5'2 | d5'3 c5'2 b4'1 d5'3 | a4'1 c5'3 c5'3 d5'4 | c5:4'3",
    l: "c3+e3+g3:4'531 | b2+d3+g3:4'531 | c3+e3+a3:4'531 | c3+f3+a3:4'521 | c3+e3+g3:4'531 | b2+d3+g3:4'531 | c3+f3+a3:4'521 | c3+e3+g3:4'531" },
  { id: 'saints', title: 'When the Saints mit Akkorden', by: 'Spiritual', level: 6, bpm: 112, posR: 'c4', pickup: 3,
    r: 'c4 e4 f4 | g4:4 | r c4 e4 f4 | g4:4 | r c4 e4 f4 | g4:2 e4:2 | c4:2 e4:2 | d4:4 | r e4 e4 d4 | c4:3 c4 | e4:2 g4 g4 | g4 f4:3 | r:2 e4 f4 | g4:2 e4:2 | c4:2 d4:2 | c4:4',
    l: "r:3 | c3+e3+g3:4'531 | r:4 | c3+e3+g3:4'531 | r:4 | c3+e3+g3:4'531 | c3+e3+g3:4'531 | b2+d3+g3:4'531 | r:4 | c3+e3+g3:4'531 | c3+e3+g3:4'531 | c3+f3+a3:4'521 | r:4 | c3+e3+g3:4'531 | c3+e3+g3:2'531 b2+d3+g3:2'531 | c3+e3+g3:4'531" },
  { id: 'grace', title: 'Amazing Grace', by: 'Traditional', level: 6, bpm: 84, meter: [3, 4], pickup: 1,
    r: "g4'1 | c5:2'2 e5:.5'4 c5:.5'2 | e5:2'5 d5'4 | c5:2'3 a4'2 | g4:2'1 g4'1 | c5:2'2 e5:.5'4 c5:.5'2 | e5:2'3 d5'2 | g5:3'5 | r:2 e5'3 | g5:2'5 e5:.5'4 c5:.5'2 | e5:2'5 d5'4 | c5:2'3 a4'2 | g4:2'1 g4'1 | c5:2'2 e5:.5'4 c5:.5'2 | e5:2'4 d5'3 | c5:3'2",
    l: "r | c3+e3+g3:3'531 | c3+e3+g3:3'531 | c3+f3+a3:3'521 | c3+e3+g3:3'531 | c3+e3+g3:3'531 | c3+e3+g3:3'531 | b2+d3+g3:3'531 | b2+d3+g3:3'531 | c3+e3+g3:3'531 | c3+e3+g3:3'531 | c3+f3+a3:3'521 | c3+e3+g3:3'531 | c3+e3+g3:3'531 | c3+e3+g3:2'531 b2+d3+g3:1'521 | c3+e3+g3:3'531" },
  // ——— Etappe 7 (schwarze Tasten, Tonleiter)
  { id: 'tonleiter', title: 'C-Dur-Tonleiter', by: 'Technik', level: 7, bpm: 80,
    r: "c4'1 d4'2 e4'3 f4'1 | g4'2 a4'3 b4'4 c5'5 | c5'5 b4'4 a4'3 g4'2 | f4'1 e4'3 d4'2 c4'1",
    l: "c3'5 d3'4 e3'3 f3'2 | g3'1 a3'3 b3'2 c4'1 | c4'1 b3'2 a3'3 g3'1 | f3'2 e3'3 d3'4 c3'5" },
  { id: 'geburtstag', title: 'Happy Birthday', by: 'Mildred & Patty Hill', level: 7, bpm: 96, meter: [3, 4], pickup: 1,
    r: "g4:.5'1 g4:.5'1 | a4'2 g4'1 c5'4 | b4:2'3 g4:.5'1 g4:.5'1 | a4'2 g4'1 d5'5 | c5:2'4 g4:.5'1 g4:.5'1 | g5'5 e5'3 c5'1 | b4'2 a4'1 f5:.5'5 f5:.5'5 | e5'4 c5'2 d5'3 | c5:2'2",
    l: "r | c3:3'5 | g3:3'1 | g3:3'1 | c3:3'5 | c3:3'5 | f3:3'2 | g3:3'1 | c3:2'5" },
  { id: 'stille', title: 'Stille Nacht', by: 'Franz Xaver Gruber', level: 7, bpm: 88, meter: [3, 4],
    r: "g4:1.5'2 a4:.5'3 g4'2 | e4:3'1 | g4:1.5'2 a4:.5'3 g4'2 | e4:3'1 | d5:2'5 d5'5 | b4:3'3 | c5:2'4 c5'4 | g4:3'1 | a4:2'2 a4'2 | c5:1.5'4 b4:.5'3 a4'2 | g4:1.5'2 a4:.5'3 g4'2 | e4:3'1 | a4:2'2 a4'2 | c5:1.5'4 b4:.5'3 a4'2 | g4:1.5'2 a4:.5'3 g4'2 | e4:3'1 | d5:2'3 d5'3 | f5:1.5'5 d5:.5'3 b4'1 | c5:3'2 | e5:3'4 | c5:1.5'5 g4:.5'3 e4'1 | g4:1.5'5 f4:.5'4 d4'2 | c4:3'1",
    l: "c3+g3:3'51 | c3+g3:3'51 | c3+g3:3'51 | c3+g3:3'51 | g2+d3:3'51 | g2+d3:3'51 | c3+g3:3'51 | c3+g3:3'51 | f3:3'2 | f3:3'2 | c3+g3:3'51 | c3+g3:3'51 | f3:3'2 | f3:3'2 | c3+g3:3'51 | c3+g3:3'51 | g2+d3:3'51 | g2+d3:3'51 | c3+g3:3'51 | c3+g3:3'51 | c3+g3:3'51 | g2:3'5 | c3:3'5" },
  { id: 'menuett', title: 'Menuett in G', by: 'Christian Petzold, links vereinfacht', level: 8, bpm: 108, meter: [3, 4], key: 1,
    r: "d5'5 g4:.5'1 a4:.5'2 b4:.5'3 c5:.5'4 | d5'5 g4'1 g4'1 | e5'3 c5:.5'1 d5:.5'2 e5:.5'3 f#5:.5'4 | g5'5 g4'1 g4'1 | c5'4 d5:.5'5 c5:.5'4 b4:.5'3 a4:.5'2 | b4'3 c5:.5'4 b4:.5'3 a4:.5'2 g4:.5'1 | f#4'2 g4:.5'1 a4:.5'2 b4:.5'3 g4:.5'1 | a4:3'2 | d5'5 g4:.5'1 a4:.5'2 b4:.5'3 c5:.5'4 | d5'5 g4'1 g4'1 | e5'3 c5:.5'1 d5:.5'2 e5:.5'3 f#5:.5'4 | g5'5 g4'1 g4'1 | c5'4 d5:.5'5 c5:.5'4 b4:.5'3 a4:.5'2 | b4'3 c5:.5'4 b4:.5'3 a4:.5'2 g4:.5'1 | a4'2 b4:.5'3 a4:.5'2 g4:.5'1 f#4:.5'2 | g4:3'1",
    l: "g3:2'2 a3'1 | b3:3'2 | c4:3'1 | b3:3'2 | a3:3'3 | g3:3'4 | d4'1 b3'2 g3'4 | d4:2'1 d3'5 | b3:3'2 | g3:3'4 | c4:3'1 | b3:3'2 | a3:3'3 | g3:3'4 | c4'2 d4'1 d3'5 | g3:3'2" },
  { id: 'elise1', note: 'In doppelten Notenwerten geschrieben, damit es sich leichter liest. Im Original steht das Stück im Dreiachteltakt.', title: 'Für Elise (Thema, rechts)', by: 'Ludwig van Beethoven', level: 7, bpm: 116, meter: [3, 4], unit: .5, pickup: 1,
    r: "e5'5 d#5'4 | e5'5 d#5'4 e5'5 b4'2 d5'4 c5'3 | a4:1'1 r c4'1 e4'2 a4'4 | b4:1'5 r e4'1 g#4'2 b4'4 | c5:1'5 r e4'1 e5'5 d#5'4 | e5'5 d#5'4 e5'5 b4'2 d5'4 c5'3 | a4:1'1 r c4'1 e4'2 a4'4 | b4:1'5 r e4'1 c5'3 b4'2 | a4:2'1" },
  // ——— Etappe 8 (große Stücke)
  { id: 'elise', note: 'In doppelten Notenwerten geschrieben, damit es sich leichter liest. Im Original steht das Stück im Dreiachteltakt.', title: 'Für Elise (Thema)', by: 'Ludwig van Beethoven', level: 8, bpm: 116, meter: [3, 4], unit: .5, pickup: 1,
    r: "e5'5 d#5'4 | e5'5 d#5'4 e5'5 b4'2 d5'4 c5'3 | a4:1'1 r c4'1 e4'2 a4'4 | b4:1'5 r e4'1 g#4'2 b4'4 | c5:1'5 r e4'1 e5'5 d#5'4 | e5'5 d#5'4 e5'5 b4'2 d5'4 c5'3 | a4:1'1 r c4'1 e4'2 a4'4 | b4:1'5 r e4'1 c5'3 b4'2 | a4:2'1",
    l: "r:1 | r:3 | a2'5 e3'2 a3'1 r:1.5 | e2'5 e3'2 g#3'1 r:1.5 | a2'5 e3'2 a3'1 r:1.5 | r:3 | a2'5 e3'2 a3'1 r:1.5 | e2'5 e3'2 g#3'1 r:1.5 | a2'5 e3'2 a3:1'1" },
  { id: 'kanon', title: 'Kanon (Pachelbel)', by: 'Johann Pachelbel', level: 8, bpm: 80,
    r: "e5:2'5 d5:2'4 | c5:2'3 b4:2'2 | a4:2'1 g4:2'2 | a4:2'1 b4:2'2 | g5:2'5 f5:2'4 | e5:2'3 d5:2'2 | c5:2'1 b4:2'2 | c5:2'1 d5:2'2 | e5'3 g5'5 d5'2 b4'1 | c5'2 e5'4 b4'2 g4'1 | a4'3 c5'5 g4'2 e4'1 | a4'2 c5'4 b4'3 d5'5 | c5:4'4",
    l: `${[1, 2, 3].map(() => "c3:2'1 g2:2'4 | a2:2'3 e2:2'5 | f2:2'4 c3:2'1 | f2:2'4 g2:2'3").join(' | ')} | c3:4'1` },
  { id: 'praeludium', note: 'In doppelten Notenwerten geschrieben: Aus Bachs Sechzehnteln sind Achtel geworden, aus einem Takt zwei.', title: 'Präludium in C (Anfang)', by: 'Johann Sebastian Bach', level: 8, bpm: 100, unit: .5,
    r: PRE.map(([, r]) => twice(`r:1 ${r} ${r}`)).join(' | ') + ' | c5:4',
    l: PRE.map(([l]) => twice(`${l} r:3`)).join(' | ') + ' | c3:4' },
  { id: 'greensleeves', title: 'Greensleeves', by: 'Traditional (England)', level: 8, bpm: 112, meter: [3, 4], pickup: 1,
    r: "a4'1 | c5:2'3 d5'4 | e5:1.5'4 f5:.5'5 e5'4 | d5:2'3 b4'2 | g4:1.5'1 a4:.5'2 b4'3 | c5:2'4 a4'2 | a4:1.5'3 g#4:.5'2 a4'3 | b4:2'4 g#4'2 | e4:2'1 a4'1 | c5:2'3 d5'4 | e5:1.5'4 f5:.5'5 e5'4 | d5:2'3 b4'2 | g4:1.5'1 a4:.5'2 b4'3 | c5:1.5'3 b4:.5'2 a4'1 | g#4:1.5'3 f#4:.5'2 g#4'3 | a4:3'4 | a4:3'4",
    l: "r | a2'5 e3:2'1 | a2'5 e3:2'1 | g2'5 d3:2'1 | g2'5 d3:2'1 | a2'5 e3:2'1 | a2'5 e3:2'1 | e2'5 b2:2'1 | e2'5 b2:2'1 | a2'5 e3:2'1 | a2'5 e3:2'1 | g2'5 d3:2'1 | g2'5 d3:2'1 | a2'5 e3:2'1 | e2'5 b2:2'1 | a2'5 e3:2'1 | a2:3'5" },
  { id: 'boogie', title: 'Boogie-Keller', by: 'Tastatour', level: 8, bpm: 120,
    r: "r g4'1 a4'2 c5'4 | a4'2 g4:3'1 | r g4'1 a4'2 c5'4 | d5'5 c5:3'4 | r a4'1 c5'3 d5'4 | c5'3 a4:3'1 | r g4'1 a4'2 c5'4 | a4'2 g4:3'1 | d5'5 c5'4 b4'3 g4'1 | c5'5 a4'3 g4'2 f4'1 | e4'1 g4'2 a4'3 c5'5 | c5:4'5",
    l: `${Array(4).fill("c3'5 e3'3 g3'2 a3'1").join(' | ')} | ${twice("f2'5 a2'3 c3'2 d3'1")} | ${twice("c3'5 e3'3 g3'2 a3'1")} | g2'5 b2'3 d3'2 e3'1 | f2'5 a2'3 c3'2 d3'1 | c3'5 e3'3 g3'2 a3'1 | c3:4'5` },
  // ——— Ergänzungen: füllen Lücken zwischen den Stufen
  { id: 'odepunkt', title: 'Ode an die Freude, mit Punkt', by: 'Ludwig van Beethoven', level: 3, bpm: 96, posR: 'c4',
    r: 'e4 e4 f4 g4 | g4 f4 e4 d4 | c4 c4 d4 e4 | e4:1.5 d4:.5 d4:2 | e4 e4 f4 g4 | g4 f4 e4 d4 | c4 c4 d4 e4 | d4:1.5 c4:.5 c4:2' },
  { id: 'huepfburg', title: 'Hüpfburg', by: 'Tastatour', level: 3, bpm: 100, posR: 'c4',
    r: "c4! e4! g4! e4! | f4( e4 d4:2) | d4! f4! g4! f4! | e4( d4 c4:2) | c4! e4! g4! e4! | f4( e4 d4 e4) | g4! g4! f4! d4! | c4! g4! c4:2" },
  { id: 'echotal', title: 'Echo im Tal', by: 'Tastatour', level: 4, bpm: 84, posL: 'c3', dyn: 'f | p | f | p | mf | > | p | pp',
    l: 'g3( e3 c3:2) | g3( e3 c3:2) | f3( d3 g3:2) | f3( d3 g3:2) | e3( f3 g3 e3) | f3( e3 d3:2) | e3( d3 c3 d3) | c3:4' },
  { id: 'atempause', title: 'Atempause', by: 'Tastatour', level: 5, bpm: 84, posR: 'c4', posL: 'c3', dyn: 'mf | - | p | - | mf | - | f | p',
    r: 'r:.5 c4:.5( e4:.5 g4:.5) g4:2~ | g4( f4 e4:2) | r:.5 d4:.5( f4:.5 g4:.5) g4:2~ | g4( e4 d4:2) | r:.5 e4:.5! e4:.5! e4:.5! f4 g4 | r:.5 d4:.5! d4:.5! d4:.5! e4 f4 | g4 e4:.5 r:.5 d4 g4 | c4:4',
    l: 'c3:4 | c3:2 e3:2 | g3:4 | g3:2 g3:2 | c3:2 d3:2 | g3:2 c3:2 | e3:2 g3:2 | c3:4' },
  { id: 'susanna', title: 'Oh! Susanna', by: 'Stephen Foster', level: 6, bpm: 108, pickup: 1, dyn: 'mf | - | - | - | - | - | - | - | - | f | - | - | - | mf | - | - | -',
    r: "c4:.5'1 d4:.5'2 | e4'3 g4'5 g4:1.5'5 a4:.5'5 | g4'4 e4'2 c4:1.5'1 d4:.5'2 | e4'3 e4'3 d4'2 c4'1 | d4:3'2 c4:.5'1 d4:.5'2 | e4'3 g4'5 g4:1.5'5 a4:.5'5 | g4'4 e4'2 c4:1.5'1 d4:.5'2 | e4'3 e4'3 d4'2 d4'2 | c4:4'1 | f4:2'3 f4:2'3 | a4'5 a4:2'5 a4'5 | g4'4 g4'4 e4'2 c4'1 | d4:3'2 c4:.5'1 d4:.5'2 | e4'3 g4'5 g4:1.5'5 a4:.5'5 | g4'4 e4'2 c4:1.5'1 d4:.5'2 | e4'3 e4'3 d4'2 d4'2 | c4:3'1",
    l: "r | c3+e3+g3:4'531 | c3+e3+g3:4'531 | c3+e3+g3:4'531 | b2+d3+g3:4'531 | c3+e3+g3:4'531 | c3+e3+g3:4'531 | c3+e3+g3:2'531 b2+d3+g3:2'531 | c3+e3+g3:4'531 | c3+f3+a3:4'521 | c3+f3+a3:4'521 | c3+e3+g3:4'531 | b2+d3+g3:4'531 | c3+e3+g3:4'531 | c3+e3+g3:4'531 | c3+e3+g3:2'531 b2+d3+g3:2'531 | c3+e3+g3:3'531", sym: '- | C | C | C | G | C | C | C G | C | F | F | C | G | C | C | C G | C' },
  { id: 'tannenbaum', title: 'O Tannenbaum', by: 'Volkslied', level: 7, bpm: 88, meter: [3, 4], key: -1, pickup: 1, dyn: 'mf | - | - | - | - | - | - | - | - | p | - | < | - | mf | - | - | -',
    r: "c4'1 | f4:.75'2 f4:.25'2 f4'2 g4'3 | a4:.75'4 a4:.25'4 a4:1.5'4 a4:.5'4 | g4:.5'3 a4:.5'4 bb4'5 e4'1 | g4'3 f4'2 c4'1 | f4:.75'2 f4:.25'2 f4'2 g4'3 | a4:.75'4 a4:.25'4 a4:1.5'4 a4:.5'4 | g4:.5'3 a4:.5'4 bb4'5 e4'1 | g4'3 f4'2 r:.5 c5:.5'4 | c5:.5'4 a4:.5'2 d5:1.5'5 c5:.5'4 | c5:.5'4 bb4:.5'3 bb4:1.5'3 bb4:.5'3 | bb4:.5'3 g4:.5'1 c5:1.5'5 bb4:.5'4 | bb4:.5'4 a4:.5'3 a4'3 c4'1 | f4:.75'2 f4:.25'2 f4'2 g4'3 | a4:.75'4 a4:.25'4 a4:1.5'4 a4:.5'4 | g4:.5'3 a4:.5'4 bb4'5 e4'1 | g4'3 f4'2",
    l: "r | f3:3'1 | f3:3'1 | c3:3'4 | c3'4 f3:2'1 | f3:3'1 | f3:3'1 | c3:3'4 | c3'4 f3:2'1 | f3:3'1 | g3:3'1 | c3:3'5 | f3:3'2 | f3:3'1 | f3:3'1 | c3:3'4 | c3'4 f3'1", sym: '- | F | F | C7 | C7 F F | F | F | C7 | C7 F F | F | Gm | C7 | F | F | F | C7 | C7 F' },
  { id: 'wewish', title: 'We Wish You a Merry Christmas', by: 'Volkslied (England)', level: 7, bpm: 126, meter: [3, 4], key: 1, pickup: 1, dyn: 'f | - | - | - | - | - | - | - | - | p | - | - | - | < | - | f | -',
    r: "d4'1 | g4'3 g4:.5'3 a4:.5'4 g4:.5'3 f#4:.5'2 | e4'1 e4'1 e4'1 | a4'4 a4:.5'4 b4:.5'5 a4:.5'4 g4:.5'3 | f#4'2 d4'1 d4'1 | b4'4 b4:.5'4 c5:.5'5 b4:.5'4 a4:.5'3 | g4'2 e4'1 d4:.5'1 d4:.5'1 | e4'2 a4'5 f#4'3 | g4:2'4 d4'1 | g4'4 g4'4 g4'4 | f#4:2'3 f#4'3 | g4'4 f#4'3 e4'2 | d4:2'1 a4'4 | b4'5 a4'4 g4'3 | d5'5 d4'1 d4:.5'1 d4:.5'1 | e4'2 a4'5 f#4'3 | g4:2'4",
    l: "r | g3:3'1 | c3:3'5 | a3:3'1 | d3:3'5 | b3:3'1 | e3:3'5 | c3'5 d3:2'4 | g3:3'1 | g3:3'1 | d3:3'5 | e3:3'4 | d3:3'5 | g3:3'1 | g3:3'1 | c3'5 d3:2'4 | g3:2'1", sym: '- | G | C | A | D | B7 | Em | C D D | G | G | D | Em | D | G | G | C D D | G' },
  { id: 'gegen', title: 'Auseinander und zusammen', by: 'Technik', level: 7, bpm: 72,
    r: "c5'1 d5'2 e5'3 f5'1 | g5'2 a5'3 b5'4 c6'5 | c6'5 b5'4 a5'3 g5'2 | f5'1 e5'3 d5'2 c5'1", l: "c4'1 b3'2 a3'3 g3'1 | f3'2 e3'3 d3'4 c3'5 | c3'5 d3'4 e3'3 f3'2 | g3'1 a3'3 b3'2 c4'1" },
  { id: 'menuett2', title: 'Menuett in G, zweiter Teil', by: 'Christian Petzold, links vereinfacht', level: 8, bpm: 108, meter: [3, 4], key: 1, dyn: 'mf | - | - | - | - | - | < | f | p | - | - | - | < | - | mf | -',
    r: "b5'5 g5:.5'3 a5:.5'4 b5:.5'5 g5:.5'3 | a5'4 d5:.5'1 e5:.5'2 f#5:.5'3 d5:.5'1 | g5'4 e5:.5'2 f#5:.5'3 g5:.5'4 d5:.5'1 | c#5'3 b4:.5'2 c#5:.5'3 a4'1 | a4:.5'1 b4:.5'2 c#5:.5'3 d5:.5'1 e5:.5'2 f#5:.5'3 | g5'4 f#5'3 e5'2 | f#5'3 a4'1 c#5'2 | d5:3'3 | d5'5 g4:.5'2 f#4:.5'1 g4'2 | e5'5 g4:.5'2 f#4:.5'1 g4'2 | d5'5 c5'4 b4'3 | a4:.5'2 g4:.5'1 f#4:.5'2 g4:.5'1 a4'2 | d4:.5'1 e4:.5'2 f#4:.5'3 g4:.5'1 a4:.5'2 b4:.5'3 | c5'4 b4'3 a4'2 | b4:.5'3 d5:.5'5 g4'2 f#4'1 | g4:3'2",
    l: "g3:3'1 | f#3:3'2 | e3'3 g3'1 e3'3 | a3:2'1 a2'5 | a3:3'1 | b3'3 d4'1 c#4'2 | d4'1 f#3'4 a3'2 | d4'1 d3'5 c4'1 | b3:3'2 | c4:3'1 | b3'1 a3'2 g3'3 | d4:3'1 | d3:2'5 f#3'3 | e3'4 g3'2 f#3'3 | g3'2 b2'5 d3'3 | g3'1 d3'2 g2'5" },
  { id: 'schwanensee', title: 'Schwanensee (Thema, vereinfacht)', by: 'Pjotr Iljitsch Tschaikowski', level: 10, bpm: 84, dyn: 'p | - | - | - | mf | - | < | f',
    r: "e5:2'5( a4:.5'1 b4:.5'2 c5:.5'3 d5:.5'4 | e5:1.5'5 c5:.5'3 e5:1.5'5 c5:.5'3) | e5:1.5'5( a4:.5'1 c5:.5'3 a4:.5'2 f4:.5'1 c5:.5'5 | a4:4'3) | e5:2'5( a4:.5'1 b4:.5'2 c5:.5'3 d5:.5'4 | e5:1.5'5 c5:.5'3 e5:1.5'5 c5:.5'3) | e5:1.5'5( a4:.5'1 c5:.5'3 a4:.5'2 f4:.5'1 c5:.5'5 | a4:4'3)",
    l: "a2:.5'5 e3:.5'2 a3:.5'1 e3:.5'2 a2:.5'5 e3:.5'2 a3:.5'1 e3:.5'2 | a2:.5'5 e3:.5'2 a3:.5'1 e3:.5'2 a2:.5'5 e3:.5'2 a3:.5'1 e3:.5'2 | f2:.5'5 c3:.5'2 f3:.5'1 c3:.5'2 f2:.5'5 c3:.5'2 f3:.5'1 c3:.5'2 | a2:.5'5 e3:.5'2 a3:.5'1 e3:.5'2 a2:2'5 | a2:.5'5 e3:.5'2 a3:.5'1 e3:.5'2 a2:.5'5 e3:.5'2 a3:.5'1 e3:.5'2 | a2:.5'5 e3:.5'2 a3:.5'1 e3:.5'2 a2:.5'5 e3:.5'2 a3:.5'1 e3:.5'2 | f2:.5'5 c3:.5'2 f3:.5'1 c3:.5'2 f2:.5'5 c3:.5'2 f3:.5'1 c3:.5'2 | a2+e3:4'51", sym: 'Am | Am | F | Am | Am | Am | F | Am' },
];

// Fingerübungen: Hier zählt das Tempo, das sauber klappt
export const ETUDES = [
  { id: 'e-lauf', title: 'Fünf-Finger-Lauf', by: 'rechte Hand', level: 1, bpm: 60, posR: 'c4', r: twice('c4 d4 e4 f4 | g4 f4 e4 d4') + ' | c4:4' },
  { id: 'e-links', title: 'Fünf-Finger-Lauf links', by: 'linke Hand', level: 4, bpm: 60, posL: 'c3', l: twice('c3 d3 e3 f3 | g3 f3 e3 d3') + ' | c3:4' },
  { id: 'e-terzen', title: 'Terzensprünge', by: 'rechte Hand', level: 2, bpm: 60, posR: 'c4', r: 'c4 e4 d4 f4 | e4 g4 f4 d4 | e4 c4 d4 e4 | c4:4' },
  { id: 'e-zusammen', title: 'Beide zusammen', by: 'beide Hände', level: 5, bpm: 54, posR: 'c4', posL: 'c3', r: 'c4 d4 e4 f4 | g4 f4 e4 d4 | c4 e4 g4 e4 | c4:4', l: 'c3 d3 e3 f3 | g3 f3 e3 d3 | c3 e3 g3 e3 | c3:4' },
  { id: 'e-skala', title: 'C-Dur-Tonleiter', by: 'rechte Hand', level: 7, bpm: 60, r: "c4'1 d4'2 e4'3 f4'1 | g4'2 a4'3 b4'4 c5'5 | c5'5 b4'4 a4'3 g4'2 | f4'1 e4'3 d4'2 c4'1" },
];

SONGS.push(...SONGS2, ...SONGS3, ...SONGS4, ...SONGS5, ...SONGS6, ...SONGS7, ...SONGS8, ...SONGS9, ...SONGS10);
ETUDES.push(...ETUDES9); ETUDES.sort((a, b) => a.level - b.level);
SONGS.sort((a, b) => a.level - b.level);
// Akkordsymbole aus der linken Hand ableiten, damit diese Lieder auch als Leadsheet gehen
const SHAPE = { 'c3+e3+g3': 'C', 'b2+d3+g3': 'G', 'c3+e3+a3': 'Am', 'c3+f3+a3': 'F' };
for (const id of ['pop', 'grace']) { const s = SONGS.find((x) => x.id === id); s.sym = s.l.split('|').map((b) => { const c = b.trim().split(/\s+/).map((x) => SHAPE[x.split(/[:']/)[0]] || '-'); return c.length > 1 ? `${c[0]} ${c[0]} ${c[1]}` : c[0]; }).join(' | '); }
// Begleitband: einfache Akkorde unter einstimmigen Liedern
const BAND = {freunde: 'C | C | C G | C', treppe: 'C | C | C G | C | C | G | C G | C', mary: 'C | C | G | C | C | C | G | C', ode1: 'C | G | C | C G | C | G | C | G C', haenschen: 'C | G | C | C | C | G | C G | C | G | G | C | C | C | G | C G | C', jingle1: 'C | C | C | C | F | C | G | G | C | C | C | C | F | C | G | C', summ: 'C | G C | C G | C G | C | G C', entchen: 'C | C | F | C | F | C | G | C | G | C', saints1: '- | C | C | C | C | C | C | G | C | C | C | F | F | C | C G | C', weihnachtsmann: 'C | F C | F C | G C | C F | C G | C F | C G | C | F C | F C | G C', schaukel: 'C | G | C | C | C | G | G | C', odepunkt: 'C | G | C | C G | C | G | C | G C', huepfburg: 'C | G | G | C | C | G | G | C', elise1: '- | - | Am | E | Am | - | Am | E | Am'};
for (const [id, b] of Object.entries(BAND)) SONGS.find((x) => x.id === id).band = b;
export const own = () => (store.d.own || []).filter((o) => o?.bars?.length && o.notes?.length).map(ownSong);
/** Leichte Fassung eines eigenen Stücks: gleiche Kennung mit „~“ am Ende, eigene Sterne */
const light = (id) => { const o = (store.d.own || []).find((x) => x.id + '~' === id); return o && ownSong(cacheLite.get(id) || cacheLite.set(id, lite(o)).get(id)); };
const cacheLite = new Map();
/** Geschätzte Stufe eines eigenen Stücks, 17 heißt: schwerer als der Lernpfad */
export const hardness = (s) => (s.hard ??= gauge(compile(s)));
export const hardText = (s) => (hardness(s) > 16 ? 'Schwerer als Stufe 16' : `Etwa Stufe ${hardness(s)}`);
const cacheOwn = new Map();
/** Nach einer Änderung an eigenen Noten die gemerkte Fassung vergessen */
export const forget = (id) => { cacheOwn.delete(id); cacheOwn.delete(id + '~'); cacheLite.delete(id + '~'); };
function ownSong(o) { if (!cacheOwn.has(o.id)) cacheOwn.set(o.id, { ...o, r: o.hands.includes('r') ? '-' : undefined, l: o.hands.includes('l') ? '-' : undefined, own: true, data: () => inflate(o) }); return cacheOwn.get(o.id); }
function inflate(o) {
  const notes = o.notes.map(([t, dur, m, letter, acc, oct, hand, finger, bar, tie]) => ({ t, dur, midi: m, p: { midi: m, letter, acc, oct }, hand, finger, bar, tie: !!tie })), bars = o.bars.map(([start, len]) => ({ start, len }));
  return { song: o, barBeats: (o.meter[0] * 4) / o.meter[1], meter: o.meter, notes, rests: o.rests.map(([t, dur, hand, bar]) => ({ t, dur, hand, bar })), bars: bars.length, end: bars[bars.length - 1].start + bars[bars.length - 1].len, voices: [{ bars, notes, rests: [] }], ...(o.chords ? { chords: o.chords.map(([t, n]) => ({ t, n })) } : {}) };
}
export const songById = (id) => SONGS.find((s) => s.id === id) || ETUDES.find((s) => s.id === id) || own().find((s) => s.id === id) || light(id);

// ——— Suchen und Filtern
const XMAS = new Set('jingle1 weihnachtsmann jingle kinderlein stille tannenbaum wewish deckhalls joy godrest glocken alle schneefl munter leise kling froehliche'.split(' '));
export const isXmas = (s) => XMAS.has(s.id);
// Klingt nach Kino: Muster, Weite, Steigerung
const FILM = new Set(['Nebelwald', 'Funkspruch', 'Leuchtturm', 'Zeitlupe', 'Andocken', 'Zwielicht', 'Umlaufbahn', 'Dies irae', 'Countdown', 'Regen am Fenster', 'Sternenfeld', 'Kathedrale', 'Brandung', 'Heldenreise', 'Lichtjahre', 'Polarlicht', 'Am Horizont']);
export const TAGS = [['stufe', 'Meine Stufe'], ['text', 'Zum Mitsingen'], ['film', 'Wie im Film'], ['xmas', 'Weihnachten'], ['klassik', 'Klassik'], ['volk', 'Volks- und Kinderlieder'], ['neu', 'Von Tastatour'], ['sterne', 'Schon gespielt'], ['leer', 'Noch neu']];
const FOLK = { test: (by) => /lied|weise|spiritual|traditional|shanty|foster|pierpont|folk|hill|poulton|schulz|gruber|mason|silcher|ebel|enslin/i.test(by) };
/** Gehört ein Lied zu dieser Schublade? Stufe und Sterne prüft der Bildschirm selbst */
export const inTag = (s, t) => (t === 'text' ? !!TEXTE[s.id] : t === 'film' ? FILM.has(s.title) : t === 'xmas' ? isXmas(s) : t === 'neu' ? /^tastatour|^technik/i.test(s.by) : t === 'volk' ? !/^tastatour|^technik/i.test(s.by) && FOLK.test(s.by) : t === 'klassik' ? !/^tastatour|^technik/i.test(s.by) && !FOLK.test(s.by) : true);
const flat = (s) => s.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
/** Suche in Titel und Komponist, Umlaute und Satzzeichen egal */
export const findSongs = (q, l = SONGS) => { const w = flat(q).split(' ').filter(Boolean); return l.filter((s) => { const t = flat(`${s.title} ${s.by}${FILM.has(s.title) ? ' filmmusik kino' : ''}`); return w.every((x) => t.includes(x)); }); };
