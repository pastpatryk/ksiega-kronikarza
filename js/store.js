// Zapis lokalny w IndexedDB. Stan i historia cofania w jednej transakcji.
let db;
const open = () => db ? Promise.resolve(db) : new Promise((ok, no) => {
  const r = indexedDB.open('ksiega-kronikarza', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('undo', { keyPath: 'key' }); };
  r.onsuccess = () => ok(db = r.result); r.onerror = () => no(r.error);
});
const run = async fn => {
  const d = await open();
  return new Promise((ok, no) => {
    const t = d.transaction(['kv', 'undo'], 'readwrite'); const out = fn(t.objectStore('kv'), t.objectStore('undo'));
    t.oncomplete = () => ok(out); t.onerror = t.onabort = () => no(t.error);
  });
};
export const save = (state, rec) => run((kv, un) => { kv.put(state, 'game'); if (rec) un.put(rec); });
export const undone = (state, key) => run((kv, un) => { kv.put(state, 'game'); un.delete(key); });
export const clear = () => run((kv, un) => { kv.delete('game'); un.clear(); });
export async function load() {
  const r = await run((kv, un) => ({ g: kv.get('game'), u: un.getAll() }));
  return { state: r.g.result || null, undo: r.u.result || [] };
}
