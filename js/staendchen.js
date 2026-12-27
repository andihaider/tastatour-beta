// Ständchen: Einmal am Tag möchte eine befreite Taste mit dir spielen. Drei kurze Aufgaben aus ihrer Welt, so wiederholst du nebenbei, was dort dran war. Verlieren kann man nicht
import { store, dayKey, daysAgo } from './store.js';
import { STAGES } from './course.js';

const wacht = () => (store.d.wacht ||= { day: '', si: 0, ok: false, last: {}, n: 0 });
/** Heutiges Ständchen: { si, ok }, oder null, solange noch keine zwei Welten frei sind. Dran ist die Welt, in der am längsten niemand gespielt hat */
export function staendchen() {
  const p = Math.min(16, store.d.passed); if (p < 2) return null; const w = wacht(), k = dayKey();
  if (w.day !== k || w.si >= p) {
    const zuletzt = (i) => { const l = STAGES[i].lessons.at(-1); return [w.last[i] || '', store.d.lessons[l.id]?.day || ''].sort()[1]; }, h = [...k].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const l = Array.from({ length: p }, (_, i) => [zuletzt(i), ((i + 1) * (h % 97 + 3)) % 17, i]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1]));
    // Wo heute erst gewonnen wurde, lädt noch niemand ein
    if (l[0][0] === k) return null; Object.assign(w, { day: k, si: l[0][2], ok: false });
  }
  return { si: w.si, ok: w.ok };
}
export function gespielt() { const w = wacht(); if (w.ok) return; w.ok = true; w.n++; w.last[w.si] = dayKey(); }
const GRUSS = ['Spielst du mit mir? Ich hab heute extra geübt.', 'Weißt du noch? Das haben wir zusammen geschafft.', 'Ich hab dir einen Platz freigehalten.', 'Nur drei Stück. Na gut, vier. Nein, drei.', 'Endlich! Ich summe schon den ganzen Tag.'];
/** Was die Taste sagt. Nach ein paar Tagen Pause freut sie sich einfach */
export const gruss = (tag = new Date().getDate()) => (Object.keys(store.d.days).length && ![0, 1, 2].some((n) => store.d.days[dayKey(daysAgo(n))]) ? 'Schön, dass du da bist. Wir haben schon mal gestimmt.' : store.d.passed > 15 && tag % 3 === 0 ? '’n Abend. Ich hab den Bass mitgebracht.' : GRUSS[tag % GRUSS.length]);
const KURZ = { read: (s) => ({ ...s, n: Math.min(s.n, 6) }), find: (s) => ({ ...s, notes: s.notes.slice(0, 4) }), gq: (s) => ({ ...s, n: Math.min(s.n, 4) }), chords: (s) => ({ ...s, n: Math.min(s.n, 4) }), echo: (s) => ({ ...s, n: Math.min(s.n, 2) }), rhythm: (s) => s };
/** Drei kurze Aufgaben aus dieser Welt, möglichst drei verschiedene Arten */
export function aufgaben(si, zufall = Math.random) {
  const da = STAGES[si].lessons.flatMap((l) => l.steps.filter((s) => KURZ[s.t]).map((s) => ({ s, z: zufall() + (l.exam ? 0 : .4) }))).sort((a, b) => a.z - b.z).map((x) => x.s), out = [];
  for (const neu of [true, false]) for (const s of da) if (out.length < 3 && !out.includes(s) && (!neu || !out.some((x) => x.t === s.t))) out.push(s);
  return out.map((s) => KURZ[s.t](s));
}
