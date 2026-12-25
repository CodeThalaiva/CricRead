/* THE WICKET BALL: every page ending in 0. OWNER: person 3. Pictures: docs/screens/06-wicket.png and 07-umpires-call.png. Tasks: docs/5-MATCH.md
   WORKS NOW: you type what you remember, each stump is judged, out and review and free hit follow the rules.
   TO BUILD:  the microphone, the ball coming down, stumps that fall and wobble one after another, the hush and the gasp. */
export default function wicket(el, game) {
  const { art, rules } = game, leaf = game.leaf, three = leaf?.stumps, ask = game.line("wicket"); let gone = false;
  if (!three) { if (leaf && rules.isWicketBall(leaf.page)) game.play("badLight"); setTimeout(() => game.go("crease")); return; }      // an uploaded book whose stumps could not be made
  const frame = (top, left, right) => `
  <div style="display:flex;flex-direction:column;background:linear-gradient(#070D0A,#10291A 60%,#0B1C12)">
    <header style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 32px;padding:22px 72px 6px"><span style="font:600 30px/1 var(--title)">${art.esc(game.state.name || "Batter")} ${game.inn.runs}*</span><span>${top}</span><span>${rules.hasReview(game.inn) ? "1 review left today" : "No reviews left today"}</span></header>
    <div style="flex:1;display:flex;flex-wrap:wrap;gap:20px 40px;padding:18px 72px 0">
      <section style="flex:1 1 520px;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;gap:14px">${left}</section>
      <section style="flex:1 1 400px;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:22px;padding-bottom:40px" aria-live="polite">${right}</section>
    </div></div>`;
  const signs = list => `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px;padding:0 8px">${list}</div>`;

  function question() {
    el.innerHTML = frame(`Page ${leaf.page} ends in zero, so this ball can get you out`,
      signs(three.map(s => `<div style="background:#fff;color:var(--board);border-radius:8px;font:600 31px/1 var(--title);padding:15px 8px 9px;text-align:center">${art.esc(s.cue)}</div>`).join("")) + art.stumps(),
      `<div><h1 style="margin:0;font:600 clamp(44px,8.400vh,76px)/.92 var(--title);text-wrap:balance">${art.esc(ask.show)}</h1><p style="margin:6px 0 0;font-size:22px">${art.esc(ask.en)}</p></div>
       <form data-form style="display:flex;flex-direction:column;gap:14px"><label for="memory">The pages are shut. Say what you remember about each stump, in any language.</label>
         <input id="memory" maxlength="300" autocomplete="off" style="border:0;border-radius:12px;padding:18px 20px;font-size:22px;color:var(--ink)"><div style="display:flex;flex-wrap:wrap;gap:12px 20px;align-items:center"><button class="btn red">That's what I remember</button><button type="button" class="btn" data-blank>I don't remember</button></div></form><p data-wait hidden style="margin:0">Decision pending...</p>`);
    el.querySelector("[data-form]").onsubmit = e => { e.preventDefault(); const text = el.querySelector("#memory").value.trim(); if (text) judge(text); };
    el.querySelector("[data-blank]").onclick = () => show(game.play("wicket", ["gone", "gone", "gone"]), three.map(s => ({ ...s, call: "gone" })));
    el.querySelector("#memory").focus();
  }
  async function judge(text) {
    el.querySelector("[data-form]").hidden = true; el.querySelector("[data-wait]").hidden = false; game.sound.play("heart"); let r;
    try { r = await game.api.stumps({ ...game.ctx(), text, stumps: three }); } catch (e) { console.error(e); }
    if (gone) return; if (!r) return show(game.play("badLight"), three.map(s => ({ ...s, call: "" })));
    show(game.play("wicket", r.stumps.map(s => s.call)), r.stumps);
  }
  function show(what, list) {
    const LABEL = { safe: ["Safe", "var(--grass)", "#fff"], call: ["Umpire's call", "var(--sun)", "var(--board)"], gone: ["Missed", "#B81A34", "#fff"], "": ["No decision", "#4F6157", "#fff"] };
    const BIG = { safe: "Not out!", free_hit: "Free hit!", review: "Review?", out: "Out!", bad_light: "Bad light" }[what.kind], line = game.line({ safe: what.close ? "call" : "safe", free_hit: "free_hit", review: "review", out: "out", bad_light: "bad_light" }[what.kind]);
    const rest = s => (s.startsWith(BIG) ? s.slice(BIG.length).trim() : s);      // the big word is already on screen
    const hide = what.kind === "review";                 // don't give the answers away before the second try
    el.innerHTML = frame("Lose two stumps and you're out",
      signs(list.map(s => `<div style="background:${LABEL[s.call][1]};color:${LABEL[s.call][2]};border-radius:8px;padding:14px"><span style="display:block;font:600 31px/1 var(--title)">${LABEL[s.call][0]}</span><span style="line-height:1.3">${art.esc(hide && s.call === "gone" ? s.cue : s.idea)}</span></div>`).join("")) + art.stumps(what.calls),
      `<h1 style="margin:0;font:700 150px/.78 var(--title);color:${what.kind === "out" ? "#FF6B7B" : "var(--sun)"}">${BIG}</h1>
       <div><p style="margin:0;font:600 50px/1 var(--title);text-wrap:balance">${art.esc(rest(line.show))}</p><p style="margin:6px 0 0;font-size:22px">${art.esc(rest(line.en))}</p></div>
       <div style="display:flex;flex-wrap:wrap;gap:16px">${hide ? `<button type="button" class="btn red" data-again>Take the review</button>` : `<button type="button" class="btn white" data-on>${what.kind === "out" ? "Start a new innings here" : "Play on"}</button>`}</div>`);
    game.sound.play({ safe: "roar", free_hit: "roar", review: "groan", out: "groan" }[what.kind] || "thud"); if (what.calls?.includes("gone")) game.sound.play("crash"); game.say(line);
    const again = el.querySelector("[data-again]"), on = el.querySelector("[data-on]");
    if (again) again.onclick = () => { game.play("useReview"); question(); };
    if (on) { on.focus(); on.onclick = () => game.go(what.last ? "finish" : what.dayDone && game.inn.today === game.inn.target ? "stumps" : "crease"); }
  }
  question(); game.say(ask);
  return () => { gone = true; };
}
