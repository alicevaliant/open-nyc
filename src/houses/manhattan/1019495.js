import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

// 104 East Fortieth, elevation from the 1910 Apartment House Album.
const brick = 0xaa785d, side = 0xa07a65, sand = 0xc5aa87, stone = 0xdbc7a7
const light = 0xf1dfbb, shade = 0x806751, iron = 0x3c3b40, oak = 0x5b3926
const panes = [0x485c6f, 0x3e5364, 0x4b586b, 0x505d6c]

function shell(f, ring, { deck, tank }) {
  const { face, box, length: w } = f
  const unit = TILE / 4096, [a, b] = ring
  const u = (b[0] - a[0]) * unit / w, v = (b[1] - a[1]) * unit / w
  const roof = ring.map(([x, z]) => {
    const dx = (x - a[0]) * unit, dz = (z - a[1]) * unit
    return [dx * u + dz * v, deck, dz * u - dx * v]
  })
  const triangles = earcut(roof.flatMap(([x, , z]) => [x, z]))
  for (let i = 0; i < triangles.length; i += 3) face(triangles.slice(i, i + 3).map(j => roof[j]), 0x87837c, 5)
  for (let i = 1; i < roof.length; i++) {
    const p = roof[i], q = roof[(i + 1) % roof.length]
    const edge = h => [[p[0], h, p[2]], [q[0], h, q[2]]]
    face([...edge(-0.54), ...edge(deck + 0.53).reverse()], side)
    face([...edge(deck + 0.53), ...edge(deck + 0.65).reverse()], sand)
  }
  // Each light court reaches down to grade, including the left stair notch.
  box(6.18, deck - 0.1, -14.99, 8.96, 30.74, -11.88, side)
  box(8.96, deck - 0.08, -16.07, 13.82, 30.77, -14.21, side)
  box(15.34, deck - 0.07, -16.2, 20.53, 32.59, -11.95, side)
  const [cx, d, apex, slope] = tank, radius = 1.82, eave = apex - slope * radius
  const at = (i, h, r = radius) => [cx + r * Math.cos(i * Math.PI / 12), h, -d + r * Math.sin(i * Math.PI / 12)]
  for (let i = 0; i < 24; i++) {
    face([at(i, eave), at(i + 1, eave), [cx, apex, -d]], 0x75665a, 5)
    face([at(i, 32.34), at(i + 1, 32.34), at(i + 1, eave), at(i, eave)], i % 2 ? 0x966a4d : 0x8e6249)
    face([at(i, 32.34), at(i + 1, 32.34), [cx, 32.34, -d]], shade)
    for (const y of [32.43, 33.7, 35.4, 36.71])
      face([at(i, y, 1.84), at(i + 1, y, 1.84), at(i + 1, y + 0.065, 1.84), at(i, y + 0.065, 1.84)], iron)
    if (i % 6 === 0) {
      const [x, , z] = at(i, 0, 1.23)
      box(x - 0.12, deck, z - 0.12, x + 0.12, 32.34, z + 0.12, iron)
    }
  }
}

function panel({ face }, l, r, y, t, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, t, z], [l, t, z]], color, kind)
}

// Fill the full width of each course up to the left and right jambs;
// the glass stays behind the facade, not pasted onto the brick.
function course(f, y, t, openings, material, seed) {
  const { face, box } = f
  let last = 0
  for (const [x, width, triple] of openings) {
    const l = x - width / 2, r = x + width / 2
    panel(f, last, l, y, t, 0, material)
    last = r
    if (triple === null) continue // The full-height entrance joins two courses.
    panel(f, l, r, y, t, -0.235, panes[seed++ % 4], 9.375)
    for (const a of [l, r]) {
      face([[a, y, 0], [a, t, 0], [a, t, -0.25], [a, y, -0.25]], sand)
      const b = a === l ? a + 0.045 : a - 0.045
      panel(f, b - 0.041, b + 0.041, y, t, -0.165, iron)
    }
    face([[l, t, 0], [r, t, 0], [r, t, -0.25], [l, t, -0.25]], shade)
    box(l - 0.082, y - 0.086, -0.25, r + 0.082, y + 0.022, 0.136, stone)
    const split = y + (t - y) * 0.52
    panel(f, l, r, split - 0.05, split + 0.04, -0.154, iron)
    panel(f, l, r, t - 0.076, t, -0.16, iron)
    if (triple) for (const s of [-1, 1]) {
      const p = x + s * width * 0.227
      panel(f, p - 0.059, p + 0.059, y, t, -0.122, stone)
      panel(f, p - 0.034, p + 0.034, y, t, -0.116, shade)
    }
    const m = triple ? width * 0.2 : width * 0.47
    for (const s of [-1, 1]) panel(f, x + s * m / 3 - 0.016, x + s * m / 3 + 0.016, split, t, -0.18, buffSash)
    panel(f, x - m, x + m, (split + t) / 2, (split + t) / 2 + 0.036, -0.19, buffSash)
  }
  panel(f, last, f.length, y, t, 0, material)
}
const buffSash = 0xac957a

function elevation(f, { bays, sills }) {
  const { length: w, box } = f
  const middle = bays.map((x, i) => i < 2 || i > 5 ? [x, 2.29, true] : [x, 1.31])
  const top = middle.map(([x, width]) => width < 2 ? [x, 1.76] : [x, 1.99, true])
  panel(f, 0, w, -0.52, 28.35, -0.67, shade)
  const base = middle.filter((_, i) => i !== 3 && i !== 4)
  const low = base.flatMap(([x, width]) => width < 2 ? [[x, 1.37]] : [[x - 0.68, 0.71], [x + 0.68, 0.71]])
  panel(f, 0, w, -0.5, 0.27, 0, sand)
  const door = [14.46, 2.5, null]
  low.splice(5, 0, door)
  base.splice(3, 0, door)
  course(f, 0.27, 2.02, low, sand, 0)
  course(f, 3.03, 5.03, base, stone, 1)
  for (const [l, r] of [[0, 13.21], [15.71, w]]) {
    panel(f, l, r, 2.02, 3.03, 0, stone)
    box(l, 2.19, -0.09, r, 2.33, 0.15, light)
    for (const h of [0.29, 1.12, 1.98]) {
      let last = l
      for (const [x, width] of low) if (x > l && x < r) {
        box(last, h, -0.1, x - width / 2, h + 0.052, 0.059, shade)
        last = x + width / 2
      }
      box(last, h, -0.1, r, h + 0.052, 0.059, shade)
    }
  }
  panel(f, 0, w, 5.03, 6.25, 0, stone)
  for (const h of [5.62, 5.8]) box(0, h, -0.09, w, h + 0.14, 0.32, h === 5.62 ? sand : light)
  for (let i = 0; i < sills.length; i++) {
    const y = sills[i], t = y + (i === 5 ? 1.77 : 2.01)
    course(f, y, t, middle, i === 5 ? sand : brick, i)
    panel(f, 0, w, t, sills[i + 1] ?? 25.08, 0, i >= 4 ? sand : brick)
  }
  for (let i = 0; i < 29; i++) {
    const h = 5.95 + i * 0.514
    for (const a of [0, w - (i % 2 ? 0.61 : 0.88)]) box(a, h, -0.082, a + (i % 2 ? 0.61 : 0.88), h + 0.488, 0.058, i % 2 ? sand : stone)
  }
  for (const x of [10.06, 12.27, 14.46, 16.6, 18.75]) {
    box(x - 0.096, 5.96, -0.1, x + 0.096, 21, 0.071, 0xc49373)
    box(x - 0.16, 21.33, -0.11, x + 0.16, 23.74, 0.13, stone)
    box(x - 0.23, 23.42, 0.05, x + 0.23, 23.6, 0.202, light)
  }
  box(0, 20.97, -0.12, w, 21.26, 0.22, stone)
  course(f, 25.08, 26.62, top, stone, 2)
  panel(f, 0, w, 26.62, 28.17, 0, stone)
  for (const [x, width] of top) if (width < 1.8) {
    panel(f, x - 0.88, x + 0.88, 26.62, 28.09, 0.012, panes[1], 9.375)
    panel(f, x - 0.88, x + 0.88, 27.04, 27.105, 0.023, iron)
  }
}

function portal(f, x) {
  const { box, face } = f
  const spring = 3.2
  for (let j = 0; j < 3; j++) box(x - 1.28, -0.46, -0.6, x + 1.28, 0.45 - j * 0.15, 0.25 + j * 0.28, sand)
  box(x - 1.25, 0.45, -0.6, x + 1.25, spring, -0.51, oak)
  for (const s of [-1, 1]) {
    const a = x + s * 1.34, b = x + s * 0.61
    box(a - 0.128, -0.38, -0.59, a + 0.128, spring, 0.22, light)
    box(a - 0.17, 0.04, -0.5, a + 0.17, 0.56, 0.29, sand)
    box(a - 0.164, 3.14, -0.5, a + 0.164, 3.24, 0.29, stone)
    box(b - 0.49, 0.65, -0.53, b + 0.49, 2.62, -0.452, iron)
    panel(f, b - 0.394, b + 0.394, 0.76, 2.56, -0.44, panes[1], 9.375)
    box(b - 0.516 * s - 0.03, 1.3, -0.48, b - 0.516 * s + 0.03, 1.71, -0.342, sand)
  }
  box(x - 1.23, 2.69, -0.53, x + 1.23, 2.79, -0.32, sand)
  box(x - 1.23, 3.09, -0.53, x + 1.23, 3.2, -0.33, sand)
  const arc = (i, r, z) => [x + r * Math.cos(i * Math.PI / 24), spring + 1.104 * r * Math.sin(i * Math.PI / 24), z]
  for (let j = 0; j < 24; j++) {
    const band = (a, b, z, t, color) => face([arc(j, a, z), arc(j + 1, a, z), arc(j + 1, b, t), arc(j, b, t)], color)
    face([arc(j, 1.25, -0.51), arc(j + 1, 1.25, -0.51), [x, spring, -0.51]], panes[0], 9.375)
    band(1.25, 1.25, -0.51, 0.207, sand)
    band(1.25, 1.48, 0.211, 0.211, j % 4 ? light : stone)
    band(0.49, 0.545, -0.414, -0.414, sand)
    if (j % 3 === 0 && j) face([arc(j - 0.22, 0.54, -0.42), arc(j + 0.22, 0.54, -0.42), arc(j + 0.1, 1.25, -0.42), arc(j - 0.1, 1.25, -0.42)], sand)
    const p = arc(j, 1.25, 0), q = arc(j + 1, 1.25, 0)
    face([p, q, [q[0], 5.03, 0], [p[0], 5.03, 0]], stone)
  }
  box(x - 0.17, 4.49, -0.06, x + 0.17, 5.33, 0.285, sand)
  box(x - 0.29, 5.19, -0.07, x + 0.29, 5.47, 0.37, light)
  roundel(f, x, 4.99, 0.255, 0.32)
}

function roundel({ face }, x, y, r, z) {
  const point = (j, k) => [x + k * r * Math.cos(j * Math.PI / 8), y + k * r * Math.sin(j * Math.PI / 8), z - k * 0.048]
  for (let i = 0; i < 16; i++) {
    face([[x, y, z], point(i, 0.75), point(i + 1, 0.75)], i % 2 ? sand : shade)
    face([point(i, 0.75), point(i, 1), point(i + 1, 1), point(i + 1, 0.75)], light)
  }
}

function balconies(f) {
  const { box } = f
  for (const y of [11.64, 17.81]) {
    box(9.77, y - 0.15, -0.03, 18.73, y, 0.53, sand)
    box(9.72, y, -0.04, 18.78, y + 0.094, 0.61, light)
    box(9.8, y + 0.54, 0.399, 18.7, y + 0.63, 0.54, stone)
    for (const a of [9.97, 12.13, 16.45, 18.53]) {
      box(a - 0.142, y - 0.55, -0.04, a + 0.142, y - 0.21, 0.25, sand)
      box(a - 0.18, y - 0.34, -0.03, a + 0.18, y - 0.15, 0.46, light)
      box(a - 0.123, y, 0.24, a + 0.123, y + 0.72, 0.593, stone)
    }
    for (let j = 0; j < 42; j++) {
      const x = 9.98 + 0.207 * j
      panel(f, x - 0.042, x + 0.042, y + 0.07, y + 0.55, 0.456, stone)
      panel(f, x - 0.067, x + 0.067, y + 0.27, y + 0.4, 0.46, light)
    }
  }
}

function parapet(f, { axis, bays }) {
  const { box, face, length: w } = f
  for (const [h, t, d, color] of [[23.69, 23.89, 0.18, stone], [23.89, 24.15, 0.27, shade], [24.15, 24.37, 0.32, sand], [24.37, 24.65, 0.53, stone], [24.65, 24.92, 0.63, light], [28.01, 28.33, 0.264, sand], [28.33, 28.46, 0.36, light]])
    box(-0.025, h, -0.43, w + 0.025, t, d, color)
  for (let i = 0; i < 91; i++) {
    const l = 0.073 + i * 0.317
    box(l, 23.89, 0.216, l + 0.194, 24.16, 0.428, light)
  }
  for (const x of [bays[0], bays[1], bays[6], bays[7]]) {
    const hood = (j, r) => [x + r * Math.cos(j * Math.PI / 16), 26.62 + 0.62 * r * Math.sin(j * Math.PI / 16), 0.116]
    for (let i = 0; i < 16; i++) {
      face([hood(i, 1.03), hood(i + 1, 1.03), hood(i + 1, 1.28), hood(i, 1.28)], sand)
      face([hood(i, 1.28), hood(i + 1, 1.28), hood(i + 1, 1.36), hood(i, 1.36)], light)
    }
    box(x - 0.098, 27.19, -0.1, x + 0.098, 27.65, 0.194, light)
  }
  for (const s of [-1, 1]) {
    for (const dx of [4.8, 9.08, 13.42]) roundel(f, axis + s * dx, 27.18, 0.265, 0.14)
    for (const [l, r, h] of [[0, 2.64, 30.25], [2.64, 5.74, 30.17], [5.74, 14.46, 29.68]]) {
      const a = axis + s * l, b = axis + s * r
      box(Math.min(a, b), 28.28, -0.54, Math.max(a, b), h - 0.12, 0, stone)
      box(Math.min(a, b), h - 0.12, -0.61, Math.max(a, b), h, 0.14, light)
    }
    roundel(f, axis + s * 1.05, 29.5, 0.325, 0.18)
    roundel(f, axis + s * 3.26, 29.01, 0.249, 0.18)
  }
  box(axis - 0.39, 29.08, -0.12, axis + 0.39, 30.25, 0.21, sand)
  roundel(f, axis, 29.84, 0.37, 0.34)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, ring, fit)
  elevation(f, fit)
  portal(f, fit.axis)
  balconies(f)
  parapet(f, fit)
  const sideWall = rowFrame(batch, ring[1], ring[2], -0.68)
  for (const y of [...fit.sills, 25.08]) {
    panel(sideWall, 3.65, 4.62, y, y + 1.91, 0.023, panes[2], 9.375)
    panel(sideWall, 3.65, 4.62, y + 0.95, y + 1.02, 0.041, iron)
    sideWall.box(3.57, y - 0.091, -0.05, 4.7, y + 0.016, 0.094, stone)
  }
}
