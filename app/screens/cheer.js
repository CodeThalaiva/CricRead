/* BETWEEN PAGES: about four seconds of stadium. OWNER: person 3. Picture: docs/screens/04-cheer.png. Tasks: docs/5-MATCH.md
   WORKS NOW: a different celebration for no run, 1, 2, 4, 6 and fifty or a hundred, the live line from Sarvam or the prepared one, sports or shayari, a score that ticks up, floodlights. Any key skips it.
   Everything that runs here is stopped in the last line, so that nothing of it is left while someone reads. */
export const sample = { kind: "runs", page: 26, runs: 6, score: 38, mark: 0, guess: "", last: false, line: { show: "Chhakka! Gyarahva darwaza! Poora stadium khada ho gaya hai!", speak: "छक्का! ग्यारहवाँ दरवाज़ा! पूरा स्टेडियम खड़ा हो गया है!", en: "Six! An eleventh door! The whole stadium is on its feet!" } };

/* wild: how many arms are up. ms: how long it lasts. sounds: [name, volume, when]. The bat always comes first. */
const SHOTS = {
  none: { wild: 0, ms: 3000, sounds: [] },
  1: { wild: .04, ms: 3000, sounds: [["bat", .5, 0], ["clap", .5, 280]] },
  2: { wild: .4, ms: 3500, sounds: [["bat", .8, 0], ["clap", 1, 280]] },
  4: { wild: .75, ms: 4200, sounds: [["bat", 1, 0], ["cheer", .9, 280], ["clap", .8, 900]] },
  6: { wild: 1, ms: 4400, sounds: [["bat", 1, 0], ["roar", .9, 280], ["chant", .5, 1800]] },
  mark: { wild: 1, ms: 6000, sounds: [["bat", 1, 0], ["roar", .9, 280], ["dhol", .8, 500], ["cheer", .6, 2400], ["dhol", .8, 3100]] },
};
const SHIRTS = ["#2F6FDE", "#ffffff", "#FF8A1F", "#FFD23F", "#E0457B", "#2BB3A3", "#D4213D", "#9A6BE0"];      // the confetti
const css = `
.cheer{position:relative;overflow:hidden;display:flex;flex-direction:column;background:var(--grass)}
.cheer .stand{position:relative;flex:none;height:min(414px,46vh);overflow:hidden;background:linear-gradient(var(--stand-dark),var(--stand));border-bottom:14px solid #fff}.cheer .stand svg{display:block;width:100%;height:100%}
.cheer.none .stand svg{opacity:.45}
.cheer .ground{position:relative;flex:1;padding:0 72px 20px;display:flex;flex-direction:column;gap:20px}.cheer .ground>*{position:relative}
.cheer .shot{flex:1;display:flex;align-items:center;gap:64px}.cheer .page{flex:0 1 min(380px,42vh);margin-top:-118px;transform:rotate(-5deg)}
.cheer .words{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:12px;padding-top:20px}
.cheer h1{margin:0;font:600 74px/.98 var(--title);text-wrap:balance}.cheer .words p{margin:0;font-size:23px;line-height:1.3}
.cheer .free{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 16px}.cheer .free b{font:700 60px/.9 var(--title);color:var(--sun)}
.cheer .who{display:flex;align-items:center;gap:14px}.cheer .who>div{display:flex;background:var(--board);border-radius:10px;padding:4px}
.cheer .who button{border:0;background:none;color:#fff;font:600 17px/1 var(--ui);border-radius:8px;min-height:44px;padding:0 20px}.cheer .who [aria-pressed=true]{background:#fff;color:var(--board)}
.cheer .board{background:var(--board);border-radius:12px;padding:14px 24px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 32px}
.cheer .board>div{display:flex;align-items:center;gap:18px;font:500 30px/1 var(--title)}.cheer .board>div>span{padding-top:5px}.cheer .board .score{background:var(--board-2);border-radius:8px;font:700 58px/.8 var(--title);padding:14px 16px 4px}
.cheer .board button{border:0;background:none;color:#fff;display:flex;align-items:center;gap:12px;min-height:44px;padding:0}
.cheer .big{position:absolute;left:50%;top:min(207px,23vh);z-index:3;font:700 min(400px,44vh)/.74 var(--title);padding-top:.1em;color:var(--sun);-webkit-text-stroke:min(30px,3.4vh) var(--stand-dark);paint-order:stroke fill;transform:translate(-50%,-50%) rotate(-4deg)}
.cheer .ball{position:absolute!important;pointer-events:none;opacity:0}.cheer .ball svg{display:block}.cheer .bit{position:absolute;z-index:4;top:-24px;width:12px;height:20px;pointer-events:none}
.cheer .lights{position:fixed;inset:0;z-index:9;background:var(--dim);pointer-events:none;animation:lights .5s ease-out both}@keyframes lights{to{opacity:0}}
.cheer.s1 .jump{animation:none}.cheer.s2 .stand svg>g:nth-child(odd) .jump,.cheer.s4 .stand svg>g:nth-child(-n+50) .jump{animation:none}
@media (max-height:760px){.cheer .stand{height:33vh}.cheer .page{flex-basis:36vh;margin-top:-70px}.cheer .ground{gap:12px;padding-bottom:14px}.cheer .words{gap:8px;padding-top:12px}.cheer .words p{font-size:20px}.cheer .free b{font-size:46px}.cheer .board{padding:8px 20px}.cheer .board .score{font-size:48px}.cheer .big{top:17vh;font-size:36vh}}
@media (prefers-reduced-motion:reduce){.cheer .ball,.cheer .bit{display:none}}
@media (prefers-reduced-motion:no-preference){
.cheer.s1 .stand svg>g:nth-child(7n+3) .jump{animation:nod .8s ease-in-out infinite alternate}@keyframes nod{to{transform:translateY(4px)}}
.cheer.s4 .ball{animation:roll 1.5s .15s cubic-bezier(.2,.6,.5,1) both}@keyframes roll{from{left:30%;top:62%;opacity:1}to{left:95%;top:-34px;opacity:1}}.cheer.s4 .ball svg{animation:spin 1.5s .15s cubic-bezier(.2,.6,.5,1) both}@keyframes spin{to{transform:rotate(1080deg)}}
.cheer.s6 .ball{z-index:5;animation:fly 1.5s .1s cubic-bezier(.3,.1,.7,1) both}@keyframes fly{0%{left:24%;top:60%;opacity:1;transform:scale(1)}45%{left:52%;top:12%;opacity:1;transform:scale(2.1)}100%{left:88%;top:-16%;opacity:1;transform:scale(.5)}}
.cheer.s6 .stand,.cheer.s6 .ground{animation:shake .42s .1s linear}@keyframes shake{15%{transform:translate(-9px,6px)}35%{transform:translate(8px,-6px)}55%{transform:translate(-6px,-4px)}75%{transform:translate(4px,3px)}}
.cheer .big{animation:big .6s .25s cubic-bezier(.2,1.6,.4,1) both}@keyframes big{from{transform:translate(-50%,-50%) rotate(-24deg) scale(0)}}
.cheer .bit{animation:fall linear infinite both}@keyframes fall{to{transform:translate(var(--x),112vh) rotate(var(--r))}}
.cheer .free b{animation:pop .45s .6s cubic-bezier(.2,1.6,.4,1) both}@keyframes pop{from{transform:scale(0)}}}`;

export default function cheer(el, game) {
  const { art, rules, note, state } = game, m = rules.toMark(game.inn, game.book), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const kind = note.fast || !note.runs ? "none" : note.mark ? "mark" : note.runs, shot = SHOTS[kind], from = note.score - (note.runs || 0);
  const confetti = () => Array.from({ length: 110 }, (_, k) => `<i class="bit" style="left:${(Math.random() * 100).toFixed(1)}%;background:${SHIRTS[k % 8]};--x:${Math.round(Math.random() * 160 - 80)}px;--r:${Math.round(Math.random() * 1400 - 700)}deg;animation-duration:${(2 + Math.random() * 1.8).toFixed(2)}s;animation-delay:${(.3 + Math.random() * 2.2).toFixed(2)}s"></i>`).join("");
  el.innerHTML = `<style>${css}</style>
  <div class="cheer ${kind === "none" ? kind : "s" + kind}">
    <div class="stand"><svg viewBox="0 0 1440 400" preserveAspectRatio="xMidYMax slice" role="img" aria-label="The crowd">${art.crowd({ card: note.mark || (note.runs >= 4 ? note.runs : ""), wild: shot.wild, seed: note.page })}</svg></div>
    ${kind === "mark" ? `<div class="big" aria-hidden="true">${note.mark}</div>${confetti()}` : ""}${kind === 6 ? `<div class="ball">${art.ball(70)}</div>` : ""}
    <div class="ground grass">${kind === 4 ? `<div class="ball">${art.ball(46)}</div>` : ""}
      <div class="shot">
        <div class="page">${art.paper(note.page)}</div>
        <div class="words">
          <div aria-live="polite"><h1 data-show></h1><p data-en style="margin-top:8px"></p></div>
          ${note.guess === "right" ? `<div class="free"><b>Free hit!</b><p>You read the googly. The next wicket ball can't get you out.</p></div>` : ""}
          <div class="who"><svg width="46" height="30" viewBox="0 0 46 30" aria-hidden="true"><path d="M2 10 H9 L18 3 V27 L9 20 H2Z" fill="#FFD23F"/><path d="M24 9 Q28 15 24 21 M31 5 Q38 15 31 25 M38 1 Q48 15 38 29" stroke="#FFD23F" stroke-width="3.200" fill="none" stroke-linecap="round"/></svg>
            <div role="group" aria-label="Commentator"><button type="button" data-box="sports">Sports</button><button type="button" data-box="shayari">Shayari</button></div></div>
        </div>
      </div>
      <div class="board">
        <div><span class="score" data-score aria-label="${note.score}, not out">${calm ? note.score : from}*</span><span>${art.esc(state.name || "Batter")}${m ? `, ${m.left} more for your ${m.mark === 50 ? "fifty" : m.mark}` : ""}</span></div>
        ${art.dots(game, note.page)}
        <button type="button" data-on>The lights go down in a moment. Read on ${art.arrow}</button>
      </div>
    </div>
    <div class="lights"></div>
  </div>`;
  const $ = s => el.querySelector(s), later = [], after = (ms, f) => later.push(setTimeout(f, ms)), wait = ms => new Promise(r => after(ms, r));
  let gone = false, said = null, turnNo = 0;

  /* ---------- the words ---------- */
  function put(l) {                             // big, and smaller only when a long line wouldn't fit in the window
    if (gone) return; $("[data-show]").textContent = l.show; $("[data-en]").textContent = l.en === l.show ? "" : l.en;
    for (let px = Math.min(74, Math.round(innerHeight * .082)); px >= 30; px -= 4) { $("h1").style.fontSize = px + "px"; if (document.documentElement.scrollHeight <= innerHeight) break; }
  }
  const english = l => (state.lang === "en-IN" && l.show !== l.en && l.en ? { ...l, show: l.en, speak: l.en, en: "", lang: "en-IN" } : l);      // the line in the book is written in Hindi
  const general = () => game.line(kind === "none" ? "fast" : kind === "mark" ? (note.mark === 50 ? "fifty" : "hundred") : "r" + kind, { r: note.score });
  const own = kind !== "none" && kind !== "mark" && note.line ? english(note.line) : null;      // written for this page. Fifty and no run have lines of their own
  async function tell(line) {                   // shows it, gets the voice, and speaks after the bat has been heard. Resolves when it has been said
    const mine = ++turnNo; put(line); const [l] = await Promise.all([game.ready(line), wait(450)]); if (gone || mine !== turnNo) return; put(l); await game.sound.say(l);
  }
  /* the live line was asked for when the page opened. If it isn't here half a second from now, the prepared one plays, and nobody can tell */
  async function first() { const live = own && note.soon ? await Promise.race([note.soon, wait(500)]) : null; if (!gone && !turnNo) await tell(live || own || general()); }

  /* ---------- the end: the lights go down slowly by themselves, and at once for someone who wants to read on ---------- */
  const leave = () => game.go(note.last ? "finish" : note.dayDone && game.inn.today === game.inn.target ? "stumps" : "crease");
  function on(ms = 180) { if (gone) return; gone = true; game.sound.hush(ms / 1000); $(".lights").animate({ opacity: [0, 1] }, { duration: ms, easing: "ease-in", fill: "forwards" }); after(ms, leave); }
  function countdown() { const mine = said; after(shot.ms - 900, async () => { await Promise.race([mine, wait(11400 - shot.ms)]); if (mine === said) on(900); }); }      // he finishes his sentence. Ten seconds or so at the most

  /* ---------- sports or shayari ---------- */
  const mark = () => el.querySelectorAll("[data-box]").forEach(b => b.setAttribute("aria-pressed", b.dataset.box === state.box));
  el.querySelectorAll("[data-box]").forEach(b => { b.onclick = e => { if (e.detail) b.blur(); if (gone || state.box === b.dataset.box) return; state.box = b.dataset.box; game.save(); mark(); said = tell(state.box === "sports" && own ? own : general()); countdown(); }; });

  /* ---------- any key skips it, except the ones that move between buttons, press one, or belong to the computer ---------- */
  const keys = e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !(e.key.length === 1 || /^(Arrow|Enter|Escape)/.test(e.key)) || ((e.key === " " || e.key === "Enter") && e.target.tagName === "BUTTON")) return;
    e.preventDefault(); if (!e.repeat) on();
  };
  addEventListener("keydown", keys); $("[data-on]").onclick = () => on(); mark();

  for (const [name, volume, ms] of shot.sounds) after(ms, () => { if (!gone) game.sound.play(name, volume); });
  if (note.guess === "right") after(700, () => { if (!gone) game.sound.play("bell", .7); });
  if (!calm) for (let k = 1; k <= (note.runs || 0); k++) after(500 + k * 110, () => { $("[data-score]").textContent = from + k + "*"; if (!gone) game.sound.play("key", .8); });
  said = first(); countdown();
  return () => { gone = true; later.forEach(clearTimeout); removeEventListener("keydown", keys); };
}
