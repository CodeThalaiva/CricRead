/* THE CALL: the umpire has decided, and before the book opens again somebody from the story phones. OWNER: person 1.
   Sarvam writes it from the pages they have finished, never the next one, and speaks it. With no key, or no line, it is the book itself that phones: "call" in shared/lines.json.
   note: { soon: the call that umpire.js has already asked for, how: what hanging up means for the score, see rules.leave } */
import { words, inScript, htmlLang, loadWords } from "../core/words.js";
const css = `
.call{height:100vh;height:100dvh;display:grid;place-items:center;padding:16px;overflow:hidden;color:#fff;font:600 18px/1.4 var(--ui)}.call .phone>*{flex:none;max-width:100%}.call :is(p,h1){margin:0;min-width:0;overflow-wrap:anywhere}
.call .waves{position:absolute;inset:0;width:100%;height:100%}.call .waves circle{fill:none;stroke:var(--grass);stroke-width:5;opacity:.4;transform-origin:720px 400px}
.call .phone{position:relative;width:min(540px,100%);max-height:100%;overflow-y:auto;scrollbar-width:none;display:flex;flex-direction:column;align-items:center;gap:min(18px,2.2vh);padding:min(44px,4.4vh) 34px min(34px,3.6vh);background:#062417;border:7px solid var(--ink);border-radius:min(64px,8vh);box-shadow:0 0 0 min(12px,1.5vh) var(--ball);text-align:center}
.call .from{color:var(--field)}.call h1{font:800 min(84px,11vh)/1 var(--title);letter-spacing:-.045em}.call h1.long{font-size:min(50px,7.4vh)}
.call .face{flex:none;display:grid;place-items:center;width:min(170px,20vh);height:min(170px,20vh);border-radius:50%;background:var(--ball);border:6px solid var(--ink);font:800 min(88px,10.4vh)/1 var(--title)}
.call .talk{min-height:5.2em;display:grid;align-content:center;font:700 min(26px,3.6vh)/1.3 var(--title);letter-spacing:-.01em}.call .talk.long{font-size:min(21px,3vh)}.call .talk b{font-weight:inherit;color:#FF9AA6}
.call .voice-at{align-items:flex-end;height:0;min-height:0;margin-top:calc(-1*min(18px,2.2vh));z-index:1}@media (min-height:700px){.call .voice{transform:translateY(38%)}}.call .row{display:flex;flex-wrap:wrap;justify-content:center;gap:12px 14px}.call .cost{font-size:16px;color:var(--field)}
@media (max-width:760px){.call .talk{padding-top:14px}.call .phone{padding:20px 18px;gap:10px;border-radius:44px}.call h1{font-size:min(60px,8vh)}.call h1.long{font-size:min(30px,4.4vh);line-height:1.15}.call .face{width:12vh;height:12vh;font-size:6vh}.call .talk{min-height:9.2em;font-size:min(22px,3.2vh)}.call .talk.long{min-height:10.6em;font-size:min(18px,2.5vh)}.call .cost{font-size:15px}.call .from{font-size:16px}.call .row{gap:10px}.call .row{width:100%}.call .row .btn{flex:1 1 100%}}
@media (prefers-reduced-motion:no-preference){.call .phone{animation:call-up .5s cubic-bezier(.2,1.25,.4,1) both}.call.rings .face{animation:call-shake .5s .5s infinite}.call.rings .waves circle{animation:call-wave 1.6s infinite ease-out}
@keyframes call-up{from{transform:translateY(100vh)}}@keyframes call-shake{20%,60%{transform:rotate(-7deg)}40%,80%{transform:rotate(7deg)}}@keyframes call-wave{0%{opacity:.7}100%{transform:scale(1.25);opacity:0}}}`;
const RING = 2600, PATIENCE = 8000;      // it rings at least this long, and nobody waits longer than that for a line
export const sample = { how: "retired_out" };
export default function call(el, game) {
  const { art, inn } = game, how = game.note.how || "retired_out", costs = how === "retired_out" && inn.runs > 0, wait = ms => new Promise(r => setTimeout(r, ms)); let gone = false, bell = 0;
  const before = game.book.pages[inn.i - 1]?.page;
  el.innerHTML = `<style>${css}</style><div class="call rings"><svg class="waves" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${[250, 350, 450, 550, 650].map(r => `<circle cx="720" cy="400" r="${r}"/>`).join("")}</svg>
    <div class="phone"><p class="from" data-from></p><h1 data-who></h1><div class="face" data-face aria-hidden="true">?</div><div class="voice-at" data-voice></div><p class="talk" data-talk aria-live="polite"></p>
      <div class="row"><button type="button" class="btn red" data-on></button><button type="button" class="btn" data-hang disabled></button></div><p class="cost" data-cost></p></div></div>`;
  const $ = s => el.querySelector(s), root = $(".call"); let who = "";
  function paint() {
    root.lang = htmlLang(); $("[data-from]").textContent = before ? words("call_from", { p: before }) : words("call_rings"); $("[data-who]").textContent = who || words("call_who"); $("[data-who]").classList.toggle("long", $("[data-who]").textContent.length > 8);
    $("[data-face]").textContent = who ? [...new Intl.Segmenter().segment(who.replace(/^the /i, ""))][0].segment.toUpperCase() : "?";
    $("[data-on]").textContent = who ? words("call_go") : words("stay"); $("[data-hang]").textContent = words("call_hang"); $("[data-cost]").textContent = words(costs ? "call_cost" : "call_free", { n: inn.runs });
  }
  const back = () => game.go("crease");
  function hang() {
    if (gone) return; clearInterval(bell); game.sound.hush(.2); game.play("leave", how); game.api.log("leave", game.leaf.page); turn++; root.classList.remove("rings");
    $("[data-from]").textContent = ""; $("[data-who]").textContent = words("call_over"); $("[data-who]").classList.add("long"); $("[data-talk]").textContent = words("walked"); $("[data-hang]").hidden = true; $("[data-cost]").textContent = "";
    $("[data-on]").textContent = words("close"); $("[data-on]").onclick = () => game.go("home"); $("[data-on]").focus({ preventScroll: true }); removeEventListener("keydown", keys);
  }
  let turn = 0;
  async function ring() {
    const mine = turn, old = () => gone || mine !== turn, soon = game.note.soon || game.api.call({ ...game.ctx(), read: game.finished() }).catch(() => null);
    game.sound.play("ring", .8); bell = setInterval(() => game.sound.play("ring", .8), 2000);
    const [got] = await Promise.all([Promise.race([soon, wait(PATIENCE)]), wait(RING)]); if (old()) return;
    const line = got?.line || await Promise.race([game.ready(game.line("call")), wait(3000).then(() => game.line("call"))]); if (old()) return;
    clearInterval(bell); game.sound.hush(.1); root.classList.remove("rings"); who = got?.who || words("call_book"); paint();
    const text = inScript(line).show, ask = (text.match(/[^.!?।]+[.!?।]+/g) || []).filter(s => /\?/.test(s)).slice(1).at(-1), box = $("[data-talk]");      // the question they ask themselves stands out. The first one is only "Hello?"
    box.classList.toggle("long", text.length > 125); box.innerHTML = ask ? `<span>“${art.esc(text).replace(art.esc(ask), m => `<b>${m}</b>`)}”</span>` : `“${art.esc(text)}”`;
    game.sound.say(line);
  }
  $("[data-on]").onclick = back; $("[data-hang]").onclick = hang; setTimeout(() => { if (!gone) $("[data-hang]").disabled = false; }, 700);      // never under a finger that is still clicking
  const keys = e => { if (e.key === "Escape") back(); }; addEventListener("keydown", keys);
  paint(); loadWords(game).then(fresh => { if (fresh && !gone && !turn) paint(); }); $("[data-on]").focus({ preventScroll: true }); ring();
  return () => { gone = true; clearInterval(bell); game.sound.hush(.2); removeEventListener("keydown", keys); };
}
