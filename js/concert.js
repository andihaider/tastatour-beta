// Mein Konzert: eigene Aufnahmen, nur auf diesem Gerät (IndexedDB)
import { store } from './store.js';
const mine = (t) => (t.who || 'a') === store.me;
const open = () => new Promise((ok, no) => { const r = indexedDB.open('tastatour-konzert', 1); r.onupgradeneeded = () => r.result.createObjectStore('takes', { keyPath: 'id', autoIncrement: true }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const run = async (mode, f) => { const db = await open(); try { return await new Promise((ok, no) => { const tx = db.transaction('takes', mode), q = f(tx.objectStore('takes')); tx.oncomplete = () => ok(q.result); tx.onerror = tx.onabort = () => no(tx.error); }); } finally { db.close(); } };
/** take: { song, title, day, blob } oder { …, notes: [[s, midi], …] } */
/** Der Klang liegt als Bytes in der Datenbank, nicht als Blob: Safari verliert Blobs sonst manchmal. Ältere Aufnahmen bleiben lesbar */
export const addTake = async ({ blob, ...take }) => { const klang = blob ? { data: await blob.arrayBuffer(), type: blob.type } : {}; return run('readwrite', (s) => s.add({ ...take, ...klang, who: store.me })); };
export const takes = () => run('readonly', (s) => s.getAll()).then((l) => l.filter(mine).map((t) => (t.data ? { ...t, blob: new Blob([t.data], { type: t.type }) } : t))).catch(() => []);
export const dropTakes = async () => { for (const t of await takes()) await dropTake(t.id).catch(() => {}); };
export const dropTake = (id) => run('readwrite', (s) => s.delete(id));
