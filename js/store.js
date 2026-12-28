// Fortschritt – liegt nur auf diesem Gerät
// Mehrere Spieler auf einem Gerät: Jeder hat seinen eigenen Stand. Der erste heißt „a“ und nutzt die alten Namen ohne Anhang
const LIST = 'tastatour-spieler', readList = () => { try { const o = JSON.parse(localStorage.getItem(LIST)); return o && Array.isArray(o.l) && o.l.length && o.l.every((x) => typeof x === 'string') ? { at: o.l.includes(o.at) ? o.at : o.l[0], l: o.l } : null; } catch { return null; } };
let list = readList() || { at: 'a', l: ['a'] };
const ME = list.at, end = (id) => (id === 'a' ? '' : '.' + id), KEY = 'tastatour' + end(ME), OWN = 'tastatour-noten' + end(ME);
const fresh = () => ({
  v: 1, name: '', ready: false,
  settings: { input: 'touch', einr: 0, einrTag: '', goal: 10, names: 'auto', unlock: false, strict: false, metronome: true, text: true, lag: 0.06, view: 'help', theme: 'salbei', look: 'gruen', held: '', band: 'auto', sound: 'fluegel', midisound: false, vorlesen: false, groove: false, frei: false, symbols: 'de', small: false, tune: 0, links: 0, rechts: 0 },
  hunt: {}, // Bestwerte der Notenjagd
  lessons: {}, songs: {}, notes: {}, etudes: {}, days: {}, badges: {},
  passed: 0, skills: {}, xp: 0, xpDays: {}, plan: null, own: [], goal: null, spots: [], quest: null, resume: {}, neu: null, gifts: {}, flame: null, parts: {}, redo: {}, wacht: null,
});
const picked = (id) => { try { if (id) sessionStorage.setItem('wer', id); else sessionStorage.removeItem('wer'); } catch { /* privates Fenster */ } }, DAY = /^\d{4}-\d\d-\d\d$/, ID = /^[\w:.+~-]{1,80}$/;
const plain = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
/** Gespeichertes übernehmen, aber nur Felder mit passender Form. Ein kaputtes Feld legt so nie die App lahm */
const merge = (raw) => {
  const f = fresh(), o = { ...f, ...(plain(raw) ? raw : {}) }, same = (a, b) => (Array.isArray(a) ? Array.isArray(b) : plain(a) ? plain(b) : typeof a === typeof b);
  for (const k in f) if (f[k] !== null ? !same(f[k], o[k]) : o[k] === undefined) o[k] = f[k];
  if (o.plan && !Array.isArray(o.plan.items)) o.plan = null; if (o.quest && !plain(o.quest)) o.quest = null; if (o.did && !plain(o.did.n)) delete o.did;
  o.settings = { ...f.settings }; for (const k in raw?.settings || {}) if (!(k in f.settings) || same(f.settings[k], raw.settings[k])) o.settings[k] = raw.settings[k];
  for (const k of ['lessons', 'songs', 'notes', 'skills']) for (const x in o[k]) if (!plain(o[k][x])) delete o[k][x];
  for (const x in o.parts) if (!plain(o.parts[x]) || !plain(o.parts[x].s) || !plain(o.parts[x].j)) delete o.parts[x]; else for (const y in o.parts[x].s) if (!Number.isFinite(o.parts[x].s[y]?.n)) delete o.parts[x].s[y];
  for (const k of ['days', 'xpDays', 'hunt']) for (const x in o[k]) if (!Number.isFinite(o[k][x]) || (k !== 'hunt' && !DAY.test(x))) delete o[k][x];
  if (o.wacht && !(plain(o.wacht) && plain(o.wacht.last) && Number.isInteger(o.wacht.si) && o.wacht.si >= 0 && Number.isFinite(o.wacht.n))) o.wacht = null;
  if (o.saved && !DAY.test(o.saved)) delete o.saved;
  // Eine Sicherung kann von irgendwoher kommen: Kennungen und Zahlen landen in der Seite, darum nur harmlose Formen annehmen
  o.own = o.own.filter((x) => plain(x) && ID.test(x.id) && ['bpm', 'key', 'level'].every((k) => x[k] === undefined || Number.isFinite(x[k])) && (x.meter === undefined || (Array.isArray(x.meter) && x.meter.every(Number.isFinite)))); for (const k of ['songs', 'lessons', 'skills', 'parts', 'etudes', 'resume', 'redo', 'gifts']) for (const x in o[k]) if (!ID.test(x)) delete o[k][x];
  for (const x in o.etudes) if (!Number.isFinite(o.etudes[x])) delete o.etudes[x];
  for (const x in o.resume) { const r = o.resume[x]; if (!plain(r) || !Number.isInteger(r.i) || r.i < 0 || !Array.isArray(r.scores) || !r.scores.every(Number.isFinite) || (r.parts !== undefined && !(Array.isArray(r.parts) && r.parts.every((p) => Array.isArray(p) && Number.isFinite(p[1]) && [p[0], p[2] ?? ''].every((t) => typeof t === 'string' && !/[<>&"]/.test(t)))))) delete o.resume[x]; }
  for (const k of ['songs', 'lessons', 'skills']) for (const x in o[k]) for (const y in o[k][x]) { const v = o[k][x][y]; if (typeof v === 'string' && /[<>"]/.test(v)) delete o[k][x][y]; }
  for (const k in o.settings) if (typeof o.settings[k] === 'string' && /[<>"]/.test(o.settings[k])) o.settings[k] = f.settings[k] ?? '';
  if (o.film) { if (!plain(o.film) || !plain(o.film.L)) delete o.film; else for (const x in o.film.L) if (!plain(o.film.L[x])) delete o.film.L[x]; else for (const y in o.film.L[x]) if (!Array.isArray(o.film.L[x][y]) || !o.film.L[x][y].every((n) => plain(n) && [n.s, n.d, n.m].every(Number.isFinite))) delete o.film.L[x][y]; }
  return o;
};
let data;
try { data = merge(JSON.parse(localStorage.getItem(KEY)) || {}); } catch { data = fresh(); }
try { const o = JSON.parse(localStorage.getItem(OWN)); if (Array.isArray(o)) data.own = o; } catch { /* keine eigenen Noten */ }
let warned = false;

// Zweitkopie in einer eigenen Datenbank, falls der erste Speicher beschädigt, voll oder leer ist
const idb = !!globalThis.indexedDB, wait = (ms) => new Promise((r) => setTimeout(r, ms));
let dbp, copyT = 0, stale = false;
const db = () => (dbp ||= new Promise((ok, no) => { const r = indexedDB.open('tastatour-kopie', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => { r.result.onclose = () => (dbp = null); ok(r.result); }; r.onerror = () => { dbp = null; no(r.error); }; }));
const tx = async (mode, f) => { let c = await db(); try { c.transaction('s'); } catch { dbp = null; c = await db(); } const s = c.transaction('s', mode).objectStore('s'), r = f(s); return new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
const copy = () => { clearTimeout(copyT); copyT = 0; return data.ready && !stale && idb ? tx('readwrite', (s) => s.put(JSON.stringify(data), 'stand' + end(ME))).catch(() => {}) : null; };
const later = () => { if (idb && !stale) copyT ||= setTimeout(copy, 4000); };
const fetchCopy = async (key, ms) => { try { const raw = JSON.parse(await Promise.race([tx('readonly', (s) => s.get(key)), wait(ms)])); return raw?.v === 1 && raw.ready ? raw : null; } catch { return null; } };
globalThis.document?.addEventListener('visibilitychange', () => document.hidden && copyT && copy());
// Ein anderes Fenster hat gespeichert oder gelöscht: Dieses hier schreibt ab jetzt nichts mehr
globalThis.addEventListener?.('storage', (e) => { if (e.key !== KEY && e.key !== OWN && e.key !== null) return; stale = true; clearTimeout(copyT); copyT = 0; store.other?.(); });

const count = (d) => ({ name: typeof d.name === 'string' ? d.name : '', xp: +d.xp || 0, lessons: Object.keys(d.lessons || {}).length, day: Object.keys(d.days || {}).filter((x) => DAY.test(x)).sort().at(-1) || '' });
const put = () => { localStorage.setItem(KEY, JSON.stringify({ ...data, own: undefined })); };
export const store = {
  get d() { return data; },
  get stale() { return stale; },
  testing: false, // im Einstufungstest zählt eine gezeigte Taste nicht als gekonnt
  full: null, // wird gerufen, wenn der Speicher voll ist
  other: null, // wird gerufen, wenn ein anderes Fenster übernommen hat
  /** Beim Start: die Zweitkopie nehmen, wenn sie neuer ist oder der erste Speicher leer */
  async rescue() {
    if (!idb) return data.ready;
    // Erster Speicher leer: Auch die Liste der Spieler steckt in der Zweitkopie
    if (!data.ready && !readList()) { try { const o = JSON.parse(await Promise.race([tx('readonly', (s) => s.get('spieler')), wait(1500)])); if (Array.isArray(o?.l) && o.l.length > 1) { localStorage.setItem(LIST, JSON.stringify(o)); if (readList()) { location.reload(); return new Promise(() => {}); } } } catch { /* keine Liste */ } }
    const c = await fetchCopy('stand' + end(ME), data.ready ? 600 : 1500); if (c && (!data.ready || (c.at || 0) > (data.at || 0))) { data = merge(c); try { put(); } catch { /* voll: weiter mit der Kopie */ } this.saveOwn(); } return data.ready; },
  save() { if (stale) return false; data.at = Date.now(); later(); try { put(); return true; } catch { if (!warned) { warned = true; this.full?.(); } return false; } },
  saveOwn() { if (stale) return false; later(); try { localStorage.setItem(OWN, JSON.stringify(data.own)); return true; } catch { return false; } },
  export: () => JSON.stringify(data),
  /** Sicherung nur ansehen: { neu, alt, raw } mit Name, Punkten, Lektionen und letztem Übetag */
  peek(text) {
    const raw = JSON.parse(text);
    if (!plain(raw) || raw.v !== 1 || !plain(raw.lessons) || !plain(raw.days)) throw new Error('Keine Tastatour-Sicherung');
    return { raw, neu: count(raw), alt: data.ready ? count(data) : null };
  },
  /** Sicherung übernehmen. Der bisherige Stand bleibt als „vorher“ liegen. Bei vollem Speicher ändert sich nichts */
  async import(raw) {
    const old = data; if (idb && old.ready) await Promise.race([tx('readwrite', (s) => s.put(JSON.stringify(old), 'vorher' + end(ME))), wait(1500)]).catch(() => {});
    data = merge(raw); data.ready = true; data.at = Date.now();
    try { put(); localStorage.setItem(OWN, JSON.stringify(data.own)); } catch { data = old; try { put(); localStorage.setItem(OWN, JSON.stringify(old.own)); } catch { /* war vorher schon voll */ } throw new Error('voll'); }
    await copy();
  },
  before: () => (idb ? fetchCopy('vorher' + end(ME), 800) : Promise.resolve(null)),
  async reset() { clearTimeout(copyT); copyT = 0; data = fresh(); data.at = Date.now(); this.saveOwn(); this.save(); clearTimeout(copyT); copyT = 0; if (idb) for (const k of ['stand', 'vorher']) await tx('readwrite', (s) => s.delete(k + end(ME))).catch(() => {}); },
  // ——— Spieler
  me: ME,
  /** Alle Spieler auf diesem Gerät: [{ id, name, xp, lessons, theme, me }] */
  async players() {
    const out = [];
    for (const id of list.l) { let d = id === ME ? data : null; if (!d) { try { d = JSON.parse(localStorage.getItem('tastatour' + end(id))); } catch { /* beschädigt */ } if (!plain(d) || !d.ready) d = idb ? await fetchCopy('stand' + end(id), 600) : null; } if (d?.ready) out.push({ id, ...count(d), theme: d.settings?.theme, look: d.settings?.look, held: d.settings?.held, me: id === ME }); }
    return out;
  },
  get many() { return list.l.length > 1; },
  /** Liste ändern. Immer vom gespeicherten Stand aus: Ein anderes Fenster kann inzwischen jemanden angelegt haben */
  async _list(f, at) { const x = f((readList() || list).l), l = { at: at ?? x[0], l: x }; localStorage.setItem(LIST, JSON.stringify(l)); list = l; if (idb) await tx('readwrite', (s) => s.put(JSON.stringify(l), 'spieler')).catch(() => {}); },
  /** Zu einem anderen Spieler wechseln, ohne id: neuen anlegen. Lädt die App neu */
  async play(id) {
    if (id === ME) return; await copy(); let made = null;
    if (!id) {
      id = Date.now().toString(36); const n = fresh(), s = data.settings; n.settings.input = s.input; n.settings.lag = s.lag; n.settings.tune = s.tune; // gleiches Gerät, gleiches Klavier
      made = 'tastatour' + end(id); localStorage.setItem(made, JSON.stringify(n));
    }
    try { await this._list((l) => [...new Set([...l.filter((x) => x !== ME || data.ready), id])], id); } catch (e) { if (made) localStorage.removeItem(made); throw e; }
    stale = true; picked(id); location.reload();
  },
  /** Diesen Spieler ganz entfernen. Nur, wenn es noch andere gibt */
  async leave() { const rest = (l) => l.filter((x) => x !== ME); if (!rest((readList() || list).l).length) return; await this.reset(); stale = true; clearTimeout(copyT); copyT = 0; localStorage.removeItem(KEY); localStorage.removeItem(OWN); await this._list(rest); picked(null); location.reload(); },
  /** Wurde in diesem Fenster schon gewählt, wer spielt? */
  get chosen() { try { return sessionStorage.getItem('wer') === ME; } catch { return false; } },
  choose() { picked(ME); },

};

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const daysAgo = (n) => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() - n); return d; };
export function addSeconds(s) {
  const k = dayKey(); data.days[k] = (data.days[k] || 0) + s; store.save();
}
export const minutesOn = (d) => Math.floor((data.days[dayKey(d)] || 0) / 60);

/** Tage in Folge. Ein einzelner Pausentag bricht die Serie nicht. */
export function streak() {
  let n = 0, gap = 0;
  for (let i = 0; i < 3650; i++) {
    if ((data.days[dayKey(daysAgo(i))] || 0) >= 60) { n++; gap = 0; }
    else if (i > 0 && ++gap > 1) break;
  }
  return n;
}
export function rateNote(key, ok, ms) {
  const n = (data.notes[key] ||= { s: 0.3, n: 0 });
  // Stärke 0–1: richtig und zügig hebt, falsch senkt
  const goal = ok ? (ms < 2000 ? 1 : ms < 4500 ? 0.75 : 0.5) : 0;
  n.s += (goal - n.s) * 0.3; n.n++; if (ok) bump('read');
  store.save();
}
/** Zähler für die Tagesaufgaben */
export function bump(what, by = 1) { const k = dayKey(); if (data.quest?.day !== k) data.quest = { day: k, n: {}, done: [] }; data.quest.n[what] = (data.quest.n[what] || 0) + by; }
export const strength = (key) => (data.notes[key] ? data.notes[key].s : 0);

export const BADGES = [
  { id: 'first', pic: 'note', title: 'Erster Ton', text: 'Erste Lektion geschafft', test: (d) => Object.keys(d.lessons).length >= 1 },
  { id: 'stage1', pic: 'path', title: 'Angekommen', text: 'Stufe 1 abgeschlossen', test: (d) => !!d.lessons.lied1 },
  { id: 'reader', pic: 'eye', title: 'Notenleser', text: '10 Noten sicher lesen', test: (d) => Object.values(d.notes).filter((n) => n.s >= 0.75).length >= 10 },
  { id: 'week', pic: 'flame', title: 'Dranbleiber', text: '7 Übetage in Serie', test: () => streak() >= 7 },
  { id: 'hour', pic: 'clock', title: 'Erste Stunde', text: '60 Minuten geübt', test: (d) => Object.values(d.days).reduce((a, b) => a + b, 0) >= 3600 },
  { id: 'ten', pic: 'clock', title: 'Zehn Stunden', text: '600 Minuten geübt', test: (d) => Object.values(d.days).reduce((a, b) => a + b, 0) >= 36000 },
  { id: 'star3', pic: 'gem', title: 'Glanzstück', text: 'Ein Lied mit drei Sternen', test: (d) => Object.values(d.songs).some((s) => s.stars >= 3) },
  { id: 'rep5', pic: 'note', title: 'Repertoire', text: '5 Lieder mit zwei Sternen', test: (d) => Object.values(d.songs).filter((s) => s.stars >= 2).length >= 5 },
  { id: 'both', pic: 'hands', title: 'Zwei Hände', text: 'Ode mit Bass gemeistert', test: (d) => !!d.lessons.ode },
  { id: 'speed', pic: 'bolt', title: 'Flinke Finger', text: 'Fünf-Finger-Lauf mit 100 Schlägen pro Minute', test: (d) => (d.etudes['e-lauf'] || 0) >= 100 },
  { id: 'elise', pic: 'rose', title: 'Für Elise', text: 'Das Thema mit beiden Händen', test: (d) => !!d.lessons.elise },
  { id: 'grund', pic: 'crown', title: 'Grundkurs', text: 'Prüfung Stufe 8 bestanden', test: (d) => d.passed >= 8 },
  { id: 'zirkel', pic: 'globe', title: 'Weltreise', text: 'Prüfung Stufe 9: alle Tonarten', test: (d) => d.passed >= 9 },
  { id: 'jazz', pic: 'moon', title: 'Blaue Stunde', text: 'Prüfung Stufe 15 bestanden', test: (d) => d.passed >= 15 },
  { id: 'all', pic: 'crown', title: 'Meisterklasse', text: 'Alle 16 Prüfungen bestanden', test: (d) => d.passed >= 16 },
  { id: 'blatt5', pic: 'eye', title: 'Vom Blatt', text: 'Blattspiel Stufe 5 erreicht', test: (d) => (d.skills.blatt?.best || 0) >= 5 },
  { id: 'blatt10', pic: 'eye', title: 'Adlerauge', text: 'Blattspiel Stufe 10 erreicht', test: (d) => (d.skills.blatt?.best || 0) >= 10 },
  { id: 'ohr8', pic: 'ear', title: 'Goldohr', text: 'Gehör Stufe 8 erreicht', test: (d) => (d.skills.gehoer?.best || 0) >= 8 },
  { id: 'rund', pic: 'target', title: 'Rundum', text: 'Alle Fähigkeiten auf Stufe 4', test: (d) => ['blatt', 'technik', 'harmonie', 'gehoer', 'rhythmus', 'frei'].every((k) => (d.skills[k]?.best || 0) >= 4) },
  { id: 'repair', pic: 'wrench', title: 'Werkstatt', text: '10 schwere Stellen repariert', test: (d) => (d.repaired || 0) >= 10 },
  { id: 'takes', pic: 'mic', title: 'Bühnenreif', text: 'Drei Aufnahmen im Konzert', test: (d) => (d.takes || 0) >= 3 },
  { id: 'gig', pic: 'star', title: 'Vorhang auf', text: 'Ein Konzert mit drei Stücken', test: (d) => (d.gigs || 0) >= 1 },
  { id: 'jagd', pic: 'eye', title: 'Notenfänger', text: '30 Noten in einer Notenjagd', test: (d) => Object.values(d.hunt).some((n) => n >= 30) },
  { id: 'wache', pic: 'map', title: 'Hausmusik', text: '5 Ständchen gespielt', test: (d) => (d.wacht?.n || 0) >= 5 },
  { id: 'wache25', pic: 'map', title: 'Ehrenplatz', text: '25 Ständchen gespielt', test: (d) => (d.wacht?.n || 0) >= 25 },
  { id: 'monat', pic: 'flame', title: 'Eiserner Wille', text: '30 Übetage in Serie', test: () => streak() >= 30 },
];
/** Neu verdiente Abzeichen */
export function newBadges() {
  const got = BADGES.filter((b) => !data.badges[b.id] && b.test(data));
  got.forEach((b) => (data.badges[b.id] = dayKey()));
  if (got.length) store.save();
  return got;
}
