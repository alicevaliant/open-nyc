import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { lancetHalf } from '../../kit/lancet.js'
import { roundel } from '../../kit/roundels.js'
import { traceryBar } from '../../kit/rake.js'
import { TILE } from '../../geo.js'

const stone = 0x6d6e64, mortar = 0x7c7a70, shade = 0x534d48, trim = 0x8c6959
const glass = 0x303743, iron = 0x312d30, slate = 0x616b81, rose = 0xab6866, green = 0x76a9a1
const axis = 5.126, ridge = 12.451, west = 9.846

function ringPoint([x, y], z) { return [x, y, z] }
function rect(x, r, b, h) {
  return [[x - r, b], [x + r, b], [x + r, h], [x - r, h]]
}
function panel({ face }, path, z, tint, holes = [], kind = 0) {
  const pts = path.slice(), starts = []
  for (const h of holes) {
    starts.push(pts.length)
    pts.push(...h)
  }
  const ids = earcut(pts.flat(), starts)
  for (let i = 0; i < ids.length; i += 3) {
    face(ids.slice(i, i + 3).map(j => ringPoint(pts[j], z)), tint, kind)
  }
}
function rim({ face }, path, z, out, tint) {
  let p = path.at(-1)
  for (const q of path) {
    face([ringPoint(p, z), ringPoint(q, z), ringPoint(q, out), ringPoint(p, out)], tint)
    p = q
  }
}

function shell(f, ring) {
  const { face, length } = f
  const [a, b] = ring
  const k = (TILE / 4096) ** 2 / length, u = (b[0] - a[0]) * k, v = (b[1] - a[1]) * k
  const plan = ring.map(([x, y]) => [(x - a[0]) * u + (y - a[1]) * v, (x - a[0]) * v - (y - a[1]) * u])
  const at = ([x, d], h) => [x, h, -d]
  const wall = (a, b, h, t, bottom = -0.85) => face([at(a, bottom), at(b, bottom), at(b, t), at(a, h)], stone)
  function rake(a, b, h, t, tint) {
    const low = h < t ? a : b, high = h < t ? b : a
    face([at(low, Math.min(h, t)), at(high, Math.max(h, t)), at(high, Math.min(h, t))], tint)
  }
  const slope = x => ridge - 1.502 * Math.abs(x - axis)
  // Nave to the back of the crossing, using the small tapers in both long walls.
  const left = [plan[0], [0.001, 1], plan[15], [0.016, 24.64]]
  const right = [[west, 0], [west, 1], plan[3], plan[4], [9.734, 24.64]]
  for (const side of [left, right]) {
    for (let i = 1; i < side.length; i++) {
      const a = side[i - 1], b = side[i], h = i === 1 ? 5.56 : slope(a[0]), t = slope(b[0])
      face([at(a, h), at(b, t), [axis, ridge, -b[1]], [axis, ridge, -a[1]]], slate, 5)
      wall(a, b, h, t)
    }
    const end = side.at(-1), h = slope(end[0])
    wall(end, [axis, 24.64], h, ridge)
  }
  // Cross roof and smaller parallel pitch meet along the rear valley.
  const ends = [plan[14], plan[5]], feet = [plan[13], plan[6]]
  const on = (i, d) => {
    const [x, a] = ends[i], [y, b] = feet[i]
    return [x + (y - x) * (d - a) / (b - a), d]
  }
  const section = [
    ends.map(([x, d]) => [[x, d], 12.551 - 1.581 * (16.155 - d)]),
    ...[[16.155, 12.551], [20.24, 6.09], [22.44, 8.94]].map(([d, h]) => [0, 1].map(i => [on(i, d), h])),
    feet.map(p => [p, 5.36]),
  ]
  for (let i = 1; i < section.length; i++) {
    const a = section[i - 1], b = section[i]
    face([at(...a[0]), at(...a[1]), at(...b[1]), at(...b[0])], slate, 5, i % 2 ? 1 : 0.76)
    for (const j of [0, 1]) wall(a[j][0], b[j][0], a[j][1], b[j][1])
  }
  for (const [i, j] of [[14, 15], [4, 5], [6, 7], [12, 13]]) {
    const h = i === 6 || i === 12 ? 5.36 : 5.82
    wall(plan[i], plan[j], h, h)
  }
  // The roof continues over the central strip between the four exterior returns.
  for (const [left, right] of [section[0], section.at(-1)]) wall(left[0], right[0], left[1], right[1], 4.5)
  const center = [5.3, 10.8, -24.5]
  for (let i = 7; i < 12; i++) {
    const a = plan[i], b = plan[i + 1]
    face([at(a, 7.7), at(b, 7.7), center], slate, 5, 0.74 + 0.07 * (i - 7))
    wall(a, b, 7.7, 7.7)
  }
  face([at(plan[7], 7.7), center, at(plan[12], 7.7)], slate, 5)
  wall(plan[7], plan[12], 7.7, 7.7)

  // Short street wing: three rose bands follow the slate pitch.
  const cheek = (d, h) => [west - 0.06, h, -d]
  const verge = (d, h) => [length + 0.0794 * d, h, -d]
  const slopeH = d => 6.87 - 1.51 * Math.abs(d - 1.76)
  const steps = [-0.59, -0.49, -0.39, -0.29, -0.19, -0.09, 0, 0.09, 0.19, 0.29, 0.39, 0.49, 0.59, 0.69, 0.79, 0.89,
    0.99, 1.09, 1.19, 1.29, 1.39, 1.49, 1.59, 1.69, 1.76, 4.256]
  for (let i = 1; i < steps.length; i++) {
    const a = steps[i - 1], b = steps[i], y = slopeH(a), h = slopeH(b)
    const strip = [cheek(a, y), verge(a, y), verge(b, h), cheek(b, h)]
    face(strip, slate, 5)
    // The slate courses sit just above the generic roof finish.
    if (b <= 1.76) {
      const color = [3, 4, 5, 13, 14, 15, 23].includes(i) ? rose : slate
      face(strip.map(([x, y, z]) => [x, y + 0.027, z]), color, 0, i % 2 ? 1 : 0.86)
    }
  }
  for (const [a, b] of [[0, 1.76], [1.76, 4.256]]) {
    wall([verge(a)[0], a], [verge(b)[0], b], slopeH(a), slopeH(b))
    rake([west, a], [west, b], slopeH(a), slopeH(b), shade)
  }
  wall(plan[2], plan[3], slopeH(4.256), slopeH(4.256))
  face([cheek(4.256, slopeH(4.256)), verge(4.256, slopeH(4.256)), at(plan[3], slopeH(4.256))], slate, 5)
  return [[0, -0.85], [west, -0.85], [west, 5.56], [axis, ridge], [0, 5.56]]
}

function arch(x, r, spring, top) {
  const left = Array.from({ length: 11 }, (_, i) => {
    const t = i / 10
    return [x - r + r * t * t, spring + (top - spring) * (1.45 * t - 0.45 * t * t)]
  })
  return left.concat(left.slice(0, 10).reverse().map(([a, b]) => [2 * x - a, b]))
}
function course(f, path, width, z, out, tint) {
  const reveal = { back: z, shade }
  for (let i = 1; i < path.length; i++) traceryBar(f, path[i - 1], path[i], width, out, tint, reveal)
}

// Small variations in the dark faces stand in for the visible irregular courses.
function blocks({ face }, l, r, b, t, skip, offset = 0) {
  const colors = [0x696b62, 0x515553, 0x67665a, 0x59594d, 0x777769, 0x504d46]
  for (let j = 0; b + (j + 1) * 0.206 < t; j++) {
    const y = b + j * 0.206
    let u = l, i = j * 7
    while (u < r) {
      const v = Math.min(r, u + 0.36 + ((i * 17) % 13) * 0.033)
      if (v - u > 0.1 && !skip(u, v, y)) {
        const z = offset + 0.013 + 0.003 * (i % 3)
        face([[u, y, z], [v - 0.018, y, z], [v - 0.018, y + 0.19, z], [u, y + 0.19, z]], colors[(i * 5 + j * j) % 6])
      }
      u = v
      i++
    }
  }
}

// Half profiles read on the rectified west wall, from the jamb toward the axis.
function mirrored(x, half) {
  return half.map(([u, y]) => [x - u, y])
    .concat(half.slice(0, -1).reverse().map(([u, y]) => [x + u, y]))
}

function hood(f, x) {
  for (const side of [-1, 1]) {
    // Keep the inner sweep on the stations of the opening cut from the wall.
    lancetHalf(f, { x, side, radius: 1.53, spring: 5.54, rise: 2.84, bow: 0.45, segments: 10 }, ({ band }) => {
      band(0, 0, 0.04, 0.12, shade)
      band(0.04, 0.12, 0.26, 0.12, trim)
      band(0.26, 0.12, 0.26, 0, shade)
    })
    lancetHalf(f, { x, side, radius: 1.78, spring: 5.72, rise: 2.94, bow: 0.45, segments: 10 }, ({ band }) => {
      band(0, 0, 0, 0.25, iron)
      band(0, 0.25, 0.12, 0.25, shade)
      band(0.12, 0.25, 0.12, 0, shade)
    })
    roundel(f, { x: x + side * 1.84, y: 5.72, segments: 10 }, ({ band, disc }) => {
      band(0.115, 0, 0.115, 0.31, shade)
      disc(0.115, 0.31, iron)
    })
  }
}

function crown(f, x) {
  for (const s of [-1, 1]) {
    // The shafts between the lights continue past the small round figures.
    const rib = (path, width, out) => course(f, path.map(([u, y]) => [x + s * u, y]), width, -0.29, out, trim)
    rib([[0.496, 5.74], [0.51, 6.12], [0.56, 6.41], [0.66, 6.75], [0.81, 7.03],
      [0.89, 7.23], [0.92, 7.46], [0.91, 7.75]], 0.079, -0.05)
    roundel(f, { x: x + s * 0.95, y: 6.76, segments: 16 }, ({ band }) => {
      band(0.26, -0.28, 0.26, -0.077, shade)
      band(0.26, -0.077, 0.33, -0.077, trim)
      band(0.33, -0.077, 0.33, -0.28, shade)
    })
    // Three branches meet at the base of the upper fork.
    rib([[0.39, 6.55], [0.37, 6.76], [0.28, 6.96], [0.15, 7.13], [0, 7.25]], 0.061, -0.066)
    rib([[0, 7.25], [0.23, 7.2], [0.48, 7.17], [0.7, 7.19], [0.89, 7.25]], 0.068, -0.058)
    rib([[0, 7.24], [0.016, 7.49], [0.11, 7.71], [0.24, 7.87], [0.54, 8.09]], 0.082, -0.046)
  }
  course(f, mirrored(x, [[0.72, 6.84], [0.57, 6.65], [0.39, 6.55], [0.2, 6.52], [0, 6.55]]),
    0.08, -0.28, -0.04, trim)
}

function wingLight(f, x, opening) {
  const light = mirrored(x, [[0.435, 2.45], [0.43, 2.56], [0.405, 2.64], [0.35, 2.71],
    [0.28, 2.76], [0.19, 2.78], [0.17, 2.88], [0.13, 2.96], [0.07, 3.03], [0, 3.08]])
  const spandrels = [-1, 1].map(s => [[0.44, 2.77], [0.32, 2.83], [0.27, 2.96], [0.17, 3.09], [0.44, 3.09]]
    .map(([u, y]) => [x + s * u, y]))
  // Square surround with inset corner panels, not a single pointed arch.
  const pane = light.map(([u, y]) => [x + (u - x) * 0.92, 2.75 + (y - 2.75) * 0.91])
  rim(f, opening, -0.038, 0, shade)
  panel(f, opening, -0.038, shade, [light, ...spandrels])
  rim(f, light, -0.12, -0.038, iron)
  panel(f, light, -0.12, trim, [pane])
  rim(f, pane, -0.2, -0.12, shade)
  panel(f, pane, -0.2, glass, [], 9.375)
  for (const corner of spandrels) {
    rim(f, corner, -0.115, -0.038, shade)
    panel(f, corner, -0.115, stone)
  }
}

function glasswork(f, wall) {
  const { box, length } = f, x = 5.04
  const opening = [[x - 1.53, 2.95], ...arch(x, 1.53, 5.54, 8.38), [x + 1.53, 2.95]]
  panel(f, wall, 0, mortar, [opening])
  rim(f, opening, -0.35, 0, shade)
  panel(f, opening, -0.35, glass, [], 9.375)
  blocks(f, 0, west, -0.4, 12.4, (l, r, y) => {
    const gap = y < 2.7 ? 0 : y < 5.86 ? 1.73 : 1.73 * Math.sqrt(Math.max(0, (8.71 - y) / 2.85))
    return (gap && l < x + gap && r > x - gap) || y + 0.2 > ridge - 1.502 * Math.max(Math.abs(l - axis), Math.abs(r - axis))
  })
  for (const s of [-1, 1]) {
    const a = s < 0 ? 0.19 : x + 1.78, b = s < 0 ? x - 1.78 : west - 0.18
    box(a, 5.49, -0.023, b, 5.79, 0.052, trim)
    box(a, 3.21, -0.011, b, 3.47, 0.053, shade)
    const u = x + s * 1.625
    box(u - 0.106, 2.75, -0.19, u + 0.106, 5.64, 0.11, trim)
    const j = x + s * 0.496
    box(j - 0.055, 2.89, -0.32, j + 0.055, 5.79, -0.04, trim)
    const end = s < 0 ? wall[4] : wall[2]
    traceryBar(f, end, wall[3], 0.16, 0.19, shade, { back: -0.13, shade })
  }
  box(0, 1.94, -0.01, length, 2.18, 0.056, trim)
  box(x - 1.78, 2.74, -0.1, x + 1.78, 2.98, 0.116, trim)
  hood(f, x)
  for (const dx of [-0.986, 0, 0.986]) {
    const a = x + dx
    course(f, arch(a, 0.509, 5.76, 6.49), 0.075, -0.29, -0.058, trim)
    const cusp = mirrored(a, [[0.498, 5.76], [0.432, 5.9], [0.36, 5.99], [0.29, 6.035],
      [0.255, 6.02], [0.24, 6.13], [0.18, 6.27], [0.1, 6.38], [0, 6.46]])
    course(f, cusp, 0.047, -0.27, -0.088, trim)
    for (const y of [3.9, 4.79, 5.64]) box(a - 0.48, y, -0.33, a + 0.48, y + 0.044, -0.21, iron)
    for (let j = -3; j <= 3; j++) {
      for (const s of [-1, 1]) {
        const l = a - 0.41, r = a + 0.41, h = 4.35 + j * 0.24
        traceryBar(f, [l, h], [r, h + s * 1.19], 0.018, -0.27, shade, { back: -0.35, shade })
      }
    }
  }
  crown(f, x)

  const sideLights = [10.69, 12.03]
  const holes = sideLights.map(a => rect(a, 0.51, 2.42, 3.22))
  panel(f, [[west, -0.85], [length, -0.85], [length, 4.214], [west, 4.214]], 0, stone, holes)
  blocks(f, west, length, -0.4, 2.37, () => false)
  for (const [i, a] of sideLights.entries()) {
    wingLight(f, a, holes[i])
    box(a - 0.57, 2.32, -0.18, a + 0.57, 2.42, 0.06, trim)
  }
  box(west, 3.24, -0.13, length, 3.35, 0.61, iron)
  box(10.09, 5.54, -1.98, 10.41, 8.37, -1.58, trim)
  box(9.97, 8.34, -2.06, 10.54, 8.56, -1.45, shade)
  box(length - 0.11, 6.75, -2, length + 0.28, 7.27, -1.52, stone)
}

function towers(f) {
  const { face, box } = f
  const x = 5.04
  // Attic immediately behind the stone gable peak. Its tip is hidden by foliage.
  const peak = [[x - 1.64, 9.65], [x + 1.64, 9.65], [x + 1.64, 13.78], [x, 17.04], [x - 1.64, 13.78]]
  const vent = [[x - 0.48, 10.12], ...arch(x, 0.48, 11.21, 11.78), [x + 0.48, 10.12]]
  panel(f, peak, 0.045, stone, [vent])
  rim(f, peak, -0.87, 0.045, shade)
  panel(f, peak, -0.87, stone)
  rim(f, vent, 0.026, 0.045, trim)
  panel(f, vent, 0.026, iron)
  course(f, arch(x, 0.53, 11.21, 11.84), 0.079, 0.035, 0.106, trim)
  blocks(f, x - 1.64, x + 1.64, 9.71, 16.92, (l, r, y) =>
    (y < 11.95 && l < x + 0.55 && r > x - 0.55) ||
    y + 0.21 > 17.04 - 2 * Math.max(Math.abs(x - l), Math.abs(x - r)), 0.045)
  for (const s of [-1, 1]) traceryBar(f, [x + s * 1.69, 13.76], [x, 17.13], 0.14, 0.14, trim, { back: -0.95, shade })
  box(4.91, 16.73, -0.58, 5.21, 18.6, -0.16, stone)

  const tower = (h, w) => [[5.28 - w, h, -16.29 + w], [5.28 + w, h, -16.29 + w],
    [5.28 + w, h, -16.29 - w], [5.28 - w, h, -16.29 - w]]
  const rings = [[11.4, 0.81], [12.81, 0.75], [13.02, 0.5], [14.16, 0.47],
    [14.22, 0.68], [14.36, 0.51], [16.51, 0.063]]
  for (let i = 1; i < rings.length; i++) {
    const a = tower(...rings[i - 1]), b = tower(...rings[i])
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4
      face([a[j], a[k], b[k], b[j]], i === 3 ? 0x59635f : 0xb0bdb1, 5, j ? 0.76 : 1)
    }
  }
  for (let j = 0; j < 7; j++) box(4.81, 13.07 + j * 0.15, -15.85, 5.75, 13.12 + j * 0.15, -15.76, green)
  box(5.23, 16.48, -16.35, 5.33, 17.38, -16.23, green)
  box(4.98, 17.01, -16.34, 5.58, 17.1, -16.24, green)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const westWall = shell(f, ring)
  glasswork(f, westWall)
  towers(f)
}
