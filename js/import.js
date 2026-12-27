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
/** Wiederholungen und Klammern (1., 2.) ausschreiben */
function unroll(ms) {
  const out = []; let from = 0, pass = 1, i = 0, guard = 0; const ends = (m) => [...m.querySelectorAll('ending')].filter((e) => e.getAttribute('type') === 'start').flatMap((e) => (e.getAttribute('number') || '').split(/[ ,]+/).map(Number).filter(Boolean));
  let volta = null;
  while (i < ms.length && guard++ < 4000) {
    const m = ms[i], rep = [...m.querySelectorAll('repeat')].map((r) => [r.getAttribute('direction'), +r.getAttribute('times') || 2]); const e = ends(m); if (e.length) volta = e;
    if (rep.some((r) => r[0] === 'forward') && from !== i) { from = i; pass = 1; }
    const skip = volta && !volta.includes(pass); if (!skip) out.push(m);
    const stop = [...m.querySelectorAll('ending')].some((x) => x.getAttribute('type') !== 'start'), back = rep.find((r) => r[0] === 'backward'); if (stop) volta = null;
    if (back && !skip && pass < Math.max(back[1], 2)) { pass++; i = from; volta = null; continue; }
    if (back && !skip) { from = i + 1; if (!ends(ms[i + 1] || m).length) pass = 1; }
    i++;
  }
  return out;
}
export function parseScore(doc, name = 'Stück') {
  const root = doc.documentElement; if (root.tagName !== 'score-partwise') throw fail('Diese MusicXML-Datei kann ich nicht lesen. Speichere sie in MuseScore noch einmal als MusicXML.');
  let parts = kids(root, 'part'); if (!parts.length) throw fail('In der Datei sind keine Noten.');
  // Klavier: eine Stimme mit zwei Systemen, sonst die ersten beiden Stimmen
  const two = parts.find((p) => p.querySelector('staves')?.textContent.trim() === '2'); parts = two ? [two] : parts.slice(0, 2);
  const notes = [], rests = [], bars = []; let key = null, meter = null, bpm = 0;
  parts.forEach((part, pi) => {
    let div = 1, start = 0, m = [4, 4];
    unroll(kids(part, 'measure')).forEach((ms, bi) => {
      let t = 0, max = 0, last = 0;
      for (const el of ms.children) {
        if (el.tagName === 'attributes') { div = +txt(el, 'divisions') || div; const k = one(el, 'key'), tm = one(el, 'time'); if (k) key ??= +txt(k, 'fifths') || 0; if (tm && txt(tm, 'beats')) { m = [txt(tm, 'beats').split('+').reduce((a, x) => a + (+x || 0), 0) || 4, +txt(tm, 'beat-type') || 4]; meter ??= m; } }
        else if (el.tagName === 'backup') t -= +txt(el, 'duration') / div; else if (el.tagName === 'forward') t += +txt(el, 'duration') / div;
        else if (el.tagName === 'direction' || el.tagName === 'sound') { const s = el.tagName === 'sound' ? el : el.querySelector('sound[tempo]'); if (!bpm && s?.getAttribute('tempo')) bpm = +s.getAttribute('tempo'); }
        else if (el.tagName === 'note') {
          if (one(el, 'grace')) continue; if (one(el, 'cue')) { if (!one(el, 'chord')) t += (+txt(el, 'duration') || 0) / div; continue; }
          const dur = (+txt(el, 'duration') || 0) / div, chord = !!one(el, 'chord'), at = chord ? last : t, hand = two ? (+txt(el, 'staff') >= 2 ? 'l' : 'r') : pi ? 'l' : 'r', p = one(el, 'pitch'), tb = start + at;
          if (p) { const letter = txt(p, 'step').toLowerCase(), acc = Math.round(+txt(p, 'alter') || 0), oct = +txt(p, 'octave'), midi = 12 * (oct + 1) + { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[letter] + acc; if (!notes.some((n) => n[0] === tb && n[2] === midi)) notes.push([tb, dur, midi, letter, acc, oct, hand, +el.querySelector('fingering')?.textContent || 0, bi, kids(el, 'tie').some((x) => x.getAttribute('type') === 'start') ? 1 : 0]); }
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
  return { id: 'own-' + Date.now().toString(36), title: title.slice(0, 80), by: by.slice(0, 80), level: 99, bpm: bpm || 80, key: Math.max(-7, Math.min(7, key || 0)), meter: meter || [4, 4], hands, notes, rests, bars };
}
