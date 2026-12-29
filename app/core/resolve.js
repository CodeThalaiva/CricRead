/* THE NEW YEAR RESOLUTION: one over a day, five minutes. It becomes an appointment in the reader's own calendar, so the book calls them back every day.
   Nothing goes to our server: a calendar file is made here, or Google Calendar opens with everything filled in. No streaks and no guilt: whoever misses a day just reads on.
   game.resolve() opens it from any screen. */
import { esc } from "./art.js";
const two = n => String(n).padStart(2, "0"), LINK = () => location.origin + "/#home";
/* from October on it is about the next year */
export const year = (now = new Date()) => now.getFullYear() + (now.getMonth() > 8 ? 1 : 0);
const text = s => s.replace(/[\\;,]/g, c => "\\" + c).replace(/\n/g, "\\n");
/* a calendar file has at most 75 bytes in a line, and a Tamil letter has three */
function fold(line) { const out = [""]; let n = 0; for (const c of line) { const b = new TextEncoder().encode(c).length; if (n + b > 73) { out.push(" "); n = 1; } out[out.length - 1] += c; n += b; } return out.join("\r\n"); }

/* time: "21:00". week: only from Monday to Friday. title: the book they are in, or "". It begins tomorrow */
export function plan({ time = "21:00", week = false, title = "", now = new Date() }) {
  const [h, m] = time.split(":").map(Number), day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1); while (week && [0, 6].includes(day.getDay())) day.setDate(day.getDate() + 1);
  const at = d => `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}T${two(d.getHours())}${two(d.getMinutes())}00`, from = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m), to = new Date(+from + 5 * 60000), last = `${year(now)}1231T235900`;
  return { from: at(from), to: at(to), last, rule: `FREQ=${week ? "WEEKLY;BYDAY=MO,TU,WE,TH,FR" : "DAILY"};UNTIL=${last}`, what: title ? `One over of ${title}` : "One over: five minutes with my book", more: `Your page is waiting for you: ${LINK()}` };
}
export const file = p => ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//CricRead//One over a day//EN", "BEGIN:VEVENT", `UID:one-over-a-day-${p.from}@cricread`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART:${p.from}`, `DTEND:${p.to}`, `RRULE:${p.rule}`, `SUMMARY:${text(p.what)}`, `DESCRIPTION:${text(p.more)}`, `URL:${LINK()}`,
  "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${text(p.what)}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].map(fold).join("\r\n");
export const google = p => "https://calendar.google.com/calendar/render?" + new URLSearchParams({ action: "TEMPLATE", text: p.what, details: p.more, dates: `${p.from}/${p.to}`, ctz: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata", recur: `RRULE:${p.rule}Z` });

export function resolve(game) {
  document.querySelector("dialog.resolve")?.remove(); const inn = game.inn, title = inn && !inn.done && !inn.closed ? game.state.cards[game.state.current]?.title || "" : "", y = year(), box = document.createElement("dialog"); box.className = "resolve"; box.setAttribute("aria-labelledby", "resolve-title");
  box.innerHTML = `<style>
    dialog.resolve { width: min(470px, calc(100% - 32px)); max-height: calc(100dvh - 32px); padding: 26px 28px 24px; border: 3px solid var(--ink); border-radius: 22px; box-shadow: 0 10px 0 var(--ink); background: #fff; color: var(--ink); overflow: auto; } dialog.resolve::backdrop { background: #04140dcc; }
    .resolve h2 { margin: 0 44px 10px 0; font: 800 31px/1.05 var(--title); letter-spacing: -.03em; } .resolve h2 i { font-style: normal; color: var(--ball); } .resolve p { margin: 0; font: 500 17px/1.45 var(--ui); } .resolve .small { margin-top: 12px; font-size: 14.5px; color: var(--ink-soft); }
    .resolve .shut { position: absolute; top: 14px; right: 14px; width: 44px; height: 44px; padding: 0; display: grid; place-items: center; border: 2.5px solid var(--ink); border-radius: 13px; background: #fff; }
    .resolve fieldset { border: 0; margin: 18px 0 20px; padding: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; } .resolve label { display: flex; align-items: center; gap: 9px; font: 600 16.5px/1.2 var(--ui); min-height: 44px; }
    .resolve input[type=time] { min-height: 46px; border: 2.5px solid var(--ink); border-radius: 13px; padding: 0 12px; font: 700 18px/1 var(--ui); background: var(--cream); } .resolve input[type=checkbox] { width: 22px; height: 22px; margin: 0; accent-color: var(--green); } .resolve .go { display: grid; gap: 8px; justify-items: center; } .resolve .go .btn { width: 100%; }
  </style><button type="button" class="shut" data-shut aria-label="Close"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <h2 id="resolve-title">My resolution for <i>${y}</i></h2><p><b>One over a day.</b> Ten pages, about five minutes. Your calendar reminds you, and ${title ? `<b>${esc(title)}</b> opens on your page.` : "the book opens on your page."}</p>
    <fieldset><label>Every day at <input type="time" value="21:00" required></label><label><input type="checkbox"> Monday to Friday only</label></fieldset>
    <div class="go"><button type="button" class="btn red" data-file>Add to my calendar</button><a class="link" data-google target="_blank" rel="noopener">Or open Google Calendar</a></div><p class="small" role="status">It goes into your own calendar, and we keep nothing. You can delete it there at any time.</p>`;
  document.body.append(box); const $ = s => box.querySelector(s), mine = () => plan({ time: $("[type=time]").value || "21:00", week: $("[type=checkbox]").checked, title }), fresh = () => { $("[data-google]").href = google(mine()); };
  box.oninput = fresh; fresh(); const shut = () => box.close(); box.onclose = () => { box.remove(); removeEventListener("popstate", shut); }; addEventListener("popstate", shut);
  box.onclick = e => {
    if (e.target === box || e.target.closest("[data-shut]")) return shut();
    if (e.target.closest("[data-file]")) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([file(mine())], { type: "text/calendar" })); a.download = `one-over-a-day-${y}.ics`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); $(".small").textContent = "Open the file that has just been saved, and your calendar takes it from there."; }
  };
  box.showModal(); $("[data-file]").focus({ preventScroll: true });
}
