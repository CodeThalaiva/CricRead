/* THE LAST PAGE: a finished book. ROUND 2, no owner yet. Picture: docs/screens/11-finish.png
   WORKS NOW: the final score, the whole wagon wheel and the way home.
   TO BUILD:  the card to share, the innings on radio, the Chief Selector's next book. */
export default function finish(el, game) {
  const { rules, art, inn, book } = game, days = new Set(inn.shots.map(s => s.day)).size;
  el.innerHTML = `<style>
    .finish { display: flex; flex-direction: column; } .finish main { flex: 1; display: flex; flex-wrap: wrap; align-items: center; gap: 36px 72px; padding: 34px var(--side); }
    .finish .said-it { flex: 1 1 520px; min-width: 0; } .finish .said-it p { margin: 22px 0 28px; font-size: 21px; color: var(--ink-soft); } .finish .go { display: flex; }
    .finish .card { position: relative; flex: 0 1 clamp(300px, 54vh, 430px); min-width: 0; background: var(--face); border: var(--pen); border-radius: 4px 14px 14px 4px; padding: 26px 30px 26px 40px; }      /* the card is a book: the same pen frame as on every cover */
    .finish .card::before { content: ""; position: absolute; inset: 11px 11px 11px 24px; border: 1.2px solid var(--quiet); border-radius: 3px 8px 8px 3px; pointer-events: none; } .finish .card::after { content: ""; position: absolute; left: 12px; top: 0; bottom: 0; border-left: 1.2px solid var(--quiet); }
    .finish .name { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; font: 600 24px/1.2 var(--title); letter-spacing: -.02em; overflow-wrap: anywhere; } .finish .name b { font-size: 68px; line-height: 1; font-weight: 600; letter-spacing: -.06em; color: var(--ball); }
    @media (max-width: 760px) { .finish main { gap: 26px; padding: 30px 20px; } .finish .said-it { flex-basis: 100%; } .finish .said-it p { margin: 14px 0 20px; font-size: 18px; } .finish .card { flex-basis: 100%; } }
  </style><div class="finish"><main>
    <div class="said-it"><h1 class="big">You finished the book.</h1>
      <p>${inn.shots.length * 2} pages, ${days === 1 ? "in one day" : `over ${days} days`}. Your page numbers did the scoring.</p><div class="go"><button type="button" class="btn red" data-home>Pick the next book</button></div></div>
    <div class="card"><div class="name"><span>${art.esc(game.state.name || "Batter")}</span><b>${inn.runs}*</b></div>
      <div style="margin:14px 0">${art.wheel(rules.wheel(inn), { bright: true })}</div><p style="margin:0;font-weight:600">${art.esc(book.title)}, every page read</p></div>
  </main><div class="horizon">${art.horizon()}</div></div>`;
  el.querySelector("[data-home]").onclick = () => game.go("home");
  game.sound.play("roar"); game.sound.play("dhol", .6);
}
