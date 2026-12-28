// Lektionsschritte und Trainer
import { handView, handOver, canShow } from './handbild.js';
import { hue, veil } from './look.js';
import { midi, nameOf, nameP, spell, pcOf, compile, eventsOf, chordTones, scaleTones, write, keyName } from './theory.js';
import { snippet, drawScore, fit, COL, redraw, headWidth, xScale } from './draw.js';
import { Keys } from './keys.js';
import { Player } from './play.js';
import { input } from './input.js';
import { songById } from './songs.js';
import { now, click, playNote, stopAll, chime, warm, outLag } from './audio.js';
import { store, rateNote, strength, bump, dayKey, daysAgo } from './store.js';
import { icon, stars, esc, speak, hush, sheet } from './ui.js';
import { more } from './train.js';
import { szene } from './story.js';
import { bild as haltungsbild } from './haltung.js';
import { answer, praiseWord, toni, tiles, countUp, confetti, fanfare } from './fx.js';

export const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clefOf = (m) => (m < 60 ? 'l' : 'r');
export const songOf = (s) => (typeof s === 'string' ? songById(s) : typeof s === 'function' ? s() : s);

/** Einen Schritt zeigen. Liefert { score: 0–1 | null } oder null bei Abbruch. */
export function runStep(root, step, ctx) {
  hush(); input.clear(); root.className = 'step ' + step.t; root.style.animation = 'none'; void root.offsetWidth; root.style.animation = '';
  return { info, quiz, find, read, rhythm, ear, listen, play, choose, ...more }[step.t](root, step, ctx);
}

// ——— Erklären
const hand = (c) => `<g fill="none" stroke="${c}" stroke-width="25" stroke-linecap="round" stroke-linejoin="round"><path d="M62 112V44M89 108V28M116 110V40M140 118V66"/><path d="M66 142L20 96" stroke-width="27"/><path d="M66 118h70v28H72z" fill="${c}"/></g>`;
const HANDS = `<svg viewBox="0 0 320 180" role="img" aria-label="Fingernummern beider Hände"><g transform="translate(164 0)">${hand('#ec9f6e')}</g><g transform="translate(156 0) scale(-1 1)">${hand('#86b8de')}</g>${[[1, 21, 103], [2, 62, 51], [3, 89, 35], [4, 116, 47], [5, 140, 73]].map(([n, x, y]) => `<text x="${164 + x}" y="${y}">${n}</text><text x="${156 - x}" y="${y}">${n}</text>`).join('')}<text class="s" x="266" y="138">rechts</text><text class="s" x="54" y="138">links</text></svg>`;
const BALL = `<svg viewBox="0 0 320 180" role="img" aria-label="Runde Hand auf den Tasten"><path d="M0 142h320v38H0z" fill="#fffdf8"/><path d="M0 142h320M64 142v38M128 142v38M192 142v38M256 142v38" stroke="#24352c" stroke-width="2.5"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M150 52c44-8 76 16 82 78" stroke="#c87b45" stroke-width="22"/><path d="M-14 84C40 74 92 50 138 52c42 2 64 30 68 78" stroke="#ec9f6e" stroke-width="30"/><circle cx="160" cy="112" r="25" fill="#fffdf8" stroke="#24352c" stroke-width="2.5"/><path d="M96 72c14 14 18 34 20 58" stroke="#ad5722" stroke-width="23"/></g></svg>`;
const way = (...l) => `<ol class="way">${l.map((t) => `<li>${t}</li>`).join('')}</ol>`;
const parts = (label, rows) => `<svg viewBox="0 0 320 150" role="img" aria-label="${label}">${rows.map(([x, w, t, f, sub], i) => `<rect x="${x}" y="40" width="${w}" height="56" rx="14" fill="${f}" stroke="#24352c" stroke-width="2.5"/><text x="${x + w / 2}" y="76" text-anchor="middle" style="font-size:22px">${t}</text>${sub ? `<text x="${x + w / 2}" y="122" text-anchor="middle" style="font-size:13px">${sub}</text>` : ''}`).join('')}</svg>`;
const PICS = {
  // Von der Seite: Unterarm waagerecht, Füße am Boden
  sitz: `<svg viewBox="0 0 320 210" role="img" aria-label="Aufrecht sitzen, Unterarme waagerecht, Füße am Boden"><path d="M10 200h300" stroke="#24352c" stroke-width="3" stroke-linecap="round"/><rect x="62" y="142" width="74" height="12" rx="6" fill="#8a9a83"/><path d="M74 154v44M124 154v44" stroke="#8a9a83" stroke-width="8" stroke-linecap="round"/><path d="M204 116h100v14H204z" fill="#fffdf8" stroke="#24352c" stroke-width="2.5"/><path d="M232 130v68M292 130v68" stroke="#24352c" stroke-width="5" stroke-linecap="round"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M112 132h62v56h18" stroke="#86b8de" stroke-width="20"/><path d="M106 128V74" stroke="#5f8f6b" stroke-width="32"/><path d="M110 70l6 36h88" stroke="#ec9f6e" stroke-width="15"/></g><circle cx="110" cy="32" r="20" fill="#ec9f6e"/><path d="M120 92h104" stroke="#24352c" stroke-width="2" stroke-dasharray="5 6"/></svg>`,
  klick: way('60: zweimal sauber', '66: zweimal sauber', '72: hoppla, zurück auf 66', '66: sitzt, weiter auf 72'),
  tempo: way('Largo: sehr langsam', 'Andante: gehend', 'Moderato: mittel', 'Allegro: schnell'),
  fermate: `<svg viewBox="0 0 320 150" role="img" aria-label="Eine Note mit Fermate"><rect width="320" height="150" rx="18" fill="#fffdf8"/><g stroke="#8d968a" stroke-width="1.5">${[72, 84, 96, 108, 120].map((y) => `<path d="M14 ${y}h292"/>`).join('')}</g><g stroke="#24352c" fill="none"><ellipse cx="160" cy="102" rx="9" ry="6" stroke-width="3.5" transform="rotate(-20 160 102)"/><path d="M168 100V66" stroke-width="2.5"/><path d="M138 50a22 20 0 0 1 44 0" stroke-width="4" stroke-linecap="round"/></g><circle cx="160" cy="46" r="3.5" fill="#24352c"/><text x="40" y="52" style="font-size:18px;font-style:italic">rit.</text></svg>`,
  form: parts('Teil A, Teil B, Teil A', [[16, 90, 'A', '#ec9f6e', 'Thema'], [115, 90, 'B', '#86b8de', 'etwas Neues'], [214, 90, 'A', '#ec9f6e', 'Thema']]),
  sonate: parts('Vorstellen, Verarbeiten, Zurückkehren', [[10, 96, '1 und 2', '#ec9f6e', 'Vorstellen'], [112, 96, '?', '#86b8de', 'Verarbeiten'], [214, 96, '1 und 2', '#ec9f6e', 'Zurück']]),
};
export function picture(el, p) {
  if (p.k === 'comic') return (el.innerHTML = szene(p.art));
  if (p.k === 'hands') return (el.innerHTML = HANDS);
  if (p.k === 'hand') return handView(el, p);
  if (p.k === 'haltung') return (el.innerHTML = haltungsbild(p.art, p.pose, p.label));
  if (p.k === 'ball') return (el.innerHTML = BALL);
  if (p.k === 'ear') return (el.innerHTML = `<svg viewBox="0 0 320 150" aria-hidden="true">${[14, 34, 62, 40, 78, 104, 70, 46, 88, 58, 30, 16].map((h, i) => `<rect x="${22 + i * 24}" y="${75 - h / 2}" width="13" height="${h}" rx="6.500" fill="${i % 4 === 1 ? '#ec9f6e' : i % 4 === 3 ? '#86b8de' : '#24352c'}"/>`).join('')}</svg>`);
  if (p.k === 'steps') return (el.innerHTML = `<ol class="way">${['Anhören', 'Ton für Ton', 'Langsam im Takt', 'Im echten Tempo'].map((t) => `<li>${t}</li>`).join('')}</ol>`);
  if (p.k === 'volta') return (el.innerHTML = '<svg viewBox="0 0 320 150" role="img" aria-label="Klammer eins und Klammer zwei"><rect width="320" height="150" rx="18" fill="#fffdf8"/><g stroke="#8d968a" stroke-width="1.5">' + [70, 82, 94, 106, 118].map((y) => `<path d="M14 ${y}h292"/>`).join('') + '</g><g stroke="#24352c" stroke-width="2.5" fill="none"><path d="M112 62V36h92v18M212 62V36h88"/><path d="M112 70v48M300 70v48"/><path d="M206 70v48" stroke-width="5"/><path d="M199 70v48"/></g><g fill="#24352c"><circle cx="192" cy="88" r="3"/><circle cx="192" cy="100" r="3"/>' + [[34, 100], [58, 94], [84, 88], [134, 94], [160, 106], [232, 88], [262, 100]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="7.500" ry="5.500" transform="rotate(-18 ${x} ${y})"/><path d="M${x + 6} ${y - 2}v-32h2.500v32z"/>`).join('') + '</g><text x="124" y="56" style="fill:#24352c">1.</text><text x="226" y="56" style="fill:#24352c">2.</text></svg>');
  if (PICS[p.k]) return (el.innerHTML = PICS[p.k]);
  if (p.k === 'steps4') return (el.innerHTML = `<ol class="way">${['Block', 'Gebrochen', 'Alberti', 'Walzer'].map((t) => `<li>${t}</li>`).join('')}</ol>`);
  if (p.k === 'staff' || p.k === 'grand') {
    const c = document.createElement('canvas'); c.className = p.k; el.append(c);
    if (p.k === 'staff') return snippet(c, p);
    const song = { r: 'r:2 g4 e4 | c4:4', l: 'c3 e3 r:2 | c3:4' }, cc = compile(song), { ctx, w, h } = fit(c);
    return drawScore(ctx, w, h, cc, { hands: 'b', names: true, fingers: false, pos: 0, px: (w - 70) / 8.2, x0: 70 });
  }
  if (p.k === 'circle') return (el.innerHTML = circle(p.on));
  if (p.k === 'chord') { const t = chordTones(p.c, p.oct || 4, p.inv || 0); p = { k: 'keys', lo: 'c4', hi: 'b5', mark: t.map(write), names: true }; if (Math.max(...t.map((x) => x.midi)) < 72) p.hi = 'c5'; }
  if (p.k === 'scale') { const t = scaleTones(p.t, p.m, 4); p = { k: 'keys', lo: 'c4', hi: 'b5', mark: [...t.map(write), p.t + 5], names: true }; }
  const box = document.createElement('div'); box.className = 'mini'; el.append(box);
  const k = new Keys(box, midi(p.lo), midi(p.hi), { names: !!p.names }); el.keys = k;
  (p.mark || []).forEach((m) => k.mark(midi(m), 'mark')); (p.mark2 || []).forEach((m) => k.mark(midi(m), 'mark2'));
  for (const [m, f] of Object.entries(p.fingers || {})) k.mark(midi(m), p.left ? 'l' : 'r', f);
}
function circle(on) {
  const C = 160, at = (i, r) => { const a = (i * 30 - 90) * Math.PI / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)]; }, ks = [0, 1, 2, 3, 4, 5, 6, -5, -4, -3, -2, -1];
  const seg = (i, r1, r2, f) => { const [a, b] = at(i - .5, r2), [c, d] = at(i + .5, r2), [e, g] = at(i + .5, r1), [h, k] = at(i - .5, r1); return `<path d="M${a} ${b}A${r2} ${r2} 0 0 1 ${c} ${d}L${e} ${g}A${r1} ${r1} 0 0 0 ${h} ${k}Z" fill="${f}" stroke="#24352c" stroke-width="2.5"/>`; };
  return `<svg viewBox="0 0 320 320" role="img" aria-label="Quintenzirkel" class="circ">${ks.map((k, i) => { const hot = !on || on.includes(k), [x, y] = at(i, 128), [u, v] = at(i, 84), [s, t] = at(i, 50); return seg(i, 104, 152, hot ? (k > 0 ? '#ec9f6e' : k < 0 ? '#86b8de' : '#24352c') : '#fffdf8') + seg(i, 64, 104, '#fffdf8') + `<text x="${x}" y="${y + 7}" style="fill:${hot && !k ? '#fffdf8' : '#24352c'};font-size:20px">${keyName(k).replace('-Dur', '')}</text><text x="${u}" y="${v + 6}" style="fill:#24352c;font-size:17px">${keyName(k, true).replace('-Moll', '')}</text><text x="${s}" y="${t + 5}" style="fill:#24352c;font-size:14px">${k ? Math.abs(k) + (k > 0 ? '♯' : '♭') : '0'}</text>`; }).join('')}</svg>`;
}
function info(root, s) {
  return new Promise((done) => {
    root.innerHTML = `<div class="pic"></div><div class="txt"><h2>${s.title}</h2><p>${s.text}</p></div><div class="foot"><button class="btn ghost sq" aria-label="Vorlesen">${icon('speak')}</button><button class="btn">Verstanden</button></div>`;
    picture(root.querySelector('.pic'), s.pic);
    const pic = root.querySelector('.pic'), todo = pic.keys && new Set([...(s.pic.mark || []), ...(s.pic.mark2 || [])].map(midi).filter((m) => pic.keys.map.has(m)));
    if (todo?.size) {
      const all = Math.min(6, todo.size), tip = Object.assign(document.createElement('p'), { className: 'try', textContent: all > 1 ? 'Tipp die farbigen Tasten an' : 'Tipp die farbige Taste an' }), hit = new Set(); pic.append(tip);
      pic.keys.el.addEventListener('pointerdown', (e) => { const k = e.target.closest('.k'); if (!k || !todo.has(+k.dataset.m) || hit.has(k) || hit.size >= all) return; hit.add(k); k.classList.add('ok'); if (hit.size === all) { tip.textContent = praiseWord(); tip.classList.add('yes'); setTimeout(() => root.isConnected && chime(), 350); } else if (all > 1) tip.textContent = `${hit.size} von ${all}`; });
    }
    root.querySelector('.sq').onclick = () => speak(`${s.title}. ${s.text}`); if (store.d.settings.vorlesen) speak(`${s.title}. ${s.text}`);
    root.querySelector('.btn:not(.sq)').onclick = () => { hush(); done({ score: null }); };
  });
}
function quiz(root, s) {
  return new Promise((done) => {
    const a = shuffle(s.a.map((t, i) => ({ t, ok: i === 0 }))); let first = true;
    root.innerHTML = `<div class="txt askq"><span class="who">${toni('froh')}</span><h2>${s.q}</h2></div><div class="opts">${a.map((o, i) => `<button data-i="${i}">${o.t}</button>`).join('')}</div><div class="foot verdict"><p class="why" aria-live="polite"></p><button class="btn" disabled>Weiter</button></div>`;
    const next = root.querySelector('.btn'); let score = 1;
    const foot = root.querySelector('.foot'), mood = moodOf(root), say = (ok, t) => { mood(ok ? 'jubel' : 'oh'); foot.className = 'foot verdict ' + (ok ? 'good' : 'bad'); root.querySelector('.why').innerHTML = `<strong>${ok ? praiseWord() : 'Noch nicht'}</strong>${t}`; };
    root.querySelectorAll('.opts button').forEach((b) => (b.onclick = () => {
      if (!next.disabled) return;
      const ok = a[b.dataset.i].ok; b.classList.add(ok ? 'ok' : 'bad');
      if (!ok) { if (first) { score = .5; answer(root, false); } first = false; b.disabled = true; say(false, s.tip || 'Versuch eine andere Antwort.'); return; }
      say(true, s.why); next.disabled = false; answer(root, first || null, 1);
    }));
    next.onclick = () => done({ score });
  });
}

/** Toni steht hinter den Tasten und reagiert */
export const buddy = (text = '') => `<div class="buddy"><span class="who">${toni('froh')}</span><p class="fb" aria-live="polite">${text}</p></div>`;
export const moodOf = (root) => { const w = root.querySelector('.who'); let m = 'froh'; return (x) => { if (m !== x || x === 'oh') { m = x; w.innerHTML = toni(x, x === 'jubel' ? 'jump' : x === 'oh' ? 'nope' : ''); } }; };
// ——— Abfrage-Übungen: Taste finden, Note lesen, Ton hören
export function drill(root, { title, items, lo, hi, render, showAfter, onItem, hintFor, sub = '' }) {
  return new Promise((done) => {
    root.innerHTML = `<div class="dots">${items.map(() => '<i></i>').join('')}</div><div class="foot slim"><button class="link" data-help>${icon('key')}Zeig mir die Taste</button><button class="link" data-skip>Überspringen</button></div><div class="card"></div>${buddy(sub)}<div class="keysbox"></div>`; const mood = moodOf(root);
    const card = root.querySelector('.card'), fb = root.querySelector('.fb'), dots = root.querySelectorAll('.dots i');
    const keys = new Keys(root.querySelector('.keysbox'), lo, hi, { names: showAfter !== 'never', grow: true });
    let i = 0, right = 0, timer, armT, dead = false;
    const next = () => {
      clearTimeout(timer); clearTimeout(armT); if (dead) return;
      if (!root.isConnected || i >= items.length) { dead = true; input.clear(); return done({ score: right / items.length }); }
      const m = items[i], ms = m.ms || [m], t0 = now(), say = m.name || nameOf(m); let clean = true, over = false;
      keys.clear(); card.className = 'card'; mood(showAfter === 'never' ? 'hoert' : 'froh'); fb.textContent = i ? '' : sub;
      const reveal = () => { ms.forEach((x) => keys.mark(x, clefOf(x), '')); };
      const wait = render(card, m, title) || 0;
      if (showAfter === true) reveal(); else if (showAfter !== 'never') timer = setTimeout(() => { if (store.d.passed >= 2 || store.testing) clean = false; reveal(); }, 12000);
      const arm = () => !dead && input.expect(ms, {
        part: (x) => keys.flash(x, 'ok', 700), missing: (x) => { fb.textContent = `Das ${nameOf(x)} höre ich nicht. Alle zusammen, das ${nameOf(x)} etwas fester.`; },
        hit: () => {
          over = true; clearTimeout(timer); dots[i].className = clean ? 'ok' : 'half'; if (clean) right++; answer(root, clean || null, (i + 1) / items.length);
          card.classList.add('ok'); mood('jubel'); fb.textContent = clean ? praiseWord() + '.' : `Ja, das ist ${say}.`;
          keys.clear(); ms.forEach((x) => keys.mark(x, 'ok')); onItem?.(m, clean, (now() - t0) * 1000); i++; setTimeout(next, 650);
        },
        wrong: (x) => { if (clean) answer(root, false); clean = false; mood('oh'); card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); keys.flash(x, 'bad'); fb.textContent = `Das war ${nameOf(x)}. ${hintFor?.(x, m, ms) || ''}`; if (showAfter !== 'never') setTimeout(() => !dead && items[i] === m && reveal(), 1200); },
      });
      clearTimeout(armT); if (wait) armT = setTimeout(arm, wait * 1000); else arm();
      root.querySelector('[data-help]').onclick = () => { clean = false; reveal(); };
      root.querySelector('[data-skip]').onclick = () => { if (over) return; over = true; input.clear(); dots[i].className = 'bad'; onItem?.(m, false, 0); i++; answer(root, null, i / items.length); next(); };
    };
    next();
  });
}
/** Wo liegt die richtige Taste von hier aus? */
const near = (x, m) => { const d = m - x, w = Math.abs(d), dir = d > 0 ? 'rechts' : 'links'; return w === 0 ? '' : w % 12 === 0 ? `Richtiger Name, aber such es weiter ${dir}.` : w <= 2 ? `Ganz knapp, gleich daneben nach ${dir}.` : `Geh weiter nach ${dir}.`; };
export const range = (ms) => { let lo = Math.min(...ms), hi = Math.max(...ms); lo -= pcOf(lo) >= 5 ? pcOf(lo) - 5 : pcOf(lo); hi = Math.max(hi, lo + 16); return [lo, hi]; };
export const pickN = (pool, n, weight = () => 1) => { const out = []; while (out.length < n) { const c = pool.filter((x) => pool.length < 2 || x !== out[out.length - 1]), w = c.map(weight); let r = Math.random() * w.reduce((a, b) => a + b, 0), k = 0; while ((r -= w[k]) > 0 && k < c.length - 1) k++; out.push(c[k]); } return out; };

function find(root, s) {
  const ms = s.notes.map(midi), [lo, hi] = range(ms);
  return drill(root, { title: s.title, items: ms, lo, hi, showAfter: s.show === true ? true : 'late', sub: s.hand === 'l' ? 'Nimm die linke Hand.' : '', hintFor: (x, m) => near(x, m).replace('.', `. Dort ist das ${nameOf(m)}.`), render: (c, m, t) => { c.innerHTML = `<small>${t}</small><strong>${nameOf(m)}</strong>`; } });
}
const noteKey = (m) => clefOf(m) + m;
function read(root, s) {
  const pool = s.notes.map(midi), items = pickN(pool, s.n, (m) => 1.15 - strength(noteKey(m))), [lo, hi] = range(pool);
  return drill(root, { items, lo, hi, showAfter: 'late', onItem: (m, ok, ms) => rateNote(noteKey(m), ok, ms), sub: 'Spiel die Note, die du siehst.', hintFor: (x, m) => (x === m ? '' : `Die Note liegt ${m > x ? 'höher' : 'tiefer'}, geh nach ${m > x ? 'rechts' : 'links'}.`), render: (c, m) => { c.innerHTML = '<canvas></canvas>'; snippet(c.firstChild, { notes: spell(m), clef: m < 60 ? 'f' : 'g', plain: true }); } });
}
function ear(root, s) {
  const pool = s.notes.map(midi); warm(pool);
  return drill(root, {
    items: pickN(pool, s.n), lo: 60, hi: 76, showAfter: 'never', sub: 'Erst C, dann der gesuchte Ton.', hintFor: (x, m) => `Der gesuchte Ton ist ${m > x ? 'höher' : 'tiefer'}.`,
    render: (c, m) => {
      const go = () => { stopAll(); const t = now() + .1; playNote(60, { t, dur: .6 }); playNote(m, { t: t + .8, dur: .9 }); input.quiet(2.1); };
      c.innerHTML = `<button class="again" aria-label="Noch mal hören">${icon('ear')}<span>Noch mal hören</span></button>`; c.firstChild.onclick = go; go(); return 2.15;
    },
  });
}

// ——— Rhythmus
function rhythm(root, s) {
  return new Promise((done) => {
    const meter = s.meter || [4, 4], beats = (meter[0] * 4) / meter[1], ck = meter[1] === 8 ? 1.5 : 1, num = (x) => (x.includes('/') ? x.split('/')[0] / x.split('/')[1] : +x); let t = 0; const bars = [[]];
    for (const tok of s.r.split(' ')) { const rest = tok[0] === 'r', d = num(tok.replace('r', '')); if (t > .01 && Math.abs(t / beats - Math.round(t / beats)) < 1e-3) bars.push([]); bars[bars.length - 1].push(`${rest ? 'r' : 'g4'}:${tok.replace('r', '')}`); t += d; }
    const song = { r: bars.map((b) => b.join(' ')).join(' | '), meter }, c = compile(song), ev = eventsOf(c), len = c.end; let bpm = s.bpm;
    root.innerHTML = `<div class="txt"><h2>Spiel den Rhythmus</h2><p>Vier Klicks Vorlauf, dann bist du dran. Tipp auf die Fläche oder spiel irgendeine Taste.</p></div><canvas class="rh"></canvas><button class="pad"><span>Hör zu</span></button><p class="fb" data-y></p><div class="foot"><button class="link" data-s hidden>Langsamer</button><button class="btn ghost" data-l>Vorspielen</button><button class="btn" data-g>Start</button></div>`;
    root.querySelector('p').textContent = `${['', '', 'Zwei', 'Drei', 'Vier', 'Fünf'][beats / ck]} Klicks Vorlauf, dann bist du dran. Tipp auf die Fläche oder spiel irgendeine Taste.`;
    const cv = root.querySelector('canvas'), pad = root.querySelector('.pad'), lab = pad.firstChild, B = (n) => root.querySelector(`[data-${n}]`);
    const say = root.querySelector('[data-y]'), st = new Map(); let run = 0, off, best = 0;
    const draw = (pos = -9) => {
      const { ctx, w, h } = fit(cv), x0 = 84, px = (w - x0 - 14) / len;
      if (pos > -.5 && pos < len) { ctx.fillStyle = veil(.6); ctx.beginPath(); ctx.roundRect(x0 + pos * px - 9, 4, 18, h - 8, 9); ctx.fill(); }
      drawScore(ctx, w, h, c, { hands: 'r', names: false, fingers: false, pos: 0, px, x0, plain: true, showMeter: true, state: (n) => st.get(n) });
    };
    let word = '', wordT = 0, beat = -99;
    const go = (demo) => {
      const id = ++run; root.classList.add('busy'); word = ''; beat = -99; say.textContent = ''; B('s').hidden = true; st.clear(); stopAll(); off?.();
      const start = now() + .3 + (beats * 60) / bpm, T = (b) => start + (b * 60) / bpm, tol = Math.min(.17, 60 / bpm * Math.min(.24, Math.min(...ev.map((e, i) => (ev[i + 1]?.t ?? len) - e.t)) * .48)), lag = input.micOn() ? Math.max(store.d.settings.lag, outLag()) : outLag();
      for (let b = -beats; b < len - .01; b += ck) click(T(b), Math.abs(((b % beats) + beats) % beats) < .01);
      if (demo) ev.forEach((e) => playNote(67, { t: T(e.t), dur: .25 }));
      const hide = () => { if (document.hidden) halt(); }, los = () => { removeEventListener('halt', halt); document.removeEventListener('visibilitychange', hide); };
      const halt = () => { los(); if (id !== run) return; run++; stopAll(); off?.(); root.classList.remove('busy'); pad.classList.remove('tick'); lab.textContent = 'Bereit?'; };
      addEventListener('halt', halt); document.addEventListener('visibilitychange', hide); let extra = 0; const hit = new Set(), offs = [];
      if (!demo) off = input.onTap((t, src) => {
        const at = t - (src === 'mic' ? store.d.settings.lag : outLag()); if (at < start - .3) return;
        const e = ev.filter((x) => !hit.has(x)).sort((a, b) => Math.abs(T(a.t) - at) - Math.abs(T(b.t) - at))[0];
        if (e && Math.abs(T(e.t) - at) <= tol) { hit.add(e); const o = at - T(e.t); word = Math.abs(o) < .06 ? 'Genau' : o < 0 ? 'Etwas früh' : 'Etwas spät'; wordT = now(); offs.push(o); st.set(e.notes[0], COL.ok); } else { extra++; word = 'Zu viel'; wordT = now(); if (e) offs.push(at - T(e.t)); }
        pad.classList.add('on'); setTimeout(() => pad.classList.remove('on'), 90);
      });
      const loop = () => {
        if (id !== run || !root.isConnected) return los(); const pos = ((now() - start) * bpm) / 60; draw(pos);
        lab.textContent = pos < 0 ? Math.max(1, Math.floor((pos + beats) / ck) + 1) : demo ? 'Hör zu' : now() - wordT < .35 ? word : 'Tippen'; const bt = Math.floor(pos / ck + 1e-3); if (bt !== beat) { beat = bt; pad.classList.remove('tick'); void pad.offsetWidth; pad.classList.add('tick'); }
        if (!demo) ev.forEach((e) => { if (!hit.has(e) && now() > T(e.t) + tol + lag + .1) st.set(e.notes[0], COL.miss); });
        if (pos < len + .3) return requestAnimationFrame(loop);
        los(); root.classList.remove('busy'); pad.classList.remove('tick'); if (demo) { lab.textContent = 'Bereit?'; return; }
        off(); const score = Math.max(0, (hit.size - extra * .5) / ev.length); best = Math.max(best, score);
        lab.textContent = score >= .8 ? 'Sitzt!' : `${hit.size} von ${ev.length} getroffen`; answer(root, score >= .8 ? true : score < .5 ? false : null, 1);
        const mean = offs.length ? offs.reduce((a, x) => a + x, 0) / offs.length : 0; say.textContent = score >= .95 ? 'Genau auf den Punkt.' : !offs.length ? 'Ich habe nichts gehört. Tipp auf die große Fläche oder spiel eine Taste.' : extra > ev.length / 2 ? 'Du hast öfter getippt, als Noten dastehen. Lange Noten nur einmal antippen und halten.' : mean < -.045 ? 'Du warst meistens etwas zu früh. Zähl laut mit und warte auf den Klick.' : mean > .045 ? 'Du warst meistens etwas zu spät. Tipp mit dem Klick, nicht danach.' : 'Die grauen Noten haben gefehlt. Zähl sie beim nächsten Mal laut mit.';
        B('s').hidden = score >= .8; B('s').onclick = () => { bpm = Math.max(44, Math.round(bpm * .82)); go(false); };
        B('l').textContent = 'Noch mal'; B('l').onclick = () => go(false); B('g').textContent = 'Weiter'; B('g').classList.toggle('ghost', score < .5); B('l').classList.toggle('ghost', score >= .5); B('g').onclick = () => { run++; done({ score: best }); };
      };
      loop();
    };
    pad.onpointerdown = (e) => { e.preventDefault(); input.tap(); }; pad.onkeydown = (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); input.tap(); } };
    B('l').onclick = () => go(true); B('g').onclick = () => go(false);
    lab.textContent = 'Bereit?'; requestAnimationFrame(() => draw());
  });
}

// ——— Lied anhören und spielen
export function intro(root, { kick, title, text, cta }) {
  return new Promise((ok) => {
    root.className = 'step introcard';
    root.innerHTML = `<div class="txt big">${toni(/Anhören/.test(kick) ? 'hoert' : 'froh', 'hop')}<small>${kick}</small><h2>${esc(title)}</h2><p>${text}</p></div><div class="foot"><button class="btn">${cta}</button></div>`;
    root.querySelector('.btn').onclick = () => { hush(); ok(); }; if (store.d.settings.vorlesen) speak(`${title}. ${text}`);
  });
}
async function listen(root, s, ctx) {
  const song = songOf(s.song);
  await intro(root, { kick: 'Anhören', title: song.title, text: `${esc(song.by)}. Hör einmal zu und schau mit, wie die Noten vorbeiziehen.`, cta: 'Vorspielen' }); root.className = 'step listen';
  return new Promise((done) => new Player(root, { song, mode: 'listen', speed: .9, onEnd: () => done({ score: null }), onExit: ctx.exit }));
}
const HAND = { r: 'rechte Hand', l: 'linke Hand', b: 'beide Hände' };
async function play(root, s, ctx) {
  const song = songOf(s.song), hands = song.r && song.l ? s.hands || 'b' : song.r ? 'r' : 'l';
  await intro(root, s.mode === 'tempo'
    ? { kick: `Im Takt, ${HAND[hands]}`, title: song.title, text: `Ein Takt Vorlauf, dann läuft es durch. Tempo: ${Math.round(s.speed * 100)} %. Verspielt? Einfach weiterspielen.`, cta: 'Los geht’s' }
    : { kick: `In deinem Tempo, ${HAND[hands]}`, title: song.title, text: s.view === 'blind' ? 'Ohne Noten, aus dem Kopf. Wenn du hängst, hilft dir die App nach ein paar Sekunden.' : s.view === 'lead' ? 'Du siehst nur Melodie und Akkordsymbole. Den Akkord greifst du links selbst, jede Lage zählt.' : s.view === 'sheet' ? 'Diesmal siehst du nur die Noten, so wie auf Papier. Die App wartet bei jedem Ton auf dich.' : 'Die App wartet bei jedem Ton auf dich. Lass dir Zeit, richtig ist wichtiger als schnell.', cta: 'Los geht’s' });
  return practise(root, { song, hands, mode: s.mode, speed: s.speed || 1, names: s.names, view: s.view, brief: true, solo: s.solo, ...(s.from !== undefined ? { from: s.from, to: s.to } : {}) }, ctx);
}

/** Prüfungsstück zum Aussuchen */
async function choose(root, s, ctx) {
  const id = await new Promise((ok) => { root.innerHTML = `<div class="txt"><h2>${s.title}</h2><p>Such dir aus, was du am besten kannst.</p></div><div class="opts">${s.songs.map((x) => `<button data-i="${x}">${esc(songById(x).title)}<small>${esc(songById(x).by)}</small></button>`).join('')}</div>`; root.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => ok(b.dataset.i))); });
  root.className = 'step play'; return play(root, { t: 'play', song: id, mode: 'tempo', speed: s.speed || 1, view: 'sheet', solo: s.solo }, ctx);
}
const praise = (pct) => (pct >= 95 ? 'Fantastisch' : pct >= 80 ? 'Richtig gut' : pct >= 50 ? 'Das wird' : pct >= 20 ? 'Guter Anfang' : 'Das war noch zu schnell');
/** Die schwächsten zwei Takte eines Durchgangs */
function weakest(r) {
  const e = Array.from({ length: r.to - r.from + 1 }, (_, i) => r.errors[r.from + i] || 0), w = Math.min(2, e.length); let m = 0, a = -1;
  for (let i = 0; i + w <= e.length; i++) { const q = e.slice(i, i + w).reduce((x, y) => x + y, 0); if (q > m) { m = q; a = i; } }
  return a < 0 ? null : [r.from + a, r.from + a + w - 1];
}
/** Werkstatt: eine Stelle erst in Ruhe, dann langsam im Takt, bis sie dreimal sauber war. true = repariert */
export function repair(root, o, ctx, [a, b]) {
  return new Promise((done) => {
    let ok = 0, slow = Math.min(.6, (o.speed || 1) * .75), tries = 0; const need = 3, name = a === b ? `Takt ${a + 1}` : `Takt ${a + 1} und ${b + 1}`;
    const go = (mode) => { root.className = 'step'; new Player(root, { ...o, from: a, to: b, mode, speed: mode === 'wait' ? 1 : slow, onExit: ctx.exit, onEnd: (r) => {
      tries++; const good = r.acc >= .9; if (good) ok++; else if (mode === 'tempo') slow = Math.max(.4, slow - .08);
      const fin = ok >= need; if (fin) chime();
      root.className = 'step result'; root.innerHTML = `<div class="txt big mid">${toni(good ? 'jubel' : 'denkt', 'hop')}<small>Werkstatt, ${name}</small><h2>${fin ? 'Stelle repariert' : good ? ['', 'Einmal sauber', 'Zweimal sauber'][ok] : 'Noch nicht ganz'}</h2><p>${fin ? 'Dreimal sauber, das bleibt hängen. Morgen frage ich sie noch einmal ab.' : good ? (ok === 1 && mode === 'wait' ? 'Jetzt dieselbe Stelle langsam im Takt.' : 'Genau so noch einmal.') : mode === 'tempo' ? 'Ich mache es etwas langsamer. Schau schon vorher auf die Tasten.' : 'Ganz langsam. Erst greifen, dann drücken.'}</p><div class="pearls big">${Array.from({ length: need }, (_, i) => `<i class="${i < ok ? 'ok' : ''}"></i>`).join('')}</div></div>
        <div class="foot col"><button class="btn" data-g>${fin ? 'Zurück ins Stück' : 'Weiter'}</button>${fin ? '' : `<div class="lk">${!good && canShow(o.song) ? '<button class="link" data-f>Finger ansehen</button>' : ''}<button class="link" data-x>Genug davon</button></div>`}</div>`;
      root.querySelector('[data-g]').onclick = () => (fin ? done(true) : go(ok || tries > 2 ? 'tempo' : 'wait')); const x = root.querySelector('[data-x]'); if (x) x.onclick = () => done(false); const f = root.querySelector('[data-f]'); if (f) f.onclick = () => handOver(o.song, a, b, o.hands);
    } }); };
    go('wait');
  });
}
/** Schwere Stelle merken, damit sie morgen wiederkommt */
function remember(song, hands, spot, fixed) {
  if (!songById(song.id) || song.id === 'gen') return; const l = store.d.spots, k = l.find((x) => x.id === song.id && x.a === spot[0]);
  const day = (n) => dayKey(daysAgo(-n));
  if (fixed) { store.d.repaired = (store.d.repaired || 0) + 1; bump('spot'); if (k) { k.ok = (k.ok || 0) + 1; k.due = day(k.ok > 1 ? 7 : 1); if (k.ok > 2) l.splice(l.indexOf(k), 1); } else l.push({ id: song.id, hands, a: spot[0], b: spot[1], ok: 1, due: day(1) }); }
  else if (k) { if (k.due <= dayKey()) k.due = day(2); }
  else if (!k) l.push({ id: song.id, hands, a: spot[0], b: spot[1], ok: 0, due: day(1) });
  while (l.length > 12) l.shift(); store.save();
}
/** Gemerkte Stelle aus dem Tagesplan */
export async function spotStep(root, k, ctx) { const song = songById(k.id); await intro(root, { kick: 'Schwere Stelle auffrischen', title: song.title, text: `Takt ${k.a + 1}${k.b > k.a ? ` und ${k.b + 1} haben` : ' hat'} neulich gehakt. Dreimal sauber, dann sitzt sie.`, cta: 'In die Werkstatt' }); const ok = await repair(root, { song, hands: k.hands, view: 'help' }, ctx, [k.a, k.b]); remember(song, k.hands, [k.a, k.b], ok); return { score: ok ? 1 : .5 }; }

/** Fehler im Notenbild: welche Töne saßen, was stattdessen kam, was zu früh oder zu spät war */
export function review(r, fix) {
  const c = compile(r.song), two = r.hands === 'b', v = c.voices[0].bars, evs = r.notes, badBars = [...new Set(evs.filter((e) => !e.clean || Math.abs(e.off || 0) > .1).map((e) => e.bar))]; if (!badBars.length) return;
  const small = Math.min(...c.notes.map((n) => n.dur)), wide = Math.max(1, Math.min(2, Math.floor((Math.min(innerWidth, 560) - 110) / (c.barBeats * (small < .45 ? 56 : 34)))));
  // Fehlertakte zu Seiten zusammenfassen
  const pages = []; for (const b of badBars) { const l = pages.at(-1); if (!l || b > l[1]) pages.push([b, Math.min(r.to, b + wide - 1)]); }
  let p = 0; sheet(`<h2></h2><div class="card rev"><canvas></canvas></div><ul class="revl"></ul><p class="cap key"><b class="g"></b> gleich richtig <b class="o"></b> gehakt</p><div class="row pg"><button class="btn ghost sq" data-l aria-label="Vorige Stelle">${icon('back')}</button><button class="btn ghost" data-h>Anhören</button><button class="btn ghost sq" data-r aria-label="Nächste Stelle">${icon('next')}</button></div><div class="row">${canShow(r.song) ? '<button class="btn ghost" data-g aria-label="Finger ansehen">Finger</button>' : ''}${fix ? '<button class="btn" data-f>Stelle üben</button>' : ''}</div>`, (d, close) => {
    const q = (x) => d.querySelector(x), state = new Map(); evs.forEach((e) => e.notes.forEach((n) => state.set(n.hand + n.t + '/' + n.midi, e.clean ? COL.ok : '#c0561d')));
    const draw = () => {
      const [a, b] = pages[p], name = a === b ? `Takt ${a + 1}` : `Takt ${a + 1} und ${b + 1}`; q('h2').textContent = name; q('[data-l]').disabled = !p; q('[data-r]').disabled = p === pages.length - 1;
      redraw(q('canvas'), () => { const { ctx, w, h } = fit(q('canvas')), sp = two ? Math.min(9.5, h / 25) : Math.min(11.5, h / 14), key = r.song.key || 0, x0 = headWidth(sp, key) + sp * 2.2, st = v[a].start, end = v[b].start + v[b].len, px = (w - x0 - 8) / Math.max(end - st, c.barBeats * .7), o = { hands: r.hands, names: false, fingers: false, pos: st, px, x0, key, only: [a, b], plain: true, state: (n) => state.get(n.hand + n.t + '/' + n.midi) };
        drawScore(ctx, w, h, c, o); const X = xScale(c, o, sp); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.font = '800 13px ui-rounded, system-ui, sans-serif';
        for (const e of evs) if (e.bar >= a && e.bar <= b && (!e.ok || Math.abs(e.off || 0) > .1)) { ctx.fillStyle = hue('#a3481a'); ctx.fillText(!e.ok ? '×' : e.off < 0 ? 'früh' : 'spät', Math.min(w - 16, X(e.t)), 13); } });
      const lab = (e) => [...new Set(e.notes.map((n) => nameP(n.p)))].join(' + '), L = evs.filter((e) => e.bar >= a && e.bar <= b && (!e.clean || Math.abs(e.off || 0) > .1)).map((e) => (e.slip !== null && nameOf(e.slip) !== lab(e) ? `Statt ${lab(e)} kam ${nameOf(e.slip)}.` : !e.ok ? `${lab(e)} hat gefehlt.` : !e.clean ? `${lab(e)} saß erst beim zweiten Versuch.` : `${lab(e)} kam etwas zu ${e.off < 0 ? 'früh' : 'spät'}.`));
      const uniq = [...new Set(L)]; q('.revl').innerHTML = uniq.slice(0, 4).map((x) => `<li>${esc(x)}</li>`).join('') + (uniq.length > 4 ? `<li>Und ${uniq.length - 4} weitere.</li>` : '');
    };
    q('[data-l]').onclick = () => { p--; stopAll(); draw(); }; q('[data-r]').onclick = () => { p++; stopAll(); draw(); };
    q('[data-h]').onclick = () => { stopAll(); const [a, b] = pages[p], t0 = now() + .12, s = 60 / (r.song.bpm * Math.min(.8, r.speed || 1)); c.notes.filter((n) => n.bar >= a && n.bar <= b && !n.tied && (two || n.hand === r.hands)).forEach((n) => playNote(n.midi, { t: t0 + (n.t - v[a].start) * s, dur: (n.full || n.dur) * s * .95, vel: .6 })); };
    const g = q('[data-g]'); if (g) g.onclick = () => { stopAll(); handOver(r.song, pages[p][0], pages[p][1], r.hands); }; const f = q('[data-f]'); if (f) f.onclick = () => { close(); fix(pages[p]); }; d.addEventListener('close', stopAll); requestAnimationFrame(draw);
  });
}

/** Spielen, Ergebnis zeigen, schwierige Stellen anbieten. Liefert { score, result } */
export function practise(root, o, ctx) {
  return new Promise((done) => {
    // Im Kampf und bei der Einstufung zählt nur, was so gespielt wurde wie verlangt, nicht die ruhige Übungsrunde
    const gilt = (r) => !o.solo || o.mode !== 'tempo' || (r.mode === 'tempo' && r.speed >= (o.speed || 1) - .01); let best = 0, full = null, last = {}; const base = o.from === undefined ? {} : { from: o.from, to: o.to };
    const start = (extra = {}) => { last = extra; root.className = 'step'; new Player(root, { ...o, ...base, ...extra, onExit: ctx.exit, onEnd: (r) => { if (gilt(r)) best = Math.max(best, r.acc); if (!full || r.acc >= full.acc) full = r; show(r, ctx.onResult?.(r)); } }); };
    const show = (r, saved) => {
      const pct = Math.round(r.acc * 100), errs = Array.from({ length: r.to - r.from + 1 }, (_, i) => r.errors[r.from + i] || 0), spot = weakest(r), hard = spot && errs.length > 2 && r.acc < .97 && r.acc >= .2, slowly = r.mode === 'tempo' && r.acc < .4;
      // Auf der Liedseite geht es von selbst eine Stufe weiter: erst in Ruhe, dann im Takt, dann schneller
      const up = !gilt(r) ? ['Jetzt so, dass es zählt', {}] : !o.flow || r.acc < .9 ? null : r.mode === 'wait' ? ['Jetzt im Takt', { mode: 'tempo', speed: .7 }] : r.speed < .99 ? ['Etwas schneller', { mode: 'tempo', speed: Math.min(1, r.speed + .1) }] : null;
      if (hard && r.acc < .88) remember(o.song, r.hands, spot, false); // Kleine Patzer kommen nicht gleich in den Tagesplan
      const off = r.mode === 'tempo' && r.hits > 4 ? (r.offset > .07 ? 'Du bist etwas hinter dem Klick. Hör beim Spielen auf ihn.' : r.offset < -.07 ? 'Du bist dem Klick etwas voraus. Atme und warte auf ihn.' : 'Dein Timing sitzt.') : '';
      const brief = o.brief && r.acc >= .85 && gilt(r), look = r.acc >= .1 && r.notes?.some((e) => !e.clean || Math.abs(e.off || 0) > .1);
      if (r.acc >= .999) bump('clean'); if (r.mode === 'tempo' && r.acc >= .8) bump('song');
      if (brief) {
        const f = document.createElement('div'); f.className = 'foot verdict good over'; f.innerHTML = `<p class="why"><strong>${praise(pct)}</strong>${r.mode === 'wait' ? `${pct} % auf Anhieb richtig` : `${r.hits} von ${r.total} Tönen im Takt${r.slips ? `, ${r.slips} davon mit Fehlgriff` : ''}`}${r.best > 4 ? `, ${r.best} in Folge` : ''}</p><div class="row"><button class="btn ghost" data-a>Noch mal</button><button class="btn" data-n>Weiter</button></div>`;
        root.append(f); fanfare(r.acc >= .95 ? 3 : 2); f.querySelector('[data-n]').onclick = () => done({ score: best, result: full }); f.querySelector('[data-a]').onclick = () => start({ mode: r.mode, speed: r.speed }); return;
      }
      root.className = 'step result';
      root.innerHTML = `<div class="txt big mid">${toni(r.acc >= .8 ? 'jubel' : r.acc >= .4 ? 'froh' : 'denkt', 'hop')}${saved?.stars !== undefined ? (saved.jetzt < saved.stars ? `${stars(saved.jetzt)}<p class="bisher">Bisher am besten: ${saved.stars} ${saved.stars > 1 ? 'Sterne' : 'Stern'}</p>` : stars(saved.stars, saved.gain)) : ''}<h2>${praise(pct)}</h2>${off ? `<p>${off}</p>` : ''}${r.mode === 'tempo' && r.slips > 1 ? `<p>Bei ${r.slips} Tönen kam zuerst eine falsche Taste.</p>` : ''}${gilt(r) ? '' : '<p>Das war zum Üben. Gewertet wird das Stück im Takt und im vorgegebenen Tempo.</p>'}${r.touch ? `<p class="feel">${icon('hands')}<span>${r.touch.t}</span></p>` : ''}${saved?.next ? `<p class="nxt">${saved.next}</p>` : ''}${tiles([[r.mode === 'wait' ? 'Auf Anhieb' : 'Im Takt', pct, ' %', 'g'], ...(r.best > 2 ? [['Beste Serie', r.best, '', 'r']] : []), ...(saved?.points ? [['Punkte', saved.points, '', 'y']] : [])])}
        ${errs.length > 1 ? `<div class="bars" role="img" aria-label="Fehler pro Takt: ${errs.map((e, i) => (e ? `Takt ${r.from + i + 1}: ${e}` : '')).filter(Boolean).join(', ') || 'keine'}">${errs.map((e, i) => `<i class="${e ? (e > 1 ? 'bad' : 'half') : 'ok'}"><span>${r.from + i + 1}</span></i>`).join('')}</div>` : ''}<div class="lk">${look ? '<button class="link" data-v>Wo hat es gehakt?</button>' : ''}${spot && r.acc < .97 && canShow(o.song) ? '<button class="link" data-f>Finger ansehen</button>' : ''}</div></div>
        <div class="foot col">${hard && !slowly && r.acc < .85 ? '<button class="btn" data-h>Schwere Stelle reparieren</button>' : slowly ? `<button class="btn" data-s>${r.speed > .55 ? 'Langsamer versuchen' : 'In Ruhe üben'}</button>` : up ? `<button class="btn" data-u>${up[0]}</button>` : ''}<div class="row"><button class="btn ghost" data-a>Noch mal</button><button class="btn ${(hard && r.acc < .85) || slowly || up ? 'ghost' : ''}" data-n>${o.flow ? 'Fertig' : 'Weiter'}</button></div>${hard && r.acc >= .85 ? '<button class="link" data-h>Schwere Stelle üben</button>' : ''}</div>`;
      countUp(root); if (r.acc >= .8) { fanfare(r.acc >= .95 ? 3 : 2); if (r.acc >= .95 || saved?.gain) confetti(root.parentElement, 60); }
      const q = (k, f) => { const b = root.querySelector(`[data-${k}]`); if (b) b.onclick = f; };
      const fix = async (at) => { stopAll(); const ok = await repair(root, { ...o, mode: undefined, view: o.view === 'blind' ? 'sheet' : o.view }, ctx, at); if (!root.isConnected) return; if (ok) remember(o.song, r.hands, at, true); start(last); };
      q('h', () => fix(spot)); q('f', () => handOver(o.song, spot[0], spot[1], r.hands)); q('v', () => review(r, fix));
      q('u', () => start(up[1]));
      q('s', () => start(r.speed > .55 ? { speed: Math.max(.4, r.speed * .75) } : { mode: 'wait' }));
      q('a', () => start({ mode: r.mode, speed: r.speed })); q('n', () => done({ score: best, result: full }));
    };
    start();
  });
}
