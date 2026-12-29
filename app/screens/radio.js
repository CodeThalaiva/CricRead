/* YOUR INNINGS ON RADIO, after the last page. The locked look: docs/screens/13-radio.png
   The host of the night opens the show, then come the biggest shots from the beginning, the middle and the end of the book, called and told by the commentator with his friend next to him, and the host says goodbye. Sarvam tells those pages again for this show, and only the words of the page are given to it, so nothing is made up here.
   The record: one line for every scoring page, in the order they were read. White is what plays now. */
const RED = "#E0263F", LIGHT = "#7FB39A", INK = "#07301F";
const css = `
.reel{display:flex;flex-direction:column;min-height:100vh;min-height:100dvh}.reel main{flex:1;display:flex;flex-wrap:wrap;align-items:center;gap:20px 72px;padding:3.4vh var(--side)}
.reel .left{flex:1 1 440px;min-width:0;max-width:560px}.reel .left>*{margin:0}.reel h1{font:450 min(6vw,10vh,78px)/.96 var(--title);letter-spacing:-.03em}.reel .soft{color:var(--ink-soft)}.reel .left>.soft{margin-top:1.6vh;font-size:18px}
.reel .left ol{list-style:none;margin:1.8vh 0;padding:0}.reel li{position:relative}.reel li:not(:last-child)::before{content:"";position:absolute;left:14px;top:50%;height:100%;border-left:2.4px solid var(--quiet)}.reel li.done:not(:last-child)::before{border-color:var(--ball)}
.reel li button{position:relative;display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:0 16px;align-items:center;width:100%;min-height:max(44px,6.8vh);padding:3px 0;border:0;background:none;color:inherit;text-align:left}.reel li i{justify-self:center;width:18px;height:18px;border:2.2px solid var(--quiet);border-radius:50%;background:var(--bg)}.reel li.done i,.reel li.now i{border-color:var(--ball);background:var(--ball)}.reel li.now i{width:28px;height:28px;display:grid;place-items:center}.reel li.now i::after{content:"";border:solid transparent;border-width:5px 0 5px 9px;border-left-color:#fff;margin-left:3px}
.reel li b{display:block;font-weight:500;font-size:19px;line-height:1.25}.reel li.now b{font-weight:600}.reel li small{display:block;font-size:15.5px;line-height:1.3;color:var(--ink-soft);overflow-wrap:anywhere}.reel time{font-size:15.5px;color:var(--ink-soft);font-variant-numeric:tabular-nums}
.reel .go{display:flex;flex-wrap:wrap;align-items:center;gap:10px 24px}.reel .go .btn{min-width:150px}
.reel .right{flex:1 1 380px;min-width:0;display:grid;justify-items:center;gap:1.6vh}.reel .right svg{width:min(100%,62vh,600px);display:block}.reel .key{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 28px;margin:0;font-size:15.5px;color:var(--ink-soft)}.reel .key span{display:flex;align-items:center;gap:9px}.reel .key i{width:26px;height:7px;border-radius:9px;background:var(--c)}
.reel .facts{display:flex;background:var(--face);border-top:var(--pen);padding:2.6vh var(--side)}.reel .facts div{flex:1;padding-right:20px}.reel .facts div+div{border-left:1.3px solid var(--quiet);padding-left:24px}.reel .facts b{display:block;font:450 min(50px,7vh)/1.05 var(--title);letter-spacing:-.03em}.reel .facts div:first-child b{color:var(--ball)}.reel .facts span{font-size:16px;line-height:1.3;color:var(--ink-soft)}
@media (max-height:760px) and (min-width:761px){.reel li b{font-size:17px}.reel li small,.reel time{font-size:14px}.reel .left>.soft{font-size:16px}.reel .facts span{font-size:14.5px}.reel .go .btn{min-height:46px}}
@media (max-width:760px){.reel main{padding:24px 20px;gap:26px}.reel .left,.reel .right{flex-basis:100%}.reel h1{font-size:13vw}.reel .go .btn{flex:1}.reel .facts{flex-wrap:wrap;gap:20px 0;padding:22px 20px}.reel .facts div{flex:1 1 50%;padding-right:12px}.reel .facts div+div{border:0;padding-left:0}.reel .facts b{font-size:40px}}
@media (max-height:760px) and (min-width:761px){.reel main{padding-block:1.6vh}.reel h1{font-size:8vh}.reel li button{min-height:44px}.reel .right svg{width:min(100%,56vh)}.reel .facts{padding-block:1.6vh}}`;

/* The biggest shot from each third of the book: { page, runs, line }. Only this innings, and only pages that have a line. The first one wins when two are equal. */
export function best(inn, book) {
  const shots = inn.shots.filter(s => s.no === inn.no && s.runs > 0).map(s => ({ page: s.page, runs: s.runs, leaf: book.pages.find(p => p.page === s.page) })).map(s => ({ ...s, line: s.leaf?.line })).filter(s => s.line), n = shots.length;
  return [0, 1, 2].map(k => shots.slice(Math.round(n * k / 3), Math.round(n * (k + 1) / 3))).filter(t => t.length).map(t => t.reduce((a, s) => (s.runs > a.runs ? s : a)));
}
/* What the innings says about the reader: [number, words]. Counted, never guessed. What has nothing kind to say is left out. */
export function facts(inn) {
  const mine = inn.shots.filter(s => s.no === inn.no), sixes = mine.filter(s => s.runs === 6).length, asked = inn.shots.filter(s => s.page % 10 === 0 && !s.void), knew = asked.filter(s => s.saved >= 2).length, days = [...new Set(inn.shots.map(s => s.day))], pages = days.map(d => inn.shots.filter(s => s.day === d).length * 2), top = Math.max(...pages);
  return [sixes && [`${sixes * 6} of ${inn.runs}`, "runs came from sixes"], knew && [`${knew} of ${asked.length}`, asked.length === 1 ? "time you remembered the story" : "times you remembered the story"],
    days.length > 1 ? [top, `pages on your best day, day ${pages.indexOf(top) + 1}`] : [inn.shots.length * 2, "pages, all in one day"], days.length > 1 && [`${days.length} days`, "from the first page to the last"]].filter(Boolean);
}
const place = ["beginning", "middle", "end"], some = n => `${["", "one", "two", "", "four", "", "six"][n]} run${n === 1 ? "" : "s"}`, clock = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

function record(art, game, picks) {
  const shots = game.inn.shots.filter(s => s.no === game.inn.no && s.runs > 0), R = 296, r0 = 108, len = { 1: .42, 2: .56, 4: .8, 6: .97 }, thin = Math.min(1, 16 / shots.length); let g = "";
  for (let r = r0 + 16; r < R - 7; r += 9) g += `<circle r="${r}" fill="none" stroke="#2E5141" stroke-width="1.300"/>`;
  shots.forEach((s, i) => { const a = (i / shots.length * 360 - 84) * Math.PI / 180, r1 = r0 + (R - r0 - 24) * len[s.runs], at = r => `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`, big = s.runs > 3, k = picks.findIndex(p => p.page === s.page), [x, y] = at(r1).split(" ");
    g += `<g data-shot="${k}"><title>Page ${s.page}: ${s.runs}</title><path d="M${at(r0 + 8)}L${at(r1)}" stroke="${big ? RED : LIGHT}" stroke-width="${((big ? 6 : 4) * thin).toFixed(1)}" stroke-linecap="round"/>${k < 0 ? "" : `<circle cx="${x}" cy="${y}" r="19" fill="${big ? RED : "#0B4A30"}"/><text x="${x}" y="${+y + 5.500}" text-anchor="middle" font-size="${s.page > 99 ? 12 : 15}" fill="#fff">${s.page}</text>`}</g>`; });
  const name = [...(game.state.name || "Batter")], title = [...game.book.title];
  return `<svg viewBox="-300 -300 600 600" role="img" aria-label="Your innings as a record: ${shots.length} scoring pages, ${game.inn.runs} not out" font-family="Funnel Display, Indic, sans-serif" font-weight="600"><circle r="${R}" fill="${INK}"/>${g}<circle r="${r0}" fill="${RED}"/><circle r="${r0 - 9}" fill="none" stroke="#FFC7CE" stroke-width="1.300"/><circle r="7" fill="#E9F6EC"/>
    <g fill="#fff" text-anchor="middle"><text y="-32" font-size="${Math.min(35, 260 / name.length)}" letter-spacing="-1">${art.esc(name.join(""))}</text><text y="50" font-size="46" letter-spacing="-2">${game.inn.runs}*</text><text y="76" font-size="${Math.min(20, 270 / title.length).toFixed(1)}" font-weight="400" font-family="Literata, Kitab, serif">${art.esc(title.length > 24 ? title.slice(0, 23).join("") + "…" : game.book.title)}</text></g></svg>`;
}

export default function radio(el, game) {
  const { art, inn, book, state } = game, picks = best(inn, book), host = async key => game.ready(await game.either(game.live(key), 4000, key)), english = l => l && (state.lang === "en-IN" ? { show: l.en, speak: l.en, en: "", lang: "en-IN" } : { lang: "hi-IN", ...l });
  /* that page told again, in words nobody has heard. The book's own line is there for when Sarvam is slow or there is no key */
  const told = async p => { const live = game.api.line({ ...game.ctx(), page: p.page, hit: p.runs, read: game.rules.textOf(p.leaf) }).catch(() => null), l = (await Promise.race([live, new Promise(r => setTimeout(r, 9000))])) || { ...english(p.line), reply: english(p.line.reply) }; return [[game.ready(game.line("c" + p.runs))], [game.ready(l)], ...(l.reply ? [[game.ready(l.reply), .3]] : [])]; };
  const parts = [{ title: "He opens the show", sub: "Your name and your score", says: [[host("reel_open")]], sounds: [["bell", .7, 0], ["cheer", .5, 300]] },
    ...picks.map((p, i) => ({ title: picks.length === 3 ? `Best shot, ${place[i]}` : "One of your best shots", sub: `Page ${p.page}, ${some(p.runs)}`, says: told(p), pick: i, sounds: [["bat", 1, 0], [p.runs === 6 ? "roar" : p.runs === 4 ? "cheer" : "clap", .55, 250]] })),
    { title: "He closes the show", sub: "The crowd roars", says: [[host("reel_close")]], sounds: [["dhol", .5, 0], ["roar", .7, 900]] }];
  let at = 0, playing = false, turn = 0, gone = false; const timers = [];
  el.innerHTML = `<style>${css}.reel .right{position:relative}.reel .right .voice-at{position:absolute;right:0;top:0;z-index:1}@media (max-width:760px){.reel{position:relative}.reel .right{position:static}.reel .right .voice-at{top:12px;right:10px;transform:scale(.8);transform-origin:right top}}</style><div class="reel"><main><section class="left"><h1>Your innings,<br>on record.</h1><p class="soft">${picks.length === 3 ? "Your biggest shot from the beginning, middle and end." : "Your innings, as the whole ground heard it."}</p>
      <ol>${parts.map((p, i) => `<li><button type="button" data-part="${i}"><i></i><span><b>${p.title}</b><small>${p.sub}</small></span><time></time></button></li>`).join("")}</ol>
      <div class="go"><button type="button" class="btn red" data-play>Play</button><button type="button" class="link" data-ticket>Back to my ticket</button></div></section>
    <section class="right"><div class="voice-at" data-voice></div>${record(art, game, picks)}<p class="key"><span><i style="--c:${RED}"></i>4 or 6 runs</span><span><i style="--c:${LIGHT}"></i>1 or 2 runs</span><span><i style="--c:#fff;box-shadow:0 0 0 2px var(--ink)"></i>playing now</span></p></section></main>
    <section class="facts" aria-label="What your innings says">${facts(inn).map(([n, w]) => `<div><b>${n}</b><span>${w}</span></div>`).join("")}</section></div>`;
  const $ = s => el.querySelector(s), rows = [...el.querySelectorAll("li")], wait = ms => new Promise(r => timers.push(setTimeout(r, ms)));
  function show() {
    rows.forEach((li, i) => { const p = parts[i], now = i === at && at < parts.length && (playing || turn > 0); li.className = now ? "now" : i < at ? "done" : ""; li.querySelector("small").textContent = now ? `"${p.said || "..."}"` : p.sub; li.querySelector("button").setAttribute("aria-current", now); });
    el.querySelectorAll("[data-shot]").forEach(g => { const p = parts[at], on = playing && p?.pick !== undefined && +g.dataset.shot === p.pick, line = g.querySelector("path"), dot = g.querySelector("circle"), n = g.querySelector("text"); line.dataset.c ||= line.getAttribute("stroke"); line.setAttribute("stroke", on ? "#fff" : line.dataset.c); if (dot) { dot.dataset.c ||= dot.getAttribute("fill"); dot.setAttribute("fill", on ? "#fff" : dot.dataset.c); n.setAttribute("fill", on ? RED : "#fff"); } });
    $("[data-play]").textContent = playing ? "Pause" : at >= parts.length ? "Play again" : turn ? "Play on" : "Play";
  }
  /* A pause starts the same part again, because half a sentence helps nobody. */
  function pause() { turn++; playing = false; timers.splice(0).forEach(clearTimeout); game.sound.hush(.3); show(); }
  async function play(from) {
    const mine = ++turn, old = () => gone || mine !== turn; timers.splice(0).forEach(clearTimeout); game.sound.hush(.1); game.sound.ground(.45); at = from; playing = true;
    for (; at < parts.length; at++) {
      const p = parts[at]; show(); const says = await p.says; await says[0][0]; if (old()) return;
      for (const [name, v, ms] of p.sounds) timers.push(setTimeout(() => { if (!old()) game.sound.play(name, v); }, ms));
      await wait(p.pick === undefined ? 700 : 450); for (const [soon, seat] of says) { const l = await soon; if (old()) return; p.said = l.show; show(); await game.sound.say(l, seat); if (old()) return; await wait(180); if (old()) return; }
    }
    playing = false; show(); timers.push(setTimeout(() => game.sound.hush(2), 1500));
  }
  /* the times appear when every voice is here and we know how long it is */
  const long = async v => { const l = await v; if (!l?.audio) return 0; return new Promise(r => { const a = new Audio("data:audio/mpeg;base64," + l.audio); a.onloadedmetadata = () => r(a.duration); a.onerror = () => r(0); }); };
  Promise.all(parts.map(async p => { const all = await Promise.all((await p.says).map(([v]) => long(v))); return all.every(Boolean) && all.reduce((a, b) => a + b + .18, 0); })).then(d => { if (gone || !d.every(Boolean)) return; let t = 0; rows.forEach((li, i) => { li.querySelector("time").textContent = clock(t); t += d[i] + (parts[i].pick === undefined ? .7 : .45); }); });
  $("[data-play]").onclick = () => (playing ? pause() : play(at >= parts.length ? 0 : at)); rows.forEach((li, i) => { li.querySelector("button").onclick = () => play(i); }); $("[data-ticket]").onclick = () => game.go("finish", { back: true });
  show(); play(0);
  return () => { gone = true; timers.forEach(clearTimeout); game.sound.hush(.3); };
}
