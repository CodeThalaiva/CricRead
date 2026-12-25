/* Every drawing in the game, as text you can put inside a page. DONE: use these, so all the screens look like one place.
   Pictures of each one in use are in docs/screens. */
import { over } from "./rules.js";
const random = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const SHIRTS = ["#2F6FDE", "#ffffff", "#FF8A1F", "#FFD23F", "#E0457B", "#2BB3A3", "#D4213D", "#9A6BE0"], SKINS = ["#8D5524", "#A86B3C", "#C68642", "#6B4226", "#DDA569"];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export { esc };                                          // use it on anything a reader or a file typed: ${art.esc(book.title)}

/* The people in the stands. card: what some of them hold up, such as "6". wild: 0 (sitting) to 1 (all arms up).
   Put it inside <svg viewBox="0 0 1440 400" preserveAspectRatio="xMidYMax slice">...</svg> */
export function crowd({ rows = 5, cols = 25, dx = 61, dy = 66, top = 88, size = 1.5, wild = .7, card = "", seed = 29 } = {}) {
  const r = random(seed); let people = "", cards = "";
  for (let row = 0; row < rows; row++) for (let c = 0; c < cols; c++) {
    const t = `translate(${(c * dx + (row % 2 ? dx / 2 : 0) - 6 + r() * dx / 6).toFixed(1)} ${(top + row * dy + r() * 8).toFixed(1)}) scale(${size})`, d = `animation-delay:${(-r() * .84).toFixed(2)}s`;
    const holds = card && r() < .21, up = r() < wild, skin = SKINS[Math.floor(r() * 5)], shirt = SHIRTS[Math.floor(r() * 8)];
    const arms = holds ? "M-14 30 L-17 -14 M14 30 L17 -14" : !wild ? "" : up ? "M-14 30 L-25 -9 M14 30 L25 -9" : "M-14 30 L-26 14 M14 30 L24 -12";
    people += `<g transform="${t}"><g${wild ? ` class="jump" style="${d}"` : ""}>${arms ? `<path d="${arms}" stroke="${skin}" stroke-width="7" stroke-linecap="round" fill="none"/>` : ""}<path d="M-17 56 Q-17 19 0 19 Q17 19 17 56Z" fill="${shirt}"/><circle cy="7" r="12" fill="${skin}"/><path d="M-12 6 Q-11 -8 0 -8 Q11 -8 12 6 Q0 -3 -12 6Z" fill="#241611"/>${wild ? '<circle cx="-4" cy="6" r="1.500" fill="#241611"/><circle cx="4" cy="6" r="1.500" fill="#241611"/><path d="M-5 10 Q0 18 5 10Z" fill="#fff"/>' : ""}</g></g>`;
    if (holds) { const sun = r() < .4, w = 26 + String(card).length * 20; cards += `<g transform="${t}"><g class="jump" style="${d}"><rect x="${-w / 2}" y="-52" width="${w}" height="40" rx="3" fill="${sun ? "#FFD23F" : "#fff"}"/><text y="-19" text-anchor="middle" font-family="Teko, Impact, sans-serif" font-weight="700" font-size="42" fill="${sun ? "#13201A" : "#D4213D"}">${esc(card)}</text></g></g>`; }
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

/* The page number on a torn page, with its last digit circled in red pen */
export function paper(page) {
  const s = String(page), rest = s.slice(0, -1), big = rest.length > 1 ? 150 : 238;
  return `<svg viewBox="0 0 380 372" role="img" aria-label="Page ${s}. The last digit is ${s.at(-1)}" style="display:block;width:100%">
    <path d="M14 14 H366 V286 Q352 300 330 304 Q318 330 300 358 H14Z" fill="#0E1A13" opacity=".35" transform="translate(9 13)"/>
    <path d="M14 14 H366 V286 L300 358 H14Z" fill="#FDFDFB"/>
    <path d="M366 286 Q338 284 314 292 Q312 322 300 358Z" fill="#D5DAD6"/>
    <text x="190" y="262" text-anchor="end" font-family="Literata, Georgia, serif" font-weight="600" font-size="${big}" fill="#A9B3AD">${rest}</text><text x="194" y="262" font-family="Literata, Georgia, serif" font-weight="600" font-size="238" fill="#1B211E">${s.at(-1)}</text><path d="M306 62 C226 36 176 92 180 178 C184 262 246 306 304 276 C362 246 372 128 316 76 C284 48 236 52 206 84" fill="none" stroke="#D4213D" stroke-width="13" stroke-linecap="round"/></svg>`;
}

/* The wagon wheel: one line for every scoring page. shots come from rules.wheel(inn). Today's are bright, with their page numbers.
   faded: the next morning, before the new ball is seen off. bright: a finished book. */
export function wheel(shots, { faded = false, bright = false } = {}) {
  const len = { 1: 112, 2: 176, 4: 264, 6: 298 }, today = shots.filter(s => s.today), few = today.length <= 6; let old = "", fresh = "";
  for (const s of shots) {
    const a = ((s.page / 2 - 1) * 137.5 - 70) * Math.PI / 180, x = (320 + Math.cos(a) * len[s.runs]).toFixed(1), y = (320 + Math.sin(a) * len[s.runs]).toFixed(1), w = s.runs > 3 ? 8 : 6, d = `M320 320 L${x} ${y}`;
    if (bright) fresh += `<path d="${d}" stroke="#13201A" stroke-width="${w + 7}" stroke-linecap="round"/><path d="${d}" stroke="${s.runs > 3 ? "#FFD23F" : "#fff"}" stroke-width="${w + 1}" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="10" fill="${s.runs > 3 ? "#FFD23F" : "#fff"}"/>`;
    else if (s.today && !faded) fresh += `<g><title>Page ${s.page}: ${s.runs}</title><path d="${d}" stroke="#13201A" stroke-width="${w + 6}" stroke-linecap="round"/><path d="${d}" stroke="#FFD23F" stroke-width="${w}" stroke-linecap="round"/>${few ? `<circle cx="${x}" cy="${y}" r="20" fill="#fff" stroke="#13201A" stroke-width="3"/><text x="${x}" y="${+y + 9}" text-anchor="middle" font-family="Teko, Impact, sans-serif" font-weight="600" font-size="27" fill="#13201A">${s.page}</text>` : `<circle cx="${x}" cy="${y}" r="10" fill="#FFD23F"/>`}</g>`;
    else old += `<g opacity="${faded ? (s.today ? .75 : .38) : .62}"><path d="${d}" stroke="${faded ? "#fff" : "#DDF0DD"}" stroke-width="${w - 2}" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="6" fill="${faded ? "#fff" : "#DDF0DD"}"/></g>`;
  }
  return `<svg viewBox="0 0 640 640" role="img" aria-label="Your wagon wheel: ${shots.length} scoring pages, ${today.length} of them today" style="display:block;width:100%"><circle cx="320" cy="320" r="288" fill="${faded ? "#8DBE93" : "#4BA24E"}"/><circle cx="320" cy="320" r="266" fill="none" stroke="#fff" stroke-width="7"/><circle cx="320" cy="320" r="150" fill="${faded ? "#9ACBA0" : "#57AE5A"}"/><circle cx="320" cy="320" r="150" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="3 12" stroke-linecap="round"/><rect x="306" y="276" width="28" height="88" rx="2" fill="#DDB877"/><g fill="none">${old}${fresh}</g></svg>`;
}

/* People with their hands on their heads. Used behind the stumps when one falls or wobbles. */
const gasp = () => Array.from({ length: 13 }, (_, i) => `<g transform="translate(${6 + i * 59} ${i % 2 ? 306 : 322}) scale(1.150)" fill="#1D4129"><path d="M-18 110 V44 Q-17 19 0 19 Q17 19 18 44 V110Z"/><circle cy="4" r="13"/><path d="M-15 34 L-27 14 L-12 0 M15 34 L27 14 L12 0" fill="none" stroke="#1D4129" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>`).join("");

/* Three stumps. With no calls they stand and wait. With calls such as ["safe", "call", "gone"], each shows what happened to it.
   To show them one after another, draw it three times: ["safe", "", ""], then ["safe", "call", ""], then all three.
   Nothing moves yet. Animate the classes: .stump.gone falls, .stump.call wobbles, .bail.off flies, .ball rolls in. */
export function stumps(calls) {
  const X = [122, 360, 598], one = (x, c) => {
    const wood = c === "gone" ? ["#FF4A5C", "#C81F37", "#fff"] : c === "call" ? ["#FFE08A", "#E0B13C", "#5A1F33"] : ["#E8C477", "#C79B4B", c === "safe" ? "#2F7D38" : "#5A1F33"];
    return `<g class="stump ${c || ""}" style="transform-origin:${x}px 476px"><path d="M${x - 21} 476 V78 Q${x - 21} 62 ${x} 62 Q${x + 21} 62 ${x + 21} 78 V476Z" fill="${wood[0]}"/><path d="M${x + 8} 476 V66 Q${x + 21} 68 ${x + 21} 78 V476Z" fill="${wood[1]}"/><path d="M${x - 21} 128 H${x + 21} V142 H${x - 21}Z M${x - 21} 150 H${x + 21} V156 H${x - 21}Z" fill="${wood[2]}"/>${c === "safe" ? `<circle cx="${x}" cy="236" r="30" fill="#2F7D38"/><path d="M${x - 14} 237 L${x - 4} 248 L${x + 15} 225" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` : ""}</g>`;
  }, light = (x, c) => (c === "gone" || c === "call" ? `<ellipse cx="${x}" cy="250" rx="150" ry="250" fill="url(#${c})"/>` : "");
  const bail = (x, a, b) => { const hit = a === "gone" || b === "gone"; return `<g class="bail ${hit ? "off" : ""}" style="transform-origin:${x + 119}px 53px"><rect x="${x}" y="44" width="238" height="18" rx="9" fill="${hit ? "#FF4A5C" : "#FFD23F"}"/><rect x="${x + 32}" y="48" width="170" height="5" rx="2.500" fill="${hit ? "#FFC9CF" : "#FFF2B8"}"/></g>`; };
  return `<svg viewBox="0 0 720 560" role="img" aria-label="${calls ? "The stumps: " + calls.map(c => ({ safe: "standing", call: "wobbling but standing", gone: "fallen" })[c] || "still to come").join(", ") : "Three stumps in the floodlight, with lit bails"}" style="display:block;width:100%;overflow:visible"><defs><radialGradient id="spot"><stop offset="0" stop-color="#F6F1C9" stop-opacity=".42"/><stop offset="1" stop-color="#F6F1C9" stop-opacity="0"/></radialGradient><radialGradient id="gone"><stop offset="0" stop-color="#FF3B4E" stop-opacity=".55"/><stop offset="1" stop-color="#FF3B4E" stop-opacity="0"/></radialGradient><radialGradient id="call"><stop offset="0" stop-color="#FFD23F" stop-opacity=".45"/><stop offset="1" stop-color="#FFD23F" stop-opacity="0"/></radialGradient></defs>
    ${calls?.some(c => c !== "safe" && c) ? gasp() : ""}<path d="M150 560 L236 400 H484 L570 560Z" fill="#C9A76A"/><path d="M60 476 H660" stroke="#fff" stroke-width="8"/>${calls ? calls.map((c, i) => light(X[i], c)).join("") : '<ellipse cx="360" cy="250" rx="430" ry="330" fill="url(#spot)"/>'}
    ${X.map((x, i) => one(x, calls?.[i])).join("")}${bail(118, calls?.[0], calls?.[1])}${bail(364, calls?.[1], calls?.[2])}
    <g class="ball"><circle cx="516" cy="512" r="32" fill="#D4213D"/><path d="M493 490 Q516 512 494 535 M500 485 Q526 512 501 540" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="4 5"/></g></svg>`;
}

/* Two groundsmen push the heavy roller. done: 0 to 1, how much of the pitch is ready. Call it again as the book gets ready, or move [data-go] and turn [data-wheel] yourself. */
export function roller(done = 0) {
  const x = Math.round(560 * done), to = 616 - 430 + x;
  return `<svg viewBox="0 0 1440 330" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Two ground staff push a heavy roller. ${Math.round(done * 100)}% of the pitch is ready" style="display:block;width:100%;height:100%"><rect x="96" y="196" width="1248" height="92" rx="4" fill="#7E8B3E"/><path d="M700 214 l8 -9 M742 262 l9 -9 M790 224 l7 -10 M836 270 l8 -9 M884 218 l9 -9 M930 256 l7 -9 M978 230 l9 -10 M1022 268 l8 -9 M1068 214 l8 -9 M1114 252 l8 -9 M1162 226 l9 -9 M1208 264 l8 -9 M1254 218 l8 -9 M1298 250 l8 -9" stroke="#A9B45C" stroke-width="5" stroke-linecap="round"/>
    <rect x="96" y="196" width="${to - 96}" height="92" rx="4" fill="#DDB877"/><path d="M96 212 H${to} M96 242 H${to} M96 272 H${to}" stroke="#CFA763" stroke-width="3"/><path d="M190 190 V294 M150 190 V294" stroke="#fff" stroke-width="6"/>
    <g fill="#E8C477" stroke="#B98B3C" stroke-width="2"><rect x="116" y="112" width="9" height="122" rx="4"/><rect x="130" y="118" width="9" height="122" rx="4"/><rect x="144" y="124" width="9" height="122" rx="4"/></g>
    <g transform="translate(${x - 430} 0)"><g data-go>
    <g stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M430 262 L446 214 L426 176 M446 214 L476 232 L470 264" stroke="#26382F" stroke-width="17"/><path d="M426 178 L446 108" stroke="#FFD23F" stroke-width="40"/><path d="M446 116 L486 146 L528 142" stroke="#8D5524" stroke-width="13"/>
    <path d="M344 272 L362 226 L344 186 M362 226 L392 242 L388 274" stroke="#13201A" stroke-width="17"/><path d="M344 188 L366 118" stroke="#E0457B" stroke-width="40"/><path d="M366 126 L412 158 L500 152" stroke="#C68642" stroke-width="13"/>
    </g>
    <circle cx="462" cy="72" r="22" fill="#8D5524"/><path d="M438 66 Q444 42 466 46 Q488 50 486 66Z" fill="#fff"/><path d="M484 60 L504 66 L484 68Z" fill="#fff"/>
    <circle cx="384" cy="82" r="22" fill="#C68642"/><path d="M360 76 Q366 52 388 56 Q410 60 408 76Z" fill="#241611"/>
    <path d="M500 150 L616 208" stroke="#26382F" stroke-width="13" stroke-linecap="round"/>
    <circle cx="626" cy="210" r="80" fill="#8C9791"/><circle cx="626" cy="210" r="66" fill="#AEB8B2"/>
    <g data-wheel style="transform-box:fill-box;transform-origin:center"><circle cx="626" cy="210" r="66" fill="none"/><path d="M626 148 V272 M564 210 H688" stroke="#8C9791" stroke-width="11"/></g><circle cx="626" cy="210" r="14" fill="#26382F"/>
    </g></g></svg>`;
}

/* A book's cover, with its title. b: a card from the shelf, or a book. tall: 172 to 200, so that books on a shelf aren't all the same height.
   Add a new drawing by adding a name to COVERS. */
const COVERS = {
  door: ["#7A2233", "#5A1626", `<path d="M46 186 V104 Q46 66 79 66 Q112 66 112 104 V186Z" fill="#2B0D15"/><path d="M100 186 V84 Q112 92 112 106 V186Z" fill="#FFD23F"/><path d="M100 186 L112 186 L146 186 L112 128Z" fill="#FFD23F" opacity=".35"/><circle cx="92" cy="132" r="4" fill="#E7D3A1"/>`],
  tongs: ["#0F6B66", "#0A4C49", `<circle cx="112" cy="72" r="20" fill="#FFD23F"/><circle cx="121" cy="66" r="18" fill="#0F6B66"/><path d="M58 176 L74 92 Q78 80 82 92 L98 176" fill="none" stroke="#DCE6E4" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M58 176 l-7 -4 M98 176 l7 -4" stroke="#DCE6E4" stroke-width="6" stroke-linecap="round"/>`],
  heart: ["#20242A", "#12151A", `<path d="M80 154 C42 126 44 96 62 92 C72 90 79 98 80 104 C81 98 88 90 98 92 C116 96 118 126 80 154Z" fill="#E23B4E"/><path d="M9 108 H150 M9 130 H150 M9 152 H150" stroke="#20242A" stroke-width="7"/><path d="M9 103 H150 M9 125 H150 M9 147 H150" stroke="#454C56" stroke-width="2"/>`],
  paw: ["#E0A021", "#B37C0E", `<g fill="#3A2410"><ellipse cx="80" cy="146" rx="27" ry="24"/><rect x="48" y="96" width="13" height="42" rx="6.500" transform="rotate(-16 54 117)"/><rect x="66" y="82" width="13" height="50" rx="6.500" transform="rotate(-4 72 107)"/><rect x="85" y="84" width="13" height="50" rx="6.500" transform="rotate(8 91 109)"/><rect x="105" y="112" width="12" height="36" rx="6" transform="rotate(42 111 130)"/></g>`],
  snake: ["#4C6E9A", "#35517A", `<path d="M96 62 V96" stroke="#E7D3A1" stroke-width="5"/><path d="M96 92 C40 104 124 130 74 148 C48 158 70 178 96 170" fill="none" stroke="#E9C64A" stroke-width="13" stroke-linecap="round"/><path d="M96 92 C40 104 124 130 74 148 C48 158 70 178 96 170" fill="none" stroke="#6B3E12" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 12"/>`],
  phone: ["#2B3A8C", "#1D2866", `<rect x="50" y="76" width="60" height="104" rx="9" fill="#0E1433"/><rect x="56" y="86" width="48" height="80" rx="3" fill="#FFD23F"/><text x="80" y="134" text-anchor="middle" font-family="Teko, Impact, sans-serif" font-weight="600" font-size="26" fill="#0E1433">2:17</text><path d="M68 148 h24" stroke="#0E1433" stroke-width="5" stroke-linecap="round"/><path d="M110 82 l-14 9 l7 7 l-12 8" fill="none" stroke="#fff" stroke-width="2.500"/>`],
  plain: ["#B4530D", "#8A3E08", `<circle cx="80" cy="128" r="32" fill="#D4213D"/><path d="M74 97 Q92 128 74 159 M84 97 Q102 128 84 159" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="5 5"/>`],
};
export function cover(b, tall = 186) {
  const [color, spine, picture] = COVERS[b.cover] || COVERS.plain, lines = [];
  for (const w of String(b.title || "My book").split(/\s+/)) (lines.length && (lines.at(-1) + " " + w).length <= 13 ? lines[lines.length - 1] += " " + w : lines.push(w));
  return `<svg viewBox="0 0 150 ${tall}" role="img" aria-label="${esc(b.title)}" style="display:block;width:100%;border-radius:3px 7px 0 0"><rect width="150" height="${tall}" fill="${color}"/><rect width="9" height="${tall}" fill="${spine}"/><g transform="translate(0 ${tall - 186})">${picture}</g>${lines.slice(0, 3).map((l, i) => `<text x="20" y="${34 + i * 22}" font-family="Teko, Indic, Impact, sans-serif" font-weight="600" font-size="${lines.length > 1 ? 25 : 27}" fill="${b.cover === "paw" ? "#2B1A0A" : "#fff"}">${esc(l.length > 14 ? l.slice(0, 13) + "…" : l)}</text>`).join("")}</svg>`;
}

/* Small shared pieces */
export const mic = (size = 38) => `<svg width="${Math.round(size * .68)}" height="${size}" viewBox="0 0 26 38" aria-hidden="true"><rect x="7" y="1" width="12" height="21" rx="6" fill="#13201A"/><path d="M2 17 a11 11 0 0 0 22 0 M13 28 v8 M6 36 h14" stroke="#13201A" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
export const bars = () => `<span class="bars" aria-hidden="true">${[10, 18, 26, 14, 32, 20, 12, 24, 10].map(h => `<i style="--h:${h}"></i>`).join("")}</span>`;
export const arrow = `<svg width="22" height="18" viewBox="0 0 20 17" aria-hidden="true"><path d="M2 8.500 H17 M11 2.500 L17 8.500 L11 14.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
export const dots = (game, just) => `<ol class="dots" aria-label="This over">${over(game.inn, game.book).map(d => `<li class="${d.page === just ? "just" : d.state}" aria-label="${d.label === "W" ? "wicket ball" : d.label}${d.state === "now" ? ", you are here" : ""}">${d.label}</li>`).join("")}</ol>`;
export const radio = () => `<svg width="190" height="150" viewBox="0 0 190 150" role="img" aria-label="An old transistor radio" style="flex: none"><path d="M150 40 L182 4" stroke="#C3CBC6" stroke-width="4" stroke-linecap="round"/><circle cx="183" cy="4" r="4" fill="#C3CBC6"/><path d="M40 38 Q40 22 56 22 H124 Q140 22 140 38" fill="none" stroke="#C79B4B" stroke-width="7"/><rect x="4" y="36" width="176" height="110" rx="12" fill="#D4213D"/><rect x="14" y="46" width="92" height="90" rx="7" fill="#8E1227"/><path d="M24 58 H96 M24 70 H96 M24 82 H96 M24 94 H96 M24 106 H96 M24 118 H96" stroke="#F0B9C1" stroke-width="4" stroke-linecap="round"/><rect x="114" y="48" width="58" height="28" rx="4" fill="#FFF2C9"/><path d="M120 62 H166 M126 56 V68 M136 58 V66 M146 58 V66 M158 56 V68" stroke="#13201A" stroke-width="2"/><path d="M140 51 V73" stroke="#D4213D" stroke-width="3.500"/><circle cx="129" cy="106" r="13" fill="#FFD23F"/><circle cx="158" cy="106" r="13" fill="#FFD23F"/><path d="M129 106 L136 98 M158 106 L152 96" stroke="#13201A" stroke-width="4" stroke-linecap="round"/></svg>`;
export const sun = () => `<svg width="92" height="92" viewBox="0 0 92 92" aria-hidden="true" style="flex: none"><circle cx="46" cy="46" r="23" fill="#FFC21A"/><path d="M46 6 V15 M46 77 V86 M6 46 H15 M77 46 H86 M17.700 17.700 L24 24 M68 68 L74.300 74.300 M17.700 74.300 L24 68 M68 24 L74.300 17.700" stroke="#FFC21A" stroke-width="7" stroke-linecap="round"/></svg>`;
export const ball = (size = 66) => `<svg width="${size}" height="${size}" viewBox="0 0 66 66" aria-hidden="true" style="flex: none"><circle cx="33" cy="33" r="31" fill="#D4213D"/><circle cx="23" cy="20" r="7" fill="#F0788A"/><path d="M30 3 Q46 33 30 63 M37 3 Q53 33 37 63" fill="none" stroke="#fff" stroke-width="2.600" stroke-dasharray="4 4"/></svg>`;
/* A voice recording, drawn as bars. levels: numbers from 0 to 1. played: 0 to 1, how much is red. */
export const wave = (levels, played = 0) => `<svg viewBox="0 0 ${levels.length * 10} 70" preserveAspectRatio="none" aria-hidden="true" style="flex:1;min-width:0;height:70px">${levels.map((v, i) => { const h = 6 + v * 60; return `<rect x="${i * 10}" y="${(35 - h / 2).toFixed(1)}" width="5" height="${h.toFixed(1)}" rx="2.500" fill="${i / levels.length < played ? "#D4213D" : "#BFCBC5"}"/>`; }).join("")}</svg>`;
