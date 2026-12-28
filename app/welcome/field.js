/* What stands behind the closed book on the first screen: a sky, one row of books that watch, and the grass. It is drawn for the size of the screen. */
const INK = '#07301F', DEEP = '#0B4A30', LEAF = '#1D8C5C', MINT = '#8FE3BE', CREAM = '#FFF6E0', SEATS = ['#E0263F', DEEP, LEAF, MINT, '#fff', DEEP, LEAF, MINT, '#E0263F', CREAM], n = v => v.toFixed(1)
/** line: where the grass begins. tall: the tallest book. x: where the stripes of the grass come together */
export function field(W, H, line, tall, x) {
  let seed = 11, s = ''; const go = () => (seed = (seed * 16807) % 2147483647) / 2147483647, k = tall / 140
  for (let at = -20 * k; at < W;) {
    const w = (32 + go() * 18) * k, h = tall * (.68 + go() * .32), c = SEATS[Math.floor(go() * SEATS.length)], l = { '#fff': LEAF, [CREAM]: LEAF, [MINT]: DEEP }[c] || '#ffffffb0'
    s += `<g class="seat"><rect x="${n(at)}" y="${n(line - h)}" width="${n(w)}" height="${n(h + 16)}" rx="${n(4 * k)}" fill="${c}" stroke="${INK}" stroke-width="${n(3.6 * k)}"/><path d="M${n(at + 6 * k)} ${n(line - h * .85)}h${n(w - 12 * k)}m0 ${n(6 * k)}h${n(12 * k - w)}M${n(at + 6 * k)} ${n(line - h * .13)}h${n(w - 12 * k)}" stroke="${l}" stroke-width="${n(2.4 * k)}"/><circle cx="${n(at + w / 2)}" cy="${n(line - h * .5)}" r="${n(w * .17)}" fill="${l}"/></g>`; at += w + 3 * k
  }
  const near = W * .16, far = W * .048, many = Math.ceil(W / far) + 2, deep = H - line; let rays = ''
  for (let i = -many; i < many; i++) rays += `M${n(x + i * far)} ${line}h${n(far / 2)}L${n(x + (i + .5) * near)} ${H}h${n(-near / 2)}Z`
  return `<rect width="${W}" height="${H}" fill="#E9F6EC"/>${s}<rect y="${line}" width="${W}" height="${deep}" fill="#2BA76F"/><path d="${rays}" fill="#fff" opacity=".13"/><path d="M0 ${line}H${W}" stroke="${INK}" stroke-width="${n(Math.max(4, 7 * k))}"/><ellipse data-shade rx="100" ry="11" fill="${INK}" opacity=".35"/>`
}
