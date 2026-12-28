/* THE MENU, a scoreboard. main.js puts it on every page of the website, and never where somebody is reading.
   A screen only needs a <header> with the logo. What it had beside the logo goes, and a screen without a header gets one. */
const ON = { home: "home", talk: "home", selection: "home", toss: "home", stumps: "home", pitch: "pitch", innings: "innings", leaders: "leaders", finish: "innings", radio: "innings", login: "login" };      // the red button on each page
/* The same buttons, with the same names, in the same order on every page. welcome/index.html and results/index.html have a copy: change all three */
const ITEMS = [["/welcome/", "Home"], ["home", "Books"], ["pitch", "Add a book"], ["innings", "My innings"], ["leaders", "Leaderboard"], ["/welcome/#how", "How it works"], ["login"]];
let last = "";

export const nameIt = (box, user) => { const b = box.querySelector(".menu [data-login]"); if (b) b.textContent = (b.title = user || "Log in").split("@")[0]; };

export function menu(box, name, game) {
  const on = ON[name], from = last; last = on || ""; if (!on || game.demo) return;
  const page = [...box.children].find(c => c.tagName !== "STYLE"); let header = box.querySelector("header");
  if (!header) { header = document.createElement("header"); header.className = "bar"; page.prepend(header); }
  page.querySelectorAll(":scope > .brand").forEach(b => b.remove());
  const logo = Object.assign(document.createElement("a"), { className: "brand", href: "/welcome/", ariaLabel: "CricRead, home", innerHTML: game.art.brand }), results = header.querySelector("[data-results]") || "";
  const nav = Object.assign(document.createElement("nav"), { className: "menu", ariaLabel: "Main", innerHTML: ITEMS.map(([key, text]) => key[0] === "/" ? `<a href="${key}"${key.includes("#") ? " data-how" : ""}>${text}</a>` : `<button type="button" data-${key}${key === on ? ` aria-current="${name === on ? "page" : "true"}"` : ""}>${text || ""}</button>`).join("") });
  header.replaceChildren(logo, results, nav); nameIt(box, game.api.user);
  nav.onclick = e => { const b = e.target.closest("button"); if (!b) return; e.stopPropagation(); game.go(Object.keys(b.dataset)[0]); };
  if (from && from !== on && !matchMedia("(prefers-reduced-motion: reduce)").matches) nav.querySelector("[aria-current]").animate({ transform: ["perspective(260px) rotateX(-85deg)", "none"] }, { duration: 240, easing: "ease-out" });      // the tile turns over, as on a real board
}
