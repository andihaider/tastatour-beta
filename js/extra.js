// Drumherum: Installieren, Metronom, Musiklexikon, Wochenrückblick
import { GROOVES, playBar } from './band.js';
import { store, dayKey, daysAgo } from './store.js';
import { sheet, esc, icon, wake } from './ui.js';
import { audio, click, now, stopAll } from './audio.js';
import { toni } from './fx.js';

const UA = navigator.userAgent;
export const isIOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), isAndroid = /Android/.test(UA);
export const isApp = () => matchMedia('(display-mode: standalone)').matches || !!navigator.standalone;
/** Mini-Browser in anderen Apps (Google-App, Instagram …): dort geht Installieren nicht und das Mikrofon oft auch nicht */
export const inApp = /\bGSA\/|Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|Snapchat|LinkedInApp|Pinterest\/|; wv\)/.test(UA) && !isApp();
/** Android und Computer melden sich, wenn sie die App direkt installieren können */
export const install = { ready: null };
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); install.ready = e; });
addEventListener('appinstalled', () => { install.ready = null; });

const SHARE = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 14V3.500M8 7l4-3.500L16 7M7 10.500H5.500v10h13v-10H17"/></svg>', PLUS = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.500 12h7"/></svg>';
export async function installApp() {
  if (install.ready && !inApp) { const p = install.ready; install.ready = null; await p.prompt(); return; }
  if (inApp) {
    const B = isIOS ? 'Safari' : 'Chrome';
    return sheet(`<h2>Öffne mich in ${B}</h2><p class="cap">Du bist gerade im Mini-Browser einer anderen App. Dort kann ich nicht auf deinen Home-Bildschirm, und das Mikrofon klappt oft nicht.</p><ol class="how"><li><i>1</i><span><strong>Link kopieren</strong>Mit dem Knopf hier unten.</span></li><li><i>2</i><span><strong>${B} öffnen und den Link einfügen</strong>Oben oder unten in die Adresszeile.</span></li></ol><p class="cap" data-l hidden></p><button class="btn wide" data-c>Link kopieren</button>`, (d) => {
      const c = d.querySelector('[data-c]'), url = location.origin + location.pathname;
      c.onclick = async () => { try { await navigator.clipboard.writeText(url); c.textContent = 'Kopiert'; } catch { const l = d.querySelector('[data-l]'); l.hidden = false; l.textContent = 'Kopieren geht hier nicht. Die Adresse ist: ' + url; } };
    });
  }
  const steps = isIOS
    ? [[SHARE, 'Auf „Teilen“ tippen', 'Das Quadrat mit dem Pfeil. In Safari unten, manchmal hinter den drei Punkten. In Chrome oben rechts.'], [PLUS, '„Zum Home-Bildschirm“', 'Etwas nach unten scrollen, dann oben rechts auf „Hinzufügen“.'], [icon('key'), 'Tastatour vom Home-Bildschirm öffnen', 'Ab jetzt immer dort starten.']]
    : isAndroid
      ? [[icon('gear'), 'Browser-Menü öffnen', 'Die drei Punkte oben rechts.'], [PLUS, '„App installieren“ oder „Zum Startbildschirm“', 'Danach mit „Installieren“ bestätigen.'], [icon('key'), 'Tastatour vom Startbildschirm öffnen', 'Ab jetzt immer dort starten.']]
      : [[PLUS, 'In Chrome oder Edge: Installieren-Symbol rechts in der Adresszeile', 'In Safari am Mac: „Ablage“, dann „Zum Dock hinzufügen“.'], [icon('key'), 'Tastatour wie ein normales Programm öffnen', 'Keyboard per USB anstecken, fertig.']];
  sheet(`<h2>Als App auf ${isIOS || isAndroid ? 'dein Gerät' : 'deinen Computer'}</h2><ol class="how">${steps.map(([i, t, s]) => `<li><i>${i}</i><span><strong>${t}</strong>${s}</span></li>`).join('')}</ol>
    <p class="cap">Danach startet Tastatour im Vollbild und läuft auch ohne Internet, sobald du es dort einmal mit Internet geöffnet hast.${isIOS ? ' Wichtig: Die App auf dem Home-Bildschirm hat ihren eigenen Speicher. Hast du hier im Browser schon geübt, dann sichere zuerst in den Einstellungen und lade die Sicherung dort.' : ''}</p>`);
}

// ——— Metronom
export function metronome() {
  const s = (store.d.metro ||= { bpm: 80, beats: 4 }); let timer = 0, next = 0, n = 0, bar = 0, later = 0; const taps = [];
  const NAME = (b) => (b < 60 ? 'Largo, sehr breit' : b < 76 ? 'Adagio, ruhig' : b < 108 ? 'Andante, gehend' : b < 120 ? 'Moderato, mäßig' : b < 168 ? 'Allegro, schnell' : 'Presto, sehr schnell');
  sheet(`<h2>Metronom</h2><div class="metro"><div class="mdots" aria-hidden="true"></div><output><b></b><span></span></output>
    <div class="bpm"><button class="btn ghost sq" data-d="-1" aria-label="Langsamer">−</button><input type="range" min="40" max="208" aria-label="Schläge pro Minute"><button class="btn ghost sq" data-d="1" aria-label="Schneller">+</button></div>
    <div class="seg" role="group" aria-label="Schläge pro Takt">${[2, 3, 4, 5, 6].map((x) => `<button data-b="${x}">${x}</button>`).join('')}</div></div>
    <label class="f">Klang<select id="mg"><option value="">Klick</option>${Object.entries(GROOVES).filter(([k]) => !['reggae', 'sechs'].includes(k)).map(([k, g]) => `<option value="${k}" ${s.g === k ? 'selected' : ''}>Schlagzeug: ${g.n}</option>`).join('')}</select></label>
    <div class="row"><button class="btn ghost" data-tap>Mittippen</button><button class="btn" data-run>Start</button></div>`, (d) => {
    const q = (x) => d.querySelector(x), all = (x) => [...d.querySelectorAll(x)];
    const draw = () => { q('output b').textContent = s.bpm; q('output span').textContent = NAME(s.bpm); q('input').value = s.bpm; all('[data-b]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.b === s.beats)); if (q('.mdots').children.length !== s.beats) q('.mdots').innerHTML = '<i></i>'.repeat(s.beats); };
    const set = (b) => { s.bpm = Math.max(40, Math.min(208, Math.round(b))); store.save(); draw(); if (GROOVES[s.g]) again(); };
    // Das Schlagzeug ist einen Takt vorausgeplant: bei Änderungen sauber neu ansetzen
    const again = () => { if (!timer) return; clearTimeout(later); later = setTimeout(() => { if (!timer) return; stopAll(); n = 0; next = now() + .1; }, 220); };
    const stop = () => { if (timer) wake(false); clearInterval(timer); clearTimeout(later); if (timer) stopAll(); timer = 0; if (q('[data-run]')) q('[data-run]').textContent = 'Start'; all('.mdots i').forEach((x) => x.classList.remove('on')); };
    const beat = () => { if (document.hidden) return stop(); if (next < now() - .3) next = now() + .1; while (next < now() + .12) { const k = n++ % s.beats, at = next; if (!GROOVES[s.g]) click(at, k === 0); else if (k === 0) { const u = 60 / s.bpm; playBar(s.g, ['C'], 'C', (b) => at + b * u, { drums: true }, bar++, false); } setTimeout(() => timer && all('.mdots i').forEach((x, i) => x.classList.toggle('on', i === k)), Math.max(0, (at - now()) * 1000)); next += 60 / s.bpm; } };
    all('[data-d]').forEach((b) => (b.onclick = () => set(s.bpm + +b.dataset.d))); q('input').oninput = (e) => set(+e.target.value);
    all('[data-b]').forEach((b) => (b.onclick = () => { s.beats = +b.dataset.b; if (GROOVES[s.g] && GROOVES[s.g].beats !== s.beats) { s.g = ''; q('#mg').value = ''; again(); } n = 0; store.save(); draw(); }));
    q('[data-run]').onclick = () => { if (timer) return stop(); audio(); wake(true); n = 0; next = now() + .1; timer = setInterval(beat, 25); beat(); q('[data-run]').textContent = 'Stopp'; };
    q('[data-tap]').onclick = () => { const t = now(); if (taps.length && t - taps.at(-1) > 2) taps.length = 0; taps.push(t); if (taps.length > 5) taps.shift(); if (taps.length > 1) set(60 * (taps.length - 1) / (t - taps[0])); };
    q('#mg').onchange = (e) => { s.g = e.target.value; if (GROOVES[s.g]) s.beats = GROOVES[s.g].beats; n = 0; store.save(); draw(); again(); };
    d.addEventListener('close', stop); draw();
  });
}

// ——— Musiklexikon
const WORDS = `A tempo|Zurück zum Anfangstempo, zum Beispiel nach einem Ritardando.
Abzug|Zwei gebundene Töne: Der erste ist schwer, beim zweiten hebt sich das Handgelenk.
Achtelnote|Dauert einen halben Schlag. Zwei Achtel füllen einen Schlag.
Adagio|Langsam und ruhig.
Akkord|Mehrere Töne zusammen, meistens drei oder mehr.
Akzent|Ein Ton, der stärker angeschlagen wird. In den Noten ein kleiner Keil: >.
Alberti-Bass|Ein Akkord, zerlegt in unten, oben, Mitte, oben. Typisch für Mozart.
Allegro|Schnell und munter.
Andante|In ruhigem, gehendem Tempo.
Arpeggio|Die Töne eines Akkords nacheinander, wie auf einer Harfe.
Auflösungszeichen|Hebt ein Kreuz oder ein Be wieder auf: ♮.
Auftakt|Töne vor dem ersten vollen Takt.
Bassschlüssel|Zeigt meistens die Noten der linken Hand. Seine zwei Punkte umschließen die Linie des F.
Be|Macht einen Ton einen Halbton tiefer: ♭.
Bindebogen|Verbindet Töne. Bei gleicher Höhe: einmal spielen und weiterhalten. Bei verschiedenen: gebunden spielen.
Blues|Musikstil aus den USA, oft mit zwölf Takten und drei Akkorden.
bpm|Schläge pro Minute. 60 heißt: ein Schlag pro Sekunde.
Cantabile|Gesanglich, als würde jemand die Melodie singen.
Coda|Ein kurzer Schlussteil am Ende des Stücks.
Crescendo|Allmählich lauter werden.
Da capo|Noch einmal von vorn.
Decrescendo|Allmählich leiser werden, auch Diminuendo genannt.
Dolce|Zart und lieblich.
Dominante|Der Akkord auf der fünften Stufe. Er will zurück nach Hause.
Dreiklang|Akkord aus drei Tönen: Grundton, Terz und Quinte.
Dur|Klingt meist hell. Die Terz ist vier Halbtöne groß.
Dynamik|Wie laut oder leise gespielt wird.
Enharmonik|Eine Taste, zwei Namen. Fis und Ges sind dieselbe Taste.
Fermate|Ein Bogen mit Punkt. Der Ton darf länger klingen.
Fine|Ende. Hier hörst du nach einem Da capo auf.
Fingersatz|Die kleinen Zahlen über den Noten. 1 ist der Daumen, 5 der kleine Finger. Auf jeder Liedseite zeigt dir „Finger ansehen“, wie die Hand sich dabei bewegt.
Form|Der Bauplan eines Stücks, zum Beispiel A-B-A.
Forte|Laut: f. Sehr laut ist fortissimo: ff.
Ganze Note|Dauert vier Schläge. Ein leerer Kopf ohne Hals.
Ganzschluss|Die Musik endet mit V und I. Klingt wie ein Punkt.
Ganzton|Zwei Halbtöne, zum Beispiel von C nach D.
Gebrochener Akkord|Eine Wellenlinie vor dem Akkord: Roll die Töne schnell von unten nach oben und halt sie fest.
Generalpause|Alle schweigen gleichzeitig.
Grundton|Der Ton, der einem Akkord oder einer Tonleiter den Namen gibt.
Halbe Note|Dauert zwei Schläge. Ein leerer Kopf mit Hals.
Halbschluss|Die Musik bleibt auf der V stehen. Klingt wie ein Komma.
Halbton|Der kleinste Schritt am Klavier: von einer Taste zur direkten Nachbarin.
Haltebogen|Verbindet zwei gleich hohe Noten. Du spielst nur einmal und hältst weiter.
Handlage|Der Platz, an dem die fünf Finger gerade liegen. Der Daumen kann auf jeder Taste beginnen.
Hilfslinie|Kurze Linie für Noten über oder unter dem System. Das mittlere C steht auf einer.
Intervall|Der Abstand zwischen zwei Tönen.
Kadenz|Akkordfolge, die einen Schluss bildet, zum Beispiel I, IV, V, I.
Kanon|Alle spielen dieselbe Melodie, aber zeitversetzt.
Kreuz|Macht einen Ton einen Halbton höher: ♯.
Largo|Breit und sehr langsam.
Leadsheet|Notenblatt, das nur Melodie und Akkordnamen zeigt.
Legato|Gebunden. Ein Ton geht ohne Lücke in den nächsten über.
Leitton|Liegt einen Halbton unter dem Grundton und zieht zu ihm hin.
Metronom|Gibt den gleichmäßigen Schlag vor.
Mezzo|Mittel. mf heißt mittellaut, mp mittelleise.
Moderato|In mittlerem Tempo.
Modulation|Der Weg von einer Tonart in eine andere, mitten im Stück.
Modus|Tonleiter mit eigener Farbe, zum Beispiel Dorisch oder Mixolydisch. Dorisch klingt wie Moll mit erhöhter sechster Stufe.
Moll|Klingt meist dunkler. Die Terz ist drei Halbtöne groß.
Mordent|Kurze Verzierung: Hauptton, Ton darunter, Hauptton.
Oktave|Abstand von acht Tönen, also von C zum nächsten C.
Oktavzeichen|8va über den Noten heißt: Spiel sie eine Oktave höher.
Ostinato|Ein kurzes Muster, das sich ständig wiederholt. Unter „Filmmusik bauen“ im Training kannst du selbst eins erfinden.
Pause|Zeichen für Stille. Auch sie hat eine genaue Länge.
Pedal|Das rechte Pedal lässt Töne weiterklingen.
Pentatonik|Tonleiter mit nur fünf Tönen. Auf den schwarzen Tasten liegt eine fertig da.
Phrase|Ein musikalischer Satz, ungefähr so lang wie ein Atemzug.
Piano|Leise: p. Sehr leise ist pianissimo: pp.
Plagalschluss|Die Musik endet mit IV und I, wie beim Amen.
Polyrhythmus|Zwei verschiedene Teilungen gleichzeitig, zum Beispiel drei Töne gegen zwei.
Pralltriller|Kurze Verzierung: Hauptton, Ton darüber, Hauptton.
Presto|Sehr schnell.
Punktierung|Ein Punkt hinter der Note macht sie um die Hälfte länger.
Quarte|Vier Töne Abstand, zum Beispiel von C nach F.
Quinte|Fünf Töne Abstand, zum Beispiel von C nach G.
Quintenzirkel|Ordnet alle Tonarten nach ihren Vorzeichen.
Ritardando|Allmählich langsamer werden.
Rubato|Frei im Tempo: ein wenig eilen, ein wenig warten, damit es erzählt klingt.
Rondo|Ein Thema kommt immer wieder, dazwischen steht jedes Mal etwas Neues.
Sechzehntelnote|Dauert ein Viertel von einem Schlag. Vier davon füllen einen Schlag.
Sekunde|Zwei Töne Abstand, also direkte Nachbarn wie C und D.
Septakkord|Dreiklang mit einer zusätzlichen Septime.
Septime|Sieben Töne Abstand, zum Beispiel von C nach H.
Sexte|Sechs Töne Abstand, zum Beispiel von C nach A.
Sforzato|Ein einzelner Ton wird plötzlich stark betont: sf oder sfz.
Sonatenform|Zwei Themen werden vorgestellt, verarbeitet und kehren zurück.
Staccato|Kurz und getrennt. In den Noten ein Punkt über oder unter der Note.
Stummer Fingerwechsel|Den Finger auf einer gedrückten Taste tauschen, ohne sie neu anzuschlagen. So bleibt alles gebunden.
Subdominante|Der Akkord auf der vierten Stufe.
Swing|Achtel werden ungleich gespielt: lang, kurz, lang, kurz.
Synkope|Betonung dort, wo man sie nicht erwartet.
Takt|Kleine Einheit mit fester Zahl von Schlägen, getrennt durch Taktstriche.
Taktart|Die zwei Zahlen am Anfang. 3/4 heißt: drei Viertel in jedem Takt.
Taktstrich|Die senkrechte Linie zwischen zwei Takten.
Tempo|Wie schnell ein Stück gespielt wird.
Tenuto|Ein kleiner Strich über oder unter der Note: Halt sie voll aus und gib ihr etwas Gewicht.
Terz|Drei Töne Abstand, zum Beispiel von C nach E.
Tonart|Sagt, welcher Ton das Zuhause ist und welche Töne dazugehören.
Tonika|Der Akkord auf der ersten Stufe, das Zuhause.
Transponieren|Ein Stück in eine andere Tonart verschieben.
Triller|Schneller Wechsel zwischen zwei Nachbartönen.
Triole|Drei gleich lange Töne in der Zeit von zwei.
Tritonus|Drei Ganztöne Abstand, zum Beispiel von F nach H. Klingt sehr gespannt.
Trugschluss|Nach der V kommt überraschend die vi statt der I.
Umkehrung|Derselbe Akkord, aber mit einem anderen Ton ganz unten.
Untersetzen|Der Daumen geht unter der Hand hindurch zur nächsten Taste.
Vierhändig|Zwei Leute spielen an einem Klavier. Das geht hier mit „Zu zweit spielen“ im Training.
Viertelnote|Dauert einen Schlag. Ein voller Kopf mit Hals.
Violinschlüssel|Zeigt meistens die Noten der rechten Hand. Er kringelt sich um die Linie des G.
Vorschlag|Eine kleine Note, die ganz kurz vor der Hauptnote erklingt.
Vorzeichen|Kreuz oder Be. Am Anfang der Zeile gelten sie für das ganze Stück und in jeder Oktave, vor einer einzelnen Note nur bis zum nächsten Taktstrich.
Wiederholungszeichen|Doppelstrich mit zwei Punkten: Spiel den Abschnitt noch einmal.`.split('\n').map((x) => x.split('|'));
export function lexicon() {
  sheet(`<h2>Musiklexikon</h2><input class="find" type="search" placeholder="Wort suchen" aria-label="Wort suchen" autocomplete="off"><div class="lex"></div>`, (d) => {
    const flat = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), l = d.querySelector('.lex'), f = d.querySelector('.find');
    const draw = () => { const v = flat(f.value.trim()), hit = WORDS.filter(([w]) => flat(w).includes(v)), more = v.length > 2 ? WORDS.filter((w) => !hit.includes(w) && flat(w[1]).includes(v)) : []; l.innerHTML = [...hit, ...more].map(([w, t]) => `<p><strong>${w}</strong>${esc(t)}</p>`).join('') || '<p class="cap">Dazu habe ich noch nichts.</p>'; };
    f.oninput = draw; draw();
  });
}

// ——— Wochenrückblick, einmal pro Woche beim ersten Öffnen
export function weekRecap() {
  const wd = (new Date().getDay() + 6) % 7, mon = dayKey(daysAgo(wd)); if (store.d.week === mon) return;
  const first = !store.d.week; store.d.week = mon; store.save(); if (first && !Object.keys(store.d.days).length) return;
  const sum = (from, o) => { let a = 0, n = 0; for (let i = 0; i < 7; i++) { const v = o[dayKey(daysAgo(from + i))] || 0; a += v; n += v >= 60; } return [a, n]; };
  const [sec, days] = sum(wd + 1, store.d.days), [old] = sum(wd + 8, store.d.days), [xp] = sum(wd + 1, store.d.xpDays), min = Math.round(sec / 60); if (min < 1) return;
  const diff = min - Math.round(old / 60), bars = Array.from({ length: 7 }, (_, i) => (store.d.days[dayKey(daysAgo(wd + 7 - i))] || 0) / 60), top = Math.max(1, ...bars);
  sheet(`<div class="recap">${toni(days >= 4 ? 'jubel' : 'froh', 'hop')}<h2>Deine letzte Woche</h2><div class="wk" aria-hidden="true">${bars.map((b, i) => `<div><b style="height:${b / top * 100}%"></b><span>${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'][i]}</span></div>`).join('')}</div>
    <dl><div><dd>${min}</dd><dt>Minuten</dt></div><div><dd>${days}</dd><dt>${days === 1 ? 'Übetag' : 'Übetage'}</dt></div><div><dd>${xp}</dd><dt>Punkte</dt></div></dl>
    <p>${old && diff > 0 ? `${diff === 1 ? 'Das ist eine Minute' : `Das sind ${diff} Minuten`} mehr als in der Woche davor.` : days >= 5 ? 'So regelmäßig wird man wirklich gut.' : days >= 3 ? 'Drei Tage oder mehr: Genau so bleibt es hängen.' : 'Lieber fünfmal zehn Minuten als einmal eine Stunde. Diese Woche klappt es.'}</p></div><div class="foot fin-s"><button class="btn" data-ok>Auf in die neue Woche</button></div>`, (d, close) => (d.querySelector('[data-ok]').onclick = close));
}
