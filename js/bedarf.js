// Was verlangt dieses Stück? Liest Anforderungen aus den Noten, vergleicht mit dem Lernstand und baut ein passendes Aufwärmen
import { compile, stepOf, pcOf, fifthsOf, tonicOf, scaleTones, write, chordTones } from './theory.js';
import { scaleSong, cadence } from './gen.js';
import { LESSONS } from './course.js';
import { lessonDone } from './game.js';
import { icon, esc, sheet } from './ui.js';
import { runStep } from './steps.js';
import { stopAll } from './audio.js';
import { toni, tiles, countUp, fanfare } from './fx.js';

const SHARP = ['Fis', 'Cis', 'Gis', 'Dis', 'Ais', 'Eis', 'His'], FLAT = ['B', 'Es', 'As', 'Des', 'Ges', 'Ces', 'Fes'], und = (l) => (l.length < 2 ? l[0] : `${l.slice(0, -1).join(', ')} und ${l.at(-1)}`);
const frac = (x) => { const f = ((x % 1) + 1) % 1; return f > .999 ? 0 : f; }, near = (a, b) => Math.abs(a - b) < .02;
const pcRoot = (t) => pcOf(chordTones(t)[0].midi), ROOTS = [...'cdefgab'].flatMap((l) => ['', '#', 'b'].map((a) => l + a)).filter((r) => !['e#', 'b#', 'cb', 'fb'].includes(r)), TRI = ROOTS.flatMap((r) => ['', 'm'].map((q) => ({ n: r + q, pc: chordTones(r + q).map((x) => pcOf(x.midi)), f: fifthsOf(r, !!q) }))).filter((x) => Math.abs(x.f) < 8);
const keyLesson = (k) => ({ 1: 'blatt7', '-1': 'blatt7', 2: 'dadur', 3: 'dadur', '-2': 'btonarten', '-3': 'btonarten', 4: 'zirkel', '-4': 'esas', 5: 'esas', '-5': 'esas' }[k] || 'fisdur');
/** Töne je Hand zu gleichzeitigen Griffen gebündelt */
function grips(c, h) { const m = new Map(); for (const n of c.notes) if (n.hand === h && !n.tied) { const k = n.t.toFixed(3); (m.get(k) || m.set(k, { t: n.t, bar: n.bar, n: [] }).get(k)).n.push(n); } return [...m.values()].sort((a, b) => a.t - b.t); }
/** Akkord je Takt: aus Symbolen oder nach Gewicht der Töne geraten */
export function harmony(c) {
  if (c.chords?.length) return c.chords.map((x) => x.n);
  const key = c.song.key || 0, bars = c.voices[0].bars;
  return bars.map((b, i) => {
    const w = Array(12).fill(0), ns = c.notes.filter((n) => n.bar === i); if (!ns.length) return null; const low = Math.min(...ns.map((n) => n.midi)); let sum = 0;
    for (const n of ns) { const v = Math.min(n.dur, 2) * (n.midi === low ? 2.2 : 1); w[pcOf(n.midi)] += v; sum += v; }
    let best = null; for (const { n, pc, f } of TRI) { const fit = pc.reduce((a, x) => a + w[x], 0) / sum + (pcOf(low) === pc[0] ? .12 : 0) - (pc.some((x) => !w[x]) ? .1 : 0) - Math.abs(f - key) * .012; if (!best || fit > best[0] + 1e-9) best = [fit, n]; }
    return best && best[0] > .72 ? best[1] : null;
  });
}
/** Dur oder Moll: Womit endet der Bass, und ist die siebte Stufe erhöht? */
export function home(c) {
  const key = c.song.key || 0, last = Math.max(...c.notes.map((n) => n.t)), end = Math.min(...c.notes.filter((n) => n.t + (n.full || n.dur) > last).map((n) => n.midi)), dur = tonicOf(key, false), moll = tonicOf(key, true);
  return pcOf(end) === pcRoot(moll) ? [moll, 'moll'] : [dur, 'dur'];
}
/** Schwierigster Takt samt Hand, dort lohnt sich Üben zuerst */
export function crux(c) {
  const score = c.voices[0].bars.map(() => ({ r: 0, l: 0 })), s = 60 / (c.song.bpm || 80);
  for (const h of 'rl') for (const g of grips(c, h)) { const len = (c.voices[0].bars[g.bar]?.len || c.barBeats) * s; score[g.bar][h] += (1 + (g.n.length - 1) * .4 + g.n.filter((n) => n.acc != null).length * .4 + (Math.max(...g.n.map((n) => n.midi)) - Math.min(...g.n.map((n) => n.midi)) > 9 ? .4 : 0)) / len * (h === 'l' ? 1.25 : 1); }
  const at = score.reduce((a, x, i) => (x.r + x.l > score[a].r + score[a].l + 1e-6 ? i : a), 0);
  return { bar: at, hand: score[at].l > score[at].r ? 'l' : 'r' };
}
/** Liste der Anforderungen: { id, title, text, bar, lesson } in der Reihenfolge des Lernpfads */
function scan(c) {
  const song = c.song, out = [], add = (id, bar, title, text, lesson) => out.push({ id, bar, title, text, lesson }), s = 60 / (song.bpm || 80), ns = c.notes.filter((n) => !n.tied), G = { r: grips(c, 'r'), l: grips(c, 'l') }, all = [...G.r, ...G.l].sort((a, b) => a.t - b.t), key = song.key || 0, off = c.voices[0].bars[0].len < c.barBeats - .01 ? c.voices[0].bars[0].len : 0, compound = c.meter[1] === 8 && c.meter[0] % 3 === 0;
  const first = (l, f, min = 1) => { const m = l.filter(f); return m.length >= min ? m[0].bar : -1; }, span = (g) => Math.max(...g.n.map((n) => n.midi)) - Math.min(...g.n.map((n) => n.midi)), third = (d) => near(d, 1 / 3) || near(d, 1 / 6) || near(d, 2 / 3);
  let b;
  if (key) add('key', 0, `${Math.abs(key)} ${key > 0 ? (key > 1 ? 'Kreuze' : 'Kreuz') : 'Be'} am Anfang`, `${und((key > 0 ? SHARP : FLAT).slice(0, Math.abs(key)))} ${Math.abs(key) > 1 ? 'gelten' : 'gilt'} im ganzen Stück. Die Tonleiter dazu ist das beste Aufwärmen.`, keyLesson(key));
  if (c.meter[0] === 3 && c.meter[1] === 4) add('drei', 0, 'Drei Schläge im Takt', 'Die Eins ist schwer, zwei und drei sind leicht.', 'dreivier');
  if (compound) add('sechs', 0, `${c.meter.join('/')}-Takt`, 'Je drei Achtel bilden einen Schwung. Zähl die Schwünge, nicht jedes Achtel.', 'greensleeves');
  if (c.meter[0] === 5 || c.meter[0] === 7) add('fuenf', 0, `${c.meter[0]} Schläge im Takt`, `Zähl ${c.meter[0] === 5 ? 'drei plus zwei' : 'vier plus drei'}, dann verlierst du die Eins nicht.`, 'fuenfviertel');
  if (G.r.length && G.l.length) add('beide', Math.max(G.r[0].bar, G.l[0].bar), 'Beide Hände zusammen', 'Erst jede Hand allein, dann langsam zusammen. So merkst du dir beide.', 'ode');
  if (!compound && (b = first(ns, (n) => near(n.dur, .25), 4)) >= 0) add('16', b, 'Sechzehntel', 'Vier Töne auf einen Schlag. Zähl eins-e-und-e.', 'sechzehntel');
  else if (!compound && (b = first(ns, (n) => near(n.dur, .5), 2)) >= 0) add('8', b, 'Achtel', 'Zwei Töne auf einen Schlag. Zähl eins-und-zwei-und.', 'achtel');
  if (!compound && (b = first(ns, (n) => near(n.dur, .75), 2)) >= 0) add('punkt16', b, 'Punktierte Achtel', 'Lang und kurz. Der kurze Ton gehört schon zum nächsten Schlag.', 'punktachtel');
  else if (!compound && (b = first(ns, (n) => near(n.dur, 1.5), 2)) >= 0) add('punkt', b, 'Punktierte Viertel', 'Halt den Ton anderthalb Schläge, dann kommt das Achtel auf „und“.', 'punkt');
  if ((b = first(ns, (n) => third(n.dur), 3)) >= 0) add('tri', b, 'Triolen', 'Drei gleich lange Töne auf einen Schlag. Sprich dazu: Me-lo-die.', 'triolen');
  if (!compound && (b = first(ns, (n) => near(frac(n.t - off), .5) && (n.full || n.dur) > .99, 3)) >= 0) add('syn', b, 'Synkopen', 'Der Ton kommt zwischen den Schlägen und bleibt darüber liegen.', 'synkope');
  if ((b = first([...G.r, ...G.l].sort((x, y) => x.t - y.t), (g) => g.n.length > 2, 2)) >= 0) add('akk', b, 'Akkorde greifen', 'Drei Finger oder mehr fallen gleichzeitig. Forme den Griff schon in der Luft.', 'cdur');
  if ((b = first(ns, (n) => n.midi >= 81 || n.midi <= 40, 2)) >= 0) add('weit', b, 'Ganz hohe oder tiefe Töne', 'Hilfslinien liest du leichter, wenn du vom nächsten C aus zählst.', 'tief');
  if ((b = first(all, (g) => g.n.length > 1 && span(g) === 12, 3)) >= 0) add('okt', b, 'Oktaven', 'Acht Tasten auseinander. Handgelenk locker, nach jedem Griff loslassen.', 'oktaven');
  const big = all.filter((g) => g.n.length > 1 && span(g) > 12).sort((x, y) => span(y) - span(x))[0];
  if (big) { const m = [...big.n].sort((x, y) => x.midi - y.midi); add('griff', big.bar, 'Sehr weite Griffe', `Der größte Griff ist ${stepOf(m.at(-1).p) - stepOf(m[0].p) + 1} weiße Tasten breit. Passt er nicht in deine Hand, spiel ihn schnell von unten nach oben.`, 'arpeggio'); }
  // Linke Hand: gebrochene Akkorde, eng oder weit
  const L = new Map(); G.l.forEach((g) => (L.get(g.bar) || L.set(g.bar, []).get(g.bar)).push(g)); const run = [...L].filter(([, g]) => g.length >= 4 && g.filter((x) => x.n.length === 1).length >= g.length * .7 && g.slice(1).reduce((a, x, i) => a + Math.abs(x.n[0].midi - g[i].n[0].midi), 0) / (g.length - 1) >= 2.6), width = ([, g]) => Math.max(...g.flatMap((x) => x.n.map((n) => n.midi))) - Math.min(...g.flatMap((x) => x.n.map((n) => n.midi)));
  if (run.length > 1) { const w = run.filter((x) => width(x) > 14); if (w.length > 1) add('welle', w[0][0], 'Weite Wellen links', 'Die Hand kann nicht alles auf einmal greifen. Der Unterarm wandert mit.', 'wellen'); else add('brech', run[0][0], 'Gebrochene Akkorde links', 'Greif zuerst den ganzen Akkord auf einmal. Dann erst Ton für Ton.', 'alberti'); }
  // Ein Muster, das über viele Takte gleich bleibt
  const shape = (i) => (L.get(i) || []).map((g) => `${(g.t - c.voices[0].bars[i].start).toFixed(2)}:${g.n.map((n) => n.midi - L.get(i)[0].n[0].midi).join('+')}`).join(' '); let same = 1, from = 0, best = [0, 0]; for (let i = 1; i < c.bars; i++) { if ((L.get(i) || []).length > 3 && shape(i).split(' ').map((x) => x.split(':')[0]).join() === shape(i - 1).split(' ').map((x) => x.split(':')[0]).join()) { same++; if (same > best[0]) best = [same, from]; } else { same = 1; from = i; } }
  if (best[0] >= 6) add('muster', best[1], 'Ein Muster ohne Pause', 'Links läuft lange dasselbe. Es muss von allein gehen, bevor rechts dazukommt.', 'ostinato');
  const rate = Object.fromEntries(['r', 'l'].map((h) => { const w = new Map(); G[h].forEach((g) => { const k = Math.floor((g.t * s) / 2); w.set(k, (w.get(k) || 0) + 1); }); const v = [...w.values()].sort((x, y) => x - y); return [h, (v[Math.floor((v.length - 1) * .8)] || 0) / 2]; }));
  const f = rate.r >= rate.l ? 'r' : 'l'; if (rate[f] >= 5.5) add('tempo', crux(c).bar, `Schnelle Finger ${f === 'r' ? 'rechts' : 'links'}`, `Hier kommen etwa ${Math.round(rate[f])} Töne in der Sekunde. Fang mit halbem Tempo an.`, 'hanon');
  // Drei gegen zwei: Triolen in einer Hand, gerade Achtel oder Sechzehntel in der anderen, im selben Schlag
  if (!compound) { const beat = (h, f2) => new Set(G[h].filter((g) => f2(frac(g.t - off))).map((g) => Math.floor(g.t - off + 1e-3))), t3 = (x) => near(x, 1 / 3) || near(x, 2 / 3), t2 = (x) => near(x, .5) || near(x, .25) || near(x, .75); for (const [x, y] of ['rl', 'lr']) { const e = beat(y, t2), hit = [...beat(x, t3)].filter((k) => e.has(k)); if (hit.length > 1) { const t = hit[0] + off; add('drei2', c.voices[0].bars.findIndex((q) => q.start + q.len > t + 1e-3), 'Zwei gegen drei', 'Die Hände teilen den Schlag verschieden auf. Lern sie einzeln, bis beide von allein laufen.', 'zweidrei'); break; } } }
  // Zwei Stimmen in einer Hand: ein Ton klingt weiter, während darunter andere kommen
  const poly = (h) => { const l = c.notes.filter((n) => n.hand === h && !n.tied); let a = 0; return l.filter((n, i) => { while (n.t - l[a].t >= 8) a++; for (let k = a; k < i; k++) { const m = l[k]; if (m.t < n.t - .02 && m.t + (m.full || m.dur) > n.t + .1 && m.midi !== n.midi) return true; } return false; }); }, p = [...poly('r'), ...poly('l')].sort((x, y) => x.t - y.t);
  if (p.length > 5) add('stimmen', p[0].bar, 'Zwei Stimmen in einer Hand', 'Ein Ton bleibt liegen, während andere Finger weiterspielen. Hör auf den langen.', 'stimmen');
  if (c.bars >= 40) add('lang', 0, `${c.bars} Takte lang`, 'Lern es in Abschnitten und fang auch mal hinten an.', 'langstueck');
  return out;
}
const known = new WeakMap(), idx = (l) => LESSONS.findIndex((x) => x.id === l);
/** Was ein Stück verlangt, in der Reihenfolge des Lernpfads. Die Suche läuft je Stück nur einmal */
export function needs(c) {
  if (!known.has(c)) known.set(c, scan(c)); return known.get(c).map((x) => ({ ...x, bar: Math.max(0, x.bar), stage: LESSONS[idx(x.lesson)].stage + 1, done: lessonDone(x.lesson), i: idx(x.lesson) })).sort((x, y) => x.i - y.i);
}
/** Drei kurze Schritte: Tonart in die Finger, Akkorde des Stücks, schwerste Stelle langsam */
export function warmup(song) {
  const c = compile(song), [tonic, mode] = home(c), steps = [], both = song.r && song.l && lessonDone('zusammen1'), hand = song.r ? 'r' : 'l', key = song.key || 0;
  if (lessonDone('skala')) { const h = both ? 'b' : hand; steps.push({ t: 'play', mode: 'wait', hands: h, title: 'Die Tonleiter dazu', song: scaleSong(tonic, mode === 'moll' && c.notes.some((n) => n.p.acc !== 0 && n.acc != null) ? 'harm' : mode, { hands: h }) }); }
  else { const lo = scaleTones(tonic, mode, hand === 'r' ? 4 : 3).slice(0, 5).map((p) => (p.midi > (hand === 'r' ? 69 : 57) ? { ...p, oct: p.oct - 1 } : p)).map(write), f = hand === 'r' ? '12345' : '54321', up = lo.map((n, i) => `${n}'${f[i]}`); steps.push({ t: 'play', mode: 'wait', hands: hand, title: 'Fünf Töne zum Warmwerden', song: { id: 'seq', title: 'Fünf Töne', bpm: 66, key, [hand]: `${up.slice(0, 4).join(' ')} | ${up[4]} ${up.slice(1, 4).reverse().join(' ')} | ${lo[0]}:4'${f[0]}` } }); }
  const ch = [...new Set(harmony(c).filter(Boolean))].slice(0, 4); if (ch.length > 1 && lessonDone('cdur')) { const h = lessonDone('fgdur') ? 'b' : 'r'; steps.push({ t: 'play', mode: 'wait', hands: h, title: 'Akkorde aus dem Stück', song: cadence(ch, { key, hands: h, title: `Akkorde aus ${song.title}` }) }); }
  const x = crux(c); steps.push({ t: 'play', mode: 'wait', hands: x.hand, title: `Die dichteste Stelle, Takt ${x.bar + 1}`, song, from: x.bar, to: x.bar });
  return steps;
}
export const needText = (song) => { const l = needs(compile(song)), n = l.filter((x) => x.done).length; return n === l.length ? 'Du hast alles dafür gelernt' : `${n} von ${l.length} Dingen kannst du schon`; };

/** Bildschirm. h: { app, song, play, back, idle, activity, reward, sum, closing, lesson(l), hear(bar), spot(bar) } */
export function needPage(h) {
  const { app, song } = h, c = compile(h.play), l = needs(c), n = l.filter((x) => x.done).length, nx = l.find((x) => !x.done), again = () => needPage(h);
  h.idle(); app.className = 'full'; app.innerHTML = `<div class="screen plan-s need"><header class="top"><button class="ic" data-b aria-label="Zurück">${icon('back')}</button><div class="pbar"><i style="width:${Math.round((n / (l.length || 1)) * 100)}%"></i></div><b class="pct">${n}/${l.length}</b></header>
    <div class="scroll"><h1>Das brauchst du für ${esc(song.title)}</h1><p class="lead">${!l.length ? 'Dieses Stück kannst du sofort spielen.' : !nx ? 'Alles davon hast du schon gelernt. Jetzt geht es nur noch ums Üben.' : n ? 'Was ein Häkchen hat, kennst du aus dem Lernpfad.' : 'Tipp etwas an, dann zeige ich dir die Stelle und die Lektion dazu.'}</p>
      <ul class="secs">${l.map((x, i) => `<li><button data-n="${i}" class="${x === nx ? 'cur' : ''}"><b class="${x.done ? 'full' : ''}">${x.done ? icon('check') : i + 1}</b><span class="t">${x.title}<small>${x.done ? 'Kannst du' : `Lernst du in Stufe ${x.stage}`}</small></span>${icon('next')}</button></li>`).join('')}</ul><section class="steg" hidden><h2 class="lh">Stücke auf dem Weg dorthin</h2><p class="lp">Jedes davon übt etwas, das du für ${esc(song.title)} brauchst.</p><ul class="secs"></ul></section></div>
    <div class="foot col"><button class="btn" data-w>Drei Minuten aufwärmen</button></div></div>`;
  const $ = (s) => app.querySelector(s); $('[data-b]').onclick = h.back; $('[data-w]').onclick = () => warmRun(h, again);
  h.rungs?.(song).then((r) => { const box = $('.steg'); if (!box?.isConnected || !r.length) return; const cur = r.find((x) => !x.ok); box.hidden = false; box.querySelector('ul').innerHTML = r.map((x, i) => `<li><button data-r="${i}" class="${x === cur ? 'cur' : ''}"><b class="${x.ok ? 'full' : ''}">${x.ok ? icon('check') : icon('note')}</b><span class="t">${esc(x.song.title)}<small>Stufe ${x.song.level}: ${x.why}</small></span>${icon('next')}</button></li>`).join(''); box.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => h.other(r[+b.dataset.r].song, again))); });
  app.querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => { const x = l[+b.dataset.n], le = LESSONS[x.i]; sheet(`<h2>${x.title}</h2><p>${x.text}</p><p class="cap">Zum ersten Mal in Takt ${x.bar + 1}.</p><button class="btn" data-go>${x.done ? 'Stelle langsam üben' : `Lektion „${le.title}“`}</button><div class="row"><button class="btn ghost" data-hear>Stelle anhören</button>${x.done ? '<button class="btn ghost" data-le>Lektion auffrischen</button>' : '<button class="btn ghost" data-ue>Stelle üben</button>'}</div>`, (q, close) => {
    const on = (k, f) => { const e = q.querySelector(`[data-${k}]`); if (e) e.onclick = () => { close(); f(); }; }; on('go', () => (x.done ? h.spot(x.bar) : h.lesson(le))); on('le', () => h.lesson(le)); on('ue', () => h.spot(x.bar)); on('hear', () => h.hear(x.bar)); }); }));
}
/** Aufwärmen am Stück durchspielen */
export function warmRun(h, back, done) {
  const steps = warmup(h.play);
  h.activity(async (root) => {
    root.innerHTML = `<header class="top"><button class="ic" aria-label="Beenden">${icon('close')}</button><div class="pbar"><i></i></div><b class="combo"></b></header><div class="step"></div>`; const box = root.querySelector('.step'), out = () => { stopAll(); h.idle(); back(); }, sc = []; root.querySelector('.ic').onclick = out;
    for (let i = 0; i < steps.length; i++) { root.run.step(i / steps.length, (i + 1) / steps.length); const r = await runStep(box, steps[i], { exit: out }); if (!root.isConnected) return; if (r.score !== null) sc.push(r.score); }
    root.run.set(1); const avg = sc.length ? sc.reduce((a, b) => a + b, 0) / sc.length : 1, gain = h.reward(15 * Math.max(.2, avg), 'w' + h.song.id, done?.() ? [[40]] : []);
    box.className = 'step result'; box.innerHTML = `<div class="txt big mid">${toni('jubel', 'hop')}<small>${esc(h.song.title)}</small><h2>Deine Hände sind warm</h2><p>Tonart, Akkorde und die dichteste Stelle hast du jetzt in den Fingern.</p>${tiles([['Punkte', h.sum(), '', 'y'], ['Richtig', Math.round(avg * 100), ' %', 'g']])}${gain}</div><div class="foot"><button class="btn" data-e>Weiter zum Stück</button></div>`; countUp(box); fanfare(2); box.querySelector('[data-e]').onclick = () => h.closing(box, out);
  });
}
