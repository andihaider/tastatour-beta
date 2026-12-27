// Noten selbst eintippen: für Stücke, die es nur auf Papier oder als PDF gibt
// Eingabe je Hand: src = { r: [[Dauer, [Tasten]], …], l: […] }, leere Tasten = Pause
import { hue, veil } from './look.js';
import { prepare, keyName, nameP, parsePitch, spell } from './theory.js';
import { build, r4 } from './arrange.js';
import { drawScore, fit, redraw, headWidth, xScale } from './draw.js';
import { Keys } from './keys.js';
import { input } from './input.js';
import { now, playNote, stopAll, audio } from './audio.js';
import { icon, esc, sheet, toast } from './ui.js';

/** Dauern auf ein Raster ziehen, in das auch Triolen genau passen */
const grid = (d) => Math.round(d * 48) / 48;
const METERS = ['4/4', '3/4', '2/4', '6/8', '3/8', '2/2'], sum = (l) => grid(l.reduce((s, x) => s + grid(x[0]), 0)), EPS = 1e-3;
/** Aus der Eingabe ein Stück im Speicherformat bauen. Angebrochene Takte füllen sich mit Pausen */
export function assemble(o) {
  const L = (o.meter[0] * 4) / o.meter[1], N = Math.max(1, Math.ceil((Math.max(sum(o.src.r), sum(o.src.l)) - EPS) / L)), bars = Array.from({ length: N }, (_, i) => [r4(i * L), L]), list = [];
  for (const h of 'rl') { let t = 0; for (const [d, ms] of o.src[h]) { for (const m of ms) list.push({ t: r4(t), d: grid(d), m, h, f: 0 }); t = grid(t + grid(d)); } }
  return build(list, bars, { id: o.id, title: o.title, by: o.by, bpm: o.bpm, key: o.key, meter: o.meter, level: 99, typed: true, src: structuredClone(o.src) });
}
/** Den letzten vollen Takt vor der Stelle finden: Index, ab dem er beginnt, sonst -1 */
export function lastBar(ev, at, L) { const end = sum(ev.slice(0, at)); if (Math.abs(end / L - Math.round(end / L)) > EPS || end < L - EPS) return -1; let i = at, s = 0; while (i > 0 && s < L - EPS) s += ev[--i][0]; return Math.abs(s - L) < EPS ? i : -1; }

/** Titel, Taktart, Tonart, Tempo. go(Angaben) */
export function head(o, go, label = 'Los geht’s') {
  sheet(`<h2>${o.src ? 'Angaben zum Stück' : 'Noten abtippen'}</h2>${o.src ? '' : '<p class="cap">Tipp dein Stück vom Blatt ab, dann kannst du es hier üben. Taktart und Vorzeichen stehen ganz am Anfang der ersten Zeile. Beginnt es mitten im Takt, setz zuerst Pausen.</p>'}
    <label class="f">Titel<input id="nt" maxlength="60" autocomplete="off" value="${esc(o.title || '')}" placeholder="Wie heißt das Stück?"></label>
    <div class="duo"><label class="f">Taktart<select id="nm">${METERS.map((m) => `<option ${m === (o.meter || [4, 4]).join('/') ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
    <label class="f">Vorzeichen<select id="nk">${Array.from({ length: 13 }, (_, i) => i - 6).map((k) => `<option value="${k}" ${k === (o.key || 0) ? 'selected' : ''}>${k ? `${Math.abs(k)} ${k > 0 ? 'Kreuz' : 'B'}${Math.abs(k) > 1 && k > 0 ? 'e' : ''}` : 'keine'}</option>`).join('')}</select></label></div>
    <label class="f">Tempo <b id="nb">${o.bpm || 80}</b> Schläge pro Minute<input type="range" id="np" min="40" max="200" step="2" value="${o.bpm || 80}"></label><button class="btn wide" data-ok>${label}</button>`, (d, close) => {
    const q = (s) => d.querySelector(s); q('#np').oninput = () => (q('#nb').textContent = q('#np').value);
    q('[data-ok]').onclick = () => { const r = { title: q('#nt').value.trim() || 'Mein Stück', meter: q('#nm').value.split('/').map(Number), key: +q('#nk').value, bpm: +q('#np').value }; close(); go(r); };
  });
}
const LEN = [[4, 'Ganze'], [2, 'Halbe'], [1, 'Viertel'], [.5, 'Achtel'], [.25, 'Sechzehntel']];
/** Zeichen für die Notenwerte */
const sign = (d) => { const open = d > 1, x = d > 2 ? 12 : 9.5; return `<svg viewBox="0 0 24 28" aria-hidden="true"><ellipse cx="${x}" cy="22" rx="4.6" ry="3.5" transform="rotate(-18 ${x} 22)" ${open ? 'fill="none" stroke="currentColor" stroke-width="2"' : 'fill="currentColor"'}/>${d < 4 ? '<path d="M13.600 21V4" stroke="currentColor" stroke-width="2"/>' : ''}${d < 1 ? '<path d="M13.600 4c.5 4.500 6 5 5 11" fill="none" stroke="currentColor" stroke-width="2.200"/>' : ''}${d < .5 ? '<path d="M13.600 9c.5 4.500 6 5 5 11" fill="none" stroke="currentColor" stroke-width="2.200"/>' : ''}</svg>`; };
/** Schreibansicht. o: Angaben mit src, save(Stück) speichert, back() verlässt */
export function edit(app, o, save, back) {
  const s = { hand: 'r', d: 1, dot: false, tri: false, chord: false, at: { r: o.src.r.length, l: o.src.l.length }, base: { r: 57, l: 41 } }, undo = [], L = () => (o.meter[0] * 4) / o.meter[1];
  audio(); let made, comp, view, off = () => {}, keys, playing = 0;
  app.className = 'full'; app.innerHTML = `<div class="screen ed"><header class="top"><button class="ic" data-x aria-label="Speichern und schließen">${icon('back')}</button><button class="tt" data-head></button><button class="ic" data-undo aria-label="Rückgängig"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5L4 9l4 4M4 9h10a5.500 5.500 0 010 11h-3"/></svg></button><button class="ic" data-play aria-label="Anhören">${icon('ear')}</button><button class="fin" data-fin hidden>Fertig</button></header>
    <canvas class="edc" aria-label="Notenblatt. Tipp auf eine Note, um dorthin zu springen"></canvas><p class="edi" aria-live="polite"></p>
    <div class="edt"><div class="seg" role="group" aria-label="Hand"><button data-h="r">Rechts</button><button data-h="l">Links</button></div>
      <div class="lens" role="group" aria-label="Notenwert">${LEN.map(([d, t]) => `<button data-d="${d}" aria-label="${t}">${sign(d)}</button>`).join('')}<button data-dot aria-label="Punktiert"><b>·</b></button><button data-tri aria-label="Triole"><b>3</b></button><button data-tie aria-label="Haltebogen: markierten Ton um den gewählten Notenwert verlängern"><svg viewBox="0 0 24 28" aria-hidden="true"><path d="M3 12c4 8 14 8 18 0-4 5-14 5-18 0z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg></button></div>
      <div class="acts"><button data-l aria-label="Zurück">${icon('back')}</button><button data-r aria-label="Vor">${icon('next')}</button><button data-rest>Pause</button><button data-ch>Akkord</button><button data-fix aria-label="Gewählten Notenwert auf die markierte Note anwenden">Länge</button><button data-rep aria-label="Letzten Takt wiederholen">Takt kopieren</button><button data-del aria-label="Löschen">${icon('trash')}</button></div></div>
    <div class="edk"><button data-o="-1" aria-label="Tiefere Tasten">${icon('back')}</button><div class="keysbox"></div><button data-o="1" aria-label="Höhere Tasten">${icon('next')}</button></div></div>`;
  const $ = (q) => app.querySelector(q), $$ = (q) => [...app.querySelectorAll(q)], ev = () => o.src[s.hand], at = () => s.at[s.hand], len = () => grid(s.d * (s.dot ? 1.5 : 1) * (s.tri ? 2 / 3 : 1));
  const keep = () => { undo.push(JSON.stringify([o.src, s.at])); if (undo.length > 80) undo.shift(); };
  const board = () => { keys = new Keys($('.keysbox'), s.base[s.hand], s.base[s.hand] + 19, { grow: true }); };
  const make = () => { made = assemble(o); comp = prepare(made); };
  let timer = 0, warned = false;
  /** Sichern, sobald wenigstens ein Ton da ist. false: kein Platz */
  const store = () => { clearTimeout(timer); timer = 0; return [...o.src.r, ...o.src.l].some((x) => x[1].length) ? save(assemble(o)) : true; }, hidden = () => document.hidden && store();
  const paint = () => redraw($('.edc'), () => {
    const cv = $('.edc'), { ctx, w, h } = fit(cv), sp = Math.min(9, h / 25), x0 = headWidth(sp, o.key) + sp * 2.6, v = comp.voices[0].bars, small = Math.min(...comp.notes.map((n) => n.dur), 1), per = Math.max(1, Math.min(4, Math.floor((w - x0) / (L() * (small < .3 ? 58 : small < .6 ? 36 : 28)))));
    const t = sum(ev().slice(0, Math.max(0, at() - 1))), bar = Math.min(v.length - 1, Math.floor((at() ? t : 0) / L() + EPS)), a = Math.max(0, Math.min(v.length - per, bar - (per > 1 && bar % per === 0 && bar ? 1 : bar % per))), b = Math.min(v.length - 1, a + per - 1);
    view = { hands: 'b', names: false, fingers: false, pos: v[a].start, px: (w - x0 - 10) / (per * L()), x0, key: o.key, only: [a, b], plain: true, sp, state: (n) => (at() && n.hand === s.hand && n.t >= t - EPS && n.t < t + ev()[at() - 1][0] - EPS ? hue('#2f7d4f') : null) };
    const X = xScale(comp, view, sp); ctx.fillStyle = veil(.38); const mid = h / 2, x = at() ? X(t) : x0 - sp * 1.4; ctx.beginPath(); ctx.roundRect(x - 13, s.hand === 'r' ? 6 : mid + 2, 26, mid - 8, 13); ctx.fill();
    drawScore(ctx, w, h, comp, view);
    ctx.font = '700 13px ui-rounded, system-ui, sans-serif'; ctx.fillStyle = hue('#566457'); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(`Takt ${a + 1}`, 10, 16);
  });
  const label = () => { const e = ev()[at() - 1], n = LEN.find((x) => x[0] === s.d)[1]; return !ev().length ? `Wähl einen Notenwert und spiel den ersten Ton ${s.hand === 'r' ? 'rechts' : 'links'}.` : s.chord ? 'Akkord: Weitere Tasten kommen zum markierten Ton dazu.' : e ? `${e[1].length ? e[1].map((m) => nameP(parsePitch(spell(m, o.key)))).join(' + ') : 'Pause'}, dann ${n}${s.dot ? ' punktiert' : ''}${s.tri ? ' als Triole' : ''}` : 'Ganz am Anfang'; };
  const draw = () => {
    make(); paint(); if (undo.length) { clearTimeout(timer); timer = setTimeout(() => app.contains($('.ed')) && store(), 1500); } $('.edi').textContent = label(); $('.tt').innerHTML = `<strong>${esc(o.title)}</strong><small>${o.meter.join('/')}, ${keyName(o.key, false)} oder ${keyName(o.key, true)}</small>`;
    $$('[data-h]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.h === s.hand)); $$('[data-d]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.d === s.d)); $('[data-dot]').setAttribute('aria-pressed', s.dot); $('[data-tri]').setAttribute('aria-pressed', s.tri); $('[data-ch]').setAttribute('aria-pressed', s.chord);
    $('[data-undo]').disabled = !undo.length; $('[data-fin]').hidden = !ev().length && !o.src.r.length && !o.src.l.length; $('[data-l]').disabled = !at(); $('[data-r]').disabled = at() >= ev().length; $('[data-del]').disabled = !at(); $('[data-tie]').disabled = !at() || !ev()[at() - 1][1].length || ev()[at() - 1][0] > 15; $('[data-fix]').disabled = !at() || Math.abs(ev()[at() - 1][0] - len()) < EPS; $('[data-rep]').disabled = lastBar(ev(), at(), L()) < 0;
  };
  const put = (ms) => { keep(); ev().splice(at(), 0, [len(), ms]); s.at[s.hand]++; draw(); };
  const note = (m) => { if (m < 21 || m > 108) return; const e = ev()[at() - 1]; if (s.chord && e?.[1].length) { keep(); const i = e[1].indexOf(m); if (i < 0) e[1] = [...e[1], m].sort((a, b) => a - b); else if (e[1].length > 1) e[1] = e[1].filter((x) => x !== m); else undo.pop(); return draw(); } put([m]); };
  const hear = () => { const e = ev()[at() - 1]; e?.[1].forEach((m) => playNote(m, { dur: .5, vel: .55 })); };
  const stop = () => { clearTimeout(playing); playing = 0; stopAll(); $('[data-play]')?.setAttribute('aria-pressed', false); };
  const quit = () => { if (!store() && !warned) { warned = true; return; } off(); removeEventListener('pagehide', store); document.removeEventListener('visibilitychange', hidden); stop(); back(![...o.src.r, ...o.src.l].some((x) => x[1].length)); };
  off = input.onHeard(({ midi: m, src, down }) => { if (!app.contains($('.ed'))) return off(); if (down && (src === 'touch' || src === 'midi')) { if (src === 'midi' && !store.d.settings.midisound) playNote(m, { dur: .4, vel: .5 }); note(m); } });
  addEventListener('pagehide', store); document.addEventListener('visibilitychange', hidden); if (input.mode === 'midi') input.startMidi().catch(() => {});
  $('[data-x]').onclick = $('[data-fin]').onclick = quit; $('[data-head]').onclick = () => head(o, (r) => { Object.assign(o, r); draw(); }, 'Übernehmen');
  $('[data-undo]').onclick = () => { const u = undo.pop(); if (u) { [o.src, s.at] = JSON.parse(u); draw(); } };
  $$('[data-h]').forEach((b) => (b.onclick = () => { s.hand = b.dataset.h; s.chord = false; board(); draw(); }));
  $$('[data-d]').forEach((b) => (b.onclick = () => { s.d = +b.dataset.d; s.dot = s.tri = false; draw(); }));
  $('[data-dot]').onclick = () => { s.dot = !s.dot; s.tri = false; draw(); }; $('[data-tri]').onclick = () => { s.tri = !s.tri; s.dot = false; draw(); };
  $('[data-ch]').onclick = () => { if (!s.chord && !ev()[at() - 1]?.[1].length) return toast('Spiel zuerst einen Ton, dann kommen die anderen dazu.'); s.chord = !s.chord; draw(); };
  $('[data-rest]').onclick = () => put([]); $('[data-l]').onclick = () => { s.at[s.hand]--; s.chord = false; hear(); draw(); }; $('[data-r]').onclick = () => { s.at[s.hand]++; s.chord = false; hear(); draw(); };
  $('[data-fix]').onclick = () => { keep(); ev()[at() - 1][0] = len(); draw(); };
  $('[data-tie]').onclick = () => { keep(); const e = ev()[at() - 1]; e[0] = grid(e[0] + len()); hear(); draw(); };
  $('[data-del]').onclick = () => { keep(); ev().splice(at() - 1, 1); s.at[s.hand]--; s.chord = false; draw(); };
  $('[data-rep]').onclick = () => { const i = lastBar(ev(), at(), L()); if (i < 0) return; keep(); const c = ev().slice(i, at()).map(([d, m]) => [d, [...m]]); ev().splice(at(), 0, ...c); s.at[s.hand] += c.length; draw(); };
  $$('[data-o]').forEach((b) => (b.onclick = () => { s.base[s.hand] = Math.max(21, Math.min(88, s.base[s.hand] + 12 * b.dataset.o)); board(); }));
  $('[data-play]').onclick = () => {
    if (playing) return stop(); const from = Math.floor(sum(ev().slice(0, Math.max(0, at() - 1))) / L() + EPS) * L(), end = comp.end, a0 = at() >= ev().length && from > 0 ? Math.max(0, from - 3 * L()) : from, q = 60 / o.bpm, t0 = now() + .1;
    comp.notes.filter((n) => !n.tied && n.t >= a0 - EPS).forEach((n) => playNote(n.midi, { t: t0 + (n.t - a0) * q, dur: (n.full || n.dur) * q * .95, vel: n.hand === 'r' ? .68 : .46 })); playing = setTimeout(stop, (end - a0) * q * 1000 + 300);
  };
  // Tippen aufs Notenblatt: nächste Note dieser Hand ansteuern
  $('.edc').onpointerdown = (e) => {
    const r = e.target.getBoundingClientRect(), x = e.clientX - r.left, h = e.clientY - r.top < r.height / 2 ? 'r' : 'l', X = xScale(comp, view, view.sp), [a, b] = view.only, v = comp.voices[0].bars; let t = 0, best = -1, far = 44;
    o.src[h].forEach(([d], i) => { if (t >= v[a].start - EPS && t < v[b].start + v[b].len - EPS && Math.abs(X(t) - x) < far) { far = Math.abs(X(t) - x); best = i; } t += d; });
    if (h !== s.hand) { s.hand = h; s.chord = false; board(); } if (best >= 0) { s.at[h] = best + 1; s.chord = false; hear(); } draw();
  };
  board(); draw();
}
