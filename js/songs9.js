// Neunte Sammlung: Filmstil für die mittleren Stufen, damit der Weg dorthin nicht erst bei Stufe 9 beginnt
const quer = (l) => l.map((x) => { const [a, q, o] = x.split(' '); return `${a}'5 ${q}'2 ${o}'1 ${q}'2`; }).join(' | '); // Grundton, Quinte, Oktave, Quinte
const eil = (x) => { const [a, q, o] = x.split(' '), h = `${a}:.5'5 ${q}:.5'2 ${o}:.5'1 ${q}:.5'2`; return `${h} ${h}`; };
export const SONGS9 = [
  { id: 'funkspruch', title: 'Funkspruch', by: 'Tastatour', level: 4, bpm: 84, posL: 'a2', note: 'Nur für die linke Hand. Das e kehrt immer wieder, der erste Ton wandert.', dyn: 'p | - | - | - | mp | - | < | mf | p | - | - | - | mp | - | > | p', band: 'Am | Am | Em | Em | C | G | F | E | Am | Am | Em | Em | F | E | Am | Am',
    l: 'a2 e3 c3 e3 | a2 e3 c3 e3 | b2 e3 d3 e3 | b2 e3 d3 e3 | c3 e3 d3 e3 | b2 e3 d3 e3 | a2 e3 c3 e3 | b2:2 e3:2 | a2 e3 c3 e3 | a2 e3 c3 e3 | b2 e3 d3 e3 | b2 e3 d3 e3 | c3 e3 d3 e3 | b2 e3 d3 e3 | a2 e3 c3 e3 | a2:4' },
  { id: 'leuchtturm', title: 'Leuchtturm', by: 'Tastatour', level: 6, bpm: 88, meter: [3, 4], note: 'Links nur zwei Töne, ganz weit und offen. Lass sie den ganzen Takt liegen.', dyn: 'p | - | - | - | mp | - | - | - | mf | - | - | < | f | - | > | p',
    r: "e4:2'1 a4'3 | b4:3'4 | c5:2'5 b4'4 | a4:3'3 | g4:2'2 c5'5 | b4:3'4 | a4:2'3 g4'2 | e4:3'1 | e4:2'1 a4'2 | b4:2'3 c5'4 | d5:2'5 c5'4 | b4:3'3 | c5:2'5 a4'3 | b4:2'4 g#4'2 | a4:3'3~ | a4:3'3",
    l: "a2+e3:3'51 | e3+b3:3'51 | f3+c4:3'51 | a2+e3:3'51 | c3+g3:3'51 | g2+d3:3'51 | f2+c3:3'51 | c3+g3:3'51 | a2+e3:3'51 | e3+b3:3'51 | d3+a3:3'51 | g2+d3:3'51 | f3+c4:3'51 | e3+b3:3'51 | a2+e3:3'51 | a2+e3:3'51" },
  { id: 'zeitlupe', title: 'Zeitlupe', by: 'Tastatour', level: 7, bpm: 80, key: 1, note: 'Links schwingt es ruhig hin und her. Die Melodie darf darüber fast stehen bleiben.', dyn: 'p | - | - | - | mp | - | - | - | mf | - | < | - | f | - | > | p',
    r: "b4:3'3 g4'1 | e5:3'5 d5'4 | d5:2'4 b4:2'2 | a4:4'1 | b4:3'3 g4'1 | e5:2'3 g5:2'5 | e5:2'3 c5'2 a4'1 | f#4:2'2 b4:2'5 | g4'1 c5'2 e5'3 g5'5 | f#5:2'4 d5:2'1 | e5:.5'2 f#5:.5'3 g5'4 f#5'3 e5'2 | b4:4'1 | g4'1 c5'2 e5'3 g5'4 | a5:2'5 f#5:2'3 | g5:2'4 f#5:2'3 | e5:4'2",
    l: quer(['e2 b2 e3', 'c3 g3 c4', 'g2 d3 g3', 'd3 a3 d4', 'e2 b2 e3', 'c3 g3 c4', 'a2 e3 a3', 'b2 f#3 b3', 'c3 g3 c4', 'd3 a3 d4', 'e2 b2 e3', 'e2 b2 e3', 'c3 g3 c4', 'd3 a3 d4', 'e2 b2 e3']) + " | e2+b2:4'52" },
  { id: 'andocken', title: 'Andocken', by: 'Tastatour', level: 8, bpm: 84, key: -1, note: 'Links läuft ein Muster ohne Pause, rechts kommen Griffe mit zwei Tönen. Üb links, bis es von allein geht.', dyn: 'p | - | - | - | mp | - | - | < | mf | - | < | f | - | > | - | p',
    r: "f4+a4:3'24 g4'3 | f4+bb4:3'15 a4'4 | a4+c5:2'35 f4+a4:2'13 | e4+g4:4'13 | a4+d5:3'14 e5'5 | d5+f5:3'24 e5'3 | c5+f5:2'15 a4+c5:2'13 | g4+c5:2'14 c5+e5:2'24 | bb4+d5:2'13 d5+g5:2'25 | d5+f5:3'24 e5'3 | f5'4 e5'3 d5'2 f5'4 | c#5+e5:4'13 | d5+f5:2'24 a4+d5:2'14 | bb4+d5:2'35 f4+bb4:2'14 | g4+d5:2'25 g4+c#5:2'24 | f4+d5:4'15",
    l: ['d3 a3 d4', 'bb2 f3 bb3', 'f2 c3 f3', 'c3 g3 c4', 'd3 a3 d4', 'bb2 f3 bb3', 'f2 c3 f3', 'c3 g3 c4', 'g2 d3 g3', 'd3 a3 d4', 'bb2 f3 bb3', 'a2 e3 a3', 'd3 a3 d4', 'bb2 f3 bb3'].map(eil).join(' | ') + " | g2:.5'5 d3:.5'2 g3:.5'1 d3:.5'2 a2:.5'5 e3:.5'2 a3:.5'1 e3:.5'2 | d3+a3:4'51" },
];
const re = (a, d, f) => a.split(' ').map((x, i) => `${x}:${d}'${f[i % f.length]}`).join(' ');
/** Fingerübungen für den Tempo-Trainer, nach Stufe */
export const ETUDES9 = [
  { id: 'e-griffe', title: 'Akkorde wechseln', by: 'rechte Hand', level: 6, bpm: 60, r: "c4+e4+g4:2'135 c4+f4+a4:2'135 | b3+d4+g4:2'125 c4+e4+g4:2'135 | c4+f4+a4:2'135 b3+d4+g4:2'125 | c4+e4+g4:4'135" },
  { id: 'e-daumen', title: 'Daumen untersetzen', by: 'rechte Hand', level: 7, bpm: 60, r: "c4:.5'1 d4:.5'2 e4:.5'3 f4:.5'1 e4:.5'3 d4:.5'2 c4'1 | d4:.5'1 e4:.5'2 f4:.5'3 g4:.5'1 f4:.5'3 e4:.5'2 d4'1 | e4:.5'1 f4:.5'2 g4:.5'3 a4:.5'1 g4:.5'3 f4:.5'2 e4'1 | c4:4'1" },
  { id: 'e-ticken', title: 'Tickendes Muster', by: 'linke Hand', level: 9, bpm: 66, l: ['a2 a3 e3 a3', 'f2 f3 c3 f3', 'c3 c4 g3 c4', 'g2 g3 d3 g3'].map((x) => re(`${x} ${x}`, .5, '5121')).join(' | ') + " | a2+e3:4'52" },
  { id: 'e-wellen', title: 'Wellen links', by: 'linke Hand', level: 11, bpm: 60, l: ['a2 e3 a3 c4 e4 c4 a3 e3', 'f2 c3 f3 a3 c4 a3 f3 c3', 'c2 g2 c3 e3 g3 e3 c3 g2', 'g2 d3 g3 b3 d4 b3 g3 d3'].map((x) => re(x, .5, '52132312')).join(' | ') + " | a2+e3:4'52" },
  { id: 'e-oktaven', title: 'Oktaven', by: 'rechte Hand', level: 13, bpm: 60, r: "c4+c5'15 d4+d5'15 e4+e5'15 f4+f5'15 | g4+g5'15 f4+f5'15 e4+e5'15 d4+d5'15 | e4+e5'15 g4+g5'15 f4+f5'15 d4+d5'15 | c4+c5:4'15" },
  { id: 'e-klopfen', title: 'Tonwiederholung', by: 'rechte Hand', level: 13, bpm: 60, r: ['c5 c5 c5 c5 c5 c5 d5 d5 d5 d5 d5 d5', 'e5 e5 e5 e5 e5 e5 d5 d5 d5 d5 d5 d5'].map((x) => re(x, '1/3', '321')).join(' | ') + " | c5:4'1" },
  { id: 'e-dreizwei', title: 'Zwei gegen drei', by: 'beide Hände', level: 13, bpm: 50, r: [re('e4 f4 g4 e4 f4 g4 f4 g4 a4 f4 g4 a4', '1/3', '123123123234'), re('g4 f4 e4 g4 f4 e4 f4 e4 d4 f4 e4 d4', '1/3', '321')].join(' | ') + " | e4:4'3", l: [re('c3 g3 c3 g3 d3 a3 d3 a3', .5, '51'), re('c3 g3 c3 g3 g2 d3 g2 d3', .5, '51')].join(' | ') + " | c3:4'5" },
];
