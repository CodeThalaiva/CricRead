/* THE BOOK SPECIALIST: a live talk about what to read. OWNER: person 1. The server's half is voice/show.py talk().
   They press the microphone and talk. When they stop, Sarvam answers, and then it listens again by itself, until a book is found. Without a microphone they type. */
const N = 72, RING = Array.from({ length: N }, (_, i) => ({ a: i / N * 2 * Math.PI, k: .35 + .65 * Math.abs(Math.sin(i * 1.9) * .55 + Math.sin(i * .53 + 1) * .45), c: (Math.sin(i / N * 2 * Math.PI) + 1) * 50 }));
import { cartoon } from "../core/cartoon.js";
import { cardOf, meet } from "./selection.js";
import { NAMES } from "../core/words.js";
import { care } from "../core/care.js";

const START = [["Scare me a little", "Something scary, but not too long"], ["Make me laugh", "I want to laugh"], ["Only ten minutes", "I only have ten minutes"], ["Surprise me", "Surprise me"]];      // for those who don't know what to say, in English. The other languages have them in voice/hosts.json
/* The language in which Sarvam and the books talk. It is chosen when somebody presses Talk, and after that it follows what they say. show.lang is the one of now, and state.talks remembers it for the next time */
export const langs = game => Object.keys(game.api.speaks).sort((a, b) => (b === "hi-IN") - (a === "hi-IN") || (b === "en-IN") - (a === "en-IN"));
export const own = (game, code) => NAMES[code] || game.api.speaks[code] || "English";      // "ગુજરાતી"
export const spoken = game => { const { state, api } = game; return api.speaks[state.talks] ? state.talks : api.speaks[state.lang] ? state.lang : "en-IN"; };
export default function talk(el, game) {
  const { art, api, mic, sound, state } = game, show = (game.show = { said: [], lang: spoken(game), asked: "", before: [] }); let gone = false, turn = 0, level = 0, face = "idle", raf = 0, loud = 0, books = [], hmm = [], asks = 0, chosen = false, wishes = null; const shelf = everyBook(game).then(all => (books = all));
  el.innerHTML = `<div class="talk"><style>
    .talk { min-height: 100%; display: flex; flex-direction: column; color: #fff; } .talk main { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: min(20px, 2vh); padding: 8px var(--side) 26px; text-align: center; }
    .talk h1 { margin: 0; font: 800 min(7.6vw, 7vh, 62px)/1.05 var(--title); letter-spacing: -.04em; } .talk h1:focus { outline: none; }
    .talk .you { margin: 0; min-height: 26px; color: #BFE6D2; font: 600 18px/1.4 var(--ui); max-width: 36em; overflow-wrap: anywhere; } .talk .you:empty { display: none; }
    .talk .stage { display: flex; align-items: center; justify-content: center; gap: min(5vw, 70px); } .talk .pals { display: flex; gap: 14px; } .talk .pals:empty { display: none; } .talk .pals button { border: 0; background: none; color: #fff; padding: 0; font: 700 15px/1.2 var(--ui); max-width: 170px; } .talk .pals svg.toon { height: min(25vh, 210px); width: auto; display: block; margin: 0 auto 4px; } .talk .pals button:focus-visible { outline: 4px solid #fff; outline-offset: 4px; border-radius: 14px; }
    .talk .chips { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; } .talk .chips button { min-height: 46px; border: 2.5px solid #8FE3BE88; border-radius: 99px; background: #ffffff14; color: #fff; padding: 0 20px; font: 700 16.5px var(--ui); } .talk .chips button:hover { background: #ffffff2b; } .talk .chips button:focus-visible { outline: 4px solid #fff; outline-offset: 3px; }
    .talk .orb { position: relative; width: min(38vh, 350px, 84vw); aspect-ratio: 1; flex: none; } .talk.small .orb { width: min(27vh, 240px, 60vw); } .talk.small main { gap: min(13px, 1.4vh); }
    .talk .orb svg.ring { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; } .talk .orb line { stroke-width: 6; stroke-linecap: round; }
    .talk [data-mic] { position: absolute; inset: 24%; border-radius: 50%; border: 5px solid #03150d; background: var(--ball); color: #fff; display: grid; place-items: center; padding: 0; box-shadow: 0 10px 0 #03150d; transition: transform .12s; } .talk [data-mic]:active { transform: translateY(6px); box-shadow: 0 4px 0 #03150d; } .talk [data-mic]:focus-visible { outline: 4px solid #fff; outline-offset: 6px; }
    .talk [data-mic] svg { width: 40%; height: auto; } .talk [data-mic] svg rect { fill: #fff; } .talk [data-mic] svg path { stroke: #fff; } .talk [data-mic][disabled] { opacity: 1; }
    .talk .now { min-height: 42px; } .talk .now:not(:empty) { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 10px 14px; } .talk .now .btn { min-height: 46px; margin: 0 0 5px; padding: 6px 18px; } .talk .now .red svg { flex: none; } .talk .on-air i { display: inline-block; width: 12px; height: 12px; margin-right: 9px; border-radius: 50%; background: var(--ball); } .talk .now:empty { min-height: 0; } .talk .pill { display: inline-block; background: var(--mint, #8FE3BE); color: var(--ink); border-radius: 99px; padding: 8px 20px; font: 800 17px/1.2 var(--ui); }
    .talk [data-words] { margin: 0; max-width: 24em; min-height: 2.5em; font: 700 min(5.4vw, 3.3vh, 30px)/1.26 var(--title); letter-spacing: -.02em; text-wrap: balance; overflow-wrap: anywhere; } .talk [data-en] { margin: 0; max-width: 40em; color: #BFE6D2; font-size: 17px; } .talk [data-en]:empty { display: none; }
    .talk .two { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px 18px; } .talk .two button { width: min(310px, 86vw); text-align: left; background: #fff; color: var(--ink); border: 4px solid #03150d; border-radius: 20px; box-shadow: 0 8px 0 #03150d; padding: 10px 18px 12px; font: 600 15.5px/1.3 var(--ui); } .talk .two b { display: block; font: 800 20px/1.15 var(--title); } .talk .two .hot { background: var(--ball); color: #fff; } .talk .two button:active { transform: translateY(5px); box-shadow: 0 3px 0 #03150d; } .talk .two button:focus-visible { outline: 4px solid #fff; outline-offset: 4px; }
    .talk form { display: flex; gap: 10px; width: min(640px, 100%); } .talk form input { flex: 1; min-width: 0; min-height: 52px; border: 3px solid #03150d; border-radius: 14px; padding: 0 16px; font: 600 18px var(--ui); } .talk form .btn { margin: 0; min-height: 52px; }
    .talk .found { display: flex; align-items: center; gap: 30px; text-align: left; } .talk .found .cover { width: min(150px, 30vw); flex: none; } .talk .found .go { display: grid; gap: 12px; justify-items: start; } .talk [hidden] { display: none !important; }
    .talk .which { display: none; } .talk.choosing .which { display: block; width: min(760px, 100%); } .talk.choosing :is(.stage, .now, .you, [data-words], [data-en], [data-more], form, .tongue) { display: none; }
    .talk .which h2 { margin: 0; font: 800 min(6.4vw, 30px)/1.15 var(--title); letter-spacing: -.02em; } .talk .which p { margin: 8px auto 24px; color: #BFE6D2; font: 500 16px/1.4 var(--ui); text-wrap: balance; } .talk .langs { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; }
    .talk .langs button { flex: 0 1 156px; min-height: 68px; border: 3px solid #03150d; border-radius: 18px; background: #fff; color: var(--ink); box-shadow: 0 6px 0 #03150d; padding: 8px 10px; display: grid; align-content: center; justify-items: center; gap: 1px; transition: transform .12s, box-shadow .12s; } .talk .langs b { font: 800 21px/1.25 "Funnel Display", "Indic", sans-serif; } .talk .langs small { font: 600 14px/1.2 var(--ui); color: var(--ink-soft); } .talk .langs [aria-pressed=true] { background: #FFD45E; } .talk .langs button:active { transform: translateY(4px); box-shadow: 0 2px 0 #03150d; } .talk .langs button:focus-visible { outline: 4px solid #fff; outline-offset: 4px; } @media (hover: hover) { .talk .langs button:hover { transform: translateY(-3px); box-shadow: 0 9px 0 #03150d; } }
    .talk .tongue { flex: none; border: 2.5px solid #8FE3BE88; border-radius: 14px; background: #ffffff14; color: #fff; padding: 0 18px; font: 700 16.5px/1.2 "Funnel Display", "Indic", sans-serif; } .talk .tongue:focus-visible { outline: 4px solid #fff; outline-offset: 3px; }
    @media (max-height: 760px) and (min-width: 761px) { .talk.small h1 { position: absolute; width: 1px; height: 1px; overflow: hidden; } .talk form input, .talk form .btn { min-height: 44px; } }
    @media (max-width: 760px) { .talk.small h1 { display: none; } .talk main { justify-content: flex-start; gap: 12px; padding-top: 14px; } .talk .orb { width: 50vw; } .talk.small .orb { width: 34vw; } .talk .stage { gap: 4vw; } .talk .pals { gap: 2px; } .talk .pals svg.toon { height: 118px; } .talk .pals button { max-width: 27vw; font-size: 13px; } .talk .tongue { padding: 0 11px; font-size: 15px; } .talk form { gap: 7px; } .talk form .btn { padding: 8px 14px; } .talk .langs { gap: 9px; } .talk .langs button { flex: 0 1 calc(33.3% - 6px); min-height: 62px; padding: 6px 4px; } .talk .langs b { font-size: 18px; } .talk .which p { margin: 6px auto 16px; font-size: 15px; } .talk .two { flex-wrap: nowrap; gap: 10px; width: 100%; } .talk .two button { width: 50%; padding: 9px 12px; font-size: 13.5px; } .talk .two b { font-size: 16.5px; } .talk [data-en] { font-size: 15.5px; } }
    @media (prefers-reduced-motion: reduce) { .talk [data-mic] { transition: none; } }
  </style><header></header><main>
    <h1 class="thick" tabindex="-1">Talk to the <i>Book Specialist</i></h1>
    <div class="which" data-which></div>
    <div class="stage"><div class="orb"><svg class="ring" viewBox="-200 -200 400 400" aria-hidden="true">${RING.map(r => `<line/>`).join("")}</svg><button type="button" data-mic aria-label="Start talking">${art.mic(90)}</button></div><div class="pals" data-pals></div></div>
    <div class="now" data-now aria-live="polite"></div><p class="you" data-you></p><p data-words aria-live="polite"></p><p data-en></p>
    <div data-more></div>
    <form data-type><button type="button" class="tongue" data-langs></button><input name="said" maxlength="280" autocomplete="off" aria-label="Type what you feel like reading" placeholder="${mic.ok ? "Or type it here" : "Something funny and short..."}"><button type="submit" class="btn">Send</button></form></main></div>`;
  const $ = s => el.querySelector(s), box = $(".talk"), lines = [...el.querySelectorAll(".ring line")];

  /* the waves: they listen with the reader and move with the voice of Sarvam */
  function draw(t) {
    raf = requestAnimationFrame(draw); loud += ((face === "idle" ? .1 : face === "think" ? .16 + .06 * Math.sin(t / 160) : .14 + level) - loud) * .28;
    RING.forEach(({ a, k, c }, i) => { const w = face === "think" ? .6 + .4 * Math.sin(t / 130 + i / 4) : .75 + .25 * Math.sin(t / 170 + i * 1.7), r = 116, R = r + 6 + 100 * Math.min(1, loud) * k * w, e = lines[i];
      e.setAttribute("x1", (Math.cos(a) * r).toFixed(1)); e.setAttribute("y1", (Math.sin(a) * r).toFixed(1)); e.setAttribute("x2", (Math.cos(a) * R).toFixed(1)); e.setAttribute("y2", (Math.sin(a) * R).toFixed(1)); });
  }
  function look(to) {
    face = to; level = 0; lines.forEach((e, i) => { e.style.stroke = to === "speak" ? `color-mix(in srgb, #7a6bff ${RING[i].c.toFixed(0)}%, #F9730F)` : to === "hear" ? `color-mix(in srgb, #fff ${(RING[i].k * 60).toFixed(0)}%, #8FE3BE)` : "#8FE3BE99"; });
    $("[data-now]").innerHTML = { idle: "", open: `<span class="pill">Turning the mic on...</span>`, hear: `<span class="pill on-air"><i></i>Sarvam is listening. Speak now</span><button type="button" class="btn red" data-mic-done>${art.stop(18)}I'm done speaking</button>`, think: `<span class="pill">Thinking</span>${mic.ok ? `<button type="button" class="btn" data-cut>${art.mic(20)}Interrupt</button>` : ""}`, speak: art.voice("Speaking") + (mic.ok ? `<button type="button" class="btn" data-cut>${art.mic(20)}Interrupt</button>` : "") }[to];
    $("[data-mic]").setAttribute("aria-label", { idle: "Start talking", open: "Turning the microphone on", hear: "Answer me, or stop listening", think: "Thinking", speak: "Interrupt and talk" }[to]);
  }
  const you = text => { $("[data-you]").textContent = text ? `You: ${text}` : ""; };
  /* the books he has just named stand beside him. A tap asks about one */
  function pals(ids) { const some = ids.map(id => books.find(b => b.id === id)).filter(Boolean).slice(0, innerWidth <= 760 ? 2 : 3); if (!some.length) return void ($("[data-pals]").innerHTML = ""); Promise.all(some.map(b => cardOf(b) || meet(game, b))).then(cards => { if (!gone) $("[data-pals]").innerHTML = cards.map(c => `<button type="button" data-pal="${art.esc(c.title)}" aria-label="Tell me more about ${art.esc(c.title)}">${cartoon(c)}${art.esc(c.title)}</button>`).join(""); if (!gone && !matchMedia("(prefers-reduced-motion: reduce)").matches) el.querySelectorAll("[data-pals] svg").forEach((s, i) => s.animate({ transform: ["translateY(40px) scale(.7)", "translateY(-8px) scale(1.04)", "none"], opacity: [0, 1, 1] }, { duration: 380, delay: i * 90, fill: "backwards", easing: "ease-out" })); }); }
  const say = (show, en = "") => { $("[data-words]").textContent = show; $("[data-en]").textContent = en; };
  game.level = v => { if (face === "speak") level = v || 0; };

  /* The live talk. One press opens the microphone, and it stays open until they stop, go quiet for long, or leave. They may stop to think in the middle of a sentence: the answer is asked for at the first pause, and if they go on it is thrown away.
     So he is quick, and still never talks into their sentence. line: the open microphone. live: a talk is going on */
  let line = null, live = false, said = "", barged = false, deaf = false, empty = 0;
  const OPEN_END = /(?:\b(?:and|but|or|because|so|like|with|the|a|an|to|of|for|about|is|um+|uh+|hm+|aur|ya|lekin|magar|par|kyunki|ki|matlab|toh|jaise|mujhe|main|ek)|,|-|\.\.\.|…)\s*$/i;      // nobody ends a sentence like this, so he waits longer
  const shut = () => { line?.close(); line = null; };
  function stop() { live = false; turn++; shut(); if (face !== "idle") look("idle"); }
  const quiet = () => { stop(); sound.hush(.1); say("I didn't hear anything.", "Tap the microphone and try again."); };
  async function listen() {
    if (!mic.ok) return $("form input").focus(); const mine = ++turn; const cut = ["speak", "think"].includes(face) ? (line ? 450 : 300) : 0; sound.hush(.08); live = true; barged = false; if (!line) look("open");
    if (!line) {
      let open; try {
        open = await mic.open({ onLevel: v => { if (face === "hear") level = v; }, onNobody: quiet, onPause: () => void ask({}, line.audio()),
          onStart: goesOn => { turn++; sound.hush(.08); barged = face === "speak"; if (goesOn && barged) show.before.pop(); line.ear.speaks(false); look("hear"); },
          onResume: () => { turn++; sound.hush(.08); line.ear.speaks(false); look("hear"); } });
      } catch { if (mine !== turn || gone) return; stop(); return say("I can't hear you.", "Allow the microphone in your browser, or type below."); }
      if (mine !== turn || gone || !live) return open.close(); line = open;
    }
    line.ear.speaks(false); line.fresh(); if (cut) line.ear.cut(cut); look("hear");
  }
  const wait = ms => new Promise(r => setTimeout(r, ms)), words = s => new Set((s || "").toLowerCase().match(/[\p{L}\p{M}]{3,}/gu) || []);
  const echo = text => { const a = words(text), b = words(said); return a.size > 2 && [...a].filter(w => b.has(w)).length / a.size > .9; };      // his own words, out of the speaker and back into the microphone
  async function ask(more, audio) {
    const mine = ++turn, old = () => mine !== turn || gone; if (!audio) line?.ear.next(); look("think"); $("[data-more]").innerHTML = ""; let ready = false, humming = null;
    /* he makes a small sound, like somebody who thinks, but only when they have really finished and the answer still takes a moment */
    (async () => { if (!audio) await wait(700); while (audio && !old() && line?.ear.still < 3500) await wait(60); if (old() || ready || !hmm.length) return; line?.ear.speaks(true); humming = sound.say(hmm[++asks % hmm.length]); await humming; if (!old() && !ready) line?.ear.speaks(false); })();
    let r, voice; try { if (!books.length) await shelf; r = await api.show("talk", { lang: show.lang, asked_in: show.asked, books: books.map(forTalk), before: show.before.slice(-10), ...more }, await audio); }
    catch (e) { if (old()) return; if (e.status === 422 && live && line && ++empty < 3) return listen(); stop(); return e.status === 422 ? say("I didn't hear anything.", "Tap the microphone and try again.") : say("The line is bad.", "Please try again in a moment."); }
    if (old()) return; empty = 0; ready = true;
    if (r.verdict === "serious") { stop(); const l = game.line("presenter_serious"); sound.hush(.5); $("form").hidden = true; $("[data-more]").innerHTML = `<div class="two"><button type="button" class="btn" data-home>Close</button></div>`; if (r.help) care(game, r.lang); return say(l.en || l.show); }      // no show and no jokes now
    if (audio && barged && echo(r.heard)) { deaf = true; return listen(); }
    voice = r.line.voice ? await api.showVoice(r.line.voice) : null; if (old()) return;
    while (audio && line && (line.ear.loud || line.ear.still < (OPEN_END.test(r.heard) ? 3000 : 1300))) { await wait(50); if (old()) return; }
    await humming; while (line?.ear.loud) await wait(50); if (old()) return;
    /* from here on it is said */
    if (r.heard) { show.said.push(heard(r)); show.before.push("Reader: " + heard(r)); }
    if (r.lang && api.speaks[r.lang]) { show.asked = r.asked_in || ""; if (r.lang !== show.lang) turnTo(r.lang); } const text = r.line.en || r.line.show, about = books.find(b => b.id === r.book)?.title; show.before.push("Specialist: " + text + (about && !text.includes(about) ? ` (${about})` : ""));
    if (r.heard && !more.decide) you(r.heard); pals(r.next === "pick" ? [] : r.books || []); said = r.line.show;
    say(r.line.show, r.line.en); const goOn = live && ["talk", "choose"].includes(r.next); if (!goOn || !mic.interrupts || deaf) shut(); else { line?.ear.next(); line?.ear.speaks(true); }
    look(voice ? "speak" : "idle"); if (["talk", "choose"].includes(r.next)) choice(); if (r.next === "pick") found(r.book); if (r.next === "bye") starters();
    await sound.say({ ...r.line, audio: voice }); if (old()) return; if (r.next === "fight") { stop(); show.ready = true; return game.go("selection"); }
    if (goOn) listen(); else stop();                      // a real talk: nobody presses a button for every sentence
  }
  const choice = () => { if (matchMedia("(max-width: 760px)").matches) scrollTo(0, 0); box.classList.add("small"); $("[data-more]").innerHTML = `<div class="two"><button type="button" data-decide><b>Let the specialist decide</b>One book, chosen for you</button><button type="button" class="hot" data-fight><b>Let the books convince me</b>They argue, you throw them out</button></div>`; };
  function found(id) { const b = books.find(b => b.id === id); if (!b) return choice(); box.classList.add("small"); $("[data-more]").innerHTML = `<div class="found"><div class="cover">${art.cover(b, 200)}</div><div class="go"><b style="font:800 28px/1.1 var(--title)">${art.esc(b.title)}</b><button type="button" class="btn red" data-read="${art.esc(b.id)}">Start reading</button><button type="button" class="btn" data-fight>Let the others argue</button></div></div>`; }

  const starters = () => { const some = wishes || START.map(([show]) => ({ show, en: "" })); $("[data-more]").innerHTML = `<div class="chips">${some.map((w, i) => `<button type="button" data-start-with="${i}">${art.esc(w.show)}</button>`).join("")}</div>`; };
  const tell = (said, more = {}) => { sound.hush(.1); you(said); say(""); ask({ said, ...more }); };
  el.onsubmit = e => { e.preventDefault(); const f = e.target.said, said = f.value.trim(); if (!said || face === "think") return; f.value = ""; stop(); tell(said); };
  el.onclick = e => {
    const b = e.target.closest("button"); if (!b) return; if ("home" in b.dataset) return game.go("home");
    if ("mic" in b.dataset) { if (face === "hear") return line?.ear.said ? line.ear.now() : stop(); if (face !== "open") listen(); }
    if ("cut" in b.dataset) return listen(); if ("micDone" in b.dataset) return line?.ear.said ? line.ear.now() : stop();
    if (b.dataset.startWith) wishes ? tell(wishes[b.dataset.startWith].show, { keep: true }) : tell(START[b.dataset.startWith][1], { keep: true }); if (b.dataset.pal && face !== "think") tell(`Tell me more about ${b.dataset.pal}`, { keep: true });
    if (b.dataset.lang) return choose(b.dataset.lang); if ("langs" in b.dataset) return which();
    if ("decide" in b.dataset) { sound.hush(.1); you(""); ask({ said: "Please choose one for me.", decide: true, keep: true }); }
    if ("fight" in b.dataset) { show.ready = true; game.go("selection"); }
    if (b.dataset.read) read(game, books.find(x => x.id === b.dataset.read), text => say(text));
  };
  /* first the language. The answer always comes in the one they talk in, so this is only how it begins */
  function which() {
    stop(); chosen = false; sound.hush(.2); box.classList.add("choosing"); $("[data-more]").innerHTML = "";
    $("[data-which]").innerHTML = `<h2>Which language do you want to talk in?</h2><p>The answer comes in the language you talk in. You can switch at any time: just say it.</p><div class="langs">${langs(game).map(c => `<button type="button" data-lang="${c}" aria-pressed="${c === show.lang}" lang="${c.slice(0, 2)}"><b>${own(game, c)}</b>${c === "en-IN" ? "" : `<small>${art.esc(api.speaks[c])}</small>`}</button>`).join("")}</div>`;
  }
  const pill = () => { $("[data-langs]").innerHTML = `${own(game, show.lang)} <span aria-hidden="true">▾</span>`; $("[data-langs]").setAttribute("aria-label", `Talking in ${api.speaks[show.lang] || "English"}. Change the language`); };
  /* its little sounds and wishes are fetched now, so that they are there when somebody needs them */
  function turnTo(lang) {
    show.lang = lang; state.talks = lang; game.save(); hmm = []; pill();
    return api.showHello(lang).then(h => { if (gone || show.lang !== lang) return null; wishes = h.wishes; h.hmm.forEach(async x => { x.audio = await api.showVoice(x.voice); if (x.audio && show.lang === lang) hmm.push(x); }); return h; }, () => null);
  }
  /* he says hello in it. The microphone stays closed until they press it */
  async function choose(lang) {
    stop(); const mine = ++turn; chosen = true; box.classList.remove("choosing"); show.before = []; wishes = null; look("idle"); you(""); pals([]); say("What do you feel like reading?", mic.ok ? "Tap the microphone and just talk." : "Tell me your mood, and I'll find the book."); starters(); $("[data-mic]").focus({ preventScroll: true });
    const h = await turnTo(lang); if (!h || gone || mine !== turn) return; const tap = mic.ok ? "Tap the microphone and just talk." : ""; say(h.hello.show, [h.hello.en, tap].filter(Boolean).join(" ")); starters();
    const audio = await api.showVoice(h.hello.voice); if (audio && !gone && mine === turn) { look("speak"); await sound.say({ ...h.hello, audio }); if (!gone && mine === turn) look("idle"); }
  }
  const away = () => { if (document.hidden && live) { stop(); sound.hush(.1); } };      // another tab or a locked phone: nobody listens to them there
  document.addEventListener("visibilitychange", away); which(); draw(0);
  return () => { gone = true; turn++; shut(); document.removeEventListener("visibilitychange", away); cancelAnimationFrame(raf); el.onclick = el.onsubmit = null; sound.hush(.2); };
}

/* what they said, in English when we have it, because the judge reads that best */
export const heard = r => (r.heard_en || r.heard || "").slice(0, 280);
/* every book the reader has: ours, and the ones they added */
export async function everyBook(game) {
  const [ours, own] = await Promise.all([game.api.books().catch(() => []), game.mybooks.all()]);
  return [...ours.map(b => ({ ...b, pages: b.leaves * 2 })), ...own.filter(b => b.pages?.length).map(b => ({ id: b.id, title: b.title, author: b.author || "", lang: b.lang, about: b.about || "", mine: true, pages: b.pages.length * 2, text: b.pages.slice(0, Math.min(14, Math.max(3, Math.ceil(b.pages.length * .45)))).map(p => [...p.left, ...p.right].join(" ")).join(" ").slice(0, 9000) }))].slice(0, 60);
}
export const forShow = b => ({ id: b.id, title: b.title.slice(0, 200), author: (b.author || "").slice(0, 200), lang: b.lang || "en-IN", about: (b.about || "").slice(0, 400), pages: b.pages, text: b.mine ? b.text : "" });
const forTalk = b => ({ ...forShow(b), text: b.mine ? b.text.slice(0, 300) : "" });
export async function read(game, b, tell) { if (!game.state.name) return game.go("toss", { id: b.id, title: b.title }); try { await game.open(b.id); game.go("crease"); } catch (e) { tell(e.message); } }
