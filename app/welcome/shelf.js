// The shelf, drawn in the Hairline style with its own engine: rounded solids, one silhouette, one quiet crease, one bright edge.
// Two choices of ours: the camera looks almost straight on, and the spines carry their title and language, because here they must be read.
import HL from './hairline.js'
const { Cam, facing, fit, open, poly, prism, proj, put, ringAt, rings, run, solid, mk, tween, tset, tval, tdone, register, rad } = HL
const SIZE = [[1, .84], [.86, .74], [.92, .9], [1.16, .8], [.98, .87], [.94, .8], [1.02, .9], [.9, .72], [1.06, .84]] // how wide and how tall each book is, against the others
const soft = (t, a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k) }, mix = (a, b, t) => a + (b - a) * t
export function bookcase(svg, books, pick) {
  const TOP = Math.ceil(books.length / 2)                  // how many stand on the upper board
  let P, items = [], lips = [], r = 18, seen = 0, act = 0
  const place = () => { const now = performance.now(); let moving = false; items.forEach((b, i) => { const lift = tval(b.z, now), side = tval(b.x, now); if (!tdone(b.z, now) || !tdone(b.x, now)) moving = true; const k = soft(seen, b.at, b.at + .1), y = -lift - (1 - k) * b.h * .22, s = `translate(${side.toFixed(2)} ${y.toFixed(2)}) rotate(${(b.lean + (1 - k) * 5).toFixed(2)} ${b.foot[0]} ${b.foot[1]})`; if (s !== b.was) { b.g.setAttribute('transform', b.was = s); b.g.style.opacity = k; b.hit.style.visibility = k > .9 ? 'visible' : 'hidden' } }); return moving }
  const loop = register(svg, place)
  function choose(i) { const now = performance.now(), row = i < TOP ? 0 : 1; items.forEach((b, j) => { const near = (j < TOP ? 0 : 1) === row, d = Math.abs(j - i); tset(b.z, j === i ? b.h * .055 : 0, now, near ? d * 40 : 0); tset(b.x, near && d && d < 3 ? Math.sign(j - i) * (3 - d) * 1.6 : 0, now, d * 40); b.g.classList.toggle('on', j === i) }); loop.wake() }
  function size(box, ph) {
    svg.replaceChildren(); svg.setAttribute('preserveAspectRatio', 'xMinYMin slice'); const W0 = document.documentElement.clientWidth, H0 = svg.parentNode.clientHeight; svg.setAttribute('viewBox', `0 0 ${W0} ${H0}`)
    const C = Cam(ph ? 8 : 11, .2, 1), D = ph ? 74 : 132, T = ph ? 7 : 12, foot = ph ? 5 : 12, a = rad(ph ? 8 : 11), up = Math.sqrt(1 - .04), W = (box.w - D * Math.sin(a)) / Math.cos(a), Z = (box.h - (D * Math.cos(a) + W * Math.sin(a)) * .2) / up
    fit(C, [0, W].flatMap(x => [0, D].flatMap(y => [0, Z].map(z => [x, y, z]))), box.x + box.w / 2, box.y + box.h / 2); P = proj(C); const front = facing(C), g = mk('g', {}, svg), rr = ph ? 2 : 3
    const block = (parent, x0, y0, x1, y1, z0, z1, q = rr, c = ph ? .9 : 1.6) => { const [ring, inner] = rings(x0, y0, x1, y1, q, c), s = solid(parent); put(s, prism(P, front, ring, inner, z0, z1)); return { ...s, ring } }
    const mid = foot + (Z - foot - T) / 2, floor = [mid + T, foot + T], ceil = [Z - T, mid]
    mk('path', { d: poly([P(0, 2, foot), P(W, 2, foot), P(W, 2, Z), P(0, 2, Z)]), class: 'bk0 lo' }, g)
    for (const x of [T * 1.2, W - T * 2.6]) block(g, x, D - T * 2, x + T * 1.4, D - T * .6, 0, foot) // the feet
    for (const s of [block(g, 0, 0, T, D, foot, Z), block(g, W - T, 0, W, D, foot, Z)]) s.g.setAttribute('class', 'wd')
    const board = z => block(g, T * .4, 0, W - T * .4, D, z, z + T).g.setAttribute('class', 'wd'); board(foot)
    items = []; lips = []; r = ph ? 11 : 19; const lip = r * 2 + (ph ? 5 : 9), gap = r * 2 + (ph ? 8 : 16), IW = W - 2 * T
    const stand = row => {
      const from = row * TOP, list = row ? books.slice(TOP) : books.slice(0, TOP), room = ceil[row] - floor[row], total = list.reduce((s, _, j) => s + SIZE[(from + j) % SIZE.length][0], 0), unit = Math.min((IW - gap - (ph ? 12 : 34)) / total, room * .56); let x = T + (ph ? 3 : 7)
      list.forEach((b, j) => {
        const i = from + j, w = unit * SIZE[i % SIZE.length][0], h = room * SIZE[i % SIZE.length][1], z0 = floor[row], y1 = D - lip, G = mk('g', { class: 'k' + i % 5 }, g), last = j === list.length - 1 && j > 0; if (last) x += ph ? 7 : 20
        const s = block(G, x, 10, x + w - 1.5, y1, z0, z0 + h, Math.min(w * .2, ph ? 5 : 11), ph ? 2 : 4); 
        const face = run(s.ring, front), band = (z, cls) => mk('path', { d: open(ringAt(P, face, z0 + h * z)), class: 'nf ' + cls }, G); for (const v of [.925, .9, .2, .175]) band(v, 'lo')
        // the title runs down the spine, the language stands at its foot
        const o = P(0, 0, 0), ex = P(1, 0, 0).map((v, k) => v - o[k]), ez = P(0, 0, 1).map((v, k) => v - o[k]), cx = x + w / 2, m = (A, B, q) => `matrix(${[...A, ...B, ...q].map(v => v.toFixed(4)).join(' ')})`, neg = v => v.map(k => -k)
        const t = mk('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', transform: m(neg(ez), neg(ex), P(cx, y1, z0 + h * .55)) }, G); t.textContent = b.name; let fs = Math.min(w * .4, ph ? 21 : 36); t.setAttribute('font-size', fs); const len = t.getComputedTextLength(), fit2 = h * .62; if (len > fit2) { const two = b.name.split(' '); if (len > fit2 * 1.5 && two.length === 2) { t.replaceChildren(); two.forEach((v, q) => { const e = mk('tspan', { x: 0, dy: q ? '1.15em' : '-.57em' }, t); e.textContent = v }); fs *= .72; t.setAttribute('font-size', fs); const wide = Math.max(...[...t.children].map(e => e.getComputedTextLength())); if (wide > fit2) t.setAttribute('font-size', fs * fit2 / wide) } else t.setAttribute('font-size', fs * fit2 / len) }
        const l = mk('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', class: 'lg', transform: m(ex, neg(ez), P(cx, y1, z0 + h * .092)) }, G); l.textContent = b.lang; l.setAttribute('font-size', ph ? 11 : 15); const lw = l.getComputedTextLength(), most = w * .86; if (lw > most) l.setAttribute('font-size', (ph ? 11 : 15) * most / lw)
        items[i] = { g: G, h, foot: P(x, y1, z0), lean: last ? (row ? -5.5 : -4.2) : 0, z: tween(0), x: tween(0), at: row === 0 ? .44 * (1 - (x + w - T) / IW) * .92 + .02 : .54 + .4 * (x - T) / IW, area: [P(x, y1, z0), P(x + w, y1, z0), P(x + w, y1, z0 + h), P(x, y1, z0 + h)] }; x += w
      })
      const y = D - lip / 2, z = floor[row]; lips[row] = [P(T + r * 1.15, y, z), P(W - T - r * 1.15, y, z)]
    }
    stand(1); board(mid); stand(0); board(Z - T)
    items.forEach((b, i) => { const n = books[i], e = b.hit = mk('path', { d: poly(b.area), class: 'hit', tabindex: 0, role: 'button', 'aria-label': `${n.title}, ${n.by}, ${n.lang}` }, svg); if (b.lean) e.setAttribute('transform', `rotate(${b.lean} ${b.foot[0]} ${b.foot[1]})`); const go = () => { act = i; choose(i); pick(i) }; e.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') { choose(i) } }); e.addEventListener('pointerleave', () => choose(act)); e.addEventListener('click', go); e.addEventListener('focus', () => choose(i)); e.addEventListener('blur', () => choose(act)); e.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go() } }) })
    choose(act); place()
  }
  /** Where the ball is while it rolls: along the upper board, over its end, along the lower one. */
  function path(k) { const [A, B] = lips, up = v => [v[0], v[1] - r * .92]; if (k < .46) { const t = k / .46; return [mix(A[1][0], A[0][0], t), mix(up(A[1])[1], up(A[0])[1], t), r] } if (k < .55) { const t = (k - .46) / .09; return [mix(A[0][0], B[0][0], t) + Math.sin(t * Math.PI) * r * .3, mix(up(A[0])[1], up(B[0])[1], t * t), r * (1 + .08 * Math.sin(t * Math.PI))] } const t = 1 - (1 - (k - .55) / .45) ** 1.35; return [mix(B[0][0], B[1][0], t), mix(up(B[0])[1], up(B[1])[1], t), r] }
  return { size, path, show(k) { if (k !== seen) { seen = k; place() } } }
}
