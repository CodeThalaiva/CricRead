/* THE BOOK ON THE DESK: everything behind the words of the reading page. crease.js puts the text on it.
   It is drawn once for a page and then stands still. The desk, the lamp and the red cover are the same by day, in the evening and at night. Only the paper changes.
   leather.jpg and grain.jpg are our own: a small program made them out of noise. Without them the book is only a little smoother. */
const load = name => { const i = new Image(); i.src = new URL(name + ".jpg", import.meta.url); return i; };
const LEATHER = load("leather"), GRAIN = load("grain");
export let ready = false;
export const loaded = Promise.allSettled([LEATHER, GRAIN].map(i => i.decode())).then(() => { ready = true; });

const usable = i => i.complete && i.naturalWidth > 0, mix = (a, b, t) => a + (b - a) * t;
const rgb = v => `rgb(${v.map(x => Math.max(0, Math.min(255, Math.round(x)))).join()})`, bytes = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const NIGHT = [0, 0, 1, [[0, "rgb(255,242,214)"], [.4, "rgb(253,233,196)"], [.66, "rgb(212,178,134)"], [.82, "rgb(62,48,42)"], [1, "rgb(18,16,22)"]]];
/* How the light falls on each paper: where its middle is (seen from the middle of the book, in parts of the book), how far it reaches, and its colours. dark is the paper deep in the fold. */
const LIGHT = {
  day: { dark: [96, 92, 80], amb: .6, lamp: [-.5, -.45, 1.9, [[0, "rgb(255,255,252)"], [.6, "rgb(252,251,246)"], [1, "rgb(226,226,218)"]]] },
  evening: { dark: [96, 60, 30], amb: .5, lamp: [-.1, -.08, 1.25, [[0, "rgb(255,251,243)"], [.46, "rgb(255,246,230)"], [.72, "rgb(205,180,152)"], [1, "rgb(96,74,60)"]]] },
  night: { dark: [66, 40, 18], amb: .5, lamp: NIGHT },
};

const context = (canvas, W, H, s) => { canvas.width = Math.round(W * s); canvas.height = Math.round(H * s); const g = canvas.getContext("2d"); g.scale(s, s); return g; };
const fade = (g, x0, y0, x1, y1, stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); for (const [p, c] of stops) q.addColorStop(p, c); return q; };
/* the light of a lamp on a shape, or on everything */
function shine(g, { L, R, T, B, W, H }, [dx, dy, far, stops], shape) {
  const w = R - L, h = B - T, x = (L + R + dx * w) / 2, y = (T + B + dy * h) / 2, q = g.createRadialGradient(x, y, 0, x, y, far * Math.hypot(w, h) / 1.412); for (const [p, c] of stops) q.addColorStop(p, c);
  g.globalCompositeOperation = "multiply"; g.fillStyle = q; if (shape) g.fill(shape); else g.fillRect(0, 0, W, H); g.globalCompositeOperation = "source-over";
}

/* The desk and the red cover. They look the same on every page and with every paper, so they are painted once and kept until the window changes. */
let kept = { key: "" };
function desk(at, one, s) {
  const { L, R, T, B, W, H, mid } = at, key = [L, R, T, B, W, H, one, s, ready].join(" "); if (kept.key === key) return kept;
  const canvas = document.createElement("canvas"), g = context(canvas, W, H, s);
  g.fillStyle = "#30292A"; g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * .62); glow.addColorStop(0, "#0B4A30"); glow.addColorStop(1, "#041A11"); g.fillStyle = glow; g.fillRect(0, 0, W, H);      // the dark green of the stadium at night
  const c = one ? 5 : 13, X0 = L - (one ? c : 25), X1 = R + (one ? c + 2 : 25), Y0 = T - (one ? 4 : 9), Y1 = B + (one ? 5 : 24), cover = (down = 0) => { g.beginPath(); g.roundRect(X0, Y0 + down, X1 - X0, Y1 - Y0, one ? 5 : 7); };
  for (const [blur, x, y, a] of [[90, 26, 40, .42], [34, 12, 18, .42], [10, 4, 7, .5]]) { g.save(); g.shadowColor = `rgba(12,6,2,${a})`; g.shadowBlur = blur * s; g.shadowOffsetX = x * s; g.shadowOffsetY = y * s; cover(3); g.fill(); g.restore(); }
  g.fillStyle = "#22060B"; cover(one ? 3 : 5); g.fill(); g.fillStyle = "#C41F38"; cover(); g.fill();
  g.save(); cover(); g.clip();
  if (usable(LEATHER)) { g.globalCompositeOperation = "multiply"; g.fillStyle = g.createPattern(LEATHER, "repeat"); g.fillRect(X0, Y0, X1 - X0, Y1 - Y0); g.globalCompositeOperation = "source-over"; }
  g.fillStyle = fade(g, 0, Y0, 0, Y0 + 5, [[0, "rgba(255,255,255,.35)"], [1, "rgba(255,255,255,0)"]]); g.fillRect(X0, Y0, X1 - X0, 5); g.fillStyle = fade(g, X0, 0, X0 + 5, 0, [[0, "rgba(255,255,255,.28)"], [1, "rgba(255,255,255,0)"]]); g.fillRect(X0, Y0, 5, Y1 - Y0);
  if (!one) { g.fillStyle = fade(g, mid - 30, 0, mid + 30, 0, [[0, 0], [.3, .35], [.42, .1], [.5, .55], [.58, .1], [.7, .35], [1, 0]].map(([p, a]) => [p, `rgba(0,0,0,${a})`])); g.fillRect(mid - 30, Y0, 60, Y1 - Y0); }
  g.restore();
  if (!one) {
    const stitch = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(-3.4, .2, 7, 2); g.fillStyle = "#EFE4CC"; g.fillRect(-3.4, -1, 6.8, 1.7); g.restore(); };
    for (let x = X0 + 12; x < X1 - 10; x += 11) if (Math.abs(x - mid) > 26) stitch(x, Y1 - 5.2, -.32);
    for (let y = Y0 + 14; y < Y1 - 12; y += 11) { stitch(X0 + 5.2, y, 1.25); stitch(X1 - 5.2, y, 1.25); }
  }
  shine(g, at, NIGHT); return (kept = { key, canvas, end: Y1 });
}

/* canvas lies under the article. name and paper: which paper, and its colour. read: how much of the book is behind them, from 0 to 1. one: a phone shows one page.
   Gives back a function that cuts out the left (-1) or the right (1) page, for the leaf that turns. */
export function drawBook(canvas, article, { name, paper, read, one }) {
  const box = canvas.getBoundingClientRect(), r = article.getBoundingClientRect(), s = Math.min(2, devicePixelRatio || 1), W = box.width, H = box.height, L = r.left - box.left, R = L + r.width, T = r.top - box.top, B = T + r.height;
  const half = one ? R - L : (R - L) / 2, mid = R - half, at = { L, R, T, B, W, H, mid }, page = bytes(paper), light = LIGHT[name], under = desk(at, one, s), g = context(canvas, W, H, s); g.drawImage(under.canvas, 0, 0, W, H);
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;      // the same every time, so that nothing jumps from page to page
  const thick = one ? [0, 1 + 2 * (1 - read)] : [4 + 11 * read, 15 - 11 * read], hump = one ? 3 : 8;

  /* A page rises out of the fold and falls away to its edge: rise says how high it is, and u goes from the fold (0) to the edge (1) */
  const rise = (u, t) => t * (1 - Math.exp(-u / .02)) + hump * (u / .15) * Math.exp(1 - u / .15), top = {}, all = new Path2D(), STEPS = 90, step = i => (i / STEPS) ** 1.8;
  const leaf = (dir, t, f, wider) => {           // the outline of one leaf of the stack: f is 0 for the lowest and 1 for the one they read
    const p = new Path2D(), low = []; for (let i = 0; i <= STEPS; i++) { const u = step(i), z = rise(u, t) * f, x = mid + dir * u * (half + wider); p.lineTo(x, T + t - z); low.unshift([x, B + t - z]); }
    for (const q of low) p.lineTo(...q); return p;      // open at the fold, or its lines would shine there
  };
  for (const [dir, t] of one ? [[1, thick[1]]] : [[-1, thick[0]], [1, thick[1]]]) {
    const lowest = leaf(dir, t, 0, t * .95), n = Math.round(5 + t * 1.5); g.save(); g.translate(2, 2); for (const w of [13, 8, 4]) { g.lineWidth = w; g.strokeStyle = "rgba(20,5,0,.17)"; g.stroke(lowest); } g.restore();      // its shadow on the cover
    g.fillStyle = rgb(page.map((v, i) => v * [.72, .71, .68][i])); g.fill(lowest); all.addPath(lowest); for (const f of [.25, .5, .75]) { const p = leaf(dir, t, f, (1 - f) * t * .95); g.fill(p); all.addPath(p); }
    for (let j = 0; j < n; j++) { const f = (j + .5) / n, k = .7 + .18 * f + rnd() * .09, p = leaf(dir, t, f, (1 - f) * t * .95 + (rnd() - .5) * 1.1); g.lineWidth = 1.2; g.strokeStyle = rgb([page[0] * k, page[1] * k * .985, page[2] * k * .95]); g.stroke(p); g.lineWidth = .7; g.strokeStyle = `rgba(70,45,20,${.2 + rnd() * .22})`; g.stroke(p); }
    const face = top[dir] = leaf(dir, t, 1, 0), stops = []; all.addPath(face);
    for (let i = 0; i <= STEPS; i++) {           // each part of the page is as bright as it is turned to the light
      const u = step(i), d = u * half, slope = (rise(u + .0006, t) - rise(u, t)) / (.0006 * half) / .42 * dir;
      let l = light.amb + (1 - light.amb) * Math.min(1.22, Math.max(0, .625 * slope + 1) / Math.hypot(slope, 1)); l *= 1 - .62 * Math.exp(-d / (half * .012)) - .2 * Math.exp(-d / (half * .055)) - (dir > 0 ? .16 * Math.exp(-((d / (half * .05)) ** 2)) : 0); l = Math.min(1.035, l * (1 - .05 * u ** 6));
      stops.push([u, rgb(page.map((v, k) => mix(light.dark[k], v, Math.max(0, Math.min(1, l))) * Math.max(1, l)))]);
    }
    g.fillStyle = fade(g, mid, 0, mid + dir * half, 0, stops); g.fill(face); g.strokeStyle = "rgba(70,45,20,.28)"; g.lineWidth = .8; g.stroke(face);
    if (usable(GRAIN)) { g.globalCompositeOperation = "multiply"; g.drawImage(GRAIN, dir > 0 ? mid : L, T, half, B - T); g.globalCompositeOperation = "source-over"; }
  }

  /* the corner that wants to be turned, the light on the pages, and the ribbon in the fold */
  if (!one) {
    const n = 46, x = R, y = B + thick[1] - rise(1, thick[1]), tint = k => rgb(page.map((v, i) => v * k[i])); g.save(); g.beginPath(); g.moveTo(x + 1.5, y - n); g.lineTo(x + 1.5, y + 1.5); g.lineTo(x - n, y + 1.5); g.closePath(); g.clip(); g.fillStyle = tint([.93, .92, .89]); g.fillRect(x - n, y - n, n + 2, n + 2);
    g.globalCompositeOperation = "multiply"; g.fillStyle = fade(g, x - n / 2, y - n / 2, x - n / 2 + 20, y - n / 2 + 20, [[0, "rgba(70,40,15,.62)"], [1, "rgba(70,40,15,0)"]]); g.fillRect(x - n, y - n, n + 2, n + 2); g.restore();
    g.save(); g.shadowColor = "rgba(50,28,8,.5)"; g.shadowBlur = 9 * s; g.shadowOffsetX = -3 * s; g.shadowOffsetY = -2 * s; g.beginPath(); g.moveTo(x + 1, y - n); g.quadraticCurveTo(x - n * .3, y - n * .8, x - n * .78, y - n * .76); g.quadraticCurveTo(x - n * .8, y - n * .3, x - n, y + 1); g.quadraticCurveTo(x - n * .42, y - n * .42, x + 1, y - n);
    g.fillStyle = fade(g, x - n * .8, y - n * .8, x - n * .42, y - n * .42, [[0, tint([.9, .9, .9])], [.45, tint([1.02, 1.02, 1.02])], [1, tint([.74, .7, .62])]]); g.fill(); g.restore();
  }
  shine(g, at, light.lamp, all);
  if (!one) {
    const y = B - 6, z = Math.min(H - 8, under.end + 13), x = mid + 5; g.save(); g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 6 * s; g.shadowOffsetX = g.shadowOffsetY = 3 * s; g.fillStyle = fade(g, x - 7, 0, x + 7, 0, [[0, "#8E1020"], [.35, "#D42A3C"], [1, "#8A0F1E"]]);
    g.beginPath(); g.moveTo(x - 6, y); g.bezierCurveTo(x - 7, y + 20, x - 3, z - 26, x + 2, z); g.lineTo(x + 8, z - 7); g.lineTo(x + 15, z - 1); g.bezierCurveTo(x + 10, z - 28, x + 5, y + 20, x + 6, y); g.closePath(); g.fill(); g.restore();
  }
  return dir => {                                 // 26 more above and below: a page is a little higher and lower than the article
    const cut = document.createElement("canvas"); cut.width = Math.ceil(half * s); cut.height = Math.ceil((B - T + 52) * s); const k = cut.getContext("2d"); k.scale(s, s); k.translate(dir > 0 ? -mid : -L, 26 - T); k.clip(top[dir]); k.drawImage(canvas, 0, 0, W, H); return cut;
  };
}
