import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { lettering } from '../../lettering.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { bars } from '../../kit/bars.js'
import { corniceBands } from '../../kit/cornice.js'
import { sashFrame } from '../../kit/sash.js'

// 417 East 136th, as painted in the two April 2021 views.
const pink = 0xe3a9a3,
  clay = 0xbd8079,
  pale = 0xfff8ec,
  pearl = 0xe2d9cf,
  iron = 0x29272b,
  black = 0x1d1a20,
  sash = 0x343038,
  terra = 0xc06751

function arc(x, h, r, rise = r, n = 16) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (i * Math.PI) / n
    return [x - r * Math.cos(a), h + rise * Math.sin(a)]
  })
}

function bay(x, y, h, r, z, rise = 0) {
  const l = x - r, b = x + r
  const rim = rise ? arc(x, h, r, rise) : [[l, h], [b, h]]
  const contour = y === h ? rim : [[l, y], ...rim, [b, y]]
  return { x, y, h, r, z, l, b, rim, contour }
}

const door = bay(1.04, 2.39, 5.09, 0.65, -0.43, 0.18)
const cellar = [2.88, 4.17].map((x) => bay(x, 0.18, 1.89, 0.44, -0.24))
const pair = [2.88, 4.17].map((x) => bay(x, 3.06, 4.92, 0.42, -0.21, 0.42))
const axes = [0.95, 2.53, 4.11]
const sashes = axes.flatMap((x) => [bay(x, 6.69, 8.59, 0.43, -0.2), bay(x, 9.96, 11.83, 0.44, -0.2)])
const fans = [
  bay(2.53, 8.635, 8.635, 0.422, -0.13, 0.422),
  ...axes.map((x) => bay(x, 12.1, 12.1, 0.417, -0.072, 0.417)),
]

function edge({ face }, a, b, back, z, color, light = 0.65) {
  face([[...a, back], [...b, back], [...b, z], [...a, z]], color, 0, light)
}

function block(f, points, z, color) {
  f.face(points.map((p) => [...p, z]), color)
  for (let i = 0; i < points.length; i++) edge(f, points.at(i - 1), points[i], -0.012, z, color)
}

function wall(f, height) {
  const outline = [[0, -0.6], [f.length, -0.6], [f.length, height], [0, height]]
  const pts = [...outline]
  const lights = [door, ...cellar, ...pair, ...sashes, ...fans]
  const starts = lights.map(({ contour, z }) => {
    const start = pts.length
    pts.push(...contour)
    for (let i = 0; i < contour.length; i++) edge(f, contour.at(i - 1), contour[i], z, 0, clay)
    return start
  })
  const idx = earcut(pts.flat(), starts)
  for (let i = 0; i < idx.length; i += 3) {
    f.face(idx.slice(i, i + 3).map((j) => [...pts[j], 0]), pink)
  }
  // Faint bed joints under the paint, stopped at reveals. The y offset
  // keeps the cuts off both the spring points and the rectangular heads.
  for (let y = 0.054; y < 13.31; y += 0.081) {
    const cuts = [0, f.length]
    for (const { contour } of lights) {
      let [a, b] = contour.at(-1)
      for (const [x, h] of contour) {
        if (h > y !== b > y) cuts.push(a + (x - a) * (y - b) / (h - b))
        a = x
        b = h
      }
    }
    cuts.sort((a, b) => a - b)
    for (let i = 0; i < cuts.length; i += 2) {
      const l = cuts[i] + 0.012, r = cuts[i + 1] - 0.012
      if (r > l) panel(f, l, y - 0.004, r, y + 0.004, 0.007, 0xd99d98)
    }
  }
}

// The arc backing in the parlor windows is glass. On the two floors
// above, the half-rounds are separate blind panels in the masonry.
function tympanum(f, { x, h, rim, z }, color, glazed = false) {
  const hub = [x, h, z]
  for (let i = 1; i < rim.length; i++) {
    const a = rim[i - 1], b = rim[i]
    f.face([hub, [...a, z], [...b, z]], color, glazed ? 9.375 : 0)
    const inner = ([u, v]) => [x + (u - x) * 0.872, h + (v - h) * 0.872, z + 0.028]
    f.face([[...a, z + 0.028], [...b, z + 0.028], inner(b), inner(a)], glazed ? iron : pale)
    if (!glazed) {
      const tip = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      const relief = (p, t) => [x + (p[0] - x) * t, h + (p[1] - h) * t, z + 0.013]
      f.face([relief(tip, 0.19), relief(a, 0.68), relief(tip, 0.83), relief(b, 0.68)], pale)
    }
  }
}

function windowLight(f, bay) {
  const { x, l, b, y, h, z } = bay
  const low = y < 1, round = pair.includes(bay)
  const mid = y + (h - y) * 0.465
  const sheer = round || (y > 6 && x > 4) || (y < 9 && x === 2.53)
  const warm = (x === 2.53 && y < 9) || bay === pair[1]
  const tint = low ? 0x46464a : sheer ? 0xa39e92 : 0x647a8b
  panel(f, l, y, b, mid, z + 0.023, tint, warm ? 9.25 : 9.375)
  panel(f, l, mid, b, h, z, low ? 0x383538 : sheer ? 0x85827b : 0x536572, warm ? 9.25 : 9.375)
  if (round) tympanum(f, bay, 0x626162, true)
  sashFrame(f, l, y, b, h, {
    stiles: [0.057, z - 0.005, z + 0.069, sash],
    rails: [0.06, z - 0.005, z + 0.074, iron],
    at: [y, mid - 0.03, h - 0.06],
    inset: 0.056,
  })
  // Gathered curtain pulled to the left of the middle story's first sash.
  if (y === 6.69 && x === 0.95) {
    f.face([[l + 0.062, h - 0.064, z + 0.012], [x + 0.122, h - 0.064, z + 0.012],
      [l + 0.107, mid + 0.083, z + 0.012], [l + 0.062, mid + 0.032, z + 0.012]], 0xaaa599)
  }
  if (sheer) {
    for (let i = 1; i <= 7; i++) {
      const u = x + (i - 4) * 0.095
      panel(f, u, mid + 0.03, u + 0.014, h - 0.06, z + 0.01, 0x767672)
      panel(f, u, y + 0.06, u + 0.014, mid - 0.03, z + 0.036, 0x928e86)
    }
  }
  if (low) {
    bars(f, { x, count: 7, pitch: 0.116, first: -3 }, [[0.014, y, h, -0.07, -0.04, iron]])
    for (const k of [0.34, 1.67]) f.box(l, k, -0.058, b, k + 0.032, -0.027, iron)
  }
}

function arch(f, x, h, inner, outer, z, color, dentils = false) {
  const rim = arc(x, h, inner), hood = arc(x, h, outer)
  const bevel = arc(x, h, outer - 0.035)
  for (let i = 1; i < rim.length; i++) {
    const a = rim[i - 1], b = rim[i], c = hood[i], d = hood[i - 1]
    const l = bevel[i - 1], r = bevel[i]
    f.face([a, b, r, l].map((p) => [...p, z]), dentils ? 0xd39890 : color)
    f.face([[...l, z], [...r, z], [...c, z - 0.024], [...d, z - 0.024]], 0x9f605c)
    edge(f, a, b, 0, z, clay, 0.67)
    edge(f, d, c, 0, z - 0.024, color, 1.02)
    if (dentils) {
      const radial = (t, r) => {
        const angle = (i - 1 + t) * Math.PI / 16
        return [x - r * Math.cos(angle), h + r * Math.sin(angle)]
      }
      block(f, [radial(0.17, 0.54), radial(0.83, 0.54), radial(0.83, 0.64), radial(0.17, 0.64)], 0.116, pink)
    }
  }
  for (const i of [0, 16]) edge(f, rim[i], hood[i], 0, z, color)
}

function trim(f) {
  const { box } = f, end = f.length - 0.028
  // Split bands turn into the reveals at the lower two pairs of spring blocks.
  corniceBands(f, 2.09, end, 2.075, [
    [2.34, -0.005, 0.075, pale],
    [2.39, -0.005, 0.113, pearl],
  ])
  box(2.18, 2.93, -0.005, end, 3.06, 0.054, pearl)
  for (const { x } of pair) {
    box(x - 0.594, 2.95, 0.036, x + 0.594, 3.06, 0.14, pale)
    arch(f, x, 4.92, 0.42, 0.64, 0.082, pink)
    block(f, [[x - 0.087, 5.31], [x + 0.087, 5.31], [x + 0.15, 5.74], [x - 0.15, 5.74]], 0.155, pale)
  }
  for (const [l, r] of [[2.19, 2.46], [3.3, 3.75], [4.59, end]]) {
    box(l, 4.61, -0.006, r, 4.78, 0.05, pale)
    box(l, 4.78, -0.006, r, 4.852, 0.088, pearl)
    box(l - 0.022, 4.852, -0.006, r, 4.92, 0.137, pale)
  }
  box(0.013, 6.53, -0.005, end, 6.69, 0.12, pale)
  box(0.013, 6.47, -0.005, end, 6.53, 0.083, clay)
  for (const [l, r] of [[0.013, 0.52], [1.38, 2.1], [2.96, 3.68], [4.54, end]]) {
    box(l, 8.39, -0.005, r, 8.59, 0.046, pale)
  }
  box(2.1, 8.56, -0.045, 2.96, 8.635, 0.057, pearl)
  arch(f, 2.53, 8.635, 0.422, 0.76, 0.069, pink, true)
  arch(f, 2.53, 8.635, 0.76, 0.847, 0.148, 0xedb3ab)
  box(0.013, 9.84, -0.005, end, 9.96, 0.05, pearl)
  for (const x of axes) box(x - 0.51, 9.82, 0.041, x + 0.51, 9.96, 0.139, pale)
  box(0.013, 11.83, -0.005, end, 12.1, 0.071, pale)
  arch(f, 2.53, 12.1, 0.642, 0.732, 0.109, pink)
  for (const fan of fans) tympanum(f, fan, pearl)
}

function entrance(f) {
  const { box } = f, { x, y, h, z, l, b, rim } = door
  const high = 5.79
  // Sloping joints of the shallow arch meet the corners of the flat hood.
  for (let i = 1; i < rim.length; i++) {
    const a = rim[i - 1], c = rim[i]
    const top = ([u]) => [x + (u - x) * 1.53, high]
    const p = top(a), q = top(c)
    f.face([a, c, q, p].map((v) => [...v, 0.065]), pink)
    edge(f, a, c, 0, 0.065, clay)
  }
  block(f, [[0.045, h], [l, h], [0.045, high]], 0.08, pale)
  block(f, [[b, h], [2.035, h], [2.035, high]], 0.08, pale)
  block(f, [[x - 0.089, 5.255], [x + 0.089, 5.255], [x + 0.136, high], [x - 0.136, high]], 0.129, pale)
  box(0.03, high, -0.008, 2.054, high + 0.075, 0.127, 0xd49c91)
  // A dark transom over a paneled leaf, with a broad shadowed inner casing.
  tympanum(f, door, 0x333039, true)
  panel(f, l, 4.58, b, h, z, 0x47424a, 9.375)
  panel(f, l, y, b, 4.58, z, iron)
  for (const a of [l, b - 0.117]) {
    box(a, y, z - 0.01, a + 0.117, h, z + 0.089, black)
    box(a + 0.024, y, z + 0.07, a + 0.094, h, z + 0.118, sash)
  }
  box(l + 0.117, 4.55, z - 0.01, b - 0.117, 4.68, z + 0.084, sash)
  for (const a of [x - 0.432, x + 0.057]) {
    for (const [bot, top] of [[2.57, 3.18], [3.43, 4.15], [4.25, 4.426]]) {
      box(a, bot, z - 0.01, a + 0.375, top, z + 0.025, 0x443d41)
      box(a + 0.024, bot + 0.024, z + 0.019, a + 0.351, top - 0.024, z + 0.036, black)
      box(a + 0.046, bot + 0.046, z + 0.03, a + 0.329, top - 0.046, z + 0.051, iron)
    }
  }
  box(x - 0.22, 3.25, z - 0.01, x + 0.22, 3.354, z + 0.062, 0xa29a8c)
  panel(f, x - 0.174, 3.281, x + 0.174, 3.317, z + 0.068, black)
  for (const k of [3.28, 3.44]) box(l + 0.13, k, z, l + 0.192, k + 0.063, z + 0.106, 0xc6ad84)
  lettering(f, '417', x, 3.91, z + 0.069, 0.49, 0.162, 0xcbbea0, 0.85, 0)
}

function cornice(f, crest) {
  const { box, face } = f, left = 0.015, end = f.length - 0.027
  const pitch = (end - left) / 12
  const brackets = Array.from({ length: 4 }, (_, j) => {
    const y = 13.016 + j * 0.082
    return [0.047 + 0.036 * j, y, y + 0.082, -0.003, 0.071 + 0.043 * j, j % 2 ? 0xd18e87 : 0xb87c75]
  })
  bars(f, { x: left, count: 12, pitch, first: 0.5 }, brackets)
  box(left, 13.344, -0.003, end, 13.525, 0.217, pink)
  for (let j = 0; j < 3; j++) {
    const y = 13.525 + j * 0.059
    box(left, y, -0.003, end, y + 0.059, 0.238 + (j % 2) * 0.038, j === 1 ? clay : 0xefbdb3)
  }
  // A second, finer rhythm. Form the waved soffit from the actual
  // lower contour of the projecting brick course, not painted stripes.
  box(left, 13.702, -0.004, end, 13.94, 0.085, 0xbc7d77)
  const pitch2 = (end - left) / 13
  for (let i = 0; i < 13; i++) {
    const rim = arc(left + (i + 0.5) * pitch2, 13.835, pitch2 / 2, 0.087, 8)
    for (let j = 1; j < rim.length; j++) {
      const a = rim[j - 1], b = rim[j]
      face([[...a, 0.214], [...b, 0.214], [b[0], 14.24, 0.214], [a[0], 14.24, 0.214]], pink)
      edge(f, a, b, 0, 0.214, clay, 0.55)
    }
  }
  for (const a of [left, end]) edge(f, [a, 13.835], [a, 14.24], 0, 0.214, clay)
  corniceBands(f, left, end, 14.24, [
    [14.302, -0.004, 0.26, 0xf0b8aa],
    [14.445, -0.004, 0.195, pink],
  ])
  for (let i = 0; i < 37; i++) {
    const x = left + (i + 0.5) * (end - left) / 37
    panel(f, x - 0.042, 14.325, x + 0.042, 14.415, 0.202, 0xdba096)
  }
  box(left, 14.445, -0.009, end, 14.51, 0.205, 0x8b6761)
  box(0.09, 14.51, -0.322, end - 0.07, crest - 0.064, 0.094, 0x635451)
  box(0.067, crest - 0.064, -0.363, end - 0.046, crest, 0.134, 0x413e3d)
}

function shell(f, [a, b, , e], [intercept, slope]) {
  const { face, length: w } = f, scale = TILE / 4096
  const u = (b[0] - a[0]) * scale / w, v = (b[1] - a[1]) * scale / w
  const dx = (e[0] - a[0]) * scale, dz = (e[1] - a[1]) * scale
  const depth = dx * v - dz * u, shift = dx * u + dz * v
  const roof = (d) => intercept + slope * d
  const P = (x, d, y) => [x + shift * d / depth, y, -d]
  const front = 0.38
  for (const s of [0, w]) {
    face([P(s, 0, -0.6), P(s, depth, -0.6), P(s, depth, roof(depth)), P(s, 0, roof(0))], clay)
    face([P(s, 0, roof(0)), P(s, front, roof(front)), P(s, front, 14.51), P(s, 0, 14.51)], clay)
  }
  function end(d, y, h) {
    face([P(0, d, y), P(w, d, y), P(w, d, h), P(0, d, h)], 0xaa6d56)
  }
  end(depth, -0.6, roof(depth))
  end(front, roof(front), 14.51)
  face([P(0, 0, 14.51), P(w, 0, 14.51), P(w, front, 14.51), P(0, front, 14.51)], 0x806863)
  face([P(0, front, roof(front)), P(w, front, roof(front)),
    P(w, depth, roof(depth)), P(0, depth, roof(depth))], 0x706b6a, 5)

  // Follow the deck fall. The right-hand high groups are almost entirely
  // beyond the line with 419; only build the two clusters on the left.
  function curb(l, r, start, stop, low, high, color) {
    const section = (fn) => [P(l, start, fn(start)), P(r, start, fn(start)), P(r, stop, fn(stop)), P(l, stop, fn(stop))]
    const base = section(low), top = section(high)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([base[i], base[j], top[j], top[i]], color, 0, [1, 0.83, 0.71, 0.91][i])
    }
    face(top, color, 0, 1.05)
  }
  for (const l of [0.023, w - 0.195]) {
    curb(l, l + 0.172, front, depth, roof, (d) => roof(d) + 0.385, 0xb4765e)
    curb(l - 0.019, l + 0.191, front, depth, (d) => roof(d) + 0.385, (d) => roof(d) + 0.46, 0xbd9480)
  }
  for (const [start, stop, h] of [[1.024, 1.983, 14.67], [9.138, 11.11, 14.31]]) {
    curb(0.035, 0.418, start, stop, roof, () => h - 0.13, 0x95594a)
    curb(0.011, 0.452, start - 0.04, stop + 0.04, () => h - 0.13, () => h, 0xa57a6b)
  }
}

function stoop(f) {
  const { box, face } = f
  const top = door.y, rise = top / 12, run = 0.253, landing = 0.78
  const front = landing + 11 * run
  const left = 0.045, right = 2.064
  // Stair cheeks stop at each tread; leave a thin pale edge proud of each nosing.
  for (let i = 0; i < 12; i++) {
    const y = top - i * rise, d = landing + run * i, back = i === 0 ? 0 : d - run
    face([[left, y, back], [right, y, back], [right, y, d], [left, y, d]], 0xcd775e)
    face([[left, y - rise, d], [right, y - rise, d], [right, y, d], [left, y, d]], terra)
    for (const x of [left, right]) {
      face([[x, 0, back], [x, y, back], [x, y, d], [x, 0, d]], 0x9d5344)
    }
    box(left - 0.012, y - 0.028, d - 0.01, right + 0.012, y + 0.006, d + 0.025, 0xe4977c)
    if (!i) box(door.l, y - 0.075, door.z, door.b, y + 0.008, 0.075, 0xbb8b78)
  }
  // Build the rails in the raking plane. Each curled strap meets its
  // upright at the outer end, leaving daylight around the inner turn.
  for (const x of [left + 0.068, right - 0.068]) {
    const z0 = landing - 0.052, z1 = front - 0.071
    const line = (d) => top - (d - z0) * (11 * rise) / (z1 - z0)
    function rail(start, end, y, h, r) {
      const loop = (z, a) => [[x - r, a, z], [x + r, a, z], [x + r, a + 0.042, z], [x - r, a + 0.042, z]]
      const l = loop(start, y), b = loop(end, h)
      for (let i = 0; i < 4; i++) {
        face([l.at(i - 1), b.at(i - 1), b[i], l[i]], i === 3 ? 0x464148 : iron)
      }
    }
    rail(z0, z1, top + 0.7, rise + 0.7, 0.031)
    rail(z0, z1, top + 0.03, rise + 0.03, 0.018)
    rail(0, z0, top + 0.7, top + 0.7, 0.031)
    for (let j = 0; j < 3; j++) {
      const z = 0.1 + 0.21 * j
      box(x - 0.016, top, z - 0.016, x + 0.016, top + 0.72, z + 0.016, iron)
    }
    const step = (z1 - z0) / 8
    for (let j = 0; j <= 8; j++) {
      const d = z0 + j * step, h = line(d)
      const r = j === 0 || j === 8 ? 0.041 : 0.016
      box(x - r, h - 0.168, d - r, x + r, h + 0.724, d + r, iron)
      if (j === 0 || j === 8) {
        box(x - 0.056, h + 0.62, d - 0.056, x + 0.056, h + 0.668, d + 0.056, 0x494148)
        box(x - 0.05, h + 0.72, d - 0.05, x + 0.05, h + 0.792, d + 0.05, iron)
      }
      if (j === 8) continue
      for (const sign of [-1, 1]) {
        let prev
        for (let n = 0; n <= 14; n++) {
          const a = n * 0.5
          const point = (offset) => {
            const radius = 0.5 - n * 0.027 + offset
            const z = d + step * (0.5 + sign * radius * Math.cos(a))
            return [x, line(z) + 0.372 + sign * (0.158 + step * radius * Math.sin(a)), z]
          }
          const pts = [point(-0.041), point(0.041)]
          if (prev) face([prev[0], prev[1], pts[1], pts[0]], black)
          prev = pts
        }
      }
    }
  }
  // The iron screen over the area stops short of the neighboring flight.
  const z = front - 0.142
  for (const y of [0.16, 0.94]) box(2.084, y, z - 0.02, 4.685, y + 0.034, z + 0.02, iron)
  for (let i = 0; i <= 20; i++) {
    const x = 2.105 + i * 0.128, post = i % 10 === 0, r = post ? 0.03 : 0.013
    box(x - r, post ? 0 : 0.137, z - r, x + r, post ? 1.192 : 1.093, z + r, iron)
  }
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  shell(f, ring, fit.plane)
  wall(f, 14.51)
  for (const bay of [...cellar, ...pair, ...sashes]) windowLight(f, bay)
  trim(f)
  entrance(f)
  cornice(f, fit.crest)
  stoop(f)
}
