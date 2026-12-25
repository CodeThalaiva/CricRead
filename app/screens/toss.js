/* THE TOSS: the first thing a new reader sees. DONE, nobody needs to change it. Picture: docs/screens/02-toss.png
   A school notebook riffles open: 46 is SIX, 130 is OUT, then the one new rule, then you write your name on the cover. Any key skips it. */
export const sample = { id: "super-over", title: "2:17" };
const CSS = `<style>
.toss{position:relative;height:100vh;overflow:hidden;background:#C88D50}
.toss .stage{position:absolute;left:50%;top:50%;width:1920px;height:1080px;margin:-540px 0 0 -960px}
.toss .stage>*{position:absolute}
.toss .desk{inset:0;perspective:3000px}
.toss .bk{position:absolute;left:360px;top:126px;width:1200px;height:800px;transform-style:preserve-3d}
.toss .pg,.toss .lf,.toss .lf>div{position:absolute;top:0;width:600px;height:800px}
.toss .pp{background:#FBFAF4;color:#1B211E;overflow:hidden}
.toss .pp.l{box-shadow:inset -46px 0 46px -40px rgba(60,40,10,.4)}.toss .pp.r{box-shadow:inset 46px 0 46px -40px rgba(60,40,10,.4)}
.toss .pp .n{position:absolute;top:30px;font:500 66px/1 var(--book);letter-spacing:4px}.toss .pp.l .n{left:54px}.toss .pp.r .n{right:54px}
.toss .pp i{position:absolute;height:13px;border-radius:7px;background:#D3D7D1}
.toss .lf{left:600px;transform-origin:0 50%;transform-style:preserve-3d}
.toss .lf>div{left:0;backface-visibility:hidden}.toss .lf>.b{transform:rotateY(180deg)}
.toss .shout{font:700 330px/.8 var(--title);color:var(--sun);-webkit-text-stroke:26px var(--stand);paint-order:stroke fill;white-space:nowrap}
.toss .cov{position:absolute;color:#241405;background:#B07C45;border-radius:4px 14px 14px 4px;box-shadow:0 24px 60px rgba(50,25,0,.45)}
.toss .rule{inset:0;background:var(--board);display:grid;place-content:center;text-align:center;visibility:hidden}
.toss form{position:absolute;inset:0;display:none;place-items:center;overflow:auto;padding:24px}
.toss .label{background:#FDFDFB;color:#1F3557;border:8px double #2F6FDE;border-radius:8px;padding:22px 34px 26px;display:grid;grid-template-columns:auto 1fr;align-items:baseline;gap:10px 18px}
.toss .label small{font:600 20px/1 var(--ui);color:#2459BE}
.toss .label input{border:0;border-bottom:3px dotted #2F6FDE;background:none;color:#1F3557;font:700 48px/1.2 Caveat,cursive;width:100%;min-width:0;padding:0 4px}
.toss .label b{font:700 44px/1.2 Caveat,cursive}
.toss .skip{position:absolute;right:28px;bottom:24px;background:rgba(19,32,26,.86);border:0;color:#fff}
</style>`;

export default function toss(el, game) {
  const { state, art, note } = game, calm = matchMedia("(prefers-reduced-motion: reduce)").matches; let tl, gone = false, asked = false;
  const seed = s => () => (s = (s * 16807) % 2147483647) / 2147483647, q = seed(5);
  const print = (side, num) => { let h = `<div class="n">${num}</div>`, y = 150; for (let i = 0; i < 22; i++) { const end = i % 7 === 6; h += `<i style="left:${side === "l" ? 54 : 62}px;top:${y}px;width:${(end ? 190 + q() * 160 : 462 + q() * 22).toFixed(0)}px"></i>`; y += end ? 38 : 27; } return h; };
  let grain = ""; for (let i = 0; i < 46; i++) { const y = i * 25 + q() * 14, a = q() * 14 - 7; grain += `<path d="M0 ${y.toFixed(0)} C500 ${(y + a * 2).toFixed(0)} 900 ${(y - a * 2).toFixed(0)} 1920 ${(y + a).toFixed(0)}" stroke="${q() < .5 ? "#B97C40" : "#D59C5F"}" stroke-width="${(1.5 + q() * 3).toFixed(1)}" opacity=".55"/>`; }
  const ring = (cx, cy) => `<path class="pen" d="M${cx + 14} ${cy - 44} C${cx - 26} ${cy - 56} ${cx - 44} ${cy - 14} ${cx - 38} ${cy + 16} C${cx - 32} ${cy + 52} ${cx + 12} ${cy + 58} ${cx + 32} ${cy + 34} C${cx + 54} ${cy + 6} ${cx + 44} ${cy - 40} ${cx + 12} ${cy - 50} C${cx} ${cy - 53} ${cx - 16} ${cy - 50} ${cx - 26} ${cy - 40}" fill="none" stroke="#D4213D" stroke-width="8" stroke-linecap="round" vector-effect="non-scaling-stroke" transform="translate(${cx} 0) scale(.7 1) translate(${-cx} 0)" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`;
  el.innerHTML = CSS + `<div class="toss"><div class="stage">
      <svg viewBox="0 0 1920 1080" width="1920" height="1080" aria-hidden="true" style="inset:0"><g fill="none">${grain}</g><path d="M0 358 H1920 M0 716 H1920" stroke="#8F5C2C" stroke-width="5"/><g fill="none" stroke="#9A6532" stroke-width="7" stroke-linecap="round"><path d="M96 560 V760 M136 560 V760 M176 560 V760 M88 552 H132 M140 552 H184"/><path d="M1716 640 l50 -96 M1766 544 l22 12 l-50 96 l-22 -12 M1727 646 l-22 42"/></g><text x="92" y="850" font-family="Caveat" font-weight="700" font-size="74" fill="#9A6532">8-B</text><text x="1668" y="800" font-family="Caveat" font-weight="700" font-size="74" fill="#9A6532">51*</text></svg>
      <div class="desk"><div class="bk"></div><svg class="marks" viewBox="0 0 1920 1080" width="1920" height="1080" aria-hidden="true" style="position:absolute;inset:0">${ring(476, 192)}${ring(511, 192)}</svg></div>
      <div class="shout six" style="left:900px;top:330px;visibility:hidden">SIX!</div><div class="shout out" style="left:850px;top:330px;color:#fff;-webkit-text-stroke-color:var(--ball);visibility:hidden">OUT!</div>
      <div class="rule"><div style="font:600 70px/1 var(--title);color:var(--sun)">One new rule</div><div style="font:600 150px/.94 var(--title);margin-top:8px">A page scores only<br>if you read it.</div></div>
    </div>
    <form autocomplete="off"><div class="cov" style="position:relative;width:min(760px,100%);padding:54px clamp(20px,7vw,84px) 44px;display:flex;flex-direction:column;gap:26px">
      <div class="label"><small><label for="who">Name</label></small><input id="who" maxlength="16" required placeholder="write it here"><small>Subject</small><b>${art.esc(note.title || "Reading")}</b></div>
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px 18px"><span id="boxname" style="font-weight:600">Your commentator</span><div role="group" aria-labelledby="boxname" style="display:flex;gap:8px">${[["sports", "Sports"], ["shayari", "Shayari"]].map(([k, t]) => `<button type="button" class="btn" data-box="${k}">${t}</button>`).join("")}</div></div>
      <p style="margin:0">Your browser may ask for the microphone. We listen only when you're asked something. Sarvam turns it into words, and we don't keep the recording. You can always type instead.</p>
      <button class="btn red" style="align-self:flex-start">Walk out to bat</button><p data-hello aria-live="polite" style="margin:0;color:#fff;font:600 40px/1 var(--title);min-height:1em"></p>
    </div></form>
    <button type="button" class="btn skip">Skip</button></div>`;
  const $ = s => el.querySelector(s), stage = $(".stage"), form = $("form");
  const fit = () => { stage.style.transform = `scale(${Math.max(innerWidth / 1920, innerHeight / 1080)})`; }; fit(); addEventListener("resize", fit);

  /* the name, on the cover of the notebook */
  const pick = () => el.querySelectorAll("[data-box]").forEach(b => { const on = b.dataset.box === state.box; b.setAttribute("aria-pressed", on); b.classList.toggle("white", on); });
  function askName() {
    if (asked) return; asked = true; tl?.kill(); game.sound.hush(.4); $(".skip").hidden = true; $(".desk").hidden = $(".rule").hidden = $(".six").hidden = $(".out").hidden = true;
    form.style.display = "grid"; $("#who").value = state.name; $("#who").focus(); pick();
  }
  el.querySelectorAll("[data-box]").forEach(b => { b.onclick = () => { state.box = b.dataset.box; pick(); }; });
  form.onsubmit = async e => {
    e.preventDefault(); const name = $("#who").value.replace(/[^\p{L}\p{M} ]/gu, "").trim(); if (!name) return $("#who").focus();
    form.querySelector(".red").disabled = true; state.name = name; game.save();
    try { await game.open(note.id || "super-over"); } catch (e) { $("[data-hello]").textContent = e.message; form.querySelector(".red").disabled = false; return; }
    await Promise.race([game.mic.ask(), new Promise(r => setTimeout(r, 10000))]); if (gone) return;      // someone who ignores the browser's question still gets to play
    const hello = game.line("start"); $("[data-hello]").textContent = hello.show;
    await Promise.race([Promise.all([game.say(hello), new Promise(r => setTimeout(r, 1600))]), new Promise(r => setTimeout(r, 5000))]); if (!gone) game.go("crease");
  };
  const skip = e => { if (!asked && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); askName(); } }; $(".skip").onclick = askName;
  addEventListener("keydown", skip);

  /* the classroom */
  (async () => {
    if (calm) return askName(); let gsap; try { gsap = await game.gsap(); } catch { return askName(); } if (gone || asked) return;
    const voice = ["toss_six", "toss_out", "rule"].map(k => game.ready(game.line(k))), say = i => voice[i].then(l => { if (!asked && !gone) game.sound.say(l); });
    const bk = $(".bk"), add = h => { bk.insertAdjacentHTML("beforeend", h); return bk.lastElementChild; }, N = 8;
    const L = add(`<div class="pg pp l" style="left:0;visibility:hidden">${print("l", 46)}</div>`), R = add(`<div class="pg pp r" style="left:600px">${print("r", 47)}</div>`);
    const leaf = (front, back, z, a = "pp r", b = "pp l") => { const n = add(`<div class="lf"><div class="${a}">${front}</div><div class="b ${b}">${back}</div></div>`); n.dataset.z = z; n.style.transform = `translateZ(14px) rotateY(0deg) translateZ(${z}px)`; return n; };
    const one = [], two = []; for (let i = 0; i < N; i++) one.push(leaf(print("r", i ? 5 + i * 6 : 3), print("l", i === N - 1 ? 46 : 8 + i * 5 + (i % 2)), (N - i) * .5));
    for (let i = 0; i < N; i++) { two.push(leaf(print("r", i ? 53 + i * 11 : 47), print("l", i === N - 1 ? 130 : 56 + i * 10), (N - i) * .5)); two[i].style.visibility = "hidden"; }
    const cover = leaf("", "", 7, "cov", "cov"); tl = gsap.timeline();
    const turn = (n, t, d) => { const o = { a: 0 }; tl.to(o, { a: -180, duration: d, ease: "power1.inOut", onUpdate() { n.style.transform = `translateZ(14px) rotateY(${o.a}deg) translateZ(${n.dataset.z}px)`; } }, t); };
    const riffle = t => tl.call(() => { for (let i = 0; i < 4; i++) setTimeout(() => game.sound.play("page", .5), i * 170); }, null, t), [r1, r2] = el.querySelectorAll(".pen"), desk = $(".desk");
    const look = (t, d, x, y, s) => tl.to(desk, { x: 960 - x * s, y: 540 - y * s, scale: s, duration: d, ease: "power2.inOut" }, t); gsap.set(desk, { transformOrigin: "0 0" });
    tl.fromTo(bk, { x: -300 }, { x: 0, duration: .6, ease: "power2.inOut" }, .3); turn(cover, .3, .6);
    riffle(.85); one.forEach((n, i) => turn(n, .85 + i * .08, .4)); tl.set(L, { visibility: "visible" }, 1.85); look(1.75, .4, 820, 420, 1.3);
    tl.to(r1, { strokeDashoffset: 0, duration: .38 }, 2).call(() => { say(0); game.sound.play("roar", .7); }, null, 2.35)
      .set(".six", { visibility: "visible" }, 2.35).fromTo(".six", { scale: 0, rotation: -24 }, { scale: 1, rotation: -8, duration: .5, ease: "back.out(2.4)" }, 2.35).to(".six", { scale: 0, duration: .18 }, 4.5);
    riffle(4.6); tl.set(r1, { opacity: 0 }, 4.7).set(two, { visibility: "visible" }, 4.6).call(() => { R.innerHTML = print("r", 131); }, null, 4.62); two.forEach((n, i) => turn(n, 4.6 + i * .08, .4)); look(4.45, .45, 960, 540, 1); look(5.5, .35, 840, 420, 1.3);
    tl.to(r2, { strokeDashoffset: 0, duration: .38 }, 5.65).call(() => { say(1); game.sound.hush(.1); game.sound.play("groan"); }, null, 6)
      .set(".out", { visibility: "visible" }, 6).fromTo(".out", { scale: 2.6, opacity: 0, rotation: 6 }, { scale: 1, opacity: 1, rotation: 5, duration: .22, ease: "power3.in" }, 6)
      .set(".rule", { visibility: "visible" }, 9).fromTo(".rule", { opacity: 0 }, { opacity: 1, duration: .3 }, 9).fromTo(".rule>:last-child", { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .4 }, 9.5).call(() => say(2), null, 9.2).call(askName, null, 13.6);
  })();
  return () => { gone = true; tl?.kill(); removeEventListener("resize", fit); removeEventListener("keydown", skip); };
}
