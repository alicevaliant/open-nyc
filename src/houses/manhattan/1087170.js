import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'

const grade = -0.68, roof = 15.61, scale = TILE / 4096
const metal = 0x474947, edge = 0xa3998d, dark = 0x242425

// Retain the tile's original bay coordinates, finish and pitch under the
// canopy and around the rest of this part. Only Warren has a shop plan;
// the short shared eastern wall is blind. The towers have their own rings.
function base(batch, ring) {
  const top = ring.map(([x, z]) => batch.vertex(x * scale, grade + roof, z * scale, 0xf0e5d8, 1, 5))
  for (const v of earcut(ring.flat())) batch.indices.push(top[v])
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length]
    const dx = a[0] - b[0], dz = a[1] - b[1], len = Math.hypot(dx, dz)
    const plan = wallPlan(len * scale, 16, 1, i === 5 ? 14 : 0, 32, 2006, null, 'mixed')
    const code = i === 4 ? wallPlan(len * scale, 16, 1, 14, 32, 2006, 'blank').code : plan.code
    const sun = (-dz * 0.86 - dx * 0.51) / len
    const light = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
    const vertex = ([x, z], y, u) => batch.vertex(x * scale, y, z * scale, 0xc3c5af,
      light * (0.75 + 0.25 * (y + 2) / 18), code, u)
    const l = plan.left, r = l + plan.bays, h = grade + roof
    batch.quad(vertex(b, -2, l), vertex(a, -2, r), vertex(a, h, r), vertex(b, h, l))
  }
}

// Measured from the corner: increasing offsets run north on West and
// southeast along the short return. The latter is cut off by the foreground.
function cladding({ box }, start, direction, end, gaps) {
  const x = t => start + direction * t
  const band = (l, r, y, h, d, color, back = -0.03) =>
    box(Math.min(x(l), x(r)), y, back, Math.max(x(l), x(r)), h, d, color)
  band(0, end, 5.44, roof, 0.04, metal)
  band(0, end, 5.44, 5.66, 0.19, dark)
  band(0, end, 15.38, 15.62, 0.24, edge)
  band(0, end, 15.62, 15.69, 0.29, metal)
  const courses = [5.66, 7.25, 8.87, 10.49, 12.11, 13.58, 15.38]
  function field(l, r, count) {
    const width = (r - l) / count
    for (let col = 0; col < count; col++) {
      const a = l + col * width
      for (let i = 0; i < courses.length - 1; i++) {
        const tint = [0xd3c9bb, 0xd9cfc2, 0xd6ccbf][(i + col * 2) % 3]
        band(a + 0.024, a + width - 0.024, courses[i] + 0.025, courses[i + 1] - 0.025, 0.17, tint, 0.02)
      }
    }
  }
  if (!gaps) field(0, end, 6)
  else {
    field(0, 2.34, 1)
    field(8.93, 11.44, 1)
    field(12.39, end, 8)
    for (const [a, b] of [[2.34, 8.93], [11.44, 12.39]]) {
      band(a, b, 5.66, 15.38, 0.065, dark, 0.035)
      for (const t of [a, b]) band(t - 0.05, t + 0.05, 5.66, 15.38, 0.21, metal)
    }
  }
}

// Only the West canopy and its short corner return have a continuous low
// plane in the scan. Stop short of the unrelated structure on the south.
function canopy(west, south) {
  const outline = [[0, 0], [3.2, 0], [3.2, 3.54], [-2.74, 3.54], [-3.567, 1.283]]
  const at = (i, h) => [outline[i][0], h, outline[i][1]]
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length
    south.face([at(i, 5.13), at(j, 5.13), at(j, 5.5), at(i, 5.5)], metal)
  }
  for (const h of [5.13, 5.5]) {
    south.face([0, 1, 2, 3].map(i => at(i, h)), dark)
    south.face([0, 3, 4].map(i => at(i, h)), dark)
  }
  west.box(0, 5.13, -0.04, west.length, 5.5, 3.79, dark)
  west.box(0, 5.34, 3.76, west.length, 5.52, 3.84, metal)
}

export function draw(batch, { ring }) {
  base(batch, ring)
  const west = rowFrame(batch, ring[0], ring[1], grade)
  const south = rowFrame(batch, ring[1], ring[2], grade)
  cladding(west, west.length, -1, 25.25, true)
  cladding(south, 0, 1, 10.3, false)
  canopy(west, south)
  // Repeated high returns in the first eleven metres of the low roof,
  // well clear of the two tower footprints. Their function is unknown.
  south.box(10.3, roof - 0.03, -11.15, 59.2, 18.97, -0.22, 0x696b66)
  for (const [a, b] of [[13.8, 19.6], [21.1, 25.45], [27.3, 31.7], [37.45, 42.1], [43.9, 48.1], [49.9, 55.2]])
    south.box(a, 18.95, -10.96, b, 20.81, -0.5, 0x8f9089)
}
