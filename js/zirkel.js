// Quintenzirkel zum Anfassen: Tonart antippen, verwandte Akkorde sehen und hören, passende Stücke finden
import { tonicOf, keyName, rootP, nameP, degreeChord, ROMAN, symText, chordName, chordTones, voicing, scaleTones, pcOf } from './theory.js';
import { playNote, now, stopAll } from './audio.js';
import { Keys } from './keys.js';
import { SONGS } from './songs.js';
import { icon, esc, onLeave } from './ui.js';
const K = (i) => (i > 6 ? i - 12 : i), ORD = 'fcgdaeb', C = 170;
const arc = (i, a, b) => { const p = (r, s) => { const w = ((i + s) * Math.PI) / 6; return `${(C + Math.sin(w) * r).toFixed(1)} ${(C - Math.cos(w) * r).toFixed(1)}`; }; return `M${p(a, -.5)}A${a} ${a} 0 0 1 ${p(a, .5)}L${p(b, .5)}A${b} ${b} 0 0 0 ${p(b, -.5)}Z`; };
const mid = (i, r) => { const w = (i * Math.PI) / 6; return [C + Math.sin(w) * r, C - Math.cos(w) * r]; };
const name = (k, m) => { const n = nameP(rootP(tonicOf(k, m))); return m ? n.toLowerCase() : n; };
/** Vorzeichen als Satz */
export function signs(k) { if (!k) return 'Keine Vorzeichen, nur weiße Tasten'; const l = (k > 0 ? ORD.slice(0, k) : [...ORD].reverse().slice(0, -k).join('')).split('').map((x) => nameP({ letter: x, acc: Math.sign(k) })); return `${Math.abs(k) === 1 ? 'Ein' : ['', '', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs'][Math.abs(k)]} ${k > 0 ? (k === 1 ? 'Kreuz' : 'Kreuze') : 'Be'}: ${l.join(', ')}`; }
/** Akkorde der Tonart: Stufe und Symbol */
export const family = (k, m) => (m ? [1, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6]).map((d) => [ROMAN(m)[d - 1], degreeChord(k, m, d)]);
const ring = (s, t, dur) => [chordTones(s, 2)[0].midi, ...voicing(s, 55).map((x) => x.midi)].forEach((m, i) => playNote(m, { t, dur, vel: i ? .4 : .5 }));
export function circlePage(root, exit, open) {
  let sel = 0, moll = false; const seg = (m) => Array.from({ length: 12 }, (_, i) => { const [x, y] = mid(i, m ? 82 : 134); return `<g role="button" tabindex="0" data-i="${i}" data-m="${m ? 1 : ''}" aria-label="${i === 6 && !m ? 'Fis-Dur oder Ges-Dur' : i === 6 ? 'dis-Moll oder es-Moll' : keyName(K(i), m)}"><path d="${arc(i, m ? 107 : 166, m ? 57 : 109)}"/><text x="${x}" y="${y}" class="${m ? 'm' : ''}">${i === 6 && !m ? 'Fis/Ges' : i === 6 ? 'dis/es' : name(K(i), m)}</text></g>`; }).join('');
  root.innerHTML = `<header class="top"><button class="ic" data-x aria-label="Schließen">${icon('back')}</button><strong class="ti">Quintenzirkel</strong></header><div class="step zk"><div class="zs"><svg viewBox="0 0 340 340" class="wheel">${seg(false)}${seg(true)}<text x="${C}" y="${C}" class="mid"></text></svg>
    <div class="zi"><h2></h2><p class="cap sg"></p><div class="fam" role="group" aria-label="Akkorde dieser Tonart"></div><div class="row"><button class="btn ghost" data-t>Tonleiter</button><button class="btn ghost" data-k>Kadenz</button></div><p class="cap wy"></p><div class="zl"></div></div></div><div class="keysbox"></div></div>`;
  const q = (s) => root.querySelector(s), keys = new Keys(q('.keysbox'), 60, 84, { grow: true });
  const scale = () => { const n = scaleTones(tonicOf(K(sel), moll), moll ? 'moll' : 'dur', 4).map((p) => p.midi), low = n[0] > 67 ? 12 : 0; return [...n, n[0] + 12].map((m) => m - low).map((m) => (m < 60 && !low ? m + 12 : m)); };
  const draw = () => {
    const k = K(sel), fam = family(k, moll), sc = scaleTones(tonicOf(k, moll), moll ? 'moll' : 'dur').map((p) => pcOf(p.midi));
    root.querySelectorAll('.wheel g').forEach((g) => { const i = +g.dataset.i, m = !!g.dataset.m, d = Math.min((i - sel + 12) % 12, (sel - i + 12) % 12), me = i === sel && m === moll; g.setAttribute('class', me ? 'on' : d < 2 ? 'near' : ''); g.setAttribute('aria-pressed', me); });
    q('.mid').textContent = !k ? '♮' : `${Math.abs(k)}${k > 0 ? '♯' : '♭'}`; q('h2').textContent = keyName(k, moll); q('.sg').textContent = `${signs(k)}. Verwandt: ${keyName(k, !moll)}`;
    q('.fam').innerHTML = fam.map(([r, s], i) => `<button data-c="${i}" aria-label="${chordName(s)}"><strong>${symText(s)}</strong><small>${r}</small></button>`).join('');
    root.querySelectorAll('.fam button').forEach((b) => (b.onclick = () => { stopAll(); const s = fam[+b.dataset.c][1]; ring(s, now() + .03, 1.4); paint(chordTones(s).map((t) => pcOf(t.midi))); }));
    const l = SONGS.filter((s) => (s.key || 0) === k).sort((a, b) => a.level - b.level), show = l.length > 4 ? [0, .33, .66, .99].map((f) => l[Math.floor(f * l.length)]) : l;
    q('.zl').innerHTML = show.length ? `<h3>Stücke mit diesen Vorzeichen</h3>${show.map((s) => `<button data-s="${s.id}"><span><strong>${esc(s.title)}</strong>Stufe ${s.level}</span>${icon('next')}</button>`).join('')}` : ''; root.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => open(b.dataset.s)));
    q('.wy').textContent = moll ? 'Fast alle liegen im Kreis nebeneinander. Nur die V kommt von außen: Mit ihr als Dur-Akkord zieht es stärker nach Hause.' : 'Diese Akkorde liegen im Kreis direkt nebeneinander. Darum klingen sie gut zusammen.';
    paint(sc, true);
  };
  const paint = (pcs, soft) => { keys.clear(); const home = pcs[0]; for (let m = keys.lo; m <= keys.hi; m++) if (pcs.includes(pcOf(m))) keys.mark(m, soft && pcOf(m) !== home ? 'soft' : 'mark'); };
  const pickKey = (g) => { sel = +g.dataset.i; moll = !!g.dataset.m; stopAll(); ring(family(K(sel), moll)[0][1], now() + .03, 1.2); draw(); };
  root.querySelectorAll('.wheel g').forEach((g) => { g.onclick = () => pickKey(g); g.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickKey(g); } }; });
  q('[data-t]').onclick = () => { stopAll(); const t = now() + .05; [...scale(), ...scale().slice(0, -1).reverse()].forEach((m, i) => playNote(m, { t: t + i * .24, dur: .3, vel: .5 })); };
  q('[data-k]').onclick = () => { stopAll(); const t = now() + .05; [1, 4, 5, 1].forEach((d, i) => ring(degreeChord(K(sel), moll, d), t + i * .8, i === 3 ? 1.8 : .78)); };
  q('[data-x]').onclick = () => { stopAll(); exit(); }; onLeave(stopAll); draw();
}
