/* Joins everything. It keeps one object, game, and hands it to the screen that is showing.
   A screen is one file in app/screens:   export default function name(el, game) { el.innerHTML = `...`; ...; return () => { tidy up } }
   Nobody should need to edit this file. If you think you do, tell the other three first. */
import * as rules from "./rules.js";
import { state, save, forget, reset, today, newId, owner, useSample, isSample } from "./state.js";
import { api } from "./api.js";
import * as account from "./account.js";
import { sound } from "./sound.js";
import { mic } from "./mic.js";
import * as mybooks from "./mybooks.js";
import * as art from "./art.js";

const SCREENS = ["home", "login", "innings", "toss", "pitch", "crease", "cheer", "umpire", "wicket", "stumps", "morning", "finish", "radio", "demo"], NEED_A_BOOK = ["crease", "cheer", "umpire", "wicket", "stumps", "morning", "finish", "radio"];
const box = document.getElementById("screen"), query = new URLSearchParams(location.search);
let stop = null, ticket = 0, here = 0; const following = new Set(), wait = ms => new Promise(r => setTimeout(r, ms));

export const game = {
  state, save, forget, reset, today, rules, api, account, sound, mic, mybooks, art,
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

  /* a prepared line from lines.json, filled in, in the reader's commentary style: { show, speak, en, lang } */
  line(key, more = {}) {
    const all = game.lines.say[key][state.box] || game.lines.say[key].sports, raw = all[Math.floor(Math.random() * all.length)], inn = game.inn;
    const fill = { n: state.name || "Batter", r: inn?.runs ?? 0, p: game.leaf?.page ?? 0, mark: 50, turns: 1, ...more }, f = s => s.replace(/\{(\w+)\}/g, (_, k) => fill[k]);
    const l = { key, show: f(raw.show), speak: f(raw.speak), en: f(raw.en), lang: "hi-IN" };
    return state.lang === "en-IN" ? { key, show: l.en, speak: l.en, en: "", lang: "en-IN" } : l;
  },
  /* asks the server to record a line now, so it can start at once later:  const soon = game.ready(line); ... game.say(await soon) */
  async ready(line) { if (!api.live || line.audio) return line; try { const l = await api.say({ name: state.name || "Batter", lang: state.lang, box: state.box, key: line.key || "", line: { show: line.show, speak: line.speak, en: line.en || line.show } }); return { ...line, ...l, ...(state.lang === "en-IN" ? { en: "" } : {}) }; } catch { return line; } },
  /* speaks a line, unless the reader has already moved to another screen. Resolves when it has been said.
     Our prepared lines are in Hindi and English. In the other nine languages the server translates them, and put(line) gets the new words to show. */
  async say(line, put) { const mine = ticket, l = await game.ready(line); if (mine !== ticket) return; if (l.show !== line.show) put?.(l); return sound.say(l); },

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

  /* moves to another screen. note is anything the next screen needs to know. */
  async go(name, note = {}, direct = false) {             // direct: it was opened by its address, not by the game
    const wake = () => name === "crease" && !game.quiet && game.book && game.inn && rules.isMorning(game.inn);      // on a new day the morning comes before the page
    const mine = ++ticket; if (!SCREENS.includes(name)) name = "home"; if (!direct && wake()) name = "morning";
    let screen; try { screen = await import(`../screens/${name}.js`); } catch (e) { return trouble(`The ${name} screen has a mistake in it, so it can't open.`, e); }
    if (direct && NEED_A_BOOK.includes(name)) {
      const real = !isSample() && game.inn && !game.inn.done && !game.inn.closed && (await game.open(state.current).then(() => true, () => false));
      if (!real || (name !== "crease" && query.has("dev"))) await sample(name); else if (name !== "crease" || wake()) return game.go("crease");      // a refresh in the middle of a cheer goes back to the page
    }
    if (mine !== ticket) return;
    try { stop?.(); } catch (e) { console.error(e); } stop = null; mic.stop(); if (name === "crease") sound.hush(.5);     // reading is silent
    game.note = direct && screen.sample ? { ...screen.sample } : note;     // a screen opened alone uses its own sample
    box.replaceChildren(); document.body.dataset.screen = name; if (location.hash !== "#" + name) history.replaceState(null, "", "#" + name);
    try { stop = screen.default(box, game) || null; } catch (e) { return trouble(`The ${name} screen has a mistake in it.`, e); }
    here = mine; scrollTo(0, 0); if (!box.contains(document.activeElement)) box.focus({ preventScroll: true }); dev?.(); if (name === "home") account.sync();
  },
};

/* A half-played innings, so that any screen can be opened alone: http://127.0.0.1:8000/?dev#umpire   Nothing in it is saved. */
async function sample(name) {
  useSample(); state.name ||= "Saharsh"; delete state.innings["band-haveli"]; await game.open("band-haveli");
  for (let k = 0; k < ({ wicket: 4, stumps: 5, morning: 5, finish: 99, radio: 99 }[name] ?? 3) && !game.inn.done; k++) if (game.play("turn").kind === "wicket_ball") game.play("wicket", ["safe", "safe", "call"]);
}

function trouble(text, e) { console.error(e); box.innerHTML = `<div style="padding:80px;font:600 22px/1.6 Mukta,sans-serif"><p>${text}</p><pre style="white-space:pre-wrap;font:16px/1.6 monospace;background:#fff;color:#8E1227;padding:20px;border-radius:10px"></pre><p><a href="#home">Back to the home page</a></p></div>`; box.querySelector("pre").textContent = e.stack || e; }

/* /?demo: the demo steers this page from outside. Uploading is played, not done */
async function demo() {
  useSample(); const sampleBook = await fetch("/shared/demo.json").then(r => r.json()), copy = () => structuredClone(sampleBook);
  Object.assign(state, { lang: "en-IN", paper: "day", sized: false, face: "book", air: "normal", guide: false, current: "" }); state.name = ""; delete state.innings.demo;
  api.log = () => {}; api.book = async () => copy(); api.upload = async () => ({ id: "demo" });
  game.follow = async (id, tell) => { const all = copy(), n = all.pages.length; for (let k = 0; k <= n; k++) { await wait(k ? 650 : 900); tell({ status: k === n ? "ready" : "preparing", note: "", pages_found: n * 2, leaves_ready: k, leaves_total: n, book: k ? { ...all, pages: all.pages.slice(0, k), more: k < n } : null }); } };
  game.demo.ask = { ...sampleBook.ask, key: "presenter_next", lang: "en-IN" }; game.demo.last = { ...sampleBook.last, key: "why", lang: "en-IN" }; game.demo.ready = true;
}

/* ?dev shows a strip with every screen, and which owner it belongs to */
const OWNER = { home: "4", login: "3", innings: "3", toss: "done", pitch: "2", crease: "3", cheer: "3", umpire: "1", wicket: "3", stumps: "4", morning: "round 2", finish: "round 2", radio: "round 2", demo: "round 2" };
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
  left() { game.book = null; sound.mute(state.mute); },
};

addEventListener("hashchange", () => game.go(location.hash.slice(1), {}, true));
for (const e of ["pointerdown", "keydown"]) addEventListener(e, () => sound.start(), { once: true });
window.game = game;                                      // so you can look at it in the browser's console
(async () => {
  try { [game.lines] = await Promise.all([fetch("/shared/lines.json").then(r => r.json()), api.start(), game.demo || account.start(quietly)]); } catch (e) { return trouble("The server isn't answering. Is it running?", e); }
  mic.ok &&= api.live;                                   // the stand-in can't hear, so without a key everybody types
  if (game.demo) return demo();
  sound.mute(state.mute); game.go(location.hash.slice(1) || "home", {}, true);
})();
