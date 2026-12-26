/* The rules of the game and nothing else: no screen, no sound, no saving.
   DONE and tested (rules.check.js). Every screen uses these. Don't work out a score anywhere else.
   inn = one reader's innings in one book. Functions never change what you pass in, they return a new one. */

const RUNS = { 2: 2, 4: 4, 6: 6, 8: 1 };
export const OVER = 5;                                   // leaves in an over, and in one day's play
export const SHORT = 2;                                  // leaves in a day's play after DLS (four page numbers)

export const runsFor = page => RUNS[page % 10] || 0;     // the school rule. 8 is a single, 0 is the wicket ball
export const isWicketBall = page => page % 10 === 0;
export const textOf = leaf => [...leaf.left, ...leaf.right].join(" ");
export const wordsOn = leaf => textOf(leaf).split(/\s+/).filter(Boolean).length;
export const tooFast = (leaf, ms) => ms < wordsOn(leaf) * 65;   // about 900 words a minute. Only skipping is this fast.

export const newInnings = (book, day = "") => ({
  i: 0,                                                  // which leaf is on screen: book.pages[i]
  runs: book.start.runs, no: 1,                          // the score, and which innings this is (2 after getting out once)
  shots: [],                                             // one for every leaf finished: { page, runs, day, no }
  guess: {},                                             // googly guesses by page number: { 30: 1 }
  freeHit: false, reviewDay: "",                         // a free hit in hand, and the day the review was used
  day, today: 0, target: OVER,                           // leaves finished today, and how many make a day's play
  done: false, closed: false,                            // the whole book is read, or given up as the wrong book
});

/* On a new date the day's count starts again. Call it when a book is opened. */
export const newDay = (inn, day) => (inn.day === day ? inn : { ...inn, day, today: 0, target: OVER });

/* The next morning comes once: on a new date, in a book they have started, until they have met the new ball or walked past it. */
export const isMorning = inn => inn.shots.length > 0 && !inn.done && inn.shots.at(-1).day !== inn.day && inn.met !== inn.day;
export const meet = inn => ({ ...inn, met: inn.day });
/* The new ball: one thing from the last wicket page they have finished, { page, cue, idea }, or null. Never from a page they haven't read. */
export function newBall(inn, book) { const leaf = book.pages.slice(0, inn.i).findLast(p => p.stumps?.length); return leaf ? { page: leaf.page, ...leaf.stumps[inn.i % leaf.stumps.length] } : null; }

const step = (inn, book, shot, extra = {}) => {
  const last = inn.i >= book.pages.length - 1 && !book.more;       // more: an uploaded book that is still arriving
  return { ...inn, ...extra, shots: [...inn.shots, { ...shot, day: inn.day, no: inn.no }], today: inn.today + 1, i: last ? inn.i : inn.i + 1, done: last };
};

/* The reader has finished the leaf on screen. fast: they turned it without reading.
   what.kind is "wicket_ball" (ask the stumps first, nothing has changed yet) or "runs". */
export function turn(inn, book, { fast = false } = {}) {
  const leaf = book.pages[inn.i], page = leaf.page;
  if (isWicketBall(page)) return { inn, what: { kind: "wicket_ball", page } };
  const runs = fast ? 0 : runsFor(page), after = inn.runs + runs;
  const mark = Math.floor(after / 50) > Math.floor(inn.runs / 50) ? Math.floor(after / 50) * 50 : 0;
  const g = settle(inn, book, page), next = step(inn, book, { page, runs }, { runs: after, freeHit: inn.freeHit || g === "right" });
  return { inn: next, what: { kind: "runs", page, runs, fast, score: after, mark, guess: g, last: next.done, dayDone: dayDone(next) } };
}

/* A guess about a googly is settled when the page it was about has been read. */
function settle(inn, book, page) {
  const q = book.pages.find((p, k) => book.pages[k + 1]?.page === page)?.next, pick = inn.guess[page];
  return !q?.ask || pick === undefined ? "" : pick === q.right ? "right" : "wrong";
}
export const guess = (inn, book, page, pick) => ({ ...inn, guess: { ...inn.guess, [page]: pick } });

/* The wicket ball. calls: three of "safe", "call" (umpire's call) or "gone". Two must be standing.
   what.kind is "safe", "free_hit" (would have been out), "review" (may try again, nothing has changed yet) or "out". */
export function wicket(inn, book, calls) {
  const page = book.pages[inn.i].page, standing = calls.filter(c => c !== "gone").length, right = inn.freeHit || settle(inn, book, page) === "right";
  const what = { page, calls, standing, close: calls.includes("call") };
  if (standing >= 2) return end("safe", { freeHit: right });
  if (right) return end("free_hit", { freeHit: false });
  if (inn.reviewDay !== inn.day) return { inn, what: { ...what, kind: "review", score: inn.runs } };
  const out = step(inn, book, { page, runs: 0, out: true });
  return { inn: { ...out, runs: 0, no: inn.no + 1 }, what: { ...what, kind: "out", score: 0, lost: inn.runs, last: out.done, dayDone: dayDone(out) } };
  function end(kind, extra) { const next = step(inn, book, { page, runs: 0, saved: standing }, extra); return { inn: next, what: { ...what, kind, score: inn.runs, last: next.done, dayDone: dayDone(next) } }; }
}
export const useReview = inn => ({ ...inn, reviewDay: inn.day });
export const hasReview = inn => inn.reviewDay !== inn.day;

/* Something broke while a wicket ball was being judged. The ball doesn't count: no pass, no wicket. */
export function badLight(inn, book) { const next = step(inn, book, { page: book.pages[inn.i].page, runs: 0, void: true }); return { inn: next, what: { kind: "bad_light", score: inn.runs, last: next.done, dayDone: dayDone(next) } }; }

/* Leaving before the day's play is over. how: "retired_hurt", "serious", "wrong_book" or "retired_out". */
export const leave = (inn, book, how) => (how === "retired_out" ? { ...inn, runs: 0, no: inn.no + 1 } : how === "wrong_book" ? { ...inn, closed: true } : inn);
export const shortDay = inn => ({ ...inn, target: Math.min(inn.target, Math.max(SHORT, inn.today + 1)) });   // DLS
export const dayDone = inn => inn.done || inn.today >= inn.target;

/* How far is the next fifty or hundred? Looks ahead through the real pages. null if this book ends first.
   left: what is missing to fifty. runs: what they will really have scored by then, because a six can carry them past it. */
export function toMark(inn, book) {
  const mark = (Math.floor(inn.runs / 50) + 1) * 50; let runs = inn.runs;
  for (let k = inn.i; k < book.pages.length && !inn.done; k++) { runs += runsFor(book.pages[k].page); if (runs >= mark) return { mark, turns: k - inn.i + 1, runs: runs - inn.runs, left: mark - inn.runs, at: book.pages[k].page }; }
  return null;
}
/* The nervous forties and nineties: a mark within three turns. */
export const near = (inn, book) => { const m = toMark(inn, book); return m && m.turns <= 3 ? m : null; };

/* The five balls of this over, for the dots at the top: { page, label, state: "done" | "now" | "next" } */
export function over(inn, book) {
  const now = book.pages[inn.i].page, base = now - 1 - ((now - 1) % 10);
  return [2, 4, 6, 8, 10].map(d => {
    const page = base + d, shot = inn.shots.findLast(s => s.page === page && s.no === inn.no);
    return { page, label: isWicketBall(page) ? "W" : String(shot ? shot.runs : runsFor(page)), state: page < now || (inn.done && page === now) ? "done" : page === now ? "now" : "next" };
  });
}

/* What the wagon wheel draws: one line for each scoring page. today: draw it bright. */
export const wheel = inn => inn.shots.filter(s => s.runs > 0).map(s => ({ page: s.page, runs: s.runs, today: s.day === inn.day }));

/* Numbers for the end of the day */
export function dayReport(inn) {
  const t = inn.shots.filter(s => s.day === inn.day);
  return { pages: t.length * 2, runs: t.reduce((a, s) => a + s.runs, 0), saved: t.filter(s => s.saved).length, out: t.some(s => s.out), lastPage: t.at(-1)?.page + 1 || 0 };
}
