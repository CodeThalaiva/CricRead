/* THE CREASE: where people read. OWNER: person 3. Picture: docs/screens/03-crease.png. Tasks: docs/5-MATCH.md
   WORKS NOW: shows the real pages, always fitted to the window, turns with the arrow key or Space, scores, asks for the stumps on a page ending in 0.
   TO BUILD:  everything that makes it a pleasure to read. */
const PAPER = {
  day: { paper: "#FDFDFB", ink: "#1B211E", soft: "#5E6963", edge: "#DEE2DF", edge2: "#C2C9C5", fold: "rgba(20,30,25,.13)", pen: "#1F4FA8" },
  evening: { paper: "#F4E6C8", ink: "#33260F", soft: "#6E5B38", edge: "#DCC9A0", edge2: "#C4AF82", fold: "rgba(70,45,5,.18)", pen: "#1D4A86" },
  night: { paper: "#1E2421", ink: "#D8D9D2", soft: "#9DA8A1", edge: "#2B332F", edge2: "#38423D", fold: "rgba(0,0,0,.42)", pen: "#9CC0FF" },
};
export default function crease(el, game) {
  const { rules, art, state } = game, leaf = game.leaf;
  if (!leaf) { el.innerHTML = `<div style="background:var(--dim);display:grid;place-content:center;gap:20px;justify-items:center;text-align:center;padding:40px"><h1 style="margin:0;font:600 60px/1 var(--title)">The next over is still being prepared</h1><button type="button" class="btn">Back to the pavilion</button></div>`; el.querySelector("button").onclick = () => game.go("home"); return; }
  const page = leaf.page, mark = rules.toMark(game.inn, game.book), p = PAPER[state.paper], opened = Date.now();
  let warned = false;
  const paras = (list, first) => list.map((t, i) => `<p style="margin:0;text-indent:${i || !first ? "1.5em" : 0}">${art.esc(t)}</p>`).join("");
  const q = leaf.next?.ask ? leaf.next : null, to = page + 2;
  el.innerHTML = `
  <div style="display:flex;flex-direction:column;height:100vh;background:var(--dim);color:#C3D1C9;font-size:17px;line-height:1.4">
    <header style="display:flex;align-items:center;justify-content:space-between;gap:10px 32px;padding:20px 72px 14px">
      <h1 style="margin:0;font:600 30px/1 var(--title);color:#fff">${art.esc(state.name || "Batter")} ${game.inn.runs}*</h1>
      <div style="zoom:.86">${art.dots(game)}</div>
      <span>${mark ? `${mark.left} more for your ${mark.mark === 50 ? "fifty" : mark.mark}` : ""}</span>
    </header>
    <div style="flex:1;min-height:0;display:flex;justify-content:center;padding:0 56px">
      <article style="width:100%;max-width:1304px;display:flex;background:${p.paper};color:${p.ink};border-radius:5px;box-shadow:5px 5px 0 -1px ${p.edge},9px 9px 0 -2px ${p.edge2},-5px 5px 0 -1px ${p.edge},-9px 9px 0 -2px ${p.edge2},0 26px 60px rgba(0,0,0,.45)">
        ${["left", "right"].map(side => `<section style="flex:1 1 480px;min-width:0;display:flex;flex-direction:column;padding:34px ${side === "left" ? "60px 30px 72px" : "72px 30px 60px"};background:linear-gradient(${side === "left" ? 90 : 270}deg,rgba(0,0,0,0) 88%,${p.fold})">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:26px;font-family:var(--book);color:${p.soft}">
            ${side === "left" ? `<span style="position:relative;font-size:27px;color:${p.ink}">${String(page).slice(0, -1)}<span style="margin-left:7px;position:relative">${page % 10}<svg width="33" height="40" viewBox="0 0 38 42" preserveAspectRatio="none" aria-hidden="true" style="position:absolute;left:-9px;top:-3px"><path d="M25 4 C9 1 3 13 4 23 C5 36 16 40 25 36 C36 31 37 14 27 7 C22 3 15 4 11 8" fill="none" stroke="#D4213D" stroke-width="2.600" stroke-linecap="round"/></svg></span></span><span>${art.esc(game.book.title)}</span>` : `<span>${art.esc(game.book.author)}</span><span style="font-size:27px">${page + 1}</span>`}
          </div>
          <div data-text lang="${game.book.lang}" style="flex:1;min-height:0;overflow:auto;font-family:var(--book)">${paras(leaf[side], side === "left")}</div>
        </section>`).join("")}
      </article>
    </div>
    <footer style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 28px;padding:26px 72px 20px">
      <button type="button" data-leave style="border:0;background:none;color:#DDE7E1;display:flex;align-items:center;gap:10px;min-height:44px"><kbd>B</kbd> I want to stop</button>
      <span data-next>${rules.isWicketBall(page) ? "Wicket ball. The umpire will ask about three things." : leaf.next ? "Next ball: " + game.lines.balls[leaf.next.ball] : "Last ball of the innings."}</span>
      ${q ? `<span data-guess style="display:flex;align-items:center;gap:10px">${art.esc(q.ask)} ${q.options.map((o, k) => `<button type="button" class="btn" style="min-height:44px;font-size:16px" data-pick="${k}" aria-pressed="${game.inn.guess[to] === k}">${art.esc(o)}</button>`).join("")}</span>` : ""}
      <button type="button" data-turn style="border:0;background:none;color:#fff;font-weight:600;display:flex;align-items:center;gap:10px;min-height:44px">Turn the page <kbd>${art.arrow}</kbd></button>
    </footer>
  </div>`;

  /* The whole leaf always fits, so nobody scrolls. Start at the size they chose, and go down only if a side runs over. */
  const sides = [...el.querySelectorAll("[data-text]")];
  function fit() {
    const over = () => sides.some(s => s.scrollHeight > s.clientHeight + 1), set = (px, line) => { for (const s of sides) { s.style.fontSize = px + "px"; s.style.lineHeight = line; } };
    let size = state.size; for (set(size, 1.74); over() && size > 17;) set(--size, 1.74);
    for (const line of [1.6, 1.5, 1.42]) if (over()) set(size, line);
  }
  fit(); document.fonts.ready.then(fit); addEventListener("resize", fit);

  function turn() {
    const fast = rules.tooFast(leaf, Date.now() - opened);
    if (fast && !warned) { warned = true; el.querySelector("[data-next]").textContent = "That was quick. Read it, or turn again for no run."; return; }
    game.api.log("page", page); if (game.quiet) { game.play(rules.isWicketBall(page) ? "badLight" : "turn"); return game.go(game.inn.done ? "finish" : "crease"); }
    const what = game.play("turn", { fast });
    if (what.kind === "wicket_ball") return game.go("wicket", { page });
    game.go("cheer", { ...what, text: rules.textOf(leaf), line: leaf.line });
  }
  const leave = () => (rules.dayDone(game.inn) ? game.go("stumps") : game.go("umpire"));
  el.querySelector("[data-turn]").onclick = turn; el.querySelector("[data-leave]").onclick = leave;
  el.querySelectorAll("[data-pick]").forEach(b => { b.onclick = () => { game.play("guess", to, +b.dataset.pick); el.querySelectorAll("[data-pick]").forEach(x => x.setAttribute("aria-pressed", x === b)); }; });
  const keys = e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === "ArrowRight" || (e.key === " " && e.target.tagName !== "BUTTON")) { e.preventDefault(); turn(); } if (e.key.toLowerCase() === "b") leave(); };
  addEventListener("keydown", keys);
  return () => { removeEventListener("keydown", keys); removeEventListener("resize", fit); };
}
