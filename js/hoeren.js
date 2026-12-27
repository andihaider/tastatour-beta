// Aus einer Klavieraufnahme Noten machen: Datei lesen, Töne heraushören (ohr.js), Takt finden (takt.js), prüfen, übernehmen.
// Alles passiert auf dem Gerät. Die Modelle in modell/ werden erst geholt, wenn die erste Aufnahme kommt, und dann behalten.
import { SR, parts, join } from './transkun.js';
import { plan, lay, level, METERS, setMeter, moveOne, clock } from './takt.js';
import { write } from './midi.js';
import { played } from './arrange.js';
import { prepare, nameP, stepOf } from './theory.js';
import { drawScore, fit, layout, headWidth, xScale, lowest, COL } from './draw.js';
import { hue, veil } from './look.js';
import { audio, now, playNote, stopAll } from './audio.js';
import { input } from './input.js';
import { store } from './store.js';
import { keepDraft } from './original.js';
import { icon, esc, onLeave, wake, sheet, toast } from './ui.js';

const fail = (t) => Object.assign(new Error(t), { user: t }), MAX = 12 * 60, MOBIL = () => /iPhone|iPad|Android|Mobile/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
export const isAudio = (f) => !/\.(mid|midi|kar|json|xml|musicxml|mxl|pdf)$/i.test(f.name) && ((/^(audio|video)\//.test(f.type) && !/midi/.test(f.type)) || /\.(mp3|m4a|m4b|aac|wav|aiff?|aifc|ogg|oga|opus|flac|caf|webm|mp4|mov|3gp|wma)$/i.test(f.name));
/** Länge in Sekunden, ohne die ganze Datei zu entpacken. 0: unbekannt */
const dauer = (file) => new Promise((ok) => { let u = null; const a = document.createElement('audio'), end = (v) => { clearTimeout(t); a.onloadedmetadata = a.onerror = null; a.removeAttribute('src'); if (u) URL.revokeObjectURL(u); ok(Number.isFinite(v) ? v : 0); }, t = setTimeout(end, 4000, 0); a.preload = 'metadata'; a.onloadedmetadata = () => end(a.duration); a.onerror = () => end(0); u = URL.createObjectURL(file); a.src = u; });
export async function decode(file) {
  if (file.size > 3e8) throw fail('Die Datei ist zu groß. Speichere die Aufnahme als MP3 oder schneid sie kürzer.'); if ((await dauer(file)) > MAX) throw fail(`Die Aufnahme ist länger als ${MAX / 60} Minuten. Schneid sie zuerst kürzer.`); let b; const buf = await file.arrayBuffer();
  try { b = await new OfflineAudioContext(2, 1, SR).decodeAudioData(buf); } catch { throw fail('Dieses Tonformat kann dein Gerät nicht lesen. Nimm am besten MP3, M4A oder WAV.'); }
  if (b.duration < 2) throw fail('Die Aufnahme ist zu kurz.'); if (b.duration > MAX) throw fail(`Die Aufnahme ist länger als ${MAX / 60} Minuten. Schneid sie zuerst kürzer.`); return b;
}

// ——— Modelle holen und behalten
export const PLACE = 'modell-1', SIZE = { 'body.bin': 28856320, 'body16.onnx': 996265, 'body32.onnx': 1014911, 'score.onnx': 2280868, 'heads.onnx': 1733106, 'takt.onnx': 7119176, 'ort/ort.webgpu.min.mjs': 70742, 'ort/ort-wasm-simd-threaded.asyncify.mjs': 53457, 'ort/ort-wasm-simd-threaded.asyncify.wasm': 28747738, 'ort/ort.wasm.min.mjs': 53725, 'ort/ort-wasm-simd-threaded.mjs': 24738, 'ort/ort-wasm-simd-threaded.wasm': 14848852 };
const base = new URL('../modell/', import.meta.url), url = (p) => new URL(p, base).href, shop = () => (self.caches ? caches.open(PLACE).catch(() => null) : Promise.resolve(null));
export const need = (gpu, f16) => (gpu ? { wasm: 'ort/ort-wasm-simd-threaded.asyncify.wasm', a: 'ort/ort.webgpu.min.mjs', b: 'ort/ort-wasm-simd-threaded.asyncify.mjs', bin: 'body.bin', [f16 ? 'body16' : 'body32']: f16 ? 'body16.onnx' : 'body32.onnx' } : { wasm: 'ort/ort-wasm-simd-threaded.wasm', a: 'ort/ort.wasm.min.mjs', b: 'ort/ort-wasm-simd-threaded.mjs', bin: 'body.bin', body32: 'body32.onnx' });
const REST = { score: 'score.onnx', heads: 'heads.onnx', takt: 'takt.onnx' };
/** Wie viele Bytes fehlen noch auf diesem Gerät? */
export async function missing(list) { const c = await shop(); let n = 0; for (const p of Object.values(list)) if (!(await c?.match(url(p)))) n += SIZE[p]; return n; }
async function fetchAll(list, tell, dead) {
  const c = await shop(), out = {}, todo = []; let got = 0, all = 0;
  for (const [k, p] of Object.entries(list)) { const r = await c?.match(url(p)), b = r && await r.arrayBuffer(); if (b?.byteLength === SIZE[p]) out[k] = b; else { todo.push([k, p]); all += SIZE[p]; } }
  for (const [k, p] of todo) {
    let r; try { r = await fetch(url(p)); } catch { throw fail('Ich komme gerade nicht ins Internet. Beim ersten Mal brauche ich eine Verbindung.'); } if (!r.ok) throw fail('Das Laden klappt gerade nicht. Versuch es später noch einmal.');
    const buf = new Uint8Array(SIZE[p]); let at = 0; const rd = r.body.getReader();
    try { for (;;) { const { done, value } = await rd.read(); if (done) break; if (dead()) { rd.cancel(); throw fail(''); } if (at + value.length > buf.length) throw 0; buf.set(value, at); at += value.length; got += value.length; tell(got / all, all); } } catch (e) { if (e?.user !== undefined) throw e; at = -1; }
    if (at !== buf.length) throw fail('Das Laden wurde unterbrochen. Versuch es noch einmal.');
    try { await c?.put(url(p), new Response(buf, { headers: { 'content-type': /mjs$/.test(p) ? 'text/javascript' : /wasm$/.test(p) ? 'application/wasm' : 'application/octet-stream' } })); } catch { /* kein Platz: dann eben beim nächsten Mal wieder */ } out[k] = buf.buffer;
  }
  return out;
}
const card = async () => { try { const a = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' }); return a ? { f16: a.features.has('shader-f16') } : null; } catch { return null; } };

// ——— Heraushören
function helper(set, ch) {
  const w = new Worker(new URL('./ohr.js', import.meta.url), { type: 'module' }); let wait = null; w.onmessage = ({ data }) => { const q = wait; wait = null; data.error ? q?.[1](new Error(data.error)) : q?.[0](data); }; w.onerror = (e) => { e.preventDefault?.(); const q = wait; wait = null; q?.[1](new Error(e.message || 'Worker')); };
  const ask = (m) => new Promise((ok, no) => { wait = [ok, no]; w.postMessage(m); }); return { ask, ready: ask({ start: set }).then(() => w.postMessage({ ch })), end: () => { w.terminate(); wait?.[1](new Error('Ende')); wait = null; } };
}
/** b: AudioBuffer. tell({ step, part, all, notes }) meldet den Fortschritt. dead() → abbrechen. Ergebnis { notes, net, gpu } */
export async function hear(b, tell, dead = () => false, force) {
  const ch = Array.from({ length: Math.min(2, b.numberOfChannels) }, (_, i) => b.getChannelData(i)), all = parts(b.length), segs = Array(all).fill(undefined); let gpu = force === 'cpu' ? null : await card(), crew = [], net = null, tries = 0;
  const close = () => { crew.forEach((h) => h.end()); crew = []; };
  try {
    for (;;) try {
      const files = await fetchAll({ ...need(!!gpu, gpu?.f16), ...REST }, (part, size) => tell({ step: 'laden', part, size }), dead); if (dead()) throw fail(''); tell({ step: 'start' });
      const n = gpu || MOBIL() || (navigator.hardwareConcurrency || 2) < 4 ? 1 : 2; crew = Array.from({ length: n }, () => helper({ gpu: !!gpu, f16: !!gpu?.f16, files }, ch)); await Promise.all(crew.map((h) => h.ready));
      const todo = segs.map((s, i) => (s === undefined ? i : -1)).filter((i) => i >= 0), t0 = now(), first = todo.length; let done = 0;
      const show = () => { let k = 0; while (k < all && segs[k] !== undefined) k++; tell({ step: 'hören', part: 1 - (first - done) / all, left: done > 1 ? ((now() - t0) / done) * (first - done) : null, notes: k ? join(segs.slice(0, k)).filter((x) => x.m > 0) : [] }); };
      show(); await Promise.all(crew.map(async (h) => { while (todo.length) { if (dead()) throw fail(''); const i = todo.shift(); segs[i] = (await h.ask({ n: i })).r || null; done++; show(); } }));
      if (dead()) throw fail(''); tell({ step: 'takt' }); const raw = join(segs), notes = raw.filter((x) => x.m > 0); if (notes.length < 8) throw fail('Ich höre in dieser Aufnahme kaum Klaviertöne. Am besten klappt es, wenn nur ein Klavier spielt.');
      net = (await crew[0].ask({ takt: true })).takt; const r = await crew[0].ask({ clean: notes }); return { notes: r.clean, net, other: r.other, gpu: !!gpu };
    } catch (e) { close(); if (e?.user !== undefined || dead()) throw e; if (gpu) { gpu = null; continue; } if (tries++) throw fail('Das hat dieses Gerät nicht geschafft. Mach andere Apps zu und versuch es noch einmal.'); }
  } finally { close(); }
}

// ——— Seite
const time = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, MB = (n) => `${Math.max(1, Math.round(n / 1e6))} MB`, nice = (n) => n.replace(/\.[a-z]\w{1,4}$/i, '').replace(/[_\s]+/g, ' ').trim().slice(0, 80) || 'Aufnahme';
const rest = (s) => (s === null || s === undefined ? '' : s < 50 ? 'Noch weniger als eine Minute' : `Noch etwa ${Math.round(s / 60) < 2 ? 'eine Minute' : Math.round(s / 60) + ' Minuten'}`);
/** Ein Klavier mit dem Mikrofon aufnehmen, danach wie eine Datei behandeln */
export function recordPage(root, exit, save) {
  root.innerHTML = `<header class="top"><button class="ic" data-x aria-label="Zurück">${icon('back')}</button><button class="tt" tabindex="-1"><strong>Klavier aufnehmen</strong><small>Danach schreibe ich die Noten auf</small></button></header><div class="step ho"><canvas class="ho-r" aria-hidden="true"></canvas><div class="txt ho-w" aria-live="polite"><h2>Bereit?</h2><p>Leg das Handy nah ans Klavier oder an den Lautsprecher. Im Zimmer soll es ruhig sein.</p></div><p class="ho-c" aria-hidden="true">0:00</p><div class="foot"><button class="btn" data-r>Aufnahme starten</button></div></div>`;
  const q = (x) => root.querySelector(x), cv = q('.ho-r'), say = (h, p) => { q('h2').textContent = h; q('.ho-w p').textContent = p; }, LV = []; let rec = null, t0 = 0, gone = false, an = null, node = null, loud = 0, ends = false;
  const quiet = () => { try { node?.disconnect(); } catch { /* schon getrennt */ } node = an = null; if (input.mode !== 'mic') input.stopMic(); wake(false); }, drop = () => { gone = true; if (rec && rec.state !== 'inactive') rec.stop(); quiet(); };
  onLeave(drop); q('[data-x]').onclick = () => { drop(); exit(); };
  const frame = () => { if (!cv.isConnected || !an) return; requestAnimationFrame(frame); input.lastActive = now(); const b = new Float32Array(an.fftSize); an.getFloatTimeDomainData(b); let m = 0; for (const v of b) m = Math.max(m, Math.abs(v)); loud = Math.max(loud, m); const s = now() - t0; if (s * 20 > LV.length) LV.push(m); q('.ho-c').textContent = time(s); const { ctx, w, h } = fit(cv), n = Math.floor(w / 4), l = LV.slice(-n); ctx.fillStyle = hue('#a9c9a4'); l.forEach((v, i) => { const z = Math.max(1, Math.min(1, Math.sqrt(v) * 1.1) * h * .44); ctx.fillRect(i * 4, h / 2 - z, 3, z * 2); }); if (s > 6 && loud < .01 && !ends) { ends = true; say('Ich höre fast nichts', 'Geh näher ans Klavier oder dreh lauter.'); } if (s > MAX - 2) stop(); };
  const stop = () => { if (rec?.state === 'recording') { rec.stop(); q('[data-r]').disabled = true; } };
  q('[data-r]').onclick = async () => {
    if (rec) return stop(); q('[data-r]').disabled = true; audio();
    try { if (!window.MediaRecorder) throw 0; await input.startMic(); if (gone) return quiet(); const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'].find((t) => MediaRecorder.isTypeSupported(t)), parts = []; rec = new MediaRecorder(input.stream(), { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 192000 }); rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
      rec.onstop = async () => { if (gone) return; const s = now() - t0; quiet(); if (s < 3) { rec = null; q('[data-r]').disabled = false; q('[data-r]').textContent = 'Aufnahme starten'; LV.length = 0; return say('Das war zu kurz', 'Nimm wenigstens ein paar Sekunden auf.'); } const d = new Date(), f = new File(parts, `Aufnahme vom ${d.getDate()}.${d.getMonth() + 1}.`, { type: rec.mimeType }), id = await keepDraft(store.me, f); /* Erst sichern, dann rechnen: So geht nichts verloren, wenn danach etwas schiefgeht */ if (gone) return; hearPage(root, exit, f, (o, t) => save(o, { ...t, draft: id }), true, null, !!id); };
      const c = audio(); an = c.createAnalyser(); an.fftSize = 2048; node = c.createMediaStreamSource(input.stream()); node.connect(an); rec.start(1000); t0 = now(); wake(true); say('Ich nehme auf', 'Spiel oder lass das Lied laufen. Tipp auf „Fertig“, wenn es aus ist.'); q('[data-r]').textContent = 'Fertig'; frame();
    } catch { rec = null; quiet(); if (cv.isConnected) say('Ich darf nicht mithören', 'Erlaube das Mikrofon in den Einstellungen des Browsers und versuch es noch einmal.'); } q('[data-r]') && (q('[data-r]').disabled = false);
  };
}
/** save(stück, { file, notes, p, other }) legt das fertige Stück ab. old: ein schon gespeichertes Stück noch einmal prüfen, { id, title, notes, p, other }. go: gleich loslegen, ohne nachzufragen (nur wenn nichts zu laden ist) */
export function hearPage(root, exit, file, save, own, old, safe) {
  let dead = false, buf = null, off = () => {}; const q = (x) => root.querySelector(x), id = old?.id || 'own-' + Date.now().toString(36), keep = setInterval(() => (input.lastActive = now()), 5000), end = () => { dead = true; off(); clearInterval(keep); };
  onLeave(end); const leave = () => { end(); exit(); };
  const shell = (html, title, sub = '') => { root.innerHTML = `<header class="top"><button class="ic" data-x aria-label="Zurück">${icon('back')}</button><button class="tt" data-l><strong>${esc(title)}</strong><small>${sub}</small></button></header>${html}`; q('[data-x]').onclick = leave; };
  let last = null;
  const sorry = (t) => { if (!root.isConnected) return; shell(`<div class="step"><div class="txt big"><h2>Das hat nicht geklappt</h2><p>${esc(t)}</p>${safe ? '<p class="cap">Deine Aufnahme ist gesichert. Du findest sie unter Lieder.</p>' : ''}</div><div class="foot col"><button class="btn" data-n>Noch einmal versuchen</button><button class="btn ghost" data-b>Zurück</button></div></div>`, nice(file.name)); q('[data-b]').onclick = leave; q('[data-n]').onclick = () => last(); };
  const open = async () => {
    last = open;
    shell('<div class="step"><div class="txt big"><h2>Ich öffne die Aufnahme</h2><p>Einen Moment.</p></div></div>', nice(file.name));
    try { buf = await decode(file); } catch (e) { return sorry(e.user || 'Diese Datei konnte ich nicht öffnen.'); } if (dead) return; if (old) return check(old.notes, old.p, old.other);
    const g = await card(), miss = await missing({ ...need(!!g, g?.f16), ...REST }), min = Math.max(1, Math.round((buf.duration / 8) * (g ? (MOBIL() ? 3 : 1.2) : MOBIL() ? 14 : 5) / 60)); if (dead) return; if (own && !miss) return work();
    shell(`<div class="step ho"><div class="txt big"><h2>Soll ich die Noten aufschreiben?</h2><p>Ich höre mir die Aufnahme an und schreibe jeden Ton auf. Am besten klappt das, wenn nur ein Klavier spielt. Gesang, Schlagzeug und andere Instrumente bringen mich durcheinander.</p><p class="cap">${min < 2 ? 'Das dauert ungefähr eine Minute.' : `Das dauert ungefähr ${min} Minuten.`} Lass die App dabei offen.${miss ? ` Beim ersten Mal lade ich ${MB(miss)} dazu, danach geht es ohne Internet.` : ''} Die Aufnahme bleibt auf deinem Gerät.</p></div><div class="foot"><button class="btn" data-g>Noten aufschreiben</button></div></div>`, nice(file.name), time(buf.duration)); q('[data-g]').onclick = work;
  };
  const work = async () => {
    last = work;
    audio(); wake(true); let got = [], st = { step: 'start' };
    shell('<div class="step ho"><canvas class="ho-r" role="img" aria-label="Bisher gehörte Töne"></canvas><div class="txt ho-w" aria-live="polite"><h2></h2><p></p></div><div class="meter"><i></i></div><div class="foot"><button class="btn ghost" data-b>Abbrechen</button></div></div>', nice(file.name), time(buf.duration)); q('[data-b]').onclick = leave;
    // Wellenbild als Hintergrund, gehörte Töne darüber
    const cv = q('.ho-r'), d = buf.getChannelData(0), W = 240, env = Array.from({ length: W }, (_, i) => { let m = 0; const a = Math.floor((i * d.length) / W), b = Math.floor(((i + 1) * d.length) / W); for (let k = a; k < b; k += 37) m = Math.max(m, Math.abs(d[k])); return m; }), top = Math.max(.01, ...env);
    const draw = () => { if (!cv.isConnected) return; const { ctx, w, h } = fit(cv), D = buf.duration; ctx.fillStyle = hue('#ddd3c0'); env.forEach((e, i) => { const z = (e / top) * h * .42; ctx.fillRect((i * w) / W, h / 2 - z, Math.max(1, w / W - 1), z * 2 + 1); }); const rh = Math.max(2, h / 80); for (const n of got) { ctx.fillStyle = hue(n.m < 60 ? '#86b8de' : '#ec9f6e'); ctx.fillRect((n.on / D) * w, h - ((n.m - 21) / 87) * (h - 8) - 4, Math.max(2, ((n.off - n.on) / D) * w), rh); } if (st.step === 'hören') { ctx.fillStyle = hue('#24352c'); ctx.fillRect(Math.min(w - 2, st.part * w), 0, 2, h); } };
    const tell = (s) => { if (dead || !cv.isConnected) return; st = s; if (s.notes) got = s.notes; const [h, p, v] = { laden: ['Ich hole mein Gehör', `Einmalig ${MB(s.size || 0)}. Das behalte ich für das nächste Mal.`, s.part], start: ['Ich mache mich bereit', 'Gleich geht es los.', 0], hören: ['Ich höre zu', [got.length ? `${got.length} Töne bisher.` : '', rest(s.left)].filter(Boolean).join(' ') || 'Der Anfang dauert etwas länger.', s.part], takt: ['Ich zähle den Takt', 'Gleich fertig.', 1] }[s.step]; if (q('h2').textContent !== h) q('h2').textContent = h; q('.ho-w p').textContent = p; q('.meter i').style.width = `${Math.round((v || 0) * 100)}%`; draw(); };
    const ro = new ResizeObserver(draw); ro.observe(cv); tell(st);
    try { const r = await hear(buf, tell, () => dead); if (dead) return; const p = plan(r.notes, r.net); if (!p) throw fail('Ich finde in dieser Aufnahme keinen Takt.'); check(r.notes, p, r.other); } catch (e) { if (!dead) { console.warn(e); sorry(e.user || 'Beim Aufschreiben ist etwas schiefgegangen. Versuch es noch einmal.'); } } finally { ro.disconnect(); wake(false); }
  };
  // Prüfen: Aufnahme und Noten an derselben Stelle vergleichen, Fehler antippen
  function check(notes, p, other) {
    let title = old?.title || nice(file.name), song, comp, ck, dur = [], pos = Math.max(0, notes[0].on - .4), run = null, mode = 'noten', timer = 0, sel = null, view = null, unsure = -1; const undo = []; let fresh = !old; const END = Math.min(buf.duration, Math.max(...notes.map((n) => n.off)) + .5);
    const make = () => {
      song = write(lay(notes, p), title, { id, title, by: 'Aus einer Aufnahme' }); comp = prepare(song); ck = clock(p, Math.min(...notes.map((n) => n.on))); const by = new Map(); notes.forEach((n) => (by.get(n.m) || by.set(n.m, []).get(n.m)).push(n));
      dur = played(song).map((n) => { const a = ck.sec(n.t), z = ck.sec(n.t + n.d), src = (by.get(n.m) || []).reduce((b, x) => (!b || Math.abs(x.on - a) < Math.abs(b.on - a) ? x : b), null); return { ...n, a, z, src }; }).sort((x, y) => x.a - y.a);
    };
    make();
    shell(`<div class="step ho"><canvas class="ho-s" aria-label="Notenblatt. Tipp auf eine Note, um sie zu ändern"></canvas><p class="ho-t" aria-live="polite"></p><label class="ho-p"><span></span><input type="range" min="0" max="${Math.ceil(END * 10)}" aria-label="Stelle in der Aufnahme"><span>${time(END)}</span></label>
      <div class="ho-m"><div class="seg" role="group" aria-label="Was du hörst"><button data-m="original">Aufnahme</button><button data-m="noten">Noten</button><button data-m="beides">Beides</button></div></div>
      <div class="ho-b"><button class="btn ghost" data-tk></button><button class="btn ghost" data-un></button><button class="ic" data-z aria-label="Rückgängig"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5L4 9l4 4M4 9h10a5.500 5.500 0 010 11h-3"/></svg></button></div>
      <div class="foot row"><button class="btn ghost" data-p></button><button class="btn" data-ok>Übernehmen</button></div></div>`, title, 'Antippen zum Umbenennen');
    const cv = q('.ho-s'), range = q('.ho-p input'), at = () => (run ? now() - run.t0 : pos), say = (t) => (q('.ho-t').textContent = t), odd = () => dur.filter((n) => n.src?.u);
    const face = () => { root.querySelectorAll('[data-m]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === mode)); q('[data-p]').textContent = run ? 'Stopp' : 'Anhören'; q('[data-tk]').textContent = `${song.meter.join('/')}, Tempo ${song.bpm}`; const n = odd().length; q('[data-un]').hidden = !n; q('[data-un]').textContent = n === 1 ? '1 Ton unsicher' : `${n} Töne unsicher`; q('[data-z]').disabled = !undo.length; };
    const hint = () => say(other > .12 ? 'Hier klingt wohl mehr als ein Klavier. Prüf die Noten genau, mir können Töne fehlen.' : song.rough ? 'Hier wurde sehr frei gespielt. Vergleich den Rhythmus mit der Aufnahme.' : 'Hör beides an. Stimmt ein Ton nicht, tipp ihn an.');
    const halt = () => { if (!run) return; pos = Math.max(0, Math.min(END, at())); clearInterval(timer); try { run.g.gain.setTargetAtTime(0, run.ctx.currentTime, .02); run.src.stop(run.ctx.currentTime + .12); } catch { /* schon zu Ende */ } stopAll(); run = null; wake(false); };
    const stop = () => { halt(); if (root.isConnected) face(); };
    // Die Aufnahme läuft immer mit, nur die Lautstärke wechselt: so bleibt beim Umschalten die Stelle gleich
    const LOUD = { original: 1, noten: 0, beides: .55 }, go = () => { halt(); const ctx = audio(), src = ctx.createBufferSource(), g = ctx.createGain(); if (pos > END - .3) pos = 0; src.buffer = buf; g.gain.value = LOUD[mode]; src.connect(g); g.connect(ctx.destination); src.start(ctx.currentTime + .08, pos); run = { ctx, src, g, t0: now() + .08 - pos, i: dur.findIndex((n) => n.a >= pos - .02) }; if (run.i < 0) run.i = dur.length; wake(true); timer = setInterval(feed, 60); feed(); face(); };
    const feed = () => { if (!run) return; if (!cv.isConnected || document.hidden) return stop(); const t = at(); if (t > END) { stop(); pos = 0; return; } while (run.i < dur.length && dur[run.i].a < t + .3) { const n = dur[run.i++]; if (mode !== 'original') playNote(n.m, { t: run.t0 + n.a, dur: Math.max(.12, n.z - n.a), vel: Math.max(.2, Math.min(1, (n.src?.v || 70) / 115)) }); } };
    const X = () => xScale(comp, view, view.sp), Y = (n, h) => { const L = layout(h, 'b', false); return L.base[n.hand] - ((stepOf(n.p) - lowest[n.hand]) * L.sp) / 2; };
    const frame = () => {
      if (!cv.isConnected) return; requestAnimationFrame(frame); const { ctx, w: W, h: H } = fit(cv); if (!W || !H) return; const Z = Math.max(1, Math.min(1.35, H / 330)), w = W / Z, h = H / Z; ctx.scale(Z, Z); const { sp } = layout(h, 'b', false), t = at(), b = ck.pos(t), x0 = headWidth(sp, song.key) + Math.max(sp * 2, w * .22); view = { hands: 'b', names: false, fingers: false, pos: b, px: Math.max(38, Math.min(110, 46 * Math.max(1, song.bpm < 70 ? 1.7 : 1))), x0, key: song.key, sp, Z, H: h, state: (n) => (run && b >= n.t - .03 && b < n.t + n.dur ? COL.ok : null) };
      ctx.fillStyle = veil(.3); ctx.fillRect(x0 - 11, 0, 22, h); drawScore(ctx, w, h, comp, view); const x = X();
      // Unsichere Töne und der angetippte bekommen einen Ring
      const at0 = ck.pos(t) - x0 / view.px - 1, at1 = b + (w - x0) / view.px + 1; for (const n of comp.notes) { if (n.t < at0 || n.t > at1) continue; const s = sel && sel.m === n.midi && Math.abs(sel.t - n.t) < .01, u = dur.some((k) => k.src?.u && k.m === n.midi && Math.abs(k.t - n.t) < .01); if (!s && !u) continue; const px = x(n.t); if (px < headWidth(sp, song.key)) continue; ctx.lineWidth = s ? 3 : 2; ctx.strokeStyle = hue(s ? '#24352c' : '#566457'); ctx.setLineDash(s ? [] : [4, 3]); ctx.beginPath(); ctx.arc(px, Y(n, h), sp * 1.35, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
      if (document.activeElement !== range || run) range.value = Math.round(t * 10); q('.ho-p span').textContent = time(Math.max(0, t));
    };
    const change = (f) => { const t = at(), was = [notes.map((n) => ({ ...n })), p]; if (f() === false) return false; const live = !!run; undo.push(was); if (undo.length > 60) undo.shift(); halt(); try { make(); } catch { [notes, p] = undo.pop(); make(); toast('Das geht hier nicht.'); } pos = Math.max(0, Math.min(END, t)); sel = null; face(); if (live) go(); };
    const pick = (n) => {
      halt(); face(); sel = n; pos = Math.max(0, n.a); playNote(n.m, { dur: .6, vel: .6 }); const s = n.src; if (!s) return;
      sheet(`<h2>${nameP(n.p)}, ${n.h === 'r' ? 'rechte' : 'linke'} Hand</h2>${s.u ? '<p class="cap">Hier war ich mir nicht sicher. Vielleicht klingt nur ein anderer Ton mit.</p>' : ''}<div class="row"><button class="btn ghost" data-lo>Tiefer</button><button class="btn ghost" data-hi>Höher</button></div><div class="row"><button class="btn ghost" data-h>${n.h === 'r' ? 'Links' : 'Rechts'} spielen</button><button class="btn ghost" data-d>Ton löschen</button></div><div class="row"><button class="btn" data-k>${s.u ? 'Stimmt so' : 'Passt'}</button></div>`, (d, close) => {
        const on = (k, f) => (d.querySelector(k).onclick = () => { close(); change(f); if (k === '[data-lo]' || k === '[data-hi]') playNote(s.m, { dur: .6, vel: .6 }); });
        on('[data-lo]', () => { if (s.m < 22) return false; s.m--; s.u = false; }); on('[data-hi]', () => { if (s.m > 107) return false; s.m++; s.u = false; }); on('[data-h]', () => { s.fh = n.h === 'r' ? 'l' : 'r'; }); on('[data-d]', () => { if (notes.length < 9) return false; notes = notes.filter((x) => x !== s); }); d.querySelector('[data-k]').onclick = () => { s.u = false; fresh = true; close(); face(); }; d.addEventListener('close', () => { if (sel === n) sel = null; });
      });
    };
    // Ziehen verschiebt, Tippen wählt den nächsten Ton
    let drag = null; cv.onpointerdown = (e) => { drag = { x: e.clientX, y: e.clientY, pos: at(), far: false, run: !!run }; cv.setPointerCapture?.(e.pointerId); };
    cv.onpointermove = (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (!drag.far && Math.hypot(dx, e.clientY - drag.y) < 8) return; if (!drag.far) { drag.far = true; halt(); face(); } pos = Math.max(0, Math.min(END, ck.sec(ck.pos(drag.pos) - dx / view.px / view.Z))); };
    cv.onpointerup = (e) => { const d = drag; drag = null; if (!d || d.far || !view) return; const r = cv.getBoundingClientRect(), mx = (e.clientX - r.left) / view.Z, my = (e.clientY - r.top) / view.Z, x = X(); let best = null; for (const n of comp.notes) { const l = Math.hypot(x(n.t) - mx, Y(n, view.H) - my); if (l < 26 && (!best || l < best.l)) best = { l, n }; } const n = best && dur.find((k) => k.m === best.n.midi && best.n.t >= k.t - .01 && best.n.t < k.t + k.d - .001); if (n) pick(n); };
    cv.onpointercancel = () => (drag = null);
    range.oninput = () => { halt(); face(); pos = range.value / 10; }; root.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => { mode = b.dataset.m; if (run) { run.g.gain.setTargetAtTime(LOUD[mode], run.ctx.currentTime, .03); if (mode === 'original') stopAll(); else run.i = Math.max(0, dur.findIndex((n) => n.a >= at() + .02)); } face(); if (!run) go(); }));
    q('[data-p]').onclick = () => (run ? stop() : go()); q('[data-z]').onclick = () => { const live = !!run, t = at(); halt(); [notes, p] = undo.pop(); make(); pos = t; face(); if (live) go(); };
    q('[data-un]').onclick = () => { const l = odd(); if (!l.length) return; const t = at() + (unsure < 0 ? -.05 : .02), n = l.find((x) => x.a > t) || l[0]; unsure = 1; pick(n); };
    q('[data-l]').onclick = () => { stop(); sheet(`<h2>Wie heißt das Stück?</h2><label class="f">Titel<input maxlength="60" autocomplete="off" value="${esc(title)}"></label><div class="row"><button class="btn" data-k>Fertig</button></div>`, (d, close) => { const i = d.querySelector('input'), ok = () => { fresh = true; title = i.value.trim() || title; song.title = title; q('[data-l] strong').textContent = title; close(); }; d.querySelector('[data-k]').onclick = ok; i.onkeydown = (e) => e.key === 'Enter' && ok(); }); };
    q('[data-tk]').onclick = () => sheet('<h2>Takt anpassen</h2><p class="cap">Zähl bei der Aufnahme mit. Liegt die Eins nicht am Taktanfang, schieb sie weiter.</p><div class="ho-k"></div>', (d) => {
      const box = d.querySelector('.ho-k'), paint = () => {
        box.innerHTML = `<div class="seg" role="group" aria-label="Taktart">${METERS(p).map((m) => `<button data-t="${m}" aria-pressed="${m[0] === p.num && m[1] === p.den}">${m.join('/')}</button>`).join('')}</div><div class="row"><button class="btn ghost" data-one>Eins einen Schlag weiter</button></div><div class="row"><button class="btn ghost" data-slow>Tempo halb</button><button class="btn ghost" data-fast>Tempo doppelt</button></div><p class="cap">Jetzt: ${song.meter.join('/')} Takt, Tempo ${song.bpm}, ${song.bars.length} Takte</p>`;
        box.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { change(() => { p = setMeter(p, b.dataset.t.split(',').map(Number)); }); paint(); })); box.querySelector('[data-one]').onclick = () => { change(() => { p = moveOne(p); }); paint(); };
        for (const [k, n] of [['[data-slow]', .5], ['[data-fast]', 2]]) { const l = level(p, n, notes), b = box.querySelector(k); b.disabled = !l; b.onclick = () => { change(() => { p = l; }); paint(); }; }
      }; paint();
    });
    q('[data-ok]').onclick = () => { stop(); end(); save(song, { file, notes, p, other }); }; off = halt; q('[data-x]').onclick = () => { stop(); if (!fresh && !undo.length) return leave(); sheet(`<h2>${old ? 'Änderungen verwerfen?' : 'Noten verwerfen?'}</h2><p>${old ? 'Deine Änderungen sind' : 'Die Noten sind'} noch nicht gespeichert.</p><div class="row"><button class="btn" data-s>Speichern</button><button class="btn ghost" data-n>Verwerfen</button></div>`, (d, close) => { d.querySelector('[data-s]').onclick = () => { close(); q('[data-ok]').click(); }; d.querySelector('[data-n]').onclick = () => { close(); leave(); }; }); };
    face(); hint(); frame(); if (store.d.settings) root.dataset.fertig = notes.length;
  }
  open();
}
