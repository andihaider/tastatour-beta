// Kleine Helfer für die Oberfläche
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const P = {
  close: '<path d="M6 6l12 12M18 6L6 18"/>', pause: '<path d="M9 6v12M15 6v12"/>', play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', lock: '<rect x="6" y="11" width="12" height="9" rx="2.5"/><path d="M8.5 11V8a3.5 3.5 0 017 0v3"/>',
  heart: '<path d="M12 20S4 15 4 9.300A4.300 4.300 0 0112 7a4.300 4.300 0 018 2.300C20 15 12 20 12 20z" fill="currentColor"/>',
  star: '<path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z" fill="currentColor" stroke-linejoin="round"/>',
  ear: '<path d="M7 10a5 5 0 0110 0c0 4-3.5 4.2-3.8 7a2.7 2.7 0 01-5 1.2M10 10.5a2 2 0 014 0"/>', speak: '<path d="M5 10v4h3l4 3.5v-11L8 10zM15.5 9.5a4 4 0 010 5M18 7a7.5 7.5 0 010 10"/>',
  mic: '<rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v3"/>', path: '<path d="M4 5h16v14H4zM9.3 5v14M14.7 5v14M9.3 5v7M14.7 5v7" /><path d="M8 5h2.6v7.5H8zM13.4 5H16v7.5h-2.6z" fill="currentColor" stroke="none"/>',
  note: '<ellipse cx="8" cy="17.5" rx="3.2" ry="2.6" fill="currentColor"/><path d="M11 17.5V5l7-1.5v11"/><ellipse cx="15.2" cy="15" rx="2.9" ry="2.4" fill="currentColor"/>',
  target: '<circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="3.4" fill="currentColor"/>', me: '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20a7.5 7.5 0 0115 0"/>',
  eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800" fill="currentColor"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>', gem: '<path d="M7 4h10l4 5.500L12 20 3 9.500zM3 9.500h18M9 9.500L12 20l3-10.500"/>', bolt: '<path d="M13 2.500L5 13.500h6l-1 8 8-11h-6z" fill="currentColor"/>', hands: '<path d="M7 19v-8M4 13V9M10 13V6M14 13V6M17 19v-8M20 13V9M4 13c0 4 6 4 6 0M14 13c0 4 6 4 6 0"/>',
  rose: '<circle cx="12" cy="8" r="4.500"/><path d="M12 5.500c2 0 2.500 2.500.5 3M12 12.500V21M12 18c-3 0-4.500-1.500-5-4 3 0 5 1.500 5 4zM12 16c2.500 0 4-1.200 4.500-3.500"/>', crown: '<path d="M4 18h16l1-10-5 4-4-7-4 7-5-4z" fill="currentColor"/>', globe: '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c5 5 5 12 0 17M12 3.500c-5 5-5 12 0 17"/>', moon: '<path d="M19 14.500A8 8 0 019.500 5a8 8 0 109.500 9.500z" fill="currentColor"/>', wrench: '<path d="M14.500 6.500a4 4 0 015-1l-2.700 2.700 1 2 2.200.300 1-2.500a4 4 0 01-5.500 4.500L8 20a2.100 2.100 0 01-3-3l7.500-7.500a4 4 0 012-3z"/>', trash: '<path d="M5 7h14M9.500 7V4.500h5V7M7 7l1 12.500h8L17 7"/>',
  key: '<path d="M4 4h16v16H4zM9.500 4v9M14.500 4v9M12 13v7"/>', gift: '<rect x="4" y="10" width="16" height="10" rx="2"/><path d="M3 7h18v3.500H3zM12 7v13M12 7c-5 0-6-4-3.500-4.500C11 2 12 7 12 7zm0 0c5 0 6-4 3.500-4.500C13 2 12 7 12 7z"/>', wave: '<path d="M3 12h2M7.500 7v10M12 4v16M16.500 8v8M21 12h-1.500"/>', drum: '<ellipse cx="12" cy="9" rx="8" ry="3.500"/><path d="M4 9v7c0 2 3.600 3.500 8 3.500s8-1.500 8-3.500V9M5 3l5 5M19 3l-5 5"/>', chord: '<ellipse cx="9" cy="7" rx="3.400" ry="2.500" fill="currentColor"/><ellipse cx="9" cy="12.500" rx="3.400" ry="2.500" fill="currentColor"/><ellipse cx="9" cy="18" rx="3.400" ry="2.500" fill="currentColor"/><path d="M12.400 18V3"/>',
  metro: '<path d="M8.500 4h7l3.500 16H5zM7 14.500h10M12 14.500L17.500 5"/>', ring: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3.500"/><path d="M12 3.500v5M12 15.500v5M3.500 12h5M15.500 12h5"/>', book: '<path d="M12 6.500C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500v13"/>', paper: '<path d="M6 3.500h8.500L19 8v12.500H6zM14 3.500V8.500h5M9 12.500h7M9 16.500h7"/>', foot: '<path d="M4 19h16M6 19c-1.500-6 0-12 3.500-12 2.500 0 3 3 2.500 6l6 2.500c1.500.8 2 2 1.500 3.500"/>',
  map: '<path d="M3.500 6.500l5.500-2.500 6 2.500 5.500-2.500v13.500l-5.500 2.500-6-2.500-5.500 2.500zM9 4v13.500M15 6.500V20"/>',
  swap: '<path d="M4 8.500h15M15 4.500l4 4-4 4M20 15.500H5M9 11.500l-4 4 4 4"/>',
  share: '<path d="M12 15V4M8 7.500l4-4 4 4M7 11H5v9h14v-9h-2"/>',
  gear: '<path d="M5 8h9M18 8h1M5 16h1M10 16h9"/><circle cx="16" cy="8" r="2"/><circle cx="8" cy="16" r="2"/>', flame: '<path d="M12 3c.5 3.5 5.5 5.4 5.5 10.500a5.500 5.500 0 01-11 0c0-2.200 1.200-3.600 2.300-4.700.4 1.400 1 2 1.700 2.200C10.300 8 10.800 5 12 3z" fill="currentColor"/>', next: '<path d="M9 5l7 7-7 7"/>', team: '<circle cx="9" cy="9" r="3.4"/><path d="M2.8 19.500a6.200 6.200 0 0112.400 0M15.500 5.900a3.400 3.400 0 010 6.200M17.500 14.300a6.200 6.200 0 013.700 5.200"/>', plus: '<path d="M12 5v14M5 12h14"/>', find: '<circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l5 5"/>', tree: '<path d="M12 3l5 6h-2.500l4 5H15l3 4H6l3-4H5.500l4-5H7zM12 18v3"/>',
};
export const icon = (n) => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
export const stars = (n, fresh = 0, of = 3) => `<span class="stars" role="img" aria-label="${n} von ${of} Sternen">${Array.from({ length: of }, (_, i) => `<b class="${i < n ? 'on' : ''}${i < n && i >= n - fresh ? ' new' : ''}" style="--i:${i}">${icon('star')}</b>`).join('')}</span>`;

let lock = null, want = false, turn = Promise.resolve();
/** Bildschirm anlassen. Aufrufe laufen nacheinander, damit nie zwei Sperren übrig bleiben */
export function wake(on) {
  want = on;
  return (turn = turn.then(async () => { try { if (lock?.released) lock = null; if (want && !lock) lock = (await navigator.wakeLock?.request('screen')) || null; else if (!want && lock) { const l = lock; lock = null; await l.release(); } } catch { lock = null; } }));
}
/** Text vorlesen, für alle, die noch nicht so gern lesen */
export function speak(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  text = String(text).replace(/<[^>]+>/g, ' ').replace(/♯/g, ' Kreuz').replace(/♭/g, ' B').replace(/\s+/g, ' ');
  const u = new SpeechSynthesisUtterance(text); u.lang = 'de-DE'; u.rate = .95;
  speechSynthesis.speak(u);
}
const leaving = new Set();
/** Aufräumen, sobald die Ansicht verlassen wird */
export const onLeave = (f) => leaving.add(f);
export const leave = () => { leaving.forEach((f) => f()); leaving.clear(); };
export const hush = () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); };
export function toast(text) {
  document.querySelector('.toast')?.remove();
  const t = Object.assign(document.createElement('div'), { className: 'toast', textContent: text }); t.setAttribute('role', 'status');
  ([...document.querySelectorAll('dialog[open]')].pop() || document.body).append(t); setTimeout(() => t.remove(), Math.max(2400, 1500 + text.length * 60));
}
export function sheet(html, bind) {
  const d = document.createElement('dialog'); d.className = 'sheet'; d.innerHTML = `<button class="ic close" aria-label="Schließen">${icon('close')}</button>${html}`;
  document.body.append(d);
  const close = () => d.close(); d.onclose = () => d.remove();
  d.querySelector('.close').onclick = close; d.onclick = (e) => { if (e.target === d) close(); };
  bind?.(d, close); const h = d.querySelector('h2'); if (h) d.setAttribute('aria-label', h.textContent); d.showModal(); return close;
}
