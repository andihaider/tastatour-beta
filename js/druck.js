// Noten auf Papier: Stück auf A4 setzen, drucken, als PDF sichern oder als Bild weitergeben
import { compile } from './theory.js';
import { layout, headWidth, drawScore, textRoom } from './draw.js';
import { textOf } from './texte.js';
import { give } from './teilen.js';
import { sheet, esc, toast, icon } from './ui.js';
export const A4 = [794, 1123], M = 46, TOP = 128, FOOT = 44;
/** Zeilen und Seiten berechnen. → { rows: [[von, bis, Seite, y]], pages, H, z } */
export function plan(song, c, o) {
  const two = o.hands === 'b', small = Math.min(...c.notes.map((n) => n.dur)), z = o.big ? 1.3 : 1, H = (two ? 178 : (o.names ? 112 : 102) + (o.text ? 12 : 0)) * z, { sp } = layout(H, o.hands, o.names);
  const need = (small < .3 ? 72 : small < .45 ? 62 : small < .9 ? 42 : 25) * z, need2 = Math.max(need, o.text ? textRoom(o.text, sp * 1.4) : 0), room = A4[0] - 2 * M - headWidth(sp, song.key) - sp * 3.6, per = Math.max(1, Math.min(8, c.bars, Math.floor(room / (c.barBeats * need2)))), rows = []; let y = TOP, page = 0;
  for (let a = 0; a < c.bars; a += per) { if (y + H > A4[1] - FOOT) { page++; y = M; } rows.push([a, Math.min(c.bars, a + per) - 1, page, y]); y += H; }
  // Eine Seite mit nur einer Zeile wirkt verloren: Zeilen der vorletzten Seite nachziehen
  const last = rows.filter((r) => r[2] === page); if (page && last.length === 1) { const prev = rows.filter((r) => r[2] === page - 1); if (prev.length > 3) { prev.at(-1)[2] = page; prev.at(-1)[3] = M; last[0][3] = M + H; } }
  return { rows, pages: page + 1, H, z, sp, per, room };
}
const F = 'ui-rounded, "SF Pro Rounded", system-ui, -apple-system, Roboto, sans-serif', INK = '#1d2a22';
/** Eine Seite auf ein Canvas zeichnen, k = Punkte je Bildpunkt */
export function page(cv, song, c, p, n, o, k) {
  cv.width = A4[0] * k; cv.height = A4[1] * k; const x = cv.getContext('2d'), bars = c.voices[0].bars; x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = '#fff'; x.fillRect(0, 0, ...A4); x.fillStyle = INK; x.textBaseline = 'alphabetic';
  if (!n) {
    let s = 30; do x.font = `850 ${s}px ${F}`; while (x.measureText(song.title).width > A4[0] - 2 * M && --s > 14);
    x.textAlign = 'center'; x.fillText(song.title, A4[0] / 2, 74); x.font = `500 14px ${F}`; x.textAlign = 'right'; x.fillText(song.by || '', A4[0] - M, 104, A4[0] / 2 - M); x.textAlign = 'left'; x.fillText(`Tempo ${song.bpm}${o.hands === 'b' ? '' : o.hands === 'r' ? ', rechte Hand' : ', linke Hand'}`, M, 104);
  }
  p.rows.filter((r) => r[2] === n).forEach(([a, b, , y], i) => {
    const w = A4[0] - 2 * M, x0 = headWidth(p.sp, song.key, !a) + p.sp * 2.4, span = bars[b].start + bars[b].len - bars[a].start, full = b - a + 1 === p.per || c.bars <= p.per, first = p.rows[0], norm = bars[first[1]].start + bars[first[1]].len - bars[first[0]].start, wide = full ? w : x0 + (w - x0) * Math.min(1, span / norm);
    x.save(); x.translate(M, y); x.beginPath(); x.rect(-20, 0, w + 24, p.H); x.clip();
    drawScore(x, wide, p.H, c, { hands: o.hands, names: o.names, fingers: o.fingers, chords: o.chords ? c.chords : null, pos: bars[a].start, px: (wide - x0 - 6) / span, x0, key: song.key, showMeter: !a, only: [a, b], plain: true, tiny: true, paper: '#ffffff', text: o.text });
    x.restore(); if (a) { x.font = `600 10.5px ${F}`; x.fillStyle = '#6b766d'; x.textAlign = 'left'; x.fillText(a + 1, M, y + layout(p.H, o.hands, o.names).base[o.hands === 'b' ? 'r' : o.hands] - 4 * p.sp - 7); x.fillStyle = INK; }
  });
  x.font = `500 11px ${F}`; x.fillStyle = '#6b766d'; x.textAlign = 'center'; if (p.pages > 1) x.fillText(`${song.title}, Seite ${n + 1} von ${p.pages}`, A4[0] / 2, A4[1] - 20);
}
const blobs = async (song, c, p, o, k) => { const cv = document.createElement('canvas'), out = []; for (let n = 0; n < p.pages; n++) { page(cv, song, c, p, n, o, k); out.push(await new Promise((ok) => cv.toBlob(ok, 'image/png'))); } cv.width = cv.height = 0; return out; };
/** Leeres Notenpapier: art 'k' = Klavier (zwei Systeme), 'e' = einzelne Zeilen */
function blank(cv, k, art, clef) {
  cv.width = A4[0] * k; cv.height = A4[1] * k; const x = cv.getContext('2d'), two = art === 'k', H = two ? 172 : 86, n = Math.floor((A4[1] - 90) / H), w = A4[0] - 2 * M, c = compile({ r: 'r:4', l: 'r:4', id: 'leer' }); x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = '#fff'; x.fillRect(0, 0, ...A4);
  for (let i = 0; i < n; i++) { const y = 45 + i * H; if (clef) { x.save(); x.translate(M, y); x.beginPath(); x.rect(-2, 0, w + 2, H); x.clip(); drawScore(x, w, H, { ...c, rests: [], notes: [] }, { hands: two ? 'b' : 'r', names: false, pos: 0, px: 60, x0: 90, plain: true, free: true, still: true, paper: '#ffffff' }); x.restore(); continue; }
    const { sp, base } = layout(H, two ? 'b' : 'r', false); x.strokeStyle = '#8d968a'; x.lineWidth = 1; for (const b of Object.values(base)) for (let j = 0; j < 5; j++) { const v = Math.round(y + b - j * sp) + .5; x.beginPath(); x.moveTo(M, v); x.lineTo(M + w, v); x.stroke(); } }
}
export function blankSheet() {
  const o = { art: 'k', clef: true, n: 1 }; sheet(`<h2>Leeres Notenpapier</h2><div class="pv"><canvas></canvas></div><div class="seg" role="group" style="margin-top:14px"><button data-a="k" aria-pressed="true">Klavier</button><button data-a="e" aria-pressed="false">Einzelne Zeilen</button></div><label class="sw"><span>Notenschlüssel<small>Schon vorgedruckt</small></span><input type="checkbox" checked id="cl"></label><div class="foot fin-s"><button class="btn" data-go>Drucken oder als PDF</button></div>`, (d) => {
    const q = (s) => d.querySelector(s), draw = () => blank(q('canvas'), 1.5, o.art, o.clef); draw(); d.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => { o.art = b.dataset.a; d.querySelectorAll('[data-a]').forEach((z) => z.setAttribute('aria-pressed', z === b)); draw(); })); q('#cl').onchange = (e) => { o.clef = e.target.checked; draw(); };
    q('[data-go]').onclick = async () => { const cv = document.createElement('canvas'); blank(cv, 3, o.art, o.clef); await paper([await new Promise((ok) => cv.toBlob(ok, 'image/png'))], 'Notenpapier'); }; d.addEventListener('close', clean);
  });
}
let urls = [];
const clean = () => { document.querySelector('.druck')?.remove(); urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; };
async function paper(l, title) {
  clean(); const box = Object.assign(document.createElement('div'), { className: 'druck' }); urls = l.map((b) => URL.createObjectURL(b)); box.innerHTML = urls.map((u, i) => `<img src="${u}" alt="${esc(title)}, Seite ${i + 1}">`).join(''); document.body.append(box);
  await Promise.all([...box.children].map((i) => i.decode())); const old = document.title; document.title = title; window.print(); setTimeout(() => (document.title = old), 1500);
}
/** Auswahl mit Vorschau */
export function printSheet(song) {
  const two = !!(song.r && song.l) || song.hands === 'rl' || (song.hands || '').length === 2, c = compile(song), o = { hands: two ? 'b' : c.notes.some((n) => n.hand === 'r') ? 'r' : 'l', fingers: true, names: false, big: false }, words = textOf(c, song.id), has = c.notes.some((n) => n.finger); o.words = !!words;
  const sw = (k, t, s) => `<label class="sw"><span>${t}<small>${s}</small></span><input type="checkbox" data-c="${k}" ${o[k] ? 'checked' : ''}></label>`;
  sheet(`<h2>Noten drucken</h2><div class="pv"><canvas></canvas></div><p class="cap pn"></p>${two ? `<div class="seg" role="group">${[['b', 'Beide Hände'], ['r', 'Rechts'], ['l', 'Links']].map(([v, t]) => `<button data-h="${v}" aria-pressed="${o.hands === v}">${t}</button>`).join('')}</div>` : ''}
    ${has ? sw('fingers', 'Fingersatz', 'Zahlen über den Noten') : ''}${c.chords?.length ? sw('chords', 'Akkorde', 'Symbole über den Takten') : ''}${words ? sw('words', 'Liedtext', 'Zum Mitsingen, Silbe für Silbe') : ''}${sw('names', 'Notennamen', 'Buchstaben unter den Noten')}${sw('big', 'Größer', 'Leichter zu lesen, dafür mehr Seiten')}
    <div class="foot fin-s"><button class="btn ghost sq" data-img aria-label="Als Bild weitergeben">${icon('share')}</button><button class="btn" data-go>Drucken oder als PDF</button></div>`, (d) => {
    const q = (s) => d.querySelector(s), cv = q('canvas'); let p; const draw = () => { o.text = o.words && (o.hands === 'b' || o.hands === (song.r ? 'r' : 'l')) ? words : null; p = plan(song, c, o); page(cv, song, c, p, 0, o, 1.5); q('.pn').textContent = p.pages === 1 ? 'Eine Seite A4' : `${p.pages} Seiten A4`; }; draw();
    d.querySelectorAll('[data-h]').forEach((b) => (b.onclick = () => { o.hands = b.dataset.h; d.querySelectorAll('[data-h]').forEach((z) => z.setAttribute('aria-pressed', z === b)); draw(); }));
    d.querySelectorAll('[data-c]').forEach((i) => (i.onchange = () => { o[i.dataset.c] = i.checked; draw(); }));
    const busy = async (b, f) => { const t = b.innerHTML; b.disabled = true; if (!b.classList.contains('sq')) b.textContent = 'Seiten werden gesetzt'; try { await f(); } catch { toast('Das hat nicht geklappt. Versuch es noch mal.'); } b.disabled = false; b.innerHTML = t; };
    q('[data-go]').onclick = (e) => busy(e.currentTarget, async () => {
      await paper(await blobs(song, c, p, o, 3), song.title);
    });
    q('[data-img]').onclick = (e) => busy(e.currentTarget, async () => { const l = await blobs(song, c, p, o, 2), n = song.title.toLowerCase().replace(/[^a-z0-9äöüß]+/g, '-').replace(/^-|-$/g, '') || 'noten'; await give(l.map((b, i) => new File([b], `${n}${l.length > 1 ? '-' + (i + 1) : ''}.png`, { type: 'image/png' }))); });
    d.addEventListener('close', clean);
  });
}
