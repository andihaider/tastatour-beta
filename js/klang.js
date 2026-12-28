// Dein Klavier einmessen: jede weiße Taste einmal. Danach kennt das Ohr den Klang dieses Instruments an diesem Mikrofon.
// Dazu der Mikrofon-Bericht: eine kurze Aufnahme zum Verschicken, wenn etwas überhört wird. Beides bleibt auf dem Gerät, bis du es selbst teilst.
import { store } from './store.js';
import { nameOf } from './theory.js';
import { audio, chime, now } from './audio.js';
import { input } from './input.js';
import { Keys } from './keys.js';
import { onLeave, icon } from './ui.js';
import { give } from './teilen.js';

const WHITE = [0, 2, 4, 5, 7, 9, 11];
/** Alle weißen Tasten, die das Instrument hat und die in Liedern vorkommen */
export const tasten = () => { const { links: a, rechts: b } = store.d.settings, l = []; for (let m = Math.max(36, a || 48); m <= Math.min(96, b || 84); m++) if (WHITE.includes(m % 12)) l.push(m); return l; };
/** Seitengerüst wie im restlichen Start */
const seite = (app, { titel, text, back, mitte = '', fuss = '' }) => { app.className = 'full'; app.innerHTML = `<div class="screen wel kl"><header class="top">${back ? `<button class="ic" data-back aria-label="Zurück">${icon('back')}</button>` : ''}<div class="pbar"><i></i></div></header><div class="txt"><h1>${titel}</h1><p>${text}</p></div>${mitte}<p class="fb" aria-live="polite"></p><div class="foot">${fuss}</div></div>`; return (s) => app.querySelector(s); };

/** Der Reihe nach alle weißen Tasten, danach drei Griffe zur Probe. done(geschafft) */
export function einmessen(app, done, back = null) {
  const l = tasten(); let i = 0, tot = false, tries = 0, last = -9, uhr; const stopp = () => { tot = true; clearTimeout(uhr); input.study(null); input.clear(); }; onLeave(stopp);
  const q = seite(app, { titel: 'Jetzt lerne ich deinen Klang', text: `Spiel alle weißen Tasten einmal, von links nach rechts. Einzeln und ganz normal, so wie sonst auch. Dauert etwa ${Math.max(20, Math.round(l.length * 1.1 / 10) * 10)} Sekunden.`, back, mitte: '<strong class="heard"></strong><div class="keysbox"></div>', fuss: '<button class="btn" data-los>Los geht’s</button><button class="link" data-spaeter>Überspringen</button>' });
  const zu = (ok) => { stopp(); done(ok); }, sag = (t) => (q('.fb').textContent = t), weg = () => tot || !q('.kl'); if (back) q('[data-back]').onclick = () => { stopp(); back(); };
  q('[data-spaeter]').onclick = () => zu(false); let K, unten = -1; q('.keysbox').hidden = true;
  const zeig = (ms) => { const a = Math.max(l[0], Math.min(ms[0] - (ms[0] % 12), l[l.length - 1] - 23)); if (a !== unten) { unten = a; q('.keysbox').innerHTML = ''; K = new Keys(q('.keysbox'), a, a + 23, { names: false, play: false }); } K.unmark(); ms.forEach((m) => K.mark(m, 'mark', nameOf(m))); };
  const weiter = () => { i++; tries = 0; q('.pbar i').style.width = `${i / l.length * 100}%`; i < l.length ? frag() : fertig(); };
  const frag = () => {
    if (weg()) return; zeig([l[i]]); q('.heard').textContent = nameOf(l[i]); clearTimeout(uhr); uhr = setTimeout(() => !weg() && sag(`Ich warte auf das ${nameOf(l[i])}. Hast du es schon gespielt? Dann noch einmal, etwas kräftiger.`), 6000);
    input.study(l[i], { ok: () => { if (weg()) return; sag(''); K.flash(l[i], 'ok', 300); weiter(); },
      // Eine Taste, die einfach nicht will, hält niemanden auf: Ihre Nachbarn springen für sie ein
      daneben: (m) => { const t = now(); if (t - last < .5) return; last = t; if (++tries > 3) { sag('Macht nichts, weiter mit der nächsten.'); return weiter(); } if (m && Math.abs(m - l[i]) < 8 && m !== l[i]) sag(`Das war ${nameOf(m)}. Jetzt ist das ${nameOf(l[i])} dran.`); else if (tries > 1) sag('Noch einmal, bitte nur diese eine Taste.'); } });
  };
  const fertig = () => { clearTimeout(uhr); const n = input.studyDone(); if (n < 8) return ende('Das hat noch nicht geklappt', 'Ich habe zu wenige Tasten gehört. Leg das Handy näher an die Lautsprecher und mach das Keyboard etwas lauter. Du kannst trotzdem schon spielen und es später noch einmal versuchen.', false); chime(); probe(0, 0); };
  const PROBE = [[60, 72, 'die beiden Cs'], [62, 71, 'D und H'], [60, 64, 67, 'C, E und G']];
  const probe = (k, gut) => {
    if (weg()) return; if (k === PROBE.length) { chime(); return ende(gut === 3 ? 'Perfekt, ich kenne dein Klavier' : 'Ich kenne jetzt dein Klavier', gut === 3 ? 'Einzelne Töne und Griffe mit beiden Händen kommen gut bei mir an.' : 'Einzelne Töne sitzen. Bei Griffen überhöre ich vielleicht mal etwas. Näher am Lautsprecher und ohne Fernseher nebenbei klappt es besser.', true); }
    const p = PROBE[k], ms = p.filter(Number.isInteger); q('h1').textContent = 'Und jetzt zusammen'; q('.txt p').textContent = `Spiel ${p.at(-1)} gleichzeitig.`; q('.heard').textContent = ms.map(nameOf).join(' + '); q('.pbar i').style.width = `${k / PROBE.length * 100}%`; zeig(ms); sag('');
    clearTimeout(uhr); uhr = setTimeout(() => { if (weg()) return; sag('Schon gut, das üben wir noch.'); uhr = setTimeout(() => probe(k + 1, gut), 900); }, 14000);
    input.expect(ms, { hit: () => { if (weg()) return; ms.forEach((m) => K.flash(m, 'ok', 400)); sag('Gehört.'); clearTimeout(uhr); uhr = setTimeout(() => probe(k + 1, gut + 1), 700); }, missing: (m) => sag(`Das ${nameOf(m)} noch etwas fester.`) });
  };
  const ende = (t, x, ok) => { input.clear(); q('h1').textContent = t; q('.txt p').textContent = x; q('.heard').textContent = ''; q('.keysbox').hidden = true; sag(''); q('.pbar i').style.width = '100%'; q('.foot').innerHTML = `<button class="btn" data-ok>Weiter</button>${ok ? '' : '<button class="link" data-neu>Noch einmal</button>'}`; q('[data-ok]').onclick = () => zu(ok); const n = q('[data-neu]'); if (n) n.onclick = () => { stopp(); einmessen(app, done, back); }; };
  q('[data-los]').onclick = async () => { audio(); q('[data-los]').disabled = true; try { await input.startMic(); } catch { if (weg()) return; q('[data-los]').disabled = false; return sag('Ich komme nicht ans Mikrofon. Erlaub es in den Einstellungen und versuch es noch einmal.'); } if (weg()) return; q('[data-los]').remove(); q('.keysbox').hidden = false; q('h1').textContent = 'Eine nach der anderen'; q('.txt p').textContent = 'Von links nach rechts. Ich gehe von allein weiter.'; input.studyStart(); frag(); };
}

const BERICHT = [[60], [72], [60, 72], [60, 72], [62, 71], [62, 71], [65, 67], [60, 64, 67], [48, 60]];
/** Tonspur als WAV, mit den Angaben zum Gerät als Kommentar in der Datei */
function wav(parts, sr, info) {
  const n = parts.reduce((a, p) => a + p.length, 0), t = new TextEncoder().encode(JSON.stringify(info)), tl = t.length + 1 + ((t.length + 1) % 2), b = new DataView(new ArrayBuffer(44 + n * 2 + 20 + tl)); let at = 0; const s = (x) => { for (const c of x) b.setUint8(at++, c.charCodeAt(0)); }, u4 = (v) => { b.setUint32(at, v, true); at += 4; }, u2 = (v) => { b.setUint16(at, v, true); at += 2; };
  s('RIFF'); u4(b.byteLength - 8); s('WAVEfmt '); u4(16); u2(1); u2(1); u4(sr); u4(sr * 2); u2(2); u2(16); s('data'); u4(n * 2); for (const p of parts) for (const v of p) { b.setInt16(at, Math.max(-1, Math.min(1, v)) * 32767, true); at += 2; } s('LIST'); u4(12 + tl); s('INFOICMT'); u4(tl); for (const c of t) b.setUint8(at++, c); return new Blob([b.buffer], { type: 'audio/wav' });
}
/** Neun kurze Aufgaben im festen Takt aufnehmen und als Datei anbieten. Verschickt wird nur, was man selbst teilt */
export function bericht(app, done) {
  let tot = false, uhr, node, src; const stopp = () => { tot = true; clearTimeout(uhr); try { src?.disconnect(); node?.disconnect(); } catch { /* schon getrennt */ } input.clear(); }; onLeave(stopp);
  const q = seite(app, { titel: 'Mikrofon-Bericht', text: 'Wird etwas überhört? Dann nehme ich hier eine halbe Minute auf, während du ein paar Tasten spielst. Die Datei bleibt auf deinem Gerät, bis du sie selbst teilst. Sprich dabei am besten nicht.', back: true, mitte: '<strong class="heard"></strong><div class="keysbox"></div>', fuss: '<button class="btn" data-los>Aufnahme starten</button>' }), weg = () => tot || !q('.kl'); q('.keysbox').hidden = true; q('[data-back]').onclick = () => { stopp(); done(); };
  q('[data-los]').onclick = async () => {
    const ctx = audio(); q('[data-los]').disabled = true; try { await input.startMic(); } catch { if (weg()) return; q('[data-los]').disabled = false; q('.fb').textContent = 'Ich komme nicht ans Mikrofon.'; return; } if (weg()) return; q('[data-los]').remove(); q('.keysbox').hidden = false;
    const parts = [], K = new Keys(q('.keysbox'), 48, 72, { names: false, play: false }), log = []; let len = 0; src = ctx.createMediaStreamSource(input.stream()); node = ctx.createScriptProcessor(4096, 1, 1); node.onaudioprocess = (e) => { parts.push(new Float32Array(e.inputBuffer.getChannelData(0))); len += 4096; }; src.connect(node); node.connect(ctx.destination);
    const schritt = (i) => {
      if (weg()) return; K.unmark(); if (i === BERICHT.length) { q('.pbar i').style.width = '100%'; const info = { app: 'Tastatour', v: 1, sr: ctx.sampleRate, geraet: navigator.userAgent, mik: input.track(), klang: input.klang(), schritte: log }, f = new File([wav(parts, ctx.sampleRate, info)], 'tastatour-mikrofon.wav', { type: 'audio/wav' }); stopp(); const da = log.filter((x) => x.hit).length; q('h1').textContent = 'Fertig'; q('.txt p').textContent = `${da} von ${BERICHT.length} habe ich sofort erkannt. Teil die Datei mit der Person, die dir Tastatour gegeben hat. Darin sind nur diese Aufnahme und dein Gerätetyp.`; q('.heard').textContent = ''; q('.keysbox').hidden = true; q('.foot').innerHTML = '<button class="btn" data-t>Datei teilen</button><button class="link" data-z>Fertig</button>'; q('[data-t]').onclick = () => give(f); q('[data-z]').onclick = done; return; }
      const ms = BERICHT[i], e = { ms, t: len / ctx.sampleRate, hit: 0 }; log.push(e); q('.pbar i').style.width = `${i / BERICHT.length * 100}%`; q('h1').textContent = ms.length > 1 ? 'Zusammen spielen' : 'Spiel diese Taste'; q('.txt p').textContent = `Aufgabe ${i + 1} von ${BERICHT.length}. Einmal spielen, dann warten.`; q('.heard').textContent = ms.map(nameOf).join(' + '); ms.forEach((m) => K.mark(m, 'mark', nameOf(m)));
      input.expect(ms, { hit: () => { e.hit = Math.round((len / ctx.sampleRate - e.t) * 100) / 100; ms.forEach((m) => K.flash(m, 'ok', 300)); }, wrong: (m) => ((e.falsch ||= []).push(m)) }); uhr = setTimeout(() => schritt(i + 1), 3600);
    }; schritt(0);
  };
}
