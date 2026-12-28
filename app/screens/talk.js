/* THE BOOK SPECIALIST: a live talk about what to read. OWNER: person 1. The server's half is voice/show.py talk().
   They press the microphone and talk. When they stop, Sarvam answers, and then it listens again by itself, until a book is found. Without a microphone they type. */
const N = 72, RING = Array.from({ length: N }, (_, i) => ({ a: i / N * 2 * Math.PI, k: .35 + .65 * Math.abs(Math.sin(i * 1.9) * .55 + Math.sin(i * .53 + 1) * .45), c: (Math.sin(i / N * 2 * Math.PI) + 1) * 50 }));
export default function talk(el, game) {
  const { art, api, mic, sound, state } = game, show = (game.show = { said: [], lang: state.lang, before: [] }); let gone = false, turn = 0, level = 0, face = "idle", raf = 0, loud = 0, books = [];
  el.innerHTML = `<div class="talk"><style>
    .talk { min-height: 100%; display: flex; flex-direction: column; color: #fff; } .talk main { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: min(20px, 2vh); padding: 8px var(--side) 26px; text-align: center; }
    .talk h1 { margin: 0; font: 800 min(7.6vw, 7vh, 62px)/1.05 var(--title); letter-spacing: -.04em; } .talk h1:focus { outline: none; }
    .talk .orb { position: relative; width: min(44vh, 400px, 84vw); aspect-ratio: 1; flex: none; } .talk.small .orb { width: min(30vh, 260px, 60vw); }
    .talk .orb svg.ring { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; } .talk .orb line { stroke-width: 6; stroke-linecap: round; }
    .talk [data-mic] { position: absolute; inset: 24%; border-radius: 50%; border: 5px solid #03150d; background: var(--ball); color: #fff; display: grid; place-items: center; padding: 0; box-shadow: 0 10px 0 #03150d; transition: transform .12s; } .talk [data-mic]:active { transform: translateY(6px); box-shadow: 0 4px 0 #03150d; } .talk [data-mic]:focus-visible { outline: 4px solid #fff; outline-offset: 6px; }
    .talk [data-mic] svg { width: 40%; height: auto; } .talk [data-mic] svg rect { fill: #fff; } .talk [data-mic] svg path { stroke: #fff; } .talk [data-mic][disabled] { opacity: 1; }
    .talk .now { min-height: 42px; } .talk .now:empty { min-height: 0; } .talk .pill { display: inline-block; background: var(--mint, #8FE3BE); color: var(--ink); border-radius: 99px; padding: 8px 20px; font: 800 17px/1.2 var(--ui); }
    .talk [data-words] { margin: 0; max-width: 24em; min-height: 2.5em; font: 700 min(5.6vw, 3.6vh, 32px)/1.28 var(--title); letter-spacing: -.02em; text-wrap: balance; overflow-wrap: anywhere; } .talk [data-en] { margin: 0; max-width: 40em; color: #BFE6D2; font-size: 17px; } .talk [data-en]:empty { display: none; }
    .talk .two { display: flex; flex-wrap: wrap; justify-content: center; gap: 14px 22px; } .talk .two button { width: min(350px, 86vw); text-align: left; background: #fff; color: var(--ink); border: 4px solid #03150d; border-radius: 20px; box-shadow: 0 8px 0 #03150d; padding: 14px 22px; font: 600 17px/1.35 var(--ui); } .talk .two b { display: block; font: 800 23px/1.15 var(--title); } .talk .two .hot { background: var(--ball); color: #fff; } .talk .two button:active { transform: translateY(5px); box-shadow: 0 3px 0 #03150d; } .talk .two button:focus-visible { outline: 4px solid #fff; outline-offset: 4px; }
    .talk form { display: flex; gap: 10px; width: min(560px, 100%); } .talk form input { flex: 1; min-width: 0; min-height: 52px; border: 3px solid #03150d; border-radius: 14px; padding: 0 16px; font: 600 18px var(--ui); } .talk form .btn { margin: 0; min-height: 52px; }
    .talk .found { display: flex; align-items: center; gap: 30px; text-align: left; } .talk .found .cover { width: min(150px, 30vw); flex: none; } .talk .found .go { display: grid; gap: 12px; justify-items: start; } .talk [hidden] { display: none !important; }
    @media (max-width: 760px) { .talk main { justify-content: flex-start; gap: 12px; padding-top: 14px; } .talk .orb { width: 62vw; } .talk.small .orb { width: 42vw; } .talk .two button { padding: 11px 18px; } .talk [data-en] { font-size: 15.5px; } }
    @media (prefers-reduced-motion: reduce) { .talk [data-mic] { transition: none; } }
  </style><header></header><main>
    <h1 class="thick" tabindex="-1">Talk to the <i>Book Specialist</i></h1>
    <div class="orb"><svg class="ring" viewBox="-200 -200 400 400" aria-hidden="true">${RING.map(r => `<line/>`).join("")}</svg><button type="button" data-mic aria-label="Start talking">${art.mic(90)}</button></div>
    <div class="now" data-now aria-live="polite"></div><p data-words aria-live="polite"></p><p data-en></p>
    <div data-more></div>
    <form data-type><input name="said" maxlength="280" autocomplete="off" aria-label="Type what you feel like reading" placeholder="${mic.ok ? "Or type it here" : "Something funny and short..."}"><button type="submit" class="btn">Send</button></form></main></div>`;
  const $ = s => el.querySelector(s), box = $(".talk"), lines = [...el.querySelectorAll(".ring line")];

  /* the waves: they listen with the reader and move with the voice of Sarvam */
  function draw(t) {
    raf = requestAnimationFrame(draw); loud += ((face === "idle" ? .1 : face === "think" ? .16 + .06 * Math.sin(t / 160) : .14 + level) - loud) * .28;
    RING.forEach(({ a, k, c }, i) => { const w = face === "think" ? .6 + .4 * Math.sin(t / 130 + i / 4) : .75 + .25 * Math.sin(t / 170 + i * 1.7), r = 116, R = r + 6 + 100 * Math.min(1, loud) * k * w, e = lines[i];
      e.setAttribute("x1", (Math.cos(a) * r).toFixed(1)); e.setAttribute("y1", (Math.sin(a) * r).toFixed(1)); e.setAttribute("x2", (Math.cos(a) * R).toFixed(1)); e.setAttribute("y2", (Math.sin(a) * R).toFixed(1)); });
  }
  function look(to) {
    face = to; level = 0; lines.forEach((e, i) => { e.style.stroke = to === "speak" ? `color-mix(in srgb, #7a6bff ${RING[i].c.toFixed(0)}%, #F9730F)` : to === "hear" ? `color-mix(in srgb, #fff ${(RING[i].k * 60).toFixed(0)}%, #8FE3BE)` : "#8FE3BE99"; });
    $("[data-now]").innerHTML = { idle: "", hear: `<span class="pill">Sarvam is listening</span>`, think: `<span class="pill">Thinking</span>`, speak: art.voice("Speaking") }[to];
    $("[data-mic]").setAttribute("aria-label", { idle: "Start talking", hear: "That's all, answer me", think: "Thinking", speak: "Interrupt and talk" }[to]);
  }
  const say = (show, en = "") => { $("[data-words]").textContent = show; $("[data-en]").textContent = en; };
  game.level = v => { if (face === "speak") level = v || 0; };

  async function listen() {
    if (!mic.ok) return $("form input").focus(); const mine = ++turn; sound.hush(.1); look("hear"); let most = 0;
    let audio; try { audio = await mic.listen({ quiet: 1200, onLevel: v => { level = v; most = Math.max(most, v); } }); } catch (e) { if (mine !== turn || gone) return; look("idle"); return e.message === "stopped" ? 0 : say("I can't hear you.", "Allow the microphone in your browser, or type below."); }
    if (mine !== turn || gone) return; if (most < .11) { look("idle"); return say("I didn't hear anything.", "Tap the microphone and try again."); }
    ask({}, audio);
  }
  async function ask(more, audio) {
    const mine = ++turn; mic.stop(); look("think"); $("[data-more]").innerHTML = "";
    let r; try { r = await api.show("talk", { lang: show.lang, books: books.map(forTalk), before: show.before.slice(-10), ...more }, audio); }
    catch (e) { if (mine !== turn || gone) return; look("idle"); return e.status === 422 ? say("I didn't hear anything.", "Tap the microphone and try again.") : say("The line is bad.", "Please try again in a moment."); }
    if (mine !== turn || gone) return;
    if (r.verdict === "serious") { look("idle"); const l = game.line("presenter_serious"); sound.hush(.5); $("form").hidden = true; $("[data-more]").innerHTML = `<div class="two"><button type="button" class="btn" data-home>Close</button></div>`; return say(l.en || l.show); }      // no show and no jokes now
    if (r.heard) { show.said.push(heard(r)); show.before.push("Reader: " + heard(r)); }
    if (r.lang && api.speaks[r.lang]) show.lang = r.lang; show.before.push("Specialist: " + (r.line.en || r.line.show));
    const voice = r.line.voice ? api.showVoice(r.line.voice) : null; if (r.heard && audio) say(`“${r.heard}”`); const audioOf = await voice; if (mine !== turn || gone) return;
    if (r.next === "fight") { show.ready = true; return game.go("selection"); }
    say(r.line.show, r.line.en); look(audioOf ? "speak" : "idle"); if (["talk", "choose"].includes(r.next)) choice(); if (r.next === "pick") found(r.book);
    await sound.say({ ...r.line, audio: audioOf }); if (mine !== turn || gone) return; look("idle");
    if (mic.ok && audio && ["talk", "choose"].includes(r.next)) listen();      // a real talk: nobody presses a button for every sentence
  }
  const choice = () => { box.classList.add("small"); $("[data-more]").innerHTML = `<div class="two"><button type="button" data-decide><b>Let the specialist decide</b>One book, chosen for you</button><button type="button" class="hot" data-fight><b>Let the books convince me</b>They argue, you throw them out</button></div>`; };
  function found(id) { const b = books.find(b => b.id === id); if (!b) return choice(); box.classList.add("small"); $("[data-more]").innerHTML = `<div class="found"><div class="cover">${art.cover(b, 200)}</div><div class="go"><button type="button" class="btn red" data-read="${art.esc(b.id)}">Start reading</button><button type="button" class="btn" data-fight>Let the others argue</button></div></div>`; }

  el.onsubmit = e => { e.preventDefault(); const f = e.target.said, said = f.value.trim(); if (!said) return; f.value = ""; sound.hush(.1); say(`“${said}”`); ask({ said }); };
  el.onclick = e => {
    const b = e.target.closest("button"); if (!b) return; if ("home" in b.dataset) return game.go("home");
    if ("mic" in b.dataset) { if (face === "hear") return mic.done(); if (face !== "think") listen(); }
    if ("decide" in b.dataset) { sound.hush(.1); ask({ said: "You decide for me.", decide: true, keep: true }); }
    if ("fight" in b.dataset) { show.ready = true; game.go("selection"); }
    if (b.dataset.read) read(game, books.find(x => x.id === b.dataset.read), text => say(text));
  };
  look("idle"); say("What do you feel like reading?", mic.ok ? "Tap the microphone and just talk, in any Indian language." : "Tell me your mood, and I'll find the book."); if (!mic.ok) $("form input").focus(); draw(0);
  everyBook(game).then(all => { books = all; });
  return () => { gone = true; turn++; cancelAnimationFrame(raf); el.onclick = el.onsubmit = null; sound.hush(.2); };
}

/* what they said, in English when we have it, because the judge reads that best */
export const heard = r => (r.heard_en || r.heard || "").slice(0, 280);
/* every book the reader has: ours, and the ones they added */
export async function everyBook(game) {
  const [ours, own] = await Promise.all([game.api.books().catch(() => []), game.mybooks.all()]);
  return [...ours.map(b => ({ ...b, pages: b.leaves * 2 })), ...own.filter(b => b.pages?.length).map(b => ({ id: b.id, title: b.title, author: b.author || "", lang: b.lang, about: b.about || "", mine: true, pages: b.pages.length * 2, text: b.pages.slice(0, 12).map(p => [...p.left, ...p.right].join(" ")).join(" ").slice(0, 3500) }))].slice(0, 60);
}
export const forShow = b => ({ id: b.id, title: b.title.slice(0, 200), author: (b.author || "").slice(0, 200), lang: b.lang || "en-IN", about: (b.about || "").slice(0, 400), pages: b.pages, text: b.mine ? b.text : "" });
const forTalk = b => ({ ...forShow(b), text: b.mine ? b.text.slice(0, 300) : "" });
export async function read(game, b, tell) { if (!game.state.name) return game.go("toss", { id: b.id, title: b.title }); try { await game.open(b.id); game.go("crease"); } catch (e) { tell(e.message); } }
