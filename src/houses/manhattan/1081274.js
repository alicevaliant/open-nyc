import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'

const brick = 0xa08a7c, masonry = 0xa59588, stone = 0xc9bcae, trim = 0xe0d4c8
const shade = 0x594b48, joint = 0x756760, slate = 0x585d60, glass = 0x53606c
const iron = 0x323238, oak = 0x764830, dark = 0x211e21
const deck = -0.68, west = 6, east = 18.15, aisle = 14.37, ridge = 11.93

function shell(f, ring) {
  const { face } = f
  const [a, b] = ring, unit = TILE / 4096
  const u = (b[0] - a[0]) * unit / f.length, v = (b[1] - a[1]) * unit / f.length
  const plan = ring.map(([x, z]) => [((x - a[0]) * u + (z - a[1]) * v) * unit,
    ((z - a[1]) * u - (x - a[0]) * v) * unit])
  const point = ([x, z], y) => [x, y, z]
  const wall = (a, b, h, y = -0.6, color = brick) => face([point(a, y), point(b, y), point(b, h), point(a, h)], color)
  function level(points, h, color) {
    const ids = earcut(points.flat())
    for (let i = 0; i < ids.length; i += 3) face(ids.slice(i, i + 3).map(j => point(points[j], h)), color)
  }
  const left = [plan[0], plan[16], [-0.48, -39.22], [west, -39.24], [west, 0]]
  const right = [[east, 0], plan[1], plan[2], [24.08, -39.16], [east, -39.24]]
  for (const points of [left, right]) {
    level(points, aisle, slate)
    const start = points === left ? 0 : 1
    for (let i = start; i < start + 4; i++) wall(points[i], points[(i + 1) % points.length], aisle, -0.6, 0x90796b)
  }
  for (const [points, h] of [[[plan[16], plan[15], plan[14], left[2]], 5.9],
    [[...plan.slice(2, 7), right[3]], 5.31]]) {
    level(points, h, 0x706966)
    for (let i = 1; i < points.length; i++) wall(points[i - 1], points[i], h)
  }
  // The long slopes meet at a ridge slightly west of the gable axis.
  const peak = [ridge, 27.51, -39.24]
  for (const x of [west, east]) {
    const h = 27.51 - (x === west ? 1.006 : 0.977) * Math.abs(x - ridge)
    wall([x, 0], [x, -39.24], h, aisle - 0.012)
    face([[x, h, 0], [x, h, -39.24], peak, [ridge, 27.51, 0]], slate)
    const l = x === west ? x - 0.138 : x - 0.025
    f.box(l, h - 0.32, -39.26, l + 0.163, h + 0.02, 0, 0x657575)
  }
  const apse = [right[4], ...plan.slice(7, 14), left[3]]
  for (let i = 1; i < apse.length; i++) {
    const a = apse[i - 1], b = apse[i]
    const cornice = p => p === right[4] ? 27.51 - 0.977 * (east - ridge)
      : p === left[3] ? 27.51 - 1.006 * (ridge - west) : 21.46
    const A = point(a, cornice(a)), B = point(b, cornice(b))
    face([point(a, -0.6), point(b, -0.6), B, A], brick)
    face([peak, A, B], slate)
  }
}

// A pair of curved shoulders with a cusp. Each concentric order has a real return.
function pointed(x, spring, r, rise, z, n = 8) {
  const line = []
  for (let i = -n; i <= n; i++) {
    const t = 1 - Math.abs(i) / n
    line.push([x + Math.sign(i) * r * (1 - t * t), spring + rise * (1.24 * t - 0.24 * t * t), z])
  }
  return line
}
function connect(f, a, b, color) {
  for (let i = 1; i < a.length; i++) f.face([a[i - 1], a[i], b[i], b[i - 1]], color)
}
function arch(f, x, spring, radius, rise, z, t, color, segments = 5) {
  connect(f, pointed(x, spring, radius, rise, z, segments),
    pointed(x, spring, radius + t, rise + t * 1.24, z + 0.028, segments), color)
}
function opening(f, x, y, spring, radius, rise, layers, depth, cap, pane = glass) {
  const { face, box } = f
  const head = (r, z) => pointed(x, spring, radius + r, rise + r * 1.18, z)
  const surround = (r, z) => [[x - radius - r, y, z], ...head(r, z), [x + radius + r, y, z]]
  const wall = head(0, 0)
  if (f.brickFace) {
    for (let i = 1; i < wall.length; i++) {
      f.brickFace(wall[i - 1], wall[i], [wall[i][0], cap], [wall[i - 1][0], cap])
    }
  }
  const back = head(0, depth)
  face([[x - radius, y, depth], [x + radius, y, depth], back.at(-1), back[0]], pane, pane === glass ? 9.375 : 0)
  for (let i = 1; i < back.length; i++) face([back[i - 1], back[i], [x, spring, depth]], pane, pane === glass ? 9.375 : 0)
  connect(f, surround(0, depth), surround(0, 0.043), shade)
  for (let i = 0; i < layers; i++) {
    const r = i * 0.139, z = 0.043 + i * 0.084
    connect(f, surround(r, z), surround(r + 0.087, z + 0.1), i % 2 ? masonry : stone)
    connect(f, surround(r + 0.087, z + 0.1), surround(r + 0.139, z + 0.084), joint)
  }
  connect(f, surround(layers * 0.139, 0.043 + layers * 0.084), surround(layers * 0.139, -0.008), joint)
  box(x - radius - 0.11, y - 0.15, depth - 0.01, x + radius + 0.11, y, 0.168, stone)
}

function tracery(f, x, y, spring, radius, count, z) {
  const { box } = f
  const pitch = radius * 2 / count
  for (let i = 1; i < count; i++) {
    const u = x - radius + i * pitch, thick = i === count / 2 ? 0.085 : 0.067
    box(u - thick, y, z - 0.16, u + thick, spring + 0.08, z + 0.074, stone)
  }
  for (let i = 0; i < count; i++) {
    const u = x - radius + (i + 0.5) * pitch
    arch(f, u, spring, pitch / 2 - 0.066, pitch * 0.55, z + 0.083, 0.112, trim)
    for (const side of [-1, 1]) arch(f, u + side * 0.223 * pitch, spring + 0.13, 0.184 * pitch, 0.146 * pitch, z + 0.129, 0.05, masonry, 3)
    for (let h = y + 0.72; h < spring; h += 0.78) {
      box(u - pitch / 2 + 0.046, h, z - 0.103, u + pitch / 2 - 0.046, h + 0.049, z - 0.04, iron)
    }
  }
}

function quatrefoil(f, x, y, r, z) {
  const line = scale => Array.from({ length: 33 }, (_, i) => {
    const a = i * Math.PI / 16, radius = r * scale * (0.78 + 0.22 * Math.cos(4 * a))
    return [x + radius * Math.cos(a), y + radius * Math.sin(a), z + scale * 0.03]
  })
  connect(f, line(0.74), line(1), stone)
}

function elevation(m, f, ring) {
  const [a, b] = ring, unit = TILE / 4096, dx = (b[0] - a[0]) * unit / f.length, dz = (b[1] - a[1]) * unit / f.length
  const code = wallPlan(f.length, 24, 1, f.length, 0, 1905, 'blank').code
  function vertex(x, y) {
    return m.vertex(a[0] * unit + dx * x, y + deck, a[1] * unit + dz * x, brick, 3, code, x / 2.39)
  }
  f.brickFace = (...points) => {
    const ids = points.map(([x, y]) => vertex(x, y))
    if (ids.length === 3) m.indices.push(...ids)
    else m.quad(...ids)
  }
  const panel = (l, y, r, h) => f.brickFace([l, y], [r, y], [r, h], [l, h])
  const { face, box } = f
  function gable(l, x, r, eave, top) {
    const base = [[l, eave], [x, top], [r, eave]]
    f.brickFace(...base)
    face(base.map(([u, y]) => [u, y, -0.44]), masonry)
    for (const [u, y] of [base[0], base[2]]) {
      face([[u, y, 0.134], [x, top, 0.134], [x, top, -0.46], [u, y, -0.46]], stone)
      face([[u, y, 0.134], [x, top, 0.134], [x, top - 0.21, 0.134], [u, y - 0.21, 0.134]], trim)
      for (let i = 1; i < 6; i++) {
        const p = x + (u - x) * i / 6, h = top + (y - top) * i / 6
        box(p - 0.123, h - 0.12, -0.19, p + 0.123, h + 0.258, 0.104, stone)
      }
    }
  }
  for (const [l, x, r] of [[0, 3.24, west], [east, 21.26, f.length]]) {
    panel(l, -0.6, x - 1.002, aisle)
    panel(x + 1.002, -0.6, r, aisle)
    panel(x - 1.002, -0.6, x + 1.002, 1.77)
    opening(f, x, 1.77, 4.19, 1.002, 0.94, 3, -0.54, 6.91, dark)
    opening(f, x, 6.91, 10.89, 1.002, 2.02, 2, -0.281, aisle)
    tracery(f, x, 6.91, 10.89, 1.002, 2, -0.137)
    quatrefoil(f, x, 11.93, 0.44, -0.042)
    const high = x < 8 ? r : l
    f.brickFace([l, aisle], [r, aisle], [high, 17.93])
    face([[l, aisle, -0.362], [r, aisle, -0.362], [high, 17.93, -0.362]], brick)
    const low = high === l ? r : l
    face([[low, aisle, 0.085], [high, 17.93, 0.085], [high, 17.93, -0.369], [low, aisle, -0.369]], stone)
    box(l, 6.57, -0.05, r, 6.73, 0.136, masonry)
  }
  const x = 12.15
  panel(west, -0.6, 8.68, 24.02)
  panel(15.62, -0.6, east, 24.02)
  panel(8.68, -0.6, 10.34, 10)
  panel(13.96, -0.6, 15.62, 10)
  panel(10.34, -0.6, 13.96, 1.77)
  opening(f, x, 1.77, 5.68, 1.81, 2.89, 5, -0.65, 10, dark)
  opening(f, x, 10, 16.26, 3.47, 5.61, 4, -0.321, 24.02)
  tracery(f, x, 10, 16.26, 3.47, 6, -0.17)
  for (const s of [-1, 1]) {
    const center = x + s * 1.73
    arch(f, center, 16.26, 1.638, 2.99, -0.086, 0.151, stone, 8)
    for (const offset of [-1, 0, 1]) {
      const u = center + offset * 1.05
      const height = offset ? 0.657 : 1.194
      arch(f, u, 16.881, 0.43, height, -0.034, 0.093, stone)
      connect(f, pointed(u, 16.881, 0.43, -0.54, -0.033, 5), pointed(u, 16.881, 0.523, -0.68, -0.032, 5), stone)
    }
    quatrefoil(f, center, 18.54, 0.56, -0.018)
    arch(f, x + s * 0.74, 18.87, 0.67, 1.68, 0.025, 0.135, trim, 8)
    connect(f, pointed(x + s * 0.74, 18.87, 0.67, -1.14, 0.026), pointed(x + s * 0.74, 18.87, 0.805, -1.27, 0.027), stone)
  }
  quatrefoil(f, x, 20.842, 0.674, 0.018)
  box(8.24, 9.404, -0.016, 16.06, 9.87, 0.261, masonry)
  box(12.051, 9.48, 0.255, 12.249, 12.67, 0.545, stone)
  box(11.29, 11.76, 0.34, 13.01, 11.96, 0.56, trim)
  gable(7.92, 12.22, 16.56, 24.02, 29.58)
  for (const z of [-0.15, 0.04]) {
    face([[11.97, 29.28, z], [12.47, 29.28, z], [12.22, 30.65, z]], 0x708d92)
  }
  box(west, 22.87, -0.15, east, 23.1, 0.237, stone)
  box(west, 23.97, -0.15, east, 24.13, 0.287, trim)
  for (let i = 0; i < 14; i++) {
    const p = 6.467 + i * 0.861
    box(p - 0.397, 23.1, 0.001, p + 0.397, 23.97, 0.086, shade)
    arch(f, p, 23.13, 0.319, 0.724, 0.122, 0.095, stone, 3)
  }
  // Set the small pair into the thickened face of the high gable.
  box(11.45, 24.13, 0, 12.81, 26.02, 0.054, glass, 9.375)
  const cap = pointed(12.13, 26.02, 0.68, 1.18, 0.054)
  for (let i = 1; i < cap.length; i++) face([cap[i - 1], cap[i], [12.13, 26.02, 0.054]], glass, 9.375)
  arch(f, 12.13, 26.02, 0.68, 1.18, 0.065, 0.174, stone)
  tracery(f, 12.13, 24.14, 26.02, 0.68, 2, 0.163)
}

function spire(f, x, low, top, r, z) {
  const { face, box } = f
  const point = (i, radius, h) => [x + radius * Math.cos(i * Math.PI / 4), h, z + radius * Math.sin(i * Math.PI / 4)]
  for (let i = 0; i < 8; i++) {
    face([point(i, r, low), point(i + 1, r, low), [x, top, z]], i % 2 ? stone : masonry)
  }
  for (let i = 0; i < 5; i++) {
    const t = 0.096 + i * 0.19, y = low + t * (top - low), w = r * (1 - t), h = 0.16 * r
    for (const s of [-1, 1]) {
      box(x + s * w - h, y, z - h, x + s * w + h, y + 2.17 * h, z + h, joint)
    }
    box(x - h, y, z + w - h, x + h, y + 2.17 * h, z + w + h, stone)
  }
}
function tower(f, x, high) {
  const { box } = f
  const section = (r, y, h, front, c) => box(x - r, y, -0.55, x + r, h, front, c)
  const base = high ? 24.16 : 15.56, shaft = high ? 27.14 : 17.97
  section(high ? 1.096 : 0.797, 1.43, 2.23, 1.21, stone)
  section(high ? 1.014 : 0.727, 2.23, 6.65, 1.12, masonry)
  section(high ? 0.951 : 0.68, 6.65, base, 0.708, brick)
  section(high ? 1.095 : 0.804, 6.56, 6.77, 1.206, stone)
  section(0.758, base - 0.18, base + 0.12, 0.88, trim)
  section(0.54, base + 0.12, shaft, 0.6, stone)
  for (let h = base + 0.48; h < shaft; h += 0.396) section(0.549, h, h + 0.028, 0.614, masonry)
  arch(f, x, shaft - 0.413, 0.472, 0.65, 0.641, 0.129, joint)
  spire(f, x, shaft, high ? 30.98 : 20.91, 0.752, 0.131)
  if (high) {
    section(0.638, 6.77, 16.9, 0.984, masonry)
    section(0.753, 16.89, 17.11, 1.068, stone)
    section(0.43, 17.11, 19.18, 0.927, stone)
    spire(f, x, 19.18, 21.73, 0.53, 0.841)
    for (const s of [-1, 1]) {
      const u = x + s * 0.41
      box(u - 0.081, 6.77, 0.99, u + 0.081, 11.22, 1.104, stone)
      spire(f, u, 11.22, 12.94, 0.172, 1.038)
    }
  } else {
    section(0.76, 10.58, 10.76, 0.821, stone)
  }
}
function doors(f, x, central) {
  const { face, box } = f
  const r = central ? 1.692 : 0.969, y = central ? 4.37 : 4.19
  box(x - r, 1.8, -0.512, x + r, y, -0.393, 0x261f20)
  box(x - r, y, -0.519, x + r, y + 0.678, -0.332, oak)
  for (let i = 0; i < 6; i++) {
    const u = x - r + (i + 0.5) * r / 3
    box(u - r * 0.123, y + 0.069, -0.35, u + r * 0.123, y + 0.589, -0.317, 0x373337, 9.375)
  }
  for (const side of [-1, 1]) {
    const u = x + side * (r - 0.083)
    box(u - 0.079, 1.77, -0.42, u + 0.079, y, -0.201, oak)
    const outer = x + side * (r + 0.904)
    const leaf = (l, a, b, h, c, shift) => {
      const pt = (i, t) => [u + (outer - u) * i, t, -0.196 + i * 1.271 + shift]
      face([pt(l, a), pt(l, h), pt(b, h), pt(b, a)], c)
    }
    leaf(0, 1.83, 1, y, oak, 0)
    if (central) {
      for (let i = 0; i < 3; i++) {
        const p = 0.062 + i * 0.314
        leaf(p, 2.034, p + 0.241, 2.61, glass, 0.031)
        leaf(p, 2.74, p + 0.241, y - 0.091, glass, 0.031)
      }
    } else leaf(0.083, 2.03, 0.91, y - 0.135, 0x613723, 0.027)
  }
  if (central) {
    box(x - 1.79, 5.054, -0.47, x + 1.79, 5.52, 0.092, masonry)
    for (const sign of [-1, 1]) {
      const u = x + sign * 0.826, p = x + sign * 2.543
      arch(f, u, 5.54, 0.686, 1.355, -0.334, 0.119, stone)
      box(p - 0.464, 1.73, -0.13, p + 0.464, 6.61, 1.093, stone)
      box(p - 0.536, 6.61, 0.111, p + 0.536, 6.811, 1.154, trim)
      spire(f, p, 6.811, 8.84, 0.47, 0.817)
      box(p - 0.052, 1.71, 1.62, p + 0.052, 4.247, 1.727, iron)
      box(p - 0.226, 4.219, 1.466, p + 0.226, 4.796, 1.917, iron)
      box(p - 0.174, 4.29, 1.91, p + 0.174, 4.74, 1.933, 0xb4c0ce)
    }
    quatrefoil(f, x, 7.37, 0.872, -0.196)
  } else {
    arch(f, x, 5.1, 0.74, 0.841, 0.213, 0.084, stone)
    spire(f, x, 5.91, 6.925, 0.139, 0.246)
  }
}
function stair(f) {
  const { box, face } = f
  // Ten risers to street level. Side retaining cheeks stop short of the public walk.
  box(0.15, -0.54, -0.24, 24.15, 1.77, 1.646, stone)
  for (let i = 0; i < 9; i++) {
    const z = 1.646 + i * 0.332
    const y = 1.593 - 0.177 * i
    box(0.158, -0.49, z, 24.142, y - 0.049, z + 0.332, joint)
    box(0.149, y - 0.049, z, 24.151, y, z + 0.341, stone)
  }
  for (const x of [5.98, 18.181]) {
    box(x - 1.05, -0.23, 1.61, x + 1.05, 1.91, 4.63, stone)
    box(x - 1.117, 1.879, 1.63, x + 1.117, 2.09, 4.713, trim)
    for (const s of [-1, 1]) {
      const p = x + s * 0.924
      face([[p, 2, 4.51], [p, 2.12, 4.51], [p, 2.63, 1.302], [p, 2, 1.302]], shade)
    }
    face([[x - 0.924, 2.12, 4.51], [x + 0.924, 2.12, 4.51], [x + 0.924, 2.63, 1.302], [x - 0.924, 2.63, 1.302]], iron)
  }
  for (const x of [3.23, 10.662, 13.639, 21.277]) {
    const h = z => 2.68 - (z - 1.66) * 0.533
    for (const z of [1.68, 3.21, 4.646]) box(x - 0.036, 0, z - 0.036, x + 0.036, h(z), z + 0.036, iron)
    for (const dx of [-0.034, 0.034]) {
      face([[x + dx, h(1.61), 1.61], [x + dx, h(1.61) + 0.066, 1.61],
        [x + dx, h(4.74) + 0.066, 4.74], [x + dx, h(4.74), 4.74]], iron)
    }
  }
}
export function draw(m, spec) {
  const f = rowFrame(m, spec.ring[0], spec.ring[1], deck)
  shell(f, spec.ring)
  elevation(m, f, spec.ring)
  for (const x of [0.3, 6.04, 18.13, 23.92]) tower(f, x, x > 5 && x < 20)
  for (const x of [3.24, 12.15, 21.26]) doors(f, x, x === 12.15)
  stair(f)
  const side = rowFrame(m, spec.ring[1], spec.ring[2], deck)
  opening(side, 3.655, 6.9, 10.87, 1.037, 2.02, 2, 0.035, 14.36)
  tracery(side, 3.655, 6.9, 10.87, 1.037, 2, 0.163)
  quatrefoil(side, 3.655, 11.91, 0.448, 0.251)
}
