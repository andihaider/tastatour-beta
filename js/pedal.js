// Pedaltrainer: Finger und Fuß als zwei Spuren. Mit MIDI-Keyboard und Pedal misst die App jeden Wechsel
import { voicing, chordTones, symText } from './theory.js';
import { now, playNote, click, stopAll, chime } from './audio.js';
import { input } from './input.js';
import { fit, redraw, COL } from './draw.js';
import { Keys } from './keys.js';
import { hue } from './look.js';
import { onLeave } from './ui.js';
/** turns: Zeitpunkte der Akkordwechsel, ev: [Zeit, unten?]. Je Wechsel: 'gut', 'matsch' (Fuß blieb unten), 'loch' (Fuß zu früh hoch), 'spaet' (zu spät wieder unten) */
export function rate(turns, ev, beat = 1) {
  return turns.map((t) => {
    const wasDown = ev.filter((e) => e[0] < t - .3).at(-1)?.[1]; const up = ev.find((e) => !e[1] && e[0] >= t - .3 && e[0] < t + .4 * beat + .1); if (!up) return wasDown ? 'matsch' : 'fehlt';
    if (up[0] < t - .13) return 'loch'; if (up[0] > t + .28) return 'matsch'; const dn = ev.find((e) => e[1] && e[0] > up[0]); return !dn || dn[0] > t + 1.25 * beat ? 'spaet' : dn[0] < t ? 'matsch' : 'gut';
  });
}
/** Rückmeldung in einem Satz */
export function verdict(r) {
  const n = r.filter((x) => x === 'gut').length, c = (k) => r.filter((x) => x === k).length; if (r.every((x) => x === 'fehlt')) return { ok: null, t: 'Ich habe kein Pedal bemerkt. Steck es am Keyboard an oder übe ohne Messung weiter.' };
  if (n === r.length) return { ok: true, t: 'Jeder Wechsel war sauber. Genau so klingt es gebunden und klar.' }; const w = ['matsch', 'loch', 'spaet', 'fehlt'].sort((a, b) => c(b) - c(a))[0];
  return { ok: n >= r.length * .7, t: `${n ? `${n} von ${r.length} Wechseln ${n === 1 ? 'war' : 'waren'} sauber.` : 'Das wird noch.'} ${{ matsch: 'Der Fuß blieb zu lange unten, da verschwimmen zwei Akkorde. Heb ihn genau dann, wenn die Finger drücken.', loch: 'Der Fuß ging schon vor dem neuen Akkord hoch, da entsteht ein Loch. Warte, bis die Finger unten sind.', spaet: 'Nach dem Wechsel darf der Fuß schneller wieder runter, sonst klingt nichts weiter.', fehlt: 'Bei manchen Akkorden hat der Fuß gefehlt.' }[w]}` };
}
export function pedalStep(root, s) {
  return new Promise((done) => {
    const ch = s.prog, len = 4, bpm = s.bpm || 63, d = 60 / bpm, N = ch.length * len;
    root.classList.add('pedal'); root.innerHTML = `<div class="txt"><h2>${s.title}</h2><p>${s.text}</p></div><div class="pedb"><canvas></canvas></div><p class="fb" aria-live="polite">Hör es dir zuerst an.</p><div class="foot"><button class="btn ghost" data-d>Vormachen</button><button class="btn" data-g>Mitspielen</button></div>${input.mode === 'touch' ? '<div class="keysbox"></div>' : ''}`; if (input.mode === 'touch') new Keys(root.querySelector('.keysbox'), 48, 67, { grow: true });
    const q = (x) => root.querySelector(x), cv = q('canvas'), fb = q('.fb'); let t0 = 0, run = null, raf, ev = [], hits = [], res = null, off, foot;
    const draw = () => redraw(cv, () => {
      const { ctx, w, h } = fit(cv), L = 62, W = w - L - 14, X = (b) => L + (b / N) * W, r1 = h * .16, bh = h * .26, r2 = h * .56, pos = run ? (now() - t0) / d : -1; ctx.font = '700 15px ui-rounded, system-ui, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillStyle = COL.ink; ctx.textAlign = 'left'; ctx.fillText('Finger', 10, r1 + bh / 2); ctx.fillText('Fuß', 10, r2 + bh / 2);
      ch.forEach((c, i) => { const a = X(i * len), b = X((i + 1) * len), on = pos >= i * len && pos < (i + 1) * len, k = i && res?.[i - 1]; ctx.fillStyle = on ? COL.r : hue('#ec9f6e'); ctx.beginPath(); ctx.roundRect(a + 1, r1, b - a - 2, bh, 9); ctx.fill(); ctx.fillStyle = on ? hue('#fffdf8') : COL.ink; ctx.textAlign = 'center'; ctx.font = '800 19px ui-rounded, system-ui, sans-serif'; ctx.fillText(symText(c), (a + b) / 2, r1 + bh / 2);
        const p = X(i * len + .7), e = i === ch.length - 1 ? b : b + 2; ctx.fillStyle = pos >= i * len + .7 && pos < (i + 1) * len ? COL.l : hue('#86b8de'); ctx.beginPath(); ctx.roundRect(p, r2, e - p, bh, 9); ctx.fill(); if (k) { ctx.fillStyle = k === 'gut' ? COL.ok : COL.r; ctx.font = '800 17px ui-rounded, system-ui, sans-serif'; ctx.fillText(k === 'gut' ? '✓' : '•', a, h - 12); } });
      // Was der Fuß wirklich gemacht hat
      if (ev.length) { ctx.fillStyle = COL.ink; let a = null; for (const [t, on] of [...ev, [t0 + N * d, false]]) { if (on && a === null) a = t; else if (!on && a !== null) { const x = Math.max(L, X((a - t0) / d)); ctx.fillRect(x, r2 + bh + 5, Math.max(2, Math.min(L + W, X((t - t0) / d)) - x), 5); a = null; } } }
      if (pos >= 0 && pos <= N) { ctx.fillStyle = COL.ink; ctx.fillRect(X(pos) - 1.5, 6, 3, h - 26); }
    });
    const stop = () => { run = null; cancelAnimationFrame(raf); stopAll(); off?.(); foot?.(); }; const halt = () => { if (!run || (document.visibilityState === 'visible' && !halt.now)) return; stop(); ev = []; res = null; fb.textContent = 'Angehalten. Starte einfach noch mal.'; draw(); }, hard = () => { halt.now = true; halt(); halt.now = false; }, bye = () => { stop(); document.removeEventListener('visibilitychange', halt); removeEventListener('halt', hard); };
    document.addEventListener('visibilitychange', halt); addEventListener('halt', hard); onLeave(bye);
    const tick = () => { if (!run || !root.isConnected) return stop(); draw(); if ((now() - t0) / d > N + .3) { const r = run; stop(); r(); draw(); return; } raf = requestAnimationFrame(tick); };
    q('[data-d]').onclick = () => { stop(); ev = []; res = null; t0 = now() + .3; ch.forEach((c, i) => [chordTones(c, 2)[0].midi, ...voicing(c, 53).map((x) => x.midi)].forEach((m) => playNote(m, { t: t0 + i * len * d, dur: len * d + .04, vel: .45 }))); fb.textContent = 'Oben siehst du die Finger, darunter den Fuß. Beim Wechsel geht der Fuß kurz hoch.'; run = () => (fb.textContent = 'Jetzt du.'); tick(); };
    q('[data-g]').onclick = () => {
      stop(); ev = []; hits = []; res = null; t0 = now() + .2 + len * d; for (let k = -len; k < N; k++) click(t0 + k * d, k % len === 0); fb.textContent = 'Vier Schläge voraus, dann los.'; if (input.pedal) ev.push([t0 - 9, true]);
      foot = input.onPedal((on, t) => ev.push([t, on])); off = input.onHeard(({ src, down }) => down && src !== 'mic' && hits.push(now()));
      run = () => { const turns = ch.slice(1).map((_, i) => { const T = t0 + (i + 1) * len * d; return hits.filter((x) => Math.abs(x - T) < .4).sort((a, b) => Math.abs(a - T) - Math.abs(b - T))[0] ?? T; }), r = rate(turns, ev, d), v = input.mode === 'midi' || ev.length ? verdict(r) : { ok: null, t: 'Hat jeder Akkord sauber neu angefangen, ohne Loch und ohne Matsch? Dann passt es.' }; if (ev.length) res = r; if (v.ok) chime(); fb.textContent = v.t; const g = q('[data-g]'), e = q('[data-d]'); g.textContent = 'Weiter'; g.onclick = () => { bye(); done({ score: v.ok === null ? null : Math.max(.5, r.filter((x) => x === 'gut').length / r.length) }); }; e.textContent = 'Noch mal'; e.onclick = again; }; tick();
    }; const again = q('[data-g]').onclick; requestAnimationFrame(draw);
  });
}
