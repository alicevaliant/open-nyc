import { rowFrame, brickFace } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { trimBands } from '../../kit/trim.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { roundel } from '../../kit/roundels.js'

const brick = 0x994537, red = 0xa44e42, rust = 0x723732, stone = 0x915a4c, edge = 0xbc8270
const slate = 0x575759, copper = 0x597878, cream = 0xf3ebdc, ash = 0xcfc9bd, iron = 0x302d31
const glass = 0x51616a, lead = 0x3f4648, wood = 0x5d3228, light = 0xb89b77

const main = x => 18.64 - 0.3975 * Math.abs(x - 12.78)

// x east along Orange Street; d north into the block. The narrower back roof
// has a lower peak and much flatter wings. A raised rectangular end interrupts it.
function shell({ face, box }) {
  const left = d => d * 0.572 / 55.141
  const right = d => 25.057 + 0.188 * d / 28.498
  const rear = x => Math.max(13.04, x < 12.47194 ? Math.max(12.915 + 0.069 * x, 10.895 + 0.448 * x) : 21.783 - 0.425 * x)
  function strip(a, b, c, d, roof, sides) {
    const q = [a, b, c, d].map(([x, depth]) => [x, roof(x), -depth])
    face(q, slate, 5)
    for (const i of sides) {
      const p = q[i], r = q[(i + 1) % 4]
      face([p, r, [r[0], -1.31, r[2]], [p[0], -1.31, p[2]]], brick, 0, 0.83)
    }
  }
  strip([0, 0], [12.78, 0], [12.78, 28.498], [left(28.498), 28.498], main, [3])
  strip([12.78, 0], [right(0), 0], [25.245, 28.498], [12.78, 28.498], main, [])
  strip([left(28.498), 28.498], [12.78, 28.498], [12.78, 32.12], [left(30.313), 30.313], main, [2, 3])
  strip([12.78, 28.498], [25.245, 28.498], [23.618, 30.313], [12.78, 32.12], main, [1, 2])
  // Continue the lower planes under the diagonal joint between the two gables.
  const back = x => x < 10.505 ? 58.509 - 0.22 * (x - 3.196) / 7.309 : 58.141 + 0.205 * (x - 15.377) / 7.154
  strip([left(30.313), 30.313], [3.434, 30.313], [3.434, 55.223], [0.572, 55.141], rear, [2, 3])
  strip([3.434, 30.313], [5.33, 30.313], [5.33, back(5.33)], [3.434, 55.223], rear, [])
  face([[3.434, rear(3.434), -55.223], [3.196, rear(3.196), -58.509], [5.33, rear(5.33), -back(5.33)]], slate, 5)
  for (const [x,d,X,D] of [[3.434, 55.223, 3.196, 58.509], [3.196, 58.509, 5.33, back(5.33)]]) {
    face([[x, -1.31, -d], [X, -1.31, -D], [X, rear(X), -D], [x, rear(x), -d]], brick, 0, 0.83)
  }
  for (const [a, b] of [[5.33, 12.47194], [12.47194, 20.57], [20.57, 22.522]]) {
    strip([a, 30.313], [b, 30.313], [b, back(b)], [a, back(a)], rear, b === 22.522 ? [1, 2] : [2])
  }
  strip([22.522, 30.313], [23.618, 30.313], [23.528, 38.472], [22.522, 38.587], rear, [1, 2])
  box(10.49, -1.31, -59.65, 15.36, 17.07, -54.7, brick)
  box(10.46, 16.94, -59.68, 15.39, 17.07, -54.675, slate)
}

function east(f) {
  // Only the first two bays of this return are in the photograph.
  const shift = d => 25.057 + d * 0.188 / 28.498
  return {
    // The brick shader follows front x, not depth. Keep the shaded return plain.
    face(points, color, kind, light) {
      const q = points.map(([d, y, z]) => [shift(d) + z, y, -d])
      if (kind === brickFace) f.face(q, color, 0, 0.83)
      else f.face(q, color, kind, light)
    },
    box: (a, y, z, b, h, w, ...args) => f.box(shift(a) + z, y, -b, shift(b) + w, h, -a, ...args),
  }
}

// Crossbars frame the roundel rather than cutting across its centre. The colour
// and leadwork are schematic; the subject of the glass is not resolved.
const centralBars = [0.11, 0.38, 0.66, 0.92]
const outerBars = [0.23, 0.41, 0.59, 0.86]
const lowerBars = [0.33, 0.73]
function leadwork(f, x, y, h, r, z, levels) {
  const bars = levels.map(t => y + t * (h - y))
  const cy = (bars.at(-2) + bars.at(-1)) / 2
  for (const k of bars) {
    f.box(x - r, k - 0.034, z, x + r, k + 0.034, z + 0.048, iron)
  }
  for (const a of [x - r + 0.15, x + r - 0.15]) {
    panel(f, a - 0.06, y, a + 0.06, h, z + 0.019, lead)
    panel(f, a - 0.03, y, a + 0.03, h, z + 0.026, 0x83847a)
  }
  for (let i = -2; i <= 2; i++) {
    const a = x + 0.22 * i
    panel(f, a - 0.012, y, a + 0.012, bars.at(-2), z + 0.015, lead)
  }
  roundel(f, { x, y: cy, segments: 20 }, ({ band, disc }) => {
    band(0.34, z + 0.023, 0.43, z + 0.023, lead)
    band(0.28, z + 0.023, 0.34, z + 0.023, 0x9a9985)
    disc(0.28, z + 0.023, levels === lowerBars ? 0x765747 : 0x516879)
  })
}

// A pale lining sits just inside the dark masonry reveal.
function windowBay(f, x, y, h, r, levels, pediment) {
  const { face } = f, l = x - r, u = x + r, z = -0.21
  panel(f, l, y, u, h, z, glass, 9.375)
  const shade = [1, 0.82, 0.52, 0.93]
  rectReveal(f, l, y, u, h, { from: z, to: z + 0.115, color: cream, light: shade })
  rectReveal(f, l, y, u, h, { from: z + 0.115, to: 0, color: rust, light: shade })
  sashFrame(f, l, y, u, h, {
    stiles: [0.095, z + 0.063, cream], rails: [0.085, z + 0.063, ash],
    at: [y, h - 0.085], inset: 0.095,
  })
  trimBands(f, l, u, [
    [y - 0.155, y, 0.16, 0, 0.121, stone],
    [h, h + 0.285, 0.15, 0, 0.092, stone],
  ])
  if (pediment) {
    const peak = [x, h + 0.52, 0.092]
    face([[l - 0.15, h + 0.285, peak[2]], [u + 0.15, h + 0.285, peak[2]], peak], stone)
    for (const a of [l - 0.15, u + 0.15]) {
      face([[a, h + 0.285, peak[2]], peak, [x, peak[1], 0], [a, h + 0.285, 0]], edge)
    }
  }
  if (!levels) {
    panel(f, l, y + 0.4, u, y + 0.46, z + 0.049, cream)
    for (const dx of [-0.42, 0, 0.42]) panel(f, x + dx - 0.022, y, x + dx + 0.022, h, z + 0.053, ash)
  } else leadwork(f, x, y + 0.085, h - 0.085, r - 0.095, z, levels)
}

// Build the wall around the lights, not through the recessed glazing.
function course(f, left, right, y, h, xs, bottom, top, radius, levels, pediment = true) {
  panel(f, left, y, right, bottom, 0, brick, brickFace)
  let start = left
  for (const x of xs) {
    panel(f, start, bottom, x - radius, top, 0, brick, brickFace)
    windowBay(f, x, bottom, top, radius, levels, pediment)
    start = x + radius
  }
  panel(f, start, bottom, right, top, 0, brick, brickFace)
  panel(f, left, top, right, h, 0, brick, brickFace)
}

// The arches are recesses within one continuous field of brickwork, not
// individual strips attached to the wall. Stop the facing under the cornice.
function arcade(f) {
  const { face } = f, depth = 0.15
  const rim = x => [x, main(x), depth]
  const pier = (l, r) => face([[l, -1.31, depth], [r, -1.31, depth], rim(r), rim(l)], red, brickFace)
  function arch(l, r, spring, rise, segments) {
    for (const x of [l, r]) {
      face([[x, -1.31, 0], [x, -1.31, depth], [x, spring, depth], [x, spring, 0]], rust)
    }
    const p = (i, z) => {
      const t = i / segments
      return [l + t * (r - l), spring + rise * 4 * t * (1 - t), z]
    }
    for (let i = 0; i < segments; i++) {
      const a = p(i, depth), b = p(i + 1, depth)
      face([a, b, p(i + 1, 0), p(i, 0)], rust, 0, 0.72)
      face([p(i, 0), p(i + 1, 0), [(l + r) / 2, spring, 0]], brick, brickFace)
      face([a, b, rim(b[0]), rim(a[0])], red, brickFace)
      if (a[0] < 12.78 && b[0] > 12.78) face([rim(a[0]), rim(b[0]), rim(12.78)], red, brickFace)
    }
  }
  pier(0, 1.02)
  pier(5.12, 5.93)
  pier(18.97, 19.55)
  pier(24.15, 25.057)
  for (const x of [0, 25.057]) {
    face([[x, -1.31, 0], [x, -1.31, depth], rim(x), [x, main(x), 0]], brick)
  }
  for (const [l, r, x] of [[1.02, 5.12, 3.03], [19.55, 24.15, 21.91]]) {
    arch(l, r, 10.5, 0.69, 14)
    course(f, l, r, -1.31, 5, [x], 1.33, 3.78, 0.84, lowerBars)
    course(f, l, r, 5, 10.5, [x], 5.94, 9.57, 0.855, outerBars)
  }
  arch(5.93, 18.97, 11.96, 2.03, 30)
  const xs = [8.46, 12.43, 16.36]
  course(f, 5.93, 18.97, -1.31, 10.5, xs, 5.94, 9.57, 0.817, centralBars)
  course(f, 5.93, 18.97, 10.5, 11.96, xs, 11.09, 11.91, 0.896, null, false)
}

function facade(f) {
  const { box } = f
  arcade(f)
  for (const x of [3.03, 21.91]) {
    box(x - 2.83, 11.89, -0.03, x + 2.83, 12.16, 0.262, stone)
  }
  box(10.45, 12.45, -0.02, 14.43, 13.26, 0.103, stone)
  panel(f, 10.55, 12.53, 14.33, 13.18, 0.121, edge)
  const side = east(f)
  const bays = [2.71, 7.31]
  course(side, 0, 28.498, -1.31, 5, bays, 1.33, 3.78, 0.82, lowerBars, false)
  course(side, 0, 28.498, 5, 10.5, bays, 5.94, 9.57, 0.82, outerBars, false)
  side.face([[0, 10.5, 0], [28.498, 10.5, 0], [28.498, main(25.245), 0], [0, main(25.057), 0]], brick, brickFace)
  side.box(4.67, 0, 0, 4.81, 13.67, 0.173, 0x8f8985)
  side.box(0, 11.9, -0.04, 9, 12.17, 0.183, stone)
}

function column({ face, box }, x) {
  const center = 1.66
  const point = (i, y, r) => [x + r * Math.cos(i * Math.PI / 6), y, center + r * Math.sin(i * Math.PI / 6)]
  const courses = [[0.34, 0.31], [0.49, 0.27], [3.54, 0.224], [3.57, 0.25], [3.69, 0.315]]
  for (let i = 0; i < 12; i++) {
    for (let j = 1; j < courses.length; j++) {
      const a = courses[j - 1], b = courses[j]
      face([point(i, ...a), point(i + 1, ...a), point(i + 1, ...b), point(i, ...b)], cream, 0, 0.92 + 0.12 * Math.sin(i * Math.PI / 6))
    }
  }
  for (const [y,h] of [[0.19, 0.34], [3.69, 3.81]]) box(x - 0.32, y, 1.34, x + 0.32, h, 1.98, cream)
}

function entry(f, x) {
  const { box } = f
  box(x - 1.16, 0.2, 0, x + 1.16, 3.75, 0.125, rust)
  box(x - 1, 0.23, 0.1, x + 1, 3.61, 0.151, wood)
  for (const s of [-1, 1]) {
    const a = x + s * 0.434
    panel(f, a - 0.42, 0.25, a + 0.42, 2.78, 0.168, wood)
    for (const y of [0.42, 1.53]) {
      box(a - 0.35, y, 0.146, a + 0.35, y + 1.05, 0.184, 0x774231)
      panel(f, a - 0.28, y + 0.07, a + 0.28, y + 0.98, 0.193, wood)
    }
    const u = x + s * 0.125
    box(u - 0.027, 1.24, 0.16, u + 0.027, 1.61, 0.229, light)
  }
  for (let i = 0; i < 6; i++) {
    const a = x - 0.88 + i * 0.295
    panel(f, a, 2.86, a + 0.257, 3.49, 0.169, 0x6e5c43, 9.375)
  }
}

function porch(f) {
  const { face, box } = f
  box(5.86, -0.37, -0.06, 19.04, 0.22, 2.03, 0x837a71)
  box(5.86, -0.24, 2.02, 19.04, 0.11, 2.28, 0x968c80)
  for (const x of [6.42, 10.44, 14.46, 18.48]) {
    column(f, x)
    box(x - 0.229, 0.22, -0.06, x + 0.229, 3.69, 0.5, cream)
    for (const [y, h] of [[0.22, 0.39], [3.63, 3.81]]) box(x - 0.32, y, -0.08, x + 0.32, h, 0.57, cream)
  }
  for (const x of [8.43, 12.45, 16.47]) entry(f, x)
  box(5.98, 3.8, -0.02, 18.92, 4.44, 1.94, ash)
  trimBands(f, 12.45, 12.45, [
    [3.8, 3.91, 6.55, -0.04, 2.01, cream],
    [3.94, 4.01, 6.51, -0.04, 1.99, cream],
    [4.32, 4.4, 6.58, -0.04, 2.08, cream],
    [4.4, 4.51, 6.68, -0.04, 2.16, cream],
  ])
  for (let i = 0; i < 14; i++) {
    const t = 6.02 + i * 0.92
    box(t, 3.975, 1.925, t + 0.073, 4.35, 1.986, cream)
  }
  face([[5.77, 4.51, 2.16], [19.13, 4.51, 2.16], [19.13, 5.02, 0], [5.77, 5.02, 0]], slate, 5)
  for (const x of [5.77, 19.13]) face([[x, 4.51, 2.16], [x, 4.51, 0], [x, 5.02, 0]], slate)
  box(19.17, 0, 0.29, 19.28, 4.33, 0.42, ash)
}

function rail({ box }, l, r) {
  for (const y of [0.16, 1.05, 1.21]) box(l, y, 2.04, r, y + 0.042, 2.117, iron)
  for (let x = l + 0.14; x < r - 0.074; x += 0.153) box(x - 0.017, -0.16, 2.06, x + 0.017, 1.32, 2.096, iron)
  for (const x of [l, r]) {
    box(x - 0.05, -0.24, 2.016, x + 0.05, 1.45, 2.144, iron)
    box(x - 0.077, 1.44, 2.003, x + 0.077, 1.59, 2.157, iron)
  }
}

function cornice({ face, box }) {
  for (const a of [-1, 1]) {
    const w = a < 0 ? 12.78 : 12.277
    const p = (u, y, z) => [12.78 + a * u, 18.64 - 0.3975 * u + y, z]
    for (const [lo, hi, z, c] of [[-0.71, -0.57, 0.158, stone], [-0.57, -0.18, 0.246, iron], [-0.18, 0.01, 0.62, slate], [0.01, 0.115, 0.72, copper]]) {
      face([p(0, lo, z), p(w, lo, z), p(w, hi, z), p(0, hi, z)], c)
      face([p(0, lo, 0), p(w, lo, 0), p(w, lo, z), p(0, lo, z)], c, 0, 0.79)
    }
    face([p(0, 0.115, 0.72), p(w, 0.115, 0.72), p(w, 0, -0.27), p(0, 0, -0.27)], slate, 5)
    for (let t = 0.33; t < w; t += 0.54) {
      const [x,y] = p(t, 0, 0)
      box(x - 0.056, y - 0.49, 0, x + 0.056, y - 0.15, 0.565, stone)
    }
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  shell(f)
  facade(f)
  cornice(f)
  porch(f)
  for (const [l, r] of [[0.12, 6.8], [9.98, 10.9], [14, 14.92], [18, 24.9]]) rail(f, l, r)
}
