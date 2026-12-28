/* THE CALL: the umpire has decided, and before the book opens again somebody from the story phones. OWNER: person 1.
   Sarvam writes it from the pages they have finished, never the next one, and speaks it. With no key, or no line, it is the book itself that phones: "call" in shared/lines.json.
   note: { soon: the call that umpire.js has already asked for, how: what hanging up means for the score, see rules.leave } */
import { words, inScript, htmlLang, loadWords } from "../core/words.js";
const css = `
.call{--h:min(860px,calc(100vh - 48px));--h:min(860px,calc(100dvh - 48px));height:100vh;height:100dvh;display:grid;place-items:center;overflow:hidden;color:#fff;font:600 17px/1.4 var(--ui)}.call .glass>*{flex:none;max-width:100%}.call :is(p,h1){margin:0;min-width:0;overflow-wrap:anywhere}
.call .waves{position:absolute;inset:0;width:100%;height:100%}.call .waves circle{fill:none;stroke:var(--grass);stroke-width:5;opacity:.4;transform-origin:720px 450px}
/* an iPhone, simply drawn: its shape, its buttons and the pill, in flat black with one light line, so that it stands out from the dark ground */
.call .phone{position:relative;height:var(--h);width:max(356px,calc(var(--h)*.5));max-width:100%;margin-top:-10px;padding:15px;border-radius:66px;background:#0a0b0b;border:2px solid #5d6663;box-shadow:inset 0 0 0 3px #1f2423,0 30px 60px #000000a0}
.call .nub{position:absolute;z-index:-1;width:9px;border-radius:4px;background:#1b1f1e;border:2px solid #5d6663}.call .nub:nth-of-type(1){left:-7px;top:14%;height:4.6%}.call .nub:nth-of-type(2){left:-7px;top:22%;height:7.8%}.call .nub:nth-of-type(3){left:-7px;top:31.500%;height:7.8%}.call .nub:nth-of-type(4){right:-7px;top:25%;height:11.5%}
.call .island{position:absolute;top:13px;left:50%;width:31%;height:30px;margin-left:-15.5%;border-radius:20px;background:#000}.call .island::after{content:"";position:absolute;right:9px;top:9px;width:12px;height:12px;border-radius:50%;background:#1d2b3d}
/* cqw and cqh: everything is measured on this screen, not on the window. --n is how long the name is, and it fills the width */
.call .glass{container-type:size;position:relative;height:100%;overflow-y:auto;scrollbar-width:none;border-radius:50px;display:flex;flex-direction:column;align-items:center;padding:min(66px,9.4vh) 20px min(28px,2.8vh);text-align:center;background:#062417}
/* the page number is a small tag, and what they say is a speech bubble that comes out of the ball. Calm: one soft shadow, and no outlines */
.call .from{background:#8fe3be29;color:var(--field);border-radius:99px;padding:4px 14px;font:600 max(15px,2cqh)/1.25 var(--ui)}.call .from:empty{visibility:hidden}
.call h1{margin-top:min(12px,1.3cqh);font:750 min(92px,calc(148cqw/var(--n,8)),11cqh)/1.06 var(--title);letter-spacing:-.035em}
.call .face{display:grid;place-items:center;margin:min(18px,1.8cqh) 0 min(26px,3.4cqh);width:min(46cqw,19.5cqh);height:min(46cqw,19.5cqh);border-radius:50%;background:var(--ball);font:750 min(23cqw,10cqh)/1 var(--title)}
/* who speaks, and that Sarvam does it: over the lower edge of the ball, so that nothing moves when it comes and goes */
.call .voice-at{position:relative;z-index:2;height:0;min-height:0;align-items:flex-end;margin-top:calc(-1*min(26px,3.4cqh) + min(18px,2.2cqh));margin-bottom:calc(min(26px,3.4cqh) - min(18px,2.2cqh))}@media (max-height:760px) and (min-width:761px){.call .voice{scale:.84;transform-origin:50% 100%}}.call .voice{border:0;box-shadow:0 5px 16px #00000073;min-height:44px}
.call .talk{position:relative;align-self:stretch;margin:auto 0;padding:min(19px,2.1cqh) 16px;background:#fff;color:var(--ink);border-radius:26px;box-shadow:0 10px 26px #00000059;font:600 clamp(16px,3cqh,25px)/1.27 var(--ui);letter-spacing:-.01em;text-wrap:balance;transform-origin:50% -20px}
.call .talk::before{content:"";position:absolute;left:50%;top:-8px;width:22px;height:22px;margin-left:-11px;background:#fff;border-radius:5px 0 0 0;transform:rotate(45deg)}.call .talk:empty{visibility:hidden}
.call .talk.long{font-size:clamp(15.5px,2.75cqh,23px)}.call .talk.longer{font-size:clamp(14.5px,2.35cqh,20px)}.call .talk em{display:block;font-style:normal;font-weight:700;font-size:1.3em;line-height:1.2}.call .talk b{font-weight:700;color:var(--ball)}
.call .glass:has(.longer) .face{width:12.5cqh;height:12.5cqh;font-size:7cqh}.call .talk.longer em{display:inline;font-size:1em}      /* somebody with a lot to say */
.call .row{align-self:stretch;display:grid;gap:min(10px,1.2cqh);margin-top:min(20px,2.4cqh)}.call .row .btn{width:100%;min-height:min(60px,7.4cqh);margin:0;padding:4px 12px;border:0;border-radius:18px;box-shadow:none;font:700 min(20px,3cqh)/1.2 var(--ui)}.call .cost{margin-top:min(12px,1.4cqh);font-size:max(13.5px,min(15.5px,2.2cqh));line-height:1.3;color:var(--field);text-wrap:balance}
@media (max-width:760px){.call .phone{width:100%;height:100%;margin:0;padding:0;border:0;border-radius:0;background:none;box-shadow:none}.call .glass{border-radius:0;box-shadow:none;padding:max(44px,env(safe-area-inset-top)) 20px max(24px,env(safe-area-inset-bottom))}.call :is(.nub,.island){display:none}}      /* on a phone their own phone is the phone */
@media (max-height:560px){.call .phone{width:100%;height:100%;margin:0;padding:0;border:0;border-radius:0;background:none;box-shadow:none}.call :is(.nub,.island){display:none}
.call .glass{border-radius:0;box-shadow:none;display:grid;grid-template-columns:2fr 3fr;grid-template-rows:1fr auto auto auto 1fr;justify-items:center;gap:4px 28px;padding:10px 24px}.call .glass>*{grid-column:1}.call .from{grid-row:2}.call h1{grid-row:3;font-size:min(38px,calc(60cqw/var(--n,8)))}.call .voice-at{grid-row:5;align-self:start;height:auto;margin:-14px 0 0}.call .voice{min-height:38px}.call .glass .face{grid-row:4;width:84px;height:84px;font-size:42px;border-width:4px;margin:10px 0 0}.call :is(.talk,.talk.long,.talk.longer){grid-column:2;grid-row:1/4;margin:0;align-self:end;padding:8px 14px;font-size:16px}.call .talk em{display:inline;font-size:1em}.call .talk::before{display:none}.call .row{grid-column:2;grid-row:4;align-self:end;margin:0;grid-template-columns:1fr 1fr}.call .row .btn{min-height:46px}.call .cost{grid-column:2;grid-row:5;margin:0;font-size:14px}}
@media (prefers-reduced-motion:no-preference){.call .phone{animation:call-up .6s cubic-bezier(.2,1.1,.35,1) both}.call.rings .phone{animation:call-up .6s cubic-bezier(.2,1.1,.35,1) both,call-shake 2s .6s infinite linear}.call.rings .waves circle{animation:call-wave 1.6s infinite ease-out}
.call .talk:not(:empty){animation:call-pop .45s cubic-bezier(.2,1.15,.4,1) both}.call h1{animation:call-pop .45s cubic-bezier(.2,1.15,.4,1) both}@keyframes call-pop{from{transform:scale(.7);opacity:0}}
@keyframes call-up{from{translate:0 100vh}}@keyframes call-wave{0%{opacity:.7}100%{transform:scale(1.25);opacity:0}}
/* it buzzes for a second and rests for a second, with the ringing */@keyframes call-shake{0%,50%,100%{transform:none}4%,12%,20%,28%,36%,44%{transform:translateX(-5px) rotate(-.7deg)}8%,16%,24%,32%,40%{transform:translateX(5px) rotate(.7deg)}}}`;
const RING = 2600, PATIENCE = 8000;      // it rings at least this long, and nobody waits longer than that for a line
export const sample = { how: "retired_out" };
export default function call(el, game) {
  const { art, inn } = game, how = game.note.how || "retired_out", costs = how === "retired_out" && inn.runs > 0, wait = ms => new Promise(r => setTimeout(r, ms)); let gone = false, bell = 0;
  const before = game.book.pages[inn.i - 1]?.page;
  el.innerHTML = `<style>${css}</style><div class="call rings"><svg class="waves" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${[250, 350, 450, 550, 650].map(r => `<circle cx="720" cy="450" r="${r}"/>`).join("")}</svg>
    <div class="phone">${`<span class="nub" aria-hidden="true"></span>`.repeat(4)}<div class="glass"><div class="island" aria-hidden="true"></div><p class="from" data-from></p><h1 data-who></h1><div class="face" data-face aria-hidden="true">?</div><div class="voice-at" data-voice></div><p class="talk" data-talk aria-live="polite"></p>
      <div class="row"><button type="button" class="btn red" data-on></button><button type="button" class="btn" data-hang disabled></button></div><p class="cost" data-cost></p></div></div></div>`;
  const $ = s => el.querySelector(s), root = $(".call"); let who = "";
  const fill = () => { const t = $("[data-who]").textContent, n = [...new Intl.Segmenter().segment(t)].length; $("[data-who]").style.setProperty("--n", Math.max(5, /[\u0900-\u0d7f]/.test(t) ? n * 2.3 : n)); };      // Indian letters are wider
  function paint() {
    root.lang = htmlLang(); $("[data-from]").textContent = before ? words("call_from", { p: before }) : words("call_rings"); $("[data-who]").textContent = who || words("call_who"); fill();
    $("[data-face]").textContent = who ? [...new Intl.Segmenter().segment(who.replace(/^the /i, ""))][0].segment.toUpperCase() : "?";
    $("[data-on]").textContent = who ? words("call_go") : words("stay"); $("[data-hang]").textContent = words("call_hang"); $("[data-cost]").textContent = words(costs ? "call_cost" : "call_free", { n: inn.runs });
  }
  const back = () => game.go("crease");
  function hang() {
    if (gone) return; clearInterval(bell); game.sound.hush(.2); game.play("leave", how); game.api.log("leave", game.leaf.page); turn++; root.classList.remove("rings");
    $("[data-from]").textContent = ""; $("[data-who]").textContent = words("call_over"); fill(); $("[data-talk]").textContent = words("walked"); $("[data-hang]").hidden = true; $("[data-cost]").textContent = "";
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
    box.classList.toggle("long", text.length > 105); box.classList.toggle("longer", text.length > 150);
    const hello = (text.match(/^[^.!?।]{2,9}\?(?=\s)/) || [""])[0], rest = art.esc(text.slice(hello.length).trim()); box.innerHTML = (hello && `<em>${art.esc(hello)}</em> `) + `<span>${ask ? rest.replace(art.esc(ask.trim()), m => `<b>${m}</b>`) : rest}</span>`;
    game.sound.say(line);
  }
  $("[data-on]").onclick = back; $("[data-hang]").onclick = hang; setTimeout(() => { if (!gone) $("[data-hang]").disabled = false; }, 700);      // never under a finger that is still clicking
  const keys = e => { if (e.key === "Escape") back(); }; addEventListener("keydown", keys);
  paint(); loadWords(game).then(fresh => { if (fresh && !gone && !turn) paint(); }); $("[data-on]").focus({ preventScroll: true }); ring();
  return () => { gone = true; clearInterval(bell); game.sound.hush(.2); removeEventListener("keydown", keys); };
}
