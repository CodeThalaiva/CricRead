/* THE LAST PAGE: a finished book. ROUND 2, no owner yet. Picture: docs/screens/11-finish.png
   WORKS NOW: the final score, the whole wagon wheel and the way home.
   TO BUILD:  the card to share, the innings on radio, the Chief Selector's next book. */
export default function finish(el, game) {
  const { rules, art, inn, book } = game, days = new Set(inn.shots.map(s => s.day)).size;
  el.innerHTML = `
  <div style="background:var(--stand);padding:44px 72px;display:flex;flex-wrap:wrap;align-items:center;gap:40px 72px">
    <div style="flex:1 1 380px;max-width:480px;background:var(--grass);border:14px solid #fff;border-radius:6px;padding:28px;transform:rotate(-2deg)">
      <div style="display:flex;justify-content:space-between;align-items:flex-end;font:600 40px/1 var(--title)"><span>${art.esc(game.state.name || "Batter")}</span><span style="font-size:100px;line-height:.72;color:var(--sun)">${inn.runs}*</span></div>
      ${art.wheel(rules.wheel(inn), { bright: true })}<p style="margin:0;font:600 30px/1 var(--title)">${art.esc(book.title)}, every page read</p></div>
    <div style="flex:999 1 460px;min-width:0"><h1 style="margin:0;font:700 104px/.84 var(--title);color:var(--sun)">You finished the book!</h1>
      <p style="font-size:22px">${inn.shots.length * 2} pages, ${days === 1 ? "in one day" : `over ${days} days`}. Your page numbers did the scoring.</p><button type="button" class="btn red" data-home>Back to the pavilion</button></div>
  </div>`;
  el.querySelector("[data-home]").onclick = () => game.go("home");
  game.sound.play("roar"); game.sound.play("dhol", .6);
}
