import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const stone = 0xc4b8a2, trim = 0xe1d7c5, shade = 0x90826e, bronze = 0x423d35

// Local z is positive toward Broad. Clip the podium across depth, leaving
// the original map part at world y=46 to carry the upper storeys.
function shell({ face }, plan, [base, slope]) {
  const cut = (poly, depth, sign) => {
    const result = []
    for (const [i, [x, z]] of poly.entries()) {
      const [u, v] = poly[(i + 1) % poly.length]
      if ((z + depth) * sign >= 0) result.push([x, z])
      if ((z + depth) * (v + depth) < 0) result.push([x + (u - x) * (-depth - z) / (v - z), -depth])
    }
    return result
  }
  const level = () => 37.73, incline = z => base - slope * z, deck = () => 46.9
  for (const [lo, hi, roof, next] of [[-2, 1.4, level, incline], [1.4, 7, incline, deck], [7, 45, deck]]) {
    const poly = cut(cut(plan, lo, -1), hi, 1)
    const points = poly.map(([x, z]) => [x, roof(z), z])
    const ids = earcut(poly.flat())
    for (let i = 0; i < ids.length; i += 3) face(ids.slice(i, i + 3).map(k => points[k]), 0x7c756e, 5)
    for (const [i, [x, z]] of poly.entries()) {
      const [u, v] = poly[(i + 1) % poly.length]
      if (z === -lo && v === -lo) continue
      if (z === -hi && v === -hi) {
        face([[x, roof(z), z], [u, roof(v), v], [u, next(v), v], [x, next(z), z]], stone)
      } else if (z < -0.01 || v < -0.01) {
        face([[x, -1.32, z], [u, -1.32, v], [u, roof(v), v], [x, roof(z), z]], 0x966e58)
      }
    }
  }
}

export function draw(batch, { ring, fit: { axes, rows, roof } }) {
  const [a, , c] = ring
  const { face, length: w } = rowFrame(batch, a, c, -0.9)
  const u = (c[0] - a[0]) * (TILE / 4096) ** 2 / w, v = (c[1] - a[1]) * (TILE / 4096) ** 2 / w
  const plan = ring.map(([x, z]) => [(x - a[0]) * u + (z - a[1]) * v, (z - a[1]) * u - (x - a[0]) * v])
  shell({ face }, plan, roof)
  const [bend, bow] = plan[1]
  const p = (x, y, z) => [x, y, z + bow * Math.min(x / bend, (w - x) / (w - bend))]
  function panel(l, y, r, h, z, color, kind = 0) {
    if (l < bend && r > bend) {
      panel(l, y, bend, h, z, color, kind)
      panel(bend, y, r, h, z, color, kind)
    } else face([p(l, y, z), p(r, y, z), p(r, h, z), p(l, h, z)], color, kind)
  }
  function ledge(l, y, r, h, z, color) {
    if (l < bend && r > bend) {
      ledge(l, y, bend, h, z, color)
      ledge(bend, y, r, h, z, color)
      return
    }
    panel(l, y, r, h, z, color)
    for (const t of [y, h]) face([p(l, t, 0), p(r, t, 0), p(r, t, z), p(l, t, z)], color, 0, t === y ? 0.68 : 1)
    for (const x of [l, r]) if (x !== bend) face([p(x, y, 0), p(x, h, 0), p(x, h, z), p(x, y, z)], color, 0, 0.83)
  }
  function shaft(x, y, h, radius) {
    const count = 48
    function at(i, t) {
      const a = Math.PI * 2 * i / count
      const r = radius * (i % 2 ? 0.94 : 1) * (t === y ? 1 : 0.87)
      return p(x + r * Math.cos(a), t, radius + 0.04 + r * Math.sin(a))
    }
    for (let i = 0; i < count; i++) face([at(i, y), at(i + 1, y), at(i + 1, h), at(i, h)], trim, 0, i % 2 ? 0.85 : 1)
    for (const t of [y, h]) ledge(x - radius, t - 0.14, x + radius, t + 0.14, 2 * radius + 0.1, trim)
  }
  function scroll(x, y, z, scale) {
    function point(i, t) {
      const a = i * Math.PI / 8, r = scale * (1.05 - i / 32 + t)
      return p(x + r * Math.cos(a), y + r * Math.sin(a), z)
    }
    for (let i = 0; i < 28; i++) face([point(i, 0), point(i + 1, 0), point(i + 1, 0.19), point(i, 0.19)], trim)
  }
  // Cut the apertures out of the wall so that oblique views see jambs.
  for (const [i, x] of axes.entries()) {
    const l = i === 0 ? 0 : (x + axes[i - 1]) / 2
    const r = i === 6 ? w : (x + axes[i + 1]) / 2
    let lower = -1.32
    const ground = i % 2 === 1
    const openings = ground ? [[i === 1 || i === 5 ? 0.35 : 0, 7.22, i === 3 ? 1.82 : 1.28]] : i === 6 ? [[0, 4.18, 1.24]] : []
    for (const [y, h, rad = 0.89] of [...openings, ...rows]) {
      const left = x - rad, right = x + rad
      const depth = y >= 17.45 && y <= 24.4 ? -0.66 : -0.34
      panel(l, lower, r, y, 0, stone)
      panel(l, y, left, h, 0, stone)
      panel(right, y, r, h, 0, stone)
      for (const t of [left, right]) face([p(t, y, 0), p(t, h, 0), p(t, h, depth), p(t, y, depth)], shade)
      for (const t of [y, h]) face([p(left, t, 0), p(right, t, 0), p(right, t, depth), p(left, t, depth)], shade)
      panel(left, y, right, h, depth, 0x34414b, 9.375)
      panel(x - 0.05, y, x + 0.05, h, depth + 0.12, bronze)
      const bars = y < 1 ? 5 : 2
      for (let k = 1; k < bars; k++) {
        const t = y + (h - y) * k / bars
        panel(left, t - 0.038, right, t + 0.038, depth + 0.14, bronze)
      }
      ledge(left - 0.14, h, right + 0.14, h + 0.08, 0.11, trim)
      lower = h
    }
    panel(l, lower, r, 37.73, 0, stone)
    if (i < 6) {
      shaft(r, 17.55, 27.53, 0.79)
      ledge(r - 1.04, 27.61, r + 1.04, 28.02, 1.79, shade)
      for (const sign of [-1, 1]) scroll(r + sign * 0.77, 27.64, 1.82, 0.31)
    }
  }
  for (const [y, h, z, color] of [[15.98, 16.14, 0.28, trim], [16.14, 17.11, 0.22, shade], [17.11, 17.4, 1.1, trim],
    [28.02, 28.42, 1.87, trim], [30.13, 30.35, 0.46, trim], [30.35, 32.89, 0.31, stone], [32.89, 33.28, 1.07, shade],
    [33.28, 33.56, 1.54, trim], [37.53, 37.73, 0.18, trim]]) ledge(0, y, w, h, z, color)
  for (let i = 0; i < 14; i++) {
    const x = 1.32 + (w - 2.64) * (i + 0.5) / 14
    const arc = (t, b) => p(x + t, 16.31 + 0.55 * t * t + b, 0.32)
    for (let j = -5; j < 5; j++) face([arc(j / 5, 0), arc((j + 1) / 5, 0), arc((j + 1) / 5, 0.17), arc(j / 5, 0.17)], trim)
    scroll(x, 16.74, 0.34, 0.22)
  }
  const mid = w / 2
  for (const s of [-1, 1]) shaft(mid + 2.96 * s, -1.1, 7.08, 0.88)
  ledge(mid - 4, 7.22, mid + 4, 8.45, 2, stone)
  ledge(mid - 4.27, 8.45, mid + 4.27, 8.78, 2.24, trim)
  const crest = [p(mid - 4.27, 8.78, 2.24), p(mid, 9.92, 2.24), p(mid + 4.27, 8.78, 2.24)]
  face(crest, shade)
  for (let i = 0; i < 2; i++) {
    const [a, b] = crest.slice(i, i + 2)
    const edge = ([x, y]) => p(x, y + 0.15, 2.25)
    face([a, b, edge(b), edge(a)], trim)
    face([a, b, p(b[0], b[1], 0), p(a[0], a[1], 0)], trim)
  }
}
