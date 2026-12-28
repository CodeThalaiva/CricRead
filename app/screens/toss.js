/* THE TOSS: the first thing a new reader sees. DONE, nobody needs to change it. Picture: docs/screens/02-toss.png
   A school notebook riffles open: 46 is SIX, 130 is OUT, then the one new rule, then you write your name on the cover. Any key skips it. */
export const sample = { id: "super-over", title: "2:17" };
const CSS = `<style>
.toss{position:relative;height:100vh;overflow:hidden;background:var(--bg)}
.toss .stage{position:absolute;left:50%;top:50%;width:1920px;height:1080px;margin:-540px 0 0 -960px}
.toss .stage>*{position:absolute}
.toss .desk{inset:0;perspective:3000px}
.toss .bk{position:absolute;left:360px;top:126px;width:1200px;height:800px;transform-style:preserve-3d}
.toss .pg,.toss .lf,.toss .lf>div{position:absolute;top:0;width:600px;height:800px}
.toss .pp{background:var(--face);box-shadow:inset 0 0 0 3px var(--ink);overflow:hidden}

.toss .pp .n{position:absolute;top:30px;font:450 84px/1 var(--title);letter-spacing:-3px}.toss .pp.l .n{left:54px}.toss .pp.r .n{right:54px}
.toss .pp i{position:absolute;height:4px;border-radius:2px;background:var(--quiet)}
.toss .lf{left:600px;transform-origin:0 50%;transform-style:preserve-3d}
.toss .lf>div{left:0;backface-visibility:hidden}.toss .lf>.b{transform:rotateY(180deg)}
.toss .six{color:var(--ball)!important}
.toss .shout{font:450 380px/.8 var(--title);letter-spacing:-.07em;color:var(--ink);-webkit-text-stroke:44px var(--bg);paint-order:stroke fill;white-space:nowrap}
.toss .cov{position:absolute;background:var(--face);border:var(--pen);border-radius:4px 14px 14px 4px;box-shadow:9px 9px 0 -2px var(--face),9px 9px 0 0 var(--ink)}
.toss .rule{inset:0;background:var(--bg);display:grid;place-content:center;text-align:center;visibility:hidden}
.toss form{position:absolute;inset:0;display:none;place-items:center;overflow:auto;padding:24px}
.toss .label{border:1px solid var(--quiet);border-radius:8px;padding:22px 28px 24px;display:grid;grid-template-columns:auto 1fr;align-items:baseline;gap:10px 18px}
.toss .label small{font:600 18px/1 var(--ui);color:var(--ink-soft)}
.toss .label input{border:0;border-bottom:3px solid var(--ball);outline:0!important;background:none;color:var(--ink);font:450 38px/1.3 var(--title);letter-spacing:-.03em;width:100%;min-width:0;padding:0 4px}
.toss .label b{font:450 30px/1.3 var(--title);letter-spacing:-.03em}
@media (orientation:portrait){.toss .shout{left:600px!important}.toss .rule{inset:0 340px}.toss .rule>:first-child{font-size:64px!important}.toss .rule>:last-child{font-size:158px!important}.toss .rule br{display:none}.toss form{padding:20px 26px 28px 18px}}
.toss .cov::before{content:"";position:absolute;inset:14px 14px 14px 26px;border:1.2px solid var(--quiet);border-radius:3px 8px 8px 3px;pointer-events:none}.toss .cov::after{content:"";position:absolute;left:13px;top:0;bottom:0;border-left:1.2px solid var(--quiet)}.toss .cov>*{position:relative;z-index:1}
@media (max-width:480px){.toss form>.cov{padding:26px 20px 26px 32px!important;gap:22px!important}.toss .cov::before{display:none}.toss .cov .btn.red{align-self:stretch!important}.toss .label input{min-height:46px}.toss .label{padding:18px 16px 20px;gap:10px 14px}.toss .label input,.toss .label b{font-size:22px}}
.toss .skip{position:absolute;right:28px;bottom:24px;z-index:3}
@media (max-width:1140px){.toss form{top:64px;padding-top:4px}}
</style>`;

export default function toss(el, game) {
  const { state, art, note } = game, calm = matchMedia("(prefers-reduced-motion: reduce)").matches; let tl, gone = false, asked = false;
  const seed = s => () => (s = (s * 16807) % 2147483647) / 2147483647, q = seed(5);
  const print = (side, num) => { const s = String(num); let h = `<div class="n">${s.slice(0, -1)}<b>${s.at(-1)}</b></div>`, y = 150; for (let i = 0; i < 22; i++) { const end = i % 7 === 6; h += `<i style="left:${side === "l" ? 54 : 62}px;top:${y}px;width:${(end ? 190 + q() * 160 : 462 + q() * 22).toFixed(0)}px"></i>`; y += end ? 38 : 27; } return h; };
  const ring = (cx, cy) => `<path class="pen" d="M${cx + 14} ${cy - 44} C${cx - 26} ${cy - 56} ${cx - 44} ${cy - 14} ${cx - 38} ${cy + 16} C${cx - 32} ${cy + 52} ${cx + 12} ${cy + 58} ${cx + 32} ${cy + 34} C${cx + 54} ${cy + 6} ${cx + 44} ${cy - 40} ${cx + 12} ${cy - 50} C${cx} ${cy - 53} ${cx - 16} ${cy - 50} ${cx - 26} ${cy - 40}" fill="none" stroke="#E0263F" stroke-width="8" stroke-linecap="round" vector-effect="non-scaling-stroke" transform="translate(${cx} 0) scale(.7 1) translate(${-cx} 0)" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>`;
  el.innerHTML = CSS + `<div class="toss"><a class="brand" href="#home" style="position:absolute;z-index:3;left:clamp(20px,4.4vw,64px);top:14px">${art.brand}</a><div class="stage">
            <div class="desk"><div class="bk"></div><svg class="marks" viewBox="0 0 1920 1080" width="1920" height="1080" aria-hidden="true" style="position:absolute;inset:0">${ring(476, 192)}${ring(511, 192)}</svg></div>
      <div class="shout six" style="left:900px;top:330px;visibility:hidden">SIX!</div><div class="shout out" style="left:850px;top:330px;visibility:hidden">OUT!</div>
      <div class="rule"><div style="font:450 54px/1 var(--title);letter-spacing:-.03em;color:var(--ball)">One new rule</div><div style="font:450 190px/.93 var(--title);letter-spacing:-.03em;margin-top:28px">A page scores only<br>if you read it.</div></div>
    </div>
    <form autocomplete="off"><div class="cov" style="position:relative;width:min(1000px,100%);padding:30px clamp(18px,4vw,44px) 26px;display:flex;flex-direction:column;gap:26px">
      <div class="label"><small><label for="who">Name</label></small><input id="who" maxlength="16" required placeholder="write it here"><small>Subject</small><b>${art.esc(note.title || "Reading")}</b></div>
      <div class="start"><section><h2 id="boxname">Who shouts for you?</h2><div class="boxes" role="group" aria-labelledby="boxname">${[["sports", "Sports", "Loud and fast, like a match on TV."], ["shayari", "Shayari", "Every shot becomes a small rhyme."]].map(([k, t, what]) => `<div><button type="button" class="btn" data-box="${k}">${t}</button><small>${what}</small><button type="button" class="link" data-try="${k}"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 1.500v13L14 8z" fill="currentColor"/></svg><span>Hear ${t}</span></button></div>`).join("")}</div><p class="say" data-said role="status"></p><div class="voice-at" data-voice></div></section>
        <section><h2>What happens now</h2><ol class="next"><li><b>1</b>Read two pages. It is quiet.</li><li><b>2</b>Turn the page. Its last digit gives you runs.</li><li><b>3</b>A page that ends in 0 is a memory test.</li><li><b>4</b>Want to stop? The umpire asks you why.</li></ol></section></div>
      <p style="margin:0;font-size:15px;line-height:1.4">Your browser may ask for the microphone. We listen only when you press it. Sarvam turns it into words, and we don't keep the recording.</p>
      <button class="btn red" style="align-self:flex-start">Walk out to bat</button><p data-hello aria-live="polite" style="margin:0;font:450 26px/1.2 var(--title);letter-spacing:-.02em;min-height:1.2em"></p>
    </div></form>
    <div class="voice-at over" data-voice></div><p class="cap" aria-live="polite"></p><button type="button" class="btn skip">Skip</button></div>`;
  const $ = s => el.querySelector(s), stage = $(".stage"), form = $("form");
  /* upright, the whole notebook is in the picture */
  const fit = () => { stage.style.transform = `scale(${innerWidth < innerHeight ? innerWidth / 1240 : Math.max(innerWidth / 1920, innerHeight / 1080)})`; }; fit(); addEventListener("resize", fit);

  /* the name, on the cover of the notebook */
  const pick = () => el.querySelectorAll("[data-box]").forEach(b => { const on = b.dataset.box === state.box; b.setAttribute("aria-pressed", on); b.classList.toggle("white", on); });
  function askName() {
    if (asked) return; asked = true; tl?.kill(); game.sound.hush(.4); $(".skip").hidden = $(".over").hidden = $(".cap").hidden = true; $(".desk").hidden = $(".rule").hidden = $(".six").hidden = $(".out").hidden = true;
    form.style.display = "grid"; $("#who").value = state.name; $("#who").focus(); pick();
  }
  el.querySelectorAll("[data-box]").forEach(b => { b.onclick = () => { state.box = b.dataset.box; pick(); }; });
  /* a sample of each commentator, in his own Sarvam voice */
  el.querySelectorAll("[data-try]").forEach(b => { b.onclick = async () => {
    const k = b.dataset.try, l = game.lines.say.r6[k][0], word = b.querySelector("span"), was = word.textContent; if (b.disabled) return; b.disabled = true; word.textContent = "One moment..."; game.sound.hush(.1); let got;
    try { got = await game.api.say({ name: state.name || "Batter", lang: state.lang, box: k, key: "r6", line: { show: l.show, speak: l.speak, en: l.en } }); } catch {}
    if (gone) return; $("[data-said]").textContent = got?.audio ? `"${got.show}"` : "Sarvam's voice isn't answering now."; word.textContent = got?.audio ? "Playing" : was; if (got?.audio) await game.sound.say(got); if (!gone) { b.disabled = false; word.textContent = was; }
  }; });
  form.onsubmit = async e => {
    e.preventDefault(); const name = $("#who").value.replace(/[^\p{L}\p{M} ]/gu, "").trim(); if (!name) return $("#who").focus();
    form.querySelector(".red").disabled = true; state.name = name; game.save();
    try { await game.open(note.id || "super-over"); } catch (e) { $("[data-hello]").textContent = e.message; form.querySelector(".red").disabled = false; return; }
    const soon = game.live("start"); await Promise.race([game.mic.ask(), new Promise(r => setTimeout(r, 10000))]); if (gone) return;      // someone who ignores the browser's question still gets to play
    const hello = await game.either(soon, 2600, "start"); if (gone) return; $("[data-hello]").textContent = hello.show;
    await Promise.race([Promise.all([game.say(hello), new Promise(r => setTimeout(r, 1600))]), new Promise(r => setTimeout(r, 9000))]); if (!gone) game.go("crease");
  };
  const skip = e => { if (!asked && !(e.key === "Enter" && e.target.tagName === "A") && !e.metaKey && !e.ctrlKey && !e.altKey && (e.key.length === 1 || /^(Arrow|Enter|Escape)/.test(e.key))) { e.preventDefault(); askName(); } }; $(".skip").onclick = askName;
  addEventListener("keydown", skip);

  /* the classroom */
  (async () => {
    if (calm) return askName(); let gsap; try { gsap = await game.gsap(); } catch { return askName(); } if (gone || asked) return;
    const voice = ["toss_six", "toss_out", "rule"].map(k => game.ready(game.line(k))), cap = text => { if (!asked && !gone) $(".cap").textContent = text; }, say = i => voice[i].then(l => { cap(l.show); if (!asked && !gone) game.sound.say(l); });      // what he says is also written, so nobody has to guess what this is
    cap(state.lang === "en-IN" ? "Remember book cricket? Open any page. The last digit is your score." : "Book cricket yaad hai? Koi bhi panna kholo. Aakhri number hi score hai.");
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
