import earcut from 'earcut'
import { sashFrame } from '../../kit/sash.js'
import { turned } from '../../kit/profiles.js'
import { trimBands } from '../../kit/trim.js'
import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { lettering } from '../../lettering.js'
import { frontPlan } from '../../kit/plan.js'

function roof(f, ring) {
  const outline = frontPlan(ring)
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

const brick = 0x994e3d, faceBrick = 0x90493e, joint = 0xd4ad93, stone = 0xd3bea1, cap = 0xe2d4bc
const green = 0x184137, edgeGreen = 0x2b594b, deepGreen = 0x0e2b25
const iron = 0x373330, dark = 0x422f2c
const centre = 15.87
const bays = [3.17, 7.04, 10.94, 20.91, 24.72, 28.6]

function wall(f, l, b, r, t) {
  panel(f, l, b, r, t, 0, faceBrick, brickFace)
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
    face([a, b, [b[0], 6.55, 0], [a[0], 6.55, 0]], faceBrick, brickFace)
    face([a, b, arc(i + 1, 0, z), arc(i, 0, z)], dark)
    face([[x, spring, z], arc(i, 0, z), arc(i + 1, 0, z)], fill, portal ? 0 : 9.375)
    const ring = (l, r, inner, outer, depth, color) =>
      face([arc(l, inner, depth), arc(r, inner, depth), arc(r, outer, depth), arc(l, outer, depth)], color)
    const extent = portal ? 0.194 : 0.131
    ring(i, i + 1, 0, extent + 0.015, 0.026, joint)
    ring(i + 0.065, i + 0.935, 0, extent, 0.043, i === (n - 1) / 2 ? cap : i % 3 ? brick : 0x783725)
    if (portal) {
      face([[x, spring, -0.114], arc(i, -0.41, -0.114), arc(i + 1, -0.41, -0.114)], 0x626561, 9.375)
      // Moulded green casing between the divided fanlight and brick head.
      ring(i, i + 1, -0.427, -0.37, -0.066, edgeGreen)
      ring(i, i + 1, -0.37, -0.075, -0.087, green)
      for (const [offset, depth] of [[-0.37, -0.066], [-0.075, -0.04]]) {
        face([arc(i, offset, depth), arc(i + 1, offset, depth),
          arc(i + 1, offset, -0.087), arc(i, offset, -0.087)], deepGreen)
      }
      ring(i, i + 1, -0.075, 0, -0.04, deepGreen)
      face([arc(i, -0.427, -0.066), arc(i + 1, -0.427, -0.066),
        arc(i + 1, -0.427, -0.114), arc(i, -0.427, -0.114)], deepGreen)
    } else ring(i, i + 1, -0.054, 0, -0.074, 0x897f6e)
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
  // The mesh screen reads as a dark field; resolve the larger metal T-bars.
  sashFrame(f, x - w, 2.85, x + w, 5.46, {
    stiles: [0.053, -0.18, -0.081, 0x897f6e], rails: [0.067, -0.18, -0.063, 0x897f6e],
    at: [2.86, 4.13, 5.41],
  })
  box(x - 0.027, 2.85, -0.18, x + 0.027, 6.23, -0.081, 0x998f80)
}

function doorLeaf(f, side) {
  const a = centre + side * 0.36, post = centre + side * 0.762
  const jamb = centre + side * 0.954
  f.box(a - 0.352, 1.98, -0.17, a + 0.352, 4.16, -0.096, green)
  panel(f, a - 0.26, 3, a + 0.26, 4.04, -0.082, 0x4a524e, 9.375)
  sashFrame(f, a - 0.294, 2.966, a + 0.294, 4.074, {
    stiles: [0.034, -0.1, -0.046, edgeGreen], rails: [0.034, -0.1, -0.046, edgeGreen],
    at: [2.966, 4.04], inset: 0.034,
  })
  panel(f, a - 0.272, 2.134, a + 0.272, 2.91, -0.077, deepGreen)
  f.box(a - 0.233, 2.18, -0.08, a + 0.233, 2.865, -0.048, green)
  const pull = centre + side * 0.082
  f.box(pull - 0.023, 2.953, -0.09, pull + 0.023, 3.187, 0.024, 0xd9ac55)
  f.box(post - 0.041, 1.98, -0.162, post + 0.041, 4.16, -0.01, cap)
  // The green side posts step forward of the narrow pale door stops.
  trimBands(f, jamb - 0.135, jamb + 0.135, [
    [1.98, 2.53, 0.014, -0.18, 0.062, green],
    [2.53, 2.59, 0.028, -0.18, 0.09, edgeGreen],
    [2.59, 4.32, 0, -0.18, 0.024, green],
    [4.32, 4.41, 0.02, -0.18, 0.064, deepGreen],
    [4.41, 4.48, 0.056, -0.18, 0.115, edgeGreen],
    [4.48, 4.84, 0.04, -0.18, 0.083, green],
  ])
}

function lantern(f, x) {
  const z = 0.295
  f.box(x - 0.064, 4.145, 0, x + 0.064, 4.25, z, iron)
  const metal = profile => turned(f, x, z, { profile, color: iron, segments: 8 })
  metal([[4.07, 0.022], [4.17, 0.101], [4.25, 0.085], [4.34, 0.154]])
  turned(f, x, z, { profile: [[4.34, 0.141], [4.66, 0.141]], color: 0x847661, segments: 8 })
  for (const s of [-0.127, 0, 0.127]) {
    const d = s ? z : z + 0.136
    f.box(x + s - 0.018, 4.32, d - 0.024, x + s + 0.018, 4.68, d + 0.024, iron)
  }
  metal([[4.66, 0.14], [4.68, 0.182], [4.73, 0.182], [4.89, 0.018]])
}

// Clip each inner rake to the top of the frieze. Both slopes share the ridge.
function pediment(f) {
  const slope = 1.618 / 3.018
  const profile = [
    [8.51, 0.152, 0x8b7862], [8.65, 0.263, stone], [8.73, 0.263, 0x69594b],
    [8.73, 0.34, cap], [8.79, 0.34, 0x826e59], [8.89, 0.375, stone],
    [8.89, 0.406, cap], [8.969, 0.406, stone], [8.969, -0.16],
  ]
  for (const side of [-1, 1]) {
    const end = ([y, z]) => {
      const run = Math.min(3.018, (y - 7.23) / slope)
      return [centre + side * run, y - run * slope, z]
    }
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i - 1], b = profile[i]
      f.face([[centre, a[0], a[1]], end(a), end(b), [centre, b[0], b[1]]], a[2])
    }
  }
}

function entrance(f) {
  const { box, face } = f, x = centre
  wall(f, x - 1.12, -0.67, x + 1.12, 1.98)
  arch(f, x, 1.98, 4.87, 1.12, true)
  box(x - 0.026, 4.87, -0.117, x + 0.026, 5.805, -0.063, iron)
  trimBands(f, x - 0.82, x + 0.82, [
    [4.16, 4.34, 0, -0.18, 0.004, green],
    [4.34, 4.41, 0.01, -0.18, 0.05, edgeGreen],
    [4.41, 4.5, 0, -0.18, 0.012, deepGreen],
    [4.5, 4.56, 0, -0.18, 0.064, edgeGreen],
    [4.56, 4.84, 0, -0.18, 0.052, deepGreen],
  ])
  box(x - 1.18, 4.84, -0.18, x + 1.18, 4.907, 0.109, 0x11302c)
  lettering(f, '4100', x, 4.68, 0.069, 0.42, 0.126, cap, 0.84, 0)
  for (const side of [-1, 1]) {
    doorLeaf(f, side)
    lantern(f, x + side * 1.55)
    const impost = x + side * 1.29
    box(impost - 0.17, 4.66, -0.02, impost + 0.17, 4.88, 0.043, stone)
    const pier = x + side * 2.63
    box(pier - 0.24, 1.48, -0.09, pier + 0.24, 6.63, 0.085, stone)
  }
  // Lettered frieze and paired raking cornices.
  box(x - 2.93, 6.55, -0.1, x + 2.93, 7.21, 0.143, stone)
  lettering(f, 'THE NEW YORK PUBLIC LIBRARY', x, 6.79, 0.156, 5.12, 0.202, 0x8e7861, 0.8, 0)
  face([[x - 2.95, 7.21, 0.152], [x + 2.95, 7.21, 0.152], [x, 8.855, 0.152]], faceBrick, brickFace)
  pediment(f)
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
