import { Batch } from './tiles.js'
import { clamp } from './geo.js'

// Mount Morris. Metres along 120th (+u) and down Fifth (+v). Traced from
// OpenFreeMap 14/4826/6154: paths 466938690, stairs 1043438390, terraces
// 2984134282/4292, tower 2960386152, theater between 36603400 shells.
// Relative heights and stonework interpreted from NYS Parks' National Register
// survey, MarcusGarveyParkManhattanNewYorkCo.pdf (pp 5–7), not surveyed grades.
const c = Math.cos(0.506),
  s = Math.sin(0.506)
const summit = 20.45,
  court = 19.55,
  grade = -0.78
const tau = Math.PI * 2,
  schist = 0x726c64,
  granite = 0xc3bba9,
  slate = 0x89887c,
  iron = 0x374343,
  ivory = 0xf8efd8,
  cream = 0xd6cdb8,
  bronze = 0xa87b46
const along = (a, b, t) => a + (b - a) * t
const at = (p, q, t) => p.map((d, i) => along(d, q[i], t))
const raise = ([x, z, h], d) => [x, z, h + d]
const ring = (u, v, r, a, h) => [u + r * Math.cos(a), v + r * Math.sin(a), h]

// Exclude generic trunks only on the raised paths, rock and seating fan.
function onHill(u, v) {
  return (
    (u > -47 &&
      u < 94 &&
      v > -103 &&
      v < 111 &&
      Math.hypot((u - 23) / 76, (v + 3) / 118) < 1 &&
      (v > -65 || u > 15 - (v + 65) * 0.37)) ||
    (u > -75 && u < -42 && Math.abs(v + 28) < 23) ||
    (v > 90 && v < 113 && u > -26 && u < 11)
  )
}
export function marcusClearing(x, z) {
  const dx = x - 5063,
    dz = z + 10063
  const u = dx * c + dz * s,
    v = dz * c - dx * s
  return (
    onHill(u, v) ||
    (u > 18 && u < 39 && v >= -109 && v <= -99) ||
    (v >= 110 && v < 118 && u > -28 && u < -18)
  )
}

// Approaches share landings. The eastern flight forks, once toward the
// oval and once toward the tower. Height is absolute world y.
const routes = [
  [
    [-23.7, 116.6, grade],
    [-23.7, 110, grade],
    [-21.9, 104.8, 1],
    [-18.5, 99.8, 2.2],
    [-13.2, 96.3, 3.4],
    [-8.4, 94.7, 4.3],
    [1.2, 95.1, 5.5],
  ],
  [
    [7, 91, 5.5],
    [9.4, 79, 7.3],
    [2.5, 68.5, 9.6],
    [-1.9, 55.9, 11.6],
    [1, 45, 13.8],
    [1, 36, 15],
    [-2, 20, 16.6],
  ],
  [
    [-2, 20, 16.6],
    [5.5, 20, 18.7],
    [8.8, 20, 19.2],
    [8.8, 28, summit],
    [11.5, 28, summit],
  ],
  [
    [-43, -28, grade],
    [-31, -28, 2.2],
    [-30.5, -50, 6],
    [-26, -57, 7],
    [-15, -61, 8],
    [-11, -59, 8.5],
    [-12, -39, 10.8],
    [-8.3, -17, 12.6],
    [-8, 2, 14.4],
    [-2, 20, 16.6],
  ],
  [
    [94, 26, grade],
    [89.9, 27.3, grade],
    [84, 29, 0.9],
    [79, 32, 2.3],
    [73, 41, 4.7],
    [71.4, 53, 7.8],
    [64, 58, 7.8],
    [60, 51, 7.8],
    [60, 43, 7.8],
    [58.7, 28, 10.5],
    [56.2, 13.3, 12.5],
    [53.3, 1.5, 14.4],
    [45, -14.4, 18.7],
    [48, -17, 19.15],
    [51, -23, court],
    [49, -27.5, court],
  ],
  [
    [53.3, 1.5, 14.4],
    [48, 4.4, 15.3],
    [40, 12, 17.7],
    [37.8, 22.5, 19.4],
    [37.8, 30.8, summit],
    [34.8, 30.8, summit],
  ],
  [
    [22.2, -106, grade],
    [28.4, -103, 1],
    [34, -102.6, 1],
    [44, -100, 4],
    [49.6, -91, 7],
    [49, -87, 8],
    [43.4, -65, 14.2],
    [44.7, -54, 16.2],
    [42.8, -44.4, 17.6],
    [48.4, -38, 18.7],
    [52.5, -31, court],
    [52.5, -27.5, court],
    [49, -27.5, court],
  ],
]

export function marcus() {
  const m = new Batch()
  let seed = 571
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const vertex = ([u, v, h], color, light = 1, kind = 0) =>
    m.vertex(5063 + c * u - s * v, h, -10063 + s * u + c * v, color, light, kind)
  function quad(points, color, l, k) {
    m.quad(...points.map((p) => vertex(p, color, l, k)))
  }
  function face(a, b, d, color, l) {
    quad([a, b, raise(b, d), raise(a, d)], color, l)
  }
  function pad(points, color, light = 1, depth = 0) {
    quad(points, color, light)
    if (depth)
      for (let i = 0; i < 4; i++)
        face(points[i], points[(i + 1) % 4], -depth, color, [0.78, 0.86, 0.62, 0.69][i])
  }
  function rect(a, b, l, r, h, color, d = 0, light = 1) {
    pad(
      [
        [a, l, h],
        [b, l, h],
        [b, r, h],
        [a, r, h],
      ],
      color,
      light,
      d,
    )
  }
  function post(x, z, y, h, r, color) {
    rect(x - r, x + r, z - r, z + r, h, color, h - y)
  }
  function disc(x, z, r, y, n, color, depth = 0) {
    const center = vertex([x, z, y], color)
    for (let i = 0; i < n; i++) {
      const a = ring(x, z, r, (tau * i) / n, y),
        b = ring(x, z, r, (tau * (i + 1)) / n, y)
      m.indices.push(center, vertex(b, color), vertex(a, color))
      if (depth) face(a, b, -depth, schist, 0.8 + 0.13 * Math.sin(i))
    }
  }
  // Clip the irregular rock face back under the granite steps. A narrow
  // retaining face on each side joins every run to the ground below it.
  const edges = []
  for (const route of routes)
    for (let i = 1; i < route.length; i++) {
      const [x, z, h] = route[i - 1],
        [X, Z, H] = route[i],
        a = X - x,
        b = Z - z
      edges.push({ x, z, h, a, b, rise: H - h, len: a * a + b * b })
    }
  function relief(x, z) {
    let y =
      19.05 -
      21 * Math.max(0, (Math.hypot((x - 22) / 67, (z + 6) / 104) - 0.42) / 0.58) +
      1.75 * (random() - 0.5)
    if (z < -60) y = Math.min(y, (x - 13 + (z + 60) * 0.38) * 0.45)
    for (const e of edges) {
      const dx = x - e.x,
        dz = z - e.z,
        t = clamp((dx * e.a + dz * e.b) / e.len, 0, 1)
      const d = (dx - e.a * t) ** 2 + (dz - e.b * t) ** 2
      if (d < 225) y = Math.min(y, e.h + e.rise * t - 0.56 + Math.max(0, Math.sqrt(d) - 4.6) * 1.4)
    }
    if (Math.hypot(x - 7, z - 96) < 10) y = Math.min(y, 5.1)
    if (Math.hypot(x - 62, z - 51) < 11) y = Math.min(y, 7.3)
    return Math.max(-1.48, Math.min(y, 18.9))
  }
  const trees = []
  function terrain() {
    let prev
    for (let z = -106; z <= 110; z += 3) {
      const row = []
      for (let x = -47; x <= 94; x += 3) {
        const y = relief(x, z),
          point = [x, z, y]
        const color =
          y < 3 ? 0x86a553 : y > 7 && Math.sin(x * 0.24 + z * 0.1) > 0.49 ? 0x726e60 : 0x638042
        row.push(vertex(point, color, 0.88 + random() * 0.19, 8))
        const i = row.length - 1
        if (
          prev &&
          i &&
          [row[i], row[i - 1], prev[i], prev[i - 1]].some((k) => m.pos[k * 3 + 1] > -1.47)
        )
          m.quad(prev[i - 1], row[i - 1], row[i], prev[i])
        if (!onHill(x, z) || (x > -9 && x < 55 && z > -51 && z < 41) || random() > 0.071) continue
        const near = edges.some((e) => {
          const a = x - e.x,
            b = z - e.z,
            t = clamp((a * e.a + b * e.b) / e.len, 0, 1)
          return (a - t * e.a) ** 2 + (b - t * e.b) ** 2 < 22
        })
        if (!near && Math.hypot(x - 62, z - 51) > 11 && Math.hypot(x - 7, z - 96) > 10) trees.push(point)
      }
      prev = row
    }
  }

  // Offset both sides by the intersection of adjacent perpendiculars, so
  // turns meet without a gap or a sliver of step jutting through the railing.
  function normal(p, q) {
    const x = q[0] - p[0],
      z = q[1] - p[1],
      d = Math.hypot(x, z)
    return [-z / d, x / d]
  }
  function flight(path, w = 1.55) {
    const stations = path.map((p, i) => {
      const a = i ? normal(path[i - 1], p) : normal(p, path[1])
      const b = i + 1 < path.length ? normal(p, path[i + 1]) : a
      const d = 1 + a[0] * b[0] + a[1] * b[1]
      return (offset, h = p[2]) => [
        p[0] + (offset * (a[0] + b[0])) / d,
        p[1] + (offset * (a[1] + b[1])) / d,
        h,
      ]
    })
    for (let k = 1; k < path.length; k++) {
      const start = stations[k - 1],
        end = stations[k],
        h = path[k - 1][2],
        H = path[k][2]
      const steps = Math.max(1, Math.ceil((H - h) / 0.163))
      const p = (r, t, y) => at(start(r, y), end(r, y), t)
      for (let j = 0; j < steps; j++) {
        const t = j / steps,
          u = (j + 1) / steps,
          Y = along(h, H, u)
        const a = p(-w, t, Y),
          b = p(w, t, Y),
          d = p(w, u, Y),
          e = p(-w, u, Y)
        quad([a, b, d, e], granite, 0.95 + random() * 0.08)
        if (h < H) face(a, b, (h - H) / steps, slate, 0.78)
      }
      for (const side of [-1, 1]) {
        const a = side * w,
          b = side * (w + 0.32)
        // Leave the split at 53.3 and shared west landing at -2 open.
        const open =
          k === 1 ||
          k === path.length - 1 ||
          h === H ||
          [53.3, -2].includes(path[k][0]) ||
          [53.3, -2].includes(path[k - 1][0])
        const rise = open ? 0 : 0.53
        const lo = start(a, h + rise),
          hi = end(a, H + rise),
          A = start(b, h + rise),
          B = end(b, H + rise)
        if (open) {
          quad([lo, hi, end(a, -1.85), start(a, -1.85)], schist, 0.87)
          continue
        }
        quad([A, B, end(b, -1.85), start(b, -1.85)], schist, 0.87)
        face(lo, hi, -0.75, schist)
        quad([lo, hi, B, A], granite)
        const rail = side * (w + 0.145)
        face(start(rail, h + 0.94), end(rail, H + 0.94), -0.075, iron)
        const posts = Math.ceil(Math.hypot(lo[0] - hi[0], lo[1] - hi[1]) / 3.2)
        for (let j = 0; j <= posts; j++) {
          const t = j / posts
          face(p(rail, t, along(h, H, t) + 0.54), p(rail + 0.055, t, along(h, H, t) + 0.54), 0.4, iron)
        }
      }
    }
  }
  function lamp(x, z, h, metal = iron) {
    post(x, z, h === grade ? -1.85 : h, h + 0.43, 0.155, metal)
    post(x, z, h + 0.43, h + 4.27, 0.059, metal)
    post(x, z, h + 4.27, h + 4.38, 0.24, metal)
    for (let i = 0; i < 4; i++) {
      const a = (i * tau) / 4,
        b = a + tau / 4
      quad(
        [
          ring(x, z, 0.215, a, h + 4.38),
          ring(x, z, 0.215, b, h + 4.38),
          ring(x, z, 0.29, b, h + 4.84),
          ring(x, z, 0.29, a, h + 4.84),
        ],
        0xffdf9a,
        1,
        9,
      )
    }
    post(x, z, h + 4.84, h + 4.93, 0.265, metal)
  }
  function bench(x, z, h, direction) {
    for (const side of [-1, 1]) {
      const v = z + side * 0.84
      rect(x - 0.22, x + 0.22, v - 0.04, v + 0.04, h + 0.45, iron, 0.45)
      post(x + 0.22 * direction, v, h + 0.4, h + 0.9, 0.043, iron)
    }
    for (let i = 0; i < 3; i++)
      rect(x - 0.26 + i * 0.18, x - 0.1 + i * 0.18, z - 1.1, z + 1.1, h + 0.47, 0xba8451, 0.051)
    for (let i = 0; i < 2; i++) {
      const u = x + 0.25 * direction
      rect(u - 0.035, u + 0.035, z - 1.1, z + 1.1, h + 0.73 + i * 0.16, 0xb27d4e, 0.133)
    }
  }
  // Stone coping in short runs over alternating dark courses. The lower
  // face meets the hill even at the exposed northern and southern ends.
  function parapet(path, h) {
    for (let i = 1; i < path.length; i++) {
      const p = path[i - 1],
        q = path[i],
        n = normal(p, q)
      const r = (t, w, y) => [along(p[0], q[0], t) + n[0] * w, along(p[1], q[1], t) + n[1] * w, h + y]
      const count = Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 1.6)
      face(r(0, 0.26, 0.76), r(1, 0.26, 0.76), -0.94, 0x494644)
      face(r(0, -0.26, 0.76), r(1, -0.26, 0.76), -15, schist)
      for (let j = 0; j < count; j++) {
        const a = j / count,
          b = (j + 1) / count
        for (let k = 0; k < 3; k++) {
          const t = k === 1 ? 0.29 / count : 0
          const start = j === 0 ? 0 : a + t,
            end = j + 1 === count ? 1 : b + t
          face(
            r(start + 0.009 / count, 0.285, 0.25 * k + 0.015),
            r(end - 0.009 / count, 0.285, 0.25 * k + 0.015),
            0.23,
            slate,
            0.76 + random() * 0.24,
          )
        }
        const A = r(a, 0.33, 0.86),
          B = r(b, 0.33, 0.86)
        face(A, B, -0.11, granite, 0.8)
        quad([A, B, r(b, -0.33, 0.86), r(a, -0.33, 0.86)], granite, 0.92 + 0.11 * random())
      }
      for (const t of [0, 1]) face(r(t, 0.33, 0.86), r(t, -0.33, 0.86), -0.96, slate)
    }
  }
  function paving(left, right, top, bottom, h) {
    rect(left, right, top, bottom, h, 0x746c60, 12)
    const rows = Math.ceil((bottom - top) / 1.36),
      w = 1.94
    for (let i = 0; i < rows; i++) {
      const l = along(top, bottom, i / rows) + 0.012,
        r = along(top, bottom, (i + 1) / rows) - 0.012
      for (let j = left - (i % 2) * w * 0.5; j < right - 0.04; j += w) {
        const a = Math.max(left, j) + 0.013,
          b = Math.min(j + w, right) - 0.013
        rect(a, b, l, r, h + 0.022, i % 3 === 0 ? 0xb0a798 : 0xaba79d, 0, 0.92 + random() * 0.14)
      }
    }
  }
  function acropolis() {
    paving(8, 38, -40, -12, court)
    paving(10.8, 35.6, -9, 34, summit)
    rect(14.6, 32.6, 34, 38.6, summit, granite, 16)
    for (const side of [-1, 1]) {
      const x = side > 0 ? 38 : 8
      const p = (k, r, h = court + 0.006) =>
        ring(x, -27.5, r, Math.PI * (k / 14 - (side > 0 ? 0.5 : -0.5)), h)
      let wall = []
      for (let i = 0; i < 14; i++) {
        for (let j = 0; j < 6; j++) {
          const a = (12.5 * j) / 6,
            b = (12.5 * (j + 1)) / 6
          quad(
            [p(i, a), p(i + 1, a), p(i + 1, b), p(i, b)],
            j === 5 ? granite : 0xb0a99e,
            0.9 + random() * 0.13,
          )
        }
        face(p(i, 12.5), p(i + 1, 12.5), -16, schist)
        if (side > 0 && i === 5) {
          parapet(wall, court)
          wall = []
        }
        if (side < 0 || i < 5 || i >= 9) {
          if (!wall.length) wall.push(p(i, 12.5))
          wall.push(p(i + 1, 12.5))
        }
      }
      parapet(wall, court)
      lamp(x, -37, court, cream)
      lamp(x, -18, court, cream)
    }
    const brow = [
      [8, -40],
      [10, -43],
      [16, -45.2],
      [23, -46.2],
      [30, -45.2],
      [36, -43],
      [38, -40],
    ]
    for (let i = 1; i < brow.length; i++) {
      const a = brow[i - 1],
        b = brow[i]
      quad(
        [
          [...a, court],
          [...b, court],
          [b[0], -40, court],
          [a[0], -40, court],
        ],
        granite,
      )
      face([...a, court], [...b, court], -15, schist)
    }
    parapet(brow, court)
    for (let i = 0; i < 6; i++)
      rect(15, 31, -12 + i * 0.5, -11.5 + i * 0.5, court + (i + 1) * 0.15, granite, 0.24)
    for (const [a, b] of [
      [10.8, 15],
      [31, 35.6],
    ])
      rect(a, b, -12, -9, summit, slate, 12)
    parapet(
      [
        [10.8, 25.8],
        [10.8, -12],
        [15, -12],
        [15, -9],
      ],
      summit,
    )
    parapet(
      [
        [31, -9],
        [31, -12],
        [35.6, -12],
        [35.6, 28.8],
      ],
      summit,
    )
    parapet(
      [
        [35.6, 32.9],
        [35.6, 34],
        [32.6, 34],
        [32.6, 38.6],
        [14.6, 38.6],
        [14.6, 34],
        [10.8, 34],
        [10.8, 30],
      ],
      summit,
    )
    for (const x of [12, 34.4]) for (const z of [-8, 20, 33]) lamp(x, z, summit, cream)
    for (const z of [1, 11, 23]) bench(12, z, summit, -1)
    for (const z of [15, 25]) bench(34.5, z, summit, 1)
    // Low, outcropping schist and a tree in the western half of the summit.
    disc(16.7, 6.1, 3.8, summit + 0.23, 10, slate, 0.31)
    disc(16.1, 6.3, 2.8, summit + 0.37, 9, schist, 0.15)
    trees.push([16.3, 6.2, summit + 0.37])
  }

  // Thornton Tomasetti restoration photos: ivory open iron, fine cross stays,
  // suspended bell under the second ring, octagonal gallery, timber soffit.
  function watchtower() {
    const x = 32.8,
      z = 5.6,
      h = summit + 0.1
    const p = (i, r, y) => ring(x, z, r, (tau * (i + 0.5)) / 8, h + y)
    const band = (r, y, R, Y, color) => {
      for (let i = 0; i < 8; i++)
        quad(
          [p(i, r, y), p(i + 1, r, y), p(i + 1, R, Y), p(i, R, Y)],
          color,
          0.9 + 0.16 * Math.sin((i * tau) / 8),
        )
    }
    disc(x, z, 2.74, h, 8, slate, 0.14)
    for (let i = 0; i < 8; i++) {
      const [a, b] = p(i, 2.39, 0)
      post(a, b, h, h + 11.28, 0.086, cream)
      for (const base of [0, 3.73, 7.46]) {
        post(a, b, h + base, h + base + 0.28, 0.135, ivory)
        post(a, b, h + base + 3.25, h + base + 3.52, 0.145, cream)
        for (let j = 0; j < 2; j++)
          face(p(i + j, 2.42, base + 0.19), p(i + 1 - j, 2.42, base + 3.32), 0.049, ivory)
      }
      const [u, v] = p(i, 1.45, 11.25)
      post(u, v, h + 11.25, h + 13.82, 0.081, cream)
      face(p(i, 1.45, 11.35), p(i + 1, 1.45, 13.72), 0.055, ivory)
      face(p(i, 1.45, 13.72), p(i, 2.81, 13.72), 0.115, bronze)
      // Locked lower enclosure and the open gallery railing.
      for (const [r, y, Y, count] of [
        [2.48, 0.14, 3.38, 18],
        [2.76, 11.37, 12.31, 13],
      ]) {
        for (let j = 0; j < count; j++) {
          const edge = (t) => at(p(i, r, y), p(i + 1, r, y), t)
          face(edge(j / count), edge((j + 0.24) / count), Y - y, cream)
        }
      }
    }
    band(2.5, 0.75, 2.5, 0.85, ivory)
    band(2.5, 2.58, 2.5, 2.65, cream)
    band(2.5, 3.22, 2.5, 3.37, ivory)
    for (const y of [3.73, 7.46, 11.2]) {
      const r = y > 10 ? 2.82 : 2.54
      band(2.36, y - 0.42, r, y - 0.29, ivory)
      band(r, y - 0.29, r, y - 0.07, cream)
      band(r + 0.04, y - 0.07, r + 0.04, y, ivory)
      band(r + 0.04, y, 1.96, y + 0.004, slate)
    }
    disc(x, z, 2.64, h + 11.25, 8, slate)
    band(2.77, 11.22, 2.77, 11.4, cream)
    band(2.77, 12.31, 2.77, 12.38, ivory)
    band(2.89, 13.82, 0, 14.08, 0xbc854d)
    band(2.91, 13.82, 2.91, 14.03, 0xa8a9a0)
    band(2.91, 14.03, 0, 14.32, 0x81908a)
    post(x, z, h + 14.24, h + 14.55, 0.063, iron)
    // Narrow winding stair runs just inside the uprights, leaving the center free.
    for (let i = 0; i < 69; i++) {
      const Y = (i * 11.25) / 69,
        dy = 11.25 / 69
      const q = (j, r, y) => ring(x, z, r, ((i + j) * tau) / 34, y + h)
      quad([q(0, 1.12, Y), q(0, 2.08, Y), q(1, 2.08, Y), q(1, 1.12, Y)], slate)
      face(q(0, 1.12, Y), q(0, 2.08, Y), -0.055, ivory)
      face(q(0, 2.07, Y - 0.09), q(1, 2.07, Y + dy - 0.09), 0.11, cream)
      face(q(0, 1.14, Y + 0.85), q(1, 1.14, Y + dy + 0.85), 0.048, ivory)
      if (i % 2 === 0) face(q(0, 1.14, Y), q(0, 1.18, Y), 0.9, cream)
    }
    rect(x - 0.12, x + 0.12, z - 2.31, z + 2.31, h + 7.19, slate, 0.23)
    post(x, z, h + 6.6, h + 7.04, 0.133, bronze)
    post(x, z, h + 5.12, h + 5.66, 0.095, iron)
    const lip = [
      [0.05, 6.79],
      [0.4, 6.65],
      [0.44, 6.27],
      [0.56, 5.77],
      [0.76, 5.54],
      [0.78, 5.45],
      [0.68, 5.45],
      [0.23, 6.52],
    ]
    for (let i = 0; i < 16; i++) {
      const side = (k, j) => ring(x, z, lip[k][0], (tau * (i + j)) / 16, h + lip[k][1])
      for (let k = 1; k < lip.length; k++)
        quad(
          [side(k - 1, 0), side(k - 1, 1), side(k, 1), side(k, 0)],
          k === 5 ? 0xe2ab63 : bronze,
          (k === 7 ? 0.49 : 0.94) + 0.24 * Math.cos((i * tau) / 16),
        )
    }
  }

  // The OSM roof behind the seating and the stage core are part of the tile.
  // Fit the three-section fan between them. White slats, steel and concert
  // rigging after the project gallery in Architect Magazine, 2014.
  const fan = (r, a, h) => ring(-105, -28, r, a, h)
  function theater() {
    rect(-77, -69, -43, -13, grade - 0.024, 0xcac4ac, 1.15)
    rect(-76, -72.65, -38.6, -17.4, 0.31, schist, 1.23)
    rect(-76, -72.6, -38.65, -17.35, 0.4, cream, 0.1)
    rect(-75, -74.8, -40, -16, 7.15, cream, 6.75)
    for (let i = 0; i < 36; i++) {
      const z = -39.8 + i * 0.66
      rect(-74.79, -74.75, z, z + 0.052, 6.54, ivory, 6.12)
    }
    for (const s of [-1, 1]) {
      const z = -28 + s * 9.65
      post(-73.5, z, grade, 8.7, 0.21, ivory)
      rect(-74.73, -74.6, z - 1, z + 1, 3.5, iron, 3.1)
      rect(-74.73, -74.55, z - 1.45, z + 1.45, 6.8, 0x70949d, 2.25)
      for (let i = 0; i < 7; i++) {
        const v = -28 + s * (10.65 + i * 0.34)
        rect(
          -75,
          -72.6,
          Math.min(v, v + s * 0.34),
          Math.max(v, v + s * 0.34),
          0.4 - i * 0.159,
          granite,
          0.2,
        )
      }
    }
    for (let i = 0; i < 16; i++) {
      const r = 34 + i * 0.79,
        h = grade + i * 0.138
      for (let j = -6; j < 6; j++) {
        const a = j * 0.071,
          b = (j + 1) * 0.071
        const strip = (near, far, y, color) =>
          quad([fan(near, a, y), fan(far, a, y), fan(far, b, y), fan(near, b, y)], color)
        strip(r, r + 0.79, h, 0xbdb3a3)
        face(fan(r, a, h), fan(r, b, h), -0.15, slate)
        if (j === -6 || j === 5)
          face(fan(r, j < 0 ? a : b, h), fan(r + 0.79, j < 0 ? a : b, h), grade - h - 0.99, slate)
        // Clear the two inter-section aisles. Breaks are aligned on radii.
        const first = [-6, -2, 2].includes(j),
          last = [-3, 1, 5].includes(j)
        const left = a + (first ? 0.023 : 0),
          right = b - (last ? 0.023 : 0)
        const p = (d, y, t) => fan(r + d, along(left, right, t), h + y)
        const board = (d, y, D, Y, color) =>
          quad([p(d, y, 0), p(d, y, 1), p(D, Y, 1), p(D, Y, 0)], color)
        board(0.23, 0.45, 0.66, 0.45, ivory)
        board(0.23, 0.38, 0.23, 0.45, cream)
        board(0.66, 0.51, 0.69, 0.65, cream)
        board(0.7, 0.685, 0.73, 0.81, ivory)
        face(p(0.63, 0, 0.05), p(0.63, 0, 0.085), 0.85, iron)
        face(p(0.63, 0.4, 0.05), p(0.24, 0.4, 0.05), 0.05, iron)
      }
    }
    for (const angle of [-0.426, -0.142, 0.142, 0.426]) {
      const [x, z] = fan(46.5, angle, 0)
      post(x, z, 1, 7.7, 0.12, ivory)
    }
  }
  function canopy() {
    // Ribbed canopy curves upward from backstage to its leading edge.
    for (let i = 0; i < 7; i++) {
      const a = -91 + i * 2.86,
        b = a + 2.86
      const y = 5.85 + 0.039 * i * i,
        Y = 5.85 + 0.039 * (i + 1) ** 2
      const rib = (z, h) => face([a, z, h + y], [b, z, h + Y], 0.22, ivory)
      quad(
        [
          [a, -42, y],
          [b, -42, Y],
          [b, -14, Y],
          [a, -14, y],
        ],
        i % 2 ? cream : ivory,
      )
      for (let z = -42; z <= -14; z += 3.5) rib(z, -0.17)
    }
    for (const x of [-73.5, -72.5]) {
      rect(x - 0.056, x + 0.056, -38, -18, 6.75, slate, 0.13)
      for (let i = 0; i < 19; i++) {
        const z = -37 + i
        post(x, z, 6.3, 6.63, 0.127, iron)
        quad(
          [
            [x + 0.13, z - 0.1, 6.5],
            [x + 0.13, z + 0.1, 6.5],
            [x + 0.13, z + 0.1, 6.32],
            [x + 0.13, z - 0.1, 6.32],
          ],
          i % 2 ? 0xffde9b : 0xabccef,
          1,
          9,
        )
      }
    }
    for (let j = 0; j < 3; j++) {
      const a = -0.426 + j * 0.284
      for (let i = 0; i < 7; i++) {
        const u = a + i * 0.04,
          v = u + 0.035
        const y = 7.65 - 0.43 * Math.sin((Math.PI * (i + 0.5)) / 7)
        quad(
          [fan(39, u, y), fan(46.5, u, y), fan(46.5, v, y), fan(39, v, y)],
          ivory,
          0.91 + random() * 0.09,
        )
        face(fan(39, u, y), fan(39, v, y), -0.09, cream)
      }
      face(fan(46.5, a, 7.65), fan(46.5, a + 0.284, 7.65), 0.16, ivory)
      for (const t of [a, a + 0.284]) {
        face(fan(46.5, t, 7.62), fan(39, t, 7.62), 0.16, ivory)
        face(fan(46.5, t, 6), fan(41, t, 7.65), 0.11, cream)
      }
    }
  }

  function overlook(x, z, h, r) {
    disc(x, z, r, h - 0.018, 24, granite, h + 1.78)
    disc(x, z, r - 1, h + 0.02, 24, slate)
    for (const s of [-1, 1]) lamp(x + s * (r - 1.2), z - 2.7, h)
  }
  function entrance(x, z, h) {
    for (const d of [-1, 1]) {
      post(x + d * 1.9, z, h - 1, h + 0.94, 0.36, schist)
      post(x + d * 1.9, z, h + 0.94, h + 1.13, 0.42, granite)
    }
    // Green park information board with a pale border and brass top rail.
    for (const d of [-1, 1]) post(x + 3.4 + d * 0.58, z, h - 1, h + 1.92, 0.045, iron)
    rect(x + 2.78, x + 4.02, z - 0.07, z + 0.07, h + 1.84, cream, 1.1)
    rect(x + 2.83, x + 3.97, z - 0.08, z + 0.08, h + 1.79, 0x254638, 0.99)
    rect(x + 2.73, x + 4.07, z - 0.1, z + 0.1, h + 1.91, bronze, 0.07)
    for (let i = 0; i < 6; i++)
      face(
        [x + 3, z + 0.09, h + 1.45 - i * 0.09],
        [x + 3.72 - (i % 2) * 0.14, z + 0.09, h + 1.45 - i * 0.09],
        0.024,
        granite,
      )
  }
  function tree([x, z, h]) {
    const r = 3 + 2.9 * random(),
      color = [0x6a913f, 0x4d783c, 0x8da548, 0x608746, 0x587343][Math.floor(random() * 5)]
    post(x, z, h - 0.48, h + r * 1.89, r * 0.051, 0x594737)
    for (const side of [-1, 1]) {
      const center = [x + side * r * 0.4, z + side * r * 0.29, h + 2 * r + (side < 0 ? 0 : 0.42 * r)]
      const top = vertex(raise(center, r), color, 1.18),
        bottom = vertex(raise(center, -r), color, 0.59)
      let previous
      for (let j = 0; j <= 5; j++) {
        const a = (j * tau) / 5,
          w = 0.87 + 0.11 * Math.sin(3 * a + x)
        const point = (k, dy, l) =>
          vertex(
            ring(center[0], center[1], r * w * k, a, center[2] + dy * r),
            color,
            l - 0.09 * Math.cos(a),
          )
        const upper = point(0.83, 0.54, 0.99),
          lower = point(1, -0.41, 0.77)
        if (previous) {
          m.indices.push(top, previous[0], upper, bottom, lower, previous[1])
          m.quad(previous[0], previous[1], lower, upper)
        }
        previous = [upper, lower]
      }
    }
  }
  terrain()
  for (const route of routes) flight(route)
  overlook(7, 96, 5.5, 6.45)
  overlook(62, 51, 7.8, 8.2)
  acropolis()
  watchtower()
  theater()
  entrance(-23.7, 113.5, grade)
  for (const [x, z] of [
    [-27, 115],
    [91, 24],
    [-40, -31],
    [25, -106],
    [-71, -46],
    [-71, -10],
  ])
    lamp(x, z, grade)
  // Keep overhead canopies out of the pedestrian index even where the
  // amphitheater roof is lower than the Acropolis walkway.
  const walkEnd = m.indices.length
  canopy()
  trees.forEach(tree)
  const batch = m.pack()
  return { ...batch, walkIndex: batch.index.subarray(0, walkEnd) }
}
