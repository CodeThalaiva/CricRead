/* THE LAST PAGE: a finished book. The match ticket is made in the browser (core/ticket.js). On a phone it goes out through the phone's own share menu, on a laptop it is saved.
   TO BUILD:  the Chief Selector's next book. */
import { ticket } from "../core/ticket.js";
export default function finish(el, game) {
  const { art, inn, book } = game, days = new Set(inn.shots.map(s => s.day)).size;
  el.innerHTML = `<style>
    .finish { display: flex; flex-direction: column; } .finish main { flex: 1; display: flex; flex-wrap: wrap; align-items: center; gap: 36px 72px; padding: 34px var(--side); }
    .finish .said-it { flex: 1 1 480px; min-width: 0; } .finish .said-it p { margin: 22px 0 28px; font-size: 21px; color: var(--ink-soft); } .finish .go { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 16px; }
    .finish .card { flex: none; height: clamp(400px, 68vh, 600px); aspect-ratio: 4 / 5; } .finish .card canvas { display: block; width: 100%; height: 100%; border-radius: 6px; }
    @media (max-width: 760px) { .finish main { gap: 26px; padding: 30px 20px; } .finish .said-it { flex-basis: 100%; } .finish .go .btn { flex: 1 1 100%; } .finish .said-it p { margin: 14px 0 20px; font-size: 18px; } .finish .card { width: 100%; height: auto; } }
  </style><div class="finish"><main>
    <div class="said-it"><h1 class="big">You finished the book.</h1>
      <p>${inn.shots.length * 2} pages, ${days === 1 ? "in one day" : `over ${days} days`}. Your page numbers did the scoring.</p>
      <div class="go"><button type="button" class="btn red" data-home>Pick the next book</button><button type="button" class="btn" data-share disabled aria-live="polite">Share my ticket</button><button type="button" class="link" data-radio>Hear your innings on radio</button></div></div>
    <div class="card"></div>
  </main><div class="horizon">${art.horizon()}</div></div>`;
  const share = el.querySelector("[data-share]"), say = t => { share.textContent = t; }; let file, back = 0;
  const phone = () => matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] });
  ticket(game).then(async c => {
    el.querySelector(".card").append(c); const png = await new Promise(ok => c.toBlob(ok, "image/png")); if (!png) return;
    file = new File([png], "book-cricket-ticket.png", { type: "image/png" }); say(phone() ? "Share my ticket" : "Save my ticket"); share.disabled = false;      // it is ready before they press, because a share menu only opens straight after a tap
  }).catch(() => { share.hidden = true; });
  function save() { const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); say("Saved as a picture"); clearTimeout(back); back = setTimeout(() => say("Save my ticket"), 4000); }
  share.onclick = async () => {
    if (!phone()) return save();
    try { await navigator.share({ files: [file], text: `I scored ${inn.runs}* reading ${book.title}. Can you beat it? ${location.origin}` }); }
    catch (e) { if (e.name !== "AbortError") save(); }      // they closed the menu, or this browser can't after all
  };
  el.querySelector("[data-radio]").onclick = () => game.go("radio");
  el.querySelector("[data-home]").onclick = () => game.go("home");
  if (!game.note?.back) { game.sound.play("roar"); game.sound.play("dhol", .6); }      // not again when they come back from the radio
  return () => clearTimeout(back);
}
