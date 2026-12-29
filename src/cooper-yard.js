import { Batch } from './tiles.js'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

// OSM gate 71708569391, on Cooper opposite 56-05. The photo looks out
// from the yard: infer the street side, with both leaves inside the lot.
// No sign on the warehouse. See NOTICE for source and placement uncertainty.
const c = Math.cos(-0.3087),
  s = Math.sin(-0.3087)
const east = (u, v) => 8643.37 + u * c - v * s
const south = (u, v) => 2331.84 + u * s + v * c
const grid = (u, v) => [(east(u, v) * 4096) / TILE, (south(u, v) * 4096) / TILE]
const green = 0x108669,
  pale = 0xc5ebcb,
  dark = 0x154d35

function gate(m, side, hinge) {
  const angle = side < 0 ? 0.96 : 1.12
  const { box, face } = rowFrame(
    m,
    grid(hinge, 0.09),
    grid(hinge - side * Math.cos(angle), 0.09 + Math.sin(angle)),
    -0.68,
  )
  // The steel folds in and out between the frame rails. The back of the
  // same sheet is visible from inside the lot.
  for (let i = 0; i < 30; i++) {
    const a = 0.06 + i * 0.043,
      b = a + 0.043,
      d = i % 2 ? 0.021 : -0.021
    face(
      [
        [a, 0.1, d],
        [b, 0.1, -d],
        [b, 2.26, -d],
        [a, 2.26, d],
      ],
      i % 2 ? 0xdb477d : 0xff85a8,
      0.25,
    )
  }
  for (const x of [0, 1.33]) box(x, 0.06, -0.047, x + 0.07, 2.32, 0.047, pale)
  for (const [y, h] of [
    [0.06, 0.13],
    [0.94, 1.34],
    [2.24, 2.32],
  ]) {
    box(0.068, y, -0.038, 1.332, h, 0.038, pale)
  }
  for (const y of [0.31, 1.06, 2.12]) {
    box(-0.054, y, -0.061, 0.092, y + 0.1, 0.061, 0x235344)
    box(-0.04, y - 0.026, -0.036, 0.01, y + 0.13, 0.036, 0xbca56b)
  }
  box(1.27, 0.91, -0.076, 1.39, 0.965, 0.076, 0x246954)
}

// Leaf pairs gathered into trailing shoots, with the tips curling into
// the light. Keep the foliage irregular but fixed as the cell streams.
function vine(face, x, y, v, length, seed) {
  const colors = [0x588628, 0x80a831, 0x47741e, 0x316231, 0x96b643]
  let root = [x, y, v]
  for (let j = 1; j <= 12; j++) {
    const a = j * 2.38 + seed,
      h = y - (j * length) / 12
    const next = [x + 0.1 * Math.sin(a / 3), h, v + 0.08 * Math.cos(a)]
    const edge = ([u, b, d]) => [u + 0.014, b, d]
    face([root, edge(root), edge(next), next], dark)
    for (const side of [-1, 1]) {
      const r = 0.185 + 0.058 * Math.sin(a),
        dx = side * r * Math.cos(a),
        dz = r * Math.sin(a)
      const mid = (t) => [next[0] + dx * 0.55 + dz * t, h + 0.038, next[2] + dz * 0.55 - dx * t]
      const tip = [next[0] + dx, h - 0.08, next[2] + dz]
      const color = colors[(j + seed + side) % colors.length]
      face([next, mid(0.32), tip], color, 0, 1.18)
      face([next, tip, mid(-0.32)], color, 0, 0.84)
    }
    root = next
  }
}

export function cooperYard() {
  const m = new Batch()
  const { face, box } = rowFrame(m, grid(0, 0), grid(1, 0), -0.68)
  for (const side of [-1, 1]) {
    const hinge = side * 1.44,
      end = side < 0 ? -5.8 : 9.3
    const a = Math.min(hinge, end),
      b = Math.max(hinge, end)
    box(a, -0.07, 0.02, b, 2.27, 0.09, dark)
    for (let j = 0; j < 23; j++) {
      const h = j / 10
      face(
        [
          [a, h, 0.021],
          [b, h, 0.021],
          [b, h + 0.087, -0.014],
          [a, h + 0.087, -0.014],
        ],
        0x206f45,
      )
    }
    for (let u = hinge; Math.abs(u) < Math.abs(end); u += side * 2.15) {
      box(u - 0.065, -0.04, -0.052, u + 0.065, u === hinge ? 3.23 : 2.32, 0.079, green)
    }
    gate(m, side, hinge)
    for (let i = 0; i < 3; i++)
      vine(face, side * (1.25 + i * 0.08), 2.48, 0.38 + i * 0.29, 1.81, i * 5)
    for (let k = 0; k < 8; k++) {
      vine(
        face,
        side * (1.36 + 0.29 * k),
        3.18 + 0.18 * Math.cos(k),
        k ? 0.22 : 0.31,
        1 + Math.sin(k * 7) * 0.65,
        k,
      )
      vine(face, side * (1.31 + 0.33 * k), 1.57, 0.33, 1.48, 2 * k)
    }
    for (let k = 0; k < 5; k++)
      vine(face, side * (0.23 + 0.25 * k), 3.66, 0.59, 0.48 + k * 0.09, 3 * k)
  }
  box(-1.43, 2.84, -0.035, 1.43, 2.93, 0.047, green)
  for (const [u, v, height] of [
    [-3.2, 2.4, 8],
    [2.6, 2, 7],
    [7, 3, 9],
    [1, 9, 8],
    [6, 12, 7],
  ]) {
    m.tree(east(u, v), -0.68, south(u, v), height)
  }
  // A staggered second row of bulbs makes the depth legible at night.
  for (const v of [2.6, 6.1]) {
    for (let i = -8; i <= 8; i++) {
      const x = i * 0.43,
        h = (v < 3 ? 3.32 : 2.97) + 0.008 * i * i
      const point = (t, d) => [x + t, h + t * i * 0.037 + d, v]
      face([point(-0.22, 0), point(0.22, 0), point(0.22, 0.026), point(-0.22, 0.026)], 0x24322b)
      box(x - 0.045, h - 0.12, v - 0.04, x + 0.045, h - 0.01, v + 0.04, 0xffdc90, 9)
    }
  }
  m.walkIndex = new Uint32Array(0)
  return m.pack()
}
