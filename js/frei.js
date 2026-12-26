// Einfach spielen: zeigt Töne, Intervalle und Akkorde, merkt sich die Folge und macht daraus ein Akkordblatt
import { compile, chordTones, voicing, symText, write, keyName } from './theory.js';
import { fit, layout, headWidth, drawScore, redraw } from './draw.js';
import { describe } from './akkord.js';
import { keyOfChords } from './blatt.js';
import { input } from './input.js';
import { Keys } from './keys.js';
import { playNote, now, stopAll } from './audio.js';
import { icon, esc, onLeave } from './ui.js';

/** Bis zu zehn Töne auf dem Klaviersystem */
function grand(cv, tones) {
  redraw(cv, () => {
    if (!cv.clientWidth) return; const F = fit(cv), z = Math.max(1, Math.min(1.7, F.h / 230)), { ctx } = F, w = F.w / z, h = F.h / z, one = (l) => (l.length ? l.map(write).join('+') + ':4' : 'r:4'), hi = tones.filter((p) => p.midi >= 60), lo = tones.filter((p) => p.midi < 60);
    const c = compile({ r: one(hi), l: one(lo), id: 'frei' }), { sp } = layout(h, 'b', false);
    ctx.save(); ctx.scale(z, z); drawScore(ctx, w, h, { ...c, rests: [] }, { hands: 'b', names: false, pos: 0, px: 60, x0: headWidth(sp) + (w - headWidth(sp)) * .4, plain: true, free: true, still: true }); ctx.restore();
  });
}
/** save(bars): Akkordfolge als eigenes Blatt anlegen */
export function freePlay(root, exit, save) {
  root.innerHTML = `<header class="top"><button class="ic" data-x aria-label="Beenden">${icon('close')}</button><button class="hold" data-h aria-pressed="false">Töne festhalten</button></header>
    <div class="step frei"><div class="card"><canvas></canvas></div><strong class="heard"></strong><p class="fb" aria-live="polite">${input.micOn() ? 'Spiel einen Ton. Für Akkorde tippst du oben auf „Töne festhalten“ und spielst die Töne nacheinander.' : 'Spiel einen Ton, zwei Töne oder einen ganzen Akkord.'}</p>
    <div class="folge" hidden><div class="fl" role="group" aria-label="Deine Akkorde, antippen zum Anhören"></div><p class="cap"></p><div class="row"><button class="btn ghost" data-p>Folge anhören</button><button class="btn ghost" data-s>Als Stück speichern</button></div></div><div class="keysbox"></div></div>`;
  const q = (s) => root.querySelector(s), k = new Keys(q('.keysbox'), 48, 76, { grow: true }), cv = q('canvas'), big = q('.heard'), fb = q('.fb'); let hold = false, held = new Set(), list = [], t = 0, micN = 0, micL = null;
  const say = (d) => { big.textContent = d ? d.big : ''; big.classList.toggle('long', !!d && d.big.length > 5); fb.textContent = d ? d.line : hold ? (input.micOn() ? 'Spiel die Töne nacheinander.' : 'Tipp die Töne nacheinander an.') : ''; grand(cv, d ? d.tones : []); };
  const line = () => {
    const box = q('.folge'); box.hidden = list.length < 2; if (box.hidden) return; const fl = q('.fl'); fl.innerHTML = list.map((s, i) => `<button data-i="${i}">${esc(symText(s))}</button>`).join(''); fl.scrollLeft = 1e5;
    const own = new Set(list), key = keyOfChords(list.map((x) => [x])); q('.cap').textContent = own.size > 2 ? `Klingt nach ${keyName(key.key, key.minor)}.` : '';
    fl.querySelectorAll('button').forEach((b) => (b.onclick = () => ring(list[+b.dataset.i])));
  };
  const ring = (s, at = now(), dur = 1.2) => (input.quiet(at - now() + dur + .5), [chordTones(s, 2)[0].midi, ...voicing(s, 55).map((x) => x.midi)].forEach((m, i) => playNote(m, { t: at, dur, vel: i ? .4 : .5 })));
  const show = () => {
    k.clear(); held.forEach((m) => k.mark(m, m < 60 ? 'l' : 'r')); const d = describe([...held]); say(d); clearTimeout(t);
    if (d?.sym) t = setTimeout(() => { if (root.isConnected && list.at(-1) !== d.sym) { list = [...list, d.sym].slice(-16); line(); } }, hold ? 1100 : 220);
  };
  let fresh = true, loose = false; const press = (m) => { if (hold) held.has(m) ? held.delete(m) : held.add(m); else { if (fresh) held.clear(); else if (loose) held = new Set(down); held.add(m); } fresh = loose = false; show(); };
  const down = new Set(), off = input.onHeard(({ midi: m, src, down: on }) => {
    if (!root.isConnected) return off();
    if (src === 'mic') { if (m == null) { micN = 0; micL = null; return; } if (m === micL || ++micN < 3) return; micN = 0; micL = m; if (hold && held.has(m)) return; held = hold ? held : new Set(); fresh = false; held.add(m); return show(); }
    if (on) { down.add(m); return press(m); } down.delete(m); if (hold || input.pedal) return; if (!down.size) fresh = true; else loose = true; // Anzeige bleibt stehen, bis neu gegriffen wird. Losgelassenes gehört nicht zum nächsten Griff
  });
  const foot = input.onPedal((on) => { if (!root.isConnected) return foot(); if (on || hold) return; if (!down.size) fresh = true; else if (held.size > down.size) { held = new Set(down); loose = false; show(); } });
  onLeave(() => { off(); foot(); clearTimeout(t); });
  q('[data-h]').onclick = (e) => { hold = !hold; e.currentTarget.setAttribute('aria-pressed', hold); held.clear(); fresh = true; show(); };
  q('[data-x]').onclick = () => { off(); foot(); stopAll(); exit(); };
  q('[data-p]').onclick = () => { stopAll(); const t0 = now() + .1; list.forEach((s, i) => ring(s, t0 + i * 1.1, 1.05)); };
  q('[data-s]').onclick = () => { off(); foot(); stopAll(); save(list.map((s) => [s])); };
  requestAnimationFrame(() => grand(cv, []));
}
