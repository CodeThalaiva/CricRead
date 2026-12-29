/* Everything we remember about the reader. The working copy is always in this browser (localStorage), so reading never waits for anything.
   A guest's stays here. For someone who is logged in, core/account.js copies it to their account and back. */
const KEY = "book-cricket", WHO = KEY + "-who";
export const today = () => new Date().toLocaleDateString("en-CA");      // "2026-12-26", in the reader's own time zone
export const fresh = () => ({
  name: "",                        // what the commentator calls them
  speak: null,                     // what they picked on the umpire's page: { pick: "hinglish", "book" or a code, lang: the code it gave }. core/words.js
  lang: "hi-IN",                   // language of the commentary. The umpire answers in whatever language they speak.
  talks: "",                       // the language in which they last talked with the Book Specialist and the books
  box: "sports",                   // the commentator: "sports" or "shayari"
  paper: "day", size: 21,          // "day", "evening" or "night", and the text size in pixels
  sized: false,                    // true once they have chosen a size. Until then the text is as big as the book allows
  face: "book", air: "normal",     // the letters: "book", "plain" or "clear". The space between lines: "snug", "normal" or "airy"
  guide: false,                    // a soft band behind the line they are reading
  mute: false,
  current: "",                     // the book being read
  innings: {},                     // one for each book. rules.js explains what is inside.
  cards: {},                       // title, author, cover and overs of every book opened, so the home page can show them
  finished: {},                    // every innings that has ended, by its own id: the innings, with its book, title, author, leaves and when (at)
  gone: {},                        // the books of their own that they took off the shelf, and when, so that no other device brings one back
});
const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const write = (key, what) => { try { if (still()) localStorage.setItem(key, JSON.stringify(what)); } catch {} };

/* Whose things these are. Each account has its own drawer in this browser, and the guest has another, so they never mix. */
let who = null; try { who = localStorage.getItem(WHO); } catch {}
export const still = () => { try { return localStorage.getItem(WHO) === who; } catch { return true; } };      // false for a moment after another tab has logged in or out. This tab must not write then, and reloads
export const owner = () => who;                                    // the username, or null for a guest
export const mine = (name, of = who) => (of ? `${name}@${of}` : name);      // the name of a drawer: "book-cricket", or "book-cricket@asha"

/* The landing page is open to everybody. All the rest opens only for somebody who is logged in, or who has pressed "Continue as guest" in this visit. What was played here before opens nothing.
   A guest's choice lasts as long as the tab, also through a refresh. Their books and runs stay, whenever they come back. app/results/index.html asks in the same way */
const GATE = KEY + "-guest"; let chosen = false;         // chosen: also in a browser that keeps nothing
export const isIn = () => { if (chosen || who) return true; try { return !!sessionStorage.getItem(GATE); } catch { return false; } };
export const letIn = on => { chosen = on; try { if (on) sessionStorage.setItem(GATE, "1"); else sessionStorage.removeItem(GATE); } catch {} };

let temp = false, told = () => {};  // temp is true when a screen was opened alone with sample data, so nothing real is overwritten
export const state = fresh();
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const stored = () => read(mine(KEY));                       // what is saved in this browser, whatever a sample is showing
export function load() { Object.assign(state, fresh(), stored() || {}); if (record()) write(mine(KEY), state); }

/* Keeps every innings that has ended, because opening the book again starts a new one in its place */
function record() {
  let any = false;
  for (const [book, inn] of Object.entries(state.innings)) {
    if (!inn.id) { inn.id = newId(); any = true; }
    if (!(inn.done || inn.closed) || !inn.shots.length || state.finished[inn.id]?.shots.length === inn.shots.length) continue;
    const { title = "", author = "", leaves = 0 } = state.cards[book] || {}; any = true;
    state.finished[inn.id] = { ...inn, book, title, author, leaves, at: Date.now() };
  }
  return any;
}
export const save = () => { if (temp) return; record(); state.finished = { ...stored()?.finished, ...state.finished }; write(mine(KEY), state); told(); };      // another tab may have finished a book too
/* a book of their own came off the shelf: its innings go too, also the finished ones */
export function forget(book) {
  save(); state.gone[book] ||= Date.now(); delete state.innings[book]; delete state.cards[book]; if (state.current === book) state.current = "";
  for (const [id, f] of Object.entries(state.finished)) if (f.book === book) delete state.finished[id];
  if (!temp) { write(mine(KEY), state); told(); }
}
export const reset = () => { try { localStorage.removeItem(mine(KEY)); localStorage.removeItem(mine(KEY + "-base")); } catch {} Object.assign(state, fresh()); };
export const useSample = () => { temp = true; };
export const isSample = () => temp;

/* ---------- only for core/account.js ---------- */
export const onSave = f => { told = f; };
export const base = () => read(mine(KEY + "-base")) || { version: 0, data: fresh() };      // what the account had when this browser last spoke to it
export const setBase = b => write(mine(KEY + "-base"), { ...base(), ...b });      // books: the ids of the added books that the account has
export const put = data => { write(mine(KEY), data); if (!temp) load(); };
export function become(name) { who = name; try { if (name) localStorage.setItem(WHO, name); else localStorage.removeItem(WHO); } catch {} if (!temp) load(); }
export const drop = of => { for (const k of [KEY, KEY + "-base"]) try { localStorage.removeItem(mine(k, of)); } catch {} };
export const copyTo = of => { const text = localStorage.getItem(KEY); if (text) localStorage.setItem(mine(KEY, of), text); };      // the guest's things. It throws if the browser is full
/* A tab that was still talking to the server while another tab logged out can leave its "-base" behind, alone. It reloads then, and sweeps it up here. */
try { for (const k of Object.keys(localStorage)) if (k.startsWith(KEY + "-base@") && k !== mine(KEY + "-base") && !localStorage.getItem(k.replace("-base@", "@"))) localStorage.removeItem(k); } catch {}
load();
