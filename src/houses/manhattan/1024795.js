import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'

const grade = -0.68, dark = 0x233d5d, rail = 0x1a3351, zinc = 0xa9bfd2
const glass = [0x345989, 0x386091, 0x385d8b, 0x325688]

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
  // Two transverse seams on the slope. At photo x=163 the rake runs
  // from y=278 to 257, with dark lines near 274 and 262.
  function slope(l, r, lo, hi, color, kind = 0) {
    const point = (x, t) => [x, top + pitch * t, z - t]
    face([point(l, lo), point(r, lo), point(r, hi), point(l, hi)], color, kind)
  }
  slope(left, right, 0.17, 0.2, rail)
  slope(left, right, 0.74, 0.77, rail)
  for (const [lo, hi, tint] of [[0, 0.17, 0x436993], [0.2, 0.74, 0x385d87], [0.77, 1, 0x315077]]) {
    for (let i = 0; i < ribs; i++) {
      const x = left + i * step / 2
      slope(x, x + 0.088, lo, hi, 0x2c4768)
      slope(x + 0.088, x + step / 2, lo, hi, tint, 9.375)
    }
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
  // The grille stops level with the middle rake, a floor below the west
  // peak. Recess the higher deck behind both, not across the last rake.
  const shelf = roof - pitch, setback = -8
  const shift = offset * (setback + 3) / (back + 3)
  for (let i = 0; i < 3; i++) {
    const left = tiers[i][0], ends = [...tiers[i], w], z = -i - 1
    const low = cuts[i], high = cuts[i + 1]
    for (let j = 0; j < 3; j++) {
      const top = first + (8 * i + j) * pitch
      field(f, lights[i][j], ends[j], ends[j + 1], low, top, -i, pitch, j === 0)
    }
    // Low-contrast horizontal courses on the bright east return. Only the
    // upper lip reads as a strong line; individual panes are washed out.
    for (let y = low; y < high - 0.1; y += pitch) {
      const end = Math.min(y + pitch, high)
      const x = y >= shelf ? left + shift : left, front = y >= shelf ? setback : z
      const east = (a, b, color) => face([[x, a, front], [left + offset, a, back],
        [left + offset, b, back], [x, b, front]], color, 9.375)
      east(y, end - 0.6, 0xaac7df)
      east(end - 0.6, end, end === high ? 0x405c76 : 0x98b5ce)
    }
    side(w, z, w + offset, back, low, high)
    side(left + offset, back, w + offset, back, low, high)
    const next = tiers[i + 1]
    const end = next ? next[0] : w, front = next ? z : setback, skew = next ? 0 : shift
    face([[left + skew, high, front], [end + skew, high, front],
      [end + offset, high, back], [left + offset, high, back]], 0x535f6c, 5)
  }
  // Screen behind the short end of the crown. The map's separate 188 m
  // component, including its displaced plan position, is left untouched.
  const [left, middle, right] = tiers[2]
  face([[left, shelf, -3], [right, shelf, -3], [right, shelf, setback], [left + shift, shelf, setback]], 0x535f6c, 5)
  face([[right, roof, -3], [w, roof, -3], [w + shift, roof, setback], [right, roof, setback]], 0x535f6c, 5)
  face([[left + shift, shelf, setback], [right, shelf, setback],
    [right, roof, setback], [left + shift, roof, setback]], dark)
  face([[right, shelf, -3], [right, shelf, setback], [right, roof, setback], [right, roof, -3]], dark)
  face([[left, shelf - pitch, -3], [middle, shelf - pitch, -3], [middle, shelf, -3], [left, shelf, -3]], dark)
  const post = left + 0.6 * (middle - left)
  box(post - 0.08, shelf - pitch, -3.04, post + 0.08, shelf - 0.02, -2.81, rail)
  for (let i = 1; i <= 8; i++) {
    const y = shelf - pitch + i * pitch / 8
    box(left + 0.02, y - 0.2, -3.02, middle - 0.02, y - 0.05, -2.86, zinc)
  }
}
