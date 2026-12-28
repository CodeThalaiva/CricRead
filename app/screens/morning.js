/* THE NEXT MORNING. It opens by itself on a new date, before the page (game.go in app/core/main.js).
   WORKS NOW: the faded wheel, and the new ball: one question about a finished page, by voice or typing. Right, and the wheel is bright again. Wrong costs nothing.
   Last night's guess comes back too, in their own voice (stumps.js keeps it). */
import { guess } from "./stumps.js";
const css = `
.morning{display:flex;flex-direction:column;min-height:100vh}
.morning header{display:flex;align-items:center;justify-content:space-between;gap:20px;height:72px;padding:0 var(--side);border-bottom:1px solid var(--quiet)}
.morning main{flex:1;display:flex;flex-wrap:wrap;align-items:center;gap:30px 72px;padding:24px var(--side)}
.morning .say{flex:1 1 520px;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:min(22px,2.4vh)}.morning .say>*{margin:0;max-width:100%}
.morning [data-last]:empty{display:none}.morning .last{margin:0;padding:12px 18px;border-left:4px solid var(--ball);background:var(--face);font-size:18px;overflow-wrap:anywhere}.morning .soft{color:var(--ink-soft)}.morning .ask{font:450 28px/1.3 var(--title);letter-spacing:-.03em}.morning .ask em{font-style:normal;color:var(--ball)}
.morning form{width:min(560px,100%);display:flex;flex-direction:column;gap:14px}.morning .row,.morning .hear{display:flex;flex-wrap:wrap;align-items:center;gap:12px 24px}
.morning .wheel{flex:0 1 clamp(260px,68vh,540px);min-width:0}.morning strong{display:flex;align-items:center;gap:12px}
@media (max-height:760px) and (min-width:761px) {.morning header{height:56px}.morning .big{font-size:11.5vh}.morning .ask{font-size:23px}.morning main{padding:12px var(--side)}}
@media (max-width:760px){.morning .title{display:none}.morning main{align-content:flex-start}.morning .say{flex-basis:100%}.morning header{height:60px}.morning main{gap:26px;padding-top:26px}.morning .say{gap:16px}.morning .ask{font-size:22px}.morning .say>.btn{align-self:stretch}.morning .wheel{flex-basis:100%;max-width:340px;margin:0 auto}}
@media (prefers-reduced-motion:no-preference){.morning .wheel.bright{animation:wake .4s ease-out}@keyframes wake{from{opacity:.3}}}`;

export default function morning(el, game) {
  const { rules, art, inn, book } = game, ball = rules.newBall(inn, book), shots = rules.wheel(inn), hello = game.live("morning"); let hers = null, gone = false, turn = 0, own = null;
  el.innerHTML = `<style>${css}</style><div class="morning"><header><a class="brand" href="#home">${art.brand}</a><span class="soft" style="text-align:right"><span class="title">${art.esc(book.title)}, </span><b style="color:var(--ball)">${inn.runs} not out</b></span></header>
    <main><section class="say" aria-live="polite"></section><div class="wheel">${art.wheel(shots, { faded: true })}</div></main></div>`;
  const $ = s => el.querySelector(s), start = `<button type="button" class="btn red" data-start>Start reading page ${game.leaf.page}</button>`;
  const begin = () => { $("[data-start]").onclick = () => { game.play("meet"); game.go("crease"); }; };
  const next = () => { game.mic.stop(); if ($("[data-mic]")) $("[data-mic]").hidden = true; return ++turn; };

  function question() {
    $(".say").innerHTML = `<p style="font-weight:600">Good morning, ${art.esc(game.state.name || "Batter")}</p><h1 class="big">${ball ? "Remember last time?" : "Ready to read?"}</h1>` + `<div data-last></div>` + (!ball ? start : `
      <p class="ask">Page ${ball.page}: <em>${art.esc(ball.cue)}</em>. What happened?</p>
      <div class="hear" data-mic hidden><button type="button" class="mic" data-heard aria-label="I have finished speaking">${art.mic(30)}</button><strong role="status">Listening ${art.bars()}</strong></div>
      <form><label for="recall" class="soft" data-hint>${game.mic.ok ? "Say it in any language, or type it." : "Type it in any language."} A wrong answer costs nothing.</label><input id="recall" class="box" maxlength="300" autocomplete="off">
        <div class="row"><button class="btn red">That's what happened</button><button type="button" class="link" data-blank>I don't remember</button></div></form>`);
    if (!ball) return begin();
    $("form").onsubmit = e => { e.preventDefault(); const text = $("#recall").value.trim(); if (text) judge(text); else if (!$("[data-mic]").hidden) game.mic.done(); else $("#recall").focus(); };
    $("[data-blank]").onclick = () => { next(); result("missed"); }; $("[data-heard]").onclick = () => game.mic.done(); $("#recall").oninput = next; if (matchMedia("(pointer:fine)").matches) $("#recall").focus();
  }
  /* what they thought last night, if they haven't read that page yet. In their own voice, when they spoke */
  (game.demo ? Promise.resolve(game.demo.guess) : guess.get(book.id)).then(g => {
    if (gone || !$("[data-last]") || g?.page !== game.leaf.page || g.day === inn.day) return;
    $("[data-last]").innerHTML = `<p class="last" data-guess>Last night you guessed: <b>"${art.esc(g.text)}"</b> Page ${g.page} will tell. ${g.audio ? `<button type="button" class="link" data-own>Hear yourself</button>` : ""}</p>`;
    if (g.audio) $("[data-own]").onclick = () => { next(); game.sound.hush(.2); own?.stop(); own = guess.hear(g.audio); };
  });
  async function listen() {
    if (!ball || !game.api.live || !game.mic.ok || $("#recall")?.value !== "") return;
    const mine = turn, old = () => gone || mine !== turn; let audio, spoke = false;
    try { audio = await game.mic.listen({ quiet: 2500, onLevel: v => { spoke ||= v > .1; if (!old()) { $("[data-mic]").hidden = false; $(".bars").style.setProperty("--v", v); } } }); } catch { if (!old()) $("[data-mic]").hidden = true; return; }
    if (!old()) spoke ? judge("", audio) : silence();
  }
  const silence = () => { next(); $("form").hidden = false; $("[data-hint]").textContent = "I heard nothing. Please type it."; $("#recall").focus(); };      // nothing heard is not an answer
  async function judge(text, audio) {
    const mine = next(); game.sound.hush(.2); $("form").hidden = true; $(".big").textContent = "Let me check."; let r, quiet;
    try { r = await game.api.newBall({ ...game.ctx(), text, stumps: [{ cue: ball.cue, idea: ball.idea }] }, audio); } catch (e) { quiet = audio && e.status === 422; if (!quiet) console.error(e); }
    if (r?.held) hers = game.live("held", { text: ball.idea }); if (gone || mine !== turn) return; if (quiet) { $(".big").textContent = "Remember last time?"; return silence(); }
    result(!r ? "bad_light" : r.held ? "held" : "missed", r);
  }
  function result(kind, r) {
    const mine = next(), line = game.line(kind), show = l => { $("[data-show]").textContent = l.show; $("[data-en]").textContent = l.en === l.show ? "" : l.en || ""; }; game.play("meet"); game.sound.hush(.2);
    $(".say").innerHTML = `${r?.heard ? `<p class="soft">You said: "${art.esc(r.heard)}"</p>` : ""}<h1 class="big" data-result="${kind}">${{ held: "You remember!", missed: "Not quite.", bad_light: "Bad light." }[kind]}</h1>
      ${kind === "bad_light" ? "" : `<p class="ask">${art.esc(ball.cue)}: ${art.esc(ball.idea)}.</p>`}<div><p data-show style="margin:0;font-weight:600"></p><p class="soft" data-en style="margin:4px 0 0"></p></div>${start}`;
    show(line); begin(); $("[data-start]").focus();
    if (kind === "held") { $(".wheel").innerHTML = art.wheel(shots, { bright: true }); $(".wheel").classList.add("bright"); game.sound.play("roar", .7); }
    (async () => {                               // the caller first, and then his friend
      const old = () => gone || mine !== turn, l = await game.ready(line); if (old()) return; show(l); await game.sound.say(l); if (old() || kind === "bad_light") return;
      const she = await game.ready(await game.either(hers, 1500, "friend_" + kind)); if (old()) return; show(she); game.sound.say(she, .3);
    })();
  }
  question(); game.sound.play("bell"); const first = turn; game.either(hello, 2600, "morning").then(l => gone || first !== turn || game.say(l)).then(() => { if (!gone && first === turn) listen(); });      // the microphone opens when he has finished
  return () => { gone = true; own?.stop(); game.mic.stop(); };
}
