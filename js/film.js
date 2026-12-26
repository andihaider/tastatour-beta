// Filmmusik bauen: vier Schichten nacheinander einspielen, sie laufen im Kreis. „Film ab“ steigert sie wie im Kino, danach wird daraus ein Notenblatt
import { chordTones, voicing, symText, scaleTones, tonicOf, pcOf, nameOf } from './theory.js';
import { keyOfChords } from './blatt.js';
import { build } from './arrange.js';
import { fit } from './draw.js';
import { hue } from './look.js';
import { now, playNote, stopAll, click, audio, outLag } from './audio.js';
import { hit } from './band.js';
import { Keys } from './keys.js';
import { input } from './input.js';
import { store } from './store.js';
import { icon, onLeave, wake, sheet, toast } from './ui.js';
export const SCENES = {
  all: { t: 'Allein im All', s: 'Weit, ruhig, sehr groß', bpm: 76, ch: 'Am F C Em' }, tag: { t: 'Der erste Morgen', s: 'Hell und voller Hoffnung', bpm: 92, ch: 'D A Bm G' }, jagd: { t: 'Die Verfolgung', s: 'Schnell und gefährlich', bpm: 132, ch: 'Em C Am B7' },
  weg: { t: 'Abschied am Bahnhof', s: 'Traurig, aber warm', bpm: 66, ch: 'F C Dm Bb' }, haus: { t: 'Das leere Haus', s: 'Leise und unheimlich', bpm: 80, ch: 'Dm Bb Gm A' }, sieg: { t: 'Die Rückkehr', s: 'Stolz und strahlend', bpm: 104, ch: 'C G Am F' },
};
// lo, hi: Tasten auf dem Bildschirm. v: Anschlag
export const LAYERS = {
  pat: { t: 'Muster', lo: 60, hi: 84, v: .4, c: '#a9c9a4', tip: 'Such dir drei markierte Töne und spiel sie immer gleich weiter.' }, bass: { t: 'Bass', lo: 36, hi: 60, v: .62, c: '#86b8de', tip: 'Ein tiefer Ton pro Takt reicht. Er bestimmt, wie es sich anfühlt.' },
  pad: { t: 'Fläche', lo: 48, hi: 72, v: .34, c: '#93c4ba', tip: 'Greif zwei oder drei markierte Töne und lass sie den ganzen Takt liegen.' }, mel: { t: 'Melodie', lo: 60, hi: 88, v: .72, c: '#ec9f6e', tip: 'Wenige lange Töne klingen am größten. Lass ruhig Pausen.' },
};
const STARS = Array.from({ length: 90 }, (_, i) => [(i * .61803) % 1, (i * .7548777) % 1, ((i * 37) % 11) / 11]);
export const STEPS = 32, IDS = Object.keys(LAYERS); // vier Takte in Achteln
export const chordsOf = (id) => SCENES[id].ch.split(' ');
/** Gespielten Ton auf Achtel legen. pos, len in Schlägen. null: gehört nicht mehr dazu */
export const snap = (pos, len) => { let s = Math.round(pos * 2); if (s < 0) s = pos > -.6 ? 0 : -1; if (s < 0 || s >= STEPS) return null; return { s, d: Math.max(1, Math.min(STEPS - s, Math.round(len * 2))) }; };
/** Vorschläge von Toni: je Schicht drei, reihum */
export function idea(scene, layer, n = 0) {
  const k = ((n % 3) + 3) % 3, fast = SCENES[scene].bpm > 120, out = [], add = (s, d, m) => out.push({ s, d, m });
  chordsOf(scene).forEach((c, b) => {
    const s = b * 8, root = 36 + pcOf(chordTones(c)[0].midi), V = (lo) => voicing(c, lo).slice(0, 3).map((x) => x.midi).sort((x, y) => x - y);
    if (layer === 'pat') { const v = V(64); [[0, 1, 2, 1, 0, 1, 2, 1], [2, 1, 0, 1, 2, 1, 0, 1], [0, 2, 1, 2, 0, 2, 1, 2]][k].forEach((i, j) => add(s + j, 1, v[i])); }
    if (layer === 'bass') { if (fast && k < 2) for (let j = 0; j < 8; j += k ? 1 : 2) add(s + j, k ? 1 : 2, root); else if (k === 0) add(s, 8, root); else if (k === 1) { add(s, 6, root); add(s + 6, 2, root + 7); } else { add(s, 4, root); add(s + 4, 4, root + 12); } }
    if (layer === 'pad') { const v = V(52); if (k === 0) v.forEach((m) => add(s, 8, m)); else if (k === 1) [root + 12, root + 19].forEach((m) => add(s, 8, m)); else for (const j of [0, 4]) v.forEach((m) => add(s + j, 4, m)); }
    if (layer === 'mel') { const v = V(69), up = b % 2; if (k === 0) { add(s, 6, v[up ? 1 : 2]); add(s + 6, 2, v[up ? 2 : 1]); } else if (k === 1) { add(s, 4, v[0]); add(s + 4, 4, v[up ? 2 : 1]); } else { add(s + 2, 2, v[1]); add(s + 4, 4, v[2]); } }
  });
  return out;
}
/** Dramaturgie: welche Schichten je Durchgang, wie laut. Leere Schichten fallen weg */
export function acts(L) {
  const has = IDS.filter((k) => L[k]?.length), n = (a, v, big) => ({ on: has.filter((k) => a.includes(k)), v, big }), out = [];
  for (const [a, v, big] of [[['pat'], .5], [['pat', 'bass'], .65], [['pat', 'bass', 'pad'], .8], [IDS, 1], [IDS, 1.25, true], [['pat', 'mel'], .5]]) { const x = n(a, v, big); if (x.on.length && (big || x.on.join() !== out.at(-1)?.on.join() || v < 1 && out.at(-1)?.big)) out.push(x); }
  return out.length ? out : has.length ? [n(IDS, .7), n(IDS, 1.1, true)] : [];
}
/** Aus den Schichten ein Klavierstück für zwei Hände */
export function arrange(scene, L, id = 'own-' + Date.now().toString(36)) {
  const list = [], A = acts(L), S = SCENES[scene];
  A.forEach((a, p) => {
    const get = (k) => (a.on.includes(k) ? L[k] : []), mel = get('mel'), pat = get('pat'), bass = get('bass'), pad = get('pad'), R = mel.length ? mel : pat.length ? pat : pad, l = [...bass];
    if (R !== pad && !(mel.length && pat.length)) l.push(...pad); if (mel.length && pat.length) l.push(...pat.filter((x) => !bass.some((b) => b.s === x.s)).map((x) => ({ ...x, m: x.m > 59 ? x.m - 12 : x.m })));
    for (const [h, notes] of [['r', R], ['l', l]]) {
      const at = new Map(); for (const x of notes) { const g = at.get(x.s) || at.set(x.s, []).get(x.s); if (!g.some((y) => y.m === x.m)) g.push(x); } const ss = [...at.keys()].sort((x, y) => x - y);
      ss.forEach((s, i) => { const g = at.get(s), d = Math.min((ss[i + 1] ?? STEPS) - s, Math.max(...g.map((x) => x.d))); g.sort((x, y) => x.m - y.m).slice(h === 'r' ? -5 : 0).slice(0, 5).forEach((x) => list.push({ t: p * 16 + s / 2, d: d / 2, m: x.m, h })); });
    }
  });
  list.sort((a, b) => a.t - b.t || a.m - b.m); const k = keyOfChords(chordsOf(scene).map((c) => [c]));
  return build(list, Array.from({ length: A.length * 4 }, (_, i) => [i * 4, 4]), { id, title: S.t, by: 'Von dir', level: 99, bpm: S.bpm, key: k.key, meter: [4, 4] });
}
/** save(stück): als eigenes Lied ablegen */
export function filmPage(root, exit, save) {
  const D = (store.d.film ||= { s: 'all', L: {} }); if (!SCENES[D.s]) D.s = 'all'; const L = () => (D.L[D.s] ||= {}), S = () => SCENES[D.s], full = () => IDS.filter((k) => L()[k]?.length);
  let cur = IDS.find((k) => !L()[k]?.length) || 'mel', run = '', t0 = 0, next = 0, timer = 0, bpm = 0, rec = null, A = [], keys, shown = -1, rings = [], glow = 0; const mute = new Set(), tries = {};
  root.innerHTML = `<header class="top"><button class="ic" data-x aria-label="Zurück">${icon('back')}</button><button class="tt" data-l></button></header><div class="step fm"><canvas class="fm-c" role="img"></canvas><div class="fm-l" role="group" aria-label="Schichten"></div><p class="fm-t" aria-live="polite"></p>
    <div class="fm-b"><button class="btn ghost" data-r></button><button class="btn ghost" data-i>Vorschlag</button><button class="ic" data-m></button><button class="ic" data-d aria-label="Schicht löschen">${icon('trash')}</button></div><div class="foot row"><button class="btn ghost" data-p></button><button class="btn" data-f>Film ab</button></div><div class="keysbox"></div></div>`;
  const q = (x) => root.querySelector(x), all = (x) => [...root.querySelectorAll(x)], cv = q('canvas'), beat = () => ((now() - t0) * bpm) / 60, T = (n) => t0 + (n * 30) / bpm, mic = () => input.mode === 'mic' && input.micOn();
  const paint = (bar) => { keys.clear(); const c = chordsOf(D.s), t = chordTones(c[bar]).map((x) => pcOf(x.midi)), k = keyOfChords(c.map((x) => [x])), sc = scaleTones(tonicOf(k.key, k.minor), k.minor ? 'pentamoll' : 'pentadur').map((p) => pcOf(p.midi)); for (let m = keys.lo; m <= keys.hi; m++) { const p = pcOf(m); if (t.includes(p)) keys.mark(m, 'mark'); else if (sc.includes(p) && cur === 'mel') keys.mark(m, 'soft'); } };
  const board = () => { const old = q('.keysbox'), el = document.createElement('div'); el.className = 'keysbox'; old.replaceWith(el); keys = new Keys(el, LAYERS[cur].lo, LAYERS[cur].hi, { grow: true }); paint(0); };
  const say = (t) => (q('.fm-t').textContent = t);
  const face = () => {
    const l = L(), n = full().length; q('[data-l]').innerHTML = `<strong>${S().t}</strong><small>${S().s}, antippen zum Ändern</small>`;
    q('.fm-l').innerHTML = IDS.map((k) => `<button data-k="${k}" aria-pressed="${k === cur}" class="${l[k]?.length ? 'has' : ''} ${mute.has(k) ? 'mute' : ''}"><i style="background:${hue(LAYERS[k].c)}"></i><span>${LAYERS[k].t}<small>${!l[k]?.length ? 'leer' : mute.has(k) ? 'stumm' : `${l[k].length} ${l[k].length === 1 ? 'Ton' : 'Töne'}`}</small></span></button>`).join(''); all('[data-k]').forEach((b) => (b.onclick = () => { if (rec || run === 'film') return; cur = b.dataset.k; board(); face(); say(LAYERS[cur].tip); }));
    const has = !!l[cur]?.length; q('[data-r]').textContent = rec ? 'Abbrechen' : 'Einspielen'; q('[data-m]').innerHTML = icon(mute.has(cur) ? 'speak' : 'ear'); q('[data-m]').setAttribute('aria-label', mute.has(cur) ? 'Schicht wieder anhören' : 'Schicht stumm schalten'); q('[data-m]').setAttribute('aria-pressed', mute.has(cur)); q('[data-m]').disabled = q('[data-d]').disabled = !has || !!rec || run === 'film'; q('[data-i]').disabled = !!rec || run === 'film'; q('[data-r]').disabled = run === 'film';
    q('[data-p]').textContent = run === 'loop' ? 'Stopp' : 'Anhören'; q('[data-f]').textContent = run === 'film' ? 'Stopp' : 'Film ab'; q('[data-p]').disabled = !n || !!rec || run === 'film'; q('[data-f]').disabled = n < 2 || !!rec; root.querySelector('.fm').classList.toggle('kino', run === 'film');
    cv.setAttribute('aria-label', `Vier Takte, Akkorde ${chordsOf(D.s).map(symText).join(', ')}. ${IDS.filter((k) => l[k]?.length).map((k) => `${LAYERS[k].t}: ${l[k].slice(0, 8).map((x) => nameOf(x.m)).join(' ')}`).join('. ') || 'Noch leer'}`);
  };
  const halt = () => { run = ''; clearInterval(timer); stopAll(); wake(false); shown = -1; };
  const stop = () => { const r = rec; rec = null; halt(); if (root.isConnected && keys) { face(); paint(0); } return r; };
  const feed = () => {
    if (!run) return; if (!root.isConnected || document.hidden) return stop(); if (rec && beat() >= 16) done(); if (input.mode === 'mic') input.lastActive = now();
    while (T(next) < now() + .35) {
      const s = ((next % STEPS) + STEPS) % STEPS, pass = Math.floor(next / STEPS), a = run === 'film' ? A[pass] : null; if (next < 0) { next++; continue; } if (run === 'film' && !a) break;
      const t = T(next), slow = a && pass === A.length - 1 && !a.big; if (!(rec && mic())) for (const k of IDS) { if (a ? !a.on.includes(k) : mute.has(k) || rec && k === cur) continue; for (const n of L()[k] || []) if (n.s === s) { const v = LAYERS[k].v * (a ? a.v : .9) * (s % 8 ? .92 : 1); playNote(n.m, { t, dur: (n.d * 30) / bpm * (k === 'pat' ? 1.6 : 1.02), vel: Math.min(1, v) }); if (a?.big && k === 'bass' && n.m > 35) playNote(n.m - 12, { t, dur: (n.d * 30) / bpm, vel: .5 }); if (a) rings.push({ t, m: n.m, c: LAYERS[k].c, z: v }); } }
      if (a?.big && s % 8 === 0) hit('tom', t, .9); if (a?.big && s === 0) hit('crash', t, .5); if (rec && next < STEPS && !mic() && s % 2 === 0) click(t, s % 8 === 0); if (slow && s === STEPS - 1) for (const n of voicing(chordsOf(D.s)[0], 52)) playNote(n.midi, { t: T(next + 1), dur: 3.5, vel: .35 });
      next++;
    }
  };
  const go = (mode) => { stop(); audio(); run = mode; bpm = S().bpm; wake(true); const lead = mode === 'rec' ? 4 : 0; t0 = now() + .15 + (lead * 60) / bpm; next = 0; rings = []; for (let k = -lead; k < 0; k++) click(t0 + (k * 60) / bpm, k === -lead); A = acts(L()); timer = setInterval(feed, 60); feed(); };
  // Aufnahme: ein Durchgang, danach läuft es gleich im Kreis weiter
  const record = () => { if (rec) { stop(); return say(LAYERS[cur].tip); } go('rec'); rec = { on: new Map(), out: [], m: null, n: 0, off: 0 }; face(); say(mic() ? 'Vier Klicks, dann du. Die anderen Schichten schweigen kurz, damit ich nur dich höre.' : 'Vier Klicks, dann spielst du vier Takte.'); };
  const press = (m, p) => rec.on.set(m, p), lift = (m, p) => { const a = rec.on.get(m); if (a === undefined) return; rec.on.delete(m); const x = snap(a, p - a); if (x && !rec.out.some((y) => y.s === x.s && y.m === m)) rec.out.push({ ...x, m }); };
  const done = () => { const p = Math.min(16, beat()); [...rec.on.keys()].forEach((m) => lift(m, p)); const out = rec.out.sort((a, b) => a.s - b.s || a.m - b.m); rec = null; if (!out.length) { stop(); return say('Ich habe nichts gehört. Tipp noch einmal auf „Einspielen“, oder nimm einen Vorschlag.'); } L()[cur] = out; mute.delete(cur); store.save(); const nx = IDS.find((k) => !L()[k]?.length); run = 'loop'; next = Math.max(STEPS, Math.ceil(((now() - t0) * bpm) / 30)); face(); say(nx ? `Sitzt. Als Nächstes vielleicht: ${LAYERS[nx].t}.` : 'Alle vier Schichten sind da. Film ab!'); };
  const off = input.onHeard(({ midi: m, src, down }) => {
    if (!root.isConnected) return off(); if (!rec) return; const p = beat() - ((src === 'mic' ? store.d.settings.lag : outLag()) * bpm) / 60; if (p < -.6 || p > 16.2) return;
    if (src !== 'mic') return down ? press(m, p) : lift(m, p);
    if (m === null) { if (++rec.off > 8 && rec.m !== null) { lift(rec.m, p); rec.m = null; } return; } rec.off = 0; if (m === rec.m && !down) return; if (m === rec.c) rec.n++; else { rec.c = m; rec.n = 1; rec.at = p; } if (rec.n < 3 && !(down && m === rec.m)) return; if (rec.m !== null) lift(rec.m, rec.at); rec.m = m; press(m, rec.at); rec.n = 0; rec.c = null;
  });
  // Bild: Raster mit allen Schichten. Im Film leuchten die Töne auf dunkler Leinwand auf
  const frame = () => {
    if (!root.isConnected) return; requestAnimationFrame(frame); if (run === 'film' && next >= A.length * STEPS && now() > T(A.length * STEPS) + 1.8) { stop(); say(LAYERS[cur].tip); after(); }
    const { ctx, w, h } = fit(cv), ink = hue('#24352c'), film = run === 'film', p = run ? beat() : -9, pos = ((p % 16) + 16) % 16, bar = Math.floor(pos / 4); ctx.clearRect(0, 0, w, h); if (run && p >= 0 && bar !== shown) { shown = bar; paint(bar); }
    if (film) {
      const a = A[Math.min(A.length - 1, Math.max(0, Math.floor(p / 16)))], bh = h * .1; ctx.fillStyle = hue('#13231b'); ctx.fillRect(0, 0, w, h);
      // Himmel: Sterne ziehen langsam vorbei, der Horizont wird mit der Musik heller
      glow += ((a?.v || 0) - glow) * .015; const G = ctx.createRadialGradient(w / 2, h * 1.05, 0, w / 2, h * 1.05, Math.max(w, h) * .75); G.addColorStop(0, hue('#3f7a5b')); G.addColorStop(1, 'transparent'); ctx.globalAlpha = Math.min(1, glow * .75); ctx.fillStyle = G; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = hue('#fffdf8'); for (const [x, y, z] of STARS) { ctx.globalAlpha = .15 + z * .6; ctx.beginPath(); ctx.arc((((x - p * .0016 * (z + .3)) % 1) + 1) % 1 * w, bh + y * (h - 2 * bh), .6 + z * 1.3, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; rings = rings.filter((r) => now() - r.t < 3); for (const r of rings) { const e = now() - r.t; if (e < 0) continue; const k = Math.max(0, Math.min(1, (r.m - 33) / 52)), x = 20 + k * (w - 40), y = h * .82 - k * h * .6, g = 1 - e / 3; ctx.globalAlpha = g * .9; ctx.fillStyle = hue(r.c); ctx.beginPath(); ctx.arc(x, y - e * 14, 4 + r.z * 15 * g, 0, 7); ctx.fill(); ctx.globalAlpha = g * .35; ctx.strokeStyle = hue(r.c); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - e * 14, 8 + e * 48 * r.z, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1;
      ctx.fillStyle = ink; ctx.fillRect(0, 0, w, bh); ctx.fillRect(0, h - bh, w, bh); const tt = Math.max(0, Math.min(1, Math.min(p * .8, (7 - p) * .8))); if (tt > 0) { ctx.globalAlpha = tt; ctx.fillStyle = hue('#fffdf8'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `800 ${Math.min(30, w / 13)}px ui-rounded, system-ui, sans-serif`; ctx.fillText(S().t, w / 2, h / 2); ctx.globalAlpha = 1; }
      if (a) { ctx.fillStyle = hue('#a9c9a4'); ctx.fillRect(0, h - 4, w * Math.max(0, Math.min(1, p / (A.length * 16))), 4); } return;
    }
    const top = 26, X = (s) => (s / STEPS) * w, ms = IDS.flatMap((k) => (L()[k] || []).map((n) => n.m)).concat(rec ? [LAYERS[cur].lo + 4, LAYERS[cur].hi - 4] : []), lo = Math.min(...ms, 48) - 2, hi = Math.max(...ms, 76) + 2, rh = (h - top - 4) / (hi - lo + 1), Y = (m) => top + (hi - m) * rh;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = '800 15px ui-rounded, system-ui, sans-serif'; chordsOf(D.s).forEach((c, i) => { ctx.fillStyle = hue(i % 2 ? '#fffdf8' : '#ece5d6'); ctx.fillRect(X(i * 8), 0, w / 4, h); ctx.fillStyle = ink; ctx.fillText(symText(c), X(i * 8) + 8, 14); });
    const bar1 = (n, k, a) => { ctx.globalAlpha = a; ctx.fillStyle = hue(LAYERS[k].c); ctx.beginPath(); ctx.roundRect(X(n.s) + 1, Y(n.m), Math.max(4, X(n.d) - 2), Math.max(4, rh - 1), Math.min(5, Math.max(4, rh - 1) / 2)); ctx.fill(); if (k === cur && !rec) { ctx.lineWidth = 1.500; ctx.strokeStyle = ink; ctx.stroke(); } ctx.globalAlpha = 1; };
    for (const k of [...IDS.filter((x) => x !== cur), cur]) for (const n of (rec && k === cur ? rec.out : L()[k]) || []) bar1(n, k, mute.has(k) ? .25 : 1); if (rec) for (const [m, a] of rec.on) bar1({ s: Math.max(0, a * 2), d: Math.max(.5, (beat() - a) * 2), m }, cur, 1);
    if (run && p >= 0) { ctx.fillStyle = ink; ctx.fillRect(X(pos * 2) - 1, top - 4, 2.500, h); } else if (rec) { ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.font = '850 64px ui-rounded, system-ui, sans-serif'; const k = Math.ceil(-p); if (k > 0 && k < 5) ctx.fillText(5 - k, w / 2, h / 2 + 8); }
  };
  const after = () => sheet(`<h2>Das war deine Filmmusik</h2><p>Aus deinen Schichten mache ich ein Klavierstück für zwei Hände. Du findest es dann unter „Eigene Lieder“ und kannst es üben, drucken oder teilen.</p><div class="row"><button class="btn" data-s>Als Noten speichern</button></div><div class="row"><button class="btn ghost" data-n>Noch einmal ansehen</button></div>`, (d, close) => { d.querySelector('[data-s]').onclick = () => { close(); keep(); }; d.querySelector('[data-n]').onclick = () => { close(); go('film'); face(); }; });
  const keep = () => { stop(); off(); save(arrange(D.s, L())); };
  onLeave(() => { off(); rec = null; halt(); }); q('[data-x]').onclick = () => { off(); rec = null; halt(); exit(); }; q('[data-r]').onclick = record; q('[data-p]').onclick = () => { if (run === 'loop') return stop(); go('loop'); face(); };
  q('[data-i]').onclick = () => { const was = run === 'loop', first = !L()[cur]?.length; tries[cur] = first ? 0 : (tries[cur] ?? 0) + 1; L()[cur] = idea(D.s, cur, tries[cur]); mute.delete(cur); store.save(); if (!was) go('loop'); face(); say(first ? 'Gefällt dir das? Noch einmal tippen bringt eine andere Idee.' : ['Idee eins.', 'Idee zwei.', 'Idee drei.'][tries[cur] % 3] + ' Du kannst sie auch selbst nachspielen.'); };
  q('[data-m]').onclick = () => { mute.has(cur) ? mute.delete(cur) : mute.add(cur); face(); }; q('[data-d]').onclick = () => { delete L()[cur]; mute.delete(cur); store.save(); if (!full().length) stop(); face(); say(LAYERS[cur].tip); };
  q('[data-f]').onclick = () => { if (run === 'film') { stop(); return say(LAYERS[cur].tip); } go('film'); face(); say(''); };
  q('[data-l]').onclick = () => { stop(); sheet(`<h2>Welche Szene?</h2><p class="cap">Jede Szene hat eigene Akkorde und behält ihre Schichten.</p><div class="chips">${Object.entries(SCENES).map(([k, s]) => `<button data-c="${k}" aria-pressed="${k === D.s}">${s.t}<small>${s.s}</small></button>`).join('')}</div>`, (d, close) => d.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { D.s = b.dataset.c; store.save(); close(); mute.clear(); cur = IDS.find((k) => !L()[k]?.length) || 'mel'; board(); face(); say(LAYERS[cur].tip); }))); };
  board(); face(); say(LAYERS[cur].tip); frame();
}
