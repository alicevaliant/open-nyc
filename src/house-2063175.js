import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

function roof(f, ring) {
  const [[x0, z0], [x1, z1]] = ring
  const u = x1 - x0, v = z1 - z0, scale = TILE / 4096 / Math.hypot(u, v)
  const outline = ring.map(([x, z]) => [
    ((x - x0) * u + (z - z0) * v) * scale,
    ((z - z0) * u - (x - x0) * v) * scale,
  ])
  // A second roof over the centre follows the rear jogs in plan.
  for (const [plan, y] of [[outline, 7.36], [[
    [9.25, -9.21], [23.4, -9.21], [23.4, -13.26], ...outline.slice(5, 10),
  ], 9.15]]) {
    const triangles = earcut(plan.flat())
    const at = ([x, z], h) => [x, h, z]
    for (let i = 0; i < triangles.length; i += 3) {
      f.face(triangles.slice(i, i + 3).map(k => at(plan[k], y)), 0x827b73, 5)
    }
    if (y === 7.36) continue
    for (let i = 0; i < plan.length; i++) {
      const a = plan[i], b = plan[(i + 1) % plan.length]
      f.face([at(a, 7.36), at(b, 7.36), at(b, 9.84), at(a, 9.84)], brick, 0, 0.78)
    }
    f.box(9.25, 9.15, -9.45, 23.4, 9.84, -9.19, brick)
    f.box(9.18, 9.84, -9.49, 23.47, 9.91, -9.14, stone)
  }
  // Groups of high returns on either wing, simplified to capped volumes.
  for (const [l, r, d, back, top] of [[5.58, 9.76, 6.9, 9.27, 9.64], [6.05, 7.94, 9.27, 14.7, 9.38],
    [24.15, 28.42, 15.93, 18.23, 9.68], [24.92, 25.94, 18.23, 24.04, 9.4]]) {
    f.box(l, 7.36, -back, r, top - 0.09, -d, 0x837f76)
    f.box(l - 0.03, top - 0.09, -back - 0.03, r + 0.03, top, -d + 0.03, 0xb1afa3, 5)
  }
}

const brick = 0x994e3d, joint = 0xc38d72, stone = 0xd3bea1, cap = 0xe2d4bc
const green = 0x184137, iron = 0x373330, dark = 0x422f2c
const centre = 15.87
const bays = [3.17, 7.04, 10.94, 20.91, 24.72, 28.6]

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

function wall(f, l, b, r, t) {
  panel(f, l, b, r, t, 0, brick)
  for (let y = Math.ceil((b + 0.01) / 0.079) * 0.079; y < t - 0.01; y += 0.079) {
    panel(f, l, y, r, y + 0.007, 0.009, 0xa96250)
  }
}

// Complete the opening with an elliptical head. Each sector has a dark soffit,
// a cut-brick face and a strip of mortar meeting the next brick.
function arch(f, x, base, spring, w, portal) {
  const { face } = f, fill = portal ? green : 0x384048
  const rise = 6.24 - spring, z = -0.18, n = portal ? 31 : 23
  panel(f, x - w, base, x + w, spring, z, fill, portal ? 0 : 9.375)
  for (const edge of [x - w, x + w]) {
    face([[edge, base, z], [edge, base, 0], [edge, spring, 0], [edge, spring, z]], dark)
  }
  const arc = (i, spread, depth) => {
    const a = Math.PI * i / n
    return [x + Math.cos(a) * (w + spread), spring + Math.sin(a) * (rise + spread), depth]
  }
  for (let i = 0; i < n; i++) {
    const a = arc(i, 0, 0), b = arc(i + 1, 0, 0)
    face([a, b, [b[0], 6.55, 0], [a[0], 6.55, 0]], brick)
    face([a, b, arc(i + 1, 0, z), arc(i, 0, z)], dark)
    face([[x, spring, z], arc(i, 0, z), arc(i + 1, 0, z)], fill, portal ? 0 : 9.375)
    const ring = (l, r, inner, outer, depth, color) =>
      face([arc(l, inner, depth), arc(r, inner, depth), arc(r, outer, depth), arc(l, outer, depth)], color)
    const extent = portal ? 0.194 : 0.131
    ring(i, i + 1, 0, extent + 0.015, 0.026, joint)
    ring(i + 0.065, i + 0.935, 0, extent, 0.043, i === (n - 1) / 2 ? cap : i % 3 ? brick : 0x783725)
    if (portal) {
      face([[x, spring, -0.114], arc(i, -0.41, -0.114), arc(i + 1, -0.41, -0.114)], 0x626561, 9.375)
      ring(i, i + 1, -0.427, -0.38, -0.07, iron)
    } else ring(i, i + 1, -0.054, 0, -0.074, iron)
  }
}

function readingRoom(f, x) {
  const { box } = f, w = 0.76
  wall(f, x - w, -0.67, x + w, 0.16)
  box(x - w, 0.12, -0.15, x + w, 0.17, 0.022, stone)
  panel(f, x - w, 0.16, x + w, 1.51, -0.12, 0x2c2826)
  for (const e of [x - w, x + w - 0.04]) box(e, 0.16, -0.123, e + 0.04, 1.51, 0.01, dark)
  for (let i = -6; i <= 6; i++) {
    const a = x + i * 0.113
    panel(f, a - 0.018, 0.16, a + 0.018, 1.51, 0.026, iron)
  }
  panel(f, x - w, 0.79, x + w, 0.846, 0.043, iron)
  box(x - w, 1.5, -0.15, x + w, 2.8, 0.052, stone)
  box(x - w - 0.04, 2.72, -0.19, x + w + 0.04, 2.85, 0.14, cap)
  arch(f, x, 2.85, 5.45, w, false)
  for (const edge of [x - w, x + w - 0.053, x - 0.027]) {
    box(edge, 2.85, -0.18, edge + 0.053, edge === x - 0.027 ? 6.23 : 5.46, -0.081, 0x756e60)
  }
  for (const y of [2.86, 4.13, 5.41]) box(x - w, y, -0.18, x + w, y + 0.067, -0.063, 0x716b60)
  // Fine grille behind the heavy meeting rails.
  for (let i = -5; i <= 5; i++) {
    const s = i * 0.13, t = 5.45 + 0.74 * Math.sqrt(1 - (s / 0.76) ** 2)
    panel(f, x + s, 2.86, x + s + 0.014, t, -0.133, 0x666764)
  }
}

function entrance(f) {
  const { box, face } = f, x = centre
  wall(f, x - 1.12, -0.67, x + 1.12, 1.98)
  arch(f, x, 1.98, 4.87, 1.12, true)
  box(x - 0.026, 4.87, -0.117, x + 0.026, 5.805, -0.063, iron)
  box(x - 1.12, 4.65, -0.18, x + 1.12, 4.88, 0.052, green)
  box(x - 1.18, 4.84, -0.18, x + 1.18, 4.907, 0.109, 0x11302c)
  lettering(f, '4100', x, 4.68, 0.069, 0.42, 0.126, cap, 0.84, 0)
  for (const side of [-1, 1]) {
    const a = x + side * 0.36, post = x + side * 0.762, lamp = x + side * 1.45
    box(a - 0.352, 1.98, -0.17, a + 0.352, 4.32, -0.096, green)
    panel(f, a - 0.294, 2.965, a + 0.294, 4.218, -0.082, 0x46605a, 9.375)
    for (let i = -3; i <= 3; i++) panel(f, a + i * 0.083, 2.966, a + i * 0.083 + 0.015, 4.217, -0.06, iron)
    panel(f, a - 0.272, 2.134, a + 0.272, 2.856, -0.077, 0x12332b)
    panel(f, a - 0.233, 2.18, a + 0.233, 2.811, -0.061, green)
    const pull = x + side * 0.082
    box(pull - 0.023, 2.953, -0.09, pull + 0.023, 3.187, 0.024, 0xd9ac55)
    box(post - 0.041, 1.98, -0.162, post + 0.041, 4.3, -0.01, cap)
    box(lamp - 0.064, 4.145, 0, lamp + 0.064, 4.25, 0.29, iron)
    box(lamp - 0.109, 4.207, 0.196, lamp + 0.109, 4.61, 0.394, 0xb59f78)
    for (const s of [-0.128, 0.103]) box(lamp + s, 4.19, 0.171, lamp + s + 0.025, 4.61, 0.408, iron)
    box(lamp - 0.153, 4.61, 0.138, lamp + 0.153, 4.682, 0.456, iron)
    face([[lamp - 0.15, 4.67, 0.45], [lamp + 0.15, 4.67, 0.45], [lamp, 4.85, 0.289]], iron)
    const pier = x + side * 2.63
    box(pier - 0.24, 1.48, -0.09, pier + 0.24, 6.63, 0.085, stone)
  }
  // Lettered frieze and paired raking cornices.
  box(x - 2.93, 6.55, -0.1, x + 2.93, 7.21, 0.143, stone)
  lettering(f, 'THE NEW YORK PUBLIC LIBRARY', x, 6.79, 0.156, 5.12, 0.202, 0x8e7861, 0.8, 0)
  face([[x - 2.95, 7.21, 0.152], [x + 2.95, 7.21, 0.152], [x, 8.855, 0.152]], brick)
  for (const side of [-1, 1]) {
    const edge = x + side * 3.018
    for (const [offset, thickness, z, c] of [[-0.14, 0.14, 0.31, stone], [0, 0.079, 0.406, cap]]) {
      const low = 7.272 + offset, high = 8.89 + offset
      face([[x, high, z], [edge, low, z], [edge, low + thickness, z], [x, high + thickness, z]], c)
      for (const y of [0, thickness]) {
        face([[x, high + y, z], [edge, low + y, z], [edge, low + y, -0.16], [x, high + y, -0.16]], c, 0, y ? 1 : 0.63)
      }
    }
  }
  face([[x - 1.32, 8.22, -0.153], [x + 1.32, 8.22, -0.153], [x, 8.86, -0.153]], brick)
  box(x - 3.03, 7.156, -0.15, x + 3.03, 7.252, 0.336, cap)
  const round = (i, r, z) => [x + r * Math.sin(i * Math.PI / 16), 7.95 + r * Math.cos(i * Math.PI / 16), z]
  for (let i = 0; i < 32; i++) {
    face([[x, 7.95, 0.216], round(i, 0.23, 0.216), round(i + 1, 0.23, 0.216)], cap)
    face([round(i, 0.23, 0.212), round(i, 0.324, 0.173), round(i + 1, 0.324, 0.173), round(i + 1, 0.23, 0.212)], i % 2 ? joint : brick)
  }
  for (const side of [-1, 1]) {
    const a = x + side * 0.157
    face([[x, 7.85, 0.239], [a, 7.88, 0.239], [a, 8.05, 0.239], [x, 8.02, 0.239]], 0xad987f)
  }
  panel(f, x - 0.013, 7.85, x + 0.013, 8.025, 0.248, dark)
}

function steps({ face, box }) {
  const x = centre, run = 0.292
  box(x - 1.44, -0.39, -0.18, x + 1.44, 1.98, 1.06, stone)
  for (let i = 0; i < 11; i++) {
    const y = 1.815 - 0.165 * i, z = 1.06 + i * run
    box(x - 1.44, -0.39, z, x + 1.44, y, z + run, stone)
    box(x - 1.44, y - 0.04, z + run, x + 1.44, y, z + run + 0.018, cap)
  }
  for (const s of [x - 1.369, x + 1.369]) {
    for (let i = 0; i <= 22; i++) {
      const y = 1.98 - 0.0825 * i, z = 1.06 + run * i / 2
      box(s - 0.019, y - 0.165, z - 0.019, s + 0.019, y + 0.92, z + 0.019, iron)
    }
    box(s - 0.034, 2.842, 0.03, s + 0.034, 2.92, 1.06, iron)
    for (const a of [s - 0.034, s + 0.034]) {
      face([[a, 2.842, 1.06], [a, 2.92, 1.06], [a, 1.105, 4.272], [a, 1.027, 4.272]], iron)
    }
    face([[s - 0.034, 2.92, 1.06], [s + 0.034, 2.92, 1.06], [s + 0.034, 1.105, 4.272], [s - 0.034, 1.105, 4.272]], iron)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  roof(f, ring)
  let last = 0
  for (const x of [...bays.slice(0, 3), centre, ...bays.slice(3)]) {
    const w = x === centre ? 1.12 : 0.76
    wall(f, last, -0.67, x - w, 6.55)
    if (x === centre) entrance(f)
    else readingRoom(f, x)
    last = x + w
  }
  wall(f, last, -0.67, f.length, 6.55)
  wall(f, 0, 6.55, f.length, 8.14)
  for (let i = 0; i < ring.length; i++) {
    const side = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.68)
    const w = side.length
    if (i) panel(side, 0, -0.67, w, 8.14, 0, brick)
    if (i < 2 || i === ring.length - 1) {
      side.box(0, 1.5, -0.022, w, 1.75, 0.086, stone)
      side.box(0, 1.75, -0.022, w, 1.806, 0.122, cap)
      side.box(0, 6.55, -0.025, w, 6.612, 0.112, cap)
      side.box(0, 6.612, -0.025, w, 7.013, 0.067, stone)
      side.box(0, 7.013, -0.025, w, 7.108, 0.12, 0x786351)
      side.box(0, 7.108, -0.025, w, 7.209, 0.221, cap)
    }
    side.box(0, 7.36, -0.22, w, 8.14, -0.013, brick)
    side.box(0, 8.14, -0.27, w, 8.24, 0.062, stone)
  }
  steps(f)
}
