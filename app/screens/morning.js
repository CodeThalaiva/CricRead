/* THE NEXT MORNING. ROUND 2, no owner yet, and nothing opens it yet. Picture: docs/screens/10-morning.png
   WORKS NOW: the faded wagon wheel and a way to start the day.
   TO BUILD:  last night's guess in their own voice, and the new ball: one question that makes the wheel bright again. */
export default function morning(el, game) {
  const { rules, art, inn, book } = game, line = game.line("morning");
  el.innerHTML = `
  <div style="padding:34px var(--side);display:flex;flex-wrap:wrap;align-items:center;gap:34px 72px">
    <div style="flex:1 1 520px;min-width:0"><h1 class="big">Good morning, ${art.esc(game.state.name || "Batter")}</h1><p style="margin:22px 0 4px;font:600 26px/1.3 var(--title);letter-spacing:-.02em">${art.esc(line.show)}</p><p style="margin:0 0 30px;color:var(--ink-soft)">${art.esc(book.title)}, <b style="color:var(--ball)">${inn.runs} not out</b>. Page ${game.leaf.page} is waiting.</p><button type="button" class="btn red" data-start>Start the day</button></div>
    <div style="flex:0 1 min(560px,76vh);min-width:0">${art.wheel(rules.wheel(inn), { faded: true })}</div>
  </div>`;
  el.querySelector("[data-start]").onclick = () => game.go("crease");
  game.sound.play("bell"); game.say(line);
}
