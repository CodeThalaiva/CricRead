/* THE THIRD UMPIRE: you say why you're leaving, in any language, and he argues. OWNER: person 1.
   Pictures: docs/screens/05-umpire-hindi.png and 05-umpire-tamil.png. Tasks: docs/3-VOICE.md
   He asks, and only when he has finished speaking the microphone opens by itself. Typing and the buttons work the whole time.
   ONE THING MOVES at a time: his moustache while he decides, his mouth while he talks, the bars while you talk. */
const css = `
.ump [data-brow],.ump [data-tash],.ump [data-lip]{transform-box:fill-box;transform-origin:center}
.ump.think [data-brow]{animation:ump-brow .9s ease-in-out infinite alternate}
.ump.think [data-tash]{animation:ump-tash .45s ease-in-out infinite alternate}
.ump.talk [data-lip]{animation:ump-lip .16s ease-in-out infinite alternate}
@keyframes ump-brow{to{transform:translateY(-9px)}}
@keyframes ump-tash{from{transform:rotate(-2.5deg)}to{transform:rotate(2.5deg)}}
@keyframes ump-lip{from{transform:scaleY(.6)}to{transform:scaleY(2.4)}}
.ump-crowd{transition:opacity .6s}.ump-crowd .word{opacity:0}
.ump-crowd.chant .word{opacity:1;animation:ump-word .25s calc(var(--k)*.14s) backwards}
@keyframes ump-word{from{opacity:0;transform:translateY(60px)}}
@media (prefers-reduced-motion:reduce){.ump *,.ump-crowd *{animation:none!important}}`;
export default function umpire(el, game) {
  const { art, rules } = game, near = rules.near(game.inn, game.book), open = near ? game.line("why_near", { mark: near.mark, turns: near.turns }) : game.line("why");
  let round = 1, before = "", gone = false, turn = 0, silent = 0, beat = 0;
  el.innerHTML = `<style>${css}</style>
  <div style="position:relative;display:flex;flex-direction:column;align-items:center;background:linear-gradient(#0E0508,#240C16);padding:min(34px,3vh) 48px 0;overflow:hidden">
    <div style="position:relative;z-index:1;width:100%;max-width:1240px;min-height:min(690px,82vh);display:flex;flex-wrap:wrap;background:var(--stand);border:14px solid #07090A;border-radius:18px;box-shadow:0 0 0 3px #3B4540,0 24px 90px rgba(224,69,123,.28);overflow:hidden">
      <div class="ump" data-face style="flex:0 1 380px;min-width:260px;background:#47162A;display:flex;align-items:flex-end">${art.umpire()}</div>
      <div style="flex:999 1 520px;min-width:0;padding:36px 48px 40px;display:flex;flex-direction:column;gap:26px" aria-live="polite">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 24px"><h1 style="margin:0;font:600 52px/.9 var(--title);padding-top:6px">Third umpire</h1><span data-sign style="background:#0B0F0D;color:var(--sun);font:600 30px/.9 var(--title);border-radius:6px;padding:12px 18px 5px">Your reason, please</span></div>
        <div class="said" data-said hidden><small><span>You said</span><span data-lang></span></small><b data-heard></b><i data-heard-en></i></div>
        <div><p data-show style="margin:0;font:600 clamp(44px,8.800vh,80px)/.98 var(--title);text-wrap:balance"></p><p data-en style="margin:6px 0 0;font-size:22px"></p></div>
        <div data-mic hidden style="margin-top:auto;display:flex;align-items:center;gap:22px;padding:9px"><button type="button" class="mic" data-heard-all aria-label="I have finished speaking">${art.mic()}</button><div role="status"><strong style="display:flex;align-items:center;gap:12px">Listening ${art.bars()}</strong>Any language, or type it</div></div>
        <form data-form style="display:flex;flex-wrap:wrap;align-items:center;gap:14px"><label for="excuse" style="flex:1 1 100%">Say it in any language</label>
          <input id="excuse" maxlength="300" autocomplete="off" style="flex:1 1 320px;border:0;border-radius:10px;padding:14px 18px;font-size:20px;color:var(--ink)"><button class="btn white">Tell him</button></form>
        <div data-buttons style="display:flex;flex-wrap:wrap;gap:14px"></div>
      </div>
    </div>
    <svg class="ump-crowd" data-crowd viewBox="0 0 1440 250" preserveAspectRatio="xMidYMax slice" role="img" aria-label="The crowd holds up cards that say Ek panna aur, one more page" style="position:absolute;left:0;bottom:0;width:100%;height:250px">${art.chantCrowd()}</svg>
  </div>`;
  const $ = s => el.querySelector(s), put = l => { $("[data-show]").textContent = l.show; $("[data-en]").textContent = l.en || ""; };
  const buttons = (...list) => { $("[data-buttons]").replaceChildren(...list.map(([text, cls, then]) => { const b = document.createElement("button"); b.type = "button"; b.className = "btn " + cls; b.textContent = text; b.onclick = then; return b; })); };
  const back = () => game.go("crease"), out = how => { game.play("leave", how); game.api.log("leave", game.leaf.page); game.go("home"); };

  const face = how => { $("[data-face]").className = "ump " + how; }, micOff = () => { game.mic.stop(); $("[data-mic]").hidden = true; };
  /* Every new thing that happens is a new turn. What an old turn was still waiting for no longer counts. */
  const next = () => { micOff(); clearInterval(beat); face(""); return ++turn; };
  /* He speaks. With listening true, the microphone opens when he has finished, never earlier, or it would hear him. */
  async function speak(line, listening) {
    const mine = next(); face("talk"); await game.say(line, put); if (gone || mine !== turn) return;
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
    const again = { show: "Phir se boliye?", speak: "फिर से बोलिए?", en: "Say that again? Or type it." }; put(again); speak(again, ++silent < 2);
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
    if (r.verdict === "serious") { next(); game.sound.hush(1); $("[data-crowd]").style.opacity = 0; }
    if (r.verdict === "serious") return buttons(["Close the book", "white", () => out("serious")]);      // no voice, no crowd, no persuading
    if (r.verdict === "not_out") {                       // he asks twice. The third time, you walk.
      game.sound.play("chant", .8); $("[data-crowd]").classList.add("chant");
      if (round === 1) { round = 2; $("#excuse").value = ""; $("[data-form]").hidden = false; choices(); return speak(line, true); }
      else buttons(["Fine, one more page", "white", back], [`Walk off, lose ${game.inn.runs} runs`, "", () => { put(game.line("walk")); game.play("leave", "retired_out"); buttons(["Good night", "white", () => game.go("home")]); }]);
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
