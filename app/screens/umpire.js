/* THE THIRD UMPIRE: you say why you're leaving, in any language, and he argues. OWNER: person 1.
   The look: he stands in one floodlight, and everything else is dark. Tasks: docs/3-VOICE.md
   He asks, and only when he has finished speaking the microphone opens by itself. Typing and the buttons work the whole time.
   ONE THING MOVES at a time: his moustache while he decides, his mouth while he talks, the bars while you talk. */
const css = `
.room{--night:#0E0508;--rose:#E9B7C6;position:relative;height:100vh;min-height:600px;overflow:hidden;background:var(--night)}
.room .beam{position:absolute;inset:0;background:linear-gradient(var(--stand),#240C16);clip-path:polygon(17% 0,25% 0,47% 100%,-7% 100%)}
.room .ump{position:absolute;left:4%;bottom:0;width:min(34vw,70vh)}
.room .words{position:absolute;left:44%;right:5%;top:5vh;bottom:4vh;display:flex;flex-direction:column;gap:2.2vh;overflow-y:auto;padding:0 8px 8px;margin:0 -8px}
.room .words>*{margin:0;min-width:0;flex:none;overflow-wrap:break-word}
.room .who{display:flex;flex-wrap:wrap;gap:0 18px;font:600 34px/1 var(--title)}.room .who h1{font:inherit;margin:0}.room .who span{color:var(--sun)}
.room .heard{color:var(--rose);font-size:20px}.room .heard b{display:block;color:#fff;font-weight:600;font-size:30px;line-height:1.25}.room .heard b,.room [data-heard-en]{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}.room [data-heard-en]{-webkit-line-clamp:1}
.room .line{font:600 clamp(42px,8.6vh,80px)/.96 var(--title);text-wrap:balance}.room .line.long{font-size:clamp(36px,6.6vh,60px)}.room .line.short{font-size:clamp(52px,13vh,120px)}
.room .line.indic{font-size:clamp(32px,5.4vh,48px);line-height:1.22}
.room .en{font-size:21px;line-height:1.35}
.room .foot{margin-top:auto;display:flex;flex-direction:column;gap:18px}.room .row{display:flex;flex-wrap:wrap;align-items:center;gap:14px 22px}
.room form{flex:1 1 340px;display:flex;flex-wrap:wrap;gap:6px 12px}.room form label{flex:1 1 100%}
.room input{flex:1 1 200px;min-width:0;min-height:52px;border:0;border-radius:10px;padding:0 18px;font-size:19px;color:var(--ink)}
.room.chanting .words{bottom:19vh}
@media (max-height:760px){.room .en{font-size:18px}.room .heard{font-size:18px}.room .heard b{font-size:26px}.room .foot{gap:12px}.room .line.indic{font-size:28px;line-height:1.18}.room .words{gap:1.4vh;top:3vh}.room.chanting .words{bottom:4vh}.room .ump-crowd{display:none}}
@media (max-width:820px){.room{height:auto;min-height:100vh;display:flex;flex-direction:column}.room .beam{height:300px;clip-path:polygon(40% 0,60% 0,95% 100%,5% 100%)}
 .room .ump{position:relative;left:0;width:210px;height:250px;margin:16px auto 0;overflow:hidden;flex:none}.room .ump svg{margin-top:-48px}
 .room .words,.room.chanting .words{position:relative;left:0;right:0;top:0;bottom:0;flex:1;padding:18px 20px 24px;background:var(--night)}.room .line,.room .line.long,.room .line.short{font-size:40px}.room .line.indic{font-size:32px}.room .ump-crowd{display:none}}
.ump [data-brow],.ump [data-tash],.ump [data-lip]{transform-box:fill-box;transform-origin:center;transition:transform .12s}
.ump.think [data-brow]{animation:ump-brow .9s ease-in-out infinite alternate}
.ump.think [data-tash]{animation:ump-tash .45s ease-in-out infinite alternate}
.ump.talk [data-lip]{animation:ump-lip .16s ease-in-out infinite alternate}
@keyframes ump-brow{to{transform:translateY(-9px)}}
@keyframes ump-tash{from{transform:rotate(-2.5deg)}to{transform:rotate(2.5deg)}}
@keyframes ump-lip{from{transform:scaleY(.6)}to{transform:scaleY(2.4)}}
.ump-crowd{position:absolute;left:0;bottom:0;width:100%;height:16vh;opacity:0;transition:opacity .6s}.ump-crowd .jump{animation:none}
.chanting .ump-crowd{opacity:1}.chanting .ump-crowd .word{animation:ump-word .25s calc(var(--k)*.14s) backwards}
@keyframes ump-word{from{opacity:0;transform:translateY(60px)}}
@media (prefers-reduced-motion:reduce){.ump *,.ump-crowd *{animation:none!important}}`;
export default function umpire(el, game) {
  const { art, rules } = game, near = rules.near(game.inn, game.book), open = near ? game.line("why_near", { mark: near.mark, turns: near.turns }) : game.line("why");
  let round = 1, before = "", gone = false, turn = 0, silent = 0, beat = 0;
  el.innerHTML = `<style>${css}</style>
  <div class="room" data-room>
    <div class="beam"></div>
    <svg class="ump-crowd" viewBox="0 0 1440 250" preserveAspectRatio="xMidYMax slice" role="img" aria-label="The crowd holds up cards that say Ek panna aur, one more page">${art.chantCrowd()}</svg>
    <div class="ump" data-face>${art.umpire()}</div>
    <div class="words">
      <div class="who"><h1>Third umpire</h1><span data-sign role="status">Your reason, please</span></div>
      <p class="heard" data-said hidden><b data-heard></b><span data-heard-en></span> <span data-lang></span></p>
      <p class="line" data-show aria-live="polite"></p>
      <p class="en" data-en></p>
      <div class="foot">
        <div class="row">
          <div data-mic hidden style="display:flex;align-items:center;gap:22px;padding:9px"><button type="button" class="mic" data-heard-all aria-label="I have finished speaking">${art.mic()}</button><div role="status"><strong style="display:flex;align-items:center;gap:12px">Listening ${art.bars()}</strong>Any language</div></div>
          <form data-form><label for="excuse">Say it in any language, or type it</label><input id="excuse" maxlength="300" autocomplete="off"><button class="btn white">Tell him</button></form>
        </div>
        <div class="row" data-buttons></div>
      </div>
    </div>
  </div>`;
  const $ = s => el.querySelector(s), put = l => { $("[data-show]").textContent = l.show; $("[data-show]").className = "line " + (/[\u0900-\u0d7f]/.test(l.show) ? "indic" : l.show.length > 75 ? "long" : l.show.length < 30 ? "short" : ""); $("[data-en]").textContent = l.en || ""; };
  const buttons = (...list) => { $("[data-buttons]").replaceChildren(...list.map(([text, cls, then]) => { const b = document.createElement("button"); b.type = "button"; b.className = "btn " + cls; b.textContent = text; b.onclick = then; return b; })); };
  const back = () => game.go("crease"), out = how => { game.play("leave", how); game.api.log("leave", game.leaf.page); game.go("home"); };

  const face = how => { $("[data-face]").className = "ump " + how; }, micOff = () => { game.mic.stop(); $("[data-mic]").hidden = true; };
  /* Every new thing that happens is a new turn. What an old turn was still waiting for no longer counts. */
  const next = () => { micOff(); clearInterval(beat); face(""); return ++turn; };
  /* He speaks. With listening true, the microphone opens when he has finished, never earlier, or it would hear him. */
  async function speak(line, listening) {
    const mine = next(), old = () => gone || mine !== turn; face("talk");
    const l = await game.ready(line); if (old()) return;                    // the server took so long that something else has happened
    if (l.show !== line.show) put(l); await game.sound.say(l); if (old()) return;
    face(""); if (listening) listen();
  }
  async function listen() {
    if (!game.mic.ok || $("#excuse").value) return;
    const mine = turn, sign = $("[data-sign]").textContent; let audio, spoke = false; $(".bars").style.setProperty("--v", 0);
    try { audio = await game.mic.listen({ onLevel: v => { spoke ||= v > .1; if (mine === turn && !gone) { $("[data-mic]").hidden = false; $(".bars").style.setProperty("--v", v); } } }); }
    catch { if (!gone && mine === turn) $("[data-mic]").hidden = true; return; }      // no microphone, they said no, or they would rather type
    if (!gone && mine === turn) spoke ? tell("", audio) : nothing(sign);
  }
  /* He heard nothing. That is not a round, and after two times he waits for typing. */
  function nothing(sign) {
    $("[data-sign]").textContent = sign; $("[data-form]").hidden = false; $("[data-said]").hidden = true; choices();
    const again = { key: "why", show: "Phir se boliye?", speak: "फिर से बोलिए?", en: "Say that again? Or type it." }; put(again); speak(again, ++silent < 2);
  }
  $("[data-heard-all]").onclick = () => game.mic.done();
  $("#excuse").oninput = micOff;

  $("[data-form]").onsubmit = e => { e.preventDefault(); const text = $("#excuse").value.trim(); if (text) tell(text); };
  async function tell(text, audio) {
    const mine = next(), sign = $("[data-sign]").textContent; game.sound.hush(.2); $("[data-form]").hidden = true; buttons(); $("[data-sign]").textContent = "Decision pending"; $("[data-said]").hidden = !text; $("[data-heard]").textContent = text; $("[data-heard-en]").textContent = $("[data-lang]").textContent = ""; let r, silence;
    face("think"); game.sound.play("heart"); beat = setInterval(() => game.sound.play("heart"), 1100);
    try { r = await game.api.umpire({ ...game.ctx(), text, round, before, near, read: game.finished() }, audio); } catch (e) { silence = audio && e.status === 422; if (!silence) console.error(e); }
    if (gone || mine !== turn) return;
    next(); game.sound.hush(.2);
    if (r) return decide(r);
    if (silence) return nothing(sign);
    put(game.line("bad_light")); $("[data-sign]").textContent = "Bad light"; buttons(["Carry on reading", "white", back], ["Leave, score safe", "", () => out("retired_hurt")]);
  }
  /* r is the server's answer. With only a verdict, they pressed a button and said nothing. */
  function decide(r) {
    $("[data-said]").hidden = !r.heard; $("[data-form]").hidden = true;
    if (r.heard) { $("[data-heard]").textContent = `"${r.heard}"`; $("[data-heard-en]").textContent = r.heard_en || ""; $("[data-lang]").textContent = "Heard: " + r.lang_name; before = r.heard; }
    const line = r.line || game.line({ not_out: "not_out_" + round }[r.verdict] || r.verdict); put(line);
    $("[data-sign]").textContent = { not_out: "Not out", retired_hurt: "Retired hurt", short_time: "DLS", wrong_book: "Out", serious: "Go" }[r.verdict];
    if (r.verdict === "serious") {                       // no voice, no crowd, no persuading
      next(); game.sound.hush(1); $("[data-room]").classList.remove("chanting");
      return buttons(["Close the book", "white", () => out("serious")]);
    }
    if (r.verdict === "not_out") {                       // he asks twice. The third time, you walk.
      game.sound.play("chant", .8); $("[data-room]").classList.add("chanting");
      if (round === 1) { round = 2; $("#excuse").value = ""; $("[data-form]").hidden = false; choices(); return speak(line, true); }
      // the button that costs runs comes first, so that it never appears under a finger that is still clicking
      else buttons([`Walk off, lose ${game.inn.runs} runs`, "", () => { put(game.line("walk")); game.play("leave", "retired_out"); buttons(["Good night", "white", () => game.go("home")]); }], ["Fine, one more page", "white", back]);
    }
    if (r.verdict === "retired_hurt") buttons([`Good night. ${game.inn.runs} not out`, "white", () => out("retired_hurt")], ["I can read one more", "", back]);
    if (r.verdict === "short_time") { game.play("shortDay"); buttons(["Play the short over", "white", back]); }
    if (r.verdict === "wrong_book") buttons(["Pick another book", "white", () => out("wrong_book")], ["Give it one more page", "", back]);
    speak(line);
  }
  function choices() {
    if (round === 1) buttons(["Carry on reading", "white", back], ["I'd rather not say", "", () => decide({ verdict: "not_out" })]);
    else buttons(["Fine, one more page", "white", back], ["I'm still leaving", "", () => decide({ verdict: "not_out" })]);
  }
  choices();
  const keys = e => { if (e.key === "Escape") back(); }; addEventListener("keydown", keys);
  put(open); speak(open, true); game.api.log("ask", game.leaf.page); $("#excuse").focus();
  return () => { gone = true; game.mic.stop(); clearInterval(beat); removeEventListener("keydown", keys); };
}
