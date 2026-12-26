// The wicket: three stumps, two bails and the ball, worked out once with simple physics and then played back smoothly at any speed.
const G = 19.6, L = 1.45, R = .039, D = 1 / 480, KEEP = 8
export const RUN = .95, END = 3.6
export function wicket() {
  const out = [], hinge = [[-.24, -.9, .42, 1.5], [.24, .93, .3, 1.15]].map(([x, hx, hz, w]) => ({ x, hx, hz, a: .012, w }))
  const mid = { s: 0, y: L / 2 + .02, a: 0, vs: 1.25, vy: 3.1, w: 6.4, hx: .1, hz: .995 }, I = L * L / 12
  const bails = [-1, 1].map(k => ({ x: k * .12, y: 1.47, z: 10, vx: k * .55, vy: 5.1 + k * .5, vz: .5 - k * .35, a: 0, w: k * 13, yaw: 0, vw: k * 2.4, down: false })), b = { x: 0, y: .72, z: 9.93, vx: .85, vy: 1.5, vz: .7 }
  const lim = Math.PI / 2 - R / L
  for (let n = 0, t = 0; t <= END - RUN + .02; n++, t += D) {
    if (n % KEEP === 0) out.push([[b.x, b.y, b.z], ...hinge.map(h => { const s = Math.sin(h.a), c = Math.cos(h.a); return [h.x, Math.max(R * s, 0), 10, h.x + h.hx * L * s, R * s + L * c, 10 + h.hz * L * s] }), (() => { const s = Math.sin(mid.a) * L / 2, c = Math.cos(mid.a) * L / 2; return [mid.hx * (mid.s - s), mid.y - c, 10 + mid.hz * (mid.s - s), mid.hx * (mid.s + s), mid.y + c, 10 + mid.hz * (mid.s + s)] })(), ...bails.map(q => { const c = Math.cos(q.a) * .12, h = Math.sin(q.a) * .12; return [q.x - c * Math.cos(q.yaw), q.y - h, q.z - c * Math.sin(q.yaw), q.x + c * Math.cos(q.yaw), q.y + h, q.z + c * Math.sin(q.yaw)] })])
    for (const h of hinge) { h.w += 1.5 * G / L * Math.sin(h.a) * D * .8; h.a += h.w * D; if (h.a > lim) { h.a = lim; h.w = h.w > .5 ? -h.w * .24 : 0 } }
    mid.vy -= G * D; mid.s += mid.vs * D; mid.y += mid.vy * D; mid.a += mid.w * D
    for (const e of [-1, 1]) { const rs = Math.sin(mid.a) * L / 2 * e, ry = Math.cos(mid.a) * L / 2 * e, y = mid.y + ry; if (y < R) { mid.y += (R - y) * .5; const vn = mid.vy - mid.w * rs, vt = mid.vs + mid.w * ry; if (vn < 0) { const j = -(1 + (vn < -.6 ? .32 : 0)) * vn / (1 + rs * rs / I); mid.vy += j; mid.w -= rs * j / I; const f = Math.max(-.45 * j, Math.min(.45 * j, -vt / (1 + ry * ry / I))); mid.vs += f; mid.w += ry * f / I } mid.w *= 1 - 2.5 * D; mid.vs *= 1 - 3 * D } }
    for (const q of bails) { q.vy -= G * D; q.x += q.vx * D; q.y += q.vy * D; q.z += q.vz * D; if (!q.down) q.a += q.w * D; else q.a += (Math.round(q.a / Math.PI) * Math.PI - q.a) * Math.min(1, 14 * D); q.yaw += q.vw * D; const low = .022 + Math.abs(Math.sin(q.a)) * .12; if (q.y < low) { q.y = low; if (q.vy < 0) q.vy = q.vy < -.7 ? -q.vy * .3 : 0; if (!q.down) { q.vx *= .5; q.vz *= .5; q.vw *= .4 } q.down = true; q.vx *= 1 - 4 * D; q.vz *= 1 - 4 * D; q.vw *= 1 - 5 * D } }
    b.vy -= G * D; b.x += b.vx * D; b.y += b.vy * D; b.z += b.vz * D; if (b.y < .085) { b.y = .085; if (b.vy < 0) { if (b.vy < -.5) { b.vx *= .86; b.vz *= .8; b.vy *= -.42 } else b.vy = 0 } b.vx *= 1 - 1.5 * D; b.vz *= 1 - 1.7 * D }
  }
  return t => { const f = Math.max(0, Math.min(out.length - 1.001, t / (D * KEEP))), i = Math.floor(f), k = f - i; return out[i].map((v, j) => v.map((x, c) => x + (out[i + 1][j][c] - x) * k)) }
}
