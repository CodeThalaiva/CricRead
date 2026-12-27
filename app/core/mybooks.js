/* Uploaded books live here, in the reader's own browser (IndexedDB). The server forgets them within a day. */
import { mine } from "./state.js";
let db = null;                                           // one connection for the whole visit. A new one for every question was never closed
const open = () => (db ||= new Promise((yes, no) => { const r = indexedDB.open(mine("book-cricket"), 1); r.onupgradeneeded = () => r.result.createObjectStore("books", { keyPath: "id" }); r.onsuccess = () => { r.result.onclose = () => { db = null; }; yes(r.result); }; r.onerror = () => { db = null; no(r.error); }; }));
const run = async (mode, job) => { const db = await open(); return new Promise((yes, no) => { const r = job(db.transaction("books", mode).objectStore("books")); r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); }); };
export const close = () => { const old = db; db = null; old?.then(d => d.close(), () => {}); };      // before another reader's books are opened
export const put = book => run("readwrite", s => s.put(book));
export const get = id => run("readonly", s => s.get(id));
export const all = () => run("readonly", s => s.getAll()).catch(() => []);
export const remove = id => run("readwrite", s => s.delete(id));
