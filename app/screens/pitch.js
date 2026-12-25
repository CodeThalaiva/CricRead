/* BRING YOUR OWN BOOK: rolling the pitch. OWNER: person 2. Picture: docs/screens/09-pitch.png. Tasks: docs/4-BOOKS.md
   WORKS NOW: choose a file, watch it get ready, start batting after the first over. (The server still returns our own story, whatever you choose.)
   TO BUILD:  drag and drop, the roller, the first over, friendly errors. */
export default function pitch(el, game) {
  const { art, state, api } = game; let gone = false, started = false;
  el.innerHTML = `
  <div style="background:var(--board);padding:40px">
    <h1 style="margin:0;font:600 52px/1 var(--title)">Bring your own book</h1>
    <form data-form style="display:grid;gap:14px;max-width:560px;margin-top:24px">
      <label>A PDF, EPUB, text file or photos of the pages<br><input type="file" name="files" multiple required accept=".pdf,.epub,.txt,.png,.jpg,.jpeg,.webp"></label>
      <label>Its name<br><input name="title" maxlength="80" style="width:100%;padding:10px"></label>
      <label>Its language<br><select name="lang" style="padding:10px">${Object.entries(api.speaks).map(([c, n]) => `<option value="${c}"${c === "en-IN" ? " selected" : ""}>${n}</option>`).join("")}</select></label>
      <p style="margin:0;color:var(--board-soft)">Upload only books you're allowed to use. The book stays in your browser, and our server deletes its copy within a day.</p>
      <button class="btn red" style="justify-self:start">Roll the pitch</button>
    </form>
    <p data-note aria-live="polite" style="font:600 40px/1.1 var(--title)"></p>
    <button type="button" class="btn red" data-start hidden>Start batting</button> <button type="button" class="btn" data-home>Back to the pavilion</button>
  </div>`;
  const $ = s => el.querySelector(s), note = t => { if (!gone) $("[data-note]").textContent = t; };
  $("[data-home]").onclick = () => game.go("home");
  $("[data-form]").onsubmit = async e => {
    e.preventDefault(); const f = e.target; $("[data-form]").hidden = true; note("Reading your book...");
    try {
      const { id } = await api.upload(f.files.files, f.title.value, f.lang.value);
      await game.follow(id, u => {                       // called again and again until the whole book is ready, even after they start batting
        if (gone) return; if (u.status === "failed") { note(u.note || "We couldn't read that file."); f.hidden = false; return; }
        note(u.leaves_ready >= Math.min(5, u.leaves_total || 5) ? "Your first over is ready" : `${u.leaves_ready} of ${u.leaves_total || "?"} leaves ready`);
        if (u.leaves_ready >= Math.min(5, u.leaves_total || 5) && !started) { started = true; $("[data-start]").hidden = false; $("[data-start]").onclick = async () => { if (!state.name) return game.go("toss", { id, title: u.book.title }); await game.open(id); game.go("crease"); }; }
      });
    } catch (e) { note(e.message); f.hidden = false; }
  };
  return () => { gone = true; };
}
