/* THE PLACES: what lies behind each screen, so that every page of the website is another corner of the stadium of books.
   One drawing for each screen, 1600 by 900, cut to fit the window. It stands still. The page of a book has none: nothing may draw the eye there. */
import { spine, TONES } from "./art.js";
const INK = "#07301F", RED = "#E0263F", DEEP = "#0B4A30", NIGHT = "#062417", GRASS = "#2BA76F", MINT = "#8FE3BE", LIGHT = "#E9F6EC", PALE = "#BFEBD6";
const random = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rays = (x, y, a, b, n = 18, o = 1) => `<rect x="-800" y="-450" width="1600" height="900" fill="${a}"/><g fill="${b}" opacity="${o}">${Array.from({ length: n }, (_, i) => { const p = i / n * 2 * Math.PI, q = p + Math.PI / n; return `<path d="M${x} ${y}L${(x + Math.cos(p) * 2400).toFixed(0)} ${(y + Math.sin(p) * 2400).toFixed(0)}L${(x + Math.cos(q) * 2400).toFixed(0)} ${(y + Math.sin(q) * 2400).toFixed(0)}Z"/>`; }).join("")}</g>`;
const bars = (a, b, n = 16) => `<rect x="-800" y="-450" width="1600" height="900" fill="${a}"/><g fill="${b}">${Array.from({ length: n / 2 }, (_, i) => `<rect x="${-800 + i * 3200 / n}" y="-450" width="${1600 / n}" height="900"/>`).join("")}</g>`;
/* a row of books on a curve, like seats around the ground */
const tier = (r, R, w, h, seed) => { const go = random(seed); let s = ""; for (let a = -38 - go(); a < 38;) { const b = w * (.75 + go() * .5), t = h * (.8 + go() * .35); s += `<g transform="rotate(${(-a).toFixed(2)}) translate(0 ${R})">${spine(-b / 2, 0, b, t, TONES[Math.floor(go() * 5)], 3)}</g>`; a += (b + 4) / R * 57.3; } return `<g transform="translate(0 ${r - R})">${s}<circle r="${R + 6}" fill="none" stroke="${INK}" stroke-width="12"/></g>`; };
const PLACES = {
  home: () => `<rect x="-800" y="-450" width="1600" height="900" fill="${DEEP}"/><clipPath id="sky"><circle cy="-2572" r="2560"/></clipPath><g clip-path="url(#sky)">${rays(0, 60, LIGHT, PALE)}</g>${tier(40, 2600, 38, 100, 23)}<path d="M-800 366Q0 334 800 366V450H-800Z" fill="${GRASS}" stroke="${INK}" stroke-width="6"/>`,
  talk: () => `<defs><radialGradient id="booth" cx=".5" cy=".46" r=".62"><stop stop-color="#13603f"/><stop offset=".6" stop-color="#0a3a27"/><stop offset="1" stop-color="#04140d"/></radialGradient></defs><rect x="-800" y="-450" width="1600" height="900" fill="url(#booth)"/>`,
  selection: () => `<defs><radialGradient id="arena" cx=".5" cy=".3" r=".8"><stop stop-color="#1c7a52"/><stop offset=".6" stop-color="#0a3a27"/><stop offset="1" stop-color="#04140d"/></radialGradient></defs><rect x="-800" y="-450" width="1600" height="900" fill="url(#arena)"/>`,      // the screen draws the ground, because the books stand on it
  login: () => `<rect x="-800" y="-450" width="1600" height="900" fill="${DEEP}"/>${Array.from({ length: 21 }, (_, i) => `<path d="M${-840 + i * 80} -450h80v150q-40 46 -80 0z" fill="${i % 2 ? "#fff" : RED}" stroke="${INK}" stroke-width="5"/>`).join("")}<rect x="-800" y="300" width="1600" height="150" fill="${GRASS}" stroke="${INK}" stroke-width="6"/><path d="M-800 336H800" stroke="${INK}" stroke-width="4" opacity=".4"/>`,
  innings: () => `<rect x="-800" y="-450" width="1600" height="900" fill="${NIGHT}"/><path d="M-420 -450L-800 450H100L-60 -450ZM420 -450L-20 450H800L60 -450Z" fill="#fff" opacity=".05"/>`,
  leaders: () => `<rect x="-800" y="-450" width="1600" height="900" fill="#04140D"/>`,      // the screen draws its own stadium, because its lights go on
  demo: () => `<rect x="-800" y="-450" width="1600" height="900" fill="${DEEP}"/><g transform="translate(0 -58)"><clipPath id="sky2"><circle cy="-2572" r="2560"/></clipPath><g clip-path="url(#sky2)">${rays(0, 60, LIGHT, PALE)}</g>${tier(40, 2600, 38, 100, 23)}</g><path d="M-800 366Q0 334 800 366V450H-800Z" fill="${GRASS}" stroke="${INK}" stroke-width="6"/>`,      // the shelf of the home page, a little higher
  toss: () => `${rays(0, 60, LIGHT, PALE)}<path d="M-800 140Q0 96 800 140V450H-800Z" fill="${GRASS}" stroke="${INK}" stroke-width="6"/><path d="M-800 176Q0 132 800 176" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="1 13" stroke-linecap="round"/>`,
  pitch: () => bars(LIGHT, PALE),
  cheer: () => "",
  umpire: () => `<rect x="-800" y="-450" width="1600" height="900" fill="${NIGHT}"/><g transform="translate(260 40)">${[0, 1, 2, 3, 4, 5].map(i => `<path transform="scale(${.72 ** i})" d="M-980 700V-120Q-980 -600 0 -600Q980 -600 980 -120V700Z" fill="${i % 2 ? DEEP : "#08341F"}" stroke="${INK}" stroke-width="8"/>`).join("")}</g>`,
  call: () => `<rect x="-800" y="-450" width="1600" height="900" fill="${NIGHT}"/>`,
  wicket: () => `<defs><linearGradient id="dusk" x2="0" y2="1"><stop stop-color="${NIGHT}"/><stop offset="1" stop-color="#1D8C5C"/></linearGradient></defs><rect x="-800" y="-450" width="1600" height="900" fill="url(#dusk)"/><path d="M-120 -450L-520 450H520L120 -450Z" fill="#fff" opacity=".08"/>`,
  stumps: () => `<rect x="-800" y="-450" width="1600" height="900" fill="${NIGHT}"/><g fill="#FFFBEA" opacity=".07"><path d="M-160 -450L-560 450H360ZM300 -450L-120 450H760ZM760 -450L300 450H1200Z"/></g>`,
  finish: () => { const go = random(41); return `<defs><radialGradient id="full"><stop stop-color="${LIGHT}"/><stop offset="1" stop-color="${GRASS}"/></radialGradient></defs><rect x="-800" y="-450" width="1600" height="900" fill="url(#full)"/>${Array.from({ length: 70 }, () => { const x = -800 + go() * 1600, y = -450 + go() * 900; return x < 230 && y > -300 ? "" : `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="11" height="17" fill="${TONES[Math.floor(go() * 5)]}" stroke="${INK}" stroke-width="1.6" transform="rotate(${(go() * 180).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`; }).join("")}`; },
  radio: () => `${bars(LIGHT, PALE, 24)}<rect x="-800" y="290" width="1600" height="160" fill="${DEEP}" stroke="${INK}" stroke-width="6"/>`,
};
export function place(name) {
  const box = document.getElementById("place"), draw = PLACES[name]; if (!box) return;
  if (box.dataset.is !== name) box.innerHTML = draw?.() ? `<svg viewBox="-800 -450 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${draw()}</svg>` : ""; box.dataset.is = name;
}
