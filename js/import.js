// Eigene Noten einlesen: MusicXML (.xml, .musicxml), gepackt (.mxl) und MIDI (.mid)
import { parseMidi } from './midi.js';
const fail = (user) => Object.assign(new Error(user), { user });
const kids = (el, n) => [...el.children].filter((c) => c.tagName === n), one = (el, n) => kids(el, n)[0], txt = (el, n) => one(el, n)?.textContent.trim();

async function unzip(buf) {
  const v = new DataView(buf), u8 = new Uint8Array(buf); let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw fail('Die Datei ist beschädigt. Lade sie noch einmal herunter.');
  const files = {}; let p = v.getUint32(e + 16, true);
  for (let i = v.getUint16(e + 10, true); i > 0; i--) {
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl)), at = v.getUint32(p + 42, true);
    files[name] = { method, size, at: at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true) }; p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  const read = async (n) => { const f = files[n], raw = u8.subarray(f.at, f.at + f.size); return new TextDecoder().decode(f.method ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer() : raw); };
  const box = files['META-INF/container.xml'] && /full-path="([^"]+)"/.exec(await read('META-INF/container.xml'))?.[1];
  const main = files[box] ? box : Object.keys(files).find((n) => /\.(musicxml|xml)$/i.test(n) && !n.startsWith('META-INF')); if (!main) throw fail('In der Datei sind keine Noten.');
  return read(main);
}
export async function importScore(file) {
  if (file.size > 12e6) throw fail('Die Datei ist zu groß. Nimm eine, in der nur dieses Stück steckt.');
  const buf = await file.arrayBuffer(); if (buf.byteLength < 4) throw fail('Die Datei ist leer.');
  const h = new Uint8Array(buf, 0, 4); if (['MThd', 'RIFF'].includes(String.fromCharCode(...h))) return parseMidi(buf, file.name);
  if (/\.(midi?|kar)$/i.test(file.name)) throw fail('Diese MIDI-Datei ist beschädigt. Lade sie noch einmal herunter oder nimm eine andere.');
  if (String.fromCharCode(...h) === '%PDF') throw fail('Ein PDF kann ich nicht lesen. Nimm MusicXML oder MIDI, oder gib die Noten mit „Noten abtippen“ ein.');
  const xml = h[0] === 80 && h[1] === 75 ? await unzip(buf) : new TextDecoder(h[0] === 0xfe ? 'utf-16be' : h[0] === 0xff ? 'utf-16le' : 'utf-8').decode(buf);
  return parseScore(new DOMParser().parseFromString(xml, 'application/xml'), file.name);
}
const endings = (m) => [...m.querySelectorAll('ending')].filter((e) => e.getAttribute('type') === 'start').flatMap((e) => (e.getAttribute('number') || '').split(/[ ,]+/).map(Number).filter(Boolean)), closes = (m) => [...m.querySelectorAll('ending')].some((x) => x.getAttribute('type') !== 'start');
/** Wiederholungen und Klammern (1., 2., 3.) ausschreiben. Liefert Taktnummern */
function repeats(ms) {
  const out = []; let from = 0, pass = 1, i = 0, guard = 0, volta = null;
  while (i < ms.length && guard++ < 4000) {
    const m = ms[i], rep = [...m.querySelectorAll('repeat')].map((r) => [r.getAttribute('direction'), +r.getAttribute('times') || 2]), e = endings(m); if (e.length) volta = e;
    if (rep.some((r) => r[0] === 'forward') && from !== i) { from = i; pass = 1; }
    const skip = volta && !volta.includes(pass), last = volta; if (!skip) out.push(i);
    const stop = closes(m), back = rep.find((r) => r[0] === 'backward'); if (stop) volta = null;
    // So oft, wie Klammern da sind: Hinter der zweiten kann noch eine dritte stehen
    const times = back ? Math.max(back[1], 2, ...(last || []), ...(ms[i + 1] ? endings(ms[i + 1]) : [])) : 0;
    if (back && !skip && pass < times) { pass++; i = from; volta = null; continue; }
    if (back && !skip) { from = i + 1; if (!endings(ms[i + 1] || m).length) pass = 1; }
    if (stop && !back && !skip) { from = i + 1; pass = 1; }
    i++;
  }
  return out;
}
/** Sprünge finden: D.C., D.S., Fine und Coda, als Klangangabe oder als Wort */
function signs(ms) {
  const has = (m, k) => [...m.querySelectorAll('sound')].some((s) => s.getAttribute(k)), says = (m, re) => [...m.querySelectorAll('words')].some((w) => re.test(w.textContent)), find = (k, re) => { const i = ms.findIndex((m) => has(m, k)); return i >= 0 || !re ? i : ms.findIndex((m) => says(m, re)); }, codas = ms.map((m, i) => (m.querySelector('coda') ? i : -1)).filter((i) => i >= 0);
  const dc = find('dacapo', /\bd\.?\s?c\.|da capo/i), ds = find('dalsegno', /\bd\.?\s?s\.|dal segno/i), jump = dc < 0 ? ds : ds < 0 ? dc : Math.min(dc, ds); if (jump < 0) return null;
  let segno = find('segno'); if (segno < 0) segno = ms.findIndex((m) => m.querySelector('segno'));
  let coda = find('coda'), to = find('tocoda', /^\s*(to|zur) coda/i); if (coda < 0 && codas.length) coda = codas.at(-1); if (to < 0 && codas.length > 1) to = codas[0];
  return { jump, start: jump === dc ? 0 : Math.max(0, segno), fine: find('fine', /^\s*fine\s*$/i), to: coda > to ? to : -1, coda };
}
/** Die Takte in der Reihenfolge, in der man sie spielt */
function unroll(ms) {
  const seq = repeats(ms), s = signs(ms); if (!s) return seq.map((i) => ms[i]);
  const cut = seq.slice(0, seq.lastIndexOf(s.jump) + 1), V = []; let v = null; ms.forEach((m, i) => { if (endings(m).length) v = { m: i }; V[i] = v; if (closes(m)) v = null; });
  // Nach dem Sprung ohne Wiederholungen, von den Klammern nur die letzte
  const later = (i) => { let e = i; while (V[e + 1] && V[e + 1] === V[i]) e++; return !!V[e + 1]; };
  for (let i = s.start, n = 0; i < ms.length && n < 4000; n++) { if (!(V[i] && later(i))) cut.push(i); if (i === s.fine) break; if (i === s.to) { i = s.coda; continue; } i++; }
  return cut.map((i) => ms[i]);
}
const SINGT = /gesang|gsang|voc|voice|stimme|sing|sopran|alt\b|alto|tenor|bari|choir|chor|lead|melod/i, TASTEN = /piano|klavier|pno|keyb|fl[üu]gel|clavier/i;
/** Welche Stimmen spielt das Klavier? Ein Klavier mit zwei oder drei Systemen, sonst zwei einzelne Stimmen. rest: was wegbleibt */
function voicesOf(root) {
  const all = kids(root, 'part').map((el) => { const i = el.getAttribute('id'), p = [...root.querySelectorAll('score-part')].find((x) => x.getAttribute('id') === i); return { el, name: (p && txt(p, 'part-name')) || '', st: Math.max(1, ...[...el.querySelectorAll('staves')].map((x) => +x.textContent || 1)), sung: !!el.querySelector('lyric') }; }).filter((p) => p.el.querySelector('pitch'));
  const big = all.filter((p) => p.st > 1), solo = big.find((p) => TASTEN.test(p.name)) || big[0]; let use = solo ? [solo] : all;
  if (!solo && all.length > 2) { const named = all.filter((p) => TASTEN.test(p.name)), rest = all.filter((p) => !p.sung && !SINGT.test(p.name)), l = named.length ? named : rest.length ? rest : all; use = l.length > 2 ? (l.length === 3 ? l.slice(1) : [l[0], l.at(-1)]) : l; }
  return { use, two: !!solo, rest: all.filter((p) => !use.includes(p)).map((p, i) => p.name || `Stimme ${i + 1}`) };
}
export function parseScore(doc, name = 'Stück') {
  const root = doc.documentElement; if (root.tagName !== 'score-partwise') throw fail('Diese MusicXML-Datei kann ich nicht lesen. Speichere sie in MuseScore noch einmal als MusicXML.');
  const { use, two, rest } = voicesOf(root), parts = use.map((p) => p.el); if (!parts.length) throw fail('In der Datei sind keine Noten.');
  const notes = [], rests = [], bars = []; let key = null, meter = null, bpm = 0;
  parts.forEach((part, pi) => {
    let div = 1, start = 0, m = [4, 4];
    // Bei drei Systemen entscheidet der Schlüssel, wohin das mittlere gehört. Oben ist rechts, unten ist links
    const st = use[pi].st, clef = (n) => [...part.querySelectorAll('clef')].find((c) => (+c.getAttribute('number') || 1) === n), side = (n) => (n <= 1 ? 'r' : n >= st || (clef(n) && txt(clef(n), 'sign') === 'F') ? 'l' : 'r');
    unroll(kids(part, 'measure')).forEach((ms, bi) => {
      let t = 0, max = 0, last = 0;
      for (const el of ms.children) {
        if (el.tagName === 'attributes') { div = +txt(el, 'divisions') || div; const k = one(el, 'key'), tm = one(el, 'time'); if (k) key ??= +txt(k, 'fifths') || 0; if (tm && txt(tm, 'beats')) { m = [txt(tm, 'beats').split('+').reduce((a, x) => a + (+x || 0), 0) || 4, +txt(tm, 'beat-type') || 4]; meter ??= m; } }
        else if (el.tagName === 'backup') t -= +txt(el, 'duration') / div; else if (el.tagName === 'forward') t += +txt(el, 'duration') / div;
        else if (el.tagName === 'direction' || el.tagName === 'sound') { const s = el.tagName === 'sound' ? el : el.querySelector('sound[tempo]'); if (!bpm && s?.getAttribute('tempo')) bpm = +s.getAttribute('tempo'); }
        else if (el.tagName === 'note') {
          if (one(el, 'grace')) continue; if (one(el, 'cue')) { if (!one(el, 'chord')) t += (+txt(el, 'duration') || 0) / div; continue; }
          const dur = (+txt(el, 'duration') || 0) / div, chord = !!one(el, 'chord'), at = chord ? last : t, hand = two ? side(+txt(el, 'staff') || 1) : pi ? 'l' : 'r', p = one(el, 'pitch'), tb = start + at;
          if (p) { const letter = txt(p, 'step').toLowerCase(), acc = Math.round(+txt(p, 'alter') || 0), oct = +txt(p, 'octave'), midi = 12 * (oct + 1) + { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[letter] + acc; if (midi >= 21 && midi <= 108 && !notes.some((n) => n[0] === tb && n[2] === midi)) notes.push([tb, dur, midi, letter, acc, oct, hand, +el.querySelector('fingering')?.textContent || 0, bi, kids(el, 'tie').some((x) => x.getAttribute('type') === 'start') ? 1 : 0]); }
          else if (one(el, 'rest') && (txt(el, 'voice') || '1') % 4 === 1 && dur) rests.push([tb, dur, hand, bi]);
          if (!chord) { last = t; t += dur; }
        }
        max = Math.max(max, t);
      }
      const full = (m[0] * 4) / m[1], len = max > .01 ? max : full; if (!pi) bars[bi] = [start, len]; start = bars[bi] ? bars[bi][0] + bars[bi][1] : start + len;
    });
  });
  if (!notes.length) throw fail('In der Datei sind keine Noten.');
  notes.sort((a, b) => a[0] - b[0] || a[2] - b[2]); const r3 = (x) => Math.round(x * 1e4) / 1e4; notes.forEach((n) => { n[0] = r3(n[0]); n[1] = r3(n[1]); });
  if (bpm > 300 || bpm < 20) bpm = 0;
  const hands = ['r', 'l'].filter((h) => notes.some((n) => n[6] === h)).join('');
  const title = root.querySelector('work-title')?.textContent.trim() || txt(root, 'movement-title') || name.replace(/\.[^.]+$/, ''), by = [...root.querySelectorAll('creator')].find((c) => c.getAttribute('type') === 'composer')?.textContent.trim() || 'Eigene Noten';
  return { id: 'own-' + Date.now().toString(36), title: title.slice(0, 80), by: by.slice(0, 80), level: 99, bpm: bpm || 80, key: Math.max(-7, Math.min(7, key || 0)), meter: meter || [4, 4], hands, notes, rests, bars, ...(rest.length ? { ohne: rest.slice(0, 4).map((x) => x.slice(0, 30)) } : {}) };
}
