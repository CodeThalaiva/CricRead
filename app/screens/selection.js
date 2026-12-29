import { everyBook, forShow, heard, langs, own as native, read, spoken } from "./talk.js";
import { cartoon, dress } from "../core/cartoon.js";
import { mine as own } from "../core/state.js";
import { care } from "../core/care.js";

/* SELECTION DAY: the books argue about which of them this reader should take home. OWNER: person 1. The server's half is voice/debate.py: it writes every line for these books, this wish and these answers.
   First the reader says who may come: all the books, or some of them. Then five walk in. The host, the Book Specialist, stands below: he opens, asks a question that belongs to the argument, and says why somebody goes home.
   Nobody waits: the question is written while the books talk, and both ways to go on are written while the reader thinks. */
const KEY = () => own("book-cricket-cast2");
const kept = () => { try { return JSON.parse(localStorage.getItem(KEY())) || {}; } catch { return {}; } };
const keep = card => { if (card.plain || !card.seal) return; try { const all = kept(); all[card.id] = card; localStorage.setItem(KEY(), JSON.stringify(Object.fromEntries(Object.entries(all).slice(-80)))); } catch {} };
export const cardOf = b => kept()[b.id] || null;
export async function meet(game, b) { const got = await game.api.show("cast", { books: [forShow(b)] }).catch(() => ({ id: b.id, title: b.title, kind: "", voice: "man" })); if (got.lines) keep(got); return got; }
const wait = ms => new Promise(r => setTimeout(r, ms));

export default function selection(el, game) {
  const { art, api, mic, sound, state } = game, show = (game.show ||= { said: [], lang: spoken(game), asked: "", before: [] }); let gone = false, run = 0, books = [], cards = {}, off = new Set(), filter = "all";
  let here = [], bench = [], review = true, told_ = () => show.said.map(s => s.replace(/[\s.]+$/, "")).join(". "), wish = told_(), said = wish, before = [], used = [], last = [], answer = "", stage = "", asked = null, free = null, coming = null, sides = null, ours = null, learning = null, playing = null;      // coming: the question that is being written. sides: how it goes on after each answer. ours: the host's own short lines in this language. playing: the round that is on, and at which line
  const known = b => cards[b.id] || (cards[b.id] = kept()[b.id]) || null, esc = art.esc, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.innerHTML = `<div class="sel"><style>
    .sel { height: max(100dvh, 560px); display: flex; flex-direction: column; color: #fff; overflow: hidden; position: relative; } .sel [hidden] { display: none !important; } .sel h1 { margin: 0; font: 800 min(8vw, 7.4vh, 64px)/1.02 var(--title); letter-spacing: -.04em; } .sel h1:focus { outline: none; } .sel header { position: relative; z-index: 6; flex: none; }
    .sel .pill { display: inline-block; background: #FFD45E; color: var(--ink); border-radius: 99px; padding: 7px 16px; font: 800 16px/1.2 var(--ui); } .sel .pill.dark { background: #03150dcc; color: #fff; font-weight: 700; }
    /* who may come */
    .sel .gate { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 14px; padding: 6px var(--side) 22px; } .sel .wish { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 22px; } .sel .wish input { flex: 1 1 280px; max-width: 520px; min-width: 0; min-height: 52px; border: 3px solid #03150d; border-radius: 14px; padding: 0 16px; font: 600 18px var(--ui); }
    .sel .chips { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; } .sel .chips button { min-height: 44px; border: 2.5px solid #03150d; border-radius: 12px; background: #ffffff1f; color: #fff; padding: 0 16px; font: 700 16px var(--ui); } .sel .chips [aria-pressed=true] { background: #fff; color: var(--ink); }
    .sel .squad { flex: 1; min-height: 0; overflow-y: auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(158px, 1fr)); align-content: start; gap: 12px; padding: 4px 4px 14px; margin: 0; list-style: none; scrollbar-color: #8FE3BE transparent; }
    .sel .squad button { width: 100%; height: 100%; border: 3px solid #03150d; border-radius: 18px; background: #0F5A3B; color: #fff; padding: 10px 8px 12px; display: grid; justify-items: center; align-content: start; gap: 2px; font: 600 14.5px/1.25 var(--ui); position: relative; } .sel .squad button[aria-pressed=false] { background: #04140d99; } .sel .squad button[aria-pressed=false] > * { opacity: .38; filter: grayscale(.8); }
    .sel .squad b { font: 800 17px/1.15 var(--title); overflow-wrap: anywhere; } .sel .squad em { font-style: normal; color: #FFD45E; font-weight: 700; } .sel .squad svg.toon { height: 132px; width: auto; } .sel .squad .cov { width: 74px; padding: 14px 0; } .sel button:focus-visible { outline: 4px solid #fff; outline-offset: 3px; }
    .sel .foot { flex: none; display: flex; flex-wrap: wrap; align-items: center; gap: 12px 22px; } .sel .foot .btn { margin: 0; }
    /* the ground */
    .sel .ground { flex: 1; min-height: 0; position: relative; display: flex; flex-direction: column; } .sel .grass { position: absolute; inset: auto 0 0; height: 52%; z-index: 0; } .sel .grass svg { width: 100%; height: 100%; display: block; } .sel .seats { position: absolute; inset: 8% 0 auto; height: 50%; opacity: .34; z-index: 0; -webkit-mask-image: linear-gradient(transparent, #000 60%); mask-image: linear-gradient(transparent, #000 60%); }
    .sel .tell { position: relative; z-index: 4; display: flex; flex-wrap: wrap; gap: 8px; padding: 0 var(--side); min-height: 34px; align-items: center; } .sel .tell .voice, .sel .tell [data-voice] { margin-left: auto; }
    .sel .cast { --h: min(340px, 40vh, calc((100vw - 100px - var(--n) * 26px) / var(--n) * 1.16)); position: relative; z-index: 2; flex: 1; min-height: 0; display: flex; justify-content: center; align-items: flex-end; gap: min(26px, 1.4vw); margin: 0; padding: 0 12px 26px; list-style: none; }
    .sel .cast li { flex: none; position: relative; text-align: center; } .sel .cast .who { border: 0; background: none; padding: 0; color: #fff; display: block; } .sel .cast svg.toon { height: var(--h); width: auto; display: block; overflow: visible; transform-origin: 50% 90%; } .sel .cast .name { display: block; max-width: calc(var(--h) * .84); margin: 2px auto 0; font: 800 min(16px, 3.3vw)/1.15 var(--title); color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sel .cast .eyes { transform-box: fill-box; transform-origin: 50% 50%; } .sel .cast .mouth { transform-box: fill-box; transform-origin: 50% 20%; transform: scaleY(calc(1 + var(--v, 0) * 1.1)) scaleX(calc(1 - var(--v, 0) * .16)); }
    .sel .cast .lost svg.toon { filter: grayscale(.7) brightness(.75); } .sel .cast .talks svg.toon { transform: scale(1.08); } .sel .cast .talks { z-index: 3; }
    .sel .bub { position: absolute; z-index: 5; left: 0; top: 0; width: max-content; max-width: min(520px, calc(100vw - 32px)); background: #fff; color: var(--ink); border: 4px solid var(--ink); border-radius: 24px; box-shadow: 0 8px 0 var(--ink); padding: 13px 20px 15px; font: 700 min(23px, 5.2vw)/1.27 var(--ui); overflow-wrap: anywhere; } .sel .bub::after { content: ""; position: absolute; width: 24px; height: 24px; background: #fff; border: solid var(--ink); border-width: 0 4px 4px 0; transform: rotate(45deg); bottom: -16px; left: calc(var(--t, 50px) - 14px); }
    .sel .bub.long { font-size: min(19.5px, 4.7vw); } .sel .bub.long small { font-size: 14.5px; } .sel .bub b { display: block; color: var(--ball); font: 800 15.5px/1.2 var(--title); margin-bottom: 2px; } .sel .bub small { display: block; color: var(--ink-soft); font: 500 15.5px/1.3 var(--ui); margin-top: 3px; }
    .sel .stamp { position: absolute; z-index: 4; left: 50%; top: 34%; transform: translate(-50%, -50%) rotate(-12deg); border: 7px solid #ff5268; color: #ff5268; background: #062417e8; border-radius: 16px; padding: 0 14px 5px; font: 800 calc(var(--h) * .17)/1.05 var(--title); pointer-events: none; }
    /* the bar below: a question, or what they can do while the books talk */
    .sel .low { flex: none; position: relative; z-index: 5; background: #062417; border-top: 5px solid #03150d; padding: 14px var(--side) max(16px, env(safe-area-inset-bottom)); min-height: 104px; display: flex; flex-wrap: wrap; align-items: center; gap: 12px 20px; } .sel .low .q { flex: 1 1 320px; min-width: 0; } .sel .low .q b { display: block; font: 800 min(27px, 5.6vw)/1.16 var(--title); letter-spacing: -.02em; } .sel .low .q small { color: #BFE6D2; font-size: 16px; } .sel .low .btn { margin: 0; } .sel .low .btn.gold { background: #FFD45E; } .sel .low form { display: flex; gap: 8px; flex: 1 1 260px; max-width: 420px; } .sel .low input { flex: 1; min-width: 0; min-height: 50px; border: 0; border-radius: 12px; padding: 0 14px; font: 600 17px var(--ui); } .sel .low .round { width: 60px; height: 60px; min-height: 60px; padding: 0; border-radius: 50%; background: #8FE3BE; } .sel .low .round.on { background: var(--ball); color: #fff; } .sel .low .link { color: #fff; }
    .sel .bench { display: flex; gap: 8px; align-items: center; color: #BFE6D2; font-size: 15px; } .sel .bench button { border: 0; background: none; padding: 0; color: inherit; opacity: .8; } .sel .bench svg.toon { height: 58px; width: auto; display: block; filter: grayscale(.6); } .sel .bench button:hover svg { filter: none; }
    /* the host, and the two answers with the faces of those they help */
    .sel .host { flex: 1 1 380px; min-width: 0; display: flex; align-items: center; gap: 16px; } .sel .host .orb { flex: none; width: 58px; height: 58px; border-radius: 50%; background: radial-gradient(circle at 34% 28%, #ff6a7e, var(--ball) 60%); border: 3px solid #03150d; display: grid; place-items: center; box-shadow: 0 0 0 calc(3px + var(--hv, 0) * 16px) #8FE3BE33, 0 0 0 calc(1px + var(--hv, 0) * 8px) #F9A24E66; transition: box-shadow .08s linear; } .sel .host .orb rect { fill: #fff; } .sel .host .orb path { stroke: #fff; }
    .sel .host p { margin: 0; min-width: 0; } .sel .host b { display: block; font: 800 min(24px, 5vw)/1.28 var(--title); letter-spacing: -.02em; } .sel .host small { display: block; color: #BFE6D2; font-size: 15.5px; line-height: 1.35; white-space: pre-line; margin-top: 3px; } .sel .host i { font: 700 13px/1.2 var(--ui); font-style: normal; color: #FFD45E; }
    .sel .opt { display: grid; justify-items: center; gap: 1px; min-width: 190px; max-width: 280px; border: 3.5px solid #03150d; border-radius: 18px; background: #fff; color: var(--ink); box-shadow: 0 6px 0 #03150d; padding: 9px 16px 7px; font: 800 18px/1.15 var(--title); } .sel .opt:active { transform: translateY(4px); box-shadow: 0 2px 0 #03150d; } .sel .opt .faces { display: flex; height: 42px; margin-top: 3px; } .sel .opt .faces svg.toon { height: 42px; width: auto; } .sel .opt small { font: 600 12.5px/1.2 var(--ui); color: var(--ink-soft); }
    /* the winner */
    .sel .won { position: absolute; inset: 0; z-index: 1; pointer-events: none; background: radial-gradient(50% 62% at 50% 66%, #ffd45e66, transparent); }
    @media (max-width: 760px) { .sel .low { scroll-margin-bottom: 84px; } .sel .host small { font-size: 14px; } .sel { height: auto; min-height: calc(100dvh - 80px); } .sel .ground { min-height: 500px; } .sel .cast { --h: min(300px, 25vh, calc((100vw - 24px) / var(--n) * 1.14)); flex-wrap: wrap; align-content: flex-end; padding-bottom: 14px; gap: 6px 0; } .sel .stamp { border-width: 4px; padding: 0 8px 3px; } .sel .tell .pill.dark { max-width: 74vw; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .sel .low { padding: 14px 16px; } .sel .low .btn { flex: 1 1 40%; } .sel .low .opt { flex: 1 1 40%; min-width: 0; padding: 8px 8px 6px; font-size: 16px; } .sel .host { flex-basis: 100%; gap: 11px; } .sel .host .orb { width: 44px; height: 44px; } .sel .host .orb svg { height: 20px; } .sel .low .round { flex: none; } .sel .squad { overflow: visible; grid-template-columns: repeat(auto-fill, minmax(136px, 1fr)); } .sel .gate { padding: 6px 16px 22px; } .sel .cast .name { font-size: 12.5px; } .sel .tell { padding: 0 16px; } }
    .sel .tongue { display: inline-flex; align-items: center; gap: 9px; font: 600 15.5px/1.2 var(--ui); color: #fff; } .sel .tongue select { width: auto; padding: 0 36px 0 15px; min-height: 44px; border: 3px solid #03150d; border-radius: 13px; background-color: #fff; color: var(--ink); font: 700 16.5px/1.2 "Funnel Display", "Indic", sans-serif; } .sel .tell .tongue span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); } .sel .tell .tongue select { min-height: 38px; border-radius: 99px; font-size: 15px; }
    @media (max-height: 760px) and (min-width: 761px) { .sel .squad svg.toon { height: 104px; } .sel .low { min-height: 84px; padding-top: 10px; padding-bottom: 12px; } .sel .cast { --h: min(230px, 35vh); } .sel .bub { font-size: 19px; } }
  </style><header></header><div data-room></div></div>`;
  const $ = s => el.querySelector(s), room = $("[data-room]"), css = (k, v) => el.firstElementChild.style.setProperty(k, v), rows = n => (innerWidth <= 760 && n > 3 ? 3 : Math.max(1, n));      // a phone has two rows
  room.style.cssText = "flex:1;min-height:0;display:flex;flex-direction:column";
  game.level = v => { const at = $(".talks") || $(".host .orb"); at?.style.setProperty($(".talks") ? "--v" : "--hv", v || 0); };

  /* ---------- who may come ---------- */
  const language = code => api.speaks[code] || new Intl.DisplayNames(["en"], { type: "language" }).of((code || "en").slice(0, 2));
  const kinds = () => { const langs = [...new Set(books.map(b => b.lang || "en-IN"))]; return [["all", "All books", books], ["mine", "My own", books.filter(b => b.mine)], ["ours", "From the shelf", books.filter(b => !b.mine)], ["short", "Short ones", books.filter(b => b.pages <= 30)], ...(langs.length > 1 ? langs.filter(l => books.filter(b => (b.lang || "en-IN") === l).length > 1).map(l => [l, language(l), books.filter(b => (b.lang || "en-IN") === l)]) : [])].filter(([k, , list]) => k === "all" || (list.length && list.length < books.length)); };
  const inn = () => books.filter(b => !off.has(b.id));
  function gate(note = "") {
    room.innerHTML = `<div class="gate"><div class="wish"><h1 class="thick" tabindex="-1">Who may <i>fight for you?</i></h1><input data-wish maxlength="280" value="${esc(wish)}" autocomplete="off" aria-label="What do you feel like reading?" placeholder="What do you feel like? Something funny...">${tongue()}</div>
      <div class="chips" role="group" aria-label="Which books may come"></div><ul class="squad"></ul><div class="foot"><button type="button" class="btn red" data-start>Let them fight</button><span data-note role="status">${esc(note)}</span></div></div>`; tiles();
  }
  function tiles() {
    if (!$(".squad")) return; const list = books; $(".chips").innerHTML = kinds().map(([k, name, some]) => `<button type="button" data-kind="${k}" aria-pressed="${filter === k}">${esc(name)} ${some.length}</button>`).join("");
    $(".squad").innerHTML = list.map(b => { const c = known(b); return `<li><button type="button" data-tile="${esc(b.id)}" aria-pressed="${!off.has(b.id)}">${c ? cartoon(c) : `<span class="cov">${art.cover(b, 200)}</span>`}<b>${esc(b.title)}</b>${c && !c.plain ? `<em>${esc(c.kind)}</em>` : `<em>${b.mine ? "Yours" : ""}</em>`}</button></li>`; }).join(""); count();
  }
  const count = () => { const n = inn().length; $("[data-start]").disabled = n < 2; $("[data-note]").textContent = n < 2 ? "Two books at least, or nobody can argue." : n > 5 ? `${n} books are in. The best five for your wish walk out.` : `${n} books are in.`; };
  async function meetOne(b) { const c = known(b); if (c && !c.plain) return c; try { const got = await api.show("cast", { books: [forShow(b)] }); keep(got); return (cards[b.id] = got); } catch { return (cards[b.id] ||= { id: b.id, title: b.title, kind: "The mystery guest", habit: "says nothing", facts: b.about ? [b.about.slice(0, 200)] : [], suits: "", voice: "man", lines: { boast: "Pick me. My pages still smell new.", jab: "Nice cover. Is there anything inside?", exit: "Fine. I'll be on the shelf.", win: "Page one. Now." }, plain: true }); } }
  /* they get their faces one after the other while the reader is still choosing. Not all of a long shelf: the rest is drawn when it is needed */
  async function sketch() { const todo = [...books.filter(b => !b.mine), ...books.filter(b => b.mine).slice(0, 8)].filter(b => !known(b)); await Promise.all([0, 1, 2].map(async () => { for (let b; !gone && !stage && (b = todo.shift());) { await meetOne(b); if (!gone && !stage) { const at = document.activeElement?.dataset?.tile, t = [...el.querySelectorAll("[data-tile]")].find(x => x.dataset.tile === b.id); if (t) { t.querySelector(".cov")?.replaceWith(document.createRange().createContextualFragment(cartoon(cards[b.id]))); if (!cards[b.id].plain) t.querySelector("em").textContent = cards[b.id].kind; } if (at) [...el.querySelectorAll("[data-tile]")].find(x => x.dataset.tile === at)?.focus(); } } })); }

  /* ---------- the language ---------- */
  const tongue = () => `<label class="tongue"><span>They speak</span><select data-tongue aria-label="The language the books speak">${langs(game).map(c => `<option value="${c}"${c === show.lang ? " selected" : ""}>${native(game, c)}</option>`).join("")}</select></label>`;
  const learn = () => { const lang = show.lang; ours = null; learning = api.showHello(lang).then(h => { if (lang === show.lang) ours = h; }, () => {}); };
  /* asked_in: they have asked for it in another language than this one, so that one doesn't pull us back */
  function turnTo(lang, asked_in = "") {
    show.asked = asked_in; if (lang === show.lang || !api.speaks[lang]) return false; show.lang = lang; state.talks = lang; game.save(); learn(); sides = null; el.querySelectorAll("[data-tongue]").forEach(s => { s.value = lang; }); return true;
  }
  /* In the middle of everything the books go on in another language. The rest of the round is said again, and it starts with the line that they didn't understand. Or the question is asked again */
  async function goOn() {
    if (!stage || stage === "end") return; const my = ++run, was = asked, left = playing ? playing.lines.slice(playing.at) : []; sides = coming = null; sound.hush(.1); quiet(); host("...", "", "");
    const tickets = was ? [was.voice] : left.map(l => l.voice), rest = !was?.final && tickets.length && tickets.every(Boolean) ? send("again", { cards: here, out: last, tickets }).catch(() => null) : null;
    await learning; if (my !== run || gone) return; if (ours) { const l = ours.turn, audio = await api.showVoice(l.voice); if (my !== run || gone) return; host(l.show, l.en, ""); await sound.say({ ...l, audio }); if (my !== run || gone) return; }
    if (was?.final) return pick(); const got = await rest; if (my !== run || gone) return;
    if (was) { const q = got?.ask ? { ...got.ask, for: got.ask.for || was.for } : was; think(q, []); return question(q, my, true); }
    got?.lines ? play(got.lines, my) : next(my);
  }

  /* ---------- the ground ---------- */
  function ground() {
    room.innerHTML = `<div class="ground"><div class="seats"><svg width="100%" height="100%" viewBox="0 0 1440 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${art.crowd({ wild: 0, seed: 11 })}</svg></div><div class="grass"><svg viewBox="0 0 1440 470" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60Q720 10 1440 60V470H0Z" fill="#2BA76F" stroke="#07301F" stroke-width="6"/><path d="M430 470L560 36H880L1010 470Z" fill="#E9D9A6" opacity=".5"/></svg></div>
      <div class="tell"><span class="pill" data-round></span>${wish ? `<span class="pill dark">You want: ${esc(wish.length > 60 ? wish.slice(0, 58) + "…" : wish)}</span>` : ""}${tongue()}<span data-voice="Speaking"></span></div><ul class="cast"></ul><div class="bub" hidden aria-live="polite"></div></div><div class="low"></div>`; scrollTo(0, 0); stand();
  }
  function stand(news = here) {
    css("--n", rows(here.length)); $(".cast").innerHTML = here.map(c => `<li data-id="${esc(c.id)}"><button type="button" class="who" data-prove="${esc(c.id)}" title="Ask for one true thing">${cartoon(c)}<span class="name">${esc(c.kind)}</span></button></li>`).join("");
    if (!calm) news.forEach((c, i) => at(c.id)?.animate({ transform: ["translateY(120%) rotate(-8deg)", "translateY(-12%) rotate(4deg)", "none"], opacity: [0, 1, 1] }, { duration: 520, delay: i * 130, fill: "backwards", easing: "cubic-bezier(.2,1.2,.4,1)" }));
  }
  const at = id => [...el.querySelectorAll(".cast li")].find(li => li.dataset.id === id), nameOf = id => id === HOST ? "HOST" : [...here, ...bench, ...last].find(c => c.id === id)?.title || "";
  const round = text => { $("[data-round]").textContent = text; };
  const benchHtml = () => (review && bench.length && here.length > 1 && stage !== "end" && asked && !asked.final ? `<div class="bench"><span>One review:</span>${bench.map(c => `<button type="button" data-back="${esc(c.id)}" aria-label="Bring ${esc(c.title)} back">${cartoon(c)}</button>`).join("")}</div>` : "");

  function bubble(line, tag) {
    const li = at(line.id), b = $(".bub"); el.querySelectorAll(".talks").forEach(x => { x.classList.remove("talks"); x.style.removeProperty("--v"); }); if (!li) return void (b.hidden = true); li.classList.add("talks");
    b.innerHTML = `<b>${esc(tag || nameOf(line.id))}</b>${esc(line.show)}${line.en ? `<small>${esc(line.en)}</small>` : ""}`; b.classList.toggle("long", line.show.length > 90); b.hidden = false; const wide = $(".ground").offsetWidth, top = $(".cast").offsetTop + li.offsetTop, w = b.offsetWidth, x = li.offsetLeft + li.offsetWidth * .43, left = Math.max(12, Math.min(wide - w - 12, x - w * .42));      // where it stands, also while it is still jumping in
    b.style.left = left + "px"; b.style.top = Math.max(38, top - b.offsetHeight - 12) + "px"; b.style.setProperty("--t", Math.max(34, Math.min(w - 34, x - left)) + "px"); if (!calm) { b.animate({ transform: ["scale(.7)", "none"], opacity: [0, 1] }, { duration: 160, easing: "cubic-bezier(.2,1.5,.4,1)" }); li.querySelector("svg").animate({ transform: ["none", "translateY(-14px) rotate(3deg)", "none"] }, { duration: 320 }); }
    return Math.max(-.6, Math.min(.6, (x / wide - .5) * 1.4));
  }
  const quiet = () => { $(".bub") && ($(".bub").hidden = true); el.querySelectorAll(".talks").forEach(x => x.classList.remove("talks")); };
  const HOST = "host", low = html => { $(".low").innerHTML = html + benchHtml(); };
  /* what the host says stands below, beside his microphone */
  const host = (show, en = "", more = "") => low(`<div class="host" aria-live="polite"><span class="orb" aria-hidden="true">${art.mic(26)}</span><p><i>Book Specialist</i><b>${esc(show)}</b>${en ? `<small>${esc(en)}</small>` : ""}</p></div>${more}`);
  const phone = () => innerWidth <= 760;
  /* the breath between two people: nobody is in a hurry, somebody who has to think or who is hurt takes longer, and after the host it is quiet for a moment */
  const breath = (next, now) => wait(!next ? 400 : now?.id === HOST || next.id === HOST ? 550 : ["slow_start", "grudging", "hurt", "soft"].includes(next.mood) ? 600 + Math.random() * 200 : 280 + Math.random() * 260);
  /* A round of lines. Once in a round somebody can't wait and speaks into the end of the other one.
     The voices are on the way already, and a line whose voice is late is only read */
  async function perform(lines, my) {
    const voices = lines.map(l => (l.voice ? api.showVoice(l.voice) : Promise.resolve(null))), outs = new Set(last.map(c => c.id)), lastOf = {}; lines.forEach((l, i) => { lastOf[l.id] = i; }); let stamped = !outs.size; if (lines[0]?.id !== HOST && !$(".low [data-skip]")) host("Listen to them.", "Tap a book, and it must tell you one true thing.", barge());
    for (const [i, l] of lines.entries()) {
      playing = { lines, at: i }; if (!stamped && l.id !== HOST) { stamped = true; quiet(); stamp(); await wait(calm ? 300 : 800); if (my !== run || gone) return false; }      // first the reason, then the stamp
      const next = lines[i + 1], audio = await Promise.race([voices[i], wait(i ? 3000 : 6000)]); if (my !== run || gone) return false;
      let seat = 0; if (l.id === HOST) { quiet(); host(l.show, l.en, barge()); } else seat = bubble(l); before.push(`${l.id === HOST ? "HOST" : nameOf(l.id)}: ${l.en || l.show}`); if (l.tale) used.push(l.tale.slice(0, 280)); if (seat === undefined) continue;
      const cut = next?.cuts && next.id !== HOST && !outs.has(l.id); if (cut) await Promise.race([voices[i + 1], wait(1500)]); await sound.say({ ...l, audio }, seat, cut ? .15 + Math.random() * .2 : 0); if (my !== run || gone) return false;
      if (!cut) await breath(next, l); if (my !== run || gone) return false;
      if (outs.has(l.id) && lastOf[l.id] === i) { await leave(l.id); if (my !== run || gone) return false; }
    }
    if (!stamped) { stamp(); await wait(700); } quiet(); return my === run && !gone;
  }
  function stamp() { last.forEach((c, i) => { const li = at(c.id); if (!li || li.querySelector(".stamp")) return; li.insertAdjacentHTML("beforeend", `<span class="stamp">OUT!</span>`); if (!calm) li.lastElementChild.animate({ transform: ["translate(-50%,-50%) rotate(-12deg) scale(3)", "translate(-50%,-50%) rotate(-12deg) scale(1)"], opacity: [0, 1] }, { duration: 190, delay: i * 220, fill: "backwards", easing: "ease-in" }); }); if (last.length) { sound.play("thud"); sound.play("groan", .6); } }
  const slim = ({ look, told, ...c }) => c;      // the server knows its own cards again by their seal, so nothing else may change
  /* everything goes to the server here. A card from another day has to be made again, once */
  async function send(what, ctx) {
    const data = () => ({ lang: show.lang, wish: wish.slice(0, 500), name: state.name || "", ...ctx, ...(ctx.cards ? { cards: ctx.cards.map(slim) } : {}), ...(ctx.out ? { out: ctx.out.map(slim) } : {}) });
    try { return await api.show(what, data()); } catch (e) {
      if (e.status !== 409) throw e; try { localStorage.removeItem(KEY()); } catch {} for (const c of [...here, ...last]) { const b = books.find(b => b.id === c.id); if (b) { delete cards[c.id]; Object.assign(c, await meetOne(b), { look: c.look }); } } return api.show(what, data());
    }
  }
  const act = (more = {}) => send("act", { stage, answer: answer.slice(-560), cards: here, out: last, before: before.slice(-18).map(b => b.slice(0, 280)), used: used.slice(-30), ...more });
  const ask = lines => send("ask", { cards: here, before: [...before, ...lines.map(l => `${l.id === HOST ? "HOST" : nameOf(l.id)}: ${l.en || l.show}`)].slice(-18).map(b => b.slice(0, 280)) }).catch(() => null);

  async function leave(id) {
    const li = at(id); if (!li) return; if (!calm) await li.animate({ transform: ["none", "translateY(-30px) rotate(-12deg)", "translate(-60px, 130%) rotate(-70deg)"], opacity: [1, 1, 0] }, { duration: 520, easing: "ease-in", fill: "forwards" }).finished.catch(() => {});
    li.remove(); css("--n", rows(el.querySelectorAll(".cast li").length));
  }

  /* Something is really wrong. Then nobody fights and nobody laughs */
  function kind(r) { run++; sound.hush(.5); quiet_(); stage = ""; asked = null; wish = ""; const l = game.line("presenter_serious"); gate(); $("[data-note]").textContent = l.en || l.show; if (r.help) care(game, r.lang || "en-IN"); }
  const quiet_ = () => { try { mic.stop(); } catch {} };
  async function start() {
    wish = $("[data-wish]").value.trim().slice(0, 280); if (wish && wish !== told_()) show.said = [wish]; said = wish; before = []; used = []; bench = []; last = []; review = true; answer = ""; sides = coming = null; const my = ++run, all = inn(); stage = "open"; sound.play("dhol", .7); sound.ground(.22);
    $("[data-start]").disabled = true; $("[data-note]").textContent = "They are pushing each other at the door..."; let ids = all.map(b => b.id);
    if (all.length > 5 || wish && api.live) try { const r = await api.show("rank", { wish, books: all.map(b => ({ ...forShow(b), text: b.mine ? b.text.slice(0, 500) : "" })), most: 5 }); if (r.verdict === "serious") return my === run && !gone && kind(r); ids = r.ids; } catch { ids = ids.sort(() => Math.random() - .5).slice(0, 5); }
    if (my !== run || gone) return; const five = await Promise.all(ids.map(id => meetOne(all.find(b => b.id === id)))); if (my !== run || gone) return;
    here = dress(five); if (here.length === 2) stage = "final"; ground(); sound.play("roar", .6); next(my, {}, true);
  }
  /* one round: they argue, then the question. first: the host opens, while the first lines are being written */
  async function next(my, more = {}, first = false, written = null) {
    last = last.filter(c => at(c.id)); asked = sides = coming = null; round(stage === "final" ? "The super over" : stage === "open" ? `${here.length} books, one reader` : `${here.length} are left`);
    if (stage === "final") sound.play("heart", .8); if (!first) host("Hmm...", "", ""); const soon = written || act(more); soon.catch(() => {});
    if (first) { host(`${here.length} books, and only one goes home with you.`, "", barge()); const hello = await send("intro", { cards: here }).catch(() => null); if (my !== run || gone) return; if (hello) { const l = hello.line, audio = await api.showVoice(l.voice); if (my !== run || gone) return; host(l.show, l.en, barge()); await sound.say({ ...l, audio }); if (my !== run || gone) return; } }
    let r; try { r = await soon; } catch { r = null; } if (my !== run || gone) return; if (!r) return trouble(my);
    play(r.lines, my);
  }
  async function play(lines, my) {
    if (stage !== "final") { coming = ask(lines); coming.then(q => { if (my === run && !gone) think(q, lines); }); }
    if (!(await perform(lines, my))) return; playing = null; for (const c of last) if (at(c.id)) await leave(c.id); if (my !== run || gone) return; last = []; stage === "final" ? pick() : question(await coming, my);
  }
  /* how it goes on after each of the two answers, written while they listen and choose */
  function think(q, lines) {
    if (!q?.for || !api.live) return; const talk = [...before, ...lines.map(l => `${l.id === HOST ? "HOST" : nameOf(l.id)}: ${l.en || l.show}`), "Question: " + q.q_en], told = [...used, ...lines.map(l => l.tale || "").filter(Boolean)], now = here, n = stay(); sides = {};
    for (const k of ["a", "b"]) sides[k] = (async () => {
      const heard = more(q, q[k + "_en"]), { ids } = await send("leave", { cards: now, said: `${said}. ${q.q_en} ${q[k + "_en"]}`.slice(-560), stay: n, side: q.for[k] }), out = now.filter(c => ids.includes(c.id)), left = now.filter(c => !ids.includes(c.id));
      return { ids, act: await act({ stage: left.length > 2 ? "middle" : "final", cards: left, out, answer: heard.slice(-560), before: [...talk, "Reader: " + q[k + "_en"]].slice(-18).map(b => b.slice(0, 280)), used: told.slice(-30), fewer: 1 }) };
    })().catch(() => null);
  }
  const more = (q, words) => `${answer} Asked "${q.q_en}", they said: "${words}".`.trim();
  const barge = () => `<button type="button" class="btn" data-barge>${mic.ok ? art.mic(24) : ""}Interrupt them</button><button type="button" class="link" data-skip>Skip ahead</button>`;
  function trouble(my) { low(`<div class="q"><b>The books have lost their voices.</b><small>We can't reach the server.</small></div><button type="button" class="btn red" data-again>Try again</button><button type="button" class="btn" data-home>Back to the shelf</button>`); free = () => next(my); }

  const typing = (label, hint) => (mic.ok ? `<button type="button" class="btn round" data-hear aria-label="${label}">${art.mic(30)}</button>` : `<form data-say><input name="said" maxlength="200" autocomplete="off" aria-label="${label}" placeholder="${hint}"><button type="submit" class="btn">Send</button></form>`);
  async function question(q, my, again = false) {
    if (my !== run || gone) return; asked = q || { q: "What do you do when nobody is watching?", a: "Something silly", b: "Sleep" }; for (const k of ["q", "a", "b"]) asked[k + "_en"] ||= asked[k]; if (!again) before.push("Question: " + asked.q_en); options();
    if (asked.voice) { const audio = await api.showVoice(asked.voice); if (my === run && !gone && asked === q) sound.say({ show: `${asked.sum || ""} ${asked.q}`, audio }); }
  }
  /* both answers, with the faces of those who stay with it. So everybody sees what they are deciding */
  function options() {
    const faces = k => { const some = here.filter(c => asked.for?.[k]?.includes(c.id)); return some.length ? `<span class="faces" aria-hidden="true">${some.map(c => cartoon(c)).join("")}</span><small>good for ${some.length === 1 ? "this one" : "these"}</small>` : ""; };
    host(asked.q, (asked.q_en !== asked.q && asked.sum_en ? [(phone() ? "" : asked.sum + "\n") + asked.sum_en, asked.q_en] : [asked.sum, asked.q_en !== asked.q ? asked.q_en : ""]).concat(`Your answer sends ${here.length - stay() === 1 ? "one of them" : "two of them"} home.`).filter(Boolean).join(" "), `<button type="button" class="opt" data-answer="a">${esc(asked.a)}${faces("a")}</button><button type="button" class="opt" data-answer="b">${esc(asked.b)}${faces("b")}</button>${typing("Say your own answer", "Or your own answer")}`);
    if (phone()) $(".low").scrollIntoView({ block: "end", behavior: calm ? "auto" : "smooth" });      // both answers have to be seen
  }
  const stay = () => (here.length > 3 ? 3 : here.length > 2 ? 2 : 1);
  async function decide(words, wordsEn, side) {
    const my = ++run, q = asked, ready = side && sides?.[side]; if (!q) return; asked = null; sound.hush(.1); sound.ground(.22); answer = more(q, wordsEn); said = `${said}. ${q.q_en} ${wordsEn}`.slice(-560); show.said.push(wordsEn); before.push(`Reader: ${wordsEn}`); host(`“${words}”`, "", ""); sound.play("heart", .6); if (!ready && ours) { const h = ours.hmm[Math.floor(Math.random() * ours.hmm.length)]; api.showVoice(h.voice).then(audio => { if (audio && my === run && !gone) sound.say({ ...h, audio }); }); }
    let got = null, ids; try { [got] = await Promise.all([ready, wait(500)]); ids = got?.ids || (await send("leave", { cards: here, said, stay: stay(), side: q.for?.[side] || [] })).ids; } catch { ids = here.slice(stay()).map(c => c.id); } if (my !== run || gone) return;
    last = here.filter(c => ids.includes(c.id)); here = here.filter(c => !ids.includes(c.id)); stage = here.length > 2 ? "middle" : "final"; bench = [...bench, ...last]; next(my, {}, false, got?.act ? Promise.resolve(got.act) : null);
  }
  /* the last choice. What each of them would say as the winner is written now, so that the joy comes at once */
  function pick() {
    asked = { final: true }; const [x, y] = here; round("The super over"); host(ours?.who.show || "So, who comes home with you?", [ours?.who.en, mic.ok ? "Tap one, or say why." : "Tap one."].filter(Boolean).join(" "), `<button type="button" class="btn red" data-win="${esc(x.id)}">${esc(x.title)}</button><button type="button" class="btn" data-win="${esc(y.id)}">${esc(y.title)}</button>${typing("Say who wins", "Or tell them why")}`);
    sides = api.live ? Object.fromEntries(here.map(c => [c.id, act({ stage: "end", win: c.id, cards: [c], out: here.filter(o => o !== c), fewer: 1 }).catch(() => null)])) : null;
    if (ours) { const now = asked; api.showVoice(ours.who.voice).then(audio => { if (audio && asked === now && !gone) sound.say({ ...ours.who, audio }); }); }
  }
  async function wins(id) {
    const my = ++run, soon = sides?.[id]; sound.hush(.1); asked = null; stage = "end"; const best = here.find(c => c.id === id), lost = here.filter(c => c !== best); round("Not out!"); sound.play("roar"); sound.play("clap", .7); $(".ground").insertAdjacentHTML("afterbegin", `<div class="won"></div>`); lost.forEach(c => at(c.id)?.classList.add("lost")); const book = books.find(b => b.id === id);
    const buttons = `<button type="button" class="btn red" data-read="${esc(id)}">Start reading</button><button type="button" class="btn" data-anew>Another fight</button><span data-note role="alert"></span>`; host(best.title, best.pitch || best.facts?.[0] || book?.about || "The last book standing.", buttons);
    last = []; let r = await soon; if (my !== run || gone) return; if (!r) { here = [best]; try { r = await act({ stage: "end", win: id, out: lost }); } catch { r = { lines: [{ id, show: best.lines.win, en: "" }] }; } } if (my !== run || gone) return;
    const voices = r.lines.map(l => (l.voice ? api.showVoice(l.voice) : null)); here = [best, ...lost];
    for (const [i, l] of r.lines.entries()) {
      const audio = await Promise.race([voices[i], wait(4500)]); if (my !== run || gone) return; let seat = 0; if (l.id === HOST) { quiet(); host(l.show, l.en, buttons); } else seat = bubble(l) ?? 0; await sound.say({ ...l, audio }, seat); if (my !== run || gone) return; await breath(r.lines[i + 1], l);
      if (l.id !== id && l.id !== HOST) { quiet(); await leave(l.id); here = [best]; }
    }
    quiet(); for (const c of lost) if (at(c.id)) await leave(c.id); here = [best];
  }

  /* the reader speaks: an answer, or something shouted in the middle of it */
  /* "Interrupt them": they fall silent at once, the page says when the microphone is on, and nobody goes on before the reader has spoken or let them */
  const cutBtn = (what, text, red) => `<button type="button" class="${red === null ? "link" : "btn" + (red ? " red" : "")}" ${what}>${text}</button>`, asks_ = (b, small, buttons) => low(`<div class="q" aria-live="polite"><b>${b}</b><small>${small}</small></div>${buttons}`);
  async function shout() {
    const my = ++run, old = () => my !== run || gone; let spoke = 0, audio, r = null; sound.hush(.08); quiet(); asks_("One moment...", "Turning the microphone on. If your browser asks, press Allow.", cutBtn("data-skip", "Skip ahead", null));
    const again = small => asks_("They are waiting for you.", small, cutBtn("data-barge", `${art.mic(22)}Speak`, true) + cutBtn("data-go-on", "Let them go on"));
    try { audio = await mic.listen({ quiet: 1700, max: 20000, skip: 450, patience: 8000, onLevel: v => { spoke = Math.max(spoke, v); el.querySelector(".low .bars")?.style.setProperty("--v", v); }, onOpen: () => { if (!old()) asks_("Mic is on. Speak now.", `They have stopped talking and are listening to you. ${art.bars()}`, cutBtn("data-heard-all", `${art.stop(18)}I'm done speaking`, true) + cutBtn("data-go-on", "Never mind", null)); } }); }
    catch { if (!old()) again("The microphone is blocked. Allow it next to the address, then press Speak."); return; }
    if (old()) return; if (spoke < .08) return again("I didn't hear anything. Come a little closer and try again."); asks_("Mic is off.", "Sarvam is listening to what you said...", "");
    try { r = await hears({}, audio); } catch (e) { console.warn("nothing heard", e.message); } if (old()) return;
    r?.heard ? told(r.heard, heard(r), r) : again("I couldn't make out the words. Please say it once more.");
  }
  async function hear(button) {
    if (button.classList.contains("on")) return mic.done(); const my = ++run, was = asked; sound.hush(.1); quiet(); button.classList.add("on"); button.setAttribute("aria-label", "That's all"); const small = $(".low small"); if (small) small.textContent = "Sarvam is listening..."; let most = 0, audio;
    try { audio = await mic.listen({ quiet: 1500, skip: 300, patience: 9000, onLevel: v => { most = Math.max(most, v); button.style.boxShadow = `0 0 0 ${(4 + v * 22).toFixed(0)}px #8FE3BE55`; } }); } catch { if (my !== run || gone) return; button.classList.remove("on"); if (small) small.textContent = "I can't hear you. Allow the microphone, or tap an answer."; return was ? 0 : next(my); }
    if (my !== run || gone) return; button.classList.remove("on"); button.style.boxShadow = ""; if (small) small.textContent = "Just a second..."; let r = null; if (most >= .08) try { r = await hears({}, audio); } catch {} if (my !== run || gone) return;
    if (!r?.heard) { if (!was) return next(my); if (small) small.textContent = "I didn't hear anything. Try again, or tap an answer."; return; } told(r.heard, heard(r), r);
  }
  /* what they said, and in which language it goes on */
  const hears = (more, audio) => { const names = here.map(c => c.title.slice(0, 60)); return api.live ? api.show("heard", { lang: show.lang, asked_in: show.asked, names, ...more }, audio) : api.hear({ lang: show.lang, names }, audio); };
  async function typed(words) { sound.hush(.1); const my = ++run; let r = null; if (api.live) try { r = await hears({ said: words }); } catch {} if (my === run && !gone) told(words, r ? heard(r) : words, r); }
  async function told(words, en, r) {
    if (r?.verdict === "serious") return kind(r);
    if (r?.lang) turnTo(r.lang, r.asked_in); if (r?.only) return goOn();
    if (asked?.final) { const low_ = words.toLowerCase(), named = here.filter(c => [c.title, c.kind].some(t => t.toLowerCase().split(/\s+/).some(w => w.length > 3 && low_.includes(w)))); if (named.length === 1) return wins(named[0].id); const my = ++run; try { const { ids } = await send("leave", { cards: here, said: en, stay: 1 }); if (my === run && !gone) wins(here.find(c => !ids.includes(c.id)).id); } catch {} return; }
    if (asked) return decide(words, en); const my = ++run; before.push("Reader shouts: " + en); said = `${said}. ${en}`.slice(-560); host(`“${words}”`, "They heard you.", ""); next(my, { said: en.slice(0, 280) });
  }
  function prove(id) { const c = here.find(c => c.id === id); if (!c) return; const facts = c.tales?.length ? c.tales.map(t => t.en) : c.facts?.length ? c.facts : [c.suits || c.kind]; c.told = (c.told ?? -1) + 1; const was = asked; if (!was) run++; sound.hush(.1); const tag = `${c.title}, and this is true`; bubble({ id, show: facts[c.told % facts.length] }, tag); el.querySelector(".talks")?.classList.remove("talks"); if (api.live && c.seal) { const mine = run, n = c.told; send("prove", { cards: [c], number: n }).then(async ({ line }) => { const audio = await api.showVoice(line.voice); if (mine !== run || gone || c.told !== n || $(".bub").hidden) return; const seat = bubble(line, tag); sound.say({ ...line, audio }, seat ?? 0); }, () => {}); } if (!was && stage !== "end") host("That really is in the book.", "Shall they go on?", `<button type="button" class="btn red" data-on>Go on</button>`); }
  function back(id) { const c = bench.find(c => c.id === id); if (!c || !review || !asked || asked.final) return; review = false; bench = bench.filter(x => x !== c); here = [...here, c]; sides = null; if (asked.for?.a) asked.for.a = [...asked.for.a, c.id]; sound.play("bell", .7); stand([c]); bubble({ id, show: c.lines.boast }, `${c.title}, not out after all`); options(); }

  el.oninput = e => { if ("wish" in e.target.dataset) wish = e.target.value; };
  el.onsubmit = e => { e.preventDefault(); const f = e.target.said, words = f.value.trim(); if (words) typed(words); };
  el.onchange = e => { if ("tongue" in e.target.dataset && turnTo(e.target.value)) goOn(); };
  el.onclick = e => {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset; if ("home" in d) return game.go("home");
    if (d.kind) { filter = d.kind; const some = new Set(kinds().find(k => k[0] === filter)[2].map(x => x.id)); off = new Set(books.filter(x => !some.has(x.id)).map(x => x.id)); tiles(); [...el.querySelectorAll("[data-kind]")].find(x => x.dataset.kind === filter)?.focus(); }
    if (d.tile) { off.has(d.tile) ? off.delete(d.tile) : off.add(d.tile); filter = off.size ? "" : "all"; b.setAttribute("aria-pressed", !off.has(d.tile)); el.querySelectorAll("[data-kind]").forEach(x => x.setAttribute("aria-pressed", x.dataset.kind === filter)); count(); }
    if ("start" in d) start(); if (d.answer && asked) decide(asked[d.answer], asked[d.answer + "_en"], d.answer); if (d.win) wins(d.win); if ("hear" in d) hear(b); if (d.prove && stage !== "end") prove(d.prove); if (d.back) back(d.back);
    if ("on" in d) next(++run); if ("again" in d) free?.(); if ("anew" in d) { run++; stage = ""; asked = null; sound.hush(.2); gate(); }
    if ("heardAll" in d) return mic.done(); if ("goOn" in d) { mic.stop(); next(++run); return; }
    if ("barge" in d) { if (mic.ok) return shout(); run++; sound.hush(.1); quiet(); low(`<div class="q"><b>They are quiet. Say it.</b></div>${typing("What do you want to tell them?", "Devdas, stop crying!")}`); $(".low input").focus(); }
    if ("skip" in d) { mic.stop(); sound.hush(.1); skipping(); }
    if (d.read) read(game, books.find(x => x.id === d.read), text => { $("[data-note]").textContent = text; });
  };
  /* straight to the next question, without the rest of the quarrel */
  async function skipping() { const my = ++run, q = coming; quiet(); for (const c of last) await leave(c.id); last = []; if (my !== run || gone) return; if (stage === "final") return pick(); host(ours?.skip.show || "All right, all right.", ours ? ours.skip.en : "One question then.", ""); question(await (q || ask([])), my); }

  if (api.live) learn(); gate("The books are getting ready."); everyBook(game).then(all => { if (gone) return; books = all; tiles(); sketch(); });
  return () => { gone = true; run++; el.onclick = el.onsubmit = el.oninput = el.onchange = null; sound.hush(.2); };
}
