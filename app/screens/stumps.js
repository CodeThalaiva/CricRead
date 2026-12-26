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
      .stumps-day { display: flex; flex-wrap: wrap; background: #fff; color: var(--ink); }
      .stumps-day .left { flex: 1 1 540px; min-width: 0; display: flex; flex-direction: column; gap: 14px; padding: 34px 56px 30px 72px; color: #fff; }
      .stumps-day .top { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 10px 28px; }
      .stumps-day h1 { margin: 0; padding-top: 14px; font: 700 96px/.8 var(--title); }
      .stumps-day .top p { margin: 6px 0 0; }
      .stumps-day .score { background: var(--board); border-radius: 10px; font: 700 78px/.8 var(--title); padding: 20px 20px 6px; }
      .stumps-day .ground { flex: 1; display: grid; place-items: center; }
      .stumps-day .ground > div { width: min(100%, 580px, 100vh - 270px); }     /* the wheel shrinks on a small laptop, so nobody scrolls */
      .stumps-day .left > p { margin: 0; }

      .stumps-day .right { flex: 1 1 510px; min-width: 0; display: flex; flex-direction: column; justify-content: center; gap: 40px; padding: 34px 56px; }
      .stumps-day h2 { margin: 0; font: 600 64px/1 var(--title); color: var(--stand); text-wrap: balance; overflow-wrap: anywhere; }
      .stumps-day [data-en] { margin: 8px 0 0; font-size: 22px; color: var(--ink-soft); }
      .stumps-day .numbers { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; border-top: 3px solid var(--ink); padding-top: 26px; }
      .stumps-day .numbers b { display: block; font: 700 104px/.8 var(--title); padding-top: 14px; }
      .stumps-day .numbers span { display: block; line-height: 1.3; }
      .stumps-day .out { margin: 0; padding-left: 16px; border-left: 6px solid var(--ball); font-size: 22px; font-weight: 600; }
      .stumps-day .buttons { display: flex; flex-wrap: wrap; align-items: center; gap: 22px; }
      .stumps-day .buttons .btn:not(.red) { min-height: 58px; padding: 10px 28px; }

      @media (max-height: 760px) {
        .stumps-day .left { padding-top: 20px; padding-bottom: 20px; }
        .stumps-day h1 { font-size: 80px; }
        .stumps-day .score { font-size: 64px; }
        .stumps-day .ground > div { width: min(100%, 580px, 100vh - 220px); }
        .stumps-day .right { gap: 26px; padding-top: 20px; padding-bottom: 20px; }
        .stumps-day h2 { font-size: 52px; }
        .stumps-day .numbers { padding-top: 18px; }
        .stumps-day .numbers b { font-size: 84px; }
      }
    </style>
    <section class="left grass">
      <div class="top">
        <div><h1>Stumps!</h1><p>${art.esc(book.title)}, day ${days || 1}.${day.lastPage ? ` You stopped at page ${day.lastPage}.` : ""}</p></div>
        <span class="score">${inn.runs}*</span>
      </div>
      <div class="ground"><div>${art.wheel(rules.wheel(inn))}</div></div>
      <p>Every line is a page you read. Today: ${some(day.runs, "run")} from ${some(day.pages, "page")}.</p>
    </section>
    <section class="right">
      <div><h2 data-show></h2><p data-en></p></div>
      <div class="numbers">
        ${number(day.pages, "pages read today")}
        ${number(day.runs, day.runs === 1 ? "run today" : "runs today")}
        ${number(day.saved, day.saved === 1 ? "wicket ball survived today" : "wicket balls survived today")}
      </div>
      ${day.out ? `<p class="out">Out today, back tomorrow. Your page is safe.</p>` : ""}
      <div class="buttons"><button type="button" class="btn red" data-home>Good night</button><button type="button" class="btn" data-more>Bat on</button></div>
    </section>
  </div>`;

  const $ = s => el.querySelector(s);
  const put = l => { $("[data-show]").textContent = l.show; $("[data-en]").textContent = l.en; $("[data-en]").hidden = !l.en; };   // runs again if the line arrives in another language
  put(line);
  $("[data-home]").onclick = () => game.go("home");
  $("[data-more]").onclick = () => game.go("crease");
  game.sound.play("bell"); game.say(line, put);
}
