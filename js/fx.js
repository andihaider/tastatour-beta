// Spielgefühl: Toni, Serien, Konfetti, Abschluss-Bildschirme
import { hue } from './look.js';
import { fig } from './comic.js';
import { icon } from './ui.js';
import { now, playNote, ding } from './audio.js';

/** Die Hauptfigur sucht man sich aus: Toni mit Fliege oder Melli mit Schleife und Zopf */
export const HEROES = [['toni', 'Toni', 'Bleibt cool, auch wenn es schwer wird'], ['melli', 'Melli', 'Hat immer eine Melodie im Kopf']];
let hero = 'toni'; export const cast = (h) => (hero = HEROES.some((x) => x[0] === h) ? h : 'toni'), heroName = () => HEROES.find((x) => x[0] === hero)[1];
/** Miene der App → [Miene, Arme] im Comic */
const POSE = { froh: ['froh', 'steh'], jubel: ['lach', 'hoch'], denkt: ['frage', 'steh'], oh: ['schreck', 'angst'], hoert: ['sanft', 'steh'], mutig: ['mut', 'faust'] };
export const toni = (mood = 'froh', cls = '', who = hero) => { const [m, arm] = POSE[mood] || POSE.froh; return `<svg class="toni ${mood} ${cls}" data-wer="${who}" viewBox="-62 -164 134 172" aria-hidden="true">${fig(who, 0, 0, { mood: m, arm })}</svg>`; };

/** Antwort melden. ok: true, false oder null (nur Fortschritt); part: Anteil des Schritts, der danach geschafft ist */
export const answer = (el, ok, part = null, still = false) => el.dispatchEvent(new CustomEvent('answer', { bubbles: true, detail: { ok, part, still } }));
const PRAISE = ['Genau', 'Stimmt', 'Sitzt', 'Stark', 'Sauber', 'Richtig'];
export const praiseWord = () => PRAISE[Math.floor(Math.random() * PRAISE.length)];

/** Serie, Balken und Töne für einen Vollbild-Ablauf. Liefert { set(anteil), best, hits, tries } */
export function track(root) {
  const s = { n: 0, best: 0, hits: 0, tries: 0, a: 0, b: 1, set(x) { const i = root.querySelector('.top .pbar i'); if (i) i.style.width = `${Math.min(1, Math.max(0, x)) * 100}%`; }, step(a, b) { s.a = a; s.b = b; s.set(a); } };
  root.addEventListener('answer', ({ detail: { ok, part, still } }) => {
    if (part !== null) s.set(s.a + (s.b - s.a) * part);
    if (ok === null) return; s.tries++;
    if (ok) { s.n++; s.hits++; s.best = Math.max(s.best, s.n); if (!still) ding(true, s.n); if ([5, 10, 20, 30, 50, 75, 100].includes(s.n)) cheer(root, s.n); }
    else { s.n = 0; if (!still) ding(false); navigator.vibrate?.(40); }
    root.querySelectorAll('.combo').forEach((c) => { c.textContent = s.n > 2 ? `${s.n} in Folge` : ''; c.classList.toggle('hot', s.n >= 10); c.classList.remove('bump'); void c.offsetWidth; if (s.n > 2) c.classList.add('bump'); });
    root.classList.toggle('streaky', s.n >= 5);
  });
  return s;
}
function cheer(root, n) {
  // Beim Spielen nach Noten bleibt der Blick frei. Die Zahl oben hüpft trotzdem
  if (root.querySelector('.play:not(.result)')) return navigator.vibrate?.([20, 40, 20]);
  root.querySelector('.cheer')?.remove(); const c = document.createElement('div'); c.className = 'cheer'; c.innerHTML = `${toni('jubel')}<strong>${n} in Folge</strong>`; root.append(c); setTimeout(() => c.remove(), 1500); navigator.vibrate?.([20, 40, 20]);
}

/** Konfetti aus Tasten und Notenköpfen */
export function confetti(el, n = 70) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const cv = document.createElement('canvas'); cv.className = 'confetti'; el.append(cv); const d = Math.min(2, devicePixelRatio || 1), w = (cv.width = el.clientWidth * d), h = (cv.height = el.clientHeight * d), x = cv.getContext('2d'), C = [hue('#ec9f6e'), hue('#86b8de'), hue('#a9c9a4'), hue('#5e8c5a'), hue('#24352c')];
  const P = Array.from({ length: n }, (_, i) => ({ x: w * (.5 + (Math.random() - .5) * .5), y: h * .42, vx: (Math.random() - .5) * w * 1.5, vy: -h * (.45 + Math.random() * .75), r: Math.random() * 6, vr: (Math.random() - .5) * 12, c: C[i % C.length], note: i % 3 === 0, s: (.7 + Math.random() * .6) * d })); const t0 = performance.now(); let last = t0;
  const loop = (t) => { const dt = Math.min(.04, (t - last) / 1000); last = t; if (!cv.isConnected || t - t0 > 3200) return cv.remove(); x.clearRect(0, 0, w, h); x.globalAlpha = Math.min(1, (3200 - (t - t0)) / 600);
    for (const p of P) { p.vy += h * 1.5 * dt; p.vx *= 1 - dt * 1.4; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.scale(p.s, p.s); x.fillStyle = p.c; if (p.note) { x.beginPath(); x.ellipse(0, 0, 7, 5, -.3, 0, 7); x.fill(); x.fillRect(4.500, -20, 2.200, 19); } else { x.beginPath(); x.roundRect(-4, -9, 8, 18, 2); x.fill(); } x.restore(); } requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
/** Zahlen hochzählen */
export const countUp = (root) => root.querySelectorAll('[data-count]').forEach((e) => { const to = +e.dataset.count, t0 = performance.now(), suf = e.dataset.suf || ''; e.textContent = to + suf; if (to < 2 || matchMedia('(prefers-reduced-motion:reduce)').matches) return; const f = (t) => { const p = Math.min(1, (t - t0 - 250) / 700); if (!e.isConnected) return; e.textContent = Math.round(to * Math.max(0, 1 - (1 - p) ** 3)) + suf; if (p < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); });
/** Drei Kacheln für den Abschluss */
export const tiles = (l) => `<div class="tiles">${l.map(([t, v, suf, c]) => `<div class="${c}"><small>${t}</small><b data-count="${v}" data-suf="${suf}">${v}${suf}</b></div>`).join('')}</div>`;
export const fanfare = (n = 3) => [[60, 64, 67], [60, 64, 67, 72], [60, 64, 67, 72, 76, 79]][Math.max(0, n - 1)].forEach((m, i, a) => playNote(m, { t: now() + .1 + i * .11, dur: i === a.length - 1 ? 1.1 : .35, vel: .45 }));

/** Serien-Bildschirm: einmal am Tag nach der ersten geschafften Übung */
export const streakScreen = (n, week) => `<div class="txt big mid"><div class="flame">${icon('flame')}<b data-count="${n}">${n}</b></div><h2>${n === 1 ? 'Serie gestartet' : `${n} Übetage in Serie`}</h2><div class="week">${week.map((d) => `<span class="${d.on ? 'on' : ''} ${d.today ? 'today' : ''}"><i>${d.on ? icon('check') : ''}</i>${d.t}</span>`).join('')}</div><p>${n === 1 ? 'Komm morgen wieder, dann wächst sie.' : 'Ein Pausentag ist erlaubt. Nach zwei fängt sie neu an.'}</p></div><div class="foot"><button class="btn" data-e>Weiter</button></div>`;
