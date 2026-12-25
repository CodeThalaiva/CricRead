/* THE NEXT MORNING. ROUND 2, no owner yet, and nothing opens it yet. Picture: docs/screens/10-morning.png
   WORKS NOW: the faded wagon wheel and a way to start the day.
   TO BUILD:  last night's guess in their own voice, and the new ball: one question that makes the wheel bright again. */
export default function morning(el, game) {
  const { rules, art, inn, book } = game, line = game.line("morning");
  el.innerHTML = `
  <div style="background:#DDF0F7;color:var(--board);padding:34px 72px;display:flex;flex-wrap:wrap;align-items:center;gap:34px 64px">
    <div style="flex:1 1 420px;max-width:560px"><h1 style="margin:0;font:600 72px/.85 var(--title);color:var(--stand)">Good morning, ${art.esc(game.state.name || "Batter")}</h1><p>${art.esc(book.title)}, ${inn.runs} not out. Page ${game.leaf.page} is waiting.</p>${art.wheel(rules.wheel(inn), { faded: true })}</div>
    <div style="flex:999 1 420px;min-width:0"><p style="font:600 60px/.96 var(--title);margin:0 0 20px">${art.esc(line.show)}</p><button type="button" class="btn red" data-start>Start the day</button></div>
  </div>`;
  el.querySelector("[data-start]").onclick = () => game.go("crease");
  game.sound.play("bell"); game.say(line);
}
