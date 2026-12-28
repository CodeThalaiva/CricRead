/* THE STADIUM: a few seconds, not used any more, also not in the demo. In the game the runs fly over the book instead, see score() and speak() in crease.js. OWNER: person 3. Picture: docs/screens/04-cheer.png. Tasks: docs/5-MATCH.md
   The commentary box: the caller shouts the shot, tells in one line what happened on the page, and his friend answers him. Every part has a voice of its own.
   Big words that say what you scored, a different celebration for no run, 1, 2, 4, 6 and fifty or a hundred, sports or shayari, a score that ticks up, floodlights. Any key skips it.
   Everything that runs here is stopped in the last line, so that nothing of it is left while someone reads. */
export const sample = { kind: "runs", page: 26, runs: 6, score: 38, mark: 0, guess: "", last: false, line: { show: "Tara ne deewar chhui... aur wahan gyarahwan darwaza!", speak: "तारा ने दीवार छुई... और वहाँ ग्यारहवाँ दरवाज़ा!", en: "Tara touches the wall... and there is an eleventh door!", reply: { show: "Mere ghar mein toh do hi hain, aur dono atakte hain!", speak: "मेरे घर में तो दो ही हैं, और दोनों अटकते हैं!", en: "My house has two, and both of them stick!" } } };

/* wild: how many arms are up. ms: how long it lasts at least. sounds: [name, volume, when]. The bat always comes first. */
const SHOTS = {
  none: { wild: 0, ms: 3000, sounds: [] },
  1: { wild: .04, ms: 3000, sounds: [["bat", .5, 0], ["clap", .5, 280]] },
  2: { wild: .4, ms: 3500, sounds: [["bat", .8, 0], ["clap", 1, 280]] },
  4: { wild: .75, ms: 4200, sounds: [["bat", 1, 0], ["cheer", .9, 280], ["clap", .8, 900]] },
  6: { wild: 1, ms: 4400, sounds: [["bat", 1, 0], ["roar", .9, 280], ["chant", .5, 1800]] },
  mark: { wild: 1, ms: 6000, sounds: [["bat", 1, 0], ["roar", .9, 280], ["dhol", .8, 500], ["cheer", .6, 2400], ["dhol", .8, 3100]] },
};
const css = `
.cheer{position:relative;overflow:hidden;display:flex;flex-direction:column;background:var(--bg)}
.cheer .stand{position:relative;flex:none;height:min(330px,36vh);overflow:hidden;border-bottom:var(--pen)}.cheer .stand svg{display:block;width:100%;height:100%}.cheer.none .stand svg{opacity:.5}
.cheer .ground{position:relative;flex:1;padding:0 var(--side) 22px;display:flex;flex-direction:column;gap:16px;background:var(--field)}.cheer .ground>*{position:relative}
.cheer .shot{flex:1;display:flex;align-items:center;gap:min(72px,5vw)}.cheer .page{flex:0 1 min(300px,38vh);margin-top:-110px;filter:drop-shadow(0 18px 22px rgba(15,42,30,.16))}
.cheer .words{flex:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:14px;padding-top:18px}
.cheer .words .hit{margin:0;color:var(--ball);font:450 min(150px,17vh,10.5vw)/.9 var(--title);letter-spacing:-.03em}
.cheer h1{margin:0;font:450 38px/1.2 var(--title);letter-spacing:-.03em;text-wrap:balance}.cheer .words p{margin:0;font-size:20px;line-height:1.35;color:var(--ink-soft)}
.cheer .free{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 14px}.cheer .free b{font:450 30px/1.1 var(--title);letter-spacing:-.03em;color:var(--green)}
@media (max-width:760px){.cheer .ground{position:relative}.cheer .who .voice-at{position:absolute;z-index:6;top:-34px;right:12px}}.cheer .who{display:flex;flex-wrap:wrap;align-items:center;gap:6px 18px}.cheer .who>div:first-child{display:flex;gap:6px}.cheer .who button{min-height:44px;padding:0 18px;font-size:16px}
.cheer .board{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 32px;padding-top:16px;border-top:var(--pen)}
.cheer .board>div{display:flex;align-items:baseline;gap:18px;font-size:19px;font-weight:600}.cheer .board .score{font:450 54px/1 var(--title);letter-spacing:-.03em}
.cheer .ball{position:absolute!important;pointer-events:none;opacity:0}.cheer .ball svg{display:block}
.cheer.none .words .hit{color:var(--ink)}
.cheer .lights{position:fixed;inset:0;z-index:9;background:var(--bg);pointer-events:none;animation:lights .5s ease-out both}@keyframes lights{to{opacity:0}}
.cheer.s1 .jump{animation:none}.cheer.s2 .stand svg>g:nth-child(odd) .jump,.cheer.s4 .stand svg>g:nth-child(-n+50) .jump{animation:none}
@media (max-height:760px) and (min-width:761px) {.cheer .stand{height:30vh}.cheer .page{margin-top:-70px}.cheer .ground{gap:10px;padding-bottom:12px}.cheer .words{gap:8px;padding-top:10px}.cheer .words p{font-size:17px}.cheer .board{padding-top:8px}.cheer .board .score{font-size:42px}}
@media (max-width:760px){.cheer .stand{height:23vh;height:23svh}.cheer .ground{gap:18px;padding-bottom:calc(20px + env(safe-area-inset-bottom))}.cheer .words p{font-size:17px}
.cheer .shot{flex:1;display:grid;grid-template-columns:112px minmax(0,1fr);gap:16px 20px;align-content:start}.cheer .page{width:112px;margin-top:-44px}.cheer .words{display:contents}.cheer .words>*{grid-column:1/-1}.cheer .words .hit{grid-area:1/2;align-self:end;font-size:min(19vw,84px);line-height:1}.cheer.smark .words .hit{font-size:min(16vw,72px)}
.cheer .board{gap:14px 20px;padding-top:16px}.cheer .board>div{flex:1 0 100%;gap:14px;font-size:17px}.cheer .board .score{font-size:46px}.cheer .dots{gap:5px}.cheer .dots li{width:34px;height:34px;font-size:16px}.cheer .ball svg{width:44px;height:44px}}
@media (max-width:760px) and (max-height:700px){.cheer .stand{height:16svh}.cheer:has(.free) .stand{height:10svh}.cheer .ground{gap:10px;padding-bottom:calc(14px + env(safe-area-inset-bottom))}.cheer .shot{gap:10px 20px}.cheer .board{gap:8px 20px;padding-top:10px}}
@media (max-width:760px) and (max-height:600px){.cheer .shot{grid-template-columns:84px minmax(0,1fr)}.cheer .page{width:84px}}
@media (max-height:480px){.cheer .stand,.cheer:has(.free) .stand{height:13svh}.cheer .ground{gap:6px;padding-bottom:10px}.cheer .shot{display:grid;grid-template-columns:96px minmax(0,1fr) auto;gap:4px 24px;align-content:center}.cheer .page{width:96px;margin-top:-30px;grid-row:1/4}.cheer .words{display:contents}.cheer .words>*,.cheer .words .hit{grid-column:2;grid-row:auto}.cheer .words .hit,.cheer.smark .words .hit{font-size:15vh;line-height:1}.cheer .words p{font-size:16px}.cheer .words .who{grid-area:1/3}.cheer .board{padding-top:8px;gap:8px 20px}.cheer .board>div{flex:0 1 auto}.cheer .board .score{font-size:36px}.cheer .board .btn{min-height:48px}}
@media (prefers-reduced-motion:reduce){.cheer .ball{display:none}}
@media (prefers-reduced-motion:no-preference){
.cheer.s1 .stand svg>g:nth-child(7n+3) .jump{animation:nod .8s ease-in-out infinite alternate}@keyframes nod{to{transform:translateY(4px)}}
.cheer.s4 .ball{animation:roll 1.5s .15s cubic-bezier(.2,.6,.5,1) both}@keyframes roll{from{left:30%;top:62%;opacity:1}to{left:95%;top:-34px;opacity:1}}.cheer.s4 .ball svg{animation:spin 1.5s .15s cubic-bezier(.2,.6,.5,1) both}@keyframes spin{to{transform:rotate(1080deg)}}
.cheer:is(.s6,.smark) .ball{z-index:5;animation:fly 1.5s .1s cubic-bezier(.3,.1,.7,1) both}@keyframes fly{0%{left:24%;top:60%;opacity:1;transform:scale(1)}45%{left:52%;top:12%;opacity:1;transform:scale(2.1)}100%{left:88%;top:-16%;opacity:1;transform:scale(.5)}}
.cheer .hit{animation:hit .42s .12s cubic-bezier(.2,1.3,.4,1) both}@keyframes hit{from{transform:translateY(34px);opacity:0}}}`;

export default function cheer(el, game) {
  const { art, rules, note, state } = game, m = rules.toMark(game.inn, game.book), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const kind = note.fast || !note.runs ? "none" : note.mark ? "mark" : note.runs, shot = SHOTS[kind], from = note.score - (note.runs || 0);
  const HIT = { none: "No run", 1: "One run", 2: "Two runs", 4: "Four", 6: "Six", mark: note.mark === 50 ? "Fifty" : note.mark === 100 ? "A hundred" : `${note.mark} runs` }[kind];
  el.innerHTML = `<style>${css}</style>
  <div class="cheer ${kind === "none" ? kind : "s" + kind}">
    <div class="stand"><svg viewBox="0 0 1440 400" preserveAspectRatio="xMidYMax slice" role="img" aria-label="The crowd">${art.crowd({ card: note.mark || (note.runs >= 4 ? note.runs : ""), wild: shot.wild, seed: note.page })}</svg></div>
    ${kind === 6 || kind === "mark" ? `<div class="ball">${art.ball(70)}</div>` : ""}
    <div class="ground">${kind === 4 ? `<div class="ball">${art.ball(46)}</div>` : ""}
      <div class="shot">
        <div class="page">${art.paper(note.page)}</div>
        <div class="words">
          <p class="hit">${HIT}</p>
          <div aria-live="polite"><h1 data-show></h1><p data-en style="margin-top:8px"></p></div>
          ${note.guess === "right" ? `<div class="free"><b>You guessed right!</b><p>The next wicket ball can't get you out.</p></div>` : note.guess === "wrong" ? `<div class="free"><p>Your guess was wrong this time. You lose nothing.</p></div>` : ""}
          <div class="who"><div role="group" aria-label="Commentator"><button type="button" class="btn" data-box="sports">Sports</button><button type="button" class="btn" data-box="shayari">Shayari</button></div><div class="voice-at" data-voice></div></div>
        </div>
      </div>
      <div class="board">
        <div><span class="score" data-score aria-label="${note.score}, not out">${calm ? note.score : from}*</span><span>${art.esc(state.name || "Batter")}${m ? `, ${m.left} more for your ${m.mark === 50 ? "fifty" : m.mark}` : ""}</span></div>
        ${art.dots(game, note.page)}
        <button type="button" class="btn red" data-on>Read on ${art.arrow}</button>
      </div>
    </div>
    <div class="lights"></div>
  </div>`;
  const $ = s => el.querySelector(s), later = [], after = (ms, f) => later.push(setTimeout(f, ms)), wait = ms => new Promise(r => after(ms, r));
  let gone = false, said = null, turnNo = 0;

  /* ---------- the words ---------- */
  function put(l) {                             // big, and smaller only when a long line wouldn't fit in the window
    if (gone) return; $("[data-show]").textContent = l.show; $("[data-en]").textContent = l.en === l.show ? "" : l.en;
    for (let px = Math.max(20, Math.min(38, Math.round(innerHeight * .046))); px >= 20; px -= 2) { $("h1").style.fontSize = px + "px"; if (document.documentElement.scrollHeight <= innerHeight) break; }
  }
  const english = l => (l && state.lang === "en-IN" && l.show !== l.en && l.en ? { show: l.en, speak: l.en, en: "", lang: "en-IN" } : l);      // the line in the book is written in Hindi
  const own = note.line && { ...english(note.line), reply: english(note.line.reply) };      // written for this page when the book was made
  const quick = line => Promise.race([game.ready(line), wait(1800).then(() => line)]);      // its voice, or only its words when the server takes too long

  /* ---------- the commentary box ----------
     A single goes by in one sentence. For more he shouts first, then he tells the page, and his friend answers him. After a couplet she enjoys the couplet */
  async function talk(again) {                  // again: they have just picked the other commentator
    const mine = ++turnNo, old = () => gone || mine !== turnNo, bat = wait(again ? 0 : 450), HER = .3, poem = state.box === "shayari" && kind > 2;
    async function say(soon, seat = 0) { const l = await soon; if (!l || old()) return; put(l); await bat; if (old()) return; await game.sound.say(l, seat); if (!old()) await wait(seat ? 60 : 160); }
    const pool = (key, more) => quick(game.line(key, more));
    if (kind === "none") return say(pool("fast"));
    if (kind === "mark") { await say(pool({ 50: "fifty", 100: "hundred" }[note.mark] || "milestone", { r: note.score, mark: note.mark })); return old() || say(pool("bravo"), HER); }
    if (kind > 1 || !own) await say(pool("r" + kind, { r: note.score })); if (old()) return;
    if (poem) return say(pool("waah"), HER);
    const reply = own?.reply && kind > 2 ? quick(own.reply) : null; if (own) await say(quick(own)); if (reply && !old()) await say(reply, HER);
  }

  /* ---------- the end: the lights go down slowly by themselves, and at once for someone who wants to read on ---------- */
  const leave = () => game.go(note.last ? "finish" : note.dayDone && game.inn.today === game.inn.target ? "stumps" : "crease");
  function on(ms = 180) { if (gone) return; gone = true; game.sound.hush(ms / 1000); $(".lights").animate({ opacity: [0, 1] }, { duration: ms, easing: "ease-in", fill: "forwards" }); after(ms, leave); }
  function countdown() { const mine = said; Promise.all([Promise.race([mine, wait(13000)]), wait(shot.ms - 900)]).then(() => { if (mine === said) on(900); }); }      // everybody finishes their sentence

  /* ---------- sports or shayari ---------- */
  const mark = () => el.querySelectorAll("[data-box]").forEach(b => b.setAttribute("aria-pressed", b.dataset.box === state.box));
  el.querySelectorAll("[data-box]").forEach(b => { b.onclick = e => { if (e.detail) b.blur(); if (gone || state.box === b.dataset.box) return; state.box = b.dataset.box; game.save(); mark(); said = talk(true); countdown(); }; });

  /* ---------- any key skips it, except the ones that move between buttons, press one, or belong to the computer ---------- */
  const keys = e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !(e.key.length === 1 || /^(Arrow|Enter|Escape)/.test(e.key)) || ((e.key === " " || e.key === "Enter") && e.target.tagName === "BUTTON")) return;
    e.preventDefault(); if (!e.repeat) on();
  };
  addEventListener("keydown", keys); $("[data-on]").onclick = () => on(); mark();

  for (const [name, volume, ms] of shot.sounds) after(ms, () => { if (!gone) game.sound.play(name, volume); });
  if (note.guess === "right") after(700, () => { if (!gone) game.sound.play("bell", .7); });
  if (!calm) for (let k = 1; k <= (note.runs || 0); k++) after(500 + k * 110, () => { $("[data-score]").textContent = from + k + "*"; if (!gone) game.sound.play("key", .8); });
  if (kind !== "none") game.sound.ground(); said = talk(); countdown();
  return () => { gone = true; later.forEach(clearTimeout); removeEventListener("keydown", keys); };
}
