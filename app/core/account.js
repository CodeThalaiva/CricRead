/* Joins this browser to the reader's account. Reading never waits for it: the copy in the browser comes first, and this carries it over in the background.
   Screens use game.account: enter, leave, erase, newPassword, atRisk, guestHas, saved. Nobody else needs to know that there is a server. */
import { api } from "./api.js";
import * as mybooks from "./mybooks.js";
import { state, fresh, owner, mine, stored, base, setBase, put, become, drop, copyTo, onSave, still } from "./state.js";

const wait = ms => new Promise(r => setTimeout(r, ms)), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
let screen = { idle: () => true, changed() {}, left() {} };      // from main.js. idle: nobody is reading, so what is on screen may change. idle(true): they have just come back to this tab

/* ---------- two devices, one reader ---------- */
/* was: what both last agreed on. a: this device. b: the account. Whoever changed something wins. If both did, clash(a, b) decides */
const pick = (was, a, b, clash) => (same(a, b) || same(b, was) ? a : same(a, was) ? b : a === undefined ? b : b === undefined ? a : clash(a, b));
const each = (was = {}, a = {}, b = {}, clash = x => x) => Object.fromEntries([...new Set([...Object.keys(b), ...Object.keys(a)])].map(k => [k, pick(was[k], a[k], b[k], clash)]).filter(([, v]) => v !== undefined));
const over = inn => inn.done || inn.closed;
/* the innings that has gone further. One that has ended is already among the finished, so the new one wins */
const further = (a, b) => (a.id !== b.id && over(a) !== over(b) ? (over(a) ? b : a) : b.shots.length > a.shots.length ? b : a);
export function blend(was, a, b) {
  const gone = { ...a.gone, ...b.gone }, left = all => Object.fromEntries(Object.entries(all).filter(([k, v]) => !gone[k] && !gone[v.book]));      // a book taken off the shelf anywhere is off it everywhere
  const both = { ...each(was, a, b), gone, innings: left(each(was.innings, a.innings, b.innings, further)), cards: left(each(was.cards, a.cards, b.cards)), finished: left(each(was.finished, a.finished, b.finished)) };
  if (gone[both.current]) both.current = ""; return both;
}

/* ---------- saving ---------- */
let running = null, timer = 0, again = 0, books = false;      // books: one has just been added, so don't wait until nobody is reading
export const saved = () => { const now = stored(); return !now || same(now, base().data); };
const soon = ms => { clearTimeout(timer); timer = setTimeout(sync, ms); };

/* Sends what is new, and fetches what another device has saved. One at a time. True when both sides are the same. */
export function sync({ last = false, back = false } = {}) {
  if (running) return running.then(ok => (saved() ? ok : sync({ last, back })));      // what is on its way may have left before the newest page was read
  clearTimeout(timer); return (running = both(last, back).finally(() => { running = null; }));
}
async function both(last, back) { const ok = await talk(last, back); if (ok && !last && owner() && (books || screen.idle(back))) await shelf(owner()); return ok; }
export const shelve = () => { books = true; soon(300); };
async function talk(last, back) {
  const user = owner(); if (!user) return true;
  try {
    for (let tries = 0; tries < 4; tries++) {
      if (!last && screen.idle(back)) {                  // while they read we only send. The page under their eyes never changes
        const theirs = await api.load(), now = stored(), was = base(); if (owner() !== user) return false;
        if (theirs.data && theirs.version !== was.version) {
          if (!screen.idle(back)) return soon(1000), false;
          const both = now ? blend(was.data, now, theirs.data) : theirs.data;
          setBase({ version: theirs.version, data: theirs.data });
          if (!same(both, now)) { put(both); screen.changed(); }
        }
      }
      const now = stored(), was = base(); if (!now || same(now, was.data)) return true;
      try { const r = await api.store(was.version, now, last); if (owner() !== user) return false; setBase({ version: r.version, data: now }); }
      catch (e) { if (e.status !== 409 || !screen.idle(back)) throw e; }      // another device was first. Join the two, then send again
      if (saved()) return true;
    }
  } catch (e) { if (owner() === user && ![401, 413].includes(e.status)) { clearTimeout(again); again = setTimeout(sync, 30000); } }      // no internet, or a database that is asleep. Nothing is lost, it waits here
  return false;
}

/* The books they added. One that is still arriving waits until it is whole. state.gone says which ones they took off the shelf. */
const SHELF = "book-cricket", GUESSES = "book-cricket-guess";
async function shelf(user) {
  books = false; let came = false; const left = () => owner() !== user || !still(); if (left()) return;
  try {
    const { ids } = await api.myBooks(), here = await rows(mine(SHELF, user), "books"), gone = stored()?.gone || {}, there = new Set(ids);
    for (const b of here) {
      if (left()) return;
      if (gone[b.id]) await mybooks.remove(b.id);
      else if (!b.more && !there.has(b.id)) try { await api.keepBook(b); there.add(b.id); } catch (e) { if (e.status !== 413) throw e; }      // too big, or too many: it stays on this device, and logging out says so
    }
    for (const id of ids) {
      if (left()) return;
      if (gone[id]) { await api.dropBook(id); there.delete(id); }
      else if (!here.some(b => b.id === id)) { const book = await api.myBook(id); if (left()) return; await fill(mine(SHELF, user), "books", [book]); came = true; }
    }
    if (left()) return; if (!same([...there].sort(), [...(base().books || [])].sort())) setBase({ books: [...there] }); if (came) screen.changed(true);
  } catch (e) { if (owner() === user && e.status !== 401) { console.warn("The added books wait here for now.", e); clearTimeout(again); again = setTimeout(shelve, 30000); } }
  if (books) soon(300);                                  // another one was added meanwhile
}
/* the added books that only this device has */
const onlyHere = async () => { const there = base().books || []; return (await rows(mine(SHELF), "books").catch(() => [])).filter(b => !there.includes(b.id)); };
const myGuesses = () => rows(mine(GUESSES), "guesses").catch(() => []);

/* ---------- coming and going ---------- */
function change(user) { clearTimeout(timer); clearTimeout(again); mybooks.close(); become(user); api.user = user; screen.left(); }

/* When the game opens. It waits three seconds at the most, then the game starts with what this browser has. */
export async function start(more) {
  screen = more; api.user = owner(); let late = false;
  onSave(() => { if (owner()) soon(1200); });
  addEventListener("online", () => sync());
  document.addEventListener("visibilitychange", () => sync({ last: document.hidden, back: !document.hidden && saved() }));      // the laptop they left open catches up with the phone
  addEventListener("storage", e => { if (e.key === "book-cricket-who") location.reload(); });      // logged in or out in another tab
  const ask = async () => {
    const { username } = await api.me();
    if (username !== owner()) {
      if (late) return;
      if (owner() && saved()) {                          // the login ran out. What the account doesn't have yet waits in its drawer
        const left = await onlyHere(), guesses = await myGuesses(); mybooks.close();
        if (!left.length) await empty(mine(SHELF)); if (!guesses.length) await empty(mine(GUESSES)); drop(owner());
      }
      change(username);
    }
    await sync();
  };
  await Promise.race([ask().catch(() => { if (owner()) soon(30000); }), wait(3000)]); late = true;
}

/* what: "register", "login" or "recover". bring: what the guest played here moves into the account */
export async function enter(what, data, bring = false) {
  const r = await api.account(what, data);
  if (what === "register") await wipe(r.username);       // someone who deleted their account may have had this name
  if (what === "register" && bring) await move(r.username);
  const guest = what !== "register" && bring && stored();
  change(r.username); await Promise.race([sync(), wait(4000)]);
  if (guest) await join(r.username, guest);
  return r;
}
const DRAWERS = { [SHELF]: "books", [GUESSES]: "guesses" };      // the books they added, and their guesses for the next morning
async function move(user) {
  try {
    copyTo(user); mybooks.close();
    for (const [name, store] of Object.entries(DRAWERS)) await fill(mine(name, user), store, await rows(name, store));
    drop(null); for (const name of Object.keys(DRAWERS)) await empty(name);
  } catch (e) { console.warn("It couldn't all be moved. The guest still has it.", e); }
}
/* the same for an account that has things of its own: both are kept, and where they differ the account's settings win */
async function join(user, guest) {
  try {
    mybooks.close(); for (const [name, store] of Object.entries(DRAWERS)) await fill(mine(name, user), store, await rows(name, store));
    const both = blend(fresh(), stored() || fresh(), guest); put(both); if (!same(stored(), both)) throw new Error("This browser is full");
    drop(null); for (const name of Object.keys(DRAWERS)) await empty(name);
    await Promise.race([sync(), wait(4000)]);
  } catch (e) { console.warn("It couldn't all be moved. The guest still has it.", e); }
}
/* does the guest in this browser have anything worth keeping? */
export const guestHas = async () => Object.values(state.innings).some(i => i.shots.length) || Object.keys(state.finished).length > 0 || (await mybooks.all()).length > 0;

/* what logging out would lose: pages the account doesn't have yet, and what lives on this device only */
export async function atRisk() {
  await Promise.race([sync(), wait(5000)]);
  return { pages: !saved(), books: (await onlyHere()).length, guesses: (await myGuesses()).length };
}
/* logs out, and leaves nothing of this account in the browser */
export async function leave() {
  const user = owner(); await api.account("logout", {}); change(null); await wipe(user);
}
async function wipe(user) { drop(user); for (const name of Object.keys(DRAWERS)) await empty(mine(name, user)); }
/* a new password logs out every other device */
export const newPassword = data => api.account("password", data);
/* deletes the account for good: on the server first, then in this browser */
export async function erase(password) { const user = owner(); await api.account("delete", { password }); change(null); await wipe(user); }

/* ---------- IndexedDB, only what is needed above ---------- */
const open = (name, store) => new Promise((yes, no) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore(store, { keyPath: "id" }); r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });
async function use(name, store, mode, job) { const db = await open(name, store); try { return await new Promise((yes, no) => { const t = db.transaction(store, mode), r = job(t.objectStore(store)); t.oncomplete = () => yes(r?.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); } }
const rows = (name, store) => use(name, store, "readonly", s => s.getAll());
const fill = (name, store, all) => use(name, store, "readwrite", s => { all.forEach(x => s.put(x)); });
const empty = name => new Promise(done => { const r = indexedDB.deleteDatabase(name); r.onsuccess = r.onerror = r.onblocked = done; });
