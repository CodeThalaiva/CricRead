import { guess } from "./stumps.js";
import { cartoon } from "../core/cartoon.js";
import * as art from "../core/art.js";
import { resolve, year } from "../core/resolve.js";

/* THE HOME PAGE: the pavilion. OWNER: person 4. Picture: docs/screens/01-home.png. Tasks: docs/6-HOME.md
   WORKS NOW: every button and choice works, in a plain layout.
   TO BUILD:  make it look like the picture. All the data you need is already in this file.
   Keep every data-... name: the code at the bottom and the automatic test use them. */
const VOW = `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3.500" y="5" width="17" height="15.500" rx="3"/><path d="M3.500 10h17M8 2.500V6M16 2.500V6M8.500 15l2.500 2.300 4.500-4.300"/></svg>`;
/* The three other ways to a book. Each is one button, and its i opens a small page that explains it. sign: 24 by 24. picture: what stands on top of that page */
const line = d => `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const toon = (title, kind, look, height = 150) => cartoon({ title, kind, look }, { height });
const WAYS = {
  talk: { name: "Talk to the Specialist", title: "Talk to the Book Specialist", go: "Talk now", sign: line(`<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>`),
    picture: () => `<span class="says">Something scary, but short!</span><span class="orb">${art.mic(44)}</span><span class="wave" aria-hidden="true">${[14, 26, 40, 22, 34, 48, 28, 18, 30, 12].map(h => `<b style="height:${h}px"></b>`).join("")}</span>`,
    steps: ["Press the microphone and say what you feel like reading, in any Indian language. You can also type.", "Sarvam AI listens and answers aloud, like a friend who has read the whole shelf.", "You get one book, and the reason why it suits you today."], note: "The microphone opens only when you press it." },
  fight: { name: "Let the books fight", title: "Let the books fight for you", go: "Start the fight", sign: line(`<path d="M3.500 6.500l6-2 3.200 11-6 2zM20.500 6.500l-6-2-1 3.500M14 17.500l3.300 1.100 1.700-6M12 1.500v1.200M8.800 2l.6 1M15.200 2l-.6 1"/>`),
    picture: () => toon("Devdas", "the bored schoolboy", { colour: "navy", eyes: "sleepy", mouth: "grin", head: "turban", extra: "nothing", holds: "kite" }) + toon("Band Haveli", "the gatekeeper", { colour: "red", eyes: "angry", mouth: "shout", head: "detective_hat", extra: "moustache", holds: "key" }, 172) + toon("Ponniyin Selvan", "the tired horseman", { colour: "yellow", eyes: "wide", mouth: "smirk", head: "crown", extra: "nothing", holds: "letter" }),
    steps: ["Say your mood. Up to five books come alive and argue about who goes home with you.", "Every reason is a true moment from their own pages, and you can interrupt them.", "The host asks you small questions, and each answer sends somebody home. The last one standing is your book."], note: "Takes about four minutes. You can skip ahead at any time." },
  bring: { name: "Add your own book", title: "Add your own book", go: "Add a book", sign: line(`<path d="M12.500 20.500H7A2.500 2.500 0 0 1 4.500 18V5.500A2.500 2.500 0 0 1 7 3h11.500v8.500M4.500 18A2.500 2.500 0 0 1 7 15.500h5M18 15v6M15 18h6"/>`),
    picture: () => `<span class="book">${art.cover({ title: "Your book", mine: true }, 176)}</span><span class="to" aria-hidden="true">${line(`<path d="M4 12h15M13 6l6 6-6 6"/>`)}</span>${toon("Your book", "the newcomer", { colour: "cream", eyes: "starry", mouth: "grin", head: "cap", extra: "blush", holds: "ball" }, 172)}`,
    steps: ["Give us a PDF, an EPUB, a text file or photos of the pages.", "We turn it into overs, with commentary and memory tests made from your own pages.", "It stands on your shelf. The Specialist knows it, and it can join the fight too."], note: "Only you can see it. Upload only books you're allowed to use." },
};

export default function home(el, game) {
  const { state, rules, api } = game;

  /* ---------- how it looks: this part is yours ---------- */
  el.innerHTML = `
  <div class="home">
    <style>
      .home { display: flex; flex-direction: column; font-size: 17px; line-height: 1.5; }
      .home header { display: flex; align-items: center; justify-content: space-between; gap: 20px; height: 72px; padding: 0 var(--side); border-bottom: 1px solid var(--quiet); }
      .home header .btn { display: block; min-height: 44px; max-width: 190px; padding: 0 20px; font-size: 16px; overflow: hidden; text-overflow: ellipsis; }
      .home main { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: min(32px, 3vh); padding: min(24px, 2.4vh) var(--side) 16px; }
      .home main > * { margin: 0; }

      /* the big words and the main button, with the overnight score on the right */
      .home .top { display: flex; flex-wrap: wrap; gap: 28px 64px; align-items: center; justify-content: space-between; }
      .home .invite { flex: 1 1 600px; min-width: 0; display: flex; flex-direction: column; gap: 20px; }
      .home h1 { margin: 0; font: 450 min(10.4vw, 17vh, 150px)/.95 var(--title); letter-spacing: -.03em; text-wrap: balance; }
      .home .invite .tag { font: 500 min(5.4vw, 3.4vh, 29px)/1.25 var(--ui); letter-spacing: -.02em; color: var(--ink); }
      .home .invite p { margin: 0; } .home .invite p:not(.tag) { font-size: 19.5px; color: var(--ink-soft); }
      .home [hidden] { display: none !important; } .home .go { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 22px; } .home .go span { color: var(--ink-soft); }
      .home [data-overnight] { flex: 0 1 430px; min-width: 0; background: var(--face); border: var(--pen); border-radius: 18px; padding: 24px 28px; display: flex; align-items: center; gap: 24px; }
      .home [data-overnight]:empty { display: none; }
      .home .score { color: var(--ball); font: 450 76px/1 var(--title); letter-spacing: -.03em; }
      .home .night { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 12px; }
      .home .night b { display: block; font-size: 19px; line-height: 1.25; overflow-wrap: anywhere; } .home .night span { color: var(--ink-soft); }

      /* the drawing on the right. Someone in the middle of a book sees their score there instead */
      .home .art { flex: 0 1 470px; min-width: 0; } .home [data-overnight]:not(:empty) + .art { display: none; }

      /* the shelf: the books stand on one drawn board, and what they are is written under it */
      .home .shelf { position: relative; } .home .shelf h2 { margin: 0 0 8px; font: 450 30px/1.2 var(--title); letter-spacing: -.03em; }
      .home .bring { position: absolute; right: 0; top: -4px; color: var(--green); }
      .home .row { overflow: hidden; margin: 0 -10px; padding: 10px 10px 0; }
      .home [data-shelf] { display: grid; grid-template-columns: repeat(auto-fit, minmax(118px, 1fr)); gap: 24px 32px; align-items: end; min-height: min(200px, 22vh); }
      .home [data-shelf] button { min-width: 0; width: 100%; max-width: 152px; border: 0; padding: 0; background: none; color: inherit; text-align: left; }
      .home .stand { display: block; position: relative; padding-bottom: 11px; }
      .home .stand::after { content: ""; position: absolute; bottom: 0; left: -100vw; width: 300vw; height: 11px; background: var(--face); border: solid var(--ink); border-width: 2px 0; pointer-events: none; }
      .home [data-shelf] button:focus-visible { outline: none; } .home [data-shelf] button:focus-visible .lift { outline: 3px solid var(--ink); outline-offset: 4px; }
      .home .lift { display: block; position: relative; transition: transform .16s; }
      .home .what { display: block; margin-top: 10px; font-size: 15px; line-height: 1.35; color: var(--ink-soft); } .home .what b { display: block; color: var(--ink); font-weight: 600; font-size: 16px; } .home .what > * { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .home .what span { display: block; }
      .home .about { position: absolute; left: 5px; right: 5px; bottom: 6px; padding: 8px; border-radius: 8px; background: var(--ink); color: #fff; font-size: 13.5px; line-height: 1.3; opacity: 0; transition: opacity .16s; }
      @media (hover: hover) { .home [data-shelf] button:hover .lift { transform: translateY(-7px); } .home [data-shelf] button:hover .about { opacity: 1; } }
      .home [data-shelf] button:focus-visible .about { opacity: 1; }

      /* taking your own book off the shelf */
      .home .slot { display: flex; position: relative; min-width: 0; width: 100%; max-width: 152px; }
      .home [data-shelf] .off { position: absolute; z-index: 2; top: -9px; right: -9px; width: 44px; height: 44px; padding: 0; display: grid; place-items: center; } .home [data-shelf] .off svg { box-sizing: content-box; padding: 7px; border: var(--pen); border-radius: 50%; background: var(--face); }
      .home [data-shelf] .off:focus-visible { outline: 3px solid var(--ink); border-radius: 50%; }
      .home dialog { margin: auto; width: min(460px, calc(100% - 40px)); padding: 28px; border: var(--pen); border-radius: 18px; background: var(--face); color: var(--ink); } .home dialog::backdrop { background: rgba(15, 42, 30, .45); }
      .home dialog h2 { margin: 0 0 8px; font: 450 28px/1.1 var(--title); letter-spacing: -.03em; } .home dialog p { margin: 0 0 20px; overflow-wrap: anywhere; }

      /* the row at the bottom. The chosen commentator is the dark one */
      .home .choices { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 30px; padding-top: 18px; border-top: 1px solid var(--quiet); }
      .home .pick { display: flex; align-items: center; gap: 12px; } .home .two { display: flex; gap: 6px; }
      .home .choices .btn, .home select { min-height: 44px; padding: 0 18px; font-size: 16px; }
      .home select { border: 0; border-radius: 99px; background: var(--face); box-shadow: inset 0 0 0 2px var(--ink); color: var(--ink); font-weight: 600; cursor: pointer; }
      .home .hush { margin-left: auto; color: var(--ink-soft); }
      .home .credit { color: var(--ink-soft); font-size: 15px; }
      .home [data-note] { padding: 14px 20px; border-radius: 14px; background: var(--face); border: var(--pen); font-weight: 600; } .home [data-note]:empty { display: none; }
      @media (max-height: 760px) and (min-width: 761px) { .home header { height: 52px; } .home h1 { font-size: 14vh; } .home .art { flex-basis: 236px; margin: -6px 0; } .home .invite { gap: 12px; } .home .invite p:not(.tag) { display: none; } .home .invite .tag { font-size: 20px; } .home main { gap: 14px; padding-top: 10px; padding-bottom: 10px; } .home .choices { padding-top: 12px; } .home .shelf h2 { margin: 0; font-size: 24px; } .home [data-shelf] { grid-template-columns: repeat(auto-fit, minmax(88px, 1fr)); gap: 16px 24px; } .home .stand, .home .slot { max-width: 100px; } .home .what { margin-top: 6px; font-size: 14px; } .home .what b { font-size: 15px; } .home [data-overnight] { padding: 14px 20px; } .home .credit { display: none; } }
      /* a phone: one shelf that slides sideways, and the choices in rows of the same height */
      @media (max-width: 760px) {
        .home header { height: 60px; gap: 12px; } .home header .link { font-size: 15.5px; } .home header .btn { max-width: 88px; padding: 0 14px; font-size: 15.5px; } .home header nav { gap: 14px !important; } .home h1 { font-size: 20.5vw; } .home .invite { flex-basis: 100%; gap: 16px; } .home .invite p:not(.tag) { font-size: 18px; line-height: 1.4; } .home .go { display: grid; gap: 8px; } .home .go span { text-align: center; font-size: 15px; }
        .home main { justify-content: flex-start; gap: 26px; padding-top: 26px; padding-bottom: 28px; } .home .top { gap: 14px; } .home .art { flex-basis: 100%; max-width: 330px; margin: 0 auto; }
        .home [data-overnight] { flex-basis: 100%; padding: 18px 20px; gap: 18px; } .home .score { font-size: 60px; }
        .home .shelf h2 { font-size: 26px; } .home .row { margin: 0 calc(-1 * var(--side)); padding: 6px 0 0; }
        .home [data-shelf] { display: flex; gap: 0; overflow-x: auto; overscroll-behavior-x: contain; scroll-snap-type: x proximity; scroll-padding-left: var(--side); padding: 8px var(--side) 6px; min-height: 236px; scrollbar-width: none; } .home [data-shelf]::-webkit-scrollbar { display: none; }
        .home [data-shelf] button, .home .slot { flex: 0 0 146px; padding-right: 20px; scroll-snap-align: start; } .home .slot { padding: 0; } .home [data-shelf] .off { padding: 0; top: -8px; right: 11px; } .home .stand::after { left: calc(-1 * var(--side)); width: calc(100% + 2 * var(--side)); } .home .about { display: none; }
        .home .choices { display: grid; gap: 12px; padding-top: 20px; } .home .pick { justify-content: space-between; } .home .two .btn, .home select { min-width: 96px; } .home select { min-width: 198px; } .home [data-mute] { justify-self: stretch; } .home .hush { margin: 0; font-size: 15px; }
      }
      @media (prefers-reduced-motion: reduce) { .home .lift, .home .about { transition: none; } }
    </style>
    <header><a class="brand" href="/welcome/">${art.brand}</a><nav style="display:flex;gap:min(26px,4vw);white-space:nowrap"><a class="link" href="/welcome/" style="display:inline-flex;align-items:center">How it works</a><a class="link" href="/results/" data-results hidden style="display:inline-flex;align-items:center">Results</a><button type="button" class="btn" data-login>${api.user ? art.esc(api.user) : "Log in"}</button></nav></header>
    <main>
    <div class="top">
      <section class="invite">
        <h1 class="thick">Pick <i>a book.</i></h1>
        <div class="tags"><p class="tag">Every page you read scores runs.</p><button type="button" class="vow" data-resolve title="One over a day, in your own calendar">${VOW}My ${year()} resolution</button></div>
      </section>
      <section class="ways" aria-label="More ways to a book">${Object.entries(WAYS).map(([k, w]) => `<div class="way"><button type="button" class="does" data-${k}><span class="badge">${w.sign}</span>${w.name}</button><button type="button" class="why" data-why="${k}" aria-label="What is this? ${w.name}" title="What is this?"><i aria-hidden="true">i</i></button></div>`).join("")}</section>
      <section data-overnight aria-label="The book you are reading"></section>
      <div class="acts"><button type="button" class="btn red" data-demo>Try the demo</button><small>The demo takes three minutes. No sign-up.</small></div>
    </div>
    <p data-note aria-live="polite"></p>
    <section class="shelf">
      <h2>The shelf</h2>
      <div class="row">
        <div data-shelf></div>
      </div>
    </section>
    <div class="choices">
      <div class="pick"><span id="box-label">Commentary</span>
        <div class="two" role="group" aria-labelledby="box-label"><button type="button" class="btn" data-box="sports">Sports</button><button type="button" class="btn" data-box="shayari">Shayari</button></div></div>
      <label class="pick">Language <select data-lang>${Object.entries(api.speaks).map(([code, name]) => `<option value="${code}"${code === state.lang ? " selected" : ""}>${name}</option>`).join("")}</select></label>
      <button type="button" class="btn" data-mute></button>
      <span class="hush">Reading is silent. The crowd speaks only between pages.</span>
    </div>
    <p class="credit">Voices, ears and judgement by Sarvam.</p>
    <dialog data-about class="about-way" aria-labelledby="way-title"></dialog>
    <dialog data-ask aria-labelledby="ask-title">
      <h2 id="ask-title">Take this book off the shelf?</h2>
      <p><b data-ask-name></b> and its score will be gone from ${api.user ? "your account" : "this browser"}. You can't undo this.</p>
      <div class="go"><button type="button" class="btn red" data-keep>Keep the book</button><button type="button" class="btn" data-yes>Take it off</button></div>
    </dialog>
    </main>
  </div>`;

  /* one book on the shelf. b.title, b.author, b.about, b.lang ("hi-IN"), b.overs, b.minutes, and b.mine is true for the reader's own books. art.cover(b) draws its cover. */
  const some = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;
  const language = code => api.speaks[code] || new Intl.DisplayNames(["en"], { type: "language" }).of(code.slice(0, 2));
  const length = b => `${b.mine ? "Yours" : b.lang && b.lang !== "en-IN" ? language(b.lang) : "English"}, ${some(b.overs, "over")}`;
  const TALL = [186, 194, 172, 186, 200, 178, 190];       // slightly different heights, like real books
  const book = (b, i) => `<button type="button" data-book="${art.esc(b.id)}" data-title="${art.esc(b.title)}"><span class="stand"><span class="lift">${art.cover(b, TALL[i % TALL.length])}${b.about ? `<span class="about">${art.esc(b.about)}</span>` : ""}</span></span>
    <span class="what"><b>${art.esc(b.title)}</b><span>${length(b)}</span></span></button>`;

  /* the reader's own books can be taken off the shelf again */
  const own = (b, i) => `<div class="slot">${book(b, i)}<button type="button" class="off" data-off="${art.esc(b.id)}" data-name="${art.esc(b.title)}" aria-label="Take ${art.esc(b.title)} off the shelf" title="Take it off the shelf"><svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M1.500 1.500 L10.500 10.500 M10.500 1.500 L1.500 10.500" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>`;

  /* the overnight score, only for a reader who is in the middle of a book. o.title, o.runs, o.page, and o.mark is null or { mark: 50, turns: 3, left: 11 }. */
  const count = n => ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][n] || n;
  const overnight = o => `<div class="score">${o.runs}*</div>
    <div class="night">
      <div><b>You are reading ${art.esc(o.title)}</b><span>Page ${o.page}${o.mark ? `, ${count(o.mark.turns)} ${o.mark.turns === 1 ? "turn" : "turns"} from ${{ 50: "fifty", 100: "a hundred" }[o.mark.mark] || o.mark.mark}` : ""}</span></div>
      <button type="button" class="btn" data-book="${o.id}">Continue reading</button>
    </div>`;

  /* ---------- how it works: no need to change anything below ---------- */
  const $ = s => el.querySelector(s); let gone = false;
  async function play(id, title) {                       // a new reader sees the toss first, where they write their name
    if (!state.name) return game.go("toss", { id, title });
    try { await game.open(id); game.go("crease"); } catch (e) { $("[data-note]").textContent = e.message; }
  }
  async function fill() {
    const ours = await api.books().catch(() => []), mine = (await game.mybooks.all()).map(b => ({ ...b, mine: true, leaves: b.pages.length, overs: Math.ceil(b.pages.length / 5), minutes: b.pages.length }));
    if (gone) return; $("[data-shelf]").innerHTML = [...ours, ...mine].map((b, i) => (b.mine ? own : book)(b, i)).join(""); [...$("[data-shelf]").children].forEach((b, i, all) => { b.style.setProperty("--i", i); b.style.setProperty("--n", all.length); });      // the row bends like the seats of a ground
    const inn = game.inn, open = inn && !inn.closed && !inn.done && inn.shots.length ? await api.book(state.current).catch(() => null) : null;
    if (!gone && open?.pages[inn.i]) $("[data-overnight]").innerHTML = overnight({ id: state.current, title: open.title, runs: inn.runs, page: open.pages[inn.i].page, mark: rules.toMark(inn, open) });
  }
  fill();
  /* Results is worth a click only when ten people or more have read each way. Until then the link stays hidden, and it comes back by itself */
  api.stats().then(s => { if (!gone && Math.min(s.cricket?.people || 0, s.quiet?.people || 0) >= 10) $("[data-results]").hidden = false; }).catch(() => {});
  async function takeOff(id) {                           // the book, its score and the guess about it all go
    $("[data-ask]").close(); await api.forgetUpload(id);     // first the server, or a book that is still arriving would come back
    try { await game.mybooks.remove(id); } catch { return void ($("[data-note]").textContent = "The book is still there. Please try again."); }
    guess.forget(id); game.forget(id);
    if (!gone) { $("[data-overnight]").innerHTML = ""; await fill(); $("[data-bring]")?.focus({ preventScroll: true }); }
  }
  function explain(way) {
    const w = WAYS[way], box = $("[data-about]");
    box.innerHTML = `<button type="button" class="shut" data-shut aria-label="Close">${line(`<path d="M6 6l12 12M18 6L6 18"/>`)}</button><div class="picture of-${way}">${w.picture()}</div><div class="tells"><h2 id="way-title">${w.title}</h2><ol>${w.steps.map(t => `<li>${t}</li>`).join("")}</ol><p>${w.note}</p><button type="button" class="btn red" data-${way} autofocus>${w.go}</button></div>`; box.showModal(); box.scrollTop = 0;
  }
  el.onclick = e => {
    if (e.target === $("[data-about]")) return $("[data-about]").close();      // beside it
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.book) play(b.dataset.book, b.dataset.title);
    if (b.dataset.off) { $("[data-ask-name]").textContent = b.dataset.name; $("[data-yes]").dataset.yes = b.dataset.off; $("[data-ask]").showModal(); }
    if ("resolve" in b.dataset) resolve(game);
    if (b.dataset.why) explain(b.dataset.why);
    if ("shut" in b.dataset) $("[data-about]").close();
    if ("keep" in b.dataset) $("[data-ask]").close();
    if (b.dataset.yes) takeOff(b.dataset.yes);
    if ("bring" in b.dataset) game.go("pitch");
    if ("demo" in b.dataset) game.go("demo");
    if ("talk" in b.dataset) game.go("talk");
    if ("fight" in b.dataset) game.go("selection");
    if ("login" in b.dataset) game.go("login");
    if (b.dataset.box) { state.box = b.dataset.box; game.save(); show(); }
    if ("mute" in b.dataset) { state.mute = !state.mute; game.sound.mute(state.mute); game.save(); show(); }
  };
  $("[data-lang]").onchange = e => { state.lang = e.target.value; game.save(); };
  function show() {                                      // the chosen commentator has aria-pressed="true" and the class "white"
    el.querySelectorAll("[data-box]").forEach(b => { b.classList.toggle("white", b.dataset.box === state.box); b.setAttribute("aria-pressed", b.dataset.box === state.box); });
    $("[data-mute]").textContent = state.mute ? "Sound is off" : "Sound is on";
  }
  show();
  return () => { gone = true; el.onclick = null; };
}
