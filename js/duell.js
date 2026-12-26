// Tonkoffer für zwei: Einer spielt einen Ton, der andere wiederholt die Reihe und hängt einen dran. Wer sich vertut, gibt einen Punkt ab
import { input } from './input.js';
import { Keys } from './keys.js';
import { now, playNote, stopAll, audio } from './audio.js';
import { icon, esc, onLeave, wake } from './ui.js';
import { toni, confetti, fanfare } from './fx.js';
import { store } from './store.js';
/** Spielregeln ohne Oberfläche. play(ton) → 'weiter' | 'dran' (Reihe geschafft, jetzt einen dazu) | 'wechsel' | 'falsch' */
export function game(goal = 3) {
  const g = { row: [], at: 0, who: 0, points: [0, 0], over: false, right: null,
    play(m) {
      if (g.over) return null;
      if (g.at < g.row.length) { if (g.row[g.at] === m) { g.at++; return g.at === g.row.length ? 'dran' : 'weiter'; } g.right = g.row[g.at]; g.points[1 - g.who]++; g.over = g.points[1 - g.who] >= goal; return 'falsch'; }
      g.row.push(m); g.at = 0; g.who = 1 - g.who; return 'wechsel';
    },
    /** Neue Runde: Wer verloren hat, fängt an */
    again() { g.last = g.row; g.row = []; g.at = 0; } };
  return g;
}
export function duellPage(root, exit) {
  const n = (store.d.duell ||= { a: store.d.name || 'Spieler 1', b: 'Spieler 2' }); let g, off, wait = false, timers = [], micN = 0, micL = null; const later = (f, ms) => timers.push(setTimeout(() => root.isConnected && f(), ms)), end = () => { off?.(); timers.forEach(clearTimeout); stopAll(); wake(false); };
  onLeave(end); const top = `<header class="top"><button class="ic" data-x aria-label="Beenden">${icon('close')}</button><strong class="ti">Tonkoffer</strong></header>`, bind = () => { root.querySelector('[data-x]').onclick = () => { end(); exit(); }; };
  const start = () => {
    root.innerHTML = `${top}<div class="step du0"><div class="txt big">${toni('froh', 'hop')}<h2>Ich packe meinen Tonkoffer</h2><p>Eine Person spielt einen Ton. Die andere wiederholt ihn und hängt einen dran. So wird die Reihe immer länger. Wer sich vertut, gibt einen Punkt ab. Drei Punkte gewinnen.</p></div><div class="du-n"><label class="f">Wer fängt an?<input maxlength="16" id="na" value="${esc(n.a)}" autocomplete="off"></label><label class="f">Wer spielt mit?<input maxlength="16" id="nb" value="${esc(n.b)}" autocomplete="off"></label></div><div class="foot"><button class="btn">Los geht’s</button></div></div>`; bind();
    root.querySelector('.btn').onclick = () => { n.a = root.querySelector('#na').value.trim() || 'Spieler 1'; n.b = root.querySelector('#nb').value.trim() || 'Spieler 2'; store.save(); audio(); wake(true); g = game(); play(); };
  };
  const play = () => {
    root.innerHTML = `${top}<div class="step du"><div class="du-p">${[n.a, n.b].map((x, i) => `<div data-p="${i}"><strong>${esc(x)}</strong><span>${'<i></i>'.repeat(3)}</span></div>`).join('')}</div><div class="du-m"><span class="who"></span><h2 aria-live="polite"></h2><div class="du-r"></div></div><div class="keysbox"></div></div>`; bind();
    const q = (s) => root.querySelector(s), k = new Keys(q('.keysbox'), 60, 76, { grow: true });
    const show = (text, mood = 'froh') => { q('h2').textContent = text; q('.who').innerHTML = toni(mood); root.querySelectorAll('[data-p]').forEach((e, i) => { e.classList.toggle('on', i === g.who && !g.over); e.querySelectorAll('i').forEach((d, j) => d.classList.toggle('full', j < g.points[i])); }); q('.du-r').innerHTML = g.row.map((_, i) => `<i class="${i < g.at ? 'ok' : ''}"></i>`).join('') + (g.row.length === g.at || !g.row.length ? '<i class="new"></i>' : ''); };
    const name = () => [n.a, n.b][g.who], turn = () => show(!g.row.length ? `${name()}, spiel einen Ton` : g.at === g.row.length ? 'Und jetzt ein neuer Ton dazu' : `${name()}, spiel ${g.row.length === 1 ? 'den Ton' : `die ${g.row.length} Töne`} nach`, g.at === g.row.length && g.row.length ? 'jubel' : 'froh');
    const hear = (m) => {
      if (wait) return; const r = g.play(m); if (!r) return; k.flash(m, r === 'falsch' ? 'bad' : 'ok', 300);
      if (r !== 'falsch') { wait = r === 'wechsel'; turn(); if (wait) later(() => (wait = false), 450); return; }
      // Die richtige Reihe zum Nachhören, dann neue Runde oder Schluss
      wait = true; const row = [...g.row], win = [n.a, n.b][1 - g.who]; show(`Fast! Der Punkt geht an ${win}. Hör zu, so war es:`, 'oh'); const gap = Math.min(.45, 4 / row.length), t = now() + .9; row.forEach((x, i) => { playNote(x, { t: t + i * gap, dur: gap * .9, vel: .55 }); later(() => k.flash(x, 'mark', gap * 900), 900 + i * gap * 1000); });
      later(() => { if (g.over) return done(win, row.length); g.again(); wait = false; turn(); }, 1700 + row.length * gap * 1000);
    };
    off?.(); off = input.onHeard(({ midi: m, src, down }) => { if (!root.isConnected) return off(); if (src === 'mic') { if (m == null) { micN = 0; micL = null; return; } if (m === micL && !down) return; if (m !== micL && ++micN < 3) return; micN = 0; micL = m; return hear(m); } if (down && m != null) hear(m); }); turn();
  };
  const done = (win, len) => {
    off?.(); wake(false); n.best = Math.max(n.best || 0, len); store.save(); fanfare(3); root.innerHTML = `${top}<div class="step result"><div class="txt big mid">${toni('jubel', 'hop')}<h2>${esc(win)} gewinnt</h2><p>${esc(n.a)} ${g.points[0]}, ${esc(n.b)} ${g.points[1]}. Eure längste Reihe hatte ${n.best} ${n.best === 1 ? 'Ton' : 'Töne'}.</p></div><div class="foot"><button class="btn ghost" data-e>Fertig</button><button class="btn" data-a>Noch mal</button></div></div>`; bind(); confetti(root, 60);
    root.querySelector('[data-e]').onclick = () => { end(); exit(); }; root.querySelector('[data-a]').onclick = () => { [n.a, n.b] = [n.b, n.a]; wait = false; wake(true); g = game(); play(); };
  };
  start();
}
