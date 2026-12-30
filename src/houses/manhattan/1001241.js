import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'
import { TILE } from '../../geo.js'

const grade = -0.68, mapColor = 0xd2c5a3, buff = 0xc0a489, pale = 0xbba68b
const reveal = 0x766153, sash = 0x3b3630, pane = 0x344556
const groups = [[2.67, 4.42], [8.12, 9.83], [13.22, 14.87], [18.03, 19.74], [23.54, 25.23]]

// The photo stops high above the sidewalk. Retain the tile wall plan, retail
// use and winding there, with the height of the original polygon for pitch.
function generated(batch, ring) {
  for (let i = 0; i < 4; i++) {
    const a = ring[i], b = ring[(i + 1) % 4]
    const dx = a[0] - b[0], dz = a[1] - b[1], len = Math.hypot(dx, dz)
    const plan = wallPlan(len * TILE / 4096, 87, 1, i < 2 ? 20 : 0, 44, 1927, null, 'retail')
    const y = grade + (i === 0 ? 38.97 : 83.56)
    const sun = (-0.86 * dz - 0.51 * dx) / len
    const light = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
    function vertex([x, z], h, u) {
      return batch.vertex(x * TILE / 4096, h, z * TILE / 4096, mapColor,
        light * (0.75 + 0.25 * (h + 2) / 89), plan.code, u)
    }
    const l = plan.left, r = l + plan.bays
    batch.quad(vertex(b, -2, l), vertex(a, -2, r), vertex(a, y, r), vertex(b, y, l))
  }
}

function panel({ face }, x, y, width, height, z, color, kind = 0) {
  const l = x - width / 2, r = x + width / 2
  face([[l, y, z], [r, y, z], [r, y + height, z], [l, y + height, z]], color, kind, 0.524 + 0.00196 * y)
}

function setback(f) {
  const { face, box, length: w } = f
  // The middle three pairs stop one course below the flanks. End cheeks
  // turn back to the shallow recessed plane behind these openings.
  const l = 6.8, r = 21.08, d = -0.45
  panel(f, l / 2, 38.97, l, 48.34, 0, buff)
  panel(f, (r + w) / 2, 38.97, w - r, 48.34, 0, buff)
  panel(f, (r + l) / 2, 38.97, r - l, 44.78, d, 0xb79b81)
  for (const x of [l, r]) {
    face([[x, 38.97, 0], [x, 87.31, 0], [x, 87.31, d], [x, 38.97, d]], reveal)
    face([[x, 83.75, d], [x, 87.31, d], [x, 87.31, -1], [x, 83.75, -1]], reveal)
  }
  face([[l, 38.97, 0], [r, 38.97, 0], [r, 38.97, d], [l, 38.97, d]], pale)
  face([[l, 83.75, d], [r, 83.75, d], [r, 83.75, -1], [l, 83.75, -1]], pale)
  for (const [a, b, z, y] of [[0, l, 0, 87.31], [l, r, d, 83.75], [r, w, 0, 87.31]]) {
    box(a, y - 0.44, z - 0.24, b, y - 0.29, z + 0.13, reveal)
    box(a, y - 0.29, z - 0.2, b, y, z + 0.24, pale)
  }
  // The flank ledges are lower than the two raised end bays. The next
  // map extrusion starts at y = 87 world; do not model its windows here.
  const y = 83.56
  for (const [a, b] of [[0, l], [r, w]]) {
    const x = a === 0 ? a : b
    face([[a, 87.31, 0], [b, 87.31, 0], [b, 87.31, -1], [a, 87.31, -1]], pale)
    face([[x, y, 0], [x, y, -1], [x, 87.31, -1], [x, 87.31, 0]], buff)
  }
  panel(f, w / 2, y, w, 87.31 - y, -1, buff)
  face([[0, y, -1], [w, y, -1], [28.138, y, -38.042], [0.267, y, -38.427]], pale)
  box(0.9, y - 0.06, -37.34, 27, 87 - grade, -1.09, mapColor)
}

// Recessed two-part glazing between small projecting jambs and sills.
function opening(f, x, y, z) {
  panel(f, x, y - 1.18, 1.58, 2.36, z + 0.018, pale)
  panel(f, x, y - 1.1, 1.34, 2.2, z + 0.045, sash)
  panel(f, x, y - 1.01, 1.17, 2.02, z + 0.065, pane, 9.375)
  panel(f, x, y + 0.3, 1.24, 0.092, z + 0.084, sash)
  for (const s of [-1, 1]) {
    const a = x + s * 0.67, b = x + s * 0.78
    f.face([[a, y - 1.1, z + 0.05], [b, y - 1.1, z + 0.16],
      [b, y + 1.1, z + 0.16], [a, y + 1.1, z + 0.05]], s < 0 ? pale : reveal)
  }
  f.box(x - 0.79, y - 1.19, z - 0.02, x + 0.79, y - 1.07, z + 0.21, pale)
  f.box(x - 0.79, y + 1.07, z - 0.02, x + 0.79, y + 1.19, z + 0.15, pale)
}

function head({ face }, x, y, z, radius, dark) {
  const p = (i, r, out) => [x + r * Math.cos(i * Math.PI / 12), y + r * Math.sin(i * Math.PI / 12), z + out]
  for (let i = 0; i < 12; i++) {
    face([p(i, 0, 0.12), p(i, radius, 0.12), p(i + 1, radius, 0.12)], dark ? sash : buff)
    face([p(i, radius, 0.12), p(i + 1, radius, 0.12), p(i + 1, radius, 0.27), p(i, radius, 0.27)], reveal)
    face([p(i, radius, 0.27), p(i + 1, radius, 0.27), p(i + 1, radius + 0.12, 0.27),
      p(i, radius + 0.12, 0.27)], pale)
    face([p(i, radius + 0.12, 0.27), p(i + 1, radius + 0.12, 0.27),
      p(i + 1, radius + 0.12, 0), p(i, radius + 0.12, 0)], buff)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], grade)
  generated(batch, spec.ring)
  setback(f)
  for (const [i, pair] of groups.entries()) {
    const end = i === 0 || i === 4, z = end ? 0 : -0.45
    for (const x of pair) {
      for (let row = 0; row < 11; row++) opening(f, x, 76.31 - row * 3.39, z)
      opening(f, x, 79.9, z)
      head(f, x, 80.99, z, 0.68, !end && x === pair[0])
      if (end) opening(f, x, 84.66, z)
    }
    for (let j = 0; j < 6; j++) {
      head(f, (pair[0] + pair[1]) / 2 + (j - 2.5) * 0.55, end ? 85.99 : 82.44, z, 0.22, false)
    }
  }
}
