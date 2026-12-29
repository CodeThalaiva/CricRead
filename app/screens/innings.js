/* MY INNINGS: the ticket wall. One ticket for every finished innings, the newest first, and what was counted in all of them. OWNER: person 3.
   It only reads game.state, so it is the same for a guest and for an account. Runs are the only points: no badges, no streaks. */
import { resolve, year } from "../core/resolve.js";
const started = inn => inn.shots.length > 0;
const wicketBall = s => s.page % 10 === 0;

/* open: innings still being played, the last one read first. done: finished books, the newest first. total: counted in every innings, also one given up as the wrong book */
export function history(state) {
  const last = inn => inn.shots.at(-1).day || "", newest = (a, b) => last(b).localeCompare(last(a)) || (b.at || 0) - (a.at || 0);
  const ended = Object.values(state.finished).filter(started), done = ended.filter(f => f.done).sort(newest);
  const open = Object.entries(state.innings).filter(([, inn]) => started(inn) && !inn.done && !inn.closed).map(([book, inn]) => ({ ...inn, book, title: state.cards[book]?.title }))
    .sort((a, b) => (b.book === state.current) - (a.book === state.current) || newest(a, b));
  const all = [...ended, ...open], shots = all.flatMap(i => i.shots), count = f => shots.filter(f).length;
  return { open, done, total: { runs: all.reduce((n, i) => n + i.runs, 0), best: Math.max(0, ...all.map(i => i.runs)), pages: shots.length * 2,
    fours: count(s => s.runs === 4), sixes: count(s => s.runs === 6), saved: count(s => wicketBall(s) && !s.out && !s.void) } };
}

export default function innings(el, game) {
  const { state, art } = game, { open, done, total } = history(state), now = open[0]; let here = true;
  const count = n => ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"][n] || n;
  const date = day => (day === game.today() ? "today" : day ? new Date(`${day}T12:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(day.slice(0, 4) === game.today().slice(0, 4) ? {} : { year: "numeric" }) }) : "");
  const best = done.findLast(f => f.runs === total.best && f.runs > 0);      // the first time they got there

  /* the bottom of a ticket: the runs from every page, or only the number of pages for a book of more than three overs */
  const strip = f => (f.shots.length > 15 ? `<div class="run">${f.shots.length * 2} pages</div>` : `<div class="run" role="img" aria-label="Runs from each page: ${f.shots.map(s => (wicketBall(s) ? "wicket ball" : s.runs)).join(", ")}">${f.shots.map(s => (wicketBall(s) ? `<i class="w">W</i>` : `<i>${s.runs}</i>`)).join("")}</div>`);
  const ticket = f => `<li class="tk"><div><b>${art.esc(f.title || "A book")}</b><span>${f.shots.at(-1).day ? `Finished ${date(f.shots.at(-1).day)}` : "Finished"}</span></div><div class="t${f === best ? " best" : ""}">${f.runs}</div>${strip(f)}</li>`;
  const stat = (n, words) => `<div><b>${n}</b><span>${words}</span></div>`;

  el.innerHTML = `<div class="innings"><style>
    .innings { --head: 72px; --pad: min(36px, 3.6vh); --gap: min(20px, 2vh); display: flex; flex-direction: column; } .innings p { margin: 0; } .innings .soft { color: var(--ink-soft); }
    .innings header { flex: none; display: flex; align-items: center; justify-content: space-between; height: var(--head); padding: 0 var(--side); border-bottom: 1px solid var(--quiet); } .innings header .link { font-size: 16px; }
    .innings main { flex: 1; display: flex; align-items: stretch; }
    /* the words and the numbers stay while the wall scrolls */
    .innings .side { flex: 0 0 40%; min-width: 0; align-self: flex-start; position: sticky; top: 0; min-height: calc(100dvh - var(--head)); display: flex; flex-direction: column; justify-content: center; gap: min(26px, 2.8vh); padding: 24px 48px 24px var(--side); }
    .innings .side > p { font-size: 21px; }
    .innings .stats { display: grid; grid-template-columns: repeat(3, auto); justify-content: start; gap: 20px 34px; } .innings .stats div { display: grid; gap: 4px; align-content: start; }
    .innings .stats b { font: 500 52px/1 var(--title); letter-spacing: -.03em; font-variant-numeric: tabular-nums; } .innings .stats span { font-size: 16px; color: var(--ink-soft); }
    .innings .go { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 22px; } .innings .go .btn { flex: none; white-space: nowrap; } .innings .go span { min-width: 0; overflow-wrap: anywhere; }
    .innings .wrong { color: var(--ball); font-weight: 600; } .innings .wrong:empty { display: none; }
    .innings .past { flex: 1; min-width: 0; display: flex; flex-direction: column; } .innings h2 { margin: 0; padding: 14px 0 0 6px; font: 600 26px/1.2 var(--title); }
    .innings .wall { flex: 1 0 auto; min-width: 0; margin: 0; list-style: none; background: var(--ball); padding: var(--pad) var(--side) var(--pad) 36px; display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); align-content: start; gap: var(--gap) 20px;
      grid-auto-rows: max(160px, calc((100dvh - var(--head) - 2 * var(--pad) - 2 * var(--gap)) / 3)); }
    /* a ticket, with the bites out of its four corners */
    .innings .tk { --n: 10px; --bite: #0000 var(--n), var(--face) calc(var(--n) + .6px); --half: calc(50% + 1px) calc(50% + 1px) no-repeat; min-width: 0; display: flex; flex-direction: column; justify-content: space-between; padding: min(20px, 2vh) 20px;
      background: radial-gradient(circle at 0 0, var(--bite)) 0 0/var(--half), radial-gradient(circle at 100% 0, var(--bite)) 100% 0/var(--half), radial-gradient(circle at 0 100%, var(--bite)) 0 100%/var(--half), radial-gradient(circle at 100% 100%, var(--bite)) 100% 100%/var(--half); }
    .innings .tk b { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; font-size: 18px; line-height: 1.3; overflow-wrap: anywhere; } .innings .tk span { font-size: 15px; color: var(--ink-soft); }
    .innings .t { font: 500 min(72px, 8.4vh)/1 var(--title); letter-spacing: -.03em; font-variant-numeric: tabular-nums; } .innings .t.best { color: var(--ball); }
    .innings .run { display: flex; border-top: 2.5px dotted var(--ink); padding-top: 9px; font: 600 15px/1.2 var(--ui); white-space: nowrap; } .innings .run i { flex: 0 1 1.02em; min-width: 0; font-style: normal; } .innings .run .w { flex-basis: 1.4em; }
    .innings .place { border: 2px dashed rgba(255, 255, 255, .38); border-radius: 4px; }
    @media (max-width: 1180px) { .innings .place { display: none; } .innings .side { padding-right: 28px; } .innings .stats { grid-template-columns: auto auto; } .innings .stats b { font-size: 44px; } }
    @media (max-height: 760px) and (min-width: 761px) { .innings { --head: 52px; } .innings .big { font-size: 72px; } .innings .side { gap: 16px; } .innings .stats b { font-size: 38px; } .innings .stats span { font-size: 15px; } .innings .tk { padding: 10px 16px; } .innings .tk b { font-size: 16px; } .innings .tk span { font-size: 13.5px; } .innings .t { font-size: 44px; } .innings .run { font-size: 13px; padding-top: 5px; } }
    @media (max-width: 760px) { .innings { --head: 60px; } .innings main { flex-direction: column; } .innings .side { flex: none; align-self: stretch; position: static; min-height: 0; padding: 22px 20px 26px; gap: 20px; } .innings .side > p { font-size: 18px; } .innings .stats { grid-template-columns: repeat(3, 1fr); gap: 16px 12px; } .innings .stats b { font-size: 40px; } .innings .stats span { font-size: 14.5px; }
      .innings .past { flex: none; } .innings h2 { padding: 4px 20px 10px; font-size: 24px; } .innings .wall { grid-template-columns: 1fr 1fr; grid-auto-rows: 190px; gap: 14px; padding: 20px 20px 92px; } .innings:not(:has(.tk)) { padding-bottom: 80px; } .innings .wall:not(:has(.tk)) { display: none; } .innings .tk { padding: 16px 14px; } .innings .t { font-size: 52px; } .innings .run { font-size: 11.5px; } .innings .go .btn.red { flex: 1 1 100%; } }
  </style><header></header>
    <main><section class="side"><h1 class="big">${count(done.length)} ticket${done.length === 1 ? "" : "s"}${done.length ? "" : " yet"}.</h1>
      ${done.length ? "" : `<p class="soft">Finish a book, and its ticket goes on this wall.</p>`}
      ${total.pages ? `<div class="stats">${stat(total.runs, "runs")}${stat(total.best, "highest score")}${stat(total.pages, "pages read")}${stat(total.fours, total.fours === 1 ? "four" : "fours")}${stat(total.sixes, total.sixes === 1 ? "six" : "sixes")}${stat(total.saved, total.saved === 1 ? "wicket ball survived" : "wicket balls survived")}</div>` : ""}
      <p class="wrong" role="alert"></p>
      <div class="go">${now ? `<button type="button" class="btn red" data-resume>Resume innings</button><span class="soft">${art.esc(now.title || "Your book")}, page ${now.shots.at(-1).page + 2}</span>` : `<button type="button" class="btn red" data-home>${done.length ? "Pick the next book" : "Pick a book"}</button>`}</div>
      <div class="vow"><b>My ${year()} resolution: one over a day.</b><span>Five minutes. Your own calendar reminds you.</span><button type="button" class="btn" data-resolve>Set the time</button></div></section>
    <section class="past">${done.length ? `<h2>Past books</h2>` : ""}<ol class="wall" aria-label="Books you finished, the newest first">${done.map(ticket).join("")}${`<li class="place" aria-hidden="true"></li>`.repeat(Math.max(0, 9 - done.length))}</ol></section></main></div>`;

  el.onclick = async e => {
    const b = e.target.closest("button"); if (!b || b.disabled) return;
    if ("home" in b.dataset) game.go("home");
    if ("resolve" in b.dataset) resolve(game);
    if ("resume" in b.dataset) {
      b.disabled = true;
      try { await game.open(now.book); if (here) game.go("crease"); } catch (err) { if (here) { b.disabled = false; el.querySelector(".wrong").textContent = err.message; } }
    }
  };
  return () => { here = false; el.onclick = null; };
}
