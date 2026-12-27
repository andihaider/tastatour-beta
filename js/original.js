// Die Originalaufnahme zu einem eigenen Stück, samt gehörten Tönen und Takt. Bleibt nur auf diesem Gerät (IndexedDB), damit man Noten auch später noch vergleichen und verbessern kann
const open = () => new Promise((ok, no) => { const r = indexedDB.open('tastatour-original', 1); r.onupgradeneeded = () => r.result.createObjectStore('t', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error); });
const run = async (mode, f) => { const db = await open(); try { return await new Promise((ok, no) => { const tx = db.transaction('t', mode), q = f(tx.objectStore('t')); tx.oncomplete = () => ok(q.result); tx.onerror = tx.onabort = () => no(tx.error); }); } finally { db.close(); } };
/** take: { id, name, data, type, notes, p, other, bpm }. Der Klang liegt als Bytes, nicht als Datei: Safari verliert Dateien sonst manchmal. true: gespeichert */
export const keepTape = async (id, file, more) => { try { const data = await file.arrayBuffer(); await run('readwrite', (s) => s.put({ ...more, id, name: file.name, type: file.type, data })); return true; } catch { return false; } };
export const tape = (id) => run('readonly', (s) => s.get(id)).then((t) => t && { ...t, file: new File([t.data], t.name, { type: t.type }) }).catch(() => null);
// Frisch aufgenommen, aber noch nicht aufgeschrieben: bleibt liegen, bis die Noten übernommen sind oder jemand sie löscht. Je Spieler getrennt
const vor = (me) => `entwurf-${me}-`;
export const keepDraft = async (me, file) => { const id = vor(me) + Date.now(); return (await keepTape(id, file, {})) ? id : null; };
export const drafts = (me) => run('readonly', (s) => s.getAllKeys(IDBKeyRange.bound(vor(me), vor(me) + '\uffff'))).then((l) => l.reverse()).catch(() => []);
export const dropTape = (id) => run('readwrite', (s) => s.delete(id)).catch(() => {});
