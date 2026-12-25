/* THE HOME PAGE: the pavilion. OWNER: person 4. Picture: docs/screens/01-home.png. Tasks: docs/6-HOME.md
   WORKS NOW: every button and choice works, in a plain layout.
   TO BUILD:  make it look like the picture. All the data you need is already in this file.
   Keep every data-... name: the code at the bottom and the automatic test use them. */
export default function home(el, game) {
  const { state, rules, art, api } = game;

  /* ---------- how it looks: this part is yours ---------- */
  el.innerHTML = `
  <div style="background:var(--grass);padding:40px">
    <h1 style="margin:0;font:600 60px/1.1 var(--title)">Book cricket, but you have to read</h1>
    <p>Every page you read scores runs. Try to quit, and you answer to the third umpire.</p>
    <p><button type="button" class="btn red" data-book="super-over" data-title="2:17">Play a Super Over</button> Three minutes. One short mystery. No sign-up.</p>
    <div data-overnight></div>
    <h2 style="font:600 36px/1 var(--title)">The shelf</h2>
    <div data-shelf style="display:flex;flex-wrap:wrap;gap:12px"></div>
    <p><button type="button" class="btn" data-bring>Bring your own book</button></p>
    <p>Commentary <button type="button" class="btn" data-box="sports">Sports</button> <button type="button" class="btn" data-box="shayari">Shayari</button>
      <label>Language <select data-lang>${Object.entries(api.speaks).map(([code, name]) => `<option value="${code}"${code === state.lang ? " selected" : ""}>${name}</option>`).join("")}</select></label>
      <button type="button" class="btn" data-mute></button></p>
    <p data-note aria-live="polite"></p>
  </div>`;

  /* one book on the shelf. b.title, b.author, b.about, b.lang ("hi-IN"), b.overs, b.minutes, and b.mine is true for the reader's own books. art.cover(b) draws its cover. */
  const book = b => `<button type="button" class="btn" data-book="${b.id}" data-title="${art.esc(b.title)}">${art.esc(b.title)}, ${b.overs} ${b.overs === 1 ? "over" : "overs"}, ${b.minutes} minutes</button>`;

  /* the overnight score, only for a reader who is in the middle of a book. o.title, o.runs, o.page, and o.mark is null or { mark: 50, turns: 3, left: 11 }. */
  const overnight = o => `<p>Overnight: ${art.esc(o.title)}, ${o.runs}*, page ${o.page}${o.mark ? `, ${o.mark.turns} turns from ${o.mark.mark}` : ""} <button type="button" class="btn" data-book="${o.id}">Resume innings</button></p>`;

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
