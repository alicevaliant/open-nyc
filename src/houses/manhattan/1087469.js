import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'
import { panel } from '../../kit/panel.js'
import { roofCap } from '../../kit/roofs.js'
import { archHead } from '../../kit/arches.js'

const cream = 0xe0d1be, ivory = 0xffebcc, shadow = 0x63554e, bronze = 0x354944
const teal = 0x397887, copper = 0x679794, glass = 0x355666, gold = 0xc18f54

function arcade(f, left, right, portal = false) {
  const x = (left + right) / 2, radius = x - left - 0.48
  const l = x - radius, r = x + radius
  const spring = portal ? 10.12 : 9.23, rise = portal ? 4.6 : 0.69
  panel(f, l, 0.08, r, spring, 0.032, glass, 9.375)
  archHead(f, { x, radius, spring, rise, segments: 20 }, ({ fan, band }) => {
    fan(0.032, portal ? shadow : glass, 9.375)
    band(0, 0.04, 0.13, 0.16, bronze)
    band(0.13, 0.16, 0.39, 0.21, ivory)
    band(0.39, 0.21, 0.52, 0.24, shadow)
    band(0.52, 0.24, 0.67, 0.28, cream)
    if (portal) {
      band(0.67, 0.28, 1.05, 0.47, copper)
      band(1.05, 0.47, 1.23, 0.61, bronze)
      band(1.23, 0.61, 1.23, -0.48, copper)
    }
  })
  for (const a of [l, r]) {
    f.box(a - 0.1, 0, 0, a + 0.1, spring, 0.15, bronze)
    const b = a + Math.sign(a - x) * 0.27
    f.box(b - 0.15, 0, 0, b + 0.15, 11.5, portal ? 0.46 : 0.18, cream)
    f.box(b - 0.17, 0, 0, b + 0.17, 0.55, 0.5, shadow)
    f.box(b - 0.19, 9.4, 0, b + 0.19, 9.77, 0.54, gold)
  }
  for (const a of [x - radius / 3, x + radius / 3]) {
    f.box(a - 0.093, 0, 0, a + 0.093, 5.42, 0.19, bronze)
    f.box(a - 0.087, 5.42, 0, a + 0.087, spring + (portal ? 0 : 0.65), 0.16, teal)
  }
  f.box(l, 8.12, 0, r, 8.31, 0.16, teal)
  f.box(l, 2.39, 0, r, 2.52, 0.13, bronze)
  if (portal) {
    f.box(l, 3.89, 0, r, 5.26, 0.23, bronze)
    f.box(l - 0.13, 9.64, 0, r + 0.13, 9.89, 0.58, ivory)
    for (const side of [-1, 1]) {
      const a = x + side * (radius + 0.32)
      for (const t of [-0.2, 0, 0.2]) f.box(a + t - 0.066, 0.69, 0.44, a + t + 0.066, 8.97, 0.56, ivory)
      for (const y of [0.66, 1.67, 3.94, 7.98, 9.69, 10.06]) {
        f.box(a - 0.38, y, 0.33, a + 0.38, y + 0.2, 0.66, cream)
      }
    }
    // Read the gilt relief as nested silhouettes, not a figurative reconstruction.
    for (let i = 0; i < 16; i++) {
      const point = (j, s, d) => [x + Math.sin(j * Math.PI / 8) * s,
        12.31 + Math.cos(j * Math.PI / 8) * s * 1.24, d]
      f.face([point(i, 1.28, 0.15), point(i + 1, 1.28, 0.15), point(i + 1, 0.96, 0.31), point(i, 0.96, 0.31)], i % 2 ? ivory : cream)
      f.face([point(i, 0.96, 0.31), point(i + 1, 0.96, 0.31), [x, 12.31, 0.85]], i % 2 ? gold : 0x98663b)
    }
    return
  }
  f.box(l, 4, 0, r, 5.21, 0.22, bronze)
  f.box(l, 5.21, 0, r, 6.08, 0.21, teal)
  for (const y of [5.22, 5.96]) f.box(l, y, 0, r, y + 0.09, 0.27, copper)
  f.box(l, 0, 0, r, 0.53, 0.19, bronze)
  for (let i = -1; i <= 1; i++) {
    const a = x + i * radius * 0.66
    f.face([[a - 0.29, 5.64, 0.24], [a, 5.45, 0.24], [a + 0.29, 5.64, 0.24], [a, 5.83, 0.24]], copper)
  }
  f.box(x - 0.17, 10.02, 0, x + 0.17, 11.18, 0.36, ivory)
  f.box(left, 11.51, -0.31, right, 12.17, 0.61, bronze)
  f.box(left, 12.17, -0.31, right, 12.91, 0.68, copper)
  f.box(left, 12.82, -0.31, right, 13.05, 0.77, teal)
  f.box(left, 11.8, 0, left + 0.37, 13.21, 0.86, bronze)
}

export function draw(batch, { ring }) {
  const frame = (i, j = (i + 1) % ring.length) => rowFrame(batch, ring[i], ring[j], -0.68)
  const plan = rowFrame(batch, ring[0], [ring[0][0] + 1, ring[0][1]], -0.68)
  const outline = ring.map(([x, z]) => [(x - ring[0][0]) * TILE / 4096, (z - ring[0][1]) * TILE / 4096])
  roofCap(plan, outline, 12.1, 0x89837b)
  for (let i = 0; i < ring.length; i++) {
    const f = frame(i)
    panel(f, 0, -0.55, f.length, 12.1, 0, cream)
    if (i === 0 || i === 5) {
      const count = i === 0 ? 3 : 2
      for (let j = 0; j < count; j++) arcade(f, j * f.length / count, (j + 1) * f.length / count)
    }
  }
  const front = frame(2)
  arcade(front, 0, 2.9)
  arcade(front, 2.9, 7.5, true)
  arcade(front, 7.5, 12.9)
  arcade(front, 12.9, front.length)
  // Carry one bay across both short chamfer facets; offset the chord to their common vertex.
  const chord = frame(3, 5)
  const [a, b] = [ring[3], ring[5]]
  const dx = (b[0] - a[0]), dz = (b[1] - a[1])
  const scale = 0.54 / chord.length
  const shifted = [a, b].map(([x, z]) => [x - dz * scale, z + dx * scale])
  const bay = rowFrame(batch, ...shifted, -0.68)
  bay.box(0, -0.1, -0.62, chord.length, 12.1, 0, cream)
  arcade(bay, 0, chord.length)
}
