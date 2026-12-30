import { rowFrame } from '../../row-frame.js'
import { frontPlan } from '../../kit/plan.js'
import { panel } from '../../kit/panel.js'
import { curtainGrid } from '../../kit/curtain.js'

const grade = -0.68
const base = -0.24
const paint = [0xd6d3c9, 0xd3d1c8, 0xd4d2ca, 0xd6d4cc, 0xd2d0c7]
const seam = 0xc4c1b8
const reveal = 0x96938a
const metal = 0x292b2a
const paleMetal = 0xa5a69f
const glass = 9.375
const recess = -0.19
const mix = (a, b, t) => a + (b - a) * t

// The roof section is taken normal to the frontage, not along the party walls.
function shell(f, plan, fit) {
  const [a, b, c, d] = plan
  const sideAt = (front, rear, depth) => [mix(front[0], rear[0], depth / -rear[1]), -depth]
  const rimDepth = 0.19
  const westRim = sideAt(a, d, rimDepth)
  const eastRim = sideAt(b, c, rimDepth)
  const westBreak = sideAt(a, d, fit.breakDepth)
  const eastBreak = sideAt(b, c, fit.breakDepth)
  const deck = ([, z]) => fit.plane[0] - fit.plane[1] * z
  const top = fit.height, low = fit.rearHeight
  const p = ([x, z], y) => [x, y, z]
  const constant = y => () => y
  const wall = (i, j, bottom, height, color) => f.face([
    p(i, bottom(i)), p(j, bottom(j)), p(j, height(j)), p(i, height(i)),
  ], color)
  const roof = (points, height, color, kind) =>
    f.face(points.map(q => p(q, height(q))), color, kind)

  roof([a, d, c, b], constant(base), 0x888681, 0)
  roof([a, b, eastRim, westRim], constant(top), 0xa5a49d, 0)
  roof([westRim, eastRim, eastBreak, westBreak], deck, 0x777773, 5)
  roof([westBreak, eastBreak, c, d], constant(low), 0x80807a, 5)
  wall(eastRim, westRim, deck, constant(top), 0xa6a49b)
  wall(eastBreak, westBreak, constant(low), deck, 0xa7a69d)
  wall(b, eastRim, constant(base), constant(top), 0xadaba2)
  wall(eastRim, eastBreak, constant(base), deck, 0xadaba2)
  wall(eastBreak, c, constant(base), constant(low), 0xadaba2)
  wall(c, d, constant(base), constant(low), 0xa5a49b)
  wall(d, westBreak, constant(base), constant(low), 0x9d9e97)

  // Fine horizontal construction joints continue around the visible west corner.
  const westFace = (lo, hi, ceiling) => {
    let bottom = base
    for (const y of [1.36, 3.04, 4.98, 6.72, 8.59, 10.31, 11.57]) {
      if (y + 0.01 >= Math.min(ceiling(lo), ceiling(hi))) break
      wall(hi, lo, constant(bottom), constant(y - 0.009), 0xa5a69f)
      wall(hi, lo, constant(y - 0.009), constant(y + 0.009), 0x989991)
      bottom = y + 0.009
    }
    wall(hi, lo, constant(bottom), ceiling, 0xa5a69f)
  }
  westFace(a, westRim, constant(top - 0.046))
  wall(westRim, a, constant(top - 0.046), constant(top), 0xbab9b1)
  westFace(westRim, westBreak, deck)
}

function facade(f, width, top, openings) {
  const xs = [0.56, 2.07, 3.27, 4.82]
  const ys = [1.36, 3.04, 4.98, 6.72, 8.59, 10.31, 11.57]
  const edges = (min, max, joints, ends) => [...new Set([
    min, max, ...ends, ...joints.flatMap(v => [v - 0.007, v + 0.007]),
  ])].sort((a, b) => a - b)
  const xx = edges(0, width, xs, openings.flatMap(([l, , r]) => [l, r]))
  const yy = edges(base, top - 0.046, ys, openings.flatMap(([, h, , y]) => [y, h]))
  for (let i = 1; i < xx.length; i++) {
    const l = xx[i - 1], r = xx[i], x = (l + r) / 2
    for (let j = 1; j < yy.length; j++) {
      const b = yy[j - 1], t = yy[j], y = (b + t) / 2
      if (openings.some(([a, h, c, d]) => a < x && x < c && d < y && y < h)) continue
      const joint = xs.some(v => Math.abs(v - x) < 0.007) || ys.some(v => Math.abs(v - y) < 0.007)
      const col = xs.filter(v => v < x).length, row = ys.filter(v => v < y).length
      panel(f, l, b, r, t, 0, joint ? seam : paint[(col + row * 3) % paint.length])
    }
  }
  panel(f, 0, top - 0.046, width, top, 0, 0xbdbdb4)
  for (const [l, h, r, b] of openings) {
    const a = [l, b, 0], c = [r, b, 0], d = [r, h, 0], e = [l, h, 0]
    const back = ([x, y]) => [x, y, recess]
    f.face([a, back(a), back(e), e], reveal)
    f.face([c, d, back(d), back(c)], 0xb4b1a6)
    f.face([a, c, back(c), back(a)], 0xb9b5aa)
    f.face([e, back(e), back(d), d], 0x797972)
  }
}

function sash(f, opening, { divisions, rail, color, ribbon = false }) {
  const [l, h, r, b] = opening
  const bays = [l, ...divisions.map(t => mix(l, r, t)), r]
  const bar = (y, half, back, front) => f.box(l, y - half, back, r, y + half, front, metal)
  curtainGrid(f, {
    bays, levels: ribbon ? [h] : [rail, h], bottom: b, z: recess,
    glass: (i, row) => color[(i + row) % color.length],
    rail: (y, row) => {
      const head = ribbon || row === 1
      bar(head ? y - 0.028 : y, head ? 0.028 : 0.026, -0.17, -0.11)
    },
    mullion: { half: i => i === 0 || i === bays.length - 1 ? 0.034 : ribbon ? 0.021 : 0.026,
      back: 0.013, front: 0.068, color: metal },
  })
  bar(b + 0.027, 0.027, -0.17, -0.10)
  f.box(l - 0.047, b - 0.054, -0.13, r + 0.051, b - 0.006,
    ribbon ? 0.087 : 0.137, ribbon ? 0xb1b1aa : 0xd2cfc0)
}

// The folds are in the recess behind the leading frame, with slight gaps at the glass.
function pleats(f, l, r, b, h, colors, reverse = false) {
  const count = 10
  const edge = i => {
    const t = i / count
    const x = mix(l, r, t)
    const sweep = (reverse ? -1 : 1) * (0.022 + Math.sin(t * 3.6) * 0.035)
    const z = i % 2 ? -0.145 : -0.174
    return [[x + sweep, b + 0.013 * Math.sin(i * 2), z], [x, h, z]]
  }
  let [a, d] = edge(0)
  for (let i = 1; i <= count; i++) {
    const [c, e] = edge(i)
    f.face([a, c, e, d], colors[(i - 1) % colors.length])
    a = c
    d = e
  }
}

function airUnit(f, l, y, width, projection, brackets) {
  const r = l + width, h = y + 0.345
  f.box(l, y, -0.16, r, h, projection, 0x9d9e95)
  f.box(l + 0.032, y + 0.043, projection, r - 0.032, h - 0.034, projection + 0.008, 0x353937)
  for (let i = 0; i < 10; i++) {
    const yy = y + 0.057 + 0.023 * i
    panel(f, l + 0.046, yy, r - 0.047, yy + 0.007, projection + 0.012, 0x626762)
  }
  f.box(l + 0.039, y + 0.03, -0.10, r - 0.041, y + 0.064, projection + 0.025, paleMetal)
  for (let i = 0; i < 8; i++) {
    const z = 0.075 + i * (projection - 0.105) / 8
    f.face([[l - 0.003, y + 0.078, z], [l - 0.003, y + 0.078, z + 0.013],
      [l - 0.003, h - 0.061, z + 0.013], [l - 0.003, h - 0.061, z]], 0x525754)
  }
  if (!brackets) return
  for (const x of [l + 0.12, r - 0.12]) {
    f.box(x - 0.038, y - 0.40, 0, x + 0.038, y - 0.22, 0.030, metal)
    f.box(x - 0.026, y - 0.039, -0.01, x + 0.026, y + 0.006, projection - 0.017, metal)
    for (const side of [-1, 1]) {
      const a = x + side * 0.018
      const beam = [[a, y - 0.366, 0.022], [a, y - 0.323, 0.022],
        [a, y - 0.027, projection - 0.086], [a, y - 0.068, projection - 0.086]]
      f.face(side === -1 ? beam : beam.reverse(), 0x494b46)
    }
  }
}

function shade(f, l, r, top, out, edge, soffit) {
  f.box(l + 0.014, top - 0.125, -0.023, r - 0.014, top - 0.036, out - 0.021, soffit)
  f.box(l, top - 0.11, out - 0.023, r, top, out, edge)
  f.box(l, top - 0.11, 0, l + 0.018, top, out - 0.023, edge)
  f.box(r - 0.018, top - 0.11, 0, r, top, out - 0.023, edge)
  f.box(l, top - 0.035, -0.025, r, top, out - 0.023, edge)
}

function plaque(f) {
  f.box(0.283, 1.73, 0, 0.575, 1.896, 0.027, 0xa6a49a)
  const digits = [
    ['110', '001', '010', '100', '111'],
    ['010', '101', '101', '101', '010'],
    ['010', '101', '011', '001', '010'],
  ]
  for (const [i, digit] of digits.entries()) {
    for (const [j, row] of digit.entries()) {
      for (let k = 0; k < row.length; k++) {
        if (row[k] === '0') continue
        const x = 0.324 + 0.074 * i + 0.017 * k, y = 1.852 - 0.019 * j
        panel(f, x, y - 0.020, x + 0.018, y, 0.031, 0x232521)
      }
    }
  }
}

function entry(f, [l, h, r, b]) {
  panel(f, l, b, r, h, recess, 0x232723)
  f.box(l, b, recess, l + 0.064, h, -0.104, metal)
  f.box(r - 0.063, b, recess, r, h, -0.104, metal)
  f.box(l + 0.064, h - 0.058, recess, r - 0.063, h, -0.105, metal)
  panel(f, l + 0.069, b + 0.064, r - 0.067, h - 0.064, -0.177, 0x212625)
  f.box(r - 0.16, 0.91, -0.177, r - 0.135, 1.103, -0.134, 0x6e726a)
  f.box(l + 0.009, 0, -0.19, r - 0.009, b + 0.006, 0.085, 0x918f88)
  plaque(f)
  shade(f, 0.036, 3.42, 3.04, 0.62, 0x343735, 0x777974)
  for (const x of [0.30, 1.31, 2.75]) {
    f.box(x, 2.872, 0.265, x + 0.10, 2.919, 0.37, metal)
    f.box(x + 0.022, 2.868, 0.286, x + 0.078, 2.875, 0.344, 0x8c897b)
  }
  // Small visible wall and canopy fittings; exact type is not legible.
  f.box(0.12, 4.39, 0, 0.27, 4.51, 0.033, 0x777970)
  f.box(0.16, 4.405, 0.031, 0.234, 4.464, 0.162, 0x646862)
  f.box(0.109, 4.396, 0.156, 0.222, 4.474, 0.25, 0x424644)
  f.box(4.10, 3.11, 0, 4.25, 3.18, 0.15, 0x888982)
  f.face([[4.12, 3.115, 0.165], [4.24, 3.115, 0.165],
    [4.24, 3.35, 0.047], [4.12, 3.35, 0.047]], 0xbabcb3)
}

function shrub(f) {
  // The photograph hides the threshold. Leave room to pass behind the planter.
  f.box(0.59, 0, 1.05, 2.23, 0.53, 1.82, 0xb1aea2)
  f.box(0.59, 0.53, 1.05, 2.23, 0.69, 1.82, 0x3f4440)
  f.box(0.55, 0.69, 1.023, 2.27, 0.76, 1.85, 0x383e39)
  f.box(0.644, 0.76, 1.094, 2.179, 0.778, 1.761, 0x454233)
  const foliage = [0x30452f, 0x405438, 0x465d37, 0x566c3c, 0x395635, 0x676e40]
  // Small varied clumps share the planter as a continuous base.
  for (const [id, [cx, cy, cz, span, rise]] of [
    [0.81, 0.96, 0.98, 0.23, 0.22], [1.11, 1.05, 0.97, 0.32, 0.31],
    [1.47, 1.15, 0.99, 0.34, 0.36], [1.78, 1.07, 0.94, 0.30, 0.27],
    [2.03, 0.96, 1.03, 0.21, 0.20],
  ].entries()) {
    for (let i = 0; i < 48; i++) {
      const t = 1 - 2 * (i + 0.5) / 48, a = i * 2.39996 + id * 1.4
      const w = Math.sqrt(1 - t * t), size = 0.052 + (i % 4) * 0.011
      const x = cx + span * w * Math.cos(a), y = cy + rise * t, z = cz + 0.45 + 0.25 * w * Math.sin(a)
      const dx = Math.sin(i * 3.1) * size, dy = Math.cos(i * 3.1) * size
      const u = [x - dx, y - dy, z - 0.023], v = [x + dx, y + dy, z + 0.017]
      const left = [x - dy * 0.53, y + dx * 0.53, z], right = [x + dy * 0.53, y - dx * 0.53, z]
      const mid = [x, y, z + 0.036]
      f.face([u, left, mid], foliage[(i + id) % foliage.length])
      f.face([left, v, mid], foliage[(i + id) % foliage.length])
      f.face([v, right, mid], foliage[(i + id + 2) % foliage.length])
      f.face([right, u, mid], foliage[(i + id + 2) % foliage.length])
    }
  }
}

function railing(f) {
  const l = 2.38, r = 4.91, z = 1.14, iron = 0x303330
  for (const y of [0.20, 0.91]) f.box(l, y, z, r, y + 0.039, z + 0.039, iron)
  const count = 14
  for (let i = 0; i <= count; i++) {
    const x = mix(l + 0.02, r - 0.02, i / count)
    const half = i % 7 ? 0.012 : 0.026
    f.box(x - half, i % 7 ? 0.20 : 0, z - 0.011, x + half, 1.024, z + 0.047, iron)
    f.face([[x - half, 1.024, z + 0.047], [x + half, 1.024, z + 0.047],
      [x, 1.071, z + 0.023]], iron)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], grade)
  const openings = fit.openingBounds.map(([l, h, r, b]) => [l, h, r, b ?? 0.045])
  const [door, squareL, squareR, tallL, tallR, strip] = openings
  shell(f, frontPlan(ring), fit)
  facade(f, f.length, fit.height, openings)
  entry(f, door)
  shrub(f)
  railing(f)

  sash(f, squareL, { divisions: [0.30, 0.65], rail: 4.57, color: [0x293332, 0x353e3a] })
  sash(f, squareR, { divisions: [0.35, 0.68], rail: 4.31, color: [0x3a4543, 0x2f3938] })
  pleats(f, 1.13, 1.52, 4.17, 4.55, [0xbab7a9, 0xa39f92, 0xb1ac9f])
  pleats(f, 1.55, 1.87, 4.17, 4.55, [0xa9a89c, 0x8d8e86, 0xa5a69b], true)
  pleats(f, 3.44, 4.36, 3.72, 4.28, [0xa9a69b, 0x74766f, 0x99978e])

  sash(f, tallL, { divisions: [0.56], rail: 8.15, color: [0x363f3d, 0x4b5048] })
  sash(f, tallR, { divisions: [0.49], rail: 8.21, color: [0x333b39, 0x414841] })
  pleats(f, 0.80, 1.33, 6.93, 8.11, [0x88867b, 0x646760, 0x76756c])
  pleats(f, 3.58, 3.91, 6.91, 8.17, [0x8b887d, 0x61645d, 0x77796d], true)
  pleats(f, 4.08, 4.51, 6.91, 8.17, [0x72746b, 0x5c6059, 0x898a7d])
  airUnit(f, 0.98, 6.86, 0.69, 0.36, false)

  sash(f, strip, { divisions: [0.08, 0.17, 0.28, 0.43, 0.55, 0.70, 0.82, 0.93],
    color: [0x313e3d, 0x303938, 0x434945, 0x35413f], ribbon: true })
  shade(f, 0.67, 4.76, 11.56, 0.54, 0xa5a79e, 0x777970)
  airUnit(f, 2.00, 10.14, 0.70, 0.48, true)
}
