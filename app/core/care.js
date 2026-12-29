/* Somebody has said that they want to die or to hurt themselves. No game, no joke and no "you can go": who listens now, and one press to call them.
   The server sends help: true (voice/sarvam.py, needs_help). The umpire has this on his own page, and the other talks open it with care(game).
   14416 is Tele-MANAS of the Ministry of Health: free, day and night. Checked on 29 December 2026. */
import { esc } from "./art.js";
export const NUMBER = "14416", call = () => { location.href = "tel:" + NUMBER; };
/* lang: the language they said it in, which the server found out */
export async function care(game, lang = "en-IN") {
  document.querySelector("dialog.care")?.remove(); game.sound.hush(.6); const box = document.createElement("dialog"); box.className = "care"; box.setAttribute("aria-labelledby", "care-title");
  let ours = {}, theirs = {}; const word = key => esc(theirs[key] || (lang === "hi-IN" && ours[key]?.hinglish) || ours[key]?.en || FALLBACK[key]);
  const draw = () => { box.innerHTML = `<h2 id="care-title">${word("care_big")}</h2><p>${word("care_line")}</p><a class="btn red" href="tel:${NUMBER}">${word("care_call")}</a><p class="small">${word("care_small")}</p><button type="button" class="link">${lang === "en-IN" ? "Close" : word("close")}</button>`; box.querySelector("button").onclick = () => box.close(); };
  draw(); document.body.append(box); const shut = () => box.close(); addEventListener("popstate", shut); box.onclose = () => { removeEventListener("popstate", shut); box.remove(); }; box.showModal(); box.querySelector("a").focus({ preventScroll: true });      // at once, in English. Their language a moment later
  ours = await fetch("/shared/words.json").then(r => r.json()).catch(() => ({})); if (!["en-IN", "hi-IN"].includes(lang)) theirs = await game.api.words(lang).then(r => r.words, () => ({})); if (box.isConnected) draw();
}
const FALLBACK = { care_big: "It's good that you told me.", care_line: "Please don't stay alone with this. Talk to somebody now: a person close to you, or this free helpline. They listen day and night.", care_call: "Call 14416", care_small: "Tele-MANAS, India's free mental health helpline, in about 20 languages. If you are in danger right now, call 112.", close: "Close" };
