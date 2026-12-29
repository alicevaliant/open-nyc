import earcut from 'earcut'
import { rowFrame } from './row-frame.js'

const brick = 0x92604e, shadow = 0x563b35, stone = 0xd5cebd
const cap = 0x443f41, slate = 0x424753, metal = 0x27282d, glass = 0x425566

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Thin light joints read across the brickwork on the doorway and two folds.
function courses(f, l, r, y, h, z, slope = 0) {
  for (let a = y + 0.084; a < h; a += 0.084) {
    const cut = slope * (a - y)
    panel(f, l + cut, a, r - cut, a + 0.009, z, 0x9d7160)
  }
}

function plinth(batch, ring, f) {
  const dx = ring[1][0] - ring[0][0], dz = ring[1][1] - ring[0][1]
  const scale = f.length / (dx * dx + dz * dz)
  const plan = ring.map(([x, z]) => {
    x -= ring[0][0]
    z -= ring[0][1]
    return [(dx * x + dz * z) * scale, (dx * z - dz * x) * scale]
  })
  const triangles = earcut(plan.flat())
  const point = (i) => [plan[i][0], 4.03, plan[i][1]]
  for (let i = 0; i < triangles.length; i += 3) {
    f.face(triangles.slice(i, i + 3).map(point), slate)
  }
  for (let i = 0; i < ring.length; i++) {
    const wall = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
    const { box, length: w } = wall
    if (i === 0) {
      for (const [l, r] of [[0, 9.03], [13.49, w]]) {
        panel(f, l, -0.72, r, 3.42, 0, brick)
        courses(f, l, r, 0, 3.4, 0.008)
      }
      panel(f, 0, 3.4, w, 4.04, 0, brick)
    } else {
      panel(wall, 0, -0.72, w, 4.03, 0, i === 1 ? 0x805143 : brick)
      if (i < 3) courses(wall, 0, w, 0, 3.5, 0.01)
    }
    const h = i === 0 ? 3.91 : 4.06
    box(-0.026, h - 0.46, -0.04, w + 0.026, h, 0.074, stone)
    box(-0.02, h - 0.5, -0.02, w + 0.02, h - 0.46, 0.058, shadow)
    if (i === 2) {
      box(5.15, 1.08, 0, 8.77, 3.56, 0.047, shadow)
      for (let j = 0; j < 3; j++) {
        const x = 5.23 + j * 1.16
        panel(wall, x, 1.19, x + 1.08, 3.5, 0.054, glass, 9.375)
      }
      for (const y of [1.15, 2.11, 2.78, 3.49]) box(5.16, y, 0.04, 8.75, y + 0.064, 0.098, metal)
      box(5.08, 1.01, -0.03, 8.85, 1.14, 0.15, cap)
      panel(wall, 5.25, -0.34, 8.68, 0.63, 0.045, 0x303238)
      box(5.14, 0.62, 0, 8.77, 0.72, 0.11, cap)
    }
  }
}

// Two gabled spans meet beneath the lantern. Each long plane rises
// slightly at the crossing, independent of the steeper slope across it.
function span({ face }, point, length, width, eave, peak, visible) {
  for (const end of [0, length]) {
    const p = (x, h) => point(x, h, end)
    face([p(-width, 4), p(width, 4), p(width, eave), p(-width, eave)], brick)
    face([p(-width, eave), p(width, eave), p(0, peak)], brick)
  }
  for (const sign of [-1, 1]) {
    const x = width * sign
    face([point(x, 4, 0), point(x, 4, length), point(x, eave, length), point(x, eave, 0)], 0x805547)
    const slope = (d) => [point(x, eave, d), point(0, d === length / 2 ? 10.24 : peak, d)]
    for (const [a, b] of [[0, length / 2], [length / 2, length]]) {
      const [l, r] = slope(a), [s, t] = slope(b)
      face([l, r, t], slate, 0, sign < 0 ? 0.88 : 1.15)
      face([l, t, s], slate, 0, sign < 0 ? 0.88 : 1.15)
    }
    if (visible) {
      face([point(x, eave, -0.13), point(0, peak, -0.13), point(0, peak - 0.19, -0.13),
        point(x, eave - 0.19, -0.13)], metal)
      face([point(x, eave, -0.13), point(0, peak, -0.13), point(0, peak, 0), point(x, eave, 0)], slate)
    }
  }
}

function lantern({ face }) {
  // The four roof corners point along the two ridges, not along the valleys.
  for (let i = 0; i < 4; i++) {
    const p = (t, h, r = 2.98) => {
      const a = i * Math.PI / 2, u = r * (1 - t), v = r * t
      return [10.76 + u * Math.cos(a) - v * Math.sin(a), h, -14.25 + u * Math.sin(a) + v * Math.cos(a)]
    }
    const strip = (l, r, y, h, width, color, kind = 0) =>
      face([p(l, y, width), p(r, y, width), p(r, h, width), p(l, h, width)], color, kind)
    strip(0, 1, 7.2, 10.23, 4.32, 0x544849)
    face([p(0, 10.23, 4.32), p(1, 10.23, 4.32), p(1, 10.23), p(0, 10.23)], slate)
    strip(0, 1, 10.23, 14.08, 2.98, 0x544849)
    strip(0.12, 0.88, 12.7, 14, 3.02, 0x556c85, 9.375)
    for (let j = 0; j <= 8; j++) {
      const t = 0.12 + 0.095 * j
      strip(t - 0.009, t + 0.009, 12.69, 14.04, 3.06, metal)
    }
    strip(0.1, 0.9, 13.49, 13.36, 3.06, metal)
    strip(0, 1, 14.06, 14.34, 3.3, metal)
    face([p(0, 14.06, 3.3), p(1, 14.06, 3.3), p(1, 14.06), p(0, 14.06)], cap)
    face([p(0, 14.34, 3.3), p(1, 14.34, 3.3), [10.76, 18.02, -14.25]], 0x495161, 0, i % 2 ? 0.85 : 1.15)
  }
}

function entry(f) {
  const { box, face } = f
  for (const x of [2.33, 4.57, 6.78]) {
    box(x - 0.29, 0.83, -0.01, x + 0.29, 2.54, 0.048, shadow)
    panel(f, x - 0.23, 0.9, x + 0.23, 2.48, 0.058, 0x25282d, 9.375)
    box(x - 0.32, 0.79, -0.01, x + 0.32, 0.9, 0.1, cap)
  }
  const left = 9.03, right = 13.49
  for (const x of [left, right]) {
    face([[x, -0.38, 0], [x, 3.44, 0], [x, 3.44, -0.34], [x, -0.38, -0.34]], shadow)
  }
  box(left, 3.36, -0.39, right, 3.45, 0.05, metal)
  box(left - 0.05, -0.61, -0.39, right + 0.05, 0.06, 0.22, 0x766a62)
  panel(f, left, 0.05, right, 3.4, -0.34, metal)
  for (let j = 0; j < 4; j++) {
    const x = left + 0.07 + j * 1.095
    panel(f, x, 0.24, x + 1.014, 2.28, -0.31, 0x343d47, 9.375)
    box(x, 0.85, -0.33, x + 1.014, 0.92, -0.27, metal)
    const latch = x + (j % 2 ? 0.07 : 0.94)
    box(latch - 0.022, 0.98, -0.32, latch + 0.022, 1.22, -0.2, stone)
  }
  for (let i = 0; i < 3; i++) {
    const x = left + 0.044 + 1.468 * i
    panel(f, x, 2.38, x + 1.396, 3.31, -0.296, glass, 9.375)
  }
  for (const x of [8.32, 13.73]) {
    box(x - 0.12, 0.83, 0, x + 0.12, 1.14, 0.086, metal)
    box(x - 0.072, 0.9, 0.08, x + 0.072, 1.06, 0.126, 0xffd79a, 9)
  }
  box(14.08, 0.77, 0, 14.75, 1.18, 0.04, 0x84796b)
  // The middle pane alone has an extra horizontal division.
  const top = x => 9.12 - Math.abs(x - 11.06) * 0.56
  const pane = (l, r, base, lift, z, color, kind = 0) => {
    face([[l, base, z], [r, base, z], [r, top(r) + lift, z], [l, top(l) + lift, z]], color, kind)
  }
  courses(f, 3.82, 18.3, 4.04, 5.46, 0.009)
  courses(f, 3.82, 18.3, 5.46, 9.64, 0.009, 1.7)
  for (const [l, r] of [[8.74, 11.06], [11.06, 13.38]]) {
    pane(l, r, 3.91, 0.46, 0.029, metal)
    pane(l, r, 3.98, 0, 0.054, 0x607793, 9.375)
  }
  for (const x of [8.74, 10.31, 11.83, 13.38]) box(x - 0.04, 3.91, 0.02, x + 0.04, top(x), 0.12, metal)
  box(8.74, 5.06, 0.03, 13.38, 5.18, 0.13, metal)
  box(10.31, 6.87, 0.04, 11.83, 6.96, 0.109, metal)
  box(11.005, 9.68, -0.17, 11.115, 11.14, 0.01, metal)
  box(10.64, 10.69, -0.16, 11.48, 10.8, -0.007, metal)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  plinth(batch, spec.ring, f)
  span(f, (x, y, d) => [11.06 + x, y, -d], 27.96, 7.24, 5.46, 9.83, true)
  span(f, (x, y, d) => [25.03 - d, y, -14.25 - x], 28.04, 7.13, 5.79, 9.96, false)
  lantern(f)
  entry(f)
}
