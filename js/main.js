// Bildschirme und Navigation
import { LOOKS, lookOf, wear } from './look.js';
import { store, addSeconds, minutesOn, daysAgo, streak, strength, dayKey, BADGES, newBadges, bump } from './store.js';
import { SKILLS, skillById, skillOf, rateSkill, bestanden, lessonDone, award, xpBar, rank, THEMES, SOUNDS, GOALS, levelFor, plan, tick, tickAny, schedule, nextLesson, openLessons, stageNow, quests, questsDone, goalWay, fresh, freshToday, breakDays, dueSong, dueSongs } from './game.js';
import { takes, dropTake, dropTakes } from './concert.js';
import { importScore } from './import.js';
import { STAGES, LESSONS } from './course.js';
import { SONGS, ETUDES, songById, own, forget, TAGS, inTag, isXmas, findSongs, hardText } from './songs.js';
import { handView, handPage, canShow } from './handbild.js';
import { scaleSong } from './gen.js';
import { runStep, practise, spotStep, shuffle } from './steps.js';
import { input } from './input.js';
import { audio, playNote, now, stopAll, chime, warm, setSound, clap } from './audio.js';
import { Keys } from './keys.js';
import { snippet, fit, redraw } from './draw.js';
import { bandPage } from './begleiten.js';
import { styleFor } from './band.js';
import { duellPage } from './duell.js';
import { duoPage, canDuo } from './vier.js';
import { circlePage } from './zirkel.js';
import { printSheet, blankSheet } from './druck.js';
import { freePlay } from './frei.js';
import { filmPage } from './film.js';
import { hearPage, recordPage, isAudio } from './hoeren.js';
import { keepTape, tape, dropTape, drafts } from './original.js';
import { einmessen, bericht } from './klang.js';
import { midi, nameOf, nameP, spell, compile, write, chordTones, chordName, symText, scaleTones, rootP, QUAL, MODES, symbolStyle } from './theory.js';
import { drawSheet } from './train.js';
import { partsPage, planText, stepText } from './etappen.js';
import { nextUp, sections, overview, carry } from './parts.js';
import { editChart, moveChart } from './blatt.js';
import { needPage, needText, warmRun } from './bedarf.js';
import { ready, rungs, nextRung } from './leiter.js';
import { TEXTE } from './texte.js';
import { give, pieceFile, pack, unpack } from './teilen.js';
import { loop } from './schleife.js';
import { head, edit } from './editor.js';
import { shift, easiest, keyAfter } from './arrange.js';
import { install, installApp, isApp, inApp, isIOS, isAndroid, metronome, lexicon, weekRecap } from './extra.js';
import { toni, track, confetti, countUp, tiles, fanfare, streakScreen, cast, HEROES } from './fx.js';
import { weltkarte } from './welt.js';
import { staendchen, gespielt, aufgaben, gruss } from './staendchen.js';
import { einrichten, links, instrument, passt } from './links.js';
import { haltungPage } from './haltung.js';
import { fies, boss, enthuellt, power, bar, fight, freed, held, klavier, neue } from './boss.js';
import { story, wecken, spur, heftNach, regal } from './story.js';
import { klein } from './comic.js';
import { icon, stars, esc, toast, sheet, hush, speak, wake, leave, onLeave } from './ui.js';

const app = document.getElementById('app');
let tab = 'lernen', busy = false;
const $ = (s, r = app) => r.querySelector(s), $$ = (s, r = app) => [...r.querySelectorAll(s)];
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;

// Übezeit: zählt nur, solange wirklich etwas passiert
setInterval(() => { if (busy && !document.hidden && now() - input.lastActive < 40) { addSeconds(5); sitting.add(5); } }, 5000);
// Pause: nach 25 Minuten am Stück einmal ans Lockern erinnern. Zehn Minuten ohne Spielen setzen die Zeit zurück
const sitting = { s: 0, last: 0, add(n, t = Date.now()) { if (t - this.last > 6e5) this.s = 0; this.last = t; this.s += n; }, due() { return this.s >= 1500; } };

const TABS = [['lernen', 'Lernen', 'path'], ['lieder', 'Lieder', 'note'], ['ueben', 'Training', 'target'], ['ich', 'Ich', 'me']];
const rolle = {}; let ruhe = 0;
function shell(html) {
  busy = false; micOk(); leave(); wake(false); input.clear(); stopAll(); hush();
  app.className = 'home ' + tab;
  app.innerHTML = `<div class="view">${html}</div><nav>${TABS.map(([id, t, i]) => `<button data-t="${id}" ${id === tab ? 'aria-current="page"' : ''}>${icon(i)}<span>${t}</span></button>`).join('')}</nav>`;
  $$('nav button').forEach((b) => (b.onclick = () => { tab = b.dataset.t; delete rolle[tab]; render(); }));
  // Auf den Startseiten hört niemand zu: Nach einer halben Minute geht das Mikrofon aus und kommt mit der nächsten Übung wieder
  clearTimeout(ruhe); ruhe = setTimeout(() => app.classList.contains('home') && input.stopMic(), 120000);
  // Zurück aus einer Übung: dort weiter, wo man war
  const v = $('.view'), t = tab; if (t === 'ueben' || t === 'ich') { v.scrollTop = rolle[t] || 0; v.onscroll = () => (rolle[t] = v.scrollTop); }
}
const render = () => ({ lernen, lieder, ueben, ich }[tab]());

/** Vollbild-Aktivität öffnen; Tasten/Mikro werden vorher gestartet */
/** mic: false für Seiten, die nicht zuhören. Dann wird auch nicht nach dem Mikrofon gefragt */
async function activity(fn, mic = true) {
  leave(); audio(); busy = true; input.lastActive = now(); wake(true);
  app.className = 'full'; app.innerHTML = '<div class="screen"></div>';
  // Fragt der Browser erst nach Mikrofon oder Keyboard, bleibt der Bildschirm nicht leer
  const da = $('.screen'), warte = setTimeout(() => { if (!da.isConnected) return; da.innerHTML = `<header class="top"><button class="ic" aria-label="Abbrechen">${icon('close')}</button></header><div class="step"><div class="txt big"><h2>Einen Moment</h2><p>${input.mode === 'midi' ? 'Ich suche dein Keyboard. Erlaube MIDI, wenn der Browser fragt.' : 'Erlaube das Mikrofon, wenn der Browser fragt. Der Ton bleibt auf deinem Gerät.'}</p></div></div>`; $('.ic', da).onclick = () => { wake(false); render(); }; }, 600);
  const ok = (!mic && input.mode === 'mic') || await input.ensure(); clearTimeout(warte);
  if (!da.isConnected) { if (app.classList.contains('home')) input.stopMic(); return; } // abgebrochen, bevor die Erlaubnis kam
  da.innerHTML = '';
  if (!ok) toast(input.mode === 'mic' ? 'Mikrofon ist nicht freigegeben. Du kannst auf dem Bildschirm spielen.' : 'Kein MIDI-Keyboard gefunden. Du kannst auf dem Bildschirm spielen.');
  let gone = false; const exit = () => { if (gone) return; gone = true; stopAll(); wake(false); render(); };
  const sc = $('.screen'); sc.run = track(sc); sc.t0 = now(); fn(sc, exit);
}

// ——— Belohnung: Punkte, Level, Abzeichen auf den Ergebnisseiten
// Was nach dem Ergebnis noch gefeiert wird: Level, Aufgaben, Abzeichen
const later = { up: null, done: [] };
function reward(points, what, plus = []) {
  const all = [[points, what], ...plus].map(([p, w]) => award(p, w)), qd = questsDone(); all.push(...qd.map(([p]) => award(p))); const sum = all.reduce((a, x) => a + x.points, 0), up = all.find((x) => x.up), th = all.find((x) => x.theme)?.theme, x = xpBar(), b = newBadges();
  if (up) later.up = [x.lv, th || later.up?.[1]]; later.done.push(...qd.map(([p, t]) => [icon('check'), t, `+${p} Punkte`]), ...b.map((q) => [icon(q.pic), q.title, q.text]));
  reward.sum = sum;
  return `<div class="gain"><div class="xp"><i style="width:${x.part * 100}%"></i></div><span>Level ${x.lv}, noch ${x.of - x.now} bis Level ${x.lv + 1}</span></div>`;
}
/** Mehrere Lektionen im Plan: jede steht für die nächste, die noch offen ist */
const lessonOf = (i) => openLessons()[Math.max(0, plan().items.filter((x) => x.k === 'lesson' && !x.done).indexOf(i))];
const stepAt = (l) => (l && store.d.resume[l.id]?.i < l.steps.length ? store.d.resume[l.id].i : 0);
const blockName = (i) => (i.k === 'again' ? LESSONS.find((l) => l.id === i.id).title : i.k === 'lesson' ? (i.done ? i.name : lessonOf(i)?.title) || 'Lektion' : i.k === 'song' || i.k === 'spot' || i.k === 'part' ? esc(songById(i.spot?.id || i.id)?.title || 'Lied') : skillById(i.id).title);
const blockSub = (i) => (i.k === 'again' ? 'Noch einmal, dann sitzt es' : i.k === 'lesson' ? (stepAt(lessonOf(i)) ? `Weiter bei Schritt ${stepAt(lessonOf(i)) + 1} von ${lessonOf(i).steps.length}` : 'Neue Lektion') : i.k === 'spot' ? `Schwere Stelle, Takt ${i.spot.a + 1}${i.spot.b > i.spot.a ? ' und ' + (i.spot.b + 1) : ''}` : i.k === 'song' ? 'Lied auffrischen' : i.k === 'part' ? stepText(nextUp(songById(i.id), compile(songById(i.id)))) : skillById(i.id).name(skillOf(i.id).lv));
function startBlock(i) { if (i.k === 'again') return lesson(LESSONS.find((l) => l.id === i.id)); if (i.k === 'lesson') { const n = nextLesson(); return n ? lesson(n) : render(); } if (i.k === 'spot') return spotRun(i); if (i.k === 'part') return parts(songById(i.id), render); if (i.k === 'song') return songById(i.id) ? songPage(songById(i.id)) : render(); return skillRun(i.id); }
/** Übeplan eines Stücks öffnen */
const tools = { activity, closing, reward, sum: () => reward.sum, idle: () => { busy = false; wake(false); } }, sized = (song) => (song.small && store.d.settings.small ? smallOf(song) : song);
/** Stückseite mit dem aktuellen Stand; gibt es das Stück nicht mehr, eine Ebene zurück */
const reopen = (id, back) => { const s = songById(id); s ? songPage(s, back) : back(); };
const parts = (song, back, home = back) => partsPage({ ...tools, app, song, play: sized(song), back, piece: () => reopen(song.id, home) });
/** Was ein Stück verlangt, mit Weg zur Lektion und zur Stelle */
const needH = (song, back) => ({ ...tools, app, song, play: sized(song), back, lesson: (l) => (open(l.index) ? lesson(l) : sheet(`<h2>${l.title}</h2><p>Diese Lektion wartet in Stufe ${l.stage + 1} auf dich. Du kannst trotzdem schon hineinschauen.</p><button class="btn" data-g>Jetzt ansehen</button>`, (q, close) => { $('[data-g]', q).onclick = () => { close(); lesson(l); }; })),
  hear: (bar) => placeRun(song, bar, 'listen', () => brauch(song, back)), spot: (bar) => placeRun(song, bar, 'wait', () => brauch(song, back)), other: (s, b) => songPage(s, b), rungs: async (g) => { await ready(); return rungs(g); } });
const brauch = (song, back) => needPage(needH(song, back));
/** Eine Stelle (bis zu zwei Takte) hören oder in Ruhe spielen */
const placeRun = (song, bar, mode, back) => activity(async (root) => {
  const box = Object.assign(document.createElement('div'), { className: 'step' }), to = Math.min(compile(song).bars - 1, bar + 1), out = () => { stopAll(); wake(false); back(); }, base = { song: sized(song), hands: song.r && song.l ? 'b' : song.r ? 'r' : 'l', view: 'help', from: bar, to }; root.append(box);
  if (mode === 'listen') { const { Player } = await import('./play.js'); return new Player(box, { ...base, mode, speed: .8, onExit: out, onEnd: out }); }
  await practise(box, { ...base, mode, speed: 1, flow: true }, { exit: out, onResult: (r) => { reward(6 * r.acc, 'o' + song.id + bar); return { points: reward.sum }; } }); if (root.isConnected) closing(box, out);
});
/** Knopf zum nächsten Block im Tagesplan */
const planNext = () => plan().items.find((i) => !i.done);
/** Schwere Stelle von neulich noch einmal in die Werkstatt */
function spotRun(i) {
  activity(async (root, exit) => {
    root.innerHTML = `<header class="top"><button class="ic" aria-label="Beenden">${icon('close')}</button><div class="pbar"><i></i></div><b class="combo"></b></header><div class="step"></div>`; $('.ic', root).onclick = exit;
    const box = $('.step', root), r = await spotStep(box, i.spot, { exit }); if (!root.isConnected) return;
    const gain = reward(20 * r.score, 'r' + i.id, tick('spot', i.id) ? [[40]] : []);
    box.className = 'step result'; box.innerHTML = `<div class="txt big mid">${toni(r.score === 1 ? 'jubel' : 'froh', 'hop')}<small>${esc(songById(i.spot.id).title)}</small><h2>${r.score === 1 ? 'Sitzt wieder' : 'Gut drangeblieben'}</h2><p>${r.score === 1 ? 'Je öfter sie klappt, desto seltener frage ich nach ihr.' : 'Ich zeige dir die Stelle morgen noch einmal.'}</p>${tiles([['Punkte', reward.sum, '', 'y']])}${gain}</div><div class="foot col"><button class="btn" data-e>Weiter</button></div>`;
    countUp(box); $('[data-e]', box).onclick = () => { stopAll(); closing(box, exit); };
  });
}
/** Wenig Zeit: eine kurze Runde, die gerade am meisten bringt */
function quick() {
  const spot = plan().items.find((i) => i.k === 'spot' && !i.done); if (spot) return spotRun(spot);
  if (!lessonDone('lesen5')) return lesson(nextLesson()); const pool = POOLS.filter(([, , need]) => !need || lessonDone(need)).pop();
  drillRun({ t: 'read', notes: pool[0].split(' '), n: 10 });
}
const look0 = () => { setSound(store.d.settings.sound); symbolStyle.intl = store.d.settings.symbols === 'intl'; };
/** Die erste Farbe gehört zum Aussehen, die anderen sind freigespielt */
const toneOf = (t, v) => (t === THEMES[0] && v.main ? [t[0], 'Rosa', t[2], v.sun] : t);
/** Gewählte Figur. Ohne Wahl passt sie zum Aussehen: Rosa heißt Melli */
const heldOf = (held, look) => held || (lookOf(look).main ? 'melli' : 'toni');
const theme = () => { look0(); cast(heldOf(store.d.settings.held, store.d.settings.look)); const v = wear(store.d.settings.look), t = toneOf(THEMES.find((q) => q[0] === store.d.settings.theme) || THEMES[0], v), s = document.documentElement.style; store.d.settings.theme = t[0]; s.setProperty('--sun', t[3]); s.setProperty('--sund', '#' + [1, 3, 5].map((i, k) => Math.round(parseInt(t[3].slice(i, i + 2), 16) * .66 + (v.main ? [parseInt(v.deep.slice(1, 3), 16), parseInt(v.deep.slice(3, 5), 16), parseInt(v.deep.slice(5), 16)] : [31, 58, 46])[k] * .34 * (v.main ? 1 : .6)).toString(16).padStart(2, '0')).join('')); };

// ——— Lernen: der Weg auf Notenlinien
const open = (i) => { const l = LESSONS[i], d = store.d; let k = i - 1; while (LESSONS[k]?.later && LESSONS[k].stage === l.stage && !d.lessons[LESSONS[k].id]) k--; const p = LESSONS[k]; return d.settings.unlock || !!d.resume[l.id] || l.exam || l.stage < d.passed || !!d.lessons[l.id] || (l.stage === d.passed && (!p || p.stage < l.stage || !!d.lessons[p.id])); };
function ring(v) { const c = 2 * Math.PI * 26; return `<svg class="ring" viewBox="0 0 64 64"><circle cx="32" cy="32" r="26"/><circle cx="32" cy="32" r="26" style="stroke-dasharray:${c * Math.min(1, v)} ${c}" class="v"/></svg>`; }
/** Bild auf dem Knopf: worum geht es hier vor allem? */
const kindOf = (l) => { const t = l.steps.map((s) => s.t), has = (...k) => t.some((x) => k.includes(x)); return l.exam ? 'crown' : l.quick ? 'bolt' : l.big ? 'star' : has('rhythm') ? 'drum' : has('ear', 'echo') || l.steps.some((s) => s.t === 'gq' && JSON.stringify(s.kinds).includes('"h-')) ? 'ear' : has('jam') ? 'wave' : has('chords') ? 'chord' : has('read', 'sight') ? 'eye' : has('play', 'listen') ? 'note' : 'path'; };
const SWING = [0, 46, 78, 46, 0, -46, -78, -46], ROW = 112;
const FACTS = ['Ein Klavier hat meistens 88 Tasten: 52 weiße und 36 schwarze.', 'Do, re, mi ist rund tausend Jahre alt. Ein Mönch nahm dafür die Anfangssilben aus einem lateinischen Lied. Nur das Do hieß damals noch Ut.', 'Viele Lieder haben ungefähr das Tempo eines ruhigen bis flotten Herzschlags.', 'Piano ist kurz für Pianoforte. Das heißt „leise und laut“, denn das konnte das Cembalo kaum.', 'Als Beethoven die Ode an die Freude schrieb, konnte er fast nichts mehr hören.', 'Hunderte Popsongs kommen mit denselben vier Akkorden aus.', '„Für Elise“ erschien erst 40 Jahre nach Beethovens Tod.', 'Unser H heißt auf Englisch B. Und unser B heißt dort B flat.', 'Die Saiten in einem Flügel ziehen zusammen mit rund 20 Tonnen.', 'Mozart dachte sich schon mit fünf Jahren kleine Stücke aus.', 'Ein Blues hat meistens zwölf Takte. Unzählige Songs teilen sich diese Form.', '„The Entertainer“ erschien 1902. Mehr als 70 Jahre später machte ein Film ihn noch einmal zum Hit.', 'Die tiefsten Töne im Klavier haben nur eine Saite, die hohen haben drei.', 'Gustav Mahler machte aus „Bruder Jakob“ einen Trauermarsch in Moll.', '„Take Five“ steht im Fünfvierteltakt und wurde trotzdem ein Welthit.', 'Beethoven nannte sein Stück nie Mondscheinsonate. Der Name kam erst nach seinem Tod.'];
let bounced = null; // gerade geschafft: der nächste Knopf hüpft
/** Fünf Notenlinien, die sich durch die Knöpfe schlängeln */
function staffLines(xs, ys, w, upTo) {
  const y = (i) => ys[i], line = (a, b, o) => { let p = `M${xs[a] + o} ${y(a)}`; for (let i = a; i < b; i++) p += `C${xs[i] + o} ${y(i) + 52} ${xs[i + 1] + o} ${y(i + 1) - 52} ${xs[i + 1] + o} ${y(i + 1)}`; return p; }, all = (a, b, c) => (b > a ? [-20, -10, 0, 10, 20].map((o) => `<path d="${line(a, b, o)}" class="${c}"/>`).join('') : '');
  return `<svg class="lines" width="${w}" height="${ys[ys.length - 1] + 60}" aria-hidden="true">${all(0, xs.length - 1, '')}${all(0, upTo, 'went')}</svg>`;
}
function stats() {
  const d = store.d, m = minutesOn(new Date()), g = d.settings.goal, s = streak(), x = xpBar(), u = staendchen(), not = u && !u.ok;
  return `<header class="stats"><button data-st="ich" aria-label="Level ${x.lv}"><b class="lvb">${x.lv}</b><span class="xp"><i style="width:${x.part * 100}%"></i></span></button><button data-st="streak" aria-label="${s ? `${plural(s, 'Übetag', 'Übetage')} in Serie` : 'Deine Übetage'}" class="${s ? 'lit' : ''}">${icon('flame')}${s ? `<b>${s}</b>` : ''}</button><button data-st="ueben" aria-label="${m} von ${g} Minuten heute" class="today">${ring(m / g)}<b>${m}</b><small>von ${g} Min.</small></button><button class="zurkarte ${not ? 'not' : ''}" aria-label="Weltkarte öffnen${not ? ', heute möchte jemand mit dir spielen' : ''}">${icon('map')}</button></header>`;
}
const alleTage = () => Object.values(store.d.days).filter((s) => s >= 60).length;
const weekOf = () => { const t = new Date(), mon = (t.getDay() + 6) % 7; return 'Mo Di Mi Do Fr Sa So'.split(' ').map((n, i) => ({ t: n, on: i <= mon && (store.d.days[dayKey(daysAgo(mon - i))] || 0) >= 60, today: i === mon })); };
function bindStats() {
  $('.zurkarte').onclick = () => activity((root, exit) => weltkarte(root, exit, (si) => { bounced = null; tab = 'lernen'; exit(); hin(si); }, { wehr: (si) => { exit(); mitspielen(si); } }), false);
  $$('[data-st]').forEach((b) => (b.onclick = () => { const k = b.dataset.st; if (k === 'streak') return sheet(`<h2>${streak() ? `${plural(streak(), 'Übetag', 'Übetage')} in Serie` : alleTage() ? `Schon ${plural(alleTage(), 'Tag', 'Tage')} geübt` : 'Deine Übetage'}</h2><p class="cap">Schon eine Minute zählt. ${streak() && alleTage() > streak() ? `Insgesamt sind es schon ${alleTage()} Tage. ` : ''}Pausen sind in Ordnung: Tasten, Sterne und Punkte bleiben dir immer.</p><div class="week">${weekOf().map((q) => `<span class="${q.on ? 'on' : ''} ${q.today ? 'today' : ''}"><i>${q.on ? icon('check') : ''}</i>${q.t}</span>`).join('')}</div>`); tab = k; render(); }));
}
function checkQuests() { const qd = questsDone(); if (qd.length) { qd.forEach(([q]) => award(q)); setTimeout(() => toast(`Tagesaufgabe geschafft: ${qd[0][1]}`), 50); } }
/** Nutzbare Breite ohne die Ränder neben Kamera-Insel und runden Ecken */
const platz = () => { const c = getComputedStyle(app); return app.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight); };
function lernen() {
  checkQuests(); const d = store.d, nx = nextLesson(), gone = breakDays(), W = platz(), mid = W / 2, aim = store.d.goal; let n = 0;
  const html = STAGES.map((st, si) => {
    const done = st.lessons.filter((l) => d.lessons[l.id]).length, passed = si < d.passed, cur = nx?.stage === si, half = Math.floor(st.lessons.length / 2), rows = [];
    st.lessons.forEach((l, k) => { if (k === half) rows.push({ gift: true }); rows.push({ l, i: n++ }); });
    const xs = rows.map((_, k) => mid + SWING[k % 8]), last = rows.reduce((a, r, k) => (r.l && (d.lessons[r.l.id] || passed) ? k : a), -1), at = rows.findIndex((r) => r.l && r.l.id === nx?.id);
    const ys = rows.map((_, k) => k * ROW + 56 + (at >= 0 && k >= at ? 34 : 0));
    const beforeGift = st.lessons.slice(0, half).every((l) => d.lessons[l.id]) || passed, got = d.gifts?.[si];
    return `<details class="stage-s c${si % 4}" ${cur || (!nx && si === 15) ? 'open' : ''}><summary class="unit ${passed || cur ? '' : 'far'}"><div><small>Stufe ${si + 1}, ${boss(si)[5]}</small><h2>${st.title}</h2><p>${st.text}</p></div><b>${passed ? icon('check') : cur ? `${done}/${st.lessons.length}` : icon('lock')}</b></summary>
      <div class="trail" style="height:${ys[ys.length - 1] + 84}px">${staffLines(xs, ys, W, Math.max(last, at))}${rows.map((r, k) => {
        const x = xs[k], y = ys[k], side = SWING[k % 8] > 0 ? 'left' : 'right', room = side === 'left' ? x - 60 : W - x - 60, pos = `left:${x}px;top:${y}px`;
        const label = (t, c = '') => `<span class="lab ${side} ${c}" style="width:${room}px">${t}</span>`;
        if (r.gift) return `<div class="nod" style="${pos}"><button class="node gift ${got ? 'done' : beforeGift ? 'ready' : 'off'}" data-gift="${si}" ${got || !beforeGift ? 'disabled' : ''} aria-label="Halbzeit, Geschenk">${icon('gift')}</button>${got ? '' : label('Halbzeit', 'halbz')}</div>`;
        const l = r.l, res = d.lessons[l.id], o = open(r.i), c = nx?.index === r.i, step = stepAt(l), wish = aim && l.steps.some((q) => q.song === aim);
        return `<div class="nod ${c ? 'here' : ''} ${c && bounced ? 'fresh' : ''}" style="${pos}"><button class="node ${res ? 'done' : c ? 'cur' : o && !l.exam ? '' : 'off'} ${l.exam ? 'exam' : ''}" data-l="${r.i}" ${o ? '' : 'data-shut'} aria-label="${l.exam ? `${l.title}: ${boss(si)[0]}` : l.title}${res ? `, geschafft mit ${res.stars} von 3 Sternen` : c ? ', als Nächstes dran' : o ? '' : ', noch gesperrt'}">${l.exam ? fies(si < d.passed ? 'matt' : 'lacht', si) : icon(wish && !res ? 'gem' : kindOf(l))}</button>${res ? stars(res.stars) : ''}${c ? `<span class="go-b">${step ? 'Weiter' : 'Los'}</span><span class="pal ${side === 'left' ? 'right' : 'left'} ${(side === 'left' ? W - x : x) < 128 ? 'eng' : ''}" ${(side === 'left' ? W - x : x) < 128 ? `style="${side === 'left' ? 'left' : 'right'}:${(side === 'left' ? W - x : x) - 54}px"` : ''}>${toni(gone > 2 ? 'oh' : 'froh')}</span>` : ''}${label(`${l.exam ? boss(si)[0] : l.title}${l.exam ? `<small>${si < d.passed ? 'Besiegt' : `Noch ${power(si)} % Kraft`}</small>` : ''}${c && step ? `<small>Schritt ${step + 1} von ${l.steps.length}</small>` : l.quick && !res ? '<small>Einfach spielen</small>' : ''}${wish && !res ? '<small>Dein Wunschlied</small>' : ''}`, c ? 'cur' : res ? '' : 'dim')}</div>`;
      }).join('')}</div></details>`;
  }).join('');
  const ende = d.passed >= 16 && !nx, spiel = SONGS.filter((s) => d.songs[s.id]?.stars >= 2).length > 2;
  shell(`${stats()}<div class="map">${ende ? `<section class="box fertig"><div class="ph">${toni('jubel')}<span><h2>Alle Welten sind frei</h2><p>Du hast den ganzen Weg geschafft. Ab jetzt entscheidest du, wohin es geht.</p></span></div><div class="row"><button class="btn" data-end="wunsch">${d.goal && songById(d.goal) ? 'Wunschlied spielen' : 'Neues Lied lernen'}</button><button class="btn ghost" data-end="zweit">${spiel ? 'Konzert geben' : 'Freies Spiel'}</button></div></section>` : ''}${d.story ? '' : `<button class="neuf" data-film>${fies('lacht', 7)}<span><strong>Wo sind die ganzen Tasten hin?</strong>Lies den Comic dazu</span>${icon('next')}</button>`}${html}</div>`); bindStats(); const nf = $('[data-film]'); if (nf) nf.onclick = () => activity((root, exit) => story(root, exit), false);
  $$('[data-end]').forEach((b) => (b.onclick = () => { if (b.dataset.end === 'wunsch') { const w = d.goal && songById(d.goal); if (w) return songPage(w, render); tab = 'lieder'; return render(); } if (spiel) return program(SONGS.filter((s) => d.songs[s.id]?.stars >= 2)); tab = 'ueben'; render(); $$('.view button').find((x) => x.textContent.includes('Einfach spielen'))?.scrollIntoView({ block: 'center' }); }));
  $$('[data-l]').forEach((b) => (b.onclick = () => node(LESSONS[+b.dataset.l], b.dataset.shut !== undefined)));
  $$('[data-gift]').forEach((b) => (b.onclick = () => gift(+b.dataset.gift)));
  const h = $('.here'), v = $('.view'); if (h) v.scrollTop = Math.max(0, h.offsetTop + h.closest('details').offsetTop - v.clientHeight * .42);
  if (bounced) { bounced = null; setTimeout(() => $('.here') && [67, 72].forEach((m, i) => playNote(m, { t: now() + i * .09, dur: .25, vel: .3 })), 350); }
}
/** Auf der Lernseite zu einer Welt blättern und sie aufklappen */
function hin(si) { const s = $$('.stage-s')[si], v = $('.view'); if (!s) return; s.open = true; const h = $('.here', s); v.scrollTop = h ? Math.max(0, h.offsetTop + s.offsetTop - v.clientHeight * .42) : s.offsetTop - 8; }
/** Der nächste Knopf startet sofort. Bei allen anderen fragt eine kleine Karte nach. */
function node(l, shut) {
  const res = store.d.lessons[l.id], cur = nextLesson()?.id === l.id; if (!shut && (cur && !l.exam)) return lesson(l);
  const pts = Math.round(l.exam ? (res ? 30 : 120) : res ? 10 + l.steps.length * 2 : 15 + l.steps.length * 5);
  sheet(`<div class="ask">${l.exam ? fies(l.stage < store.d.passed ? 'matt' : 'lacht', l.stage) : toni(shut ? 'denkt' : 'froh')}<div><h2>${l.exam ? boss(l.stage)[0] : l.title}</h2><p class="cap">${shut ? 'Schaff zuerst die Lektionen davor.' : l.exam ? (res ? l.stage === 15 ? 'Schon besiegt. Aber es zuckt noch.' : 'Schon besiegt. Er will eine Revanche.' : cur ? (l.stage === 15 ? 'Der letzte Kampf. Danach sind alle Tasten frei.' : 'Besiegst du ihn, geht die nächste Welt auf.') : `Er hat noch ${power(l.stage)} % Kraft. Gewinnst du trotzdem, überspringst du alles bis Welt ${l.stage + 1}.`) : res ? 'Schon geschafft. Auffrischen lohnt sich.' : `${l.steps.length} Schritte`}</p></div></div>${shut ? '<button class="btn" data-ok>Alles klar</button>' : `<button class="btn" data-start>${l.exam ? 'Zum Kampf' : res ? 'Noch einmal spielen' : 'Starten'} <em>+${pts}</em></button>`}`, (d, close) => { const s = $('[data-start]', d), k = $('[data-ok]', d); if (s) s.onclick = () => { close(); lesson(l); }; if (k) k.onclick = close; });
}
function gift(si) {
  (store.d.gifts ||= {})[si] = dayKey(); audio(); const vor = STAGES[si].lessons.slice(0, STAGES[si].lessons.length >> 1), kann = [...vor.filter((l) => !l.later && !l.quick), ...vor].filter((l, i, a) => a.indexOf(l) === i).slice(0, 3).map((l) => l.title); activity((root, exit) => {
    root.innerHTML = `<div class="step result giftopen"><div class="txt big mid"><button class="box3" aria-label="Geschenk öffnen">${icon('gift')}</button><h2>Halbzeit in Stufe ${si + 1}</h2><p>Ein Geschenk für dich. Tipp drauf.</p></div><div class="foot"><button class="btn" data-e hidden>Mitnehmen</button></div></div>`;
    $('.box3', root).onclick = () => { if (!$('[data-e]', root).hidden) return; const a = award(25); store.save(); fanfare(2); confetti(root); $('.box3', root).outerHTML = toni('jubel', 'hop'); $('h2', root).textContent = `+${a.points} Punkte`; $('.txt p', root).textContent = FACTS[si]; $('.txt', root).insertAdjacentHTML('beforeend', `<div class="halb"><strong>Das hast du schon geschafft</strong><ul>${kann.map((t) => `<li>${t}</li>`).join('')}</ul><p>Guter Moment für eine Pause.</p></div>`); $('[data-e]', root).hidden = false; };
    $('[data-e]', root).onclick = exit;
  });
}
const PART = { sight: 'Blattspiel', gq: 'Theorie und Gehör', chords: 'Akkorde greifen', jam: 'Freies Spiel', echo: 'Nachspielen', read: 'Noten lesen', find: 'Tasten finden', rhythm: 'Rhythmus', play: 'Vorspielen', choose: 'Vorspielen' };
/** Womit man einen schwachen Prüfungsteil übt */
const HELP = { Gehör: 'gehoer', Theorie: 'harmonie', Blattspiel: 'blatt', 'Akkorde greifen': 'harmonie', Rhythmus: 'rhythmus', Nachspielen: 'gehoer', 'Freies Spiel': 'frei' };
function lesson(l) {
  // Im Finale zählt die Taste ganz links. Wer sie noch nie gezeigt hat, tut es jetzt
  if (l.exam && l.stage === 15 && !links() && input.mode !== 'touch' && !lesson.gefragt) { lesson.gefragt = true; return activity((root) => einrichten(root.parentElement, () => lesson(l))); }
  if (l.exam && l.stage === 15 && !enthuellt()) return activity((root) => story(root, () => lesson(l), { heft: 15, end: 'Zum Endkampf', rueck: true }), false);
  activity(async (root, exit) => {
    root.innerHTML = `<header class="top"><button class="ic" aria-label="Lektion beenden">${icon('close')}</button><div class="pbar"><i></i></div><b class="combo"></b></header><div class="step"></div>`;
    const from = stepAt(l), kept = store.d.resume[l.id], box = $('.step', root), scores = from ? [...(kept.scores || [])] : [], parts = from ? [...(kept.parts || [])] : []; let at = from, frei = (from && kept.frei) || 0, mit = (from && kept.mit) || 0;
    const leaveL = () => { if (at > 0) toast(l.exam ? 'Gemerkt. Der Kampf geht später genau hier weiter.' : 'Gemerkt. Du machst später genau hier weiter.'); exit(); };
    $('.top .ic', root).onclick = leaveL;
    if (l.exam) await new Promise((ok) => { box.className = 'step introcard'; box.innerHTML = `<div class="txt big vs"><small>${boss(l.stage)[5]}</small><p class="bub">${boss(l.stage)[1]}</p><div class="ring2">${toni('froh', 'hop')}${fies('lacht', l.stage, 'hop')}</div><h2>${boss(l.stage)[0]}</h2>${bar(power(l.stage) || 50)}<p>${from ? `Weiter bei Aufgabe ${from + 1} von ${l.steps.length}.` : `${l.steps.length} Aufgaben, jeder richtige Ton trifft. Bei 75 % hast du gewonnen, das Schlussstück braucht mindestens 60 %.`}</p></div><div class="foot"><button class="btn">${from ? 'Weiterkämpfen' : 'Kampf starten'}</button></div>`; $('.btn', box).onclick = ok; });
    const duel = l.exam ? fight(root, l.stage, l.steps.length, { bisher: scores.reduce((a, b) => a + b, 0) }) : null, before0 = power(l.stage), keys0 = freed(), first = !store.d.lessons[l.id], clue = l.exam && first && spur(l.stage), mean = () => (scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : frei ? mit / frei : 1), starsOf = (a) => (a >= .92 ? 3 : a >= .75 ? 2 : 1);
    // Ein Sieg gilt sofort, auch wenn jemand vor dem Ergebnis geht oder das Handy die App beendet
    const won = () => { store.d.lessons[l.id] = { stars: Math.max(starsOf(mean()), store.d.lessons[l.id]?.stars || 0), day: dayKey() }; if (l.exam) store.d.passed = Math.max(store.d.passed, l.stage + 1); };
    for (let i = from; i < l.steps.length; i++) {
      at = i; if (i) { store.d.resume[l.id] = { i, scores: [...scores], parts: [...parts], frei, mit }; store.save(); }
      root.run.step(i / l.steps.length, (i + 1) / l.steps.length);
      const st = l.steps[i], isPlay = st.t === 'play' || st.t === 'listen';
      let part = null; const r = await runStep(box, l.exam ? { ...st, solo: true } : st, { exit: leaveL, onResult: (res) => { part ??= res.acc; if (isPlay && typeof st.song === 'string' && st.from === undefined) return saveSong(songById(st.song), res); } });
      if (!root.isConnected) return;
      if (r.jam && r.score === null) { frei++; if (!r.leer) mit++; }
      if (r.score !== null) { scores.push(r.score); parts.push([st.t === 'gq' && [].concat(st.kinds[0])[0].startsWith('h-') ? 'Gehör' : st.t === 'gq' ? 'Theorie' : PART[st.t] || 'Spielen', r.score, typeof st.song === 'string' ? st.song : null]); }
      if (duel) { if (i === l.steps.length - 1) { if (bestanden(parts)) won(); delete store.d.resume[l.id]; store.save(); } await duel.round(box, r.score ?? (r.leer ? 0 : 1), i === l.steps.length - 1, bestanden(parts)); if (!root.isConnected) return; }
    }
    duel?.end(); at = 0; const king = l.exam && l.stage === 15, B = boss(l.stage);
    root.run.set(1); delete store.d.resume[l.id];
    const avg = mean(), n = starsOf(avg), fail = l.exam && !bestanden(parts), stueck = fail && avg >= .75, weak = stueck ? parts.filter((p) => p[2]).at(-1) : [...parts].sort((a, b) => a[1] - b[1])[0], tune = !fail && first && l.steps.some((x) => x.first);
    let gain;
    if (fail) gain = reward(15, 'x' + l.id);
    else {
      won(); if (first) fresh(l.title); if (!l.exam) { if (avg < .65) store.d.redo[l.id] = dayKey(daysAgo(-2)); else delete store.d.redo[l.id]; } bump('lesson'); store.save(); bounced = first ? l.id : null;
      const plus = (first ? tick('lesson', l.title) : tickAny(['again', l.id], ['lesson', l.title])) ? [[40]] : []; gain = reward(l.exam ? (first ? 120 : 30) : (first ? 15 + l.steps.length * 5 : 10 + l.steps.length * 2) * (.5 + avg / 2), 'l' + l.id, plus);
    }
    const T = [['Punkte', reward.sum, '', 'y'], ...(scores.length ? [['Genauigkeit', Math.round(avg * 100), '\u00a0%', 'g']] : []), ...(root.run.best > 2 ? [['Beste Serie', root.run.best, '', 'r']] : [])];
    box.className = 'step result fin';
    box.innerHTML = `<div class="txt big mid">${l.exam ? `<div class="ring2">${toni(fail ? 'denkt' : 'jubel', 'hop')}${fies(fail ? 'lacht' : 'matt', l.stage, fail ? 'haha' : king ? 'hop' : 'flieht')}</div>` : toni(fail ? 'denkt' : 'jubel', 'hop')}${fail ? '' : stars(n, n)}<h2>${fail ? (avg < .2 ? 'Das war noch zu früh' : 'Fast, das holst du dir') : tune ? 'Dein erstes Lied' : l.exam ? (king ? 'Alle Tasten sind frei' : 'Besiegt!') : first ? ['Lektion geschafft', 'Stark gemacht', 'Und wieder weiter'][l.index % 3] : 'Aufgefrischt'}</h2><p>${stueck ? `Die Aufgaben sitzen. Nur das Schlussstück braucht noch mindestens 60 %, diesmal waren es ${Math.round(weak[1] * 100)} %.` : fail ? `${king ? 'Es' : 'Er'} hat noch ${Math.max(1, duel?.left || 1)} % Kraft. Ab 75 % richtigen Antworten hast du gewonnen. Am meisten bringt dir jetzt: ${weak[0]}.` : tune ? 'Du hast gerade dein erstes Lied gespielt. So fängt es an.' : l.exam ? `${king ? 'Das Metronom steht still. Basso ist wieder er selbst, und ihr habt sie zurück:' : 'Er rückt die Tasten heraus und mit ihnen'} ${B[4]}. ${STAGES[l.stage + 1] ? `Nächste Welt: ${boss(l.stage + 1)[5]}.` : 'Du hast alle Stufen gemeistert.'}` : l.title}</p>${l.exam && !fail ? `<p class="bub">${B[3]}</p>` : ''}${freed() > keys0 ? `<div class="befreit"><strong>${freed() - keys0 > 1 ? `${freed() - keys0} Tasten sind frei` : `Das ${nameOf(neue(keys0, freed())[0])} ist wieder da`}</strong>${klavier(freed(), keys0)}<small>${freed()} von 88 sind wieder da</small></div>` : ''}${clue && !fail ? `<div class="spurb">${clue.bild}<small>Eine Spur</small><p>${clue.text}</p></div>` : ''}${tiles(T)}${!l.exam && first && l.stage >= store.d.passed && freed() === keys0 ? `<div class="schwach">${fies('treffer', l.stage)}<div><strong>Das hat gesessen</strong>${bar(power(l.stage), before0)}<small>Der Fiesling hat noch ${power(l.stage)} % Kraft</small></div></div>` : ''}
      ${l.exam ? `<div class="parts">${parts.map(([t, v]) => `<div><span>${t}</span><b><i class="${v >= .75 ? 'ok' : ''}" style="width:${Math.max(3, v * 100)}%"></i></b></div>`).join('')}</div>` : ''}${gain}</div>
      <div class="foot col">${fail ? `<button class="btn" data-h>${weak[2] ? `${songById(weak[2])?.title} üben` : `${weak[0]} üben`}</button><div class="row"><button class="btn ghost" data-e>Später</button><button class="btn ghost" data-r>Noch einmal</button></div>` : `<button class="btn" data-e>Weiter</button>${first && FITS[l.id] ? `<button class="link" data-f>Gleich ausprobieren: ${TOOLS[FITS[l.id]].t}</button>` : ''}`}</div>`;
    countUp(box); if (!fail) { confetti(root, l.exam ? 130 : 70); fanfare(l.exam ? 3 : n); }
    const q = (k, f) => { const b = $(`[data-${k}]`, box); if (b) b.onclick = () => { stopAll(); f(); }; };
    q('r', () => lesson(l)); q('f', () => { exit(); TOOLS[FITS[l.id]].run(); }); const raus = l.exam && first && !fail && !king ? () => activity((r3, x3) => weltkarte(r3, x3, (si) => { x3(); hin(si); }, { von: l.stage }), false) : exit;
    q('e', () => (fail ? exit() : l.exam && first && heftNach(l.stage) ? activity((r2, x2) => story(r2, () => { r2.innerHTML = '<div class="step"></div>'; closing($('.step', r2), king ? x2 : raus); }, { heft: heftNach(l.stage), end: 'Weiter', rueck: true }), false) : closing(box, raus))); q('h', () => (weak[2] ? songPage(songById(weak[2])) : HELP[weak[0]] ? skillRun(HELP[weak[0]]) : drillRun({ t: 'read', notes: POOLS[l.stage > 2 ? 3 : 0][0].split(' '), n: 15 })));
  });
}

/** Ständchen: eine befreite Taste möchte mitspielen. Drei kurze Aufgaben aus ihrer Welt, verlieren kann man nicht */
function mitspielen(si) {
  const l = aufgaben(si), duo = (m) => `<div class="ring2">${toni('froh', 'hop')}<svg class="gast" viewBox="-34 -70 72 78" aria-hidden="true">${klein(0, 0, 1, { s: 1.2, m, c: 'wipp' })}</svg></div>`;
  activity(async (root, exit) => {
    root.innerHTML = `<header class="top"><button class="ic" aria-label="Ständchen beenden">${icon('close')}</button><div class="pbar"><i></i></div><b class="combo"></b></header><div class="step"></div>`; $('.top .ic', root).onclick = exit;
    const box = $('.step', root); let sum = 0;
    await new Promise((ok) => { box.className = 'step introcard'; box.innerHTML = `<div class="txt big vs"><small>${boss(si)[5]}</small><p class="bub">${gruss()}</p>${duo('froh')}<h2>Ein Ständchen</h2><p>Drei kurze Aufgaben aus „${STAGES[si].title}“. Verlieren kann man hier nicht.</p></div><div class="foot"><button class="btn">Mitspielen</button></div>`; $('.btn', box).onclick = ok; });
    for (const [i, st] of l.entries()) { root.run.step(i / l.length, (i + 1) / l.length); const r = await runStep(box, st, { exit, onResult() {} }); if (!root.isConnected) return; sum += r.score ?? 1; }
    root.run.set(1); const gut = sum / l.length >= .75; gespielt(); bump('wache'); store.save();
    const gain = reward(gut ? 40 : 25, 'w' + si); box.className = 'step result fin';
    box.innerHTML = `<div class="txt big mid">${duo('sing')}<h2>${gut ? 'Das klang richtig schön' : 'Schön, dass du da warst'}</h2><p>${gut ? 'Du kannst es noch.' : 'Ein paar Töne saßen noch nicht. Macht nichts, die kommen wieder.'} ${store.d.wacht.n > 1 ? `Schon ${store.d.wacht.n} Ständchen gespielt.` : 'Dein erstes Ständchen.'}</p>${tiles([['Punkte', reward.sum, '', 'y'], ['Genauigkeit', Math.round((sum / l.length) * 100), '\u00a0%', 'g']])}${gain}</div><div class="foot col"><button class="btn" data-e>Weiter</button>${gut ? '' : '<button class="link" data-r>Noch einmal spielen</button>'}</div>`;
    countUp(box); confetti(root, gut ? 80 : 40); fanfare(gut ? 3 : 1); $('[data-e]', box).onclick = () => { stopAll(); closing(box, exit); }; const n = $('[data-r]', box); if (n) n.onclick = () => { stopAll(); mitspielen(si); };
  });
}
/** Nach dem Ergebnis: erst das Level, dann Aufgaben und Abzeichen, einmal am Tag die Serie */
function closing(box, exit) {
  stopAll(); const next = () => closing(box, exit), show = (cls, html) => { box.className = `step result after ${cls}`; box.innerHTML = html; countUp(box); $('[data-e]', box).onclick = next; }, foot = '<div class="foot"><button class="btn" data-e>Weiter</button></div>';
  if (later.up) { const [lv, th] = later.up; later.up = null; show('lv', `<div class="txt big mid"><div class="medal"><b data-count="${lv}">${lv}</b></div><h2>Level ${lv}</h2><p>Du bist jetzt: ${rank(lv)}.${th ? ` Neue Farbe freigeschaltet: ${th[1]}.` : ''}</p>${toni('jubel', 'hop')}</div>${foot}`); confetti(box.parentElement, 90); return fanfare(3); }
  if (later.done.length) { const l = later.done.splice(0); show('got', `<div class="txt big mid">${toni('jubel', 'hop')}<h2>${l.length > 1 ? 'Und das auch noch' : 'Und noch etwas'}</h2><ul class="gots">${l.slice(0, 4).map(([i, t, s]) => `<li><i>${i}</i><span><strong>${t}</strong>${s}</span></li>`).join('')}</ul></div>${foot}`); return fanfare(2); }
  if (sitting.due()) { const m = Math.round(sitting.s / 60); sitting.s = 0; return show('rest', `<div class="txt big mid">${toni('froh', 'hop')}<h2>Zeit für eine Pause</h2><p>Du spielst seit ${m} Minuten am Stück. Das lockert Hände und Rücken:</p><ol class="way lo"><li>Schultern hochziehen, fallen lassen</li><li>Arme hängen lassen und ausschütteln</li><li>Aufstehen und etwas trinken</li></ol><p>Das Gelernte setzt sich gerade in der Pause fest.</p></div>${foot}`); }
  if (!store.d.name && !store.d.asked) { store.d.asked = true; store.save(); box.className = 'step result after name'; box.innerHTML = `<div class="txt big mid">${toni('froh', 'hop')}<h2>Wie heißt du eigentlich?</h2><label class="f"><input id="nm" maxlength="24" autocomplete="off" placeholder="Dein Name" aria-label="Dein Name"></label><p class="lkp">Und welche Farbe magst du?</p><div class="cols four lkq">${LOOKS.map((v) => `<button data-lk="${v.id}" aria-pressed="${lookOf(store.d.settings.look) === v}"><i style="background:linear-gradient(135deg,${v.dots[0]} 0 34%,${v.dots[1]} 34% 67%,${v.dots[2]} 67%)"></i>${v.t}</button>`).join('')}</div></div>${foot}`; $$('[data-lk]', box).forEach((b) => (b.onclick = () => { store.d.settings.look = b.dataset.lk; store.save(); theme(); $$('[data-lk]', box).forEach((z) => z.setAttribute('aria-pressed', z === b)); })); $('[data-e]', box).onclick = () => { store.d.name = $('#nm', box).value.trim(); store.save(); next(); }; return; }
  const k = dayKey(); if (store.d.flame === k || (store.d.days[k] || 0) < 60) return exit();
  store.d.flame = k; store.save(); show('flamed', streakScreen(streak(), weekOf())); fanfare(1);
}
// ——— Eine Runde auf der Fähigkeiten-Leiter
function skillRun(id, back = render) {
  const k = skillById(id), lv = skillOf(id).lv;
  activity(async (root, exit) => {
    root.innerHTML = `<header class="top"><button class="ic" aria-label="Beenden">${icon('close')}</button><div class="pbar"><i></i></div><b class="combo"></b></header><div class="step"></div>`; $('.ic', root).onclick = exit;
    const box = $('.step', root), r = await runStep(box, ((st) => (st.t === 'play' ? { ...st, solo: true } : st))(k.make(lv)), { exit }); if (!root.isConnected) return;
    const res = rateSkill(id, r.score, r.leer), sc = r.leer ? 0 : r.score ?? 1; if (!r.leer) bump('skill'); if (res.up) fresh(`${k.title} Stufe ${res.lv}`); const plus = !r.leer && tick('skill', id) ? [[40]] : []; if (res.up) plus.push([25]);
    const gain = reward((10 + lv * 2) * (sc < .2 ? .1 : Math.max(.4, sc)), 's' + id, plus), s = skillOf(id);
    box.className = 'step result'; box.innerHTML = `<div class="txt big mid">${toni(res.up || sc >= .8 ? 'jubel' : 'froh', 'hop')}<small>${k.title}, Stufe ${lv}</small><h2>${res.up ? `Aufstieg auf Stufe ${res.lv}` : r.leer ? 'Die Band wartet noch auf dich' : r.score === null || sc >= .85 ? 'Richtig gut' : sc >= .5 ? 'Das wird' : 'Schwerer Brocken'}</h2><p>${r.leer ? 'Spiel beim nächsten Mal ein paar Töne mit, dann zählt die Runde.' : res.up ? `Jetzt kommt: ${k.name(res.lv)}.` : res.down ? `Eine Stufe zurück zu „${k.name(res.lv)}“. Dort festigst du, was gerade gefehlt hat.` : res.wait ? 'Das sitzt. Mach im Lernpfad weiter, dann geht es hier höher.' : s.top ? 'Du bist ganz oben. Ab hier geht es ums Dranbleiben.' : res.ok ? 'Noch einmal so gut, und du steigst auf.' : 'Ab 85 % zählt die Runde für den Aufstieg.'}</p>${ladder(k)}${tiles([['Punkte', reward.sum, '', 'y'], ...(r.score === null ? [] : [['Richtig', Math.round(sc * 100), ' %', 'g']]), ...(root.run.best > 2 ? [['Beste Serie', root.run.best, '', 'r']] : [])])}${gain}</div>
      <div class="foot col"><div class="row"><button class="btn ghost" data-a>Noch mal</button><button class="btn" data-e>Weiter</button></div></div>`; countUp(box); if (res.up) confetti(root); if (res.up || sc >= .8) fanfare(res.up ? 3 : 2);
    $('[data-e]', box).onclick = () => { stopAll(); closing(box, exit); }; $('[data-a]', box).onclick = () => { stopAll(); skillRun(id, back); };
  });
}
const ladder = (k) => { const s = skillOf(k.id); return `<div class="lad" role="img" aria-label="Stufe ${s.lv} von ${k.max}">${Array.from({ length: k.max }, (_, i) => `<i class="${i + 1 < s.lv || s.top ? 'on' : i + 1 === s.lv ? 'now' : ''}"></i>`).join('')}</div>`; };

// ——— Lieder
function saveSong(song, r) {
  if (!song || ETUDES.includes(song) || r.mode === 'listen') return;
  const two = song.r && song.l, full = !two || r.hands === 'b';
  let n = r.mode === 'wait' ? (r.acc >= .7 ? 1 : 0) : r.acc >= .9 && r.speed >= .95 && (r.view !== 'help' || song.level === 1) ? 3 : r.acc >= .8 && r.speed >= .6 ? 2 : r.acc >= .5 ? 1 : 0;
  if (!full) n = Math.min(n, 1);
  const s = (store.d.songs[song.id] ||= { stars: 0, plays: 0, best: 0 });
  const jetzt = n, gain = Math.max(0, n - s.stars), before = s.day; s.stars = Math.max(s.stars, n); s.plays++; s.day = dayKey(); s.log = [...(Array.isArray(s.log) ? s.log : []), [dayKey(), Math.round(r.acc * 100), r.mode === 'tempo' ? Math.round(r.speed * 100) : 0, r.hands || '']].slice(-40); if (full && r.acc >= .7) schedule(s, before, r.acc); else if (full && s.due && s.due <= dayKey()) s.due = dayKey(daysAgo(-2)); // Heute nicht geklappt: übermorgen wieder, nicht täglich
  if (gain) award(gain * 25);
  if (r.mode === 'tempo' && r.acc >= .8 && full) s.best = Math.max(s.best, Math.round(r.speed * 100));
  store.save(); const word = ['Erster', 'Zweiter', 'Dritter'][s.stars - 1];
  return { stars: s.stars, jetzt, gain, next: (gain && s.stars ? `${word} Stern! ` : '') + (!full && s.stars ? 'Für mehr Sterne spielst du mit beiden Händen.' : [ 'Den ersten Stern gibt es, wenn du es in Ruhe durchspielst.', 'Für den zweiten Stern spielst du im Takt, ab 60 % Tempo.', song.level === 1 ? 'Für den dritten Stern spielst du im vollen Tempo.' : 'Für den dritten Stern spielst du im vollen Tempo und nur nach Noten.', gain ? 'Spiel es jemandem vor.' : 'Alle drei Sterne hast du schon.'][s.stars]) };
}
/** Verlauf: jeder Durchgang ein Balken. Im Takt gespielte sind kräftig, in Ruhe gespielte hell */
function verlauf(x) {
  const l = (Array.isArray(x?.log) ? x.log : []).filter((e) => Array.isArray(e) && Number.isFinite(e[1])).slice(-20); if (l.length < 3) return '';
  const W = 320, H = 74, b = W / Math.max(10, l.length), last = l.at(-1), k = Math.ceil(l.length / 3), mid = (a) => a.reduce((s, e) => s + e[1], 0) / a.length, up = Math.round(mid(l.slice(-k)) - mid(l.slice(0, k))), top = Math.max(...l.map((e) => e[2] || 0));
  const word = up >= 5 ? `${up} Prozentpunkte besser als am Anfang` : top && last[2] >= top && top > (l.find((e) => e[2])?.[2] || 0) ? `Von ${l.find((e) => e[2])[2]} auf ${top} % Tempo gesteigert` : up <= -8 && last[2] > (l[0][2] || 0) ? 'Höheres Tempo, darum wieder mehr Fehler. Das ist normal' : 'Du bist gleichmäßig dabei';
  return `<div class="verl"><div><strong>Dein Verlauf</strong><span>${x.plays} Mal gespielt</span></div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Richtige Töne je Durchgang: ${l.map((e) => e[1] + ' %').join(', ')}"><path d="M0 ${H - 1}H${W}M0 6H${W}" class="gr"/>${l.map((e, i) => { const h = Math.max(4, (e[1] / 100) * (H - 8)); return `<rect x="${(i * b + b * .14).toFixed(1)}" y="${(H - 1 - h).toFixed(1)}" width="${(b * .72).toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(5, b * .3).toFixed(1)}" class="${e[2] ? 't' : ''}"/>`; }).join('')}</svg><p class="cap">${word}.</p><p class="cap key"><i class="t"></i>im Takt<i></i>in Ruhe</p></div>`;
}
/** Hüllenbild: die ersten Töne der Melodie als Balken, für jedes Lied anders */
const covers = new Map();
function coverArt(s) {
  if (covers.has(s.id)) return covers.get(s.id);
  const c = compile(s), n = c.notes.filter((x) => x.t < c.barBeats * 4), ms = n.map((x) => x.midi), lo = Math.min(...ms), hi = Math.max(...ms), W = 160, H = 84, k = W / (c.barBeats * 4), y = (m) => H - 13 - ((m - lo) / Math.max(7, hi - lo)) * (H - 30);
  const svg = `<svg class="art" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${n.map((x) => `<rect x="${(x.t * k + 2).toFixed(1)}" y="${y(x.midi).toFixed(1)}" width="${Math.max(3, x.dur * k - 2.500).toFixed(1)}" height="8" rx="3.500" fill="${x.hand === 'l' ? '#fffdf8' : '#24352c'}"/>`).join('')}</svg>`;
  covers.set(s.id, svg); return svg;
}
const lf = { q: '', tag: null }, xmasTime = () => { const d = new Date(), m = d.getMonth(), t = d.getDate(); return (m === 10 && t > 24) || m === 11 || (m === 0 && t < 7); };
function lieder() {
  const cardOf = (s, i, k, lv) => { const x = store.d.songs[s.id]; return `<li><button data-s="${esc(s.id)}" class="c${k % 4}">${coverArt(s)}<span class="t">${esc(s.title)}<small>${esc(s.by)}</small>${s.own ? `<small>${hardText(s)}</small>` : lv && s.level ? `<small>Stufe ${s.level}</small>` : ''}</span>${stars(x?.stars || 0)}</button></li>`; };
  const got = SONGS.reduce((a, s) => a + (store.d.songs[s.id]?.stars || 0), 0), mine = own(), at = stageNow() - 1;
  const again = SONGS.filter((s) => { const x = store.d.songs[s.id]; return x && x.stars < 3; }).sort((a, b) => (store.d.songs[b.id].day || '').localeCompare(store.d.songs[a.id].day || '')).slice(0, 6), hint = [...again, ...SONGS.filter((s) => s.level === at + 1 && !store.d.songs[s.id]), ...SONGS.filter((s) => s.level === at + 2 && !store.d.songs[s.id])].slice(0, 6);
  const work = Object.entries(store.d.parts).filter(([id, x]) => songById(id) && Object.values(x.s).some((q) => q.n)).sort((a, b) => (b[1].last || '').localeCompare(a[1].last || '')).slice(0, 4).map(([id]) => { const w = songById(id); return { w, p: Math.round(overview(w, compile(w)).part * 100) }; });
  // Zur Stufe passende zuerst: die schwersten, die schon gehen, dann die nächsten darüber
  const xs = SONGS.filter(isXmas), xm = [...xs.filter((s) => s.level <= at + 1).reverse(), ...xs.filter((s) => s.level > at + 1)].slice(0, 6);
  // Wer schon eigene Lieder hat, findet sie weit oben
  const ownPart = `<h2 class="lh own">Eigene Lieder</h2>${mine.length ? `<ul class="songs">${mine.map((s, i) => cardOf(s, i, i)).join('')}</ul>` : '<p class="lp">Hier kommen deine eigenen Lieder hinein. Sie bleiben auf diesem Gerät.</p>'}<div class="ways"><label class="btn"><span>Aufnahme in Noten verwandeln<small>MP3, M4A, WAV oder OGG</small></span><input type="file" id="au" accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.oga,.opus,.flac,.aif,.aiff,.mp4,.mov,.webm" class="vh"></label><button class="btn ghost" data-rec><span>Klavier aufnehmen<small>Mit dem Mikrofon, ich schreibe mit</small></span></button><label class="btn ghost"><span>Notendatei laden<small>MIDI oder MusicXML</small></span><input type="file" id="mx" accept=".json,.xml,.musicxml,.mxl,.mid,.midi,.kar,audio/midi,audio/x-midi" multiple class="vh"></label><button class="btn ghost" data-type><span>Noten abtippen<small>Vom Blatt oder PDF</small></span></button><button class="btn ghost" data-chart><span>Mit Akkorden begleiten<small>${symText('C')}, ${symText('G')}, ${symText('Am')} und ${symText('F')} reichen schon</small></span></button></div><div class="imp"><button class="link" data-how>Wie geht das?</button></div>`;
  shell(`<header class="phead"><h1>Lieder</h1><span class="pill">${icon('star')} ${got}</span></header>
    <label class="srch">${icon('find')}<input type="search" id="sq" placeholder="Lied oder Komponist" aria-label="Lied oder Komponist suchen" autocomplete="off" enterkeyhint="search" value="${esc(lf.q)}"></label>
    <div class="tags" role="group" aria-label="Lieder filtern">${TAGS.map(([id, t]) => `<button data-tag="${id}" aria-pressed="${lf.tag === id}">${t}</button>`).join('')}</div><div class="hits" aria-live="polite"></div><div class="shelf">
    ${work.length ? `<h2 class="lh">In Arbeit</h2><ul class="works">${work.map(({ w, p }) => `<li><button data-w="${w.id}"><span class="t">${esc(w.title)}${w.id.endsWith('~') ? ' (leicht)' : ''}<small>${planText(w)}</small><b class="xp"><i style="width:${p}%"></i></b></span><em>${p}&nbsp;%</em></button></li>`).join('')}</ul>` : ''}
    <h2 class="lh">${again.length ? 'Weiterspielen' : 'Für dich'}</h2><ul class="songs row1${again.length > 2 ? '' : ' few'}">${hint.map((s, i) => cardOf(s, i, s.level - 1)).join('')}</ul>
    ${mine.length ? ownPart : `<label class="planb rec" for="au" tabindex="-1">${icon('mic')}<span><strong>Dein Lied ist nicht dabei?</strong>Gib mir eine Klavieraufnahme, ich schreibe die Noten auf</span>${icon('next')}</label>`}
    ${xmasTime() ? `<h2 class="lh two"><span>Weihnachtslieder</span><button class="link" data-xmas>Alle zeigen</button></h2><ul class="songs row1">${xm.map((s, i) => cardOf(s, i, s.level - 1, true)).join('')}</ul>` : ''}
    ${STAGES.map((st, i) => { const l = SONGS.filter((s) => s.level === i + 1); return l.length ? `<h2 class="lh two"><span><small>Stufe ${i + 1}</small>${st.title}</span><b>${l.reduce((a, q) => a + (store.d.songs[q.id]?.stars || 0), 0)}/${l.length * 3} ${icon('star')}</b></h2><ul class="songs">${l.map((s, q) => cardOf(s, q, i)).join('')}</ul>` : ''; }).join('')}
    ${mine.length ? '' : ownPart}</div>`);
  $$('[data-w]').forEach((b) => (b.onclick = () => parts(songById(b.dataset.w), render)));
  const bind = () => $$('[data-s]').forEach((b) => (b.onclick = () => { const v = $('.view').scrollTop; songPage(songById(b.dataset.s), () => { render(); const w = $('.view'); if (tab === 'lieder' && w) w.scrollTop = v; }); }));
  const show = () => {
    const on = !!lf.q.trim() || !!lf.tag, l = findSongs(lf.q, [...SONGS, ...mine]).filter((s) => { const x = store.d.songs[s.id]; return !lf.tag || (lf.tag === 'stufe' ? s.level === at + 1 : lf.tag === 'sterne' ? !!x : lf.tag === 'leer' ? !x : inTag(s, lf.tag) && !s.own); });
    $('.shelf').hidden = on; $('.hits').innerHTML = on ? (l.length ? `<p class="lp">${plural(l.length, 'Lied', 'Lieder')}${lf.tag === 'film' ? '. Eigene Stücke und Klassik, die nach Kino klingen. Bekannte Filmmusik kannst du als Datei selbst dazuladen.' : ''}</p><ul class="songs">${l.map((s, i) => cardOf(s, i, (s.level || 1) - 1, true)).join('')}</ul>` : `<p class="lp none">${lf.tag === 'sterne' && !lf.q ? 'Hier landen die Lieder, die du schon gespielt hast.' : 'Dieses Lied habe ich nicht. Hast du die Noten oder die Akkorde dazu?'}</p>${lf.tag === 'sterne' && !lf.q ? '' : '<div class="imp"><button class="btn ghost" data-own>Eigenes Lied hinzufügen</button></div>'}`) : '';
    $$('[data-tag]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tag === lf.tag)); bind(); const ow = $('[data-own]'); if (ow) ow.onclick = () => { lf.q = $('#sq').value = ''; lf.tag = null; show(); $('.own').scrollIntoView({ block: 'start' }); };
  };
  $('#sq').oninput = (e) => { lf.q = e.target.value; show(); }; $('#sq').onkeydown = (e) => e.key === 'Enter' && e.target.blur();
  $$('[data-tag]').forEach((b) => (b.onclick = () => { lf.tag = lf.tag === b.dataset.tag ? null : b.dataset.tag; show(); }));
  const xa = $('[data-xmas]'); if (xa) xa.onclick = () => { lf.tag = 'xmas'; show(); $('.view').scrollTop = 0; $('[data-tag=xmas]').scrollIntoView({ block: 'nearest', inline: 'center' }); }; show();
  $('[data-type]').onclick = () => head({}, (r) => typeIn({ ...r, id: 'own-' + Date.now().toString(36), by: 'Von dir eingetippt', src: { r: [], l: [] } }, render));
  $('[data-chart]').onclick = () => typeIn(newChart([]), render);
  $('[data-how]').onclick = () => sheet('<h2>Eigene Lieder laden</h2><h3>Aus einer Aufnahme</h3><p class="cap">Such dir eine Aufnahme, auf der nur ein Klavier spielt, als MP3, M4A, WAV oder OGG. Ich höre sie mir an und schreibe die Noten auf. Danach hörst du Aufnahme und Noten im Vergleich und kannst Töne ausbessern.</p><p class="cap">Kostenlose und erlaubte Klavieraufnahmen gibt es zum Beispiel bei Wikimedia Commons und Musopen. Such dort nach dem Stück und dem Wort „piano“ und achte darauf, dass du die Datei herunterladen darfst. Steht das Klavier vor dir, nimm „Klavier aufnehmen“.</p><h3>Aus einer Notendatei</h3><p class="cap">Ich lese zwei Formate: MusicXML (.musicxml, .xml, .mxl) und MIDI (.mid). Das ist noch genauer als eine Aufnahme.</p><ol class="tasks"><li>Kauf oder such dein Stück und achte auf eines dieser Formate</li><li>Hast du es in MuseScore, wähl dort „Exportieren“, dann MusicXML</li><li>Speichere die Datei auf dem Handy und tipp hier auf „Notendatei laden“</li><li>Ist es noch zu schwer, wähl beim Stück die leichte Fassung</li></ol><p class="cap">PDF und Fotos kann ich nicht lesen. Solche Noten gibst du mit „Noten abtippen“ selbst ein. Hast du nur Text und Akkorde, nimm „Mit Akkorden begleiten“. Alles bleibt auf deinem Gerät und wird nirgends hochgeladen.</p>');
  const listenTo = (f) => activity((root, exit) => hearPage(root, exit, f, (o, t) => { exit(); fresh(o, t); }), false);
  const fresh = async (o, t) => { o.tape = await keepTape(o.id, t.file, { notes: t.notes, p: t.p, other: t.other, bpm: o.bpm }); if (keepOwn(o)) { if (t.draft) dropTape(t.draft); songPage(songById(o.id), render); } else { dropTape(o.id); render(); } };
  drafts(store.me).then((ids) => { const sh = $('.shelf'); if (!ids.length || !sh || tab !== 'lieder') return; const el = document.createElement('div'); el.className = 'wartet'; el.innerHTML = `<h2 class="lh">Noch nicht aufgeschrieben</h2>${ids.map((id) => { const d = new Date(+id.split('-').at(-1)); return `<div class="planb"><button data-dr="${esc(id)}">${icon('mic')}<span><strong>Aufnahme vom ${d.getDate()}.${d.getMonth() + 1}., ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')} Uhr</strong>Jetzt die Noten aufschreiben</span></button><button class="link" data-dx="${esc(id)}">Löschen</button></div>`; }).join('')}`; sh.prepend(el);
    $$('[data-dr]', el).forEach((b) => (b.onclick = async () => { const t = await tape(b.dataset.dr); if (!t) return toast('Diese Aufnahme lässt sich nicht mehr öffnen.'); activity((root, exit) => hearPage(root, exit, t.file, (o, x) => { exit(); fresh(o, { ...x, draft: t.id }); }, false, null, true), false); }));
    $$('[data-dx]', el).forEach((b) => (b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich löschen?'; return; } await dropTape(b.dataset.dx); render(); })); }); $('[data-rec]').onclick = () => activity((root, exit) => recordPage(root, exit, (o, t) => { exit(); fresh(o, t); }), false);
  $('#au').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) listenTo(f); };
  $('#mx').onchange = async (e) => {
    const fs = [...e.target.files]; let last = null, n = 0, bad = '', ohne = null; e.target.value = ''; const snd = fs.find(isAudio); if (snd) return listenTo(snd);
    for (const f of fs) try {
      const o = /\.json$/i.test(f.name) ? unpack(f.size < 6e6 ? await f.text() : '', 'own-' + Date.now().toString(36)) : await importScore(f); if (o.ohne) { ohne = o.ohne; delete o.ohne; } while (songById(o.id)) o.id += 'x'; store.d.own.push(o); compile(songById(o.id));
      if (!store.saveOwn()) { store.d.own.pop(); store.saveOwn(); bad = 'Kein Platz mehr. Lösch zuerst ein anderes eigenes Stück.'; break; } last = o; n++;
    } catch (x) { bad = x.user || 'Diese Datei konnte ich nicht lesen. Es muss MusicXML oder MIDI sein.'; }
    if (bad) toast(fs.length > 1 ? `${n} von ${fs.length} geladen. ${bad}` : bad); else if (last) toast(n > 1 ? `${n} Stücke sind geladen.` : ohne ? `${last.title} ist geladen. Übernommen ist nur das Klavier, ohne: ${ohne.join(', ')}.` : `${last.title} ist geladen.`);
    if (last) (fs.length > 1 ? render : () => songPage(songById(last.id)))();
  };
}
/** Eigenes Stück ablegen: neu anhängen oder ersetzen. false: kein Platz mehr */
function keepOwn(o) { const l = store.d.own, i = l.findIndex((x) => x.id === o.id), old = l[i]; if (i < 0) l.push(o); else l[i] = o; forget(o.id); covers.delete(o.id); covers.delete(o.id + '~'); if (store.saveOwn()) return true; if (i < 0) l.pop(); else l[i] = old; forget(o.id); store.saveOwn(); toast('Kein Platz mehr. Lösch zuerst ein anderes eigenes Stück.'); return false; }
/** Schreibansicht öffnen. Beim Verlassen ist alles gespeichert */
function typeIn(o, back) {
  leave(); busy = true; input.lastActive = now(); const n = store.d.own.length, old = store.d.own.find((x) => x.id === o.id), had = Object.keys(store.d.parts[o.id]?.s || {}).length, ids = [o.id, o.id + '~'], was = ids.map((id) => songById(id)).map((s) => s && compile(s));
  (o.chart ? editChart : edit)(app, o, keepOwn, (empty) => {
    // Alles gelöscht: Ein bestehendes Stück bleibt, wie es vorher war, ein neues verschwindet
    if (empty && old) { keepOwn(old); toast('Das Blatt war leer. Dein Stück bleibt, wie es war.'); } else if (empty) { store.d.own = store.d.own.filter((x) => x.id !== o.id); forget(o.id); store.saveOwn(); }
    busy = false; const s = songById(o.id); if (!s) return back();
    // Übestand und gemerkte Stellen nur dort behalten, wo sich nichts geändert hat
    ids.forEach((id, k) => { if (was[k]) carry(id, was[k], compile(songById(id))); }); store.d.spots = store.d.spots.filter((x) => !ids.includes(x.id) || x.b < compile(s).bars); store.save();
    if (had > Object.keys(store.d.parts[o.id]?.s || {}).length) toast('Geänderte Abschnitte übst du im Übeplan neu.'); else if (store.d.own.length > n) toast(`${s.title} ist gespeichert.`); songPage(s, back);
  });
}
/** Name, Tempo und Tonart eines eigenen Stücks */
function adjust(song, done) {
  const o = store.d.own.find((x) => x.id === song.id.replace('~', '')); if (!o) return; const ms = o.notes.map((n) => n[2]), lo = Math.min(...ms), hi = Math.max(...ms), sign = (k) => (k ? `${Math.abs(k)} ${k > 0 ? (k > 1 ? 'Kreuze' : 'Kreuz') : 'B'}` : 'keine Vorzeichen'), best = easiest(o); let n = 0;
  sheet(`<h2>Stück anpassen</h2><label class="f">Titel<input id="at" maxlength="60" autocomplete="off" value="${esc(o.title)}"></label><label class="f">Tempo <b id="ab">${Math.round(o.bpm)}</b> Schläge pro Minute<input type="range" id="ap" min="30" max="220" step="1" value="${Math.round(o.bpm)}"></label>
    <label class="f">Tonart</label><div class="stepper"><button data-n="-1" aria-label="Einen Halbton tiefer">−</button><span></span><button data-n="1" aria-label="Einen Halbton höher">+</button></div>${best ? '<button class="link" data-best>Leichteste Tonart nehmen</button>' : ''}<button class="btn wide" data-ok>Übernehmen</button>`, (d, close) => {
    const q = (s) => d.querySelector(s), say = () => { q('.stepper span').innerHTML = `<strong>${n ? `${Math.abs(n)} ${Math.abs(n) > 1 ? 'Halbtöne' : 'Halbton'} ${n > 0 ? 'höher' : 'tiefer'}` : 'Wie im Original'}</strong>${sign(keyAfter(o.key, n))}`; q('[data-n="-1"]').disabled = n < -6 || lo + n <= 21; q('[data-n="1"]').disabled = n > 6 || hi + n >= 108; }; say();
    d.querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => { n += +b.dataset.n; say(); })); if (q('[data-best]')) q('[data-best]').onclick = () => { n = best; say(); }; q('#ap').oninput = () => (q('#ab').textContent = q('#ap').value);
    q('[data-ok]').onclick = () => { const x = { ...(n ? (o.chart ? moveChart : shift)(o, n) : o), title: q('#at').value.trim() || o.title, bpm: +q('#ap').value, ...(o.tape ? { moved: (o.moved || 0) + n } : {}) }; close(); if (keepOwn(x)) done(songById(song.id)); };
  });
}
/** Ein Stück aus einer Aufnahme noch einmal mit ihr vergleichen und verbessern. Titel, eigenes Tempo und Tonart bleiben */
async function proof(id, done) {
  const o = store.d.own.find((x) => x.id === id), t = o && (await tape(id)); if (!t) return toast('Die Aufnahme liegt nicht auf diesem Gerät.');
  activity((root, exit) => hearPage(root, () => { exit(); done(songById(id)); }, t.file, async (n, k) => {
    const x = { ...(o.moved ? shift(n, o.moved) : n), id, title: n.title, by: o.by, tape: true, ...(o.moved ? { moved: o.moved } : {}) }, bpm = n.bpm; if (o.bpm !== t.bpm && n.bpm === t.bpm) x.bpm = o.bpm;
    exit(); if (keepOwn(x)) await keepTape(id, k.file, { notes: k.notes, p: k.p, other: k.other, bpm }); done(songById(id));
  }, true, { id, title: o.title, notes: t.notes, p: t.p, other: t.other }), false);
}
/** Vierhändig spielen. Punkte gehen an das Konto, das gerade offen ist */
const duo = (song, back = render) => activity((root) => duoPage(root, () => { stopAll(); wake(false); back(); }, sized(song), (acc) => reward(12 * acc, 'g' + song.id)));
/** Lieder für zwei zur Auswahl: Bekanntes zuerst, dann passend zur Stufe */
function pickDuo() {
  const st = stageNow() + 1, all = SONGS.filter(canDuo), near = (s) => Math.abs(s.level - Math.min(st, 7)) - (store.d.songs[s.id]?.stars ? 1.5 : 0) - (store.d.duo?.[s.id] ? 1 : 0), easy = all.filter((s) => s.band && !s.l && s.level < 5).sort((a, b) => near(a) - near(b)).slice(0, 6), both = all.filter((s) => s.l && s.level <= Math.max(6, st + 1)).sort((a, b) => near(a) - near(b)).slice(0, 6);
  const li = (l) => `<div class="chips">${l.map((s) => `<button data-i="${s.id}">${esc(s.title)}<small>${store.d.duo?.[s.id] ? `Zusammen ${store.d.duo[s.id]} %` : `Stufe ${s.level}`}</small></button>`).join('')}</div>`;
  sheet(`<h2>Welches Lied zu zweit?</h2><p class="cap">Mit leichter Melodie. Die Begleitung gibt es leicht, mittel oder fließend.</p>${li(easy)}<p class="cap">Jede Person spielt eine Hand</p>${li(both)}<p class="cap">Fast jedes andere Lied geht auch: Öffne es unter Lieder und tipp auf „Zu zweit spielen“.</p>`, (d, close) => d.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => { close(); duo(songById(b.dataset.i)); })));
}
const tiny = new Map();
/** Fassung für kleine Hände: gleiche Noten, engere Griffe */
const smallOf = (s) => tiny.get(s.id) || tiny.set(s.id, { ...s, ...s.small }).get(s.id);
function songPage(song, back = render) {
  const c = compile(song), x = store.d.songs[song.id], two = song.r && song.l, etude = ETUDES.includes(song), long = !etude && c.bars > 7 && sections(c).length > 1;
  const easy = song.level === 1, AIM = [['In Ruhe', 'Die App wartet auf dich', { mode: 'wait', view: store.d.settings.view }], ['Im Takt', `Mit Klick, ${Math.min(100, Math.max(70, (x?.best || 0) + 10))} %`, { mode: 'tempo', speed: Math.min(100, Math.max(70, (x?.best || 0) + 10)), view: store.d.settings.view }], ['Volles Tempo', easy ? '100 % und Klick' : '100 %, nur Noten', { mode: 'tempo', speed: 100, view: easy ? store.d.settings.view : 'sheet' }]];
  const o = { hands: two ? 'b' : song.r ? 'r' : 'l', aim: Math.min(2, x?.stars || 0), speed: 70, from: 0, to: c.bars - 1 }, more = { open: false }; Object.assign(o, AIM[o.aim][2]);
  busy = false; micOk(); app.className = 'full';
  const seg = (k, opts) => `<div class="seg" role="group">${opts.map(([v, t]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${o[k] === v}">${t}</button>`).join('')}</div>`;
  const planB = () => `<button class="planb" data-plan>${icon('target')}<span><strong>In Abschnitten lernen</strong>${planText(song)}</span>${icon('next')}</button>`;
  const planN = () => (etude ? '' : `<button class="planb quiet" data-need>${icon('gem')}<span><strong>Was brauche ich dafür?</strong>${needText(sized(song))}</span>${icon('next')}</button>`);
  const barOpts = (sel) => Array.from({ length: c.bars }, (_, i) => `<option value="${i}" ${i === sel ? 'selected' : ''}>${i + 1}</option>`).join('');
  const draw = () => {
    app.innerHTML = `<div class="screen song c${((song.level || 1) - 1) % 4}"><header class="top"><button class="ic" data-b aria-label="Zurück">${icon('back')}</button></header>
      <div class="cover">${coverArt(song)}<h1>${esc(song.title)}</h1><p>${esc(song.by)}${song.level && !song.own && !etude ? `, Stufe ${song.level}` : ''}${TEXTE[song.id] ? ', mit Text' : ''}</p>${stars(x?.stars || 0)}${song.level > stageNow() + 2 && !song.own && !etude && !x?.stars ? '<p class="note hard">Noch ziemlich schwer für dich. Fang mit einer Hand an.</p>' : ''}${passt(c.notes.map((n) => n.midi)) ? `<p class="note hard">${passt(c.notes.map((n) => n.midi))} Die fehlenden Töne kannst du auf dem Bildschirm spielen oder auslassen.</p>` : ''}${song.note ? `<p class="note">${esc(song.note)}</p>` : ''}${song.own ? `<p class="note">${hardText(song)}${song.rough ? '. Frei eingespielt, darum ist der Rhythmus nur ungefähr' : ''}</p>` : ''}</div><canvas class="peek ${two ? 'tall' : ''}"></canvas>
      <div class="opts-s">
      ${song.own ? `<label>Fassung</label><div class="seg" role="group"><button data-fas="" aria-pressed="${!song.id.endsWith('~')}">Original</button><button data-fas="~" aria-pressed="${song.id.endsWith('~')}">Leicht</button></div>` : ''}
      ${long && !x?.stars ? planB() : ''}${two ? `<label>Hände</label>${seg('hands', [['r', 'Rechts'], ['l', 'Links'], ['b', 'Beide']])}` : ''}
      <div class="aims">${AIM.map(([t, s], i) => `<button data-aim="${i}" aria-pressed="${o.aim === i}" class="${(x?.stars || 0) > i ? 'got' : ''}">${stars(i + 1, 0, i + 1)}<span><strong>${t}</strong>${s}</span>${(x?.stars || 0) > i ? icon('check') : ''}</button>`).join('')}</div>
      ${o.mode === 'tempo' && !etude && styleFor(song) ? `<label class="sw mitb"><span>Schlagzeug und Bass<small>${input.mode === 'mic' ? 'Nur mit Kopfhörern, sonst hört das Mikrofon mit' : 'Die Band spielt mit'}</small></span><input type="checkbox" id="gr" ${store.d.settings.groove ? 'checked' : ''}></label>` : ''}${long && x?.stars ? planB() : ''}${planN()}${verlauf(x)}
      <details class="teil" ${more.open ? 'open' : ''}><summary>Genauer einstellen</summary>
      <label>Du siehst</label>${seg('view', [['help', 'Mit Hilfe'], ['sheet', 'Noten'], ...(song.sym ? [['lead', 'Akkorde']] : []), ['blind', 'Auswendig']])}
      ${o.mode === 'tempo' ? `<label for="sp">Tempo <b id="spv">${o.speed} %</b></label><input type="range" id="sp" min="40" max="120" step="5" value="${o.speed}">` : ''}
      <label>Nur eine Stelle</label><div class="bars-s"><span>Takt</span><select id="fr" aria-label="Von Takt">${barOpts(o.from)}</select><span>bis</span><select id="to" aria-label="Bis Takt">${barOpts(o.to)}</select></div><button class="link" data-loop>${o.from > 0 || o.to < c.bars - 1 ? 'Diese Stelle' : 'Das Ganze'} in Schleife üben</button>
      ${song.small ? `<label class="sw"><span>Kleine Hände<small>Engere Griffe, gleiche Melodie</small></span><input type="checkbox" id="kl" ${store.d.settings.small ? 'checked' : ''}></label>` : ''}</details>
      ${canDuo(song) && !etude ? '<button class="link" data-duo>Zu zweit spielen</button>' : ''}${canShow(sized(song)) ? '<button class="link" data-hand>Finger ansehen</button>' : ''}<button class="link" data-druck>Noten drucken</button>${x?.stars ? '<button class="link" data-rec>Fürs Konzert aufnehmen</button>' : ''}${song.own && store.d.goal !== song.id ? '<button class="link" data-wish>Als Wunschlied setzen</button>' : ''}${song.own ? `${(song.typed || song.chart) && !song.id.endsWith('~') ? `<button class="link" data-edit>${song.chart ? 'Akkorde und Begleitung ändern' : 'Noten bearbeiten'}</button>` : ''}${store.d.own.find((q) => q.id === song.id.replace('~', ''))?.tape ? '<button class="link" data-proof>Mit der Aufnahme vergleichen</button>' : ''}<button class="link" data-adj>Name, Tempo, Tonart</button><button class="link" data-give>An ein anderes Gerät schicken</button>` : ''}${song.own ? '<button class="link danger" data-del>Dieses Stück löschen</button>' : ''}</div>
      <div class="foot"><button class="btn ghost sq" data-hear aria-label="Anhören">${icon('ear')}</button><button class="btn" data-go>Spielen</button></div></div>`;
    $('[data-b]').onclick = back; const nd = $('[data-need]'); if (nd) nd.onclick = () => brauch(song, () => reopen(song.id, back)); const pl = $('[data-plan]'); if (pl) pl.onclick = () => parts(song, () => reopen(song.id, back), back); $('.teil').ontoggle = (e) => (more.open = e.target.open);
    $$('[data-aim]').forEach((b) => (b.onclick = () => { o.aim = +b.dataset.aim; Object.assign(o, AIM[o.aim][2]); draw(); }));
    redraw($('.peek'), () => { const { ctx, w, h } = fit($('.peek')); drawSheet(ctx, w, h, { ...song, r: song.r, l: song.l }, { ...c, bars: Math.min(c.bars, w > 640 ? 8 : 3, (song.pickup ? 1 : 0) + Math.max(1, Math.floor((w - 100) / (c.barBeats * (Math.min(...c.notes.map((n) => n.dur)) < .45 ? 56 : 30))))) }); });
    $('[data-druck]').onclick = () => printSheet(song); const du = $('[data-duo]'); if (du) du.onclick = () => duo(song, () => reopen(song.id, back)); const ha = $('[data-hand]'); if (ha) ha.onclick = () => activity((root) => handPage(root, () => { stopAll(); wake(false); reopen(song.id, back); }, sized(song), o.from), false);
    const kl = $('#kl'); if (kl) kl.onchange = () => { store.d.settings.small = kl.checked; store.save(); };
    const gr = $('#gr'); if (gr) gr.onchange = () => { store.d.settings.groove = gr.checked; store.save(); };
    const rc = $('[data-rec]'); if (rc) rc.onclick = () => drillRun({ t: 'record', song, title: song.title, text: 'Einmal ganz durch, egal was passiert. Danach hörst du es wie ein Publikum.', ask: ['Ich habe durchgespielt', 'Das Tempo blieb gleich', 'Die Melodie war gut zu hören'] }, () => songPage(song, back));
    const ed = $('[data-edit]'); if (ed) ed.onclick = () => { const w = store.d.own.find((q) => q.id === song.id); typeIn(structuredClone(w.chart ? { id: w.id, title: w.title, by: w.by, bpm: w.bpm, meter: w.meter, chart: w.chart } : w), back); };
    const gi = $('[data-give]'); if (gi) gi.onclick = async () => { const w = store.d.own.find((q) => q.id === song.id.replace('~', '')); try { unpack(pack(w), 'x'); } catch { return toast('Dieses Stück lässt sich leider nicht weitergeben.'); } if (await give(pieceFile(w))) toast('Öffne die Datei dort unter Lieder mit „Notendatei laden“.'); };
    const pf = $('[data-proof]'); if (pf) pf.onclick = () => proof(song.id.replace('~', ''), (n) => songPage(n, back)); const ad = $('[data-adj]'); if (ad) ad.onclick = () => adjust(song, (n) => songPage(n, back));
    const del = $('[data-del]'); if (del) del.onclick = () => { if (!del.dataset.sure) { del.dataset.sure = 1; del.textContent = 'Wirklich löschen? Noch mal tippen.'; return; } const id = song.id.replace('~', ''); dropTape(id); store.d.own = store.d.own.filter((q) => q.id !== id); delete store.d.songs[id]; delete store.d.songs[id + '~']; delete store.d.parts[id]; delete store.d.parts[id + '~']; if (store.d.goal?.replace('~', '') === id) store.d.goal = null; store.saveOwn(); store.save(); back(); };
    $$('[data-fas]').forEach((b) => (b.onclick = () => { const id = song.id.replace('~', '') + b.dataset.fas; if (id !== song.id) songPage(songById(id), back); })); const wi = $('[data-wish]'); if (wi) wi.onclick = () => { store.d.goal = song.id; store.save(); toast('Das ist jetzt dein Wunschlied. Unter Training siehst du den Weg dorthin.'); draw(); };
    $$('.song .seg button[data-k]').forEach((b) => (b.onclick = () => { o[b.dataset.k] = b.dataset.v; draw(); }));
    const sp = $('#sp'); if (sp) sp.oninput = () => { o.speed = +sp.value; $('#spv').textContent = `${o.speed} %`; };
    $('[data-loop]').onclick = () => loop(tools, { song: sized(song), from: o.from, to: o.to, hands: o.hands, view: o.view === 'blind' ? 'sheet' : o.view, speed: Math.max(.5, Math.min(1, o.mode === 'tempo' ? o.speed / 100 : .6)) }, () => songPage(song, back));
    $('#fr').onchange = (e) => { o.from = +e.target.value; o.to = Math.max(o.to, o.from); draw(); };
    $('#to').onchange = (e) => { o.to = +e.target.value; o.from = Math.min(o.to, o.from); draw(); };
    $('[data-hear]').onclick = () => run('listen'); $('[data-go]').onclick = () => run(o.mode);
    const run = (mode) => activity(async (root) => {
      const again = () => { stopAll(); wake(false); songPage(song, back); };
      const part = o.from > 0 || o.to < c.bars - 1, box = Object.assign(document.createElement('div'), { className: 'step' }); root.append(box);
      const base = { song: sized(song), hands: mode === 'listen' && two ? 'b' : o.hands, mode, view: mode === 'listen' ? 'help' : o.view, speed: mode === 'wait' ? 1 : mode === 'listen' ? .9 : o.speed / 100, flow: true, groove: store.d.settings.groove && !etude ? styleFor(song) : null, ...(part ? { from: o.from, to: o.to } : {}) };
      if (mode === 'listen') { const { Player } = await import('./play.js'); return new Player(box, { ...base, onExit: again, onEnd: again }); }
      await practise(box, base, { exit: again, onResult: (r) => { const saved = part ? {} : saveSong(song, r) || {}, bonus = !part && r.acc >= .2 && tickAny(['song', song.id], ['part', song.id]); reward(12 * r.acc, 'g' + song.id, bonus ? [[40]] : []); saved.points = reward.sum + (saved.gain || 0) * 25; return saved; } });
      if (root.isConnected) closing(box, again);
    });
  };
  draw();
}

// ——— Üben
const POOLS = [
  ['c4 d4 e4 f4 g4', 'C bis G', null], ['c4 d4 e4 f4 g4 a4 b4 c5', 'Ganze Oktave', 'ah'], ['c3 d3 e3 f3 g3 a3 b3', 'Bassschlüssel', 'bass'],
  ['c3 d3 e3 f3 g3 a3 b3 c4 d4 e4 f4 g4 a4 b4 c5', 'Beide Schlüssel', 'bass'], ['f4 f#4 g4 g#4 a4 bb4 b4 c5 c#5 d5', 'Mit Vorzeichen', 'kreuz'], ['g4 a4 b4 c5 d5 e5 f5 g5 a5', 'Hohe Noten', 'menuett'],
];
function ueben() {
  checkQuests(); const d = store.d, p = plan(), todo = planNext(), nx = nextLesson(), way = goalWay(), neu = freshToday(), did = p.items.filter((i) => i.done).length, tired = dueSongs() > 5 || (dueSongs() > 0 && Object.values(d.lessons).filter((x) => x.day === dayKey()).length > 2), hb = Math.max(0, ...Object.values(d.hunt).filter(Number.isFinite));
  const et = [...ETUDES].sort((a, b) => (a.level > stageNow() + 1) - (b.level > stageNow() + 1)).map((e) => `<li><button data-e="${e.id}"><span class="t">${e.title}<small>${e.by}${e.level > stageNow() + 1 ? `, ab Stufe ${e.level}` : ''}</small></span><b class="bpm">${+d.etudes[e.id] ? +d.etudes[e.id] + ' Schläge' : 'neu'}</b></button></li>`).join('');
  shell(`${stats()}<section class="plan"><div class="ph">${toni(todo ? 'froh' : 'jubel')}<div><h2>${todo ? 'Dein Training heute' : 'Training geschafft'}</h2><p>${todo ? (p.back && !did ? 'Schön, dass du wieder da bist. Heute nur Bekanntes.' : `${did} von ${p.items.length} erledigt`) : neu.length ? `Heute neu: ${neu.slice(-3).map(esc).join(', ')}` : 'Morgen gibt es ein neues.'}</p></div></div><ol>${p.items.map((i, k) => `<li class="${i.done ? 'done' : i === todo ? 'cur' : ''}"><button data-b="${k}"><i>${i.done ? icon('check') : k + 1}</i><span>${blockName(i)}<small>${i.done ? 'Erledigt' : blockSub(i)}</small></span></button></li>`).join('')}</ol><button class="btn" data-go>${todo ? (did ? 'Weiter trainieren' : 'Training starten') : tired ? 'Ein Lied auffrischen' : nx ? 'Noch eine Lektion' : 'Noch eine Runde'}</button>${todo ? '<button class="link" data-quick>Nur drei Minuten Zeit?</button>' : ''}</section>
    <section class="box daily"><h2>Tagesaufgaben</h2><ul>${quests().map((q) => `<li class="${q.done ? 'done' : ''}"><i>${icon(q.done ? 'check' : 'target')}</i><span>${q.t}<b class="xp"><i style="width:${(q.v / q.n) * 100}%"></i></b></span><em>${q.done ? 'geschafft' : q.n > 1 ? `${q.v}/${q.n}` : '+15'}</em></li>`).join('')}</ul></section>
    <section class="box wish"><button data-goal>${icon('gem')}<span>${way ? (way.left ? `<strong>Noch ${plural(way.left, 'Lektion', 'Lektionen')} bis ${esc(way.title)}</strong>Dein Wunschlied` : `<strong>${esc(way.title)}: du bist so weit</strong>Tipp hier und such dir ein neues Ziel`) : '<strong>Was willst du mal spielen?</strong>Such dir ein Wunschlied aus'}</span>${icon('next')}</button>${way ? `<button class="link" data-step hidden></button><button class="link" data-nw>Was brauche ich dafür?</button><button class="link" data-way>${way.left ? 'Schon mal in Abschnitten anfangen' : 'In Abschnitten lernen'}</button>` : ''}</section>
    <h2 class="lh">Fähigkeiten</h2><p class="lp">Schaffst du eine Übung zweimal gut, wird sie schwerer.</p>
    <ul class="skills">${SKILLS.map((k) => { const s = skillOf(k.id), ok = lessonDone(k.need) || d.settings.unlock, nl = LESSONS.find((l) => l.id === k.need); return `<li class="${ok ? '' : 'shut'}"><button data-k="${k.id}" ${ok ? '' : 'data-shut'}><b class="no">${ok ? s.lv : icon('lock')}</b><span class="t">${k.title}<small>${ok ? k.name(s.lv) : `Ab Stufe ${nl.stage + 1}: ${nl.title}`}</small></span>${ok ? ladder(k) : ''}</button></li>`; }).join('')}</ul>
    <h2 class="lh">Musik machen</h2><div class="tr"><button data-x="band" class="wide band-b"><strong>Mit Band spielen</strong><span>Schlagzeug, Bass und du</span>${BEAT}</button><button data-x="vier" class="wide band-b vier-b"><strong>Zu zweit spielen</strong><span>Ein Lied, zwei Leute, ein Klavier</span>${FOUR}</button><button data-x="film" class="wide band-b film-b"><strong>Filmmusik bauen</strong><span>Schicht für Schicht, dann heißt es: Film ab</span>${REEL}</button>${['free', 'rec', 'duell'].map(tile).join('')}<button data-x="new"><strong>Selbst schreiben</strong><span>Dein eigenes Akkordblatt</span></button></div>
    <h2 class="lh">Noten und Tasten</h2><div class="tr"><button data-x="jagd" class="wide hunt-b"><strong>Notenjagd</strong><span>${hb ? `Dein Rekord: ${hb} Noten` : 'Fang die Noten, bevor sie entwischen'}</span><canvas></canvas></button>${['read', 'find'].map(tile).join('')}</div>
    <h2 class="lh">Werkzeuge</h2><ul class="wz">${['haltung', 'metronome', 'pedal', 'look', 'zirkel', 'lexicon', 'papier'].map((k) => `<li><button data-x="${k}"><i>${icon(TOOLS[k].i)}</i><span class="t">${TOOLS[k].t}<small>${TOOLS[k].s}</small></span>${icon('next')}</button></li>`).join('')}</ul>
    <h2 class="lh">Tempo steigern</h2><p class="lp">Wenn ein Tempo sauber klappt, geht es etwas schneller weiter. Gezählt wird in Schlägen pro Minute.</p><ul class="list">${et}</ul>`); bindStats();
  snippet($('.hunt-b canvas'), { notes: 'e4 g4 d4 f4 c5', plain: true });
  $$('[data-b]').forEach((b) => (b.onclick = () => startBlock(p.items[+b.dataset.b]))); const qk = $('[data-quick]'); if (qk) qk.onclick = quick;
  const sp = $('[data-step]'); if (sp) ready().then(() => { const g = songById(way.id), x = g && sp.isConnected && nextRung(g); if (x) { sp.hidden = false; sp.textContent = `Nächstes Zwischenstück: ${x.song.title}`; sp.onclick = () => songPage(x.song, render); } });
  const nw = $('[data-nw]'); if (nw) nw.onclick = () => brauch(songById(way.id), render);
  const wy = $('[data-way]'); if (wy) wy.onclick = () => { const w = songById(way.id); (sections(compile(w)).length > 1 ? parts : songPage)(w, render); };
  $('[data-goal]').onclick = () => sheet(`<h2>Dein Wunschlied</h2><p class="cap">Du siehst dann immer, wie weit es noch ist.</p><div class="chips">${GOALS.map(([id, t]) => `<button data-i="${id}" aria-pressed="${d.goal === id}">${t}<small>Stufe ${LESSONS.find((l) => l.steps.some((q) => q.song === id)).stage + 1}</small></button>`).join('')}${own().map((s) => `<button data-i="${s.id}" aria-pressed="${d.goal === s.id}">${esc(s.title)}<small>${hardText(s)}</small></button>`).join('')}</div><p class="cap">Dein Lied fehlt? Lade es unter Lieder bei „Eigene Lieder“.</p>`, (q, close) => $$('[data-i]', q).forEach((b) => (b.onclick = () => { d.goal = b.dataset.i; store.save(); close(); render(); })));
  $('[data-go]').onclick = () => { if (todo) return startBlock(todo); if (tired) return songPage(songById(dueSong())); if (nx) return lesson(nx); skillRun('blatt'); };
  $$('[data-k]').forEach((b) => (b.onclick = () => (b.dataset.shut !== undefined ? toast('Das kommt im Lernpfad noch dran. Dort lernst du, wie es geht.') : skillRun(b.dataset.k))));
  $$('[data-x]').forEach((b) => (b.onclick = () => TOOLS[b.dataset.x].run(b.dataset.x)));
  $$('[data-e]').forEach((b) => (b.onclick = () => etude(songById(b.dataset.e))));
}
/** Alles zum freien Üben: Titel, Zeile darunter, Zeichen, Start */
const TOOLS = {
  band: { t: 'Mit Band spielen', s: 'Schlagzeug, Bass und du', run: () => activity(bandPage, false) }, free: { t: 'Einfach spielen', s: 'Zeigt Töne und Akkorde', run: () => free() }, vier: { t: 'Zu zweit spielen', s: 'Ein Lied, zwei Leute', run: () => pickDuo() }, film: { t: 'Filmmusik bauen', s: 'Schicht für Schicht', run: () => activity((root, exit) => filmPage(root, exit, (o) => { exit(); if (keepOwn(o)) songPage(songById(o.id), render); })) }, duell: { t: 'Tonkoffer', s: 'Merkspiel für zwei', run: () => activity(duellPage) }, new: { t: 'Selbst schreiben', s: 'Dein eigenes Akkordblatt', run: () => typeIn(newChart([]), render) },
  rec: { t: 'Aufnehmen', s: 'Dir selbst zuhören', run: () => drillRun({ t: 'record', text: 'Spiel etwas, das du gerade übst. Danach hörst du es wie ein Publikum.', solo: true, ask: ['Das Tempo blieb gleich', 'Die Melodie war gut zu hören', 'Ich habe bei Fehlern weitergespielt'] }) },
  jagd: { t: 'Notenjagd', s: 'Fang die Noten', run: () => hunt() }, read: { t: 'Noten lesen', s: 'Fragt öfter, was noch wackelt', run: () => choose('read') }, find: { t: 'Tasten finden', s: 'Name sehen, Taste treffen', run: () => choose('find') },
  haltung: { t: 'Haltung und Technik', s: 'Kurzer Check und Hilfe, wenn es hakt', i: 'me', run: () => activity((root, exit) => haltungPage(root, exit, { offen: (id) => { const l = LESSONS.find((x) => x.id === id); return !!l && (store.d.settings.unlock || l.stage <= store.d.passed); }, open: (id) => lesson(LESSONS.find((x) => x.id === id)) }), false) },
  metronome: { t: 'Metronom', s: 'Klick oder Schlagzeug', i: 'metro', run: () => metronome() }, pedal: { t: 'Pedal üben', s: 'Sauber wechseln, ohne Matsch', i: 'foot', run: () => drillRun({ t: 'pedal', title: 'Pedalwechsel im Takt', text: 'Greif die Akkorde mit links, vier Schläge lang. Der Fuß geht hoch, wenn die Finger drücken, und gleich wieder runter.', prog: [['C', 'F', 'G', 'C'], ['Am', 'F', 'C', 'G'], ['Dm', 'G', 'C', 'Am'], ['F', 'C', 'Bb', 'F']][Math.floor(Math.random() * 4)] }) },
  look: { t: 'Akkorde und Tonleitern', s: 'Sehen, hören, Fingersatz', i: 'chord', run: () => look() }, zirkel: { t: 'Quintenzirkel', s: 'Alle Tonarten zum Antippen', i: 'ring', run: () => circle() }, lexicon: { t: 'Musiklexikon', s: 'Was heißt das noch mal?', i: 'book', run: () => lexicon() }, papier: { t: 'Notenpapier', s: 'Leer, zum Selberschreiben', i: 'paper', run: () => blankSheet() },
};
const tile = (k) => `<button data-x="${k}"><strong>${TOOLS[k].t}</strong><span>${TOOLS[k].s}</span></button>`;
/** Schlagzeugraster als Bild: Becken, kleine und große Trommel */
const BEAT = `<svg class="beat" viewBox="0 0 160 66" aria-hidden="true">${['x.x.x.x.x.x.x.x.', '....x.......x...', 'x.....x.x.......'].map((r, y) => [...r].map((c, x) => `<rect x="${x * 10 + 1}" y="${y * 22 + 2}" width="7.500" height="17" rx="3" class="${c === 'x' ? 'abc'[y] : ''}"/>`).join('')).join('')}</svg>`;
/** Zwei Leute an einer Tastatur: links blau, rechts orange */
const FOUR = `<svg class="beat" viewBox="0 0 160 66" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<rect x="${i * 11.4 + .5}" y="14" width="10" height="50" rx="3" class="${[1, 3, 5].includes(i) ? 'a' : [8, 9, 11].includes(i) ? 'b' : 'w'}"/>`).join('')}${[0, 1, 3, 4, 5, 7, 8, 10, 11, 12].map((i) => `<rect x="${i * 11.4 + 8}" y="14" width="6.500" height="30" rx="2" class="s"/>`).join('')}<circle cx="40" cy="5" r="4.500" class="a"/><circle cx="110" cy="5" r="4.500" class="b"/></svg>`;
/** Vier Schichten, die nacheinander einsetzen */
const REEL = `<svg class="beat" viewBox="0 0 160 66" aria-hidden="true">${[[0, 'a', 20], [1, 'b', 40], [2, 'c', 80], [3, 'd', 40]].map(([y, c, w]) => Array.from({ length: Math.ceil((160 - y * 40) / w) }, (_, i) => `<rect x="${y * 40 + i * w + 1}" y="${50 - y * 16}" width="${w - 3}" height="12" rx="4" class="${c}"/>`).join('')).join('')}</svg>`;
/** Passt zur gerade geschafften Lektion: nach dem ersten Mal einmal anbieten */
const FITS = { schwarzfrei: 'free', geburtstag: 'vier', blatt1: 'jagd', dreivier: 'metronome', klick: 'metronome', cdur: 'look', pop: 'band', woerter: 'lexicon', pedal: 'pedal', zirkel: 'zirkel', leadsheet: 'new', blues12: 'band', weiter: 'papier', schichten: 'film', quinten: 'film' };
/** Nachschlagewerk für Akkorde und Tonleitern */
function look() {
  const R = ['c', 'c#', 'db', 'd', 'eb', 'e', 'f', 'f#', 'gb', 'g', 'g#', 'ab', 'a', 'bb', 'b'], o = { r: 'c', k: 'a:', inv: 0, h: 'r' };
  sheet(`<h2></h2><div class="bars-s"><select id="lr" aria-label="Grundton">${R.map((x) => `<option value="${x}">${nameP(rootP(x))}</option>`).join('')}</select><select id="lk" aria-label="Art"><optgroup label="Akkorde">${Object.entries(QUAL).map(([k, q]) => `<option value="a:${k}">${q.n}</option>`).join('')}</optgroup><optgroup label="Tonleitern">${Object.entries(MODES).map(([k, q]) => `<option value="s:${k}">${q.n}</option>`).join('')}</optgroup></select></div><canvas class="lookc"></canvas><div class="keysbox lookk"></div><div class="look-h"></div><p class="cap" id="lt"></p><div class="row"><button class="btn ghost" id="li">Umkehren</button><button class="btn" id="lh">Anhören</button></div>`, (d) => {
    const q = (x) => d.querySelector(x); let ms = [];
    const draw = () => {
      const [t, k] = [o.k[0], o.k.slice(2)], sym = o.r[0].toUpperCase() + o.r.slice(1) + k, n = t === 'a' ? chordTones(sym, 4, o.inv % QUAL[k].iv.length) : [...scaleTones(o.r, k, 4), { ...rootP(o.r, 5), midi: midi(o.r + 5) }]; ms = n.map((x) => x.midi);
      q('h2').textContent = t === 'a' ? `${chordName(sym)} (${symText(sym)})` : `${nameP(rootP(o.r))} ${MODES[k].n}`; q('#li').hidden = t !== 'a';
      const K = new Keys(q('.lookk'), 60, Math.max(83, ...ms), { names: true }); ms.forEach((m) => K.mark(m, 'mark'));
      // Tonleitern mit Fingersatz spielt eine Hand vor
      const H = q('.look-h'); let seq = null; H.innerHTML = ''; if (t === 's' && MODES[k].iv.length === 7) try { seq = scaleSong(o.r, k, { hands: o.h })[o.h]; } catch { /* seltene Tonart ohne Fingersatz */ } q('.lookk').hidden = !!seq;
      if (seq) { H.innerHTML = `<div class="seg" role="group"><button data-h="l" aria-pressed="${o.h === 'l'}">Links</button><button data-h="r" aria-pressed="${o.h === 'r'}">Rechts</button></div>`; H.querySelectorAll('[data-h]').forEach((b) => (b.onclick = () => { o.h = b.dataset.h; draw(); })); handView(H, { seq, left: o.h === 'l', bpm: 84 }); }
      q('#lt').textContent = `Töne: ${n.map(nameP).join(', ')}`; warm(ms);
      requestAnimationFrame(() => q('.lookc').isConnected && snippet(q('.lookc'), { notes: t === 'a' ? n.map(write).join('+') + ':4' : n.map((x) => write(x) + ':1').join(' '), plain: true }));
    };
    q('#lk').value = o.k; q('#lr').onchange = (e) => { o.r = e.target.value; o.inv = 0; draw(); }; q('#lk').onchange = (e) => { o.k = e.target.value; o.inv = 0; draw(); };
    q('#li').onclick = () => { o.inv++; draw(); }; q('#lh').onclick = () => { stopAll(); const hb = q('.hv-b'); if (hb) return hb.click(); const t = now() + .1, a = o.k[0] === 'a'; ms.forEach((m, i) => playNote(m, { t: t + i * (a ? .22 : .3), dur: a ? .3 : .35 })); if (a) ms.forEach((m) => playNote(m, { t: t + ms.length * .22 + .15, dur: 1.4, vel: .5 })); };
    draw();
  });
}
/** Notenjagd: ein Notenvorrat, drei Leben, eigener Rekord je Vorrat */
function hunt() {
  const L = POOLS.map((p, i) => [...p, i]).filter(([n]) => !/c3.*g4/.test(n));
  sheet(`<h2>Notenjagd</h2><p class="cap">Drei Leben, es wird immer schneller. Welche Noten jagst du?</p><div class="chips">${L.map(([, t, need, i]) => `<button data-i="${i}">${t}<small>${store.d.hunt[i] ? `Rekord: ${store.d.hunt[i]}` : need && !lessonDone(need) ? 'kommt im Lernpfad noch dran' : 'noch kein Rekord'}</small></button>`).join('')}</div>`, (d, close) => $$('[data-i]', d).forEach((b) => (b.onclick = () => { close(); huntRun(+b.dataset.i); })));
}
function huntRun(p) {
  activity(async (root, exit) => {
    root.innerHTML = `<header class="top"><button class="ic" aria-label="Beenden">${icon('close')}</button><small class="ttl">${POOLS[p][1]}</small><b class="combo"></b></header><div class="step"></div>`; $('.ic', root).onclick = exit;
    const box = $('.step', root), r = await runStep(box, { t: 'jagd', notes: POOLS[p][0].split(' ') }, { exit }); if (!root.isConnected) return;
    const old = store.d.hunt[p] || 0, rec = r.hits > old, even = r.hits && r.hits === old; if (rec) store.d.hunt[p] = r.hits; bump('jagd', r.hits); store.save(); const gain = reward(Math.min(40, r.hits / 1.5), 'jagd' + p);
    box.className = 'step result'; box.innerHTML = `<div class="txt big mid">${toni(rec ? 'jubel' : 'froh', 'hop')}<small>Notenjagd, ${POOLS[p][1]}</small><h2>${rec ? (old ? 'Neuer Rekord' : 'Erster Rekord') : !r.hits ? 'Alle entwischt' : even ? 'Rekord eingestellt' : r.hits >= old * .8 ? 'Knapp am Rekord' : 'Gut gejagt'}</h2><p>${rec ? (old ? 'So viele hast du noch nie gefangen.' : 'Mal sehen, wann du ihn schlägst.') : !r.hits ? 'Die ersten Noten kommen langsam. Versuch es gleich noch mal.' : `Dein Rekord steht bei ${old}.`}</p>${tiles([['Gefangen', r.hits, '', 'g'], ...(root.run.best > 2 ? [['Beste Serie', root.run.best, '', 'r']] : []), ['Punkte', reward.sum, '', 'y']])}${gain}</div><div class="foot"><button class="btn ghost" data-e>Fertig</button><button class="btn" data-a>Noch mal</button></div>`; countUp(box); if (rec) { confetti(root); fanfare(3); } else fanfare(1);
    $('[data-e]', box).onclick = () => { stopAll(); closing(box, exit); }; $('[data-a]', box).onclick = () => huntRun(p);
  });
}
function choose(kind) {
  sheet(`<h2>${kind === 'read' ? 'Welche Noten?' : 'Welche Tasten?'}</h2><div class="chips">${POOLS.map(([, t, need], i) => `<button data-i="${i}">${t}${need && !store.d.lessons[need] ? '<small>kommt im Lernpfad noch dran</small>' : ''}</button>`).join('')}</div>`, (d, close) => $$('[data-i]', d).forEach((b) => (b.onclick = () => {
    close(); const notes = POOLS[b.dataset.i][0].split(' ');
    drillRun(kind === 'read' ? { t: 'read', notes, n: 15 } : { t: 'find', title: 'Finde die Taste', notes: Array.from({ length: 12 }, () => notes[Math.floor(Math.random() * notes.length)]).filter((x, i, a) => x !== a[i - 1]), show: 'late' });
  })));
}
function drillRun(step, back) {
  activity(async (root, home) => {
    const exit = () => { home(); back?.(); };
    root.innerHTML = `<header class="top"><button class="ic" aria-label="Beenden">${icon('close')}</button><div class="pbar"><i></i></div><b class="combo"></b></header><div class="step"></div>`; $('.ic', root).onclick = exit;
    const box = $('.step', root), r = await runStep(box, step, { exit }); if (!root.isConnected) return;
    if (r.score === null) return exit(); const pct = Math.round(r.score * 100); const gain = reward(10 * (r.score < .2 ? .1 : Math.max(.3, r.score)), 'd' + step.t);
    box.className = 'step result'; box.innerHTML = `<div class="txt big mid">${toni(pct >= 80 ? 'jubel' : 'froh', 'hop')}<h2>${pct >= 80 ? 'Stark' : pct >= 50 ? 'Das wird' : 'Schwerer Brocken'}</h2><p>${pct >= 80 ? 'Stark. Morgen noch eine Runde, dann bleibt es hängen.' : 'Was noch hakt, kommt beim nächsten Mal öfter dran.'}</p>${tiles([['Punkte', reward.sum, '', 'y'], ['Richtig', pct, ' %', 'g'], ...(root.run.best > 2 ? [['Beste Serie', root.run.best, '', 'r']] : [])])}${gain}</div><div class="foot"><button class="btn ghost" data-a>Noch mal</button><button class="btn" data-e>Weiter</button></div>`; countUp(box); if (pct >= 80) fanfare(2);
    $('[data-e]', box).onclick = () => { stopAll(); closing(box, exit); }; $('[data-a]', box).onclick = () => drillRun(step, back);
  });
}
function etude(song) {
  let bpm = store.d.etudes[song.id] ? store.d.etudes[song.id] + 4 : song.bpm;
  activity((root, exit) => {
    root.innerHTML = `<div class="step"></div>`; const box = $('.step', root);
    const ask = (msg) => {
      box.className = 'step introcard'; box.innerHTML = `<div class="txt big"><small>${song.title}</small><h2>${bpm} Schläge</h2><p>${msg}</p></div><div class="foot col"><div class="row"><button class="btn ghost" data-m aria-label="Langsamer">Langsamer</button><button class="btn ghost" data-p aria-label="Schneller">Schneller</button></div><button class="btn" data-g>Start</button><button class="link" data-e>Beenden</button></div>`;
      const set = (d) => { bpm = Math.max(40, Math.min(200, bpm + d)); $('h2', box).textContent = `${bpm} Schläge`; };
      $('[data-m]', box).onclick = () => set(-4); $('[data-p]', box).onclick = () => set(4); $('[data-e]', box).onclick = exit;
      $('[data-g]', box).onclick = async () => {
        const { Player } = await import('./play.js'); box.className = 'step';
        new Player(box, { song: song, mode: 'tempo', speed: bpm / song.bpm, onExit: exit, onEnd: (r) => {
          if (r.acc >= .9) { const old = store.d.etudes[song.id] || 0; store.d.etudes[song.id] = Math.max(old, bpm); store.save(); newBadges().forEach((b) => toast(`Neues Abzeichen: ${b.title}`)); chime(); const was = bpm; bpm += 4; ask(`${was} Schläge pro Minute sitzen${was > old && old ? ', neuer Rekord' : ''}. Jetzt etwas schneller?`); } else { const was = bpm; if (r.acc < .7) bpm = Math.max(40, bpm - 4); ask(`${Math.round(r.acc * 100)} % getroffen. ${was !== bpm ? 'Ein bisschen langsamer, dann wird es sauber.' : 'Noch mal, gleiches Tempo.'}`); }
        } });
      };
    };
    ask('Alle Töne gleich laut und gleich lang. Ab 90 % geht es eine Stufe höher.');
  });
}
const newChart = (bars) => ({ id: 'own-' + Date.now().toString(36), title: 'Meine Akkorde', bpm: 76, meter: [4, 4], chart: { bars, style: 'ruhig', times: 1 } });
function circle() { activity((root, exit) => circlePage(root, exit, (id) => songPage(songById(id), render)), false); }
function free() { activity((root, exit) => freePlay(root, exit, (bars) => typeIn(newChart(bars), render))); }

// ——— Ich
let alleAb = false;
function ich() {
  const d = store.d, tot = Math.floor(Object.values(d.days).reduce((a, b) => a + b, 0) / 60), days = Array.from({ length: 14 }, (_, i) => daysAgo(13 - i)), ms = days.map(minutesOn), top = Math.max(d.settings.goal, ...ms), best = Object.values(d.songs).filter((s) => s.stars >= 2).length;
  const notes = 'c3 d3 e3 f3 g3 a3 b3 c4 d4 e4 f4 g4 a4 b4 c5 d5 e5 f5 g5'.split(' ').map(midi);
  const alone = isApp(), show = SONGS.filter((s) => d.songs[s.id]?.stars >= 2);
  shell(`<header class="hero slim me">${toni('froh')}<h1>${d.name ? esc(d.name) : 'Dein Fortschritt'}</h1><div class="two-ic"><button class="ic" data-team aria-label="Spieler wechseln">${icon('team')}</button><button class="ic set" aria-label="Einstellungen">${icon('gear')}</button></div>
      <dl><div><dt>Level, ${rank(levelFor(d.xp))}</dt><dd>${levelFor(d.xp)}</dd></div><div><dt>Tage in Serie</dt><dd>${streak()}</dd></div><div><dt>Minuten geübt</dt><dd>${tot}</dd></div></dl></header>
    ${alone ? '' : `<section class="box inst"><h2>Als App aufs Handy</h2><p>Ohne App Store, direkt vom Browser. Dann läuft Tastatour auch ohne Internet, und dein Fortschritt ist besser geschützt.</p><button class="btn" data-inst>${install.ready ? 'Installieren' : 'So geht’s'}</button></section>`}
    ${needBackup() ? `<section class="box save"><h2>Sichere deinen Fortschritt</h2><p>${d.saved ? 'Deine letzte Sicherung ist über einen Monat alt.' : 'Du hast schon richtig viel geschafft.'} Leg eine Kopie in deine Dateien oder schick sie dir selbst. Dann ist auch bei einem neuen Handy alles da.</p><button class="btn" data-save>Jetzt sichern</button></section>` : ''}
    <section class="box"><h2>Euer Klavier</h2>${klavier()}<p class="cap">${freed()} von 88 Tasten sind wieder da. Lektionen befreien einzelne, jeder Sieg über den Fiesling den Rest einer Welt. Tipp eine freie Taste an, dann klingt sie.</p></section>
    <section class="box"><h2>Eure Hefte</h2><p class="cap top">Die Geschichte von Toni und Melli. Neue Hefte gibt es nach manchen Siegen.</p><div class="regal">${regal(d.passed).map(([k, t, n, ok, w]) => `<button data-heft="${k}" ${ok ? '' : 'disabled'}><b>${n}</b><span>${ok ? t : w === 15 ? 'Vor dem letzten Kampf' : `Nach dem Sieg in Welt ${w}`}</span></button>`).join('')}</div>${d.passed ? '<button class="link" data-spuren>Alle Spuren ansehen</button>' : ''}</section>
    <section class="box"><h2>Deine Figur</h2><div class="helden klein">${HEROES.map(([id, t]) => `<button data-held="${id}" aria-pressed="${heldOf(d.settings.held, d.settings.look) === id}">${toni('froh', '', id)}<strong>${t}</strong></button>`).join('')}</div></section>
    <section class="box"><h2>Dein Können</h2><p class="cap top">Stufe ${stageNow()} von 16 im Lernpfad, ${plural(best, 'Lied', 'Lieder')} im Griff</p><div class="parts">${SKILLS.map((k) => { const s = skillOf(k.id); return `<div><span>${k.title}</span><b><i class="ok" style="width:${(s.top ? 1 : (s.lv - 1 + s.ok / 2) / k.max) * 100}%"></i></b><em>${lessonDone(k.need) ? s.lv : '–'}</em></div>`; }).join('')}</div></section>
    <section class="box"><h2>Abzeichen <small>${Object.keys(d.badges).length} von ${BADGES.length}</small></h2><div class="bdg">${(alleAb ? BADGES : [...BADGES.filter((b) => d.badges[b.id]).slice(-3), ...BADGES.filter((b) => !d.badges[b.id]).slice(0, 3)]).map((b) => `<div class="badge ${d.badges[b.id] ? 'on' : ''}"><b>${icon(b.pic)}</b><span><strong>${b.title}</strong>${b.text}</span></div>`).join('')}</div><button class="link" data-ab>${alleAb ? 'Weniger zeigen' : `Alle ${BADGES.length} zeigen`}</button></section>
    <section class="box"><h2>Mein Konzert</h2>${show.length > 2 ? `<p class="cap top">Du kannst ${show.length} Lieder im Takt. Das reicht für einen Auftritt: drei Lieder hintereinander.</p><button class="btn ghost" data-gig>Konzert geben</button>` : `<p class="cap top">Noch ${plural(3 - show.length, 'Lied', 'Lieder')} mit zwei Sternen, dann kannst du ein Konzert geben.</p>`}<h3>Aufnahmen</h3><p class="cap top">${d.takes ? 'Hör dir an, wie du früher geklungen hast.' : 'Nimm ein Lied auf, das du kannst. In ein paar Wochen staunst du über den Unterschied.'}</p><div class="takes"></div></section>
    <section class="box"><h2>Letzte zwei Wochen</h2><div class="chart" role="img" aria-label="Minuten pro Tag, heute ${ms[13]}"><i class="goal" style="bottom:${(d.settings.goal / top) * 100}%"></i>${days.map((x, i) => `<div><b class="${ms[i] >= d.settings.goal ? 'hit' : ''}" style="height:${(ms[i] / top) * 100}%"></b><span>${'So Mo Di Mi Do Fr Sa'.split(' ')[x.getDay()]}</span></div>`).join('')}</div><p class="cap">Linie: dein Tagesziel von ${d.settings.goal} Minuten</p></section>
    <section class="box"><h2>So sicher liest du</h2><div class="nm">${notes.map((m) => { const s = strength((m < 60 ? 'l' : 'r') + m); return `<div class="${s >= .75 ? 'hi' : s >= .4 ? 'mid' : s ? 'lo' : ''}"><b style="height:${s * 100}%"></b><span>${nameOf(m)}</span></div>`; }).join('')}</div><p class="cap">Vom tiefen C bis zum hohen G. Voll heißt: richtig und ohne langes Überlegen.</p></section>
    <section class="box"><h2>Aussehen</h2><p class="cap top">Gilt nur für dich. Andere Spieler wählen ihr eigenes.</p><div class="cols four">${LOOKS.map((v) => `<button data-lk="${v.id}" aria-pressed="${lookOf(d.settings.look) === v}"><i style="background:linear-gradient(135deg,${v.dots[0]} 0 34%,${v.dots[1]} 34% 67%,${v.dots[2]} 67%)"></i>${v.t}</button>`).join('')}</div></section>
    <section class="box"><h2>Farben</h2><p class="cap top">Neue Farben schaltest du mit deinem Level frei.</p><div class="cols">${THEMES.map((x) => toneOf(x, lookOf(d.settings.look))).map(([id, t, lv, c]) => { const ok = levelFor(d.xp) >= lv; return `<button data-th="${id}" ${ok ? '' : 'disabled'} aria-pressed="${d.settings.theme === id}"><i style="background:${c}">${ok ? (d.settings.theme === id ? icon('check') : '') : icon('lock')}</i>${ok ? t : `Level ${lv}`}</button>`; }).join('')}</div></section>
    <section class="box"><h2>Klänge</h2><p class="cap top">So klingt die App, wenn sie dir vorspielt oder dich begleitet.</p><div class="cols snd">${SOUNDS.map(([id, t, lv]) => { const ok = levelFor(d.xp) >= lv; return `<button data-sn="${id}" ${ok ? '' : 'disabled'} aria-pressed="${d.settings.sound === id}"><i>${icon(ok ? (d.settings.sound === id ? 'check' : 'note') : 'lock')}</i>${ok ? t : `Level ${lv}`}</button>`; }).join('')}</div></section>`);
  $('[data-ab]').onclick = () => { alleAb = !alleAb; render(); };
  $('.set').onclick = settings; $('[data-team]').onclick = () => who(true); $$('[data-heft]').forEach((b) => (b.onclick = () => activity((root, exit) => story(root, exit, { heft: +b.dataset.heft || b.dataset.heft, end: 'Fertig' }), false))); const sp = $('[data-spuren]'); if (sp) sp.onclick = () => sheet(`<h2>Eure Spuren</h2>${Array.from({ length: d.passed }, (_, i) => [i, spur(i)]).filter((x) => x[1]).map(([i, x]) => `<div class="spurb">${x.bild}<small>Welt ${i + 1}, ${boss(i)[5]}</small><p>${x.text}</p></div>`).join('')}<button class="btn" data-ok>Zu</button>`, (v, close) => { $('[data-ok]', v).onclick = close; }); $$('[data-held]').forEach((b) => (b.onclick = () => { d.settings.held = b.dataset.held; store.save(); theme(); render(); })); $$('[data-lk]').forEach((b) => (b.onclick = () => { d.settings.look = b.dataset.lk; d.settings.theme = THEMES[0][0]; store.save(); theme(); render(); }));
  $$('[data-th]').forEach((b) => (b.onclick = () => { d.settings.theme = b.dataset.th; store.save(); theme(); render(); }));
  $$('[data-sn]').forEach((b) => (b.onclick = () => { d.settings.sound = b.dataset.sn; store.save(); theme(); $$('[data-sn]').forEach((q) => { const on = q === b; q.setAttribute('aria-pressed', on); if (!q.disabled) q.firstChild.innerHTML = icon(on ? 'check' : 'note'); }); audio(); stopAll(); [60, 64, 67, 72].forEach((k, i) => playNote(k, { t: now() + .08 + i * .22, dur: .6, vel: .6 })); }));
  concert($('.takes')); const gb = $('[data-gig]'); if (gb) gb.onclick = () => program(show);
  const ins = $('[data-inst]'); if (ins) ins.onclick = installApp; const sv = $('[data-save]'); if (sv) sv.onclick = async () => { if (await backup()) render(); };
}
/** Programm zusammenstellen: drei Lieder, die sitzen */
function program(all) {
  let set = shuffle(all).slice(0, 3); const mins = () => Math.max(1, Math.round(set.reduce((a, s) => a + compile(s).end * 60 / (s.bpm * tempoOf(s)), 0) / 60));
  sheet('<h2>Dein Programm</h2><ol class="prog"></ol><p class="cap"></p><div class="row"><button class="btn ghost" data-mix>Neu mischen</button><button class="btn" data-go>Auf die Bühne</button></div>', (d, close) => {
    const draw = () => { d.querySelector('.prog').innerHTML = set.map((s) => `<li><strong>${esc(s.title)}</strong>${esc(s.by)}</li>`).join(''); d.querySelector('.cap').textContent = `Dauert ungefähr ${plural(mins(), 'Minute', 'Minuten')}. Verspielt? Weiterspielen. Das merkt im Publikum fast niemand.`; };
    d.querySelector('[data-mix]').hidden = all.length < 4; d.querySelector('[data-mix]').onclick = () => { set = shuffle(all).slice(0, 3); draw(); }; d.querySelector('[data-go]').onclick = () => { close(); gig(set); }; draw();
  });
}
/** Tempo, das für dieses Lied schon geklappt hat */
const tempoOf = (s) => Math.max(.6, Math.min(1, (store.d.songs[s.id]?.best || 70) / 100));
function gig(set) {
  activity(async (root, exit) => {
    const { Player } = await import('./play.js'), res = [];
    for (const [i, s] of set.entries()) {
      root.innerHTML = '<div class="step introcard stagey"></div>'; let box = $('.step', root); const song = s.small && store.d.settings.small ? smallOf(s) : s;
      await new Promise((ok) => { box.innerHTML = `<div class="txt big">${toni(i ? 'jubel' : 'froh', 'hop')}<small>${i ? 'Applaus! Weiter geht es mit' : 'Vorhang auf für'}</small><h2>${esc(s.title)}</h2><p>${esc(s.by)}, Stück ${i + 1} von ${set.length}</p></div><div class="foot"><button class="btn ghost" data-x>Abbrechen</button><button class="btn" data-g>Spielen</button></div>`; if (i) clap(1.6); $('[data-x]', box).onclick = exit; $('[data-g]', box).onclick = () => { stopAll(); ok(); }; });
      if (!root.isConnected) return; box.className = 'step';
      const r = await new Promise((ok) => new Player(box, { song, hands: s.r && s.l ? 'b' : undefined, mode: 'tempo', speed: tempoOf(s), view: store.d.settings.view, onExit: exit, onEnd: ok })); if (!root.isConnected) return;
      saveSong(s, r); if (r.acc >= .8) bump('song'); res.push(r.acc);
    }
    const avg = res.reduce((a, b) => a + b, 0) / res.length; if (avg >= .5) store.d.gigs = (store.d.gigs || 0) + 1; store.save(); const gain = reward(70 * avg, 'gig');
    root.innerHTML = '<div class="step result fin"></div>'; const box = $('.step', root);
    box.innerHTML = `<div class="txt big mid">${toni(avg >= .5 ? 'jubel' : 'froh', 'hop')}<h2>${avg >= .9 ? 'Zugabe! Zugabe!' : avg >= .7 ? 'Das war ein Konzert' : 'Bis zum Schluss durchgezogen'}</h2><p>${avg >= .7 ? 'Und jetzt noch einmal vor echtem Publikum. Hol jemanden dazu.' : avg >= .5 ? 'Übe die Stücke noch einmal einzeln, dann klingt das nächste Konzert runder.' : 'Übe die Stücke noch einmal einzeln. Ab der Hälfte richtiger Töne zählt der Auftritt als Konzert.'}</p><div class="parts">${set.map((s, i) => `<div><span>${esc(s.title)}</span><b><i class="${res[i] >= .8 ? 'ok' : ''}" style="width:${Math.max(3, res[i] * 100)}%"></i></b></div>`).join('')}</div>${tiles([['Getroffen', Math.round(avg * 100), ' %', 'g'], ['Punkte', reward.sum, '', 'y']])}${gain}</div><div class="foot"><button class="btn" data-e>Verbeugen</button></div>`;
    countUp(box); if (avg >= .5) { clap(3.5); confetti(root, 130); } $('[data-e]', box).onclick = () => { stopAll(); closing(box, exit); };
  });
}
/** Aufnahmen anhören und löschen */
async function concert(el) {
  const l = (await takes()).reverse(); if (!el?.isConnected) return; if (!l.length) { el.remove(); return; } let au, url;
  el.innerHTML = `<ul class="list flat">${l.map((t) => `<li><span class="t">${esc(t.title)}<small>${new Date(t.day + 'T12:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })}</small></span><button class="ic" data-p="${t.id}" aria-label="${esc(t.title)} anhören">${icon('play')}</button><button class="ic" data-d="${t.id}" aria-label="${esc(t.title)} löschen">${icon('trash')}</button></li>`).join('')}</ul>`;
  const hush2 = () => { au?.pause(); au = null; if (url) URL.revokeObjectURL(url); url = null; stopAll(); };
  $$('[data-p]', el).forEach((b) => (b.onclick = () => { const t = l.find((x) => x.id === +b.dataset.p); hush2(); if (t.blob) { url = URL.createObjectURL(t.blob); au = new Audio(url); au.play().catch(() => toast('Diese Aufnahme lässt sich hier nicht abspielen.')); onLeave(hush2); } else { audio(); warm(t.notes.map((n) => n[1])); const s = now() + .15 - (t.notes[0]?.[0] || 0); t.notes.forEach(([x, m]) => playNote(m, { t: s + x, dur: .5 })); } }));
  $$('[data-d]', el).forEach((b) => (b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.classList.add('sure'); return toast('Noch mal tippen, dann ist die Aufnahme weg.'); } hush2(); await dropTake(+b.dataset.d); concert(el); }));
}
/** Nach sieben Übetagen, danach etwa monatlich */
const needBackup = () => { const d = store.d, n = Object.values(d.days).filter((s) => s >= 60).length; return n >= 7 && (!d.saved || d.saved < dayKey(daysAgo(30))); };
async function backup() {
  const file = new File([store.export()], `tastatour-${store.many && store.d.name ? store.d.name.toLowerCase().replace(/[^a-z0-9äöüß]+/g, '-') + '-' : ''}${dayKey()}.json`, { type: 'application/json' }), ok = () => { store.d.saved = dayKey(); store.save(); toast('Gesichert. Heb die Datei gut auf.'); return true; };
  return (await give(file)) ? ok() : false;
}

const INPUTS = [['mic', 'Mikrofon', 'Für jedes Klavier und Keyboard. Jedes Mikrofon hört anders, in Akkorden rutscht manchmal ein Ton durch'], ['midi', 'Kabel oder Bluetooth', 'Über MIDI, am genauesten. Nur Android und Computer'], ['touch', 'Bildschirm', 'Ohne Keyboard ausprobieren']];
function settings() {
  const s = store.d.settings, sw = (k, t, sub) => `<label class="sw"><span>${t}<small>${sub}</small></span><input type="checkbox" data-c="${k}" ${s[k] ? 'checked' : ''}></label>`;
  sheet(`<h2>Einstellungen</h2><label class="f">Name<input id="nm" maxlength="24" value="${esc(store.d.name)}" autocomplete="off"></label>
    <label class="f">So hört die App dich<select id="in">${INPUTS.filter(([v]) => v !== 'midi' || s.input === v || navigator.requestMIDIAccess).map(([v, t]) => `<option value="${v}" ${s.input === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    ${s.input === 'touch' ? '' : `<div class="f geraet"><span>Dein Instrument<small>${instrument() || 'Noch nicht eingerichtet'}</small></span><button class="btn ghost" id="li">Einrichten</button></div>`}
    ${s.input === 'mic' ? `<div class="f geraet"><span>Klang<small>${input.eingemessen() ? 'Eingemessen. Neu messen, wenn du den Klang oder den Platz wechselst' : 'Noch nicht eingemessen'}</small></span><button class="btn ghost" id="em">Einmessen</button></div><div class="f geraet"><span>Etwas wird überhört?<small>Kurze Aufnahme machen und verschicken</small></span><button class="btn ghost" id="mb">Bericht</button></div>` : ''}
    <label class="f">Tagesziel<select id="go">${[5, 10, 15, 20, 30].map((v) => `<option ${v === s.goal ? 'selected' : ''} value="${v}">${v} Minuten</option>`).join('')}</select></label>
    <label class="f">Notennamen anzeigen<select id="na">${[['auto', 'Passend zur Lektion'], ['on', 'Immer'], ['off', 'Nie']].map(([v, t]) => `<option value="${v}" ${v === s.names ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label class="f">Ansicht bei Liedern<select id="vw">${[['help', 'Noten und fallende Töne'], ['sheet', 'Nur Noten, wie auf Papier']].map(([v, t]) => `<option value="${v}" ${v === s.view ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label class="f">Begleitung beim Spielen<select id="ba">${[['auto', 'Nur ohne Mikrofon'], ['on', 'Immer, ich trage Kopfhörer mit Kabel'], ['off', 'Aus']].map(([v, t]) => `<option value="${v}" ${v === s.band ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label class="f">Akkordnamen<select id="sy">${[['de', 'Deutsch: H und B'], ['intl', 'International: B und Bb']].map(([v, t]) => `<option value="${v}" ${v === s.symbols ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    ${sw('midisound', 'Töne kommen aus der App', 'Für Keyboards am Kabel, die selbst keinen Klang haben')}${sw('vorlesen', 'Erklärungen vorlesen', 'Für alle, die lieber zuhören')}${sw('frei', 'Freihändig weiter', 'Mit Kabel: Das tiefe C, ganz links bei 61 Tasten, drückt auf „Weiter“')}${sw('metronome', 'Metronom', 'Klick beim Spielen im Takt')}${sw('text', 'Liedtext zeigen', 'Unter den Noten, bei Liedern zum Mitsingen')}${sw('unlock', 'Alle Lektionen öffnen', 'Für Fortgeschrittene')}${sw('strict', 'Oktave genau nehmen', 'Ein C an falscher Stelle zählt dann nicht')}
    <h3>Sicherung</h3><p class="cap">Dein Fortschritt wird laufend auf diesem Gerät gespeichert. Für ein neues Handy brauchst du eine Sicherung.${store.many ? ` Gesichert wird nur ${esc(store.d.name || 'dieser Spieler')}, die anderen sichern ihren Stand selbst.` : ''}${store.d.saved ? ` Letzte Sicherung: ${store.d.saved.split('-').reverse().join('.')}` : ''}</p><div class="row"><button class="btn ghost" id="ex">Sichern</button><label class="btn ghost">Laden<input type="file" id="im" accept=".json,application/json" class="vh"></label></div>
    <h3>Einstufung</h3><p class="cap">Du kannst mehr, als der Lernpfad glaubt? Mach den Test und überspring, was schon sitzt.</p><button class="btn ghost" id="pt">Einstufungstest</button>
    <button class="link" id="bf" hidden>Letztes Laden rückgängig machen</button><button class="link danger" id="rs">${store.many ? 'Diesen Spieler löschen' : 'Fortschritt löschen'}</button><div class="foot fin-s"><button class="btn" id="ok">Fertig</button></div>`, (d, close) => {
    const q = (i) => d.querySelector(i);
    q('#ok').onclick = close; q('#ba').onchange = (e) => { s.band = e.target.value; store.save(); }; q('#sy').onchange = (e) => { s.symbols = e.target.value; store.save(); theme(); };
    q('#nm').onchange = (e) => { store.d.name = e.target.value.trim(); store.save(); };
    q('#in').onchange = (e) => { s.input = e.target.value; store.save(); input.stopMic(); if (s.input === 'mic') { close(); micTest(render); } };
    const li = q('#li'); if (li) li.onclick = () => { close(); activity((root) => einrichten(root.parentElement, () => { erledigt(); render(); toast(instrument() ? `Gemerkt: ${instrument()}.` : 'Alles bleibt, wie es war.'); }, render)); };
    const em = q('#em'); if (em) em.onclick = () => { close(); activity((root) => einmessen(root.parentElement, (ok) => { if (ok) erledigt(); render(); if (ok) toast('Eingemessen. Ich höre dich jetzt genauer.'); }, render)); }; const mb = q('#mb'); if (mb) mb.onclick = () => { close(); activity((root) => bericht(root.parentElement, render)); };
    q('#go').onchange = (e) => { s.goal = +e.target.value; store.save(); }; q('#vw').onchange = (e) => { s.view = e.target.value; store.save(); }; q('#na').onchange = (e) => { s.names = e.target.value; store.save(); };
    d.querySelectorAll('[data-c]').forEach((c) => (c.onchange = () => { s[c.dataset.c] = c.checked; store.save(); }));
    q('#ex').onclick = backup; store.before().then((b) => { const x = q('#bf'); if (!b || !x) return; x.hidden = false; x.onclick = () => { const p = store.peek(JSON.stringify(b)); askLoad('Früheren Stand zurückholen?', p.neu, p.alt, 'Der jetzige Stand wird dafür aufgehoben. Du kannst also wieder zurück.', async () => { try { await einspielen(b); close(); theme(); render(); toast('Früherer Stand ist zurück.'); } catch { toast('Der Speicher ist voll. Es hat sich nichts geändert.'); } }); }; }); q('#pt').onclick = () => { close(); placement(); };
    q('#im').onchange = (e) => restore(e.target, close);
    q('#rs').onclick = (e) => { if (e.target.dataset.sure) { Promise.all([dropTakes(), drafts(store.me).then((l) => Promise.all(l.map(dropTape))), ...store.d.own.filter((x) => x.tape).map((x) => dropTape(x.id))]).then(() => (store.many ? store.leave() : store.reset())).then(() => { if (store.stale) return; close(); theme(); welcome(); }); } else { e.target.dataset.sure = 1; e.target.textContent = store.many ? `Wirklich alles von ${store.d.name || 'diesem Spieler'} löschen? Noch mal tippen.` : 'Wirklich alles löschen, auch deine Aufnahmen? Noch mal tippen.'; } };
    d.addEventListener('close', () => app.classList.contains('home') && store.d.ready && render());
  });
}

async function restore(inp, close) {
  const file = inp.files[0]; inp.value = '';
  if (!file) return; let p; try { p = store.peek(await file.text()); } catch { return toast('Das ist keine Sicherung von Tastatour. Der Dateiname fängt mit „tastatour-“ an.'); }
  const go = async () => { try { await einspielen(p.raw); close?.(); theme(); render(); toast('Fortschritt geladen.'); } catch { toast('Der Speicher ist voll. Dein bisheriger Stand ist unverändert.'); } };
  if (!p.alt || (!p.alt.xp && !p.alt.lessons)) return go(); askLoad('Sicherung laden?', p.neu, p.alt, 'Dein jetziger Stand wird ersetzt. Du kannst ihn danach in den Einstellungen zurückholen.', go);
}
/** Eigene Stücke liegen fertig gerechnet im Speicher, nach dem Laden gelten die aus der Sicherung */
async function einspielen(raw) { const alt = store.d.own.map((x) => x.id); await store.import(raw); [...alt, ...store.d.own.map((x) => x.id)].forEach(forget); covers.clear(); }
function askLoad(title, neu, alt, text, go) {
  const row = (t, x) => `<div><dt>${t}</dt>${x.name ? `<dd><strong>${esc(x.name)}</strong></dd>` : ''}<dd>${plural(x.lessons, 'Lektion', 'Lektionen')}, ${x.xp} Punkte</dd><dd>${x.day ? `zuletzt geübt am ${x.day.split('-').reverse().join('.')}` : 'noch nicht geübt'}</dd></div>`;
  sheet(`<h2>${title}</h2><dl class="cmp">${row('Aus der Sicherung', neu)}${row('Jetzt auf diesem Gerät', alt)}</dl>${neu.name && alt.name && neu.name !== alt.name ? `<p class="warn">Achtung, die Sicherung gehört ${esc(neu.name)}. Gerade spielt ${esc(alt.name)}.</p>` : ''}<p class="cap">${text}</p><div class="row"><button class="btn ghost" data-no>Abbrechen</button><button class="btn" data-ok>Ersetzen</button></div>`, (d, close) => { d.querySelector('[data-no]').onclick = close; d.querySelector('[data-ok]').onclick = () => { close(); go(); }; });
}
// ——— Wer spielt? Jeder auf diesem Gerät hat einen eigenen Fortschritt
async function who(back) {
  const l = await store.players(), T = (p) => toneOf(THEMES.find((t) => t[0] === p.theme) || THEMES[0], lookOf(p.look))[3], go = async (id) => { if (id === store.me) { store.choose(); theme(); back ? render() : auf(); return; } try { await store.play(id); } catch { toast('Der Speicher ist voll. Ein weiterer Spieler passt gerade nicht hinein.'); } };
  shell(''); app.className = 'full'; app.innerHTML = `<div class="screen players"><header class="top">${back ? `<button class="ic" data-back aria-label="Zurück">${icon('back')}</button>` : ''}</header><div class="txt"><h1>Wer spielt?</h1><p>${l.length > 1 ? 'Jeder hat seinen eigenen Lernweg.' : 'Leg für jeden, der hier mitlernt, einen eigenen Spieler an. Lernweg, Lieder und Punkte bleiben getrennt.'}</p></div>
    <div class="team">${l.map((p, i) => `<button data-p="${esc(p.id)}"><i style="background:${T(p)}">${toni('froh', '', heldOf(p.held, p.look))}</i><strong>${p.name ? esc(p.name) : `Spieler ${i + 1}`}</strong><small>Level ${levelFor(p.xp)}</small></button>`).join('')}${l.length < 8 ? `<button data-new><i class="add">${icon('plus')}</i><strong>Neu</strong><small>Spieler anlegen</small></button>` : ''}</div></div>`;
  if (back) $('[data-back]').onclick = render; $$('[data-p]').forEach((b) => (b.onclick = () => go(b.dataset.p))); const n = $('[data-new]'); if (n) n.onclick = () => go();
}
// ——— Erster Start
function welcome() {
  app.className = 'full'; app.innerHTML = `<div class="screen wel"><div class="logo"><div class="keysbox"></div></div><div class="txt"><div class="ring2">${toni('froh', 'hop', 'toni')}${toni('froh', 'hop', 'melli')}</div><h1>Tastatour</h1><p>Hallo, wir sind Toni und Melli, die letzten zwei Tasten. In ein paar Minuten spielst du dein erstes Lied.</p></div>${(isIOS || isAndroid) && !isApp() ? `<button class="tip" data-inst>${inApp ? `<strong>Öffne mich lieber in ${isIOS ? 'Safari' : 'Chrome'}</strong>Hier klappt das Mikrofon oft nicht. Ich zeig dir, wie.` : '<strong>Leg mich zuerst auf deinen Home-Bildschirm</strong>Dann bleibt dein Fortschritt sicher. Ich zeig dir, wie.'}</button>` : ''}<div class="foot col"><button class="btn">Los geht’s</button><label class="link">Ich habe schon einen Spielstand<input type="file" id="im" accept=".json,application/json" class="vh"></label>${store.many ? '<button class="link" data-other>Jemand anders spielt</button>' : ''}</div></div>`;
  const ot = $('[data-other]'); if (ot) ot.onclick = () => who(false); $('#im').onchange = (e) => restore(e.target); const tp = $('[data-inst]'); if (tp) tp.onclick = installApp;
  const k = new Keys($('.keysbox'), 60, 71, { names: false }); [60, 64, 67].forEach((m, i) => setTimeout(() => k.mark(m, i % 2 ? 'l' : 'r'), 300 + i * 220));
  $('.btn').onclick = () => { audio(); pickHero(); };
}
/** Mit wem spielst du? Melli startet in Rosé, Toni in Grün. Beides lässt sich später frei mischen */
function pickHero() {
  app.innerHTML = `<div class="screen wel"><header class="top"><button class="ic" data-back aria-label="Zurück">${icon('back')}</button></header><div class="txt"><h1>Mit wem spielst du?</h1><p>Figur und Farben kannst du später jederzeit ändern.</p></div><div class="helden">${HEROES.map(([id, t, s]) => `<button data-h="${id}">${toni('froh', '', id)}<strong>${t}</strong><small>${s}</small></button>`).join('')}</div></div>`;
  $('[data-back]').onclick = welcome; $$('[data-h]').forEach((b) => (b.onclick = () => { const s = store.d.settings; s.held = b.dataset.h; if (s.held === 'melli' && s.look === 'gruen') s.look = 'rose'; else if (s.held === 'toni' && s.look === 'rose') s.look = 'gruen'; store.save(); theme(); [67, 72, 76].forEach((m, i) => playNote(m, { t: now() + i * .09, dur: .3, vel: .4 })); pickInput(); }));
}
const keep = () => { store.d.ready = true; store.save(); navigator.storage?.persist?.()?.catch?.(() => {}); };
function begin(first) { keep(); tab = 'lernen'; first ? activity((root) => story(root, () => wecken(root, () => lesson(LESSONS[0])), { end: 'Weiter', mit: true })) : render(); }
function pickLevel() {
  app.innerHTML = `<div class="screen wel"><header class="top"><button class="ic" data-back aria-label="Zurück">${icon('back')}</button></header><div class="txt">${toni('froh', 'hop')}<h1>Kannst du schon was?</h1><p>Dann musst du nicht bei null anfangen.</p></div><div class="opts"><button data-l="0"><strong>Ich fange ganz neu an</strong><small>Wir starten bei der ersten Taste</small></button><button data-l="1"><strong>Ich kann schon etwas</strong><small>Ein kurzer Test findet deine Stufe</small></button></div>${'speechSynthesis' in window ? `<button class="tip vor" data-vor aria-pressed="${!!store.d.settings.vorlesen}"><strong>${store.d.settings.vorlesen ? 'Ich lese dir vor' : 'Soll ich dir vorlesen?'}</strong>${store.d.settings.vorlesen ? 'Comic und Erklärungen. Noch mal tippen, dann bin ich still' : 'Praktisch, wenn du noch nicht so gern liest'}</button>` : ''}</div>`;
  const vo = $('[data-vor]'); if (vo) vo.onclick = () => { const s = store.d.settings; s.vorlesen = !s.vorlesen; store.save(); hush(); pickLevel(); if (s.vorlesen) speak('Gut, ich lese dir vor.'); };
  $('[data-back]').onclick = () => pickInput(); $('[data-l="0"]').onclick = () => begin(true); $('[data-l="1"]').onclick = () => { keep(); placement(); };
}
// Einstufung: von leicht nach schwer, bis etwas nicht mehr sitzt
const CHECK = [
  ['Tasten finden', { t: 'find', title: 'Finde die Taste', notes: ['g4', 'd4', 'f4', 'c4', 'e4', 'a4'], show: 'late' }],
  ['Noten lesen', { t: 'read', notes: 'c4 d4 e4 f4 g4'.split(' '), n: 8 }],
  ['Rhythmus', { t: 'rhythm', r: '.5 .5 1 1 1 2 .5 .5 1', bpm: 84 }],
  ['Linke Hand', { t: 'read', notes: 'c3 d3 e3 f3 g3 a3 b3 c4'.split(' '), n: 8 }],
  ['Beide Hände', { t: 'play', song: 'ode', mode: 'tempo', hands: 'b', speed: .75, view: 'sheet', names: false, fingers: false }],
  ['Akkorde', { t: 'chords', n: 8, list: 'C F G Am Cm Gm'.split(' ') }],
  ['Schwarze Tasten', { t: 'read', notes: 'f#4 bb4 c#5 eb4 g#4 d5 f5 a4'.split(' '), n: 8 }],
  ['Ein großes Stück', { t: 'play', song: 'elise', mode: 'tempo', hands: 'b', speed: .7, view: 'sheet', names: false, fingers: false }],
];
function placement() {
  activity(async (root, exit) => {
    root.innerHTML = `<header class="top"><button class="ic" aria-label="Test beenden">${icon('close')}</button><div class="pbar"><i></i></div><b class="combo"></b></header><div class="step introcard"></div>`;
    let box = $('.step', root), at = 0, over = false;
    const end = () => {
      if (over) return; over = true; store.testing = false; stopAll(); hush(); input.clear(); const old = store.d.passed; store.d.passed = Math.max(old, at);
      if (at > old) SKILLS.forEach((k) => { if (k.id !== 'frei' && lessonDone(k.need)) { const s = skillOf(k.id); s.lv = Math.max(s.lv, Math.min(k.max, at - 1)); s.best = Math.max(s.best || 1, s.lv); } });
      store.save(); const st = Math.min(store.d.passed, STAGES.length - 1), nb = box.cloneNode(false); box.replaceWith(nb); box = nb; root.run.set(1); box.className = 'step result';
      box.innerHTML = `<div class="txt big mid">${toni(at ? 'jubel' : 'froh', 'hop')}<small>Einstufung</small><h2>Du startest auf Stufe ${st + 1}</h2><p>${STAGES[st].title}: ${STAGES[st].text}. ${st ? 'Alles davor ist offen, falls du etwas auffrischen willst.' : 'Das ist der beste Ort zum Anfangen.'}</p><div class="parts">${CHECK.map(([t], i) => `<div class="${i < at ? '' : 'later'}"><span>${t}</span><em>${i < at ? icon('check') : '–'}</em></div>`).join('')}</div></div><div class="foot"><button class="btn" data-e>Los geht’s</button></div>`;
      if (at) { confetti(root, 60); fanfare(2); } $('[data-e]', box).onclick = $('.top .ic', root).onclick = () => { stopAll(); tab = 'lernen'; exit(); };
    };
    $('.top .ic', root).onclick = end;
    box.innerHTML = `<div class="txt big">${toni('froh')}<small>Einstufung</small><h2>Zeig mal, was du kannst</h2><p>Bis zu ${CHECK.length} kurze Aufgaben, sie werden immer schwerer. Sobald etwas nicht mehr sitzt, fängt dort dein Lernpfad an.</p></div><div class="foot"><button class="btn">Test starten</button></div>`;
    await new Promise((ok) => ($('.btn', box).onclick = ok));
    store.testing = true;
    for (const [, step] of CHECK) {
      if (over || !root.isConnected) return; root.run.step(at / CHECK.length, (at + 1) / CHECK.length);
      const r = await runStep(box, { ...step, solo: true }, { exit: end, onResult: () => {} }); if (over || !root.isConnected) return;
      if ((r.score ?? 1) < .75) break; at++;
    }
    end();
  });
}
/** Wer vor der Keyboard-Erkennung oder dem Einmessen angefangen hat, holt das einmal nach. Fortschritt bleibt. einr: 2 erledigt, 1 Größe bekannt, aber noch nicht eingemessen, sonst zählt es, wie oft verschoben wurde, nach dem dritten Mal ist Ruhe */
function nachholen() {
  const s = store.d.settings, kennt = s.einr === 1 || links() > 0; if (s.einr > 1 || s.einr < -2 || s.einrTag === dayKey() || (kennt && (s.input !== 'mic' || input.eingemessen()))) return false;
  leave(); app.className = 'full'; app.innerHTML = `<div class="screen wel"><div class="txt big mid">${toni('froh', 'hop')}<h1>Neu: Ich lerne dein Klavier kennen</h1><p>${kennt ? 'Mein Ohr ist neu. Spiel mir einmal alle weißen Tasten vor, dann höre ich dich viel genauer, auch wenn zwei Töne zusammen klingen.' : 'Ich finde heraus, wie viele Tasten du hast und wie sie klingen. Dann höre ich dich genauer und weiß, welche Lieder bei dir passen.'}</p><p>Dauert etwa eine Minute. Dein Fortschritt bleibt genau so, wie er ist.</p></div><div class="foot col"><button class="btn" data-ja>Los geht’s</button><button class="link" data-spaeter>Heute nicht</button></div></div>`;
  $('[data-ja]').onclick = () => { audio(); const fin = () => { erledigt(); tab = 'lernen'; render(); toast(instrument() ? `Gemerkt: ${instrument()}.` : 'Alles eingerichtet.'); }, zur = () => nachholen() || render(); kennt ? einmessen(app, fin, zur) : pickInput(fin, zur); };
  $('[data-spaeter]').onclick = () => { s.einr = Math.min(0, s.einr) - 1; s.einrTag = dayKey(); store.save(); render(); weekRecap(); }; return true;
}
const erledigt = () => { store.d.settings.einr = 2; store.save(); }, auf = () => nachholen() || (render(), weekRecap());
function pickInput(nach = () => { erledigt(); Object.keys(store.d.lessons).length ? begin() : pickLevel(); }, zurueck = pickHero) {
  app.innerHTML = `<div class="screen wel"><header class="top"><button class="ic" data-back aria-label="Zurück">${icon('back')}</button></header><div class="txt"><h1>Wie spielst du?</h1><p>Das kannst du später jederzeit ändern.</p></div><div class="opts">${INPUTS.filter(([v]) => v !== 'midi' || navigator.requestMIDIAccess).map(([v, t, s]) => `<button data-v="${v}"><strong>${t}</strong><small>${s}</small></button>`).join('')}</div></div>`;
  $('[data-back]').onclick = zurueck;
  $$('[data-v]').forEach((b) => (b.onclick = () => { store.d.settings.input = b.dataset.v; store.save(); const zur = () => pickInput(nach, zurueck), fin = () => einrichten(app, () => (store.d.settings.input === 'mic' ? einmessen(app, nach, zur) : nach()), zur); b.dataset.v === 'mic' ? micTest(fin) : b.dataset.v === 'midi' ? input.startMidi().then((n) => { toast(n ? 'Keyboard verbunden.' : 'Noch kein Keyboard gefunden. Schließ es an, es wird automatisch erkannt.'); fin(); }).catch(() => toast('Dieser Browser kann kein MIDI. Nimm das Mikrofon.')) : fin(); }));
}
async function micTest(done) {
  app.className = 'full'; app.innerHTML = `<div class="screen wel mt"><header class="top"><button class="ic" data-back aria-label="Zurück">${icon('back')}</button></header><div class="txt"><h1>Hörprobe</h1><p>Leg das Handy nah ans Keyboard und erlaube gleich das Mikrofon. Der Ton bleibt auf deinem Gerät.</p></div><div class="keysbox" hidden></div><div class="meter" hidden><i></i></div><strong class="heard"></strong><p class="fb" aria-live="polite"></p><div class="foot col"><button class="btn" data-g>Mikrofon einschalten</button><button class="link" data-s>Ohne Mikrofon weiter</button></div></div>`;
  let weg = false; const fb = $('.fb'); $('[data-s]').onclick = () => { weg = true; off?.(); clearTimeout(late); store.d.settings.input = 'touch'; store.save(); input.stopMic(); done(); };
  let off, late;
  $('[data-back]').onclick = () => { weg = true; off?.(); clearTimeout(late); input.clear(); input.stopMic(); store.d.ready ? render() : pickInput(); };
  $('[data-g]').onclick = async () => {
    try { await input.startMic(); if (weg || !fb.isConnected) return input.stopMic(); } catch (e) { if (weg || !fb.isConnected) return; fb.textContent = e.name === 'NotAllowedError' ? 'Das Mikrofon ist gesperrt. Erlaub es in den Browser-Einstellungen für diese Seite und versuch es noch mal.' : e.message === 'hidden' ? 'Tipp noch einmal auf den Knopf.' : inApp ? `Im Mini-Browser dieser App klappt das Mikrofon nicht. Öffne Tastatour in ${isIOS ? 'Safari' : 'Chrome'}.` : 'Auf diesem Gerät klappt das Mikrofon hier nicht. Du kannst auf dem Bildschirm spielen.'; return; }
    $('.meter').hidden = false; $('[data-g]').remove(); $('.txt p').textContent = 'Spiel dreimal die farbige Taste. Du findest sie ungefähr in der Mitte, links neben zwei schwarzen.'; $('.keysbox').hidden = false; new Keys($('.keysbox'), 53, 71, { names: false, play: false }).mark(60, 'mark', 'C');
    const nudge = () => { clearTimeout(late); late = setTimeout(() => { if (fb.isConnected && n < 3) { fb.textContent = 'Ich höre dich noch nicht gut. Dreh das Keyboard lauter oder leg das Handy näher heran.'; nudge(); } }, 8000); };
    let n = 0; const bar = $('.meter i'), h = $('.heard');
    off = input.onHeard(({ midi: m, level }) => { if (!bar.isConnected) return off(); bar.style.width = Math.min(100, Math.sqrt(level) * 220) + '%'; if (m != null) h.textContent = nameOf(m); });
    const ask = () => input.expect([60], { hit: () => { if (++n < 3) { fb.textContent = `Gehört. Noch ${3 - n}-mal.`; nudge(); return ask(); } clearTimeout(late); chime(); const tn = store.d.settings.tune; fb.textContent = 'Perfekt, ich höre dich gut.' + (Math.abs(tn) > 11 ? ` Dein Klavier ist etwas zu ${tn < 0 ? 'tief' : 'hoch'} gestimmt. Ich habe mich darauf eingestellt.` : ''); $('[data-s]').hidden = true; late = setTimeout(() => { if (weg || !fb.isConnected) return; off(); input.clear(); done(); }, 1300); }, wrong: (m) => (fb.textContent = `Das war ${nameOf(m)}. Such das C.`) });
    ask(); nudge();
  };
}

if ('serviceWorker' in navigator && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
  const had = !!navigator.serviceWorker.controller; let fresh = false, asked = Date.now();
  const swap = () => { if (fresh && app.classList.contains('home') && !document.querySelector('dialog[open]')) location.reload(); };
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => document.addEventListener('visibilitychange', () => { if (document.hidden) return; swap(); if (Date.now() - asked > 36e5) { asked = Date.now(); r.update().catch(() => {}); } })).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had) fresh = true; });
}
// Beim Spielen nicht versehentlich zoomen, zum Lesen schon
document.addEventListener('gesturestart', (e) => app.classList.contains('full') && e.preventDefault());
store.full = () => toast('Der Speicher ist voll. Lösch ein eigenes Stück oder eine Aufnahme, sonst geht neuer Fortschritt verloren.');
// Zurück aus Sperre, Anruf oder einer anderen App
input.onNoise = () => toast('Im Hintergrund ist es ziemlich laut. Leg das Handy näher ans Klavier, dann höre ich dich besser.');
// Der Lernpfad ist für eine Breite gezeichnet: nach dem Drehen neu
let breit = platz(), dreh; addEventListener('resize', () => { clearTimeout(dreh); dreh = setTimeout(() => { if (platz() === breit) return; breit = platz(); if ($('.trail') && !document.querySelector('dialog[open]')) render(); }, 120); });
let shown = dayKey();
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) return;
  if (shown !== dayKey()) { shown = dayKey(); if (app.classList.contains('home')) { render(); if (!document.querySelector('dialog[open]')) weekRecap(); } }
  if (!hoert()) return; if (busy) wake(true); if (await input.wakeUp()) return;
  micAsk();
});
function micAsk() {
  const b = Object.assign(document.createElement('button'), { className: 'again-mic', textContent: 'Mikrofon war aus. Tippen zum Einschalten.' });
  document.querySelector('.again-mic')?.remove(); document.body.append(b); b.onclick = async () => { if (!(await input.wakeUp())) toast('Das Mikrofon ist gesperrt. Erlaub es in den Browser-Einstellungen für diese Seite.'); b.remove(); };
}
function micOk() { document.querySelector('.again-mic:not(.two)')?.remove(); }
// Freihändig: Das tiefe C am MIDI-Keyboard drückt den Hauptknopf, solange kein Ton gesucht wird
input.onHeard(({ midi: m, src, down }) => {
  if (m !== 36 || src !== 'midi' || !down || !store.d.settings.frei || input.expecting().length || document.querySelector('dialog[open], .frei, .bd, .zk, .ed, .du, .play:not(.result), .jam, .record, .step.pedal, .todo, .rhythm.busy')) return;
  const b = [...app.querySelectorAll('.foot .btn:not(.ghost):not([disabled]), .daily .btn')].filter((x) => x.offsetParent).pop(); if (b) { b.classList.add('press'); setTimeout(() => { b.classList.remove('press'); b.click(); }, 140); }
});
input.onFound = micOk;
// Kommt die Taste ganz links vor, flackert unten links kurz ein Licht. Niemand sagt etwas dazu
input.onHeard(({ midi: m, src, down }) => { if (!down || src === 'mic' || !busy || !links() || m !== links()) return; const l = Object.assign(document.createElement('i'), { className: 'lampe' }); document.querySelector('.lampe')?.remove(); document.body.append(l); setTimeout(() => l.remove(), 1500); });
// Mikrofon oder Keyboard fällt mitten im Spiel aus: anhalten und Bescheid sagen
const hoert = () => busy || document.querySelector('.mt .meter:not([hidden])');
input.onLost = () => { if (!hoert()) return; dispatchEvent(new Event('halt')); micAsk(); };
input.onGone = () => { if (!busy || input.mode !== 'midi') return; dispatchEvent(new Event('halt')); toast('Dein Keyboard ist nicht mehr verbunden. Steck es wieder an, dann geht es weiter.'); };
// Zurück-Geste auf Android: nicht gleich die ganze App verlassen. Beim Spielen erst anhalten, dann beenden.
// Jeder Tipp legt höchstens einen Schritt nach, bis drei. Schritte ohne Tipp würde Chrome beim Zurückgehen überspringen
const deep = () => history.state?.tt || 0; let depth = deep(), asked2 = 0, byBack = false;
// Toni und Melli hüpfen und singen ihren Ton, freie Tasten im Klavierbild klingen. Nie, während die App auf Töne wartet
addEventListener('click', (e) => {
  const t = e.target.closest?.('.toni:not(button .toni)'), k = e.target.closest?.('[data-ton]'); if (!(t || k) || input.expecting().length) return; audio();
  if (k) { playNote(+k.dataset.ton, { dur: .9, vel: .6 }); k.classList.remove('neu', 'kl'); void k.getBoundingClientRect(); return k.classList.add('kl'); }
  t.classList.remove('hop', 'jump'); void t.getBoundingClientRect(); t.classList.add('jump'); const m = t.dataset.wer === 'melli' ? 65 : 64; [m, m + 12].forEach((x, i) => playNote(x, { t: now() + i * .16, dur: .35, vel: .5 }));
});
addEventListener('click', () => { if (!byBack && deep() < 3) history.pushState({ tt: (depth = deep() + 1) }, ''); }, { capture: true });
addEventListener('popstate', () => {
  const was = depth; depth = deep(); if (depth >= was) return;
  const home = app.classList.contains('home'), d = [...document.querySelectorAll('dialog[open]')].pop(); if (!d && home && tab === 'lernen') { if (depth) history.go(-depth); return; }
  if (!depth) history.pushState({ tt: (depth = 1) }, '');
  if (d) return d.close(); if (home) { tab = 'lernen'; return render(); }
  const out = $('.play header .ic') || $('.top .ic'); if ($('.play, .rh, .rec, .hunt') && Date.now() - asked2 > 4000) { asked2 = Date.now(); dispatchEvent(new Event('halt')); return toast('Noch einmal zurück beendet die Übung.'); }
  asked2 = 0; byBack = true; out?.click(); byBack = false;
});
// Zwei Fenster gleichzeitig: Nur das zuletzt benutzte darf speichern
store.other = () => {
  if (document.querySelector('.again-mic.two')) return; if (document.hidden && app.classList.contains('home')) return document.addEventListener('visibilitychange', () => location.reload(), { once: true });
  const b = Object.assign(document.createElement('button'), { className: 'again-mic two', textContent: 'Tastatour läuft in einem anderen Fenster. Tippen, um hier weiterzumachen.' }); document.querySelectorAll('dialog[open]').forEach((d) => d.close()); document.body.append(b); b.onclick = () => location.reload();
};
theme(); const known = await store.rescue(); theme();
if (known && store.many && !store.chosen) who(false); else if (known) { try { auf(); } catch (e) { console.error(e); trouble(); } } else welcome();
/** Notausgang, falls der gespeicherte Stand die App zum Stolpern bringt */
function trouble() {
  app.className = 'full'; app.innerHTML = `<div class="screen wel"><div class="txt">${toni('oh')}<h1>Da ist etwas verrutscht</h1><p>Dein Fortschritt lässt sich gerade nicht anzeigen. Er ist noch gespeichert. Lade die App neu oder nimm eine Sicherung.</p></div><div class="foot col"><button class="btn" data-re>Neu laden</button><button class="btn ghost" data-ex>Stand sichern</button><label class="link">Sicherung laden<input type="file" id="im" accept=".json,application/json" class="vh"></label></div></div>`;
  $('[data-re]').onclick = () => location.reload(); $('[data-ex]').onclick = backup; $('#im').onchange = (e) => restore(e.target);
}
