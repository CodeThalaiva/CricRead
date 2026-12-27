// The ground, drawn with one pen: the real measurements of our stadium, as lines. The same camera as the 3D one, so both can tell the same story.
import HL from './hairline.js'
const { hull } = HL, TAN = Math.tan(.44), TAU = Math.PI * 2
const unit = v => { const l = Math.hypot(...v); return v.map(x => x / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], on = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r]
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
const TREES = [...Array(110)].map(() => { const a = rnd() * TAU; return [...on(a, 186 + rnd() * 34, 5), 3.6 + rnd() * 2.6] })
const HOUSES = []; for (let i = -9; i <= 9; i++) for (let j = -16; j <= 7; j++) { const x = i * 66 + (rnd() - .5) * 16, z = j * 62 + (rnd() - .5) * 16, d = Math.hypot(x, z), bank = -470 + 60 * Math.sin(z / 260); if (d < 268 || rnd() < .3 || Math.abs(x - bank) < 80) continue; const far = z < -420 && x > -120, h = far && rnd() < .5 ? 60 + rnd() * 110 : 9 + rnd() * 20; HOUSES.push([x, z, 15 + rnd() * 9, 13 + rnd() * 9, h]) }
const box = p => Math.abs(Math.atan2(Math.sin(p - Math.PI), Math.cos(p - Math.PI))) < .35

/** Draws the ground on g. eye and look are in metres, B is the picture's box on the screen, c the colours: bg, ink, dim, tint, face. */
export function ground(g, eye, look, B, c, { w = 1.6, city = true, inside = false, front = 1e9, lite = false, open = TAN } = {}) {
  const f = unit(look.map((v, i) => v - eye[i])), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), K = B.h / 2 / open, NEAR = 1.2
  const cam = q => { const d = [q[0] - eye[0], q[1] - eye[1], q[2] - eye[2]]; return [dot(d, r), dot(d, u), dot(d, f)] }, scr = ([x, y, z]) => [B.x + B.w / 2 + x * K / z, B.y + B.h / 2 - y * K / z], meet = (a, b) => { const t = (NEAR - a[2]) / (b[2] - a[2]); return a.map((v, i) => v + (b[i] - v) * t) }
  const X0 = -20, Y0 = -20, X1 = (g.canvas.clientWidth || B.x + B.w) + 20, Y1 = Math.max(g.canvas.clientHeight, B.y + B.h) + 20, off = (a, b) => a[0] < X0 && b[0] < X0 || a[0] > X1 && b[0] > X1 || a[1] < Y0 && b[1] < Y0 || a[1] > Y1 && b[1] > Y1 // nothing outside the screen is drawn
  const area = pts => { const q = pts.map(cam), out = []; q.forEach((b, i) => { const a = q[(i || q.length) - 1]; if ((a[2] >= NEAR) !== (b[2] >= NEAR)) out.push(meet(a, b)); if (b[2] >= NEAR) out.push(b) }); return out.map(scr) }
  const line = pts => { let on = false; for (let i = 0, a; i < pts.length; i++) { const b = cam(pts[i]); if (i) { if (a[2] >= NEAR || b[2] >= NEAR) { const s = a[2] < NEAR ? meet(a, b) : a, e = b[2] < NEAR ? meet(a, b) : b, S = scr(s), E = scr(e); if (off(S, E)) on = false; else { if (!on || a[2] < NEAR) g.moveTo(...S); g.lineTo(...E); on = b[2] >= NEAR } } else on = false } a = b } }
  const pen = (color, width, dash) => { g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash || []); g.lineCap = dash ? 'butt' : 'round' }, trace = p => { p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath() }, fill = (p, color) => { if (p.length < 3) return; g.fillStyle = color; g.beginPath(); trace(p); g.fill() }, strokes = (color, width, list, dash) => { pen(color, width, dash); g.beginPath(); list.forEach(line); g.stroke() }
  const ring = (rad, y, n = 128, keep) => { const out = []; let cur = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU; if (!keep || keep(a)) cur.push(on(a, rad, y)); else if (cur.length) { out.push(cur); cur = [] } } if (cur.length) out.push(cur); return out }, round = (rad, y, n = 128) => [...Array(n)].map((_, i) => on(i / n * TAU, rad, y))
  const faces = a => { const p = on(a, 160, 26); return (eye[0] - p[0]) * Math.sin(a) + (eye[2] - p[2]) * Math.cos(a) > 0 }, deep = q => cam(q)[2], centre = deep([0, 20, 0]), out = eye[1] > 60 || Math.hypot(eye[0], eye[2]) > 170
  g.lineJoin = g.lineCap = 'round'
  const house = ([x, z, a, b, h]) => { if (z > front) return; if (deep([x, 0, z]) < 40) return; const t = [[x - a, h, z - b], [x + a, h, z - b], [x + a, h, z + b], [x - a, h, z + b]], top = area(t), all = area([...t, ...t.map(q => [q[0], 0, q[2]])]); if (top.length < 3) return; const s = hull(all); if (s.every(q => q[0] < B.x - 40 || q[0] > B.x + B.w + 40)) return; fill(s, c.bg); pen(c.dim, w * .62); g.beginPath(); trace(s); trace(top); g.stroke() }
  const tree = ([x, y, z, s]) => { const q = cam([x, y, z]); if (q[2] < 30) return; const [X, Y] = scr(q), R = s * K / q[2]; g.moveTo(X + R, Y); g.arc(X, Y, R, 0, TAU) }, trees = near => { g.fillStyle = c.bg; pen(c.dim, w * .7); for (const t of TREES) if ((deep(t) < centre) === near) { g.beginPath(); tree(t); g.fill(); g.stroke() } }
  if (out && city) {
    const bank = s => [...Array(30)].map((_, i) => { const z = 420 - i * 90; return [-470 + 60 * Math.sin(z / 260) + s * 52, 0, z] }); strokes(c.dim, w * .7, [bank(-1), bank(1)]); strokes(c.dim, w * .62, [...ring(228, 0), ...ring(242, 0)]); strokes(c.dim, w * .62, ring(235, 0), [7, 7])
    ;HOUSES.filter(q => !lite || q[4] > 40).sort((a, b) => deep([b[0], 0, b[1]]) - deep([a[0], 0, a[1]])).forEach(house); if (!lite) trees(false)
  }
  let hole = null
  if (out) { // the outside wall with its leaning columns, then the roof with its ribs
    const wall = hull(area([...round(163, 0, 72), ...round(160, 53, 72)])); if (wall.length > 2) { fill(wall, c.face); const near = a => faces(a); strokes(c.dim, w * .62, [8, 18, 28, 38].flatMap(y => ring(154, y, 128, near))); const col = []; for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; if (near(a)) for (const s of [-1, 1]) col.push([on(a, 163, 0), on(a + s * Math.PI / 60 * .92, 158.4, 51)]) } strokes(c.ink, w * .6, col); pen(c.ink, w); g.beginPath(); trace(wall); g.stroke() }
    const o = area(round(160, 53)); hole = area(round(107.6, 58.7)); if (o.length > 2) { fill(o, c.face); strokes(c.dim, w * .62, [...Array(60)].map((_, i) => [on(i / 60 * TAU, 107.6, 58.7), on(i / 60 * TAU, 160, 53)])); strokes(c.dim, w * .62, ring(134, 56)); pen(c.ink, w); g.beginPath(); trace(o); g.stroke() }
    g.save(); g.beginPath(); if (hole.length > 2) trace(hole); g.clip(); fill(hole, c.face)
  }
  /* the stands: every row is a line, and the people are its dashes */
  const near = Math.max(.6, Math.min(1.7, 150 / Math.max(60, centre))), seats = lite ? null : [2 * near + 1, 3.2 * near + 1.4]
  strokes(c.dim, w * .75, [...Array(9)].flatMap((_, k) => lite && k % 2 ? [] : ring(86 + k * 3, 3 + k * 1.75, 96)), seats); strokes(c.dim, w * .75, [...Array(11)].flatMap((_, k) => lite && k % 2 ? [] : ring(112 + k * 3.1, 25.4 + k * 1.95, 96, a => !box(a))), seats)
  strokes(c.dim, w * .6, [...Array(36)].map((_, i) => i / 36 * TAU).flatMap(a => [[on(a, 84, 2), on(a, 112, 18)], ...(box(a) ? [] : [[on(a, 110, 24.6), on(a, 146, 46)]])]))
  strokes(c.ink, w * .7, [0, 1, 2, 3].flatMap(k => ring(111 + k * 2.4, 25.5 + k * 6.2, 200, box))); strokes(c.ink, w * .8, [...ring(110, 19.4), ...ring(110, 24.4)])
  for (const a of [Math.PI - .62, Math.PI + .62, .8, -.8]) { const p = on(a, 124, 0), t = s => [p[0] - Math.cos(a) * s, 0, p[2] + Math.sin(a) * s], [L, R] = [t(-11.4), t(11.4)], q = area([[L[0], 38.4, L[2]], [R[0], 38.4, R[2]], [R[0], 50.4, R[2]], [L[0], 50.4, L[2]]]); if (q.length > 2) { fill(q, c.face); pen(c.ink, w * .8); g.beginPath(); trace(q); g.stroke() } }
  /* the field */
  fill(area(round(80, 0)), c.tint); strokes(c.ink, w * .8, [...ring(80, 0), ...ring(80, 1.4)]); strokes(c.line, w, ring(73, 0)); 
  const wide = f[1] < -.7 ? 27.4 * K / Math.max(1, eye[1]) / B.w : 0; g.globalAlpha = Math.max(0, Math.min(1, (.24 - wide) / .08)); if (g.globalAlpha) strokes(c.line, w * .8, ring(27.4, 0, 96), [8, 8]); g.globalAlpha = 1      // from above, the circle is gone before it reaches the words
  const s = area([[-9, 0, -79], [9, 0, -79], [9, 8.5, -79], [-9, 8.5, -79]]); if (s.length > 2) { fill(s, c.face); pen(c.ink, w * .8); g.beginPath(); trace(s); g.stroke() }
  const strip = area([[-1.9, 0, -12.5], [1.9, 0, -12.5], [1.9, 0, 12.5], [-1.9, 0, 12.5]]); fill(strip, c.face); if (strip.length > 2) { pen(c.ink, w); g.beginPath(); trace(strip); g.stroke() }
  strokes(c.ink, w * .7, [-1, 1].flatMap(d => [[[-1.9, 0, d * 10], [1.9, 0, d * 10]], [[-1.9, 0, d * 8.8], [1.9, 0, d * 8.8]], [[-1.35, 0, d * 10], [-1.35, 0, d * 12]], [[1.35, 0, d * 10], [1.35, 0, d * 12]]]))
  if (out) { g.restore(); if (hole.length > 2) { pen(c.ink, w); g.setLineDash([]); g.beginPath(); trace(hole); g.stroke() } if (city && !lite) trees(true) } else if (inside) strokes(c.ink, w * .9, [...ring(107.6, 56), ...ring(107.6, 58.7)])
  g.setLineDash([])
}
