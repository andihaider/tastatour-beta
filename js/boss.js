// Der Fiesling von Taste: eine Taste mit Umhang, die früher einmal anders hieß. In jeder Stufe ein neues Kostüm, die Prüfung ist der Kampf gegen ihn
import { store } from './store.js';
import { STAGES } from './course.js';
import { playNote, now } from './audio.js';
import { input } from './input.js';
import { Keys } from './keys.js';
import { horch, links, istLinks } from './links.js';
import { F, fig, metro, page, panel, rect, fill, rays, raster, speed, pow, say, mo } from './comic.js';
const D = F.ink, U = F.red, H = F.white, G = F.teal;
/** Kostüm je Stufe: [vor dem Gesicht, auf dem Kopf] */
const HUT = [
  ['', `<path d="M33 26Q40-6 74-4Q104 2 106 34Q92 18 84 24L87 27z" fill="${U}"/><circle cx="106" cy="38" r="7" fill="${H}"/><path d="M31 27h58" stroke-width="9" stroke="${H}"/>`], // Schlafmütze
  [`<g fill="none" stroke="${D}" stroke-width="3.500"><circle cx="46" cy="59" r="13"/><circle cx="74" cy="59" r="13"/><path d="M59 58h2"/></g>`, `<path d="M28 22L60 8L92 22L60 34z" fill="${U}"/><path d="M86 24v18" fill="none"/><circle cx="86" cy="44" r="4" fill="${G}"/>`], // Oberlehrer
  ['', `<path d="M31 32h58" stroke="${G}" stroke-width="9"/><path d="M89 32l14-7M89 33l13 6" stroke="${G}" stroke-width="5"/><path d="M36 26Q40 6 48 20Q54 0 62 18Q70 2 74 20Q84 8 84 26z" fill="${D}"/>`], // Trommler
  [`<path d="M32 48L88 62" fill="none"/><path d="M62 50h24q2 20-12 20T62 50z" fill="${D}"/>`, `<path d="M18 28Q28-6 60 6Q92-6 102 28Q60 14 18 28z" fill="${D}"/><circle cx="60" cy="14" r="5" fill="${H}" stroke="none"/>`], // Pirat
  ['', `<path d="M31 32h58" stroke="${H}" stroke-width="10"/><path d="M42 32h36" stroke="${U}" stroke-width="4"/>`], // Boxer
  ['', `<path d="M32 28L28 2L44 14L60-4L76 14L92 2L88 28z" fill="${G}"/>`], // Dreizack-Krone
  ['', `<path d="M28 30Q30 0 60 0T92 30z" fill="${G}"/><path d="M24 30h72" stroke-width="5"/><circle cx="60" cy="16" r="7" fill="${H}"/>`], // Bergsteiger
  ['', `<path d="M40 24V-8h40v32z" fill="${D}"/><path d="M26 26h68" stroke-width="7"/><path d="M41 16h38" stroke="${U}" stroke-width="6"/>`], // Zylinder
  ['', `<path d="M30 22Q28 2 60 2T90 22z" fill="${H}"/><path d="M30 26h60" stroke="${D}" stroke-width="9"/><path d="M40 32Q60 42 80 32" fill="${D}"/><path d="M60 9v11M53 15q7 9 14 0" stroke="${U}" stroke-width="3" fill="none"/>`], // Kapitän
  [`<path d="M54 84l3 9 3-9M66 84l3 9 3-9" fill="${H}" stroke-width="2"/>`, `<path d="M30 40V20Q44 6 60 8Q76 6 90 20v20Q84 24 60 34Q36 24 30 40z" fill="${D}"/><path d="M26 50L14 20L40 44M94 50L106 20L80 44" fill="${U}"/>`], // Vampir
  ['', `<path d="M42 22V6h36v16z" fill="${H}"/><path d="M20 24h80" stroke="${H}" stroke-width="8"/><path d="M42 18h36" stroke="${G}" stroke-width="6"/>`], // Gondoliere
  [`<path d="M33 53h25v7q0 8-9 8h-6q-10 0-10-8zM62 53h25v7q0 8-10 8h-6q-9 0-9-8zM56 55h8" fill="${D}" stroke="${H}" stroke-width="2.500"/>`, `<path d="M38 22Q38 0 52 4Q60 8 68 4Q82 0 82 22z" fill="${U}"/><path d="M22 26Q60 16 98 26" fill="none" stroke-width="7"/>`], // Bluesbruder
  ['', `<path d="M60 22V2" /><circle cx="60" cy="-2" r="6" fill="${G}"/><path d="M26 50h-8v16h8M94 50h8v16h-8" fill="${G}"/><path d="M36 28h48" stroke="${H}" stroke-dasharray="1 9" stroke-width="5"/>`], // Roboter
  ['', `<path d="M31 32Q26 2 2 10Q16 20 14 36Q30 22 60 30Q90 22 106 36Q104 20 118 10Q94 2 89 32z" fill="${U}"/><path d="M60 4Q44 14 46 32h28Q76 14 60 4z" fill="${G}"/><circle cx="8" cy="12" r="5" fill="${H}"/><circle cx="112" cy="12" r="5" fill="${H}"/>`], // Narr
  [`<g fill="${G}" fill-opacity=".85"><circle cx="46" cy="59" r="12"/><circle cx="74" cy="59" r="12"/></g><path d="M58 59h4"/>`, `<path d="M24 24Q30 0 66 4Q100 8 96 26Q60 34 24 24z" fill="${D}"/><path d="M64 4v-8"/>`], // Jazz-Mütze
  ['', `<path d="M28 28L20-6L40 12L50-12L60 8L70-12L80 12L100-6L92 28z" fill="${G}"/><g fill="${H}" stroke="none"><circle cx="40" cy="20" r="3.500"/><circle cx="60" cy="20" r="4.500"/><circle cx="80" cy="20" r="3.500"/></g>`], // König
];
const HALT = { lacht: ['lach', 'steh'], wut: ['wut', 'faust'], treffer: ['treffer', 'hoch'], matt: ['matt', 'haengt'], nett: ['klar', 'haengt'] };
/** Ist das Rätsel enthuellt? Vorher verrät die App nirgends, wer am Ende wirklich wartet */
export const enthuellt = () => !!store.d.hefte?.[15];
/** mood: lacht, wut, treffer, matt, nett. si: Stufe (0 bis 15), ohne Angabe im Zylinder. Im Endkampf steht hier das Metronom, danach Basso */
export const fies = (mood = 'lacht', si = 7, cls = '') => {
  const svg = (box, inner) => `<svg class="fies ${mood} ${cls}" viewBox="${box}" aria-hidden="true">${inner}</svg>`;
  if (si === 15 && store.d.passed > 15 && mood !== 'lacht' && mood !== 'wut' && mood !== 'treffer') return svg('-76 -176 156 184', fig('basso', 0, 0, { mood: 'lach', arm: 'hoch' }));
  if (si === 15 && enthuellt()) return svg('-84 -186 178 200', metro(0, 0, 1, { wach: mood !== 'matt', mad: mood !== 'lacht', arm: { treffer: -58, wut: 30, matt: 74 }[mood] ?? 20, c: mood === 'wut' ? 'zitt' : '' }));
  const [vorn, hut] = HUT[si] || HUT[7], [m, arm] = HALT[mood] || HALT.lacht, at = (y, t) => (t ? `<g transform="translate(-71.100 ${y}) scale(1.185)" stroke="${D}">${t}</g>` : '');
  return svg('-92 -186 186 194', fig('fies', 0, 0, { mood: m, arm, kopf: at(-162, hut), vorn: at(si === 9 ? -154 : -166, mood === 'treffer' ? '' : vorn), box: si === 4 ? G : '' }));
};

/** Je Stufe: Name, Kampfansage, Treffer, Abgang, was er herausrücken muss, seine Welt */
const BOSS = [
  ['Der Fiesling in der Schlafmütze', 'Uaaah. Wer klimpert da vor dem Frühstück? Drei Tasten triffst du, höchstens!', 'Aua, mein Kissen!', 'Pah, ich war noch nicht wach. Bei diesem Ticken schläft ja keiner!', 'die Kinderlieder', 'Der Dachboden'],
  ['Oberlehrer Fiesling', 'Punkte auf Linien? Die kann hier niemand lesen außer mir!', 'Meine Brille!', 'Lesen kannst du. Aber dich hat ja auch jemand unterrichtet.', 'die Ode an die Freude', 'Die Notenschule'],
  ['Trommel-Fiesling', 'Bumm, tschak, bumm! Bei mir fliegst du aus dem Takt!', 'He, das war mein Takt!', 'Rechts bist du stark. Aber an die linke Hand denkt wieder keiner!', 'alle Märsche und Walzer', 'Der Trommeldschungel'],
  ['Käpt’n Linkshaken', 'Arrr! Mit links hat mich noch niemand besiegt!', 'Arrr, mein Schiff!', 'Nimm sie mit. Aber weck sie leise auf.', 'alle tiefen Töne', 'Die Pirateninsel'],
  ['Boxer Fiesling', 'Links, rechts, links, rechts! Gegen zwei Fäuste brauchst du zwei Hände!', 'Uff, der saß!', 'Na los, geht schon. Ich hab euch nicht gesehen.', 'alle Lieder für zwei Hände', 'Die Boxarena'],
  ['König Dreiklang', 'Drei Töne auf einmal! Verneige dich vor meinen Akkorden!', 'Meine Krone wackelt!', 'Drei Töne gehören zusammen. Das weiß ich besser als du.', 'alle Lagerfeuerlieder', 'Die Dreiklangburg'],
  ['Gipfel-Fiesling', 'Acht Stufen hinauf, acht hinunter. Dir geht vorher die Puste aus!', 'Hilfe, ich rutsche!', 'Hier oben hört man nur den Wind. Und das Ticken.', 'alle Geburtstagslieder', 'Der Klanggipfel'],
  ['Direktor Fiesling', 'Willkommen in meinem Konzertsaal. Hier spiele nur ich!', 'Mein schöner Zylinder!', 'Behalt den Saal. Für mich hat hier nie jemand geklatscht.', 'die Stücke der großen Meister', 'Der Konzertsaal'],
  ['Kapitän Fiesling', 'Zwölf Häfen, zwölf Tonarten. Du gehst über Bord!', 'Wasser im Boot!', 'Noch eine und noch eine, sagt es. Dann wird alles gut.', 'alle Tonarten', 'Der Hafen der Tonarten'],
  ['Graf Moll', 'In meinem Schloss sind alle Lieder traurig. Und das bleibt so!', 'Iiih, ein Dur-Akkord!', 'Schau nicht in den Spiegel. Bitte.', 'alle Schauermusik', 'Das Mollschloss'],
  ['Gondel-Fiesling', 'Begleiten? Das macht bei mir das Personal. Du kannst es ja nicht!', 'Die Gondel kippt!', 'Jede Begleitung braucht einen Bass. Merk dir das.', 'alle Begleitungen', 'Venedig bei Nacht'],
  ['Blues-Fiesling', 'Ich hab den Blues. Und du hast keine Chance.', 'Autsch, das hatte Swing!', 'Das Lied hätte keiner hören sollen. Geht weg!', 'den Blues', 'Der Blueskeller'],
  ['Fiesling 3000', 'Piep. Sechzehntel berechnet. Mensch zu langsam. Piep.', 'Piep! Kurzschluss!', 'Ich kann nicht anhalten. Es zählt immer weiter.', 'alle schnellen Stücke', 'Der Maschinenraum'],
  ['Narr Zweistimm', 'Oben lache ich, unten weine ich. Hörst du beides?', 'Meine Glöckchen!', 'Die eine Stimme bin ich. Die andere nicht.', 'alle Kanons', 'Der Narrenturm'],
  ['Professor Jazz', 'Regeln? Kenne ich nicht. Und du kennst sie viel zu gut!', 'Das war nicht abgesprochen!', 'Frei spielen, das mag es nicht. Kommt ins Schloss. Schnell!', 'den Jazz', 'Der Jazzclub'],
  ['König Fiesling von Taste', 'Alle Tasten gehören mir. Nur zwei fehlen mir noch: ihr!', 'Unmöglich!', 'Weißt du, ich war selbst mal eine Taste. Nur verstimmt.', 'alle Melodien der Welt', 'Schloss Taste'],
];
/** Was er in jeder Welt aus den Tasten gemacht hat */
export const WURDE = ['Sie schlafen und wissen nicht mehr, wie sie klingen.', 'Sie schreiben hundertmal: Ich bin nur ein Punkt.', 'Sie dürfen nur noch marschieren.', 'Sie liegen im Bauch des Schiffs.', 'Links und rechts sollen gegeneinander kämpfen.', 'Jede sitzt allein in einem Turm.', 'Jede klebt auf ihrer Stufe und traut sich nicht weiter.', 'Sie sitzen im Publikum und trauen sich nicht auf die Bühne.', 'Jede wartet an einem anderen Steg auf ein Schiff nach Hause.', 'Sie glauben, traurig klingen sei falsch.', 'Sie begleiten andere, und niemand schaut hin.', 'Sie singen über das, was wehtut.', 'Sie sind Zahnräder und haben nie Pause.', 'Sie sagen immer zwei Dinge gleichzeitig.', 'Sie spielen heimlich frei.', 'Hier ist es still. Nur etwas tickt.'];
const FINALE = ['Das Metronom', 'Tick. Tack. Basso gehört mir. Seinen Ton vermisst doch keiner. Tack.', 'Tick … tock? Ich hab mich verzählt!', 'Habt ihr das gehört? Das war mein Ton. Das war ich!', 'alle Melodien der Welt', 'Schloss Taste'];
export const boss = (si) => (si === 15 && enthuellt() ? FINALE : BOSS[si]);
/** Kraft vor dem Kampf in Prozent: Jede geschaffte Lektion der Stufe schwächt ihn, bis auf die Hälfte */
export function power(si) { if (si < store.d.passed) return 0; const l = STAGES[si].lessons.filter((x) => !x.exam); return Math.round(100 - (50 * Math.min(l.length, l.filter((x) => store.d.lessons[x.id]).length)) / l.length); }
/** So viele Tasten hält er je Welt fest. Zusammen 85, dazu Toni, Melli und er selbst: 88 */
export const held = (si) => (si > 10 ? 6 : 5);
/** Befreite Tasten einer Welt. Lektionen lösen einzelne, die letzte gibt er erst nach dem Kampf her */
export const freedIn = (si) => { const h = held(si), l = STAGES[si].lessons.filter((x) => !x.exam); return si < store.d.passed ? h : Math.min(h - 1, Math.floor(((h - 1) * l.filter((x) => store.d.lessons[x.id]).length) / l.length)); };
export const freed = () => STAGES.reduce((n, s, si) => n + freedIn(si), 2) + (store.d.passed > 15 ? 1 : 0);
/** Platz einer Taste in der Reihe, in der sie nach Hause kommen: von der Mitte nach außen */
const rang = (m) => { const d = m - 64; return d > 43 ? 88 : Math.min(88, d === 0 ? 1 : d > 0 ? 2 * d : 1 - 2 * d); };
/** Welche Tasten sind zwischen zwei Ständen dazugekommen? */
export const neue = (from, n) => Array.from({ length: 88 }, (_, i) => i + 21).filter((m) => rang(m) > from && rang(m) <= n);
/** Das Klavier mit 88 Tasten. Ab from leuchten die neuen. Freie Tasten klingen beim Antippen (main.js) */
export function klavier(n = freed(), from = n) {
  const W = [], B = []; let x = 0; for (let m = 21; m < 109; m++) { const dark = [1, 3, 6, 8, 10].includes(m % 12), at = rang(m); if (!dark) x += 10; const on = at <= n, c = !on ? 'weg' : at <= 2 ? 'wir' : at > from ? 'neu' : 'da'; (dark ? B : W).push(dark ? `<rect class="s ${c}" ${on ? `data-ton="${m}"` : ''} x="${x - 3}" width="6.500" height="40" rx="1.500"/>` : `<rect class="${c}" ${on ? `data-ton="${m}"` : ''} x="${x - 10}" width="10" height="64" rx="2"/>`); }
  return `<svg class="klavier" viewBox="-1 -1 522 66" role="img" aria-label="${n} von 88 Tasten sind wieder da">${W.join('')}${B.join('')}</svg>`;
}
export const bar = (v, from = v) => `<div class="kraft" role="img" aria-label="Kraft ${Math.round(v)} Prozent"><i style="--a:${from}%;--b:${v}%;width:${v}%"></i></div>`;
const boom = (good) => (good ? [[48, 0], [55, .05], [60, .1], [67, .16]] : [[49, 0], [48, .12]]).forEach(([m, t]) => playNote(m, { t: now() + t, dur: .4, vel: .5 }));
/** Basso fragt dich nach seinem Ton: Eine Taste kann sich nicht selbst spielen. [Bild, darüber] */
export const fehlt = () => [fill(10, 10, 340, 280, F.night) + raster(10, 10, 340, 280, F.ink, { dir: 270, max: 7, o: .7 }) + `<path d="M60 10L10 290h190L140 10z" fill="${F.sand}" opacity=".3"/>` + metro(262, 284, 1.05, { mad: true, arm: -30, c: 'still' }) + mo('li', 0, fig('basso', 104, 284, { s: 1.24, mood: 'mut', arm: 'faust', bein: 'breit', c: 'still' }), { x: '-130px' }), say(134, 46, ['MEIN TON FEHLT NOCH.', 'SPIELST DU IHN?'], [112, 112], { size: 15 })];
/** Der letzte Schlag: Beethovens Anfang bleibt auf einem offenen Akkord stehen, die Musik bricht ab. Dann kommt der Comic „Der letzte Ton“, und danach fehlt nur noch die Taste ganz links. Hier kann man nicht mehr verlieren */
async function schlag(step, root) {
  const { story } = await import('./story.js'), d = document.createElement('div'); input.clear(); root.append(d); await new Promise((ok) => story(d, ok, { heft: 'stille', end: 'Jetzt du' })); d.remove(); if (!step.isConnected) return;
  const bild = (el, inner, over) => { el.innerHTML = page([panel(rect(10, 10, 340, 280), inner, over)], 300); el.querySelector('.pnl').classList.add('an'); };
  return new Promise((done) => {
    step.className = 'step schlag'; step.innerHTML = '<div class="szene"></div><div class="txt mid"><small>Jetzt bist du dran</small><h2>Spiel die Taste ganz links</h2><p class="fb" aria-live="polite">Nur sie. Alle anderen sind still.</p></div><div class="keysbox"></div><div class="foot" hidden><button class="btn">Weiter</button></div>';
    const q = (x) => step.querySelector(x), szene = q('.szene'), am = input.mode === 'touch' ? 0 : links(), lo = am || 36, keys = new Keys(q('.keysbox'), lo, lo + (innerWidth < 600 ? 12 : 24)); let over = false, fehl = 0;
    bild(szene, ...fehlt());
    input.quiet(.6); keys.mark(keys.lo, 'l');
    const sieg = (m) => { if (over) return; over = true; off(); input.clear(); treffer(m); }, tipp = (m) => { if (over || !step.isConnected) return; if (++fehl === 3) notaus(); q('.fb').textContent = m && m > lo ? 'Noch weiter links. Bis keine Taste mehr kommt.' : m ? 'Fast. Es ist die allererste.' : 'Noch einmal, ruhig kräftig.'; };
    // Niemand soll am letzten Ton hängen bleiben, nur weil ein Mikrofon ihn nicht versteht
    const notaus = () => { if (over || input.mode === 'touch' || q('.notaus')) return; const b = Object.assign(document.createElement('button'), { className: 'link notaus', textContent: 'Ich habe sie gespielt' }); b.onclick = () => sieg(lo); q('.txt').append(b); };
    const off = horch((m, von) => { if (over) return; if (!step.isConnected) return off(); if (von === 'touch' ? m === keys.lo : am ? m === am : istLinks(m)) sieg(m); else tipp(m); }, am || null, tipp); setTimeout(notaus, 25000);
    const treffer = (z) => {
      // Der Ton klingt, dann legt sich ein heller Akkord darüber, der auf genau dieser Taste steht. So passt er zu A, E und C
      const t = now(), T = Math.max(21, Math.min(48, z)), r = 48 + (T % 12); [[T, 0, 5, 1], [T + 12, 0, 4.5, .85], [T + 19, .02, 3, .5], [90, .06, .3, .34], [85, .13, .3, .3], [78, .2, .3, .28]].forEach(([m, a, d, v]) => playNote(m, { t: t + a, dur: d, vel: v }));
      [r, r + 7, r + 12, r + 16, r + 19, r + 24, r + 28].forEach((m, i) => playNote(m, { t: t + 1.6 + i * .06, dur: 3.4, vel: .5 })); input.quiet(6);
      const teil = [[-120, -60, -200], [-70, -150, 160], [60, -170, -120], [120, -90, 220], [-140, 30, 90], [130, 40, -170], [10, -190, 60]].map(([x, y, w], i) => `<g transform="translate(${200 + x * .9} ${170 + y * .75}) rotate(${w})">${mo('teil', 0, `<path d="${['M-18-9L12-13L20 7L-8 11z', 'M-10-14L14-6L6 14L-14 8z'][i % 2]}" fill="${i % 3 ? F.wood : F.orange}" stroke="${F.ink}" stroke-width="3.500"/>`)}</g>`).join('');
      step.classList.add('bumm'); bild(szene, fill(10, 10, 340, 280, F.sand) + rays(200, 160, 17, F.orange) + raster(10, 10, 340, 280, F.red, { dir: 90, max: 5, o: .6 }) + speed(200, 150, 110, 60) + metro(238, 290, .96, { wach: false, arm: 78 }) + teil, fig('basso', 82, 290, { s: 1.06, mood: 'lach', arm: 'hoch', c: 'wipp' }) + pow('BOMMM!', 226, 112, 158, { size: 52, rot: -6 }));
      keys.clear(); keys.mark(keys.lo, 'ok'); q('.notaus')?.remove(); q('small')?.remove(); q('h2').textContent = 'Das war Bassos Ton'; q('.fb').innerHTML = 'So lange hat er gewartet.<br>Jetzt haben ihn alle gehört.';
      setTimeout(() => { if (!step.isConnected) return; q('.keysbox').remove(); q('.foot').hidden = false; q('.btn').onclick = done; q('.btn').focus({ preventScroll: true }); }, 2600);
    };
  });
}
/** Kampf durch eine Prüfung. Bei 75 % über alle Aufgaben ist seine Kraft genau weg, wie bei der Prüfung selbst */
export function fight(root, si, n, { ernst = true, bisher = 0 } = {}) {
  const P = power(si) || 50, need = n * .75; let sum = bisher, hits = 0, tries = 0, part = 0, face = 0, hp = Math.max(0, P * (1 - bisher / need)); const at = (s) => Math.max(0, P * (1 - s / need)), box = document.createElement('div'); box.className = 'bossbox'; box.setAttribute('aria-hidden', 'true'); root.append(box);
  const paint = (mood) => { box.innerHTML = fies(mood, si) + bar(Math.max(3, hp)); }, show = (mood) => { paint(mood); clearTimeout(face); face = setTimeout(() => paint(hp < P * .35 ? 'wut' : 'lacht'), 650); }; paint('lacht');
  root.addEventListener('answer', ({ detail: d }) => { if (d.part !== null) part = d.part; if (d.ok === null) return; tries++; if (d.ok) hits++; hp = Math.min(hp, at(sum + Math.min(1, part) * (hits / tries))); show(d.ok ? 'treffer' : 'lacht'); });
  return {
    get left() { return Math.round(at(sum)); }, get start() { return P; }, end() { clearTimeout(face); box.remove(); },
    /** Nach jeder Aufgabe: Schlagabtausch zum Ansehen */
    async round(step, score, last, gut = true) {
      const a = at(sum); sum += score; hits = tries = part = 0; const over = last && gut && sum >= need, b = over ? 0 : Math.max(last ? at(sum) : 3, at(sum)); hp = b; box.hidden = true; if (last) return ernst && over && si === 15 && enthuellt() ? schlag(step, root) : undefined;
      const good = score >= .6, B = boss(si), tick = si === 15 && enthuellt(); step.className = 'step result hieb'; step.innerHTML = `<div class="txt big mid"><p class="bub">${good ? B[2] : score >= .3 ? (tick ? 'Tick. Nur ein Kratzer.' : 'Ha! Nur ein Streifschuss!') : tick ? 'Tack. Tack. Tack. Daneben.' : 'Hahaha! Daneben!'}</p>${fies(good ? 'treffer' : 'lacht', si, good ? 'hit' : 'haha')}${bar(b, a)}<h2>${good ? 'Treffer!' : score >= .3 ? 'Knapp getroffen' : 'Das ging vorbei'}</h2><p>Noch ${Math.max(1, Math.round(b))} % Kraft</p></div><div class="foot"><button class="btn">Weiter angreifen</button></div>`;
      boom(good); await new Promise((ok) => (step.querySelector('.btn').onclick = ok)); box.hidden = false; paint('lacht');
    },
  };
}
