import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { depthPlan } from '../../kit/plan.js'
import { archHead } from '../../kit/arches.js'
import { rectReveal } from '../../kit/sash.js'

const stone = 0xdacfbf, trim = 0xece1cf, taupe = 0x98877b, bronze = 0xb59b75
const shadow = 0x534f4d, iron = 0x494345, cool = 0x606771, reflected = 0x83909b

// Stop the lip and its projecting courses at the round-headed openings.
const heads = [15.07, 22.95], headRadius = 0.59, spring = 41.12
function splitCourse(box, l, y, z, r, h, d, color) {
  for (const x of heads) {
    box(l, y, z, x - headRadius, h, d, color)
    l = x + headRadius
  }
  box(l, y, z, r, h, d, color)
}

function cap({ face, box }, { fit, ring }) {
  const plan = depthPlan(ring)
  const { wing, core, upper, crest, rear } = fit
  const at = (i, y) => [plan[i][0], y, -plan[i][1]]
  for (let i = 1; i < plan.length - 1; i++) {
    face([at(i, -0.65), at(i + 1, -0.65), at(i + 1, wing), at(i, wing)], taupe)
  }
  const ids = earcut(plan.flat())
  for (let i = 0; i < ids.length; i += 3)
    face(ids.slice(i, i + 3).map(j => at(j, wing)), 0x867e76, 5)

  // The high roof runs back along the block, into two taller rear housings.
  function rise(l, r, near, far, base, h) {
    const corners = [[l, near], [r, near], [r, far], [l, far]]
    const points = corners.map(([x, z]) => [x + z * 0.04, h, -z])
    face(points, 0x978f86, 5)
    for (let i = 0; i < 4; i++) {
      const p = points[i], q = points[(i + 1) % 4]
      face([[p[0], base, p[2]], [q[0], base, q[2]], q, p], 0xb7aa97, 0, [1, 0.77, 0.81, 0.92][i])
    }
  }
  rise(9.18, 28.04, 0.48, 32.79, wing, core)
  rise(14.45, 22.99, 22, 26.96, core, rear[0])
  rise(14.45, 22.99, 26.96, 32.79, core, rear[1])
  rise(22.99, 28.04, 28.85, 32.79, core, rear[2])
  rise(28.04, 30.22, 25.12, 32.79, wing, rear[2])
  for (const [l, r, h] of [[9.18, 12.56, upper], [12.56, 25.55, crest], [25.55, 28.1, upper]]) {
    if (h === crest) splitCourse(box, l, fit.lip, -0.48, r, h, 0, stone)
    else box(l, fit.lip, -0.48, r, h, 0, stone)
    box(l, h - 0.63, -0.52, r, h - 0.32, 0.08, 0xc0b09c)
    box(l, h - 0.18, -0.6, r, h + 0.04, 0.22, trim)
  }
}

// Each wall has three enriched vertical strips. West 49th has two plain
// pairs either side of these, Broadway has three. Centres are independent.
function elevation({ face, box, length: w }, centers, { rows, wing, lip }) {
  const middle = (centers.length - 1) / 2
  const panel = (l, r, y, h, z, color, kind = 0) =>
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  const width = middle === 4 ? 0.47 : 0.52
  const offset = middle === 4 ? 0.76 : 0.85

  // Keep the lower edge precisely on the mapped plane beneath the detail cells.
  panel(0, w, 4.32, 12.59, 0, 0x53626b, 9.375)
  for (const y of [4.33, 12.51]) box(0, y, -0.08, w, y + 0.19, 0.22, taupe)
  box(0, 8.28, -0.04, w, 9.42, 0.09, 0x837976)
  for (const y of [8.37, 9.25]) box(0, y, 0.06, w, y + 0.08, 0.18, 0xa99c8b)
  const lines = [0.19, ...centers.slice(1).map((x, j) => (x + centers[j]) / 2), w - 0.19]
  lines.forEach((x, j) => {
    box(x - 0.18, 4.32, -0.04, x + 0.18, 12.62, 0.16, 0xcabfb1)
    if (j === 0) return
    const start = j === 1 ? 0 : lines[j - 1]
    const end = j === lines.length - 1 ? w : x
    panel(start, end, -0.65, 0.48, 0, iron)
    panel(start, end, 3.58, 4.32, 0, shadow)
    panel(start, start + 0.21, 0.48, 3.58, 0, taupe)
    panel(start + 0.21, end - 0.21, 0.48, 3.58, 0, 0x40545a, 9.375)
    panel(end - 0.21, end, 0.48, 3.58, 0, taupe)
    for (let k = 1; k < 4; k++) {
      const m = x + k * (lines[j - 1] - x) / 4
      for (const [lo, hi] of [[4.32, 8.28], [9.42, 12.58]]) panel(m - 0.054, m + 0.054, lo, hi, 0.06, 0xc2b9ac)
    }
  })
  panel(0, w, 12.58, 13.79, 0, 0xb49987)
  box(0, 13.66, -0.03, w, 13.89, 0.22, taupe)

  function window(x, y, enriched) {
    const l = x - width, r = x + width, low = y - 1.14, high = y + 1.14
    const z = enriched ? -0.34 : -0.24
    for (const p of [l, r])
      face([[p, low, 0], [p, high, 0], [p, high, z], [p, low, z]], taupe, 0, p === l ? 0.83 : 0.74)
    for (const t of [low, high])
      face([[l, t, 0], [r, t, 0], [r, t, z], [l, t, z]], t === low ? trim : shadow)
    panel(l, r, low, high, z, iron)
    panel(l + 0.05, r - 0.05, low + 0.06, high - 0.06, z + 0.015, enriched ? reflected : cool, 9.375)
    panel(l, r, y - 0.03, y + 0.036, z + 0.05, iron)
    for (const t of [y - 0.03, y + 0.036])
      face([[l, t, z], [r, t, z], [r, t, z + 0.05], [l, t, z + 0.05]], iron)
    panel(l - 0.045, r + 0.045, low - 0.09, low, 0.045, taupe)
    rectReveal({ face }, l - 0.045, low - 0.09, r + 0.045, low, {
      to: 0.045, color: taupe, light: [0.56, 0.83, 1.06, 0.74],
    })
  }
  let last = 13.79
  for (const y of rows) {
    const low = y - 1.14, high = y + 1.14
    panel(0, w, last, low, 0, stone)
    let left = 0
    centers.forEach((c, j) => {
      for (const x of [c - offset, c + offset]) {
        panel(left, x - width, low, high, 0, stone)
        window(x, y, Math.abs(j - middle) <= 1)
        left = x + width
      }
    })
    panel(left, w, low, high, 0, stone)
    last = high
  }
  panel(0, w, last, wing, 0, stone)
  const course = middle === 4 ? splitCourse.bind(null, box) : box
  course(0, wing, -0.48, w, lip, 0, stone)
  course(0, lip - 0.61, -0.5, w, lip - 0.32, 0.052, 0xbdb29f)
  course(0, lip - 0.15, -0.59, w, lip, 0.21, trim)
  centers.forEach((x, i) => {
    if (Math.abs(i - middle) > 1) {
      medallion(face, x, 39.01, 0.51, 0, 0.064, taupe, buffFace)
      return
    }
    const half = width + offset + 0.11
    for (const center of rows.slice(0, -1)) {
      const y = center + 1.16
      box(x - half, y, -0.01, x + half, y + 1.23, 0.031, 0xb5997f)
      box(x - half, y, -0.05, x + half, y + 0.15, 0.23, bronze)
      box(x - half, y + 1.13, -0.05, x + half, y + 1.24, 0.19, taupe)
      for (const sign of [-1, 1]) {
        halfRelief(face, [[x, y + 0.16, 0.15], [x + sign * half, y + 0.82, 0.082],
          [x + sign * half, y + 1.08, 0.082], [x, y + 0.5, 0.15]], buffFace, 0.031)
      }
      box(x - 0.13, y + 0.33, 0.02, x + 0.13, y + 1.08, 0.18, taupe)
    }
  })
}

const buffFace = 0xcebb98
function medallion(face, x, y, r, back, z, rim, tint) {
  const p = (k, radius, depth) => [x + radius * Math.cos(k * Math.PI / 6),
    y + radius * Math.sin(k * Math.PI / 6), depth]
  for (let i = 0; i < 12; i++) {
    face([p(i, r, back), p(i + 1, r, back), p(i + 1, r, z), p(i, r, z)], rim, 0, 0.74)
    face([p(i, r, z), p(i + 1, r, z), p(i + 1, r * 0.8, z + 0.1), p(i, r * 0.8, z + 0.1)], rim)
    face([p(i, r * 0.8, z + 0.1), p(i + 1, r * 0.8, z + 0.1), [x, y, z + 0.18]], tint)
  }
}

// The two halves share their last edge down the centre. Return the other
// edges to the backing, preserving the irregular rise of the relief.
function halfRelief(face, points, color, back) {
  face(points, color)
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i]
    face([a, b, [b[0], b[1], back], [a[0], a[1], back]], color, 0, i === 1 ? 0.56 : 0.83)
  }
}

function crown({ box, face }, { wing, crest }) {
  // Borrow the depth of the ordinary reveals, not the deeper central pairs.
  for (const x of heads) {
    const l = x - headRadius, r = x + headRadius
    box(l, wing, -0.48, r, 39.5, 0, stone)
    box(l, 39.5, -0.48, r, spring, -0.24, iron)
    archHead({ face }, { x, spring, radius: headRadius, segments: 8 }, ({ fan, band, spandrel }) => {
      fan(-0.24, iron)
      band(0, -0.24, 0, 0, taupe)
      spandrel(42, stone)
    })
    box(l, 42, -0.48, r, crest, 0, stone)
    for (const y of [39.64, 40.08, 40.52, 40.96]) box(x - 0.54, y, -0.24, x + 0.54, y + 0.23, -0.19, reflected)
    box(x - 0.72, 39.32, -0.02, x + 0.72, 39.5, 0.3, bronze)
  }
  // Abstract the tall relief rather than infer figures or inscriptions.
  box(17.71, 38.23, -0.03, 20.26, 43.25, 0.29, bronze)
  box(18.13, 39.57, 0.26, 19.84, 43.95, 0.38, shadow)
  medallion(face, 18.98, 41.21, 0.68, 0.38, 0.41, bronze, buffFace)
  for (const sign of [-1, 1]) {
    const x = 18.98
    halfRelief(face, [[x, 38.4, 0.5], [x + sign * 1.34, 39.86, 0.42],
      [x + sign * 1.16, 41.19, 0.43], [x, 40.48, 0.63]], buffFace, 0)
    halfRelief(face, [[x, 44.97, 0.29], [x + sign * 1.37, 42.65, 0.4], [x, 43.18, 0.53]], bronze, 0)
  }
}

export function draw(batch, spec) {
  const { ring, fit } = spec
  const front = rowFrame(batch, ring[0], ring[1], -0.68)
  const side = rowFrame(batch, ring.at(-1), ring[0], -0.68)
  cap(front, spec)
  elevation(front, fit.broadway, fit)
  elevation(side, fit.south, fit)
  side.box(10.54, fit.lip, -0.52, 23.53, 41.93, 0, stone)
  side.box(10.54, 41.91, -0.59, 23.53, 42.13, 0.21, trim)
  crown(front, fit)
}
