// Haltung und Technik: gezeichnete Hand und Körper von der Seite, richtig und falsch im Vergleich, Bewegungen zum Mitmachen,
// der Haltungs-Check mit „Wo hakt es?“ und zwölf kurze Lektionen. Die App kann niemanden sehen: Sie zeigt, fragt und lässt fühlen, sie bewertet nichts
import { I, Q, L } from './course2.js';
import { hue } from './look.js';
import { icon, onLeave } from './ui.js';
import { toni, answer, praiseWord } from './fx.js';
import { now, click } from './audio.js';

// ——— Zeichnen. Hand: Ellbogen, Handgelenk, Knöchel, Mittelgelenk, Kuppe. Körper: Kopf, Schulter, Hüfte, Ellbogen, Handgelenk, Kuppe
export const HAND = {
  gut: { e: [-30, 110], g: [88, 101], n: [152, 88], m: [196, 92], k: [210, 140], d: [178, 138] },
  tief: { e: [-30, 126], g: [96, 170], n: [146, 122], m: [190, 100], k: [210, 140], d: [172, 142] },
  hoch: { e: [-30, 96], g: [104, 44], n: [168, 74], m: [204, 100], k: [208, 140], d: [184, 138] },
  flach: { e: [-30, 120], g: [84, 122], n: [150, 122], m: [204, 128], k: [252, 140], d: [190, 140] },
  luft: { e: [-30, 108], g: [84, 84], n: [146, 58], m: [188, 66], k: [204, 108], d: [170, 106] },
  schwer: { e: [-30, 116], g: [90, 122], n: [152, 90], m: [196, 94], k: [210, 140], d: [178, 138] },
  leicht: { e: [-30, 106], g: [94, 82], n: [156, 78], m: [198, 90], k: [210, 140], d: [180, 138] },
  weit: { e: [-30, 112], g: [90, 106], n: [150, 92], m: [204, 104], k: [240, 140], d: [150, 138] }, zu: { e: [-30, 110], g: [88, 100], n: [150, 82], m: [188, 88], k: [196, 128], d: [180, 128] },
};
export const LEIB = {
  gut: { o: [110, 34], s: [108, 76], h: [106, 132], e: [116, 114], g: [178, 112], k: [212, 112] },
  hoch: { o: [112, 40], s: [110, 62], h: [106, 132], e: [128, 98], g: [180, 106], k: [212, 112] },
  krumm: { o: [150, 54], s: [126, 84], h: [98, 132], e: [120, 122], g: [178, 114], k: [212, 112] },
  tief: { o: [110, 58], s: [108, 98], h: [106, 152], e: [118, 142], g: [178, 126], k: [212, 112] },
  nah: { o: [152, 34], s: [150, 76], h: [148, 132], e: [128, 118], g: [186, 114], k: [214, 112] },
  haengt: { o: [110, 34], s: [108, 78], h: [106, 132], e: [104, 116], g: [106, 148], k: [108, 170] },
  haengt2: { o: [110, 34], s: [108, 78], h: [106, 132], e: [110, 116], g: [120, 147], k: [128, 168] },
};
const f = (n) => +n.toFixed(1), P = (p) => `${f(p[0])} ${f(p[1])}`;
/** Kurze Kurve durch die Gelenke statt eckiger Knicke */
const kette = (a, b, c) => `M${P(a)}Q${P(b)} ${P(c)}`;
export function hand(p, extra = '') {
  const arm = hue('#ec9f6e'), dunkel = hue('#c87b45'), ink = hue('#24352c'), weiss = hue('#fffdf8');
  return `<path d="M142 142h190v44H142z" fill="${weiss}" stroke="${ink}" stroke-width="3"/><path d="M142 158h190" stroke="${ink}" stroke-width="2" opacity=".35"/><path d="M238 126h100v16H238z" fill="${ink}"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${kette(p.g, [(p.g[0] + p.d[0]) / 2 + 6, p.n[1] + 34], p.d)}" stroke="${dunkel}" stroke-width="20"/><path d="M${P(p.e)}L${P(p.g)}L${P(p.n)}" stroke="${arm}" stroke-width="36"/><path d="${kette(p.n, p.m, p.k)}" stroke="${arm}" stroke-width="20"/><path d="${kette([p.n[0] - 4, p.n[1] + 6], [p.m[0] - 20, p.m[1] + 4], [p.k[0] - 18, p.k[1]])}" stroke="${dunkel}" stroke-width="5" opacity=".55"/></g>${extra}`;
}
export function leib(p, extra = '') {
  const ink = hue('#24352c'), haut = hue('#ec9f6e'), hemd = hue('#5f8f6b'), hose = hue('#86b8de'), grau = hue('#8a9a83'), weiss = hue('#fffdf8'), y = p.h[1];
  return `<path d="M10 200h300" stroke="${ink}" stroke-width="3" stroke-linecap="round"/><rect x="${f(p.h[0] - 40)}" y="${f(y + 10)}" width="74" height="12" rx="6" fill="${grau}"/><path d="M${f(p.h[0] - 28)} ${f(y + 22)}V198M${f(p.h[0] + 22)} ${f(y + 22)}V198" stroke="${grau}" stroke-width="8" stroke-linecap="round"/><path d="M204 116h100v14H204z" fill="${weiss}" stroke="${ink}" stroke-width="2.500"/><path d="M232 130v68M292 130v68" stroke="${ink}" stroke-width="5" stroke-linecap="round"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M${P(p.h)}L174 ${f(y)}V188h18" stroke="${hose}" stroke-width="20"/><path d="M${P(p.h)}L${P(p.s)}" stroke="${hemd}" stroke-width="32"/><path d="M${P(p.s)}L${P(p.e)}L${P(p.g)}L${P(p.k)}" stroke="${haut}" stroke-width="15"/></g><circle cx="${f(p.o[0])}" cy="${f(p.o[1])}" r="20" fill="${haut}"/>${extra}`;
}
const huelle = (inner, label) => `<svg viewBox="${label[0] === 'H' ? '0 20 320 170' : '30 0 290 208'}" role="img" aria-label="${label}">${inner}</svg>`;
const strich = (d) => `<path d="${d}" fill="none" stroke="${hue('#24352c')}" stroke-width="2.500" stroke-dasharray="5 6"/>`;
/** Standbild für Lektionen: pose aus HAND oder LEIB */
export const bild = (art, pose, label = '', linie = true) => huelle(art === 'hand' ? hand(HAND[pose], linie && pose === 'gut' ? strich('M0 81L142 64') : '') : leib(LEIB[pose], linie && pose === 'gut' ? strich('M118 98h104') : ''), (art === 'hand' ? 'Hand von der Seite. ' : 'Von der Seite. ') + label);

// ——— Bewegungen: Haltungen, zwischen denen weich übergeblendet wird. [Pose, Sekunden bis dorthin, Wort dazu]
export const TUN = {
  fallen: { art: 'hand', weg: [['luft', 1.6, 'Anheben'], ['schwer', .5, 'Fallen lassen'], ['gut', 1.5, 'Liegen lassen']] },
  rolle: { art: 'hand', weg: [['schwer', 1, 'Einsinken'], ['leicht', 1.7, 'Leicht nach oben'], ['luft', .8, 'Abheben'], ['gut', 1, 'Zurück']] },
  welle: { art: 'hand', weg: [['hoch', 1.6, 'Hoch'], ['tief', 1.8, 'Tief'], ['gut', 1.2, 'Mitte: So bleibt es']] },
  oeffnen: { art: 'hand', weg: [['weit', 1, 'Aufmachen'], ['zu', 1.1, 'Klein werden'], ['gut', 1, 'Ausruhen']] },
  schulter: { art: 'leib', weg: [['hoch', 1.8, 'Hochziehen'], ['gut', .7, 'Fallen lassen'], ['gut', 1.5, 'Ausatmen']] },
  haengen: { art: 'leib', weg: [['haengt', 1.6, 'Hängen lassen'], ['haengt2', .8, 'Pendeln'], ['haengt', .8, 'Pendeln'], ['gut', 1.6, 'Auf die Tasten']] },
};
const weich = (x) => x * x * (3 - 2 * x), misch = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, a[k].map((v, i) => v + (b[k][i] - v) * t)]));
/** Haltung zu einer Zeit: { p, wort, runde } */
export function lauf(id, t) { const { art, weg } = TUN[id], S = art === 'hand' ? HAND : LEIB, ganz = weg.reduce((a, w) => a + w[1], 0), runde = Math.floor(t / ganz); let r = t - runde * ganz, von = S[runde ? weg.at(-1)[0] : 'gut']; for (const [pose, d, wort] of weg) { if (r < d) return { p: misch(von, S[pose], weich(r / d)), wort, runde, ganz }; r -= d; von = S[pose]; } return { p: von, wort: '', runde, ganz }; }
/** Bewegtes Bild. Läuft, bis es aus der Seite verschwindet. cb(wort, runde) bei jedem Wechsel */
export function bewegt(el, id, cb) {
  const { art } = TUN[id], still = matchMedia('(prefers-reduced-motion:reduce)').matches, t0 = now(); let wort = '', raf = 0;
  el.innerHTML = huelle('<g></g>', (art === 'hand' ? 'Hand von der Seite. ' : 'Von der Seite. ') + TUN[id].weg.map((w) => w[2]).join(', ')); const g = el.querySelector('g');
  const mal = () => { if (!g.isConnected) return; const x = lauf(id, now() - t0); g.innerHTML = (art === 'hand' ? hand : leib)(still ? (art === 'hand' ? HAND : LEIB)[TUN[id].weg.find((w) => w[2] === x.wort)?.[0] || 'gut'] : x.p); if (x.wort + x.runde !== wort) { wort = x.wort + x.runde; cb?.(x.wort, x.runde); } raf = requestAnimationFrame(mal); };
  mal(); return () => cancelAnimationFrame(raf);
}

// ——— Lektionsschritte
/** Mitmachen: { t: 'bewegung', art, title, text, mal } */
export function bewegung(root, s) {
  return new Promise((done) => {
    root.classList.add('info'); root.innerHTML = `<div class="pic"></div><div class="txt"><h2>${s.title}</h2><p>${s.text}</p><p class="takt" aria-live="off"></p></div><div class="foot"><button class="btn ghost" data-n>Weiter</button></div>`;
    const n = s.mal || 4, w = root.querySelector('.takt'), b = root.querySelector('[data-n]'); let aus = false;
    const stop = bewegt(root.querySelector('.pic'), s.art, (wort, r) => { if (aus) return; if (r >= n) { aus = true; w.textContent = 'Geschafft. Merk dir, wie sich das anfühlt.'; b.classList.remove('ghost'); answer(root, true, 1); return; } w.innerHTML = `<strong>${wort}</strong><small>${r + 1} von ${n}</small>`; });
    onLeave(stop); b.onclick = () => { stop(); done({ score: null }); };
  });
}
/** Welches Bild ist richtig? { t: 'bildwahl', art, q, a: [[Pose, was man sieht]], why }. Das erste ist richtig */
export function bildwahl(root, s) {
  return new Promise((done) => {
    const a = s.a.map((x, i) => ({ x, ok: !i })); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    root.innerHTML = `<div class="txt askq"><span class="who">${toni('froh')}</span><h2>${s.q}</h2></div><div class="opts bilder">${a.map((o, i) => `<button data-i="${i}" aria-label="Bild ${i + 1}">${bild(s.art, o.x[0], `Bild ${i + 1}`, false)}<small></small></button>`).join('')}</div><div class="foot verdict"><p class="why" aria-live="polite"></p><button class="btn" disabled>Weiter</button></div>`;
    const next = root.querySelector('.foot .btn'), foot = root.querySelector('.foot'), why = root.querySelector('.why'); let score = 1;
    root.querySelectorAll('.opts button').forEach((b) => (b.onclick = () => {
      if (!next.disabled) return; const o = a[b.dataset.i]; b.classList.add(o.ok ? 'ok' : 'bad'); b.querySelector('small').textContent = o.x[1]; foot.className = 'foot verdict ' + (o.ok ? 'good' : 'bad');
      if (!o.ok) { if (score === 1) { score = .5; answer(root, false); } b.disabled = true; why.innerHTML = `<strong>Noch nicht</strong>${o.x[1]}. Schau noch einmal.`; return; }
      why.innerHTML = `<strong>${praiseWord()}</strong>${s.why}`; root.querySelectorAll('.opts button').forEach((c) => { c.querySelector('small').textContent = a[c.dataset.i].x[1]; }); next.disabled = false; answer(root, score === 1 || null, 1);
    }));
    next.onclick = () => done({ score });
  });
}
const B = (art, title, text, mal) => ({ t: 'bewegung', art, title, text, mal }), W = (art, q, why, ...a) => ({ t: 'bildwahl', art, q, why, a }), H = (pose, label) => ({ k: 'haltung', art: 'hand', pose, label }), S = (pose, label) => ({ k: 'haltung', art: 'leib', pose, label });
const seq = (title, o, mode = 'wait') => ({ t: 'play', mode, hands: o.r && o.l ? 'b' : o.r ? 'r' : 'l', ...(mode === 'tempo' ? { speed: 1 } : {}), song: { id: 'seq', title, bpm: 72, ...o } });
/** [Stufe, nach Lektion, Lektion]: alle freiwillig, keine sperrt etwas */
export const TECHNIK = [
  [0, 'sitzen', L('handform', 'Deine Hand von der Seite', I('Eine gerade Linie', 'Schau von der Seite auf deine Hand. Vom Ellbogen bis zu den Knöcheln geht es fast gerade. Die Finger hängen rund nach unten und stehen auf ihren Kuppen.', H('gut', 'Unterarm und Handrücken bilden eine Linie')), W('hand', 'Welche Hand kann lange spielen?', 'Gerade Linie, runde Finger. So müssen die Muskeln am wenigsten festhalten.', ['gut', 'Gerade und rund'], ['tief', 'Das Handgelenk hängt durch'], ['flach', 'Die Finger liegen flach']), B('fallen', 'Fallen lassen statt drücken', 'Heb den Arm ein kleines Stück und lass ihn auf die Tasten sinken. Die Finger fangen ihn weich auf. Mach mit, es darf ruhig klingen.'), W('leib', 'Wer sitzt hier gut?', 'Der Rücken ist lang, die Schultern sind unten, die Unterarme liegen waagerecht.', ['gut', 'Aufrecht und locker'], ['hoch', 'Die Schultern sind hochgezogen'], ['krumm', 'Der Rücken ist krumm']), seq('Runde Finger', { r: 'c4 d4 e4:2 | e4 d4 c4:2 | c4 e4 d4 e4 | c4:4' }))],
  [1, 'ode1', L('einzeln', 'Nur der Finger arbeitet', I('Kleine Bewegung, klarer Ton', 'Beim Spielen drückt ein Finger, die anderen bleiben ruhig auf ihren Tasten liegen. Keiner muss in die Luft. Je weniger du bewegst, desto leichter geht es.', H('gut', 'Die Finger liegen auf den Tasten')), Q('Finger 4 spielt. Was machen die anderen?', ['Sie liegen locker auf ihren Tasten', 'Sie strecken sich nach oben', 'Sie drücken fest mit'], 'Finger, die in der Luft stehen, halten sich fest. Das kostet Kraft und macht dich langsamer.'), seq('Immer zwei Nachbarn', { r: 'c4 d4 c4 d4 | d4 e4 d4 e4 | e4 f4 e4 f4 | f4 g4 f4 g4 | e4 f4 g4 f4 | e4 d4 c4:2' }), I('4 und 5 sind schwächer', 'Das ist bei allen so, denn die beiden hängen in der Hand zusammen. Gib ihnen etwas mehr Gewicht vom Arm, statt mit dem Finger zu drücken.', { k: 'hands' }), seq('Die beiden Schwachen', { r: 'g4 f4 g4 f4 | g4:2 f4:2 | e4 g4 f4 g4 | c4:4' }))],
  [2, 'pausen', L('loslassen', 'Loslassen zwischen den Tönen', I('Pausen sind zum Ausruhen da', 'Nach jedem Ton darf die Hand kurz weich werden. Wer nie loslässt, wird nach einer Minute fest. Drück die Taste und lass danach sofort alle Kraft weg, die Taste bleibt trotzdem unten.', H('gut', 'Die Hand ruht auf der Taste')), B('schulter', 'Schultern fallen lassen', 'Zieh beide Schultern zu den Ohren. Halten. Und fallen lassen, dabei ausatmen.', 3), seq('Ton, Ruhe, Ton, Ruhe', { r: 'c4 r e4 r | g4 r e4 r | f4 r d4 r | c4:2 r:2' }), Q('Woran merkst du, dass deine Hand fest wird?', ['Der Daumen drückt sich an die Hand', 'Die Finger fühlen sich warm an', 'Die Töne klingen länger'], 'Der Daumen verrät es zuerst. Hängt er locker, ist meistens die ganze Hand locker.'))],
  [3, 'lage2', L('handgelenk', 'Das Handgelenk atmet', I('Einsinken und leicht werden', 'Ein Satz in der Musik ist wie ein Satz beim Sprechen. Am Anfang sinkt das Handgelenk ein wenig ein, am Ende hebt es sich, und die Hand löst sich von den Tasten.', H('leicht', 'Das Handgelenk hebt sich am Ende')), B('rolle', 'Einmal rollen, bitte', 'Leg die linke Hand auf fünf Tasten. Lass sie einsinken und dann langsam nach oben abrollen. Ganz klein, kaum zu sehen.'), W('hand', 'Welches Handgelenk ist bereit?', 'Es ist auf Höhe der Tasten und kann in beide Richtungen nachgeben.', ['gut', 'Beweglich in der Mitte'], ['hoch', 'Zu hoch'], ['tief', 'Zu tief']), seq('Drei Töne, ein Atem', { l: 'c3 d3 e3 r | e3 f3 g3 r | g3 f3 e3 r | e3 d3 c3 r' }), seq('Drei Töne, ein Atem', { l: 'c3 d3 e3 r | e3 f3 g3 r | g3 f3 e3 r | e3 d3 c3 r' }, 'tempo'))],
  [4, 'kreuz', L('zweihaende', 'Beide Hände, ein Körper', I('Die stille Hand verrät dich', 'Wenn eine Hand etwas Schweres spielt, wird die andere oft heimlich mit fest. Schau beim Üben ab und zu auf die Hand, die gerade weniger zu tun hat.', S('gut', 'Beide Arme hängen locker')), B('haengen', 'Arme hängen lassen', 'Lass beide Arme neben dem Hocker baumeln. Ganz schwer. Dann bringst du sie genauso schwer zurück auf die Tasten.', 3), seq('Auseinander und zusammen', { r: 'c4 d4 e4 f4 | g4 f4 e4 d4 | c4:4', l: 'g3 f3 e3 d3 | c3 d3 e3 f3 | c3:4' }), Q('Rechts wird es schwer, und links drückst du plötzlich fest zu. Was hilft?', ['Langsamer spielen und links nur antippen', 'Beide Hände lauter spielen', 'Links den Arm hochheben'], 'Langsam merkt man es erst. Tippst du links nur leicht an, lernt sie, unabhängig zu bleiben.'))],
  [5, 'fgdur', L('griffarm', 'Akkorde kommen aus dem Arm', I('Drei Finger, ein Arm', 'Bei einem Akkord drücken nicht drei Finger. Der Arm sinkt, und die Hand steht darunter wie ein kleiner Tisch auf drei Beinen. So kommen alle Töne gleichzeitig.', H('schwer', 'Der Arm sinkt in die Tasten')), B('fallen', 'Den Griff vorbereiten', 'Forme den Griff schon in der Luft. Dann fallen lassen. Hör hin: Kommen alle drei Töne genau zusammen?'), seq('Fallen, liegen, lösen', { r: 'c4+e4+g4:2 r:2 | c4+f4+a4:2 r:2 | b3+d4+g4:2 r:2 | c4+e4+g4:2 r:2' }), Q('Ein Ton vom Akkord kommt immer zu spät. Was hilft?', ['Den Griff schon in der Luft formen', 'Fester drücken', 'Schneller spielen'], 'Steht die Hand schon richtig, müssen die Finger unterwegs nichts mehr suchen.'))],
  [6, 'gegen', L('reisen', 'Der Arm fährt mit', I('Die Hand ist der Fahrgast', 'Bei Tonleitern wandert der Arm gleichmäßig zur Seite, wie auf Schienen. Der Daumen muss sich dann kaum strecken, denn die Hand ist schon da.', { k: 'hand', seq: "c4'1 d4'2 e4'3 f4'1 g4'2 a4'3 b4'4 c5'5" }), Q('Beim Untersetzen klappt dein Ellbogen jedes Mal nach außen. Was heißt das?', ['Der Arm fährt zu spät mit', 'Der Daumen ist zu kurz', 'Du sitzt zu weit rechts'], 'Lass den Arm schon losfahren, während die Finger 2 und 3 noch spielen.'), seq('Nur der Übergang', { r: "d4'2 e4'3 f4'1 g4'2 | g4'2 f4'1 e4'3 d4'2 | e4'3 f4'1 e4'3 f4'1 | c4:4'1" }), seq('Eine Oktave in einem Zug', { r: "c4'1 d4'2 e4'3 f4'1 | g4'2 a4'3 b4'4 c5'5 | c5'5 b4'4 a4'3 g4'2 | f4'1 e4'3 d4'2 c4'1" }, 'tempo'))],
  [7, 'korobeiniki', L('springen', 'Springen ohne Stress', I('Erst ankommen, dann drücken', 'Bei einem Sprung ist die Hand oft noch unterwegs, während der Finger schon drückt. Dreh es um: Flieg früh los, komm an, warte ganz kurz und spiel dann.', H('luft', 'Die Hand ist in der Luft')), B('oeffnen', 'Auf und wieder zu', 'Mach die Hand weit auf und lass sie gleich wieder klein werden. Weit bleiben strengt an, aufmachen nicht.'), seq('Eine Oktave, hin und her', { l: "c3'5 r c4'1 r | d3'5 r d4'1 r | e3'5 r e4'1 r | c3:4'5" }), seq('Bass und Griff', { l: 'c3 e3+g3 c3 e3+g3 | g2 f3+g3 g2 f3+g3 | c3 e3+g3 c3 e3+g3 | c3:4' }), Q('Wohin schaust du beim Springen?', ['Auf die Taste, zu der du willst', 'Auf den springenden Finger', 'Auf die Taste, von der du kommst'], 'Die Hand folgt den Augen. Such das Ziel, bevor du losfliegst.'))],
  [9, 'mollrest', L('wennszieht', 'Wenn es zieht', I('Ein Zeichen, kein Wettbewerb', 'Müde Muskeln sind normal, Schmerzen nicht. Zieht oder brennt es, hör sofort auf und lass die Arme hängen. Kommt es immer wieder, zeig es einer Lehrkraft oder einer Ärztin oder einem Arzt.', S('haengt', 'Die Arme hängen neben dem Körper')), B('haengen', 'Ausschütteln', 'Arme hängen lassen, leicht pendeln, weiteratmen.', 3), Q('Dein Unterarm brennt nach zwei Minuten. Was machst du?', ['Pause, dann langsamer und leiser weiter', 'Durchhalten, das macht stark', 'Schneller spielen, damit es vorbei ist'], 'Kraft hilft am Klavier kaum. Fast immer hältst du gerade etwas fest, das loslassen dürfte.'), B('welle', 'Hoch, tief, Mitte', 'Lass das Handgelenk einmal zu hoch und einmal zu tief wandern. Dann findest du die Mitte von allein. Alles ganz langsam.', 3), Q('Was schützt deine Hände am besten?', ['Kurze Pausen, bevor es wehtut', 'Einmal in der Woche ganz lange üben', 'Immer so laut wie möglich spielen'], 'Zehn Minuten an sechs Tagen sind besser als eine Stunde am Sonntag.'))],
  [12, 'hanon', L('schnell', 'So wirst du schnell', I('Schnell heißt: wenig tun', 'Schnelle Finger sind nicht stark, sie sind sparsam. Bleib nah an den Tasten und denk in Gruppen: ein Schwung für vier Töne, nicht vier einzelne Befehle.', H('gut', 'Die Finger bleiben nah an den Tasten')), seq('Lang, kurz', { r: 'c4:.75 d4:.25 e4:.75 f4:.25 g4:.75 f4:.25 e4:.75 d4:.25 | c4:.75 d4:.25 e4:.75 f4:.25 g4:2' }, 'tempo'), seq('Kurz, lang', { r: 'c4:.25 d4:.75 e4:.25 f4:.75 g4:.25 f4:.75 e4:.25 d4:.75 | c4:.25 d4:.75 e4:.25 f4:.75 g4:2' }, 'tempo'), I('Zwei Rhythmen, ein Trick', 'Jeder Finger war jetzt einmal der Schnelle und durfte einmal ausruhen. Darum klappt es danach oft auch gleichmäßig.', { k: 'steps' }), seq('Jetzt gleichmäßig', { r: 'c4:.5 d4:.5 e4:.5 f4:.5 g4:.5 f4:.5 e4:.5 d4:.5 | c4:.5 d4:.5 e4:.5 f4:.5 g4:2', bpm: 96 }, 'tempo'))],
  [13, 'stimmen', L('tonwechsel', 'Ein Ton, vier Finger', I('Fingerwechsel auf einer Taste', 'Soll ein Ton oft hintereinander kommen, wechseln sich die Finger ab: 4, 3, 2, 1. Jeder streicht über die Taste zu dir hin und macht Platz für den nächsten.', { k: 'hand', bpm: 60, seq: "g4'4 g4'3 g4'2 g4'1 a4'4 a4'3 a4'2 a4'1" }), seq('Vier Finger, ein G', { r: "g4'4 g4'3 g4'2 g4'1 | a4'4 a4'3 a4'2 a4'1 | b4'4 b4'3 b4'2 b4'1 | c5:4'5" }), Q('Warum nicht einfach immer Finger 2?', ['Er wird fest und kommt bei Tempo nicht mit', 'Finger 2 ist zu kurz', 'Das klingt sonst zu tief'], 'Beim Abwechseln hat jeder Finger Zeit, sich zu erholen.'), seq('Mit Schwung', { r: "g4:.5'4 g4:.5'3 g4:.5'2 g4:.5'1 a4:.5'4 a4:.5'3 a4:.5'2 a4:.5'1 | b4:.5'4 b4:.5'3 b4:.5'2 b4:.5'1 c5:2'5", bpm: 80 }, 'tempo'))],
  [15, 'ueben', L('ausdauer', 'Lange Stücke, frische Hände', I('Such dir Tankstellen', 'In jedem langen Stück gibt es Stellen, an denen eine Hand Pause hat oder nur einen Ton hält. Mach sie zu deinen Tankstellen: ausatmen, Schultern fallen lassen, weiter.', S('gut', 'Locker sitzen')), B('schulter', 'Tanken', 'Genau das machst du an jeder Tankstelle, nur viel kleiner.', 2), Q('Nach zwei Seiten wirst du jedes Mal müde. Wo suchst du zuerst?', ['An der Stelle, wo es anfängt, fest zu werden', 'Auf der letzten Seite', 'Beim Metronom'], 'Die Müdigkeit kommt später als ihre Ursache. Meistens hältst du schon ein paar Zeilen vorher etwas fest.'), I('Leise üben spart Kraft', 'Üb schwere Stellen eine Woche lang nur leise und locker. Laut werden sie danach fast von allein, wenn der Arm sein Gewicht dazugibt.', H('leicht', 'Leicht auf den Tasten')))],
];

// ——— Haltungs-Check und Hilfe
const CHECK = [
  ['Füße', 'Stehen beide Füße flach am Boden oder auf einem Kasten?', ['leib', 'gut'], 'Baumeln die Füße, hält der Rücken alles allein. Stell etwas Festes darunter.', null],
  ['Höhe', 'Sind deine Unterarme waagerecht, wenn die Finger auf den Tasten liegen?', ['leib', 'gut'], 'Zu tief: ein festes Kissen auf den Hocker. Zu hoch: den Hocker niedriger drehen oder einen anderen Stuhl nehmen.', null],
  ['Abstand', 'Haben deine Ellbogen Platz, ein bisschen vor dem Bauch?', ['leib', 'gut'], 'Sitz auf der vorderen Hälfte und rutsch zurück, bis die Ellbogen frei schwingen.', null],
  ['Schultern', 'Sind die Schultern unten?', ['leib', 'gut'], 'Zieh sie einmal ganz hoch und lass sie fallen. Dort, wo sie landen, gehören sie hin.', 'schulter'],
  ['Handgelenk', 'Ist dein Handgelenk auf Höhe der Tasten und beweglich?', ['hand', 'gut'], 'Lass es einmal zu hoch und einmal zu tief wandern. In der Mitte bleibst du.', 'welle'],
  ['Finger', 'Stehen die Finger rund auf ihren Kuppen, und hängt der Daumen locker?', ['hand', 'gut'], 'Lass den Arm hängen und leg die Hand genau so auf die Tasten, wie sie unten war.', 'haengen'],
];
/** Beschwerde, was dahintersteckt, Bewegung, passende Lektion */
export const HAKT = [
  ['Mein Unterarm wird müde', 'Meistens drückst du weiter, obwohl der Ton schon klingt. Nach dem Anschlag darf alle Kraft weg. Spiel leiser und langsamer, bis es leicht bleibt.', 'fallen', 'loslassen'],
  ['Meine Schultern wandern nach oben', 'Das passiert an schweren Stellen fast allen. Mach die Stelle kürzer und atme beim Spielen hörbar aus.', 'schulter', 'zweihaende'],
  ['Mein kleiner Finger knickt ein', 'Er ist der schwächste. Neig die Hand ein wenig zu ihm hin und gib ihm Gewicht vom Arm, statt mit dem Finger zu drücken.', 'fallen', 'einzeln'],
  ['Meine Tonleiter holpert', 'Fast immer stolpert es beim Daumen. Üb nur die zwei Töne vor und nach dem Untersetzen, und lass den Arm früher losfahren.', 'rolle', 'reisen'],
  ['Schnell geht nicht', 'Spiel es in zwei Rhythmen: erst lang und kurz, dann kurz und lang. Danach wieder gleichmäßig. Und bleib näher an den Tasten.', 'rolle', 'schnell'],
  ['Meine Hand ist zu klein', 'Du musst nicht alles gleichzeitig greifen. Weite Griffe darfst du nacheinander spielen, von unten nach oben. Mach die Hand nach jedem weiten Griff sofort wieder klein.', 'oeffnen', 'springen'],
  ['Eine Hand macht die andere nach', 'Spiel die leichte Hand allein, bis du dabei reden kannst. Erst dann kommt die andere dazu, zuerst nur mit einzelnen Tönen.', 'haengen', 'zweihaende'],
  ['Akkorde kommen nicht zusammen', 'Forme den Griff schon in der Luft und lass den Arm fallen. Die Finger halten nur die Form.', 'fallen', 'griffarm'],
  ['Es tut weh', 'Dann hör für heute auf. Wird es nicht besser oder kommt es wieder, zeig es einer Ärztin oder einem Arzt und lass eine Lehrkraft auf deine Haltung schauen. Die App kann dich nicht sehen.', 'haengen', 'wennszieht'],
];
/** Seite im Training. open(id): Lektion öffnen, wenn sie schon offen ist; offen(id) sagt das */
export function haltungPage(root, exit, { open, offen }) {
  let stop = null; const weg = () => { stop?.(); stop = null; }; onLeave(weg);
  const kopf = (t, x) => `<header class="top"><button class="ic" data-x aria-label="${x}">${icon('back')}</button><strong class="ti">${t}</strong></header>`;
  const start = () => { weg(); root.innerHTML = `${kopf('Haltung und Technik', 'Schließen')}<div class="scroll hal"><section class="box hal-k"><div class="pic"></div><h2>Haltungs-Check</h2><p>Sechs Fragen, eine Minute. Am besten direkt vor dem Spielen.</p><button class="btn" data-c>Check starten</button></section><h2 class="lh">Wo hakt es?</h2><ul class="wz">${HAKT.map((h, i) => `<li><button data-h="${i}"><span class="t">${h[0]}</span>${icon('next')}</button></li>`).join('')}</ul><p class="lp">Ich kann dich nicht sehen. Ein Spiegel neben dem Klavier oder ein kurzes Video von der Seite zeigt dir viel. Und ein paar Stunden bei einer Lehrkraft lohnen sich immer.</p></div>`;
    stop = bewegt(root.querySelector('.pic'), 'fallen'); root.querySelector('[data-x]').onclick = () => { weg(); exit(); }; root.querySelector('[data-c]').onclick = () => check(0, []); root.querySelectorAll('[data-h]').forEach((b) => (b.onclick = () => hilfe(+b.dataset.h))); };
  const hilfe = (i) => { weg(); const [t, text, art, id] = HAKT[i], da = offen(id); root.innerHTML = `${kopf('Wo hakt es?', 'Zurück')}<div class="step info"><div class="pic"></div><div class="txt"><h2>${t}</h2><p>${text}</p><p class="takt"></p></div><div class="foot">${da ? `<button class="btn ghost" data-l>Lektion</button>` : ''}<button class="btn" data-z>Alles klar</button></div></div>`; const w = root.querySelector('.takt'); stop = bewegt(root.querySelector('.pic'), art, (wort) => (w.innerHTML = `<strong>${wort}</strong>`)); root.querySelector('[data-x]').onclick = root.querySelector('[data-z]').onclick = start; const l = root.querySelector('[data-l]'); if (l) l.onclick = () => { weg(); open(id); }; };
  const check = (i, tipps) => {
    weg(); if (i >= CHECK.length) { click(now() + .02, true); root.innerHTML = `${kopf('Haltungs-Check', 'Zurück')}<div class="scroll hal"><div class="hal-e">${toni('jubel')}<div><h2>${tipps.length ? 'Fertig, mit einer Aufgabe' : 'Alles bequem'}</h2><p>${tipps.length ? 'Achte heute beim Spielen nur auf das hier. Eine Sache reicht.' : 'Genau so darf es sich beim Spielen anfühlen. Schau nach zehn Minuten noch einmal nach.'}</p></div></div>${tipps.length ? `<ul class="hal-t">${tipps.slice(0, 1).map((k) => `<li class="box"><h2>${CHECK[k][0]}</h2><p>${CHECK[k][3]}</p></li>`).join('')}</ul>` : ''}<button class="btn" data-z>Fertig</button></div>`; root.querySelector('[data-x]').onclick = root.querySelector('[data-z]').onclick = start; return; }
    const [t, frage, [art, pose], hilf, tun] = CHECK[i]; root.innerHTML = `${kopf(`${i + 1} von ${CHECK.length}`, 'Zurück')}<div class="step info"><div class="pic">${bild(art, pose, t)}</div><div class="txt"><h2>${t}</h2><p>${frage}</p><p class="takt"></p></div><div class="foot"><button class="btn ghost" data-n>Noch nicht</button><button class="btn" data-j>Ja, passt</button></div></div>`;
    root.querySelector('[data-x]').onclick = start; const ja = root.querySelector('[data-j]'), nein = root.querySelector('[data-n]'); ja.onclick = () => check(i + 1, tipps);
    nein.onclick = () => { root.querySelector('.txt p').textContent = hilf; nein.remove(); ja.textContent = 'Weiter'; ja.onclick = () => check(i + 1, [...tipps, i]); if (tun) stop = bewegt(root.querySelector('.pic'), tun, (wort) => { const w = root.querySelector('.takt'); if (w) w.innerHTML = `<strong>${wort}</strong>`; }); };
  };
  start();
}
