import earcut from 'earcut'
import { rowFrame } from './row-frame.js'

const grade = -0.68

function shell(f, { ring, fit }) {
  // Retain both cutouts at the back. Tie the Lafayette edge to the same sloping plane.
  const [[a, b], [c, d]] = ring
  const span2 = (c - a) ** 2 + (d - b) ** 2
  const u = (c - a) * f.length / span2, v = (d - b) * f.length / span2
  const plan = ring.map(([x, z]) => [(x - a) * u + (z - b) * v, (z - b) * u - (x - a) * v])
  const [h, dx, dd] = fit.plane
  const roof = plan.map(([x, z]) => [x, h + x * dx - z * dd, z])
  const triangles = earcut(plan.flat())
  for (let i = 0; i < triangles.length; i += 3) {
    f.face(triangles.slice(i, i + 3).map(j => roof[j]), 0x746e68, 5)
  }
  for (let i = 1; i < plan.length - 1; i++) {
    const j = i + 1
    const bottom = k => [plan[k][0], -0.48, plan[k][1]]
    f.face([bottom(i), bottom(j), roof[j], roof[i]], 0x9e7c66)
  }
}

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

const enamel = 0xe1dccd, lip = 0xf4ecdb, shadow = 0xb2a992, shade = 0x78695b
const sash = 0x482c32, oak = 0x5b352a, pane = 9.375

// Broad faces separated by narrow facets; the columns read almost round at the curb.
function shaft({ face }, x, r, y, h, z) {
  const profile = [[-1, 0], [-0.55, 0.78], [0.36, 1], [1, 0]]
  const point = (j, b) => [x + r * profile[j][0], b, z + r * profile[j][1]]
  for (let j = 0; j < 3; j++) {
    face([point(j, y), point(j + 1, y), point(j + 1, h), point(j, h)], enamel, 0, [0.82, 1.06, 0.95][j])
  }
}

function windowBay(f, x, left, right, y, top, level, i) {
  const { face } = f
  const r = 0.58, l = x - r, u = x + r, depth = -0.23
  const spring = level ? top - r : top
  const glass = [0x6d7476, 0x56616a, 0x8896a0, 0x9cabaf][level] - (i % 4) * 0x030303
  panel(f, left, y, l, top + 0.24, 0, enamel)
  panel(f, u, y, right, top + 0.24, 0, enamel)
  panel(f, l, y, u, spring, depth, glass, pane)
  for (const a of [l, u]) {
    face([[a, y, 0], [a, spring, 0], [a, spring, depth], [a, y, depth]], shade)
    panel(f, a === l ? l : u - 0.073, y, a === l ? l + 0.073 : u, spring, -0.193, sash)
  }
  const bar = (y + top) / 2
  panel(f, l, bar - 0.045, u, bar + 0.045, -0.18, sash)
  if (!level) {
    panel(f, l, top, u, top + 0.24, 0, enamel)
    face([[l, top, depth], [u, top, depth], [u, top, 0], [l, top, 0]], shadow)
    return
  }
  const arc = (j, radius, z) => {
    const a = j * Math.PI / 6
    return [x - radius * Math.cos(a), spring + radius * Math.sin(a), z]
  }
  for (let j = 0; j < 6; j++) {
    const a = arc(j, r, 0), b = arc(j + 1, r, 0)
    face([a, b, [b[0], top + 0.24, 0], [a[0], top + 0.24, 0]], enamel)
    face([a, b, arc(j + 1, r, depth), arc(j, r, depth)], shade)
    face([arc(j, r, depth), arc(j + 1, r, depth), [x, spring, depth]], glass, pane)
    face([arc(j, r, 0.085), arc(j + 1, r, 0.085), arc(j + 1, r + 0.13, 0.008), arc(j, r + 0.13, 0.008)], lip)
  }
  face([[x - 0.067, top - 0.05, 0.095], [x + 0.067, top - 0.05, 0.095],
    [x + 0.123, top + 0.17, 0.14], [x - 0.123, top + 0.17, 0.14]], shadow)
}

function ground(f, l, r, entrance) {
  panel(f, l, -0.48, r, 4.39, -0.37, oak)
  panel(f, l + 0.09, entrance ? 0.25 : 0.68, r - 0.09, 4.15, -0.34, 0x30404a, pane)
  panel(f, l, 2.75, r, 2.92, -0.29, oak)
  panel(f, l, 3.58, r, 3.71, -0.3, oak)
  f.box(l, -0.22, -0.4, r, 0.11, 0.1, shadow)
  if (entrance) {
    const x = (l + r) / 2
    f.box(x - 0.065, 0.11, -0.33, x + 0.065, 2.75, -0.21, oak)
    for (const a of [x - 0.15, x + 0.15]) f.box(a, 0.96, -0.34, a + 0.035, 1.52, -0.17, 0xc1a06e)
  }
}

function elevation(f, rows, { count, first, street }) {
  const { length, box } = f
  const pitch = (length - first * 2) / (count - 1)
  const pier = i => i === 0 ? 0.22 : i === count ? length - 0.22 : first + (i - 0.5) * pitch
  for (let i = 0; i < count; i++) {
    const x = first + i * pitch
    ground(f, i ? pier(i) : 0, i + 1 === count ? length : pier(i + 1), street === 'Canal' && !i)
    for (const [j, [y, h]] of rows.entries()) {
      windowBay(f, x, i ? pier(i) : 0, i + 1 === count ? length : pier(i + 1), y, h, j, i)
    }
    panel(f, x - 0.54, 5.46, x + 0.54, 5.83, 0.025, shade)
    for (let j = -2; j <= 2; j++) {
      const u = x + j * 0.215
      panel(f, u - 0.056, 5.45, u + 0.056, 5.84, 0.064, enamel)
    }
  }
  for (let i = 0; i <= count; i++) {
    const x = pier(i)
    box(x - 0.17, 0, -0.39, x + 0.17, 4.39, 0.025, shadow)
    shaft(f, x, 0.196, 0.12, 4.38, 0.025)
    box(x - 0.22, 0, -0.18, x + 0.22, 0.17, 0.25, enamel)
    box(x - 0.22, 4.13, -0.13, x + 0.22, 4.38, 0.22, enamel)
    for (const [j, [y, h]] of rows.entries()) {
      const cap = j ? h - 0.58 : h - 0.27
      shaft(f, x, 0.155, y, h + 0.25, 0)
      panel(f, x - 0.2, cap - 0.09, x + 0.2, cap + 0.04, 0.17, shadow)
      panel(f, x - 0.21, cap + 0.04, x + 0.21, cap + 0.14, 0.19, lip)
      panel(f, x - 0.21, y, x + 0.21, y + 0.12, 0.18, lip)
    }
  }
  for (const [j, [y, h]] of rows.entries()) {
    const low = j ? rows[j - 1][1] + 0.24 : 5.25
    box(0, low, -0.26, length, y, 0.01, enamel)
    box(0, y - 0.23, -0.27, length, y - 0.13, 0.127, shadow)
    box(0, y - 0.13, -0.28, length, y, 0.25, lip)
  }
  box(0, 4.36, -0.41, length, 5.25, 0.12, enamel)
  box(0, 5.02, -0.03, length, 5.19, 0.32, lip)
  box(0, 20.19, -0.23, length, 22.05, 0.04, enamel)
  for (const [y, h, z, color] of [[20.45, 20.57, 0.24, lip], [20.94, 21.32, 0.2, shadow],
    [21.31, 21.44, 0.43, lip], [21.46, 21.82, 0.24, shade], [21.8, 21.92, 0.52, lip], [21.92, 22.09, 0.6, enamel]]) {
    box(0, y, -0.04, length, h, z, color)
  }
  for (let j = 0; j < count * 3; j++) {
    const x = (j + 0.5) * length / (count * 3)
    box(x - 0.09, 21.49, 0.22, x + 0.09, 21.81, 0.49, enamel)
    panel(f, x - 0.055, 21.11, x + 0.055, 21.31, 0.26, lip)
  }
}

export function draw(batch, spec) {
  const { ring, fit } = spec
  const front = rowFrame(batch, ring[0], ring[1], grade)
  shell(front, spec)
  elevation(front, fit.rows, fit.walls[0])
  elevation(rowFrame(batch, ring.at(-1), ring[0], grade), fit.rows, fit.walls[1])
}
