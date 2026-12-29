/* WHERE THEY STOP. Their place is saved, and that is all they need to know. The talk with the presenter is there for whoever wants it. OWNER: person 4. The locked look: docs/screens/14-presenter.png
   Left: the score and the wagon wheel. Right: the presenter, who asks up to three questions about today's pages. The last is always what happens next, and that guess is written on the next page, which is still empty.
   The guess is kept in this browser only, with their own voice, and comes back when they read on. Nobody has to answer: Done is always there.
   Keep the names data-home and data-more: the automatic test uses them. */
import { isSample, mine as drawer } from "../core/state.js";
import { resolve } from "../core/resolve.js";
import { care } from "../core/care.js";

/* The reader's last guess for each book: { id, day, page, text, audio }. It stays in this browser. main.js reads it when they come back:
   import { guess } from "./stumps.js"   await guess.get(book.id)   guess.hear(audio) plays it and returns { done, stop } */
const open = () => new Promise((yes, no) => { const r = indexedDB.open(drawer("book-cricket-guess"), 1); r.onupgradeneeded = () => r.result.createObjectStore("guesses", { keyPath: "id" }); r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); });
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

/* An open book, drawn once with Hairline's 3D lines. Its right page is empty */
const BOOK = `<path d="M662.3 376.2L638.4 386.9L612.2 396.1L584.1 403.9L554.5 410L523.6 414.5L492 417.2L460 418.1L427.9 417.2L396.3 414.5L365.4 410L335.8 403.9L307.7 396.1L281.5 386.9L257.6 376.2L107.7 301.2L86.3 289.2L67.7 276.1L52.2 262.1L39.9 247.3L31 231.9L25.7 216L23.9 200L25.7 184L31 168.2L39.9 152.8L52.2 137.9L67.7 123.9L86.3 110.8L107.7 98.8L137.7 83.8L161.6 73.2L187.8 63.9L215.9 56.1L245.5 50L276.4 45.5L308 42.8L340 41.9L372.1 42.8L403.7 45.5L434.6 50L464.2 56.1L492.3 63.9L518.5 73.2L542.4 83.8L692.3 158.8L713.7 170.8L732.3 183.8L747.8 197.9L760.1 212.7L769 228.1L774.3 244L776.1 260L774.3 276L769 291.8L760.1 307.2L747.8 322.1L732.3 336.1L713.7 349.2L692.3 361.2Z" fill="#E9F6EC" stroke="#6FA88C" stroke-width="1.5"/><path d="M3.4 196.4L4.2 194.4L6.5 192.7L340 25.9L343.5 24.8L347.5 24.4L351.6 24.8L355 25.9L793.5 245.1L795.8 246.9L796.6 248.9L796.6 256.2L795.8 258.3L793.5 260L460 426.8L456.5 427.9L452.5 428.3L448.4 427.9L445 426.8L6.5 207.5L4.2 205.8L3.4 203.8Z" fill="#E9F6EC" stroke="#07301F" stroke-width="2"/><path d="M235.1 280.3L219.6 260L204.1 249.3L188.5 240.9L173 233.9L157.5 227.7L141.9 221.8L126.4 216.2L110.9 210.6L95.4 205L79.8 199.2L64.3 193.2L48.8 186.9L33.3 179.4L17.7 171.6L17.7 196.4L235.1 305.1Z" fill="#fff" stroke="#07301F" stroke-width="1.8"/><path d="M17.7 188.2L235.1 296.9" fill="none" stroke="#6FA88C" stroke-width="1"/><path d="M17.7 180.1L235.1 288.8" fill="none" stroke="#6FA88C" stroke-width="1"/><path d="M564.9 115.4L549.4 95.1L533.9 84.4L518.3 76L502.8 69L487.3 62.8L471.7 56.9L456.2 51.3L440.7 45.7L425.2 40.1L409.6 34.3L394.1 28.3L378.6 22L363.1 14.5L347.5 6.7L17.7 171.6L33.3 179.4L48.8 186.9L64.3 193.2L79.8 199.2L95.4 205L110.9 210.6L126.4 216.2L141.9 221.8L157.5 227.7L173 233.9L188.5 240.9L204.1 249.3L219.6 260L235.1 280.3Z" fill="#fff" stroke="#07301F" stroke-width="2"/><path d="M493.8 107.3L470.5 94.9L447.2 85.1L423.9 76.3L400.6 67.9L377.3 59.4L354 50.6L330.7 41" fill="none" stroke="#BFEBD6" stroke-width="1.5"/><path d="M465.9 121.2L442.6 108.8L419.3 99L396.1 90.3L372.8 81.9L349.5 73.4L326.2 64.5L302.9 54.9" fill="none" stroke="#BFEBD6" stroke-width="1.5"/><path d="M438.1 135.1L414.8 122.8L391.5 112.9L368.2 104.2L344.9 95.8L321.6 87.3L298.3 78.4L275 68.8" fill="none" stroke="#BFEBD6" stroke-width="1.5"/><path d="M410.2 149.1L395 140.6L379.8 133.5L364.6 127.2L349.4 121.4L334.1 115.9L318.9 110.4L303.7 104.9" fill="none" stroke="#BFEBD6" stroke-width="1.5"/><path d="M382.4 163L359.1 150.6L335.8 140.8L312.5 132L289.2 123.6L265.9 115.1L242.6 106.3L219.3 96.7" fill="none" stroke="#BFEBD6" stroke-width="1.5"/><path d="M354.5 176.9L331.2 164.5L307.9 154.7L284.6 146L261.4 137.6L238.1 129.1L214.8 120.2L191.5 110.6" fill="none" stroke="#BFEBD6" stroke-width="1.5"/><path d="M326.7 190.8L303.4 178.4L280.1 168.6L256.8 159.9L233.5 151.5L210.2 143L186.9 134.1L163.7 124.5" fill="none" stroke="#BFEBD6" stroke-width="1.5"/><path d="M298.8 204.8L283.6 196.3L268.4 189.2L253.2 182.9L238 177.1L222.7 171.6L207.5 166.1L192.3 160.6" fill="none" stroke="#BFEBD6" stroke-width="1.5"/><path d="M271 218.7L247.7 206.3L224.4 196.5L201.1 187.7L177.8 179.3L154.5 170.8L131.2 162L108 152.4" fill="none" stroke="#BFEBD6" stroke-width="1.5"/><path d="M243.1 232.6L219.8 220.2L196.5 210.4L173.3 201.7L150 193.3L126.7 184.8L103.4 175.9L80.1 166.3" fill="none" stroke="#BFEBD6" stroke-width="1.5"/><path d="M782.3 248.9L452.5 413.8L452.5 389L782.3 224.1Z" fill="#fff" stroke="#07301F" stroke-width="1.8"/><path d="M235.1 280.3L250.6 275.5L266.1 280.3L281.7 287.5L297.2 296L312.7 305.3L328.3 315L343.8 324.9L359.3 334.8L374.8 344.7L390.4 354.4L405.9 363.9L421.4 373.2L436.9 381.2L452.5 389L452.5 413.8L235.1 305.1Z" fill="#fff" stroke="#07301F" stroke-width="1.8"/><path d="M452.5 405.6L235.1 296.9" fill="none" stroke="#6FA88C" stroke-width="1"/><path d="M452.5 397.4L235.1 288.8" fill="none" stroke="#6FA88C" stroke-width="1"/><path d="M564.9 115.4L580.4 110.6L596 115.4L611.5 122.6L627 131.1L642.5 140.4L658 150.1L673.6 160L689.1 169.9L704.6 179.8L720.2 189.5L735.7 199.1L751.2 208.3L766.7 216.3L782.3 224.1L452.5 389L436.9 381.2L421.4 373.2L405.9 363.9L390.4 354.4L374.8 344.7L359.3 334.8L343.8 324.9L328.3 315L312.7 305.3L297.2 296L281.7 287.5L266.1 280.3L250.6 275.5L235.1 280.3Z" fill="#fff" stroke="#07301F" stroke-width="2"/><path d="M550.3 135.5L573.6 146.4L596.9 159.9L620.1 174.5L643.4 189.3L666.7 204.1L690 218.6L713.3 232.3" fill="none" stroke="#BFEBD6" stroke-width="1.5"/><path d="M522.4 149.4L545.7 160.4L569 173.8L592.3 188.4L615.6 203.3L638.9 218.1L662.2 232.5L685.5 246.2" fill="none" stroke="#BFEBD6" stroke-width="1.5"/><path d="M494.6 163.4L517.9 174.3L541.2 187.8L564.5 202.3L587.7 217.2L611 232L634.3 246.4L657.6 260.1" fill="none" stroke="#BFEBD6" stroke-width="1.5"/><path d="M466.7 177.3L481.9 184L497.2 192.2L512.4 201.1L527.6 210.5L542.8 220.2L558 229.9L573.2 239.6" fill="none" stroke="#BFEBD6" stroke-width="1.5"/><path d="M438.9 191.2L462.2 202.1L485.5 215.6L508.8 230.2L532 245.1L555.3 259.8L578.6 274.2L601.9 288" fill="none" stroke="#BFEBD6" stroke-width="1.5"/><path d="M411 205.2L434.3 216.1L457.6 229.5L480.9 244.1L504.2 259L527.5 273.8L550.8 288.2L574.1 301.9" fill="none" stroke="#BFEBD6" stroke-width="1.5"/><path d="M383.2 219.1L406.5 230L429.8 243.4L453.1 258L476.3 272.9L499.6 287.7L522.9 302.1L546.2 315.8" fill="none" stroke="#BFEBD6" stroke-width="1.5"/><path d="M355.3 233L370.6 239.7L385.8 247.9L401 256.8L416.2 266.2L431.4 275.9L446.6 285.6L461.8 295.3" fill="none" stroke="#BFEBD6" stroke-width="1.5"/><path d="M327.5 246.9L350.8 257.8L374.1 271.3L397.4 285.9L420.6 300.8L443.9 315.5L467.2 329.9L490.5 343.7" fill="none" stroke="#BFEBD6" stroke-width="1.5"/><path d="M299.6 260.9L322.9 271.8L346.2 285.2L369.5 299.8L392.8 314.7L416.1 329.5L439.4 343.9L462.7 357.6" fill="none" stroke="#BFEBD6" stroke-width="1.5"/><path d="M572.4 123L759.8 221.8L460 371.7L272.6 272.9Z" fill="#fff" stroke="#07301F" stroke-width="0"/><path d="M343.8 252.8L493.7 332.3" fill="none" stroke="#BFEBD6" stroke-width="1.8"/><path d="M313.8 267.8L463.7 347.3" fill="none" stroke="#BFEBD6" stroke-width="1.8"/>`;
const css = `
.stumps-day{display:flex;flex-wrap:wrap;align-items:stretch}
.stumps-day .left{flex:1 1 460px;min-width:0;display:flex;flex-direction:column;gap:12px;padding:4vh 48px 3.4vh var(--side);background:var(--field);border-right:var(--pen)}.stumps-day .left>*{margin:0}.stumps-day .left>p{color:var(--ink-soft)}
.stumps-day h1{font:450 min(6vw,10vh,76px)/1 var(--title);letter-spacing:-.03em}.stumps-day .ground{flex:1;display:grid;place-items:center}.stumps-day .ground>div{width:min(100%,540px,52vh)}
.stumps-day .numbers{display:flex;flex-wrap:wrap;gap:4px 44px;padding-bottom:14px;border-bottom:1.3px solid var(--quiet)}.stumps-day .numbers div{display:flex;align-items:baseline;gap:12px}.stumps-day .numbers b{font:450 min(76px,9vh)/1 var(--title);letter-spacing:-.03em}.stumps-day .numbers div:first-child b{color:var(--ball)}.stumps-day .numbers span{font-size:17px;color:var(--ink-soft)}
.stumps-day .right{order:1;flex:1.35 1 560px;min-width:0;display:flex;flex-direction:column;gap:min(14px,1.6vh);padding:4vh var(--side) 3.4vh 56px}.stumps-day .right>*{margin:0}.stumps-day .soft{color:var(--ink-soft)}
.stumps-day h2{margin:0;font:450 min(5.2vw,9vh,70px)/1 var(--title);letter-spacing:-.03em;text-wrap:balance;overflow-wrap:anywhere}.stumps-day h2.long{font-size:min(3.2vw,5.6vh,42px);line-height:1.12;letter-spacing:-.035em}.stumps-day h2.very{font-size:min(2.6vw,4.4vh,33px);line-height:1.15;letter-spacing:-.03em}
.stumps-day .page{flex:1 1 180px;min-height:0;padding-bottom:1.4vh;display:grid;place-items:center}.stumps-day .page svg{display:block;width:100%;height:100%;max-height:470px;overflow:visible}
.stumps-day .talk{min-height:56px;display:flex;flex-wrap:wrap;align-items:center;gap:12px 24px}.stumps-day .ear{display:flex;flex-wrap:wrap;align-items:center;gap:12px 14px;font-weight:600}.stumps-day .ear .btn{white-space:nowrap}.stumps-day .talk:has([data-mic]:not([hidden]))+.buttons{visibility:hidden}
.stumps-day form{flex:1 1 320px;display:flex;align-items:center;height:54px;border-radius:99px;background:#fff;box-shadow:inset 0 0 0 2px var(--ink);padding:0 8px 0 24px}.stumps-day form input{flex:1;min-width:0;height:44px;border:0;background:none;padding:0;outline:0;color:var(--ink)}.stumps-day form:focus-within{box-shadow:inset 0 0 0 2px var(--ink),0 0 0 3px var(--field)}.stumps-day form input::placeholder{color:var(--ink-soft);opacity:1}.stumps-day form button{min-height:44px;padding:0 16px;border:0;background:none;font-weight:600;color:var(--ink)}
.stumps-day form .mic{width:42px;height:42px;min-height:0;padding:0;margin:0 12px 0 -16px}
.stumps-day .buttons{display:flex;flex-wrap:wrap;align-items:center;gap:12px 24px}
@media (max-height:760px) and (min-width:761px){.stumps-day .page{flex-basis:120px}.stumps-day .numbers span,.stumps-day .left>p{font-size:15px}}
@media (max-height:620px) and (min-width:761px){.stumps-day h2,.stumps-day h2.long{font-size:34px}}
@media (max-width:760px){.stumps-day .right{order:0;flex-basis:100%;padding:24px 20px;gap:14px;min-height:78vh}.stumps-day .left{order:1;flex-basis:100%;padding:24px 20px;border:0;border-top:var(--pen)}.stumps-day h2{font-size:12vw}.stumps-day h2.long{font-size:7.4vw}.stumps-day h2.very{font-size:6vw}.stumps-day h1{font-size:12vw}.stumps-day .ground>div{width:min(100%,400px)}.stumps-day .page{flex:none}.stumps-day .page svg{height:auto}.stumps-day form{flex-basis:100%}.stumps-day form input{font-size:16px}.stumps-day .buttons .btn{flex:1 1 auto}}`;

export default function stumps(el, game) {
  const { rules, art, inn, book } = game, day = rules.dayReport(inn), mine = inn.shots.filter(s => s.day === inn.day);
  // day.pages, day.runs, day.saved (wicket balls survived), day.out (true or false), day.lastPage.
  const read = mine.map(s => book.pages.find(p => p.page === s.page)).filter(Boolean).map(rules.textOf).join("\n").slice(-6000), talk = !game.quiet && game.leaf && read, page = (day.lastPage || 1) + 1;
  let round = 0, turn = 0, gone = false, said = "", last = null, playing = null;
  el.innerHTML = `<div class="stumps-day"><style>${css}</style>
    <section class="right" aria-live="polite">
      <p class="soft" data-no></p><h2 data-big></h2><p class="soft" data-en style="font-size:19px"></p>
      <div class="page"><svg viewBox="0 0 800 432" role="img" aria-label="An open book. Page ${page} is still empty">${BOOK}<g data-written transform="matrix(3.748 1.874 -3.748 1.874 527.400 160.900)"></g></svg></div>
      <div class="talk"><div class="ear" data-mic hidden><button type="button" class="btn red" data-done>${art.stop(18)}I'm done speaking</button><span role="status">${art.voice("Listening")}</span></div><div class="voice-at" data-voice></div>
        <form hidden>${game.mic.ok ? `<button type="button" class="mic" data-speak aria-label="Speak your answer" title="Speak your answer">${art.mic(22)}</button>` : ""}<input id="answer" maxlength="300" autocomplete="off" aria-label="Your answer" placeholder="${game.mic.ok ? "Press the mic, or type" : "Type it in any language"}"><button>Answer</button></form></div>
      <div class="buttons"><button type="button" class="btn red" data-keep hidden>Keep my guess</button><button type="button" class="link" data-hear hidden>Hear it</button><button type="button" class="link" data-again hidden>Say it again</button><button type="button" class="btn" data-home>Done</button><button type="button" class="link" data-skip hidden>Skip</button><button type="button" class="link" data-more>Read on</button><button type="button" class="link" data-resolve>Remind me every day</button><button type="button" class="link" data-talk hidden>Talk about the story</button></div>
    </section>
    <section class="left"><h1>So far</h1>
      <p>${art.esc(book.title)}.${day.lastPage ? ` You stopped at page ${day.lastPage}.` : ""}</p>
      <div class="ground"><div>${art.wheel(rules.wheel(inn))}</div></div>
      <div class="numbers"><div><b>${inn.runs}*</b><span>your score</span></div><div><b>${day.pages}</b><span>pages this time</span></div></div>
      <p>${day.out ? "You got out, but your page is safe." : day.saved ? `You survived ${day.saved === 1 ? "a wicket ball" : `${day.saved} wicket balls`} today.` : "Every line is a page you read."}</p>
    </section></div>`;
  const $ = s => el.querySelector(s), box = $("#answer"), big = (t, en = "", no = "") => { $("[data-big]").textContent = t; $("[data-big]").className = t.length > 90 ? "very" : t.length > 40 ? "long" : ""; $("[data-en]").textContent = en; $("[data-no]").textContent = no; };
  const micOff = () => { game.mic.stop(); $("[data-mic]").hidden = true; }, next = () => { micOff(); playing?.stop(); playing = null; return ++turn; };
  const main = b => { for (const x of [$("[data-keep]"), $("[data-home]")]) x.classList.toggle("red", x === b); };      // one green button at a time
  /* writes on the empty page */
  function write(text, red) {
    const lines = []; for (const w of String(text).split(/\s+/)) (lines.length && (lines.at(-1) + " " + w).length <= 13 ? lines[lines.length - 1] += " " + w : lines.push([...w].slice(0, 14).join(""))); const few = lines.slice(0, 5); if (lines.length > 5) few[4] += "…"; const size = few.length > 3 ? 5.8 : 7.2;
    $("[data-written]").innerHTML = `<text font-family="Literata, Kitab, serif" font-size="5.400" fill="#24523D">Page ${page}</text>` + few.map((l, i) => `<text y="${(12 + i * size * 1.25).toFixed(1)}" font-family="Literata, Kitab, 'Tiro Devanagari Hindi', serif" font-size="${size}" fill="${red ? "#E0263F" : "#07301F"}">${art.esc(l)}</text>`).join("");
  }
  async function speak(line) { const me = next(), l = await game.ready(line); if (!gone && me === turn) game.sound.say(l); }
  /* only when they press the microphone. It never opens by itself */
  async function listen() {
    const me = next(), old = () => gone || me !== turn, no = $("[data-no]"); let audio, spoke = false, on = false; game.sound.hush(.1); no.textContent = "Your browser may ask for the microphone. Press Allow.";
    try { audio = await game.mic.listen({ quiet: 3500, max: 27000, onLevel: v => { spoke ||= v > .04; if (old()) return; if (!on) { on = true; no.textContent = "The mic is on. Speak now, and press the red button when you are done."; $("form").hidden = true; $("[data-mic]").hidden = false; $("[data-done]").focus({ preventScroll: true }); } $("[data-mic] .bars").style.setProperty("--v", v); } }); }
    catch (e) { if (!old()) { micOff(); $("form").hidden = false; no.textContent = e.message === "stopped" ? "" : "The microphone is blocked. Allow it next to the address, or type."; } return; }      // stopped: they began to type
    if (!old()) spoke ? answer("", audio) : nothing();
  }
  /* no word was heard. That is not an answer */
  function nothing() { $("form").hidden = false; $("[data-skip]").hidden = round > 1; $("[data-no]").textContent = "I heard nothing, and the mic is off. Press the microphone and try again, or type."; next(); }
  function question(line) {
    said = line.show; big(line.show, line.en === line.show ? "" : line.en || "", `Question ${round + 1} of 3`); $("form").hidden = false; $("[data-skip]").hidden = round > 1; box.value = ""; write(""); speak(line); if (matchMedia("(pointer:fine)").matches) box.focus();
  }
  async function answer(text, audio) {
    const me = next(), n = round + 1; game.sound.hush(.2); $("form").hidden = $("[data-skip]").hidden = true; big("Let me think.", "", text ? `You said: "${text}"` : ""); let r, quiet;
    try { r = await game.api.presenter({ ...game.ctx(), round: n, read, text, before: said }, audio); } catch (e) { quiet = audio && e.status === 422; if (!quiet) console.error(e); }
    if (gone || me !== turn) return; if (quiet) { big(said, "", ""); return nothing(); } if (!r) return cut();
    if (r.verdict === "serious") { next(); const l = game.line("presenter_serious"); $(".page").style.visibility = "hidden"; $("[data-more]").hidden = true; game.sound.hush(1); main($("[data-home]")); if (r.help) { care(game, r.lang); return big(l.en || l.show); } return big("It's okay.", l.en || l.show); }      // no voice, no more questions
    round = n; if (n < 3) return question(r.line);
    last = { id: book.id, page, text: r.heard, day: inn.day, audio: audio || null };
    write(r.heard, true); big("Let's see if you are right.", audio ? "Your guess waits on the next page. We keep your voice on this device only." : "Your guess waits on the next page."); $("[data-keep]").hidden = $("[data-again]").hidden = false; $("[data-hear]").hidden = !audio; $("[data-more]").hidden = true; main($("[data-keep]")); speak(r.line);
  }
  /* the line to the studio is gone. Nothing is lost, and they can go */
  function cut() { next(); big("Saved!", "The line to the studio is gone. Your score and your page are safe."); main($("[data-home]")); }

  $("form").onsubmit = e => { e.preventDefault(); const t = box.value.trim(); if (t) answer(t); }; box.oninput = micOff; if (game.mic.ok) $("[data-speak]").onclick = listen; $("[data-done]").onclick = () => game.mic.done();
  $("[data-keep]").onclick = async () => { const b = $("[data-keep]"); b.disabled = true; if (!isSample()) try { await guess.keep(last); } catch (e) { console.warn(e); $("[data-en]").textContent = "This browser couldn't keep it. Your score is safe."; b.hidden = true; return main($("[data-home]")); } if (!gone) game.go("home"); };
  $("[data-hear]").onclick = () => { next(); game.sound.hush(.1); playing = guess.hear(last.audio); };
  $("[data-skip]").onclick = () => { round++; question(game.line(round === 1 ? "presenter_second" : "presenter_next")); };
  $("[data-again]").onclick = () => { $("[data-keep]").hidden = $("[data-again]").hidden = $("[data-hear]").hidden = true; $("[data-more]").hidden = false; main(null); round = 2; question(game.line("presenter_next")); };
  $("[data-home]").onclick = () => game.go("home"); $("[data-more]").onclick = () => game.go("crease"); $("[data-resolve]").onclick = () => resolve(game);
  const saved = () => { big("Saved!", `Page ${game.leaf?.page || page} is waiting for you. Come back any time.`); write("You are here", true); main($("[data-home]")); };
  /* he works out his first question while they wait. Only for somebody who asked for it */
  async function start() {
    const me = next(); $("[data-talk]").hidden = true; main(null); write(""); big("One moment.", "The presenter has a question about the pages you read."); const r = await game.api.presenter({ ...game.ctx(), round: 0, read }).catch(e => (console.error(e), null));
    if (gone || me !== turn) return; r?.line ? question(r.line) : cut();
  }
  $("[data-talk]").onclick = start; write("");
  game.sound.play("bell"); saved(); $("[data-talk]").hidden = !talk; game.either(game.note.soon || game.live("stumps_day", { today: day.pages, read: game.finished() }), 2800, "stumps_day").then(l => gone || turn || game.say(l));
  return () => { gone = true; game.mic.stop(); playing?.stop(); };
}
