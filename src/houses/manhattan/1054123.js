import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { TILE } from '../../geo.js'
import { trimBands } from '../../kit/trim.js'
import { bars } from '../../kit/bars.js'

const stone = 0x865f53, bevel = 0xab8170, shadow = 0x5f4139, frame = 0x312d30
const iron = 0x202732, green = 0x2b574b, glass = 0x668097

// Trace the arc into the reveal, with the wall extending from it to the next course.
function arc(f, x, y, r, rise, thickness, z, d, color, fillTo, kind = 0) {
  const point = (i, offset, depth) => {
    const a = (i - 6) * Math.PI / 12
    return [x + Math.sin(a) * (r + offset), y + Math.cos(a) * (rise + offset), depth]
  }
  for (let i = 0; i < 12; i++) {
    const a = point(i, 0, z), b = point(i + 1, 0, z)
    if (fillTo != null) {
      f.face([a, b, [b[0], fillTo, z], [a[0], fillTo, z]], color, kind)
    } else {
      f.face([a, b, point(i + 1, thickness, d), point(i, thickness, d)], color, kind)
    }
  }
}

function surround(f, x, y, r, rise) {
  const { box } = f
  for (const side of [-1, 1]) {
    const u = x + side * (r + 0.125)
    box(u - 0.135, y - 0.06, -0.028, u + 0.135, y + 0.05, 0.22, stone)
  }
  for (const [a, z, b, d, c] of [[0, 0, 0.09, 0.16, shadow], [0.09, 0.16, 0.16, 0.21, bevel],
    [0.16, 0.21, 0.26, 0.16, stone], [0.26, 0.16, 0.32, 0.32, shadow], [0.32, 0.32, 0.39, 0.3, bevel], [0.39, 0.3, 0.39, 0, stone]]) {
    arc(f, x, y, r + a, rise + a, b - a, z, d, c)
  }
}

function bay(f, x, l, r, low, high, [y, h, radius], door, guards) {
  const { face, box } = f
  const rise = door ? radius : 0.077, spring = h - rise, depth = door ? -0.29 : -0.158
  const a = x - radius, b = x + radius
  panel(f, l, low, a, high, 0, stone)
  panel(f, b, low, r, high, 0, stone)
  panel(f, a, low, b, y, 0, stone)
  for (const u of [a, b]) face([[u, y, 0], [u, spring, 0], [u, spring, depth], [u, y, depth]], shadow)
  arc(f, x, spring, radius, rise, 0, 0, 0, stone, high)
  arc(f, x, spring, radius, rise, 0, 0, depth, shadow)
  const pane = guards ? 0xbdbbae : door ? 0x37435b : glass
  arc(f, x, spring, radius, rise, 0, depth, depth, pane, y, 9.375)
  arc(f, x, spring, radius, rise, -0.064, depth + 0.01, depth + 0.022, frame)
  for (const u of [a, b - 0.06]) box(u, y, depth, u + 0.06, spring, depth + 0.06, frame)
  if (door) return portal(f, x, y, spring, radius)
  surround(f, x, h + 0.06, radius - 0.022, 0.135)
  box(a - 0.18, y - 0.105, depth, b + 0.18, y + 0.018, 0.203, bevel)
  box(a - 0.1, y - 0.165, 0, b + 0.1, y - 0.105, 0.126, shadow)
  box(a, (y + h) / 2, depth, b, (y + h) / 2 + 0.055, -0.066, frame)
  if (guards) {
    for (const offset of [-0.16, 0.16]) box(x + offset - 0.015, y, 0.085, x + offset + 0.015, y + 0.66, 0.119, iron)
    for (let j = 1; j < 7; j++) box(a, y + j * 0.094, 0.081, b, y + j * 0.094 + 0.023, 0.115, iron)
  }
}

function portal(f, x, y, spring, r) {
  const { box } = f
  const a = x - r, b = x + r
  // Both leaves have a round light under a shared fan.
  box(a, y, -0.28, b, y + 0.24, -0.171, iron)
  box(x - 0.072, y, -0.284, x + 0.072, spring + r - 0.03, -0.169, iron)
  for (const side of [-1, 1]) {
    const u = x + side * (r + 0.117), v = x + side * r / 2
    arc(f, v, spring - 0.11, r / 2 - 0.092, 0.217, 0.083, -0.21, -0.165, iron)
    box(v - 0.025, y + 0.25, -0.262, v + 0.025, spring - 0.09, -0.251, frame)
    box(u - 0.115, y, 0, u + 0.115, spring + 0.88, 0.16, stone)
    box(u - 0.071, y + 0.118, 0.16, u + 0.071, spring - 0.06, 0.208, bevel)
    for (let i = 0; i < 5; i++) {
      box(u - 0.137, spring + 0.153 * i, 0.16, u + 0.137, spring + 0.153 * (i + 1), 0.24 + 0.071 * i, i % 2 ? stone : bevel)
    }
  }
  arc(f, x, spring, r, r, 0.141, 0.024, 0.165, bevel)
  box(a - 0.245, spring + 0.77, 0, b + 0.245, spring + 0.86, 0.485, bevel)
  surround(f, x, spring + 0.86, 0.58, 0.195)
}

function stairs({ face, box }, x) {
  const tread = 0.268, rise = 2.28 / 13, landing = 1.01
  for (let i = 0; i < 13; i++) {
    const z = i ? landing + (i - 1) * tread : -0.295, d = landing + i * tread, y = 2.28 - rise * i
    box(x - 0.878, -0.5, z, x + 0.878, y, d, 0x43404a)
    box(x - 0.899, y - 0.06, d, x + 0.899, y, d + 0.028, 0x66616a)
  }
  for (const u of [x - 0.856, x + 0.856]) {
    for (let i = 0; i <= 24; i++) {
      const y = 2.28 - rise * i / 2, z = landing + i * tread / 2
      box(u - 0.018, y - 0.1, z - 0.02, u + 0.018, y + 0.87, z + 0.02, iron)
    }
    for (const offset of [0.28, 0.85]) {
      const p = (i, dx, dh) => [u + dx, 2.28 + offset - rise * i + dh, landing + tread * i]
      for (const dx of [-0.04, 0.04]) face([p(0, dx, 0), p(12, dx, 0), p(12, dx, 0.075), p(0, dx, 0.075)], green)
      face([p(0, -0.04, 0.075), p(12, -0.04, 0.075), p(12, 0.04, 0.075), p(0, 0.04, 0.075)], green)
    }
    const z = landing + 12 * tread
    box(u - 0.09, -0.04, z - 0.09, u + 0.09, 1.18, z + 0.09, iron)
    box(u - 0.105, 1.18, z - 0.105, u + 0.105, 1.26, z + 0.105, green)
    box(u - 0.05, 1.26, z - 0.05, u + 0.05, 1.36, z + 0.05, 0xae9455)
  }
}

function cornice(f) {
  const { length: w } = f
  const fascia = 0x706a67
  trimBands(f, 0, w, [
    [12.54, 14.12, 0, -0.33, 0.104, 0x464246],
    [12.55, 12.64, 0, 0.104, 0.21, fascia], [12.69, 12.79, 0, 0.104, 0.175, fascia],
    [13.08, 13.16, 0, 0.104, 0.215, fascia], [13.67, 13.81, 0, 0.104, 0.55, fascia],
    [13.81, 13.96, 0, 0.104, 0.454, fascia], [13.96, 14.12, 0, 0.104, 0.59, fascia],
  ])
  const bracket = (half, foot, cap) => [
    [half, foot, 13.52, 0.112, 0.285, 0x5c5655],
    [half + 0.029, 13.45, 13.63, 0.285, cap, 0x8b8681],
    [half, 13.52, 13.67, 0.105, 0.285, 0x706b69],
  ]
  const small = bracket(0.079, 13.17, 0.408)
  const large = [...bracket(0.131, 12.71, 0.53), [0.131, 12.76, 12.945, 0.285, 0.425, 0x87817b]]
  bars(f, { x: 0.21, count: 10, span: w - 0.42, divisions: 9 }, i => i % 3 ? small : large)
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const { face, box, length: w } = f
  const [[a, b], [c, d]] = ring, scale = (TILE / 4096) ** 2 / w
  const roof = ring.map(([x, z]) => {
    const depth = ((x - a) * (d - b) - (z - b) * (c - a)) * scale
    return [((x - a) * (c - a) + (z - b) * (d - b)) * scale, fit.roof[0] + fit.roof[1] * depth, -depth]
  })
  face(roof, 0x665f5e, 5)
  const foot = ([x, , z]) => [x, -0.5, z]
  for (let i = 1; i < 4; i++) {
    const p = roof[i], q = roof[(i + 1) % 4]
    face([foot(p), foot(q), q, p], shadow)
  }
  panel(f, 0, -0.5, w, 2.2, 0, shadow)
  for (let i = 0; i < 4; i++) box(0, i * 0.55, 0, w, i * 0.55 + 0.526, 0.075, stone)
  for (const x of fit.axes.slice(0, 2)) {
    panel(f, x - 0.448, 0.09, x + 0.448, 1.676, 0.089, frame)
    for (let j = -2; j <= 2; j++) box(x + j * 0.15, 0.08, 0.1, x + j * 0.15 + 0.033, 1.69, 0.133, iron)
  }
  const heights = [2.2, 6.17, 9.39, fit.roof[0]]
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const door = i === 0 && j === 2
    bay(f, fit.axes[j], j * w / 3, (j + 1) * w / 3, heights[i], heights[i + 1],
      door ? [2.28, 5.23, 0.616] : fit.tiers[i], door, i === 0)
  }
  cornice(f)
  stairs(f, fit.axes[2])
  // Trace masses of the vine rather than individual leaves.
  for (let i = 0; i < 40; i++) {
    const y = 0.22 + i * 0.162, x = Math.min(1.934, 0.56 + 0.43 * y) + 0.082 * Math.sin(2 * i)
    const r = 0.26 + 0.12 * Math.cos(3 * i) + (y > 5 ? 0.235 : 0)
    const z = 0.366 + 0.054 * Math.sin(7 * i)
    face([[x - r, y, z], [x, y + 0.26, z + 0.192], [x + r, y + 0.08, z], [x, y - 0.33, z + 0.05]], i % 3 ? 0x345138 : 0x496446)
  }
}
