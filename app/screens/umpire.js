/* THE THIRD UMPIRE: you say why you're leaving, in any language, and he answers. OWNER: person 1.
   The look: "The score", see docs/design-decisions.md. On the left what is at stake: the runs, and how far the next fifty is. On the right one question, and the place to answer it.
   Every word here is written in shared/words.json, in English and Hinglish. Sarvam translates it into the language they pick, live, also a line that is new today: core/words.js.
   His own words come from Sarvam, in the language they answered in.
   They type, or they press the microphone, press stop, check what was written down, and send it. Nothing they say is sent to him before they have seen it.
   The label with the bars says "Sarvam" only while Sarvam is really listening, thinking or speaking. */
import { words, tongue, htmlLang, inScript, loadWords, languageChip, openWith } from "../core/words.js";
const css = `
.ump{min-height:100vh;min-height:100dvh;height:100vh;height:100dvh;display:grid;grid-template-columns:42% 1fr;background:var(--bg);color:var(--ink);font:400 17px/1.5 var(--ui)}
.ump :is(p,h1,h2){margin:0;min-width:0;overflow-wrap:break-word;text-wrap:pretty}
.ump .sc{background:var(--green);color:#fff;padding:30px 48px 44px;display:flex;flex-direction:column;min-width:0;overflow:hidden}.ump .sc h2{font:600 17px/1.5 var(--ui)}
.ump .n{font:400 min(29vw,56vh)/.76 var(--title);letter-spacing:-.07em;margin:auto 0 30px -.05em;font-variant-numeric:lining-nums}.ump .n.three{font-size:min(19vw,50vh)}
.ump .need{font-size:24px;line-height:1.35}.ump .ticks{display:grid;grid-template-columns:repeat(50,1fr);gap:3px;margin-top:24px}.ump .ticks i{height:26px;box-shadow:inset 0 0 0 1px #8DB7A2}.ump .ticks i.on{background:#fff;box-shadow:none}
.ump .sig{margin-top:24px;font-size:16px;color:#C9DDD2}.ump .sig b{color:#fff;font-weight:600}
.ump .rs{display:flex;flex-direction:column;min-width:0;min-height:0}.ump .top{flex:none;display:flex;justify-content:flex-end;padding:18px 36px 0}
.ump .body{flex:1;min-height:0;display:flex;flex-direction:column;padding:4vh 7vw 40px 6vw}
.ump .stage{flex:1 1 auto;min-height:0;overflow-y:auto;padding:0 4px 16px;margin:0 -4px}.ump .stage>*{animation:ump-up .4s cubic-bezier(.2,.7,.2,1) backwards}@keyframes ump-up{from{opacity:0;transform:translateY(10px)}}
.ump h1{font:430 clamp(40px,min(5vw,10vh),76px)/1.03 var(--title);letter-spacing:-.035em;text-wrap:balance}.ump:not([lang=hi-Latn],[lang=en-IN]) h1{font-size:clamp(34px,min(4vw,8vh),58px);line-height:1.3;letter-spacing:0}
.ump .said{background:none;box-shadow:none;border-radius:0;padding:0;margin-bottom:18px;color:var(--ink-soft);font-size:18px}.ump .said p{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}.ump .said p+p{font-size:16px;-webkit-line-clamp:1}
.ump .line{margin-top:22px;font-size:22px;line-height:1.5;max-width:26em}.ump .line.long{font-size:19px}.ump .en{margin-top:10px;color:var(--ink-soft);max-width:34em}.ump :is(.line,.en):empty{display:none}
.ump .live{display:flex;align-items:center;gap:10px;min-width:0;font-size:17px;line-height:1.35;color:var(--ink-soft)}.ump .live b{font-weight:600;color:var(--ink)}.ump .stage .live{margin-top:24px}
.ump .live u{flex:none;width:3px;height:18px;border-radius:2px;background:var(--green);animation:ump-wave .9s ease-in-out infinite alternate}.ump .live u+u{margin-left:-7px;animation-delay:-.5s}.ump .live u+u+u{animation-delay:-.25s}.ump .live u+u+u+u{animation-delay:-.7s}@keyframes ump-wave{from{transform:scaleY(.25)}}
.ump .ask{flex:none;background:var(--face);border-radius:22px;padding:12px 18px 12px 12px;min-height:72px;display:flex;align-items:center;gap:14px}.ump .ask:focus-within{box-shadow:0 0 0 2px var(--green)}
.ump textarea{flex:1;min-width:0;height:28px;max-height:84px;border:0;background:none;resize:none;outline:0;padding:0;font:400 18px/28px var(--ui);color:var(--ink)}.ump textarea::placeholder{color:var(--ink-soft);opacity:1}
.ump .rnd{flex:none;display:grid;place-items:center;width:48px;height:48px;border:0;border-radius:50%;padding:0;background:var(--bg);color:var(--ink);transition:background .15s}.ump .rnd:hover{background:var(--field)}.ump .rnd.stop{background:var(--ball);color:#fff}.ump .rnd:disabled{opacity:.5;cursor:default}
.ump .tx{flex:none;min-height:44px;border:0;padding:0 6px;background:none;color:var(--green);font:600 17px/1.2 var(--ui)}.ump .tx.dim{color:var(--ink-soft)}
.ump .ear .live{flex:1}.ump .ear .bars{flex:none;gap:3px;color:var(--ball)}.ump .ear .bars i{width:3px}.ump .time{flex:none;font-variant-numeric:tabular-nums;color:var(--ink-soft)}
.ump .hint{flex:none;padding:12px 0 0 4px;min-height:44px;font-size:16px;line-height:1.45;color:var(--ink-soft)}.ump .hint.ask-again{color:var(--ink)}
.ump .acts{flex:none;display:flex;flex-wrap:wrap;align-items:center;gap:8px 26px;padding-top:10px}
.ump .go{min-height:54px;border:0;border-radius:99px;padding:10px 28px;background:var(--green);color:#fff;font:600 17px/1.25 var(--ui);transition:background .15s}.ump .go:hover{background:#0A4830}
.ump .no{min-height:54px;border:0;padding:8px 4px;background:none;color:var(--ink-soft);font:600 17px/1.25 var(--ui);text-align:left}.ump .no:hover{color:var(--ink)}
.tongue{position:relative;z-index:20}.chip{display:flex;align-items:center;gap:8px;min-height:44px;border:0;padding:0 8px;background:none;color:inherit;font:600 16px/1.3 var(--ui);white-space:nowrap}.chip::after{content:"";width:7px;height:7px;border:solid;border-width:0 1.6px 1.6px 0;transform:translateY(-2px) rotate(45deg)}
.tongue .list{position:absolute;right:0;top:50px;width:360px;max-width:calc(100vw - 32px);max-height:calc(100vh - 90px);overflow:auto;background:var(--face);color:var(--ink);border-radius:18px;padding:10px;box-shadow:0 18px 50px rgba(8,28,19,.2);font:400 17px/1.35 var(--ui)}
.tongue .list button{display:block;width:100%;border:0;border-radius:11px;padding:10px 14px;background:none;color:inherit;text-align:left}.tongue .list button:hover{background:#EFF5F1}.tongue .list [aria-checked=true]{background:var(--bg)}.tongue .list button:focus-visible{outline-offset:-3px}
.tongue .list b{display:flex;justify-content:space-between;font-weight:600}.tongue .list [aria-checked=true] b::after{content:"✓";color:var(--green)}.tongue .list small{display:block;color:var(--ink-soft);font-size:15px}.tongue .list p{margin:12px 14px 4px;color:var(--ink-soft);font-size:15px}.tongue .list div{display:grid;grid-template-columns:1fr 1fr}
@media (max-height:760px) and (min-width:761px){.ump .sc{padding:22px 40px 28px}.ump .n{margin-bottom:22px}.ump .need{font-size:21px}.ump .ticks{margin-top:16px}.ump .ticks i{height:20px}.ump .sig{margin-top:16px}.ump .top{padding-top:10px}.ump .body{padding-top:8px;padding-bottom:22px}.ump .line{margin-top:14px;font-size:20px}.ump .line.long{font-size:17px}.ump .stage .live{margin-top:14px}.ump .said{margin-bottom:10px}}
@media (max-width:760px){.ump{height:auto;display:flex;flex-direction:column}.ump .sc{flex:none;padding:16px 20px 20px}.ump .n,.ump .n.three{font-size:min(30vw,17vh);margin:22px 0 16px -.04em}.ump .need{font-size:19px;line-height:1.3}.ump .ticks{gap:2px;margin-top:12px}.ump .ticks i{height:14px}.ump .sig{margin-top:12px;font-size:15px}
 .ump .rs{flex:1}.ump .top{position:absolute;right:0;top:0;padding:6px 12px;color:#fff}.ump .sc h2{padding-right:150px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ump .body{padding:26px 20px 22px}.ump .stage{overflow:visible}.ump h1{font-size:38px}.ump:not([lang=hi-Latn],[lang=en-IN]) h1{font-size:31px}.ump .line{font-size:19px;margin-top:12px}.ump .line.long{font-size:17px}
 .ump .ask{padding-right:12px;gap:10px}.ump .acts{gap:6px}.ump .ear .live{flex-direction:column;align-items:flex-start;gap:0;font-size:16px;overflow-wrap:anywhere}.ump .time,.ump .ear .bars i:nth-child(n+6){display:none}.ump .go{width:100%}.ump .no{width:100%;min-height:48px;text-align:center}}
@media (prefers-reduced-motion:reduce){.ump *{animation:none!important;transition:none!important}}`;
const pic = {
  mic: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><rect x="8.500" y="2.500" width="7" height="12" rx="3.500"/><path d="M5 11.500a7 7 0 0 0 14 0M12 18.500v3"/></svg>`,
  stop: `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.500"/></svg>`,
};
const MOST = 300, LONGEST = 25000;      // letters the server takes, and milliseconds of talking. Saaras takes clips up to 30 seconds
let phoned = "";                                         // the page that somebody has already phoned about. Once for each page is enough
export default function umpire(el, game) {
  openWith(game); const { art, rules } = game, near = rules.near(game.inn, game.book);
  let round = 1, before = "", gone = false, turn = 0, late = 0, beat = 0, clock = 0, known = null, his = null, busy = false, asking = true;      // known: what Saaras heard, for as long as they don't change it. asking: his first question is still open
  el.innerHTML = `<style>${css}</style>
  <div class="ump" data-room>
    <section class="sc"><h2>${art.esc(game.book.title)}</h2><p class="n" data-n></p><p class="need" data-need></p><div class="ticks" data-ticks aria-hidden="true"></div><p class="sig">Powered by <b>Sarvam</b></p></section>
    <div class="rs">
      <div class="top" data-top></div>
      <div class="body">
        <div class="stage" data-stage>
          <div class="said" data-said hidden><p data-heard></p><p data-heard-en></p></div>
          <h1 data-big aria-live="polite"></h1>
          <p class="line" data-show aria-live="polite"></p>
          <p class="en" data-en></p>
          <p class="live" data-live role="status" hidden></p>
        </div>
        <form class="ask" data-form><button type="button" class="rnd" data-talk>${pic.mic}</button><textarea id="excuse" rows="1" maxlength="${MOST}" autocomplete="off" enterkeyhint="send" aria-describedby="hint"></textarea><button class="tx" data-send disabled hidden></button></form>
        <div class="ask ear" data-mic hidden><button type="button" class="rnd stop" data-heard-all>${pic.stop}</button>${art.bars()}<p class="live" data-ear role="status"></p><span class="time" data-time>0:00</span><button type="button" class="tx dim" data-drop></button></div>
        <p class="hint" id="hint" data-hint role="status"></p>
        <div class="acts" data-buttons></div>
      </div>
    </div>
  </div>`;
  const $ = s => el.querySelector(s), box = $("#excuse"), room = $("[data-room]"), fine = matchMedia("(pointer:fine)").matches;

  /* ---------- the words ----------
     Everything with words in it is painted by name, and remembers what it was given. So when they pick another language, all of it is painted again. */
  const given = {}, by = `<b>Sarvam</b> `;
  const painters = {
    fixed() {
      room.lang = htmlLang(); box.placeholder = words("ph"); box.setAttribute("aria-label", words("ask")); $("[data-send]").textContent = words("send"); $("[data-drop]").textContent = words("cancel");
      for (const [s, key] of [["[data-talk]", "talk"], ["[data-heard-all]", "stop"]]) { $(s).title = words(key); $(s).setAttribute("aria-label", words(key)); }
    },
    score(calm) {                                        // calm: this is no moment to count what is missing
      const { runs } = game.inn, m = rules.near(game.inn, game.book), n = $("[data-n]"); n.textContent = runs; n.classList.toggle("three", runs > 99);
      $("[data-need]").textContent = m && !calm ? words("need", { n: m.left, mark: m.mark }) : words("page", { p: game.leaf.page }); $("[data-ticks]").hidden = !!calm;
      $("[data-ticks]").innerHTML = Array.from({ length: 50 }, (_, i) => `<i${i < runs % 50 ? ' class="on"' : ""}></i>`).join("");
    },
    big(key, fill) { $("[data-big]").textContent = key ? words(key, fill) : ""; $("[data-big]").hidden = !key; },
    hint(key, again, fill) { $("[data-hint]").textContent = key ? words(key, fill) : ""; $("[data-hint]").classList.toggle("ask-again", !!again); },
    live(key, sarvam) { $("[data-live]").hidden = !key; $("[data-live]").innerHTML = key ? (sarvam ? `<u></u><u></u><u></u><u></u>${by}` : "") + `<span>${words(key)}</span>` : ""; },
    ear(key) { $("[data-ear]").innerHTML = (game.api.live ? by : "") + `<span>${words(key)}</span>`; },
    buttons(...list) { $("[data-buttons]").replaceChildren(...list.map(([key, main, then, fill, own]) => { const b = document.createElement("button"); b.type = "button"; b.className = main ? "go" : "no"; b.dataset.do = key; b.textContent = own || words(key, fill); b.onclick = then; return b; })); },
  };
  const paint = Object.fromEntries(Object.entries(painters).map(([name, f]) => [name, (...args) => { given[name] = args; f(...args); }]));
  const put = l => {                                     // his own words. The English under them is for somebody who reads in English, when he has answered in another language
    his = l; const { show } = inScript(l), own = tongue() === "en-IN" && l.en && l.en !== show ? l.en : ""; $("[data-show]").textContent = show; $("[data-show]").className = "line" + (show.length > 120 ? " long" : ""); $("[data-en]").textContent = own;
  };
  /* They picked another language after he had answered. His answer follows, or goes away when nobody can translate it: the big words say enough, and two languages on one page look broken */
  async function follow() {
    const l = his?.from || his, to = game.state.lang; if (!l?.show || (l.lang || "hi-IN") === to) return put(l || { show: "" });
    const none = { show: "", from: l }, en = l.en || (l.lang === "en-IN" ? l.show : ""); put(none);      // from: what he really said, for when they switch back
    const t = en && to !== "hi-IN" ? await game.ready({ show: l.show, speak: l.speak || l.show, en }) : none; if (!gone && his === none && t.lang === to) put({ ...t, from: l });
  }
  const arrive = () => { $("[data-stage]").scrollTop = 0; $("[data-stage]").querySelectorAll(":scope > *").forEach(e => { e.style.animation = "none"; void e.offsetWidth; e.style.animation = ""; }); };
  const back = () => game.go("crease"), page = `${game.book.id}/${game.inn.no}/${game.inn.i}`; let soon = null, verdict = "";
  /* He has decided, and they read on: first somebody from the story phones. Never after a serious reason, and never before he has decided. */
  /* The last three pages they have finished, so that there is enough to find an open question in, whatever book it is. It is asked for while he thinks, so that it is there when they press */
  const story = () => game.book.pages.slice(Math.max(0, game.inn.i - 3), game.inn.i).map(rules.textOf).join("\n\n").slice(-6000) || game.finished();
  const phone = () => { if (phoned !== page && story().trim()) soon ||= game.api.call({ ...game.ctx(), read: story() }).catch(() => null); };
  const readOn = () => { if (!soon) return back(); phoned = page; game.go("call", { soon, how: { short_time: "retired_hurt", wrong_book: "wrong_book", retired_hurt: "retired_hurt" }[verdict] || "retired_out" }); };
  const out = how => { game.play("leave", how); game.api.log("leave", game.leaf.page); game.go("home"); };

  /* The place to answer is one of these: "write", "listen", "read" (it is being written down) or "" (nothing to answer now). */
  function answer(how) {
    busy = how === "listen" || how === "read"; $("[data-form]").hidden = how !== "write"; $("[data-mic]").hidden = !busy; $("[data-hint]").hidden = !how;
    $("[data-time]").hidden = $("[data-mic] .bars").hidden = how === "read"; if (how === "read") $("[data-heard-all]").disabled = true; fit();
  }
  function fit() { box.style.height = "28px"; if (box.scrollHeight > 28) box.style.height = Math.min(84, box.scrollHeight) + "px"; $("[data-send]").hidden = $("[data-send]").disabled = busy || !box.value.trim(); }
  /* Every new thing that happens is a new turn. What an old turn was still waiting for no longer counts. */
  const next = () => { game.mic.stop(); clearInterval(beat); clearInterval(clock); clearTimeout(late); paint.live(); return ++turn; };
  const waits = () => !["hinglish", "hi-IN", "en-IN"].includes(tongue());      // our prepared lines are written in Hindi and English. The server translates them for the others
  async function speak(line, ours) {
    const mine = next(), old = () => gone || mine !== turn; if (ours) put(waits() ? { show: "" } : line);
    const l = await game.ready(line); if (old()) return;      // the server took so long that something else has happened
    if (ours && waits() && l.lang !== game.state.lang) return put({ show: "" });      // nobody could translate it. The big words are in their language, and they say enough
    if (ours || l.show !== line.show) put(l); if (game.api.live && l.audio && !game.state.mute) paint.live("speaking", true);
    await game.sound.say(l); if (!old()) paint.live();
  }

  /* ---------- saying it: record, stop, check, send ---------- */
  async function record() {
    if (!game.mic.ok) return again("novoice");           // the button stays, or they would look for it
    const mine = next(), old = () => gone || mine !== turn, stop = $("[data-heard-all]"), bars = $("[data-mic] .bars"); let audio, spoke = false, began = 0;
    game.sound.hush(.1); answer("listen"); paint.ear("listening"); paint.hint("allow"); $("[data-time]").textContent = "0:00"; bars.style.setProperty("--v", 0); stop.disabled = true;
    const started = () => { began = Date.now(); stop.disabled = false; stop.focus({ preventScroll: true }); paint.hint(); clock = setInterval(() => { const s = Math.floor((Date.now() - began) / 1000); $("[data-time]").textContent = `0:${String(s).padStart(2, "0")}`; }, 250); };
    try { audio = await game.mic.listen({ max: LONGEST, quiet: 3500, onLevel: v => { if (old()) return; if (!began) started(); spoke ||= v > .04; bars.style.setProperty("--v", v); } }); }
    catch (e) { if (!old()) again({ NotAllowedError: "blocked", NotFoundError: "nomic" }[e.name] || "nostart"); return; }
    if (old()) return; clearInterval(clock);
    if (!spoke) return again("silent");
    answer("read"); paint.ear("writing"); paint.hint(); let h;
    try { h = await game.api.hear(game.ctx(), audio); }
    catch (e) { if (!old()) again({ 422: "nowords", 501: "novoice" }[e.status] || "noline"); return; }
    if (old()) return;
    box.value = h.heard.slice(0, MOST); known = { text: box.value.trim(), said_en: (h.heard_en || "").slice(0, 600), said_lang: h.lang }; answer("write");
    paint.hint("heard", false, { lang: h.lang_name }); box.focus({ preventScroll: true }); box.setSelectionRange(box.value.length, box.value.length);
  }
  function again(why) { next(); answer("write"); paint.hint(why, true); if (fine) box.focus({ preventScroll: true }); }
  $("[data-talk]").onclick = record;
  $("[data-heard-all]").onclick = () => game.mic.done();
  const drop = () => { next(); answer("write"); paint.hint(); $("[data-talk]").focus({ preventScroll: true }); }; $("[data-drop]").onclick = drop;
  box.oninput = () => { if ($("[data-hint]").classList.contains("ask-again")) paint.hint(); fit(); };
  box.onkeydown = e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $("[data-form]").requestSubmit(); } };
  $("[data-form]").onsubmit = e => { e.preventDefault(); const text = box.value.trim(); if (text && !busy) tell(text); };

  /* ---------- he decides ---------- */
  const said = (text, en = "") => { $("[data-said]").hidden = !text; $("[data-heard]").textContent = text ? `“${text}”` : ""; $("[data-heard-en]").textContent = tongue() === "en-IN" && en !== text ? en : ""; };
  async function tell(text) {
    const mine = next(), then = picks; let r; asking = false; game.sound.hush(.2); answer(""); paint.buttons(); put({ show: "" }); said(text); paint.big(); arrive();
    paint.live("thinking", game.api.live); game.sound.play("heart"); beat = setInterval(() => game.sound.play("heart"), 1100); late = setTimeout(() => paint.live("slow", game.api.live), 7000);
    phone(); const keep = game.state.speak?.lang === game.state.lang;      // they picked this language themselves, so he answers in it. Two languages on one page look broken
    const sure = known?.text === text ? { said_en: known.said_en, said_lang: known.said_lang } : {};
    try { r = await game.api.umpire({ ...game.ctx(), text, ...sure, keep, round, before, near, now, read: game.finished() }); } catch (e) { console.error(e); }
    if (gone || mine !== turn) return;
    next(); game.sound.hush(.2);
    if (r) { decide(r); if (then !== picks) follow(); return; }      // they changed the language while he was thinking
    paint.big("lost"); put({ show: "" }); answer("write"); $("[data-form]").hidden = true; paint.hint("lostline", true); arrive();      // bad light: nobody loses runs
    paint.buttons(["again", true, () => tell(text)], ["leave", false, () => out("retired_hurt")], ["stay", false, back]);
  }
  /* r is the server's answer. With only a verdict, they pressed a button and said nothing. */
  function decide(r) {
    asking = false; answer(""); said(r.heard, r.heard_en); if (r.heard) before = r.heard; const runs = game.inn.runs;
    const line = r.line || game.line({ not_out: "not_out_" + round }[r.verdict] || r.verdict), foreign = !r.line && waits();
    put(foreign ? { show: "" } : line);      // speak() brings the translation. After a serious reason nothing is spoken, and the big words are the kind ones
    if (r.verdict === "not_out") paint.big("out" + round); else if (r.verdict === "retired_hurt") paint.big(runs ? "safe" : "place", { n: runs }); else paint.big({ short_time: "short", wrong_book: "wrong", serious: "serious" }[r.verdict]);
    arrive();
    if (r.verdict === "serious") {                       // no voice, no crowd, no persuading
      next(); game.sound.hush(1); paint.score(true); soon = null;
      return paint.buttons(["close", true, () => out("serious")]);
    }
    verdict = r.verdict; phone();
    if (r.verdict === "not_out") {                       // he asks twice. The third time, you walk.
      game.sound.play("chant", .8);
      if (round === 1) { round = 2; box.value = ""; known = null; answer("write"); paint.hint(); choices(); return speak(line, !r.line); }
      // the button that costs runs comes first, so that it never appears under a finger that is still clicking
      paint.buttons(["walk", false, walk, { n: runs }], ["last", true, readOn]);
    }
    const bye = r.line?.bye, fits = bye && !(tongue() === "hi-IN" && /[a-z]/i.test(bye));      // bye is his, and fits their reason
    if (r.verdict === "retired_hurt") paint.buttons(["close", true, () => out("retired_hurt"), {}, fits ? bye : ""], ["more", false, readOn]);
    if (r.verdict === "short_time") { game.play("shortDay"); paint.buttons(["playshort", true, readOn]); }
    if (r.verdict === "wrong_book") paint.buttons(["pick", true, () => out("wrong_book")], ["give", false, readOn]);
    speak(line, !r.line);
  }
  function walk() {
    next(); const line = game.line("walk"); put(waits() ? { show: "" } : line); paint.big("walked"); said(""); arrive();
    game.play("leave", "retired_out"); paint.score(true); paint.buttons(["close", true, () => game.go("home")]);
  }
  function choices() {
    paint.buttons(round === 1 ? ["stay", true, readOn] : ["last", true, readOn], [round === 1 ? "quiet" : "leaving", false, () => decide({ verdict: "not_out" })]);
  }
  /* He says "hold on" at once, and while he says it Sarvam finishes his question: about the page they have just closed, or how near the fifty is. So it is another one every time */
  let now = null, why = game.note.why; const think = () => (near ? game.ready(game.line("why_near", { mark: near.mark, turns: near.turns })) : game.live("why", { read: game.finished() }));
  async function ask() {
    why ||= think(); const hold = speak(game.line("hold"), true), mine = turn; await hold; if (gone || mine !== turn) return;
    const l = await game.either(why, 2600, "why"); if (gone || mine !== turn) return; now = l.now; if (l.audio) put(l); speak(l, !l.audio);
  }
  const again_in = () => { for (const name in given) painters[name](...given[name]); fit(); };
  let picks = 0;
  /* They picked a language. The page stays as it is until the words are here, a second or two the first time. Then all of it changes at once */
  async function pick() {
    const mine = ++picks, free = $("[data-live]").hidden; if (free) paint.live("translating", game.api.live);
    await loadWords(game); if (gone || mine !== picks) return;
    if (free && given.live[0] === "translating") paint.live(); again_in(); chip.redraw(); if (asking && !busy) { why = think(); ask(); } else follow();
  }
  const chip = languageChip(game, pick); $("[data-top]").append(chip);
  paint.fixed(); paint.score(); paint.big("ask"); paint.hint(); answer("write"); choices();
  loadWords(game).then(fresh => { if (fresh && !gone && !picks) { again_in(); chip.redraw(); } });
  const keys = e => { if (e.key !== "Escape") return; busy ? drop() : back(); }; addEventListener("keydown", keys);
  ask(); game.api.log("ask", game.leaf.page); if (fine) box.focus();      // on a phone the keyboard would jump over the question
  return () => { gone = true; next(); removeEventListener("keydown", keys); };
}
