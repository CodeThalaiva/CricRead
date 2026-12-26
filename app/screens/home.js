/* THE HOME PAGE: the pavilion. OWNER: person 4. Picture: docs/screens/01-home.png. Tasks: docs/6-HOME.md
   WORKS NOW: every button and choice works, in a plain layout.
   TO BUILD:  make it look like the picture. All the data you need is already in this file.
   Keep every data-... name: the code at the bottom and the automatic test use them. */
export default function home(el, game) {
  const { state, rules, art, api } = game;

  /* ---------- how it looks: this part is yours ---------- */
  el.innerHTML = `
  <div class="home">
    <style>
      .home { display: flex; flex-direction: column; font-size: 17px; line-height: 1.5; }
      .home header { display: flex; align-items: center; justify-content: space-between; gap: 20px; height: 72px; padding: 0 var(--side); border-bottom: 1px solid var(--quiet); }
      .home main { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: min(32px, 3vh); padding: min(24px, 2.4vh) var(--side) 16px; }
      .home main > * { margin: 0; }

      /* the big words and the main button, with the overnight score on the right */
      .home .top { display: flex; flex-wrap: wrap; gap: 28px 64px; align-items: center; justify-content: space-between; }
      .home .invite { flex: 1 1 600px; min-width: 0; display: flex; flex-direction: column; gap: 20px; }
      .home h1 { margin: 0; font: 600 min(6.6vw, 11.5vh, 100px)/.93 var(--title); letter-spacing: -.06em; text-wrap: balance; }
      .home .invite p { margin: 0; font-size: 21px; color: var(--ink-soft); }
      .home .go { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 22px; } .home .go span { color: var(--ink-soft); }
      .home [data-overnight] { flex: 0 1 430px; min-width: 0; background: var(--face); border: var(--pen); border-radius: 18px; padding: 24px 28px; display: flex; align-items: center; gap: 24px; }
      .home [data-overnight]:empty { display: none; }
      .home .score { color: var(--ball); font: 600 76px/1 var(--title); letter-spacing: -.06em; }
      .home .night { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 12px; }
      .home .night b { display: block; font-size: 19px; line-height: 1.25; overflow-wrap: anywhere; } .home .night span { color: var(--ink-soft); }

      /* the shelf: the books stand on one drawn line */
      .home .shelf h2 { margin: 0 0 18px; font: 600 30px/1 var(--title); letter-spacing: -.04em; }
      .home .shelf { position: relative; } .home .bring { position: absolute; right: 0; top: -10px; color: var(--green); }
      .home .row { overflow: hidden; margin: 0 -10px; padding: 12px 10px 0; }
      .home [data-shelf] { display: grid; grid-template-columns: repeat(auto-fit, minmax(118px, 1fr)); gap: 30px 32px; align-items: end; min-height: min(200px, 22vh); }
      .home [data-shelf] button { position: relative; min-width: 0; width: 100%; max-width: 160px; border: 0; padding: 0 0 12px; background: none; color: inherit; text-align: left; }
      .home [data-shelf] button::after { content: ""; position: absolute; bottom: 0; left: -100vw; width: 300vw; height: 12px; background: var(--face); border: solid var(--ink); border-width: 2px 0; pointer-events: none; }
      .home [data-shelf] button:focus-visible { outline: none; } .home [data-shelf] button:focus-visible .lift { outline: 3px solid var(--ink); outline-offset: 4px; }
      .home .lift { display: block; position: relative; transition: transform .16s; }
      .home .long { display: block; margin-bottom: 8px; font-size: 15px; line-height: 1.3; color: var(--ink-soft); }
      .home .about { position: absolute; left: 5px; right: 5px; bottom: 6px; padding: 8px; border-radius: 8px; background: var(--ink); color: #fff; font-size: 13.5px; line-height: 1.3; opacity: 0; transition: opacity .16s; }
      .home [data-shelf] button:is(:hover, :focus-visible) .lift { transform: translateY(-7px); }
      .home [data-shelf] button:is(:hover, :focus-visible) .about { opacity: 1; }

      /* the row at the bottom. The chosen commentator is the dark one */
      .home .choices { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 30px; padding-top: 18px; border-top: 1px solid var(--quiet); }
      .home .pick { display: flex; align-items: center; gap: 12px; } .home .two { display: flex; gap: 6px; }
      .home .choices .btn, .home select { min-height: 44px; padding: 0 18px; font-size: 16px; }
      .home select { border: 0; border-radius: 99px; background: var(--face); box-shadow: inset 0 0 0 2px var(--ink); color: var(--ink); font-weight: 600; cursor: pointer; }
      .home .hush { margin-left: auto; color: var(--ink-soft); }
      .home .credit { color: var(--ink-soft); font-size: 15px; }
      .home [data-note] { padding: 14px 20px; border-radius: 14px; background: var(--face); border: var(--pen); font-weight: 600; } .home [data-note]:empty { display: none; }
      @media (max-height: 760px) and (min-width: 761px) { .home header { height: 52px; } .home h1 { font-size: 10vh; } .home .invite p { display: none; } .home .long { font-size: 13px; margin-bottom: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .home .invite { gap: 12px; } .home .invite p { font-size: 18px; } .home main { gap: 12px; padding-top: 12px; padding-bottom: 8px; } .home .choices { padding-top: 12px; } .home .shelf h2 { margin-bottom: 8px; } .home [data-shelf] { grid-template-columns: repeat(auto-fit, minmax(100px, 1fr)); } .home [data-shelf] button { max-width: 104px; } .home .credit { display: none; } }
      @media (max-width: 760px) { .home h1 { font-size: 13vw; } .home main { justify-content: flex-start; padding-top: 24px; } .home .invite { flex-basis: 100%; } .home [data-shelf] { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px 14px; } .home .hush { margin-left: 0; } .home .shelf h2 { margin-bottom: 54px; } .home .bring { left: 0; right: auto; top: 36px; } }
      @media (prefers-reduced-motion: reduce) { .home .lift, .home .about { transition: none; } }
    </style>
    <header><a class="brand" href="/welcome/">${art.brand}</a><nav style="display:flex;gap:min(26px,4vw);white-space:nowrap"><a class="link" href="/welcome/" style="display:inline-flex;align-items:center">How it works</a><a class="link" href="/results/" style="display:inline-flex;align-items:center">Results</a></nav></header>
    <main>
    <div class="top">
      <section class="invite">
        <h1>Book cricket, but you have to read</h1>
        <p>Every page you read scores runs. Try to quit, and you answer to the third umpire.</p>
        <div class="go"><button type="button" class="btn red" data-book="super-over" data-title="2:17">Play a Super Over</button> <span>Three minutes. One short mystery. No sign-up.</span></div>
      </section>
      <section data-overnight aria-label="Your overnight score"></section>
    </div>
    <p data-note aria-live="polite"></p>
    <section class="shelf">
      <h2>The shelf</h2><button type="button" class="link bring" data-bring>Add your own book</button>
      <div class="row">
        <div data-shelf></div>
      </div>
    </section>
    <div class="choices">
      <div class="pick"><span id="box-label">Commentary</span>
        <div class="two" role="group" aria-labelledby="box-label"><button type="button" class="btn" data-box="sports">Sports</button><button type="button" class="btn" data-box="shayari">Shayari</button></div></div>
      <label class="pick">Language <select data-lang>${Object.entries(api.speaks).map(([code, name]) => `<option value="${code}"${code === state.lang ? " selected" : ""}>${name}</option>`).join("")}</select></label>
      <button type="button" class="btn" data-mute></button>
      <span class="hush">Reading is silent. The crowd speaks only between pages.</span>
    </div>
    <p class="credit">Voices, ears and judgement by Sarvam.</p>
    </main>
  </div>`;

  /* one book on the shelf. b.title, b.author, b.about, b.lang ("hi-IN"), b.overs, b.minutes, and b.mine is true for the reader's own books. art.cover(b) draws its cover. */
  const some = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;
  const language = code => api.speaks[code] || new Intl.DisplayNames(["en"], { type: "language" }).of(code.slice(0, 2));
  const length = b => b.mine ? `Yours, ${some(b.overs, "over")}` : `${some(b.overs, "over")}, ${b.lang && b.lang !== "en-IN" ? `in ${language(b.lang)}` : some(b.minutes, "minute")}`;
  const TALL = [186, 194, 172, 186, 200, 178, 190];       // slightly different heights, like real books
  const book = (b, i) => `<button type="button" data-book="${art.esc(b.id)}" data-title="${art.esc(b.title)}"><span class="lift">
    <span class="long">${length(b)}</span>${art.cover(b, TALL[i % TALL.length])}${b.about ? `<span class="about">${art.esc(b.about)}</span>` : ""}</span></button>`;

  /* the overnight score, only for a reader who is in the middle of a book. o.title, o.runs, o.page, and o.mark is null or { mark: 50, turns: 3, left: 11 }. */
  const count = n => ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][n] || n;
  const overnight = o => `<div class="score">${o.runs}*</div>
    <div class="night">
      <div><b>Overnight: ${art.esc(o.title)}</b><span>Page ${o.page}${o.mark ? `, ${count(o.mark.turns)} ${o.mark.turns === 1 ? "turn" : "turns"} from ${{ 50: "fifty", 100: "a hundred" }[o.mark.mark] || o.mark.mark}` : ""}</span></div>
      <button type="button" class="btn" data-book="${o.id}">Resume innings</button>
    </div>`;

  /* ---------- how it works: no need to change anything below ---------- */
  const $ = s => el.querySelector(s); let gone = false;
  async function play(id, title) {                       // a new reader sees the toss first, where they write their name
    if (!state.name) return game.go("toss", { id, title });
    try { await game.open(id); game.go("crease"); } catch (e) { $("[data-note]").textContent = e.message; }
  }
  (async () => {
    const ours = await api.books().catch(() => []), mine = (await game.mybooks.all()).map(b => ({ ...b, mine: true, leaves: b.pages.length, overs: Math.ceil(b.pages.length / 5), minutes: b.pages.length }));
    if (!gone) $("[data-shelf]").innerHTML = [...ours, ...mine].map(book).join("");
    const inn = game.inn, open = inn && !inn.closed && !inn.done && inn.shots.length ? await api.book(state.current).catch(() => null) : null;
    if (!gone && open?.pages[inn.i]) $("[data-overnight]").innerHTML = overnight({ id: state.current, title: open.title, runs: inn.runs, page: open.pages[inn.i].page, mark: rules.toMark(inn, open) });
  })();
  el.onclick = e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.book) play(b.dataset.book, b.dataset.title);
    if ("bring" in b.dataset) game.go("pitch");
    if (b.dataset.box) { state.box = b.dataset.box; game.save(); show(); }
    if ("mute" in b.dataset) { state.mute = !state.mute; game.sound.mute(state.mute); game.save(); show(); }
  };
  $("[data-lang]").onchange = e => { state.lang = e.target.value; game.save(); };
  function show() {                                      // the chosen commentator has aria-pressed="true" and the class "white"
    el.querySelectorAll("[data-box]").forEach(b => { b.classList.toggle("white", b.dataset.box === state.box); b.setAttribute("aria-pressed", b.dataset.box === state.box); });
    $("[data-mute]").textContent = state.mute ? "Sound is off" : "Sound is on";
  }
  show();
  return () => { gone = true; el.onclick = null; };
}
