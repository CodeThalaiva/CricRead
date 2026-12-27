/* THE END OF THE DAY. OWNER: person 4. Tasks: docs/TASKS-4-HOME.md
   Left: the wagon wheel and the commentator's line. Right: the presenter, today's numbers and the way out.
   The presenter asks up to three questions on the next, still empty page of the book, and the last is always "What do you think happens next?"
   The questions below always work. When the server has a presenter (game.api.presenter, shared/API.md section 7), his own questions take their place.
   Nothing here is judged, scored or joked about, so an answer about a bad day is safe too.
   Keep the names data-home and data-more: the automatic test uses them. */
import { isSample } from "../core/state.js";

/* The reader's last guess for each book: { id, day, page, text, audio }. It stays in this browser. The next morning can read it:
   import { guess } from "./stumps.js"   await guess.get(book.id)   guess.hear(audio) plays it and returns { done, stop } */
const open = () => new Promise((yes, no) => { const r = indexedDB.open("book-cricket-guess", 1); r.onupgradeneeded = () => r.result.createObjectStore("guesses", { keyPath: "id" }); r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });
const run = async (mode, job) => { const db = await open(); try { return await new Promise((yes, no) => { const t = db.transaction("guesses", mode), r = job(t.objectStore("guesses")); t.oncomplete = () => yes(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); } };
export const guess = {
  keep: g => run("readwrite", s => s.put(g)),
  get: id => run("readonly", s => s.get(id)).catch(() => null),
  forget: id => run("readwrite", s => s.delete(id)).catch(() => {}),
  hear(audio) {
    const url = URL.createObjectURL(audio), a = new Audio(url); let end; const done = new Promise(r => { end = r; }); done.then(() => URL.revokeObjectURL(url));
    a.onended = a.onerror = end; a.play().catch(end); return { done, stop() { a.pause(); end(); } };
  },
};

const L = (show, speak, en) => ({ show, speak, en });
const NEXT = L("Aapko kya lagta hai, aage kya hoga?", "आपको क्या लगता है, आगे क्या होगा?", "What do you think happens next?");
const BYE = L("Shukriya! Kal milte hain.", "शुक्रिया! कल मिलते हैं।", "Thank you! See you tomorrow.");
const questions = day => [
  day.out ? L("Wicket ball par kya hua?", "विकेट बॉल पर क्या हुआ?", "What happened on the wicket ball?")
    : day.saved ? L("Wicket ball se kaise bache?", "विकेट बॉल से कैसे बचे?", "How did you survive the wicket ball?")
    : L("Aaj ka din kaisa raha?", "आज का दिन कैसा रहा?", "How was your day at the crease?"),
  L("Aaj ke pannon se kya yaad rahega?", "आज के पन्नों से क्या याद रहेगा?", "What will you remember from today?"), NEXT];

export default function stumps(el, game) {
  const { rules, art, inn, book, state, api } = game, day = rules.dayReport(inn), days = new Set(inn.shots.map(s => s.day)).size, line = game.line("stumps_day");
  // day.pages, day.runs, day.saved (wicket balls survived), day.out (true or false), day.lastPage. days is how many different days they have played.
  const some = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;
  const number = (n, words) => `<div><b>${n}</b><span>${words}</span></div>`;
  const interview = day.pages > 0 && !inn.done && !game.quiet, asks = questions(day), page = String(game.leaf?.page || "");      // nothing read today, or plain reading: no presenter

  el.innerHTML = `
  <div class="stumps-day">
    <style>
      .stumps-day { display: flex; flex-wrap: wrap; align-items: stretch; }
      .stumps-day .left { flex: 1 1 520px; min-width: 0; display: flex; flex-direction: column; gap: 14px; padding: 30px 48px 28px var(--side); background: var(--field); border-right: var(--pen); }
      .stumps-day p { margin: 0; } .stumps-day .soft { color: var(--ink-soft); }
      .stumps-day h1 { margin: 0 0 10px; font: 600 min(72px, 10vh)/1 var(--title); letter-spacing: -.055em; }
      .stumps-day [data-show] { font-weight: 600; overflow-wrap: anywhere; }
      .stumps-day .ground { flex: 1; display: grid; place-items: center; } .stumps-day .ground > div { width: min(100%, 560px, 100vh - 300px); }     /* the wheel shrinks on a small laptop, so nobody scrolls */
      .stumps-day .right { flex: 1 1 600px; min-width: 0; display: flex; flex-direction: column; justify-content: center; gap: min(28px, 3vh); padding: 28px var(--side) 28px 56px; }

      /* the next page of the book, still empty. The question is printed on it, and the answer gets written on its line */
      .stumps-day .page { position: relative; display: flex; flex-direction: column; gap: min(14px, 1.7vh); min-height: min(400px, 48vh); padding: min(28px, 3.2vh) 34px; background: var(--face); border: var(--pen); border-radius: 4px 16px 16px 4px; box-shadow: -8px 0 0 -2px var(--face), -8px 0 0 0 var(--ink); }
      .stumps-day .head { display: flex; justify-content: space-between; align-items: baseline; gap: 20px; font-size: 16px; } .stumps-day .head b { font-weight: 600; } .stumps-day .head i { font: 600 24px/1 var(--title); color: var(--ball); }
      .stumps-day h2 { margin: 0; font: 600 min(56px, 7.4vh)/1 var(--title); letter-spacing: -.05em; text-wrap: balance; overflow-wrap: anywhere; } .stumps-day h2:focus { outline: none; }
      .stumps-day h2.long { font-size: min(38px, 5.4vh); line-height: 1.08; letter-spacing: -.035em; }
      .stumps-day .his { font-size: 19px; font-weight: 600; }
      .stumps-day form { margin-top: auto; } .stumps-day form label { font-size: 16px; color: var(--ink-soft); }
      .stumps-day input { display: block; width: 100%; height: min(54px, 7.4vh); border: 0; border-bottom: var(--pen); border-radius: 0; padding: 0 2px; background: none; color: var(--ink); font: 400 24px/1.3 var(--book); }
      .stumps-day input:focus-visible { outline: none; border-bottom: 4px solid var(--green); }
      .stumps-day .row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 24px; margin-top: min(16px, 1.8vh); } .stumps-day .row .btn { min-height: 46px; padding: 6px 22px; }
      .stumps-day .hear { display: flex; align-items: center; gap: 14px; margin-top: auto; } .stumps-day .hear + form { margin-top: 0; } .stumps-day .hear .mic { width: 54px; height: 54px; } .stumps-day .hear strong { display: flex; align-items: center; gap: 12px; font-weight: 600; } .stumps-day .bars { color: var(--ball); }
      .stumps-day .written { margin: auto 0; font: 400 26px/1.4 var(--book); overflow-wrap: anywhere; max-height: 5.6em; overflow-y: auto; }

      .stumps-day .numbers { display: grid; grid-template-columns: repeat(4, auto); justify-content: space-between; gap: 20px; }
      .stumps-day .numbers b { display: block; font: 600 min(60px, 8vh)/1 var(--title); letter-spacing: -.06em; } .stumps-day .numbers div:first-child b { color: var(--ball); }
      .stumps-day .numbers span { display: block; max-width: 8em; line-height: 1.3; font-size: 16px; color: var(--ink-soft); }
      .stumps-day .out { font-weight: 600; }
      .stumps-day .buttons { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 24px; }
      @media (max-height: 760px) and (min-width: 761px) { .stumps-day .left { padding-top: 20px; padding-bottom: 18px; } .stumps-day h1 { margin-bottom: 4px; } .stumps-day .ground > div { width: min(100%, 100vh - 244px); } .stumps-day .right { padding-top: 16px; padding-bottom: 16px; } .stumps-day .written { font-size: 21px; } .stumps-day .out { font-size: 16px; } }
      @media (max-width: 1180px) and (min-width: 761px) { .stumps-day .left { flex-basis: 340px; padding-right: 28px; } .stumps-day .right { flex-basis: 420px; padding-left: 40px; } }
      /* a phone: the words, the presenter, the numbers, and the wheel last. The way out stays at the bottom of the window */
      @media (max-width: 760px) { .stumps-day { flex-direction: column; flex-wrap: nowrap; } .stumps-day .left { display: contents; } .stumps-day .words { padding: 20px 20px 0; } .stumps-day h1 { font-size: 13vw; margin-bottom: 4px; } .stumps-day .right { flex: none; justify-content: flex-start; gap: 20px; padding: 16px 20px 0 28px; } .stumps-day .ground { order: 2; flex: none; padding: 20px; } .stumps-day .caption { order: 3; padding: 0 20px 24px; }
        .stumps-day .page { padding: 18px 20px; min-height: 320px; } .stumps-day h2 { font-size: 34px; } .stumps-day h2.long { font-size: 26px; } .stumps-day .numbers { gap: 12px; } .stumps-day .numbers b { font-size: 38px; } .stumps-day .numbers span { font-size: 14px; } .stumps-day .buttons { position: sticky; bottom: 0; margin: 0 -20px 0 -28px; padding: 10px 20px 10px 28px; background: var(--bg); border-top: 1px solid var(--quiet); } }
    </style>
    <section class="left">
      <div class="words"><h1>Stumps!</h1><p data-show></p><p class="soft" data-en></p><p class="soft">${art.esc(book.title)}, day ${days || 1}.${day.lastPage ? ` You stopped at page ${day.lastPage}.` : ""}</p></div>
      <div class="ground"><div>${art.wheel(rules.wheel(inn))}</div></div>
      <p class="soft caption">Every line is a page you read. Today: ${some(day.runs, "run")} from ${some(day.pages, "page")}.</p>
    </section>
    <section class="right">
      ${interview ? `<div class="page" data-page aria-label="The presenter"></div>` : ""}
      <div class="numbers">
        ${number(inn.runs + "*", "your score")}
        ${number(day.pages, "pages today")}
        ${number(day.runs, day.runs === 1 ? "run today" : "runs today")}
        ${number(day.saved, day.saved === 1 ? "wicket ball survived" : "wicket balls survived")}
      </div>
      ${day.out ? `<p class="out">Out today, back tomorrow. Your page is safe.</p>` : ""}
      <div class="buttons"><button type="button" class="btn red" data-home>Good night</button><button type="button" class="link" data-more>Bat on</button></div>
    </section>
  </div>`;

  const $ = s => el.querySelector(s); let gone = false, turn = 0, round = 1, silent = 0, playing = null; const said = [];
  const put = l => { const rest = s => (s || "").replace(/^Stumps!\s*/, ""); $("[data-show]").textContent = rest(l.show); $("[data-en]").textContent = rest(l.en);      // the big word is already there
    $("[data-en]").hidden = !l.en; };   // runs again if the line arrives in another language
  put(line);
  $("[data-home]").onclick = () => game.go("home");
  $("[data-more]").onclick = () => game.go("crease");

  /* ---------- the presenter ---------- */
  const lang = l => (state.lang === "en-IN" ? { ...l, show: l.en, speak: l.en, en: "", lang: "en-IN" } : { ...l, lang: "hi-IN" });
  const next = () => { game.mic.stop(); playing?.stop(); playing = null; if ($("[data-mic]")) $("[data-mic]").hidden = true; return ++turn; };      // what an old turn was still waiting for no longer counts
  const head = text => `<div class="head"><span class="soft">${text}</span>${page ? `<b aria-label="Page ${page}">Page ${page.slice(0, -1)}<i>${page.slice(-1)}</i></b>` : ""}</div>`;
  const his = l => { if ($("[data-his]")) { $("[data-his]").textContent = l.en ? l.show : ""; $("[data-his]").hidden = !l.en; } };
  const hint = () => (game.mic.ok ? "Say it in any language, or type it." : "Type it in any language.") + (round === 3 ? " We keep it only in your browser." : "");

  /* the big words are always plain English. His own words, in the reader's language, stand under them */
  function show(q) {
    const words = q.en || q.show;
    $("[data-page]").innerHTML = `${head(`Question ${round} of 3`)}<h2 tabindex="-1" aria-live="polite"${words.length > 48 ? ` class="long"` : ""}>${art.esc(words)}</h2><p class="his" data-his></p>
      <div class="hear" data-mic hidden><button type="button" class="mic" data-heard aria-label="I have finished speaking">${art.mic(26)}</button><strong role="status">Listening ${art.bars()}</strong></div>
      <form><label for="answer" data-hint>${hint()}</label><input id="answer" maxlength="300" autocomplete="off">
        <div class="row"><button class="btn">That's my answer</button><button type="button" class="link" data-skip>Skip</button></div></form>`;
    his(q);
    $("form").onsubmit = e => { e.preventDefault(); const text = $("#answer").value.trim(); if (text) answer(text); else if (!$("[data-mic]").hidden) game.mic.done(); else $("#answer").focus(); };
    $("[data-heard]").onclick = () => game.mic.done(); $("[data-skip]").onclick = () => { next(); on(); };
    $("#answer").oninput = next;
  }
  /* he asks, and the microphone opens only when he has finished speaking */
  async function ask(q) {
    const mine = next(), old = () => gone || mine !== turn; const l = await game.ready(q); if (old()) return;
    if (l.show !== q.show) his(l); await game.sound.say(l); if (!old()) listen();
  }
  async function listen() {
    if (!game.mic.ok || $("#answer")?.value !== "") return;
    const mine = turn, old = () => gone || mine !== turn; let audio, spoke = false;
    try { audio = await game.mic.listen({ quiet: 2500, onLevel: v => { spoke ||= v > .1; if (!old()) { $("[data-mic]").hidden = false; $(".bars").style.setProperty("--v", v); } } }); } catch { if (!old()) $("[data-mic]").hidden = true; return; }      // no microphone, they said no, or they would rather type
    if (!old()) spoke ? answer("", audio) : nothing();
  }
  function nothing() { next(); $("form").hidden = false; $("[data-hint]").textContent = "I didn't hear you. Please type it."; if (++silent < 2) { $("[data-hint]").textContent = "I didn't hear you. Say it again, or type it."; listen(); } else $("#answer").focus(); }

  async function answer(text, audio) {
    const mine = next(); let r = null, quiet = false; game.sound.hush(.2); $("form").hidden = true;
    if (api.presenter) {
      $("[data-his]").hidden = false; $("[data-his]").textContent = "Just a moment.";
      const today = book.pages.filter(p => inn.shots.some(s => s.day === inn.day && s.page === p.page)).map(rules.textOf).join("\n");      // finished pages only
      try { r = await api.presenter({ ...game.ctx(), text, round, before: said.join(" / ").slice(-300), read: today.slice(-6000) }, audio); } catch (e) { quiet = audio && e.status === 422; if (!quiet) console.error(e); }
      if (gone || mine !== turn) return; if (quiet) return nothing();
    }
    const words = r?.heard || text; if (words) said.push(words);
    if (round < 3) return on(r?.line);
    const g = { id: book.id, day: game.today(), page: +page || 0, text: words, audio: audio || null };
    const kept = isSample() || (await guess.keep(g).then(() => true, () => false)); if (!gone && mine === turn) bye(r?.line, g, kept);
  }
  /* to the next question. The last one is always ours, whatever the server sends */
  function on(theirs) { if (round >= 3) return bye(); round++; const q = round === 3 || !theirs ? lang(asks[round - 1]) : theirs; show(q); focus(); ask(q); }
  function bye(theirs, g, kept) {
    const l = theirs || lang(BYE), mine = next();
    $("[data-page]").innerHTML = g ? `${head("Your guess")}<h2 tabindex="-1">${kept ? "Let's see tomorrow." : "What a guess."}</h2><p class="written">${g.text ? `"${art.esc(g.text)}"` : "You said it in your own voice."}</p>
      <p class="soft" data-kept>${kept ? (g.audio ? "The recording stays in this browser. We don't keep a copy." : "It stays in this browser. We don't keep a copy.") : "This browser couldn't keep it for tomorrow."}</p>
      ${kept ? `<div class="row" style="margin-top:0">${g.audio ? `<button type="button" class="btn" data-hear>Hear it</button>` : ""}<button type="button" class="link" data-forget>Delete my guess</button></div>` : ""}`
      : `${head("That's all")}<h2 tabindex="-1">See you tomorrow.</h2><p class="written">Your page is safe.</p>`;
    if ($("[data-hear]")) $("[data-hear]").onclick = () => { next(); game.sound.hush(.1); playing = guess.hear(g.audio); };
    if ($("[data-forget]")) $("[data-forget]").onclick = async () => { next(); if (!isSample()) await guess.forget(g.id); if (!gone) bye(); };
    $("h2").focus({ preventScroll: true });
    game.ready(l).then(x => { if (!gone && mine === turn) game.sound.say(x); });
  }
  const focus = () => { if (matchMedia("(hover: hover)").matches) $("#answer").focus({ preventScroll: true }); };      // on a phone this would open the keyboard over the question

  game.sound.play("bell"); const spoken = game.say(line, put);
  if (interview) { const first = lang(asks[0]); show(first); focus(); const mine = turn; spoken.then(() => { if (!gone && mine === turn) ask(first); }); }
  return () => { gone = true; game.mic.stop(); playing?.stop(); };
}
