// Mein Konzert: eigene Aufnahmen, nur auf diesem Gerät (IndexedDB)
const open = () => new Promise((ok, no) => { const r = indexedDB.open('tastatour-konzert', 1); r.onupgradeneeded = () => r.result.createObjectStore('takes', { keyPath: 'id', autoIncrement: true }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const run = async (mode, f) => { const db = await open(); try { return await new Promise((ok, no) => { const tx = db.transaction('takes', mode), q = f(tx.objectStore('takes')); tx.oncomplete = () => ok(q.result); tx.onerror = tx.onabort = () => no(tx.error); }); } finally { db.close(); } };
/** take: { song, title, day, blob } oder { …, notes: [[s, midi], …] } */
export const addTake = (take) => run('readwrite', (s) => s.add(take));
export const takes = () => run('readonly', (s) => s.getAll()).catch(() => []);
export const dropTakes = () => run('readwrite', (s) => s.clear()).catch(() => {});
export const dropTake = (id) => run('readwrite', (s) => s.delete(id));
