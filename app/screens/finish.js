/* THE LAST PAGE: a finished book. ROUND 2, no owner yet. Picture: docs/screens/11-finish.png
   WORKS NOW: the final score, the whole wagon wheel and the way home.
   TO BUILD:  the card to share, the innings on radio, the Chief Selector's next book. */
export default function finish(el, game) {
  const { rules, art, inn, book } = game, days = new Set(inn.shots.map(s => s.day)).size;
  el.innerHTML = `
  <div style="padding:34px var(--side);display:flex;flex-wrap:wrap;align-items:center;gap:40px 72px">
    <div style="flex:1 1 520px;min-width:0"><h1 class="big">You finished the book.</h1>
      <p style="font-size:21px;color:var(--ink-soft);margin:24px 0 30px">${inn.shots.length * 2} pages, ${days === 1 ? "in one day" : `over ${days} days`}. Your page numbers did the scoring.</p><button type="button" class="btn red" data-home>Pick the next book</button></div>
    <div style="flex:0 1 min(460px,62vh);min-width:0;background:var(--face);border:var(--pen);border-radius:18px;padding:26px 28px">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:16px;font:600 24px/1.2 var(--title);letter-spacing:-.02em"><span>${art.esc(game.state.name || "Batter")}</span><span style="font-size:72px;line-height:1;letter-spacing:-.06em;color:var(--ball)">${inn.runs}*</span></div>
      <div style="margin:14px 0">${art.wheel(rules.wheel(inn), { bright: true })}</div><p style="margin:0;font-weight:600">${art.esc(book.title)}, every page read</p></div>
  </div>`;
  el.querySelector("[data-home]").onclick = () => game.go("home");
  game.sound.play("roar"); game.sound.play("dhol", .6);
}
