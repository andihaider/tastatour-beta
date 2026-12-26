// Vierhändig: ein Lied, zwei Leute. Eine Person spielt die Melodie, die andere die Begleitung. Gezählt wird für jede einzeln
import { compile, chordTones, voicing, write } from './theory.js';
import { Player } from './play.js';
import { icon, esc, onLeave, wake, toast } from './ui.js';
import { toni, confetti, fanfare } from './fx.js';
import { stopAll, audio } from './audio.js';
import { input } from './input.js';
import { store } from './store.js';
/** Geht dieses Lied zu zweit? Es braucht zwei Hände oder eine Melodie mit Akkorden */
export const canDuo = (s) => !!(s.r && (s.l || s.band));
export const PARTS = [['leicht', 'Leicht', 'Ein Ton nach dem anderen'], ['mittel', 'Mittel', 'Bass und Akkord im Wechsel'], ['voll', 'Fließend', 'Zerlegte Akkorde, durchgehend']];
const num = (x) => String(Math.round(x * 1000) / 1000), low = (s, lo) => { const n = chordTones(s.includes('/') ? s.split('/')[1] : s, 2)[0]; while (n.midi < lo) { n.midi += 12; n.oct++; } while (n.midi >= lo + 12) { n.midi -= 12; n.oct--; } return n; };
const made = new Map();
/** Zweiter Part zu einer einstimmigen Melodie, aus der Akkordspur gebaut. Bleibt immer unter dem eingestrichenen C */
export function second(song, part = 'leicht') {
  if (song.l) return song; const key = song.id + part; if (made.get(key)?.r === song.r) return made.get(key);
  const c = compile(song), bars = c.voices[0].bars, at = (t) => c.band.filter((x) => x.t <= t + 1e-6).at(-1)?.n;
  const l = bars.map((b, i) => {
    const inside = c.band.filter((x) => x.t > b.start + .01 && x.t < b.start + b.len - .01), first = at(b.start), seg = [...(first ? [{ t: b.start, n: first }] : []), ...inside];
    if (!seg.length) return `r:${num(b.len)}`; const out = seg[0].t > b.start + .01 ? [`r:${num(seg[0].t - b.start)}`] : [];
    seg.forEach((x, k) => {
      const D = (seg[k + 1]?.t ?? b.start + b.len) - x.t, v = voicing(x.n, 48).map(write), last = i === bars.length - 1 && k === seg.length - 1;
      if (part === 'leicht') return out.push(`${write(low(x.n, 43))}:${num(D)}`);
      const R = low(x.n, 36), root = write(R); if (last) return out.push(`${root}+${v.join('+')}:${num(D)}`);
      if (part === 'mittel') { const n = chordTones(x.n, 2), f = n.find((q, j) => j && [6, 7, 8].includes(((q.midi - n[0].midi) % 12 + 12) % 12)), F = f && !x.n.includes('/') ? write(low5(f, R)) : root; let t = 0; for (let j = 0; t < D - 1e-6; j++) { const d = Math.min(1, D - t), bass = !j || (j === 2 && D === 4); out.push(`${bass ? (j ? F : root) : v.join('+')}:${num(d)}`); t += d; } return; }
      const way = [root, v[0], v[1], v.at(-1), v[1], v.at(-1), v[1], v[0]]; let t = 0; for (let j = 0; t < D - 1e-6; j++) { const d = Math.min(.5, D - t); out.push(`${way[j % 8]}:${num(d)}`); t += d; }
    });
    return out.join(' ');
  }).join(' | ');
  const s = { ...song, l, level: undefined, posL: undefined }; made.set(key, s); return s;
}
/** Quinte zum Basston, höchstens eine Oktave darüber und nie unter dem tiefen C */
function low5(f, R) { const n = { ...f }; while (n.midi < R.midi) { n.midi += 12; n.oct++; } while (n.midi > R.midi + 12) { n.midi -= 12; n.oct--; } return n; }
/** Ein Satz zum Ergebnis: ehrlich, aber für zwei Leute, die miteinander spielen */
export function verdict(d, a, b) {
  const x = d.r.acc, y = d.l.acc, both = d.both.n ? d.both.ok / d.both.n : 1;
  if (x >= .95 && y >= .95) return 'Das war ein richtiges Duett.'; if (Math.abs(x - y) > .2) { const [w, s] = x < y ? [a, 'die Melodie'] : [b, 'die Begleitung']; return `${w} übt ${s} am besten einmal allein. Dann passt es zusammen.`; }
  if (both < .6) return 'Zählt laut miteinander ein und atmet gemeinsam, bevor es losgeht.'; if (x >= .8 && y >= .8) return 'Ihr hört aufeinander, das merkt man.'; return 'Noch einmal zusammen, dann sitzt es.';
}
export function duoPage(root, exit, song, gain) {
  const n = (store.d.duell ||= { a: store.d.name || 'Spieler 1', b: 'Spieler 2' }), o = { mode: 'wait', speed: .7, part: store.d.duoPart || 'leicht' }; let swap = !!n.swap, player = null;
  const end = () => { player?.stop?.(); player = null; stopAll(); wake(false); }, who = () => (swap ? [n.b, n.a] : [n.a, n.b]), bind = () => { root.querySelector('[data-x]').onclick = () => { end(); exit(); }; }; onLeave(end);
  const top = `<header class="top"><button class="ic" data-x aria-label="Beenden">${icon('close')}</button><strong class="ti">${esc(song.title)}</strong></header>`, seg = (k, l) => `<div class="seg" role="group">${l.map(([v, t]) => `<button data-k="${k}" data-v="${v}" aria-pressed="${String(o[k]) === String(v)}">${t}</button>`).join('')}</div>`;
  const read = () => { const v = (id, d) => root.querySelector(id)?.value.trim() || d, [x, y] = [v('#nl', swap ? n.a : n.b), v('#nr', swap ? n.b : n.a)]; if (swap) [n.a, n.b] = [x, y]; else [n.a, n.b] = [y, x]; };
  const setup = () => {
    const [mel, acc] = who();
    root.innerHTML = `${top}<div class="step vi"><div class="txt"><h2>Ein Lied, zwei Leute</h2><p>Setzt euch nebeneinander ans Klavier. Wer links sitzt, begleitet. Wer rechts sitzt, spielt die Melodie.</p></div>
      <div class="vi-n"><label class="l"><small>Links, Begleitung</small><input maxlength="16" id="nl" value="${esc(acc)}" autocomplete="off" aria-label="Wer begleitet?"></label><button class="ic" data-s aria-label="Plätze tauschen">${icon('swap')}</button><label class="r"><small>Rechts, Melodie</small><input maxlength="16" id="nr" value="${esc(mel)}" autocomplete="off" aria-label="Wer spielt die Melodie?"></label></div>
      <div class="opts-s">${song.l ? '' : `<label>Begleitung</label>${seg('part', PARTS)}<p class="cap">${PARTS.find((x) => x[0] === o.part)[2]}</p>`}<label>Tempo</label>${seg('mode', [['wait', 'In Ruhe'], ['tempo', 'Im Takt']])}${o.mode === 'tempo' ? seg('speed', [[.7, '70 %'], [.85, '85 %'], [1, '100 %']]) : ''}</div>
      <div class="foot"><button class="btn ghost sq" data-h aria-label="Anhören">${icon('ear')}</button><button class="btn" data-g>Zusammen spielen</button></div></div>`; bind();
    root.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { read(); o[b.dataset.k] = b.dataset.k === 'speed' ? +b.dataset.v : b.dataset.v; store.d.duoPart = o.part; store.save(); setup(); }));
    root.querySelector('[data-s]').onclick = () => { read(); swap = n.swap = !swap; store.save(); setup(); };
    root.querySelector('[data-h]').onclick = () => { read(); play('listen'); }; root.querySelector('[data-g]').onclick = () => { read(); store.save(); play(o.mode); };
  };
  const play = (mode, hands = 'b') => {
    audio(); root.innerHTML = '<div class="step"></div>'; const box = root.firstChild, s = second(song, o.part);
    player = new Player(box, { song: s, hands, mode, speed: mode === 'tempo' ? o.speed : mode === 'listen' ? .9 : 1, view: 'help', duo: hands === 'b', onExit: () => { end(); setup(); }, onEnd: (r) => { player = null; if (mode === 'listen') { stopAll(); wake(false); return setup(); } if (hands !== 'b') { wake(false); setup(); return toast(r.acc >= .85 ? 'Sitzt. Jetzt wieder zusammen.' : 'Schon besser. Probiert es noch einmal zusammen.'); } done(r); } });
  };
  const done = (r) => {
    wake(false); const d = r.duo, [mel, acc] = who(), pct = (x) => Math.round(x * 100), all = (d.r.acc + d.l.acc) / 2, weak = Math.abs(d.r.acc - d.l.acc) > .2 ? (d.r.acc < d.l.acc ? 'r' : 'l') : '', old = (store.d.duo ||= {})[song.id] || 0, next = r.mode === 'wait' ? ['Jetzt im Takt', { mode: 'tempo', speed: .7 }] : o.speed < 1 ? ['Etwas schneller', { speed: o.speed < .8 ? .85 : 1 }] : null;
    if (pct(all) > old) store.d.duo[song.id] = pct(all); store.save(); gain?.(all); if (all >= .8) { fanfare(all >= .95 ? 3 : 2); if (all >= .9) confetti(root, 60); }
    const card = (c, name, role, x) => `<div class="${c}"><small>${role}</small><strong>${esc(name)}</strong><b>${pct(x.acc)} %</b><span>${x.ok} von ${x.n}</span></div>`;
    root.innerHTML = `${top}<div class="step result vi"><div class="txt big mid">${toni(all >= .8 ? 'jubel' : 'froh', 'hop')}<h2>${all >= .95 ? 'Wunderbar zusammen' : all >= .8 ? 'Stark gespielt, ihr zwei' : all >= .5 ? 'Das wird' : 'Erster Versuch geschafft'}</h2><p>${esc(verdict(d, mel, acc))}</p><div class="vi-r">${card('l', acc, 'Begleitung', d.l)}${card('r', mel, 'Melodie', d.r)}</div>${d.both.n > 1 ? `<p class="cap">${d.both.ok} von ${d.both.n} gemeinsamen Tönen getroffen${old && pct(all) > old ? '. Euer neuer Rekord' : ''}</p>` : ''}${input.micOn() ? '<p class="cap">Mit Mikrofon ist die Aufteilung ungefähr. Genau geht es mit Kabel.</p>' : ''}</div>
      <div class="foot col">${next && all >= .8 ? `<button class="btn" data-u>${next[0]}</button>` : ''}<div class="row"><button class="btn ghost" data-t>Tauschen</button><button class="btn ${next && all >= .8 ? 'ghost' : ''}" data-a>Noch mal</button></div>${weak ? `<button class="link" data-w>${weak === 'r' ? 'Melodie' : 'Begleitung'} allein üben</button>` : ''}<button class="link" data-e>Fertig</button></div></div>`; bind();
    const q = (k, f) => { const b = root.querySelector(`[data-${k}]`); if (b) b.onclick = f; }; q('u', () => { Object.assign(o, next[1]); play(o.mode); }); q('t', () => { swap = n.swap = !swap; store.save(); setup(); }); q('a', () => play(o.mode)); q('w', () => play('wait', weak)); q('e', () => { end(); exit(); });
  };
  setup();
}
