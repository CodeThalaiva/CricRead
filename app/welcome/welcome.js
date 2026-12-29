/* The landing page: one scroll film, drawn with one pen. A closed book opens, a red ball drops into a stadium, pages give runs, stopping is out, and the ball ends on the shelf.
   p is how far the reader has scrolled, from 0 to 1. draw() puts everything where it belongs for that p. Nothing runs while nobody scrolls. */
import { wicket, RUN, END } from './phys.js'
import CAM from './cam.js'
import { bookcase } from './shelf.js'
import { ground } from './lines.js'
import { field } from './field.js'
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)], still = matchMedia('(prefers-reduced-motion: reduce)').matches, cut = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a))), soft = (p, a, b) => { const t = cut(p, a, b); return t * t * (3 - 2 * t) }, mix = (a, b, t) => a + (b - a) * t, PI = Math.PI
const STORY = 'Mr. Sherlock Holmes, who was usually very late in the mornings, save upon those not infrequent occasions when he was up all night, was seated at the breakfast table. I stood upon the hearth-rug and picked up the stick which our visitor had left behind him the night before. It was a fine, thick piece of wood.'
/* a title in its own script, for the spine. A book that isn't here shows the title from the server */
const NAME = { 'hound-of-the-baskervilles': 'Sherlock Holmes', godaan: 'गोदान', idgah: 'ईदगाह', devdas: 'দেবদাস', 'ponniyin-selvan': 'பொன்னியின் செல்வன்', kanyasulkam: 'కన్యాశుల్కం', indulekha: 'ഇന്ദുലേഖ', 'shyamchi-aai': 'श्यामची आई', kabuliwala: 'কাবুলিওয়ালা' }
const NUM = [12, 24, 36, 48, 50], FLY = [.14, .42], LAND = .345, TURN = [[.53, .545], [.558, .573], [.586, .601], [.614, .629]], SHOT = .702, UPAT = .79, UPLEN = .085, REST = [0, .205, .425, .515, .552, .58, .608, .638, .765, 1], NF = CAM.length
let shelf = null, books = [], W, H, S, ph, p = 0, raf = 0, clock = 0, shot = 0, seen = 0, last = null, roll = 0, bw, bh, bx, by, P, C, TC, ink = {}, pen, sg
/* how much scrolling each part of the film takes: [from, to, times]. 1 is the normal speed, less is faster */
const SPEED = [[0, .42, .45], [.42, .505, 1], [.505, .65, 3.4], [.65, 1, 1]], LONG = SPEED.reduce((s, [a, b, k]) => s + (b - a) * k, 0)
const toP = t => { let s = t * LONG; for (const [a, b, k] of SPEED) { if (s <= (b - a) * k) return a + s / k; s -= (b - a) * k } return 1 }, toT = q => SPEED.reduce((s, [a, b, k]) => s + (Math.min(Math.max(q, a), b) - a) * k, 0) / LONG
const ballEl = $('#ball'), shEl = $('#ball .sh'), caps = $$('.c'), fallen = wicket(), show = (e, o) => { e.style.opacity = o; e.style.visibility = o > .004 ? 'visible' : 'hidden' }

/* ---------- a camera ---------- */
const TAN = Math.tan(.44), metre = h => H / 2 / TAN / h, unit = v => { const l = Math.hypot(...v); return v.map(x => x / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
function lens(eye, look) { const f = unit(look.map((v, i) => v - eye[i])), r = unit(cross(f, [0, 1, 0])), u = cross(r, f); return (q, B, T) => { const d = [q[0] - eye[0], q[1] - eye[1], q[2] - eye[2]], z = Math.max(.1, dot(d, f)), k = B.h / 2 / T / z; return [B.x + B.w / 2 + dot(d, r) * k, B.y + B.h / 2 - dot(d, u) * k, k] } }
const EYE = [.55, 1.06, 12.95], SEE = [.02, .8, 8], crease = lens(EYE, SEE), full = () => ({ w: W, h: H, x: 0, y: 0 })
const U = q => 1 - (1 - cut(q, ...FLY)) ** 1.2, now = () => U(p) * (NF - 1), wide = () => mix(Math.max(TAN, Math.min(1, .565 * H / W)), TAN, soft(U(p), .1, .86)) // a tall screen gets a wider lens, so the whole ground fits
const camAt = f => { const i = Math.min(NF - 2, Math.floor(f)), v = CAM[i].map((x, c) => mix(x, CAM[i + 1][c], f - i)); return [v.slice(0, 3), v.slice(3)] }

/* ---------- the flight. The open book's edge is part of the drawing ---------- */
let drew = '', late = 0, tick = 0, rest = 0
function flight(box, resting) {
  const f = now(), strip = p < .466, near = mix(1, P.near, soft(p, .466, .5)), key = f.toFixed(3) + near.toFixed(3) + strip + box.map(v => v.toFixed(1)); if (key === drew && !resting) return; drew = key
  const t = performance.now(), gap = t - tick; tick = t; if (!resting && gap < 400) late = gap > 42 ? Math.min(12, late + 2) : Math.max(0, late - .25)
  const lite = !resting && late > 4; clearTimeout(rest); if (lite) rest = setTimeout(() => flight(box, true), 180) // a slow computer moves with fewer lines, and gets the whole drawing when it rests
  const sky = pen.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, ink.bg); sky.addColorStop(1, ink.side); pen.fillStyle = sky; pen.fillRect(0, 0, W, H); ground(pen, ...camAt(f), full(), ink, { w: ink.w, lite, strip, open: wide() / near, full: .1 + .9 * soft(p, .14, .37) })
  if (box[2] < W - 1) { pen.strokeStyle = ink.ink; pen.lineWidth = ink.w * 2; pen.strokeRect(...box) }
}

/* ---------- the wicket ---------- */
const PT = q => crease(q, C, TC)
function world(t) { if (t >= RUN) return fallen(t - RUN); const s = t / RUN, z = mix(-9.5, 9.93, s), k = (z + 9.5) / 13.5, y = z < 4 ? .085 + 1.55 * (1 - k * k) : .085 + .635 * Math.sin((z - 4) / 5.93 * PI / 2), w = fallen(0); return [[mix(.32, 0, s), y, z], ...w.slice(1)] }
function rod([ax, ay, az, bx, by, bz], r, bands) {
  const A = [ax, ay, az], B = [bx, by, bz], a = PT(A), b = PT(B), len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len; if (nx * .8 + ny * .6 > 0) { nx = -nx; ny = -ny }
  const turn = Math.atan2(ny, nx), side = (b[0] - a[0]) * -ny + (b[1] - a[1]) * nx > 0, end = (e, w, out) => sg.arc(e[0], e[1], Math.max(.1, w), out ? turn + PI : turn, out ? turn : turn + PI), at = s => { const q = PT(A.map((v, i) => mix(v, B[i], s))); return [q[0], q[1], r * q[2]] }
  sg.fillStyle = bands ? ink.pitch : ink.red; sg.strokeStyle = ink.ink; sg.lineWidth = ink.w * 1.5; sg.lineJoin = 'round'; sg.beginPath(); end(a, r * a[2], side); end(b, r * b[2], !side); sg.closePath(); sg.fill(); sg.stroke()
  sg.beginPath(); if (bands) { sg.strokeStyle = ink.red; sg.lineWidth = Math.max(3, r * a[2] * .5); for (const s of [.77, .84]) { const [x, y, u] = at(s); sg.moveTo(x + nx * u * .82, y + ny * u * .82); sg.lineTo(x - nx * u * .82, y - ny * u * .82) } } sg.stroke()
  const c = at(.03), d = at(bands ? .74 : .97); sg.strokeStyle = ink.dim; sg.lineWidth = ink.w * .7; sg.beginPath(); sg.moveTo(c[0] - nx * c[2] * .45, c[1] - ny * c[2] * .45); sg.lineTo(d[0] - nx * d[2] * .45, d[1] - ny * d[2] * .45); sg.stroke()
}
const back = document.createElement('canvas')            // the ground behind the stumps, drawn once
function stumps(w) {
  const low = (x, y, z) => PT([x + 1.48 * y, .004, z - .8 * y]), b = w[0], s = low(...b), e = PT([b[0] + 1.48 * b[1], 0, b[2] - .8 * b[1] + .085])
  sg.clearRect(0, 0, W, H); sg.drawImage(back, 0, 0, W, H); sg.strokeStyle = ink.dim; sg.lineWidth = ink.w * .8
  for (const v of w.slice(1)) { const m = low(...v.slice(0, 3)), n = low(...v.slice(3)); sg.beginPath(); sg.moveTo(m[0], m[1]); sg.lineTo(n[0], n[1]); sg.stroke() }
  sg.fillStyle = ink.soft; sg.beginPath(); sg.ellipse(s[0], s[1], .1 * s[2], Math.max(.6, Math.abs(e[1] - s[1])), 0, 0, 7); sg.fill()
  w.slice(1).map((v, i) => [v, i < 3 ? .039 : .02, i < 3]).sort((x, y) => x[0][2] + x[0][5] - y[0][2] - y[0][5]).forEach(q => rod(...q))
}

/* ---------- the ball: it always turns the way it travels ---------- */
const N3 = unit([.93, .3, .2]), E1 = unit(cross(N3, [0, 1, 0])), E2 = cross(N3, E1)
function seam(a) { const c = Math.cos(a), s = Math.sin(a); let d = ''; for (const h of [-.13, 0, .13]) { let on = 0; const q = Math.sqrt(1 - h * h); for (let i = 0; i <= 40; i++) { const t = i / 40 * 2 * PI, v = [0, 1, 2].map(k => N3[k] * h + q * (E1[k] * Math.cos(t) + E2[k] * Math.sin(t))), y = v[1] * c - v[2] * s, z = v[1] * s + v[2] * c; if (z > .02) { d += `${on ? 'L' : 'M'}${(v[0] * 47).toFixed(1)} ${(-y * 47).toFixed(1)}`; on = 1 } else on = 0 } } $('#seam').setAttribute('d', d) }
function ball(x, y, r, sh = 1, dir = 0, spin = 0) {
  ballEl.style.transform = `translate3d(${x}px,${y}px,0) scale(${r / 50})`; ballEl.style.setProperty('--dir', dir + 'deg'); shEl.style.opacity = sh
  if (last) { const a = dir * PI / 180, d = -(x - last[0]) * Math.sin(a) + (y - last[1]) * Math.cos(a), most = v => Math.max(-1.3, Math.min(1.3, v)); roll += most(d / Math.max(8, r)) + most(spin - last[2]) } last = [x, y, spin]; seam(roll)
}
const cap = (i, v, y = 28) => { const e = caps[i]; show(e, v); e.style.transform = `translateY(${still ? 0 : (1 - v) * y}px)` }, inout = (a, b, c, d) => soft(p, a, b) * (1 - soft(p, c, d))

/* ---------- where everything stands on this screen ---------- */
const sharp = e => { const D = Math.min(2, devicePixelRatio || 1), g = e.getContext('2d'); e.width = (e.clientWidth || W) * D; e.height = (e.clientHeight || H) * D; g.setTransform(D, 0, 0, D, 0, 0); return g }
function size() {
  W = document.documentElement.clientWidth; H = $('#stage').clientHeight; ph = matchMedia('(max-width:760px) and (orientation:portrait)').matches; S = Math.min(H, $('#safe').clientHeight) - (ph ? 66 : 0); last = null; drew = '' // S is the height that a phone's address bar never covers
  const css = getComputedStyle(document.documentElement), col = n => css.getPropertyValue('--' + n).trim(), m = $('.hero').offsetLeft, top = $('header').offsetHeight, under = e => e.offsetTop + e.offsetHeight, root = document.documentElement.style
  ink = { bg: col('bg'), ink: col('ink'), dim: col('dim'), tint: col('tint'), face: col('face'), line: col('ink'), soft: col('shade'), w: parseFloat(col('w')), side: col('side'), tree: col('tree'), roof: col('roof'), stand: col('stand'), band: col('band'), pitch: col('pitch'), red: col('red'), seat: ['#ffffff', col('red'), col('d'), col('l3'), col('btn'), '#ffffff', col('red'), col('d')], on: [col('ink'), '#fff', '#fff', col('ink'), '#fff', col('ink'), '#fff', '#fff'] }; pen = sharp($('#ln')); sg = sharp($('#st'))
  bh = ph ? Math.max(120, Math.min((S - under(caps[0]) - 40) * .96, W * .9, 420)) : Math.min((H - top) * .72, W * .45, 540); bw = bh * .72; bx = ph ? W / 2 : W - m - bw / 2 - Math.max(0, W * .03); by = ph ? (under(caps[0]) + S) / 2 : top + (H - top) * .53
  const line = Math.round(ph ? by + bh * .1 : H * .62); $('#field').innerHTML = field(W, H, line, ph ? 74 : Math.min(140, H * .155), bx)
  for (const q of ['#block', '#cover']) Object.assign($(q).style, { width: bw + 'px', height: bh + 'px' }); $('#cover').style.setProperty('--bw', bw + 'px')
  const h = ph ? Math.min(S - under(caps[2]) - 146, W * .95) : Math.min((H - top) * .72, W * .43, 560), w = h / 1.36; P = { w, h, x: (W - w) / 2, y: ph ? under(caps[2]) + 18 : top + (H - top - h) / 2, no: w * .48 }; root.setProperty('--cw', P.x - m - 36 + 'px'); root.setProperty('--py', P.y + 'px'); root.setProperty('--pb', P.y + h + 'px')
  $$('.pg').forEach(e => { Object.assign(e.style, { width: w + 'px', height: h + 'px' }); e.style.setProperty('--tx', w * .045 + 'px'); e.style.setProperty('--no', P.no + 'px') }); P.dig = $$('.pg').map(e => { const b = e.querySelector('b'); return b.offsetLeft + b.offsetWidth / 2 }); P.base = h * .48 + P.no * 1.1
  P.near = Math.max(1.9, (W / 2 - m + 30) / (10 * metre(33))) // once the pitch is a page, the ground comes closer: no lines and no change of green behind the words
  const tall = W / H < .95, k = tall ? H : Math.max(W / 1.6, H) * 1.1, box = { x: 0, y: 0, w: Math.max(W, k * 1.6), h: k }, lim = (v, s, all) => Math.min(0, Math.max(all - s, v)); TC = tall ? .86 : TAN; const foot = crease([0, 0, 10], box, TC), head = crease([0, 1.6, 10], box, TC)
  C = { ...box, x: lim(W * (tall ? .5 : .7) - foot[0], box.w, W), y: lim(tall ? H * .76 - foot[1] : Math.max(H - k, top + 18 - head[1]), k, H) }
  const g = sharp(back); g.fillStyle = ink.bg; g.fillRect(0, 0, W, H); ground(g, EYE, SEE, C, ink, { w: ink.w, inside: true, open: TC })
  const t = $('.tt'), y = ph ? under(t) + 10 : top + Math.max(12, H * .025) + 10, x = ph ? m : Math.max(m + t.offsetWidth + 56, W - m - 660); shelf?.size({ x, y, w: W - m - x, h: (ph ? S - 28 : H - Math.max(22, H * .04)) - y }, ph); skyline()
}
/** The footer: the same ground, seen from the street. */
function skyline() { const v = $('#sky'), g = sharp(v), w = v.clientWidth, h = v.clientHeight, z = 900, k = (ph ? 1.15 : .62) * w / 326, bh2 = k * 2 * TAN * z; ground(g, [0, 16, z], [0, 16, 0], { x: 0, y: h - 10 - bh2 / 2 - 16 * k, w, h: bh2 }, ink, { w: ink.w, front: 60 }) }

function draw() {
  /* 1. the closed book leans on the grass, comes to the middle and opens */
  const go = soft(p, .012, .075), grow = soft(p, .115, .205) ** 1.5, cx = mix(bx, W / 2, go), cy = mix(by, ph ? S / 2 : H / 2 + 20, go), l = mix(cx - bw / 2, 0, grow), t = mix(cy - bh / 2, 0, grow), r = mix(cx + bw / 2, W, grow), b = mix(cy + bh / 2, H, grow), sx = (r - l) / bw, sy = (b - t) / bh, open = soft(p, .03, .105) * 172, M = metre(33)
  const v = $('#views'); v.style.visibility = p > .025 && p < .72 ? 'visible' : 'hidden'; v.style.clipPath = grow < 1 ? `inset(${t}px ${W - r}px ${H - b}px ${l}px)` : 'none'; if (p > .025 && p < .72) flight([l, t, r - l, b - t])
  const lean = 4 * (1 - soft(p, .006, .025)), bs = `translate3d(${l}px,${t}px,0) scale(${sx},${sy}) translate(${bw / 2}px,${bh / 2}px) rotate(${lean}deg) translate(${-bw / 2}px,${-bh / 2}px)`; $('#field').style.visibility = grow < 1 ? 'visible' : 'hidden'; $('[data-shade]').setAttribute('transform', `translate(${cx + bw * .06} ${cy + bh / 2 + bh * .02}) scale(${bw * .0066} ${bh * .0052})`); $('#block').style.transform = bs; $('#cover').style.transform = `${bs} translateY(${bh / 2}px) perspective(${bw * 4}px) rotateY(${-open}deg) translateY(${-bh / 2}px)`; for (const q of ['#block', '#cover']) $(q).style.visibility = grow < 1 ? 'visible' : 'hidden'
  /* 2. the ball lies next to the book, rolls past it, hops into the book, falls into the ground, bounces and rolls on along the pitch */
  const r0 = bh * .078, floor = cy + bh / 2 + 9 - r0, edge = cx + bw / 2 + r0 * 1.7, roll1 = 1 - (1 - cut(p, .016, .1)) ** 1.6; let X = mix(bx - bw / 2 - r0 * (ph ? 1.7 : 2.6), edge, roll1), Y = floor, rad = r0, sh = 1, dir = 90, spin = 0
  if (p > .1) { const T = cut(p, .1, LAND), u = T ** .62, hump = 4 * u * (1 - u), cam = lens(...camAt(now())), z = p < LAND ? 9 : mix(9, -3.2, 1 - (1 - cut(p, LAND, .428)) ** 1.7), hop = [[LAND, .373, 5.2], [.373, .393, 2.1], [.393, .405, .7]].reduce((s, [a, d, q]) => s + q * 4 * cut(p, a, d) * (1 - cut(p, a, d)), 0), g = cam([0, .3 + hop, z], full(), wide()), size = Math.max(ph ? 6 : 8, .55 * g[2]), e = 1 - (1 - T) ** 2.1
    X = mix(edge, g[0], e); Y = mix(floor, g[1], e) - hump * bh * .5; rad = mix(r0, size, 1 - (1 - T) ** 1.5) * (1 + hump * .22); sh = p > LAND ? 1 - Math.min(.8, hop * .3) : 1 - cut(T, 0, .08); dir = mix(90, 0, soft(T, .05, .5)); spin = (Math.min(p, LAND) - .1) * 95 + Math.max(0, p - LAND) * 40 }
  /* 3. the pitch becomes a page, and every page gives runs */
  const o = soft(p, .455, .5), pw = 3.8 * M, pl = 25 * M, leaf = $$('.pg'), away = cut(p, .656, .692) ** 2, i = TURN.filter(T => p >= T[0] + .007).length, on3 = p > .45 && p < .7
  $('#pages').style.visibility = on3 ? 'visible' : 'hidden'; $('#pages').style.transform = `translate3d(0,${away * H}px,0)`
  leaf.forEach((e, j) => { const q = TURN[j] ? soft(p, ...TURN[j]) : 0; e.style.visibility = on3 && q < 1 && (!j || o >= 1) ? 'visible' : 'hidden'; e.style.zIndex = 3 - j; e.style.opacity = (j ? 1 : soft(p, .45, .465)) * (1 - soft(q, .7, 1)); e.style.transform = `translate3d(${mix(W / 2 - pw / 2, P.x, o)}px,${mix(H / 2 - pl / 2, P.y, o)}px,0) scale(${mix(pw, P.w, o) / P.w},${mix(pl, P.h, o) / P.h})` + (q ? ` translateY(${P.h / 2}px) perspective(1700px) rotateY(${-q * 125}deg) translateY(${-P.h / 2}px)` : '') }); leaf[0].firstChild.style.opacity = leaf[0].lastChild.style.opacity = soft(p, .478, .503)
  if (p > .45) { const pr = P.no * .1, jump = Math.sin(o * PI) * .9 + TURN.reduce((s, T) => s + Math.sin(cut(p, ...T) * PI), 0), y0 = Y, x0 = X; X = mix(x0, mix(P.x + P.dig[Math.max(0, i - 1)], P.x + P.dig[i], i ? soft(p, TURN[i - 1][0] + .005, TURN[i - 1][1]) : 1), o); Y = mix(y0, P.y + P.base + pr * .6, o) - jump * P.h * .14; rad = mix(rad, pr, o) * (1 + jump * .3); sh = 1 - Math.min(1, jump) * .7 }
  /* 4. stop in between: one real delivery, played at real speed */
  const cr = soft(p, .662, .7), up = cut(p, UPAT, UPAT + UPLEN); show($('#crease'), up < 1 ? cr : 0); $('#crease').style.transform = `translate3d(0,${-up * H * .35}px,0)`; $('#out').classList.toggle('on', shot > RUN + .12)
  if (p > .655) { const w = world(shot), g = soft(p, .655, .7), s = PT(w[0]); if (up < 1) stumps(w); const e = shot > 0 ? 1 : g; X = mix(X, s[0], e); Y = mix(Y, s[1], e) - Math.sin(e * PI) * H * .1; rad = mix(rad, Math.max(3, .085 * s[2]), e); sh = 1 - e; dir = 0; spin = shot < RUN ? shot * 26 : RUN * 26 + 14 * (1 - Math.exp(-(shot - RUN) * 1.8)) }
  /* 5. the shelf slides up, and the ball drops into it */
  const Sf = $('#shelf'); Sf.style.visibility = up > 0 ? 'visible' : 'hidden'; Sf.style.transform = `translate3d(0,${(1 - up) * H}px,0)`
  const A = .868, Z = .985, k = cut(p, A, Z), off = (1 - up) * H; shelf?.show(k)
  if (up > 0 && shelf) { const w0 = shelf.path(0), d = soft(p, UPAT, A); X = mix(X, w0[0], d); Y = mix(Y, w0[1] + off, d ** 1.5) - Math.sin(d * PI) * H * .06; rad = mix(rad, w0[2], d); sh = mix(sh, .7, d); dir = mix(0, 90, soft(d, 0, .6)); if (p > A) { const w = shelf.path(k); X = w[0]; Y = w[1] + off; rad = w[2] } }
  ball(X, Y, rad, sh, dir, spin); score(p > .85 ? 0 : p > .702 && shot > RUN ? -1 : p < .5 ? 0 : [2, 6, 12, 13, 13][i])
  cap(0, 1 - soft(p, .008, .04), -28); cap(1, inout(.385, .412, .446, .466)); cap(2, inout(.485, .508, .645, .67)); NUM.forEach((_, j) => cap(3 + j, j === i ? inout(.485, .508, .645, .67) * (j ? soft(p, TURN[j - 1][0] + .006, TURN[j - 1][1] + .002) : 1) * (TURN[j] ? 1 - soft(p, TURN[j][0], TURN[j][0] + .007) : 1) : 0, 20)); $$('#rule li').forEach((e, j) => e.className = j === i ? 'on' : j < i ? 'was' : ''); cap(3 + NUM.length, inout(.685, .702, UPAT + .008, UPAT + .05)); $('#scrim').dataset.at = p < .66 ? 'field' : 'crease'; $('#scrim').style.opacity = Math.max(cr * (1 - up), ph ? soft(p, .38, .412) * (1 - soft(p, .645, .66)) : 0)
  const at = p < .3 ? -1 : p < .47 ? 0 : p < .66 ? 1 : p < .83 ? 2 : 3; if (at !== seen) { seen = at; $('#sc').classList.toggle('show', at === 1 || at === 2); const [home, how] = [$('header nav a'), $('[data-how]')]; (at < 0 ? home : how).setAttribute('aria-current', 'true'); (at < 0 ? how : home).removeAttribute('aria-current') }
}

/* the scoreboard counts along. The six gets confetti, once */
let had = null, six = false
function score(n) { if (n === had) return; const up = had !== null && n > had; had = n; const e = $('#sc'); e.classList.toggle('o', n < 0); e.lastElementChild.textContent = n < 0 ? 'Out!' : n; if (still) return; e.animate([{ transform: 'translateY(6px)' }, { transform: 'none' }], { duration: 220 }); if (n === 12 && up && !six) { six = true; for (let i = 0; i < 90; i++) { const b = document.createElement('i'); b.className = 'cf'; b.style.background = ink.seat[i % 5]; b.style.left = '50%'; b.style.top = '46%'; $('#stage').append(b); const a = Math.random() * 6.28, d = 140 + Math.random() * W * .42; b.animate([{ transform: 'translate(0,0) rotate(0)' }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d * .6 - 140}px) rotate(${a * 3}rad)`, offset: .45, easing: 'ease-in' }, { transform: `translate(${Math.cos(a) * d * 1.2}px,${H * .7}px) rotate(${a * 7}rad)` }], { duration: 1500 + Math.random() * 900, easing: 'cubic-bezier(.1,.7,.4,1)' }).finished.then(() => b.remove()) } } if (n < 6) six = false }

/* ---------- one loop, only while something moves ---------- */
const max = () => $('#film').offsetHeight - H, aim = () => { const t = toP(cut(scrollY, 0, max())); return still ? REST.reduce((a, b) => Math.abs(b - t) < Math.abs(a - t) ? b : a) : t }, playing = () => p >= SHOT && shot < END || p < .655 && shot > 0
function step(t) {
  raf = 0; const dt = clock ? Math.min(.05, (t - clock) / 1000) : .016, q = aim(); clock = t; p = still || Math.abs(q - p) < .00015 ? q : p + (q - p) * (1 - Math.exp(-dt * 8))
  if (p < .655) shot = 0; else if (p >= SHOT) shot = still || p > .885 ? END : Math.min(END, shot + dt * (p > UPAT + .02 ? 2.5 : 1)) // the ball is bowled in real time, not by the scroll
  draw(); if (p !== q || playing()) raf = requestAnimationFrame(step); else clock = 0
}
const wake = () => { raf ||= requestAnimationFrame(step) }, fresh = () => { size(); p = aim(); if (p > .885) shot = END; draw(); wake() }
addEventListener('scroll', wake, { passive: true }); addEventListener('resize', () => { if (document.documentElement.clientWidth !== W || $('#stage').clientHeight !== H || $('#safe').clientHeight - (ph ? 66 : 0) !== S && S < H - (ph ? 66 : 0)) fresh() }) // not when a phone's address bar slides away
let ride = 0; const stop = () => { cancelAnimationFrame(ride); ride = 0 }; for (const e of ['wheel', 'touchstart', 'keydown']) addEventListener(e, stop, { passive: true })
function play() { stop(); if (still) return jump(.425); const a = scrollY, b = max(), t0 = performance.now(), ms = 35000 * (1 - a / b), f = t => { const k = cut(t, t0, t0 + ms); scrollTo(0, mix(a, b, k)); if (k < 1) ride = requestAnimationFrame(f) }; ride = requestAnimationFrame(f) }
function jump(k) { stop(); scrollTo(0, max() * toT(k)); p = aim(); shot = 0; last = null; draw(); wake(); if (!still) $('#stage').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' }) }
document.addEventListener('click', e => { const t = e.target.closest('button'); if (t && 'ride' in t.dataset) play(); if (t?.dataset.go) jump(+t.dataset.go) })

/* ---------- the shelf: only the books the game really offers ---------- */
const word = (tag, text) => Object.assign(document.createElement(tag), { textContent: text })
function pick(i) { const b = books[i]; $('#who').replaceChildren(word('b', b.name), ...(b.name === b.title ? [] : [word('span', b.title)]), word('p', `${b.by}. In ${b.lang}.`), word('p', b.about)) }
async function fill() {
  const tongue = new Intl.DisplayNames(['en'], { type: 'language' })
  try { const r = await fetch('/api/books'); if (!r.ok) throw new Error(r.status); books = (await r.json()).slice(0, 10).map(b => ({ name: NAME[b.id] || b.title, title: b.title, by: b.author.replace(/^An original story by our team$/, 'Our own story'), lang: tongue.of(b.lang.slice(0, 2)).replace('Bangla', 'Bengali'), about: b.about })) } catch (e) { console.warn(e) }
  if (!books.length) return $('#who').replaceChildren(word('p', "The shelf isn't answering. Please refresh the page."))
  shelf = bookcase($('#case'), books, pick); pick(0)
}

let stitches = ''; for (let i = 0; i < 17; i++) { const y = 9 + i * 5.1; stitches += `M41.5 ${y}h2.6M55.9 ${y}h2.6M48.6 ${y}h2.8` } $('#stitch').setAttribute('d', stitches)
$('#pages').innerHTML = NUM.map(n => `<div class="pg"><div class="in"><p>${STORY}</p></div><div class="no" aria-label="Page ${n}">${String(n)[0]}<b>${n % 10}</b></div></div>`).join('')
/* the same Log in button as on every page, with the name of whoever is logged in */
fetch('/api/account/me').then(r => r.json()).then(({ username }) => { if (username) $('header [data-login]').textContent = username.split('@')[0] }).catch(() => {})
fresh(); Promise.all([fill(), document.fonts.ready]).then(() => { fresh(); document.body.dataset.ready = ''; if (location.hash === '#how') jump(.425) })
