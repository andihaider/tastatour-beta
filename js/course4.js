// Zwischendurch: Zwischen den Übungen gibt es immer wieder ein Stück, das einfach Spaß macht. Keine neue Theorie, nur hören und spielen
import { I, P, L } from './course2.js';
const ART = { dreilied: 'luecke', dreibass: 'dritter', bergauf: 'spuk', orgelschreck: 'spuk', schicksal: 'donner', heldenreise: 'donner', aufbruch: 'donner', nachtwache: 'nacht', barcarole: 'nacht', sternenfeld: 'nacht', nachtzug: 'nacht', kathedrale: 'nacht', prelude4: 'nacht', nocturne: 'nacht', pathetique: 'nacht', prelude7: 'nacht', zuzweit: 'nacht' };
const Z = (stage, after, song, title, text, how) => { const links = [{ t: 'listen', song }, P(song, 'wait', 'l'), P(song, 'tempo', 'l')], kurz = [{ t: 'listen', song }, P(song, 'wait', 'r'), P(song, 'tempo', 'r')], zwei = [{ t: 'listen', song }, P(song, 'wait', 'b'), P(song, 'tempo', 'b')], gross = [{ t: 'listen', song }, P(song, 'wait', 'r'), P(song, 'wait', 'l'), P(song, 'wait', 'b'), P(song, 'tempo', 'b')]; return [stage - 1, after, Object.assign(L('z-' + song, title, I(title, text, { k: 'comic', art: ART[song] }), ...{ links, kurz, zwei, gross }[how]), { quick: true })]; };
export const QUICK = [
  Z(1, 'fg', 'zweifinger', 'Zwei-Finger-Walzer', 'Zwei Zeigefinger reichen. Rechts liegt auf G, links direkt daneben auf F. Jeder Ton kommt sechsmal, dann wandern die Finger auseinander.', 'zwei'),
  Z(1, 'zweilieder', 'dreilied', 'Das Lied der drei', 'Das haben Toni und Melli jede Nacht gespielt. Hör genau hin: Fehlt da nicht etwas?', 'kurz'),
  Z(2, 'takt', 'floh', 'Der Flohwalzer', 'Den kennt jeder. Rechts gibt es nur zwei Griffe, links hüpft ein einzelner Finger über die schwarzen Tasten. Schau ruhig auf deine Hände.', 'zwei'),
  Z(2, 'ode1', 'eliseauf', 'Neun berühmte Töne', 'So fängt „Für Elise“ an. Die ganze Seite kommt später, aber diesen Anfang kannst du heute schon jemandem vorspielen.', 'kurz'),
  Z(3, 'punkt', 'huepfburg', 'Die Hüpfburg', 'Lange Noten springen hoch, kurze landen schnell. Spiel, als hättest du Federn unter den Fingern.', 'kurz'),
  Z(7, 'skala', 'bergauf', 'Der Bergkönig schleicht', 'Eine Melodie wie aus einem Zeichentrickfilm. Spiel sie erst ganz leise, dann immer lauter.', 'kurz'),
  Z(4, 'abstand', 'schicksal', 'Ta-ta-ta-taaa', 'Vier Töne, die auf der ganzen Welt jeder erkennt. Rechts ruft, links antwortet. Das kleine Zeichen am Anfang heißt: kurz warten, dann los.', 'zwei'),
  // Freiwillig und winzig: zum ersten Mal klingen beide Hände gleichzeitig. Pflicht wird es erst in Stufe 5
  [3, 'odelinks', Object.assign(L('zusammen', 'Zum ersten Mal zusammen', I('Eine Hand wartet, eine läuft', 'Links drückst du einen Ton und lässt ihn einfach liegen. Rechts laufen dazu die fünf Töne, die du längst kennst. Nur auf der Eins kommen beide zusammen.', { k: 'grand' }), ...[['wait'], ['tempo', .75]].map(([mode, speed = 1]) => ({ t: 'play', mode, speed, hands: 'b', song: { id: 'seq', title: 'Zum ersten Mal zusammen', bpm: 72, posR: 'c4', posL: 'c3', r: 'c4 d4 e4 c4 | d4 e4 f4 d4 | e4 f4 g4 e4 | d4:2 c4:2', l: 'c3:4 | g3:4 | c3:4 | g3:2 c3:2' } }))), { quick: true })],
  Z(4, 'lage2', 'nachtwache', 'Der Nachtwächter', 'Alles schläft, nur deine linke Hand dreht noch eine Runde.', 'links'),
  Z(5, 'ganzhalb', 'zuzweit', 'Zu zweit', 'Beide Hände, ein ruhiges Stück. Einfach spielen.', 'gross'),
  Z(6, 'quinten', 'aufbruch', 'Aufbruch', 'Klingt groß, ist aber leicht: Links wechseln sich nur zwei Finger ab.', 'gross'),
  Z(7, 'gegen', 'orgelschreck', 'Orgelschreck', 'Der gruseligste Anfang der Musikgeschichte. Die ersten zwei Töne sind nur ein schneller Anlauf. Mach es laut.', 'zwei'),
  Z(8, 'wege8', 'barcarole', 'Barcarole', 'Ein Lied, das schaukelt wie ein Boot. Sechs Achtel im Takt, du fühlst zwei Schwünge: auf 1 und auf 4.', 'gross'),
  Z(8, 'woerter', 'cancan', 'Cancan', 'Das ist der Tanz mit den hohen Beinen. Fang langsam an, schnell wird es von allein.', 'gross'),
  Z(8, 'abzug', 'zauberfloete', 'Die Zauberflöte klopft an', 'So beginnt der schnelle Teil von Mozarts Ouvertüre. Erst klopft rechts, dann links, zum Schluss beide. Fang ruhig langsam an.', 'zwei'),
  Z(9, 'transponieren', 'nachtmusik', 'Eine kleine Nachtmusik', 'Mozart war 31, als er das schrieb. Es klingt bis heute wie ein Klingeln an der Tür.', 'gross'),
  Z(10, 'demoll', 'sinfonie40', 'Mozart in g-Moll', 'Drei Töne, die immer wieder seufzen. So eilig kann Moll sein.', 'gross'),
  Z(10, 'melodisch', 'dreibass', 'Das Lied kehrt zurück', 'Du kennst die Melodie. Jetzt hat sie einen Bass. Hör, wie viel ohne ihn gefehlt hat.', 'gross'),
  Z(11, 'wege', 'sternenfeld', 'Sternenfeld', 'Weite Akkorde, ruhige Melodie. Für den Abend.', 'gross'),
  Z(11, 'funktionen', 'landmann', 'Fröhlicher Landmann', 'Hier darf die linke Hand singen. Rechts begleitet nur.', 'gross'),
  Z(12, 'swing', 'nachtzug', 'Nachtzug', 'Die Räder rollen, du sitzt am Fenster.', 'gross'),
  Z(12, 'penta', 'kathedrale', 'Kathedrale', 'Große Klänge, viel Raum. Lass jeden Akkord ausklingen.', 'gross'),
  Z(14, 'zweidrei', 'heldenreise', 'Heldenreise', 'Oktaven, Wellen, zwei gegen drei: Alles, was du gerade gelernt hast, in einem Stück. Du bist schon weit gekommen.', 'gross'),
  Z(13, 'hanon', 'prelude4', 'Chopin ganz leise', 'Links verändert sich immer nur ein Ton. Genau das macht es so traurig schön.', 'gross'),
  Z(14, 'alleintervalle', 'nocturne', 'Nocturne', 'Ein Stück für die Nacht, von Chopin. Rechts singt, links wiegt.', 'gross'),
  Z(15, 'akkordtoene', 'pathetique', 'Pathétique', 'Eine der schönsten Melodien von Beethoven. Heute ganz ohne Jazz.', 'gross'),
  Z(16, 'form', 'prelude7', 'Ein Atemzug Chopin', 'Kaum eine Minute lang und trotzdem ein ganzes Stück.', 'gross'),
];
