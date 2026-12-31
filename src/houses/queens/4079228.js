import earcut from 'earcut'
import { lettering } from '../../lettering.js'
import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { dividedLight } from '../../kit/windows.js'
import { cantedOriel } from '../../kit/oriel.js'
import { panel } from '../../kit/panel.js'

const stucco = 0xd4c9ba,
  oak = 0x453435,
  shade = 0x2f2829,
  slate = 0x615f5e,
  sill = 0x736861,
  brick = [0x975f4b, 0x69473c, 0x794633, 0x874e3e, 0x936653],
  stone = [0x766b65, 0xa7a098, 0x665e58, 0x958780, 0x615a5a]

const rect = (l, y, r, h) => [[l, y], [r, y], [r, h], [l, h]]
const arc = (x, h, radius, rise = radius) => Array.from({ length: 17 }, (_, i) => {
  const t = Math.PI * i / 16
  return [x + radius * Math.cos(t), h + rise * Math.sin(t)]
})

function strip({ face }, inner, outer, z, color) {
  for (let i = 1; i < inner.length; i++) {
    face([inner[i - 1], inner[i], outer[i], outer[i - 1]].map(p => [...p, z]), color)
  }
}

function wall(f, outer, cuts, z, depth) {
  const points = [outer, ...cuts].flat()
  let start = outer.length
  const holes = []
  for (const cut of cuts) {
    holes.push(start)
    start += cut.length
    for (let i = 0; i < cut.length; i++) {
      const a = cut[i], b = cut[(i + 1) % cut.length]
      f.face([[...a, z], [...b, z], [...b, z - depth], [...a, z - depth]], i ? oak : sill, 0, 0.68)
    }
  }
  const triangles = earcut(points.flat(), holes)
  for (let i = 0; i < triangles.length; i += 3) {
    f.face(triangles.slice(i, i + 3).map(j => [...points[j], z]), stucco)
  }
}

function lights(f, l, y, r, h, z, count, rows, tone = 0x52616e) {
  const { box } = f
  panel(f, l, y, r, h, z, tone, 9.375)
  for (let i = 0; i <= count * 3; i++) {
    const x = l + (r - l) * i / (3 * count)
    if (i % 3) panel(f, x - 0.009, y, x + 0.009, h, z + 0.033, oak)
    else box(x - 0.033, y, z, x + 0.033, h, z + 0.09, oak)
  }
  for (let i = 0; i <= rows; i++) {
    const v = y + (h - y) * i / rows
    const t = !i || i === rows || i === rows - 2 ? 0.034 : 0.01
    panel(f, l, v - t, r, v + t, z + 0.046, oak)
  }
  box(l - 0.075, y - 0.068, z, r + 0.075, y, z + 0.223, shade)
}

// A splayed brick or stone with four returns to the stucco plane.
function block({ face }, corners, z, front, color) {
  const rim = corners.map(p => [...p, front])
  face(rim, color)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face([rim[i], rim[j], [...corners[j], z], [...corners[i], z]], color, 0, 0.7)
  }
}

// Twin inset bands frame the dark grille under a deep round reveal.
function portal(f) {
  const { box, face } = f
  const x = 8.66, h = 2.87, z = 0.68
  // One broad pale stone at the crown, with shorter mixed masonry on either side.
  const joints = [0, 20, 30, 38, 49, 59, 69, 75, 82].map(deg => deg * Math.PI / 180)
  const colors = [stone[1], brick[1], stone[4], stone[0], brick[3], stone[2], brick[2], stone[0]]
  for (const s of [-1, 1]) {
    const point = (r, t) => [x + s * r * Math.cos(t), h + r * Math.sin(t)]
    for (let i = 0; i < colors.length; i++) {
      const a = joints[i] + 0.012, b = joints[i + 1] - 0.012
      const r = i === 0 ? 1.05 : 0.89 + (i % 3) * 0.026
      block(f, [point(0.66, a), point(0.66, b), point(r, b), point(r, a)], z, i === 0 ? 0.79 : 0.756, colors[i])
    }
  }
  block(f, [[x - 0.079, 3.52], [x + 0.079, 3.52], [x + 0.134, 3.95], [x - 0.134, 3.95]], z, 0.82, 0xc0bbb3)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const a = x + s * 0.65, b = a + s * (i % 2 ? 0.36 : 0.26)
      const y = h - (i + 1) * 0.28
      box(Math.min(a, b), y + 0.012, z, Math.max(a, b), y + 0.28, z + 0.094, stone[(i + 2) % 5])
    }
  }
  // Door plane is set behind the inner springing; separate ring and grille.
  panel(f, x - 0.65, 1.19, x + 0.65, h, 0.365, 0x564540)
  archHead(f, { x, spring: h, radius: 0.65, segments: 16 }, ({ fan }) => fan(0.365, 0x564540))
  for (const r of [0.45, 0.6]) {
    archHead(f, { x, spring: h, radius: r, segments: 16 }, ({ band }) => {
      band(0, 0.365, 0, 0.414, shade)
      band(0, 0.414, 0.045, 0.414, shade)
      band(0.045, 0.414, 0.045, 0.365, oak)
    })
    for (const s of [-1, 1]) {
      const a = x + s * (r + 0.023)
      box(a - 0.023, 1.19, 0.36, a + 0.023, h, 0.414, shade)
    }
  }
  panel(f, x - 0.196, 2.18, x + 0.196, 2.59, 0.393, 0x26323c, 9.375)
  for (let i = -1; i <= 1; i++) {
    const u = x + i * 0.11
    box(u - 0.011, 2.16, 0.393, u + 0.011, 2.61, 0.43, shade)
  }
  for (const v of [1.51, 1.98, 2.16, 2.42, 2.59]) {
    const w = v < 2 ? 0.42 : 0.22
    box(x - w, v, 0.365, x + w, v + 0.038, 0.447, shade)
  }
  box(x - 0.89, -0.62, 0.36, x + 0.89, 1.19, 1.51, sill)
  for (let i = 0; i < 6; i++) {
    box(x - 0.86, -0.63, 1.51 + i * 0.265, x + 0.86, 1.02 - i * 0.17, 1.775 + i * 0.265, stone[3])
  }
  for (const s of [-1, 1]) {
    const u = x + s * 0.82
    for (let i = 0; i <= 6; i += 2) {
      const end = 2.01 - i * 0.17, d = 1.51 + i * 0.265
      box(u - 0.017, end - 1.13, d - 0.017, u + 0.017, end, d + 0.017, shade)
    }
    for (const v of [1.79, 2.01]) {
      face([[u, v, 1.51], [u, v - 0.045, 1.51], [u, v - 1.065, 3.1], [u, v - 1.02, 3.1]], shade)
    }
  }
}

// The three square-ended transoms sit under a curved timber head, not arched glass.
function triplet(f) {
  const { box } = f
  for (const x of [1.85, 2.43, 3.01]) {
    dividedLight(f, x, 1.76, x + 0.58, 3.48, -0.709, 0x52616e, {
      trim: oak, edges: false, bars: [
        { columns: 3, z: -0.676, half: 0.01 },
        { rows: 7, z: -0.663, half: 0.01 },
      ],
    })
  }
  for (const x of [1.85, 2.43, 3.01, 3.59]) box(x - 0.046, 1.76, -0.71, x + 0.046, 3.48, -0.534, oak)
  box(1.81, 2.94, -0.705, 3.63, 3.04, -0.521, oak)
  box(1.775, 1.69, -0.71, 3.665, 1.76, -0.486, shade)
  box(1.81, 3.44, -0.71, 3.63, 3.58, -0.493, oak)
  archHead(f, { x: 2.72, spring: 3.58, radius: 0.91, rise: 0.16, segments: 12 }, ({ fan, band }) => {
    fan(-0.493, oak)
    band(0, -0.493, 0.039, -0.471, shade)
    band(0.039, -0.471, 0.039, -0.55, oak)
  })
  for (const [dx, length] of [[-0.64, 0.15], [-0.37, 0.21], [-0.09, 0.09], [0.2, 0.14], [0.47, 0.09], [0.69, 0.18]]) {
    const x = 2.72 + dx, y = 3.58 + 0.199 * Math.sqrt(1 - (dx / 0.949) ** 2)
    const u = x + dx * length * 0.39
    block(f, [[x - 0.06, y], [x + 0.06, y], [u + 0.067, y + length], [u - 0.067, y + length]], -0.55, -0.513, length > 0.2 ? stone[2] : brick[1])
  }
}

function oriel(f) {
  const { face, box } = f
  // Canted upper window over the flat triplet. Left jamb partly hidden by tree.
  const corners = [[1.71, -0.55], [2.25, -0.04], [3.07, -0.04], [3.61, -0.55]]
  cantedOriel(f, { corners, sideLight: 0.78 }, ({ strip, point }) => {
    strip(0, 4.48, 1, 5.98, 0, 0x637889, 9.375)
    for (let k = 0; k <= 3; k++) {
      const a = k / 3, w = k === 0 || k === 3 ? 0.054 : 0.013
      strip(a - w, 4.48, a + w, 6.03, 0.029, oak)
    }
    for (let k = 1; k < 6; k++) {
      const h = 4.48 + k * 0.25, t = k === 5 ? 0.08 : 0.018
      strip(0, h, 1, h + t, 0.042, oak)
    }
    strip(0, 5.98, 1, 6.12, 0, shade)
    strip(0, 4.35, 1, 4.49, 0.08, shade)
    for (const y of [4.35, 4.49]) face([point(0, y), point(1, y), point(1, y, 0.08), point(0, y, 0.08)], oak)
  })
  for (const x of [1.71, 3.61]) face([[x, 4.35, -0.55], [x, 4.35, -0.47], [x, 4.49, -0.47], [x, 4.49, -0.55]], oak)
  for (const h of [4.35, 6.12]) face(corners.map(([x, z]) => [x, h, z]), oak)
  for (const x of [2.26, 3.04]) box(x - 0.083, 4.14, -0.55, x + 0.083, 4.35, -0.17, sill)
}

function brickwork(f, z, patches) {
  for (const [x, h, n, rows = 1] of patches) {
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < n - i; j++) {
        const a = x + j * 0.19 + i * 0.09, y = h + i * 0.081
        panel(f, a, y, a + 0.18, y + 0.071, z, brick[(i + j + n) % 5])
      }
    }
  }
}

function lantern(f, x, y, z) {
  const { box } = f
  box(x - 0.024, y, z, x + 0.024, y + 0.15, z + 0.22, shade)
  box(x - 0.075, y, z + 0.17, x + 0.075, y + 0.22, z + 0.29, 0xd1a364, 9)
  for (const v of [y - 0.032, y + 0.22]) box(x - 0.096, v, z + 0.15, x + 0.096, v + 0.038, z + 0.31, shade)
  for (const u of [x - 0.075, x + 0.057]) box(u, y, z + 0.29, u + 0.018, y + 0.22, z + 0.31, shade)
}

function gable(f) {
  const { face, box } = f
  const outline = [[4.45, -0.7], [9.91, -0.7], [9.91, 6.88], [8, 9.43], [6.2, 9.43], [4.45, 6.88]]
  const window = arc(6.33, 6.025, 0.73, 0.195)
  const openings = [
    [[5.6, 3.53], [7.06, 3.53], ...window],
    rect(8.37, 5.23, 8.91, 6.24), rect(6.61, 8.22, 7.74, 9.07),
    [[8.01, 1.19], [9.31, 1.19], ...arc(8.66, 2.87, 0.65)],
  ]
  wall(f, outline, openings, 0.68, 0.32)
  for (let i = 1; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length]
    face([[...a, 0.68], [...b, 0.68], [...b, -1.1], [...a, -1.1]], stucco, 0, 0.81)
  }
  // Shallow segment head over the tall three-part window.
  panel(f, 5.6, 3.53, 7.06, 6.025, 0.535, 0x667987, 9.375)
  for (let i = 1; i < 8; i++) {
    const x = 5.6 + i * 1.46 / 8
    panel(f, x - 0.01, 3.53, x + 0.01, 6.025, 0.562, oak)
  }
  for (let i = 1; i <= 10; i++) {
    const y = 3.53 + (6.025 - 3.53) * i / 10
    panel(f, 5.6, y - 0.01, 7.06, y + 0.01, 0.568, oak)
  }
  box(5.48, 3.46, 0.53, 7.18, 3.53, 0.8, sill)
  for (let i = 1; i < window.length; i++) {
    face([[6.33, 6.025, 0.535], [...window[i - 1], 0.535], [...window[i], 0.535]], 0x667987, 9.375)
  }
  strip(f, window, arc(6.33, 6.025, 0.815, 0.274), 0.723, oak)
  for (const x of [5.58, 5.96, 6.7, 7.08]) box(x - 0.039, 3.52, 0.53, x + 0.039, x > 5.6 && x < 7 ? 6.18 : 6.03, 0.728, oak)
  for (const y of [4.31, 5.56]) box(5.58, y, 0.57, 7.08, y + 0.073, 0.733, oak)
  lights(f, 8.37, 5.23, 8.91, 6.24, 0.51, 1, 4)
  lights(f, 6.61, 8.22, 7.74, 9.07, 0.51, 2, 5)
  for (const x of [8.36, 8.92]) box(x - 0.036, 5.19, 0.54, x + 0.036, 6.27, 0.72, oak)
  box(5.26, 7.98, 0.68, 9, 8.15, 0.79, oak)
  for (const x of [6.51, 7.16, 7.83]) box(x - 0.079, 8.1, 0.685, x + 0.079, 9.37, 0.788, oak)
  for (const [x, sign] of [[5.79, 1], [8.58, -1]]) {
    face([[x, 8.64, 0.78], [x + 0.09 * sign, 8.77, 0.78], [x + 0.77 * sign, 8.15, 0.78], [x + 0.55 * sign, 8.15, 0.78]], oak)
  }
  brickwork(f, 0.703, [[4.48, 5.09, 2], [4.5, 6.62, 5], [5.24, 6, 1], [5.35, 6.28, 2],
    [5.55, 7.79, 3], [5.73, 7.67, 2], [6.43, 7.61, 2], [6.34, 7.79, 3], [7.22, 7.72, 1],
    [8.21, 7.72, 2], [8.43, 7.64, 2], [6.27, 6.87, 2], [6.16, 6.33, 2, 3], [7.12, 4.99, 2, 2],
    [7.96, 6.29, 6], [8.09, 6, 1], [8.95, 5.6, 2], [9.27, 4.36, 3, 2], [9.64, 5.14, 1],
    [5.81, 8.22, 2, 2], [6.14, 8.92, 1], [8, 8.85, 2], [8.19, 8.23, 2]])
  for (let i = 0; i < 4; i++) {
    const y = 5.27 + i * 0.42
    box(4.43, y, 0.68, 4.58 + i % 2 * 0.17, y + 0.16, 0.753, stone[i])
  }
  portal(f)
}

function roof(f) {
  const { face, box } = f
  const a = [-0.24, 6.21, -0.1], b = [14.97, 6.21, -0.1]
  const l = [-0.24, 10.55, -4.28], r = [14.97, 10.31, -3.75]
  const u = [-0.24, 4.9, -9.97], v = [14.97, 4.9, -9.97]
  face([a, b, r, l], slate, 5)
  face([l, r, v, u], slate, 5, 0.82)
  for (const [x, p] of [[0, l], [14.66, r]]) {
    face([[x, 4.84, -0.1], [x, 6.21, -0.1], [x, p[1], p[2]], [x, 4.84, -9.97]], stucco)
  }
  box(-0.24, 6.06, -0.62, 14.97, 6.21, -0.1, oak)
  // Clipped head of the projecting gable. The short ridge runs back
  // into the long roof; the upper front edge is nearly two metres wide.
  const e = [7.11, 10.65, -0.15], g = [7.11, 10.65, -4.28]
  const p = [6.196, 9.5, 1], q = [8.024, 9.5, 1]
  face([p, q, e], slate, 5)
  box(6.15, 9.34, 0.56, 8.08, 9.5, 1, shade)
  for (const [x, pt, sign] of [[4.05, p, 1], [10.17, q, -1]]) {
    const base = [x, 6.8, 1], end = [x, 6.8, -4.28]
    face([base, end, g, e], slate, 5, sign > 0 ? 0.86 : 1)
    face([base, e, pt], slate, 5)
    face([base, pt, [pt[0], 9.3, 1], [x + 0.12 * sign, 6.65, 1]], oak)
    face([base, [x + 0.12 * sign, 6.65, 1], [x + 0.12 * sign, 6.65, -1], [x, 6.8, -1]], shade)
    face([[x + 0.12 * sign, 6.65, 1], [pt[0], 9.3, 1], [pt[0], 9.3, 0.56], [x + 0.12 * sign, 6.65, 0.56]], shade)
  }
  // Two additional ridges behind the main one. A broad, nearly level
  // strip at 10.6 m gives way to a second east-west ridge to the right.
  const rear = [[3.0, 5.23], [6.92, 10.6], [8.89, 10.6], [13.17, 5.21]]
  for (let i = 1; i < rear.length; i++) {
    const m = rear[i - 1], n = rear[i]
    face([[...m, -4.28], [...n, -4.28], [...n, -10.06], [...m, -10.06]], slate, 5)
    face([[...m, -9.78], [...n, -9.78], [n[0], 4.7, -9.78], [m[0], 4.7, -9.78]], stucco)
  }
  const back = [[8.7, 10.6, -5.96], [14.97, 10.6, -5.96]]
  for (const [y, d] of [[8.58, 4.16], [6.19, 9.97]]) {
    face([...back, [14.97, y, -d], [8.7, y, -d]], slate, 5)
  }
  face([[14.66, 8.58, -4.16], [14.66, 10.6, -5.96], [14.66, 6.19, -9.97], [14.66, 4.9, -9.97]], stucco)
  box(9.4, 4.7, -9.75, 14.66, 6.19, -6, stucco)

  // Small low wing visible at far left under the tree.
  box(-3.55, -0.7, -9.23, 0, 3.39, -4.18, stucco)
  for (const d of [4.08, 9.56]) {
    const y = 4.56 - 0.4 * Math.abs(d - 7.05)
    face([[-3.81, y, -d], [0, y, -d], [0, 4.56, -7.05], [-3.81, 4.56, -7.05]], slate, 5)
  }
  face([[-3.55, 3.36, -4.18], [-3.55, 4.56, -7.05], [-3.55, 3.36, -9.23]], stucco)

  // A narrow dormer on the east shoulder, separate from the canted bay.
  box(2.01, 7.14, -1.82, 2.96, 8.53, -1.08, slate)
  box(1.91, 8.42, -1.82, 3.08, 8.55, -0.94, shade)
  lights(f, 2.22, 7.54, 2.75, 8.36, -1.056, 1, 4)
  face([[1.91, 8.55, -0.94], [3.08, 8.55, -0.94], [3.08, 8.86, -2.8], [1.91, 8.86, -2.8]], slate, 5)
}

// From Grosvenor Road, looking south. x increases westward.
export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  const { box, face } = f
  box(0, -0.68, -9.78, 14.66, 4.89, -0.86, stucco)
  box(0, 4.87, -5.33, 14.66, 6.13, -0.86, stucco)
  for (const x of [0, 14.58]) box(x, -0.7, -0.87, x + 0.08, 6.13, -0.55, stucco)
  wall(f, rect(0, -0.7, 14.66, 6.14), [rect(1.85, 1.76, 3.59, 3.48), rect(1.94, 0.17, 3.39, 0.72)], -0.55, 0.16)
  triplet(f)
  lights(f, 1.94, 0.17, 3.39, 0.72, -0.709, 2, 2)
  for (const x of [1.84, 2.34, 2.84, 3.34]) box(x, 0.72, -0.55, x + 0.19, 1.02, -0.503, stone[0])
  brickwork(f, -0.523, [[0.07, 5.48, 3], [1.51, 3.75, 2], [3.67, 3.58, 2], [3.77, 4.2, 2], [3.71, 1.51, 3, 2]])
  oriel(f)
  box(3.75, 0.34, -0.55, 3.86, 6.12, -0.4, oak)
  lantern(f, 3.83, 5.24, -0.39)
  gable(f)
  roof(f)

  // Paired terracotta pots, broad pale chimney, and narrow lean-to below.
  box(9.43, 3.65, -1.17, 10.82, 11.18, -0.22, stucco)
  box(9.4, 11.12, -1.2, 10.85, 11.23, -0.18, stone[1])
  for (const x of [9.8, 10.36]) {
    box(x - 0.139, 11.22, -0.76, x + 0.139, 11.47, -0.46, 0x905747)
    box(x - 0.157, 11.46, -0.78, x + 0.157, 11.52, -0.44, 0x764837)
  }
  brickwork(f, -0.19, [[9.55, 10.54, 2, 2], [9.92, 10.32, 2], [10.46, 10.21, 1],
    [10.58, 9.54, 1], [9.82, 8.49, 2], [10.42, 8.41, 2], [10.34, 7.2, 1]])
  box(9.89, -0.7, -0.59, 11.26, 3.59, 0.51, stucco)
  face([[9.85, 3.66, 0.72], [11.4, 3.66, 0.72], [11.4, 4.42, -0.56], [9.85, 4.42, -0.56]], slate, 5)
  brickwork(f, 0.536, [[10.5, 3.03, 2], [10.73, 2.96, 2], [10.62, 2.87, 1]])
  box(9.85, 3.52, -0.58, 11.4, 3.66, 0.72, oak)
  lantern(f, 9.98, 2.61, 0.51)
  lettering(f, '115-24', 10.24, 2.37, 0.544, 0.56, 0.129, oak, 0.85, 0)
}
