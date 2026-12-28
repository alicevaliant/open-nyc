import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { rowSteps } from './row-steps.js'
import { rowFront } from './row-front.js'
import odd from './studies/sylvan-front.json' with { type: 'json' }

const mirror = (xs) => xs.map((x) => 1 - x).reverse()
function mirrored(p) {
  return { ...p, door: 1 - p.door, windows: mirror(p.windows), upper: mirror(p.upper) }
}
const grade = -0.68

// Street and rear eaves are independent. Project the street-edge slope
// across the measured footprint, retaining even the tapered end lots.
export function rowHouse(m, { ring, height, number, fit, profile = odd }) {
  const [a, b, c, d, e, g] = ring
  const f = rowFrame(m, a, b, grade)
  const rear = fit.rearHeight
  const vertex = ([x, z], h, tint, light, kind) =>
    m.vertex((x * TILE) / 4096, grade + h, (z * TILE) / 4096, tint, light, kind)
  function wall(l, r, y, h, color, light, base = -1.32) {
    const at = (p, t) => vertex(p, t, color, light, 0)
    m.quad(at(l, base), at(r, base), at(r, h), at(l, y))
  }
  function roof(l, r, R, L, y, h) {
    const at = (p, t) => vertex(p, t, 0x706a60, 1, 5)
    m.quad(at(l, y), at(r, y), at(R, h), at(L, h))
  }
  let right = c,
    left = d
  if (e) {
    // A partial-width low addition. Split the common wall at its inner
    // corner so neither the low roof nor the sky is sealed by a high slab.
    const low = fit.extensionHeight
    const t = Math.hypot(e[0] - d[0], e[1] - d[1]) / Math.hypot(c[0] - b[0], c[1] - b[1])
    right = c.map((q, i) => q + (b[i] - q) * t)
    left = g
    roof(e, right, c, d, low, low)
    wall(right, c, low, low, 0xa75a40, 0.77)
    wall(c, d, low, low, 0xa75a40, 0.69)
    wall(d, e, low, low, 0xa75a40, 0.72)
    wall(right, e, rear, rear, 0xd4bd94, 0.74, low)
    wall(e, left, rear, rear, 0xd4bd94, 0.74)
    const at = (p) => vertex(p, rear, 0x706a60, 1, 5)
    m.indices.push(at(right), at(e), at(left))
  } else wall(right, left, rear, rear, 0xd4bd94, 0.74)
  roof(a, b, right, left, height, rear)
  wall(a, b, height, height, 0xf4dfb6, 1)
  wall(b, right, height, rear, 0xe8cfaa, 0.88)
  wall(left, a, rear, height, 0xe8cfaa, 0.8)
  const frame = { ...f, w: f.length, h: height, number }
  const p = number % 2 ? profile : mirrored(profile)
  rowFront(frame, p)
  rowSteps(frame, p)
}
