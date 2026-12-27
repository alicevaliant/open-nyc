import earcut from 'earcut'
import { Batch } from './tiles.js'
import { poolCenters, poolHalf, poolCos as c, poolSin as s } from './memorial.js'
import site from './plaza.json' with { type: 'json' }

// Memorial outline, planting and street furniture © OpenStreetMap contributors,
// ODbL (scripts/plaza.py). Heights below are relative to the granite surface.
const grade = -0.715
const stone = 0xc4c1ba,
  steel = 0x828e90,
  iron = 0x343c3d
const offset = ([x, z], u, v) => [x + c * u - s * v, z + s * u + c * v]
const rectangle = (p, u, v) => [offset(p, -u, -v), offset(p, u, -v), offset(p, u, v), offset(p, -u, v)]
const lerp = ([x, z], [a, b], t) => [x + (a - x) * t, z + (b - z) * t]

function face(m, loop, h, color, holes = []) {
  const points = loop.concat(...holes)
  const starts = []
  let start = loop.length
  for (const ring of holes) {
    starts.push(start)
    start += ring.length
  }
  const base = m.pos.length / 3
  for (const [x, z] of points) {
    // Reuse the scored street-paving material with a smaller rectangular
    // granite module and the joints rotated into the towers' grid.
    if (holes.length)
      m.vertex(x, grade + h, z, color, (z * c - x * s) * 2.75, -2, (x * c + z * s) * 1.375)
    else m.vertex(x, grade + h, z, color)
  }
  for (const i of earcut(points.flat(), starts)) m.indices.push(base + i)
}

function wall(m, a, b, bottom, top, color, light = 1, kind = 0) {
  const v = ([x, z], y) => m.vertex(x, grade + y, z, color, light, kind)
  m.quad(v(a, bottom), v(b, bottom), v(b, top), v(a, top))
}

function solid(m, points, bottom, top, tint, lid = tint) {
  for (let i = 0; i < points.length; i++) {
    const a = points[i],
      b = points[(i + 1) % points.length]
    const dx = b[0] - a[0],
      dz = b[1] - a[1]
    wall(m, a, b, bottom, top, tint, 0.81 + (0.15 * (dx + dz)) / Math.hypot(dx, dz))
  }
  if (lid !== null) face(m, points, top, lid)
}

function beds(m, rings, h, colors) {
  for (const [i, ring] of rings.entries()) {
    // Separate the shared edges of the interleaved garden and grass ways.
    const center = ring.reduce(([x, z], [a, b]) => [x + a / ring.length, z + b / ring.length], [0, 0])
    solid(
      m,
      ring.map((p) => lerp(p, center, 0.007)),
      0,
      h,
      stone,
      colors[i % colors.length],
    )
  }
}

const bark = 0x665346
function trunk(m, [x, z], radius, h, angle) {
  for (let i = 0; i < 4; i++) {
    const edge = (t) => [x + radius * Math.cos(t), z + radius * Math.sin(t)]
    const t = angle + (i * Math.PI) / 2
    wall(m, edge(t), edge(t + Math.PI / 2), 0, h, bark, 0.82 - 0.19 * Math.cos(t))
  }
}

function branch(m, [x, z], y, angle, span, rise, r) {
  const v = (l, h, w) =>
    m.vertex(
      x + l * Math.cos(angle) - w * Math.sin(angle),
      grade + h,
      z + l * Math.sin(angle) + w * Math.cos(angle),
      bark,
    )
  m.quad(v(0, y, -r), v(0, y, r), v(span, y + rise, r * 0.45), v(span, y + rise, -r * 0.45))
  m.quad(
    v(0, y - r, 0),
    v(0, y + r, 0),
    v(span, y + rise + r * 0.45, 0),
    v(span, y + rise - r * 0.45, 0),
  )
}

// Stagger the two belts to break up the outline; keep the long sight lines
// under the high crowns open in both directions down the planting rows.
function crown(m, [x, z], low, h, r, angle, color) {
  const foot = m.vertex(x, grade + low, z, color, 0.44)
  const tip = m.vertex(x + r * 0.18 * Math.sin(angle), grade + low + h, z, color, 1.17)
  function belt(phase, radius, height, light) {
    const row = []
    for (let i = 0; i < 7; i++) {
      const a = phase + (i * 2 * Math.PI) / 7
      const f = r * radius * (1 + 0.13 * Math.cos(a * 4 + angle))
      row.push(
        m.vertex(
          x + f * Math.cos(a),
          grade + low + h * (height + 0.082 * Math.sin(3 * a)),
          z + f * Math.sin(a),
          color,
          light - 0.16 * Math.cos(a) + 0.09 * Math.sin(5 * a),
        ),
      )
    }
    return row
  }
  const lower = belt(angle, 0.94, 0.27, 0.72)
  const upper = belt(angle + 0.42, 0.81, 0.73, 0.98)
  for (let i = 0; i < 7; i++) {
    const j = (i + 1) % 7
    m.indices.push(foot, lower[j], lower[i], tip, upper[i], upper[j])
    m.quad(lower[i], lower[j], upper[j], upper[i])
  }
}

function grove(m) {
  const oaks = [0x798d46, 0x698347, 0x819550, 0x768545, 0x627d45]
  for (const i of site.grates) {
    const p = site.oaks[i]
    m.flat(rectangle(p, 0.66, 0.66), grade + 0.019, 0x757267)
    for (const v of [-0.47, -0.27, 0.27, 0.47]) {
      m.flat(rectangle(offset(p, 0, v), 0.54, 0.038), grade + 0.032, 0x41403a)
    }
  }
  for (const [i, p] of site.oaks.entries()) {
    const a = i * 2.39996,
      r = 3.12 + 0.43 * Math.sin(i * 19.4)
    const fork = 2.75 + 0.36 * Math.sin(a)
    trunk(m, p, 0.21, fork + 1.8, a)
    branch(m, p, fork, a, 1.25, 2, 0.105)
    branch(m, p, fork + 0.26, a + 2.8, 1.47, 1.94, 0.09)
    crown(m, p, fork + 1.07, r * 2.12, r, a, oaks[i % oaks.length])
  }
}

function survivor(m) {
  const p = site.pear
  // The recovered Callery pear has a low, spreading, many-stemmed habit.
  trunk(m, p, 0.41, 2.65, 0.2)
  for (let i = 0; i < 7; i++) {
    const t = (i * Math.PI * 2) / 7
    const q = [p[0] + Math.cos(t) * 2.17, p[1] + Math.sin(t) * 2.17]
    branch(m, p, 1.24 + i * 0.18, t, 2.4, 3.25, 0.2)
    crown(m, q, 3.38 + i * 0.14, 4.36 + Math.sin(t * 3), 2.14, t, 0x88a84f)
  }
  crown(m, p, 4, 5.96, 2.77, 0.2, 0x799846)
  const circle = (i) => offset(p, 0.78 * Math.cos((i * Math.PI) / 8), 0.78 * Math.sin((i * Math.PI) / 8))
  for (let i = 0; i < 16; i++) {
    const a = circle(i),
      b = circle(i + 1)
    solid(m, rectangle(a, 0.023, 0.023), 0, 1.05, iron)
    for (const h of [0.37, 0.7, 1]) wall(m, a, b, h, h + 0.033, iron)
  }
}

// The Memorial Glade is the oblique walk through the clearing west of the
// pear. Approximate alignment from the 2024 OTI orthophoto. Six faceted
// granite forms and steel inlays; no invented names or inscriptions.
function glade(m) {
  const p = (u, v) => offset(poolCenters[1], -65.4 + u + 0.14 * v, v - 0.14 * u)
  const slab = (a, b, r) => [p(-r, a), p(r, a), p(r, b), p(-r, b)]
  for (let i = -9; i < 9; i++) {
    solid(m, slab(2 * i, 2 * i + 1.955, 2.35), 0, 0.158, 0x75736f, i % 2 ? 0xbab8b2 : 0xb6b3ae)
  }
  for (const side of [-1, 1]) {
    const end = 16.6 * side
    solid(m, slab(end - 0.33, end + 0.33, 1.82), 0.15, 0.21, iron)
    for (let i = 0; i < 3; i++) {
      const v = (i - 1) * 10.4 + side * 1.55
      const vertex = (u, t, h, color, light) => {
        const [x, z] = p(side * (2.93 + u), v + t)
        return m.vertex(x, grade + h, z, color, light)
      }
      const granite = 0x92918d
      // The wide end of each stone rises above the walkway at a different pitch.
      const h = 1.45 + 0.11 * i + 0.08 * side
      const a = vertex(-0.76, -2.31, 0, granite, 0.48),
        b = vertex(0.84, -2.31, 0, granite, 0.64)
      const d = vertex(-0.76, 2.03, 0, granite, 0.58),
        e = vertex(0.84, 2.03, 0, granite, 0.72)
      const A = vertex(-0.76, -2.31, 0.26, granite, 0.88),
        B = vertex(0.84, -2.31, 0.26, granite, 1)
      const D = vertex(-0.76, 2.45, h, granite, 1.02),
        E = vertex(0.84, 2.45, h, granite, 1.18)
      m.quad(a, b, B, A)
      m.quad(a, A, D, d)
      m.quad(b, B, E, e)
      m.quad(d, D, E, e)
      m.quad(A, B, E, D)
      for (const t of [-1.3, 0.84]) {
        const inset = (u, z) => vertex(u, z, 0.286 + ((z + 2.31) * (h - 0.26)) / 4.76, 0x564e47, 1)
        m.quad(inset(-0.76, t), inset(0.84, t + 0.42), inset(0.84, t + 0.52), inset(-0.76, t + 0.1))
      }
    }
  }
}

// Two low silver service structures along West Street. The ribbed metal
// upper shells slightly overhang the darker ground-level ventilation grilles.
function service(m, base, shell, sill) {
  solid(m, base, 0, sill, 0x47575b, null)
  face(m, shell, sill, 0x59676c)
  // The roof itself is above walkSurface's headroom filter.
  face(m, base, 2, iron)
  solid(m, shell, sill, 8, 0xaab7bc, 0x8d9899)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    const a = shell[i],
      b = shell[j]
    const length = Math.hypot(a[0] - b[0], a[1] - b[1])
    const count = Math.floor(length / 0.62)
    const outer = (p) => [p[0] + (0.17 * (b[1] - a[1])) / length, p[1] - (0.17 * (b[0] - a[0])) / length]
    for (let k = 0; k < count; k++) {
      const p = lerp(a, b, k / count)
      wall(m, p, outer(p), sill, 8, 0x68767b)
      wall(m, outer(p), outer(lerp(a, b, (k + 0.25) / count)), sill, 8, 0xcbcfd0)
    }
    wall(m, a, b, 8, 8.17, steel)
    for (let y = 0.22; y < sill - 0.08; y += 0.2) {
      const edge = (p) => lerp(p, outer(p), 0.25)
      wall(m, edge(base[i]), edge(base[j]), y, y + 0.07, steel)
    }
    for (let k = 0; k < 4; k++) {
      wall(m, lerp(a, b, k / 4), lerp(a, b, (k + 0.94) / 4), sill - 0.16, sill, steel)
    }
  }
}

function furniture(m) {
  for (const p of site.benches) {
    solid(m, rectangle(p, 0.51, 0.19), 0, 0.28, 0x7b7b76)
    solid(m, rectangle(p, 0.67, 0.33), 0.28, 0.49, 0xb5b1a9, 0xd3d0c7)
    const q = offset(p, 0, -0.2)
    wall(m, offset(q, -0.45, 0), offset(q, 0.45, 0), 0.2, 0.26, 0xffe3b2, 1, 9)
  }
  for (const p of site.lamps) {
    if (Math.hypot(p[0] + 726, p[1] - 340) < 1) continue // Cortlandt station entrance
    solid(m, rectangle(p, 0.105, 0.105), 0, 6.4, iron)
    solid(m, rectangle(p, 0.24, 0.24), 6.4, 6.62, steel)
    solid(m, rectangle(p, 0.33, 0.33), 6.98, 7.07, iron)
    const rim = rectangle(p, 0.21, 0.21)
    for (let i = 0; i < 4; i++) wall(m, rim[i], rim[(i + 1) % 4], 6.62, 6.98, 0xffedc9, 1, 9)
  }
}

function flag(m) {
  solid(m, rectangle(site.pole, 0.08, 0.08), 0, 15, steel)
  // Give the cloth a shallow fold; its stripes share edges, not overlapping sheets.
  const v = (t, row, color, side = 0) => {
    const k = Math.floor(t)
    const fold = Math.sin(k * 1.4) * (k + 1 - t) + Math.sin((k + 1) * 1.4) * (t - k)
    const [x, z] = offset(site.pole, t * 0.57, fold * 0.29 + side * 0.01)
    return m.vertex(x, grade + 14.82 - row * 0.14 - t * 0.05, z, color, 1 - 0.09 * Math.sin(t * 1.4))
  }
  for (let t = 0; t < 6; t++)
    for (let r = 0; r < 13; r++) {
      const color = t < 2 && r < 7 ? 0x394567 : r % 2 ? 0xf0e9d9 : 0xb64146
      m.quad(v(t, r, color), v(t + 1, r, color), v(t + 1, r + 1, color), v(t, r + 1, color))
    }
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 6 - (row % 2); col++) {
      const t = 0.23 + (col + 0.5 * (row % 2)) * 0.32,
        r = 0.55 + 0.73 * row
      for (const side of [-1, 1]) {
        const mark = (x, y) => v(x, y, 0xf0e9d9, side)
        m.quad(mark(t - 0.04, r), mark(t, r - 0.16), mark(t + 0.04, r), mark(t, r + 0.16))
      }
    }
  }
}

export function plaza() {
  const m = new Batch()
  face(
    m,
    site.border,
    0,
    stone,
    poolCenters.map((p) => rectangle(p, poolHalf, poolHalf)),
  )
  beds(m, site.lawns, 0.079, [0x94a966, 0x99ad67, 0x90a365])
  beds(m, site.gardens, 0.128, [0x627643, 0x697e47, 0x617846])
  grove(m)
  survivor(m)
  glade(m)
  service(
    m,
    [
      [-847.26, 218.6],
      [-836.85, 224.49],
      [-844.09, 257.53],
      [-854.5, 251.64],
    ],
    [
      [-847.1, 217.5],
      [-833.9, 224.8],
      [-842.5, 258.1],
      [-855.3, 255.2],
    ],
    3,
  )
  service(
    m,
    [
      [-854.2, 266.8],
      [-847.2, 270.6],
      [-852.3, 294.3],
      [-859.2, 290.4],
    ],
    [
      [-853.8, 264.8],
      [-845.0, 269.6],
      [-851.1, 296.0],
      [-859.4, 291.7],
    ],
    2.5,
  )
  furniture(m)
  flag(m)
  return m.pack()
}
