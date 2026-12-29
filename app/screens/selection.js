import { everyBook, forShow, heard, read } from "./talk.js";
import { cartoon, dress } from "../core/cartoon.js";
import { mine as own } from "../core/state.js";

/* SELECTION DAY: the books argue about who gets read. OWNER: person 1. The server's half is voice/show.py: it writes every line for these books, this wish and these answers.
   First the reader says who may come: all the books, or some of them. Then five walk in, two rounds with a silly question, a super over, and one is left. */
const KEY = () => own("book-cricket-cast");
const kept = () => { try { return JSON.parse(localStorage.getItem(KEY())) || {}; } catch { return {}; } };
const keep = card => { if (card.plain) return; try { const all = kept(); all[card.id] = card; localStorage.setItem(KEY(), JSON.stringify(Object.fromEntries(Object.entries(all).slice(-80)))); } catch {} };
export const cardOf = b => kept()[b.id] || null;
export async function meet(game, b) { const got = await game.api.show("cast", { books: [forShow(b)] }).catch(() => ({ id: b.id, title: b.title, kind: "", voice: "man" })); if (got.lines) keep(got); return got; }
const wait = ms => new Promise(r => setTimeout(r, ms));

export default function selection(el, game) {
  const { art, api, mic, sound, state } = game, show = (game.show ||= { said: [], lang: state.lang, before: [] }); let gone = false, run = 0, books = [], cards = {}, off = new Set(), filter = "all";
  let here = [], bench = [], review = true, wish = show.said.join(". "), said = wish, before = [], last = [], answer = "", stage = "", asked = null, free = null;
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
    .sel .cast .talks svg.toon { transform: scale(1.08); } .sel .cast .talks { z-index: 3; }
    .sel .bub { position: absolute; z-index: 5; left: 0; top: 0; width: max-content; max-width: min(520px, calc(100vw - 32px)); background: #fff; color: var(--ink); border: 4px solid var(--ink); border-radius: 24px; box-shadow: 0 8px 0 var(--ink); padding: 13px 20px 15px; font: 700 min(23px, 5.2vw)/1.27 var(--ui); overflow-wrap: anywhere; } .sel .bub::after { content: ""; position: absolute; width: 24px; height: 24px; background: #fff; border: solid var(--ink); border-width: 0 4px 4px 0; transform: rotate(45deg); bottom: -16px; left: calc(var(--t, 50px) - 14px); }
    .sel .bub b { display: block; color: var(--ball); font: 800 15.5px/1.2 var(--title); margin-bottom: 2px; } .sel .bub small { display: block; color: var(--ink-soft); font: 500 15.5px/1.3 var(--ui); margin-top: 3px; }
    .sel .stamp { position: absolute; z-index: 4; left: 50%; top: 34%; transform: translate(-50%, -50%) rotate(-12deg); border: 7px solid #ff5268; color: #ff5268; background: #062417e8; border-radius: 16px; padding: 0 14px 5px; font: 800 calc(var(--h) * .17)/1.05 var(--title); pointer-events: none; }
    /* the bar below: a question, or what they can do while the books talk */
    .sel .low { flex: none; position: relative; z-index: 5; background: #062417; border-top: 5px solid #03150d; padding: 14px var(--side) max(16px, env(safe-area-inset-bottom)); min-height: 104px; display: flex; flex-wrap: wrap; align-items: center; gap: 12px 20px; } .sel .low .q { flex: 1 1 320px; min-width: 0; } .sel .low .q b { display: block; font: 800 min(27px, 5.6vw)/1.16 var(--title); letter-spacing: -.02em; } .sel .low .q small { color: #BFE6D2; font-size: 16px; } .sel .low .btn { margin: 0; } .sel .low .btn.gold { background: #FFD45E; } .sel .low form { display: flex; gap: 8px; flex: 1 1 260px; max-width: 420px; } .sel .low input { flex: 1; min-width: 0; min-height: 50px; border: 0; border-radius: 12px; padding: 0 14px; font: 600 17px var(--ui); } .sel .low .round { width: 60px; height: 60px; min-height: 60px; padding: 0; border-radius: 50%; background: #8FE3BE; } .sel .low .round.on { background: var(--ball); color: #fff; } .sel .low .link { color: #fff; }
    .sel .bench { display: flex; gap: 8px; align-items: center; color: #BFE6D2; font-size: 15px; } .sel .bench button { border: 0; background: none; padding: 0; color: inherit; opacity: .8; } .sel .bench svg.toon { height: 58px; width: auto; display: block; filter: grayscale(.6); } .sel .bench button:hover svg { filter: none; }
    /* the winner */
    .sel .won { position: absolute; inset: 0; z-index: 1; pointer-events: none; background: radial-gradient(50% 62% at 50% 66%, #ffd45e66, transparent); }
    @media (max-width: 760px) { .sel { height: auto; min-height: calc(100dvh - 80px); } .sel .ground { min-height: 500px; } .sel .cast { --h: min(300px, 25vh, calc((100vw - 24px) / var(--n) * 1.14)); flex-wrap: wrap; align-content: flex-end; padding-bottom: 14px; gap: 6px 0; } .sel .stamp { border-width: 4px; padding: 0 8px 3px; } .sel .tell .pill.dark { max-width: 74vw; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .sel .low { padding: 14px 16px; } .sel .low .btn { flex: 1 1 40%; } .sel .low .round { flex: none; } .sel .squad { overflow: visible; grid-template-columns: repeat(auto-fill, minmax(136px, 1fr)); } .sel .gate { padding: 6px 16px 22px; } .sel .cast .name { font-size: 12.5px; } .sel .tell { padding: 0 16px; } }
    @media (max-height: 760px) and (min-width: 761px) { .sel .squad svg.toon { height: 104px; } .sel .low { min-height: 84px; padding-top: 10px; padding-bottom: 12px; } .sel .cast { --h: min(230px, 35vh); } .sel .bub { font-size: 19px; } }
  </style><header></header><div data-room></div></div>`;
  const $ = s => el.querySelector(s), room = $("[data-room]"), css = (k, v) => el.firstElementChild.style.setProperty(k, v), rows = n => (innerWidth <= 760 && n > 3 ? 3 : Math.max(1, n));      // a phone has two rows
  room.style.cssText = "flex:1;min-height:0;display:flex;flex-direction:column";
  game.level = v => { $(".talks")?.style.setProperty("--v", v || 0); };

  /* ---------- who may come ---------- */
  const language = code => api.speaks[code] || new Intl.DisplayNames(["en"], { type: "language" }).of((code || "en").slice(0, 2));
  const kinds = () => { const langs = [...new Set(books.map(b => b.lang || "en-IN"))]; return [["all", "All books", books], ["mine", "My own", books.filter(b => b.mine)], ["ours", "From the shelf", books.filter(b => !b.mine)], ["short", "Short ones", books.filter(b => b.pages <= 30)], ...(langs.length > 1 ? langs.filter(l => books.filter(b => (b.lang || "en-IN") === l).length > 1).map(l => [l, language(l), books.filter(b => (b.lang || "en-IN") === l)]) : [])].filter(([k, , list]) => k === "all" || (list.length && list.length < books.length)); };
  const inn = () => books.filter(b => !off.has(b.id));
  function gate(note = "") {
    room.innerHTML = `<div class="gate"><div class="wish"><h1 class="thick" tabindex="-1">Who may <i>fight for you?</i></h1><input data-wish maxlength="280" value="${esc(wish)}" autocomplete="off" aria-label="What do you feel like reading?" placeholder="What do you feel like? Something funny..."></div>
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

  /* ---------- the ground ---------- */
  function ground() {
    room.innerHTML = `<div class="ground"><div class="seats"><svg width="100%" height="100%" viewBox="0 0 1440 400" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${art.crowd({ wild: 0, seed: 11 })}</svg></div><div class="grass"><svg viewBox="0 0 1440 470" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60Q720 10 1440 60V470H0Z" fill="#2BA76F" stroke="#07301F" stroke-width="6"/><path d="M430 470L560 36H880L1010 470Z" fill="#E9D9A6" opacity=".5"/></svg></div>
      <div class="tell"><span class="pill" data-round></span>${wish ? `<span class="pill dark">You want: ${esc(wish.length > 60 ? wish.slice(0, 58) + "…" : wish)}</span>` : ""}<span data-voice="Speaking"></span></div><ul class="cast"></ul><div class="bub" hidden aria-live="polite"></div></div><div class="low"></div>`; scrollTo(0, 0); stand();
  }
  function stand(news = here) {
    css("--n", rows(here.length)); $(".cast").innerHTML = here.map(c => `<li data-id="${esc(c.id)}"><button type="button" class="who" data-prove="${esc(c.id)}" title="Ask for one true thing">${cartoon(c)}<span class="name">${esc(c.kind)}</span></button></li>`).join("");
    if (!calm) news.forEach((c, i) => at(c.id)?.animate({ transform: ["translateY(120%) rotate(-8deg)", "translateY(-12%) rotate(4deg)", "none"], opacity: [0, 1, 1] }, { duration: 520, delay: i * 130, fill: "backwards", easing: "cubic-bezier(.2,1.2,.4,1)" }));
  }
  const at = id => [...el.querySelectorAll(".cast li")].find(li => li.dataset.id === id), nameOf = id => [...here, ...bench, ...last].find(c => c.id === id)?.title || "";
  const low = html => { $(".low").innerHTML = html + benchHtml(); }, round = text => { $("[data-round]").textContent = text; };
  const benchHtml = () => (review && bench.length && here.length > 1 && stage !== "end" && asked && !asked.final ? `<div class="bench"><span>One review:</span>${bench.map(c => `<button type="button" data-back="${esc(c.id)}" aria-label="Bring ${esc(c.title)} back">${cartoon(c)}</button>`).join("")}</div>` : "");

  function bubble(line, tag) {
    const li = at(line.id), b = $(".bub"); el.querySelectorAll(".talks").forEach(x => { x.classList.remove("talks"); x.style.removeProperty("--v"); }); if (!li) return void (b.hidden = true); li.classList.add("talks");
    b.innerHTML = `<b>${esc(tag || nameOf(line.id))}</b>${esc(line.show)}${line.en ? `<small>${esc(line.en)}</small>` : ""}`; b.hidden = false; const wide = $(".ground").offsetWidth, top = $(".cast").offsetTop + li.offsetTop, w = b.offsetWidth, x = li.offsetLeft + li.offsetWidth * .43, left = Math.max(12, Math.min(wide - w - 12, x - w * .42));      // where it stands, also while it is still jumping in
    b.style.left = left + "px"; b.style.top = Math.max(38, top - b.offsetHeight - 12) + "px"; b.style.setProperty("--t", Math.max(34, Math.min(w - 34, x - left)) + "px"); if (!calm) { b.animate({ transform: ["scale(.7)", "none"], opacity: [0, 1] }, { duration: 160, easing: "cubic-bezier(.2,1.5,.4,1)" }); li.querySelector("svg").animate({ transform: ["none", "translateY(-14px) rotate(3deg)", "none"] }, { duration: 320 }); }
    return Math.max(-.6, Math.min(.6, (x / wide - .5) * 1.4));
  }
  const quiet = () => { $(".bub") && ($(".bub").hidden = true); el.querySelectorAll(".talks").forEach(x => x.classList.remove("talks")); };
  /* a round of lines. The voices are already on the way, and a line whose voice is late is only read */
  async function perform(lines, my) {
    const voices = lines.map(l => (l.voice ? api.showVoice(l.voice) : Promise.resolve(null)));
    for (const [i, l] of lines.entries()) {
      const audio = await Promise.race([voices[i], wait(i ? 2500 : 5000)]); if (my !== run || gone) return false;
      const seat = bubble(l); before.push(`${nameOf(l.id)}: ${l.en || l.show}`); if (seat !== undefined) await sound.say({ ...l, audio }, seat); if (my !== run || gone) return false; await wait(90); if (my !== run || gone) return false;
      if (l.leaves) { await leave(l.id); if (my !== run || gone) return false; }
    }
    quiet(); return true;
  }
  const slim = c => ({ id: c.id, title: c.title, kind: c.kind, habit: c.habit, facts: c.facts || [], suits: c.suits || "", voice: c.voice, lines: c.lines });
  const act = (more = {}) => api.show("act", { stage, lang: show.lang, wish: wish.slice(0, 500), answer, name: state.name || "", cards: here.map(slim), out: last.map(slim), before: before.slice(-18).map(b => b.slice(0, 280)), ...more });

  async function leave(id) {
    const li = at(id); if (!li) return; if (!calm) await li.animate({ transform: ["none", "translateY(-30px) rotate(-12deg)", "translate(-60px, 130%) rotate(-70deg)"], opacity: [1, 1, 0] }, { duration: 520, easing: "ease-in", fill: "forwards" }).finished.catch(() => {});
    li.remove(); css("--n", rows(el.querySelectorAll(".cast li").length));
  }

  async function start() {
    wish = $("[data-wish]").value.trim().slice(0, 280); if (wish && wish !== show.said.join(". ")) show.said = [wish]; said = wish; before = []; bench = []; last = []; review = true; answer = ""; const my = ++run, all = inn(); stage = "open"; sound.play("dhol", .7); sound.ground(.22);
    $("[data-start]").disabled = true; $("[data-note]").textContent = "They are pushing each other at the door..."; let ids = all.map(b => b.id);
    if (all.length > 5) try { ids = (await api.show("rank", { wish, books: all.map(b => ({ ...forShow(b), text: b.mine ? b.text.slice(0, 500) : "" })), most: 5 })).ids; } catch { ids = ids.sort(() => Math.random() - .5).slice(0, 5); }
    if (my !== run || gone) return; const five = await Promise.all(ids.map(id => meetOne(all.find(b => b.id === id)))); if (my !== run || gone) return;
    here = dress(five); ground(); sound.play("roar", .6); if (here.length === 2) { stage = "final"; return next(my); } next(my);
  }
  /* one round: they argue, then the question */
  async function next(my, more) {
    last = last.filter(c => at(c.id)); asked = null; round(stage === "final" ? "The super over" : stage === "open" ? `${here.length} books, one reader` : `${here.length} are left`); $("[data-round]").classList.toggle("dark", false); low(`<div class="q"><b>${stage === "final" ? "Two left. One line each." : "Listen to them."}</b><small>Tap a book, and it must tell you one true thing.</small></div>${barge()}`);
    if (stage === "final") sound.play("heart", .8); let r; try { r = await act(more); } catch { r = null; } if (my !== run || gone) return;
    if (!r) return trouble(my); const outs = new Set(last.map(c => c.id)), lastOf = {}; r.lines.forEach((l, i) => { if (outs.has(l.id)) lastOf[l.id] = i; }); r.lines.forEach((l, i) => { if (lastOf[l.id] === i) l.leaves = true; });
    if (!(await perform(r.lines, my))) return; for (const id of outs) if (at(id)) await leave(id); if (my !== run || gone) return; last = []; stage === "final" ? pick() : question(r.ask, my);
  }
  const barge = () => `<button type="button" class="btn" data-barge>${mic.ok ? art.mic(24) : ""}Interrupt them</button><button type="button" class="link" data-skip>Skip ahead</button>`;
  function trouble(my) { low(`<div class="q"><b>The books have lost their voices.</b><small>We can't reach the server.</small></div><button type="button" class="btn red" data-again>Try again</button><button type="button" class="btn" data-home>Back to the shelf</button>`); free = () => next(my); }

  const typing = (label, hint) => (mic.ok ? `<button type="button" class="btn round" data-hear aria-label="${label}">${art.mic(30)}</button>` : `<form data-say><input name="said" maxlength="200" autocomplete="off" aria-label="${label}" placeholder="${hint}"><button type="submit" class="btn">Send</button></form>`);
  async function question(q, my) {
    asked = q || { q: "What do you do when nobody is watching?", a: "Something silly", b: "Sleep" }; asked.a_en ||= asked.a; asked.b_en ||= asked.b; asked.q_en ||= asked.q; before.push("Question: " + asked.q_en); low(`<div class="q"><b>${esc(asked.q)}</b><small>Your answer sends ${here.length - stay() === 1 ? "one of them" : "two of them"} home.</small></div><button type="button" class="btn red" data-answer="a">${esc(asked.a)}</button><button type="button" class="btn" data-answer="b">${esc(asked.b)}</button>${typing("Say your own answer", "Or your own answer")}`);
    if (asked.voice) { const audio = await api.showVoice(asked.voice); if (my === run && !gone && asked) sound.say({ show: asked.q, audio }); }
  }
  const stay = () => (here.length > 3 ? 3 : here.length > 2 ? 2 : 1);
  async function decide(words, wordsEn) {
    const my = ++run, q = asked; if (!q) return; asked = null; sound.hush(.1); sound.ground(.22); answer = `${q.q_en} ${wordsEn}`.slice(0, 290); said = `${said}. ${answer}`.slice(-560); show.said.push(answer); before.push(`Reader: ${wordsEn}`); low(`<div class="q"><b>“${esc(words)}”</b><small>They are counting on their fingers...</small></div>`); sound.play("heart", .6);
    let ids; try { ids = (await Promise.all([api.show("leave", { cards: here.map(slim), said, stay: stay() }), wait(900)]))[0].ids; } catch { ids = here.slice(stay()).map(c => c.id); } if (my !== run || gone) return;
    last = here.filter(c => ids.includes(c.id)); here = here.filter(c => !ids.includes(c.id)); stage = here.length > 2 ? "middle" : "final"; const act1 = last; bench = [...bench, ...act1];
    last.forEach((c, i) => { const li = at(c.id); if (!li) return; li.insertAdjacentHTML("beforeend", `<span class="stamp">OUT!</span>`); if (!calm) li.lastElementChild.animate({ transform: ["translate(-50%,-50%) rotate(-12deg) scale(3)", "translate(-50%,-50%) rotate(-12deg) scale(1)"], opacity: [0, 1] }, { duration: 190, delay: i * 220, fill: "backwards", easing: "ease-in" }); }); sound.play("thud"); sound.play("groan", .7);
    await wait(calm ? 300 : 700); if (my === run && !gone) next(my);
  }
  function pick() { asked = { final: true }; const [x, y] = here; round("The super over"); low(`<div class="q"><b>So, who is it?</b><small>Tap one${mic.ok ? ", or say why" : ""}.</small></div><button type="button" class="btn red" data-win="${esc(x.id)}">${esc(x.title)}</button><button type="button" class="btn" data-win="${esc(y.id)}">${esc(y.title)}</button>${typing("Say who wins", "Or tell them why")}`); }
  async function wins(id) {
    const my = ++run; sound.hush(.1); asked = null; stage = "end"; const best = here.find(c => c.id === id); last = here.filter(c => c.id !== id); here = [best]; round("Not out!"); sound.play("roar"); sound.play("clap", .7); for (const c of last) leave(c.id); $(".ground").insertAdjacentHTML("afterbegin", `<div class="won"></div>`); $(".cast").style.setProperty("--h", "min(400px, 46vh, 80vw)");
    low(`<div class="q"><b>${esc(best.title)}</b><small>${esc(best.facts?.[0] || books.find(b => b.id === id)?.about || "The last book standing.")}</small></div><button type="button" class="btn red" data-read="${esc(id)}">Start reading</button><button type="button" class="btn" data-anew>Another fight</button><span data-note role="alert"></span>`);
    let r; try { r = await act({ stage: "end", win: id, out: last.map(slim) }); } catch { r = { lines: [{ id, show: best.lines.win, en: "" }] }; } if (my !== run || gone) return; const loser = last; if (!at(id)) return; await performEnd(r.lines, id, my, loser);
  }
  async function performEnd(lines, id, my) { const voices = lines.map(l => (l.voice ? api.showVoice(l.voice) : null)); for (const [i, l] of lines.entries()) { const audio = await Promise.race([voices[i], wait(3500)]); if (my !== run || gone) return; bubble({ ...l, id }, l.id === id ? "" : `${nameOf(l.id)}, from the shelf`); if (l.id !== id) at(id)?.classList.remove("talks"); await sound.say({ ...l, audio }); if (my !== run || gone) return; } at(id)?.classList.remove("talks"); }

  /* the reader speaks: an answer, or something shouted in the middle of it */
  async function hear(button) {
    if (button.classList.contains("on")) return mic.done(); const my = ++run, was = asked; sound.hush(.1); quiet(); button.classList.add("on"); button.setAttribute("aria-label", "That's all"); const small = $(".low .q small"); if (small) small.textContent = "Sarvam is listening..."; let most = 0, audio;
    try { audio = await mic.listen({ quiet: 1100, onLevel: v => { most = Math.max(most, v); button.style.boxShadow = `0 0 0 ${(4 + v * 22).toFixed(0)}px #8FE3BE55`; } }); } catch { if (my !== run || gone) return; button.classList.remove("on"); if (small) small.textContent = "I can't hear you. Allow the microphone, or tap an answer."; return was ? 0 : next(my); }
    if (my !== run || gone) return; button.classList.remove("on"); button.style.boxShadow = ""; if (small) small.textContent = "Just a second..."; let r = null; if (most >= .11) try { r = await api.hear({ lang: show.lang, names: [...here].map(c => c.title.slice(0, 60)) }, audio); } catch {} if (my !== run || gone) return;
    if (!r?.heard) { if (!was) return next(my); if (small) small.textContent = "I didn't hear anything. Try again, or tap an answer."; return; } told(r.heard, heard(r));
  }
  async function told(words, en) {
    if (asked?.final) { const low_ = words.toLowerCase(), named = here.filter(c => [c.title, c.kind].some(t => t.toLowerCase().split(/\s+/).some(w => w.length > 3 && low_.includes(w)))); if (named.length === 1) return wins(named[0].id); const my = ++run; try { const { ids } = await api.show("leave", { cards: here.map(slim), said: en, stay: 1 }); if (my === run && !gone) wins(here.find(c => !ids.includes(c.id)).id); } catch {} return; }
    if (asked) return decide(words, en); const my = ++run; before.push("Reader shouts: " + en); said = `${said}. ${en}`.slice(-560); low(`<div class="q"><b>“${esc(words)}”</b><small>They heard you.</small></div>`); next(my, { said: en.slice(0, 280) });
  }
  function prove(id) { const c = here.find(c => c.id === id); if (!c) return; const facts = c.facts?.length ? c.facts : [c.suits || c.kind]; c.told = (c.told ?? -1) + 1; const was = asked; if (!was) run++; sound.hush(.1); bubble({ id, show: facts[c.told % facts.length] }, `${c.title}, and this is true`); el.querySelector(".talks")?.classList.remove("talks"); if (!was && stage !== "end") low(`<div class="q"><b>That really is in the book.</b><small>Shall they go on?</small></div><button type="button" class="btn red" data-on>Go on</button>`); }
  function back(id) { const c = bench.find(c => c.id === id); if (!c || !review || !asked || asked.final) return; review = false; bench = bench.filter(x => x !== c); here = [...here, c]; sound.play("bell", .7); stand([c]); bubble({ id, show: c.lines.boast }, `${c.title}, not out after all`); el.querySelector(".bench")?.remove(); const small = $(".low .q small"); if (small) small.textContent = `Your answer sends ${here.length - stay() === 1 ? "one of them" : "two of them"} home.`; }

  el.oninput = e => { if ("wish" in e.target.dataset) wish = e.target.value; };
  el.onsubmit = e => { e.preventDefault(); const f = e.target.said, words = f.value.trim(); if (words) { sound.hush(.1); told(words, words); } };
  el.onclick = e => {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset; if ("home" in d) return game.go("home");
    if (d.kind) { filter = d.kind; const some = new Set(kinds().find(k => k[0] === filter)[2].map(x => x.id)); off = new Set(books.filter(x => !some.has(x.id)).map(x => x.id)); tiles(); [...el.querySelectorAll("[data-kind]")].find(x => x.dataset.kind === filter)?.focus(); }
    if (d.tile) { off.has(d.tile) ? off.delete(d.tile) : off.add(d.tile); filter = off.size ? "" : "all"; b.setAttribute("aria-pressed", !off.has(d.tile)); el.querySelectorAll("[data-kind]").forEach(x => x.setAttribute("aria-pressed", x.dataset.kind === filter)); count(); }
    if ("start" in d) start(); if (d.answer && asked) decide(asked[d.answer], asked[d.answer + "_en"]); if (d.win) wins(d.win); if ("hear" in d) hear(b); if (d.prove && stage !== "end") prove(d.prove); if (d.back) back(d.back);
    if ("on" in d) next(++run); if ("again" in d) free?.(); if ("anew" in d) { run++; stage = ""; asked = null; sound.hush(.2); gate(); }
    if ("barge" in d) { if (mic.ok) return hear(b); run++; sound.hush(.1); quiet(); low(`<div class="q"><b>They are quiet. Say it.</b></div>${typing("What do you want to tell them?", "Devdas, stop crying!")}`); $(".low input").focus(); }
    if ("skip" in d) { sound.hush(.1); skipping(); }
    if (d.read) read(game, books.find(x => x.id === d.read), text => { $("[data-note]").textContent = text; });
  };
  /* straight to the next question, without the rest of the quarrel */
  async function skipping() { const my = ++run; quiet(); for (const c of last) await leave(c.id); last = []; if (my !== run || gone) return; if (stage === "final") return pick(); low(`<div class="q"><b>All right, all right.</b><small>One question then.</small></div>`); let r = null; try { r = await act(); } catch {} if (my === run && !gone) question(r?.ask, my); }

  gate("The books are getting ready."); everyBook(game).then(all => { if (gone) return; books = all; tiles(); sketch(); });
  return () => { gone = true; run++; el.onclick = el.onsubmit = el.oninput = null; sound.hush(.2); };
}
