/* THE THIRD UMPIRE: you say why you're leaving, in any language, and he answers. OWNER: person 1.
   The look: "Big words", see docs/design-decisions.md. A door called Way out. It is ajar while he asks, shut after a weak reason with the ball in front of it, and wide open after a good one.
   The big words say, in plain English, what is happening. Under them are his own words, in the reader's language. Tasks: docs/3-VOICE.md
   They type, or they press the microphone, press Stop, check what was written down, and send it. Nothing they say is sent to him before they have seen it.
   What the reason means and what he answers come from Sarvam. The words in this file only say what is going on.
   ONE THING MOVES at a time: the ball while he decides, the door when he has decided, the bars while you talk. */
const css = `
.room{--bg:#E3EDE7;--field:#CFE0D6;--ink:#0F2A1E;--quiet:#86A494;--soft:#4A6156;--green:#0E5A3A;--red:#C8162C;--floor:21vh;position:relative;height:100vh;min-height:600px;overflow:hidden;background:var(--bg);color:var(--ink);font-family:var(--ui)}
.room .words{position:absolute;z-index:2;left:max(4.4vw,calc(50vw - 660px));width:min(52vw,680px);top:36px;bottom:36px;display:flex;flex-direction:column;overflow-y:auto;padding:0 8px 8px;margin:0 -8px}
.room .words>*{margin:0;min-width:0;flex:none;overflow-wrap:break-word}
.room .who h1{margin:0;font:500 17px/1.4 var(--ui);color:var(--soft)}
.room .sign{margin-top:auto;padding-top:16px;color:var(--red);font-weight:600;font-size:17px;line-height:1.4}.room[data-door=wide] .sign{color:var(--green)}.room .sign:empty{padding:0}
.room .big{margin-top:10px;font:450 clamp(40px,min(5.4vw,10vh),76px)/1.02 var(--title);letter-spacing:-.025em;text-wrap:balance}
.room .line{margin-top:20px;font-size:26px;line-height:1.42;max-width:24em;text-wrap:pretty}.room .line.long{font-size:21px;line-height:1.5}.room .en{margin-top:10px;font-size:17px;line-height:1.5;color:var(--soft);max-width:36em;text-wrap:pretty}.room :is(.line,.en):empty{display:none}
.room .heard{margin-top:22px;padding-left:16px;border-left:2px solid var(--quiet);color:var(--soft);font-size:16px;line-height:1.5}.room .heard b{color:var(--ink);font-weight:500;font-size:18px}.room .heard b,.room [data-heard-en]{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}.room [data-heard-en]{-webkit-line-clamp:1}
.room .foot{position:sticky;bottom:-8px;z-index:1;margin-top:auto;padding:28px 0 8px;margin-bottom:-8px;background:var(--bg);display:flex;flex-direction:column;gap:10px}.room .row{display:flex;flex-wrap:wrap;align-items:center;gap:12px 28px;min-height:54px}.room .row:empty{display:none}
.room :is(.words>.sign,.big,.line,.en,.heard,.row).in{animation:ump-in .32s ease-out}@keyframes ump-in{from{opacity:0}}
.room form,.room .ear{display:flex;align-items:center;gap:6px;min-height:64px;border-radius:32px;background:#fff;box-shadow:inset 0 0 0 1.5px var(--ink);padding:8px;transition:box-shadow .16s}.room form:focus-within{box-shadow:inset 0 0 0 2px var(--green)}
.room textarea{flex:1;min-width:0;height:28px;max-height:112px;border:0;background:none;padding:0;margin:10px 8px 10px 18px;resize:none;font:400 18px/28px var(--ui);color:var(--ink);outline:0}.room textarea::placeholder{color:var(--soft);opacity:1}
.room form>button{flex:none;height:48px;align-self:flex-end;border:0;border-radius:24px;transition:background .16s,color .16s}.room .talk{width:48px;padding:0;display:grid;place-items:center;background:none;color:var(--ink)}.room .talk:hover{background:var(--field)}
.room .send{padding:0 22px;background:var(--ink);color:#fff;font:600 16px/1 var(--ui)}.room .send:disabled{background:var(--field);color:var(--soft);cursor:default}
.room .ear{padding:8px 8px 8px 26px;gap:18px}.room .ear .bars{flex:1;overflow:hidden}.room .bars i{background:var(--green)}.room .time{font:500 17px/1 var(--ui);font-variant-numeric:tabular-nums}.room .ear .link{padding:0 6px;min-height:48px;font-size:16px}
.room .stop{flex:none;height:48px;border:0;border-radius:24px;padding:0 22px 0 18px;display:flex;align-items:center;gap:10px;background:var(--ink);color:#fff;font:600 16px/1 var(--ui)}.room .stop::before{content:"";width:12px;height:12px;border-radius:2px;background:#fff}.room .stop:disabled{opacity:.45;cursor:default}
.room .hint{margin:0 0 8px;padding-left:26px;min-height:24px;font-size:16px;line-height:1.5;color:var(--soft)}.room .hint.ask{color:var(--ink);font-weight:500}
.room .row .btn{min-height:48px;border-radius:0;box-shadow:none;padding:0;background:none;color:var(--ink);font:500 17px/1.2 var(--ui);text-decoration:underline;text-decoration-thickness:1.5px;text-decoration-color:var(--quiet);text-underline-offset:6px;transition:text-decoration-color .16s}.room .row .btn:hover{text-decoration-color:currentColor}
.room .row .btn.main{min-height:54px;padding:0 28px;border-radius:99px;background:var(--green);color:#fff;font-weight:600;text-decoration:none;transition:background .16s,transform .16s}.room .row .btn.main:hover{background:#0B4A30}.room .row .btn.main:active{transform:translateY(1px)}
.room :is(button,a):focus-visible{outline:3px solid var(--ink);outline-offset:3px}
.room .exit{position:absolute;right:max(15vw,calc(50vw - 500px));bottom:var(--floor);height:min(58vh,560px);aspect-ratio:36/58}
.room .floor{position:absolute;left:0;right:0;bottom:var(--floor);border-top:2px solid var(--ink)}.room .floor::before{content:"";position:absolute;left:0;top:-4px;height:6px;width:calc(max(4.4vw,50vw - 660px) + min(52vw,680px) + 24px);background:var(--bg)}
.room .frame{position:absolute;inset:0;border:2px solid var(--ink);border-bottom:0;background:#fff}.room .gap{position:absolute;left:7%;right:7%;top:4.5%;bottom:0;border:2px solid var(--ink);border-bottom:0;background:var(--field);overflow:hidden}.room .gap svg{position:absolute;inset:0;width:100%;height:100%}
.room .plate{position:absolute;left:50%;bottom:calc(100% + 16px);transform:translateX(-50%);border:2px solid var(--ink);border-radius:6px;background:var(--red);color:#fff;padding:6px 18px;font-size:17px;font-weight:600;white-space:nowrap}
.room .door{position:absolute;left:7%;right:7%;top:4.5%;bottom:0;border:2px solid var(--ink);background:#fff;transform-origin:100% 50%;transform:perspective(2600px) rotateY(58deg);transition:transform .7s cubic-bezier(.32,.72,0,1)}.room .door::before{content:"";position:absolute;inset:5% 8%;border:1.5px solid var(--quiet)}.room .door::after{content:"";position:absolute;left:3.5%;top:54%;width:16px;height:16px;border-radius:50%;border:2px solid var(--ink);background:#fff}
.room[data-door=shut] .door{transform:perspective(2600px) rotateY(0)}.room[data-door=wide] .door{transform:perspective(2600px) rotateY(128deg)}
.room .ball{position:absolute;left:22%;bottom:-3px;width:19%;transition:transform .7s cubic-bezier(.32,.72,0,1)}.room .ball svg{display:block;width:100%;overflow:visible}.room[data-door=shut] .ball{transform:translate(98%,42%) scale(1.35)}.room[data-door=wide] .ball{transform:translate(-190%,2%)}.room[data-door=quiet] :is(.ball,.plate){visibility:hidden}.room[data-door=quiet] .door{transform:perspective(2600px) rotateY(128deg);transition:none}
.room.think .ball svg{animation:ump-roll .55s ease-in-out infinite alternate}@keyframes ump-roll{from{transform:translateX(-14%) rotate(-24deg)}to{transform:translateX(14%) rotate(24deg)}}
@media (max-height:760px) and (min-width:761px){.room .words{top:22px;bottom:18px}.room .sign{padding-top:8px}.room .line{margin-top:14px;font-size:22px}.room .line.long{font-size:18px}.room .en{margin-top:6px;font-size:16px}.room .heard{margin-top:14px}.room .heard b,.room [data-heard-en]{-webkit-line-clamp:1}.room .foot{padding-top:12px;gap:4px}}
@media (max-width:820px){.room{height:auto;min-height:100vh;min-height:100svh;display:flex;flex-direction:column}.room .words{position:relative;left:0;width:auto;margin:0;top:0;bottom:0;flex:1;padding:20px 20px 20px;overflow:visible}.room .sign{margin-top:0;padding-top:0;font-size:16px}.room .big{font-size:min(10.5vw,56px)}.room .line{margin-top:14px;font-size:21px}.room .line.long{font-size:18px}.room .en{font-size:16px}.room .heard{margin-top:16px}
 .room .exit{position:relative;right:0;bottom:0;order:-2;height:24vh;min-height:150px;margin:62px auto 0;flex:none}.room .who{position:absolute;left:20px;bottom:calc(100% + max(24vh,150px) + 22px)}.room .floor{position:relative;bottom:0;order:-1;flex:none}.room .floor::before{display:none}.room .plate{font-size:14px;padding:3px 12px;bottom:calc(100% + 8px)}.room .door::after{width:9px;height:9px}.room .foot{position:static;margin-bottom:0;padding:22px 0 0}.room .row{gap:8px 24px}.room .row .btn.main{flex:1 1 100%}.room[data-door=shut] .ball{transform:translate(98%,20%) scale(1.35)}
 .room form{flex-wrap:wrap;border-radius:24px}.room textarea{flex:1 1 100%;margin:8px 14px 4px}.room .send{margin-left:auto}.room .hint{padding-left:14px}.room .ear{padding-left:18px;gap:10px}.room .bars{gap:3px}}
@media (prefers-reduced-motion:reduce){.room *{animation:none!important;transition:none!important}}`;
const seam = `<svg viewBox="-50 -50 100 100" aria-hidden="true"><circle r="49" fill="#C8162C"/><g transform="rotate(20)" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M-7-46V46M0-47V47M7-46V46"/></g></svg>`;
const MOST = 300, LONGEST = 25000;      // letters the server takes, and milliseconds of talking. Saaras takes clips up to 30 seconds
export default function umpire(el, game) {
  const { art, rules } = game, near = rules.near(game.inn, game.book), open = near ? game.line("why_near", { mark: near.mark, turns: near.turns }) : game.line("why");
  let round = 1, before = "", gone = false, turn = 0, beat = 0, late = 0, clock = 0, known = null, busy = false;      // known: what Saaras heard, for as long as they don't change it
  el.innerHTML = `<style>${css}</style>
  <div class="room" data-room data-door="ajar">
    <div class="floor"></div>
    <div class="exit" aria-hidden="true"><div class="plate">Way out</div><div class="frame"></div>
      <div class="gap"><svg viewBox="0 0 306 554" preserveAspectRatio="none" fill="none" stroke="#86A494" stroke-width="1.5"><path d="M0 352Q153 302 306 352M0 378Q153 336 306 378M93 554L139 364H163L209 554"/></svg></div>
      <div class="door"></div><div class="ball">${seam}</div></div>
    <div class="words">
      <div class="who"><h1>Third umpire</h1></div>
      <p class="sign" data-sign role="status">Before you go</p>
      <p class="big" data-big>Why are you leaving?</p>
      <p class="heard" data-said hidden><b data-heard></b><span data-heard-en></span></p>
      <p class="line" data-show aria-live="polite"></p>
      <p class="en" data-en></p>
      <div class="foot">
        <div data-answer>
          <form data-form><textarea id="excuse" rows="1" maxlength="${MOST}" autocomplete="off" enterkeyhint="send" aria-label="Why are you leaving?" aria-describedby="hint" placeholder="Type your reason, in any language"></textarea><button type="button" class="talk" data-talk aria-label="Say it instead" title="Say it instead">${art.mic(26)}</button><button class="send" data-send disabled>Send</button></form>
          <div class="ear" data-mic hidden><span class="time" data-time>0:00</span>${art.bars()}<button type="button" class="link" data-drop>Cancel</button><button type="button" class="stop" data-heard-all>Stop</button></div>
        </div>
        <p class="hint" id="hint" data-hint role="status"></p>
        <div class="row" data-buttons></div>
      </div>
    </div>
  </div>`;
  const $ = s => el.querySelector(s), box = $("#excuse"), fine = matchMedia("(pointer:fine)").matches;
  const put = l => { $("[data-show]").textContent = l.show; $("[data-show]").className = "line" + (l.show.length > 120 ? " long" : ""); $("[data-en]").textContent = l.en && l.en !== l.show ? l.en : ""; };
  const arrive = () => [".big", "[data-show]", "[data-en]", "[data-buttons]"].forEach(s => { const e = $(s); e.classList.remove("in"); void e.offsetWidth; e.classList.add("in"); });
  const buttons = (...list) => { $("[data-buttons]").replaceChildren(...list.map(([text, cls, then]) => { const b = document.createElement("button"); b.type = "button"; b.className = "btn " + cls; b.textContent = text; b.onclick = then; return b; })); };
  const back = () => game.go("crease"), out = how => { game.play("leave", how); game.api.log("leave", game.leaf.page); game.go("home"); };
  const sign = text => { $("[data-sign]").textContent = text; }, big = (text, door) => { $("[data-big]").textContent = text; if (door) $("[data-room]").dataset.door = door; };
  const hint = (text = "", ask = false) => { $("[data-hint]").textContent = text; $("[data-hint]").classList.toggle("ask", ask); };
  const thinking = on => $("[data-room]").classList.toggle("think", on);
  /* The place to answer is one of these: "write", "listen", "read" (it is being written down) or "" (nothing to answer now). */
  function answer(how) {
    busy = how === "listen" || how === "read"; $("[data-answer]").hidden = $("[data-hint]").hidden = !how; $("[data-mic]").hidden = how !== "listen"; $("[data-form]").hidden = how === "listen"; box.readOnly = how === "read"; $("[data-talk]").disabled = how === "read"; fit();
  }
  function fit() { box.style.height = "28px"; if (box.scrollHeight > 28) box.style.height = Math.min(112, box.scrollHeight) + "px"; $("[data-send]").disabled = busy || !box.value.trim(); }
  /* Every new thing that happens is a new turn. What an old turn was still waiting for no longer counts. */
  const next = () => { game.mic.stop(); clearInterval(beat); clearInterval(clock); clearTimeout(late); thinking(false); return ++turn; };
  async function speak(line) {
    const mine = next(), old = () => gone || mine !== turn, l = await game.ready(line); if (old()) return;      // the server took so long that something else has happened
    if (l.show !== line.show) put(l); await game.sound.say(l);
  }

  /* ---------- saying it: record, stop, check, send ---------- */
  async function record() {
    if (!game.mic.ok) return again("Voice isn't available right now. You can type your reason.");      // the button stays, or they would look for it
    const mine = next(), old = () => gone || mine !== turn, stop = $("[data-heard-all]"), bars = $("[data-mic] .bars"); let audio, spoke = false, began = 0;
    game.sound.hush(.1); answer("listen"); hint("Your browser may ask to use the microphone."); $("[data-time]").textContent = "0:00"; bars.style.setProperty("--v", 0); stop.disabled = true;
    const started = () => { began = Date.now(); stop.disabled = false; stop.focus({ preventScroll: true }); hint("Listening. Speak in any language."); clock = setInterval(() => { const s = Math.floor((Date.now() - began) / 1000); $("[data-time]").textContent = `0:${String(s).padStart(2, "0")}`; }, 250); };
    try { audio = await game.mic.listen({ max: LONGEST, quiet: 3500, onLevel: v => { if (old()) return; if (!began) started(); spoke ||= v > .04; bars.style.setProperty("--v", v); } }); }
    catch (e) { if (!old()) again(e.name === "NotAllowedError" ? "The microphone is blocked. Allow it in your browser's settings, or type your reason." : e.name === "NotFoundError" ? "We can't find a microphone. You can type your reason." : "The microphone didn't start. Try again, or type your reason."); return; }
    if (old()) return; clearInterval(clock);
    if (!spoke) return again("We didn't hear anything. Try again a little louder, or type it.");
    answer("read"); hint("Writing down what you said…"); let h;
    try { h = await game.api.hear(game.ctx(), audio); }
    catch (e) { if (!old()) again(e.status === 422 ? "We couldn't make out any words. Try once more, or type it." : e.status === 501 ? "Voice isn't available right now. You can type your reason." : "We couldn't write that down. Check your connection and try again, or type it."); return; }
    if (old()) return;
    box.value = h.heard.slice(0, MOST); known = { text: box.value.trim(), said_en: (h.heard_en || "").slice(0, 600), said_lang: h.lang }; answer("write");
    hint(`Heard in ${h.lang_name}. Fix anything that's wrong, then send it.`); box.focus({ preventScroll: true }); box.setSelectionRange(box.value.length, box.value.length);
  }
  function again(why) { next(); answer("write"); hint(why, true); if (fine) box.focus({ preventScroll: true }); }
  $("[data-talk]").onclick = record;
  $("[data-heard-all]").onclick = () => game.mic.done();
  const drop = () => { next(); answer("write"); hint(); $("[data-talk]").focus({ preventScroll: true }); }; $("[data-drop]").onclick = drop;
  box.oninput = () => { if ($("[data-hint]").classList.contains("ask")) hint(); fit(); };
  box.onkeydown = e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); $("[data-form]").requestSubmit(); } };
  $("[data-form]").onsubmit = e => { e.preventDefault(); const text = box.value.trim(); if (text && !busy) tell(text); };

  /* ---------- he decides ---------- */
  async function tell(text) {
    const mine = next(); let r; game.sound.hush(.2); answer(""); buttons(); put({ show: "" }); sign("Decision pending"); $("[data-said]").hidden = false; $("[data-heard]").textContent = text; $("[data-heard-en]").textContent = "";
    thinking(true); big("He is deciding.", "ajar"); game.sound.play("heart"); beat = setInterval(() => game.sound.play("heart"), 1100); late = setTimeout(() => sign("Taking a little longer than usual"), 7000);
    const sure = known?.text === text ? { said_en: known.said_en, said_lang: known.said_lang } : {};
    try { r = await game.api.umpire({ ...game.ctx(), text, ...sure, round, before, near, read: game.finished() }); } catch (e) { console.error(e); }
    if (gone || mine !== turn) return;
    next(); game.sound.hush(.2);
    if (r) return decide(r);
    sign("Bad light"); big("We lost the umpire.", "ajar"); put({ show: "Your runs are safe. Send your reason again, or leave with your score.", en: "" }); arrive();
    buttons(["Try again", "main", () => tell(text)], ["Leave, score safe", "", () => out("retired_hurt")], ["Go back to the book", "", back]);
  }
  /* r is the server's answer. With only a verdict, they pressed a button and said nothing. */
  function decide(r) {
    answer(""); $("[data-said]").hidden = !r.heard; const runs = game.inn.runs;
    if (r.heard) { $("[data-heard]").textContent = r.heard; $("[data-heard-en]").textContent = r.heard_en || ""; before = r.heard; }
    const line = r.line || game.line({ not_out: "not_out_" + round }[r.verdict] || r.verdict); put(line);
    sign({ not_out: "Not out", retired_hurt: "Good reason", short_time: "Short of time", wrong_book: "Wrong book", serious: "" }[r.verdict]);
    big({ not_out: round === 1 ? "Stay for one more page." : "One last page, please.", retired_hurt: runs ? `Your ${runs} run${runs === 1 ? " is" : "s are"} safe.` : "Your place is safe.", short_time: "Just a short one today.", wrong_book: "Let's find a better book.", serious: "It's okay. Go." }[r.verdict], { not_out: "shut", serious: "quiet" }[r.verdict] || "wide");
    arrive();
    if (r.verdict === "serious") {                       // no voice, no crowd, no persuading
      next(); game.sound.hush(1);
      return buttons(["Close the book", "main", () => out("serious")]);
    }
    if (r.verdict === "not_out") {                       // he asks twice. The third time, you walk.
      game.sound.play("chant", .8);
      if (round === 1) { round = 2; box.value = ""; known = null; answer("write"); hint(); choices(); return speak(line); }
      // the button that costs runs comes first, so that it never appears under a finger that is still clicking
      else buttons([`Walk off, lose ${runs} run${runs === 1 ? "" : "s"}`, "", () => { next(); put(game.line("walk")); sign("You walked off"); big("Your page is safe.", "wide"); $("[data-said]").hidden = true; arrive(); game.play("leave", "retired_out"); buttons(["Close the book", "main", () => game.go("home")]); }], ["Read one last page", "main", back]);
    }
    if (r.verdict === "retired_hurt") buttons([r.line?.bye || "Close the book", "main", () => out("retired_hurt")], ["I can read one more", "", back]);      // bye is his, and fits their reason
    if (r.verdict === "short_time") { game.play("shortDay"); buttons(["Play the short over", "main", back]); }
    if (r.verdict === "wrong_book") buttons(["Pick another book", "main", () => out("wrong_book")], ["Give it one more page", "", back]);
    speak(line);
  }
  function choices() {
    if (round === 1) buttons(["Go back to the book", "main", back], ["I'd rather not say", "", () => decide({ verdict: "not_out" })]);
    else buttons(["Read one last page", "main", back], ["I'm still leaving", "", () => decide({ verdict: "not_out" })]);
  }
  answer("write"); choices();
  const keys = e => { if (e.key !== "Escape") return; busy ? drop() : back(); }; addEventListener("keydown", keys);
  put(open); speak(open); game.api.log("ask", game.leaf.page); if (fine) box.focus();      // on a phone the keyboard would jump over the question
  return () => { gone = true; next(); removeEventListener("keydown", keys); };
}
