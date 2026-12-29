import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// 325 Riverside Drive. The long side on 105th has five internal pairs of
// windows; the shorter, sunlit return facing Riverside has only two.
const brick = 0xa96d50, joint = 0x754839, trim = 0xe0c7a4, buff = 0xc1a48a
const glass = 0x48576a, dark = 0x302933, reveal = 0x624034

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

function light(f, l, b, r, t, level) {
  const { face, box } = f, z = level === 13 ? -0.26 : -0.178
  panel(f, l, b, r, t, z, glass, 9.375)
  for (const x of [l, r]) {
    face([[x, b, z], [x, b, 0], [x, t, 0], [x, t, z]], level === 13 ? buff : reveal, 0, x === l ? 1 : 0.82)
    const a = x === l ? x : x - 0.059
    panel(f, a, b, a + 0.059, t, z + 0.018, dark)
  }
  face([[l, t, z], [r, t, z], [r, t, 0], [l, t, 0]], reveal, 0, 0.58)
  panel(f, l, b + (t - b) * 0.51, r, b + (t - b) * 0.51 + 0.063, z + 0.034, dark)
  box(l - 0.056, b - 0.101, z, r + 0.056, b, 0.116, level < 13 ? trim : buff)
  if (level === 0 || level === 10) {
    box(l - 0.104, t, -0.018, r + 0.104, t + 0.185, 0.101, trim)
    for (const x of [l - 0.118, r - 0.037]) box(x, t - 0.11, -0.01, x + 0.155, t + 0.216, 0.129, buff)
  } else if (level < 13) {
    panel(f, l - 0.077, t, r + 0.077, t + 0.134, 0.019, joint)
    panel(f, l + 0.119, t + 0.134, r - 0.119, t + 0.293, 0.019, 0x995941)
  }
}

function elevation(f, centers, fit, west) {
  const { length: w, box } = f
  let top = fit.parapet
  for (const [level, center] of fit.rows.entries()) {
    const base = level === 13, low = level === 12
    const radius = base ? 0.511 : 0.64, half = base ? 0.829 : low ? 1.014 : 0.9
    const y = center - half, h = center + half
    const wall = (l, a, r, b, color) => panel(f, l, a, r, b, 0, color)
    if (base) {
      wall(0, 3.53, w, top, brick)
      wall(0, h, w, 3.53, buff)
    } else wall(0, h, w, top, brick)
    let start = 0
    for (const [i, x] of centers.entries()) {
      // The trees hide the central ground bays; don't project the upper
      // pairs through that area or assign a location to an unseen entry.
      if (base && (west ? i !== 0 && i !== 5 : i >= 5 && i < 11)) continue
      const l = x - radius, r = x + radius
      wall(start, y, l, h, base ? buff : brick)
      light(f, l, y, r, h, level)
      start = r
    }
    wall(start, y, w, h, base ? buff : brick)
    top = y
  }
  panel(f, 0, -1.4, w, top, 0, buff)
  for (const [a, b, d, tint] of [[0.42, 0.56, 0.09, joint], [3.401, 3.53, 0.1, trim],
    [4.085, 4.215, 0.136, trim], [9.62, 9.77, 0.141, buff], [10.121, 10.248, 0.26, joint],
    [10.248, 10.416, 0.298, trim], [41.325, 41.394, 0.094, buff], [41.563, 41.685, 0.138, trim],
    [44.417, 44.52, 0.039, trim], [45.051, 45.171, 0.056, joint], [46.242, fit.parapet, 0.088, trim]]) {
    box(0, a, -0.021, w, b, d, tint)
  }
  const n = west ? 32 : 46
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * w / n
    box(x - 0.121, 9.786, 0, x + 0.121, 10.121, 0.217, trim)
  }
  // Recessed spandrels and stone keys at the attic.
  for (let i = 0; i <= centers.length; i++) {
    const a = i ? centers[i - 1] + 0.886 : 0.47, b = i === centers.length ? w - 0.47 : centers[i] - 0.886
    if (b - a < 0.52) continue
    panel(f, a, 44.006, b, 44.932, 0.021, joint)
    panel(f, a + 0.067, 44.084, b - 0.067, 44.849, 0.035, brick)
    for (const x of [a, b]) box(x - 0.051, 43.935, -0.008, x + 0.051, 44.506, 0.085, trim)
  }
  for (const y of [0.92, 3.239]) panel(f, 0, y, w, y + 0.027, 0.019, 0x8f796a)
  for (let i = 1; i < w / 1.37; i++) {
    const x = 1.37 * i
    panel(f, x, 0.56, x + 0.025, 0.92, 0.021, 0x8f796a)
  }
}

function roof(f, ring, fit) {
  const { face, box, length: w } = f, [a, b] = ring, k = TILE / 4096
  const u = (b[0] - a[0]) * k / w, v = (b[1] - a[1]) * k / w
  const pts = ring.map(([x, z]) => [((x - a[0]) * u + (z - a[1]) * v) * k,
    ((z - a[1]) * u - (x - a[0]) * v) * k])
  const at = (i, y) => [pts[i][0], y, pts[i][1]]
  const ids = earcut(pts.flat())
  for (let i = 0; i < ids.length; i += 3) face(ids.slice(i, i + 3).map(j => at(j, fit.deck)), 0x918887, 5)
  for (let i = 1; i < pts.length - 1; i++) {
    face([at(i, -1.4), at(i + 1, -1.4), at(i + 1, fit.deck), at(i, fit.deck)], 0x94614a, 0, 0.79)
  }
  // Transverse volume and higher rectangular return near the middle.
  box(5.13, fit.deck - 0.015, -17.98, 12.89, fit.cross, -14.03, 0x776c67, 5)
  box(5.12, fit.deck - 0.015, -14.03, 8.43, fit.middle, -11.18, 0x8f776a, 5)
  box(5.73, fit.deck - 0.015, -11.18, 8.4, 48.56, -10.16, 0x78706e, 5)
  // The eastern cluster drops radially from a peak; support and drum are
  // approximate. No identifications of individual pieces of equipment.
  box(6.15, fit.deck - 0.015, -26.24, 10.12, 50.12, -22.31, 0x665c58, 5)
  const radius = 1.82, rim = fit.peak - radius * fit.slope
  const pt = (i, y) => [8.17 + radius * Math.cos(i * Math.PI / 10), y, -24.22 + radius * Math.sin(i * Math.PI / 10)]
  for (let i = 0; i < 20; i++) {
    face([pt(i, 50.12), pt(i + 1, 50.12), pt(i + 1, rim), pt(i, rim)], 0x655044, 0, 0.87 + 0.1 * Math.sin(i * Math.PI / 10))
    face([pt(i, rim), pt(i + 1, rim), [8.17, fit.peak, -24.22]], 0x595554, 5)
  }
}

export function draw(batch, { ring, fit }) {
  const west = rowFrame(batch, ring[0], ring[1], -0.68)
  const north = rowFrame(batch, ring.at(-1), ring[0], -0.68)
  roof(west, ring, fit)
  for (const f of [west, north]) {
    f.box(0, fit.deck, -0.314, f.length, fit.parapet, -0.012, brick)
    elevation(f, f === west ? fit.west : fit.north, fit, f === west)
  }
}
