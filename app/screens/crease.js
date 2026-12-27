/* THE CREASE: where people read. OWNER: person 3. Picture: docs/screens/03-crease.png. Tasks: docs/5-MATCH.md
   WORKS NOW: one text size for the whole book, three papers, looking back, full screen, bars that fade while you read, one small warning for a page turned too fast, a leaf that turns in 3D, the live line asked for while they read, the twelfth man, and on a phone both pages under each other. Turns, scores, and asks for the stumps on a page ending in 0.
   IT IS A BOOK: a page as wide as a real one, straight edges on both sides, a first page with its title, a page stack that shows how far they are, and a corner to turn.
   TO READ BETTER, all behind Aa: paper, text size, three kinds of letters, the space between lines, and a guide for one line at a time. The screen stays awake, and a phone keeps the place on the page.
   Nothing here may move, make a sound or cover the text while someone is reading. */
const PAPER = {                                  // room is what is around the book, and say is the text on it
  day: { paper: "#FFFFFF", ink: "#0F2A1E", soft: "#4A6156", edge: "#0F2A1E", edge2: "#86A494", fold: "rgba(15,42,30,.09)", pen: "#0E5A3A", hot: "#C8162C", room: "#E3EDE7", say: "#0F2A1E", hush: "#4A6156" },
  evening: { paper: "#F4E6C8", ink: "#33260F", soft: "#6E5B38", edge: "#5B4A28", edge2: "#B8A37A", fold: "rgba(70,45,5,.16)", pen: "#7A3E0C", hot: "#B3142A", room: "#DDD3B8", say: "#33260F", hush: "#5E4E2F" },
  night: { paper: "#15231C", ink: "#D5DDD8", soft: "#94A79D", edge: "#5C7468", edge2: "#34473D", fold: "rgba(0,0,0,.4)", pen: "#8FD0AE", hot: "#FF7F8C", room: "#0C1611", say: "#D5DDD8", hush: "#94A79D" },
};
const FACE = { book: ["Book letters", "var(--book)"], plain: ["Plain letters", 'Geist,Anek,"Nirmala UI",sans-serif'], clear: ["Extra clear letters", "Atkinson,Geist,sans-serif"] };
const AIR = { snug: [[1.5, 1.42], 4], normal: [[1.72, 1.6, 1.5], 6], airy: [[2, 1.88], 8.5] };      // the line heights to try, and how far apart the lines are in its drawing
const BIG = 26, SMALL = 13, STEP = 2, EASY = 17, ROOMY = 25;          // text sizes: the biggest, the smallest, how much one press changes, the size from which the lines may come closer so that nothing scrolls, and the size a book starts with
const css = `
.crease{position:relative;height:100vh;overflow:hidden;display:flex;flex-direction:column;background:var(--room);color:var(--hush);font-size:17px;line-height:1.4}
.crease.still{cursor:none}.crease.still *{cursor:none!important}
.crease header,.crease footer{flex:none;display:flex;align-items:center;justify-content:space-between;gap:28px;padding:0 var(--side);transition:opacity .5s}
.crease.still header,.crease.still footer:not(:has(.note)){opacity:.33}.crease footer>*{transition:opacity .5s}.crease.still footer:has(.note)>:not(.middle){opacity:.33}
.crease header{height:70px;padding-top:6px}.crease header h1,.crease header>span{flex:1 1 0;min-width:0}.crease header>span{text-align:right}
.crease header h1{margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:600 20px/1.2 var(--title);letter-spacing:-.02em;color:var(--say)}
.crease footer{height:90px;padding-bottom:16px}
.crease .quick{position:absolute;left:0;right:0;bottom:2px;margin:0;text-align:center;font-size:15px;line-height:17px;color:var(--say);font-weight:600;opacity:0;visibility:hidden;transition:opacity .6s,visibility .6s}.crease .quick.on{opacity:1;visibility:visible;transition:none}
.crease button:not(.btn){border:0;background:none;padding:0;color:var(--say);display:flex;align-items:center;justify-content:center;gap:10px;min-width:44px;min-height:44px;white-space:nowrap}
.crease .middle{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:12px;line-height:1.15;text-align:center}
.crease .middle span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;padding-bottom:4px}
.crease .middle .btn{flex:none;max-width:190px;min-height:44px;max-height:52px;overflow:hidden;padding:4px 14px;font-size:16px;line-height:1.15}.crease .btn{background:none;color:var(--say);box-shadow:inset 0 0 0 2px var(--edge)}.crease .middle [aria-pressed=true]{background:var(--say);box-shadow:none;color:var(--room)}.crease .dots li{box-shadow:inset 0 0 0 2px var(--edge2)}.crease .dots .done{background:var(--pen);box-shadow:none;color:var(--paper)}.crease .dots .now{box-shadow:inset 0 0 0 3px var(--hot);color:var(--hot)}
.crease .tools{display:flex;align-items:center;gap:18px}.crease .tools>div{display:flex}
.crease [data-paper] i{width:26px;height:26px;border-radius:50%;border:2px solid var(--edge2)}.crease [data-paper][aria-pressed=true] i{box-shadow:0 0 0 3px var(--say)}
.crease button[data-size]{font-family:var(--book)}.crease :is(button[data-size],[data-back]):disabled{opacity:.35;cursor:default}
.crease .arrows{display:flex;gap:10px}.crease .arrows button{width:64px;min-height:48px;border-radius:6px;box-shadow:inset 0 0 0 2px var(--say)}.crease .arrows [data-back]{box-shadow:inset 0 0 0 2px var(--edge2)}.crease [data-back] svg{transform:scaleX(-1)}
.crease .told{display:grid;gap:3px;max-width:560px}.crease .told span{-webkit-line-clamp:2;padding-bottom:0}.crease .told span{color:var(--say);font-weight:600}.crease .told:not(:has(small)) span{color:inherit;font-weight:400}.crease .told small{font-size:14.5px;line-height:1.25}
.crease main{flex:1;min-height:0;display:flex;justify-content:center;padding:0 56px}
.crease article{position:relative;width:min(100%,1320px,max(1090px,(100vh - 160px)*1.5));display:flex;background:var(--paper);color:var(--on-paper);border-radius:5px;box-shadow:0 0 0 2px var(--edge),0 7px 0 0 var(--paper),0 7px 0 2px var(--edge2),0 13px 0 0 var(--paper),0 13px 0 2px var(--edge2)}
.crease section{isolation:isolate;position:relative;--out:66px;--in:56px;flex:1 1 0;min-width:0;display:flex;flex-direction:column;padding:34px var(--in) 30px var(--out);background:linear-gradient(90deg,rgba(0,0,0,0) 88%,var(--fold))}
.crease section+section{padding:34px var(--out) 30px var(--in);background:linear-gradient(270deg,rgba(0,0,0,0) 88%,var(--fold))}
.crease .leaf{z-index:3;position:absolute;inset:0 0 0 50%;transform-origin:0 50%;transform-style:preserve-3d}.crease .leaf section{position:absolute;inset:0;background-color:var(--paper);backface-visibility:hidden}.crease .leaf section:first-child{transform:rotateY(180deg)}
.crease .top{position:relative;z-index:1;flex:none;height:38px;display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:26px;font-family:var(--book);color:var(--soft);white-space:nowrap}
.crease .top b{flex:none;font-weight:400;font-size:27px}.crease .no svg{background:var(--paper);border-radius:50%;box-shadow:0 0 0 3px var(--paper)}.crease .top .no{color:var(--on-paper)}.crease .no span{position:relative;margin-left:1px}.crease .no span{color:var(--hot);font-weight:600}.crease .no svg{position:absolute;left:50%;top:100%;transform:translateX(-50%)}
.crease .top em{flex:1;min-width:0;text-align:center;font-size:16px;overflow:hidden;text-overflow:ellipsis;font-style:normal}.crease .top::before,.crease .top::after{content:"";width:34px;flex:none}.crease section:not(.r)>.top::before,.crease .r>.top::after{display:none}.crease .top:has(.tag)::after{display:none}.crease .tag{flex:none;margin-right:auto;border:2px solid currentColor;border-radius:6px;padding:1px 9px;font:600 15px/1.4 var(--ui)}
.crease .top{border-bottom:1.2px solid var(--edge2)}.crease [data-aa]{font:600 19px/1 var(--book)!important}.crease [data-aa][aria-expanded=true]{text-decoration:underline;text-underline-offset:6px}
.crease .text{position:relative;z-index:1;font-family:var(--face,var(--book));font-size:var(--size);line-height:var(--line);text-align:justify;hyphens:auto;hyphenate-limit-chars:7 3 3;font-kerning:normal;font-variant-numeric:oldstyle-nums}.crease .text p{margin:0;text-indent:1.4em}.crease .text p.first{text-indent:0}
.crease.ragged .text{text-align:left}.crease .text:is(:lang(ta),:lang(te),:lang(ml),:lang(kn)){text-align:left}.crease .text:lang(mr){--book:Literata,"Kitab Marathi",Georgia,serif}      /* these words are long, and straight edges would tear holes in the lines */
.crease .text.open:lang(en) p.first::first-letter{-webkit-initial-letter:3;initial-letter:3;margin-right:.09em;font-weight:400}
.crease .title{position:relative;z-index:1;flex:none;display:grid;justify-items:center;gap:4px;padding:0 0 22px;text-align:center;font-family:var(--book);color:var(--on-paper)}.crease .title b{font-weight:400;font-size:34px;line-height:1.2}.crease .title span{font-size:16px;color:var(--soft)}.crease .title i{display:block;width:44px;border-top:1.2px solid var(--edge2);margin-top:9px}.crease .title.plain svg{display:none}
.crease .end{position:relative;z-index:1;flex:none;display:grid;justify-items:center;padding:22px 0 4px;color:var(--soft)}
.crease .foot{position:relative;z-index:1;flex:none;height:22px;margin-top:10px;font:400 14.5px/22px var(--book);color:var(--soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.crease .r>.foot{padding-right:34px}.crease section:has(.note)>.foot{visibility:hidden}
.crease .stack{position:absolute;top:4px;bottom:3px;background:repeating-linear-gradient(90deg,var(--edge2) 0 1.4px,var(--paper) 1.4px 4px);border:1.4px solid var(--edge);pointer-events:none}.crease .stack.l{right:100%;border-right:0;border-radius:4px 0 0 4px}.crease .stack.r{left:100%;border-left:0;border-radius:0 4px 4px 0}
.crease button.corner{position:absolute!important;z-index:2;right:0;bottom:0;width:52px;height:52px;min-width:0!important}.crease .corner svg{position:absolute;right:0;bottom:0;display:block}
.crease .guide{position:absolute;z-index:0;left:calc(var(--in) - 14px);right:calc(var(--in) - 14px);border-radius:5px;background:var(--edge2);opacity:.26;pointer-events:none}.crease section:not(.r) .guide{left:calc(var(--out) - 14px)}.crease .r .guide{right:calc(var(--out) - 14px)}
.crease .set{display:none;align-items:center;justify-content:center;gap:0 22px;flex:1}.crease .set>div{display:flex}.crease.aa .set{display:flex}.crease .set button:not(.word){min-width:42px}.crease .set [data-face]{font-size:21px}.crease .set [data-guide][aria-pressed=true]{text-decoration:underline;text-decoration-thickness:2.4px;text-underline-offset:7px}.crease .set :is([data-face],[data-air])[aria-pressed=true]{box-shadow:inset 0 -2.4px 0 var(--say)}.crease .set [data-face=book]{font-family:var(--book)}.crease .set [data-face=plain]{font-family:Geist,Anek,sans-serif}.crease .set [data-face=clear]{font-family:Atkinson,sans-serif}.crease .word{font-size:16px}
.crease [data-text]{flex:1;min-height:0;overflow:auto}
.crease header,.crease footer,.crease .top{user-select:none}.crease .text ::selection,.crease .text::selection{background:var(--edge2);color:var(--on-paper)}
.crease button.help{position:absolute;left:50%;transform:translate(-50%,-50%);width:82px;padding:6px 3px;border-radius:9px;background:var(--pen);color:var(--paper);font:600 14px/1.15 var(--ui);white-space:normal}
.crease .note{color:var(--pen);font:400 17px/1.35 var(--book);user-select:text}.crease .note b{font:600 .94em/1.35 var(--ui);margin-right:12px}.crease section .note{position:absolute;left:var(--out);right:var(--in);bottom:12px}.crease section+section .note{left:var(--in);right:var(--out)}
.crease .middle .note{color:var(--pen);font-size:15px;line-height:1.2;text-align:left}.crease .middle:has(.note)>:not(.note){display:none}
.crease .ruler{position:absolute;left:0;top:0;visibility:hidden}
@media (max-height:760px),(max-width:1340px){.crease footer{gap:18px}.crease .tools{gap:10px}.crease .middle{font-size:15px;line-height:1.15;gap:10px}.crease .middle .btn{max-width:136px;padding:4px 8px;font-size:15px}}
@media (max-height:760px) and (min-width:821px) {.crease header{height:54px;padding-top:0}.crease footer{height:88px;padding-top:15px;padding-bottom:18px}.crease .middle .btn{min-height:44px;max-height:48px}.crease section{--out:56px;--in:44px;padding-top:20px;padding-bottom:16px}.crease section+section{padding-top:20px;padding-bottom:16px}.crease .top{margin-bottom:12px}.crease article{width:min(100%,1190px)}.crease .foot{display:none}}
.crease.aa .middle{display:none}
@media (max-width:820px),(max-height:480px){.crease.aa .middle{display:flex}#screen>.crease{min-height:0;height:100dvh}.crease header{height:54px;padding-top:0}.crease header>div{zoom:.74!important}.crease header>span{display:none}
.crease main{padding:0 14px}.crease article{display:block;overflow-y:auto;overscroll-behavior:contain}.crease section,.crease section+section{padding:14px 20px;background:none}.crease .top{order:-2;height:42px;margin-bottom:18px}.crease section+section{padding-top:26px}.crease .stack,.crease .corner{display:none!important}.crease section:not(.r)>.foot{display:none}.crease .r>.foot{padding:0;text-align:center;margin-top:26px}.crease .title{padding-bottom:22px;order:-1}.crease .title b{font-size:30px}.crease .guide,.crease section .guide{left:8px!important;right:8px!important}
.crease article::after{content:"";display:block;position:sticky;z-index:2;bottom:0;height:40px;background:linear-gradient(transparent,var(--paper));pointer-events:none}.crease [data-text]{flex:none;overflow:visible;overflow-wrap:break-word}
.crease section .note{position:static;order:-1;margin-bottom:18px}
.crease footer{height:auto;flex-wrap:wrap;gap:0 12px;padding:22px var(--side) calc(10px + env(safe-area-inset-bottom))}.crease .tools{display:contents}
.crease .text:not(:lang(en)){text-align:left}.crease .text.open:lang(en) p.first::first-letter{-webkit-initial-letter:2;initial-letter:2}.crease .set .word{flex:1 0 40%;justify-content:flex-start!important}.crease.aa .set{order:-1;flex:1 0 100%;flex-wrap:wrap;justify-content:space-between;gap:0 10px;border-top:1.2px solid var(--edge2);margin-top:6px}.crease .arrows{margin-left:auto}
.crease [data-leave] kbd{display:none}
.crease .middle{order:-2;flex:1 0 100%;flex-wrap:wrap;gap:6px 10px}.crease .middle>.told{flex:1 0 100%;max-width:none;text-wrap:balance}.crease .middle:has(small){padding-bottom:10px}.crease .middle .btn{max-width:calc(50% - 5px)}.crease .middle:has(.help)>:not(.help){display:none}.crease .middle button.help{position:static;transform:none;width:auto;padding:4px 18px;font-size:15px}.crease .quick{font-size:13px}}`;

/* These outlive the screen, because it is built again for every page. */
let spent = { page: "", ms: 0 };                // time already spent on this page, so that a talk with the umpire doesn't start it again
let fitted = { key: "", lines: {} };            // which text sizes fit every leaf of this book in this window, and the line height for each: { 21: 1.74 }
let asked = { key: "", soon: null };           // the live line for this page. Each one costs money, so coming back to the page doesn't ask again
let lit = "day";                                // the paper to go back to when N turns the night off

export default function crease(el, game) {
  const { rules, art, state } = game, leaf = game.leaf;
  if (!leaf) { el.innerHTML = `<div style="display:grid;place-content:center;gap:20px;justify-items:center;text-align:center;padding:40px"><h1 class="big">The next over is still being prepared</h1><button type="button" class="btn">Back to the pavilion</button></div>`; el.querySelector("button").onclick = () => game.go("home"); return; }
  const page = leaf.page, here = game.inn.i, to = page + 2, q = leaf.next?.ask ? leaf.next : null, mark = rules.toMark(game.inn, game.book);
  const id = `${state.current} ${page}`, opened = Date.now() - (spent.page === id ? spent.ms : 0);
  const next = rules.isWicketBall(page) ? "Wicket ball. The umpire will ask about three things." : q ? "Guess what comes next: " + q.ask : leaf.next ? "Next ball: " + game.lines.balls[leaf.next.ball] : "Last ball of the innings.";
  const run = rules.runsFor(page), key = [id, game.inn.no, game.inn.runs, state.box, state.lang].join(" ");
  if (run && !game.quiet && asked.key !== key) asked = { key, soon: game.api.line({ ...game.ctx(), hit: run, runs: game.inn.runs + run, read: rules.textOf(leaf) }).catch(() => null) };      // no key, or not good enough: the prepared line plays
  const soon = run ? asked.soon : null;
  const latin = /^en/.test(game.book.lang), lang = latin ? "en" : game.book.lang;      // browsers know where to break an English word only when it is called "en"
  const minutes = list => Math.round(list.reduce((n, l) => n + rules.textOf(l).length, 0) / 1000 * 2) / 2, about = m => (m < 1 ? "half a minute" : m < 1.5 ? "a minute" : `${Math.round(m)} minutes`);      // a calm reader, about 180 words a minute
  let at = here, warned = false, turned = false, gone = false, idle = 0, quick = 0, size = state.size, mouse = "";

  el.innerHTML = `<style>${css}</style>
  <div class="crease">
    <header>
      <h1>${art.esc(state.name || "Batter")} ${game.inn.runs}*</h1>
      <div style="zoom:.86">${art.dots(game)}</div>
      <span>${mark ? `${mark.left} more for your ${mark.mark === 50 ? "fifty" : mark.mark}` : ""}</span>
    </header>
    <main><article></article></main>
    <footer>
      <button type="button" data-leave><kbd>B</kbd> I want to stop</button>
      <div class="middle"><div class="told"><span data-next></span>${q ? `<small data-prize></small>` : ""}</div>${q ? q.options.map((o, k) => `<button type="button" class="btn" data-pick="${k}" title="${art.esc(o)}" aria-pressed="${game.inn.guess[to] === k}">${art.esc(o)}</button>`).join("") : ""}</div>
      <div class="set">
        <div role="group" aria-label="Paper">${Object.keys(PAPER).map(k => `<button type="button" data-paper="${k}" aria-label="${k[0].toUpperCase() + k.slice(1)} paper" title="${k === "night" ? "Night, or press N" : k[0].toUpperCase() + k.slice(1)}"><i style="background:${PAPER[k].paper}"></i></button>`).join("")}</div>
        <div role="group" aria-label="Text size"><button type="button" data-size="-1" aria-label="Smaller text" title="Smaller, or press -">A</button><button type="button" data-size="1" aria-label="Bigger text" title="Bigger, or press +" style="font-size:27px">A</button></div>
        <div role="group" aria-label="Letters">${Object.entries(FACE).filter(([k]) => k !== "clear" || latin).map(([k, [name]]) => `<button type="button" data-face="${k}" aria-label="${name}" title="${name}">Ag</button>`).join("")}</div>
        <div role="group" aria-label="Space between lines">${Object.entries(AIR).map(([k, [, gap]]) => `<button type="button" data-air="${k}" aria-label="${k[0].toUpperCase() + k.slice(1)} lines" title="${k[0].toUpperCase() + k.slice(1)} lines"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 ${12 - gap}H21M3 12H21M3 ${12 + gap}H21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>`).join("")}</div>
        <button type="button" class="word" data-guide title="Or press G. The up and down arrows move it">Line guide</button>
      </div>
      <div class="tools">
        <button type="button" data-aa aria-expanded="false" aria-label="Paper, letters and other help with reading" title="Help with reading">Aa</button>
        <div class="arrows"><button type="button" data-back aria-label="Page before" title="Page before, or the left arrow key">${art.arrow}</button><button type="button" data-turn aria-label="Turn the page" title="Turn the page, or the right arrow key or Space">${art.arrow}</button></div>
      </div>
    </footer>
    <p class="quick" role="status"></p>
  </div>`;
  const small = matchMedia("(max-width:820px),(max-height:480px)");      // a phone, upright or sideways: the two pages stand under each other, and the reader scrolls
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; import("./cheer.js").catch(() => {});      // so the stadium is there the moment the leaf lands
  const $ = s => el.querySelector(s), root = $(".crease"), article = $("article");

  /* ---------- the two pages ---------- */
  const paras = (l, side) => l[side].map((t, k) => `<p${!k && (side === "left" || l.on?.includes("right")) ? ' class="first"' : ""}>${art.esc(t)}</p>`).join("");
  const UNDER = art.ball(9);                     // the digit that counts is red, and a small ball lies under it
  function sides(l, old) {                      // the left and the right side of a leaf. With no leaf (the book has ended), two empty sides
if (!l) return ["<section></section>", '<section class="r"></section>']; const no = String(l.page), k = game.book.pages.indexOf(l), first = !k, last = k === game.book.pages.length - 1 && !game.book.more;
    const today = game.book.pages.slice(here, here + Math.max(0, game.inn.target - game.inn.today)), foot = s => `<div class="foot">${old ? "" : s}</div>`, text = `data-text lang="${art.esc(lang)}"`;
    return [`<section><div class="top"><b class="no">${no.slice(0, -1)}<span>${no.at(-1)}${old ? "" : UNDER}</span></b>${old ? `<span class="tag">Already read</span>` : ""}<em>${art.esc(game.book.title)}</em></div>${first ? `<div class="title">${art.sign(game.book, 46)}<b>${art.esc(game.book.title)}</b><span>${art.esc(game.book.author)}</span><i></i></div>` : ""}<div class="text${first ? " open" : ""}" ${text}>${paras(l, "left")}</div>${foot(`About ${about(minutes([l]))} for these two pages`)}</section>`,
      `<section class="r"><div class="top"><em>${art.esc(game.book.author)}</em><b>${l.page + 1}</b></div><div class="text" ${text}>${paras(l, "right")}</div>${last ? `<div class="end"><svg width="42" height="40" viewBox="0 0 42 40" aria-hidden="true"><path d="M9 38V8M21 38V8M33 38V8M8 4.500H20M22 4.500H34M2 38H40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></div>` : ""}${foot(game.quiet ? `Page ${l.page} of ${game.book.pages.at(-1).page + 1}` : today.length ? `About ${about(minutes(today))} to the end of today's play` : "Today's play is done")}</section>`];
  }
  function draw() {
    const old = at < here; const all = Math.max(1, game.book.pages.length - 1), stack = (side, n) => (n ? `<div class="stack ${side}" style="width:${3 + n * 4}px"></div>` : "");
    article.innerHTML = sides(game.book.pages[at], old).join("") + stack("l", Math.ceil(at / all * 5)) + stack("r", Math.ceil((all - at) / all * 5)) + `<button type="button" class="corner" data-corner tabindex="-1" aria-hidden="true" title="Turn the page"><svg width="40" height="40" viewBox="0 0 40 40"><path d="M41 -1V41H-1Z" fill="var(--room)"/><path d="M40 0L0 40Q4 22 2 6Q20 6 40 0Z" fill="var(--paper)" stroke="var(--edge)" stroke-width="1.600" stroke-linejoin="round"/></svg></button>`; article.scrollTop = 0; $("[data-corner]").onclick = turn;
    root.classList.toggle("old", old); $("[data-back]").disabled = !at;
    $("[data-next]").textContent = old ? "You are looking back. It costs nothing." : next;
    prize(old);
    el.querySelectorAll("[data-pick]").forEach(b => { b.hidden = old; });
  }
  /* why we ask, and what they get for it */
  function prize(old = at < here) { const p = $("[data-prize]"), mine = game.inn.guess[to]; if (!p) return; p.hidden = old; p.textContent = mine === undefined ? "Right: the next wicket ball can't get you out. Wrong: you lose nothing." : `You guessed "${q.options[mine]}". Read the next page to find out.`; }

  /* ---------- the text size: the same on every page of a book ---------- */
  /* Lays out the whole book once, out of sight, keeps the fullest sides, and finds the line height that lets them fit at each size. */
  function measure(w, h) {
    const ruler = document.createElement("div"), lines = {}, set = (px, line) => { ruler.style.setProperty("--size", px + "px"); ruler.style.setProperty("--line", line); };
    ruler.className = "ruler text"; ruler.lang = lang; ruler.style.width = w + "px"; set(21, 1.74);
    ruler.innerHTML = game.book.pages.map((l, k) => `<div class="text${k ? "" : " open"}">${paras(l, "left")}</div><div>${paras(l, "right")}</div>`).join(""); root.append(ruler);
    const fullest = [...ruler.children].map(n => [n.offsetHeight, n]).sort((a, b) => b[0] - a[0]).slice(0, 12).map(x => x[1]); ruler.replaceChildren(...fullest);
    for (let px = BIG; px >= SMALL; px--) for (const line of px > EASY ? AIR[state.air][0] : [...AIR[state.air][0], 1.6, 1.5, 1.42]) { set(px, line); if (fullest.every(n => n.offsetHeight < h)) { lines[px] = line; break; } }
    ruler.remove(); return lines;
  }
  function fit() {
    root.style.setProperty("--face", FACE[state.face][1]); const title = $(".title"); if (title) title.hidden = true; const box = $("[data-text]"), high = small.matches ? Infinity : box.clientHeight, key = [state.current, game.book.pages.length, box.clientWidth, high, state.face, state.air].join(" ");
    if (fitted.key !== key) fitted = { key, lines: measure(box.clientWidth, high) };
    const biggest = Math.max(SMALL, ...Object.keys(fitted.lines)); size = Math.min(state.sized ? state.size : small.matches ? 21 : ROOMY, biggest);
    root.style.setProperty("--size", size + "px"); root.style.setProperty("--line", fitted.lines[size] || 1.42); root.classList.toggle("ragged", box.clientWidth / size < 17);      // with so few words in a line, straight edges would tear holes
    $("[data-size='1']").disabled = size >= biggest; $("[data-size='-1']").disabled = size <= SMALL;
    const over = () => [...el.querySelectorAll("[data-text]")].some(n => n.scrollHeight > n.clientHeight + 1);
    if (title) { title.hidden = false; title.classList.remove("plain"); const full = () => over() || (game.book.so_far && title.nextElementSibling.lastElementChild.getBoundingClientRect().bottom > title.nextElementSibling.getBoundingClientRect().bottom - 58); if (!small.matches && full()) { title.classList.add("plain"); if (full()) title.hidden = true; } } const end = $(".end"); if (end) { end.hidden = false; if (!small.matches && over()) end.hidden = true; }      // only where the words leave room
    lines();
  }
  function resize(by) { const px = Math.max(SMALL, Math.min(size + by * STEP, Math.max(SMALL, ...Object.keys(fitted.lines)))); if (px === size) return; state.size = px; state.sized = true; game.save(); fit(); }

  /* ---------- the letters, the space between lines, and the guide ---------- */
  async function type(what, name) { state[what] = name; game.save(); marks(); if (what === "face") await document.fonts.load(`21px ${FACE[name][1].split(",")[0].replace("var(--book)", "Literata")}`, rules.textOf(leaf).slice(0, 40)).catch(() => {}); if (!gone) { fitted.key = ""; fit(); } }
  function marks() { for (const k of ["face", "air"]) el.querySelectorAll(`[data-${k}]`).forEach(b => b.setAttribute("aria-pressed", b.dataset[k] === state[k])); $("[data-guide]").setAttribute("aria-pressed", state.guide); }
  /* The guide is a soft band behind one line. It goes where the reader points or taps, and the up and down arrows move it. It never moves by itself. */
  let rows = [], row = 0;
  function lines() {
    rows = []; el.querySelector(".guide")?.remove(); if (!state.guide) return;
    for (const box of el.querySelectorAll("[data-text]")) for (const p of box.children) { const r = document.createRange(), top = box.parentElement.getBoundingClientRect().top; r.selectNodeContents(p); if (latin && p.matches(".open > .first")) r.setStart(p.firstChild, 2); for (const q of r.getClientRects()) { const y = q.top - top, l = rows.at(-1); if (l?.side === box.parentElement && Math.abs(l.y - y) < q.height * .6) l.h = Math.max(l.h, q.height); else rows.push({ side: box.parentElement, y, h: q.height }); } }
    row = Math.min(row, rows.length - 1); band();
  }
  function band(to = row) { if (!rows[to]) return; row = to; const g = el.querySelector(".guide") || Object.assign(document.createElement("div"), { className: "guide" }), l = rows[to], more = 4; if (g.parentElement !== l.side) l.side.append(g); g.style.top = l.y - more + "px"; g.style.height = l.h + 2 * more + "px"; if (small.matches) { const y = l.side.offsetTop + l.y; if (y < article.scrollTop + 20 || y > article.scrollTop + article.clientHeight - 90) article.scrollTop = y - 60; } }
  function point(e) { if (!state.guide || !rows.length) return; const side = e.target.closest?.(".crease section"); if (!side) return; const y = e.clientY - side.getBoundingClientRect().top, k = rows.findIndex(l => l.side === side && y >= l.y - 8 && y <= l.y + l.h + 8); if (k >= 0 && k !== row) band(k); }
  function guide() { state.guide = !state.guide; row = 0; game.save(); marks(); lines(); }

  /* ---------- the paper ---------- */
  function paper(name) {
    if (!PAPER[name]) name = "day"; if (name !== "night") lit = name;
    const { ink, ...rest } = PAPER[name]; root.style.setProperty("--on-paper", ink); for (const [k, v] of Object.entries(rest)) root.style.setProperty("--" + k, v);
    el.querySelectorAll("[data-paper]").forEach(b => b.setAttribute("aria-pressed", b.dataset.paper === name));
    if (state.paper !== name) { state.paper = name; game.save(); }
  }

  /* ---------- the twelfth man: select a word or a line, and he writes what it means at the foot of the page ---------- */
  let helpTimer = 0, asking = 0; const HELP = 300;      // the most letters he explains at once
  function noHelp() { clearTimeout(helpTimer); el.querySelector(".help")?.remove(); }
  function wipe() { el.querySelectorAll(small.matches ? ".middle .note" : ".note").forEach(n => n.remove()); }      // on a phone "So far" stands above the text, and the text must not jump
  function noNote() { asking++; noHelp(); wipe(); }
  /* The button stands in the fold between the pages, as high as the words, so that it covers nothing. A phone has no fold, so there it stands in the bar. */
  function offer() {
    noHelp(); const s = getSelection(), words = s.toString().replace(/\s+/g, " ").trim(), side = s.anchorNode?.parentElement?.closest("[data-text]");
    if (turned || !words || !side || !article.contains(side) || !(side.contains(s.focusNode) || side.textContent.includes(words))) return; if (!small.matches) aa(false);      // three clicks on a last paragraph end just outside it
    const r = s.getRangeAt(0).cloneRange(); if (!side.contains(r.endContainer)) r.setEnd(side, side.childNodes.length);
    const box = r.getBoundingClientRect(), page = article.getBoundingClientRect(), b = document.createElement("button");
    b.type = "button"; b.className = "help"; b.textContent = "What does this mean?"; b.style.top = Math.max(34, Math.min(page.height - 34, (box.top + box.bottom) / 2 - page.top)) + "px";
    b.onpointerdown = b.onmousedown = e => e.preventDefault();      // or the click would take the selection away
    b.onclick = () => explain(words.length > HELP ? words.slice(0, HELP).replace(/\s\S*$/, "") : words, side.parentElement); (small.matches ? $(".middle") : article).append(b);
  }
  const picked = () => { clearTimeout(helpTimer); if (getSelection().isCollapsed) noHelp(); else helpTimer = setTimeout(offer, 250); };
  async function explain(words, side) {
    noNote(); const mine = asking, name = words.length > 34 ? words.slice(0, 30).trim() + "..." : words, own = game.book.lang === state.lang; note(side, "", "On his way");
    let text; try { ({ text } = await game.api.meaning({ ...game.ctx(), lang: own ? (state.lang === "hi-IN" ? "en-IN" : "hi-IN") : state.lang, read: words })); } catch (e) { console.warn(e); }      // the same language would explain nothing
    if (gone || mine !== asking) return; text ? note(side, name + ": ", text) : note(side, "", "The twelfth man didn't hear you. Try again.");
  }
  /* At the foot of this page if there is room under the text, or of the other page, or else in the dark bar. Never over the text. */
  function note(side, name, text, who = "Twelfth man") {
    wipe(); if (who !== "So far" && !small.matches) aa(false);      // his answer may need the bar
    const n = document.createElement("div"), sides = [...article.querySelectorAll("section")]; n.className = "note"; n.setAttribute("role", "status"); n.innerHTML = `<b>${who}</b>${art.esc(name + text)}`;
    if (small.matches) return (who === "So far" ? sides[0] : $(".middle")).append(n);      // the foot of the page may be out of sight
    for (const s of [side, ...sides.filter(x => x !== side)]) {
      s.append(n); const end = s.querySelector("[data-text]").lastElementChild?.getBoundingClientRect().bottom || 0;
      for (const px of [17, 16, 15]) { n.style.fontSize = px + "px"; if (n.getBoundingClientRect().top >= end + 6) return; }
    }
    n.style.fontSize = ""; $(".middle").append(n); for (let px = 15; px > 11 && n.offsetHeight > $("footer").clientHeight - 24; px--) n.style.fontSize = px - 1 + "px";
  }

  /* A book can start in the middle of its story. What happened before stands at the foot of its first page. */
  function before() { if (!here && at === here && game.book.so_far && !article.querySelector(".note")) note($("section"), "", game.book.so_far, "So far"); lines(); }

  /* ---------- it gets out of the way: two seconds without a movement ---------- */
  function wake() { clearTimeout(idle); root.classList.remove("still"); idle = setTimeout(() => { if (at === here) root.classList.add("still"); }, 2000); }
  function aa(on) { $("[data-aa]").setAttribute("aria-expanded", on); root.classList.toggle("aa", on); }
  const moved = e => { point(e); const now = e.screenX + " " + e.screenY; if (now !== mouse) { mouse = now; wake(); } };      // browsers also send this when only the pointer's shape changed

  /* ---------- what the reader does ---------- */
  /* its own line under the bar, for five seconds. It covers nothing and moves nothing. */
  function warn() { warned = true; const p = $(".quick"); p.textContent = "That was quick. Read it, or turn again for no run."; p.classList.add("on"); quick = setTimeout(calmDown, 5000); }
  function calmDown() { clearTimeout(quick); $(".quick").classList.remove("on"); }
  function look(k) { if (k < 0 || k > here || k === at) return; at = k; calmDown(); noNote(); draw(); before(); wake(); }
  /* Turns the leaf in a third of a second, with the next one already under it. The score has been saved before this starts. */
  function flip() {
    noNote(); let move; if (!calm) game.sound.play("page"); if (calm || small.matches) move = article.animate({ opacity: [1, 0] }, { duration: 200, fill: "forwards" });
    else {
      const [left, right] = sides(game.book.pages[here + 1]), front = $("article > .r"); article.style.perspective = "2600px";
      front.insertAdjacentHTML("afterend", right + `<div class="leaf">${left}</div>`); const leafNode = $(".leaf"); leafNode.append(front);
      move = leafNode.animate({ transform: ["rotateY(0deg)", "rotateY(-180deg)"] }, { duration: 340, easing: "cubic-bezier(.45,.05,.5,.95)", fill: "forwards" });
    }
    return Promise.race([move.finished, new Promise(r => setTimeout(r, 700))]).catch(() => {});
  }
  function turn() {
    if (turned) return;                         // the next screen is still loading: a second press must not play the next page
    if (at < here) return look(at + 1);         // they were looking back: one page forward again
    const fast = rules.tooFast(leaf, Date.now() - opened);
    if (fast && !warned) return warn();
    turned = true; game.api.log("page", page); if (game.quiet) { game.play(rules.isWicketBall(page) ? "badLight" : "turn"); return game.go(game.inn.done ? "finish" : "crease"); }
    const what = game.play("turn", { fast });
    if (what.kind === "wicket_ball") return game.go("wicket", { page });
    calmDown(); flip().then(() => { if (!gone) game.go("cheer", { ...what, line: leaf.line, soon }); });
  }
  const leave = () => turned || (rules.dayDone(game.inn) ? game.go("stumps") : game.go("umpire"));
  const full = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch(() => {});

  $("[data-aa]").onclick = () => aa(!root.classList.contains("aa")); $("[data-guide]").onclick = guide; for (const k of ["face", "air"]) el.querySelectorAll(`[data-${k}]`).forEach(b => { b.onclick = () => type(k, b.dataset[k]); }); $("[data-back]").onclick = () => look(at - 1);      // on a phone these stay out of the way until they are asked for
  $("[data-turn]").onclick = turn; $("[data-leave]").onclick = leave;
  el.querySelectorAll("[data-paper]").forEach(b => { b.onclick = () => paper(b.dataset.paper); });
  el.querySelectorAll("[data-size]").forEach(b => { b.onclick = () => resize(+b.dataset.size); });
  el.querySelectorAll("[data-pick]").forEach(b => { b.onclick = () => { if (turned) return; game.play("guess", to, +b.dataset.pick); el.querySelectorAll("[data-pick]").forEach(x => x.setAttribute("aria-pressed", x === b)); prize(); }; });
  $("footer").addEventListener("click", e => { if (e.detail) document.activeElement?.blur(); });      // after a mouse click, Space turns the page again and doesn't press the same button

  const KEYS = { arrowright: turn, " ": turn, arrowleft: () => look(at - 1), arrowup: () => state.guide && band(row - 1), arrowdown: () => state.guide && band(row + 1), g: guide, b: leave, f: full, n: () => paper(state.paper === "night" ? lit : "night"), "+": () => resize(1), "=": () => resize(1), "-": () => resize(-1), _: () => resize(-1) };
  const keys = e => {
    const k = e.key.toLowerCase(); if (e.ctrlKey || e.metaKey || e.altKey || (e.shiftKey && k.startsWith("arrow")) || !Object.hasOwn(KEYS, k) || (k === " " && e.target.tagName === "BUTTON") || (/^arrow(up|down)$/.test(k) && !state.guide)) return;
    e.preventDefault(); if ((e.repeat && !/^arrow(up|down)$/.test(k)) || turned) return;   // a key held down is one press, or it would run through pages nobody has read
    wake(); KEYS[k]();
  };
  const listen = { keydown: keys, resize: () => { noNote(); fit(); before(); }, pointermove: moved, pointerdown: e => { point(e); wake(); }, focusin: wake };
  for (const [name, f] of Object.entries(listen)) addEventListener(name, f);

  document.addEventListener("selectionchange", picked);
  /* a phone goes dark after half a minute without a touch, and a page takes longer */
  let awake; const stay = () => { if (document.visibilityState === "visible") navigator.wakeLock?.request("screen").then(l => { if (gone) l.release(); else awake = l; }, () => {}); }; stay(); document.addEventListener("visibilitychange", stay);
  if (!FACE[state.face] || (state.face === "clear" && !latin)) state.face = "book"; if (!AIR[state.air]) state.air = "normal"; marks();
  paper(state.paper); draw(); fit(); before(); wake(); if (small.matches && spent.page === id) article.scrollTop = spent.y || 0;      // back from the umpire, at the same line
  if (document.fonts.status === "loading") {    // only the first time: measure again with the real letters, and show the text when it has its final size
    article.style.visibility = "hidden"; const show = () => { if (gone) return; fitted.key = ""; fit(); before(); article.style.visibility = ""; };
    Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))]).then(show); document.fonts.ready.then(show);
  }
  return () => { gone = true; spent = { page: id, ms: turned ? 0 : Date.now() - opened, y: article.scrollTop }; awake?.release().catch(() => {}); document.removeEventListener("visibilitychange", stay); clearTimeout(idle); clearTimeout(quick); clearTimeout(helpTimer); document.removeEventListener("selectionchange", picked); for (const [name, f] of Object.entries(listen)) removeEventListener(name, f); };
}
