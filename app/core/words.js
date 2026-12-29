/* Our own words in the reader's language. The umpire's page, the phone call and the memory test use it.
   They are written in shared/words.json, in English and Hinglish. The server has Sarvam translate them when somebody first needs them, so a line that is written today is there in every language today.
   words("send") gives one of them. Until the translation is here, and without a key, that is the English.
   state.lang stays the one language that the server gets. The "Language" on the home page sets it too, and whichever was changed last counts. */
import { state, save } from "./state.js";
export const NAMES = { hinglish: "Hinglish", "hi-IN": "हिन्दी", "en-IN": "English", "ta-IN": "தமிழ்", "te-IN": "తెలుగు", "bn-IN": "বাংলা", "mr-IN": "मराठी", "gu-IN": "ગુજરાતી", "kn-IN": "ಕನ್ನಡ", "pa-IN": "ਪੰਜਾਬੀ", "ml-IN": "മലയാളം", "od-IN": "ଓଡ଼ିଆ" };
let ours = {}, made = {}, bookLang = "";
const first_ = fetch("/shared/words.json").then(r => r.json()).then(o => { if (!Object.keys(ours).length) ours = o; }).catch(() => {});      // before the first screen needs them
const store = lang => "cricread-words-" + lang, read = lang => { try { return JSON.parse(localStorage.getItem(store(lang))) || {}; } catch { return {}; } };
/* made: { "ta-IN": { send: [the English it was made from, the translation] } }. When the English has changed, the old translation no longer counts */
const translation = (lang, key) => { const [en, text] = (made[lang] ||= read(lang))[key] || []; return en === ours[key]?.en ? text : undefined; };
const wants = lang => lang !== "en-IN" && Object.keys(ours).some(k => !(lang === "hinglish" && ours[k].hinglish) && translation(lang, k) === undefined);

export const picked = () => (state.speak?.lang === state.lang ? state.speak.pick : state.lang === "hi-IN" ? "hinglish" : state.lang);
export const tongue = () => { const p = picked(), t = p === "book" ? bookLang : p; return NAMES[t] ? t : "hinglish"; };
function choose(pick) { const t = pick === "book" ? bookLang || "hinglish" : pick; state.lang = t === "hinglish" ? "hi-IN" : t; state.speak = { pick, lang: state.lang }; save(); }
export function openWith(game) { const p = picked(); bookLang = NAMES[game.book.lang] ? game.book.lang : ""; if (p === "book") choose(p); }      // "same as the book", and this may be another book
let showing = "";                                        // the language on the page. It changes only when its words are here
const now = () => showing || tongue();
export const words = (key, fill = {}) => { const o = ours[key] || {}, l = now(); return ((l === "hinglish" && o.hinglish) || (l !== "en-IN" && translation(l, key)) || o.en || "").replace(/\{(\w+)\}/g, (_, k) => fill[k] ?? ""); };
/* Gets what is missing. True when there is something new to show */
export async function loadWords(game) {
  const first = !Object.keys(ours).length; if (first) await first_; if (!Object.keys(ours).length) ours = await fetch("/shared/words.json").then(r => r.json()).catch(() => ({}));
  const lang = tongue(), missing = wants(lang);
  if (missing) try { const got = (await game.api.words(lang)).words; for (const k in got) if (ours[k]) made[lang][k] = [ours[k].en, got[k]]; try { localStorage.setItem(store(lang), JSON.stringify(made[lang])); } catch {} } catch (e) { console.warn("no translation now", e.message); }
  if (lang === tongue()) showing = ""; return first || missing;
}
/* A Hindi line comes in both scripts. Hinglish shows the Roman one, and Hindi shows the one that is spoken. */
export const inScript = l => (l.lang === "hi-IN" && l.speak && tongue() === "hi-IN" ? { ...l, show: l.speak } : l);
export const htmlLang = () => (now() === "hinglish" ? "hi-Latn" : now());

const globe = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3.800 6 3.800 9S15 18 12 21c-3-3-3.800-6-3.800-9S9 6 12 3"/></svg>`;
/* The chip with the globe, and its list. changed() is called after they have picked another language. Without a key there are only the two we wrote ourselves. */
export function languageChip(game, changed) {
  const el = Object.assign(document.createElement("div"), { className: "tongue" });
  const row = (key, name, small = "") => `<button type="button" role="menuitemradio" tabindex="-1" data-speak="${key}" aria-checked="${picked() === key}"${NAMES[key] && key !== "hinglish" ? ` lang="${key}"` : ""}><b>${name}</b>${small ? `<small>${small}</small>` : ""}</button>`;
  const can = k => game.api.live || k === "en-IN" || k === "hinglish";
  el.redraw = () => {
    const name = NAMES[tongue()], back = el.contains(document.activeElement);
    el.innerHTML = `<button type="button" class="chip" data-tongue aria-haspopup="menu" aria-expanded="false" aria-label="${words("language")}: ${name}">${globe}<span>${name}</span></button>
      <div class="list" role="menu" aria-label="${words("language")}" hidden>${row("hinglish", "Hinglish", words("start"))}${bookLang && can(bookLang) ? row("book", words("book"), words("booklang", { lang: NAMES[bookLang] })) : ""}<p>${words("choose")}</p><div>${Object.keys(NAMES).slice(1).filter(can).map(k => row(k, NAMES[k])).join("")}</div></div>`;
    if (back) chip().focus({ preventScroll: true });
  };
  const chip = () => el.querySelector(".chip"), list = () => el.querySelector(".list"), isOpen = () => !list().hidden;
  const away = e => { if (!el.contains(e.target)) open(false); };
  function open(on, back) {
    list().hidden = !on; chip().setAttribute("aria-expanded", on); (on ? addEventListener : removeEventListener)("pointerdown", away);
    if (on) (list().querySelector("[aria-checked=true]") || list().querySelector("button")).focus({ preventScroll: true }); else if (back) chip().focus({ preventScroll: true });
  }
  el.onclick = e => {
    const b = e.target.closest("button"); if (!b) return; if (b === chip()) return open(!isOpen(), true);
    const same = picked() === b.dataset.speak, was = now(); open(false, true); if (same) return;
    showing = was; choose(b.dataset.speak); el.redraw(); changed();
  };
  el.onkeydown = e => {
    if (!isOpen()) return; const rows = [...list().querySelectorAll("button")], step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); open(false, true); } else if (e.key === "Tab") open(false);
    else if (step) { e.preventDefault(); rows[(rows.indexOf(document.activeElement) + step + rows.length) % rows.length].focus(); }
  };
  el.redraw(); return el;
}
