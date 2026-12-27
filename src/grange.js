import { Batch } from './tiles.js'
import { rad, clamp } from './geo.js'
import { indexSurface } from './surfaces.js'
import plan from './grange.json' with { type: 'json' }

// St Nicholas Park, measured on harbor/14-4826-6153 and ...6154. Metres east
// and downtown on the grid from Hamilton Grange. Landcover 1082395892;
// path groups 612166750 & 2340489380, steps 8590913922. Sections hold v,
// five u stations (edge, crest, scarp, toe, edge), crest & toe rises.
// Relief is illustrative, compressed back to street grade along both edges.
const { sections, trails } = plan
const c = Math.cos(29 * rad),
  s = Math.sin(29 * rad),
  x0 = 4775.78,
  z0 = -11964.8
const base = -0.765
const iron = 0x233735,
  stone = 0x847b72,
  cap = 0xd6ccaf
const mix = (a, b, t) => a + (b - a) * t
function within(u, v, margin = 0) {
  const i = sections.findIndex((r) => r[0] >= v)
  if (i <= 0) return false
  const a = sections[i - 1],
    b = sections[i],
    t = (v - a[0]) / (b[0] - a[0])
  return u >= mix(a[1], b[1], t) + margin && u <= mix(a[5], b[5], t) - margin
}
export function inGrange(x, z) {
  if (x < 4380 || x > 4890 || z < -12020 || z > -10980) return false
  const dx = x - x0,
    dz = z - z0
  return within(dx * c + dz * s, dz * c - dx * s, -1)
}

export function grange() {
  const m = new Batch()
  let seed = 1802
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const vertex = ([u, v, h], color, light = 1, kind = 0) =>
    m.vertex(x0 + c * u - s * v, h, z0 + s * u + c * v, color, light, kind)
  function face(p, color, light, kind) {
    const ix = p.map((a) => vertex(a, color, light, kind))
    for (let i = 2; i < ix.length; i++) m.indices.push(ix[0], ix[i - 1], ix[i])
  }
  const up = (a, h) => [a[0], a[1], a[2] + h]
  const rect = (a, b, l, r, h) => [
    [a, l, h],
    [a, r, h],
    [b, r, h],
    [b, l, h],
  ]
  const world = (u, v, h) => [u, v, h]
  function box(a, b, l, r, y, h, color, p = world, kind = 0) {
    const ring = (z) => rect(a, b, l, r, z).map((t) => p(...t))
    const top = ring(h),
      low = ring(y)
    face(top, color, 1.04, kind)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([low[i], low[j], top[j], top[i]], color, [0.95, 1, 0.76, 0.84][i], kind)
    }
  }
  const post = (x, z, w, lo, hi, color, p = world, kind) =>
    box(x - w, x + w, z - w, z + w, lo, hi, color, p, kind)
  const frame =
    (u, v, angle, h = 0) =>
    (x, z, y) => [
      u + x * Math.cos(angle) - z * Math.sin(angle),
      v + x * Math.sin(angle) + z * Math.cos(angle),
      y + h,
    ]
  const soil = []
  let last
  for (const [v, left, a, b, d, right, hi, lo] of sections) {
    const row = [
      [left, v, base],
      [a, v, base + hi],
      [b, v, base + hi],
      [d, v, base + lo],
      [right - 3, v, base + lo],
      [right, v, base],
    ]
    if (last)
      for (let i = 0; i < 5; i++) {
        for (const tri of [
          [last[i], row[i], row[i + 1]],
          [last[i], row[i + 1], last[i + 1]],
        ]) {
          soil.push(tri)
          face(tri, i === 2 ? 0x7f9f49 : i === 0 ? 0x557d48 : 0x94b655, 0.94 + 0.09 * rand(), 8)
        }
      }
    last = row
  }
  const sample = indexSurface(m.pos, m.indices.slice())
  const ground = (u, v) => sample(x0 + c * u - s * v, z0 + s * u + c * v, base)
  // Clip the paving to each sloping face, so the paths don't bridge hollows
  // or disappear into the hillside. Horizontal slices make the stair flights.
  function clip(poly, distance) {
    const out = []
    let a = poly.at(-1),
      d = distance(a)
    for (const b of poly) {
      const e = distance(b)
      if (d * e < 0) out.push(a.map((x, i) => mix(x, b[i], d / (d - e))))
      if (e >= 0) out.push(b)
      a = b
      d = e
    }
    return out
  }
  function stairs(poly) {
    const step = 0.16,
      ys = poly.map((p) => p[2])
    let y = Math.ceil(Math.min(...ys) / step) * step
    for (; y < Math.max(...ys) + step && poly.length >= 3; y += step) {
      const tread = clip(poly, (p) => y - p[2])
      if (tread.length >= 3) {
        face(
          tread.map(([x, z]) => [x, z, y + 0.08]),
          cap,
        )
        const edge = tread.filter((p) => Math.abs(y - p[2]) < 1e-6)
        if (edge.length === 2)
          face(
            [up(edge[0], 0.08), up(edge[1], 0.08), up(edge[1], step + 0.08), up(edge[0], step + 0.08)],
            stone,
          )
      }
      poly = clip(poly, (p) => p[2] - y)
    }
  }
  const paths = []
  trails.forEach((line, k) => {
    for (let j = 1; j < line.length; j++) {
      const [u, v] = line[j - 1],
        [U, V] = line[j],
        dx = U - u,
        dz = V - v,
        len = Math.hypot(dx, dz)
      const x = dx / len,
        z = dz / len,
        width = k === 3 ? 2.7 : k < 3 ? 1.95 : 1.45
      const along = ([a, b]) => (a - u) * x + (b - v) * z
      const across = ([a, b]) => (b - v) * x - (a - u) * z
      const stair = [2, 10, 11, 12, 13, 14, 17].includes(k) || (k === 15 && j === 2)
      for (const tri of soil) {
        if (tri.every((p) => p[1] < Math.min(v, V) - 4) || tri.every((p) => p[1] > Math.max(v, V) + 4))
          continue
        let poly = tri
        for (const side of [
          (p) => width + across(p),
          (p) => width - across(p),
          (p) => along(p) + 0.72,
          (p) => len + 0.72 - along(p),
        ]) {
          poly = clip(poly, side)
          if (poly.length < 3) break
        }
        if (poly.length < 3) continue
        if (stair) stairs(poly)
        else
          face(
            poly.map((p) => up(p, 0.036 + (k % 5) * 0.008 + (j % 2) * 0.004)),
            (k === 0 && j < 15) || k === 5 || k === 6 ? 0xc4b399 : 0xadaba0,
            0.98,
            -0.75,
          )
      }
      paths.push({ u, v, x, z, width, len, k, stair })
    }
  })

  // Hamilton Grange, ring of 2718146290. NPS exterior reference:
  // https://www.nps.gov/hagr/index.htm — gallery, first photograph.
  // Pale yellow clapboard above a flushed pink foundation. The axial porch
  // faces 141st. The interior is solid; only the stoop is walkable.
  const house = frame(0.1, 0, 6.9 * rad, base + 0.6)
  const butter = 0xf4d1a1,
    shell = 0xfff4dd,
    brick = 0xaa6052,
    pane = 0x455961,
    white = 0xfffdf0
  function block(a, b, l, r, y, h, col) {
    box(a, b, l, r, y, h, col, house)
  }
  function balusters(a, b, l, r, y, h = y) {
    const count = Math.ceil(Math.hypot(a - b, l - r) / 0.21)
    const point = (t, f) => house(mix(a, b, t), mix(l, r, t), mix(y, h, t) + f)
    for (let i = 0; i <= count; i++) {
      const t = i / count,
        w = 0.2 / count
      face([point(t - w, 0), point(t + w, 0), point(t + w, 0.81), point(t - w, 0.81)], shell)
    }
    for (const f of [0.04, 0.81])
      face([point(0, f), point(1, f), point(1, f + 0.087), point(0, f + 0.087)], white)
  }
  function windows(p, side) {
    const plane = (x, w, y, h, d, color) =>
      face(
        [
          [x - w, d, y],
          [x + w, d, y],
          [x + w, d, y + h],
          [x - w, d, y + h],
        ].map((q) => p(...q)),
        color,
      )
    // Overlapping clapboards read as a fine shadow below each course.
    const half = side ? 6.55 : 5.57
    for (let y = 2.25; y < 8.1; y += 0.173) plane(0, half, y, 0.012, 0.01, 0xe2b889)
    for (const x of side ? [-4.7, -1.45, 1.45, 4.7] : [-3.75, 0, 3.75]) {
      for (const y of [0.48, 2.63, 5.96]) {
        const door = x === 0 && y === 2.63
        if (x === 0 && y < 1) continue
        const h = y < 1 ? 1.15 : 1.89,
          w = door ? 0.82 : 0.55
        const floor = door ? 2.04 : y
        plane(x, w + 0.1, floor - 0.05, h + 0.15, 0.025, shell)
        plane(x, w, floor, h, 0.04, door ? 0x6b5342 : pane)
        if (!door) {
          for (const d of [-1, 1]) {
            if (!side) plane(x + d * 0.913, 0.25, y, h, 0.036, white)
            plane(x + d * 0.18, 0.017, y, h, 0.05, shell)
          }
          for (const t of [0.25, 0.5, 0.75])
            plane(x, w, y + t * h, t === 0.5 ? 0.062 : 0.024, 0.055, shell)
          box(x - w - 0.14, x + w + 0.14, 0.025, 0.15, y - 0.11, y - 0.02, white, p)
        } else {
          for (const d of [-1, 1]) {
            for (const t of [2.24, 3.03]) plane(d * 0.385, 0.3, t, 0.63, 0.062, 0x87674a)
            plane(d * 0.99, 0.17, 2.1, 1.91, 0.06, white)
            plane(d * 0.99, 0.13, 2.25, 1.66, 0.065, pane)
            for (let i = 1; i < 5; i++) plane(d * 0.99, 0.13, 2.25 + i * 0.33, 0.024, 0.074, shell)
            plane(d * 0.085, 0.032, 2.91, 0.14, 0.083, 0xd2a45d)
          }
          plane(0, 1.16, 3.94, 0.52, 0.069, shell)
          plane(0, 0.98, 3.99, 0.35, 0.075, pane)
          for (let i = -3; i <= 3; i++) plane(0.25 * i, 0.014, 3.99, 0.35, 0.085, white)
        }
      }
    }
  }
  let roofStart
  function mansion() {
    block(-5.65, 5.65, -6.65, 6.65, -0.25, 1.96, 0xb87869)
    block(-5.72, 5.72, -6.72, 6.72, 1.96, 2.08, shell)
    block(-5.65, 5.65, -6.65, 6.65, 2.08, 8.22, butter)
    roofStart = m.indices.length
    block(-5.77, 5.77, -6.77, 6.77, 8.12, 8.35, shell)
    block(-5.96, 5.96, -6.96, 6.96, 8.35, 8.52, white)
    block(-5.91, 5.91, -6.91, 6.91, 8.52, 8.57, 0x70675c)
    for (const i of [-1, 1]) {
      windows((x, z, h) => house(x, i * (6.65 + z), h), false)
      windows((x, z, h) => house(i * (5.65 + z), x, h), true)
      balusters(-5.4, 5.4, i * 6.4, i * 6.4, 8.57)
      balusters(i * 5.4, i * 5.4, -6.4, 6.4, 8.57)
      for (const j of [-1, 1]) {
        post(5.62 * i, 6.62 * j, 0.11, 2.06, 8.15, shell, house)
        const x = i * 3,
          z = j * 4
        block(x - 0.76, x + 0.76, z - 0.41, z + 0.41, 8.56, 9.86, brick)
        block(x - 0.83, x + 0.83, z - 0.48, z + 0.48, 9.73, 9.81, 0xcd8e70)
        block(x - 0.68, x + 0.68, z - 0.35, z + 0.35, 9.86, 9.88, 0x513e38)
      }
      // Paired end columns, balustraded gallery and porch roofs.
      const wing = (x, z, y) => house(i * x, z, y)
      face(
        rect(5.65, 9.25, -6.62, 6.62, 1.75).map((q) => wing(...q)),
        0xb3a490,
      )
      face(
        rect(5.65, 9.36, -6.75, 6.75, 5.19).map((q) => wing(...q)),
        0xddcfb8,
      )
      box(5.65, 9.25, -6.62, 6.62, 1.75, 2.04, shell, wing)
      box(5.65, 9.36, -6.75, 6.75, 5.19, 5.47, white, wing)
      box(5.65, 9.46, -6.85, 6.85, 5.47, 5.58, shell, wing)
      for (const z of [-6.39, -4, -1.33, 1.33, 4, 6.39]) {
        post(9, z, 0.24, -0.2, 1.75, shell, wing)
        post(9, z, 0.124, 2.04, 5.19, white, wing)
        post(9, z, 0.18, 5.02, 5.19, shell, wing)
      }
      for (const h of [2.04, 5.58]) {
        balusters(9 * i, 9 * i, -6.39, 6.39, h)
        for (const j of [-1, 1]) balusters(5.7 * i, 9 * i, j * 6.39, j * 6.39, h)
      }
      // Main and garden stairs, floor, roof and balusters.
      const porch = (x, z, y) => house(x, z * i, y)
      box(-2.18, 2.18, 6.65, 9.1, -0.08, 2.04, shell, porch)
      face(
        rect(-2.32, 2.32, 6.65, 9.24, 5).map((q) => porch(...q)),
        0xe3d7c2,
      )
      box(-2.32, 2.32, 6.65, 9.24, 5, 5.3, shell, porch)
      box(-2.42, 2.42, 6.65, 9.34, 5.3, 5.42, white, porch)
      balusters(-2.2, 2.2, i * 9.1, i * 9.1, 5.42)
      for (const j of [-1, 1]) {
        for (const x of [1.53, 2.01]) {
          post(j * x, 8.9, 0.12, 2.04, 5, white, porch)
          post(j * x, 8.9, 0.18, 2.04, 2.19, shell, porch)
          post(j * x, 8.9, 0.18, 4.84, 5, shell, porch)
        }
        for (const h of [5.42, 2.04]) balusters(j * 2, j * 2, i * 6.65, i * 9, h)
        balusters(j * 1.5, j * 1.5, i * 9.1, i * 12.58, 2.04, i < 0 ? 0.16 : 0.52)
      }
      for (let t = 0; t < 12; t++) {
        const a = 9.1 + t * 0.29,
          h = 2.04 - t * 0.16
        box(-1.52, 1.52, a, a + 0.29, -0.2, h, shell, porch)
        face(
          rect(-1.51, 1.51, a, a + 0.285, h + 0.005).map((q) => porch(...q)),
          0xc4c1ac,
        )
      }
    }
  }
  mansion()
  const houseEnd = m.indices.length

  // Furniture stays on the shoulders. Reserve straight runs for benches,
  // and keep the end landings of every flight unobstructed.
  const clear = (u, v, r, except) =>
    paths.every(({ u: a, v: b, x, z, width, len, k }) => {
      if (k === except) return true
      const t = clamp((u - a) * x + (v - b) * z, 0, len)
      return (u - a - x * t) ** 2 + (v - b - z * t) ** 2 > (width + r) ** 2
    })
  function lamp(u, v) {
    const y = ground(u, v)
    post(u, v, 0.18, y - 0.18, y + 0.4, iron)
    post(u, v, 0.073, y + 0.4, y + 3.7, iron)
    post(u, v, 0.18, y + 3.7, y + 4.14, 0xffe8b9, world, 9)
    post(u, v, 0.25, y + 4.14, y + 4.23, iron)
    const ring = rect(u - 0.25, u + 0.25, v - 0.25, v + 0.25, y + 4.23)
    for (let i = 0; i < 4; i++) face([ring[i], ring[(i + 1) % 4], [u, v, y + 4.5]], iron)
  }
  function bench(u, v, angle) {
    const p = frame(u, v, angle, ground(u, v))
    for (const x of [-0.77, 0.77]) {
      face([p(x, -0.24, -0.36), p(x, 0.24, -0.36), p(x, 0.18, 0.45), p(x, -0.18, 0.45)], iron)
      face([p(x, 0.14, 0.2), p(x, 0.21, 0.2), p(x, 0.4, 0.98), p(x, 0.33, 0.98)], iron)
    }
    for (let i = 0; i < 4; i++) {
      const z = -0.27 + 0.13 * i,
        h = 0.52 + i * 0.12
      face(
        rect(-1, 1, z, z + 0.112, 0.46).map((q) => p(...q)),
        0x527463,
      )
      face(
        [
          p(-1, 0.22 + i * 0.04, h),
          p(1, 0.22 + i * 0.04, h),
          p(1, 0.255 + i * 0.04, h + 0.1),
          p(-1, 0.255 + i * 0.04, h + 0.1),
        ],
        0x3e6156,
      )
    }
  }
  const excluded = (u, v) =>
    (v < 27 && u < 21) ||
    (v < 117 && u > 66) ||
    (v > 610 && v < 691 && u > 170) ||
    (v > 805 && u < 169) ||
    (u > 107 && u < 117 && v > 390 && v < 402)
  for (const { u, v, x, z, width, len, k, stair } of paths) {
    if (stair) {
      for (const side of [-1, 1]) {
        if (k === 17 && side === -1) continue // inside the switchback
        const point = (t, w, h) => {
          const a = u + x * t - side * z * (width + w),
            b = v + z * t + side * x * (width + w)
          return [a, b, ground(a, b) + h]
        }
        const n = Math.ceil(len / 3)
        for (let i = 0; i < n; i++) {
          const t = (len * i) / n,
            T = (len * (i + 1)) / n
          // Recess rail ends where another path joins the flight.
          if (
            !clear(...point(t, 0, 0).slice(0, 2), 0.4, k) ||
            !clear(...point(T, 0, 0).slice(0, 2), 0.4, k)
          )
            continue
          face(
            [point(t, -0.1, -0.25), point(T, -0.1, -0.25), point(T, -0.1, 0.43), point(t, -0.1, 0.43)],
            stone,
          )
          face(
            [point(t, 0.27, -0.25), point(T, 0.27, -0.25), point(T, 0.27, 0.43), point(t, 0.27, 0.43)],
            stone,
            0.79,
          )
          face(
            [point(t, -0.1, 0.43), point(T, -0.1, 0.43), point(T, 0.27, 0.43), point(t, 0.27, 0.43)],
            cap,
          )
          face([point(t, 0, 1), point(T, 0, 1), point(T, 0, 1.07), point(t, 0, 1.07)], iron)
          face(
            [point(t, 0, 0.43), point(t + 0.085, 0, 0.43), point(t + 0.085, 0, 1), point(t, 0, 1)],
            iron,
          )
          if (i === 0 || i === n - 1) {
            const [a, b, h] = point(i === 0 ? t : T, 0.07, 0)
            post(a, b, 0.23, h - 0.24, h + 0.68, stone)
            post(a, b, 0.255, h + 0.68, h + 0.76, cap)
          }
        }
      }
    } else if (k <= 4) {
      for (let t = 11; t < len - 5; t += 40) {
        const a = u + x * t - z * (width + 0.73),
          b = v + z * t + x * (width + 0.73)
        if (!excluded(a, b) && within(a, b, 2) && clear(a, b, 0.45)) lamp(a, b)
        const A = u + x * t + z * (width + 0.92),
          B = v + z * t - x * (width + 0.92)
        if (!excluded(A, B) && within(A, B, 2) && clear(A, B, 0.53)) bench(A, B, Math.atan2(-z, -x))
      }
    }
  }
  for (const p of [
    [-13, -28],
    [10, -16],
    [17, 19],
    [4, 39],
    [59, 13],
    [65, 48],
    [177, 914],
    [167, 979],
  ])
    lamp(...p)
  for (const p of [
    [-14, -19, 0.55],
    [13, -12, 1.1],
    [136, 855, 1.56],
    [151, 930, 0],
  ])
    bench(...p)

  // Low stone edging along the east bend, opening to the upper path.
  for (let i = 0; i < 23; i++) {
    const angle = 0.6 - i * 0.06
    const a = 3 + 14 * Math.cos(angle),
      b = -5 + 14 * Math.sin(angle)
    const p = frame(a, b, angle + Math.PI / 2, ground(a, b))
    box(-0.43, 0.43, -0.2, 0.2, -0.13, 0.27, i % 2 ? stone : 0x928678, p)
    box(-0.44, 0.44, -0.24, 0.24, 0.27, 0.34, cap, p)
  }
  for (const [u, v] of [
    [-7.3, -29],
    [-13.6, -29],
    [75, -27],
    [82, -27],
    [137, 993],
    [148, 993],
  ]) {
    const h = ground(u, v)
    post(u, v, 0.34, h - 0.17, h + 0.76, stone)
    post(u, v, 0.39, h + 0.76, h + 0.89, cap)
    post(u, v, 0.29, h + 0.89, h + 0.98, cap)
  }
  // Pitches 10051720302/12 and 8758417402/12, 8845502142. Court markings,
  // playground equipment, seating and plantings are illustrative.
  function court(u, v, angle, w, d, basket = true) {
    const p = frame(u, v, angle, ground(u, v) + 0.12)
    const stripe = (a, b, l, r, color = white, y = 0.022) =>
      face(
        rect(a, b, l, r, y).map((q) => p(...q)),
        color,
      )
    box(-w, w, -d, d, -0.24, 0, 0x597e75, p)
    stripe(-w + 0.72, w - 0.72, -d + 0.72, d - 0.72, 0x537784, 0.01)
    stripe(-w + 0.72, w - 0.72, -0.054, 0.054)
    for (const i of [-1, 1]) {
      stripe(i * (w - 0.73), i * (w - 0.62), 0.73 - d, d - 0.73)
      stripe(0.73 - w, w - 0.73, i * (d - 0.73), i * (d - 0.62))
      if (!basket) {
        box(-w + 0.5, w - 0.5, i * (d - 0.65), i * (d - 0.44), 0, 4, 0xabc0b7, p)
        box(-w + 0.51, w - 0.51, i * (d - 0.67), i * (d - 0.43), 1.1, 1.19, 0xbb4739, p)
        continue
      }
      const end = d - 0.75
      stripe(-1.97, 1.97, i * end, i * (end - 4), 0xb77859)
      for (const j of [-1, 1]) stripe(j * 1.94, j * 2.06, i * end, i * (end - 4), white, 0.03)
      stripe(-2, 2, i * (end - 4), i * (end - 4.1))
      post(0, i * end, 0.094, 0, 3.7, iron, p)
      box(-0.92, 0.92, i * (end - 0.1), i * (end - 0.25), 2.94, 4, white, p)
      box(-0.25, 0.25, i * (end - 0.25), i * (end - 0.72), 3, 3.07, 0xe26337, p)
      for (let t = 0; t < 14; t++) {
        const arc = (r, j) =>
          p(Math.cos((j * Math.PI) / 14) * r, i * (end - Math.sin((j * Math.PI) / 14) * r), 0.04)
        face([arc(5, t), arc(5, t + 1), arc(5.11, t + 1), arc(5.11, t)], white)
      }
    }
  }
  court(84.6, 72.8, -0.17, 9.65, 12.4)
  court(90.4, 99, -0.17, 8.85, 13, false)
  court(150.4, 818, Math.PI / 2, 6.25, 9.5)
  court(154.2, 834, Math.PI / 2, 7.4, 13.7)
  court(148, 951, -0.03, 10, 16.8)
  function play(u, v, a) {
    const p = frame(u, v, a, ground(u, v))
    box(-4.6, 4.6, -5.3, 5.3, -0.25, 0.09, 0xbc8962, p)
    for (const i of [-1, 1]) for (const j of [-1, 1]) post(i, j, 0.085, 0, 3.45, 0x276e78, p)
    box(-1.1, 1.1, -1.1, 1.1, 1.43, 1.58, 0xdd974d, p)
    const ring = rect(-1.35, 1.35, -1.35, 1.35, 3.45).map((q) => p(...q))
    for (let i = 0; i < 4; i++)
      face([ring[i], ring[(i + 1) % 4], p(0, 0, 4.33)], i % 2 ? 0xe7764a : 0xb44534)
    face([p(-0.5, 1, 1.58), p(0.5, 1, 1.58), p(0.5, 4.1, 0.23), p(-0.5, 4.1, 0.23)], 0xf7cd55)
    for (let i = 0; i < 7; i++)
      box(-0.7, 0.7, -1.3 - 0.29 * i, -1.01 - 0.29 * i, 0.09, 1.46 - 0.2 * i, 0x3f8896, p)
  }
  play(77, 47, -0.17)
  play(183, 643, -0.17)
  play(187, 672, -0.17)
  play(151, 886, 0)
  play(151, 907, 0)
  function fence(line) {
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1],
        [X, Z] = line[j]
      const point = (i, h) => {
        const a = mix(x, X, i / 6),
          b = mix(z, Z, i / 6)
        return [a, b, ground(a, b) + h]
      }
      for (let i = 0; i < 6; i++) {
        const [a, b, h] = point(i, 0)
        post(a, b, 0.046, h - 0.1, h + 1.3, iron)
        for (const f of [0.14, 1.15])
          face([point(i, f), point(i + 1, f), point(i + 1, f + 0.06), point(i, f + 0.06)], iron)
      }
    }
  }

  fence([
    [72, 364],
    [79, 348],
    [93, 353],
    [90, 369],
    [80, 380],
    [64, 374],
    [68, 367],
  ])

  // Uneven rings avoid repeating the same silhouette in the grove. Darken
  // the undersides to distinguish the overlapping crowns at walking height.
  function lens(u, v, y, r, d, high, low, color, n) {
    const ring = []
    for (let i = 0; i < n; i++) {
      const a = ((i + rand() * 0.41) * 2 * Math.PI) / n
      ring.push([u + r * Math.cos(a), v + d * Math.sin(a), y + high * 0.33 * (rand() - 0.5)])
    }
    const top = vertex([u + 0.16 * r, v, high + y], color, 1.19)
    const bottom = vertex([u - 0.11 * r, v + 0.12 * d, Math.max(-1.97, y - low)], color, 0.51)
    const band = ring.map((p) => vertex(p, color, 0.79 + rand() * 0.23))
    for (let i = 0; i < n; i++) {
      const a = band[i],
        b = band[(i + 1) % n]
      m.indices.push(top, b, a, bottom, a, b)
    }
  }
  // Bare rock 10051720392, 10051720422, 10051720472 and similar
  // glacial outcrops following the east face of the ridge.
  for (const [u, v] of [
    [26, 17],
    [34, 34],
    [52, -6],
    [61, 90],
    [88, 225],
    [92, 284],
    [76, 400],
    [105, 486],
    [139, 600],
  ]) {
    for (let i = 0; i < 11; i++) {
      const x = u + rand() * 12 - 6,
        z = v + rand() * 21 - 10,
        r = 1.28 + rand() * 2.8
      if (!clear(x, z, r + 0.35) || !within(x, z, r)) continue
      lens(x, z, ground(x, z) + 0.2, r, r * 0.91, 0.65 + rand(), 2.3, i % 2 ? 0x837c76 : 0x9e9483, 7)
    }
  }
  for (const [u, v] of [
    [3, -25],
    [-5, -13],
    [7, -10],
    [37, 4],
    [71, -2],
    [65, -22],
  ]) {
    const size = u > 20 ? 5.5 : 2.6
    for (let i = 0; i < 21; i++) {
      const x = u + (rand() * 2 - 1) * size,
        z = v + (rand() * 2 - 1) * size * 0.7
      if (!clear(x, z, 0.18) || Math.abs(x - 1.35) < 2) continue
      const y = ground(x, z)
      lens(x, z, y + 0.22, 0.61, 0.49, 0.45, 0.38, i % 2 ? 0x577b38 : 0x729e44, 5)
      face(rect(x - 0.13, x + 0.13, z - 0.11, z + 0.11, y + 0.66), [0xf0b076, 0xc46b80, 0xffe7cf][i % 3])
    }
  }
  const trees = []
  function tree(u, v, height) {
    const h = ground(u, v),
      r = 0.24 * height
    trees.push({ u, v, h, r })
    const p = frame(u, v, rand() * 3, h)
    const w = r * 0.055
    face(
      [p(-w, -w, -0.55), p(w, w, -0.55), p(0.07, 0.08, height * 0.68), p(-0.07, -0.08, height * 0.68)],
      0x5a4938,
    )
    face(
      [p(-w, w, -0.55), p(w, -w, -0.55), p(0.07, -0.08, height * 0.68), p(-0.07, 0.08, height * 0.68)],
      0x79654c,
    )
    face(rect(u - w, u + w, v - w, v + w, h + 1), 0x695442)
  }
  for (let v = -20; v < 989; v += 12)
    for (let u = -22; u < 205; u += 12) {
      const a = u + rand() * 9,
        b = v + rand() * 10
      if (!within(a, b, 3) || excluded(a, b) || !clear(a, b, 1.65) || rand() < 0.16) continue
      if ((a < 18 && b < 34) || (b > 340 && b < 380 && a < 95 && a > 62)) continue
      tree(a, b, 10 + rand() * 9)
    }
  for (const [x, z, h] of [
    [-20, -8, 15],
    [-14, 9, 15],
    [-15, 27, 12],
    [14, -22, 11],
    [18, 1, 14],
    [21, 26, 14],
    [4, 30, 16],
  ])
    tree(x, z, h)
  const walkEnd = m.indices.length
  for (const { u, v, h, r } of trees) {
    const color = [0x547d3c, 0x678c3d, 0x839f40, 0x588242, 0x466f43][Math.floor(rand() * 5)]
    lens(u, v, h + r * 3, r, r, r * 1.35, r * 1.48, color, 7)
    lens(u - r * 0.62, v + r * 0.28, h + r * 2.65, r * 0.74, r * 0.86, r, r * 0.94, color, 5)
    lens(u + r * 0.56, v - r * 0.39, h + r * 2.68, r * 0.78, r * 0.76, r, r * 0.85, color, 5)
  }
  // Preserve the porch landing and foundation, not the roof or tree crowns.
  const packed = m.pack(),
    walk = []
  for (let i = 0; i < walkEnd; i += 3) {
    const a = m.indices[i],
      b = m.indices[i + 1],
      c = m.indices[i + 2]
    if (
      i >= roofStart &&
      i < houseEnd &&
      Math.max(m.pos[a * 3 + 1], m.pos[b * 3 + 1], m.pos[c * 3 + 1]) > 2.4
    )
      continue
    walk.push(a, b, c)
  }
  packed.walkIndex = new Uint32Array(walk)
  return packed
}
