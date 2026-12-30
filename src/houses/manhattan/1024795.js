import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'

const grade = -0.68, dark = 0x20344f, rail = 0x182c40, zinc = 0xb7c9d4
const glass = [0x426997, 0x4976a7, 0x47719d, 0x406494]

// Pane modules by tier from below. The three fields have staggered heads;
// the pale parts are mostly pairs, but the outside groups have different ends.
const lights = [
  ['11011011', '011011011', '0110110'],
  ['1011011', '011011011', '011011'],
  ['111011', '011011011', '0111'],
]

function field(f, pattern, left, right, bottom, top, z, pitch, first) {
  const { face, box } = f
  function panel(l, r, y, h, depth, color, kind = 0) {
    face([[l, y, depth], [r, y, depth], [r, h, depth], [l, h, depth]], color, kind)
  }
  const step = (right - left) / pattern.length
  // Build a mosaic rather than layering coplanar lights at skyline distances.
  for (let i = 0; i < pattern.length; i++) {
    const x = left + step * i, l = x + 0.058, r = x + step - 0.058
    if (pattern[i] === '0') {
      panel(x, x + step, bottom, top, z, dark)
      continue
    }
    panel(x, l, bottom, top, z, rail)
    panel(r, x + step, bottom, top, z, rail)
    for (let y = bottom; y < top - 0.1; y += pitch) {
      panel(l, r, y, y + 0.12, z, dark)
      panel(l, r, y + 0.12, y + 0.82, z, glass[i % 4], 9.375)
      panel(l, r, y + 0.82, y + 0.92, z, rail)
      panel(l, r, y + 0.92, y + 3.14, z, glass[i % 4], 9.375)
      panel(l, r, y + 3.14, y + pitch, z, dark)
    }
  }

  // A full storey rakes back a metre. The folding line is pale even on
  // the shaded elevation, and finer vertical divisions cross the rake.
  box(left, top - 0.15, z - 0.06, right, top, z + 0.18, zinc)
  const ribs = pattern.length * 2
  for (let i = 0; i < ribs; i++) {
    const x = left + i * step / 2, u = x + step / 2
    face([[x + 0.088, top, z], [u, top, z], [u, top + pitch, z - 1], [x + 0.088, top + pitch, z - 1]], 0x547898, 9.375)
    face([[x, top, z], [x + 0.088, top, z],
      [x + 0.088, top + pitch, z - 1], [x, top + pitch, z - 1]], dark)
  }
  face([[right, bottom, z], [right, top, z], [right, top + pitch, z - 1], [right, bottom, z - 1]], dark)
  // Interior tracks meet one storey apart; only the diagonal cheek is exposed.
  const foot = first ? bottom : top - pitch
  face([[left, foot, z], [left, top, z], [left, top + pitch, z - 1], [left, first ? bottom : top, z - 1]], dark)
}

export function draw(batch, { ring, fit }) {
  const [a, b, , d] = ring, f = rowFrame(batch, a, b, grade)
  const { length: w, face, box } = f
  const unit = TILE / 4096, dx = (b[0] - a[0]) * unit / w, dz = (b[1] - a[1]) * unit / w
  const offset = ((d[0] - a[0]) * dx + (d[1] - a[1]) * dz) * unit
  const back = ((d[1] - a[1]) * dx - (d[0] - a[0]) * dz) * unit
  const { pitch, tiers, first, roof } = fit
  const cuts = [first - 3 * pitch, first + pitch, first + 9 * pitch, roof]

  // Leave the unobserved base and other elevations on the common glass finish.
  function side(l, z, r, t, low, high) {
    const span = Math.hypot(r - l, t - z)
    const { code, bays } = wallPlan(span, roof + grade, 2, 20, 37)
    const point = (x, y, depth, u) => batch.vertex(a[0] * unit + dx * x - dz * depth,
      grade + y, a[1] * unit + dz * x + dx * depth, 0x7491ad, 0.91, code, u)
    batch.quad(point(l, low, z, 0), point(r, low, t, bays), point(r, high, t, bays), point(l, high, z, 0))
  }
  side(0, 0, w, 0, -1.32, cuts[0])
  side(0, 0, offset, back, -1.32, cuts[0])
  side(w, 0, w + offset, back, -1.32, cuts[0])
  side(offset, back, w + offset, back, -1.32, cuts[0])
  for (let i = 0; i < 3; i++) {
    const left = tiers[i][0], ends = [...tiers[i], w], z = -i - 1
    const low = cuts[i], high = cuts[i + 1]
    for (let j = 0; j < 3; j++) {
      const top = first + (8 * i + j) * pitch
      field(f, lights[i][j], ends[j], ends[j + 1], low, top, -i, pitch, j === 0)
    }
    side(left, z, left + offset, back, low, high)
    side(w, z, w + offset, back, low, high)
    side(left + offset, back, w + offset, back, low, high)
    const end = tiers[i + 1]?.[0] ?? w
    face([[left, high, z], [end, high, z], [end + offset, high, back], [left + offset, high, back]], 0x535f6c, 5)
  }
  // Screen behind the short end of the crown. The map's separate 188 m
  // component, including its displaced plan position, is left untouched.
  const [left, middle, right] = tiers[2]
  face([[left, roof - 8, -3], [right, roof - 8, -3], [right, roof, -3], [left, roof, -3]], dark)
  for (let y = roof - 8; y < roof - 0.1; y += 0.55)
    box(left, y, -3.02, middle, y + 0.17, -2.86, 0xadc2d4)
}
