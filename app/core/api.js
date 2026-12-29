/* The only file that talks to the server. shared/API.md is the contract.
   With no Sarvam key, or with ?fake in the address, fake.js answers in the same shapes, so every screen can be built without a key. */
import { state } from "./state.js";
import { fake } from "./fake.js";
import * as mybooks from "./mybooks.js";

const params = new URLSearchParams(location.search);
async function read(r) { if (r.ok) { const got = await r.json(); if (got?.none) throw new Error(got.none); return got; } const why = await r.json().catch(() => ({})); throw Object.assign(new Error(why.detail || "Something went wrong"), { status: r.status }); }
const get = url => fetch(url).then(read);
function send(path, data, audio, ms = 20000) {
  const form = new FormData(); form.append("data", JSON.stringify(data)); if (audio) form.append("audio", audio, "say");
  return fetch("/api/" + path, { method: "POST", body: form, signal: AbortSignal.timeout(ms) }).then(read);
}
function json(method, what, data, last, ms = 20000) {
  const body = JSON.stringify(data), keepalive = !!last && body.length < 20000;      // a browser refuses a bigger one
  return fetch("/api/account/" + what, { method, headers: { "Content-Type": "application/json" }, body, keepalive, signal: AbortSignal.timeout(ms) }).then(read);
}
let visitor = "me"; try { visitor = localStorage.getItem("visitor") || Math.random().toString(36).slice(2, 12); localStorage.setItem("visitor", visitor); } catch {}

export const api = {
  live: false,                                           // true when the real Sarvam is answering
  speaks: { "hi-IN": "Hindi", "en-IN": "English" },      // languages for the commentary, from the server
  user: null,                                            // the username, once they are logged in. Null for a guest
  async start() { if (params.has("fake")) return; try { const h = await get("/api/health"); api.live = h.ok; api.speaks = h.speaks; } catch {} },

  /* accounts. Only core/account.js uses these. what: "register", "login", "recover" (each with { username, password, code }), "logout", "password" ({ password, new }) or "delete" ({ password }) */
  me: () => get("/api/account/me"),
  account: (what, data) => json("POST", what, data),
  load: () => get("/api/account/save"),                  // { version, data }
  store: (version, data, last) => json("PUT", "save", { version, data }, last),      // last: the page is closing, so the browser finishes it alone
  myBooks: () => get("/api/account/books"),               // { ids }: the added books that the account has
  myBook: id => get("/api/account/books/" + id),
  keepBook: book => json("PUT", "books/" + book.id, book, false, 120000),      // a long book on a slow line
  dropBook: id => json("DELETE", "books/" + id),

  books: () => get("/api/books"),                        // the shelf: [{ id, title, author, lang, about, cover, leaves, overs, minutes }]
  book: async id => (id.startsWith("my-") ? (await mybooks.get(id)) || (api.user ? api.myBook(id) : null) : get("/api/books/" + id)),      // one added on another device may still be on its way here
  upload(files, title, lang) { const f = new FormData(); [...files].forEach(x => f.append("files", x, x.name)); f.append("title", title); f.append("lang", lang); f.append("visitor", visitor); return fetch("/api/uploads", { method: "POST", body: f }).then(read); },
  uploadStatus: (id, have = 0) => get(`/api/uploads/${id}?have=${have}`),      // have: how many leaves are here already. They don't come again
  forgetUpload: id => fetch("/api/uploads/" + id, { method: "DELETE" }).catch(() => {}),

  line: ctx => (api.live ? send("line", ctx) : Promise.reject(new Error("no key"))),            // then use the line that came with the page
  moment: ctx => (api.live ? send("live", ctx, null, 14000) : Promise.reject(new Error("no key"))),      // a new line for one moment of the game. main.js: game.live()
  say: ctx => send("say", api.live ? ctx : { ...ctx, free: true }, null, 9000),                // free: only a voice that is recorded already, so it works without a key and costs nothing
  words: lang => (api.live ? get("/api/words?lang=" + lang) : Promise.reject(new Error("no key"))),      // { words }: our own words, translated by Sarvam. core/words.js
  hear: (ctx, audio) => (api.live ? send("hear", ctx, audio, 30000) : fake.hear()),            // writes down what they said, and judges nothing
  umpire: (ctx, audio) => (api.live ? send("umpire", ctx, audio, 30000) : fake.umpire(ctx)),
  stumps: (ctx, audio) => (api.live ? send("stumps", ctx, audio, 30000) : fake.stumps(ctx)),
  call: ctx => (api.live ? send("call", ctx) : Promise.reject(new Error("no key"))),            // { who, line }: somebody from the story phones
  newBall: (ctx, audio) => (api.live ? send("new_ball", ctx, audio, 30000) : fake.newBall(ctx)),
  presenter: (ctx, audio) => (api.live ? send("presenter", ctx, audio, 30000) : fake.presenter(ctx)),
  /* Selection Day. These also answer without a key, from the lines on the books' own cards. voice/show.py */
  show: (what, ctx, audio) => send("show/" + what, ctx, audio, 25000),      // what: "talk", "cast", "rank", "act" or "leave"
  showHello: lang => (api.live ? get("/api/show/hello?lang=" + lang) : Promise.reject(new Error("no key"))),      // { hello, hmm }: how the Specialist says hello, and what he says while he thinks
  showVoice: ticket => get("/api/show/voice/" + ticket).then(r => r.audio, () => null),
  stats: () => get("/api/stats"),
  leaders: (runs = 0) => get("/api/account/leaders?runs=" + runs),      // runs: a guest's own, to see where they would be
  meaning: ctx => (api.live ? send("meaning", ctx) : fake.meaning(ctx)),
  log(event, page) { const f = new FormData(); Object.entries({ visitor, variant: params.has("quiet") ? "quiet" : "cricket", event, page }).forEach(([k, v]) => f.append(k, v)); fetch("/api/log", { method: "POST", body: f }).catch(() => {}); },
};
