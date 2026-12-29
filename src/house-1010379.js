import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const grade = -0.68
const granite = 0xafa7a1, sill = 0xcac0b5, seam = 0x302e35, rail = 0x433f45
const lobby = 0x293140, cap = 0x817d77
const tiers = [[11.99, 14.58], [15.73, 18.25], [19.47, 22.08], [23.27, 25.79],
  [26.88, 29.45], [30.8, 33.16], [34.41, 36.8], [38.07, 40.5]]

// Join each pair of long edges with a tangent arc. The OFM ring locates
// the tangent stops but reduces the intervening curve to one or two chords.
function perimeter(ring) {
  const runs = [[0, 1], [3, 4], [6, 7], [8, 9]]
  const plan = []
  const delta = (a, b) => [a[0] - b[0], a[1] - b[1]]
  for (const [i, [s, end]] of runs.entries()) {
    const [next, far] = runs[(i + 1) % runs.length]
    const a = ring[end], b = ring[next]
    const u = delta(a, ring[s]), v = delta(ring[far], b)
    const cross = (a, b) => a[0] * b[1] - a[1] * b[0]
    const chord = delta(b, a)
    const r = 0.5523 * cross(chord, v) / cross(u, v)
    const q = 0.5523 * cross(u, chord) / cross(u, v)
    plan.push({ p: ring[s], run: i })
    for (let k = 0; k < 6; k++) {
      const t = k / 6, w = 1 - t
      const p = a.map((x, j) => x * w ** 3 + 3 * t * w * (w * (x + r * u[j]) + t * (b[j] - q * v[j])) + b[j] * t ** 3)
      plan.push({ p, curve: k })
    }
  }
  return plan
}

function panel(f, a, y, b, h, z, c, kind = 0) {
  f.face([[a, y, z], [b, y, z], [b, h, z], [a, h, z]], c, kind)
}

// A continuous section folded around the corner. The reflective glazing
// sits behind two dark gasket lines and the projecting stone lips.
function ribbons(f, arc, run) {
  const { face, length: w } = f
  let y = 10.24
  const strip = (a, z, b, d, color, kind = 0) => face([[0, a, z], [w, a, z], [w, b, d], [0, b, d]], color, kind)
  for (const [i, [low, high]] of tiers.entries()) {
    strip(y, 0, low - 0.115, 0, granite)
    strip(low - 0.115, 0, low - 0.065, 0.055, sill)
    strip(low - 0.065, 0.055, low, -0.1, rail)
    const tint = arc ? [0x545f71, 0x687383, 0x636d7d, 0x535f72, 0x444e60, 0x38455a][run]
      : [0x424f62, 0x455064, 0x485568, 0x47566e, 0x4b596e, 0x536073, 0x556379, 0x576479][i]
    if (arc) strip(low, -0.1, high, -0.1, tint, 9.375)
    strip(high, -0.1, high + 0.1, 0, seam)
    if (!arc) {
      const panes = Math.round(w / 1.94)
      const width = w / panes
      for (let j = 0; j < panes; j++) {
        const x = j * width
        const shade = [0, -6, -3, 1, 6, 10, 5, -2][j % 8]
        panel(f, x, low, x + width, high, -0.1, tint + shade * 0x010101, 9.375)
        if (j) panel(f, x - 0.035, low, x + 0.035, high, -0.065, rail)
      }
    }
    y = high + 0.1
  }
  strip(y, 0, 41.76, 0, granite)
  strip(41.76, 0, 41.95, 0, seam)
  strip(41.95, 0, 42.3, 0, cap)
  strip(42.3, 0, 42.3, -0.18, sill)
  strip(42.3, -0.18, 41.95, -0.18, cap)
}

function bay(f, left, right) {
  panel(f, left, 0.24, right, 10.24, -0.2, lobby, 9.375)
  for (const [lo, hi] of [[3.82, 4.32], [7.22, 8.01]]) panel(f, left, lo, right, hi, -0.13, rail)
  const panes = Math.round((right - left) / 1.7)
  for (let i = 1; i < panes; i++) {
    const x = left + (right - left) * i / panes
    panel(f, x - 0.058, 0.24, x + 0.058, 10.24, -0.1, seam)
    panel(f, x - 0.027, 0.24, x + 0.027, 10.24, -0.083, 0x535258)
  }
  f.box(left, 10.11, -0.22, right, 10.24, 0, seam)
  f.box(left, 0.24, -0.22, right, 0.36, 0, rail)
}

function ground(f, i) {
  const { box, length: w } = f
  const short = i % 2 === 0
  // The end lights are narrower than the three broad bays in between.
  const axes = short ? [0, 7.05, 17.6, 28.5, 39.5, 45.64]
    : [0, ...Array.from({ length: 20 }, (_, j) => 4.9 + 4.3 * j), 93.47]
  const positions = axes.map(x => w * x / axes.at(-1))
  const centers = i === 3 ? positions.reverse().map(x => w - x) : positions
  for (const [j, x] of centers.entries()) {
    const l = Math.max(x - 0.49, 0), r = Math.min(x + 0.49, w)
    box(l, 0.24, -0.27, r, 10.24, 0, granite)
    for (const y of [1.4, 3.14, 4.88, 6.62, 8.36]) panel(f, l, y, r, y + 0.026, 0.02, cap)
    if (j > 0) bay(f, centers[j - 1] + 0.49, l)
  }
}

function roof(m, ring, height, fill) {
  const indices = ring.map(([x, z]) => m.vertex(x * TILE / 4096, grade + height, z * TILE / 4096, fill, 1, 0))
  for (const i of earcut(ring.flat())) m.indices.push(indices[i])
}

export function draw(m, { ring, fit }) {
  const plan = perimeter(ring)
  for (const [i, { p, run, curve }] of plan.entries()) {
    const f = rowFrame(m, p, plan[(i + 1) % plan.length].p, grade)
    const w = f.length
    panel(f, 0, -1.36, w, 0.24, 0, sill)
    if (run === undefined) {
      panel(f, 0, 0.24, w, 10.24, 0, [0x424957, 0x373f53, 0x323949, 0x364050, 0x444b58, 0x394053][curve], 9.375)
      for (const [lo, hi] of [[3.82, 4.32], [7.22, 8.01]]) panel(f, 0, lo, w, hi, 0.03, rail)
      panel(f, 0, 0.24, 0.046, 10.24, 0.055, seam)
    } else ground(f, run)
    ribbons(f, run === undefined, curve)
  }
  roof(m, plan.map(a => a.p), 41.95, cap)
  // Bridge the datum difference below the first generated setback only.
  // The original upper wall starts at global y=44, not 44 above pavement.
  for (const [i, p] of fit.setback.entries()) {
    const f = rowFrame(m, p, fit.setback[(i + 1) % fit.setback.length], grade)
    panel(f, 0, 41.95, f.length, 44 - grade, 0, cap)
  }
}
