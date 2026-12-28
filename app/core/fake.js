/* Stands in for Sarvam when there is no key: simple word matching, in the same shapes as the real server.
   The real umpire is Prism and he understands anything. This one only knows a few words, and stumps from our two stories.
   So when he would give someone out on words he can't read, it is bad light and never a wicket. */
const L = (show, speak, en, lang = "hi-IN") => ({ show, speak, en, lang });
const later = x => new Promise(r => setTimeout(() => r(x), 900));
const LANG = [["ta-IN", "Tamil", /[\u0b80-\u0bff]/], ["hi-IN", "Hindi", /[\u0900-\u097f]|\b(kal|hai|hain|nahi|raha|rahi|yaar|baad|padhunga|neend|mujhe|mein|bas|bakwas)\b/i], ["en-IN", "English", /./]];
const KIND = [["serious", /hospital|emergency|sick|bimar|died|death|depress|बीमार|अस्पताल/i], ["wrong_book", /hate|bakwas|bekaa?r|don.?t like|worst|pasand nahi/i], ["short_time", /\d+ ?min|minute|short of time|time kam/i],
  ["retired_hurt", /neend|sleep|tired|thak|exam|class|dinner|khana|train|flight|battery|नींद/i], ["not_out", /./]];
const REPLY = {
  "ta-IN": L("நாளைக்கா? இன்னும் ஒரே ஒரு பக்கம்!", "நாளைக்கா? இன்னும் ஒரே ஒரு பக்கம்!", "Tomorrow? Just one more page!", "ta-IN"),      // he shows that he understood. In Hindi and English the screen has lines of its own, with a voice
};
const KNOWS = { "The doors": /eleven|\b11\b|gyarah|one more door|ek aur darwaz|ग्यारह/i, "Behind the door": /nobody|no one|empty|khali|koi nahi|कोई नहीं/i, "The voice": /tape|record|cassette|टेप/i,
  "The caller": /own number|his number|himself|apne hi|khud|apna number/i, "The old phone": /river|yamuna|bridge|naini|pul|dropped|nadi/i, "The message": /not.*open|don.?t.*open|mat khol/i };
const CANT_READ = /[\u0900-\u0dff]|\b(tha|thi|hai|hain|nahi|ke|ki|ka|ko|se|ne|mein|aur|ek|gaya|diya|liye|uska|apna)\b/i;
const heard = ctx => { const [lang, lang_name] = LANG.find(l => l[2].test(ctx.text || "")) || LANG[1]; return { heard: ctx.text || "(your voice)", heard_en: "", lang, lang_name }; };
const ASKS = ["presenter_first", "presenter_second", "presenter_next", "presenter_bye"], ours = key => window.game.line(key);      // prepared lines, because they are recorded and have a voice also without a key
export const fake = {
  hear: () => Promise.reject(Object.assign(new Error("Hearing you needs a Sarvam key."), { status: 501 })),      // it can't listen, so it doesn't pretend to
  presenter(ctx) { const h = ctx.round ? heard(ctx) : { heard: "", heard_en: "", lang: ctx.lang, lang_name: "" }, serious = ctx.round && KIND[0][1].test(ctx.text || ""); return later({ ...h, verdict: serious ? "serious" : "go_on", ...(serious ? {} : { line: ours(ASKS[ctx.round]) }) }); },
  umpire(ctx) { const h = heard(ctx), verdict = KIND.find(k => k[1].test(ctx.text || "x"))[0]; return later({ ...h, verdict, sure: .9, ...(verdict === "not_out" && REPLY[h.lang] ? { line: REPLY[h.lang] } : {}) }); },
  async stumps(ctx) {
    const r = await later({ ...heard(ctx), stumps: ctx.stumps.map(s => { const ok = (KNOWS[s.cue] || new RegExp(s.idea.split(" ").filter(w => w.length > 4).join("|") || "$^", "i")).test(ctx.text || ""); return { ...s, p: ok ? .9 : .1, call: ok ? "safe" : /maybe|shayad|i think/i.test(ctx.text || "") ? "call" : "gone" }; }).map((s, i, a) => (s.call === "call" && a.findIndex(x => x.call === "call") !== i ? { ...s, call: "gone" } : s)) });
    if (CANT_READ.test(ctx.text || "") && r.stumps.filter(s => s.call === "gone").length * 2 > r.stumps.length) throw new Error("Judging this language needs a Sarvam key.");
    return r;
  },
  newBall: async ctx => { const { stumps: [s], ...h } = await fake.stumps(ctx); return { ...h, held: s.call !== "gone" }; },
  meaning: ctx => later({ text: `(The twelfth man needs a Sarvam key to explain "${ctx.read.slice(0, 40)}")` }),
};
