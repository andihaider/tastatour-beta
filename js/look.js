// Aussehen: Grün-Beige ist der Standard, drei rosa Fassungen färben die ganze App um.
// Im CSS steht jede Farbe als var(--hRRGGBB, Grundfarbe), auf Notenbildern läuft sie durch hue().
export const LOOKS = [
  { id: 'gruen', t: 'Grün', dots: ['#f3eee3', '#a9c9a4', '#1f3a2e'] },
  { id: 'rose', t: 'Rosé', ink: '#40262f', soft: '#75565f', paper: '#fffdfb', bg: '#f9efeb', line: '#ecd8d3', sun: '#efbccb', bow: '#c9577f', deep: '#59293c', cards: ['#d6c3e4', '#a287b8', '#c3d3ea', '#8099bd', '#f6cdb6', '#c99373'],
    main: [[.05, '#1c0e14'], [.11, '#2f1722'], [.17, '#59293c'], [.25, '#8c4160'], [.5, '#c77d97'], [.71, '#efbccb'], [.9, '#f9e0e6'], [1, '#fffafb']], base: [[.2, '#40262f'], [.6, '#c3a29f'], [.8, '#e6d0ca'], [.92, '#f9efeb'], [1, '#fffdfb']] },
  { id: 'kirsche', t: 'Kirschblüte', ink: '#44202f', soft: '#7d5464', paper: '#ffffff', bg: '#fff1f5', line: '#f6d5df', sun: '#ffbdd3', bow: '#e0457f', deep: '#7c2349', cards: ['#e3c8f2', '#b18bc9', '#ffd0bd', '#dd9478', '#c9dcf5', '#89a5cc'],
    main: [[.05, '#210c16'], [.11, '#3a1527'], [.17, '#7c2349'], [.25, '#c93a74'], [.5, '#ea7fa6'], [.71, '#ffbdd3'], [.9, '#ffe1ea'], [1, '#fffafc']], base: [[.2, '#44202f'], [.6, '#cfa3b1'], [.8, '#f0ccd7'], [.92, '#fff1f5'], [1, '#ffffff']] },
  { id: 'fliederrosa', t: 'Flieder', ink: '#35263f', soft: '#6b5877', paper: '#fffdff', bg: '#f6f0f8', line: '#e2d5e8', sun: '#f2bcd8', bow: '#a64b9a', deep: '#4a2c5c', cards: ['#cdbdec', '#9682c0', '#f7c7c7', '#c98c90', '#bcd8e6', '#7fa6b9'],
    main: [[.05, '#150d1b'], [.11, '#271733'], [.17, '#4a2c5c'], [.25, '#74477f'], [.5, '#b683b9'], [.71, '#f2bcd8'], [.9, '#f7deed'], [1, '#fffaff']], base: [[.2, '#35263f'], [.6, '#b3a0bd'], [.8, '#dccde3'], [.92, '#f6f0f8'], [1, '#fffdff']] },
];
LOOKS.slice(1).forEach((v) => (v.dots = [v.bg, v.sun, v.deep]));
/** Alle Farben, die im CSS als Variable stehen. test/look.test.mjs vergleicht die Liste */
export const HEX = '0c1510 13231b 16211b 1a3226 1f2b25 1f3a2e 1f4d70 234534 24352c 24603c 285f89 2b3a32 2e5240 2f6f9f 2f7d4f 3f7a5b 4f88b5 4f8c69 566457 5c9a68 5d958a 5e8c5a 5f8f68 5f8f6b 5fa873 678bad 6f9a72 7d5a12 86b8de 86c58e 8a9a83 8d968a 93c4ba 98a08f 9c4029 a3c0db a84f1e a9c9a4 ad5722 b7c9ba b98350 b9f0c4 c0561d c0b8a5 c3dcf0 c87b45 cbc1ad cde0c3 cfc4ad d29a3a d2ead1 d3c9b5 d6ccb8 d6ebd4 d9743a d9b46a d9e5cd dbd1be ddd3c0 e0d7c4 e0ebd6 e4dccb e4edd9 e7dfcd e8e0d0 ebbd94 ebe4d4 ec9f6e ece5d6 efbd9c f3eee3 f5dfd1 fae3d3 fffdf8'.split(' ');
// Für alle rosa Fassungen gleich: rechts Himbeere, links Lavendel, richtig bleibt grün, falsch bleibt rostrot
const HANDS = { '#ec9f6e': '#f58fae', '#efbd9c': '#f9bdce', '#c87b45': '#cf6488', '#ad5722': '#b23a66', '#a3481a': '#a3305b', '#a84f1e': '#a3305b', '#d9743a': '#dd5f88', '#f5dfd1': '#fbdfe7', '#fae3d3': '#fbe3ea', '#86b8de': '#b3a4ec', '#2f6f9f': '#5b4aa6', '#1f4d70': '#40327d', '#285f89': '#4d3d93', '#4f88b5': '#8472cb', '#c3dcf0': '#ddd6fa',
  '#86c58e': '#93d0b2', '#d2ead1': '#d6efe3', '#2f7d4f': '#2b7a58', '#86d39a': '#8fdcb8', '#b9f0c4': '#c4f2dc', '#5c9a68': '#5fa285', '#24603c': '#205f44', '#c0561d': '#c0561d', '#9c4029': '#9c4029' };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), hex = (a) => '#' + a.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('');
const hsl = (h) => { const [r, g, b] = rgb(h).map((x) => x / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; return [d ? 60 * (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) : 0, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
const ramp = (R, l) => { for (let i = 1; i < R.length; i++) if (l <= R[i][0]) { const [a, x] = R[i - 1], [b, y] = R[i], t = Math.max(0, (l - a) / (b - a)), q = rgb(y); return hex(rgb(x).map((z, j) => z + (q[j] - z) * t)); } return R.at(-1)[1]; };
/** Grundfarbe → Farbe in einer Fassung */
export function shift(v, h) {
  if (!v.main) return h; const own = { '#24352c': v.ink, '#566457': v.soft, '#fffdf8': v.paper, '#f3eee3': v.bg, '#ddd3c0': v.line, '#a9c9a4': v.sun, '#d29a3a': v.bow, '#d9b46a': v.sun, '#f3e3b8': v.sun, '#7d5a12': v.deep, '#93c4ba': v.cards[0], '#5d958a': v.cards[1], '#a3c0db': v.cards[2], '#678bad': v.cards[3], '#ebbd94': v.cards[4], '#b98350': v.cards[5] };
  if (own[h] || HANDS[h]) return own[h] || HANDS[h]; const [H, s, l] = hsl(h); return H >= 75 && H <= 175 ? ramp(v.main, l) : H > 30 && H < 75 && s < .45 ? ramp(v.base, l) : h;
}
let look = LOOKS[0], seen = new Map();
export const lookOf = (id) => LOOKS.find((x) => x.id === id) || LOOKS[0];
/** Farbe für Notenbilder in der gewählten Fassung */
export const hue = (h) => { if (!look.main) return h; let x = seen.get(h); if (!x) seen.set(h, (x = shift(look, h))); return x; };
/** Durchscheinender Streifen hinter der Note, die gerade dran ist */
export const veil = (a) => `rgba(${look.main ? rgb(look.sun).join() : '134,190,140'},${a})`;
/** Objekt mit Farben, die immer zur gewählten Fassung passen */
export const tint = (o) => Object.defineProperties({}, Object.fromEntries(Object.entries(o).map(([k, h]) => [k, { enumerable: true, get: () => hue(h) }])));
export function wear(id) {
  look = lookOf(id); seen = new Map(); const root = document.documentElement, s = root.style; for (const h of HEX) if (look.main) s.setProperty('--h' + h, hue('#' + h)); else s.removeProperty('--h' + h);
  if (look.main) { root.dataset.look = look.id; s.setProperty('--shade', rgb(look.deep).join(' ')); s.setProperty('--now', rgb(look.sun).join(' ')); s.setProperty('--bow', look.bow); } else { delete root.dataset.look; for (const k of ['--shade', '--now', '--bow']) s.removeProperty(k); }
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', look.main ? look.bg : '#f3eee3'); try { if (look.main) localStorage.setItem('tastatour-grund', look.bg); else localStorage.removeItem('tastatour-grund'); } catch { /* privates Fenster */ }
  return look;
}
