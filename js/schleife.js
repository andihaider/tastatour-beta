// Schleife: eine Stelle läuft im Kreis, das Tempo richtet sich nach dem Spiel
import { Player } from './play.js';
import { icon, esc } from './ui.js';
import { stopAll } from './audio.js';
import { bump } from './store.js';
import { toni, tiles, countUp, confetti, fanfare } from './fx.js';

/** Nächstes Tempo: zwei saubere Runden hintereinander → 5 % schneller, zwei schwache → 5 % langsamer */
export function pace(s, acc) {
  const n = { ...s, rounds: s.rounds + 1, move: 0 }, to = (d) => Math.round((s.speed + d) * 100) / 100; n.good = acc >= .9 ? s.good + 1 : 0; n.weak = acc < .7 ? s.weak + 1 : 0; if (acc >= .9) n.top = Math.max(s.top, s.speed);
  if (n.good >= 2 && s.speed < 1.1) Object.assign(n, { speed: to(.05), good: 0, move: 1 }); else if (n.weak >= 2 && s.speed > .4) Object.assign(n, { speed: to(-.05), weak: 0, move: -1 });
  return n;
}
/** h: { activity, reward, sum, closing, idle }, o: { song, from, to, hands, view, speed } */
export function loop(h, o, back) {
  h.activity((root) => {
    root.innerHTML = `<header class="top"><button class="ic" aria-label="Beenden">${icon('close')}</button><div class="pbar"><i></i></div></header><div class="step"></div>`;
    const box = root.querySelector('.step'), out = () => { stopAll(); h.idle(); back(); }; root.querySelector('.ic').onclick = out;
    const zero = { rounds: 0, good: 0, weak: 0, top: 0, move: 0 }, where = o.from === o.to ? `Takt ${o.from + 1}` : `Takt ${o.from + 1} bis ${o.to + 1}`;
    let s = { ...zero, speed: o.speed || .6 }, sum = 0, idle = 0, last = null, from = s.speed;
    const round = () => {
      if (!root.isConnected) return; box.className = 'step loop';
      new Player(box, { song: o.song, from: o.from, to: o.to, hands: o.hands, view: o.view || 'help', mode: 'tempo', speed: s.speed, onExit: end, onEnd: (r) => {
        // Zwei Runden ohne einen Ton: Da spielt gerade niemand mehr
        if (r.hits < Math.max(1, r.total * .1)) idle++; else { idle = 0; sum += r.acc; s = pace(s, r.acc); last = Math.round(r.acc * 100); if (r.acc >= .999) bump('clean'); }
        idle > 1 ? end() : round();
      } });
      const p = document.createElement('div'); p.className = 'lap' + (s.move > 0 ? ' up' : ''); p.setAttribute('role', 'status'); p.innerHTML = `<b>${Math.round(s.speed * 100)}&nbsp;%</b><span>${last === null ? where : s.move > 0 ? 'Schneller' : s.move < 0 ? 'Etwas ruhiger' : `${last} % getroffen`}</span><i class="${s.good ? 'ok' : ''}"></i><i></i>`; box.querySelector('.stage')?.append(p);
    };
    const end = () => {
      stopAll(); if (!s.rounds) return out(); const gain = h.reward(Math.min(24, 4 * s.rounds) * (sum / s.rounds), `loop${o.song.id}${o.from}`), up = Math.round((s.top - from) * 100);
      box.className = 'step result'; box.innerHTML = `<div class="txt big mid">${toni(s.top ? 'jubel' : 'froh', 'hop')}<small>${esc(o.song.title)}, ${where}</small><h2>${up > 0 ? `${up} % schneller als am Anfang` : s.top ? 'Das Tempo sitzt' : 'Gut drangeblieben'}</h2><p>${s.top ? `Sauber geschafft bei ${Math.round(s.top * 100)} %.` : 'Übe die Stelle einmal mit jeder Hand allein. Danach läuft sie leichter.'}</p>${tiles([['Runden', s.rounds, '', 'g'], ['Punkte', h.sum(), '', 'y'], ['Treffer', Math.round((sum / s.rounds) * 100), ' %', 'r']])}${gain}</div><div class="foot"><button class="btn ghost" data-a>Noch mal</button><button class="btn" data-e>Fertig</button></div>`;
      countUp(box); if (s.top) fanfare(2); if (up > 9) confetti(root, 70);
      box.querySelector('[data-a]').onclick = () => { stopAll(); from = Math.max(.4, Math.round(((s.top || s.speed) - .1) * 100) / 100); s = { ...zero, speed: from }; sum = idle = 0; last = null; round(); }; box.querySelector('[data-e]').onclick = () => h.closing(box, out);
    };
    round();
  });
}
