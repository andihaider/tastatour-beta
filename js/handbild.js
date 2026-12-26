// Bewegte Hand von oben: spielt eine Tonfolge mit Fingersatz vor. Man sieht, wann der Daumen untertaucht und wohin die Hand wandert
import { isBlack, parseVoice, nameP } from './theory.js';
import { fit } from './draw.js';
import { hue } from './look.js';
import { now, playNote, audio } from './audio.js';
import { input } from './input.js';
// Alle Maße in weißen Tastenbreiten. Ruhelage der Finger 1 bis 5, vom Mittelfinger aus, rechte Hand
const REL = [-2.05, -.95, 0, .95, 1.9], BELOW = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6], OFF = { 1: -.08, 3: .08, 6: -.1, 8: 0, 10: .1 };
export const keyX = (m) => Math.floor(m / 12) * 7 + BELOW[m % 12] + (isBlack(m) ? OFF[m % 12] : .5);
const soft = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)), EPS = 1e-6;
/** Bewegungsplan. notes: [{ t, dur, midi, finger }]. Ergebnis: { end, at(t) → { x: [5], black: [5], down: [5], c } } */
export function plan(notes, left = false) {
  const dir = left ? -1 : 1, ev = []; for (const n of [...notes].sort((a, b) => a.t - b.t)) { const e = ev.at(-1); if (e && Math.abs(e.t - n.t) < EPS) e.n.push(n); else ev.push({ t: n.t, n: [n] }); }
  // Lagen: solange alle Finger in natürlicher Reihe liegen und keiner zwei Tasten braucht, bleibt die Hand stehen
  const lagen = []; for (const e of ev) {
    let L = lagen.at(-1); const fits = L && e.n.every((n) => [...L.use].every(([f, m]) => { const x = keyX(m), y = keyX(n.midi), d = (n.finger - f) * dir; return f === n.finger ? m === n.midi : m !== n.midi && Math.sign(y - x) === Math.sign(d) && Math.abs(y - x) <= Math.abs(d) * 2 + 1.2; }));
    if (!fits) lagen.push((L = { t: e.t, use: new Map(), ev: [] })); for (const n of e.n) L.use.set(n.finger, n.midi); L.ev.push(e);
  }
  for (const L of lagen) {
    const pts = [...L.use].map(([f, m]) => [REL[f - 1] * dir, keyX(m), f]).sort((a, b) => a[0] - b[0]); L.c = pts.reduce((s, p) => s + p[1] - p[0], 0) / pts.length;
    L.x = REL.map((r, i) => { if (L.use.has(i + 1)) return keyX(L.use.get(i + 1)); const u = r * dir, a = pts.filter((p) => p[0] < u).at(-1), b = pts.find((p) => p[0] > u); return a && b ? a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]) : a ? a[1] + (u - a[0]) : b[1] - (b[0] - u); }); L.black = [1, 2, 3, 4, 5].map((f) => (L.use.has(f) && isBlack(L.use.get(f)) ? 1 : 0));
  }
  const end = Math.max(...notes.map((n) => n.t + n.dur)), moves = [[], [], [], [], []], arm = [];
  lagen.forEach((L, k) => {
    if (!k) return; const P = lagen[k - 1], last = P.ev.at(-1), gap = Math.max(.1, L.t - last.t), next = (L.ev[1]?.t ?? L.t + gap) - L.t, first = L.ev[0].n.map((n) => n.finger), held = last.n.map((n) => n.finger), over = first.some((f) => f > 1), lead = over ? [2, 3, 4, 5].filter((f) => first.includes(f) || !held.includes(f)).concat(first.includes(1) ? 1 : []) : first;
    for (let f = 1; f < 6; f++) {
      // Der Finger, der die neue Lage eröffnet, macht sich auf den Weg, sobald er frei ist. Greift die Hand über den Daumen,
      // wandern die langen Finger gemeinsam. Alle anderen folgen danach
      const own = P.ev.flatMap((e) => e.n).filter((n) => n.finger === f).at(-1), just = own && last.n.includes(own), free = own ? own.t + own.dur : last.t - gap;
      const a = lead.includes(f) ? (just ? L.t - Math.min(.35, gap * .4) : over ? L.t - gap * .8 : Math.max(P.t, Math.min(free, L.t - gap * .9))) : L.t + .04, b = lead.includes(f) ? L.t - .04 : L.t + Math.max(.12, Math.min(next, 1) * .8); moves[f - 1].push([a, b, k]);
    }
    arm.push([L.t - gap * .55, L.t + Math.min(next, 1) * .85, k]);
  });
  const mix = (list, t, get) => { let v = get(lagen[0]); for (const [a, b, k] of list) { if (t <= a) break; v += (get(lagen[k]) - v) * soft((t - a) / Math.max(.02, b - a)); } return v; };
  // In Pausen fällt die Hand locker zusammen
  const loose = (t) => { const a = Math.max(-9, ...notes.filter((n) => n.t <= t + EPS).map((n) => n.t + n.dur)), b = Math.min(99, ...notes.filter((n) => n.t > t + EPS).map((n) => n.t)); return a > -9 && b - a > .3 && t > a && b < 99 ? soft((t - a) / .16) * soft((b - t - .05) / .2) * .75 : 0; };
  return { end, lagen, at: (t) => ({ c: mix(arm, t, (L) => L.c), x: ((k, c) => REL.map((r, i) => { const x = mix(moves[i], t, (L) => L.x[i]); return x + (c + r * dir - x) * k; }))(loose(t), mix(arm, t, (L) => L.c)), black: REL.map((_, i) => mix(moves[i], t, (L) => L.black[i])),
    down: REL.map((_, i) => { const leave = (n) => Math.min(n.t + n.dur, ...moves[i].filter((m) => m[0] > n.t).map((m) => m[0])); return Math.max(0, ...notes.filter((n) => n.finger === i + 1).map((n) => Math.min(soft((t - n.t + .05) / .06), 1 - soft((t - leave(n) + .06) / .06)))); }) }) };
}
/** p: { seq: Töne mit Fingern ("c4'1 d4'2") oder make: () => seq, left, bpm } */
export function handView(el, p) {
  const notes = parseVoice(p.make ? p.make() : p.seq, { hand: p.left ? 'l' : 'r', barBeats: 4 }).notes, P = plan(notes, p.left), sec = 60 / (p.bpm || 66), xs = P.lagen.flatMap((L) => [...L.x, L.c + 1.2, L.c - 1.2]), box = document.createElement('div'); box.className = 'hv';
  const pic = el.classList.contains('pic'); let lo0 = Math.floor(Math.min(...xs) - .3), hi0 = Math.ceil(Math.max(...xs) + .3); while (hi0 - lo0 < 9) { hi0++; if (hi0 - lo0 < 9) lo0--; }
  const steps = []; for (const n of notes) { const s = steps.at(-1); if (s && Math.abs(s.t - n.t) < EPS) { s.f.push(n.finger); s.n.push(nameP(n.p)); } else steps.push({ t: n.t, f: [n.finger], n: [nameP(n.p)] }); }
  box.innerHTML = `<canvas role="img" aria-label="Hand von oben: ${steps.map((s) => `${s.n.join(' und ')} mit Finger ${s.f.join(' und ')}`).join(', ')}"></canvas>${steps.length < 17 ? `<div class="hv-f" aria-hidden="true">${steps.map((s) => `<i>${s.n.join('<br>')}<b>${s.f.join('<br>')}</b></i>`).join('')}</div>` : ''}<button class="hv-b">Mit Ton ansehen</button>`; el.append(box);
  const cv = box.querySelector('canvas'), chips = [...box.querySelectorAll('.hv-f i')], still = matchMedia('(prefers-reduced-motion: reduce)').matches; let t0 = now() + .4, once = !still, raf = 0; const len = (P.end + 1.4) * sec;
  const draw = () => {
    const w = cv.clientWidth; if (!w) return; const full = hi0 - lo0, room = pic ? el.clientHeight - 36 - [...box.children].slice(1).reduce((s, x) => s + x.offsetHeight + 10, 0) : 1e3, W = Math.max(13, Math.min(w / full, room / 7.7)), n = w / W, lo = lo0 - (n - full) / 2, hi = lo + n, high = Math.round(W * 7.7); if (Math.abs(cv.clientHeight - high) > 1) cv.style.height = high + 'px'; const { ctx, h } = fit(cv);
    const time = once ? (now() - t0) / sec : 0, t = Math.max(-.5, Math.min(P.end, time)), s = P.at(t), KH = W * 4.7, BH = W * 2.55, X = (x) => (x - lo) * W, ink = hue('#24352c'), paper = hue('#fffdf8'), skin = hue(p.left ? '#86b8de' : '#ec9f6e'), lit = hue(p.left ? '#c3dcf0' : '#efbd9c');
    ctx.clearRect(0, 0, w, h); const on = new Set(notes.filter((n) => s.down[n.finger - 1] > .5 && t >= n.t - .06 && t < n.t + n.dur).map((n) => n.midi)), rr = (x, y, a, b, r) => { ctx.beginPath(); ctx.roundRect(x, y, a, b, r); ctx.fill(); ctx.stroke(); };
    ctx.lineWidth = 1.500; ctx.strokeStyle = ink; for (let m = 12; m < 120; m++) if (!isBlack(m)) { const x = keyX(m) - .5; if (x < lo - 1 || x >= hi) continue; ctx.fillStyle = on.has(m) ? lit : paper; rr(X(x), -8, W, KH + 8, [0, 0, 6, 6]); }
    for (let m = 12; m < 120; m++) if (isBlack(m)) { const x = keyX(m); if (x < lo - .5 || x > hi + .5) continue; ctx.fillStyle = on.has(m) ? skin : ink; rr(X(x) - W * .3, -8, W * .6, BH + 8, [0, 0, 5, 5]); }
    // Hand: Daumen zuerst, der Rest liegt darüber
    const dir = p.left ? -1 : 1, base = [.8, 1.6, 1.8, 1.65, 1.2], tip = s.x.map((x, i) => [X(x), KH - W * (base[i] + (2.65 - base[i]) * s.black[i]) + (s.down[i] ? 0 : W * .12)]), kn = REL.map((r, i) => [X(s.c + dir * r * .8), KH + W * [2, .75, .6, .72, 1][i]]), wr = X(s.c + dir * .1), line = (pts, wide, c) => { ctx.strokeStyle = c; ctx.lineWidth = wide; ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q))); ctx.stroke(); };
    ctx.lineCap = ctx.lineJoin = 'round'; const thumb = [[wr - dir * W * .5, KH + W * 2.700], [(kn[0][0] * 2 + tip[0][0]) / 3 - dir * W * .1, KH + W * 1.250], tip[0]], palm = [kn[1], kn[2], kn[3], kn[4], [wr + dir * W * .75, KH + W * 3.6], [wr - dir * W * .75, KH + W * 3.6]], F = [1, 2, 3, 4], fw = W * .74;
    line(thumb, W * .84 + 3, ink); line(thumb, W * .84, skin);
    for (const [d, c] of [[3, ink], [0, skin]]) { ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineWidth = fw + d; ctx.beginPath(); palm.forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q))); ctx.closePath(); ctx.fill(); ctx.stroke(); for (const i of F) line([kn[i], tip[i]], fw + d, c); }
    // Unter der Hand schimmert der Daumen durch
    ctx.globalAlpha = .3 * soft(((tip[0][0] - tip[1][0]) * dir) / W + .75); line(thumb.slice(1), W * .5, ink); ctx.globalAlpha = 1; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 ${Math.max(10, W * .42)}px ui-rounded, system-ui, sans-serif`;
    for (const i of [4, 3, 2, 1, 0]) { ctx.fillStyle = s.down[i] > .5 ? ink : paper; ctx.beginPath(); ctx.arc(...tip[i], W * .31, 0, 7); ctx.fill(); ctx.fillStyle = s.down[i] > .5 ? paper : ink; ctx.fillText(i + 1, tip[i][0], tip[i][1] + 1); }
    const k = once && time < P.end ? steps.filter((q) => q.t <= time + .05).length - 1 : -1; chips.forEach((c, i) => c.classList.toggle('on', i === k));
  };
  const loop = () => { if (!box.isConnected) { if (raf) return; } raf = requestAnimationFrame(loop); if (once && now() - t0 > len) { if (still) once = false; else t0 = now(); } draw(); };
  raf = 0; requestAnimationFrame(loop);
  box.querySelector('button').onclick = () => { audio(); once = true; t0 = now() + .35; input.quiet((P.end + .5) * sec); notes.forEach((n) => playNote(n.midi, { t: t0 + n.t * sec, dur: n.dur * sec * .97, vel: .55 })); };
  return box;
}
