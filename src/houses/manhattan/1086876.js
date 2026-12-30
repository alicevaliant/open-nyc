import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { archHead } from '../../kit/arches.js'
import { corniceBands } from '../../kit/cornice.js'
import { panel } from '../../kit/panel.js'
import { depthPlan } from '../../kit/plan.js'
import { sweptRail } from '../../kit/profiles.js'
import { traceryBar } from '../../kit/rake.js'
import { roundel } from '../../kit/roundels.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'
import { trimBands } from '../../kit/trim.js'
import { dividedLight } from '../../kit/windows.js'

const stone = 0xcac4b3, cap = 0xd8d2c0, cut = 0xb2ac9b
const reveal = 0x969080, joint = 0xbdb7a8, body = 0xb1aa98
const iron = 0x313438, frame = 0xa5a28e, deepFrame = 0x797769
const grade = -0.68, base = -0.16, parapet = 15.66
const spring = 2.05, segments = 20
const arches = [
  { x: 1.29, radius: 0.562, rise: 0.619, bottom: 0.14, door: true },
  { x: 3.01, radius: 0.548, rise: 0.623, bottom: 0.72, door: false },
  { x: 4.79, radius: 0.560, rise: 0.610, bottom: 0.14, door: true },
]
// Rectified opening bounds, with individually tinted glazing by tier.
const bands = [
  { left: 0.79, right: 5.31, bottom: 5.06, top: 7.28, glass: [0x424947, 0x4b5450, 0x485052, 0x41494b, 0x454a48] },
  { left: 0.80, right: 5.29, bottom: 8.49, top: 10.40, glass: [0x535e69, 0x4e5c66, 0x526573, 0x4d5e68, 0x546573] },
  { left: 0.81, right: 5.23, bottom: 11.65, top: 13.43, glass: [0x6e8096, 0x6c809b, 0x607890, 0x637b96, 0x607184] },
]

// The scan resolves broad height zones, not their exact breaks. The street
// eye sees the lower cornice and a shallow attic in front of both scan masses.
function shell(f, ring) {
  const { face } = f
  const [a, b, c, rear] = depthPlan(ring)
  // The mapped school overlaps No. 109. End the shell where the surveyed
  // party line x = 6d/133 intersects the sloping back edge, not at its tip.
  const offset = ([x, depth]) => x - 6 * depth / 133
  const fraction = -offset(rear) / (offset(c) - offset(rear))
  const d = rear.map((value, i) => value + fraction * (c[i] - value))
  const along = (front, rear, depth) => [front[0] + (rear[0] - front[0]) * depth / rear[1], -depth]
  const left = depth => along(a, d, depth)
  const right = depth => along(b, c, depth)
  const rims = [
    [[0, 0], [f.length, 0], right(1.48), left(1.48)],
    [left(1.48), right(1.48), right(8.50), left(8.50)],
    [left(8.50), right(8.50), [c[0], -c[1]], [d[0], -d[1]]],
  ]
  const levels = [parapet, 18.44, 20.75]
  const at = ([x, z], y) => [x, y, z]
  const wall = (p, q, low, high, color, light) => {
    face([at(p, low), at(q, low), at(q, high), at(p, high)], color, 0, light)
  }
  for (const [i, rim] of rims.entries()) {
    const y = levels[i]
    face(rim.map(p => at(p, y)), i === 0 ? cut : 0x77776e, 5)
    for (const [j, light] of [[1, 0.96], [3, 0.88]]) {
      wall(rim[j], rim[(j + 1) % 4], base, y, body, light)
    }
    if (i) wall(rim[0], rim[1], levels[i - 1], y, body, 0.96)
    if (i === rims.length - 1) wall(rim[2], rim[3], base, y, body, 0.85)
  }
  face([rims[0][0], rims[2][3], rims[2][2], rims[0][1]].map(p => at(p, base)), body, 0, 0.65)
}

function rectangle(l, y, r, h) {
  return [[l, y], [r, y], [r, h], [l, h]]
}

function perforatedWall(f, outer, holes, z, color) {
  const starts = [], points = [...outer]
  for (const hole of holes) {
    starts.push(points.length)
    points.push(...hole)
  }
  const order = earcut(points.flat(), starts)
  for (let i = 0; i < order.length; i += 3) {
    f.face(order.slice(i, i + 3).map(j => [...points[j], z]), color)
  }
}

function archOpening({ x, radius, rise, bottom }) {
  const points = [[x - radius, bottom], [x + radius, bottom]]
  for (let i = 0; i <= segments; i++) {
    const t = i * Math.PI / segments
    points.push([x + radius * Math.cos(t), spring + rise * Math.sin(t)])
  }
  return points
}

// The narrow shadow joints stay out of the carved arch margins and reveals.
function ashlar(f) {
  const blocked = (low, high) => {
    const spans = []
    for (const { x, radius, rise, bottom } of arches) {
      if (low > spring + rise + 0.15 || high < bottom - 0.03) continue
      const dy = Math.max(0, low - spring) / (rise + 0.15)
      const half = (radius + 0.15) * Math.sqrt(Math.max(0, 1 - dy * dy)) + 0.012
      spans.push([x - half, x + half])
    }
    for (const { left, right, bottom, top } of bands) {
      if (high >= bottom - 0.10 && low <= top + 0.03) spans.push([left - 0.05, right + 0.05])
    }
    return spans.sort((a, b) => a[0] - b[0])
  }
  const courses = [0.13, 0.41, 0.74, 1.08, 1.46, 1.78, 2.05, 2.38, 2.80]
  for (let y = 3.18; y < 15.60; y += 0.43) courses.push(y)
  for (let i = 1; i < courses.length; i++) {
    const y = courses[i], low = courses[i - 1]
    let l = 0.024
    for (const [a, b] of [...blocked(y, y + 0.009), [f.length - 0.023, f.length]]) {
      if (a - l > 0.018) panel(f, l, y, a, y + 0.009, 0.0035, joint)
      l = Math.max(l, b)
    }
    const skips = blocked(low, y)
    const pitch = i < 9 ? 0.79 : 0.64
    for (let x = i % 2 ? 0.34 : 0.67; x < f.length - 0.05; x += pitch) {
      if (!skips.some(([a, b]) => x >= a - 0.009 && x <= b + 0.009)) {
        panel(f, x, low + 0.007, x + 0.008, y, 0.0035, i % 4 ? joint : 0xc0baaa)
      }
    }
  }
}

function jamb(f, x, y, h, side) {
  const cuts = [[0, 0.061], [0.025, 0.094], [0.057, 0.094], [0.073, 0.049],
    [0.106, 0.049], [0.121, 0.013], [0.148, 0.006]]
  for (let i = 1; i < cuts.length; i++) {
    const [a, za] = cuts[i - 1], [b, zb] = cuts[i]
    const p = [x + side * a, za], q = [x + side * b, zb]
    const [l, r] = side === 1 ? [p, q] : [q, p]
    f.face([[l[0], y, l[1]], [r[0], y, r[1]], [r[0], h, r[1]], [l[0], h, l[1]]],
      [cut, cap, cut, stone, cut, stone][i - 1])
  }
  const quad = [[x, y, 0.061], [x, h, 0.061], [x, h, -0.214], [x, y, -0.214]]
  f.face(side === -1 ? quad.reverse() : quad, reveal, 0, 0.89)
}

function keystone(f, x, y) {
  const base = [[x - 0.09, y, 0.070], [x + 0.09, y, 0.070],
    [x + 0.137, y + 0.257, 0.023], [x - 0.137, y + 0.257, 0.023]]
  const front = [[x - 0.072, y + 0.008, 0.159], [x + 0.072, y + 0.008, 0.159],
    [x + 0.105, y + 0.244, 0.209], [x - 0.105, y + 0.244, 0.209]]
  f.face(front, stone)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    f.face([front[i], base[i], base[j], front[j]], i === 2 ? cap : cut, 0, [0.73, 0.88, 1.05, 0.96][i])
  }
}

function entry(f, opening) {
  const { x, radius, rise, bottom, door } = opening
  const l = x - radius, r = x + radius
  archHead(f, { x, radius, rise, spring, segments }, ({ band, fan }) => {
    fan(-0.214, 0x363b39, 9.375)
    band(0, 0.061, 0, -0.214, reveal)
    band(0, -0.170, -0.038, -0.170, frame)
    band(0.025, 0.094, 0, 0.061, cut)
    band(0.057, 0.094, 0.025, 0.094, cap)
    band(0.073, 0.049, 0.057, 0.094, cut)
    band(0.106, 0.049, 0.073, 0.049, stone)
    band(0.121, 0.013, 0.106, 0.049, cut)
    band(0.148, 0.006, 0.121, 0.013, stone)
  })
  jamb(f, l, bottom, spring, -1)
  jamb(f, r, bottom, spring, 1)
  keystone(f, x + 0.012, spring + rise + 0.073)
  for (let i = 1; i <= 7; i++) {
    const angle = Math.PI * i / 8
    traceryBar(f, [x + 0.046 * Math.cos(angle), spring + 0.046 * Math.sin(angle)],
      [x + (radius - 0.027) * Math.cos(angle), spring + (rise - 0.027) * Math.sin(angle)],
      i === 4 ? 0.024 : 0.016, -0.161, frame, { back: -0.189, shade: deepFrame })
  }
  const p = bottom + (door ? 0.21 : 0.06)
  dividedLight(f, l + 0.028, p, r - 0.028, spring - 0.024, -0.214, door ? 0x434947 : 0x3e4642, {
    trim: frame, edges: false, bars: [
      { columns: 3, z: -0.171, half: 0.018 },
      { rows: door ? 6 : 4, z: -0.162, half: 0.016 },
    ],
  })
  sashFrame(f, l, bottom, r, spring + 0.033, {
    stiles: [0.054, -0.221, -0.148, frame],
    rails: [0.060, -0.220, -0.141, frame], at: [bottom, p - 0.028, spring - 0.027],
  })
  if (door) {
    const { box } = f
    box(l + 0.050, bottom + 0.045, -0.212, r - 0.050, p - 0.015, -0.171, deepFrame)
    box(l - 0.015, 0.034, -0.222, r + 0.015, bottom, 0.145, cut)
    box(l - 0.029, 0.010, -0.014, r + 0.029, 0.037, 0.179, stone)
    const pull = x + (x < 3 ? 0.31 : -0.31)
    box(pull - 0.016, 0.90, -0.152, pull + 0.016, 1.15, -0.098, deepFrame)
  } else {
    trimBands(f, l, r, [
      [0.600, 0.644, 0.031, -0.012, 0.120, reveal],
      [0.644, 0.720, 0.062, -0.217, 0.159, cap],
    ])
    f.box(l + 0.083, 0.306, -0.015, r - 0.083, 0.548, 0.029, cut)
    f.box(l + 0.125, 0.335, 0.023, r - 0.125, 0.518, 0.039, stone)
  }
}

function baseCourses(f) {
  const { length } = f
  const runs = [[0.019, 0.71], [1.87, 4.21], [5.37, length - 0.020]]
  for (const [l, r] of runs) trimBands(f, l, r, [
    [-0.03, 0.22, 0, -0.018, 0.026, cut],
    [0.22, 0.268, 0, -0.018, 0.033, stone],
  ])
  let left = 0.018
  for (const [l, r] of [...arches.map(a => [a.x - a.radius - 0.125, a.x + a.radius + 0.125]),
    [length - 0.02, length]]) {
    trimBands(f, left, l, [[2.009, 2.043, 0, -0.015, 0.029, cut], [2.043, 2.081, 0, -0.015, 0.041, cap]])
    left = r
  }
}

function guard(f, x, length) {
  const { box } = f
  const y = 0.76, end = length
  const slope = sweptRail(f, x, {
    path: [[0.083, y - 0.016], [0.155, y], [end - 0.027, y], [end + 0.005, y - 0.016]],
    section: [[-0.028, -0.018, iron], [0.028, -0.018, iron], [0.028, 0.008, 0x424748], [-0.028, 0.008, iron]],
  })
  box(x - 0.013, 0.126, 0.097, x + 0.013, 0.149, end - 0.012, iron)
  const count = Math.round((end - 0.17) / 0.108)
  for (let j = 0; j <= count; j++) {
    const z = 0.138 + j * (end - 0.169) / count
    const half = j === count ? 0.022 : 0.009
    box(x - half, j === count ? 0.012 : 0.133, z - half, x + half, slope(z) - 0.007, z + half, iron)
    if (j === count) box(x - 0.032, 0.007, z - 0.035, x + 0.032, 0.056, z + 0.035, 0x484846)
  }
}

function upperBand(f, { left: l, right: r, bottom: y, top: h, glass }) {
  const { box } = f
  rectReveal(f, l, y, r, h, { to: -0.178, color: cut, light: [0.99, 0.9, 0.66, 0.83] })
  trimBands(f, l, r, [
    [y - 0.101, y - 0.057, 0.030, -0.012, 0.065, reveal],
    [y - 0.057, y + 0.005, 0.061, -0.029, 0.150, cap],
  ])
  box(l, h - 0.041, -0.113, r, h, 0.011, cut)
  const pitch = (r - l) / 5
  for (let i = 0; i < 5; i++) {
    const a = l + i * pitch + (i ? 0.065 : 0.037), b = l + (i + 1) * pitch - (i < 4 ? 0.065 : 0.037)
    dividedLight(f, a, y, b, h, -0.185, glass[i], {
      trim: deepFrame, edges: false, bars: [
        { columns: 3, z: -0.160, half: 0.010 }, { rows: 7, z: -0.152, half: 0.009 },
      ],
    })
    sashFrame(f, a, y, b, h, {
      stiles: [0.035, -0.195, -0.135, frame],
      rails: [0.034, -0.193, -0.130, frame], at: [y, y + (h - y) * 0.445, h - 0.034],
    })
    if (i) {
      const x = l + i * pitch
      f.face([[x - 0.065, y, -0.167], [x - 0.041, y, 0.002],
        [x - 0.041, h, 0.002], [x - 0.065, h, -0.167]], cut)
      box(x - 0.041, y, -0.176, x + 0.041, h, 0.011, cap)
      f.face([[x + 0.041, y, 0.002], [x + 0.065, y, -0.167],
        [x + 0.065, h, -0.167], [x + 0.041, h, 0.002]], reveal)
    }
  }
  box(l, y, -0.174, l + 0.037, h, -0.035, cut)
  box(r - 0.037, y, -0.174, r, h, -0.035, cut)
}

function frieze(f) {
  const l = 0.13, r = 5.24
  corniceBands(f, l, r, 14.91, [
    [14.955, -0.018, 0.041, reveal],
    [14.999, -0.018, 0.105, stone],
    [15.213, -0.019, 0.054, cut],
    [15.252, -0.021, 0.110, stone],
    [15.334, -0.023, 0.085, cap],
    [15.386, -0.020, 0.043, cut],
  ])
  const count = 23
  for (let i = 0; i < count; i++) {
    const x = l + 0.39 + i * (r - l - 0.78) / (count - 1)
    roundel(f, { x, y: 15.104, segments: 12 }, ({ disc, band }) => {
      band(0.084, 0.0545, 0.072, 0.079, stone)
      band(0.072, 0.079, 0.053, 0.086, cap)
      band(0.053, 0.086, 0.045, 0.066, reveal)
      disc(0.045, 0.066, cut)
      disc(0.026, 0.091, stone)
    })
  }
  for (const x of [l + 0.105, r - 0.105]) {
    trimBands(f, x - 0.125, x + 0.125, [
      [14.89, 14.96, 0, -0.025, 0.09, cut],
      [14.96, 15.32, -0.026, -0.019, 0.135, stone],
      [15.32, 15.40, 0, -0.02, 0.146, cap],
    ])
    roundel(f, { x, y: 15.133, segments: 8, scaleX: 0.68 }, ({ band, disc }) => {
      band(0.111, 0.1355, 0.074, 0.165, cut)
      disc(0.074, 0.165, cap)
    })
  }
}

function attic(f) {
  const { box } = f
  const l = 0.18, r = 5.16, z = -0.105, y = 15.78, h = 16.17
  const lights = Array.from({ length: 5 }, (_, i) => rectangle(0.40 + i * 0.927, y, 1.138 + i * 0.927, h))
  perforatedWall(f, rectangle(l, parapet, r, 16.30), lights, z, stone)
  box(l, parapet, -1.38, r, 16.31, -0.292, body)
  box(l, parapet, -0.307, l + 0.032, 16.30, z, cut)
  box(r - 0.032, parapet, -0.307, r, 16.30, z, cut)
  for (const [[a], [b]] of lights) {
    rectReveal(f, a, y, b, h, { from: z, to: -0.286, color: cut })
    dividedLight(f, a, y, b, h, -0.286, 0x74828a, {
      trim: frame, bars: [{ columns: 3, z: -0.255, half: 0.015 }, { rows: 2, z: -0.246, half: 0.015 }],
    })
    box(a - 0.021, y - 0.032, -0.13, b + 0.021, y, -0.075, cap)
  }
  trimBands(f, l, r, [
    [16.245, 16.318, 0.024, -1.40, 0.008, 0x62625a],
    [16.318, 16.386, 0.055, -1.41, 0.099, 0x3a3d3a],
    [16.386, 16.455, 0.091, -1.44, 0.193, 0x50524e],
    [16.455, 16.509, 0.099, -1.45, 0.209, cap],
  ])
  const zScreen = -0.161, height = 17.27
  for (const b of [16.58, 16.87]) box(0.29, b, zScreen - 0.023, 4.58, b + 0.021, zScreen + 0.012, iron)
  for (let i = 0; i <= 40; i++) {
    const x = 0.31 + i * 0.1058, w = i % 10 === 0 ? 0.013 : 0.0085
    box(x - w, 16.501, zScreen - w, x + w, height, zScreen + w, iron)
    // Square iron uprights angle inward at the tip.
    const profile = (z, y) => [[x - w, y, z + w], [x + w, y, z + w],
      [x + w, y, z - w], [x - w, y, z - w]]
    const a = profile(zScreen, height - 0.002), b = profile(zScreen - 0.115, height + 0.196)
    for (let j = 0; j < 4; j++) f.face([a[j], a[(j + 1) % 4], b[(j + 1) % 4], b[j]], iron)
    f.face(b, iron)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], grade)
  shell(f, spec.ring)
  perforatedWall(f, rectangle(0, base, f.length, parapet), [
    ...arches.map(archOpening), ...bands.map(b => rectangle(b.left, b.bottom, b.right, b.top)),
  ], 0, stone)
  ashlar(f)
  baseCourses(f)
  for (const opening of arches) entry(f, opening)
  for (const [x, length] of [[0.553, 0.64], [2.010, 0.66], [4.052, 0.71], [5.51, 0.67]]) guard(f, x, length)
  for (const band of bands) upperBand(f, band)
  frieze(f)
  attic(f)
}
