// Die Weltkarte zum Anfassen: wo man steht, was befreit ist, und die Reise zur nächsten Welt nach einem Sieg
import { store } from './store.js';
import { STAGES } from './course.js';
import { playNote, now, warm } from './audio.js';
import { onLeave, icon } from './ui.js';
import { karte, strecke, ort, paar } from './karte.js';
import { boss, power, freed, freedIn, held } from './boss.js';
import { ueberfall } from './ueberfall.js';

/** von: eben besiegte Welt, dann laufen Toni und Melli zur nächsten. go(si): in diese Welt gehen. wehr(si): den heutigen Überfall abwehren */
export function weltkarte(root, exit, go, { von = null, wehr = null } = {}) {
  const reise = von !== null && von < 15, jetzt = Math.min(16, store.d.passed), stand = reise ? von + 1 : jetzt; const u = !reise && wehr ? ueberfall() : null, alarm = u && !u.ok ? u.si : -1; let wahl = alarm < 0 ? Math.min(15, stand) : alarm, raf = 0, tot = false;
  root.innerHTML = `<div class="comic welt"><header><strong>${reise ? 'Auf zur nächsten Welt' : 'Weltkarte'}</strong><button class="ic" aria-label="Karte schließen">${icon('close')}</button></header><div class="rolle"><svg class="heft" viewBox="10 46 340 562">${karte(stand, alarm)}<g class="paar">${paar()}</g></svg></div><div class="wfuss" aria-live="polite"></div></div>`;
  const q = (x) => root.querySelector(x), P = q('.paar'), steh = (x, y) => P.setAttribute('transform', `translate(${x} ${y})`), platz = (i) => { const [x, y] = ort(Math.min(15, i)); return [x - 17, y + 3]; };
  onLeave(() => { tot = true; cancelAnimationFrame(raf); }); q('.ic').onclick = exit;
  const zeig = () => {
    const si = wahl, not = si === alarm, frei = si < jetzt, hier = si === jetzt; root.querySelectorAll('.ort').forEach((g) => g.classList.toggle('an', +g.dataset.w === si));
    q('.wfuss').innerHTML = `<div><small>Welt ${si + 1}, ${STAGES[si].title}</small><strong>${boss(si)[5]}</strong><p>${not ? `Überfall! ${jetzt > 15 ? 'Hier tickt es wieder.' : 'Er will die Tasten zurück.'} Drei kurze Aufgaben, dann ist Ruhe.` : frei ? `${u?.ok && u.si === si ? 'Heute verteidigt.' : 'Befreit.'} Alle ${held(si)} Tasten sind wieder da.` : hier ? `${freedIn(si)} von ${held(si)} Tasten befreit. ${boss(si)[0]} hat noch ${power(si)} % Kraft.` : 'Noch gesperrt. Befreie zuerst die Welten davor.'}</p></div><button class="btn">${not ? 'Verteidigen' : frei ? 'Noch mal hin' : hier ? 'Hingehen' : 'Ansehen'}</button>`;
    q('.wfuss .btn').onclick = () => (not ? wehr(si) : go(si));
  };
  root.querySelectorAll('.ort').forEach((g) => { const f = () => { if (raf) return; wahl = +g.dataset.w; zeig(); playNote(48 + wahl * 2, { t: now(), dur: .25, vel: .35 }); }; g.onclick = f; g.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }; });
  const roll = () => { const R = q('.rolle'), b = q(`[data-w="${wahl}"]`).getBoundingClientRect(), r = R.getBoundingClientRect(); R.scrollTop += b.top + b.height / 2 - r.top - r.height / 2; };
  if (!reise) { steh(...platz(stand)); zeig(); roll(); return; }
  // Die Reise: alte Welt, Weg entlang, die neue Welt wacht auf
  const neu = q(`[data-w="${stand}"]`), weg = document.createElementNS('http://www.w3.org/2000/svg', 'path'), still = matchMedia('(prefers-reduced-motion:reduce)').matches, D = still ? 1 : 2400; weg.setAttribute('d', strecke(von)); neu.classList.add('zu');
  const L = weg.getTotalLength(), ging = q('.ging'), G = ging.getTotalLength(), da = () => { raf = 0; steh(...platz(stand)); neu.classList.remove('zu'); neu.classList.add('wach'); [60, 64, 67, 72].forEach((m, i) => playNote(m, { t: now() + .02 + i * .09, dur: i === 3 ? .9 : .2, vel: .5 })); zeig(); };
  warm([60, 62, 64, 65, 67, 69, 71, 72]); steh(...platz(von)); roll(); ging.style.strokeDasharray = `${G} ${G}`; q('.wfuss').innerHTML = `<div><small>Welt ${von + 1} ist befreit</small><strong>${boss(von)[5]}</strong><p>${freed()} von 88 Tasten sind wieder da.</p></div>`;
  let t0 = 0, schritt = -1; const lauf = (t) => {
    if (tot || !root.isConnected) return; t0 ||= t + (still ? 0 : 500); const k = Math.max(0, Math.min(1, (t - t0) / D)), e = k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k), p = weg.getPointAtLength(L * e), s = Math.floor(e * 8);
    ging.style.strokeDashoffset = L * (1 - e); steh(p.x + 2, p.y + 5 - Math.abs(Math.sin(e * Math.PI * 8)) * 5); if (s !== schritt && k > 0 && s < 8) { schritt = s; playNote([60, 62, 64, 65, 67, 69, 71, 72][s], { t: now(), dur: .16, vel: .3 }); }
    if (k < 1) raf = requestAnimationFrame(lauf); else da();
  };
  raf = requestAnimationFrame(lauf);
}
