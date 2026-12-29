/* THE LAST PAGE: a finished book. The match ticket is made in the browser (core/ticket.js). On a phone it goes out through the phone's own share menu, on a laptop it is saved.
   TO BUILD:  the Chief Selector's next book. */
import { ticket, passOn } from "../core/ticket.js";
export default function finish(el, game) {
  const { art, inn, book, state } = game, days = new Set(inn.shots.map(s => s.day)).size;
  const trial = !!game.demo, guest = !game.api.user && !trial, first = guest && Object.keys(state.finished).length < 2;      // a guest's first finished book: saving it is the main button. After that it is only a link
  el.innerHTML = `<style>
    .finish { display: flex; flex-direction: column; } .finish main { flex: 1; display: flex; flex-wrap: wrap; align-items: center; gap: 36px 72px; padding: 34px var(--side); }
    .finish .said-it { flex: 1 1 480px; min-width: 0; } .finish .said-it p { margin: 22px 0 28px; font-size: 21px; color: var(--ink-soft); } .finish .go { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 16px; }
    .finish .card { flex: none; height: clamp(400px, 68vh, 600px); aspect-ratio: 4 / 5; } .finish .card canvas { display: block; width: 100%; height: 100%; border-radius: 6px; }
    @media (max-width: 760px) { .finish main { gap: 26px; padding: 30px 20px; } .finish .said-it { flex-basis: 100%; } .finish .go .btn { flex: 1 1 100%; } .finish .said-it p { margin: 14px 0 20px; font-size: 18px; } .finish .card { width: 100%; height: auto; } }
  </style><div class="finish"><main>
    <div class="said-it"><h1 class="big">Your stadium <i>is full!</i></h1>
      <p>You finished the book: ${inn.shots.length * 2} pages, ${days === 1 ? "in one day" : `over ${days} days`}. ${trial ? `That was the demo, and you made ${inn.runs} runs.` : first ? "This innings is only on this device." : "Your page numbers did the scoring."}</p>
      <div class="go">${first ? `<button type="button" class="btn red" data-save>Save it to an account</button>` : ""}<button type="button" class="btn${first ? "" : " red"}" data-home>${trial ? "Pick a real book" : "Pick the next book"}</button><button type="button" class="btn" data-share disabled aria-live="polite">Share my ticket</button>${trial ? `<button type="button" class="btn" data-fight>Let the books fight for you</button>` : ""}<button type="button" class="link" data-radio>Hear your innings on radio</button>${guest && !first ? `<button type="button" class="link" data-save>Save it to an account</button>` : ""}</div><div class="voice-at" data-voice></div></div>
    <div class="card"></div>
  </main><div class="horizon">${art.horizon()}</div></div>`;
  const share = el.querySelector("[data-share]");
  ticket(game).then(c => { el.querySelector(".card").append(c); return passOn(c, game, share); }).catch(() => { share.hidden = true; });
  el.querySelector("[data-radio]").onclick = () => game.go("radio");
  el.querySelector("[data-home]").onclick = () => game.go("home");
  if (trial) el.querySelector("[data-fight]").onclick = () => game.go("selection");
  if (guest) el.querySelector("[data-save]").onclick = () => game.go("login", { save: true });
  if (game.note?.back) return; game.sound.play("roar"); game.sound.play("dhol", .6); game.sound.ground(.6);      // not again when they come back from the radio
  let gone = false; const soon = game.note?.soon || game.live("finish"), host = setTimeout(() => game.either(soon, 2500, "finish").then(l => gone || game.say(l)), 1300);      // the crowd first, then the man who has watched it all
  return () => { gone = true; clearTimeout(host); game.sound.hush(.3); };
}
