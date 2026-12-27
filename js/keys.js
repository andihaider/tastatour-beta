// Klaviatur als HTML-Element, mehrere Finger gleichzeitig möglich
import { isBlack, nameOf } from './theory.js';
import { input } from './input.js';

export class Keys {
  /** grow: Auf breiten Bildschirmen (Querformat, iPad) kommen links und rechts Tasten dazu */
  constructor(el, lo, hi, { play = true, names = true, grow = false } = {}) {
    while (isBlack(lo)) lo--; while (isBlack(hi)) hi++;
    this.el = el; this.map = new Map(); this.names = names; this.need = [lo, hi]; this.grow = grow;
    el.classList.add('keys'); this.build(...this.span());
    if (play) this.bind();
    if (grow) { let t; const turn = () => { if (!el.isConnected) return removeEventListener('resize', turn); clearTimeout(t); t = setTimeout(() => { const [a, b] = this.span(); if (a !== this.lo || b !== this.hi) this.build(a, b); }, 80); }; addEventListener('resize', turn); }
  }
  /** Tastenumfang für die aktuelle Breite: mindestens so breit wie ein Finger, höchstens 88 Tasten */
  span() {
    let [lo, hi] = this.need; const w = this.el.clientWidth || innerWidth; if (!this.grow || w < 600) return [lo, hi];
    let n = 0; for (let m = lo; m <= hi; m++) n += !isBlack(m);
    for (let up = true, max = Math.floor(w / 46); n < max && (lo > 21 || hi < 108); up = !up) { if (up && hi < 108) { hi += isBlack(hi + 1) ? 2 : 1; n++; } else if (!up && lo > 21) { lo -= isBlack(lo - 1) ? 2 : 1; n++; } }
    return [lo, hi];
  }
  build(lo, hi) {
    const el = this.el, old = new Map([...this.map].map(([m, k]) => [m, [k.className, k.firstChild.textContent]])), focus = el.contains(document.activeElement) ? document.activeElement.dataset.m : null;
    this.lo = lo; this.hi = hi; this.map.clear(); el.innerHTML = '';
    const whites = []; for (let m = lo; m <= hi; m++) if (!isBlack(m)) whites.push(m);
    this.n = whites.length;
    whites.forEach((m, i) => this.add(m, 'w', (i / this.n) * 100, 100 / this.n));
    for (let m = lo; m <= hi; m++) if (isBlack(m)) {
      const i = whites.indexOf(m - 1), shift = { 1: -.08, 3: .08, 6: -.1, 8: 0, 10: .1 }[m % 12];
      this.add(m, 'b', ((i + 1 - .3 + shift) / this.n) * 100, 60 / this.n);
    }
    if (this.names) for (const m of whites) this.map.get(m).lastChild.textContent = nameOf(m);
    el.classList.toggle('dense', this.n > 15 && (el.clientWidth || innerWidth) / this.n < 36);
    // Beim Drehen bleiben Markierungen stehen
    for (const [m, [c, text]] of old) { const k = this.map.get(m); if (k) { k.className = c.replace(' down', ''); k.firstChild.textContent = text; } }
    if (focus) this.map.get(+focus)?.focus();
  }
  add(m, cls, x, w) {
    const k = document.createElement('div');
    k.className = 'k ' + cls; k.style.left = x + '%'; k.style.width = w + '%'; k.dataset.m = m;
    k.setAttribute('role', 'button'); k.setAttribute('aria-label', nameOf(m)); k.tabIndex = this.map.size ? -1 : 0;
    k.append(Object.assign(document.createElement('i')), Object.assign(document.createElement('span')));
    this.el.append(k); this.map.set(m, k); k.geo = { x: x / 100, w: w / 100, black: cls === 'b' };
  }
  geo(m) { return this.map.get(m)?.geo; }
  bind() {
    const live = new Map();
    const at = (e) => { const k = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.k'); if (!k || !this.el.contains(k)) return null;
      // Sehr schmale Tasten auf kleinen Handys: Wer knapp neben die gesuchte Taste tippt, hat sie getroffen
      const m = +k.dataset.m, r = k.getBoundingClientRect(); if (r.width < 27) { const near = input.expecting().find((x) => { const q = this.map.get(x)?.getBoundingClientRect(); return x !== m && q && e.clientX > q.left - 9 && e.clientX < q.right + 9; }); if (near && !input.expecting().includes(m)) return near; }
      return m; };
    const down = (e) => { const m = at(e); if (m == null) return; const h = input.touch(m); this.map.get(m).classList.add('down'); live.set(e.pointerId, { m, h }); };
    const up = (e) => { const l = live.get(e.pointerId); if (!l) return; l.h.stop(); input.lift(l.m); this.map.get(l.m)?.classList.remove('down'); live.delete(e.pointerId); };
    this.el.addEventListener('pointerdown', (e) => { e.preventDefault(); this.el.setPointerCapture?.(e.pointerId); down(e); });
    this.el.addEventListener('pointermove', (e) => { const l = live.get(e.pointerId); if (l && at(e) !== l.m) { up(e); down(e); } });
    for (const t of ['pointerup', 'pointercancel']) this.el.addEventListener(t, up);
    // Tastatur und Bildschirmvorleser: Pfeile wandern, Leertaste oder Enter spielt
    const tap = (m) => { const h = input.touch(m), k = this.map.get(m); k.classList.add('down'); setTimeout(() => { h.stop(); input.lift(m); k.classList.remove('down'); }, 350); };
    this.el.addEventListener('click', (e) => { const k = e.target.closest?.('.k'); if (k && e.detail === 0) tap(+k.dataset.m); });
    this.el.addEventListener('keydown', (e) => { const k = e.target.closest?.('.k'); if (!k) return; const m = +k.dataset.m, d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { const n = this.map.get(m + d); if (n) { k.tabIndex = -1; n.tabIndex = 0; n.focus(); } e.preventDefault(); } else if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); tap(m); } });
    this.el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  /** cls: r, l, ok, bad, mark, mark2, soft */
  mark(m, cls, label = '') { const k = this.map.get(m); if (!k) return; k.classList.add('on', cls); k.firstChild.textContent = label; }
  clear(...cls) { for (const k of this.map.values()) { if (!cls.length) { k.classList.remove('on', 'r', 'l', 'ok', 'bad', 'mark', 'mark2', 'soft', 'seek'); k.firstChild.textContent = ''; } else k.classList.remove(...cls); } }
  /** Markierungen weg, Rückmeldungen (ok, bad) bleiben bis zum Ende stehen */
  unmark() { for (const k of this.map.values()) { k.classList.remove('on', 'r', 'l', 'mark', 'mark2', 'soft', 'seek'); k.firstChild.textContent = ''; } }
  flash(m, cls, ms = 350) { const k = this.map.get(m); if (!k) return; k.classList.add(cls); setTimeout(() => k.classList.remove(cls), ms); }
}
