// Ganz links: Wie groß ist dein Instrument? Die linkeste Taste gehört Basso und entscheidet das Finale. Sie wird einmal abgefragt und gemerkt
import { store } from './store.js';
import { nameOf } from './theory.js';
import { audio, playNote, now } from './audio.js';
import { input } from './input.js';
import { onLeave, icon } from './ui.js';
import { Tiefton } from './tief.js';
import { F, say } from './comic.js';

/** Übliche Größen: [Tasten, ganz links, ganz rechts] */
const BAU = [[88, 21, 108], [76, 28, 103], [73, 28, 100], [61, 36, 96], [54, 36, 89], [49, 36, 84], [44, 41, 84], [37, 48, 84], [32, 53, 84], [25, 48, 72]];
/** Wer nichts eingerichtet hat, darf jede übliche linkeste Taste nehmen */
const UEBLICH = [21, 24, 28, 29, 36, 41, 48, 53];
/** Horcht auf einen Ton ganz unten, egal woher. cb(taste, quelle). Übers Mikrofon zählt er erst, wenn zwei Messungen dasselbe sagen. ziel: nur diese Taste suchen. Gibt eine Funktion zum Aufhören zurück */
export function horch(cb, ziel = null, daneben = null) {
  let an = null, src = null, buf, T, lauf = 0, aus = false; const uhren = new Set(), warte = (f, ms) => { const t = setTimeout(() => { uhren.delete(t); if (!aus) f(); }, ms); uhren.add(t); };
  const bereit = () => { const s = input.stream(); if (!s) return false; if (an) return true; const ctx = audio(); src = ctx.createMediaStreamSource(s); an = ctx.createAnalyser(); an.fftSize = Tiefton.SIZE; an.smoothingTimeConstant = 0; src.connect(an); buf = new Float32Array(Tiefton.SIZE); T = new Tiefton(ctx.sampleRate); return true; };
  const lies = () => { an.getFloatTimeDomainData(buf); return T.read(buf); }; try { bereit(); } catch { an = null; }
  const off = input.onHeard(({ midi, src: von, down }) => {
    if (aus || !down) return; if (von !== 'mic') return cb(midi, von);
    try { if (!bereit()) return; } catch { return; }
    const n = ++lauf; warte(() => { if (n !== lauf) return; const a = lies(); warte(() => { if (n !== lauf) return; const b = lies(), da = (m) => Tiefton.ist(a, m) && Tiefton.ist(b, m), m = ziel ? (da(ziel) ? ziel : null) : [b?.midi, ...UEBLICH].find((x) => x && da(x)); if (m) cb(m, 'mic'); else daneben?.(b?.score > .02 ? b.midi : null); }, 200); }, 480);
  });
  return () => { aus = true; off(); uhren.forEach(clearTimeout); src?.disconnect(); src = an = null; };
}
/** Die Taste ganz links, 0 wenn noch nie gefragt */
export const links = () => store.d.settings.links || 0;
/** Trifft diese Taste Bassos Ton? */
export const istLinks = (m) => (links() ? m === links() : UEBLICH.includes(m));
export const instrument = () => { const { links: a, rechts: b } = store.d.settings; return a ? b ? `${b - a + 1} Tasten, von ${nameOf(a)} bis ${nameOf(b)}` : `ab ${nameOf(a)} ganz links` : ''; };
/** Passt ein Stück auf dein Instrument? null: ja oder unbekannt. Sonst ein Satz dazu */
export function passt(noten) { const { links: a, rechts: b } = store.d.settings; if (!a || input.mode === 'touch' || !noten.length) return null; const lo = Math.min(...noten), hi = Math.max(...noten); return lo < a && b && hi > b ? 'Dieses Stück ist breiter als dein Instrument.' : lo < a ? 'Dieses Stück geht tiefer, als dein Instrument reicht.' : b && hi > b ? 'Dieses Stück geht höher, als dein Instrument reicht.' : null; }

const bild = (seite) => { const n = 22; return `<svg class="ganz" viewBox="-4 -58 368 132" aria-hidden="true"><path d="M-2-6h364v76H-2z" fill="${F.ink}"/>${Array.from({ length: n }, (_, i) => `<rect x="${2 + i * 16.2}" y="0" width="15" height="64" rx="3" fill="${F.white}" ${(seite === 'l' ? i === 0 : i === n - 1) ? 'class="die"' : ''}/>`).join('')}${Array.from({ length: n - 1 }, (_, i) => ([2, 6, 9, 13, 16, 20].includes(i) ? '' : `<rect x="${13 + i * 16.2}" y="0" width="9" height="38" rx="2" fill="${F.ink}"/>`)).join('')}<path class="pfeil" d="M${seite === 'l' ? 9.5 : 349.5}-14v-26m-8 14l8 13 8-13" fill="none" stroke="var(--acc)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`; };
/** Fragt erst die linkeste, dann die rechteste Taste ab. Wer am Bildschirm spielt, braucht das nicht */
export function einrichten(app, done, back = null) {
  const s = store.d.settings; if (s.input === 'touch') return done(); let stop = null, t = 0; const ende = () => { stop?.(); stop = null; clearTimeout(t); }; onLeave(ende);
  const fertig = () => { ende(); store.save(); done(); };
  const seite = (titel, text, b, mehr = '') => { app.className = 'full'; app.innerHTML = `<div class="screen wel"><header class="top">${back ? `<button class="ic" data-back aria-label="Zurück">${icon('back')}</button>` : ''}</header><div class="txt"><h1>${titel}</h1><p>${text}</p></div><div class="ganzb">${b}</div><p class="fb" aria-live="polite"></p>${mehr}</div>`; const z = app.querySelector('[data-back]'); if (z) z.onclick = () => { ende(); back(); }; };
  const groesse = (a) => { const L = BAU.filter((x) => !a || x[1] === a); ende(); seite('Wie viele Tasten hat es?', 'Schwarze und weiße zusammen. Oft steht die Zahl in der Anleitung.', '', `<div class="opts zwei">${L.map(([n], i) => `<button data-g="${i}"><strong>${n} Tasten</strong></button>`).join('')}<button data-g=""><strong>Weiß ich nicht</strong></button></div>`); app.querySelectorAll('[data-g]').forEach((k) => (k.onclick = () => { const x = L[k.dataset.g]; s.links = x ? x[1] : a || 0; s.rechts = x ? x[2] : 0; fertig(); })); };
  const rechts = () => {
    const nur = BAU.filter((x) => x[1] === s.links); if (input.mode === 'mic') { if (nur.length === 1) { s.rechts = nur[0][2]; return fertig(); } return nur.length ? groesse(s.links) : ((s.rechts = 0), fertig()); }
    seite('Und jetzt die ganz rechts', 'Dann kenne ich dein Instrument und weiß, welche Lieder daraufpassen.', bild('r'), '<div class="foot"><button class="link" data-w>Überspringen</button></div>'); app.querySelector('[data-w]').onclick = () => { s.rechts = 0; fertig(); };
    stop = horch((m) => { if (m < s.links + 12) { app.querySelector('.fb').textContent = 'Noch weiter nach rechts, bis keine mehr kommt.'; return; } ende(); s.rechts = m; app.querySelector('.fb').textContent = `${m - s.links + 1} Tasten. Schönes Instrument.`; t = setTimeout(fertig, 1300); });
  };
  seite('Drück die Taste ganz links', 'Die allererste auf deinem Klavier oder Keyboard. Halt sie kurz gedrückt.', bild('l'), '<div class="foot"><button class="link" data-w>Klappt nicht? Selbst auswählen</button></div>'); app.querySelector('[data-w]').onclick = () => groesse(0);
  const fb = app.querySelector('.fb'), weiter = 'Noch weiter nach links, bis keine mehr kommt.';
  stop = horch((m, von) => { if (von === 'touch') return; if (m > 60) { fb.textContent = weiter; return; } ende(); s.links = m; s.rechts = 0; fb.textContent = '';
    app.querySelector('.pfeil')?.remove();
    // Jemand grüßt ganz leise zurück. Wer das ist, sagt hier niemand
    app.querySelector('.ganzb').insertAdjacentHTML('beforeend', `<svg class="gruss" viewBox="0 0 130 64" aria-hidden="true">${say(66, 24, ['’N ABEND.'], [14, 60], { size: 13 })}</svg>`); if (von === 'mic' || s.midisound) playNote(Math.max(24, m), { t: now() + .25, dur: 1.6, vel: .25 }); t = setTimeout(rechts, 1900); }, null, (m) => { fb.textContent = m && m > 45 ? weiter : 'Noch einmal, etwas kräftiger bitte.'; });
}
