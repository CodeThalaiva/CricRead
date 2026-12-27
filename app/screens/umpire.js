/* THE THIRD UMPIRE: you say why you're leaving, in any language, and he argues. OWNER: person 1.
   The look: "Big words", see docs/design-decisions.md. A door called Way out. It is ajar while he asks, shut after a weak reason with the ball in front of it, and wide open after a good one.
   The big words always say, in plain English, what is happening. Under them are his own words, in the reader's language. Tasks: docs/3-VOICE.md
   He asks, and only when he has finished speaking the microphone opens by itself. Typing and the buttons work the whole time.
   ONE THING MOVES at a time: the ball while he decides, the door when he has decided, the bars while you talk. */
const css = `
@font-face{font-family:Geist;font-weight:100 900;font-display:swap;src:url(/welcome/fonts/geist.woff2) format('woff2')}
.room{--bg:#E3EDE7;--field:#CFE0D6;--ink:#0F2A1E;--quiet:#86A494;--soft:#4A6156;--green:#0E5A3A;--red:#C8162C;--floor:21vh;position:relative;height:100vh;min-height:600px;overflow:hidden;background:var(--bg);color:var(--ink);font-family:Geist,var(--ui)}
.room .words{position:absolute;z-index:2;left:max(4.4vw,calc(50vw - 660px));width:min(54vw,800px);top:4vh;bottom:4vh;display:flex;flex-direction:column;gap:1.8vh;overflow-y:auto;padding:0 8px 8px;margin:0 -8px}
.room .words>*{margin:0;min-width:0;flex:none;overflow-wrap:break-word}
.room .who{font:600 19px/1.4 Geist,var(--ui);letter-spacing:-.02em}.room .who h1{font:inherit;margin:0}.room .sign{margin-top:auto;color:var(--red);font-weight:600;font-size:22px}
.room .heard{color:var(--soft);font-size:18px}.room .heard b{color:var(--ink);font-weight:600;font-size:21px;line-height:1.3}.room .heard b,.room [data-heard-en]{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}.room [data-heard-en]{-webkit-line-clamp:1}
.room .big{font:600 min(8.2vw,15.5vh,124px)/.95 Geist,var(--ui);letter-spacing:-.055em;text-wrap:balance}.room[data-door=shut] .big{font-size:min(7.4vw,13.5vh,112px)}.room[data-door=wide] .big{font-size:min(6.4vw,12vh,98px)}
.room .line{font-size:26px;line-height:1.35;max-width:26em}.room .line.long{font-size:21px}.room .en{font-size:18px;line-height:1.4;color:var(--soft);max-width:34em}
.room .foot{margin-top:auto;min-height:14vh;display:flex;flex-direction:column;justify-content:flex-end;gap:16px}.room .row{display:flex;flex-wrap:wrap;align-items:center;gap:14px 26px}
.room form{flex:1 1 340px;max-width:560px;display:flex;align-items:center;height:56px;border-radius:99px;background:#fff;box-shadow:inset 0 0 0 2px var(--ink);padding:0 8px 0 24px}.room form:focus-within{box-shadow:inset 0 0 0 2px var(--ink),0 0 0 3px var(--field)}
.room input{flex:1;min-width:0;height:44px;border:0;background:none;padding:0;font-size:18px;color:var(--ink);outline:0}.room input::placeholder{color:var(--soft);opacity:1}
.room .btn{min-height:44px;border:0;border-radius:0;box-shadow:none;padding:0;background:none;color:var(--ink);font:600 17px/1.2 Geist,var(--ui);text-decoration:underline;text-decoration-thickness:1.6px;text-underline-offset:6px}.room form .btn{padding:0 16px;text-decoration:none}
.room .btn.main{min-height:54px;padding:0 28px;border-radius:99px;background:var(--green);color:#fff;text-decoration:none;transition:transform .16s}.room .btn.main:active{transform:translateY(2px)}
.room :is(button,a):focus-visible{outline:3px solid var(--ink);outline-offset:3px}
.room .ear{display:flex;align-items:center;gap:16px;font-weight:600}.room .ear .mic{width:56px;height:56px;background:#fff;box-shadow:inset 0 0 0 2px var(--ink)}.room .ear strong{display:flex;align-items:center;gap:12px}.room .bars i{background:var(--ink)}
.room .exit{position:absolute;right:max(11vw,calc(50vw - 520px));bottom:var(--floor);height:min(60vh,580px);aspect-ratio:36/58}
.room .floor{position:absolute;left:0;right:0;bottom:var(--floor);border-top:2px solid var(--ink)}
.room .frame{position:absolute;inset:0;border:2px solid var(--ink);border-bottom:0;background:#fff}.room .gap{position:absolute;left:7%;right:7%;top:4.5%;bottom:0;border:2px solid var(--ink);border-bottom:0;background:var(--field);overflow:hidden}.room .gap svg{position:absolute;inset:0;width:100%;height:100%}
.room .plate{position:absolute;left:50%;bottom:calc(100% + 16px);transform:translateX(-50%);border:2px solid var(--ink);border-radius:8px;background:var(--red);color:#fff;padding:7px 22px;font-size:20px;font-weight:600;white-space:nowrap}
.room .door{position:absolute;left:7%;right:7%;top:4.5%;bottom:0;border:2px solid var(--ink);background:#fff;transform-origin:100% 50%;transform:perspective(2600px) rotateY(58deg);transition:transform .7s cubic-bezier(.32,.72,0,1)}.room .door::before{content:"";position:absolute;inset:5% 8%;border:1.5px solid var(--quiet)}.room .door::after{content:"";position:absolute;left:3.5%;top:54%;width:16px;height:16px;border-radius:50%;border:2px solid var(--ink);background:#fff}
.room[data-door=shut] .door{transform:perspective(2600px) rotateY(0)}.room[data-door=wide] .door{transform:perspective(2600px) rotateY(128deg)}
.room .ball{position:absolute;left:22%;bottom:-3px;width:19%;transition:transform .7s cubic-bezier(.32,.72,0,1)}.room .ball svg{display:block;width:100%;overflow:visible}.room[data-door=shut] .ball{transform:translate(98%,42%) scale(1.35)}.room[data-door=wide] .ball{transform:translate(-190%,38%)}.room[data-door=quiet] :is(.ball,.plate){visibility:hidden}.room[data-door=quiet] .door{transform:perspective(2600px) rotateY(128deg);transition:none}
.room[data-door=wide] .sign{color:var(--green)}
.room.think .ball svg{animation:ump-roll .55s ease-in-out infinite alternate}@keyframes ump-roll{from{transform:translateX(-14%) rotate(-24deg)}to{transform:translateX(14%) rotate(24deg)}}
@media (max-height:760px) and (min-width:761px) {.room{--floor:23vh}.room .words{gap:1.1vh;top:2.5vh;bottom:2.5vh}.room .line{font-size:21px}.room .line.long{font-size:17px}.room .en{font-size:15px}.room .heard{font-size:15px}.room .heard b{font-size:17px}.room .sign{font-size:18px}.room .foot{gap:10px;min-height:0}}
@media (max-width:820px){.room{height:auto;min-height:100vh;min-height:100svh;display:flex;flex-direction:column}.room .words{position:relative;left:0;width:auto;margin:0;top:0;bottom:0;flex:1;padding:16px 20px 20px;gap:12px}.room .sign{margin-top:4px;font-size:18px}.room .big,.room[data-door] .big{font-size:min(12.5vw,64px)}.room .line{font-size:20px}.room .line.long{font-size:17px}.room .en{font-size:16px}
 .room .exit{position:relative;right:0;bottom:0;order:-1;height:27vh;min-height:170px;margin:66px auto 0;flex:none}.room .who{position:absolute;left:20px;bottom:calc(100% + 27vh + 24px);font-size:18px}.room .words{overflow:visible}.room .row .btn.main{flex:1 1 auto}.room .floor{position:relative;bottom:0;order:-1;flex:none}.room .plate{font-size:15px;padding:4px 14px;bottom:calc(100% + 10px)}.room .door::after{width:9px;height:9px}.room .foot{min-height:0}.room .row{gap:12px 18px}.room .btn.main{padding:0 20px}.room .btn{font-size:16px}.room form{flex:1 1 100%;padding-left:18px}.room input{font-size:16px}.room[data-door=shut] .ball{transform:translate(98%,20%) scale(1.35)}}
@media (prefers-reduced-motion:reduce){.room *{animation:none!important;transition:none!important}}`;
const seam = `<svg viewBox="-50 -50 100 100" aria-hidden="true"><circle r="49" fill="#C8162C"/><g transform="rotate(20)" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M-7-46V46M0-47V47M7-46V46"/></g></svg>`;
export default function umpire(el, game) {
  const { art, rules } = game, near = rules.near(game.inn, game.book), open = near ? game.line("why_near", { mark: near.mark, turns: near.turns }) : game.line("why");
  let round = 1, before = "", gone = false, turn = 0, silent = 0, beat = 0;
  el.innerHTML = `<style>${css}</style>
  <div class="room" data-room data-door="ajar">
    <div class="floor"></div>
    <div class="exit" aria-hidden="true"><div class="plate">Way out</div><div class="frame"></div>
      <div class="gap"><svg viewBox="0 0 306 554" preserveAspectRatio="none" fill="none" stroke="#86A494" stroke-width="1.5"><path d="M0 352Q153 302 306 352M0 378Q153 336 306 378M93 554L139 364H163L209 554"/></svg></div>
      <div class="door"></div><div class="ball">${seam}</div></div>
    <div class="words">
      <div class="who"><h1>Third umpire</h1></div>
      <p class="sign" data-sign role="status">You are trying to leave</p>
      <p class="heard" data-said hidden><b data-heard></b><span data-heard-en></span> <span data-lang></span></p>
      <p class="big" data-big>Wait! Why are you leaving?</p>
      <p class="line" data-show aria-live="polite"></p>
      <p class="en" data-en></p>
      <div class="foot">
        <div class="row">
          <div class="ear" data-mic hidden><button type="button" class="mic" data-heard-all aria-label="I have finished speaking">${art.mic(30)}</button><strong role="status">Listening ${art.bars()}</strong></div>
          <form data-form><input id="excuse" maxlength="300" autocomplete="off" aria-label="Why are you leaving?" placeholder="${game.mic.ok ? "Say it in any language, or type it" : "Type it in any language"}"><button class="btn">Tell him</button></form>
        </div>
        <div class="row" data-buttons></div>
      </div>
    </div>
  </div>`;
  const $ = s => el.querySelector(s), put = l => { $("[data-show]").textContent = l.show; $("[data-show]").className = "line" + (l.show.length > 75 ? " long" : ""); $("[data-en]").textContent = l.en || ""; };
  const buttons = (...list) => { $("[data-buttons]").replaceChildren(...list.map(([text, cls, then]) => { const b = document.createElement("button"); b.type = "button"; b.className = "btn " + cls; b.textContent = text; b.onclick = then; return b; })); };
  const back = () => game.go("crease"), out = how => { game.play("leave", how); game.api.log("leave", game.leaf.page); game.go("home"); };

  const big = (text, door) => { $("[data-big]").textContent = text; if (door) $("[data-room]").dataset.door = door; };
  const thinking = on => $("[data-room]").classList.toggle("think", on), micOff = () => { game.mic.stop(); $("[data-mic]").hidden = true; };
  /* Every new thing that happens is a new turn. What an old turn was still waiting for no longer counts. */
  const next = () => { micOff(); clearInterval(beat); thinking(false); return ++turn; };
  /* He speaks. With listening true, the microphone opens when he has finished, never earlier, or it would hear him. */
  async function speak(line, listening) {
    const mine = next(), old = () => gone || mine !== turn;
    const l = await game.ready(line); if (old()) return;                    // the server took so long that something else has happened
    if (l.show !== line.show) put(l); await game.sound.say(l); if (old()) return;
    if (listening) listen();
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
    $("[data-sign]").textContent = sign; $("[data-form]").hidden = false; $("[data-said]").hidden = true; choices(); big("I didn't hear you.");
    const again = { key: "why", show: "Phir se boliye?", speak: "फिर से बोलिए?", en: "Say that again? Or type it." }; put(again); speak(again, ++silent < 2);
  }
  $("[data-heard-all]").onclick = () => game.mic.done();
  $("#excuse").oninput = micOff;

  $("[data-form]").onsubmit = e => { e.preventDefault(); const text = $("#excuse").value.trim(); if (text) tell(text); };
  async function tell(text, audio) {
    const mine = next(), sign = $("[data-sign]").textContent; game.sound.hush(.2); $("[data-form]").hidden = true; buttons(); $("[data-sign]").textContent = "Decision pending"; $("[data-said]").hidden = !text; $("[data-heard]").textContent = text; $("[data-heard-en]").textContent = $("[data-lang]").textContent = ""; let r, silence;
    thinking(true); big("He is deciding."); game.sound.play("heart"); beat = setInterval(() => game.sound.play("heart"), 1100);
    try { r = await game.api.umpire({ ...game.ctx(), text, round, before, near, read: game.finished() }, audio); } catch (e) { silence = audio && e.status === 422; if (!silence) console.error(e); }
    if (gone || mine !== turn) return;
    next(); game.sound.hush(.2);
    if (r) return decide(r);
    if (silence) return nothing(sign);
    put(game.line("bad_light")); $("[data-sign]").textContent = "Bad light"; big("Your runs are safe.", "wide"); buttons(["Go back to the book", "main", back], ["Leave, score safe", "", () => out("retired_hurt")]);
  }
  /* r is the server's answer. With only a verdict, they pressed a button and said nothing. */
  function decide(r) {
    $("[data-said]").hidden = !r.heard; $("[data-form]").hidden = true;
    if (r.heard) { $("[data-heard]").textContent = `"${r.heard}"`; $("[data-heard-en]").textContent = r.heard_en || ""; $("[data-lang]").textContent = "Heard: " + r.lang_name; before = r.heard; }
    const line = r.line || game.line({ not_out: "not_out_" + round }[r.verdict] || r.verdict); put(line);
    $("[data-sign]").textContent = { not_out: "Not a good reason", retired_hurt: "Good reason", short_time: "Short of time", wrong_book: "Wrong book", serious: "" }[r.verdict];
    big({ not_out: round === 1 ? "Read one last page." : "Please. One last page.", retired_hurt: `Go. Your ${game.inn.runs} runs are safe.`, short_time: "Just a short one today.", wrong_book: "Pick a better book.", serious: "It's okay. Go." }[r.verdict], { not_out: "shut", serious: "quiet" }[r.verdict] || "wide");
    if (r.verdict === "serious") {                       // no voice, no crowd, no persuading
      next(); game.sound.hush(1);
      return buttons(["Close the book", "main", () => out("serious")]);
    }
    if (r.verdict === "not_out") {                       // he asks twice. The third time, you walk.
      game.sound.play("chant", .8);
      if (round === 1) { round = 2; $("#excuse").value = ""; $("[data-form]").hidden = false; choices(); return speak(line, true); }
      // the button that costs runs comes first, so that it never appears under a finger that is still clicking
      else buttons([`Walk off, lose ${game.inn.runs} runs`, "", () => { put(game.line("walk")); $("[data-sign]").textContent = "You walked off"; big("Your page is safe.", "wide"); game.play("leave", "retired_out"); buttons(["Good night", "main", () => game.go("home")]); }], ["Read one last page", "main", back]);
    }
    if (r.verdict === "retired_hurt") buttons([`Good night. ${game.inn.runs} not out`, "main", () => out("retired_hurt")], ["I can read one more", "", back]);
    if (r.verdict === "short_time") { game.play("shortDay"); buttons(["Play the short over", "main", back]); }
    if (r.verdict === "wrong_book") buttons(["Pick another book", "main", () => out("wrong_book")], ["Give it one more page", "", back]);
    speak(line);
  }
  function choices() {
    if (round === 1) buttons(["Go back to the book", "", back], ["I'd rather not say", "", () => decide({ verdict: "not_out" })]);
    else buttons(["Read one last page", "main", back], ["I'm still leaving", "", () => decide({ verdict: "not_out" })]);
  }
  choices();
  const keys = e => { if (e.key === "Escape") back(); }; addEventListener("keydown", keys);
  put(open); speak(open, true); game.api.log("ask", game.leaf.page); if (matchMedia("(pointer:fine)").matches) $("#excuse").focus();      // on a phone the keyboard would jump over the question
  return () => { gone = true; game.mic.stop(); clearInterval(beat); removeEventListener("keydown", keys); };
}
