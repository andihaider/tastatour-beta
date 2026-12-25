// Fortschritt – liegt nur auf diesem Gerät
const KEY = 'tastatour', OWN = 'tastatour-noten';
const fresh = () => ({
  v: 1, name: '', ready: false,
  settings: { input: 'touch', goal: 10, names: 'auto', unlock: false, strict: false, metronome: true, lag: 0.06, view: 'help', theme: 'salbei', band: 'auto', sound: 'fluegel', symbols: 'de', small: false },
  lessons: {}, songs: {}, notes: {}, etudes: {}, days: {}, badges: {},
  passed: 0, skills: {}, xp: 0, xpDays: {}, plan: null, own: [], goal: null, spots: [], quest: null, resume: {}, neu: null, gifts: {}, flame: null,
});
const plain = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
/** Gespeichertes übernehmen, aber nur Felder mit passender Form. Ein kaputtes Feld legt so nie die App lahm */
const merge = (raw) => {
  const f = fresh(), o = { ...f, ...(plain(raw) ? raw : {}) }, same = (a, b) => (Array.isArray(a) ? Array.isArray(b) : plain(a) ? plain(b) : typeof a === typeof b);
  for (const k in f) if (f[k] !== null ? !same(f[k], o[k]) : o[k] === undefined) o[k] = f[k];
  if (o.plan && !Array.isArray(o.plan.items)) o.plan = null; if (o.quest && !plain(o.quest)) o.quest = null; if (o.did && !plain(o.did.n)) delete o.did;
  o.settings = { ...f.settings }; for (const k in raw?.settings || {}) if (!(k in f.settings) || same(f.settings[k], raw.settings[k])) o.settings[k] = raw.settings[k];
  for (const k of ['lessons', 'songs', 'notes', 'skills']) for (const x in o[k]) if (!plain(o[k][x])) delete o[k][x];
  for (const k of ['days', 'xpDays']) for (const x in o[k]) if (!Number.isFinite(o[k][x])) delete o[k][x];
  return o;
};
let data;
try { data = merge(JSON.parse(localStorage.getItem(KEY)) || {}); } catch { data = fresh(); }
try { const o = JSON.parse(localStorage.getItem(OWN)); if (Array.isArray(o)) data.own = o; } catch { /* keine eigenen Noten */ }
let warned = false;

// Zweitkopie in einer eigenen Datenbank, falls der erste Speicher beschädigt, voll oder leer ist
const idb = !!globalThis.indexedDB, wait = (ms) => new Promise((r) => setTimeout(r, ms));
let dbp, copyT = 0, stale = false;
const db = () => (dbp ||= new Promise((ok, no) => { const r = indexedDB.open('tastatour-kopie', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
const tx = async (mode, f) => { const s = (await db()).transaction('s', mode).objectStore('s'), r = f(s); return new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
const copy = () => { clearTimeout(copyT); copyT = 0; return data.ready && !stale && idb ? tx('readwrite', (s) => s.put(JSON.stringify(data), 'stand')).catch(() => {}) : null; };
const later = () => { if (idb && !stale) copyT ||= setTimeout(copy, 4000); };
const fetchCopy = async (key, ms) => { try { const raw = JSON.parse(await Promise.race([tx('readonly', (s) => s.get(key)), wait(ms)])); return raw?.v === 1 && raw.ready ? raw : null; } catch { return null; } };
globalThis.document?.addEventListener('visibilitychange', () => document.hidden && copyT && copy());
// Ein anderes Fenster hat gespeichert oder gelöscht: Dieses hier schreibt ab jetzt nichts mehr
globalThis.addEventListener?.('storage', (e) => { if (e.key !== KEY && e.key !== null) return; stale = true; clearTimeout(copyT); copyT = 0; store.other?.(); });

const count = (d) => ({ name: typeof d.name === 'string' ? d.name : '', xp: +d.xp || 0, lessons: Object.keys(d.lessons || {}).length, day: Object.keys(d.days || {}).sort().at(-1) || '' });
const put = () => { localStorage.setItem(KEY, JSON.stringify({ ...data, own: undefined })); };
export const store = {
  get d() { return data; },
  get stale() { return stale; },
  testing: false, // im Einstufungstest zählt eine gezeigte Taste nicht als gekonnt
  full: null, // wird gerufen, wenn der Speicher voll ist
  other: null, // wird gerufen, wenn ein anderes Fenster übernommen hat
  /** Beim Start: die Zweitkopie nehmen, wenn sie neuer ist oder der erste Speicher leer */
  async rescue() { if (!idb) return data.ready; const c = await fetchCopy('stand', data.ready ? 600 : 1500); if (c && (!data.ready || (c.at || 0) > (data.at || 0))) { data = merge(c); try { put(); } catch { /* voll: weiter mit der Kopie */ } this.saveOwn(); } return data.ready; },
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
    const old = data; if (idb && old.ready) await Promise.race([tx('readwrite', (s) => s.put(JSON.stringify(old), 'vorher')), wait(1500)]).catch(() => {});
    data = merge(raw); data.ready = true; data.at = Date.now();
    try { put(); localStorage.setItem(OWN, JSON.stringify(data.own)); } catch { data = old; try { put(); localStorage.setItem(OWN, JSON.stringify(old.own)); } catch { /* war vorher schon voll */ } throw new Error('voll'); }
    await copy();
  },
  before: () => (idb ? fetchCopy('vorher', 800) : Promise.resolve(null)),
  async reset() { clearTimeout(copyT); copyT = 0; data = fresh(); data.at = Date.now(); this.saveOwn(); this.save(); clearTimeout(copyT); copyT = 0; if (idb) await tx('readwrite', (s) => s.clear()).catch(() => {}); },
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
  { id: 'speed', pic: 'bolt', title: 'Flinke Finger', text: 'Fünf-Finger-Lauf mit 100', test: (d) => (d.etudes['e-lauf'] || 0) >= 100 },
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
  { id: 'monat', pic: 'flame', title: 'Eiserner Wille', text: '30 Übetage in Serie', test: () => streak() >= 30 },
];
/** Neu verdiente Abzeichen */
export function newBadges() {
  const got = BADGES.filter((b) => !data.badges[b.id] && b.test(data));
  got.forEach((b) => (data.badges[b.id] = dayKey()));
  if (got.length) store.save();
  return got;
}
