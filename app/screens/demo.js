/* THE DEMO: the real game with one tiny story, about three minutes. One page before it, and then nothing here is only for the demo:
   the book, the umpire, the phone, the memory test and the ticket are the screens that everybody plays, in a frame (/?demo) with our own small book, shared/demo.json.
   Under them lies one line with the next thing to try. When a screen of the game changes, the demo has changed too.
   Nothing is saved, counted or uploaded. Whoever leaves the story comes back to the same page, because here it goes on. */
const css = `
.demo{height:100vh;height:100dvh;display:flex;flex-direction:column;color:var(--ink)}.demo :is(h1,p,ol){margin:0;padding:0}.demo iframe{flex:1;min-height:0;width:100%;border:0;display:block;background:#04140d}
.demo .intro{flex:1;min-height:0;display:flex;flex-direction:column}.demo .intro header{flex:none;display:flex;align-items:center;height:76px;padding:8px var(--side) 0}.demo .brand{background:#fff;border:2.5px solid var(--ink);border-radius:13px;box-shadow:0 6px 0 var(--ink);padding:0 14px;min-height:44px;display:inline-flex;align-items:center}
.demo .intro main{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:min(26px,3vh);padding:0 20px;text-align:center}.demo .intro h1{display:grid;place-content:center;height:calc(33vh - 76px);margin-bottom:22vh}.demo h1{font-size:min(8.2vw,14vh,120px);line-height:1}
.demo .over{list-style:none;display:flex;gap:min(16px,2.4vw)}.demo .over li{display:grid;place-items:center;width:min(76px,14.5vw,10vh);height:min(76px,14.5vw,10vh);border-radius:50%;background:#fff;border:4px solid var(--ink);box-shadow:0 7px 0 var(--ink);font:800 min(38px,7vw,5vh)/1 var(--title)}.demo .over li:last-child{background:var(--ball);color:#fff}
.demo .rule{max-width:560px;background:#fff;border:3px solid var(--ink);border-radius:14px;box-shadow:0 6px 0 var(--ink);padding:10px 20px;font:700 min(20px,4.6vw)/1.35 var(--ui)}.demo .intro .btn{flex:none;min-height:min(74px,10vh);padding:8px 58px;font-size:min(26px,6vw)}
.demo .strip{flex:none;display:flex;align-items:center;gap:18px;min-height:62px;padding:8px var(--side) calc(8px + env(safe-area-inset-bottom));background:var(--green);border-top:4px solid #03150d;color:#fff}.demo .strip[hidden],.demo [hidden]{display:none!important}
.demo .strip p{flex:1;min-width:0;font:700 19px/1.3 var(--title)}.demo .strip p b{color:#FFD45E;font-weight:800}.demo .strip .btn{flex:none;min-height:42px;margin:0;padding:4px 18px;font-size:16px;box-shadow:0 4px 0 #03150d}.demo .strip .link{flex:none;color:var(--field);font-size:16px;background:none;border:0;text-decoration:underline;text-underline-offset:4px;cursor:pointer;min-height:44px}
@media (max-width:760px){.demo h1{font-size:13.6vw}.demo .intro header{height:60px}.demo .intro h1{height:calc(36vh - 60px);margin-bottom:17vh}.demo .strip{gap:10px 14px;padding:8px 16px calc(8px + env(safe-area-inset-bottom))}.demo .strip{flex-wrap:wrap}.demo .strip:has([data-try]:not([hidden])) p{flex:1 1 100%}.demo .strip p{font-size:16px}.demo .strip .btn{padding:4px 13px;font-size:15px}}
@media (prefers-reduced-motion:no-preference){.demo .over li{animation:demo-in .5s calc(.12s*var(--i)) cubic-bezier(.2,1.4,.4,1) both}@keyframes demo-in{from{transform:translateY(-40vh) rotate(-200deg);opacity:0}}.demo .strip p.new{animation:demo-tip .35s ease-out}@keyframes demo-tip{from{transform:translateY(14px);opacity:0}}}`;
const INSIDE = ["crease", "umpire", "call", "wicket", "stumps", "finish", "radio"];      // the rest is the real website: there the demo ends

export default function demo(el, game) {
  const { art } = game; let g = null, gone = false, met = false, kept = null;      // g: the game in the frame. met: they have been to the umpire. kept: the innings before they tried to leave
  el.innerHTML = `<style>${css}</style><div class="demo"><section class="intro"><header><a class="brand" href="#home">${art.brand}</a></header><main>
      <h1 class="thick"><span>Play <i>one over.</i></span></h1><ol class="over" aria-label="2, 4, 6, 1 and a wicket ball">${["2", "4", "6", "1", "W"].map((n, i) => `<li style="--i:${i}">${n}</li>`).join("")}</ol>
      <p class="rule">Read a page, and its last digit is your score. On W you tell us what you remember.</p><button type="button" class="btn red" data-play>Play</button></main></section>
    <iframe hidden src="/?demo${new URLSearchParams(location.search).has("fake") ? "&fake" : ""}" title="The demo game" allow="microphone; autoplay; fullscreen"></iframe>
    <div class="strip" hidden><p role="status"></p><button type="button" class="btn" data-try hidden></button><button type="button" class="link" data-skip>End demo</button></div></div>`;
  const $ = s => el.querySelector(s), frame = $("iframe"), out = (name = "home", note) => { if (!gone) game.go(name, note); };

  /* one line for each moment: what to do now. <b> is the thing to press or say */
  function tip(name) {
    const page = g.leaf?.page, leave = !met && page > 4;
    const text = { crease: g.inn.done ? "" : leave ? "Now try to leave. Press <b>I want to stop</b> and see who asks you why." : { 2: "Read these two pages, then <b>turn the page</b>.", 4: "What is in the basket? <b>Guess</b>, then turn the page.", 6: "On to the next page. It is worth <b>6 runs</b>.", 8: "Read well. After the next page the umpire asks <b>what you remember</b>.", 10: "After this page comes the <b>memory test</b>.", 12: g.note?.over ? "Listen: the commentator remembers <b>the page you read</b>. Then press <b>Next over</b>." : "One last page." }[page],
      umpire: "Give him an excuse, in any language. Try: <b>I am sleepy</b>", call: "Somebody from the story phones. <b>Go back</b>, or hang up.", wicket: "Tell what you remember, by voice or typing. <b>Two of three</b> are enough.",
      stumps: "Your page and your runs are kept. <b>Read on</b> whenever you like.", finish: "That was the whole game. Don't know what to read? <b>Let the books fight for you</b>.", radio: "Your innings, as a <b>radio show</b>." }[name] || "";
    const p = $(".strip p"); p.innerHTML = text; p.classList.remove("new"); void p.offsetWidth; p.classList.add("new");
    const b = $("[data-try]"); b.hidden = !(name === "crease" && leave); b.textContent = "I want to stop"; b.onclick = () => g.go("umpire");
    $("[data-skip]").hidden = name === "finish";
  }
  /* every step of the game in the frame comes through here */
  function route(name, note = {}) {
    if (gone) return;
    if (name === "home" && !g.inn?.done) { if (kept) { g.state.innings.demo = kept; kept = null; } name = "crease"; note = { tell: "You left. In a real book your page waits on the shelf. Here the story goes on." }; }
    if (!INSIDE.includes(name)) return out(name);
    if (name === "umpire") { met = true; kept = structuredClone(g.inn); }
    const r = g.real(name, note); r?.then?.(() => { if (!gone) tip(name); if (note.over) frame.contentDocument.querySelector(".pause [data-on]")?.addEventListener("click", () => { g.note.over = false; tip(name); }, { once: true }); }); return r;
  }
  $("[data-play]").onclick = async () => {
    const b = $("[data-play]"); b.disabled = true; while (!g && !gone) await new Promise(r => setTimeout(r, 60)); if (gone) return;
    g.sound.start(); delete g.state.innings.demo; await g.open("demo"); g.state.name ||= "Captain"; g.state.mute = game.state.mute; if (gone) return;
    $(".intro").hidden = true; frame.hidden = $(".strip").hidden = false; document.getElementById("place")?.replaceChildren(); route("crease"); frame.contentWindow.focus();
  };
  $("[data-skip]").onclick = () => out(); $(".brand").onclick = e => { e.preventDefault(); out(); };
  const born = Date.now(); (function look() {            // until the game in the frame is ready
    if (gone) return; const w = frame.contentWindow; if (!w?.game?.demo?.ready) { if (Date.now() - born > 20000) return console.error("The demo's game did not open."); return setTimeout(look, 60); }
    g = w.game; g.real = g.go; g.go = route;
  })();
  $("[data-play]").focus({ preventScroll: true });
  return () => { gone = true; try { g?.sound.hush(.1); g?.mic.stop(); } catch {} };
}
