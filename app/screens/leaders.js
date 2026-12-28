/* THE LEADERBOARD: everybody with an account, by all the runs they have ever read. OWNER: person 3.
   The look (Ansh, 28 December): a giant screen in the stadium at night. The leader is gold, you are red, the runs are on flip tiles.
   It asks again every few seconds while somebody looks at it. The server adds up the runs (accounts.py), and never sends an email or a username.
   A guest sees where they would be. Nobody here is made up: while there are few readers, the lines stay empty. */
const ROWS = 8, EVERY = 6000;
export const sample = { sample: true, board: { readers: 10, top: [["Meera", 1284], ["Kabir", 1107], ["Zoya", 962], ["Arnav", 731], ["Ishaan", 540], ["Tanvi", 318], ["Ansh", 286], ["Farah", 241]].map(([name, runs], i) => ({ key: name, name, runs, rank: i + 1, you: i === 6 })), you: { rank: 7, runs: 286, name: "Ansh", on: true, next: { name: "Tanvi", more: 33 } } } };
const css = `
.leaders{--w:min(900px,100vw - 300px);--row:clamp(36px,6.1vh,56px);position:relative;display:flex;flex-direction:column;align-items:center;color:#fff;overflow:hidden;background:#04140d;isolation:isolate}
.leaders :is(h1,p,ol){margin:0;padding:0}.leaders ol{list-style:none}
.leaders .scene{position:absolute;inset:0;z-index:-1;overflow:hidden}.leaders .scene>*{position:absolute}.leaders .sky{inset:0;background:radial-gradient(90% 70% at 50% 40%,#1c7a52 0,#0a3a27 44%,#04140d 80%)}
.leaders .seats{left:0;right:0;bottom:17vh;height:38vh;filter:brightness(.52) saturate(.85);-webkit-mask-image:linear-gradient(transparent,#000 40%);mask-image:linear-gradient(transparent,#000 40%)}.leaders .seats svg,.leaders .grass{display:block;width:100%;height:100%}.leaders .grass{left:0;bottom:0;height:19vh}
.leaders .lamp{top:70px;width:min(210px,15vw);height:calc(100% - 200px)}.leaders .lamp svg{width:100%;overflow:visible}.leaders .lamp.l{left:0}.leaders .lamp.r{right:0;transform:scaleX(-1)}
.leaders .beam{top:0;bottom:0;width:75%;mix-blend-mode:screen;background:linear-gradient(#fffbe08c,#fffbe000 88%)}.leaders .beam.l{left:0;clip-path:polygon(7% 17%,12% 14%,86% 100%,34% 100%)}.leaders .beam.r{right:0;clip-path:polygon(93% 17%,88% 14%,14% 100%,66% 100%)}
.leaders .glow{top:-90px;width:560px;height:560px;background:radial-gradient(#fff9d8b0,#fff9d800 66%);mix-blend-mode:screen}.leaders .glow.l{left:-190px}.leaders .glow.r{right:-190px}
.leaders .bit{width:var(--s);height:calc(var(--s)*.6);left:var(--x);top:var(--y);background:var(--c);border-radius:2px;rotate:var(--r);opacity:.85}
.leaders main{position:relative;flex:1;width:100%;display:flex;flex-direction:column;align-items:center;padding:min(22px,2.4vh) 0 min(34px,3.6vh)}
.leaders .legs{position:absolute;z-index:-1;top:60%;bottom:0;left:calc(50% - 121px - var(--w)*.36);width:calc(var(--w)*.72);border:solid #03100b;border-width:0 clamp(14px,2.2vw,30px)}
/* the reader's own box, next to the screen. On a narrow window it lies under it */
.leaders .stage{display:flex;align-items:center;justify-content:center;gap:22px;max-width:100%}.leaders .mine{flex:none;width:220px;background:#0a0f0d;border:5px solid var(--ball);border-radius:20px;box-shadow:0 0 0 4px #03100b,0 0 60px #e0263f66,0 24px 50px #000;padding:18px 20px 20px;display:grid;gap:3px}
.leaders .mine span{font:700 16px/1.25 var(--ui);color:#BFEBD6}.leaders .mine b{font:800 62px/1 var(--title);letter-spacing:-.045em;font-variant-numeric:tabular-nums}.leaders .mine b.big5{font-size:46px}.leaders .mine .rank{margin-top:12px;padding-top:13px;border-top:2px solid #ffffff1f;display:grid;gap:3px}.leaders .mine .rank b{font-size:46px;color:#FFD45E}.leaders .mine em{font:600 15.5px/1.3 var(--ui);font-style:normal;margin-top:7px}.leaders .mine em:empty{display:none}
.leaders .screen{width:var(--w);background:#0a0f0d repeating-linear-gradient(#ffffff08 0 2px,transparent 2px 5px);border:clamp(6px,.75vw,10px) solid #1c2a24;border-radius:22px;box-shadow:0 0 0 4px #03100b,0 0 120px #ffe9a050,0 34px 70px #000;padding:min(16px,1.8vh) clamp(10px,2vw,28px) min(14px,1.6vh)}
.leaders .head{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:min(12px,1.3vh)}.leaders h1{font:800 min(58px,7.4vh,9.4vw)/1 var(--title);letter-spacing:-.035em}.leaders h1 i{font-style:normal;color:#FFD45E}
.leaders .on{flex:none;display:inline-flex;align-items:center;gap:9px;background:var(--ball);border-radius:99px;padding:6px 15px;font:800 16px/1.2 var(--ui);box-shadow:0 0 0 6px #e0263f44}.leaders .on::before{content:"";width:10px;height:10px;border-radius:50%;background:#fff}.leaders .on.off{background:#4a5a53;box-shadow:none}
.leaders li{display:grid;grid-template-columns:clamp(30px,5.4vw,58px) minmax(0,1fr) auto auto;align-items:center;height:var(--row);padding:0 14px;border-bottom:1.5px solid #ffffff14;font:700 clamp(18px,min(2.9vh,4.8vw),26px)/1.1 var(--title)}.leaders li>b{font-weight:700;opacity:.75}.leaders li .name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.35}
.leaders li small{font:700 16px/1.2 var(--ui);margin:0 18px 0 12px;white-space:nowrap}.leaders li.none{opacity:.4}
.leaders li.first{height:calc(var(--row)*1.85);margin-bottom:8px;border:0;border-radius:14px;background:linear-gradient(100deg,#FFD45E,#d99a1e);color:#07301F;box-shadow:0 0 50px #ffd45e70;font-size:clamp(27px,min(5.2vh,8vw),48px);opacity:1}.leaders li.first>b{opacity:1}.leaders li.first svg{height:calc(var(--row)*1.25);width:auto;display:block}.leaders li.first{grid-template-columns:clamp(56px,10vw,96px) minmax(0,1fr) auto auto}.leaders .total{font:800 clamp(34px,min(7.6vh,11vw),70px)/1 var(--title);letter-spacing:-.04em;font-variant-numeric:tabular-nums}
.leaders li.you{border:0;border-radius:12px;background:var(--ball);box-shadow:0 0 40px #e0263fb0;color:#fff}.leaders li.first.you{outline:5px solid var(--ball);background:linear-gradient(100deg,#FFD45E,#d99a1e);color:#07301F}.leaders li.guest{background:#e0263f55;outline:2px dashed #FF8593;outline-offset:-2px}
.leaders .tiles{display:flex;gap:4px}.leaders .tiles i{display:grid;place-items:center;width:calc(var(--row)*.66);max-width:8.2vw;height:calc(var(--row)*.75);border-radius:6px;font:800 calc(var(--row)*.5)/1 var(--title);font-style:normal;color:#07301F;background:linear-gradient(#fff 49%,#bccac3 50%,#eef3f0 53%)}
.leaders .do{position:relative;z-index:1;display:grid;justify-items:center;gap:10px;margin-top:min(26px,2.6vh);padding:0 16px;text-align:center}.leaders .do .btn{min-height:min(68px,8.6vh);padding:6px 38px;font-size:min(22px,5.4vw)}.leaders .do p{font:600 16.5px/1.35 var(--ui);text-shadow:0 1px 6px #04140d}.leaders .do p:empty{display:none}
@media (max-width:760px){.leaders{--row:clamp(38px,5.7vh,48px)}.leaders li small{display:none}.leaders li{padding:0 8px}.leaders .lamp{top:52px;width:74px}.leaders main{padding-bottom:92px}.leaders li.first{column-gap:8px}.leaders .on{padding:5px 12px;font-size:14px}}
@media (max-width:1000px){.leaders{--w:min(908px,100vw - 28px)}.leaders .stage{flex-direction:column;gap:16px}.leaders .legs{left:calc(50% - var(--w)*.36)}.leaders .mine{width:var(--w);grid-template-columns:auto 1fr;align-items:center;gap:0 14px;padding:10px 16px}.leaders .mine>b{justify-self:end}.leaders .mine b,.leaders .mine .rank b{font-size:34px}.leaders .mine b.big5{font-size:30px}.leaders .mine .rank{grid-column:1/-1;margin-top:8px;padding-top:8px;grid-template-columns:auto 1fr;align-items:center}.leaders .mine .rank b{justify-self:end}.leaders .mine em{grid-column:1/-1;margin-top:4px}}
@media (prefers-reduced-motion:no-preference){
.leaders .lamp svg .lit,.leaders .glow,.leaders .beam{animation:lead-lamp .7s .15s both}.leaders :is(.lamp,.glow,.beam).r,.leaders .lamp.r svg .lit{animation-delay:.5s}@keyframes lead-lamp{0%,30%,55%{opacity:0}35%,50%,100%{opacity:1}}
.leaders .mine{animation:lead-side .55s 1.5s cubic-bezier(.2,1.3,.4,1) both}@keyframes lead-side{from{transform:scale(.4);opacity:0}}
.leaders .screen{animation:lead-down .7s .2s cubic-bezier(.2,1.2,.4,1) both}@keyframes lead-down{from{transform:translateY(-110vh)}}
.leaders .bit{animation:lead-fall 2.6s calc(1.3s + var(--d)) cubic-bezier(.2,.5,.5,1) both}@keyframes lead-fall{from{transform:translateY(-110vh) rotate(500deg)}}
.leaders .on:not(.off)::before{animation:lead-live 1.2s infinite alternate}@keyframes lead-live{to{opacity:.25}}}`;

const cup = `<svg viewBox="0 0 78 82" aria-hidden="true"><path d="M20 14H7Q7 34 22 36M58 14H71Q71 34 56 36" fill="none" stroke="#E0263F" stroke-width="6"/><path d="M20 8H58V30Q58 50 39 52Q20 50 20 30Z" fill="#E0263F" stroke="#07301F" stroke-width="4"/><path d="M33 52H45V64H33Z" fill="#E0263F" stroke="#07301F" stroke-width="4"/><rect x="22" y="64" width="34" height="13" rx="3" fill="#E0263F" stroke="#07301F" stroke-width="4"/><path d="M28 15V30Q28 38 33 42" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;
const lamp = `<svg viewBox="0 0 210 520" aria-hidden="true"><path d="M92 128L74 700H136L118 128Z" fill="#03100b"/><path d="M84 300H126M82 390H128M80 470H130" stroke="#0d2a1e" stroke-width="5"/><g transform="rotate(7 100 70)"><rect x="6" y="2" width="184" height="136" rx="12" fill="#03100b" stroke="#23453a" stroke-width="4"/><g class="lit">${Array.from({ length: 12 }, (_, i) => { const at = `cx="${32 + (i % 4) * 44}" cy="${30 + Math.floor(i / 4) * 41}"`; return `<circle ${at} r="28" fill="#fff6c2" opacity=".25"/><circle ${at} r="15" fill="#fffbe6"/>`; }).join("")}</g></g></svg>`;
const grass = `<svg class="grass" viewBox="0 0 1440 170" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40Q720 -16 1440 40V170H0Z" fill="#1b7d50"/>${Array.from({ length: 7 }, (_, i) => `<path d="M${330 + i * 118} 14h60l${-150 + (i + 1) * 62} 156h-190z" fill="#fff" opacity=".05"/>`).join("")}<path d="M0 40Q720 -16 1440 40" fill="none" stroke="#fff" stroke-width="5" vector-effect="non-scaling-stroke" opacity=".85"/></svg>`;
const bits = Array.from({ length: 54 }, (_, i) => { const r = k => (Math.sin(i * 91.7 + k * 47.3) * 9999 % 1 + 1) % 1; return `<i class="bit" style="--x:${(r(1) * 100).toFixed(1)}%;--y:${(r(2) * 94).toFixed(1)}%;--s:${(7 + r(3) * 9).toFixed(0)}px;--r:${(r(4) * 180).toFixed(0)}deg;--d:${(r(5) * .9).toFixed(2)}s;--c:${["#E0263F", "#FFD45E", "#8FE3BE", "#fff", "#FF7486"][i % 5]}"></i>`; }).join("");
const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"), some = n => `${n} ${n === 1 ? "run" : "runs"}`;

/* every run they have ever read: also of an innings that ended with a wicket. The server counts an account in the same way */
export const lifetime = state => [...Object.values(state.finished), ...Object.values(state.innings).filter(i => !i.done && !i.closed)].flatMap(i => i.shots).reduce((n, s) => n + s.runs, 0);

export default function leaders(el, game) {
  const { art, state } = game, still = matchMedia("(prefers-reduced-motion: reduce)").matches, shown = !!game.note?.sample; let gone = false, timer = 0, now = null;
  el.innerHTML = `<style>${css}</style><div class="leaders"><div class="scene" aria-hidden="true"><div class="sky"></div><div class="seats"><svg viewBox="0 0 1440 400" preserveAspectRatio="xMidYMax slice">${art.crowd({ wild: 0, seed: 11 })}</svg></div>${grass}<div class="beam l"></div><div class="beam r"></div><div class="lamp l">${lamp}</div><div class="lamp r">${lamp}</div><div class="glow l"></div><div class="glow r"></div>${bits}</div>
    <header></header><main><div class="legs" aria-hidden="true"></div><div class="stage"><section class="screen"><div class="head"><h1>Leader<i>board</i></h1><span class="on off" data-live role="status">Loading</span></div><ol data-rows></ol></section><aside class="mine" aria-label="You"><span>Your overall score</span><b data-score>0</b><div class="rank"><span>Your rank</span><b data-rank>-</b></div><em data-near></em></aside></div>
    <div class="do"><button type="button" class="btn red" data-go></button><p data-note></p></div></main></div>`;
  const $ = s => el.querySelector(s), list = $("[data-rows]");
  const tiles = n => `<span class="tiles" role="img" aria-label="${n === "" ? "" : some(n)}">${String(n).padStart(4, " ").split("").map(d => `<i>${d.trim()}</i>`).join("")}</span>`;
  const chase = you => (you?.next ? `${some(you.next.more)} to pass ${you.next.name}` : "");

  /* What stands on the screen: the first eight, and the reader's own line, also when they are further down or only a guest */
  function lines({ top, you }) {
    const mine = you && !top.some(r => r.you) ? { key: "you", name: you.on ? you.name : "You", runs: you.runs, rank: you.rank, you: true, guest: !you.on } : null;
    if (!mine) return top.slice(0, ROWS);
    const all = [...top.slice(0, ROWS - 1), mine].sort((a, b) => a.rank - b.rank || (a.guest ? 1 : -1)); let k = 0; return all.map(r => ({ ...r, rank: r.guest || r.rank > ROWS ? r.rank : ++k }));
  }
  function row(r, i, you) {
    if (!r) return `<li class="none${i ? "" : " first"}"><b>${i ? i + 1 : cup}</b><span class="name">${i ? "" : "Your name here?"}</span><small></small>${i ? tiles("") : `<span class="total">0</span>`}</li>`;
    const first = r.rank === 1 && i === 0;
    return `<li data-key="${art.esc(r.key)}" class="${first ? "first " : ""}${r.you ? "you " : ""}${r.guest ? "guest" : ""}"><b>${first ? cup : r.rank}</b><span class="name">${art.esc(r.name)}${r.you && !r.guest ? " (you)" : ""}</span><small>${r.guest ? "if you sign up" : ""}</small>${first ? `<span class="total">${r.runs}</span>` : tiles(r.runs)}</li>`;
  }
  function draw(board) {
    const old = new Map([...list.children].map(li => [li.dataset.key, { y: li.offsetTop, runs: li.querySelector(".tiles, .total").textContent.trim() }])), first = !now, rows = lines(board), { you } = board; now = board;
    const html = Array.from({ length: ROWS }, (_, i) => row(rows[i], i, you)).join(""); if (html !== list.last) { list.innerHTML = html; list.last = html; } else if (!first) return;
    const score = you ? you.runs : 0; $("[data-score]").textContent = score; $("[data-score]").classList.toggle("big5", score > 9999); $("[data-rank]").textContent = you ? nth(you.rank) : "-";
    $("[data-near]").textContent = !you ? "Read a page to get a rank." : !you.on ? "You would be here. Sign up to keep it." : chase(you) || "You lead the whole game!";
    const go = $("[data-go]"), guest = !game.api.user && !shown, open = state.innings[state.current], reading = open && !open.done && !open.closed;
    go.textContent = guest && you ? `Sign up and go ${nth(you.rank)}` : you?.on && you.rank === 1 ? "Read on and stay first" : reading ? "Read on and climb" : "Read a page and climb";
    go.onclick = () => (guest && you ? game.go("login", { save: true }) : reading ? game.open(state.current).then(() => game.go("crease"), () => game.go("home")) : game.go("home"));
    $("[data-note]").textContent = shown ? "Sample readers" : guest ? "Only readers with an account are on the board. It shows your name from the toss, never your email." : you?.on ? "" : "Your first runs put you on the board.";
    if (still) return;
    [...list.children].forEach((li, i) => {
      const was = old.get(li.dataset.key), runs = li.querySelector(".tiles, .total");
      if (first) { li.animate({ opacity: [0, 1], transform: ["translateY(26px)", "none"] }, { duration: 420, delay: 700 + (ROWS - i) * 90, easing: "ease-out", fill: "backwards" }); runs.querySelectorAll("i").forEach((t, k) => t.animate({ transform: ["perspective(200px) rotateX(-90deg)", "none"] }, { duration: 260, delay: 1000 + (ROWS - i) * 90 + k * 60, easing: "ease-out", fill: "backwards" })); return; }
      if (!li.dataset.key) return;
      if (!was) return void li.animate({ opacity: [0, 1] }, { duration: 500 });
      if (was.y !== li.offsetTop) li.animate({ transform: [`translateY(${was.y - li.offsetTop}px)`, "none"] }, { duration: 800, easing: "cubic-bezier(.3,1.2,.4,1)" });      // somebody has passed somebody
      if (was.runs !== runs.textContent.trim()) runs.animate({ transform: ["perspective(300px) rotateX(-90deg)", "none"] }, { duration: 420, easing: "ease-out" });
    });
  }
  const live = ok => { const l = $("[data-live]"), text = ok ? "Live" : "No signal"; l.classList.toggle("off", !ok); if (l.textContent !== text) l.textContent = text; };
  async function ask() {
    clearTimeout(timer); if (gone || shown) return;
    if (!document.hidden) try { const b = await game.api.leaders(game.api.user ? 0 : lifetime(state)); if (gone) return; draw(b); live(true); } catch { if (gone) return; live(false); if (!now) { draw({ top: [], you: null }); now = null; $("[data-note]").textContent = "The board isn't answering right now. Your runs are safe."; } }
    timer = setTimeout(ask, EVERY);
  }
  const wake = () => { if (!document.hidden) ask(); }; document.addEventListener("visibilitychange", wake);
  if (shown) { draw(sample.board); live(true); } else game.account?.saved?.() === false ? setTimeout(ask, 1500) : ask();      // their newest runs are on the way to the account
  return () => { gone = true; clearTimeout(timer); document.removeEventListener("visibilitychange", wake); };
}
