// Fähigkeiten-Leitern, Tagesplan, Punkte und Spieler-Level
import { staendchen } from './staendchen.js';
import { store, dayKey, daysAgo, minutesOn } from './store.js';
import { LESSONS } from './course.js';
import { scaleSong, arpSong, chromSong, hanon, rhythmStep, pick } from './gen.js';
import { tonicOf, compile } from './theory.js';
import { activePlan } from './parts.js';
import { songById, hardness } from './songs.js';

// ——— Leitern: jede Fähigkeit hat 16 Stufen, die Aufgaben entstehen jedes Mal neu
const C5 = 'c4 d4 e4 f4 g4'.split(' '), OCT = 'c4 d4 e4 f4 g4 a4 b4 c5'.split(' ');
const play = (song, o = {}) => ({ t: 'play', song, mode: 'tempo', speed: 1, view: 'sheet', hands: song.r && song.l ? 'b' : undefined, ...o });
const five = (h, b) => ({ id: 'gen', title: 'Fünf-Finger-Lauf', by: 'Technik', bpm: b, posR: 'c4', posL: 'c3', ...(h !== 'l' ? { r: 'c4 d4 e4 f4 | g4 f4 e4 d4 | c4 e4 d4 f4 | e4 g4 c4:2' } : {}), ...(h !== 'r' ? { l: 'c3 d3 e3 f3 | g3 f3 e3 d3 | c3 e3 d3 f3 | e3 g3 c3:2' } : {}) });
const major = (fs, o) => scaleSong(tonicOf(pick(fs)), 'dur', o), minor = (fs, m, o) => scaleSong(tonicOf(pick(fs), true), m, o);
const third = (h, b) => ({ id: 'gen', title: 'Terzen mit fünf Fingern', by: 'Technik', bpm: b, posR: 'c4', posL: 'c3', ...(h !== 'l' ? { r: 'c4 e4 d4 f4 | e4 g4 f4 d4 | e4 c4 d4 f4 | e4 d4 c4:2' } : {}), ...(h !== 'r' ? { l: 'c3 e3 d3 f3 | e3 g3 f3 d3 | e3 c3 d3 f3 | e3 d3 c3:2' } : {}) });
const quick = (h, b) => ({ id: 'gen', title: 'Fünf Finger in Achteln', by: 'Technik', bpm: b, posR: 'c4', posL: 'c3', ...(h !== 'l' ? { r: 'c4:.5 d4:.5 e4:.5 f4:.5 g4:.5 f4:.5 e4:.5 d4:.5 | c4:.5 e4:.5 d4:.5 f4:.5 e4:.5 g4:.5 f4:.5 d4:.5 | c4:4' } : {}), ...(h !== 'r' ? { l: 'c3:.5 d3:.5 e3:.5 f3:.5 g3:.5 f3:.5 e3:.5 d3:.5 | c3:.5 e3:.5 d3:.5 f3:.5 e3:.5 g3:.5 f3:.5 d3:.5 | c3:4' } : {}) });
// Die Stufen folgen dem Lernpfad: Tonleitern erst ab Stufe 7, Arpeggien ab 11, zwei Oktaven ab 13
const one = () => pick(['r', 'l']);
const TECH = [null, ['Fünf Finger rechts', () => five('r', 66)], ['Terzen rechts', () => third('r', 66)], ['Fünf Finger in Achteln', () => quick('r', 60)], ['Fünf Finger links', () => pick([five, third])('l', 66)], ['Fünf Finger, beide Hände', () => five('b', 60)], ['Beide Hände, Terzen und Achtel', () => pick([() => third('b', 60), () => quick('b', 50)])()],
  ['C-, G- und F-Dur einzeln', () => major([0, 1, -1], { hands: one(), bpm: 72 })], ['C- und G-Dur beidhändig', () => major([0, 1], { bpm: 66 })], ['D, A, B und Es', () => major([2, 3, -2, -3], { hands: one(), bpm: 76 })], ['Harmonisch und melodisch Moll', () => minor([0, -1, 1, -2], pick(['harm', 'mel']), { hands: one(), bpm: 76 })],
  ['Erste Arpeggien', () => arpSong(pick(['C', 'F', 'G', 'Am', 'Dm', 'Em', 'D']), { hands: one(), bpm: 76 })], ['Dur und Moll beidhändig', () => pick([() => major([0, 1, 2, 3, 4], { bpm: 84 }), () => minor([0, 1, -1, -2, -3], 'harm', { bpm: 76 })])()], ['Zwei Oktaven, Hanon, Chromatik', () => pick([() => major([0, 1, 2, 3], { oct: 2, unit: .5, bpm: 63 }), () => hanon({ steps: 4, bpm: 54 }), () => chromSong({ hands: one(), oct: 2, bpm: 66 })])()],
  ['Be-Tonarten und Arpeggien, zwei Oktaven', () => pick([() => major([-1, -2, -3, -4, -5], { oct: 2, unit: .5, bpm: 69 }), () => arpSong(pick(['C', 'D', 'Eb', 'F#', 'Am', 'Cm', 'Ab', 'Bb', 'Em', 'Bbm']), { oct: 2, unit: .5, bpm: 66 })])()], ['Moll, zwei Oktaven', () => minor([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4], pick(['harm', 'mel']), { oct: 2, unit: .5, bpm: 76 })], ['Alle Tonarten, Sechzehntel', () => pick([() => major([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6], { oct: 2, unit: .25, bpm: 66 }), () => arpSong(pick(['G7', 'C7', 'D7', 'Bdim7']), { oct: 2, unit: .5, bpm: 72 })])()]];
const gq = (n, ...kinds) => ({ t: 'gq', n, kinds }), ch = (n, l) => ({ t: 'chords', n, list: l.split(' ') });
const HARM = [null, ['Halbton und Ganzton', () => gq(8, 'halb')], ['Abstände bis zur Quinte', () => gq(8, ['zahl', { max: 4 }], ['zahl', { max: 4, bass: true }])], ['Abstände bis zur Oktave', () => gq(8, ['zahl', { max: 7 }], ['zahl', { max: 7, bass: true }])], ['Erste Dreiklänge', () => pick([gq(8, ['dreiklang', { pool: ['C', 'F', 'G', 'Am'] }]), ch(8, 'C F G Am')])],
  ['Dur und Moll', () => pick([gq(8, 'durmoll', 'toene'), ch(10, 'C Cm F Fm G Gm Am Dm Em')])], ['I, IV und V', () => gq(8, ['stufe', { max: 1 }])], ['Vorzeichen bis zwei', () => gq(8, ['vorz', { max: 2 }], ['zaehlen', { max: 2 }])], ['Intervalle genau', () => gq(8, ['intervall', { pool: [1, 2, 3, 4, 5, 7, 12] }])], ['Quintenzirkel', () => gq(10, ['vorz', { max: 4 }], ['zaehlen', { max: 4 }])],
  ['Paralleltonarten', () => pick([gq(8, ['parallel', { max: 4 }], ['vorz', { max: 4, minor: true }]), ch(10, 'Am Em Bm Dm Gm Cm Fm F#m')])], ['Umkehrungen', () => gq(8, 'umkehrung', ['dreiklang', { inv: true }])], ['Septakkorde', () => pick([gq(8, 'septtyp', 'loesung'), ch(10, 'G7 C7 D7 A7 E7 F7 Bb7 Cmaj7 Fmaj7 Dm7 Am7')])],
  ['Stufen und Funktionen', () => gq(8, ['stufe', { max: 4, deg: [2, 3, 4, 5, 6], minor: true }], 'funktion')], ['ii V I in allen Tonarten', () => pick([gq(8, ['zwei51', { max: 5 }]), ch(12, 'Dm7 G7 Cmaj7 Gm7 C7 Fmaj7 Cm7 F7 Bbmaj7 Am7 D7 Gmaj7')])], ['Modi und alle Vorzeichen', () => gq(10, 'modus', ['vorz', { max: 6, minor: true }], 'intervall')], ['Zwischendominanten und Ersatz', () => gq(10, 'zwischen', 'tritonus', ['zwei51', { max: 5 }])]];
const ec = (notes, len, n, leap) => ({ t: 'echo', notes, len, n, leap });
const EAR = [null, ['Höher oder tiefer', () => gq(8, 'h-hoeher')], ['Drei Töne nachspielen', () => ec(C5.slice(0, 3), 3, 4)], ['Fünf Töne im Ohr', () => ec(C5, 3, 5)], ['Vier Töne nachspielen', () => ec(C5, 4, 4)], ['Dur oder Moll', () => gq(8, 'h-akkord')], ['Erste Intervalle', () => gq(8, ['h-intervall', { pool: [2, 4, 7, 12] }])], ['Intervalle bis zur Oktave', () => gq(8, ['h-intervall', { pool: [2, 3, 4, 5, 7, 9, 12] }])], ['Vier Dreiklänge', () => gq(8, ['h-akkord', { pool: ['', 'm', 'dim', 'aug'] }])],
  ['Fünf Töne, ganze Oktave', () => ec(OCT, 5, 4)], ['Schlüsse erkennen', () => gq(8, 'h-schluss')], ['Alle Intervalle, auch abwärts', () => gq(8, ['h-intervall', { pool: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], down: true }])], ['Septakkorde hören', () => gq(8, ['h-akkord', { pool: ['7', 'maj7', 'm7', 'm7b5'] }])], ['Akkordfolgen', () => gq(6, 'h-folge')], ['Sechs Töne mit Sprüngen', () => ec(OCT, 6, 4, true)], ['Tonleitern und Modi', () => gq(8, ['h-leiter', { pool: ['dur', 'moll', 'harm', 'mel', 'dorisch', 'phrygisch', 'lydisch', 'mixo'] }])], ['Alles gemischt', () => pick([gq(10, ['h-intervall', { pool: [1, 3, 6, 8, 10, 11], down: true }], ['h-akkord', { pool: ['7', 'maj7', 'm7', 'm7b5', 'dim', 'aug'] }], 'h-folge', 'h-bass'), ec(['a3', 'b3', 'c4', 'd4', 'e4', 'f4', 'g#4', 'a4'], 7, 3, true)])]];
const RHY = ['', 'Viertel und Halbe', 'Halbe und Ganze', 'Achtel', 'Pausen im Dreivierteltakt', 'Punktierte', 'Pausen auf dem Schlag', 'Sechzehntel', 'Sechsachteltakt', 'Sechzehntel gemischt', 'Synkopen', 'Triolen', 'Punktierte Achtel', 'Versetzte Schläge', 'Triolen gegen Sechzehntel', 'Fünfvierteltakt', 'Alles gemischt'];
const jam = (title, text, prog, scale, o) => ({ t: 'jam', title, text, prog: prog.split(' '), scale, ...o }), BL = 'C7 C7 C7 C7 F7 F7 C7 C7 G7 F7 C7 C7';
const FREE = [null, ['Fragen und Antworten', jam('Frage und Antwort', 'Spiel zwei Takte, dann lass zwei Takte Pause.', 'C F C G', ['c', 'pentadur'], { bpm: 76, tips: ['Zwei Takte spielen, zwei zuhören'] })], ['Vier Pop-Akkorde', jam('Pop in C', 'Erfinde ein kurzes Motiv und wiederhole es.', 'C G Am F', ['c', 'pentadur'], { bpm: 84, tips: ['Motiv erfinden', 'Motiv wiederholen', 'Motiv verändern'] })], ['Nachdenklich in a-Moll', jam('Am Fenster', 'Lange Töne, viel Luft.', 'Am F C G', ['a', 'pentamoll'], { bpm: 72, tips: ['Nur lange Töne', 'Ein großer Bogen'] })], ['Blues mit drei Tönen', jam('Drei-Ton-Blues', 'C, Es und F reichen völlig.', BL, ['c', 'blues'], { bpm: 92, style: 'blues', rounds: 2, tips: ['Nur C, Es und F', 'Jetzt mit Fis und G'] })],
  ['Blues mit Geschichte', jam('Blues erzählen', 'Vier Takte Frage, vier Takte Frage, vier Takte Antwort.', BL, ['c', 'blues'], { bpm: 108, style: 'blues', rounds: 2, tips: ['Wiederhole deine Frage', 'Gib eine neue Antwort'] })], ['Dorisch schweben', jam('Zwei Akkorde', 'Lass die sechste Stufe leuchten.', 'Dm7 G7', ['d', 'dorisch'], { bpm: 88, style: 'swing', rounds: 6 })], ['Zielton Terz', jam('Terz auf der Eins', 'Triff bei jedem Akkord zuerst eine kräftig gefärbte Taste.', 'Dm7 G7 Cmaj7 Cmaj7', ['c', 'dur'], { bpm: 80, style: 'swing', rounds: 4 })], ['Unterwegs in F und B', jam('Zwei Tonarten', 'Die Formel wandert. Du wanderst mit.', 'Gm7 C7 Fmaj7 Fmaj7 Cm7 F7 Bbmaj7 Bbmaj7', ['f', 'dur'], { bpm: 88, style: 'swing', rounds: 3 })]];
export const SKILLS = [
  { id: 'blatt', title: 'Blattspiel', text: 'Neue Noten sofort spielen', need: 'blatt1', max: 16, name: (l) => ['', 'Schritte in C', 'Kleine Sprünge', 'Achtel und Dreiertakt', 'Hände abwechselnd', 'Beide Hände, ruhig', 'C, G und F mit Achteln', 'Größerer Umfang, erstes Moll', 'Begleitmuster', 'Sechsachtel, Sechzehntel', 'Alberti-Bass', 'Synkopen, vier Vorzeichen', 'Zwölf Takte', 'Triolen, Fünfvierteltakt', 'Fünf Vorzeichen', 'Ganze Seiten', 'Alle Tonarten'][l], make: (lv) => ({ t: 'sight', lv, solo: true }) },
  { id: 'technik', title: 'Technik', text: 'Tonleitern, Arpeggien, Geläufigkeit', need: 'fg', max: 16, name: (l) => TECH[l][0], make: (lv) => play(TECH[lv][1]()) },
  { id: 'harmonie', title: 'Harmonie', text: 'Akkorde und Tonarten verstehen', need: 'ganzhalb', max: 16, name: (l) => HARM[l][0], make: (lv) => HARM[lv][1]() },
  { id: 'gehoer', title: 'Gehör', text: 'Hören, erkennen, nachspielen', need: 'ohr1', max: 16, name: (l) => EAR[l][0], make: (lv) => EAR[lv][1]() },
  { id: 'rhythmus', title: 'Rhythmus', text: 'Fest im Takt, auch wenn es wild wird', need: 'werte', max: 16, name: (l) => RHY[l], make: (lv) => rhythmStep(lv) },
  { id: 'frei', title: 'Freies Spiel', text: 'Improvisieren mit Begleitband', need: 'stufen1', max: 8, name: (l) => FREE[l][0], make: (lv) => FREE[lv][1] },
];
export const skillById = (id) => SKILLS.find((s) => s.id === id);
export const skillOf = (id) => (store.d.skills[id] ||= { lv: 1, ok: 0, bad: 0, day: '' });
/** Prüfung geschafft? Im Schnitt 75 %, und das Schlussstück mindestens 60 %. teile: [Name, Wert, Lied] */
export const bestanden = (teile) => { const v = teile.map((t) => t[1]), lied = teile.filter((t) => t[2]).at(-1); return !!v.length && v.reduce((a, b) => a + b, 0) / v.length >= .75 && (!lied || lied[1] >= .6); };
export const lessonDone = (id) => !!store.d.lessons[id] || (LESSONS.find((l) => l.id === id)?.stage ?? 99) < store.d.passed;
/** So weit darf eine Leiter dem Lernpfad vorauslaufen */
export const capOf = (id) => (store.d.settings.unlock ? skillById(id).max : id === 'frei' ? Math.min(skillById(id).max, Math.ceil(stageNow() / 2)) : Math.min(skillById(id).max, stageNow() + (id === 'gehoer' || id === 'harmonie' ? 1 : 0)));
/** Ergebnis werten: zweimal ab 85 % hebt eine Stufe, zweimal unter 50 % senkt sie. leer: es wurde gar nicht gespielt, dann ändert sich nichts */
export function rateSkill(id, score, leer = false) {
  const s = skillOf(id), k = skillById(id), before = s.lv; s.day = dayKey();
  if (leer) return { up: false, down: false, lv: s.lv, ok: s.ok, wait: false };
  if (score === null || score >= .85) { s.ok++; s.bad = 0; } else if (score < .5) { s.bad++; s.ok = 0; }
  if (s.ok >= 2) { s.ok = 0; if (s.lv < k.max && s.lv >= capOf(id)) s.wait = true; else if (s.lv < k.max) { s.lv++; s.wait = false; } else s.top = true; } else if (s.bad >= 2) { s.bad = 0; if (s.lv > 1) s.lv--; }
  s.best = Math.max(s.best || 1, s.lv); store.save(); return { up: s.lv > before, down: s.lv < before, lv: s.lv, ok: s.ok, wait: !!s.wait && s.lv >= capOf(id) && s.lv < k.max };
}

// ——— Punkte und Spieler-Level
export const need = (lv) => 30 * lv * (lv - 1);
export const levelFor = (xp) => Math.floor((1 + Math.sqrt(1 + (4 * xp) / 30)) / 2 + 1e-9);
const RANK = [[50, 'Meisterhand'], [40, 'Große Bühne'], [30, 'Eigener Klang'], [20, 'Fester Takt'], [15, 'Volle Akkorde'], [10, 'Klare Melodien'], [5, 'Flinke Finger'], [1, 'Tastenentdecker']];
export const rank = (lv) => RANK.find(([n]) => lv >= n)[1];
export const THEMES = [['salbei', 'Salbei', 1, '#a9c9a4'], ['mint', 'Minze', 5, '#93c4ba'], ['himmel', 'Himmel', 10, '#a3c0db'], ['rosa', 'Rosé', 15, '#e0b3b3'], ['flieder', 'Flieder', 20, '#c4b4d8'], ['orange', 'Apricot', 30, '#ebbd94']];
/** Punkte gutschreiben. what verhindert, dass dieselbe Aufgabe am selben Tag immer voll zählt */
export function award(points, what) {
  const d = store.d, k = dayKey(), before = levelFor(d.xp); if (d.did?.day !== k) d.did = { day: k, n: {} };
  if (what) { const n = d.did.n[what] || 0; d.did.n[what] = n + 1; points = n > 2 ? 2 : points / (1 + n); }
  points = Math.max(1, Math.round(points)); d.xp += points; d.xpDays[k] = (d.xpDays[k] || 0) + points; store.save();
  const lv = levelFor(d.xp); return { points, lv, up: lv > before, theme: THEMES.find((t) => t[2] > before && t[2] <= lv) };
}
export const xpBar = () => { const lv = levelFor(store.d.xp), a = need(lv), b = need(lv + 1); return { lv, now: store.d.xp - a, of: b - a, part: (store.d.xp - a) / (b - a) }; };

// ——— Tagesplan: mischt neue Lektion, schwächste Fähigkeiten und Lieder zum Auffrischen
export const openLessons = () => LESSONS.filter((l) => l.stage >= store.d.passed && !store.d.lessons[l.id]);
export const nextLesson = () => openLessons()[0];
const age = (day) => (day ? Math.round((new Date(dayKey() + 'T12:00') - new Date(day + 'T12:00')) / 864e5) : 6);
/** Wie viele gelernte Lieder warten aufs Auffrischen? */
export const dueSongs = () => Object.entries(store.d.songs).filter(([id, s]) => s.due && s.due <= dayKey() && s.day !== dayKey() && songById(id)).length;
/** Schwach geschaffte Lektion, die nach zwei Tagen noch einmal kommt */
const redo = () => Object.entries(store.d.redo).find(([id, day]) => day <= dayKey() && store.d.lessons[id] && LESSONS.some((l) => l.id === id))?.[0];
export const dueSong = (not) => Object.entries(store.d.songs).filter(([id, s]) => id !== not && s.due && s.due <= dayKey() && songById(id)).sort((a, b) => (a[1].due < b[1].due ? -1 : 1))[0]?.[0] || Object.entries(store.d.songs).filter(([id, s]) => id !== not && s.stars < 3 && s.day !== dayKey() && songById(id)).sort((a, b) => (a[1].day < b[1].day ? -1 : 1))[0]?.[0];
export function plan() {
  const d = store.d; if (d.plan) d.plan.items = d.plan.items.filter((i) => ((i.k !== 'song' && i.k !== 'part') || songById(i.id)) && (i.k !== 'spot' || (songById(i.spot.id) && i.spot.b < compile(songById(i.spot.id)).bars))); if (d.plan?.day === dayKey() && d.plan.goal === d.settings.goal) return joinPart(d.plan);
  const g = d.settings.goal, n = g <= 5 ? 2 : g <= 10 ? 3 : g <= 15 ? 4 : g <= 20 ? 5 : 6, items = [], part = activePlan(songById, compile), song = dueSong(part), ready = SKILLS.filter((s) => lessonDone(s.need));
  const avg = ready.reduce((a, s) => a + skillOf(s.id).lv / s.max, 0) / (ready.length || 1);
  const sorted = ready.map((s) => ({ id: s.id, w: age(skillOf(s.id).day) + (avg - skillOf(s.id).lv / s.max) * 20 + (s.id === 'blatt' ? .5 : 0) - (s.id === 'frei' ? 1.5 : 0) - (skillOf(s.id).wait && skillOf(s.id).lv >= capOf(s.id) ? 3.5 : 0) + (skillOf(s.id).day ? 0 : 9) })).sort((a, b) => b.w - a.w);
  const les = nextLesson() ? 1 : 0, spot0 = (d.spots || []).find((x) => x.due <= dayKey() && songById(x.id) && x.b < compile(songById(x.id)).bars), both = n - (part ? 1 : 0) > 3, odd = new Date(dayKey() + 'T12:00').getDate() % 2, rep = song && n > (part ? 3 : 2) && (both || !spot0 || odd) ? 1 : 0, spot = rep && !both ? null : spot0, again = redo(), sk = sorted.slice(0, Math.max(0, n - les - rep - (spot ? 1 : 0) - (part ? 1 : 0))).map((s) => ({ k: 'skill', id: s.id }));
  const warm = sk.findIndex((s) => s.id === 'technik'); if (warm > 0) sk.unshift(...sk.splice(warm, 1));
  // Nach einer längeren Pause heute nur Bekanntes
  const gap = breakDays(), known = Object.entries(d.songs).filter(([id, s]) => id !== part && s.stars && songById(id)).sort((a, b) => b[1].stars - a[1].stars || (a[1].due || '').localeCompare(b[1].due || '')).map(([id]) => id);
  const back = d.plan?.day === dayKey() ? d.plan.back : gap >= 5 && gap;
  if (back && known.length > 1) { const easy = ready.filter((x) => skillOf(x.id).day).sort((a, b) => skillOf(b.id).lv / b.max - skillOf(a.id).lv / a.max)[0]; items.push({ k: 'song', id: known[0] }, ...(easy ? [{ k: 'skill', id: easy.id }] : []), ...(part ? [{ k: 'part', id: part }] : []), ...(n > 2 ? [{ k: 'song', id: known[1] }] : [])); } else {
  if (sk.length) items.push(sk.shift()); if (part) items.push({ k: 'part', id: part }); if (les) items.push(again ? { k: 'again', id: again } : { k: 'lesson' }); if (spot) items.push({ k: 'spot', id: spot.id + ':' + spot.a, spot }); items.push(...sk); if (rep) items.push({ k: 'song', id: song });
  const openL = LESSONS.filter((l) => l.stage >= d.passed && !d.lessons[l.id]).length; while (items.length < Math.min(n, 3) && items.filter((i) => i.k === 'lesson').length < openL) items.push({ k: 'lesson' });
  }
  // Tagesziel geändert: Erledigtes bleibt erledigt. Lektionen haben keine Kennung, darum zählt ihre Anzahl
  if (d.plan?.day === dayKey()) { const old = d.plan.items.filter((i) => i.done), did = old.filter((o) => o.k === 'lesson').length; let les2 = 0; const rest = items.filter((i) => (i.k === 'lesson' ? ++les2 > did : !old.some((o) => o.k === i.k && o.id === i.id))); items.length = 0; items.push(...old, ...rest.slice(0, Math.max(0, n - old.length))); }
  d.plan = { day: dayKey(), goal: g, items, bonus: d.plan?.day === dayKey() && d.plan.bonus, ...(back && known.length > 1 ? { back } : {}) }; store.save(); return d.plan;
}
/** Heute einen Übeplan begonnen: Er kommt gleich in den Tagesplan, statt eines noch offenen Blocks */
function joinPart(p) {
  if (p.items.some((i) => i.k === 'part')) return p; const id = activePlan(songById, compile); if (!id) return p;
  const same = p.items.findIndex((i) => !i.done && i.k === 'song' && i.id === id), at = same >= 0 ? same : p.items.findIndex((i) => !i.done && i.k === 'song'), k = at >= 0 ? at : p.items.findLastIndex((i) => !i.done && i.k === 'skill'), it = { k: 'part', id };
  if (k >= 0) p.items[k] = it; else if (p.items.some((i) => !i.done)) p.items.push(it); else return p; store.save(); return p;
}
/** Block abhaken; true, wenn damit alles erledigt ist (einmal am Tag) */
export function tick(k, id) {
  const p = plan(), x = p.items.find((i) => !i.done && i.k === k && (k === 'lesson' || i.id === id)); if (!x) return false; x.done = true; if (k === 'lesson' && id) x.name = id; store.save();
  if (p.items.every((i) => i.done) && !p.bonus) { p.bonus = true; store.save(); return true; } return false;
}
/** Den ersten offenen Block aus der Liste abhaken: [[Art, id], …]. Nie zwei auf einmal */
export function tickAny(...l) { const p = plan(), x = l.find(([k, id]) => p.items.some((i) => !i.done && i.k === k && (k === 'lesson' || i.id === id))); return x ? tick(...x) : false; }
/** Lied einplanen: je sicherer, desto später kommt es wieder */
export function schedule(s, before, acc = 1) { if (before === dayKey() && s.due > before) return; // einmal am Tag reicht
  s.gap = s.stars < 2 ? 2 : acc < .7 ? Math.max(1, Math.round((s.gap || 1) / 2)) : acc < .85 ? s.gap || 1 : Math.min(60, Math.round((s.gap || 1) * 2)); const t = daysAgo(-s.gap); s.due = dayKey(t); }
// ——— Tagesaufgaben: drei kleine Extras, jeden Tag andere
const Q = (k) => store.d.quest?.day === dayKey() ? store.d.quest.n[k] || 0 : 0;
const QUESTS = {
  xp: { get t() { return `${this.n} Punkte sammeln`; }, get n() { return Math.max(80, store.d.settings.goal * 15); }, v: () => store.d.xpDays[dayKey()] || 0 }, min: { t: 'Dein Tagesziel schaffen', n: 1, v: () => (minutesOn(new Date()) >= store.d.settings.goal ? 1 : 0) },
  song: { t: 'Ein Lied im Takt, 80 % getroffen', n: 1, v: () => Q('song'), ok: () => lessonDone('cde') }, clean: { t: 'Ein Durchgang ganz ohne Fehler', n: 1, v: () => Q('clean') },
  skill: { t: 'Zwei Runden bei den Fähigkeiten', n: 2, v: () => Q('skill'), ok: () => lessonDone('fg') }, spot: { t: 'Eine schwere Stelle reparieren', n: 1, v: () => Q('spot'), ok: () => (store.d.spots || []).length > 0 },
  wache: { t: 'Das Ständchen auf der Karte spielen', n: 1, v: () => Q('wache'), ok: () => { const u = staendchen(); return !!u && !u.ok; } },
  jagd: { t: '15 Noten bei der Notenjagd fangen', n: 15, v: () => Q('jagd'), ok: () => lessonDone('lesen5') },
  read: { t: '15 Noten richtig lesen', n: 15, v: () => Q('read'), ok: () => lessonDone('lesen5') }, lesson: { t: 'Eine neue Lektion schaffen', n: 1, v: () => Q('lesson'), ok: () => !!nextLesson() },
};
export function quests() {
  const d = store.d, k = dayKey(); if (d.quest?.day !== k) d.quest = { day: k, n: {}, done: [] };
  if (!d.quest.ids) { let h = [...k].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); const pool = Object.keys(QUESTS).filter((x) => !QUESTS[x].ok || QUESTS[x].ok()), out = []; while (out.length < 3 && pool.length) { h = (h * 1103515245 + 12345) >>> 0; out.push(pool.splice((h >>> 8) % pool.length, 1)[0]); } d.quest.ids = out; }
  return d.quest.ids.map((id) => ({ id, t: QUESTS[id].t, n: QUESTS[id].n, v: Math.min(QUESTS[id].n, QUESTS[id].v()), done: d.quest.done.includes(id) }));
}
/** Frisch erfüllte Aufgaben abhaken: [[Punkte, Name], …] */
export function questsDone() {
  const out = quests().filter((q) => !q.done && q.v >= q.n); out.forEach((q) => store.d.quest.done.push(q.id));
  const l = out.map((q) => [15, q.t]); if (out.length && store.d.quest.done.length === 3) l.push([30, 'Alle drei Tagesaufgaben']); return l;
}
/** Weg zum Wunschlied: Lektionen bis zum Ziel */
export const GOALS = [['jingle', 'Jingle Bells mit Bass'], ['geburtstag', 'Happy Birthday'], ['elise', 'Für Elise'], ['blaumontag', 'Einen eigenen Blues'], ['korobeiniki', 'Korobeiniki'], ['entertainer', 'The Entertainer'], ['turca', 'Mozart: Alla turca'], ['lichtjahre', 'Lichtjahre, wie im Kino'], ['mondschein', 'Die Mondschein\u00adsonate'], ['horizont', 'Am Horizont, großes Kino']];
export function goalWay() {
  const w = store.d.goal?.startsWith('own-') && songById(store.d.goal);
  if (w) { const to = Math.min(16, hardness(w)); return { title: w.title, id: w.id, left: LESSONS.filter((x) => x.stage < to && x.stage >= store.d.passed && !store.d.lessons[x.id]).length }; }
  const g = GOALS.find((x) => x[0] === store.d.goal); if (!g) return null; const l = LESSONS.find((x) => x.steps.some((s) => s.song === g[0])); if (!l) return null;
  return { title: g[1], id: g[0], left: LESSONS.filter((x) => x.index <= l.index && x.stage >= store.d.passed && !store.d.lessons[x.id]).length };
}
/** Was heute neu dazukam, für den Abschluss des Tages */
export function fresh(what) { const k = dayKey(); if (store.d.neu?.day !== k) store.d.neu = { day: k, l: [] }; if (!store.d.neu.l.includes(what)) store.d.neu.l.push(what); }
export const freshToday = () => (store.d.neu?.day === dayKey() ? store.d.neu.l : []);
export const lastDay = () => Object.keys(store.d.days).filter((k) => store.d.days[k] >= 60 && k !== dayKey()).sort().pop();
export const breakDays = () => { const l = lastDay(); return l ? Math.round((new Date(dayKey() + 'T12:00') - new Date(l + 'T12:00')) / 864e5) - 1 : 0; };
export const SOUNDS = [['fluegel', 'Flügel', 1], ['spieluhr', 'Spieluhr', 3], ['epiano', 'E-Piano', 7], ['orgel', 'Orgel', 12], ['cembalo', 'Cembalo', 17]];
export const stageNow = () => Math.min(16, store.d.passed + 1);
