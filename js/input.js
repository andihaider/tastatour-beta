// Eine Eingabe für alles: Mikrofon, USB-/Bluetooth-MIDI oder Tasten auf dem Bildschirm
import { NoteListener, Calib } from './pitch.js';
import { audio, now, playNote, onChime, onBreak, pulse } from './audio.js';
import { store } from './store.js';
import { pcOf } from './theory.js';

let starting = null, lost = false, stream, analyser, source, listener, buf, raf, lastTick = 0, midiAccess;
let quietUntil = 0;           // eigene Töne der App nicht mithören
let want = null;              // { midis, left:Set, hit, wrong, part }
onChime((sec) => input.quiet(sec)); onBreak(() => { if (stream) { input.stopMic(); lost = true; input.onLost?.(); } });
const used = new Set(), last = new Map(); // zuletzt gedrückt je Taste: { k: Eingang und Kanal, t }
let beat = 0;
// Gemessener Klang dieses Instruments an diesem Gerät, für alle Spieler hier. Gehört nicht in die Sicherung: Ein anderes Handy hört anders
const KLANG = 'tastatour-klang'; let lehre = null, frage = null, stille = [], hinweis = false;
const klang = () => { try { return JSON.parse(localStorage.getItem(KLANG)); } catch { return null; } };
let offs = [];                // Abstand der letzten klaren Töne zur reinen Stimmung, in Cent
const taps = new Set(), heard = new Set(), feet = new Set();
// Keyboards ohne eigenen Klang: Die App spielt die gedrückten Töne selbst, samt Pedal
const ringing = new Map(), waiting = new Set();
function own(m, vel) { if (!store.d.settings.midisound) return; ringing.get(m)?.stop(); waiting.delete(m); ringing.set(m, playNote(m, { dur: 30, vel: .12 + .88 * vel })); }
function rest(m) { const h = ringing.get(m); if (!h) return; if (input.pedal) return void waiting.add(m); h.stop(); ringing.delete(m); }
function pedal(on) { if (on === input.pedal) return; input.pedal = on; if (!on) { waiting.forEach((m) => { ringing.get(m)?.stop(); ringing.delete(m); }); waiting.clear(); } feet.forEach((f) => f(on, now())); }
export const input = {
  get mode() { return store.d.settings.input; },
  micOn: () => !!stream,
  stream: () => stream,
  lastActive: 0,
  turn: 0,   // zählt jede neue Aufgabe hoch

  startMic() { return stream ? Promise.resolve(true) : (starting ||= this._open().finally(() => (starting = null))); },
  async _open() {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('mic'), { name: 'NotSupportedError' });
    const ctx = audio(); // legt beim ersten Mal „nur abspielen“ fest, darum vor der Umstellung
    try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch { /* nur Safari */ }
    let s;
    try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* nur Safari */ } throw e; }
    if (document.hidden) { s.getTracks().forEach((t) => t.stop()); lost = true; throw new Error('hidden'); }
    stream = s; lost = false; audio(); // iPhones halten den Klang beim Einschalten des Mikrofons manchmal an
    const tr = stream.getAudioTracks()[0]; try { if (tr.getSettings().echoCancellation) await tr.applyConstraints({ echoCancellation: false }); } catch { /* dann eben mit Filter */ }
    const gone = () => { if (stream !== s) return; this.stopMic(); lost = true; this.onLost?.(); };
    tr.onended = gone; tr.onmute = () => setTimeout(() => tr.muted && !document.hidden && gone(), 900);
    try {
    source = ctx.createMediaStreamSource(stream);
    analyser = ctx.createAnalyser(); analyser.fftSize = NoteListener.SIZE;
    source.connect(analyser);
    buf = new Float32Array(NoteListener.SIZE);
    listener = new NoteListener(ctx.sampleRate, store.d.settings.tune);
    listener.octaveFree = !store.d.settings.strict; listener.calibrate(klang()); if (want) listener.expect(want.midis);
    } catch (e) { this.stopMic(); throw e; }
    raf = requestAnimationFrame(tick); this.onFound?.();
    return true;
  },
  stopMic() {
    cancelAnimationFrame(raf);
    source?.disconnect(); stream?.getTracks().forEach((t) => t.stop());
    stream = source = analyser = listener = null;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* nur Safari */ }
  },
  async startMidi() {
    if (!navigator.requestMIDIAccess) throw new Error('midi');
    midiAccess ||= await navigator.requestMIDIAccess();
    const bind = () => midiAccess.inputs.forEach((i) => (i.onmidimessage = ({ data: [s, n, v] }) => {
      // Manche Keyboards senden jeden Ton doppelt, auf zwei Kanälen oder Eingängen
      if ((s & 0xf0) === 0x90 && v > 0) { used.add(i.id); const k = `${i.id}:${s & 15}`, p = last.get(n), t = now(); if (p && p.k !== k && t - p.t < .03) return; last.set(n, { k, t }); }
      if ((s & 0xf0) === 0xb0 && n === 64) return pedal(v >= 64);
      if ((s & 0xf0) === 0x90 && v > 0) { own(n, v / 127); press(n, 'midi', true, v / 127); }
      else if ((s & 0xf0) === 0x80 || (s & 0xf0) === 0x90) { rest(n); press(n, 'midi', false); }
    }));
    midiAccess.onstatechange = (e) => { bind(); if (e?.port?.type === 'input' && e.port.state === 'disconnected' && (used.has(e.port.id) || !midiAccess.inputs.size)) { pedal(false); this.onGone?.(); } }; bind();
    return midiAccess.inputs.size;
  },
  /** Gewählte Eingabe starten; bei Problemen bleibt die Bildschirmtastatur */
  async ensure() {
    try {
      if (this.mode === 'mic') await this.startMic();
      if (this.mode === 'midi' && !(await this.startMidi())) return false;
      return true;
    } catch { return false; }
  },
  /** Bildschirmtaste gedrückt */
  touch(midi) { const h = playNote(midi, { dur: 1.6 }); quietUntil = now() + 0.4; press(midi, 'touch', true); return h; },
  /** Bildschirmtaste losgelassen */
  lift(midi) { heard.forEach((f) => f({ midi, src: 'touch', down: false, level: 0 })); },
  /** Rechtes Pedal am MIDI-Keyboard gerade unten */
  pedal: false,
  onPedal(fn) { feet.add(fn); return () => feet.delete(fn); },
  quiet(sec) { quietUntil = Math.max(quietUntil, now() + sec); },

  /** Auf Töne warten. cb: { hit(t), wrong(midi), part(midi), missing(midi): im Griff nicht gehört, nur Mikrofon }. keep: ein falscher Ton verwirft den Griff nicht (zwei Leute) */
  expect(midis, cb) {
    want = { midis, left: new Set(midis), ...cb }; this.turn++;
    if (listener) { listener.octaveFree = !store.d.settings.strict; listener.expect(midis); }
  },
  /** Einmessen: studyStart, dann je Taste study(m, { ok, daneben }), am Ende studyDone → Zahl der gelernten Tasten */
  studyStart() { lehre = listener ? new Calib(listener.rate, listener.cents) : null; },
  study(m, cb) { frage = m === null ? null : cb; if (m !== null) lehre?.want(m); },
  studyDone() { const r = lehre?.result(), n = r ? Object.keys(r.k).length : 0; lehre = frage = null; if (n > 7) { try { localStorage.setItem(KLANG, JSON.stringify(r)); } catch { /* voll: gilt dann bis zum Schließen */ } listener?.calibrate(r); } return n; },
  klang, eingemessen: () => !!klang(), track() { const t = stream?.getAudioTracks()[0]; return t ? { ...t.getSettings(), deviceId: undefined, groupId: undefined } : null; },
  expecting: () => (want ? [...want.left] : []),
  clear() { want = null; listener?.expect([]); },
  onTap(fn) { taps.add(fn); return () => taps.delete(fn); },
  onHeard(fn) { heard.add(fn); return () => heard.delete(fn); },
  /** Tippen auf die Fläche (Rhythmusübungen) */
  tap(t = now()) { this.lastActive = now(); taps.forEach((f) => f(t, 'touch')); },
};

function press(midi, src, down, vel = null) {
  heard.forEach((f) => f({ midi, src, down, level: down ? 1 : 0 }));
  if (!down) return;
  input.lastActive = now();
  taps.forEach((f) => f(now(), src));
  if (!want) return;
  const strict = store.d.settings.strict, w = want;
  // Erst der genaue Ton, dann die andere Oktave. Dieselbe Taste zweimal zählt nicht für zwei Töne
  const m = w.left.has(midi) ? midi : w.got?.has(midi) ? undefined : [...w.left].find((x) => !strict && pcOf(x) === pcOf(midi));
  if (m === undefined) {
    if (!w.midis.some((x) => pcOf(x) === pcOf(midi))) { if (!w.keep) { w.left = new Set(w.midis); w.vel = w.got = null; } w.wrong?.(midi, src); }
    return;
  }
  w.left.delete(m); (w.got ||= new Set()).add(midi); if (vel !== null) (w.vel ||= new Map()).set(m, vel);
  if (w.left.size) return w.part?.(m);
  want = null; w.hit(now(), src, w.vel);
}

function tick() {
  raf = requestAnimationFrame(tick);
  const t = now(); if (t - beat > 1) { beat = t; pulse(); }
  if (!analyser || t - lastTick < 0.014) return;
  lastTick = t;
  if (t < quietUntil) { listener.usedOnset = listener.onsetT = t; return; }
  analyser.getFloatTimeDomainData(buf);
  if (frage) { const f = frage, ok = lehre.feed(buf, t), s = lehre.r; if (ok) { frage = null; f.ok(); } else if (s?.wrong) f.daneben(s.wrong.midi); else { if (s?.onset) f.seit = t; if (f.seit && lehre.at < 0 && t - f.seit > .5) { f.seit = 0; f.daneben(null); } } return; }
  const r = listener.process(buf, t); laut(r, t); if (r.off !== null) learn(r.off);
  const m = r.mono && r.mono.clarity > 0.9 ? Math.round(r.mono.midi) : null;
  heard.forEach((f) => f({ midi: m, src: 'mic', down: r.onset, level: r.rms }));
  if (r.onset) { input.lastActive = t; taps.forEach((f) => f(t, 'mic')); }
  if (!want) return;
  if (r.hit) { const w = want; want = null; w.hit(r.hit.t, 'mic'); }
  else if (r.wrong) want.wrong?.(r.wrong.midi, 'mic');
  else if (r.missing !== null) want.missing?.(r.missing);
}
/** Läuft nebenbei etwas Lautes? Gemessen wird nur, solange auf Töne gewartet wird und keiner kommt. Ein Hinweis je Sitzung genügt */
function laut(r, t) {
  if (hinweis || !want || r.hit || r.onset || !listener.typ) { if (r.hit || !want) stille = []; return; } stille.push(r.rms); if (stille.length < 420) return;
  const s = stille.sort((a, b) => a - b)[stille.length >> 1]; stille = []; if (s > listener.typ * .22) { hinweis = true; input.onNoise?.(); }
}
/** Verstimmte Klaviere: Liegen mehrere Töne gleich weit daneben, stellt sich die Erkennung darauf ein */
function learn(off) {
  offs.push(off); if (offs.length > 7) offs.shift(); if (offs.length < 3) return;
  const s = [...offs].sort((a, b) => a - b), mid = s[s.length >> 1], c = Math.abs(mid) < 8 ? 0 : Math.max(-40, Math.min(40, Math.round(mid)));
  if (s[s.length - 1] - s[0] > 22 || Math.abs(c - listener.cents) < 6) return;
  store.d.settings.tune = c; store.save(); listener.tune(c);
}
/** Mikrofon nach Sperre, Anruf oder App-Wechsel wieder einschalten. false: braucht einen Fingertipp */
input.wakeUp = async () => { audio(); if (!lost || input.mode !== 'mic') { lost = false; return true; } try { await input.startMic(); lost = false; return true; } catch { return false; } };
document.addEventListener('visibilitychange', () => { if (document.hidden && stream) { input.stopMic(); lost = true; } });
