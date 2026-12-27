// Übeplan-Bildschirme: Landkarte des Stücks, Üben in Abschnitten
import { handOver } from './handbild.js';
import { compile } from './theory.js';
import { store } from './store.js';
import { overview, nextUp, mark, letter, enough, PASS } from './parts.js';
import { tick } from './game.js';
import { Player } from './play.js';
import { drawSheet } from './train.js';
import { drawScore, fit, redraw, headWidth } from './draw.js';
import { icon, esc, sheet, toast } from './ui.js';
import { stopAll, now, playNote } from './audio.js';
import { loop } from './schleife.js';
import { toni, tiles, countUp, confetti, fanfare } from './fx.js';

const HAND = { r: 'rechte Hand', l: 'linke Hand', b: 'beide Hände' };
const takte = (a, b) => (a === b ? `Takt ${a + 1}` : `Takt ${a + 1} bis ${b + 1}`);
/** Klavierrolle eines Abschnitts als kleines Bild */
function roll(c, a, b) {
  const v = c.voices[0].bars, t0 = v[a].start, len = v[b].start + v[b].len - t0, n = c.notes.filter((x) => x.bar >= a && x.bar <= b), ms = n.map((x) => x.midi), lo = Math.min(...ms), hi = Math.max(...ms), W = 120, H = 46, y = (m) => H - 8 - ((m - lo) / Math.max(10, hi - lo)) * (H - 13);
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${n.map((x) => `<rect x="${(((x.t - t0) / len) * W + .6).toFixed(1)}" y="${y(x.midi).toFixed(1)}" width="${Math.max(1.6, (x.dur / len) * W - 1.2).toFixed(1)}" height="4.500" rx="2" fill="${x.hand === 'l' ? '#2f6f9f' : '#ad5722'}"/>`).join('')}</svg>`;
}
const pearls = (x) => `<span class="rung" role="img" aria-label="${x.n} von ${x.R.length} Schritten">${x.R.map((_, i) => `<i class="${i < x.n ? 'ok' : ''}"></i>`).join('')}</span>`;
export const stepText = (s) => (s.k === 'whole' ? 'Das ganze Stück spielen' : s.k === 'all' ? 'Alles am Stück, langsam im Takt' : s.k === 'join' ? (s.small ? `Übergang von ${letter(s.j.x)} nach ${letter(s.j.y)}` : `${letter(s.j.x)} und ${letter(s.j.y)} zusammensetzen`) : `Abschnitt ${letter(s.x.no)}${s.k === 'fresh' ? ' auffrischen' : ', ' + s.t[0].toLowerCase() + s.t.slice(1)}`);
export const planText = (song) => { const c = compile(song), o = overview(song, c); return o.done ? 'Alle Abschnitte sitzen' : o.P.day ? `${o.slow} von ${o.list.length} Abschnitten im Takt` : 'Schritt für Schritt statt alles auf einmal'; };

/** Landkarte. h: { app, song, back, piece(), activity, reward, closing } */
export function partsPage(h) {
  const { app, song } = h, c = compile(song), o = overview(song, c), nx = nextUp(song, c), pct = Math.round(o.part * 100), again = () => partsPage(h), begun = !!o.P.day && !o.P.off;
  const saved = o.all.length - o.list.length;
  h.idle(); app.className = 'full'; app.innerHTML = `<div class="screen plan-s"><header class="top"><button class="ic" data-b aria-label="Zurück">${icon('back')}</button><div class="pbar"><i style="width:${pct}%"></i></div><b class="pct">${pct}&nbsp;%</b></header>
    <div class="scroll"><h1>${esc(song.title)}</h1><p class="lead">${begun ? (o.done ? 'Alle Abschnitte sitzen. Ab jetzt hältst du es frisch.' : `${o.slow} von ${o.list.length} Abschnitten klappen im Takt${o.full ? `, ${o.full} schon im vollen Tempo` : ''}.`) : o.P.off ? `Gerade Pause bei ${pct} %. Du kannst genau dort weitermachen.` : `Du lernst es ${o.list.length > 1 ? `in ${o.list.length} Abschnitten` : 'am Stück'}: ${song.r && song.l ? 'erst jede Hand, dann beide, dann im Takt' : 'erst in Ruhe, dann im Takt'}.${saved ? ` ${saved > 1 ? `${saved} Stellen kommen` : 'Eine Stelle kommt'} doppelt vor, die übst du nur einmal.` : ''}`}</p>
      <div class="map" role="img" aria-label="Ablauf des Stücks: ${o.all.map((x) => letter(x.no)).join(', ')}">${o.all.map((x) => { const y = o.list.find((q) => q.key === x.key); return `<i class="${y?.full ? 'full' : y?.slow ? 'slow' : y?.n ? 'some' : ''}" style="flex:${x.b - x.a + 1}">${letter(x.no)}</i>`; }).join('')}</div>
      <ul class="secs">${o.list.map((x) => `<li><button data-s="${x.key}" class="${nx.x?.key === x.key ? 'cur' : ''}"><b class="${x.full ? 'full' : x.slow ? 'slow' : ''}">${x.full ? icon('check') : letter(x.no)}</b><span class="t">${takte(x.a, x.b)}${x.at.length > 1 ? `<small>Auch ${x.at.slice(1, 4).map(([a, b]) => takte(a, b)).join(', ')}${x.at.length > 4 ? ' und öfter' : ''}</small>` : ''}${pearls(x)}</span>${roll(c, x.a, x.b)}</button></li>`).join('')}</ul>${begun ? '<button class="link" data-off>Aus dem Training nehmen</button>' : ''}</div>
    <div class="foot col"><p class="nxt">Als Nächstes: ${stepText(nx)}</p><button class="btn" data-go>${nx.k === 'whole' ? 'Zum ganzen Stück' : begun ? 'Weiter üben' : o.P.off ? 'Wieder ins Training holen' : 'Übeplan starten'}</button></div></div>`;
  const $ = (s) => app.querySelector(s);
  $('[data-b]').onclick = h.back; $('[data-go]').onclick = () => (nx.k === 'whole' ? h.piece() : partsRun(h, nx, again));
  app.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => one(h, c, o.list.find((x) => x.key === b.dataset.s), again)));
  const off = $('[data-off]'); if (off) off.onclick = () => { store.d.parts[song.id].off = true; if (store.d.plan?.items.some((i) => !i.done && (i.k !== 'part' || i.id !== song.id))) store.d.plan.items = store.d.plan.items.filter((i) => i.done || i.k !== 'part' || i.id !== song.id); store.save(); toast('Pause. Dein Stand bleibt gespeichert.'); again(); };
  if (nx.x) $('.secs .cur')?.scrollIntoView({ block: 'nearest' });
}
/** Ein Abschnitt im Einzelnen: Noten, anhören, beliebigen Schritt wählen */
function one(h, c0, x, again) {
  const song = h.play || h.song, c = compile(song), v = c.voices[0].bars, two = song.r && song.l;
  sheet(`<h2>Abschnitt ${letter(x.no)}</h2><p class="cap"><span>${takte(x.a, x.b)}</span></p><div class="card rev"><canvas></canvas></div><div class="row"><button class="btn ghost" data-h>Anhören</button><button class="btn ghost" data-f>Finger</button><button class="btn ghost" data-loop>Schleife</button></div><ol class="steps">${x.R.map((r, i) => `<li><button data-i="${i}" class="${i < x.n ? 'ok' : i === x.n ? 'cur' : ''}"><i>${i < x.n ? icon('check') : i + 1}</i>${r.t}${r.mode === 'tempo' ? `<small>${Math.round(r.speed * 100)} %</small>` : ''}</button></li>`).join('')}</ol>${x.n < x.R.length - 3 ? '<p class="cap">Kannst du das schon? Tipp direkt auf „Langsam im Takt“. Klappt es, gelten die Schritte davor als geschafft.</p>' : ''}`, (d, close) => {
    const q = (s) => d.querySelector(s); d.classList.add('sec-d');
    requestAnimationFrame(() => redraw(q('canvas'), () => {
      const cv = q('canvas'), { ctx, w, h: H } = fit(cv), sp = two ? Math.min(9, H / 25) : Math.min(11, H / 14), key = song.key || 0, x0 = headWidth(sp, key) + sp * 2.2, small = Math.min(...c.notes.map((n) => n.dur)), fitN = Math.max(1, Math.min(x.b - x.a + 1, Math.floor((w - x0) / (c.barBeats * (small < .45 ? 54 : 32))))), b = x.a + fitN - 1, st = v[x.a].start; q('.cap span').textContent = takte(x.a, x.b) + (b < x.b ? `, im Bild ${takte(x.a, b)}` : '');
      drawScore(ctx, w, H, c, { hands: two ? 'b' : song.r ? 'r' : 'l', names: false, fingers: false, pos: st, px: (w - x0 - 8) / (v[b].start + v[b].len - st), x0, key, only: [x.a, b], plain: true });
    }));
    q('[data-h]').onclick = () => { stopAll(); const t0 = now() + .12, s = 60 / (song.bpm * .85); c.notes.filter((n) => n.bar >= x.a && n.bar <= x.b && !n.tied).forEach((n) => playNote(n.midi, { t: t0 + (n.t - v[x.a].start) * s, dur: (n.full || n.dur) * s * .95, vel: n.hand === 'r' ? .68 : .46 })); };
    d.addEventListener('close', stopAll); q('[data-f]').onclick = () => handOver(song, x.a, x.b, x.R[Math.min(x.n, x.R.length - 1)].hands); q('[data-loop]').onclick = () => { stopAll(); close(); loop(h, { song: h.play || song, from: x.a, to: x.b, hands: x.R.at(-1).hands, speed: x.full ? .8 : .6 }, again); };
    d.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => { const i = +b.dataset.i; stopAll(); close(); partsRun(h, { k: 'rung', x, i, ...x.R[i], a: x.a, b: x.b }, again); }));
  });
}
/** Üben: ein Schritt nach dem anderen, bis genug ist */
export function partsRun(h, first, back) {
  const { song } = h, c = compile(song);
  h.activity((root) => {
    root.innerHTML = `<header class="top"><button class="ic" aria-label="Beenden">${icon('close')}</button><div class="pbar"><i></i></div></header><div class="step"></div>`;
    const box = root.querySelector('.step'), tickOff = () => (won && tick('part', song.id) ? [[40]] : []), exit = () => { stopAll(); const p = tickOff(); if (p.length) h.reward(1, 'px', p); h.idle(); back(); }; root.querySelector('.ic').onclick = exit;
    let step = first, tries = 0, easy = 0, won = 0, points = 0; const t0 = overview(song, c).slow;
    const card = () => {
      const name = step.k === 'all' ? esc(song.title) : step.k === 'join' ? `${letter(step.j.x)} und ${letter(step.j.y)}` : `Abschnitt ${letter(step.x.no)}`;
      const tip = step.k === 'all' ? 'Alle Teile sitzen. Jetzt einmal ganz durch, langsam und ohne anzuhalten. Bei Fehlern spielst du einfach weiter.' : step.k === 'join' ? (step.small ? 'Beide Teile kannst du schon. Hier geht es nur um die Grenze dazwischen: Denk schon vor dem Taktstrich an den nächsten Griff.' : 'Der Übergang klappt. Spiel jetzt beide Abschnitte hintereinander.') : step.k === 'fresh' ? 'Das konntest du schon. Einmal auffrischen, dann bleibt es.' : step.mode === 'wait' ? (step.hands === 'b' ? 'Beide zusammen, so langsam du willst. Die App wartet auf dich.' : `Nur die ${HAND[step.hands]}. Achte auf die Fingerzahlen, dann wird es später leicht.`) : step.speed < .7 ? 'Jetzt mit Klick, aber langsam. Verspielt? Einfach weiterspielen.' : step.speed < .9 ? 'Gleiche Griffe, etwas mehr Zug.' : 'So schnell, wie es gedacht ist.';
      box.className = 'step introcard'; box.innerHTML = `<div class="txt big">${toni('froh', 'hop')}<small>${name}, ${takte(step.a, step.b)}</small><h2>${step.k === 'fresh' ? 'Auffrischen' : step.t}</h2><p>${tip}</p>${step.k !== 'all' ? '<button class="link" data-f>Finger ansehen</button>' : ''}</div><div class="foot"><button class="btn">Los geht’s</button></div>`;
      box.querySelector('.btn').onclick = go; const f = box.querySelector('[data-f]'); if (f) f.onclick = () => handOver(h.play || song, step.a, step.b, step.hands);
    };
    const go = () => {
      box.className = 'step'; const speed = step.mode === 'wait' ? 1 : Math.max(.4, step.speed - easy);
      new Player(box, { song: h.play || song, from: step.a, to: step.b, hands: step.hands, mode: step.mode, speed, view: 'help', onExit: exit, onEnd: (r) => {
        tries++; const real = easy === 0, good = r.acc >= PASS, ok = real ? mark(song, step, r.acc, tries) : false; if (ok) won++;
        points += h.reward((step.k === 'join' ? 14 : 10) * r.acc, `p${song.id}${step.a}-${step.b}${step.hands}${step.speed}`, ok && enough(song, c) ? tickOff() : []) ? h.sum() : 0;
        show(r, ok, good && !real);
      } });
    };
    const show = (r, ok, slowOk) => {
      const o = overview(song, c), x = step.x && o.list.find((q) => q.key === step.x.key), nx = nextUp(song, c, x?.slow ? x.key : ''), newSlow = ok && x?.slow && step.k === 'rung' && step.i === x.R.length - 3, pct = Math.round(r.acc * 100);
      const h2 = !ok && !slowOk ? (pct >= 60 ? 'Fast' : 'Noch nicht ganz') : slowOk ? 'Langsam klappt es' : o.done && step.k !== 'fresh' ? 'Alles zusammengesetzt' : newSlow ? `${letter(x.no)} steht` : step.k === 'all' ? 'Einmal ganz durch' : step.k === 'join' ? (step.small ? 'Übergang sitzt' : 'Passt zusammen') : step.k === 'fresh' ? 'Sitzt noch' : 'Geschafft';
      const p = !ok && !slowOk ? (r.mode === 'tempo' ? `Ab ${PASS * 100} % geht es weiter. Ich mache es ein bisschen langsamer.` : `Ab ${PASS * 100} % geht es weiter. Lass dir mehr Zeit, erst greifen, dann drücken.`) : slowOk ? 'Und jetzt noch einmal im richtigen Tempo.' : nx.k === 'whole' ? 'Jetzt spielst du das ganze Stück.' : `Als Nächstes: ${stepText(nx)}`;
      box.className = 'step result'; box.innerHTML = `<div class="txt big mid">${toni(ok || slowOk ? 'jubel' : 'denkt', 'hop')}<h2>${h2}</h2>${x ? pearls(x).replace('rung', 'rung big') : ''}<p>${p}</p>${tiles([[r.mode === 'wait' ? 'Auf Anhieb' : 'Im Takt', pct, ' %', 'g'], ['Stück', Math.round(o.part * 100), ' %', 'y']])}</div><div class="foot col"><button class="btn" data-g>${ok ? 'Weiter' : 'Noch mal'}</button><div class="lk">${ok || slowOk ? '' : '<button class="link" data-f>Finger ansehen</button>'}<button class="link" data-e>Für heute genug</button></div></div>`;
      countUp(box); if (ok) fanfare(newSlow || step.k === 'join' ? 3 : 2); if (newSlow || (ok && o.done)) confetti(root, o.done ? 130 : 60);
      box.querySelector('[data-g]').onclick = () => { stopAll(); if (ok) { if (nx.k === 'whole') { exit(); return h.piece(); } step = nx; tries = 0; easy = 0; return card(); } easy = slowOk ? 0 : step.mode === 'tempo' ? Math.min(.3, easy + .1) : 0; go(); };
      box.querySelector('[data-e]').onclick = () => bye(o); const f = box.querySelector('[data-f]'); if (f) f.onclick = () => handOver(h.play || song, step.a, step.b, step.hands);
    };
    const bye = (o) => {
      stopAll(); if (!won) return exit(); const plus = o.slow - t0, extra = tickOff(); if (extra.length) { h.reward(1, 'px', extra); points += h.sum(); }
      box.className = 'step result'; box.innerHTML = `<div class="txt big mid">${toni('jubel', 'hop')}<small>${esc(song.title)}</small><h2>${plus > 0 ? `${plus} ${plus > 1 ? 'Abschnitte' : 'Abschnitt'} dazu` : 'Gute Runde'}</h2><p>${plus > 0 ? 'Morgen frage ich dich noch einmal danach. So bleibt es hängen.' : 'Lieber oft und kurz als selten und lang. Morgen geht es genau hier weiter.'}</p>${tiles([['Schritte', won, '', 'g'], ['Punkte', points, '', 'y'], ['Stück', Math.round(o.part * 100), ' %', 'r']])}</div><div class="foot"><button class="btn" data-x>Fertig</button></div>`;
      countUp(box); box.querySelector('[data-x]').onclick = () => h.closing(box, exit);
    };
    card();
  });
}
