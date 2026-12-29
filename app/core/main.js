/* Joins everything. It keeps one object, game, and hands it to the screen that is showing.
   A screen is one file in app/screens:   export default function name(el, game) { el.innerHTML = `...`; ...; return () => { tidy up } }
   Nobody should need to edit this file. If you think you do, tell the other three first. */
import * as rules from "./rules.js";
import { state, save, forget, reset, today, newId, owner, useSample, isSample, isIn, letIn } from "./state.js";
import { api } from "./api.js";
import * as account from "./account.js";
import { sound } from "./sound.js";
import { mic } from "./mic.js";
import * as mybooks from "./mybooks.js";
import * as art from "./art.js";
import { menu, nameIt } from "./menu.js";
import { place as scenery } from "./place.js";

const SCREENS = ["home", "login", "innings", "leaders", "toss", "pitch", "crease", "cheer", "umpire", "call", "wicket", "stumps", "finish", "radio", "demo", "talk", "selection"], NEED_A_BOOK = ["crease", "cheer", "umpire", "call", "wicket", "stumps", "finish", "radio"];
const bags = {}, box = document.getElementById("screen"), query = new URLSearchParams(location.search);
let stop = null, ticket = 0, here = 0; const following = new Set(), wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- the way back ----------
   The browser's Back goes to the page before. trail is every stop up to this one, and each entry in the browser's history remembers its own.
   A book with its toss, cheers, wicket balls and umpire is one stop, so nobody can go back to a ball that has already been bowled. */
const stopOf = name => (["toss", "crease", "cheer", "umpire", "call", "wicket", "stumps"].includes(name) ? "book" : name);
let trail = history.state?.trail || [], hop = null, settled = () => {}, aim = null; const spot = {};      // hop: we moved in the history ourselves, so the next popstate is ours
try { if (history.state) Object.assign(spot, JSON.parse(sessionStorage.getItem("cricread-spot"))); } catch {}      // after a refresh, or back from another page
history.scrollRestoration = "manual";                    // the browser would scroll before the page is drawn
const place = () => aim || ({ y: scrollY, x: box.querySelector("[data-shelf]")?.scrollLeft || 0 });
/* Back to where they had scrolled. The books come a moment later, so it is done again until they touch the page */
function settle({ y = 0, x = 0 } = {}) {
  const put = () => { scrollTo(0, y); const shelf = box.querySelector("[data-shelf]"); if (shelf) shelf.scrollLeft = x; }; settled(); put(); if (!y && !x) return; aim = { y, x };
  const late = new MutationObserver(put), events = ["wheel", "touchstart", "pointerdown", "keydown"], end = () => { aim = null; late.disconnect(); clearTimeout(timer); events.forEach(e => removeEventListener(e, end)); }, timer = setTimeout(end, 3000);
  late.observe(box, { childList: true, subtree: true }); events.forEach(e => addEventListener(e, end, { passive: true })); settled = end;
}
/* The pages of the website come up softly under the menu. Never the page of a book: that is still from the first moment */
const SOFT = ["home", "login", "innings", "leaders", "pitch", "finish", "radio", "demo", "talk"];
function soften() { if (!matchMedia("(prefers-reduced-motion: reduce)").matches) box.querySelectorAll(":scope > div > :not(header, style)").forEach(part => part.animate({ opacity: [0, 1] }, { duration: 180, easing: "ease-out" })); }
/* writes a move into the browser's history */
async function mark(name, known, instead) {
  const stop = stopOf(name), put = how => history[how]({ trail, name, book: state.current }, "", "#" + name);
  if (game.demo) return history.replaceState(null, "", "#" + name);      // the frame of the demo must not fill the history of the page around it
  if (known || !history.state) { const old = history.state?.trail; trail = old ? [...old.slice(0, -1), stop] : [...trail, stop]; return put("replaceState"); }      // the entry is already there
  if (trail.at(-1) === stop) return put("replaceState");
  if (trail.at(-1) !== "book" && !instead) { trail = [...trail, stop]; return put("pushState"); }
  trail = trail.slice(0, -1);                            // a book they have left, or a login that is done, is not a place to go back to
  if (trail.at(-1) === stop) await new Promise(ok => { hop = ok; history.back(); setTimeout(ok, 500); }).then(() => { hop = null; }); else trail = [...trail, stop];
  put("replaceState");
}
/* Back in the middle of a book is the same as the button on that screen, so the umpire still asks and no run is lost or won */
const HOLD = {
  crease: () => (box.querySelector("[data-leave]") || box.querySelector("button"))?.click(),
  cheer: () => box.querySelector("[data-on]")?.click(),
  umpire: () => game.go("crease"),
  call: () => box.querySelector("[data-on]")?.click(),
  wicket() {
    const on = box.querySelector("[data-on]"), inn = game.inn; if (on) return on.click();
    if (box.querySelector("[data-again]")) game.play("useReview");      // they get the ball again, and that is what a review costs
    game.go(inn.done ? "finish" : game.leaf?.page !== game.note.page && rules.dayDone(inn) && inn.today === inn.target ? "stumps" : "crease");
  },
};
/* what an old entry can still show: a book that is open, or the ticket of the book they have just finished */
async function still(name, id) {
  if (isSample()) return stopOf(name) === "book" ? "crease" : name;
  const inn = game.inn, over = stopOf(name) !== "book"; if (!inn || inn.closed || over !== !!inn.done || (over && id !== state.current)) return "home";
  try { if (!over) await game.open(state.current); else if (game.book?.id !== id) game.book = await api.book(id); return over ? name : "crease"; } catch { return "home"; }
}

/* OPEN: ?dev and ?fake are for us, so they open the door only on our own computers. The demo in its frame stands behind the door already.
   wanted: what somebody has pressed, until they have chosen how to play. It outlives a refresh of the login page */
const HERE = ["127.0.0.1", "localhost"].includes(location.hostname), OPEN = (HERE && (query.has("dev") || query.has("fake"))) || (query.has("demo") && parent !== window), WANT = "cricread-want"; let wanted = null; try { wanted = sessionStorage.getItem(WANT); } catch {}
const want = name => { wanted = name; try { if (name) sessionStorage.setItem(WANT, name); else sessionStorage.removeItem(WANT); } catch {} };

export const game = {
  get wanted() { return wanted; },
  letIn,
  /* login.js: they have chosen. Now they go where they wanted to go, or to otherwise */
  enter(otherwise) { const to = wanted; letIn(true); want(null); if (to?.[0] === "/") return location.replace(to); return to ? game.go(to, { instead: true }) : otherwise(); },
  state, save, forget, reset, today, rules, api, account, sound, mic, mybooks, art,
  aired: "",                                             // what the commentators said last, in English, so that they don't say it again
  quiet: query.has("quiet"),                             // ?quiet is the same book with no cricket, to compare against
  demo: query.has("demo") ? {} : null,                   // the website inside the frame of screens/demo.js: a sample book, and nothing is saved, counted or uploaded
  lines: null,                                           // shared/lines.json
  book: null,                                            // the open book
  note: {},                                              // what the last screen passed on: game.go("cheer", { runs: 4 }) gives game.note.runs
  get inn() { return state.innings[state.current]; },    // this reader's innings in the open book. Change it only with game.play()
  get leaf() { return game.book?.pages[game.inn?.i]; },  // the two pages on screen

  /* opens a book and its innings, or starts a new innings. Then go to "crease". */
  async open(id) {
    const book = await api.book(id); if (!book?.pages?.length) throw new Error("That book isn't here any more.");
    game.book = book; state.current = id; state.cards[id] = { id, title: book.title, author: book.author, cover: book.cover, leaves: book.pages.length };
    const old = state.innings[id]; state.innings[id] = old && !old.closed && !old.done ? rules.newDay(old, today()) : { ...rules.newInnings(book, today()), id: newId() }; save();
    if (book.more) game.follow(id);                       // the rest of an uploaded book is still on its way
  },
  /* the only way to change a score:  const what = game.play("turn", { fast })  or  game.play("wicket", ["safe", "call", "gone"])  */
  play(rule, ...more) { const r = rules[rule](game.inn, game.book, ...more), inn = r.inn || r; state.innings[state.current] = inn; save(); return r.what; },

  /* the fields every voice call needs. Add your own: api.umpire({ ...game.ctx(), text }) */
  ctx: () => ({ name: state.name || "Batter", runs: game.inn.runs, page: game.leaf.page, lang: state.lang, box: state.box, names: game.book.names || [] }),
  /* the text of the last leaf they have finished. This is all the umpire may talk about. */
  finished() { const i = game.inn.done ? game.inn.i : game.inn.i - 1; return i >= 0 ? rules.textOf(game.book.pages[i]) : game.book.so_far || ""; },

  /* a prepared line from lines.json, filled in, in the reader's commentary style: { show, speak, en, lang }. All of them are heard before one comes again.
     sure: only one without a name or a number in it. Those are recorded already, so they have a voice at once, also without a key or when Sarvam is slow */
  line(key, more = {}, sure = !api.live) {
    const lists = game.lines.say[key], own = lists[state.box] ? state.box : "sports", bag = (bags[key + own + sure] ||= []), inn = game.inn;
    if (!bag.length) { const spoken = lists[own].filter(l => !sure || !l.speak.includes("{")); bag.push(...(spoken.length ? spoken : lists[own]).map(l => [Math.random(), l]).sort((a, b) => a[0] - b[0]).map(x => x[1])); if (bag.at(-1) === bags[key]) bag.reverse(); }
    const raw = (bags[key] = bag.pop());
    const fill = { n: state.name || "Batter", r: inn?.runs ?? 0, p: game.leaf?.page ?? 0, mark: 50, turns: 1, ...more }, f = s => s.replace(/\{(\w+)\}/g, (_, k) => fill[k]);
    const l = { key, show: f(raw.show), speak: f(raw.speak), en: f(raw.en), lang: "hi-IN" };
    return state.lang === "en-IN" ? { key, show: l.en, speak: l.en, en: "", lang: "en-IN" } : l;
  },
  /* asks Sarvam for a line that nobody has heard before, for one moment of the game: "why", "wicket", "start", "morning", "safe", "held", "stumps_day", "finish", "reel_open" or "reel_close". The promise of it, or of null.
     Ask early, and take what is there:  const soon = game.live("wicket", { cues }); ... game.say(await game.either(soon, 800, "wicket")) */
  live: (key, more = {}) => api.moment({ name: state.name || "Batter", runs: game.inn?.runs ?? 0, page: game.leaf?.page ?? 0, lang: state.lang, box: state.box, title: game.book?.title || "", key, ...more }).then(l => ({ ...l, key }), () => null),
  async either(soon, ms, key, more) { return (soon && (await Promise.race([soon, wait(ms)]))) || game.line(key, more, true); },
  /* gets the voice of a line now, so it can start at once later:  const soon = game.ready(line); ... game.say(await soon) */
  async ready(line) { if (line.audio) return line; const { lang } = state; try { const l = await api.say({ name: state.name || "Batter", lang, box: state.box, key: line.key || "", line: { show: line.show, speak: line.speak, en: line.en || line.show } }); return { ...line, ...l, ...(lang === "en-IN" ? { en: "" } : {}) }; } catch { return line; } },
  /* speaks a line, unless the reader has already moved to another screen. Resolves when it has been said.
     Our prepared lines are in Hindi and English. In the other nine languages the server translates them, and put(line) gets the new words to show. */
  async say(line, put, seat) { const mine = ticket, l = await game.ready(line); if (mine !== ticket) return; if (l.show !== line.show) put?.(l); return sound.say(l, seat); },

  /* an uploaded book arrives leaf by leaf. This saves it in the browser until it is complete, even while they are already reading. tell(status) is called every time. */
  async follow(id, tell = () => {}) {
    if (following.has(id)) return; following.add(id); const whose = owner();      // after they log in or out, this book is no longer ours to fetch
    for (let fails = 0, found = 0; fails < 5 || game.book?.id === id;) {      // someone who is reading it gets the rest, however long the internet is gone
      const mine = (await mybooks.get(id).catch(() => null))?.pages || [], have = Math.max(0, mine.length - 1);      // the last one is sent again, because it can still change
      let u; try { u = await api.uploadStatus(id, have); fails = 0; found = u.pages_found; } catch (e) {
        if (e.status !== 404) { await wait(fails++ < 5 ? 3000 : 15000); continue; }
        if (owner() !== whose) break;
        const b = await mybooks.get(id), some = b?.pages?.length >= 5;      // the server has restarted and forgot it. What we have is still a book, and it ends here
        if (some) await game.arrived({ ...b, more: false });
        tell(some ? { status: "ready", note: "Our server lost the rest of this book, so it ends early. Add it again to read all of it.", pages_found: found, leaves_ready: b.pages.length, leaves_total: b.pages.length, book: { ...b, more: false } } : { status: "failed", note: e.message }); break;
      }
      if (owner() !== whose) break;
      if (u.book) { u.book.pages = [...mine.slice(0, have), ...u.book.pages]; await game.arrived(u.book); }
      tell(u); if (u.status === "ready" || u.status === "failed") { if (u.status === "ready") api.forgetUpload(id); break; }
      await wait(u.leaves_ready < 5 || (game.book?.id === id && !game.leaf) ? 1500 : 5000);      // slower once they are reading
    }
    following.delete(id);
  },

  /* saves a newer copy of an uploaded book. A reader who had caught up gets the next page, or the end if there are no more. */
  async arrived(book) {
    await mybooks.put(book); if (!book.more) account.shelve(); if (game.book?.id !== book.id) return;
    const waiting = !game.leaf; game.book = book; if (!waiting || !game.inn) return;
    if (!game.leaf && !book.more) { Object.assign(game.inn, { i: book.pages.length - 1, done: true }); save(); }
    if (game.leaf && document.body.dataset.screen === "crease") game.go(game.inn.done ? "finish" : "crease");
  },

  /* the animation library, for anything bigger than a CSS transition:  const gsap = await game.gsap() */
  gsap: () => (window.gsap ? Promise.resolve(window.gsap) : new Promise((yes, no) => { const s = document.createElement("script"); s.src = "/vendor/gsap.min.js"; s.onload = () => yes(window.gsap); s.onerror = no; document.head.append(s); })),

  /* moves to another screen. note is anything the next screen needs to know. { instead: true } means Back must not return to the screen they are on now. */
  async go(name, note = {}, direct = false, back = false) {      // direct: it was opened by its address, not by the game. back: with the browser's Back or Forward
    const mine = ++ticket; if (!SCREENS.includes(name)) name = "home";
    if (name !== "login" && !isIn() && !OPEN) { want(NEED_A_BOOK.includes(name) || name === "toss" ? "home" : name); name = "login"; note = {}; back = false; } else if (name === "login" && !note.stay) want(null);
    if (direct && !query.has("dev") && game.inn?.done && ["finish", "radio"].includes(name)) { direct = false; back = true; note = { back: true }; }      // a refresh on the last page shows their own ticket again
    if (back && NEED_A_BOOK.concat("toss").includes(name)) { name = await still(name, history.state?.book ?? state.current); if (mine !== ticket) return; }
    if (!direct && name === "crease" && !game.quiet && !game.demo && game.book && game.leaf && rules.isMorning(game.inn)) {      // they come back on another day: straight to their page, with one small line
      game.play("meet"); const g = await import("../screens/stumps.js").then(m => m.guess.get(game.book.id)).catch(() => null);
      note = { ...note, tell: `Welcome back. You have ${game.inn.runs} runs, and this is page ${game.leaf.page}.${g?.page === game.leaf.page ? ` You guessed: "${g.text}"` : ""}` };
    }
    let screen; try { screen = await import(`../screens/${name}.js`); } catch (e) { return trouble(`The ${name} screen has a mistake in it, so it can't open.`, e); }
    if (direct && NEED_A_BOOK.includes(name)) {
      const real = !isSample() && game.inn && !game.inn.done && !game.inn.closed && (await game.open(state.current).then(() => true, () => false));
      if (!real || (name !== "crease" && query.has("dev"))) await sample(name); else if (name !== "crease") return game.go("crease");      // a refresh in the middle of a cheer goes back to the page
    }
    if (mine !== ticket) return; const was = document.body.dataset.screen; if (was) spot[was] = place();
    await mark(name, direct || back, note.instead); if (mine !== ticket) return;
    try { stop?.(); } catch (e) { console.error(e); } stop = null; game.level = null; mic.stop(); if (name === "crease") sound.hush(.5);     // reading is silent
    game.note = direct && screen.sample ? { ...screen.sample } : note;     // a screen opened alone uses its own sample
    box.replaceChildren(); document.body.dataset.screen = name; scenery(name);
    try { stop = screen.default(box, game) || null; } catch (e) { return trouble(`The ${name} screen has a mistake in it.`, e); }
    menu(box, name, game); if (was && was !== name && SOFT.includes(name)) soften();
    here = mine; settle(back || direct || name === "home" ? spot[name] : undefined); if (!box.contains(document.activeElement)) box.focus({ preventScroll: true }); dev?.(); if (name === "home") account.sync();
  },
};

/* A half-played innings, so that any screen can be opened alone: http://127.0.0.1:8000/?dev#umpire   Nothing in it is saved. */
async function sample(name) {
  useSample(); state.name ||= "Saharsh"; delete state.innings["band-haveli"]; await game.open("band-haveli");
  for (let k = 0; k < ({ wicket: 4, stumps: 5, finish: 99, radio: 99 }[name] ?? 3) && !game.inn.done; k++) if (game.play("turn").kind === "wicket_ball") game.play("wicket", ["safe", "safe", "call"]);
}

function trouble(text, e) { console.error(e); box.innerHTML = `<div style="padding:80px;font:600 22px/1.6 Mukta,sans-serif"><p>${text}</p><pre style="white-space:pre-wrap;font:16px/1.6 monospace;background:#fff;color:#8E1227;padding:20px;border-radius:10px"></pre><p><a href="#home">Back to the home page</a></p></div>`; box.querySelector("pre").textContent = e.stack || e; }

/* /?demo: the real game inside the frame of screens/demo.js, with our own small book */
async function demo() {
  useSample(); const sampleBook = await fetch("/shared/demo.json").then(r => r.json()), copy = () => structuredClone(sampleBook);
  Object.assign(state, { lang: "en-IN", paper: "day", sized: false, face: "book", air: "normal", guide: false, current: "" }); state.name = ""; delete state.innings.demo;
  api.log = () => {}; api.book = async () => copy();
  game.demo.ready = true;
}

/* ?dev shows a strip with every screen, and which owner it belongs to */
const OWNER = { home: "4", login: "3", innings: "3", leaders: "3", toss: "done", pitch: "2", crease: "3", cheer: "3", umpire: "1", call: "1", wicket: "3", stumps: "4", finish: "round 2", radio: "round 2", demo: "round 2", talk: "1", selection: "1" };
const dev = !query.has("dev") ? null : () => {
  const d = document.getElementById("dev"); d.hidden = false;
  d.innerHTML = SCREENS.map(s => `<a href="#${s}"${s === document.body.dataset.screen ? ' aria-current="page"' : ""}>${s} <i>${OWNER[s]}</i></a>`).join("") + `<button type="button">Start fresh</button><span>${api.live ? "Sarvam is live" : "stand-in, no key"}${isSample() ? ", sample innings, not saved" : ""}</span>`;
  d.querySelector("button").onclick = () => { reset(); location.href = "/?dev"; };
};

/* What another device has saved may come onto the screen only here, where nobody is reading. here !== ticket: they have just pressed something */
const quietly = {
  idle: back => isSample() || (here === ticket && ["home", "login", undefined, back ? "crease" : ""].includes(document.body.dataset.screen)),
  changed(shelf) {                                       // shelf: only a book they added on another device has arrived
    sound.mute(state.mute); const at = document.body.dataset.screen; if (!here || here !== ticket || isSample()) return;
    if (at === "home") game.go("home");
    if (at === "crease" && !shelf) { const id = game.book.id, inn = state.innings[id]; if (!inn || inn.done || inn.closed) game.go("home"); else game.open(id).then(() => game.go("crease"), () => game.go("home")); }
  },
  left() { game.book = null; sound.mute(state.mute); nameIt(box, api.user); },
};

addEventListener("hashchange", () => history.state || game.go(location.hash.slice(1), {}, true));      // a link or a typed address. With a state it was Back or Forward
addEventListener("click", e => { if (e.target.closest?.('a[href="#home"]') && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); game.go("home"); } });      // the logo
addEventListener("popstate", e => {
  if (hop) { const ours = hop; hop = null; return ours(); }
  if (!e.state?.trail) return; const far = trail.length - e.state.trail.length, now = document.body.dataset.screen;
  if (far && HOLD[now]) { hop = HOLD[now]; return history.go(far); }      // first stay where we are, then do what that screen does
  game.go(e.state.name, { back: true }, false, true);
});
addEventListener("pagehide", () => { if (!game.demo) try { sessionStorage.setItem("cricread-spot", JSON.stringify({ ...spot, [document.body.dataset.screen]: place() })); } catch {} });
/* While a voice plays, the screen shows it in its <div data-voice>, and that Sarvam speaks. data-voice may hold other words than "Speaking". In the demo the voice comes from this frame, and the umpire stands on the page around it */
let badge = null, last = 0; const seen = n => n.getClientRects().length;
sound.voice = v => {
  game.level?.(v);                                       // a screen that moves with the voice: talk.js and selection.js
  clearTimeout(last); if (v === null) { last = setTimeout(() => badge?.remove(), 350); return; }      // his friend answers at once, and it must not blink between them
  if (!badge?.isConnected || !seen(badge)) { badge?.remove(); const at = [document, ...(game.demo ? [parent.document] : [])].flatMap(d => [...d.querySelectorAll("[data-voice]")]).findLast(seen); if (!at) return; at.setAttribute("aria-hidden", "true"); at.innerHTML = art.voice(at.dataset.voice || "Speaking"); badge = at.firstElementChild; }
  badge.firstElementChild.style.setProperty("--v", v);
};
/* A phone allows sound only when the finger goes up, never when it comes down, and takes it away again after a call or another app. So every press asks once more */
for (const e of ["pointerdown", "pointerup", "touchend", "click", "keydown"]) addEventListener(e, () => sound.start(), { capture: true, passive: true });
document.addEventListener("visibilitychange", () => { if (!document.hidden) sound.awake(); });
window.game = game;                                      // so you can look at it in the browser's console
(async () => {
  try { [game.lines] = await Promise.all([fetch("/shared/lines.json").then(r => r.json()), api.start(), game.demo || account.start(quietly)]); } catch (e) { return trouble("The server isn't answering. Is it running?", e); }
  mic.ok &&= api.live;                                   // the stand-in can't hear, so without a key everybody types
  if (game.demo && parent === window) return location.replace("/#demo");      // the inside of the demo, opened alone
  if (game.demo) return demo();
  const first = location.hash.slice(1) || "home"; sound.mute(state.mute); game.go(first, first === "login" && wanted && !isIn() ? { stay: true } : {}, true);      // stay: a refresh of the login page keeps what they had pressed
})();
