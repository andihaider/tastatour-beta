// Der Lernpfad. Jede Lektion besteht aus kurzen Schritten:
// info (erklären), quiz (verstehen), find (Taste finden), read (Note lesen), rhythm (klatschen/tippen),
// ear (hören), play (Lied oder Tonfolge spielen; mode wait = in Ruhe, tempo = im Takt)
import { EXTRA, EXAMS, MORE } from './course2.js';
import { QUICK } from './course4.js';
import { TECHNIK } from './haltung.js';
import { EXTRA3, TIPS } from './course3.js';
const C5 = ['c4', 'd4', 'e4', 'f4', 'g4'];
const L5 = ['c3', 'd3', 'e3', 'f3', 'g3'];
const seq = (r, o = {}) => ({ t: 'play', mode: 'wait', song: { id: 'seq', title: o.title || 'Tonfolge', bpm: o.bpm || 80, posR: 'c4', posL: 'c3', ...o, r: o.l && !r ? undefined : r } });

export const STAGES = [
  { title: 'Ankommen', text: 'Tasten, Finger und dein erstes Lied', lessons: [
    { id: 'tasten', title: 'Deine Tasten', steps: [
      { t: 'info', title: 'Schau auf die schwarzen Tasten', text: 'Sie stehen immer in Gruppen: erst zwei, dann drei, dann wieder zwei. Das ist dein Kompass auf jedem Klavier der Welt.', pic: { k: 'keys', lo: 'c4', hi: 'b5', mark: ['c#4', 'd#4', 'c#5', 'd#5'], mark2: ['f#4', 'g#4', 'bb4', 'f#5', 'g#5', 'bb5'] } },
      { t: 'info', title: 'Hier wohnt das C', text: 'Das C ist die weiße Taste direkt links neben einer Zweiergruppe. Es gibt mehrere davon. Sie heißen alle C, nur klingen sie höher oder tiefer.', pic: { k: 'keys', lo: 'c4', hi: 'b5', mark: ['c4', 'c5'], names: true } },
      { t: 'find', title: 'Finde das C', notes: ['c4', 'c5', 'c4'], show: true, any: true },
      { t: 'quiz', q: 'Wo liegt das C?', tip: 'Such zuerst eine Zweiergruppe.', a: ['Links neben zwei schwarzen Tasten', 'Links neben drei schwarzen Tasten', 'Zwischen zwei schwarzen Tasten'], why: 'Zweiergruppe suchen, eine weiße Taste nach links: C.' },
      { t: 'info', title: 'Das mittlere C', text: 'Das C, das der Mitte deines Keyboards am nächsten liegt, heißt mittleres C. Es ist dein Startplatz. Setz dich so hin, dass dein Bauchnabel ungefähr davor ist.', pic: { k: 'keys', lo: 'c3', hi: 'b5', mark: ['c4'], names: true } },
      { t: 'find', title: 'Spiel das mittlere C', notes: ['c4', 'c4'], show: false },
      { t: 'info', title: 'Und jetzt: dein erstes Lied', text: 'Du brauchst nur drei Tasten. Sie leuchten nacheinander auf, du spielst sie nach. Welcher Finger drückt, ist heute egal.', pic: { k: 'keys', lo: 'c4', hi: 'b4', mark: ['c4', 'd4', 'e4'], names: true } },
      { t: 'play', mode: 'wait', hands: 'r', names: true, first: true, song: { id: 'seq', title: 'Au clair de la lune', bpm: 88, r: 'c4 c4 c4 d4 | e4:2 d4:2 | c4 e4 d4 d4 | c4:4', l: 'c3+e3+g3:4 | c3+e3+g3:2 b2+d3+g3:2 | c3+e3+g3:2 b2+d3+g3:2 | c3+e3+g3:4' } },
    ] },
    { id: 'finger', title: 'Hand und Finger', steps: [
      { t: 'info', title: 'Jeder Finger hat eine Nummer', text: 'Der Daumen ist die 1, der kleine Finger die 5. Das gilt für beide Hände. Über den Noten zeigt dir eine kleine Zahl, welcher Finger dran ist.', pic: { k: 'hands' } },
      { t: 'quiz', q: 'Welcher Finger ist die 3?', a: ['Der Mittelfinger', 'Der Daumen', 'Der Ringfinger'], why: 'Vom Daumen aus gezählt: 1, 2, 3. Das ist der Mittelfinger.' },
      { t: 'info', title: 'So sitzt deine Hand', text: 'Lass den Arm locker hängen und leg die Hand dann auf die Tasten, als läge ein kleiner Ball darunter. Die Finger sind rund, du spielst mit den Kuppen. Schultern unten lassen.', pic: { k: 'ball' } },
      { t: 'info', title: 'Daumen aufs C', text: 'Leg den Daumen der rechten Hand aufs mittlere C. Die anderen Finger liegen daneben, jeder auf seiner Taste.', pic: { k: 'hand', seq: "c4'1 d4'2 e4'3 f4'4 g4'5 f4'4 e4'3 d4'2 c4'1" } },
      seq("c4 c4 c4:2 | d4 d4 d4:2 | e4 e4 e4:2", { title: 'Finger 1, 2 und 3' }),
    ] },
    { id: 'cde', title: 'C, D und E', steps: [
      { t: 'info', title: 'Drei Nachbarn', text: 'Nach dem C kommt das D, es liegt zwischen den zwei schwarzen Tasten. Danach kommt das E.', pic: { k: 'keys', lo: 'c4', hi: 'b4', mark: ['c4', 'd4', 'e4'], names: true } },
      { t: 'find', title: 'Finde die Taste', notes: ['d4', 'c4', 'e4', 'd4', 'e4', 'c4'], show: 'late' },
      seq('c4 d4 e4 d4 | c4 e4 c4:2', { title: 'Hin und zurück' }),
      { t: 'play', song: 'freunde', mode: 'wait' },
      { t: 'play', song: 'freunde', mode: 'tempo', speed: .75 },
    ] },
    { id: 'fg', title: 'F und G', steps: [
      { t: 'info', title: 'Jetzt arbeitet die ganze Hand', text: 'F und G liegen neben dem E. Das F sitzt links neben der Dreiergruppe. Finger 4 spielt F, Finger 5 spielt G.', pic: { k: 'keys', lo: 'c4', hi: 'b4', mark: ['f4', 'g4'], names: true } },
      { t: 'find', title: 'Finde die Taste', notes: ['f4', 'g4', 'c4', 'g4', 'e4', 'f4', 'd4'], show: 'late' },
      seq('c4 d4 e4 f4 | g4 g4 g4:2 | f4 g4 f4:2', { title: 'Finger 4 und 5 aufwecken' }),
      { t: 'play', song: 'treppe', mode: 'wait' },
      { t: 'play', song: 'treppe', mode: 'tempo', speed: .75 },
    ] },
    { id: 'lied1', title: 'Dein erstes Lied', big: true, steps: [
      { t: 'info', title: 'So lernst du jedes Lied', text: 'Erst anhören. Dann Ton für Ton in deinem Tempo, die App wartet auf dich. Danach langsam im Takt. Wenn eine Stelle hakt, übst du nur diese Stelle. Genau so arbeiten auch Profis.', pic: { k: 'steps' } },
      { t: 'listen', song: 'mary' },
      { t: 'play', song: 'mary', mode: 'wait' },
      { t: 'play', song: 'mary', mode: 'tempo', speed: .7 },
    ] },
  ] },
  { title: 'Noten lesen', text: 'Aus Punkten auf Linien wird Musik', lessons: [
    { id: 'linien', title: 'Fünf Linien', steps: [
      { t: 'info', title: 'Höher auf dem Papier, höher im Klang', text: 'Noten sitzen auf fünf Linien oder in den Zwischenräumen. Wandert eine Note nach oben, wandert deine Hand nach rechts.', pic: { k: 'staff', notes: 'c4 d4 e4 f4 g4' } },
      { t: 'info', title: 'Der Violinschlüssel', text: 'Das geschwungene Zeichen heißt auch G-Schlüssel. Sein Kringel umkreist die Linie, auf der das G wohnt: die zweite von unten.', pic: { k: 'staff', notes: 'g4', names: true } },
      { t: 'info', title: 'Zwei Fixpunkte reichen', text: 'Das mittlere C hat seine eigene kleine Linie unter dem System. Das G sitzt auf der zweiten Linie. Von diesen beiden aus zählst du dich zu allen anderen.', pic: { k: 'staff', notes: 'c4 g4', names: true } },
      { t: 'read', notes: ['c4', 'g4'], n: 6 },
      { t: 'read', notes: ['c4', 'e4', 'g4'], n: 8 },
    ] },
    { id: 'lesen5', title: 'C bis G lesen', steps: [
      { t: 'info', title: 'Linie, Zwischenraum, Linie', text: 'C, D, E, F, G: Die Noten wechseln immer zwischen Linie und Zwischenraum. Das E sitzt auf der untersten Linie, das F direkt darüber im Zwischenraum.', pic: { k: 'staff', notes: 'c4 d4 e4 f4 g4', names: true } },
      { t: 'read', notes: ['c4', 'd4', 'e4'], n: 6 },
      { t: 'read', notes: C5, n: 12 },
      { t: 'play', song: 'treppe', mode: 'wait', names: false },
    ] },
    { id: 'werte', title: 'Wie lange klingt ein Ton?', steps: [
      { t: 'info', title: 'Viertel, Halbe, Ganze', text: 'Eine gefüllte Note mit Hals ist eine Viertel: ein Schlag. Eine leere mit Hals ist eine Halbe: zwei Schläge. Eine leere ohne Hals ist eine Ganze: vier Schläge.', pic: { k: 'staff', notes: 'g4 g4:2 g4:4', caption: ['1', '2', '4'] } },
      { t: 'quiz', q: 'Wie viele Schläge hält eine Halbe?', tip: 'Sie ist doppelt so lang wie eine Viertel.', a: ['Zwei', 'Einen', 'Vier'], why: 'Leer mit Hals: zwei Schläge.' },
      { t: 'rhythm', r: '1 1 1 1 2 2', bpm: 76 },
      { t: 'rhythm', r: '1 1 2 4', bpm: 80 },
      seq('c4 d4 e4:2 | g4:4 | e4:2 d4:2 | c4:4', { title: 'Lange und kurze Töne', bpm: 76 }),
      { t: 'play', song: 'freunde', mode: 'tempo', speed: .9 },
    ] },
    { id: 'ode1', title: 'Ode an die Freude', steps: [
      { t: 'info', title: 'Beethoven mit fünf Fingern', text: 'Diese Melodie kennt die ganze Welt, und du brauchst dafür nur C bis G. Fast alles geht in Schritten: gleich, eins hoch, eins runter. In Stufe 3 bekommst du den Originalrhythmus dazu.', pic: { k: 'staff', notes: 'e4 e4 f4 g4', names: true } },
      { t: 'listen', song: 'ode1' },
      { t: 'play', song: 'ode1', mode: 'wait' },
      { t: 'play', song: 'ode1', mode: 'tempo', speed: .7 },
    ] },
    { id: 'haenschen', title: 'Hänschen klein', big: true, steps: [
      { t: 'read', notes: C5, n: 8 },
      { t: 'listen', song: 'haenschen' },
      { t: 'play', song: 'haenschen', mode: 'wait', names: false },
      { t: 'play', song: 'haenschen', mode: 'tempo', speed: .75, names: false },
    ] },
  ] },
  { title: 'Rhythmus und neue Töne', text: 'Achtel, Pausen, A und H', lessons: [
    { id: 'achtel', title: 'Achtel: doppelt so schnell', steps: [
      { t: 'info', title: 'Zwei Achtel passen in einen Schlag', text: 'Zwei Achtel verbindet ein Balken, eine einzelne hat ein Fähnchen. Zähl laut mit: eins und zwei und drei und vier und.', pic: { k: 'staff', notes: 'g4 g4 g4:.5 g4:.5 g4', caption: ['1', '2', '3', 'und', '4'] } },
      { t: 'rhythm', r: '1 1 .5 .5 1', bpm: 72 },
      { t: 'rhythm', r: '.5 .5 1 .5 .5 1 2 2', bpm: 76 },
      { t: 'play', song: 'summ', mode: 'wait' },
      { t: 'play', song: 'summ', mode: 'tempo', speed: .7 },
    ] },
    { id: 'ah', title: 'A und H', steps: [
      { t: 'info', title: 'Das Alphabet wird voll', text: 'Nach dem G kommen A und H, dann beginnt alles wieder mit C. In englischen Noten heißt das H übrigens B. Lass dich davon nicht verwirren.', pic: { k: 'keys', lo: 'c4', hi: 'c5', mark: ['a4', 'b4'], names: true } },
      { t: 'find', title: 'Finde die Taste', notes: ['a4', 'b4', 'g4', 'a4', 'c5', 'b4', 'f4'], show: 'late' },
      { t: 'info', title: 'A und H in Noten', text: 'Das A sitzt im zweiten Zwischenraum, das H genau auf der Mittellinie, das hohe C direkt darüber.', pic: { k: 'staff', notes: 'g4 a4 b4 c5', names: true } },
      { t: 'read', notes: ['g4', 'a4', 'b4', 'c5'], n: 8 },
      { t: 'read', notes: [...C5, 'a4', 'b4', 'c5'], n: 12 },
    ] },
    { id: 'entchen', title: 'Alle meine Entchen', steps: [
      { t: 'info', title: 'Die Hand darf wandern', text: 'Für das A rückt deine Hand einen Schritt nach rechts: Finger 5 spielt jetzt A, Finger 4 das G. Schau auf die kleinen Zahlen.', pic: { k: 'hand', seq: "d4'1 e4'2 f4'3 g4'4 a4'5 g4'4 f4'3 e4'2 d4'1" } },
      { t: 'listen', song: 'entchen' },
      { t: 'play', song: 'entchen', mode: 'wait' },
      { t: 'play', song: 'entchen', mode: 'tempo', speed: .75 },
    ] },
    { id: 'pausen', title: 'Pausen und Dreiertakt', steps: [
      { t: 'info', title: 'Stille gehört dazu', text: 'Eine Pause ist kein Loch, sie wird mitgezählt. Das gezackte Zeichen steht für einen Schlag Stille, der kleine Balken auf der Linie für zwei.', pic: { k: 'staff', notes: 'r c4 r:2' } },
      { t: 'info', title: 'Ein ganzer Takt Stille', text: 'Hängt der Balken unter der Linie, ist der ganze Takt still. Sitzt er obendrauf wie ein Hut, sind es zwei Schläge.', pic: { k: 'staff', notes: 'g4:2 r:2 | r:4', bars: true } },
      { t: 'rhythm', r: 'r1 1 1 1 4', bpm: 88 },
      { t: 'info', title: 'Der Auftakt: Anlauf nehmen', text: 'Manche Lieder fangen nicht auf der Eins an. Die Töne davor heißen Auftakt. Zähl hier: eins, und auf zwei, drei, vier spielst du los. Das G danach ist die erste schwere Eins.', pic: { k: 'staff', notes: 'r c4 e4 f4 | g4:4', caption: ['2', '3', '4', '1'], bars: true } },
      { t: 'play', song: 'saints1', mode: 'wait' },
      { t: 'info', title: 'Eins, zwei, drei', text: 'Im Dreivierteltakt hat jeder Takt drei Schläge. Betone die Eins, dann klingt es nach Walzer.', pic: { k: 'staff', notes: 'c4 e4 e4', meter: [3, 4], caption: ['1', '2', '3'] } },
      { t: 'rhythm', r: '1 1 1 2 1 3', bpm: 92, meter: [3, 4] },
      { t: 'play', song: 'schaukel', mode: 'tempo', speed: .75 },
    ] },
    { id: 'gehoer', title: 'Ohren auf', steps: [
      { t: 'info', title: 'Hören ist die halbe Musik', text: 'Du hörst erst ein C, dann einen zweiten Ton. Sing ihn leise nach und such ihn auf den Tasten. Raten ist erlaubt.', pic: { k: 'ear' } },
      { t: 'ear', notes: ['c4', 'e4', 'g4'], n: 5 },
      { t: 'ear', notes: C5, n: 6 },
    ] },
    { id: 'weihnachtsmann', title: 'Morgen kommt der Weihnachtsmann', big: true, steps: [
      { t: 'listen', song: 'weihnachtsmann' },
      { t: 'play', song: 'weihnachtsmann', mode: 'wait', names: false },
      { t: 'play', song: 'weihnachtsmann', mode: 'tempo', speed: .8, names: false },
    ] },
  ] },
  { title: 'Die linke Hand', text: 'Bassschlüssel und tiefe Töne', lessons: [
    { id: 'links', title: 'Links liegt gespiegelt', steps: [
      { t: 'info', title: 'Der kleine Finger beginnt', text: 'Leg den kleinen Finger der linken Hand auf das C links vom mittleren C. Der Daumen landet auf dem G.', pic: { k: 'hand', left: true, seq: "c3'5 d3'4 e3'3 f3'2 g3'1 f3'2 e3'3 d3'4 c3'5" } },
      { t: 'find', title: 'Mit links: Finde die Taste', notes: ['c3', 'g3', 'e3', 'd3', 'f3', 'c3'], show: 'late', hand: 'l' },
      seq('', { l: 'c3 d3 e3 f3 | g3 f3 e3 d3 | c3:4', title: 'Einmal hoch und runter' }),
      { t: 'play', song: 'links1', mode: 'wait' },
    ] },
    { id: 'bass', title: 'Der Bassschlüssel', steps: [
      { t: 'info', title: 'Ein eigenes System für tiefe Töne', text: 'Der Bassschlüssel heißt auch F-Schlüssel. Seine zwei Punkte umschließen die Linie, auf der das F wohnt: die zweite von oben.', pic: { k: 'staff', notes: 'f3', clef: 'f', names: true } },
      { t: 'info', title: 'C bis G im Bass', text: 'Das tiefe C sitzt im zweiten Zwischenraum von unten. Von dort geht es Schritt für Schritt nach oben.', pic: { k: 'staff', notes: 'c3 d3 e3 f3 g3', clef: 'f', names: true } },
      { t: 'read', notes: ['c3', 'f3', 'g3'], n: 6 },
      { t: 'read', notes: L5, n: 12 },
    ] },
    { id: 'linksum', title: 'Links um', steps: [
      { t: 'listen', song: 'links1' },
      { t: 'play', song: 'links1', mode: 'wait', names: false },
      { t: 'play', song: 'links1', mode: 'tempo', speed: .75, names: false },
    ] },
    { id: 'odelinks', title: 'Beethoven mit links', big: true, steps: [
      { t: 'read', notes: [...L5, ...C5], n: 12 },
      { t: 'play', song: 'odelinks', mode: 'wait' },
      { t: 'play', song: 'odelinks', mode: 'tempo', speed: .7 },
    ] },
  ] },
  { title: 'Beide Hände', text: 'Erst abwechselnd, dann zusammen, dazu die schwarzen Tasten', lessons: [
    { id: 'pingpong', title: 'Abwechselnd', steps: [
      { t: 'info', title: 'Zwei Systeme, zwei Hände', text: 'Oben steht, was die rechte Hand spielt, unten, was die linke spielt. Jede Hand hat ihre eigene Farbe. Hier sind die Hände noch nacheinander dran.', pic: { k: 'grand' } },
      { t: 'play', song: 'pingpong', mode: 'wait' },
      { t: 'play', song: 'pingpong', mode: 'tempo', speed: .75 },
    ] },
    { id: 'spiegel', title: 'Zusammen', steps: [
      { t: 'info', title: 'Geduld, das ist die größte Hürde', text: 'Mit beiden Händen gleichzeitig zu spielen fühlt sich am Anfang für alle komisch an. Der Trick: jede Hand einzeln, bis sie von selbst läuft. Dann sehr langsam zusammen.', pic: { k: 'hands' } },
      { t: 'play', song: 'spiegel', mode: 'wait', hands: 'r' },
      { t: 'play', song: 'spiegel', mode: 'wait', hands: 'l' },
      { t: 'play', song: 'spiegel', mode: 'wait', hands: 'b' },
    ] },
    { id: 'ode', title: 'Ode mit Bass', steps: [
      { t: 'listen', song: 'ode' },
      { t: 'info', title: 'Rechts unter dem mittleren C', text: 'Die rechte Hand darf auch tiefer als C. Das H hängt unter der Hilfslinie, das A bekommt eine zweite, und das G hängt darunter. Hier brauchst du nur einmal das G.', pic: { k: 'staff', notes: 'c4 b3 a3 g3', names: true } },
      { t: 'read', notes: ['c4', 'b3', 'a3', 'g3'], n: 6 },
      { t: 'play', song: 'ode', mode: 'wait', hands: 'l' },
      { t: 'play', song: 'ode', mode: 'wait', hands: 'b' },
      { t: 'play', song: 'ode', mode: 'tempo', hands: 'b', speed: .6 },
    ] },
    { id: 'kreuz', title: 'Kreuz und Be', steps: [
      { t: 'info', title: 'Kreuz: eine Taste nach rechts', text: 'Ein Kreuz vor der Note schiebt sie zur nächsten Taste nach rechts, meistens eine schwarze. Aus F wird Fis, aus D wird Dis.', pic: { k: 'staff', notes: 'f4 f#4', names: true } },
      { t: 'info', title: 'Be: eine Taste nach links', text: 'Ein Be schiebt die Note eine Taste nach links. Meistens hängst du -es an: Aus D wird Des, aus G wird Ges. Kurz sind nur Es und As. Und aus H wird einfach B.', pic: { k: 'staff', notes: 'e4 eb4 b4 bb4', names: true } },
      { t: 'info', title: 'Eine Taste, zwei Namen', text: 'Fis und Ges sind dieselbe Taste, genauso Dis und Es. Wie sie heißt, hängt davon ab, woher du kommst: von unten mit Kreuz, von oben mit Be.', pic: { k: 'staff', notes: 'f4 f#4 g4 gb4', names: true } },
      { t: 'info', title: 'Das Auflösungszeichen', text: 'Ein Kreuz oder Be gilt bis zum nächsten Taktstrich, für alle Noten auf derselben Höhe. Das eckige Zeichen hebt es wieder auf: Aus Fis wird wieder F.', pic: { k: 'staff', notes: 'f#4 g4 f4 e4', names: true } },
      { t: 'find', title: 'Finde die Taste', notes: ['f#4', 'bb4', 'c#4', 'g#4', 'd#4', 'f#4'], show: 'late' },
      { t: 'read', notes: ['f4', 'f#4', 'b4', 'bb4', 'g#4', 'a4'], n: 10 },
    ] },
    { id: 'jakob', title: 'Bruder Jakob', steps: [
      { t: 'listen', song: 'jakob' },
      { t: 'play', song: 'jakob', mode: 'wait', hands: 'r' },
      { t: 'play', song: 'jakob', mode: 'wait', hands: 'b' },
      { t: 'play', song: 'jakob', mode: 'tempo', hands: 'b', speed: .65 },
    ] },
    { id: 'jingle', title: 'Jingle Bells mit Bass', big: true, steps: [
      { t: 'play', song: 'jingle', mode: 'wait', hands: 'r' },
      { t: 'play', song: 'jingle', mode: 'wait', hands: 'b' },
      { t: 'play', song: 'jingle', mode: 'tempo', hands: 'b', speed: .65 },
    ] },
  ] },
  { title: 'Akkorde', text: 'Drei Töne, und es klingt nach Band', lessons: [
    { id: 'cdur', title: 'Dein erster Akkord', steps: [
      { t: 'info', title: 'C-Dur: eine drücken, eine auslassen', text: 'C, E und G zusammen ergeben C-Dur. Links spielst du ihn mit den Fingern 5, 3 und 1. Drück alle drei gleichzeitig und gleich stark.', pic: { k: 'hand', left: true, seq: "c3'5 e3'3 g3'1 c3+e3+g3:2'531" } },
      seq('', { l: "c3 e3 g3:2 | c3+e3+g3:4'531 | c3+e3+g3:2'531 c3+e3+g3:2'531", title: 'Erst einzeln, dann zusammen' }),
      { t: 'quiz', q: 'Welche Töne hat C-Dur?', tip: 'Zwischen den Tönen bleibt immer eine weiße Taste frei.', a: ['C, E, G', 'C, D, E', 'C, F, G'], why: 'Immer eine weiße Taste auslassen: C, E, G.' },
    ] },
    { id: 'fgdur', title: 'F-Dur und G-Dur', steps: [
      { t: 'info', title: 'Kurze Wege statt Sprünge', text: 'F-Dur besteht aus F, A und C. Damit die Hand kaum wandern muss, bleibt das C unten: C, F, A.', pic: { k: 'hand', left: true, seq: "c3'5 f3'2 a3'1 c3+f3+a3:2'521" } },
      seq('', { l: "c3+e3+g3:2'531 c3+f3+a3:2'521 | c3+e3+g3:4'531", title: 'C-Dur und F-Dur' }),
      { t: 'info', title: 'G-Dur gleich nebenan', text: 'G-Dur besteht aus G, H und D. Der kleine Finger rutscht vom C eine Taste nach links aufs H.', pic: { k: 'hand', left: true, seq: "b2'5 d3'3 g3'1 b2+d3+g3:2'531" } },
      seq('', { l: "c3+e3+g3:2'531 b2+d3+g3:2'531 | c3+e3+g3:2'531 c3+f3+a3:2'521 | b2+d3+g3:2'531 c3+e3+g3:2'531", title: 'Drei Akkorde im Wechsel' }),
    ] },
    { id: 'pop', title: 'Vier Akkorde für hundert Lieder', steps: [
      { t: 'info', title: 'a-Moll macht es melancholisch', text: 'A, C und E ergeben a-Moll. Zusammen mit C, G und F hast du jetzt die vier Akkorde, auf denen unzählige Popsongs stehen: C, G, a-Moll, F.', pic: { k: 'hand', left: true, seq: "c3'5 e3'3 a3'1 c3+e3+a3:2'531" } },
      { t: 'listen', song: 'pop' },
      { t: 'play', song: 'pop', mode: 'wait', hands: 'l' },
      { t: 'play', song: 'pop', mode: 'tempo', hands: 'l', speed: .7 },
      { t: 'play', song: 'pop', mode: 'wait', hands: 'b' },
    ] },
    { id: 'saints', title: 'When the Saints', steps: [
      { t: 'play', song: 'saints', mode: 'wait', hands: 'r' },
      { t: 'play', song: 'saints', mode: 'wait', hands: 'b' },
      { t: 'play', song: 'saints', mode: 'tempo', hands: 'b', speed: .65 },
    ] },
    { id: 'grace', title: 'Amazing Grace', big: true, steps: [
      { t: 'listen', song: 'grace' },
      { t: 'play', song: 'grace', mode: 'wait', hands: 'r' },
      { t: 'play', song: 'grace', mode: 'wait', hands: 'b' },
      { t: 'play', song: 'grace', mode: 'tempo', hands: 'b', speed: .7 },
    ] },
  ] },
  { title: 'Tonleitern', text: 'Der Daumen taucht unter, und Für Elise', lessons: [
    { id: 'skala', title: 'Der Daumen taucht unter', steps: [
      { t: 'info', title: 'Acht Töne mit fünf Fingern', text: 'Spiel C, D, E mit 1, 2, 3. Während die 3 noch liegt, taucht der Daumen unter der Hand durch zum F. Dann geht es mit 2, 3, 4, 5 weiter bis zum hohen C.', pic: { k: 'hand', seq: "c4'1 d4'2 e4'3 f4'1 g4'2 a4'3 b4'4 c5'5" } },
      { t: 'play', song: 'tonleiter', mode: 'wait', hands: 'r' },
      { t: 'play', song: 'tonleiter', mode: 'wait', hands: 'l' },
      { t: 'play', song: 'tonleiter', mode: 'tempo', hands: 'r', speed: .8 },
    ] },
    { id: 'geburtstag', title: 'Happy Birthday', steps: [
      { t: 'info', title: 'Ab heute bist du gefragt', text: 'Den Auftakt kennst du schon von When the Saints. Hier sind es zwei Achtel vor der Eins. Wer das Lied kann, wird zu jeder Feier eingeladen.', pic: { k: 'staff', notes: 'g4:.5 g4:.5 a4 g4 c5', names: true } },
      { t: 'play', song: 'geburtstag', mode: 'wait', hands: 'r' },
      { t: 'play', song: 'geburtstag', mode: 'wait', hands: 'b' },
      { t: 'play', song: 'geburtstag', mode: 'tempo', hands: 'b', speed: .75 },
    ] },
    { id: 'elise1', title: 'Für Elise, rechte Hand', big: true, steps: [
      { t: 'listen', song: 'elise1' },
      { t: 'info', title: 'Das berühmte Hin und Her', text: 'Finger 5 und 4 wechseln zwischen E und Dis. Bleib locker im Handgelenk und fang langsam an.', pic: { k: 'hand', bpm: 76, seq: "e5'5 d#5'4 e5'5 d#5'4 e5'5 b4'2 d5'4 c5'3 a4:2'1" } },
      { t: 'play', song: 'elise1', mode: 'wait' },
      { t: 'play', song: 'elise1', mode: 'tempo', speed: .6 },
    ] },
  ] },
  { title: 'Große Stücke', text: 'Zum Vorspielen', lessons: [
    { id: 'elise', title: 'Für Elise', steps: [
      { t: 'play', song: 'elise', mode: 'wait', hands: 'l' },
      { t: 'play', song: 'elise', mode: 'wait', hands: 'b' },
      { t: 'play', song: 'elise', mode: 'tempo', hands: 'b', speed: .6 },
    ] },
    { id: 'kanon', title: 'Kanon', steps: [
      { t: 'listen', song: 'kanon' },
      { t: 'play', song: 'kanon', mode: 'wait', hands: 'l' },
      { t: 'play', song: 'kanon', mode: 'wait', hands: 'b' },
      { t: 'play', song: 'kanon', mode: 'tempo', hands: 'b', speed: .7 },
    ] },
    { id: 'ausdruck', title: 'Laut, leise, lebendig', steps: [
      { t: 'info', title: 'Jetzt geht es um Ausdruck', text: 'Laut und leise kennst du. Jetzt kommt die Kunst: Beide Hände spielen verschieden laut. Die Melodie singt, die Begleitung bleibt darunter. Für mehr Klang lässt du mehr Gewicht vom Arm in die Taste sinken. Du musst nicht drücken.', pic: { k: 'hands' } },
      { t: 'info', title: 'Atmen wie beim Singen', text: 'Musik besteht aus Sätzen. Am Ende eines Satzes wirst du etwas leiser und hebst die Hand kurz ab, so als würdest du Luft holen.', pic: { k: 'staff', notes: 'e4 e4 f4 g4 | g4 f4 e4 d4' } },
      { t: 'play', song: 'ode', mode: 'tempo', hands: 'b', speed: .85, names: false },
    ] },
    { id: 'boogie', title: 'Boogie-Keller', steps: [
      { t: 'listen', song: 'boogie' },
      { t: 'play', song: 'boogie', mode: 'wait', hands: 'l' },
      { t: 'play', song: 'boogie', mode: 'tempo', hands: 'l', speed: .7 },
      { t: 'play', song: 'boogie', mode: 'wait', hands: 'b' },
    ] },
    { id: 'menuett', title: 'Menuett in G', steps: [
      { t: 'info', title: 'Ein Kreuz für das ganze Stück', text: 'Steht das Kreuz ganz vorn in der Zeile, gilt es immer und für jedes F, egal ob hoch oder tief. In G-Dur spielst du also überall Fis.', pic: { k: 'staff', notes: 'g4 a4 b4 f#5', key: 1, names: true } },
      { t: 'listen', song: 'menuett' },
      { t: 'play', song: 'menuett', mode: 'wait', hands: 'r' },
      { t: 'play', song: 'menuett', mode: 'wait', hands: 'l' },
      { t: 'play', song: 'menuett', mode: 'wait', hands: 'b' },
    ] },
    { id: 'praeludium', title: 'Bachs Präludium in C', big: true, steps: [
      { t: 'info', title: 'Klingt schwer, ist ein Muster', text: 'Jeder Takt ist ein Akkord, in Einzeltöne zerlegt: zwei Töne links, drei rechts, die drei noch einmal. Greif den Akkord im Voraus, dann laufen die Finger fast von allein.', pic: { k: 'grand' } },
      { t: 'listen', song: 'praeludium' },
      { t: 'play', song: 'praeludium', mode: 'wait', hands: 'b' },
      { t: 'play', song: 'praeludium', mode: 'tempo', hands: 'b', speed: .6 },
    ] },
  ] },
];

// Ergänzungen einsortieren, Prüfungen anhängen, Stufen 9 bis 16 dazu
STAGES.push(...MORE);
for (const [si, after, l] of [...EXTRA, ...EXTRA3, ...QUICK, ...TECHNIK.map(([a, b, l]) => [a, b, Object.assign(l, { quick: true })])]) { const ls = STAGES[si].lessons, i = ls.findIndex((x) => x.id === after); if (i < 0 && after) throw new Error(`${l.id}: ${after} fehlt in Stufe ${si + 1}`); ls.splice(i + 1, 0, l); }
// Später eingefügt: Diese Lektionen sperren nichts, was jemand vorher schon erreicht hatte
const LATER = new Set('langstueck wellen flimmern zweilieder halten stampfen liegen laufbass bossa funk quinten zeit docken schichten'.split(' ')); for (const s of STAGES) for (const l of s.lessons) if (l.quick || LATER.has(l.id)) l.later = true;
EXAMS.forEach((e, i) => STAGES[i].lessons.push(e));
// Übetipp direkt vor dem ersten eigenen Spielen
for (const l of STAGES.flatMap((s) => s.lessons)) if (TIPS[l.id]) { const [title, text, pic] = TIPS[l.id]; l.steps.splice(l.steps.findIndex((x) => x.t === 'play'), 0, { t: 'info', title, text, pic }); }
// Ab Stufe 5 wird das letzte Durchspielen im Takt nur noch mit Noten gemacht
STAGES.slice(4, 8).forEach((s) => s.lessons.forEach((l) => l.steps.forEach((st) => { if (st.t === 'play' && st.mode === 'tempo' && typeof st.song === 'string' && !st.view) st.view = 'sheet'; })));

export const LESSONS = STAGES.flatMap((s, si) => s.lessons.map((l) => ({ ...l, stage: si })));
LESSONS.forEach((l, i) => (l.index = i));
export const examOf = (si) => LESSONS.find((l) => l.stage === si && l.exam);
