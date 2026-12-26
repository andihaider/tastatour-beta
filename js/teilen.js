// Eigene Stücke als Datei weitergeben und wieder einlesen. Fremde Dateien werden Feld für Feld geprüft
import { parseChord, symText } from './theory.js';
import { compose, refit, STYLES, METERS } from './blatt.js';
import { assemble } from './editor.js';
import { isIOS, isAndroid } from './extra.js';
const fail = (user) => Object.assign(new Error(user), { user }), BAD = 'Diese Datei konnte ich nicht lesen.';
/** Stück → Text. Nur das Nötige: Akkorde, eingetippte Noten oder fertige Noten */
export function pack(o) {
  const { title, by, bpm, key, meter } = o, head = { title, by, bpm, key, meter };
  return JSON.stringify({ tastatour: 'stück', v: 1, ...head, ...(o.chart ? { chart: o.chart } : o.src ? { src: o.src } : { notes: o.notes, rests: o.rests, bars: o.bars, hands: o.hands, ...(o.rough ? { rough: true } : {}) }) });
}
const num = (x, a, b) => typeof x === 'number' && x >= a && x <= b, int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b, need = (ok) => { if (!ok) throw fail(BAD); }, list = (x, n) => { need(Array.isArray(x) && x.length <= n); return x; };
/** Text → geprüftes Stück mit neuer Kennung */
export function unpack(text, id) {
  let p; try { p = JSON.parse(text); } catch { throw fail(BAD); } need(p && typeof p === 'object');
  if (p.tastatour !== 'stück') throw fail(p.v && p.lessons ? 'Das ist eine Sicherung. Die lädst du in den Einstellungen.' : BAD);
  const str = (x, d) => (typeof x === 'string' && x.trim() ? x.trim().slice(0, 100) : d), head = { id, title: str(p.title, 'Stück'), by: str(p.by, 'Weitergegeben'), bpm: Math.round(num(p.bpm, 20, 320) ? p.bpm : 80), key: int(p.key, -7, 7) ? p.key : 0, meter: list(p.meter, 2) }; need(head.meter.length === 2 && int(head.meter[0], 1, 32) && [1, 2, 4, 8, 16].includes(head.meter[1]));
  if (p.chart) {
    need(METERS.includes(head.meter.join('/'))); const bars = list(p.chart.bars, 512).map((b) => list(b, 4).map((s) => { need(typeof s === 'string' && s.length < 12); try { parseChord(s); symText(s); } catch { throw fail(BAD); } return s; })).filter((b) => b.length); need(bars.length);
    return compose({ ...head, chart: { bars: refit(bars, head.meter), style: STYLES.some(([x]) => x === p.chart.style) ? p.chart.style : 'ruhig', times: int(p.chart.times, 1, 4) ? p.chart.times : 1 } });
  }
  if (p.src) { const hand = (l) => list(l || [], 8000).map((e) => { list(e, 3); need(num(e[0], .02, 64)); return [e[0], list(e[1], 10).map((m) => { need(int(m, 0, 127)); return m; })]; }), src = { r: hand(p.src.r), l: hand(p.src.l) }; need([...src.r, ...src.l].some((e) => e[1].length) && ['r', 'l'].every((h) => src[h].reduce((s, e) => s + e[0], 0) <= 2000 * head.meter[0] * 4 / head.meter[1])); return assemble({ ...head, src }); }
  const bars = list(p.bars, 2000).map((b) => { need(num(b?.[0], 0, 1e5) && num(b[1], .1, 32)); return [b[0], b[1]]; }); need(bars.length && bars.every((b, i) => !i || Math.abs(b[0] - bars[i - 1][0] - bars[i - 1][1]) < .02)); const at = (t, b) => int(b, 0, bars.length - 1) && num(t, 0, 1e5);
  const STEP = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, notes = list(p.notes, 30000).map((n) => { list(n, 10); need(at(n[0], n[8]) && num(n[1], 0, 256) && int(n[2], 0, 127) && Object.hasOwn(STEP, n[3]) && int(n[4], -2, 2) && int(n[5], -2, 10) && STEP[n[3]] + n[4] + (n[5] + 1) * 12 === n[2] && 'rl'.includes(n[6]) && n[6].length === 1 ); return [...n.slice(0, 7), int(n[7], 0, 5) ? n[7] : 0, n[8], n[9] ? 1 : 0]; });
  const rests = list(p.rests || [], 30000).map((n) => { list(n, 4); need(at(n[0], n[3]) && num(n[1], 0, 256) && (n[2] === 'r' || n[2] === 'l')); return n.slice(0, 4); }); need(notes.length);
  return { ...head, hands: ['r', 'l'].filter((h) => notes.some((n) => n[6] === h)).join(''), notes, rests, bars, level: 99, ...(p.rough ? { rough: true } : {}) };
}
/** Datei anbieten: am Handy über „Teilen“, sonst als Download. false: abgebrochen */
export async function give(one) {
  const files = [].concat(one); // Alle auf einmal: Nach dem ersten Teilen erlaubt das Handy kein zweites ohne neuen Tipp
  try { if ((isIOS || isAndroid) && navigator.canShare?.({ files })) { await navigator.share({ files }); return true; } } catch (e) { if (e.name === 'AbortError') return false; }
  for (const file of files) { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); if (files.length > 1) await new Promise((ok) => setTimeout(ok, 250)); } return true;
}
export const pieceFile = (o) => new File([pack(o)], `${o.title.toLowerCase().replace(/[^a-z0-9äöüß]+/g, '-').replace(/^-|-$/g, '') || 'stueck'}.tastatour.json`, { type: 'application/json' });
