import { words, tongue, htmlLang, inScript, loadWords, languageChip, openWith } from "../core/words.js";
/* THE WICKET BALL: every page ending in 0. OWNER: person 3. Pictures: docs/screens/06-wicket.png and 07-umpires-call.png. Tasks: docs/5-MATCH.md
   WORKS NOW: the hush, he asks, the microphone that opens when they press it, typing (one red button does it all: speak, done speaking, send), "I don't remember", the ball rolls in, the stumps answer one after another, and every result.
   The words are in shared/words.json, and Sarvam translates them into the language they pick at the top. Only what stands on the stumps stays in the words of the book.
   Without a key the microphone stays shut: the stand-in can't hear, and would call every stump missed. */
const css = `
.wkt{height:100vh;overflow:hidden;display:flex;flex-direction:column}
.wkt header{flex:none;height:64px;display:flex;align-items:center;justify-content:space-between;gap:32px;padding:8px var(--side) 0;color:var(--ink-soft)}.wkt header>*{flex:1 1 0;min-width:0}.wkt header>:nth-child(2){flex:2 1 0;text-align:center;color:var(--ink);font-weight:600}.wkt header>:last-child{text-align:right}.wkt header b{font:450 19px/1.3 var(--title);letter-spacing:-.02em;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wkt .field{flex:1;min-height:0;display:flex;flex-direction:row-reverse;gap:min(72px,5vw);padding:0 var(--side)}
.wkt .left{flex:1 1 0;min-width:0;max-width:calc((100vh - 250px)*1.2857);margin:0 auto;display:flex;flex-direction:column;justify-content:flex-end;gap:16px}
.wkt .signs{flex:none;height:132px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:end;gap:12px}
.wkt .sign{background:var(--face);border:var(--pen);border-radius:12px;padding:12px 10px;text-align:center}.wkt .sign b{display:block;font:450 min(20px,2.7vh)/1.2 var(--title);letter-spacing:-.02em}.wkt .sign span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:4;overflow:hidden;font-size:15px;line-height:1.25;margin-top:3px}.wkt .sign span.tiny{font-size:13.5px;line-height:1.2;-webkit-line-clamp:5}
.wkt .sign.safe,.wkt .sign.call,.wkt .sign.gone,.wkt .sign.none{text-align:left;padding:10px 12px}.wkt .sign.safe{background:var(--green);border-color:var(--green);color:#fff}.wkt .sign.call{border-style:dashed}.wkt .sign.none{background:none;border-color:var(--quiet);color:var(--ink-soft)}.wkt .sign.gone{border-color:var(--ball);color:var(--ball)}
.wkt .pitch{flex:0 1 auto;min-height:0}
.wkt .right{flex:1.15 1 0;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:min(24px,2.6vh);padding-bottom:24px}.wkt .right>*{margin:0;min-width:0}
.wkt .ask{margin:0;font:450 min(7.4vw,13.5vh,108px)/.95 var(--title);letter-spacing:-.03em;text-wrap:balance}
.wkt h1{margin:0;font:450 26px/1.3 var(--title);letter-spacing:-.02em}.wkt h1.long{font-size:21px}.wkt .right p:not(.ask){margin:0;font-size:min(18px,2.8vh);line-height:1.4;color:var(--ink-soft)}
.wkt h2{margin:0;font:450 min(150px,19vh,10vw)/.9 var(--title);letter-spacing:-.03em}.wkt h2.two{font-size:min(100px,13vh,7vw)}.wkt h2.red{color:var(--ball)}
.wkt .right p.then{font:450 max(20px,min(28px,4vh))/1.3 var(--title);letter-spacing:-.02em;color:var(--ink);text-wrap:balance}
.wkt form{display:flex;flex-direction:column;gap:14px}.wkt textarea{display:block;resize:none;overflow:auto;border:0;border-radius:14px;padding:14px 18px;min-height:52px;font:inherit;font-size:18px;line-height:24px;background:var(--face);box-shadow:inset 0 0 0 2px var(--ink);color:var(--ink);width:100%}
.wkt .row{display:flex;flex-wrap:wrap;gap:12px 24px;align-items:center}.wkt .right .voice-at{position:absolute;right:16px;top:-30px;z-index:3}
.wkt .said b{font-size:max(19px,min(23px,3.4vh));display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
.wkt .side{display:flex;align-items:center;justify-content:flex-end;gap:14px}.wkt:not([lang=hi-Latn],[lang=en-IN]) :is(.ask,h1,h2,.mt){letter-spacing:0!important;line-height:1.25!important}
.wkt .stump.gone{transform:rotate(var(--fall))}.wkt .stump.call{transform:rotate(3deg)}.wkt .bail.off{opacity:0}
@media (max-width:820px),(max-height:480px){.wkt .right .voice-at{top:-46px}.wkt{height:auto;min-height:100vh;overflow:visible}.wkt header{height:auto;flex-wrap:wrap;gap:4px 16px;padding:14px 20px}.wkt header>:nth-child(2){order:3;flex-basis:100%;text-align:left}.wkt .field{flex-direction:column;padding:0 20px 24px;gap:18px}.wkt .left{flex:none;width:100%;max-width:440px}.wkt .right{flex:none;padding:0;gap:14px}.wkt .left{gap:12px}.wkt .signs{height:auto;min-height:0;align-items:stretch;gap:8px}.wkt .sign{display:grid;align-content:center;padding:10px 8px}.wkt .sign b{font-size:16px}.wkt .sign:is(.safe,.call,.gone,.none){align-content:start;padding:9px 10px}.wkt .pitch{width:100%;overflow:hidden}.wkt .pitch svg{height:min(22vh,170px)!important;width:100%}.wkt:has([data-form]) .pitch svg{height:min(17vh,150px)!important}.wkt:has([data-form]) [data-en]{display:none}.wkt form label{font-size:16px;line-height:1.35}.wkt h1,.wkt h1.long{font-size:19px}.wkt .right p:not(.ask):not(.then){font-size:16px}.wkt form{gap:12px}.wkt .row{gap:6px 22px}.wkt header>:last-child{white-space:nowrap}.wkt header{background:none}.wkt .ask{font-size:min(12.4vw,64px)}.wkt h2{font-size:min(19vw,24vh)}.wkt h2.two{font-size:min(14vw,20vh)}.wkt.typing :is(.pitch,.ask){display:none}}      /* typing: with the keyboard open, the three clues and the box have to fit in half a window */
@media (max-width:820px) and (max-height:650px){.wkt header{padding:8px 20px}.wkt .field{gap:10px;padding-bottom:12px}.wkt .right{gap:10px}.wkt .ask{font-size:9vw}.wkt .pitch svg{height:15vh!important}.wkt h2{font-size:min(16vw,20vh)}}
@media (max-width:820px) and (max-height:600px),(max-height:480px){.wkt label{position:absolute;opacity:0;pointer-events:none}}
@media (max-height:480px){.wkt header{padding:6px 20px}.wkt header>:nth-child(2){order:0;flex:2 1 0;text-align:center}.wkt .left{display:contents}.wkt .signs{order:-1;width:100%;max-width:440px;margin:0 auto}.wkt .pitch{order:1}.wkt .ask{font-size:12vh}.wkt form{flex-direction:row;flex-wrap:wrap}.wkt .write{flex:1 1 300px}}
@media (prefers-reduced-motion:no-preference){
.wkt{animation:hush .6s ease-out}@keyframes hush{from{opacity:0}}
.wkt .ball.now{transform-box:fill-box;transform-origin:center;animation:bowl .8s cubic-bezier(.5,0,.4,1)}@keyframes bowl{45%{transform:translate(60px,120px) scale(1.8)}75%{transform:translate(0,-12px) scale(.94) rotate(-300deg)}100%{transform:rotate(-360deg)}}
.wkt .stump.gone.now{animation:fallen .5s cubic-bezier(.4,0,.5,1.5)}@keyframes fallen{from{transform:none}}
.wkt .stump.call.now{animation:wobble 1.2s ease-in-out}@keyframes wobble{0%{transform:none}14%{transform:rotate(9deg)}32%{transform:rotate(-7deg)}50%{transform:rotate(7deg)}66%{transform:rotate(-5deg)}82%{transform:rotate(6deg)}100%{transform:rotate(3deg)}}
.wkt .bail.off.now{animation:flyoff .9s cubic-bezier(.2,.6,.6,1)}@keyframes flyoff{from{transform:none;opacity:1}70%{opacity:1}to{transform:translate(70px,-220px) rotate(260deg);opacity:0}}
.wkt h2{animation:word .3s cubic-bezier(.2,1.5,.4,1)}@keyframes word{from{transform:scale(1.25);opacity:0}}}`;
const FALL = ["-13deg", "11deg", "15deg"], LABEL = { safe: "mem_safe", call: "mem_call", gone: "mem_gone", none: "mem_nodecision" };

export default function wicket(el, game) {
  const { art, rules } = game, leaf = game.leaf, three = leaf?.stumps;
  const next = what => (what?.last ? ["finish"] : what?.dayDone && game.inn.today === game.inn.target && game.inn.target < rules.OVER ? ["stumps"] : ["crease", { over: !!what }]);      // over: the reading page has a strip below the book, where they go on or stop. A day the umpire made shorter ends at once
  if (!three) { const what = leaf && rules.isWicketBall(leaf.page) ? game.play("badLight") : null; setTimeout(() => game.go(...next(what))); return; }      // an uploaded book whose stumps could not be made

  openWith(game); let retell = null, hers = null, gone = false, turnNo = 0, beat = 0, clock = 0, before = null; const later = [], wait = ms => new Promise(r => later.push(setTimeout(r, ms)));      // before: what the first try saved, when they take the review
  el.innerHTML = `<style>${css}</style><div class="wkt"><header><b data-score></b><div><span class="mt thick" data-title></span><span data-top></span></div><div class="side"><span data-review></span></div></header>
    <div class="field"><section class="left" aria-label="The three stumps"><div class="signs"></div><div class="pitch"></div></section><section class="right" aria-live="polite"></section></div></div>`;
  const $ = s => el.querySelector(s), right = html => { $(".right").innerHTML = html + `<div class="voice-at" data-voice></div>`; };
  /* Every word on this page knows its name in shared/words.json. So when they pick another language, all of it is written again where it stands */
  const set = (e, key = "", fill = {}) => { e.dataset.w = key; e.dataset.fill = JSON.stringify(fill); e.textContent = key ? words(key, fill) : ""; }, w = (key, fill = {}) => `<span data-w="${key}" data-fill="${art.esc(JSON.stringify(fill))}">${art.esc(words(key, fill))}</span>`;
  function reword() {
    $(".wkt").lang = htmlLang(); const all = words("mem_title").split(" "); $("[data-title]").innerHTML = all.length > 1 ? `${art.esc(all.slice(0, -1).join(" "))} <i>${art.esc(all.at(-1))}</i>` : `<i>${art.esc(all[0])}</i>`;
    el.querySelectorAll("[data-w]").forEach(e => { if (e.dataset.w) e.textContent = words(e.dataset.w, JSON.parse(e.dataset.fill)); }); const box = $("#memory"); if (box) { box.placeholder = words(canSpeak() ? "mem_or" : "mem_here"); box.setAttribute("aria-label", words("mem_ask")); }
  }
  const head = (top, fill) => { $("[data-score]").textContent = `${game.state.name || "Batter"} ${game.inn.runs}*`; set($("[data-top]"), top, fill); set($("[data-review]"), rules.hasReview(game.inn) ? "mem_one" : "mem_zero"); };
  /* call: "" shows the cue, still to come. text is the idea, or only the cue when the answer must stay a secret */
  const signs = list => { $(".signs").innerHTML = list.map(s => `<div class="sign ${s.call}"><b>${s.call ? w(LABEL[s.call]) : art.esc(s.cue)}</b>${s.call ? `<span class="${s.text.length > 55 ? "tiny" : ""}" title="${art.esc(s.text)}">${art.esc(s.text)}</span>` : ""}</div>`).join(""); };
  /* Draws the stumps. now: the one that has just been decided. Only that one moves, and the bails it takes with it. */
  function draw(calls, now = -1) {
    const old = [...el.querySelectorAll(".bail")].map(b => b.classList.contains("off")); $(".pitch").innerHTML = art.stumps(calls);
    el.querySelectorAll(".stump").forEach((s, i) => { s.style.setProperty("--fall", FALL[i]); s.classList.toggle("now", i === now); });
    if (now >= 0) el.querySelectorAll(".bail").forEach((b, i) => b.classList.toggle("now", b.classList.contains("off") && !old[i]));
  }
  /* Every new thing that happens is a new turn. What an old one was still waiting for no longer counts. */
  const small = matchMedia("(pointer:coarse)").matches, typing = on => $(".wkt").classList.toggle("typing", on && small), step = () => { typing(false); game.mic.stop(); clearInterval(clock); clearInterval(beat); answer("write"); return ++turnNo; };

  /* ---------- he asks, they answer ---------- */
  const put = l => { const { show } = inScript(l); $("[data-show]").textContent = show; $("[data-show]").className = show.length > 60 ? "long" : ""; $("[data-en]").textContent = l.en === l.show ? "" : l.en || ""; };
  /* Our prepared lines are Hindi and English. Until Sarvam has said one in their language, only the English under it stands there: two languages on one page look broken. in_ asks once more when they have picked another language in between */
  const early = l => (["hinglish", "hi-IN", "en-IN"].includes(tongue()) || l.lang === game.state.lang ? l : { show: "", en: l.en }), in_ = async l => (!l?.show || (l.lang || "hi-IN") === game.state.lang ? l : game.ready(game.state.lang === "en-IN" && l.en ? { show: l.en, speak: l.en, en: l.en } : { show: l.show, speak: l.speak || l.show, en: l.en || l.show }));
  async function ask(line, pause = 0) {          // line: or the promise of one
    const mine = step(); if (line.show) put(early(line)); const [first] = await Promise.all([Promise.resolve(line).then(game.ready), wait(pause)]), l = await in_(first); if (gone || mine !== turnNo) return;
    put(l); await game.sound.say(l);
  }
  function question() {
    head(game.inn.freeHit ? "mem_free" : "mem_top", { p: leaf.page }); draw(); retell = () => how === "write" && ask(game.line(before ? "again" : "wicket"));
    signs(three.map((s, i) => ({ ...s, call: before && before[i] !== "gone" ? before[i] : "", text: s.idea })));
    right(`<p class="ask">${w(before ? "mem_once" : "mem_ask")}</p><div><h1 data-show></h1><p data-en style="margin-top:6px"></p></div>
      <form data-form><label for="memory">${w(before ? "mem_white" : game.mic.ok ? "mem_say" : "mem_type")}</label><div class="write"><textarea id="memory" rows="1" maxlength="300" autocomplete="off" enterkeyhint="send"></textarea><div class="ear" data-mic role="status" hidden><i class="dot"></i><b data-ear></b><span class="time" data-time></span>${art.bars()}</div></div>
        <div class="row"><button type="button" class="btn red" data-dictate>${art.mic(22)}${w("talk")}</button><button type="button" class="btn red" data-heard-all>${art.stop(20)}${w("mem_done")}</button><button class="btn red" data-send>${w("mem_send")}</button><button type="button" class="link" data-more>${w("mem_more")}</button><button type="button" class="link" data-drop>${w("cancel")}</button><button type="button" class="link" data-blank>${w("mem_none")}</button></div><p data-hint role="status"></p></form>`);
    $("[data-form]").onsubmit = e => { e.preventDefault(); const text = $("#memory").value.trim(); if (how !== "write") return; if (text) judge(text); else $("#memory").focus(); };
    $("[data-blank]").onclick = () => { step(); game.sound.hush(.2); decide(three.map(() => "gone")); };
    $("[data-heard-all]").onclick = () => game.mic.done(); $("[data-dictate]").onclick = $("[data-more]").onclick = dictate; $("[data-drop]").onclick = () => { step(); hint("mem_closed"); }; $("#memory").oninput = () => { hint(""); answer("write"); }; $("#memory").onkeydown = e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $("[data-form]").requestSubmit(); } }; $("#memory").onfocus = () => typing(true); reword(); answer("write"); if (matchMedia("(pointer:fine)").matches) $("#memory").focus();      // on a phone the keyboard would jump over the question
  }
  const hint = (key, fill) => { const p = $("[data-hint]"); if (p) set(p, key, fill); };
  /* One red button, and one microphone. how is "write", "open" (the browser may ask first), "listen" or "read" (Sarvam is writing it down), and the button says what a press does now */
  let how = "write"; const canSpeak = () => game.api.live && game.mic.ok, LONGEST = 27;      // Sarvam takes 30 seconds at most
  function answer(to) {
    how = to; const box = $("#memory"); if (!box) return; const text = !!box.value.trim(), on = how !== "write";
    box.readOnly = on; box.hidden = on && !text; box.style.height = "0"; box.style.height = Math.max(52, Math.min(124, box.scrollHeight)) + "px"; $("[data-mic]").hidden = !on; $("[data-mic]").dataset.how = how; $("[data-time]").hidden = $("[data-mic] .bars").hidden = how !== "listen";
    set($("[data-ear]"), { open: "mem_opening", listen: "mem_on", read: "mem_off" }[how], { who: "Sarvam" });
    const show = { dictate: !on && !text && canSpeak(), "heard-all": on, send: !on && (text || !canSpeak()), more: !on && text && canSpeak(), drop: on, blank: !on && !text }; for (const k in show) $(`[data-${k}]`).hidden = !show[k]; $("[data-heard-all]").disabled = how !== "listen"; set($("[data-heard-all] span"), how === "listen" ? "mem_done" : "mem_wait"); $("[data-heard-all] svg").style.display = how === "listen" ? "" : "none"; $("[data-form]").classList.toggle("busy", on || text);
  }
  /* They press the button and speak. Sarvam writes it down, and they check it before they send it: nothing is judged that they haven't seen */
  async function dictate() {
    const mine = step(), old = () => gone || mine !== turnNo, back = why => { answer("write"); hint(why); }; let audio, spoke = false, began = 0, h; game.sound.hush(.1); answer("open"); hint("allow");
    const tick = () => { const s = Math.floor((Date.now() - began) / 1000); $("[data-time]").textContent = `0:${String(s).padStart(2, "0")}`; if (s >= LONGEST - 7) hint("mem_left", { n: Math.max(0, LONGEST - s) }); };
    const started = () => { began = Date.now(); answer("listen"); hint("mem_how", { who: "Sarvam" }); tick(); clock = setInterval(tick, 250); $("[data-heard-all]").focus({ preventScroll: true }); };
    try { audio = await game.mic.listen({ quiet: 4000, max: LONGEST * 1000, onLevel: v => { if (old()) return; if (!began) started(); spoke ||= v > .04; $("[data-mic] .bars").style.setProperty("--v", v); } }); }      // they may stop to think between two stumps
    catch { if (!old()) { clearInterval(clock); back("mem_blocked"); } return; }
    if (old()) return; clearInterval(clock); if (!spoke) return back("mem_silent");
    answer("read"); hint("");
    try { h = await game.api.hear(game.ctx(), audio); } catch (e) { if (!old()) back(e.status === 422 ? "nowords" : "noline"); return; }
    if (old()) return; const box = $("#memory"); box.value = `${box.value.trim()} ${h.heard}`.trim().slice(0, 300); back("mem_check"); if (small) $("[data-send]").focus({ preventScroll: true }); else box.focus({ preventScroll: true });      // on a phone the keyboard would jump up
  }

  async function judge(text) {
    const mine = step(); game.sound.hush(.2); $("[data-form]").hidden = true; set($("[data-show]"), "mem_pending"); $("[data-show]").className = ""; retell = null; $("[data-en]").textContent = text ? `"${text}"` : ""; let r;
    game.sound.play("heart"); beat = setInterval(() => game.sound.play("heart"), 2200);
    try { r = await game.api.stumps({ ...game.ctx(), text, stumps: three }); } catch (e) { console.error(e); }
    if (gone || mine !== turnNo) return; step(); game.sound.hush(.3);
    if (!r) return result(game.play("badLight"), three.map(() => "none"));
    decide(r.stumps.map((s, i) => (s.call === "gone" && before ? before[i] : s.call)), r);      // a stump they saved the first time stays saved
  }

  /* ---------- the ball rolls in, and the stumps answer one after another. An umpire's call comes last ---------- */
  async function decide(calls, r) {
    const mine = step(), old = () => gone || mine !== turnNo, what = game.play("wicket", calls), knew = three.filter((_, i) => calls[i] !== "gone").map(s => s.idea).join(". "), hide = what.kind === "review", shown = ["", "", ""];      // the rules decide first, so that a refresh in the middle changes nothing
    if (what.kind === "safe" && !what.close) hers = game.live("safe", { text: knew.slice(0, 300) });      // while the stumps answer, his friend finds something to be surprised about
    const text = i => (hide && calls[i] === "gone" ? three[i].cue : three[i].idea), show = () => signs(three.map((s, i) => ({ ...s, call: shown[i], text: text(i) })));
    right(`<h2 class="two" data-word style="min-height:1.6em"></h2>${r?.heard ? `<div class="said"><small>${w("mem_said")}<span>${r.lang_name ? w("mem_heard", { lang: r.lang_name }) : ""}</span></small><b>"${art.esc(r.heard)}"</b>${r.heard_en && r.heard_en !== r.heard ? `<i>${art.esc(r.heard_en)}</i>` : ""}</div>` : ""}`);
    retell = null; set($("[data-top]"), "mem_two"); draw(["", "", ""]); show(); await wait(r?.heard ? 900 : 300); if (old()) return;
    $(".pitch .ball").classList.add("now"); await wait(600); if (old()) return; game.sound.play("thud");
    for (const i of [0, 1, 2].sort((a, b) => (calls[a] === "call") - (calls[b] === "call"))) {
      await wait(900); if (old()) return; shown[i] = calls[i]; draw(shown, i); show();
      const word = $("[data-word]"), fresh = word.cloneNode(); set(fresh, { safe: "mem_safe", call: "mem_call", gone: "mem_down" }[calls[i]]); fresh.classList.toggle("red", calls[i] === "gone"); word.replaceWith(fresh);
      game.sound.play({ safe: "clap", call: "groan", gone: "crash" }[calls[i]], calls[i] === "safe" ? .5 : 1);
    }
    await wait(calls.includes("call") ? 1500 : 1000); if (!old()) result(what, calls);
  }

  function result(what, calls) {
    const BIG = { safe: "mem_notout", free_hit: "mem_hit", review: "mem_review", out: "mem_out", bad_light: "mem_light" }[what.kind], how = what.kind === "safe" && what.close ? "call" : what.kind, line = game.line(how);
    const [to, note] = next(what), soon = to === "crease" || what.kind === "review" ? null : game.live(to === "finish" ? "finish" : "stumps_day", { today: rules.dayReport(game.inn).pages, read: game.finished() });      // the host has until they press the button
    const rest = s => (s || "").replace(/^(Not out!|Out!|Free hit!|Bad light!|Umpire's call!)\s*/i, "").replace(/\s*Not out!$/i, "");      // the big word is already on screen
    const again = what.kind === "review", say = l => { last = l; $("[data-line]").textContent = rest(inScript(l).show); $("[data-line-en]").textContent = l.en === l.show ? "" : rest(l.en); };
    let last = line; retell = async () => { const l = last.show ? last : line, mine = turnNo; if (!l?.show || (l.lang || "hi-IN") === game.state.lang) return; if (game.state.lang === "en-IN" && l.en) return say({ show: l.en, en: "", lang: "en-IN" }); const t = await in_(l); if (!gone && mine === turnNo && (last === l || !last.show)) say(t); };      // what he has said is only written again, not spoken
    const mine = step(); head(what.kind === "bad_light" ? "mem_nocount" : again ? "mem_red" : "mem_all");
    signs(three.map((s, i) => ({ ...s, call: calls[i], text: again && calls[i] === "gone" ? s.cue : s.idea }))); draw(what.kind === "bad_light" ? undefined : calls);
    right(`<h2 class="${["out", "review"].includes(what.kind) ? "red" : ""}">${w(BIG)}</h2><div><p class="then" data-line></p><p data-line-en style="margin-top:8px"></p>${again ? `<p class="why"><b>${w("mem_what")}</b> ${w("mem_why", { n: game.inn.runs })}</p>` : ""}</div>
      <div class="row">${again ? `<button type="button" class="btn red" data-again>${w("mem_use")}</button>` : `<button type="button" class="btn red" data-on>${w(what.kind === "out" ? "mem_new" : "mem_play")}</button>`}</div>`);
    say(early(line)); game.sound.play({ safe: "roar", free_hit: "roar", review: "groan", out: "groan" }[what.kind] || "thud", .9);
    const button = $("[data-again]") || $("[data-on]"); button.focus();
    button.onclick = again ? () => { game.play("useReview"); before = calls; game.sound.hush(.3); question(); ask(game.line("again"), 300); } : () => game.go(to, { ...note, ...(soon ? { soon } : {}) });
    (async () => {                               // he calls it, and then his friend has something to say
      const old = () => gone || mine !== turnNo, [first] = await Promise.all([game.ready(line), wait(500)]), l = await in_(first); if (old()) return; say(l); await game.sound.say(l); if (old() || how === "bad_light") return;
      const hers_ = await game.ready(await game.either(how === "safe" && hers, 700, "friend_" + how)); await wait(150); const she = await in_(hers_); if (old()) return; say(she); game.sound.say(she, .3);
    })();
  }
  const keys = e => { if (e.key === "ArrowRight" && !e.repeat && e.target.id !== "memory") ($("[data-again]") || $("[data-on]"))?.click(); }; addEventListener("keydown", keys);

  /* They picked a language. The page stays as it is until Sarvam's words are here, and then all of it changes at once */
  let picks = 0; const chip = languageChip(game, async () => { const mine = ++picks; await loadWords(game); if (gone || mine !== picks) return; reword(); chip.redraw(); retell?.(); }); $(".side").append(chip);
  loadWords(game).then(fresh => { if (fresh && !gone && !picks) { reword(); chip.redraw(); } });

  game.sound.hush(.3); question(); later.push(setTimeout(() => { if (turnNo === 1) game.sound.play("heart", .8); }, 350)); ask(game.either(game.note.soon, 1400, "wicket"), 1500);      // the hush, one heartbeat, then he asks
  return () => { gone = true; game.mic.stop(); clearInterval(beat); clearInterval(clock); later.forEach(clearTimeout); removeEventListener("keydown", keys); };
}
