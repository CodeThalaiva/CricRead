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
      .home { display: flex; flex-direction: column; background: var(--grass); font-size: 17px; line-height: 1.5; }
      .home .stand { background: linear-gradient(#481728, var(--stand)); overflow: hidden; }
      .home .stand svg { display: block; width: 100%; height: 138px; }
      .home header { position: relative; background: #fff; color: var(--stand); text-align: center; padding: 14px 24px 4px; }
      .home h1 { margin: 0; font: 600 60px/1.1 var(--title); }
      .home main { flex: 1; background: repeating-linear-gradient(90deg, var(--grass) 0 90px, var(--grass-2) 90px 180px); padding: 30px 40px 26px; }
      .home main > * { max-width: 1240px; margin-left: auto; margin-right: auto; }

      /* the sentence and the red button, with the overnight box on the right */
      .home .top { display: flex; flex-wrap: wrap; gap: 28px; align-items: stretch; margin-bottom: 26px; }
      .home .invite { flex: 999 1 560px; min-width: 0; display: flex; flex-direction: column; justify-content: center; gap: 16px; }
      .home .invite p { margin: 0; max-width: 640px; font: 500 34px/1.15 var(--title); }
      .home .go { display: flex; flex-wrap: wrap; align-items: center; gap: 20px; }
      .home .go .btn { padding: 19px 30px 13px; }
      .home [data-overnight] { flex: 1 1 468px; min-width: 0; background: var(--board); border-radius: 12px; padding: 20px 24px; display: flex; align-items: center; gap: 22px; }
      .home .score { background: var(--board-2); border-radius: 8px; font: 700 84px/.8 var(--title); padding: 20px 18px 6px; }
      .home .night { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 10px; }
      .home .night b { display: block; font: 600 28px/1.1 var(--title); overflow-wrap: anywhere; }
      .home .night span { color: var(--board-soft); }
      .home .night .btn { font-size: 17px; line-height: 1.5; padding: 9px 18px; }

      /* a new visitor has no overnight box, so the invitation takes the whole width */
      .home [data-overnight]:empty { display: none; }
      .home .top:has([data-overnight]:empty) .invite { align-items: center; text-align: center; gap: 20px; }
      .home .top:has([data-overnight]:empty) .invite p { max-width: none; font-size: 42px; }
      .home .top:has([data-overnight]:empty) .go { justify-content: center; }
      .home .top:has([data-overnight]:empty) .go .btn { font-size: 38px; padding: 21px 40px 14px; }

      /* the shelf. Every book draws its own piece of the brown plank, as wide as the shelf, so each row stands on one */
      .home .shelf { background: var(--board); border-radius: 14px; padding: 20px 28px 14px; overflow: hidden; margin-bottom: 26px; }
      .home .shelf h2 { margin: 0 0 14px; font: 600 36px/1 var(--title); }
      .home .row { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 32px 24px; align-items: end; min-height: 212px; }
      .home .row:has([data-shelf] > :nth-child(6)) { grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); }   /* six books or more: smaller covers */
      .home [data-shelf] { display: contents; }
      .home .row button { position: relative; min-width: 0; width: 100%; border: 0; padding: 0; background: none; color: #fff; text-align: left; }
      .home .row button::after { content: ""; position: absolute; top: 100%; left: -100vw; width: 300vw; height: 14px; background: #8A5A2B; pointer-events: none; }
      .home .row button:focus-visible { outline: none; }
      .home .row button:focus-visible .lift { outline: 4px solid var(--sun); outline-offset: 3px; border-radius: 4px; }
      .home .lift { display: block; position: relative; transition: transform .15s; }
      .home .long { display: block; margin-bottom: 6px; font-size: 15px; line-height: 1.3; color: var(--board-soft); }
      .home .lift > svg > text { font-size: 23px; }          /* the title on a cover: long ones must not touch the edge */
      .home .about { position: absolute; left: 4px; right: 4px; bottom: 4px; padding: 5px 7px; border-radius: 6px; background: var(--page); color: var(--ink); font-size: 13.5px; line-height: 1.25; opacity: 0; transition: opacity .15s; }
      .home .row button:is(:hover, :focus-visible) .lift { transform: translateY(-7px); }
      .home .row button:is(:hover, :focus-visible) .about { opacity: 1; }
      .home [data-bring] .lift { min-height: 160px; display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 6px; padding: 12px 8px; border: 3px dashed var(--sun); border-bottom: 0; border-radius: 10px 10px 0 0; text-align: center; }
      .home [data-bring] b { font: 600 25px/1.05 var(--title); }
      .home [data-bring] small { font-size: 14px; line-height: 1.3; color: var(--board-soft); }
      @media (prefers-reduced-motion: reduce) { .home .lift, .home .about { transition: none; } }

      /* the row at the bottom. The chosen commentator is the white one */
      .home .choices { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 34px; }
      .home .pick { display: flex; align-items: center; gap: 12px; }
      .home .two { display: flex; background: var(--board); border-radius: 10px; padding: 4px; }
      .home .two .btn { min-height: 44px; border: 0; border-radius: 8px; padding: 0 18px; font-size: 16px; line-height: 1; }
      .home .two .btn.white { color: var(--board); }
      .home select { min-height: 48px; border: 0; border-radius: 10px; padding: 0 14px; background: #fff; color: var(--board); font: 600 16px/1.2 var(--ui); cursor: pointer; }
      .home [data-mute] { font-size: 16px; padding: 8px 18px; }
      .home .hush { margin-left: auto; }
      .home .credit { margin-top: 14px; margin-bottom: 0; font-size: 15px; }
      .home [data-note] { margin-top: 0; margin-bottom: 20px; padding: 12px 18px; border-radius: 10px; background: var(--page); color: var(--ink); font-weight: 600; }
      .home [data-note]:empty { display: none; }

      /* small laptops */
      @media (max-height: 760px) {
        .home .stand svg { height: 92px; }
        .home header { padding-top: 10px; }
        .home h1 { font-size: 52px; }
        .home main { padding-top: 22px; }
        .home .top { margin-bottom: 20px; }
      }
    </style>
    <div class="stand"><svg viewBox="0 0 1500 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${art.crowd({ rows: 3, cols: 42, dx: 36.5, dy: 40, top: 18, size: 1, wild: 0, seed: 11 })}</svg></div>
    <header><h1>Book cricket, but you have to read</h1></header>
    <main>
    <div class="top">
      <section class="invite">
        <p>Every page you read scores runs. Try to quit, and you answer to the third umpire.</p>
        <div class="go"><button type="button" class="btn red" data-book="super-over" data-title="2:17">Play a Super Over</button> <span>Three minutes. One short mystery. No sign-up.</span></div>
      </section>
      <section data-overnight aria-label="Your overnight score"></section>
    </div>
    <p data-note aria-live="polite"></p>
    <section class="shelf">
      <h2>The shelf</h2>
      <div class="row">
        <div data-shelf></div>
        <button type="button" data-bring><span class="lift">
          <svg width="34" height="34" viewBox="0 0 42 42" aria-hidden="true"><path d="M21 6 V36 M6 21 H36" stroke="#FFD23F" stroke-width="6" stroke-linecap="round"/></svg>
          <b>Bring your own book</b><small>PDF, EPUB, text file or photos</small></span></button>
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
