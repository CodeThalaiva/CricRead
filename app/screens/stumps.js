/* THE END OF THE DAY. OWNER: person 4. Picture: docs/screens/08-stumps.png. Tasks: docs/6-HOME.md
   Left: the score and the wagon wheel. Right: the commentator's line and today's numbers. The presenter takes over the right half in round 2.
   Keep the names data-home and data-more: the automatic test uses them. */
export default function stumps(el, game) {
  const { rules, art, inn, book } = game, day = rules.dayReport(inn), days = new Set(inn.shots.map(s => s.day)).size, line = game.line("stumps_day");
  // day.pages, day.runs, day.saved (wicket balls survived), day.out (true or false), day.lastPage. days is how many different days they have played.
  const some = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;
  const number = (n, words) => `<div><b>${n}</b><span>${words}</span></div>`;

  el.innerHTML = `
  <div class="stumps-day">
    <style>
      .stumps-day { display: flex; flex-wrap: wrap; align-items: stretch; }
      .stumps-day .left { flex: 1 1 520px; min-width: 0; display: flex; flex-direction: column; gap: 14px; padding: 34px 48px 28px var(--side); background: var(--field); border-right: var(--pen); }
      .stumps-day .left p { margin: 0; color: var(--ink-soft); }
      .stumps-day .ground { flex: 1; display: grid; place-items: center; } .stumps-day .ground > div { width: min(100%, 600px, 100vh - 170px); }     /* the wheel shrinks on a small laptop, so nobody scrolls */
      .stumps-day .right { flex: 1 1 600px; min-width: 0; display: flex; flex-direction: column; justify-content: center; gap: min(34px, 3.6vh); padding: 34px var(--side) 34px 56px; }
      .stumps-day .right > * { margin: 0; }
      .stumps-day h2 { margin: 14px 0 0; font: 600 26px/1.3 var(--title); letter-spacing: -.02em; text-wrap: balance; overflow-wrap: anywhere; }
      .stumps-day [data-en] { margin: 4px 0 0; font-size: 18px; color: var(--ink-soft); }
      .stumps-day .numbers { display: grid; grid-template-columns: repeat(4, auto); justify-content: space-between; gap: 20px; border-top: var(--pen); padding-top: 22px; }
      .stumps-day .numbers b { display: block; font: 600 min(76px, 9vh)/1 var(--title); letter-spacing: -.06em; } .stumps-day .numbers div:first-child b { color: var(--ball); }
      .stumps-day .numbers span { display: block; max-width: 8em; line-height: 1.3; font-size: 16px; color: var(--ink-soft); }
      .stumps-day .out { font-size: 19px; font-weight: 600; }
      .stumps-day .buttons { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 24px; }
      @media (max-width: 760px) { .stumps-day .left { order: 2; padding: 24px 20px; border: 0; border-top: var(--pen); } .stumps-day .right { flex-basis: 100%; padding: 28px 20px; gap: 24px; } .stumps-day h2 { font-size: 22px; margin-top: 10px; } .stumps-day .numbers > div { padding-bottom: 4px; } .stumps-day .numbers b { font-size: 60px; } .stumps-day .ground > div { width: min(100%, 420px); margin: 8px 0; } .stumps-day .numbers { grid-template-columns: 1fr 1fr; } .stumps-day .big { font-size: 19vw; } }
    </style>
    <section class="left">
      <p>${art.esc(book.title)}, day ${days || 1}.${day.lastPage ? ` You stopped at page ${day.lastPage}.` : ""}</p>
      <div class="ground"><div>${art.wheel(rules.wheel(inn))}</div></div>
      <p>Every line is a page you read. Today: ${some(day.runs, "run")} from ${some(day.pages, "page")}.</p>
    </section>
    <section class="right">
      <div><h1 class="big">Stumps!</h1><h2 data-show></h2><p data-en></p></div>
      <div class="numbers">
        ${number(inn.runs + "*", "your score")}
        ${number(day.pages, "pages today")}
        ${number(day.runs, day.runs === 1 ? "run today" : "runs today")}
        ${number(day.saved, day.saved === 1 ? "wicket ball survived" : "wicket balls survived")}
      </div>
      ${day.out ? `<p class="out">Out today, back tomorrow. Your page is safe.</p>` : ""}
      <div class="buttons"><button type="button" class="btn red" data-home>Good night</button><button type="button" class="link" data-more>Bat on</button></div>
    </section>
  </div>`;

  const $ = s => el.querySelector(s);
  const put = l => { const rest = s => (s || "").replace(/^Stumps!\s*/, ""); $("[data-show]").textContent = rest(l.show); $("[data-en]").textContent = rest(l.en);      // the big word is already there
    $("[data-en]").hidden = !l.en; };   // runs again if the line arrives in another language
  put(line);
  $("[data-home]").onclick = () => game.go("home");
  $("[data-more]").onclick = () => game.go("crease");
  game.sound.play("bell"); game.say(line, put);
}
