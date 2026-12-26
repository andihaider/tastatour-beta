// Fünfte Sammlung: kleine Übungsstücke zu den Technik-Lektionen. Alle eigens für Tastatour geschrieben.
const three = (a, n) => Array(n).fill(a.split(' ').map((x) => `${x}:1/3`).join(' ')).join(' ');
const two = (a, n) => Array(n).fill(a.split(' ').map((x, i) => `${x}:.5'${i ? 1 : 5}`).join(' ')).join(' ');
export const SONGS5 = [
  // Fünf Finger, aber nicht auf C
  { id: 'nebel', title: 'Nebelwald', by: 'Tastatour', level: 3, bpm: 84, posR: 'd4', note: 'Der Daumen liegt auf dem D.', band: 'Dm | Am | F | C | Dm | C | Dm | Dm',
    r: 'd4 e4 f4:2 | e4 d4 e4:2 | f4 g4 a4 a4 | g4 f4 e4:2 | d4 e4 f4:2 | g4 f4 e4:2 | f4 e4 d4 e4 | d4:4' },
  { id: 'sonnendach', title: 'Auf dem Sonnendach', by: 'Tastatour', level: 3, bpm: 92, posR: 'g4', note: 'Der Daumen liegt auf dem G.', band: 'G | Am | G | D | G | Am | G D | G',
    r: 'g4 b4 d5:2 | c5 b4 a4:2 | b4 d5 c5 b4 | a4:4 | g4 b4 d5:2 | c5 b4 a4:2 | b4 g4 a4 a4 | g4:4' },
  { id: 'keller', title: 'Kellertreppe', by: 'Tastatour', level: 4, bpm: 84, posL: 'd3', note: 'Links liegt der kleine Finger auf dem D.', band: 'Dm | Dm | Dm | Dm A | Dm | Dm | A7 | Dm', dyn: 'mf | - | - | > | p | - | < | f',
    l: 'a3 g3 f3 e3 | d3:2 d3:2 | f3 g3 a3 g3 | f3:2 e3:2 | a3 g3 f3 e3 | d3 e3 f3:2 | e3 f3 g3 e3 | d3:4' },
  { id: 'zwielicht', title: 'Zwielicht', by: 'Tastatour', level: 5, bpm: 76, posR: 'd4', posL: 'd3', note: 'Beide Hände liegen auf D: rechts der Daumen, links der kleine Finger.', dyn: 'p | - | mp | - | mf | - | > | p',
    r: 'd4:2 a4:2 | g4 f4 e4:2 | f4:2 a4:2 | g4:4 | d4:2 a4:2 | g4 f4 e4:2 | f4 g4 f4 e4 | d4:4',
    l: 'd3:4 | e3:4 | f3:4 | g3:2 e3:2 | d3:4 | e3:4 | d3:2 a3:2 | d3:4' },
  // Zweierbindungen: betont, gelöst
  { id: 'seufzer', title: 'Seufzer', by: 'Tastatour', level: 8, bpm: 66, dyn: 'mp | - | - | mf | mp | - | > | p',
    r: "b4'3( a4'2) d5'4( c5'3) | e5'5( d5'4) b4'2( a4'1) | c5'4( b4'3) a4'2( g4'1) | d5'3( c5'2) e5:2'4 | b4'3( a4'2) d5'4( c5'3) | e5'5( d5'4) g4'2( f4'1) | a4'3( g#4'2) c5'5( b4'4) | a4:4'3",
    l: "a2+e3:4'51 | d3+a3:4'51 | g2+d3:4'51 | c3+g3:4'51 | f2+c3:4'51 | d3+a3:4'51 | e2+b2:4'51 | a2+e3:4'51" },
  // Zwei gegen drei
  { id: 'quellwasser', title: 'Quellwasser', by: 'Tastatour', level: 14, bpm: 60, note: 'Rechts Triolen, links Achtel. Zwei gegen drei, die ganze Zeit.', dyn: 'p | - | - | - | mp | - | > | p',
    r: [three('g4 c5 e5', 4), three('a4 c5 e5', 4), three('a4 c5 f5', 4), three('g4 b4 d5', 4), three('g4 c5 e5', 4), three('a4 c5 e5', 4), `${three('a4 c5 f5', 2)} ${three('g4 b4 d5', 2)}`, 'e5:4'].join(' | '),
    l: [two('c3 g3', 4), two('a2 e3', 4), two('f2 c3', 4), two('g2 d3', 4), two('c3 g3', 4), two('a2 e3', 4), `${two('f2 c3', 2)} ${two('g2 d3', 2)}`, "c3+g3:4'51"].join(' | ') },
];
