/* BETWEEN PAGES: about four seconds of stadium. OWNER: person 3. Picture: docs/screens/04-cheer.png. Tasks: docs/5-MATCH.md
   WORKS NOW: the right number, score and prepared line, a crowd that jumps, one sound, back to reading after four seconds.
   TO BUILD:  the live line from Sarvam, a different size of celebration for 1, 2, 4, 6, 50 and 100, the page turning. */
export const sample = { kind: "runs", page: 26, runs: 6, score: 38, mark: 0, guess: "", last: false, line: { show: "Chhakka! Gyarahva darwaza! Poora stadium khada ho gaya hai!", speak: "छक्का! ग्यारहवाँ दरवाज़ा! पूरा स्टेडियम खड़ा हो गया है!", en: "Six! An eleventh door! The whole stadium is on its feet!" } };
export default function cheer(el, game) {
  const { art, rules, note } = game, m = rules.toMark(game.inn, game.book);
  const line = note.fast ? game.line("fast") : note.mark ? game.line(note.mark === 100 ? "hundred" : "fifty", { r: note.score }) : note.line || game.line("r" + (note.runs || 1), { r: note.score });
  el.innerHTML = `
  <div style="display:flex;flex-direction:column;background:var(--grass)">
    <div style="background:linear-gradient(var(--stand-dark),var(--stand));height:min(400px,44vh);overflow:hidden;border-bottom:14px solid #fff"><svg viewBox="0 0 1440 400" preserveAspectRatio="xMidYMax slice" role="img" aria-label="The crowd" style="display:block;width:100%;height:100%">${art.crowd({ card: note.mark || (note.runs >= 4 ? note.runs : ""), wild: note.runs >= 4 || note.mark ? .75 : .3, seed: note.page })}</svg></div>
    <div class="grass" style="flex:1;padding:0 72px 34px;display:flex;flex-direction:column;gap:26px">
      <div style="flex:1;display:flex;flex-wrap:wrap;align-items:center;gap:34px 64px">
        <div style="flex:0 1 min(380px,40vh);margin-top:-118px;transform:rotate(-5deg)">${art.paper(note.page)}</div>
        <div style="flex:999 1 520px;min-width:0;padding-top:24px" aria-live="polite">
          <h1 data-show style="margin:0;font:600 clamp(44px,8.200vh,74px)/.98 var(--title);text-wrap:balance">${art.esc(line.show)}</h1>
          <p data-en style="margin:8px 0 0;font-size:23px">${art.esc(line.en)}</p>
          ${note.guess === "right" ? `<p style="margin:10px 0 0;font:600 34px/1 var(--title);color:var(--sun)">You read the googly. Free hit!</p>` : ""}
        </div>
      </div>
      <div style="background:var(--board);border-radius:12px;padding:14px 24px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 32px">
        <div style="display:flex;align-items:center;gap:18px"><span style="background:var(--board-2);border-radius:8px;font:700 58px/.8 var(--title);padding:14px 16px 4px">${note.score}*</span><span style="font:500 30px/1 var(--title);padding-top:5px">${art.esc(game.state.name || "Batter")}${m ? `, ${m.left} more for your ${m.mark === 50 ? "fifty" : m.mark}` : ""}</span></div>
        ${art.dots(game, note.page)}
        <button type="button" data-on style="border:0;background:none;color:#fff;display:flex;align-items:center;gap:12px;min-height:44px">The lights go down in a moment. Read on ${art.arrow}</button>
      </div>
    </div>
  </div>`;
  const put = l => { el.querySelector("[data-show]").textContent = l.show; el.querySelector("[data-en]").textContent = l.en; };
  let gone = false;
  const on = () => { if (gone) return; gone = true; game.go(note.last ? "finish" : note.dayDone && game.inn.today === game.inn.target ? "stumps" : "crease"); };
  el.querySelector("[data-on]").onclick = on;
  const keys = e => { if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); on(); } }; addEventListener("keydown", keys);
  game.sound.play("bat"); game.sound.play(note.runs >= 6 || note.mark ? "roar" : note.runs >= 4 ? "cheer" : note.runs ? "clap" : "groan"); game.say(line, put);
  const t = setTimeout(on, note.mark ? 6000 : 4200);
  return () => { gone = true; clearTimeout(t); removeEventListener("keydown", keys); };
}
