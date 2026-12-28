// Spielansicht: Noten oben, fallende Töne in der Mitte, Tasten unten
import { GROOVES, playBar } from './band.js';
import { hue, veil } from './look.js';
import { compile, eventsOf, isBlack, nameOf, nameP, chordTones, voicing } from './theory.js';
import { drawScore, fit, xScale, headWidth, COL, textRoom } from './draw.js';
import { textOf } from './texte.js';
import { Keys } from './keys.js';
import { input } from './input.js';
import { now, playNote, click, stopAll, warm, outLag } from './audio.js';
import { store } from './store.js';
import { icon, wake, toast } from './ui.js';
import { answer } from './fx.js';

/** Was der Anschlag verrät: Melodie über der Begleitung, laut und leise wie notiert, gleichmäßig. null: zu wenig gehört */
export function feel(vels, c, hands) {
  if (!vels || vels.length < 12) return null; const avg = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1), of = (h) => vels.filter((x) => x.n.hand === h).map((x) => x.v), mid = avg(vels.map((x) => x.v)), sd = Math.sqrt(avg(vels.map((x) => (x.v - mid) ** 2)));
  if (sd < .012) return null; // Keyboard ohne Anschlagdynamik
  if (hands === 'b') { const r = of('r'), l = of('l'), d = avg(r) - avg(l); if (r.length > 5 && l.length > 5) { if (d < -.03) return { ok: false, t: 'Deine linke Hand war lauter als die Melodie. Spiel links leiser, dann singt die rechte.' }; if (d > .07) return { ok: true, t: 'Die Melodie war schön über der Begleitung zu hören.' }; } }
  const L = vels.filter((x) => x.n.loud !== undefined), hi = L.length ? Math.max(...L.map((x) => x.n.loud)) : 0, lo = L.length ? Math.min(...L.map((x) => x.n.loud)) : 0;
  if (hi - lo > .2) { const f = L.filter((x) => x.n.loud > lo + (hi - lo) * .7).map((x) => x.v), p = L.filter((x) => x.n.loud < lo + (hi - lo) * .3).map((x) => x.v); if (f.length > 3 && p.length > 3) { const d = avg(f) - avg(p); return d > .1 ? { ok: true, t: 'Laut und leise waren deutlich zu unterscheiden.' } : { ok: false, t: d < -.02 ? 'Laut und leise waren vertauscht. Achte auf p und f unter den Noten.' : 'Da geht noch mehr Unterschied: Spiel bei p leiser und bei f kräftiger.' }; } }
  if (hands !== 'b') { const i = vels.slice(1).map((x, k) => Math.abs(x.v - vels[k].v)); if (avg(i) > .16) return { ok: false, t: 'Manche Töne kamen viel lauter als andere. Lass die Finger nah an den Tasten.' }; if (avg(i) < .05) return { ok: true, t: 'Sehr gleichmäßiger Anschlag.' }; }
  return null;
}
/** Haltedauer mit MIDI-Keyboard: list = [{ n: Ton, got, want }] in Sekunden. Kurz gemeinte Töne und Töne im Pedal zählen nicht mit */
export function held(list) {
  const l = (list || []).filter((x) => x.want > .45 && !x.n.art?.includes('!')); if (l.length < 4) return null;
  const short = l.filter((x) => x.got < x.want * .55), part = short.length / l.length;
  if (part > .4) { const by = {}; short.forEach((x) => (by[x.n.bar] = (by[x.n.bar] || 0) + 1)); const b = +Object.entries(by).sort((a, c) => c[1] - a[1])[0][0]; return { ok: false, t: `Lange Töne hast du oft zu früh losgelassen, zum Beispiel in Takt ${b + 1}. Halte sie, bis der nächste kommt.` }; }
  return l.length > 7 && part < .1 ? { ok: true, t: 'Die langen Töne hast du schön ausgehalten.' } : null;
}
let turned = false; // Dreh-Hinweis nur einmal pro Sitzung

/**
 * o: { song, hands, mode: wait|tempo|listen, speed, names, from, to, onEnd(result), onExit() }
 * result: { acc, errors: {takt: n}, late, hits, total, mode, speed, hands }
 */
/** Vierhändig: je Person zählen. got: getroffene Töne je Ereignis, fault: Patzer je Hand. Ergebnis { r: {n, ok, acc}, l, both: {n, ok} } */
export function share(events, state, got, fault) {
  const out = {}; for (const h of ['r', 'l']) { const mine = events.filter((e) => e.notes.some((n) => n.hand === h)), extra = [...fault[h]].filter((e) => !mine.includes(e)).length, ok = mine.filter((e) => !fault[h].has(e) && (state.get(e.notes[0]) === 'ok' || e.notes.every((n) => n.hand !== h || got.get(e)?.has(n.midi)))).length; out[h] = { n: mine.length, ok: Math.max(0, ok - extra), acc: mine.length ? Math.max(0, ok - extra) / mine.length : 1 }; }
  const two = events.filter((e) => new Set(e.notes.map((n) => n.hand)).size > 1); out.both = { n: two.length, ok: two.filter((e) => state.get(e.notes[0]) === 'ok' && !fault.r.has(e) && !fault.l.has(e)).length }; return out;
}
/** Wie viele Töne zählen? In Ruhe nur die auf Anhieb richtigen. Im Takt ist ein Ton, vor dem erst eine falsche Taste kam, noch 40 % wert, sonst käme man mit wildem Drücken durch.
 *  unsure: Fehlgriffe, die nur das Mikrofon gehört hat. Es irrt sich manchmal, darum bleibt jeder zehnte Ton frei */
export function grade(mode, hits, total, bad, unsure = 0) { const slips = bad + Math.max(0, Math.ceil(unsure - total * .1)); return { slips, clean: Math.max(0, mode === 'wait' ? hits - bad : hits - slips * .6) }; }
export class Player {
  constructor(root, o) {
    this.o = o; this.root = root; this.song = o.song; this.c = compile(o.song);
    this.hands = o.hands && o.song.r && o.song.l ? o.hands : o.song.r && o.song.l ? 'b' : o.song.r ? 'r' : 'l';
    this.mode = o.mode || 'wait'; this.speed = o.speed || 1;
    this.from = o.from ?? 0; this.to = o.to ?? this.c.bars - 1;
    const pref = store.d.settings.names;
    // Ansicht: help (Noten und fallende Töne), sheet (nur Noten), lead (Melodie und Akkordsymbole), blind (auswendig)
    this.view = o.view || 'help'; this.paper = this.view !== 'help' && this.mode !== 'listen'; this.row = 0;
    // Wer noch ganz am Anfang steht, sieht den Liedtext erst beim zweiten Mal. Sonst ist es zu viel auf einmal
    const mh = o.song.r ? 'r' : 'l'; this.text = store.d.settings.text !== false && (this.hands === 'b' || this.hands === mh || this.view === 'lead') && (this.mode === 'listen' || store.d.passed > 2 || store.d.songs[o.song.id]) ? textOf(this.c, o.song.id) : null;
    this.names = this.paper ? false : pref === 'on' ? true : pref === 'off' ? false : o.names !== false;
    this.events = eventsOf(this.c, this.hands, this.from, this.to);
    this.notes = this.c.notes.filter((n) => n.bar >= this.from && n.bar <= this.to);
    this.state = new Map(); this.errors = {}; this.bad = new Set(); this.slips = new Map(); this.unsure = new Set(); this.offs = new Map(); this.offsets = []; this.hits = 0; this.got = new Map(); this.fault = { r: new Set(), l: new Set() };
    const v = this.c.voices[0].bars; this.t0 = v[this.from].start; this.t1 = v[this.to].start + v[this.to].len;
    this.bpm = o.song.bpm * this.speed; this.groove = this.mode !== 'wait' && GROOVES[o.groove] ? o.groove : null;
    this.clicks = this.beats(); this.build(); this.start();
    this.offUp = input.onHeard(({ midi: m, src, down }) => { if (src !== 'midi' || down || !this.down) return; const x = this.down.get(m); if (!x) return; this.down.delete(m); if (!input.pedal && !this.dead && !this.held) (this.holds ||= []).push({ n: x.n, got: now() - x.t, want: ((x.n.full || x.n.dur) * 60) / this.bpm }); });
    this.onHide = () => { if (document.hidden) this.pause(); }; document.addEventListener('visibilitychange', this.onHide); this.onHalt = () => this.pause(); addEventListener('halt', this.onHalt);
  }
  /** Zählzeiten aus den echten Taktlängen: stimmt auch bei Auftakt und Taktwechsel */
  beats() {
    const st = this.c.meter[1] === 8 && this.c.meter[0] % 3 === 0 ? 1.5 : 4 / this.c.meter[1] >= 1 ? 4 / this.c.meter[1] : 1, out = [], full = this.c.barBeats;
    for (let b = this.t0 - full; b < this.t0 - 1e-6; b += st) out.push([b, Math.abs(b - this.t0 + full) < 1e-6]);
    this.c.voices[0].bars.slice(this.from, this.to + 1).forEach((v, i) => { const up = i === 0 && this.from === 0 && v.len < full - 1e-6 ? v.start + v.len - full : v.start; for (let b = up; b < v.start + v.len - 1e-6; b += st) if (b >= v.start - 1e-6) out.push([b, Math.abs(b - up) < 1e-6]); });
    return out;
  }
  build() {
    const waits = this.mode === 'wait';
    this.root.innerHTML = `<div class="play ${this.hands === 'b' ? 'both' : ''} ${this.paper ? 'paper' : ''}">
      <header><button class="ic" data-x aria-label="Beenden">${icon('close')}</button>
        <div class="pbar"><i></i></div><b class="combo"></b>
        <button class="ic" data-p aria-label="Pause">${icon('pause')}</button></header>
      <canvas class="score" aria-label="Noten"></canvas>
      <div class="stage"><canvas class="lane"></canvas><div class="say" aria-live="polite"></div>
        ${waits ? `<button class="skip" hidden>Ton überspringen</button>` : ''}<div class="count" hidden></div>
        <div class="paused" hidden><button class="btn" data-r>Weiterspielen</button></div></div>
      <div class="keysbox"></div></div>`;
    const $ = (s) => this.root.querySelector(s);
    this.el = { score: $('.score'), lane: $('.lane'), say: $('.say'), bar: $('.pbar i'), count: $('.count'), skip: $('.skip'), paused: $('.paused') };
    const ms = this.notes.filter((n) => this.hands === 'b' || n.hand === this.hands).map((n) => n.midi);
    if (!ms.length) ms.push(60, 72); // nur Pausen in diesen Takten
    let lo = Math.min(...ms), hi = Math.max(...ms);
    lo -= 1; hi += 1; while (isBlack(lo)) lo--; while (isBlack(hi)) hi++;
    const whites = () => { let n = 0; for (let m = lo; m <= hi; m++) if (!isBlack(m)) n++; return n; };
    while (whites() < 9) { hi++; while (isBlack(hi)) hi++; }
    this.keys = new Keys($('.keysbox'), lo, hi, { play: this.mode !== 'listen', grow: true });
    if (!turned && this.keys.n > 15 && innerWidth < 600) { turned = true; toast('Dreh das Handy quer, dann sind die Tasten größer.'); }
    warm(this.notes.map((n) => n.midi));
    $('[data-x]').onclick = () => { this.stop(); this.o.onExit?.(); };
    $('[data-p]').onclick = () => this.pause();
    $('[data-r]').onclick = () => this.resume();
    if (this.el.skip) this.el.skip.onclick = () => { this.err(this.events[this.i]); this.advance(now(), true); };
  }
  start() {
    wake(true); this.i = 0; this.dead = false; this.held = false;
    this.pos = this.t0 - (this.mode === 'wait' ? 0.5 : this.c.barBeats);
    this.last = now();
    if (this.mode === 'wait') this.await();
    else this.startClock(this.pos);
    const loop = () => { if (this.dead) return; this.raf = requestAnimationFrame(loop); this.frame(); };
    loop();
  }
  /** Taktuhr ab Position (in Schlägen) starten, Töne und Klicks vorplanen */
  startClock(pos) {
    this.clock0 = now() + 0.25 - (pos * 60) / this.bpm; this.next = this.clicks.findIndex((c) => c[0] >= pos - 1e-6); if (this.next < 0) this.next = this.clicks.length; this.nextNote = pos;
  }
  time(beat) { return this.clock0 + (beat * 60) / this.bpm; }
  schedule() {
    const until = now() + 0.18, metro = store.d.settings.metronome;
    for (; this.next < this.clicks.length && this.time(this.clicks[this.next][0]) < until; this.next++) {
      const [b, one] = this.clicks[this.next], pre = b < this.t0 - 1e-6; if (pre || (metro && this.mode === 'tempo' && !this.groove)) click(this.time(b), one);
    }
    // Vorspielen – oder die andere Hand begleiten, wenn kein Mikrofon mithört
    const accompany = this.mode === 'listen' ? () => true : (n) => this.hands !== 'b' && n.hand !== this.hands && this.backing();
    const to = ((until - this.clock0) * this.bpm) / 60;
    for (const n of this.notes) if (!n.tied && n.t >= this.nextNote - 1e-6 && n.t < to && accompany(n)) playNote(n.midi, { t: this.time(n.t), dur: ((n.full || n.dur) * 60) / this.bpm * (n.art?.includes('!') ? .4 : .97), vel: Math.min(1, (this.mode === 'listen' ? (n.hand === 'r' ? 1.12 : .72) * (n.loud ?? .7) : .35) * (n.art?.includes('>') ? 1.25 : 1)) });
    if (this.groove) this.drums(this.nextNote, to);
    if (this.mode !== 'listen' && !this.groove && this.backing()) this.band(this.nextNote, to, (t) => this.time(t));
    this.nextNote = Math.max(this.nextNote, to);
  }
  /** Darf die App mitspielen? Mit Mikrofon nur, wenn jemand Kopfhörer trägt */
  backing() { const b = store.d.settings.band; return b === 'on' || (b === 'auto' && !input.micOn()); }
  /** Begleitband unter einstimmigen Liedern: Bass auf der Eins, Akkorde dazwischen */
  /** Schlagzeug und Bass zum Lied: Takt für Takt, Akkorde aus der Akkordspur, sonst nur Schlagzeug */
  drums(a, b) {
    const all = this.c.voices[0].bars, ch = this.c.band || this.c.chords || [], full = this.c.barBeats, last = (t) => ch.filter((x) => x.t <= t + 1e-6).at(-1)?.n;
    for (let i = this.from; i <= this.to; i++) { const v = all[i]; if (v.start < a - 1e-6 || v.start >= b || v.len < full - .01) continue;
      const inside = ch.filter((x) => x.t > v.start + .01 && x.t < v.start + v.len - .01), one = last(v.start), l = [...(one ? [{ t: v.start, n: one }] : []), ...inside], k = i - this.from;
      playBar(this.groove, l.length ? l.map((x) => x.n) : ['C'], last(v.start + v.len) || one || 'C', (q) => this.time(v.start + q), { drums: true, bass: !!one, comp: !!one && !this.song.l, at: one ? [...l.map((x) => x.t - v.start), v.len] : null, len: v.len, same: this.groove === 'walzer' && i && !inside.length && last(all[i - 1].start) === one ? k % 2 : 0 }, k, (k % 8 === 7 || i === this.to) && v.len >= 3); }
  }
  band(a, b, at) {
    if (!this.c.band || !this.clicks || this.o.duo) return;
    for (const [t, one] of this.clicks) {
      if (t < Math.max(a, this.t0) - 1e-6 || t >= b - 1e-6) continue; const k = this.c.band.filter((x) => x.t <= t + 1e-6).pop(); if (!k) continue;
      const change = Math.abs(k.t - t) < 1e-6, d = 60 / this.bpm;
      if (one || change) playNote(chordTones(k.n, 2)[0].midi + (chordTones(k.n, 2)[0].midi < 41 ? 12 : 0), { t: at(t), dur: d * 1.6, vel: .42 });
      else voicing(k.n, 52).forEach((n) => playNote(n.midi, { t: at(t), dur: d * .7, vel: .16 }));
    }
  }
  // ——— Warte-Modus
  await() {
    const e = this.events[this.i];
    if (!e) return this.finish();
    this.since = now(); this.hinted = this.names; this.showKeys(e, this.names);
    this.say(this.names || this.paper ? '' : 'Lies die Note');
    if (this.el.skip) this.el.skip.hidden = true;
    input.expect(e.notes.map((n) => n.midi), {
      keep: this.o.duo, hit: (t, src, vel) => { this.touch(e, vel); this.advance(t); },
      part: (m) => { this.half(e, m); this.keys.flash(m, 'ok', 500); },
      // Kein Fehler: Vielleicht wurde der Ton gespielt und nur überhört
      missing: (m) => { this.hint(e, `Das ${nameOf(m)} höre ich nicht. Alle zusammen, das ${nameOf(m)} etwas fester.`); this.keys.map.get(m)?.classList.add('seek'); },
      wrong: (m) => { this.blame(e, m); this.err(e); this.slip(e, m); this.keys.flash(m, 'bad', 450); this.hint(e, `Das war ${nameOf(m)}. Gesucht: ${this.label(e)}`); e.notes.forEach((n) => this.keys.map.get(n.midi)?.classList.add('seek')); },
    });
  }
  label(e) { return [...new Set(e.notes.map((n) => nameP(n.p)))].join(' + '); }
  hint(e, text) { this.hinted = true; this.showKeys(e, true); this.say(text); }
  showKeys(e, on) { this.keys.unmark(); if (on) for (const n of e.notes) this.keys.mark(n.midi, n.hand, n.finger || ''); }
  err(e) { if (e && !this.bad.has(e)) { this.streak(false); this.bad.add(e); this.errors[e.bar] = (this.errors[e.bar] || 0) + 1; } }
  half(e, m) { if (!this.got.has(e)) this.got.set(e, new Set()); this.got.get(e).add(m); }
  /** Wessen Patzer war das? Es zählt, wessen Töne im Umkreis eines Taktes näher liegen */
  blame(e, m) { if (!this.o.duo) return; const near = (h) => Math.min(99, ...this.notes.filter((n) => n.hand === h && Math.abs(n.t - e.t) <= this.c.barBeats).map((n) => Math.abs(n.midi - m))); this.fault[near('r') <= near('l') ? 'r' : 'l'].add(e); }
  /** Übt man eine Hand und spielt die andere mit, sind deren Töne nicht falsch */
  other(e, m) { return this.hands !== 'b' && this.notes.some((n) => n.hand !== this.hands && Math.abs(n.t - e.t) <= 1 && (n.midi - m) % 12 === 0); }
  /** Was stattdessen erklang, für die Auswertung */
  slip(e, m) { if (!this.slips.has(e)) this.slips.set(e, m); }
  advance(t, skipped) {
    const e = this.events[this.i]; if (!e || this.dead) return;
    e.notes.forEach((n) => { this.state.set(n, skipped ? 'miss' : 'ok'); if (!skipped) this.keys.flash(n.midi, 'ok', 260); });
    if (!skipped) { this.hits++; if (!this.bad.has(e)) this.streak(true); this.spark(e); }
    // Die App begleitet im Tempo der Spielenden: bis zum nächsten Ton, dann wartet sie wieder
    if (this.backing()) { const end = this.events[this.i + 1]?.t ?? this.t1, at = (b) => now() + ((b - e.t) * 60) / this.bpm; if (this.hands !== 'b') for (const n of this.notes) if (n.hand !== this.hands && !n.tied && n.t >= e.t - 1e-6 && n.t < end - 1e-6) playNote(n.midi, { t: at(n.t), dur: ((n.full || n.dur) * 60) / this.bpm, vel: .3 }); this.band(e.t, end, at); }
    this.i++; this.await();
  }
  // ——— Takt-Modus
  judge() {
    const t = now(), late = outLag(), lag = input.micOn() ? store.d.settings.lag : 0.01 + late;
    while (this.i < this.events.length) {
      const e = this.events[this.i], T = this.time(e.t), nx = this.events[this.i + 1];
      const gap = nx ? this.time(nx.t) - T : 1, tol = Math.min(.26, gap * .45);
      const mic = input.micOn();
      if (t > (mic ? Math.min(T + tol + lag + .14, T + gap + lag + .1) : T + tol + .02 + late)) {
        this.err(e); e.notes.forEach((n) => this.state.set(n, 'miss')); if (this.armed === e) input.clear(); this.i++; continue;
      }
      if (t > T - tol && this.armed !== e) {
        this.armed = e;
        input.expect(e.notes.map((n) => n.midi), {
          hit: (at, src, vel) => { this.touch(e, vel);
            const off = at - T; e.notes.forEach((n) => { this.state.set(n, 'ok'); this.keys.flash(n.midi, 'ok', 200); });
            this.offsets.push(off); this.offs.set(e, off); this.hits++; this.i++; this.streak(true); const o = off - lag; this.spark(e, Math.abs(o) < .07 ? 'Perfekt' : o < 0 ? 'Etwas früh' : 'Etwas spät');
          },
          keep: this.o.duo, part: (m) => { this.half(e, m); if (this.o.duo) this.keys.flash(m, 'ok', 200); }, wrong: (m, src) => { if (this.other(e, m)) return; this.blame(e, m); this.slip(e, m); this.keys.flash(m, 'bad', 250); if (src === 'mic') this.unsure.add(e); else this.err(e); },
        });
      }
      break;
    }
  }
  /** Anschlagstärke je Ton merken, nur mit MIDI-Keyboard bekannt */
  touch(e, vel) { if (vel && this.mode === 'tempo') { this.down ||= new Map(); for (const n of e.notes) if (vel.has(n.midi)) this.down.set(n.midi, { n, t: now() }); } if (vel) for (const n of e.notes) if (vel.has(n.midi)) (this.vels ||= []).push({ n, v: vel.get(n.midi) }); }
  streak(ok) { this.row = ok ? (this.row || 0) + 1 : 0; this.best = Math.max(this.best || 0, this.row); answer(this.root, ok, null, true); }
  /** Funken an der Taste und Trefferwort */
  spark(e, word) {
    if (this.paper) return; const t = now(); (this.fx ||= []).push(...e.notes.map((n) => ({ t, m: n.midi, c: n.hand === 'r' ? hue('#efbd9c') : hue('#c3dcf0') }))); if (this.fx.length > 12) this.fx.splice(0, this.fx.length - 12);
    if (word) this.word = { t, word, m: e.notes[e.notes.length - 1].midi };
  }
  drawFx(ctx, w, h) {
    const t = now(); this.fx = (this.fx || []).filter((f) => t - f.t < .45);
    for (const f of this.fx) { const k = this.keys.geo(f.m); if (!k) continue; const p = (t - f.t) / .45, x = (k.x + k.w / 2) * w, r = 10 + p * 46; ctx.globalAlpha = 1 - p; ctx.strokeStyle = ctx.fillStyle = hue('#f3e3b8'); ctx.lineWidth = 5 * (1 - p) + 1; ctx.beginPath(); ctx.arc(x, h, r, Math.PI, 0); ctx.stroke(); for (let i = 0; i < 6; i++) { const a = Math.PI * (1.08 + i * .168), q = 18 + p * 74; ctx.fillStyle = i % 2 ? f.c : hue('#fffdf8'); ctx.beginPath(); ctx.arc(x + Math.cos(a) * q, h + Math.sin(a) * q, 4.500 * (1 - p), 0, 7); ctx.fill(); } }
    const W = this.word; if (W && t - W.t < .6) { const k = this.keys.geo(W.m), p = (t - W.t) / .6; if (k) { ctx.font = '850 22px ui-rounded, system-ui, sans-serif'; const hw = ctx.measureText(W.word).width / 2 + 10; ctx.globalAlpha = Math.min(1, 2 - p * 2); ctx.textAlign = 'center'; ctx.fillStyle = W.word === 'Perfekt' ? hue('#b9f0c4') : hue('#fffdf8'); ctx.fillText(W.word, Math.max(hw, Math.min(w - hw, (k.x + k.w / 2) * w)), h - 62 - p * 26); } }
    ctx.globalAlpha = 1;
  }
  frame() {
    const t = now(), dt = Math.min(.1, t - this.last); this.last = t;
    if (this.held) return;
    if (this.mode === 'wait') {
      const e = this.events[this.i], goal = e ? e.t : this.t1;
      this.pos += (goal - this.pos) * (1 - Math.exp(-dt * 9));
      const w = t - this.since;
      if (e && !this.hinted && w > (this.paper ? 8 : 5)) this.hint(e, `Gesucht: ${this.label(e)}`);
      if (e && w > (this.paper ? 12 : 9) && this.el.skip) this.el.skip.hidden = false;
    } else {
      this.pos = ((t - this.clock0) * this.bpm) / 60;
      this.schedule();
      if (this.mode === 'tempo') this.judge();
      const left = this.t0 - this.pos;
      this.el.count.hidden = left <= 0.02; if (left > 0) this.el.count.textContent = Math.max(1, Math.min(this.c.meter[0], Math.floor((this.c.barBeats - left) / (this.c.meter[1] === 8 ? .5 : 1)) + 1));
      const cur = this.notes.filter((n) => n.t <= this.pos + .02 && !n.tied && n.t + (n.full || n.dur) * .9 > this.pos && (this.mode === 'listen' || this.hands === 'b' || n.hand === this.hands));
      const sig = cur.map((n) => n.midi + '@' + n.t).join();
      if (sig !== this.sig) { this.sig = sig; this.keys.clear(); if (this.mode === 'listen' || this.names) cur.forEach((n) => this.keys.mark(n.midi, n.hand, n.finger || '')); }
      if (this.pos > this.t1 + .4) return this.finish();
    }
    this.draw();
  }
  draw() {
    this.el.bar.style.width = `${Math.max(0, Math.min(1, (this.pos - this.t0) / (this.t1 - this.t0))) * 100}%`;
    if (this.paper) return this.drawPaper();
    const s = fit(this.el.score, true), sp = this.hands === 'b' ? Math.min(10, s.h / 24) : Math.min(12.5, s.h / 13.5);
    this.fine ??= Math.min(...this.notes.map((n) => n.dur)) < .3 ? 1.5 : 1; const px = Math.max(Math.max(46, Math.min(76, sp * 5.6)) * this.fine, this.text ? textRoom(this.text, Math.max(13, sp * 1.45)) : 0), x0 = headWidth(sp, this.song.key) + 38;
    s.ctx.fillStyle = veil(.42); s.ctx.beginPath(); s.ctx.roundRect(x0 - 15, 4, 30, s.h - 8, 15); s.ctx.fill();
    const col = (n) => ({ ok: COL.ok, miss: COL.miss }[this.state.get(n.head || n)]);
    drawScore(s.ctx, s.w, s.h, this.c, { hands: this.hands, names: this.names, fingers: !this.names, pos: this.pos, px, x0, state: col, key: this.song.key, from: this.from, to: this.to, text: this.text, at: this.pos });
    // fallende Töne
    const { ctx, w, h } = fit(this.el.lane), v = Math.max(44, Math.min(92, h / 4)); if (!w || !h) return;
    const g = (m) => this.keys.geo(m);
    ctx.fillStyle = 'rgba(255,255,255,.05)';
    for (const [m, k] of this.keys.map) if (!k.geo.black && [0, 5].includes(m % 12)) ctx.fillRect(k.geo.x * w, 0, 1.5, h);
    ctx.fillStyle = 'rgba(255,255,255,.1)';
    this.c.voices[0].bars.forEach((b) => { const y = h - (b.start - this.pos) * v; if (y > 0 && y < h) ctx.fillRect(0, y, w, 1); });
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    for (const n of this.notes) {
      const mine = this.hands === 'b' || n.hand === this.hands || this.mode === 'listen', k = g(n.midi); if (!mine || !k) continue;
      if (n.tied) continue;
      const st = this.state.get(n), y1 = h - (n.t - this.pos) * v, y0 = y1 - (n.full || n.dur) * v + 4;
      if (y1 < 0 || y0 > h || (this.mode === 'wait' && st)) continue;
      const x = k.x * w + 2, bw = k.w * w - 4;
      ctx.globalAlpha = st === 'miss' ? .3 : 1;
      ctx.fillStyle = st === 'ok' ? hue('#86d39a') : n.hand === 'r' ? (k.black ? hue('#c87b45') : hue('#ec9f6e')) : (k.black ? hue('#5b93bf') : hue('#86b8de'));
      // weicher Schein, dann der Ton selbst mit hellem Kopf
      const H = Math.max(8, y1 - y0 - 1), R = Math.min(10, bw / 2), near = Math.max(0, 1 - Math.max(0, h - y1) / (h * .7)), al = ctx.globalAlpha;
      ctx.globalAlpha = al * (.1 + near * .16); ctx.beginPath(); ctx.roundRect(x - 5, y0 - 5, bw + 10, H + 10, R + 5); ctx.fill(); ctx.globalAlpha = al;
      ctx.beginPath(); ctx.roundRect(x, y0, bw, H, R); ctx.fill();
      ctx.globalAlpha = al * .38; ctx.fillStyle = hue('#fffdf8'); ctx.beginPath(); ctx.roundRect(x + 3, y0 + 3, Math.max(2, bw * .16), Math.max(2, H - 6), 3); ctx.fill(); ctx.globalAlpha = al;
      if (this.names && y1 - y0 > 20) { ctx.fillStyle = hue('#16211b'); ctx.font = `800 ${Math.min(17, bw * (nameP(n.p).length > 1 ? .5 : .72))}px ui-rounded, system-ui, sans-serif`; ctx.fillText(nameP(n.p), x + bw / 2, Math.min(h - 7, y1 - 8)); }
      ctx.globalAlpha = 1;
    }
    this.drawFx(ctx, w, h);
  }
  /** Notenblatt: mehrere Zeilen untereinander, weiterblättern Zeile für Zeile */
  drawPaper() {
    const { ctx, w, h } = fit(this.el.score, true), bars = this.c.voices[0].bars, key = this.song.key || 0;
    const hands = this.view === 'lead' ? (this.song.chart ? 'l' : 'r') : this.hands, two = hands === 'b';
    if (this.view === 'blind') {
      const b = bars.findIndex((x) => this.pos < x.start + x.len - .05), i = b < 0 ? this.to : b, e = this.events[this.i];
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = COL.ink; ctx.font = `850 ${Math.min(96, h * .32)}px ui-rounded, system-ui, sans-serif`; ctx.fillText(String(Math.max(this.from, i) + 1), w / 2, h * .44);
      ctx.font = '700 17px ui-rounded, system-ui, sans-serif'; ctx.fillStyle = hue('#566457'); ctx.fillText(`Takt ${Math.max(this.from, i) + 1} von ${this.to + 1}, auswendig`, w / 2, h * .44 + Math.min(70, h * .24)); return void e;
    }
    if (!this.sys || this.sysW !== w || this.sysH !== h) {
      this.sysW = w; this.sysH = h;
      const small = Math.min(...this.notes.map((n) => n.dur)), need = Math.max(small < .3 ? 74 : small < .45 ? 78 : small < .9 ? 50 : 34, this.text ? textRoom(this.text) : 0);
      const n = this.to - this.from + 1, H = two ? 196 : this.view === 'lead' ? 140 : 124; this.rowH = Math.min(h, Math.max(H, Math.min(H * 1.25, h / Math.max(1, Math.floor(h / H)))));
      const sp = two ? Math.min(10, this.rowH / 24) : Math.min(11, this.rowH / 13.5), room = w - headWidth(sp, key) - sp * 3.4, per = Math.max(1, Math.min(n, Math.floor(room / (this.c.barBeats * need))));
      this.sys = []; for (let i = this.from; i <= this.to; i += per) this.sys.push([i, Math.min(this.to, i + per - 1)]);
      const full = this.sys[0], beats = bars[full[1]].start + bars[full[1]].len - bars[full[0]].start; this.px = room / Math.max(beats, this.c.barBeats * Math.min(per, 2) * .6); this.sp = sp;
    }
    const cur = Math.max(0, this.sys.findIndex(([a, b]) => this.pos < bars[b].start + bars[b].len - .02)), fits = Math.max(1, Math.floor(h / this.rowH + .02));
    const top = Math.max(0, Math.min(cur, this.sys.length - fits)), col = (n) => ({ ok: COL.ok, miss: COL.miss }[this.state.get(n.head || n)]);
    for (let r = 0; r < fits && top + r < this.sys.length; r++) {
      const sys = this.sys[top + r], st = bars[sys[0]].start, end = bars[sys[1]].start + bars[sys[1]].len, meter = top + r === 0, x0 = headWidth(this.sp, key, meter) + this.sp * 2.4, px = Math.min(this.px, (w - x0 - 6) / (end - st));
      ctx.save(); ctx.translate(0, r * this.rowH); ctx.beginPath(); ctx.rect(0, 0, w, this.rowH); ctx.clip();
      if (top + r === cur && this.pos > st - .6) { ctx.fillStyle = veil(.5); ctx.beginPath(); ctx.roundRect(xScale(this.c, { only: sys, pos: st, px, x0 }, this.sp)(Math.max(st, this.pos)) - 12, 6, 24, this.rowH - 12, 12); ctx.fill(); }
      drawScore(ctx, w, this.rowH, this.c, { hands, names: false, fingers: this.o.fingers !== false && !this.song.chart, pos: st, px, x0, state: col, key, showMeter: meter, only: sys, chords: this.view === 'lead' || this.song.chart ? this.c.chords : null, plain: true, text: this.text, at: this.pos });
      ctx.restore();
    }
  }
  say(t) { this.el.say.textContent = t; this.el.say.classList.toggle('on', !!t); }
  pause() {
    if (this.held || this.dead) return; this.held = true; stopAll(); input.clear(); this.armed = null; this.el.paused.hidden = false;
  }
  resume() {
    this.held = false; this.el.paused.hidden = true; this.last = now(); wake(true);
    input.ensure();
    if (this.mode === 'wait') return this.await();
    // zurück zum Taktanfang, ein Takt Vorlauf wäre sonst mitten im Lied
    const b = this.c.voices[0].bars.filter((x) => x.start <= this.pos).pop() || { start: this.t0 };
    const back = Math.max(this.t0 - this.c.barBeats, b.start - 1);
    while (this.i > 0 && this.events[this.i - 1].t >= b.start - 1e-6) { const e = this.events[--this.i]; if (this.state.get(e.notes[0]) === 'ok') { this.hits--; this.offsets.pop(); } if (this.bad.delete(e)) this.errors[e.bar]--; this.unsure.delete(e); this.slips.delete(e); this.got.delete(e); this.fault.r.delete(e); this.fault.l.delete(e); e.notes.forEach((n) => this.state.delete(n)); }
    this.startClock(back);
  }
  finish() {
    if (this.dead) return; this.stop();
    const total = this.events.length, ok = (l) => [...l].filter((e) => this.state.get(e.notes[0]) === 'ok').length, { clean, slips } = grade(this.mode, this.hits, total, ok(this.bad), ok(this.unsure));
    const sorted = [...this.offsets].sort((a, b) => a - b), med = sorted.length ? sorted[sorted.length >> 1] : 0;
    // Mikrofon-Verzögerung dieses Handys langsam anlernen
    if (input.micOn() && sorted.length >= 8) { const s = store.d.settings; s.lag = Math.max(0, Math.min(.2, s.lag * .7 + med * .3)); store.save(); }
    const lag = input.micOn() ? store.d.settings.lag : outLag();
    this.o.onEnd?.({ acc: total ? clean / total : 1, errors: this.errors, slips, offset: med - lag, hits: this.hits, best: this.best || 0, total, mode: this.mode, speed: this.speed, hands: this.hands, view: this.view, touch: ((h, f) => (h && !h.ok ? h : f || h))(held(this.holds), feel(this.vels, this.c, this.hands)), from: this.from, to: this.to, bars: this.c.bars, song: this.song, ...(this.o.duo ? { duo: share(this.events, this.state, this.got, this.fault) } : {}),
      notes: this.events.map((e) => ({ bar: e.bar, t: e.t, notes: e.notes, ok: this.state.get(e.notes[0]) === 'ok', clean: this.state.get(e.notes[0]) === 'ok' && !this.bad.has(e), slip: this.slips.get(e) ?? null, off: this.offs.has(e) ? this.offs.get(e) - lag : null })) });
  }
  stop() { this.dead = true; this.offUp?.(); document.removeEventListener('visibilitychange', this.onHide); removeEventListener('halt', this.onHalt); cancelAnimationFrame(this.raf); input.clear(); stopAll(); }
}
