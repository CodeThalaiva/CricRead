/* BRING YOUR OWN BOOK: rolling the pitch. OWNER: person 2. Picture: docs/screens/09-pitch.png. Tasks: docs/4-BOOKS.md
   Before: a place to drop files. While it's prepared: a roller on the pitch, the first over card by card, and Start batting as soon as five leaves are ready. */
const KINDS = ".pdf,.epub,.txt,.md,.png,.jpg,.jpeg,.webp", MOST = 25e6;
const BALL = { length: "Good length", full_toss: "Full toss", yorker: "Yorker", bouncer: "Bouncer", slower: "Slower one", googly: "Googly" }, RUNS = { 2: 2, 4: 4, 6: 6, 8: 1, 0: "W" };
const NUMBER = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"], some = (n, what) => `${NUMBER[n] || n} ${what}${n === 1 ? "" : "s"}`;
const TICK = '<svg width="24" height="26" viewBox="0 0 24 26" aria-hidden="true" style="flex:none"><path d="M3 14 L10 21 L21 7" fill="none" stroke="#0B4A30" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const WAIT = '<svg width="24" height="26" viewBox="0 0 24 26" aria-hidden="true" style="flex:none"><circle cx="12" cy="14" r="5" fill="none" stroke="#6FA88C" stroke-width="3"/></svg>';

export default function pitch(el, game) {
  const { art, state, api } = game, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let gone = false, u = null, photos = false, began = 0, cards = 0, dealing = 0, at = 0, drawn = -1, frame = 0, myTitle = false;
  el.innerHTML = `
  <style>
    .pitch { display: flex; flex-direction: column; }
    .pitch header { display: flex; align-items: center; justify-content: space-between; gap: 8px 32px; height: 72px; padding: 0 var(--side); border-bottom: 1px solid var(--quiet); }
    .pitch .soft { color: var(--ink-soft); margin: 0; }
    .pitch main { flex: 1; align-content: center; padding: 26px var(--side); display: flex; flex-wrap: wrap; gap: 30px 72px; }
    .pitch h1 { flex: 1 1 100%; margin: 0; font: 450 min(7.4vw, 13vh, 108px)/.95 var(--title); letter-spacing: -.03em; }
    .pitch h2 { margin: 0; font: 450 24px/1.2 var(--title); letter-spacing: -.03em; }
    .pitch .ground { position: relative; height: clamp(190px, 34vh, 310px); background: linear-gradient(transparent 87%, var(--field) 0); }
    .pitch .left { position: absolute; left: var(--side); top: 12%; font-weight: 600; }
    .pitch ol { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; }
    .pitch ol li { border: 2px dashed var(--quiet); border-radius: 12px; padding: 12px 14px; min-height: 106px; font-weight: 600; font-size: 16px; }
    .pitch ol b { display: block; font: 450 48px/1.05 var(--title); letter-spacing: -.03em; }
    .pitch ol .in { border: var(--pen); background: var(--face); animation: deal .35s ease-out; } .pitch ol .in b { color: var(--green); }
    .pitch ol .w { background: var(--ball); color: #fff; } .pitch ol .w b { color: #fff; }
    .pitch ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; } .pitch ul li { display: flex; gap: 12px; }
    .pitch .drop { position: relative; display: grid; place-content: center; justify-items: center; text-align: center; gap: 6px; min-height: clamp(130px, 25vh, 240px); padding: 20px; border: 2px dashed var(--ink); border-radius: 18px; background: var(--field); cursor: pointer; }
    .pitch .drop:hover, .pitch .drop.over, .pitch .drop:focus-within { background: var(--face); border-style: solid; }
    .pitch .drop input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
    .pitch .drop b { font: 450 26px/1.2 var(--title); letter-spacing: -.03em; overflow-wrap: anywhere; }
    .pitch .box { margin-top: 6px; }
    .pitch .fields { display: grid; grid-template-columns: 2fr 1fr; gap: 18px; } .pitch form > .btn { justify-self: start; min-width: 190px; } .pitch:has([data-form-page][hidden]) .horizon { display: none; }
    .pitch .oops { margin: 0; padding: 14px 20px; border-radius: 14px; background: var(--face); border: var(--pen); font-weight: 600; }
    @keyframes deal { from { transform: translateY(-18px); opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .pitch ol .in { animation: none; } }
    @media (max-height:760px) and (min-width:761px) { .pitch header { height: 58px; } .pitch main { padding-top: 14px; padding-bottom: 14px; gap: 16px 56px; } .pitch h1 { font-size: 11vh; } .pitch ol li { min-height: 88px; padding: 8px 12px; } .pitch ol b { font-size: 38px; } .pitch .box { min-height: 48px; } }
    @media (max-width: 760px) { .pitch header { height: 60px; } .pitch main { align-content: flex-start; padding-top: 24px; padding-bottom: 28px; gap: 26px; } .pitch .ground { height: 27vw; margin-top: 44px; } .pitch .ground .left { top: -32px; } .pitch .fields { grid-template-columns: 1fr; } .pitch form > .btn { justify-self: stretch; } .pitch h1 { font-size: 13vw; } .pitch ol { gap: 6px; } .pitch ol li { padding: 6px; font-size: 13px; } .pitch ol b { font-size: 32px; }  }
  </style>
  <div class="pitch">
    <header><span class="brand">${art.brand}</span><button type="button" class="link" data-home>Back to the shelf</button></header>

    <main data-form-page>
      <h1 class="thick">Roll your <i>own pitch</i></h1>
      <form data-form novalidate style="flex:999 1 560px;min-width:0;display:grid;gap:18px;align-content:start">
        <p class="oops" data-oops role="alert" hidden></p>
        <label class="drop"><input type="file" name="files" multiple accept="${KINDS}" aria-describedby="kinds">${art.pages()}<b data-chosen>${matchMedia("(pointer:fine)").matches ? "Drop your book here, or click to choose" : "Tap to choose your book"}</b><span class="soft" id="kinds">A PDF, EPUB, text file, or photos of the pages in order. Up to 25 MB.</span></label>
        <div class="fields">
          <label>Name of the book<input class="box" name="title" maxlength="80" autocomplete="off"></label>
          <label>Its language<select class="box" name="lang">${Object.entries(api.speaks).map(([c, n]) => `<option value="${c}"${c === "en-IN" ? " selected" : ""}>${art.esc(n)}</option>`).join("")}</select></label>
        </div>
        <button class="btn red">Roll the pitch</button>
      </form>
      <section style="flex:1 1 370px;min-width:0;display:grid;gap:16px;align-content:start">
        <h2>What plays well</h2>
        <ul><li>${TICK}<span>Novels, stories, essays and biographies.</span></li><li>${TICK}<span>English, Hindi and nine more Indian languages.</span></li><li>${WAIT}<span>Textbooks full of tables and formulas don't play well.</span></li></ul>
        <p class="soft" style="padding-top:16px;border-top:1px solid var(--quiet)">Upload only books you're allowed to use. Only you can see this book. It stays in your browser and is deleted from our server within a day.</p>
      </section>
    </main>

    <div data-work hidden style="display:contents">
      <div class="ground"><div data-roller style="height:100%"></div><span class="left" data-left></span></div>
      <main>
        <section style="flex:999 1 560px;min-width:0;display:flex;flex-direction:column;gap:18px">
          <div aria-live="polite"><p data-head tabindex="-1" style="margin:0;font:450 clamp(38px,6.6vh,60px)/1 var(--title);letter-spacing:-.03em;outline:none"></p><p class="soft" data-found style="margin-top:2px;min-height:1.45em"></p><p data-note style="margin:4px 0 0;color:var(--ink);font-weight:600" hidden></p></div>
          <ol aria-label="Your first over" data-over>${Array(5).fill("<li></li>").join("")}</ol>
          <div data-ready hidden style="display:flex;flex-wrap:wrap;align-items:center;gap:14px 22px"><button type="button" class="btn red" data-start>Start batting</button><span class="soft" data-rest></span></div>
        </section>
        <section style="flex:1 1 370px;min-width:0;display:grid;gap:16px;align-content:start"><h2 data-staff></h2><ul data-jobs></ul><p class="soft" style="padding-top:16px;border-top:1px solid var(--quiet)">Only you can see this book. It stays in your browser and is deleted from our server within a day.</p></section>
      </main>
    </div>
    <div class="horizon">${art.horizon()}</div>
  </div>`;
  const $ = s => el.querySelector(s), form = $("[data-form]"), input = form.files, enough = () => u?.book && u.leaves_ready >= Math.min(5, u.leaves_total || 5);

  function oops(text) { $("[data-oops]").textContent = text; $("[data-oops]").hidden = !text; }
  function chosen() {
    const f = [...input.files]; if (!f.length) return; oops("");
    $("[data-chosen]").textContent = f.length === 1 ? f[0].name : `${f.length} files chosen`;
    if (!myTitle) form.title.value = f[0].name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim().slice(0, 80);
  }
  function showForm(text = "") {                         // still filled in, so they can try again
    cancelAnimationFrame(frame); clearInterval(dealing); dealing = 0;
    $("[data-work]").hidden = true; $("[data-form-page]").hidden = false; oops(text);
  }

  /* the roller goes a quarter of the way while we read, to 0.72 with the first over, and to the end with the last leaf */
  function goal() {
    const n = u?.leaves_ready || 0; if (!n) return .25 * (1 - Math.exp(-(performance.now() - began) / 9000));
    return n < 5 && u.status !== "ready" ? .25 + .094 * n : .72 + .28 * (u.leaves_total ? n / u.leaves_total : 0);
  }
  function roll() {
    at = still ? goal() : at + (goal() - at) * .03;
    if (Math.abs(at - drawn) > .0006) { drawn = at; $("[data-roller]").innerHTML = art.roller(at); $("[data-wheel]").style.transform = `rotate(${at * 560 / 80}rad)`; }
    frame = requestAnimationFrame(roll);
  }

  function deal() {                                       // one card at a time, even when five leaves arrive together
    const p = u?.book?.pages[cards];
    if (p && cards < 5) {
      const r = RUNS[p.page % 10], li = $("[data-over]").children[cards++]; li.className = r === "W" ? "in w" : "in";
      li.innerHTML = `<b>${r}</b>${r === "W" ? (p.stumps ? "3 stumps" : "Safe page") : BALL[u.book.pages[cards - 2]?.next?.ball] || "Good length"}`;
    }
    if (enough() && cards >= Math.min(5, u.leaves_ready) && $("[data-ready]").hidden) { $("[data-ready]").hidden = false; tell(); }
    if (cards >= 5 || (u?.status === "ready" && cards >= u.leaves_ready)) { clearInterval(dealing); dealing = 0; }
  }

  function tell() {
    const total = u?.leaves_total || 0, overs = Math.ceil(total / 5), n = u?.leaves_ready || 0, ready = !$("[data-ready]").hidden, all = u?.status === "ready";
    $("[data-head]").textContent = ready ? "Your first over is ready" : n || u?.status === "preparing" ? "Preparing your first over" : photos ? "Reading your photos" : "Reading your book";
    $("[data-found]").textContent = !u?.pages_found ? "This takes a few seconds. A scan can take a minute or two." : `Found ${u.pages_found} page${u.pages_found === 1 ? "" : "s"}.` + (total ? ` That's about ${some(overs, "over")}, or five minutes a day for ${overs < 14 ? some(overs, "day") : some(Math.round(overs / 7), "week")}.` : "");
    $("[data-note]").textContent = u?.note || ""; $("[data-note]").hidden = !u?.note;
    $("[data-left]").textContent = all ? "The whole pitch is ready" : !ready ? "" : total ? `Still to roll: overs 2 to ${overs}, while you read` : "Still to roll: the rest, while you read";
    $("[data-rest]").textContent = all ? "Every page is ready." : "You don't have to wait for the rest.";
    $("[data-staff]").textContent = ready ? "What the ground staff did" : "The ground staff's list";
    $("[data-jobs]").innerHTML = [[u?.pages_found, photos ? "Took out the text, even from photos." : "Took out the text."], [n, "Cut it into pages you can read in a minute."], [n, "Read each page and picked its ball."], [u?.book?.pages.some(p => p.stumps), "Set three stumps for every tenth page."]]
      .map(([done, what]) => `<li${done ? "" : ' style="color:var(--ink-soft)"'}>${done ? TICK : WAIT}<span>${what}</span></li>`).join("");
  }

  input.onchange = chosen; form.title.oninput = () => { myTitle = !!form.title.value; };
  const drop = $(".drop");
  drop.ondragover = e => { e.preventDefault(); drop.classList.add("over"); };
  drop.ondragleave = () => drop.classList.remove("over");
  drop.ondrop = e => { e.preventDefault(); drop.classList.remove("over"); if (e.dataTransfer.files.length) { input.files = e.dataTransfer.files; chosen(); } };
  $("[data-home]").onclick = () => game.go("home");

  form.onsubmit = async e => {
    e.preventDefault(); const files = [...input.files];
    if (!files.length) return oops("Choose a book first.");
    if (files.some(f => !KINDS.split(",").some(k => f.name.toLowerCase().endsWith(k)))) return oops("We can read PDFs, EPUBs, text files and photos. Save your book as one of those and try again.");
    if (files.reduce((n, f) => n + f.size, 0) > MOST) return oops("That's more than 25 MB. Try a smaller file, or one part of the book.");
    oops(""); u = null; cards = 0; at = 0; drawn = -1; began = performance.now(); photos = files.some(f => /\.(png|jpe?g|webp)$/i.test(f.name));
    $("[data-over]").innerHTML = Array(5).fill("<li></li>").join(""); $("[data-ready]").hidden = true;
    $("[data-form-page]").hidden = true; $("[data-work]").hidden = false; tell(); roll(); $("[data-head]").focus({ preventScroll: true });
    try {
      const { id } = await api.upload(files, form.title.value, form.lang.value);
      await game.follow(id, now => {                      // called again and again until the whole book is ready, even after they start batting
        if (gone) return; u = now; if (u.status === "failed") return showForm(u.note || "We couldn't read that file. Try another copy of the book.");
        tell(); if (u.book && cards < 5 && !dealing) { deal(); dealing = setInterval(deal, 380); }
        $("[data-start]").onclick = async () => { if (!state.name) return game.go("toss", { id, title: u.book.title }); await game.open(id); game.go("crease"); };
      });
      if (!gone && !["ready", "failed"].includes(u?.status)) showForm("We lost touch with our server. Check your internet and try again.");
    } catch (e) { console.warn(e); if (!gone) showForm(e.status ? e.message : "We couldn't reach our server. Check your internet and try again."); }
  };
  return () => { gone = true; cancelAnimationFrame(frame); clearInterval(dealing); };
}
