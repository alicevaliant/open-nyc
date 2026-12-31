import { rowFrame } from '../../row-frame.js'
import { twoCenteredLancet } from '../../kit/two-centered-lancet.js'
import { turned } from '../../kit/profiles.js'
import { panel } from '../../kit/panel.js'
import { rakeBands } from '../../kit/rake.js'
import { roundel } from '../../kit/roundels.js'
import { trimBands } from '../../kit/trim.js'

const field = 0x958c80, cut = 0xc4ad91, sand = 0xd6c5a7, dark = 0x5e544c
const lead = 0x343437, slate = 0x576573, light = 0x849497

// Coordinates here are Clinton frontage, depth toward the apse, height.
// Roll the measured long ridges down independently onto the aisle roofs.
function mass({ face }, p) {
  function surface(points, color) {
    face(points.map(([x, d, y]) => [x, y, -d]), color, color === field ? 0.25 : 0)
  }
  function wall(a, b, color = field) {
    surface([[a[0], a[1], -1], [b[0], b[1], -1], b, a], color)
  }
  function shed(top, color) {
    top.forEach((a, i) => wall(a, top[(i + 1) % top.length]))
    surface(top, color)
  }
  function gable(a, b, ridge, end, c, d) {
    wall(a, b)
    wall(b, c)
    wall(c, d)
    wall(d, a)
    surface([a, b, ridge], field)
    surface([c, d, end], field)
    surface([a, ridge, end, d], slate)
    surface([ridge, b, c, end], light)
  }
  const dot = (i, y) => [...p[i], y]
  const south = (d, y) => [p[3][0] + (p[4][0] - p[3][0]) * (d - p[3][1]) / (p[4][1] - p[3][1]), d, y]
  const ridge = [11.45, 36.2, 20.18]
  const near = [5.95, 36.2, 13.77], far = [16.95, 36.2, 13.77]
  gable([5.95, 0, 13.77], [16.95, 0, 13.77], [11.45, 0, 20.18], ridge, far, near)
  gable(south(21.35, 13.84), south(32.05, 13.84), south(26.7, 20.15),
    [0, 26.7, 20.15], [0, 32.05, 13.84], [0, 21.35, 13.84])
  const apse = [far, ...[7, 8, 9, 10, 11, 12].map(i => dot(i, 13.77)), near]
  for (let i = 1; i < apse.length; i++) {
    wall(apse[i - 1], apse[i])
    surface([apse[i - 1], apse[i], ridge], i % 2 ? light : slate)
  }
  // Lower polygonal bay on Carroll and the three lean-to roofs.
  const bay = [south(32.05, 8.22), dot(4, 8.22), dot(5, 8.22), dot(6, 8.22), dot(7, 8.22), [16.12, 32.05, 8.22]]
  bay.forEach((a, i) => {
    const b = bay[(i + 1) % bay.length]
    wall(a, b)
    surface([a, b, [18.98, 35.04, 11.13]], slate)
  })
  shed([dot(3, 8.53), south(21.35, 8.53), [16.91, 21.35, 11.02], [16.91, 7.155, 11.02]], light)
  shed([dot(0, 8.13), [6, 0, 11.03], [6, 21.35, 10.95], [-0.08, 21.35, 8.05]], slate)
  shed([[16.91, 0, 11.03], dot(1, 11.03), dot(2, 11.03), [16.91, 7.155, 11.03]], dark)
  // North annex, including the low link and its pitched connecting bay.
  shed([dot(16, 4.99), dot(17, 5.41), [0, 39.2, 5.41], [-6.86, 39.2, 4.99]], dark)
  gable([0, 32.05, 5.46], [6.16, 32.05, 6.5], [3.62, 32.05, 10.58],
    [3.62, 39.2, 10.58], dot(12, 6.5), [0, 39.2, 5.46])
  gable([-6.86, 39.2, 6.87], dot(13, 6.65), [-1.08, 39.2, 12.67],
    [-1.08, 54.66, 12.67], dot(14, 6.65), dot(15, 6.87))
}

// A two-centred pointed head. The face of the reveal is ahead of the lights,
// with a dark intrados below the alternating stones.
function lancet(f, x, w, sill, tip, z, width, color, glass = true) {
  const { face, box } = f
  const r = w / 2, spring = tip - 1.43 * r
  panel(f, x - r, sill, x + r, spring, z, color, glass ? 9.375 : 0)
  for (const sign of [-1, 1]) {
    const p = (i, extra, t) => {
      const a = i * Math.PI / 18
      return [x + sign * (r + extra) * (2 * Math.cos(a) - 1), spring + 1.65 * (r + extra) * Math.sin(a), t]
    }
    const left = sign < 0 ? x - r - width : x + r
    box(left, sill, z - 0.041, left + width, spring, z + 0.14, cut)
    for (let i = 0; i < 6; i++) {
      face([[x, spring, z], p(i, 0, z), p(i + 1, 0, z)], color, glass ? 9.375 : 0)
      face([p(i, 0, z), p(i + 1, 0, z), p(i + 1, 0, z + 0.14), p(i, 0, z + 0.14)], dark)
      face([p(i, 0, z + 0.14), p(i + 1, 0, z + 0.14), p(i + 1, width, z + 0.14),
        p(i, width, z + 0.14)], i % 2 ? sand : cut)
    }
  }
  if (glass) f.box(x - r - width, sill - 0.12, z - 0.037, x + r + width, sill, z + 0.2, dark)
}

function pair(f, x, w, sill, tip, aisle = false) {
  const r = w / 2
  lancet(f, x, w, sill, tip, 0.079, 0.2, lead, false)
  for (const sign of [-1, 1]) {
    const mid = x + sign * r / 2
    lancet(f, mid, r * 0.84, sill, tip - r * 0.9, 0.131, r * 0.073, 0x596d73)
    panel(f, mid - r * 0.41, (sill + tip) / 2 - 0.74, mid + r * 0.41, (sill + tip) / 2 - 0.67, 0.179, lead)
  }
  if (aisle) {
    // The spring-line string climbs over each light. A small round light
    // fills the space above the two pointed heads inside that dark hood.
    const spring = tip - 1.43 * r
    const { points } = twoCenteredLancet({ halfSpan: r + 0.02, rise: tip - spring + 0.03, segments: 6 })
    for (const sign of [-1, 1]) {
      const p = ([dx, dy], k, z) => [x + sign * dx * k, spring + dy * k, z]
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1], b = points[i]
        f.face([p(a, 1, 0.22), p(b, 1, 0.22), p(b, 1, 0.35), p(a, 1, 0.35)], lead)
        f.face([p(a, 1, 0.35), p(b, 1, 0.35), p(b, 1.08, 0.35), p(a, 1.08, 0.35)], dark)
      }
    }
    roundel(f, { x, y: tip - 0.678, segments: 12 }, ({ disc, band }) => {
      disc(0.26, 0.153, 0x73878c, 9.375)
      band(0.26, 0.153, 0.26, 0.238, dark)
      band(0.26, 0.238, 0.35, 0.238, cut)
    })
    return
  }
  const a = tip - 0.66 * r
  f.face([[x, a + r * 0.32, 0.14], [x + r * 0.23, a, 0.14],
    [x, a - r * 0.32, 0.14], [x - r * 0.23, a, 0.14]], 0x79919b, 9.375)
}

function rose(f, x, y) {
  const p = (i, r, z) => [x + r * Math.cos(i * Math.PI / 20), y + r * Math.sin(i * Math.PI / 20), z]
  roundel(f, { x, y, segments: 40 }, ({ disc, band }, i) => {
    disc(1.54, 0.07, lead)
    band(1.48, 0.234, 1.69, 0.234, cut)
    band(1.69, 0.257, 1.8, 0.257, dark)
    band(0.21, 0.14, 0.31, 0.14, field)
    band(1.48, 0.07, 1.48, 0.234, dark)
    if (i % 4) return
    for (const sign of [-1, 1]) {
      f.face([p(i, 0.28, 0.11), p(i + sign * 1.64, 0.92, 0.11), p(i + sign * 1.35, 1.21, 0.11),
        p(i, 1.43, 0.11)], i % 8 ? 0x6c89a3 : 0x7999af, 9.375)
    }
  })
}

function gable(f, x, radius, y, peak) {
  for (const a of [x - radius, x + radius]) {
    rakeBands(f, [a, y], [x, peak], [[0, 0.26, 0.132, cut]], { plumbFirst: true })
    f.box(a - 0.21, y - 0.43, -0.35, a + 0.21, y + 0.6, 0.32, cut)
    f.box(a - 0.29, y + 0.51, -0.41, a + 0.29, y + 0.71, 0.39, dark)
  }
  f.box(x - 0.096, peak, -0.16, x + 0.096, peak + 1.06, 0.14, dark)
  f.box(x - 0.32, peak + 0.65, -0.16, x + 0.32, peak + 0.82, 0.14, dark)
}

function entry(f, x, w, tip, z) {
  lancet(f, x, w, 0.39, tip, z, 0.35, 0x302b28, false)
  const spring = tip - w * 0.715
  for (const sign of [-1, 1]) {
    const a = x + sign * (w / 2 + 0.18)
    f.box(a - 0.16, 0.36, z + 0.06, a + 0.16, spring, z + 0.37, dark)
    for (const y of [0.39, spring - 0.22]) f.box(a - 0.235, y, z, a + 0.235, y + 0.21, z + 0.44, cut)
    const m = x + sign * w * 0.23
    panel(f, m - w * 0.21, 0.41, m + w * 0.21, spring, z + 0.021, 0x5d392d)
    for (const y of [0.73, spring - 0.38]) panel(f, m - w * 0.2, y, m + w * 0.2, y + 0.055, z + 0.047, lead)
  }
}

function porch(f) {
  const { face, box } = f
  for (let i = 0; i < 3; i++) box(6.81, -0.31, 0, 16.25, 0.39 - i * 0.13, 2.86 + 0.29 * i, dark)
  box(6.91, 0.39, -0.06, 16.05, 5.08, 2.18, sand)
  face([[6.81, 5.08, 2.34], [16.15, 5.08, 2.34], [16.15, 6.69, 0], [6.81, 6.69, 0]], slate)
  for (const x of [6.81, 16.15]) {
    face([[x, 5.08, 0], [x, 5.08, 2.34], [x, 6.69, 0]], dark)
    box(x - 0.37, -0.33, -0.02, x + 0.37, 7.46, 2.39, field)
    box(x - 0.49, 7.37, -0.06, x + 0.49, 7.64, 2.48, cut)
  }
  face([[9.19, 5.06, 2.27], [13.83, 5.06, 2.27], [11.51, 7.72, 2.27]], sand)
  for (const x of [9.19, 13.83]) {
    face([[x, 5.06, 2.27], [11.51, 7.72, 2.27], [11.51, 7.72, 0], [x, 5.06, 0]], slate)
    rakeBands(f, [x, 5.06], [11.51, 7.72], [[0, 0.27, 2.34, cut]], { plumbFirst: true })
  }
  entry(f, 8.55, 1.77, 4.53, 2.24)
  entry(f, 11.52, 2.55, 6.13, 2.3)
  entry(f, 14.58, 1.77, 4.53, 2.24)
}

// The Carroll portal has two pointed orders over a lower, cusped opening.
// Keep the returns continuous through the cusps rather than overlaying a door.
function carrollPortal(f) {
  const x = 3.61, spring = 3.36
  const cusp = [[1.04, 0], [1.01, 0.24], [0.94, 0.46], [0.79, 0.66], [0.56, 0.79],
    [0.51, 1.06], [0.4, 1.31], [0.24, 1.51], [0, 1.68]]
  const arc = (halfSpan, rise) => twoCenteredLancet({ halfSpan, rise, segments: 8 }).points
  const inner = arc(1.13, 1.79), joint = arc(1.43, 2.08), outer = arc(1.79, 2.45)
  panel(f, x - 1.04, 0.39, x + 1.04, spring, 0.071, lead)
  for (const sign of [-1, 1]) {
    const p = ([r, y], z) => [x + sign * r, spring + y, z]
    for (let i = 0; i < cusp.length - 1; i++) {
      const band = (a, z, b, d, color) => f.face([p(a[i], z), p(a[i + 1], z), p(b[i + 1], d), p(b[i], d)], color)
      f.face([[x, spring, 0.071], p(cusp[i], 0.071), p(cusp[i + 1], 0.071)], 0x312c29)
      band(cusp, 0.071, cusp, 0.32, dark)
      band(cusp, 0.32, inner, 0.32, sand)
      band(inner, 0.32, inner, 0.407, dark)
      band(inner, 0.407, joint, 0.407, cut)
      band(joint, 0.407, joint, 0.52, dark)
      band(joint, 0.52, outer, 0.52, i % 2 ? cut : 0xb49b81)
      band(outer, 0.52, outer, 0, dark)
    }
    const leaf = x + sign * 0.51, jamb = x + sign * 1.41
    panel(f, leaf - 0.48, 0.4, leaf + 0.48, spring - 0.1, 0.102, 0x54362c)
    f.box(jamb - 0.37, 0.39, 0, jamb + 0.37, spring, 0.32, dark)
    turned(f, jamb, 0.4, { segments: 8, color: field,
      profile: [[0.64, 0.2], [0.76, 0.155], [2.91, 0.155], [3.08, 0.24]] })
    trimBands(f, jamb, jamb, [
      [0.39, 0.64, 0.37, 0.31, 0.65, field], [3.08, 3.28, 0.4, 0.27, 0.69, cut],
      [3.28, spring, 0.44, 0.16, 0.73, dark],
    ])
  }
  for (let i = 0; i < 3; i++) f.box(x - 1.84, -0.24, -0.1, x + 1.84, 0.39 - i * 0.13, 0.8 + i * 0.29, dark)
}

function tower(f, side) {
  for (const [wall, l, r, slits] of [[f, 16.95, f.length, [18.87, 21.32]], [side, 0, side.length, [2.29, 5.08]]]) {
    trimBands(wall, l, r, [
      [6.56, 6.71, 0.17, -0.11, 0.28, dark], [6.71, 6.89, 0.17, -0.11, 0.35, cut],
      [6.89, 7.13, 0.17, -0.11, 0.21, dark], [10.96, 11.14, 0.17, -0.11, 0.19, slate],
    ])
    for (const x of slits) lancet(wall, x, 0.24, 8.8, 10.52, 0.06, 0.12, lead)
    for (let x = l; x < r; x += 0.24) panel(wall, x, 6.57, x + 0.118, 6.72, 0.29, sand)
  }
  for (const x of [3.56, 6.18]) side.box(x - 0.23, 7.02, -0.02, x + 0.23, 11.07, 0.26, field)
  lancet(f, 19.77, 0.97, 3.03, 5.03, 0.09, 0.28, slate)
  carrollPortal(side)
}

// Sparse independent patches pick out the mixed masonry visible between openings.
function courses(f, a, b, bottom, top) {
  const colors = [0x877d73, 0xa49a8c, 0x908578, 0xaea18c]
  for (let i = 0, y = bottom; y < top - 0.32; i++, y += 0.345) {
    for (let j = 0, x = a + (i % 3) * 0.31; x < b - 0.72; x += 1.31, j++) {
      const k = (i * 31 + j * 17 + i * j * 7) % 13
      if (k < 3) continue
      panel(f, x, y, x + 0.47 + 0.021 * k, y + 0.319, 0.026, colors[k % 4])
    }
  }
}

export function draw(batch, spec) {
  const ring = spec.ring
  const edge = (i) => rowFrame(batch, ring[i], ring[i + 1], -0.68)
  const west = edge(0), block = edge(1), south = edge(3)
  const [a, b] = ring, u = b[0] - a[0], v = b[1] - a[1]
  const k = west.length / (u * u + v * v)
  mass(west, ring.map(([x, z]) => [((x - a[0]) * u + (z - a[1]) * v) * k,
    ((x - a[0]) * v - (z - a[1]) * u) * k]))

  courses(west, 0, west.length, 0.09, 8.11)
  courses(west, 5.95, west.length, 8.11, 10.96)
  courses(west, 5.95, 16.92, 10.96, 13.76)
  courses(block, 0, block.length, 0.09, 10.96)
  courses(south, 0, south.length, 0.09, 8.2)
  courses(south, 14.1, 24.73, 8.2, 13.77)
  tower(west, block)
  porch(west)
  gable(west, 11.45, 5.5, 13.77, 20.18)
  rose(west, 11.45, 15.24)
  for (const x of [9.34, 13.56]) pair(west, x, 2.58, 7.52, 13.04)

  // The Carroll transept has longer lights and the same rose motif.
  gable(south, 19.42, 5.35, 13.84, 20.15)
  rose(south, 18.91, 15.43)
  for (const x of [15.98, 20.86]) pair(south, x, 2.65, 6.03, 13.37)
  for (const x of [1.46, 6.18, 11.07]) pair(south, x, 2.34, 3.13, 7.53, true)
  south.box(0, 8.39, -0.03, 14.07, 8.55, 0.26, dark)
  for (const [l, r] of [[2.74, 4.9], [7.46, 9.79], [12.35, 14.23], [17.51, 19.33], [22.39, 29.3]]) {
    south.box(l, 5.81, -0.02, r, 5.97, r < 15 ? 0.35 : 0.149, dark)
  }
  for (const x of [14.13, 24.74]) {
    south.box(x - 0.22, 0, -0.17, x + 0.22, 13.85, 0.27, cut)
    for (const y of [5.73, 11.97, 13.66]) south.box(x - 0.29, y, -0.21, x + 0.29, y + 0.22, 0.36, dark)
  }
  // Clerestory faces the aisle; the three high recesses face back toward Clinton.
  const offset = (x, d) => [a[0] + (u * x + v * d) / west.length, a[1] + (v * x - u * d) / west.length]
  const high = rowFrame(batch, offset(16.95, 0), offset(16.95, 21.35), -0.68)
  const cross = rowFrame(batch, offset(16.95, 21.35), offset(21.77, 21.35), -0.68)
  for (const x of [3.01, 18.22]) lancet(high, x, 1.16, 11.17, 13.16, 0.069, 0.16, slate)
  for (const x of [0.74, 2.31, 3.88]) lancet(cross, x, 1.08, 11.01, 12.98, 0.079, 0.15, dark)
}
