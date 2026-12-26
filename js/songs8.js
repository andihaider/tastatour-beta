// Achte Sammlung: mehr für den Anfang, dazu Blues und Jazz. Alle eigens für Tastatour geschrieben
import { voicing, write } from './theory.js';
const grip = (sym) => sym.split(' | ').map((c) => voicing(c, 48).map(write).join('+') + ':4').join(' | '); // links ein liegender Griff je Takt
const bossa = (l) => l.split(' ').map((p) => { const [r, f] = p.split('-'); return `${r}:1.5 ${f}:.5 ${f}:1.5 ${r}:.5`; }).join(' | ');
const NIGHT = 'Dm7 | G7 | Cmaj7 | Cmaj7 | Dm7 | G7 | C6 | A7 | Dm7 | G7 | Em7 | A7 | Dm7 | G7 | Cmaj7 | C6';
export const SONGS8 = [
  { id: 'regentropfen', title: 'Regentropfen', by: 'Tastatour', level: 1, bpm: 88, posR: 'c4', band: 'C | C | G | C | C | C | G | C',
    r: 'g4 g4 e4:2 | g4 g4 e4:2 | f4 e4 d4 e4 | c4:4 | g4 g4 e4:2 | g4 g4 e4:2 | f4 d4 e4 d4 | c4:4' },
  { id: 'baer', title: 'Der müde Bär', by: 'Tastatour', level: 1, bpm: 80, posR: 'c4', band: 'C | G | C | G | C | G | C G | C',
    r: 'c4:2 e4:2 | d4:2 f4:2 | e4 f4 g4 e4 | d4:4 | c4:2 e4:2 | d4:2 f4:2 | e4 c4 d4 d4 | c4:4' },
  { id: 'rakete', title: 'Kleine Rakete', by: 'Tastatour', level: 1, bpm: 96, posR: 'c4', band: 'C | C | G7 | C | C | C G7 | C G | C',
    r: 'c4 d4 e4 f4 | g4 g4 g4:2 | f4 f4 f4:2 | e4:4 | c4 d4 e4 f4 | g4 g4 f4 f4 | e4 e4 d4 d4 | c4:4' },
  { id: 'drachen', title: 'Drachen steigen', by: 'Tastatour', level: 2, bpm: 96, posR: 'c4', band: 'C | G7 | C | G | C | G7 | C G | C',
    r: 'e4 g4 g4:2 | d4 f4 f4:2 | e4 d4 c4 e4 | d4:4 | e4 g4 g4:2 | d4 f4 f4:2 | g4 e4 f4 d4 | c4:4' },
  { id: 'mondschiff', title: 'Mondschiff', by: 'Tastatour', level: 2, bpm: 84, posR: 'c4', band: 'C | F | C | G | C | F | C G | C',
    r: 'g4:2 e4:2 | f4:2 c4:2 | e4:2 g4:2 | d4:4 | g4:2 e4:2 | f4:2 c4:2 | e4 g4 f4 d4 | c4:4' },
  { id: 'elefant', title: 'Elefantenmarsch', by: 'Tastatour', level: 4, bpm: 88, posL: 'c3', band: 'C | C | G | G | C | C | G7 | C', dyn: 'f | - | mf | - | f | - | mf | f',
    l: 'c3:2 c3:2 | g3 e3 c3:2 | d3:2 d3:2 | f3 e3 d3:2 | c3:2 c3:2 | e3 f3 g3:2 | g3 f3 e3 d3 | c3:4' },
  { id: 'schritte', title: 'Leise Schritte', by: 'Tastatour', level: 4, bpm: 80, posL: 'c3', band: 'C | G C | C | G | C F | C | G | C', dyn: 'p | - | - | - | mp | - | > | pp',
    l: 'c3 g3 e3 g3 | f3 d3 e3:2 | c3 g3 e3 g3 | f3 e3 d3:2 | e3 e3 f3 f3 | g3 g3 e3:2 | f3 d3 e3 d3 | c3:4' },
  { id: 'treppauf', title: 'Treppauf-Blues', by: 'Tastatour', level: 12, bpm: 108, key: 1, sym: 'G7 | C7 | G7 | G7 | C7 | C7 | G7 | G7 | D7 | C7 | G7 | G7', note: 'Links läuft der Bass wie ein Kontrabass: vier gleiche Schritte im Takt, keiner drängelt.', dyn: 'mf | - | - | - | - | - | - | < | f | - | mf | -',
    r: 'd5:1.5 bb4:.5 g4:2 | c5:3 bb4 | g4:.5 bb4:.5 c5:.5 c#5:.5 d5:2 | f5:2 d5:2 | e5:1.5 c5:.5 g4:2 | bb4:3 g4 | g4:.5 bb4:.5 c5:.5 c#5:.5 d5:2 | b4:4 | a4 c5 d5:2 | g4:.5 bb4:.5 c5:.5 bb4:.5 g4:2 | b4 d5 g4:2 | g4+b4:4',
    l: 'g2 b2 d3 db3 | c3 e3 g3 a3 | g2 b2 d3 e3 | g3 f3 e3 d3 | c3 e3 g3 a3 | bb3 a3 g3 e3 | g2 b2 d3 e3 | g3 f3 e3 eb3 | d3 f#3 a3 f#3 | c3 e3 g3 e3 | g2 b2 d3 b2 | g2 d3 g2:2' },
  { id: 'mitternacht', title: 'Kaffee um Mitternacht', by: 'Tastatour', level: 12, bpm: 76, sym: NIGHT, note: 'Links liegen Septakkorde. Greif sie weich und lass die Melodie darüber singen.', dyn: 'p | - | - | - | mp | - | - | < | mf | - | - | - | mp | - | > | p',
    r: 'r f4 a4 c5 | b4:3 a4 | g4:3 e4 | g4:4 | r f4 a4 c5 | d5:2 b4:2 | c5:3 b4 | c#5:4 | d5:1.5 c5:.5 a4:2 | b4:1.5 a4:.5 f4:2 | g4:1.5 b4:.5 d5:2 | c#5:2 g4:2 | f4 a4 d5 c5 | b4 a4 g4 f4 | e4:3 g4 | c5:4', l: grip(NIGHT) },
  { id: 'hafen', title: 'Nacht am Hafen', by: 'Tastatour', level: 15, bpm: 112, key: 1, sym: 'Am7 | D7 | Gmaj7 | Cmaj7 | F#m7b5 | B7 | Em | Em | Am7 | D7 | Gmaj7 | Cmaj7 | F#m7b5 | B7 | Em | Em', note: 'Eine Bossa nova: Links wiegt sich der Bass, rechts bleibt alles leicht. Übe die linke Hand zuerst allein.', dyn: 'p | - | - | - | mp | - | - | < | mf | - | - | - | - | - | > | p',
    r: "c5:1.5 b4:.5 a4:2 | r c5:.5 b4:.5 a4 f#4 | b4:1.5 a4:.5 g4:2 | r b4:.5 a4:.5 g4 e4 | a4:1.5 g4:.5 e4:2 | r f#4:.5'2 g4:.5'1 a4'2 d#5'4 | g4+b4+e5:3 r | r b4:.5 e5:.5 d5 b4 | c5+e5:1.5 b4+d5:.5 a4+c5:2 | r c5+e5:.5 b4+d5:.5 a4+c5 f#4+a4 | b4+d5:1.5 a4+c5:.5 g4+b4:2 | r b4+d5:.5 a4+c5:.5 g4+b4 e4+g4 | a4+c5:1.5 g4+b4:.5 e4+a4:2 | r f#4+a4:.5 g4+b4:.5 a4+c5 b4+d#5 | b4+e5:3 r | e4+g4+b4:4",
    l: bossa('a2-e3 d3-a2 g2-d3 c3-g2 f#2-c3 b2-f#2 e2-b2 e2-b2 a2-e3 d3-a2 g2-d3 c3-g2 f#2-c3 b2-f#2 e2-b2') + ' | e2+b2:4' },
];
