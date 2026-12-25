/* THE END OF THE DAY. OWNER: person 4. Picture: docs/screens/08-stumps.png. Tasks: docs/6-HOME.md
   WORKS NOW: the score, today's numbers and both buttons, in a plain layout.
   TO BUILD:  make the left half look like the picture, with the wagon wheel. The right half is big numbers for now: the presenter comes in round 2.
   All the data you need is already in this file. Keep the names data-home and data-more. */
export default function stumps(el, game) {
  const { rules, art, inn, book } = game, day = rules.dayReport(inn), days = new Set(inn.shots.map(s => s.day)).size, line = game.line("stumps_day");
  // day.pages, day.runs, day.saved (wicket balls survived), day.out (true or false), day.lastPage. days is how many different days they have played.
  // art.wheel(rules.wheel(inn)) draws the wagon wheel.
  el.innerHTML = `
  <div style="background:var(--grass);padding:40px">
    <h1 style="margin:0;font:700 96px/.8 var(--title)">Stumps!</h1>
    <p>${art.esc(line.show)} ${art.esc(line.en)}</p>
    <p>${art.esc(book.title)}, day ${days}. ${inn.runs}*. You stopped at page ${day.lastPage}. Today: ${day.runs} runs from ${day.pages} pages.</p>
    <p><button type="button" class="btn red" data-home>Good night</button> <button type="button" class="btn" data-more>Bat on</button></p>
  </div>`;
  el.querySelector("[data-home]").onclick = () => game.go("home");
  el.querySelector("[data-more]").onclick = () => game.go("crease");
  game.sound.play("bell"); game.say(line);
}
