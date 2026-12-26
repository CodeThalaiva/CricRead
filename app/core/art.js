/* Every drawing in the game, as text you can put inside a page. DONE: use these, so all the screens look like one place.
   One pen: INK for the outline, QUIET for the lines inside, white faces, and red only for the ball.
   Pictures of each one in use are in docs/screens. */
import { over } from "./rules.js";
const random = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const INK = "#0F2A1E", QUIET = "#86A494", FIELD = "#CFE0D6", GREEN = "#0E5A3A", RED = "#C8162C", FONT = "Geist, Indic, system-ui, sans-serif";
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export { esc };                                          // use it on anything a reader or a file typed: ${art.esc(book.title)}

/* The people in the stands. card: what some of them hold up, such as "6". wild: 0 (sitting) to 1 (all arms up).
   Put it inside <svg viewBox="0 0 1440 400" preserveAspectRatio="xMidYMax slice">...</svg> */
export function crowd({ rows = 5, cols = 25, dx = 61, dy = 66, top = 88, size = 1.5, wild = .7, card = "", seed = 29 } = {}) {
  const r = random(seed); let people = "", cards = "";
  for (let row = 0; row < rows; row++) for (let c = 0; c < cols; c++) {
    const t = `translate(${(c * dx + (row % 2 ? dx / 2 : 0) - 6 + r() * dx / 6).toFixed(1)} ${(top + row * dy + r() * 8).toFixed(1)}) scale(${size})`, d = `animation-delay:${(-r() * .84).toFixed(2)}s`;
    const holds = card && r() < .13, up = r() < wild * .3, arms = holds ? "M-13 32 L-17 -12 M13 32 L17 -12" : up ? "M-13 32 L-24 -7 M13 32 L24 -7" : "";
    people += `<g transform="${t}"><g${wild ? ` class="jump" style="${d}"` : ""} stroke="${QUIET}" stroke-width="1.3" stroke-linecap="round" fill="#fff">${arms ? `<path d="${arms}" fill="none" stroke-width="1.6"/>` : ""}<path d="M-17 58 Q-17 21 0 21 Q17 21 17 58Z"/><circle cy="8" r="11"/></g></g>`;
    if (holds) { const w = 24 + String(card).length * 17; cards += `<g transform="${t}"><g class="jump" style="${d}"><rect x="${-w / 2}" y="-52" width="${w}" height="40" rx="5" fill="#fff" stroke="${INK}" stroke-width="1.6"/><text y="-21" text-anchor="middle" font-family="${FONT}" font-weight="600" font-size="31" fill="${RED}">${esc(card)}</text></g></g>`; }
  }
  return people + cards;
}

/* The dark crowd holding up EK PANNA AUR! Put it inside <svg viewBox="0 0 1440 250" preserveAspectRatio="xMidYMax slice">. The cards have the class "word", so you can bring them up later. */
export function chantCrowd(words = ["EK", "PANNA", "AUR!"]) {
  const r = random(7), W = [84, 178, 134], X = [42, 187, 357]; let out = "";
  for (let row = 0; row < 2; row++) for (let c = 0; c < 26; c++) { const fill = row ? "#3A1322" : "#4D1B2D"; out += `<g transform="translate(${(c * 58 + (row ? 28 : 0) - 8 + r() * 8).toFixed(0)} ${(132 + row * 52 + r() * 8).toFixed(0)}) scale(1.350)"><g class="jump" style="animation-delay:${(-r()).toFixed(2)}s"><path d="${r() < .55 ? "M-14 32 L-25 -8 M14 32 L25 -8" : "M-14 32 L-22 8 M14 32 L24 -10"}" stroke="${fill}" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M-18 90 V44 Q-17 19 0 19 Q17 19 18 44 V90Z" fill="${fill}"/><circle cy="6" r="13" fill="${fill}"/></g></g>`; }
  for (let i = 0; i < 9; i++) { const k = i % 3, sun = k === 1; out += `<g class="word" style="--k:${i}"><g transform="translate(${24 + Math.floor(i / 3) * 474 + X[k]} ${150 + (i % 2) * 14}) rotate(${((i * 37) % 7) - 3})"><g class="jump" style="animation-delay:${(-k * .16).toFixed(2)}s"><rect x="${-W[k] / 2}" y="-31" width="${W[k]}" height="60" rx="4" fill="${sun ? "#FFD23F" : "#fff"}"/><text y="19" text-anchor="middle" font-family="Teko, Impact, sans-serif" font-weight="700" font-size="58" fill="${sun ? "#13201A" : "#D4213D"}">${words[k]}</text></g></g></g>`; }
  return out;
}

/* The third umpire. Move [data-brow], [data-tash] and [data-lip] to make him talk. */
export const umpire = () => `<svg viewBox="0 0 400 600" role="img" aria-label="The third umpire in a white hat and coat, one eyebrow raised, a hand behind his ear" style="display:block;width:100%">
    <path d="M0 600 V520 Q8 424 118 402 L262 402 Q352 418 372 520 V600Z" fill="#F3F4EF"/>
    <path d="M150 396 L190 470 L230 396Z" fill="#DDE7E1"/>
    <path d="M180 440 L200 440 L212 600 H168Z" fill="#D4213D"/>
    <path d="M146 398 L186 520 L176 600 H128 L96 420Z" fill="#fff"/><path d="M234 398 L194 520 L204 600 H252 L284 420Z" fill="#fff"/>
    <path d="M146 398 L186 520 L176 600 M234 398 L194 520 L204 600" fill="none" stroke="#C3CBC6" stroke-width="4"/>
    <rect x="158" y="350" width="64" height="66" rx="20" fill="#8A5229"/>
    <ellipse cx="190" cy="290" rx="78" ry="92" fill="#A86B3C"/>
    <ellipse cx="114" cy="296" rx="14" ry="22" fill="#A86B3C"/><ellipse cx="268" cy="296" rx="16" ry="25" fill="#A86B3C"/>
    <circle cx="160" cy="280" r="8" fill="#1D120D"/><circle cx="222" cy="280" r="8" fill="#1D120D"/>
    <path d="M138 258 Q158 250 178 260" fill="none" stroke="#1D120D" stroke-width="10" stroke-linecap="round"/>
    <path data-brow d="M204 238 Q226 220 246 240" fill="none" stroke="#1D120D" stroke-width="10" stroke-linecap="round"/>
    <path d="M190 282 Q178 312 196 316" fill="none" stroke="#7C4720" stroke-width="7" stroke-linecap="round"/>
    <path data-tash d="M190 330 Q160 316 130 338 Q116 346 112 332 Q126 360 160 354 Q180 352 190 342 Q200 352 220 354 Q254 360 268 332 Q264 346 250 338 Q220 316 190 330Z" fill="#1D120D"/>
    <path data-lip d="M172 364 Q190 372 210 362" fill="none" stroke="#7C4720" stroke-width="7" stroke-linecap="round"/>
    <path d="M112 214 Q108 118 190 112 Q272 118 268 214Z" fill="#fff"/>
    <path d="M112 176 Q190 198 268 176 L269 208 Q190 230 111 208Z" fill="#2F7D38"/>
    <ellipse cx="190" cy="224" rx="150" ry="25" fill="#fff"/><path d="M44 230 Q190 268 336 230 Q300 250 190 250 Q80 250 44 230Z" fill="#CFD6D2"/>
    <path d="M306 452 L366 520 L318 374" fill="none" stroke="#C3CBC6" stroke-width="66" stroke-linecap="round" stroke-linejoin="round"/><path d="M306 452 L366 520 L318 374" fill="none" stroke="#F3F4EF" stroke-width="58" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M282 352 Q264 322 274 290 Q280 270 294 276 Q300 262 312 270 Q326 264 330 282 Q346 290 344 318 Q342 352 322 368 Q300 376 282 352Z" fill="#A86B3C"/>
    <path d="M294 278 Q288 296 292 312 M312 272 Q308 292 311 310" fill="none" stroke="#7C4720" stroke-width="4" stroke-linecap="round"/></svg>`;

/* The presenter who asks the last question of the day (round 2) */
export const presenter = () => `<svg viewBox="0 0 270 380" role="img" aria-label="The presenter, in a yellow blazer, holds the microphone out to you" style="display:block;width:100%">
    <path d="M62 226 Q38 92 132 84 Q222 92 202 226 Q204 262 186 272 H76 Q58 258 62 226Z" fill="#1D120D"/>
    <rect x="112" y="222" width="42" height="56" rx="14" fill="#A86B3C"/>
    <path d="M2 380 V338 Q8 282 92 268 L176 268 Q246 282 258 330 L262 380Z" fill="#FFD23F"/>
    <path d="M100 268 L133 342 L166 268Z" fill="#fff"/><path d="M96 266 L133 350 L120 380 H88 L64 278Z" fill="#E8B51F"/><path d="M170 266 L133 350 L146 380 H178 L202 278Z" fill="#E8B51F"/>
    <ellipse cx="133" cy="180" rx="50" ry="60" fill="#C68642"/>
    <path d="M80 178 Q78 112 134 110 Q188 112 186 178 Q178 140 146 130 Q116 150 80 178Z" fill="#1D120D"/>
    <circle cx="114" cy="180" r="5.500" fill="#1D120D"/><circle cx="153" cy="180" r="5.500" fill="#1D120D"/>
    <path d="M103 164 Q113 158 123 164 M144 164 Q154 158 164 164" fill="none" stroke="#1D120D" stroke-width="5" stroke-linecap="round"/>
    <path data-lip d="M112 206 Q134 230 156 206Z" fill="#fff"/><path d="M133 184 Q127 197 136 198" fill="none" stroke="#8A5229" stroke-width="4" stroke-linecap="round"/>
    <path d="M196 366 L226 300" stroke="#FFD23F" stroke-width="42" stroke-linecap="round"/><path d="M196 366 L226 300" stroke="#E8B51F" stroke-width="4" stroke-linecap="round" transform="translate(-20 -6)"/>
    <circle cx="230" cy="282" r="19" fill="#C68642"/><rect x="222" y="226" width="17" height="62" rx="6" fill="#13201A"/><circle cx="230" cy="214" r="21" fill="#2B3A33"/><path d="M212 208 H248 M212 219 H248" stroke="#5E6F66" stroke-width="3"/>
    <path d="M218 270 H244 M218 281 H244 M219 292 H242" stroke="#A86B3C" stroke-width="5" stroke-linecap="round"/></svg>`;

/* A page with its number. The last digit counts, so it is red and the ball lies under it */
export function paper(page) {
  const s = String(page), rest = s.slice(0, -1), size = rest.length > 1 ? 150 : 200;
  return `<svg viewBox="0 0 300 390" role="img" aria-label="Page ${s}. The last digit is ${s.at(-1)}" style="display:block;width:100%"><path d="M12 6 H288 V384 H12Z" fill="#fff" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><path d="M42 48 H258 M42 72 H258 M42 96 H258 M42 120 H190" stroke="${QUIET}" stroke-width="2" stroke-linecap="round"/>
    <text x="150" y="300" text-anchor="middle" font-family="${FONT}" font-weight="600" font-size="${size}" letter-spacing="-8"><tspan fill="#fff" stroke="${QUIET}" stroke-width="2">${rest}</tspan><tspan fill="${RED}">${s.at(-1)}</tspan></text>${seam(rest ? 150 + size * .3 : 150, 345, 17)}</svg>`;
}
const seam = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(20)"><circle r="${r}" fill="${RED}"/><path d="M${-r * .14} ${-r * .95} V${r * .95} M0 ${-r * .97} V${r * .97} M${r * .14} ${-r * .95} V${r * .95}" stroke="#fff" stroke-width="${(r * .055).toFixed(2)}" stroke-linecap="round"/></g>`;

/* The wagon wheel: one line for every scoring page, red for a four or a six. shots come from rules.wheel(inn). Today's are bright, with their page numbers.
   faded: the next morning, before the new ball is seen off. bright: a finished book. */
export function wheel(shots, { faded = false, bright = false } = {}) {
  const len = { 1: 112, 2: 176, 4: 264, 6: 298 }, today = shots.filter(s => s.today), few = today.length <= 6; let old = "", fresh = "";
  for (const s of shots) {
    const a = ((s.page / 2 - 1) * 137.5 - 70) * Math.PI / 180, x = (320 + Math.cos(a) * len[s.runs]).toFixed(1), y = (320 + Math.sin(a) * len[s.runs]).toFixed(1), d = `M320 320 L${x} ${y}`;
    if ((s.today || bright) && !faded) fresh += `<g><title>Page ${s.page}: ${s.runs}</title><path d="${d}" stroke="${s.runs > 3 ? RED : GREEN}" stroke-width="${s.runs > 3 ? 5 : 3}" stroke-linecap="round"/>${few && !bright ? `<circle cx="${x}" cy="${y}" r="21" fill="#fff" stroke="${INK}" stroke-width="2.4"/><text x="${x}" y="${+y + 7}" text-anchor="middle" font-family="${FONT}" font-weight="600" font-size="20" fill="${INK}">${s.page}</text>` : `<circle cx="${x}" cy="${y}" r="8" fill="${s.runs > 3 ? RED : GREEN}"/>`}</g>`;
    else old += `<g><path d="${d}" stroke="${QUIET}" stroke-width="2" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="5" fill="#fff" stroke="${QUIET}" stroke-width="2"/></g>`;
  }
  return `<svg viewBox="0 0 640 640" role="img" aria-label="Your wagon wheel: ${shots.length} scoring pages, ${today.length} of them today" style="display:block;width:100%"><circle cx="320" cy="320" r="296" fill="${FIELD}" stroke="${INK}" stroke-width="2.4"/><circle cx="320" cy="320" r="266" fill="none" stroke="${INK}" stroke-width="2"/><circle cx="320" cy="320" r="150" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="7 9"/><rect x="304" y="268" width="32" height="104" fill="#fff" stroke="${INK}" stroke-width="2"/><path d="M304 284 H336 M304 356 H336" stroke="${INK}" stroke-width="2"/><g fill="none">${old}${fresh}</g>${seam(320, 320, 13)}</svg>`;
}

/* Three stumps. With no calls they stand and wait. With calls such as ["safe", "call", "gone"], each shows what happened to it.
   To show them one after another, draw it three times: ["safe", "", ""], then ["safe", "call", ""], then all three.
   Nothing moves yet. Animate the classes: .stump.gone falls, .stump.call wobbles, .bail.off flies, .ball rolls in. */
export function stumps(calls) {
  const X = [122, 360, 598], one = (x, c) => `<g class="stump ${c || ""}" style="transform-origin:${x}px 476px"><path d="M${x - 17} 476 V80 Q${x - 17} 63 ${x} 63 Q${x + 17} 63 ${x + 17} 80 V476Z" fill="#fff" stroke="${c === "gone" ? QUIET : INK}" stroke-width="2.6"/><path d="M${x - 17} 128 H${x + 17} M${x - 17} 142 H${x + 17} M${x - 17} 156 H${x + 17} M${x - 17} 170 H${x + 17}" stroke="${c === "gone" ? QUIET : RED}" stroke-width="3"/><path d="M${x + 8} 184 V466" stroke="${QUIET}" stroke-width="1.6"/>${c === "safe" ? `<circle cx="${x}" cy="250" r="27" fill="${GREEN}"/><path d="M${x - 12} 251 L${x - 3} 260 L${x + 13} 241" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` : ""}</g>`;
  const bail = (x, a, b) => `<g class="bail ${a === "gone" || b === "gone" ? "off" : ""}" style="transform-origin:${x + 119}px 53px"><rect x="${x + 2}" y="46" width="234" height="15" rx="7.5" fill="#fff" stroke="${INK}" stroke-width="2.4"/></g>`;
  return `<svg viewBox="0 0 720 560" role="img" aria-label="${calls ? "The stumps: " + calls.map(c => ({ safe: "standing", call: "wobbling but standing", gone: "fallen" })[c] || "still to come").join(", ") : "Three stumps, with the bails on"}" style="display:block;width:100%;overflow:visible"><path d="M150 560 L236 400 H484 L570 560Z" fill="#fff" stroke="${INK}" stroke-width="2.2"/><path d="M-20 476 H740" stroke="${INK}" stroke-width="2.4"/>
    ${X.map((x, i) => one(x, calls?.[i])).join("")}${bail(118, calls?.[0], calls?.[1])}${bail(364, calls?.[1], calls?.[2])}<g class="ball">${seam(516, 512, 32)}</g></svg>`;
}

/* The heavy roller on the pitch. done: 0 to 1, how much of the pitch is ready. Call it again as the book gets ready, or move [data-go] and turn [data-wheel] yourself. */
export function roller(done = 0) {
  const x = Math.round(1040 * done), to = 176 + x;
  return `<svg viewBox="0 0 1440 330" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A heavy roller. ${Math.round(done * 100)}% of the pitch is ready" style="display:block;width:100%;height:100%"><path d="M0 288 H1440" stroke="${INK}" stroke-width="2.4"/><rect x="96" y="236" width="1248" height="52" fill="${FIELD}" stroke="${INK}" stroke-width="2"/><path d="M${Math.min(1330, to + 30)} 262 H1330" stroke="${QUIET}" stroke-width="2" stroke-dasharray="3 12" stroke-linecap="round"/><rect x="96" y="236" width="${to - 96}" height="52" fill="#fff" stroke="${INK}" stroke-width="2"/><path d="M150 236 V288 M166 236 V288" stroke="${INK}" stroke-width="2"/>
    ${[106, 119, 132].map(v => `<rect x="${v}" y="142" width="8" height="112" rx="4" fill="#fff" stroke="${INK}" stroke-width="2"/>`).join("")}
    <g transform="translate(${x} 0)"><g data-go><path d="M176 170 L64 96 M64 96 L44 122" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><path d="M176 170 L64 96 M64 96 L44 122" fill="none" stroke="#fff" stroke-width="7.500" stroke-linecap="round" stroke-linejoin="round"/><circle cx="176" cy="170" r="80" fill="#fff" stroke="${INK}" stroke-width="2.6"/><circle cx="176" cy="170" r="66" fill="none" stroke="${QUIET}" stroke-width="2"/><g data-wheel style="transform-box:fill-box;transform-origin:center"><circle cx="176" cy="170" r="66" fill="none"/><path d="M176 104 V236 M110 170 H242" stroke="${QUIET}" stroke-width="2"/></g>${seam(176, 170, 15)}</g></g></svg>`;
}

/* A book's cover, with its title. b: a card from the shelf, or a book. tall: 172 to 200, so that books on a shelf aren't all the same height. on: this one is chosen. */
const NAMES = { idgah: "ईदगाह", devdas: "দেবদাস", "ponniyin-selvan": "பொன்னியின் செல்வன்", kanyasulkam: "కన్యాశుల్కం", indulekha: "ഇന്ദുലേഖ", "shyamchi-aai": "श्यामची आई", kabuliwala: "কাবুলিওয়ালা" };      // the title in its own script
export function cover(b, tall = 186) {
  const own = NAMES[b.id], red = b.id === "super-over" || b.cover === "door", ink = red ? "#fff" : INK, lines = [], max = own ? 10 : 11;
  for (const w of String(own || b.title || "My book").split(/\s+/)) (lines.length && (lines.at(-1) + " " + w).length <= max ? lines[lines.length - 1] += " " + w : lines.push(w));
  return `<svg viewBox="0 0 150 ${tall}" role="img" aria-label="${esc(b.title)}" style="display:block;width:100%;overflow:visible"><path d="M1.500 ${tall} V6 Q1.500 1.500 6 1.500 H141 Q148.500 1.500 148.500 9 V${tall}" fill="${red ? RED : "#fff"}" stroke="${INK}" stroke-width="2"/><path d="M12 1.500 V${tall} M22 ${tall} V13 H138 V${tall}" fill="none" stroke="${red ? "#F0A6AE" : QUIET}" stroke-width="1.200"/>
    ${lines.slice(0, 3).map((l, i) => { const size = Math.min(own ? 24 : 23, (own ? 140 : 190) / Math.max(1, [...l].length)); return `<text x="31" y="${46 + i * 26}" font-family="Geist, Indic, sans-serif" font-weight="600" font-size="${size.toFixed(1)}" letter-spacing="-.4" fill="${ink}">${esc(l.length > 14 ? l.slice(0, 13) + "…" : l)}</text>`; }).join("")}${red ? `<circle cx="118" cy="${tall - 22}" r="8" fill="none" stroke="#fff" stroke-width="1.600"/><path d="M114 ${tall - 15} L122 ${tall - 29}" stroke="#fff" stroke-width="1.600"/>` : seam(118, tall - 22, 8)}</svg>`;
}

/* Small shared pieces */
export const mic = (size = 38) => `<svg width="${Math.round(size * .68)}" height="${size}" viewBox="0 0 26 38" aria-hidden="true"><rect x="7" y="1" width="12" height="21" rx="6" fill="#0F2A1E"/><path d="M2 17 a11 11 0 0 0 22 0 M13 28 v8 M6 36 h14" stroke="#0F2A1E" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
export const bars = () => `<span class="bars" aria-hidden="true">${[10, 18, 26, 14, 32, 20, 12, 24, 10].map(h => `<i style="--h:${h}"></i>`).join("")}</span>`;
export const arrow = `<svg width="22" height="18" viewBox="0 0 20 17" aria-hidden="true"><path d="M2 8.500 H17 M11 2.500 L17 8.500 L11 14.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
export const dots = (game, just) => `<ol class="dots" aria-label="This over">${over(game.inn, game.book).map(d => `<li class="${d.page === just ? "just" : d.state}" aria-label="${d.label === "W" ? "wicket ball" : d.label}${d.state === "now" ? ", you are here" : ""}">${d.label}</li>`).join("")}</ol>`;
export const radio = () => `<svg width="190" height="150" viewBox="0 0 190 150" role="img" aria-label="An old transistor radio" style="flex: none"><path d="M150 40 L182 4" stroke="#C3CBC6" stroke-width="4" stroke-linecap="round"/><circle cx="183" cy="4" r="4" fill="#C3CBC6"/><path d="M40 38 Q40 22 56 22 H124 Q140 22 140 38" fill="none" stroke="#C79B4B" stroke-width="7"/><rect x="4" y="36" width="176" height="110" rx="12" fill="#D4213D"/><rect x="14" y="46" width="92" height="90" rx="7" fill="#8E1227"/><path d="M24 58 H96 M24 70 H96 M24 82 H96 M24 94 H96 M24 106 H96 M24 118 H96" stroke="#F0B9C1" stroke-width="4" stroke-linecap="round"/><rect x="114" y="48" width="58" height="28" rx="4" fill="#FFF2C9"/><path d="M120 62 H166 M126 56 V68 M136 58 V66 M146 58 V66 M158 56 V68" stroke="#13201A" stroke-width="2"/><path d="M140 51 V73" stroke="#D4213D" stroke-width="3.500"/><circle cx="129" cy="106" r="13" fill="#FFD23F"/><circle cx="158" cy="106" r="13" fill="#FFD23F"/><path d="M129 106 L136 98 M158 106 L152 96" stroke="#13201A" stroke-width="4" stroke-linecap="round"/></svg>`;
export const sun = () => `<svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true" style="flex: none"><circle cx="46" cy="46" r="23" fill="#FFC21A"/><path d="M46 6 V15 M46 77 V86 M6 46 H15 M77 46 H86 M17.700 17.700 L24 24 M68 68 L74.300 74.300 M17.700 74.300 L24 68 M68 24 L74.300 17.700" stroke="#FFC21A" stroke-width="7" stroke-linecap="round"/></svg>`;
export const ball = (size = 66) => `<svg width="${size}" height="${size}" viewBox="0 0 66 66" aria-hidden="true" style="flex: none">${seam(33, 33, 32)}</svg>`;
export const brand = `<svg width="24" height="24" viewBox="0 0 66 66" aria-hidden="true">${seam(33, 33, 32)}</svg>Book Cricket`;      // the ball and the name, for class="brand"
/* A voice recording, drawn as bars. levels: numbers from 0 to 1. played: 0 to 1, how much is red. */
export const wave = (levels, played = 0) => `<svg viewBox="0 0 ${levels.length * 10} 70" preserveAspectRatio="none" aria-hidden="true" style="flex:1;min-width:0;height:70px">${levels.map((v, i) => { const h = 6 + v * 60; return `<rect x="${i * 10}" y="${(35 - h / 2).toFixed(1)}" width="5" height="${h.toFixed(1)}" rx="2.500" fill="${i / levels.length < played ? GREEN : QUIET}"/>`; }).join("")}</svg>`;
