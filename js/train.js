// Weitere Übungsarten: Quiz ohne Ende, Akkorde greifen, Nachspielen, Blattspiel, Improvisation, Aufnahme
import { hue } from './look.js';
import { midi, nameOf, nameP, write, pcOf, isBlack, chordTones, chordName, symText, voicing, scaleTones, MODES, rootP, compile, transpose } from './theory.js';
import { snippet, drawScore, fit, COL, redraw, headWidth } from './draw.js';
import { Keys } from './keys.js';
import { input } from './input.js';
import { now, playNote, click, stopAll, chime, warm } from './audio.js';
import { store, dayKey, rateNote, strength, bump } from './store.js';
import { playBar, same } from './band.js';
import { pedalStep } from './pedal.js';
import { bewegung, bildwahl } from './haltung.js';
import { addTake } from './concert.js';
import { icon, esc, onLeave } from './ui.js';
import { buddy, moodOf, drill, practise, shuffle, pickN, intro } from './steps.js';
import { question } from './quizgen.js';
import { sightSong, pick, rint } from './gen.js';
import { Player } from './play.js';
import { answer, praiseWord } from './fx.js';
const keyOf = (m) => (m < 60 ? 'l' : 'r') + m;

// ——— Fragen: s.kinds = Fragetypen, s.n = Anzahl
function gq(root, s) {
  return new Promise((done) => {
    let i = 0, right = 0; const seen = new Set();
    root.innerHTML = `<div class="dots">${Array.from({ length: s.n }, () => '<i></i>').join('')}</div><div class="qbox"></div><div class="foot verdict"><p class="why" aria-live="polite"></p><button class="btn" disabled>Weiter</button></div>`;
    const box = root.querySelector('.qbox'), why = root.querySelector('.why'), next = root.querySelector('.btn'), dots = root.querySelectorAll('.dots i');
    const foot = root.querySelector('.foot'), say = (ok, t) => { foot.className = 'foot verdict ' + (ok ? 'good' : 'bad'); why.innerHTML = `<strong>${ok ? praiseWord() : 'Noch nicht'}</strong>${t}`; };
    const show = () => {
      if (!root.isConnected) return; stopAll();
      if (i >= s.n) return done({ score: right / s.n });
      let q, g = 0; do q = question(s.kinds[(i + g) % s.kinds.length]); while (!q.play && seen.has(q.q + q.a[0] + (q.staff?.notes || '') + (q.staff?.key ?? '')) && g++ < 12);
      seen.add(q.q + q.a[0] + (q.staff?.notes || '') + (q.staff?.key ?? ''));
      const a = shuffle(q.a.map((t, k) => ({ t, ok: k === 0 }))); let clean = true;
      box.innerHTML = `<h2>${esc(q.q)}</h2>${q.sub ? `<p class="cap">${q.sub}</p>` : ''}${q.play ? `<button class="again row-b">${icon('ear')}<span>Noch mal hören</span></button>` : ''}${q.staff ? '<canvas></canvas>' : ''}${q.keys ? '<div class="mini"></div>' : ''}
        <div class="opts two">${a.map((o, k) => `<button data-i="${k}">${esc(o.t)}</button>`).join('')}</div>`;
      why.textContent = ''; foot.className = 'foot verdict'; next.disabled = true;
      if (q.staff) snippet(box.querySelector('canvas'), { plain: true, ...q.staff });
      if (q.keys) { const k = new Keys(box.querySelector('.mini'), 60, 72, { names: false, play: false }); q.keys.forEach((m, n) => k.mark(m, n ? 'mark2' : 'mark')); }
      const hear = () => { stopAll(); q.play(now() + .12); }; if (q.play) { hear(); box.querySelector('.again').onclick = hear; }
      box.querySelectorAll('.opts button').forEach((b) => (b.onclick = () => {
        if (!next.disabled) return; const ok = a[b.dataset.i].ok; b.classList.add(ok ? 'ok' : 'bad');
        if (!ok) { if (clean) answer(root, false, null, !!q.play); clean = false; b.disabled = true; say(false, q.tip || (q.play ? 'Hör noch einmal genau hin.' : 'Versuch eine andere Antwort.')); if (q.play) hear(); return; }
        say(true, q.why); answer(root, clean || null, (i + 1) / s.n, !q.play && !!q.hear); next.disabled = false; dots[i].className = clean ? 'ok' : 'half'; if (clean) right++;
        if (!q.play && q.hear) { const t = now() + .05; q.hear.forEach((m) => playNote(m, { t, dur: .9, vel: .5 })); }
      }));
    };
    next.onclick = () => { i++; show(); }; show();
  });
}

// ——— Akkorde nach Symbol greifen. s.list = Symbole, s.n
function chords(root, s) {
  const items = pickN(s.list, s.n).map((c) => ({ ms: voicing(c, 55).map((x) => x.midi), name: `${chordName(c)}: ${chordTones(c).map(nameP).join(', ')}`, c }));
  return drill(root, { items, lo: 53, hi: 76, showAfter: 'late', sub: s.sub || (input.micOn() ? 'Alle Töne zusammen. Hör selbst mit: Das Mikrofon merkt nicht immer, wenn einer fehlt.' : 'Alle Töne zusammen, die Lage ist egal.'), hintFor: (x, m) => { const t = chordTones(m.c), need = t.map(nameP), l = need.slice(0, -1).join(', ') + ' und ' + need[need.length - 1]; return t.some((y) => pcOf(y.midi) === pcOf(x)) ? `Du brauchst alle zusammen: ${l}.` : `Es gehört nicht dazu. Du brauchst ${l}.`; }, render: (c, m) => { c.innerHTML = `<strong class="sym">${symText(m.c)}</strong><small>${s.full ? chordName(m.c) : '&nbsp;'}</small>`; } });
}

// ——— Nachspielen: kurze Melodie hören und wiederholen. s.notes = Vorrat, s.len, s.n
function echo(root, s) {
  return new Promise((done) => {
    const pool = s.notes.map(midi), lo = Math.min(...pool, 60), hi = Math.max(...pool, 72); let i = 0, right = 0; warm(pool);
    root.innerHTML = `<div class="dots">${Array.from({ length: s.n }, () => '<i></i>').join('')}</div><div class="card"><button class="again">${icon('ear')}<span>Noch mal hören</span></button></div><div class="pearls"></div><div class="foot slim"><button class="link" data-one>Nur den nächsten Ton</button><button class="link" data-show>${icon('key')}Zeig mir die Taste</button></div>${buddy()}<div class="keysbox"></div>`; const mood = moodOf(root);
    const q = (x) => root.querySelector(x), keys = new Keys(q('.keysbox'), lo, hi, { grow: true }), fb = q('.fb'), pearls = q('.pearls');
    const round = () => {
      if (!root.isConnected) return; if (i >= s.n) { input.clear(); return done({ score: right / s.n }); }
      // Melodie: meist Schritte, manchmal Sprünge, beginnt auf dem Grundton
      let k = 0; const ms = [pool[0]]; while (ms.length < s.len) { const c = [k - 2, k - 1, k - 1, k + 1, k + 1, k + 2, k + (s.leap ? 3 : 1)].filter((x) => x >= 0 && x < pool.length && x !== k); k = pick(c); ms.push(pool[k]); }
      let at = 0, clean = true, tries = 0; pearls.innerHTML = ms.map(() => '<i></i>').join(''); mood('hoert'); fb.textContent = 'Hör zu. Es beginnt mit ' + nameOf(ms[0]) + '.'; keys.clear();
      const hear = (from = 0, to = ms.length) => { stopAll(); input.clear(); const t = now() + .15, d = .5; ms.slice(from, to).forEach((m, j) => playNote(m, { t: t + j * d, dur: d * .95 })); const wait = (to - from) * d + .35; input.quiet(wait); clearTimeout(root.tm); root.tm = setTimeout(arm, wait * 1000); };
      const arm = () => {
        if (!root.isConnected) return; if (!at && !tries) { fb.textContent = 'Jetzt du.'; mood('froh'); }
        input.expect([ms[at]], {
          hit: () => { keys.clear(); keys.flash(ms[at], 'ok', 300); pearls.children[at].className = 'ok'; at++; if (at < ms.length) return arm();
            q('.dots').children[i].className = clean ? 'ok' : 'half'; if (clean) right++; answer(root, clean || null, (i + 1) / s.n); mood('jubel'); fb.textContent = clean ? praiseWord() + '.' : 'Geschafft.'; i++; setTimeout(round, 900); },
          wrong: (m) => { mood('oh'); if (clean) answer(root, false); clean = false; tries++; keys.flash(m, 'bad'); fb.textContent = m > ms[at] ? 'Etwas tiefer.' : 'Etwas höher.'; if (tries > 3) keys.mark(ms[at], 'r'); },
        });
      };
      q('.again').onclick = () => hear(); q('[data-one]').onclick = () => hear(at, at + 1); q('[data-show]').onclick = () => { clean = false; keys.mark(ms[at], 'r'); }; hear();
    };
    round();
  });
}

// ——— Blattspiel: 30 Sekunden anschauen, dann ohne Anhalten durchspielen
async function sight(root, s, ctx) {
  const song = sightSong(s.lv), c = compile(song), two = song.r && song.l;
  await new Promise((ok) => {
    root.className = 'step sightpre';
    root.innerHTML = `<div class="txt"><h2>Erst schauen, dann spielen</h2></div><div class="peekb"><canvas></canvas></div><ul class="chk"><li>Tonart und Takt: ${esc(song.title)}</li><li>Such die schnellste Stelle und zähl sie im Kopf durch</li><li>Erster Ton: ${[song.l && 'l', song.r && 'r'].filter(Boolean).map((h) => { const n = c.notes.filter((x) => x.hand === h)[0]; return n ? `${h === 'l' ? 'links' : 'rechts'} ${nameP(n.p)}` : ''; }).filter(Boolean).join(', ')}</li></ul><p class="fb">Startet von selbst in <b class="sec">30</b> Sekunden</p><div class="foot"><button class="btn ghost" data-w>Mehr Zeit</button><button class="btn" data-go>Bereit</button></div>`;
    const cv = root.querySelector('canvas'), b = root.querySelector('[data-go]'), sec = root.querySelector('.sec');
    requestAnimationFrame(() => redraw(cv, () => { cv.style.height = ''; const box = cv.parentNode, z = Math.max(1, Math.min(1.6, box.clientWidth / 500, box.clientHeight / 260)), low = (two ? 150 : 100) * z, per = Math.max(2, Math.floor((box.clientWidth / z - 74) / (c.barBeats * 44))); cv.style.height = `${Math.max(Math.min(box.clientHeight, Math.ceil(c.bars / per) * low * 1.3), Math.ceil(c.bars / per) * low)}px`; const { ctx: x, w, h } = fit(cv, true); drawSheet(x, w, h, song, c); }));
    let end = now() + 30; root.querySelector('[data-w]').onclick = () => { end = Math.max(end, now()) + 30; }; const tm = setInterval(() => { if (!root.isConnected) return clearInterval(tm); const l = Math.ceil(end - now()); sec.textContent = Math.max(0, l); if (l <= 0) { clearInterval(tm); ok(); } }, 250);
    b.onclick = () => { clearInterval(tm); ok(); };
  });
  if (!root.isConnected) return { score: null };
  return new Promise((done) => {
    root.className = 'step';
    new Player(root, { song, hands: two ? 'b' : undefined, mode: 'tempo', speed: 1, view: 'sheet', onExit: ctx.exit, onEnd: (r) => {
      const pct = Math.round(r.acc * 100); if (pct >= 80) chime(); root.className = 'step result';
      root.innerHTML = `<div class="txt big"><h2>${pct} %</h2><p>${pct >= 85 ? 'Auf Anhieb vom Blatt. Genau darum geht es.' : pct >= 60 ? 'Du bist drangeblieben, das zählt. Schau immer eine Note voraus.' : 'Nicht schlimm. Wichtig ist, nie anzuhalten. Beim nächsten Stück passt sich die Stufe an.'} ${r.offset < -.07 ? 'Du warst etwas zu früh.' : r.offset > .07 ? 'Du warst etwas zu spät.' : ''}</p></div><div class="foot col">${s.solo ? '' : '<button class="btn ghost" data-r>In Ruhe noch mal</button>'}<button class="btn" data-n>Weiter</button></div>`;
      root.querySelector('[data-n]').onclick = () => done({ score: r.acc, result: r });
      const q = root.querySelector('[data-r]'); if (q) q.onclick = () => practise(root, { song, hands: two ? 'b' : undefined, mode: 'wait', view: 'sheet' }, ctx).then(() => done({ score: r.acc, result: r }));
    } });
  });
}
/** Ganzes Stück klein als Notenblatt */
export function drawSheet(ctx, w, h, song, c = compile(song)) {
  const two = song.r && song.l, hands = two ? 'b' : song.r ? 'r' : 'l', bars = c.voices[0].bars, small = Math.min(...c.notes.map((n) => n.dur)), need = c.barBeats * (small < .45 ? 44 : small < .9 ? 30 : 22);
  let per = Math.max(1, Math.floor((w - 74) / need)), rows, H; for (;; per++) { rows = Math.ceil(c.bars / per); H = Math.min(two ? 190 : 124, h / rows); if (H >= (two ? 140 : 80) || per >= c.bars) break; if (per > 5) break; }
  for (let r = 0; r < rows && (r + 1) * H <= h + 2; r++) {
    const a = r * per, b = Math.min(c.bars - 1, a + per - 1), sp = two ? Math.min(10, Math.max(6, H / 24)) : Math.min(12, Math.max(7, H / 13.5)), x0 = sp * 3.6 + Math.abs(song.key || 0) * sp * .95 + sp * 2.2 + (r ? 0 : sp * 1.9);
    ctx.save(); ctx.translate(0, r * H); ctx.beginPath(); ctx.rect(0, 0, w, H); ctx.clip();
    drawScore(ctx, w, H, c, { hands, names: false, pos: bars[a].start, px: (w - x0 - 6) / Math.max(per * c.barBeats * (b - a + 1 < per ? 1 : 0), bars[b].start + bars[b].len - bars[a].start), x0, key: song.key, showMeter: !r, only: [a, b], plain: true });
    ctx.restore();
  }
}

// ——— Improvisieren über eine Akkordfolge
/** Freies Spiel in der Prüfung. Wann du spielst, ist egal: Es zählt, ob die Töne passen und ob du ab und zu auf einem Akkordton landest */
export const freiWert = ({ n, good, ziel, takte }) => (n ? Math.max(0, Math.min(1, (good / n - .5) / .4)) * (.5 + .5 * Math.min(1, ziel / (takte / 2))) * Math.min(1, n / takte) : 0);
function jam(root, s) {
  return new Promise((done) => {
    const scale = scaleTones(s.scale[0], s.scale[1]).map((p) => pcOf(midi(write(p)))), len = s.beats || 4, bpm = s.bpm || 84, ch = s.prog, mic = input.micOn();
    root.innerHTML = `<div class="txt"><h2>${s.title}</h2><p>${s.text}</p></div><div class="jamb"><div class="now"></div><div class="nx"></div><div class="beat">${Array.from({ length: len }, () => '<i></i>').join('')}</div></div><p class="fb" aria-live="polite"></p><div class="foot"><button class="btn ghost" data-q hidden>Fertig</button><button class="btn" data-g>Band starten</button></div><div class="keysbox"></div>`;
    const q = (x) => root.querySelector(x), keys = new Keys(q('.keysbox'), 60, 84, { grow: true }), fb = q('.fb'), g = q('[data-g]');
    const paint = (c) => { keys.clear(); const t = chordTones(c).map((x) => pcOf(x.midi)); for (let m = keys.lo; m <= keys.hi; m++) { if (t.includes(pcOf(m)) || (s.plain && scale.includes(pcOf(m)))) keys.mark(m, 'mark'); else if (scale.includes(pcOf(m))) keys.mark(m, 'soft'); } };
    q('.now').textContent = s.plain ? '♪' : symText(ch[0]); q('.nx').textContent = s.plain ? '' : `dann ${symText(ch[1 % ch.length])}`; paint(ch[0]); fb.textContent = s.plain ? 'Alle farbigen Tasten passen.' : mic ? 'Nimm am besten Kopfhörer oder stell die Band leise.' : 'Kräftig gefärbt sind die Akkordtöne. Die blassen Tasten passen auch.';
    let run = false, off, start, next, lastBar = -1, n = 0, good = 0, onChord = 0, cur = ch[0], quietBars = new Set(), ziel = new Set(), bars = 0; const rounds = s.rounds || 3, total = ch.length * rounds;
    const T = (b) => start + (b * 60) / bpm;
    // Stil aus der Lektion, sonst nach Tempo. Schwarze Tasten und ruhige Stücke bekommen die Ballade
    const groove = s.groove || (len === 3 ? 'walzer' : s.style === 'swing' ? 'swing' : s.style === 'blues' ? 'shuffle' : s.plain || bpm < 85 ? 'ballade' : 'pop');
    const band = (bar) => playBar(groove, [ch[bar % ch.length]], ch[(bar + 1) % ch.length], (b) => T(bar * len + b), { drums: true, bass: true, comp: true, same: same(ch.map((c) => [c]), bar) }, bar, bar === total - 1 || (ch.length > 2 && (bar + 1) % ch.length === 0));
    const stop = () => { run = false; off?.(); stopAll(); if (!root.isConnected) return; const part = n ? Math.round((good / n) * 100) : 0;
      fb.textContent = s.plain && n ? 'Das hast du gerade selbst erfunden.' : mic || !n ? 'Wie hat es sich angefühlt? Spiel noch eine Runde und probier etwas anderes.' : `${n} Töne, ${part} % aus der Tonleiter, ${Math.round((onChord / n) * 100)} % Akkordtöne. ${quietBars.size >= bars - 1 && bars > 3 ? 'Lass mal einen Takt Pause, das klingt sofort nach Musik.' : 'Schön mit Luft gespielt.'}`;
      g.textContent = 'Weiter'; const leer = mic ? bars < total / 2 : n < 8; const wert = s.wertung && !mic ? freiWert({ n, good, ziel: ziel.size, takte: total }) : null; g.onclick = () => done({ score: wert, jam: true, leer }); if (s.wertung) { fb.textContent = mic ? 'Über das Mikrofon höre ich auch die Band. Darum zählt hier nur, dass du mitgespielt hast.' : wert >= .75 ? 'Das war Musik. Frei und trotzdem passend.' : !n ? 'Diesmal war nichts zu hören.' : good / n < .8 ? 'Bleib auf den farbigen Tasten, dann passt fast alles.' : 'Trau dich öfter, und lande auf den kräftigen Tasten.'; return; } q('[data-q]').hidden = false; q('[data-q]').textContent = 'Noch eine Runde'; q('[data-q]').onclick = go; };
    const go = () => {
      run = true; n = good = onChord = bars = 0; quietBars = new Set(); ziel = new Set(); start = now() + .3 + (len * 60) / bpm; next = 0; lastBar = -1; q('[data-q]').hidden = true; g.textContent = 'Stopp'; g.onclick = stop; fb.textContent = 'Zähl mit …';
      for (let k = -len; k < 0; k++) click(T(k), k === -len);
      onLeave(() => { run = false; off?.(); }); const hide = () => { if (document.hidden && run) stop(); if (!run) document.removeEventListener('visibilitychange', hide); }; document.addEventListener('visibilitychange', hide);
      off?.(); off = input.onHeard(({ midi: m, src, down }) => { if (!run || src === 'mic' || !down) return; const akk = chordTones(cur).some((x) => pcOf(x.midi) === pcOf(m)), passt = akk || scale.includes(pcOf(m)); n++; if (passt) good++; if (akk) { onChord++; ziel.add(Math.max(0, lastBar)); } quietBars.add(lastBar); if (s.wertung) answer(root, passt, passt ? freiWert({ n, good, ziel: ziel.size, takte: total }) : null); });
      const loop = () => {
        if (!run) return; if (!root.isConnected) { run = false; off?.(); stopAll(); return; }
        const pos = ((now() - start) * bpm) / 60; while (next < total && T(next * len) < now() + .5) band(next++);
        const bar = Math.floor(pos / len); q('.beat').childNodes.forEach((e, i) => e.classList.toggle('on', pos >= 0 && Math.floor(pos) % len === i));
        if (bar !== lastBar && bar >= 0 && bar < total) { lastBar = bar; bars++; cur = ch[bar % ch.length]; q('.now').textContent = s.plain ? '♪' : symText(cur); q('.nx').textContent = bar + 1 >= total ? 'letzter Takt' : s.plain ? '' : `dann ${symText(ch[(bar + 1) % ch.length])}`; paint(cur); const tip = s.tips?.[Math.floor(bar / ch.length) % s.tips.length]; fb.textContent = tip || ''; }
        if (pos >= total * len + .5) return stop(); requestAnimationFrame(loop);
      }; loop();
    };
    g.onclick = go;
  });
}

// ——— Aufnehmen und selbst zuhören
function record(root, s) {
  return new Promise((done) => {
    root.innerHTML = `<div class="txt"><h2>${s.title || 'Nimm dich auf'}</h2><p>${s.text}</p></div><div class="rec"><button class="recb" aria-label="Aufnahme starten"><i></i></button><strong>0:00</strong><small>Tippen und losspielen</small></div><ul class="chk big" hidden>${s.ask.map((a, i) => `<li><label><input type="checkbox" data-i="${i}">${a}</label></li>`).join('')}</ul><p class="fb"></p><button class="link" data-k hidden>Ins Konzert legen</button><div class="foot"><button class="btn ghost" data-n ${s.solo ? 'hidden' : ''}>Überspringen</button><button class="btn" data-p hidden>Anhören</button></div><div class="keysbox"></div>`;
    const q = (x) => root.querySelector(x), b = q('.recb'), tm = q('.rec strong'), fb = q('.fb'); let rec, blob, chunks = [], url, t0, on = false, off, ev = [], iv, el;
    onLeave(() => { el?.pause(); clearInterval(iv); off?.(); if (rec?.state === 'recording') rec.stop(); });
    if (!input.micOn()) new Keys(q('.keysbox'), 53, 77, { grow: true }); else q('.keysbox').remove();
    const stop = () => { on = false; const kb = q('.keysbox'); if (kb) kb.hidden = true; q('[data-n]').hidden = false; clearInterval(iv); b.classList.remove('on'); off?.(); rec?.state === 'recording' && rec.stop(); q('.chk').hidden = q('[data-p]').hidden = false; q('[data-n]').textContent = 'Weiter'; q('[data-p]').onclick = play; q('[data-p]').textContent = 'Anhören'; fb.textContent = 'Hör dir zu und hak ab, was gelungen ist.'; if (!s.keep) keepB(); };
    const keepB = () => { const k = q('[data-k]'); k.hidden = false; k.disabled = false; k.textContent = 'Ins Konzert legen'; };
    q('[data-k]').onclick = async (e) => { const b = e.currentTarget; b.disabled = true; const take = { song: s.song?.id || null, title: s.song?.title || 'Freie Aufnahme', day: dayKey() }; try { if (blob && rec) await addTake({ ...take, blob }); else if (ev.length) await addTake({ ...take, notes: ev.map(([x, m]) => [+x.toFixed(3), m]) }); else { fb.textContent = 'Die Aufnahme ist leer.'; return; } store.d.takes = (store.d.takes || 0) + 1; store.save(); b.textContent = 'Liegt in deinem Konzert'; } catch { b.disabled = false; fb.textContent = 'Speichern klappt hier nicht. Vielleicht ist der Speicher voll.'; } };
    b.onclick = () => {
      if (on) return stop(); el?.pause(); stopAll(); on = true; t0 = now(); ev = []; chunks = []; b.classList.add('on'); fb.textContent = 'Aufnahme läuft.'; const sm = q('.rec small'); if (sm) sm.textContent = 'Noch mal tippen beendet die Aufnahme'; const kb = q('.keysbox'); if (kb) kb.hidden = false; q('[data-n]').hidden = true; q('[data-k]').hidden = true; q('[data-p]').hidden = false; q('[data-p]').textContent = 'Aufnahme beenden'; q('[data-p]').onclick = stop;
      iv = setInterval(() => { if (!root.isConnected) { clearInterval(iv); if (rec?.state === 'recording') rec.stop(); return; } const x = Math.floor(now() - t0); tm.textContent = `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`; if (x > 300) stop(); }, 250);
      const st = input.stream(); rec = null;
      if (st && window.MediaRecorder) { rec = new MediaRecorder(st); rec.ondataavailable = (e) => e.data.size && chunks.push(e.data); rec.onstop = () => { if (url) URL.revokeObjectURL(url); blob = new Blob(chunks, { type: rec.mimeType }); url = URL.createObjectURL(blob); if (on) { stop(); fb.textContent = 'Die Aufnahme wurde unterbrochen. Bis dahin ist alles da.'; } }; rec.start(); }
      else off = input.onHeard((e) => e.src !== 'mic' && e.down && ev.push([now() - t0, e.midi]));
    };
    const play = () => { if (url && rec) { el?.pause(); el = new Audio(url); el.play().catch(() => (fb.textContent = 'Die Aufnahme lässt sich hier nicht abspielen.')); } else { stopAll(); const t = now() + .1 - (ev[0]?.[0] || 0); ev.forEach(([x, m]) => playNote(m, { t: t + x, dur: .5 })); } };
    q('[data-n]').onclick = () => { if (on) stop(); el?.pause(); stopAll(); if (url) URL.revokeObjectURL(url); done({ score: null }); };
  });
}

// ——— Eigene Aufgabe am Instrument, die die App nicht bewerten kann (Haltung, Klang, Pedal)
function todo(root, s) {
  return new Promise((done) => { root.innerHTML = `<div class="txt big"><small>Jetzt am Keyboard</small><h2>${s.title}</h2><ol class="tasks">${s.list.map((x) => `<li>${x}</li>`).join('')}</ol></div><div class="foot"><button class="btn">Gemacht</button></div>`; root.querySelector('.btn').onclick = () => done({ score: null }); });
}
/** Dasselbe Lied in einer anderen Tonart */
async function transp(root, s, ctx) {
  const { songById } = await import('./songs.js'); const o = songById(s.song), song = transpose(o, s.semis, s.key, { id: 'gen', title: `${o.title} ${s.in}` });
  await intro(root, { kick: 'Transponieren', title: song.title, text: 'Dieselbe Melodie, ein anderer Startton. Denk in Abständen, nicht in Notennamen.', cta: 'Los geht’s' });
  return practise(root, { song, hands: s.hands, mode: 'wait', view: 'sheet' }, ctx);
}
// ——— Notenjagd: Noten ziehen vorbei, jede muss vor dem Schlüssel gespielt sein. s.notes = Vorrat (ein Schlüssel)
function jagd(root, s) {
  return new Promise((done) => {
    const pool = s.notes.map(midi), bass = pool[0] < 60, h = bass ? 'l' : 'r', N = 240, seq = pickN(s.notes, N, (x) => 1.2 - strength(keyOf(midi(x)))), lo = Math.min(...pool), hi = Math.max(...pool);
    const bars = []; for (let i = 0; i < N; i += 4) bars.push(seq.slice(i, i + 4).join(' ')); const c = compile({ [h]: bars.join(' | ') }), ev = c.notes;
    ev.forEach((n) => (n.acc = n.p.acc || null)); // ohne Taktstriche muss jedes Vorzeichen dastehen
    root.innerHTML = `<div class="hunt"><span class="lives" role="img" aria-label="3 Leben">${icon('heart').repeat(3)}</span><strong aria-live="off">0</strong></div><div class="card"><canvas aria-label="Vorbeiziehende Noten"></canvas></div>${buddy('Spiel jede Note, bevor sie den Schlüssel erreicht.')}<div class="keysbox"></div>`;
    const q = (x) => root.querySelector(x), cv = q('canvas'), num = q('.hunt strong'), mood = moodOf(root), fb = q('.fb'), keys = new Keys(q('.keysbox'), Math.min(lo, bass ? 48 : 60), Math.max(hi, lo + 12), { grow: true, names: false }), st = new Map(); warm(pool);
    let i = 0, hits = 0, lives = 3, speed = .5, last = now(), over = false, busy = false, slip = 0, room = 4, pos = null, shown = 0;
    const end = () => { over = true; if (!root.isConnected) return; input.clear(); done({ score: hits / Math.max(1, hits + 3), hits, lost: lives <= 0 }); };
    const arm = () => {
      busy = true; shown = now(); slip = 0; const n = ev[i];
      input.expect([n.midi], {
        hit: () => { st.set(n, COL.ok); keys.clear(); keys.flash(n.midi, 'ok', 260); rateNote(keyOf(n.midi), !slip, (now() - shown) * 1000); hits++; num.textContent = hits; num.classList.remove('bump'); void num.offsetWidth; num.classList.add('bump'); answer(root, !slip || null, null, true); i++; busy = false; speed = Math.min(2.2, .5 + hits * .017); mood(hits % 10 ? 'froh' : 'jubel'); fb.textContent = hits % 10 ? '' : `${hits} gefangen. Es wird schneller.`; if (i >= N) end(); },
        wrong: (m) => { if (!slip) answer(root, false, null, true); slip++; pos += .3; mood('oh'); keys.flash(m, 'bad'); fb.textContent = `Das war ${nameOf(m)}. Die Note liegt ${m > n.midi ? 'tiefer' : 'höher'}.`; if (slip > 1) keys.mark(n.midi, h); },
      });
    };
    const lose = () => {
      const n = ev[i]; input.clear(); busy = false; st.set(n, hue('#c0561d')); rateNote(keyOf(n.midi), false, 0); answer(root, false); lives--; const l = q('.lives'); l.children[lives].classList.add('gone'); l.setAttribute('aria-label', `${lives} Leben`); mood('oh'); keys.clear(); keys.mark(n.midi, h, nameOf(n.midi)); fb.textContent = `Entwischt. Das war ein ${nameOf(n.midi)}.`; const k = i; setTimeout(() => i <= k + 1 && root.isConnected && !slip && keys.clear(), 1100);
      i++; speed = Math.max(.5, speed * .8); if (lives <= 0 || i >= N) { over = true; setTimeout(end, 1300); } else pos -= .8; // kurz Luft holen
    };
    // Handy gesperrt oder App gewechselt: anhalten, bis man wieder bereit ist
    let held = false; const rest = () => {
      if (!root.isConnected || over) { removeEventListener('halt', rest); return document.removeEventListener('visibilitychange', hide); } if (held) return; held = true;
      const b = Object.assign(document.createElement('button'), { className: 'btn held', textContent: 'Weiter' }); q('.card').append(b); b.onclick = async () => { if (await input.wakeUp()) document.querySelector('.again-mic:not(.two)')?.remove(); held = false; };
    }, hide = () => { if (document.hidden || !root.isConnected || over) rest(); }; document.addEventListener('visibilitychange', hide); addEventListener('halt', rest);
    const loop = () => {
      if (!root.isConnected) { over = true; return; } requestAnimationFrame(loop); const t = now(), dt = Math.min(.05, t - last); last = t; if (document.hidden) return; if (!held) root.querySelector('.held')?.remove();
      const { ctx, w, h: H } = fit(cv), sp = Math.max(7, Math.min(12.5, H / 13.5)), px = Math.max(62, Math.min(120, w / 5)), x0 = headWidth(sp) + sp * 2.6; room = (w - x0) / px; pos ??= -room * .8;
      if (!over && !held) { const ahead = ev[i].t - pos; pos += dt * speed * (1 + Math.max(0, ahead - room * .72) * 2.2); if (!busy && ev[i].t - pos < room - .15) arm(); if (ev[i] && pos > ev[i].t + .25) lose(); }
      ctx.fillStyle = 'rgba(192,86,29,.13)'; ctx.fillRect(0, 0, x0 - sp * 1.2, H);
      drawScore(ctx, w, H, c, { hands: h, names: false, fingers: false, pos, px, x0, plain: true, free: true, state: (n) => st.get(n) });
    };
    loop();
  });
}
export const more = { bewegung, bildwahl, pedal: pedalStep, jagd, gq, chords, echo, sight, jam, record, todo, transp };
