/* THE WICKET BALL: every page ending in 0. OWNER: person 3. Pictures: docs/screens/06-wicket.png and 07-umpires-call.png. Tasks: docs/5-MATCH.md
   WORKS NOW: the hush, he asks and then the microphone opens by itself, typing, "I don't remember", the ball rolls in, the stumps answer one after another, and every result.
   Without a key the microphone stays shut: the stand-in can't hear, and would call every stump missed. */
const css = `
.wkt{height:100vh;overflow:hidden;display:flex;flex-direction:column;background:linear-gradient(#070D0A,#10291A 60%,#0B1C12)}
.wkt header{flex:none;height:64px;display:flex;align-items:center;justify-content:space-between;gap:32px;padding:8px 72px 0}.wkt header>*{flex:1 1 0;min-width:0}.wkt header>:nth-child(2){flex:2 1 0;text-align:center}.wkt header>:last-child{text-align:right}.wkt header b{font:600 30px/1 var(--title);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wkt .field{flex:1;min-height:0;display:flex;gap:56px;padding:0 72px}
.wkt .left{flex:1.1 1 0;min-width:0;max-width:calc((100vh - 230px)*1.2857);margin:0 auto;display:flex;flex-direction:column;justify-content:flex-end;gap:14px}
.wkt .signs{flex:none;height:132px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:end;gap:14px;padding:0 6px}
.wkt .sign{background:#fff;color:var(--board);border-radius:8px;padding:13px 10px 8px;text-align:center}.wkt .sign b{display:block;font:600 min(30px,3.9vh)/1 var(--title)}.wkt .sign span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:4;overflow:hidden;font-size:16px;line-height:1.2;margin-top:3px}.wkt .sign span.tiny{font-size:14px;line-height:1.15;-webkit-line-clamp:5}
.wkt .sign.safe,.wkt .sign.call,.wkt .sign.gone,.wkt .sign.none{text-align:left;padding:11px 12px 9px}.wkt .sign.safe{background:var(--grass);color:#fff}.wkt .sign.call{background:var(--sun)}.wkt .sign.gone{background:#B81A34;color:#fff}.wkt .sign.none{background:#4F6157;color:#fff}
.wkt .pitch{flex:0 1 auto;min-height:0}
.wkt .right{flex:1 1 0;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:min(22px,2.4vh);padding-bottom:24px}.wkt .right>*{margin:0;min-width:0}
.wkt h1{margin:0;font:600 min(84px,8.8vh)/.92 var(--title);text-wrap:balance}.wkt h1.long{font-size:min(62px,7vh)}.wkt .right p{margin:0;font-size:min(22px,3.1vh);line-height:1.3}
.wkt h2{margin:0;font:700 min(160px,19vh)/.8 var(--title);padding-top:.08em;color:var(--sun)}.wkt h2.two{font-size:min(110px,14vh)}.wkt h2.red{color:#FF6B7B}
.wkt .then{font:600 min(50px,6.6vh)/1 var(--title);text-wrap:balance}.wkt .right .then{font-size:min(50px,6.6vh);line-height:1}
.wkt form{display:flex;flex-direction:column;gap:12px}.wkt input{border:0;border-radius:12px;padding:0 20px;min-height:58px;font-size:21px;color:var(--ink);width:100%}
.wkt .row{display:flex;flex-wrap:wrap;gap:12px 18px;align-items:center}.wkt .hear{display:flex;align-items:center;gap:22px;padding:9px}.wkt .hear strong{display:flex;align-items:center;gap:12px}
.wkt .said b{font-size:min(27px,3.8vh);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
.wkt .stump.gone{transform:rotate(var(--fall))}.wkt .stump.call{transform:rotate(3deg)}.wkt .bail.off{opacity:0}
@media (max-width:820px){.wkt{height:auto;min-height:100vh;overflow:visible}.wkt header{height:auto;flex-wrap:wrap;gap:4px 16px;padding:14px 20px}.wkt header>:nth-child(2){order:3;flex-basis:100%;text-align:left}.wkt .field{flex-direction:column;padding:0 20px 24px;gap:18px}.wkt .left{flex:none;width:100%;max-width:440px}.wkt .right{padding:0}}
@media (prefers-reduced-motion:no-preference){
.wkt{animation:hush .9s ease-out}@keyframes hush{from{filter:brightness(.15)}}
.wkt .ball.now{transform-box:fill-box;transform-origin:center;animation:bowl .8s cubic-bezier(.5,0,.4,1)}@keyframes bowl{45%{transform:translate(60px,120px) scale(1.8)}75%{transform:translate(0,-12px) scale(.94) rotate(-300deg)}100%{transform:rotate(-360deg)}}
.wkt .stump.gone.now{animation:fallen .5s cubic-bezier(.4,0,.5,1.5)}@keyframes fallen{from{transform:none}}
.wkt .stump.call.now{animation:wobble 1.2s ease-in-out}@keyframes wobble{0%{transform:none}14%{transform:rotate(9deg)}32%{transform:rotate(-7deg)}50%{transform:rotate(7deg)}66%{transform:rotate(-5deg)}82%{transform:rotate(6deg)}100%{transform:rotate(3deg)}}
.wkt .bail.off.now{animation:flyoff .9s cubic-bezier(.2,.6,.6,1)}@keyframes flyoff{from{transform:none;opacity:1}70%{opacity:1}to{transform:translate(70px,-220px) rotate(260deg);opacity:0}}
.wkt h2{animation:word .3s cubic-bezier(.2,1.5,.4,1)}@keyframes word{from{transform:scale(1.25);opacity:0}}}`;
const FALL = ["-13deg", "11deg", "15deg"], LABEL = { safe: "Safe", call: "Umpire's call", gone: "Missed", none: "No decision" };

export default function wicket(el, game) {
  const { art, rules } = game, leaf = game.leaf, three = leaf?.stumps;
  const next = what => (what?.last ? "finish" : what?.dayDone && game.inn.today === game.inn.target ? "stumps" : "crease");
  if (!three) { const what = leaf && rules.isWicketBall(leaf.page) ? game.play("badLight") : null; setTimeout(() => game.go(next(what))); return; }      // an uploaded book whose stumps could not be made

  let gone = false, turnNo = 0, silent = 0, beat = 0, before = null; const later = [], wait = ms => new Promise(r => later.push(setTimeout(r, ms)));      // before: what the first try saved, when they take the review
  el.innerHTML = `<style>${css}</style><div class="wkt"><header><b data-score></b><span data-top></span><span data-review></span></header>
    <div class="field"><section class="left" aria-label="The three stumps"><div class="signs"></div><div class="pitch"></div></section><section class="right" aria-live="polite"></section></div></div>`;
  const $ = s => el.querySelector(s), right = html => { $(".right").innerHTML = html; };
  const head = top => { $("[data-score]").textContent = `${game.state.name || "Batter"} ${game.inn.runs}*`; $("[data-top]").textContent = top; $("[data-review]").textContent = rules.hasReview(game.inn) ? "1 review left today" : "No reviews left today"; };
  /* call: "" shows the cue, still to come. text is the idea, or only the cue when the answer must stay a secret */
  const signs = list => { $(".signs").innerHTML = list.map(s => `<div class="sign ${s.call}"><b>${s.call ? LABEL[s.call] : art.esc(s.cue)}</b>${s.call ? `<span class="${s.text.length > 55 ? "tiny" : ""}" title="${art.esc(s.text)}">${art.esc(s.text)}</span>` : ""}</div>`).join(""); };
  /* Draws the stumps. now: the one that has just been decided. Only that one moves, and the bails it takes with it. */
  function draw(calls, now = -1) {
    const old = [...el.querySelectorAll(".bail")].map(b => b.classList.contains("off")); $(".pitch").innerHTML = art.stumps(calls);
    el.querySelectorAll(".stump").forEach((s, i) => { s.style.setProperty("--fall", FALL[i]); s.classList.toggle("now", i === now); });
    if (now >= 0) el.querySelectorAll(".bail").forEach((b, i) => b.classList.toggle("now", b.classList.contains("off") && !old[i]));
  }
  /* Every new thing that happens is a new turn. What an old one was still waiting for no longer counts. */
  const micOff = () => { game.mic.stop(); const m = $("[data-mic]"); if (m) m.hidden = true; }, step = () => { micOff(); clearInterval(beat); return ++turnNo; };

  /* ---------- he asks, they answer ---------- */
  const put = l => { $("[data-show]").textContent = l.show; $("[data-show]").className = l.show.length > 60 ? "long" : ""; $("[data-en]").textContent = l.en === l.show ? "" : l.en || ""; };
  async function ask(line, pause = 0) {          // the microphone opens when he has finished, never earlier, or it would hear him
    const mine = step(); put(line); const [l] = await Promise.all([game.ready(line), wait(pause)]); if (gone || mine !== turnNo) return;
    put(l); await game.sound.say(l); if (!gone && mine === turnNo) listen();
  }
  function question() {
    head(game.inn.freeHit ? "Free hit. This ball can't get you out" : `Page ${leaf.page} ends in zero, so this ball can get you out`); draw();
    signs(three.map((s, i) => ({ ...s, call: before && before[i] !== "gone" ? before[i] : "", text: s.idea })));
    right(`<div><h1 data-show></h1><p data-en style="margin-top:6px"></p></div>
      <div class="hear" data-mic hidden><button type="button" class="mic" data-heard-all aria-label="I have finished speaking">${art.mic()}</button><div role="status"><strong>Listening ${art.bars()}</strong>Say it your way, in any language</div></div>
      <form data-form><label for="memory">${before ? "Only the white ones are left. What happened there?" : "The pages are shut. Say what you remember about each stump, in any language, or type it."}</label><input id="memory" maxlength="300" autocomplete="off">
        <div class="row"><button class="btn red">That's what I remember</button><button type="button" class="btn" data-blank>I don't remember</button></div></form>`);
    $("[data-form]").onsubmit = e => { e.preventDefault(); const text = $("#memory").value.trim(); if (text) judge(text); else if (!$("[data-mic]").hidden) game.mic.done(); else $("#memory").focus(); };
    $("[data-blank]").onclick = () => { step(); game.sound.hush(.2); decide(three.map(() => "gone")); };
    $("[data-heard-all]").onclick = () => game.mic.done(); $("#memory").oninput = micOff; $("#memory").focus();
  }
  async function listen() {
    if (!game.api.live || !game.mic.ok || $("#memory").value) return;
    const mine = turnNo, old = () => gone || mine !== turnNo; let audio, spoke = false;
    try { audio = await game.mic.listen({ quiet: 2500, onLevel: v => { spoke ||= v > .1; if (!old()) { $("[data-mic]").hidden = false; $(".bars").style.setProperty("--v", v); } } }); }      // they may stop to think between two stumps
    catch { if (!old()) $("[data-mic]").hidden = true; return; }      // no microphone, they said no, or they would rather type
    if (!old()) spoke ? judge("", audio) : nothing();
  }
  /* He heard nothing. That is not an answer, so nothing is lost. After two times he waits for typing. */
  function nothing() { question(); const l = { show: "Phir se boliye?", speak: "फिर से बोलिए?", en: "Say that again? Or type it." }; if (++silent < 2) ask(l); else { step(); put(l); } }

  async function judge(text, audio) {
    const mine = step(); game.sound.hush(.2); $("[data-form]").hidden = true; $("[data-show]").textContent = "Decision pending"; $("[data-show]").className = ""; $("[data-en]").textContent = text ? `"${text}"` : ""; let r, silence;
    game.sound.play("heart"); beat = setInterval(() => game.sound.play("heart"), 2200);
    try { r = await game.api.stumps({ ...game.ctx(), text, stumps: three }, audio); } catch (e) { silence = audio && e.status === 422; if (!silence) console.error(e); }
    if (gone || mine !== turnNo) return; step(); game.sound.hush(.3);
    if (silence) return nothing();
    if (!r) return result(game.play("badLight"), three.map(() => "none"));
    decide(r.stumps.map((s, i) => (s.call === "gone" && before ? before[i] : s.call)), r);      // a stump they saved the first time stays saved
  }

  /* ---------- the ball rolls in, and the stumps answer one after another. An umpire's call comes last ---------- */
  async function decide(calls, r) {
    const mine = step(), old = () => gone || mine !== turnNo, what = game.play("wicket", calls), hide = what.kind === "review", shown = ["", "", ""];      // the rules decide first, so that a refresh in the middle changes nothing
    const text = i => (hide && calls[i] === "gone" ? three[i].cue : three[i].idea), show = () => signs(three.map((s, i) => ({ ...s, call: shown[i], text: text(i) })));
    right(`<h2 class="two" data-word style="min-height:1.6em"></h2>${r?.heard ? `<div class="said"><small><span>You said</span><span>${r.lang_name ? "Heard: " + art.esc(r.lang_name) : ""}</span></small><b>"${art.esc(r.heard)}"</b>${r.heard_en && r.heard_en !== r.heard ? `<i>${art.esc(r.heard_en)}</i>` : ""}</div>` : ""}`);
    $("[data-top]").textContent = "Lose two stumps and you're out"; draw(["", "", ""]); show(); await wait(r?.heard ? 900 : 300); if (old()) return;
    $(".pitch .ball").classList.add("now"); await wait(600); if (old()) return; game.sound.play("thud");
    for (const i of [0, 1, 2].sort((a, b) => (calls[a] === "call") - (calls[b] === "call"))) {
      await wait(900); if (old()) return; shown[i] = calls[i]; draw(shown, i); show();
      const word = $("[data-word]"), fresh = word.cloneNode(); fresh.textContent = { safe: "Safe", call: "Umpire's call!", gone: "Gone" }[calls[i]]; fresh.classList.toggle("red", calls[i] === "gone"); word.replaceWith(fresh);
      game.sound.play({ safe: "clap", call: "groan", gone: "crash" }[calls[i]], calls[i] === "safe" ? .5 : 1);
    }
    await wait(calls.includes("call") ? 1500 : 1000); if (!old()) result(what, calls);
  }

  function result(what, calls) {
    const BIG = { safe: "Not out!", free_hit: "Free hit!", review: "Review?", out: "Out!", bad_light: "Bad light" }[what.kind], line = game.line({ safe: what.close ? "call" : "safe", free_hit: "free_hit", review: "review", out: "out", bad_light: "bad_light" }[what.kind]);
    const rest = s => (s || "").replace(/^(Not out!|Out!|Free hit!|Bad light!|Umpire's call!)\s*/i, "").replace(/\s*Not out!$/i, "");      // the big word is already on screen
    const again = what.kind === "review", say = l => { $("[data-line]").textContent = rest(l.show); $("[data-line-en]").textContent = l.en === l.show ? "" : rest(l.en); };
    const mine = step(); head(what.kind === "bad_light" ? "This ball doesn't count" : again ? "The red ones are what you missed" : "What each stump was about");
    signs(three.map((s, i) => ({ ...s, call: calls[i], text: again && calls[i] === "gone" ? s.cue : s.idea }))); draw(what.kind === "bad_light" ? undefined : calls);
    right(`<h2 class="${what.kind === "out" ? "red" : ""}">${BIG}</h2><div><p class="then" data-line></p><p data-line-en style="margin-top:8px"></p></div>
      <div class="row">${again ? `<button type="button" class="btn red" data-again>Take the review</button>` : `<button type="button" class="btn white" data-on style="font:600 30px/1 var(--title);padding:18px 28px 12px">${what.kind === "out" ? "Start a new innings here" : "Play on"}</button>`}</div>`);
    say(line); game.sound.play({ safe: "roar", free_hit: "roar", review: "groan", out: "groan" }[what.kind] || "thud", .9);
    const button = $("[data-again]") || $("[data-on]"); button.focus();
    button.onclick = again ? () => { game.play("useReview"); before = calls; silent = 0; game.sound.hush(.3); question(); ask(game.line("wicket"), 300); } : () => game.go(next(what));
    Promise.all([game.ready(line), wait(500)]).then(([l]) => { if (!gone && mine === turnNo) { say(l); game.sound.say(l); } });
  }
  const keys = e => { if (e.key === "ArrowRight" && !e.repeat && e.target.id !== "memory") ($("[data-again]") || $("[data-on]"))?.click(); }; addEventListener("keydown", keys);

  game.sound.hush(.3); question(); later.push(setTimeout(() => { if (turnNo === 1) game.sound.play("heart", .8); }, 350)); ask(game.line("wicket"), 1500);      // the hush, one heartbeat, then he asks
  return () => { gone = true; game.mic.stop(); clearInterval(beat); later.forEach(clearTimeout); removeEventListener("keydown", keys); };
}
