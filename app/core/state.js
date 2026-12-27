/* Everything we remember about the reader. It lives in this browser only (localStorage). There are no accounts. */
const KEY = "book-cricket";
export const today = () => new Date().toLocaleDateString("en-CA");      // "2026-12-26", in the reader's own time zone
const fresh = () => ({
  name: "",                        // what the commentator calls them
  lang: "hi-IN",                   // language of the commentary. The umpire answers in whatever language they speak.
  box: "sports",                   // the commentator: "sports" or "shayari"
  paper: "day", size: 21,          // "day", "evening" or "night", and the text size in pixels
  sized: false,                    // true once they have chosen a size. Until then the text is as big as the book allows
  face: "book", air: "normal",     // the letters: "book", "plain" or "clear". The space between lines: "snug", "normal" or "airy"
  guide: false,                    // a soft band behind the line they are reading
  mute: false,
  current: "",                     // the book being read
  innings: {},                     // one for each book. rules.js explains what is inside.
  guesses: {},                     // what they think happens next, one for each book: { page, text, day, audio }. Their own voice, and it stays here
  cards: {},                       // title, author, cover and overs of every book opened, so the home page can show them
});
let temp = false;                  // true when a screen was opened alone with sample data, so nothing real is overwritten
export const state = fresh();
try { Object.assign(state, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {}
export const save = () => { if (!temp) try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };
export const reset = () => { try { localStorage.removeItem(KEY); } catch {} Object.assign(state, fresh()); };
export const useSample = () => { temp = true; };
export const isSample = () => temp;
