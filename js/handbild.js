// Bewegte Hand von oben: spielt eine Tonfolge mit Fingersatz vor. Man sieht, wann der Daumen untertaucht und wohin die Hand wandert
import { isBlack, parseVoice, nameP, compile } from './theory.js';
import { fit, drawScore, headWidth, xScale } from './draw.js';
import { hue, veil } from './look.js';
import { now, playNote, stopAll, audio } from './audio.js';
import { icon, esc, onLeave } from './ui.js';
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
    // Nur Untersetzen und Übergreifen gehen Finger für Finger. Bei Griffen und Sprüngen wandert die ganze Hand auf einmal
    if (!((first.length === 1 && last.n.length === 1) && (first[0] === 1) !== (held[0] === 1) && Math.abs(L.c - P.c) < 4.6)) {
      const rest = L.t - Math.max(...P.ev.flatMap((e) => e.n).map((n) => n.t + n.dur)), a = L.t - Math.max(Math.min(.35, gap * .4), Math.min(.7, rest)); moves.forEach((m) => m.push([a, L.t - .04, k])); arm.push([a, L.t - .04, k]); return;
    }
    for (let f = 1; f < 6; f++) {
      // Der Finger, der die neue Lage eröffnet, macht sich auf den Weg, sobald er frei ist. Greift die Hand über den Daumen,
      // wandern die langen Finger gemeinsam. Alle anderen folgen danach
      const own = P.ev.flatMap((e) => e.n).filter((n) => n.finger === f).at(-1), just = own && last.n.includes(own), free = own ? own.t + own.dur : last.t - gap;
      const a = lead.includes(f) ? (just ? L.t - Math.min(.35, gap * .4) : over ? L.t - gap * .8 : Math.max(P.t, Math.min(free, L.t - gap * .9))) : L.t + .04, b = lead.includes(f) ? L.t - .04 : L.t + Math.max(.12, Math.min(next, 1) * .8); moves[f - 1].push([a, b, k]);
    }
    arm.push([L.t - gap * .55, L.t + Math.min(next, 1) * .85, k]);
  });
  // Fertige Bewegungen überspringen, dann bleibt es auch bei sehr langen Stücken flüssig
  const mix = (list, t, get) => { let i = 0; while (i < list.length && list[i][1] <= t && list[i][0] < t) i++; let v = get(lagen[i ? list[i - 1][2] : 0]); for (; i < list.length; i++) { const [a, b, k] = list[i]; if (t <= a) break; v += (get(lagen[k]) - v) * soft((t - a) / Math.max(.02, b - a)); } return v; };
  // In Pausen fällt die Hand locker zusammen
  const gaps = []; let far = null; for (const e of ev) { if (far !== null && e.t - far > .3) gaps.push([far, e.t]); far = Math.max(far ?? -9, ...e.n.map((n) => n.t + n.dur)); }
  const loose = (t) => { for (const [a, b] of gaps) if (t > a && t < b) return soft((t - a) / .16) * soft((b - t - .05) / .2) * .75; return 0; };
  const press = REL.map((_, i) => notes.filter((n) => n.finger === i + 1).map((n) => { let e = n.t + n.dur; for (const m of moves[i]) if (m[0] > n.t && m[0] < e) e = m[0]; return [n.t, e]; }));
  const down = (l, t) => { let v = 0; for (const [a, e] of l) if (t > a - .05 && t < e) v = Math.max(v, Math.min(soft((t - a + .05) / .06), 1 - soft((t - e + .06) / .06))); return v; };
  return { end, lagen, at: (t) => { const c = mix(arm, t, (L) => L.c), k = loose(t); return { c, x: REL.map((r, i) => { const x = mix(moves[i], t, (L) => L.x[i]); return x + (c + r * dir - x) * k; }), black: REL.map((_, i) => mix(moves[i], t, (L) => L.black[i])), down: press.map((l) => down(l, t)) }; } };
}
/** Tasten und Hände zeichnen. parts: [{ P, notes, left }], t in Schlägen, W: Breite einer weißen Taste, lo: erste sichtbare */
function paint(ctx, w, h, W, lo, parts, t) {
  const hi = lo + w / W, KH = W * 4.7, BH = W * 2.55, X = (x) => (x - lo) * W, ink = hue('#24352c'), paper = hue('#fffdf8'), S = parts.map((p) => p.P.at(t)), on = new Map();
  parts.forEach((p, k) => p.notes.forEach((n) => { if (t >= n.t - .06 && t < n.t + n.dur && S[k].down[n.finger - 1] > .5) on.set(n.midi, p.left); })); const rr = (x, y, a, b, r) => { ctx.beginPath(); ctx.roundRect(x, y, a, b, r); ctx.fill(); ctx.stroke(); };
  ctx.clearRect(0, 0, w, h); ctx.lineWidth = 1.500; ctx.strokeStyle = ink; ctx.lineCap = ctx.lineJoin = 'round';
  for (let m = 12; m < 120; m++) if (!isBlack(m)) { const x = keyX(m) - .5; if (x < lo - 1 || x >= hi) continue; ctx.fillStyle = on.has(m) ? hue(on.get(m) ? '#c3dcf0' : '#efbd9c') : paper; rr(X(x), -8, W, KH + 8, [0, 0, 6, 6]); }
  for (let m = 12; m < 120; m++) if (isBlack(m)) { const x = keyX(m); if (x < lo - .5 || x > hi + .5) continue; ctx.fillStyle = on.has(m) ? hue(on.get(m) ? '#86b8de' : '#ec9f6e') : ink; ctx.lineWidth = 1.500; rr(X(x) - W * .3, -8, W * .6, BH + 8, [0, 0, 5, 5]); }
  // Hand: Daumen zuerst, der Rest liegt darüber
  parts.forEach((p, k) => {
    const s = S[k], dir = p.left ? -1 : 1, skin = hue(p.left ? '#86b8de' : '#ec9f6e'), base = [.8, 1.6, 1.8, 1.65, 1.2], tip = s.x.map((x, i) => [X(x), KH - W * (base[i] + (2.65 - base[i]) * s.black[i]) + (s.down[i] ? 0 : W * .12)]), kn = REL.map((r, i) => [X(s.c + dir * r * .8), KH + W * [2, .75, .6, .72, 1][i]]), wr = X(s.c + dir * .1), line = (pts, wide, c) => { ctx.strokeStyle = c; ctx.lineWidth = wide; ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q))); ctx.stroke(); };
    const thumb = [[wr - dir * W * .5, KH + W * 2.700], [(kn[0][0] * 2 + tip[0][0]) / 3 - dir * W * .1, KH + W * 1.250], tip[0]], palm = [kn[1], kn[2], kn[3], kn[4], [wr + dir * W * .75, KH + W * 3.6], [wr - dir * W * .75, KH + W * 3.6]], F = [1, 2, 3, 4], fw = W * .74;
    line(thumb, W * .84 + 3, ink); line(thumb, W * .84, skin);
    for (const [d, c] of [[3, ink], [0, skin]]) { ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineWidth = fw + d; ctx.beginPath(); palm.forEach((q, i) => (i ? ctx.lineTo(...q) : ctx.moveTo(...q))); ctx.closePath(); ctx.fill(); ctx.stroke(); for (const i of F) line([kn[i], tip[i]], fw + d, c); }
    // Unter der Hand schimmert der Daumen durch
    ctx.globalAlpha = .3 * soft(((tip[0][0] - tip[1][0]) * dir) / W + .75); line(thumb.slice(1), W * .5, ink); ctx.globalAlpha = 1; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 ${Math.max(10, W * .42)}px ui-rounded, system-ui, sans-serif`;
    for (const i of [4, 3, 2, 1, 0]) { ctx.fillStyle = s.down[i] > .5 ? ink : paper; ctx.beginPath(); ctx.arc(...tip[i], W * .31, 0, 7); ctx.fill(); ctx.fillStyle = s.down[i] > .5 ? paper : ink; ctx.fillText(i + 1, tip[i][0], tip[i][1] + 1); }
  });
}
/** Welche Tasten braucht die Hand zwischen a und b? Mindestens neun weiße */
function reach(parts, a, b) {
  let lo = 1e3, hi = 0; for (const { P } of parts) for (let t = a; t <= b + EPS; t += .25) { const s = P.at(t); lo = Math.min(lo, ...s.x, s.c - 1.7); hi = Math.max(hi, ...s.x, s.c + 1.7); } lo = Math.floor(lo - .3); hi = Math.ceil(hi + .3); while (hi - lo < 9) { hi++; if (hi - lo < 9) lo--; } return [lo, hi];
}
/** Laufende Ansicht zwischen a und b. room(): verfügbare Höhe. tick(t) nach jedem Bild. Ergebnis: play() spielt einmal mit Ton */
function run(cv, parts, a, b, sec, room, tick) {
  const [lo0, hi0] = reach(parts, a, b), full = hi0 - lo0, still = matchMedia('(prefers-reduced-motion: reduce)').matches; let t0 = now() + .4, on = !still, seen = false, dead = false; const len = (b - a + 1.4) * sec;
  const loop = () => {
    if (dead || (seen && !cv.isConnected)) return; requestAnimationFrame(loop); if (!cv.isConnected) return; seen = true; if (on && now() - t0 > len) { if (still) on = false; else t0 = now(); }
    const w = cv.clientWidth; if (!w) return; const W = Math.max(11, Math.min(w / full, room() / 7.7, 64)), high = Math.round(W * 7.7); if (Math.abs(cv.clientHeight - high) > 1) cv.style.height = high + 'px'; const f = fit(cv), time = a + (on ? (now() - t0) / sec : 0), t = Math.max(a - .5, Math.min(b, time));
    paint(f.ctx, f.w, f.h, W, lo0 - (w / W - full) / 2, parts, t); tick?.(on && time < b ? t : null);
  };
  requestAnimationFrame(loop);
  return { stop: () => (dead = true), play: () => { audio(); stopAll(); on = true; t0 = now() + .35; input.quiet((b - a + .5) * sec); for (const p of parts) for (const n of p.notes) if (n.t >= a - EPS && n.t < b - EPS) playNote(n.midi, { t: t0 + (n.t - a) * sec, dur: Math.min(n.dur, b - n.t + 1) * sec * .97, vel: p.left && parts.length > 1 ? .42 : .55 }); } };
}
/** Bild für Lektionen. p: { seq: Töne mit Fingern ("c4'1 d4'2") oder make: () => seq, left, bpm } */
export function handView(el, p) {
  const notes = parseVoice(p.make ? p.make() : p.seq, { hand: p.left ? 'l' : 'r', barBeats: 4 }).notes, P = plan(notes, p.left), box = document.createElement('div'); box.className = 'hv';
  const steps = []; for (const n of notes) { const s = steps.at(-1); if (s && Math.abs(s.t - n.t) < EPS) { s.f.push(n.finger); s.n.push(nameP(n.p)); } else steps.push({ t: n.t, f: [n.finger], n: [nameP(n.p)] }); }
  box.innerHTML = `<canvas role="img" aria-label="Hand von oben: ${steps.map((s) => `${s.n.join(' und ')} mit Finger ${s.f.join(' und ')}`).join(', ')}"></canvas>${steps.length < 17 ? `<div class="hv-f" aria-hidden="true">${steps.map((s) => `<i>${s.n.map((x, j) => `<span>${x}<b>${s.f[j]}</b></span>`).join('')}</i>`).join('')}</div>` : ''}<button class="hv-b">Mit Ton ansehen</button>`; el.append(box);
  const chips = [...box.querySelectorAll('.hv-f i')], pic = el.classList.contains('pic'), room = () => (pic ? el.clientHeight - 36 - [...box.children].slice(1).reduce((s, x) => s + x.offsetHeight + 10, 0) : 1e3);
  const r = run(box.querySelector('canvas'), [{ P, notes, left: p.left }], 0, P.end, 60 / (p.bpm || 66), room, (t) => { const k = t === null ? -1 : steps.filter((q) => q.t <= t + .05).length - 1; chips.forEach((c, i) => c.classList.toggle('on', i === k)); });
  box.querySelector('button').onclick = r.play; return box;
}
const handOf = (c, h) => c.notes.filter((x) => x.hand === h && !x.tied && x.finger).map((x) => ({ t: x.t, dur: x.full || x.dur, midi: x.midi, finger: x.finger }));
/** Hat das Stück für jede Hand einen vollständigen Fingersatz? */
export const canShow = (song) => { const c = compile(song); return c.notes.length > 0 && c.notes.every((n) => n.tied || n.finger); };
/** Ganzes Lied, Takt für Takt: oben laufen die Noten mit, darunter spielt die Hand */
export function handPage(root, exit, song, start = 0, spot = {}) {
  const c = compile(song), bars = c.voices[0].bars, two = !!(song.r && song.l), wide = c.barBeats > 3.5 ? 2 : 3, n = spot.to >= start ? Math.min(wide, spot.to - start + 1) : wide, o = { h: spot.hands && (two || spot.hands !== 'b') ? spot.hands : song.r ? 'r' : 'l', v: .5, at: Math.max(0, Math.min(start, c.bars - 1)) }, P = {}; let live = null; const part = (h) => (P[h] ||= ((notes) => ({ notes, left: h === 'l', P: plan(notes, h === 'l') }))(handOf(c, h)));
  root.innerHTML = `<header class="top"><button class="ic" data-x aria-label="Zurück">${icon('back')}</button><strong class="ti">${esc(song.title)}</strong></header><div class="step hp"><canvas class="hp-n" aria-hidden="true"></canvas><div class="hp-h"><canvas role="img"></canvas></div>
    <div class="hp-c"><div class="hp-t"><button class="ic" data-l aria-label="Früher">${icon('back')}</button><strong aria-live="polite"></strong><button class="ic" data-r aria-label="Später">${icon('next')}</button></div><div class="hp-s">${two ? `<div class="seg" role="group" aria-label="Hand"><button data-h="l">Links</button><button data-h="r">Rechts</button><button data-h="b">Beide</button></div>` : ''}<div class="seg" role="group" aria-label="Tempo"><button data-v="0.35">Zeitlupe</button><button data-v="0.5">Langsam</button><button data-v="1">Original</button></div></div></div>
    <div class="foot"><button class="btn" data-g>Mit Ton ansehen</button></div></div>`;
  const q = (s) => root.querySelector(s), all = (s) => [...root.querySelectorAll(s)], end = () => { live?.stop(); stopAll(); }; onLeave(end); q('[data-x]').onclick = () => { end(); exit(); };
  const draw = () => {
    end(); const last = Math.min(c.bars - 1, o.at + n - 1), a = bars[o.at].start, b = bars[last].start + bars[last].len, hs = o.h === 'b' ? ['l', 'r'] : [o.h], ps = hs.map(part).filter((p) => p.notes.length), sheet = q('.hp-n'), name = o.at === last ? `Takt ${o.at + 1}` : `Takt ${o.at + 1} bis ${last + 1}`;
    q('.hp-t strong').textContent = name; q('[data-l]').disabled = !o.at; q('[data-r]').disabled = last >= c.bars - 1; all('[data-h]').forEach((x) => x.setAttribute('aria-pressed', x.dataset.h === o.h)); all('[data-v]').forEach((x) => x.setAttribute('aria-pressed', +x.dataset.v === o.v)); q('.hp-h canvas').setAttribute('aria-label', `${name}, ${{ l: 'linke Hand', r: 'rechte Hand', b: 'beide Hände' }[o.h]} von oben`);
    root.querySelector('.hp').classList.toggle('two', o.h === 'b');
    live = run(q('.hp-h canvas'), ps, a, b, 60 / (song.bpm * o.v), () => q('.hp-h').clientHeight - 4, (t) => { const { ctx, w, h } = fit(sheet), sp = o.h === 'b' ? Math.min(9.5, h / 25) : Math.min(11.5, h / 13.5), x0 = headWidth(sp, song.key) + sp * 2, px = (w - x0 - 12) / Math.max(b - a, 1), v = { hands: o.h, names: false, fingers: true, pos: a, px, x0, key: song.key, only: [o.at, last], plain: true }; if (t !== null) { ctx.fillStyle = veil(.42); ctx.beginPath(); ctx.roundRect(xScale(c, v, sp)(Math.max(a, t)) - 12, 3, 24, h - 6, 12); ctx.fill(); } drawScore(ctx, w, h, c, v); });
  };
  q('[data-l]').onclick = () => { o.at = Math.max(0, o.at - n); draw(); }; q('[data-r]').onclick = () => { o.at = Math.min(c.bars - 1, o.at + n); draw(); }; q('[data-g]').onclick = () => live.play(); all('[data-h]').forEach((x) => (x.onclick = () => { o.h = x.dataset.h; draw(); })); all('[data-v]').forEach((x) => (x.onclick = () => { o.v = +x.dataset.v; draw(); })); draw();
}
/** Dasselbe als eigene Ebene über einer laufenden Übung. Danach geht es dort weiter, wo man war */
export function handOver(song, a = 0, b = a, hands) {
  const d = document.createElement('dialog'); d.className = 'hp-d'; d.setAttribute('aria-label', 'Finger ansehen'); d.innerHTML = '<div class="screen"></div>'; stopAll(); document.body.append(d); d.onclose = () => { stopAll(); d.remove(); };
  handPage(d.firstChild, () => d.close(), song, a, { to: b, hands }); d.showModal();
}
