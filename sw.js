// Offline-Betrieb: alles wird beim ersten Besuch gespeichert. Bei Änderungen VERSION erhöhen.
const VERSION = 'tastatour-37c8820e3a';
// Das Hörmodell für Aufnahmen ist groß. Es kommt erst, wenn es gebraucht wird (js/hoeren.js), und bleibt über Updates hinweg
const MODELL = 'modell-1';
const FILES = ['./', 'index.html', 'css/app.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  ...['main', 'frei', 'akkord', 'druck', 'zirkel', 'haltung', 'band', 'begleiten', 'duell', 'vier', 'handbild', 'film', 'leiter', 'texte', 'pedal', 'ui', 'fx', 'boss', 'comic', 'karte', 'welt', 'staendchen', 'tief', 'links', 'klang', 'gehoer', 'gehoernetz', 'story', 'extra', 'concert', 'original', 'store', 'theory', 'fingering', 'songs', 'songs2', 'songs3', 'songs4', 'songs5', 'songs6', 'songs7', 'songs8', 'course', 'course2', 'course3', 'course4', 'gen', 'quizgen', 'train', 'game', 'import', 'hoeren', 'ohr', 'transkun', 'takt', 'midi', 'arrange', 'parts', 'etappen', 'editor', 'blatt', 'teilen', 'bedarf', 'look', 'songs9', 'songs10', 'schleife', 'draw', 'keys', 'audio', 'input', 'pitch', 'play', 'steps'].map((n) => `js/${n}.js`)];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES.map((f) => new Request(`${f}?v=${VERSION}`, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => (k.startsWith('tastatour-') && k !== VERSION) || (k.startsWith('modell-') && k !== MODELL)).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (new URL(e.request.url).pathname.includes('/modell/')) return e.respondWith(caches.open(MODELL).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
  e.respondWith(caches.open(VERSION).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
