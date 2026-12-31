import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'
import { lettering } from '../../lettering.js'

// Saratoga Library. The street edge turns twice on either side of the door.
const brick = 0x834e3f, brown = 0x483332, frame = 0x584139, stone = 0xc7ad90
const edge = 0xe0c9aa, base = 0x937b68, shadow = 0x382829, iron = 0x303131

function windowHead({ box, face }, x) {
  // The tablet sits in front of the string course and reaches the dentil band.
  box(x - 0.83, 6.11, -0.012, x + 0.83, 6.66, 0.18, stone)
  for (const i of [-1, 0, 1]) {
    const z = i ? 0.123 : 0.165
    const key = (offset, y, width) => [x + (i + offset) * width, y, z]
    const l = key(-0.48, 5.68, 0.21), r = key(0.48, 5.68, 0.21)
    const a = key(-0.48, 6.11, 0.26), b = key(0.48, 6.11, 0.26)
    face([l, r, b, a], i ? stone : edge)
    // Close both splays and the underside against the brick and lintel.
    for (const [p, q, light] of [[a, l, 0.74], [l, r, 0.56], [r, b, 0.83]])
      face([p, q, [q[0], q[1], 0], [p[0], p[1], 0]], stone, 0, light)
  }
}

function sash(f, x, lit) {
  const l = x - 0.953, r = x + 0.953
  const glass = lit ? 0x928d81 : 0x626564, kind = lit ? 9.25 : 9.375
  // The transom is a single light. Its heavy rail caps the central mullion.
  panel(f, l, 4.99, r, 5.62, -0.193, 0x51595d, kind)
  panel(f, l, 3.94, r, 4.99, -0.151, glass, kind)
  panel(f, l, 2.854, r, 3.94, -0.208, glass, kind)
  sashFrame(f, l, 2.854, r, 5.63, {
    stiles: [0.102, -0.215, -0.096, frame],
    rails: [0.104, -0.214, -0.11, frame], at: [2.854, 5.526], inset: 0.102,
  })
  f.box(l, 4.9, -0.212, r, 5.08, -0.069, frame)
  f.box(x - 0.087, 2.958, -0.215, x + 0.087, 4.9, -0.096, frame)
  // Each lower sash sits behind its own meeting rail and narrow inner stiles.
  for (const [left, right] of [[l + 0.102, x - 0.087], [x + 0.087, r - 0.102]]) {
    sashFrame(f, left, 2.958, right, 3.9, {
      stiles: [0.042, -0.212, -0.16, base],
      rails: [0.079, -0.212, -0.084, frame], at: [3.9],
    })
  }
  trimBands(f, l, r, [
    [2.615, 2.704, 0.072, 0.079, 0.137, base],
    [2.704, 2.854, 0.14, -0.22, 0.209, edge],
    [5.613, 5.68, 0.04, -0.22, 0.035, brown],
  ])
  windowHead(f, x)
}

function portal(f) {
  const { box, face, length: w } = f, x = w / 2 - 0.21, l = x - 1.197, r = x + 1.197
  box(l, 1.102, -0.43, r, 5.61, -0.325, 0x84312b)
  for (const t of [x - 0.535, x + 0.535]) {
    panel(f, t - 0.452, 1.46, t + 0.452, 3.453, -0.312, 0x313434, 9.375)
    box(t - 0.493, 1.16, -0.337, t + 0.493, 1.418, -0.293, 0xb88b54)
    const p = t < x ? x - 0.129 : x + 0.129
    box(p - 0.023, 1.967, -0.315, p + 0.023, 2.351, -0.212, 0xd1a363)
  }
  box(l, 3.662, -0.344, r, 3.912, -0.126, 0x6f2e24)
  box(l - 0.017, 3.918, -0.44, r + 0.017, 5.61, -0.092, 0x294344)
  lettering(f, 'SARATOGA', x, 4.969, -0.067, 2.059, 0.298, edge, 1, 0)
  lettering(f, 'BRANCH', x, 4.414, -0.067, 1.692, 0.285, edge, 1, 0)
  for (const t of [l - 0.47, r]) {
    box(t, 1.09, -0.435, t + 0.47, 5.874, 0.091, stone)
    for (const u of [0.028, 0.363]) box(t + u, 1.13, 0.085, t + u + 0.075, 5.853, 0.148, edge)
    for (let i = 0; i < 13; i++) {
      const y = 1.56 + 0.32 * i, a = t + 0.235
      face([[a - 0.083, y, 0.094], [a, y - 0.132, 0.094], [a + 0.091, y, 0.094], [a, y + 0.139, 0.094]], base)
    }
  }
  box(l - 0.469, 5.552, -0.336, r + 0.469, 5.966, 0.138, stone)
  box(l - 0.498, 5.859, 0.082, r + 0.498, 5.961, 0.216, edge)
  box(x - 1.23, 6.03, -0.062, x + 1.23, 6.401, 0.126, stone)
  for (const sign of [-1, 1]) {
    face([[x, 5.835, 0.251], [x + sign * 0.423, 6.065, 0.248], [x + sign * 0.535, 6.633, 0.258], [x, 6.713, 0.364]], edge)
    face([[x, 5.971, 0.313], [x + sign * 0.321, 6.142, 0.309], [x + sign * 0.342, 6.461, 0.338], [x, 6.532, 0.409]], stone, 0, sign > 0 ? 1 : 0.85)
  }
  box(x - 1.965, -0.286, -0.487, x + 1.965, 1.122, 1.294, base)
  for (let i = 0; i < 4; i++) {
    const y = 0.989 - 0.146 * i
    box(x - 1.778, -0.23, 1.29 + 0.306 * i, x + 1.778, y, 1.598 + 0.306 * i, stone)
  }
}

// The surveying datum here is the sill course. Grade is 0.44 higher
// in this frame than in the roof frame.
function wing(f, centers, portalWall = false) {
  const { box, length: w } = f
  const end = portalWall ? 1.09 : 2.82
  const holes = portalWall ? [[w / 2 - 1.407, w / 2 + 0.987]] : centers.map(x => [x - 0.953, x + 0.953])
  let left = 0
  for (const [l, r] of [...holes, [w, w]]) {
    box(left, end, -0.279, l, 5.68, 0, brick)
    left = r
  }
  box(0, -0.241, -0.285, w, end, 0, portalWall ? stone : brick)
  box(0, 5.68, -0.285, w, 7.054, 0, brick)
  if (!portalWall) {
    box(0, 2.632, -0.013, w, 2.813, 0.099, stone)
    box(0, -0.057, -0.03, w, 1.278, 0.035, base)
  }
  box(0, 6.035, -0.012, w, 6.178, 0.09, stone)
  box(-0.07, 6.66, -0.031, w + 0.07, 6.771, 0.137, base)
  box(-0.12, 6.937, -0.051, w + 0.12, 7.05, 0.338, stone)
  box(-0.16, 7.05, -0.061, w + 0.16, 7.137, 0.362, edge)
  const n = Math.ceil(w / 0.57)
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * w / n
    box(x - 0.092, 6.754, -0.012, x + 0.092, 6.938, 0.253, stone)
  }
  centers.forEach((x, i) => sash(f, x, i === 1))
  if (portalWall) portal(f)
}

// Trace the accessible approach beside the steps. Only its upper rail
// and the slope toward the corner are legible through the perimeter fence.
function approach({ face, box }) {
  const l = 17.47, r = 28.36, start = 0.681, end = -0.026
  const front = 2.81, back = 1.737
  face([[l, -0.52, front], [r, -0.52, front], [r, end, front], [l, start, front]], base)
  face([[l, start, front], [r, end, front], [r, end, back], [l, start, back]], stone)
  face([[l, -0.52, back], [r, -0.52, back], [r, end, back], [l, start, back]], base)
  for (const z of [front, back]) {
    for (const h of [0.53, 0.968]) {
      face([[l, start+h, z], [r, end+h, z], [r, end+h+0.041, z], [l, start+h+0.041, z]], iron)
    }
    for (let i = 0; i <= 9; i++) {
      const x = l + i * (r - l) / 9, y = start + i * (end - start) / 9
      box(x - 0.026, y - 0.018, z - 0.026, x + 0.026, y + 1.01, z + 0.026, iron)
    }
  }
}

function roofs({ face, box }) {
  const a = [0, 6.52, 0], b = [31.18, 6.52, 0], c = [31.06, 6.52, -12.48], d = [0.16, 6.52, -12.35]
  const l = [6.3, 9.27, -6.28], r = [24.95, 9.27, -6.28], slate = 0x74716e
  face([a, b, r, l], slate)
  face([b, c, r], slate, 0, 0.8)
  face([a, l, d], slate, 0, 0.87)
  face([d, l, r, c], slate, 0, 0.93)
  // The projecting entrance and the cross hip on the west side.
  const p = [12.58, 6.57, 1.58], q = [18.98, 6.57, 1.7], cap = [15.78, 7.18, 1.65]
  face([p, q, cap], 0x915d44)
  const peak = [15.78, 7.18, -1.7]
  face([p, cap, peak, [12.58, 6.57, -1.7]], slate, 0, 0.84)
  face([cap, q, [18.98, 6.57, -1.7], peak], slate)
  const left = [10.73, 6.52, -12.48], right = [21.73, 6.52, -12.48]
  const ridge = [16.28, 8.65, -9.06], back = [16.28, 8.65, -11.32], tip = [16.28, 7.09, -16.1]
  const sw = [10.86, 6.52, -16.12], nw = [21.73, 6.52, -16.1]
  face([left, ridge, back, sw], slate)
  face([right, nw, back, ridge], slate, 0, 0.83)
  face([sw, back, tip], slate, 0, 0.91)
  face([back, nw, tip], slate, 0, 0.9)
  face([sw, tip, nw], brick)
  face([left, right, ridge], brick)
  face([right, nw, [21.73, 5.49, -16.1], [21.73, 5.49, -12.48]], brick)
  face([right, c, [31.06, 5.49, -12.48], [21.73, 5.49, -12.48]], brick)
  box(21.73, 5.342, -16.075, 31.04, 5.49, -12.479, 0x797572)
}

export function draw(m, { ring }) {
  const wall = i => rowFrame(m, ring[i], ring[(i + 1) % ring.length], -1.12)
  wing(wall(0), [2.48, 6.41, 9.52])
  wing(wall(1), [])
  wing(wall(2), [], true)
  wing(wall(3), [])
  wing(wall(4), [2.61, 5.97, 9.18])
  const north = wall(5)
  wing({ ...north, length: 12.48 }, [2.76, 6.76, 10.82])
  north.box(12.48, -0.23, -0.22, north.length, 6.02, 0, brick)
  const west = wall(6)
  west.box(0, -0.23, -0.22, 9.31, 6.02, 0, brick)
  west.box(9.31, -0.23, -0.22, west.length, 7.05, 0, brick)
  for (const i of [7, 8, 9]) {
    const f = wall(i)
    f.box(0, -0.23, -0.23, f.length, 7.055, 0, brick)
  }
  const front = rowFrame(m, ring[0], ring[5], -0.68)
  approach(front)
  roofs(front)
}
