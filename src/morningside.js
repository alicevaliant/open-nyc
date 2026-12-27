import { Batch } from './tiles.js'
import { clamp } from './geo.js'
import earcut from 'earcut'

// [avenue-east, downtown, elevation], metres in a frame turned 29°.
// Measured on harbor/14-4826-6154 (OSM pond 22129633 and stream 11071659472,
// paths 466938690 & 349681330, steps 1043438390 & 1664295380). Heights are
// illustrative: fold the high side back down to meet our flat Morningside Dr.
const street = -0.765,
  ridge = 8.45,
  pond = 0.28
const routes = [
  // W 114th by Seligman Fountain and the wooded contour walk.
  [
    [-4, 161.5, street],
    [-8.5, 160.9, street],
    [-19.4, 157.1, 1.23],
    [-59.7, 147.9, ridge],
    [-84, 138.7, ridge],
    [-106.8, 111.5, street],
  ],
  [
    [-84, 138.7, ridge],
    [-87.7, 156.2, ridge],
    [-84.7, 164.4, ridge],
    [-65.8, 202.1, ridge],
    [-58.3, 231.5, ridge],
    [-56.7, 248.3, ridge],
    [-59.2, 271.9, ridge],
    [-60.9, 277, ridge],
    [-66, 292.3, 4],
    [-67.6, 321.1, street],
  ],
  [
    [-121, 179, street],
    [-112.3, 177.2, 1],
    [-105.1, 179.9, 1],
    [-91.9, 189.6, 4],
    [-85.6, 194.4, 5.7],
    [-75.5, 199.7, ridge],
    [-65.8, 202.1, ridge],
  ],
  // W 113th stair and the fork at its lower landing.
  [
    [-98, 259, street],
    [-89.5, 258.2, street],
    [-73.3, 267.9, 4.7],
    [-64.4, 271.7, ridge],
    [-59.2, 271.9, ridge],
    [-53.7, 271.5, ridge],
    [-42, 270.1, 6.67],
    [-25.2, 265, 3.85],
    [-14.9, 265.9, 2.07],
    [-1.4, 271.4, pond],
    [7.7, 277.7, pond],
  ],
  [
    [-59.2, 271.9, ridge],
    [-66, 278.5, ridge],
    [-73.3, 286.2, 5.4],
    [-74.9, 292, 2],
    [-80.6, 310.7, street],
  ],
  // Morningside Ave entrances and lakeside promenade.
  [
    [-14, 129, street],
    [-6.8, 147, street],
    [-4, 161.5, street],
    [10, 174.5, street],
    [12.5, 182.9, street],
    [10.6, 194.3, pond],
    [10.1, 201.8, pond],
    [10.3, 209.5, pond],
    [11.9, 215.3, pond],
    [22.7, 230.1, pond],
    [48, 261.6, street],
    [56, 277.8, street],
    [60, 293, street],
  ],
  [
    [10, 174.5, street],
    [28, 164.2, street],
  ],
  [
    [75, 264.3, street],
    [48, 261.6, street],
    [21.9, 266.8, pond],
    [12, 273.3, pond],
    [7.7, 277.7, pond],
    [-4.4, 292.2, street],
    [-11.8, 307.7, street],
  ],
  [
    [22.7, 230.1, pond],
    [20.7, 240.7, pond],
    [20.5, 247.2, pond],
    [22.3, 261.4, pond],
    [21.9, 266.8, pond],
  ],
]
const island = [
  [-19.4, 216.7],
  [-19.9, 220.6],
  [-19.1, 224.8],
  [-13.2, 233.4],
  [-12.3, 239.7],
  [-11, 242.1],
  [-8.5, 244.8],
  [-5.2, 245],
  [-1.2, 243.9],
  [0.3, 241],
  [0.4, 238.3],
  [-0.5, 232.1],
  [-9.5, 220.5],
  [-11.3, 217.4],
  [-11.7, 212.9],
  [-13.2, 211.2],
  [-16.8, 211.1],
]
const bank = [
  [-25.3, 216.3],
  [-24.5, 211.2],
  [-21.7, 207.1],
  [-17.4, 203.6],
  [-13.6, 202.1],
  [-9.7, 202.5],
  [-7, 199.9],
  [-4.2, 194.8],
  [-1.6, 192.8],
  [1, 192.9],
  [3.1, 193.8],
  [4.2, 196.8],
  [3, 204.8],
  [4.8, 211],
  [14.4, 225.4],
  [19.7, 230.2],
  [18.4, 234.5],
  [17.1, 246.1],
  [18.7, 263.9],
  [17.6, 266.5],
  [16.2, 267.8],
  [10.2, 270.1],
  [5.4, 269.7],
  [2.3, 264.2],
  [-11.5, 249.6],
  [-13.9, 245.2],
  [-15.8, 234.4],
  [-23.2, 223.9],
  [-24.7, 221.2],
]
const iron = 0x263e36,
  coping = 0xc4b6a1,
  granite = 0x867869,
  path = 0x998d7e
const leaves = [0x567e37, 0x417044, 0x799741, 0x638a40, 0x58712c]
const schist = [0x797466, 0x868479, 0xb1a591, 0x928876, 0x938c83, 0x5e5b4e]
const tau = Math.PI * 2
const mix = (a, b, t) => a + (b - a) * t
const unit = (n) => clamp(n, 0, 1)
const offset = ([u, v, h], x, z, y) => [u + x, v + z, h + y]
const segments = routes.flatMap((route) =>
  route.slice(1).map(([x, z, y], i) => {
    const [u, v, h] = route[i],
      du = x - u,
      dv = z - v,
      len = Math.hypot(du, dv)
    return { u, v, h, du, dv, dy: y - h, len }
  }),
)
// Carve the turf down around path ribbons, not through the treads.
function profile(x, z) {
  const west = -133 + 0.263 * (z - 125),
    east = Math.min(71, -41 + 0.616 * (z - 60))
  const height =
    unit((x - west - 5) / 27) * unit((z - 116) / 35) * unit((313 - z) / 39) * unit((-x - 11) / 43)
  const rim = Math.min(x - west, east - x, z - 112, 319 - z, 43 - 16 * unit((z - 248) / 25) - x)
  const cliff = unit((-x - 26 + Math.max(0, z - 220) * 0.33) / 10) + unit((187 - z) / 15)
  let y = mix(-1.85, -0.32, unit(rim / 9)) + height * 8.6 * unit(cliff),
    clear = Infinity
  for (const { u, v, h, du, dv, dy, len } of segments) {
    const t = unit(((x - u) * du + (z - v) * dv) / (len * len)),
      d = Math.hypot(x - u - du * t, z - v - dv * t)
    clear = Math.min(clear, d)
    y = Math.min(y, h + dy * t - 0.24 + Math.max(0, d - 3) * 0.64)
  }
  return { y, clear }
}

export function morningside() {
  const m = new Batch(),
    c = Math.cos(0.507),
    s = Math.sin(0.507)
  let seed = 114
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pick = (a) => a[Math.floor(random() * a.length)]
  const vertex = ([u, v, h], color, light, kind) =>
    m.vertex(3900 + u * c - v * s, h, -10200 + u * s + v * c, color, light, kind)
  function face(points, color, light = 1, kind = 0) {
    const ids = points.map((p) => vertex(p, color, light, kind))
    if (ids.length === 3) m.indices.push(...ids)
    else m.quad(...ids)
  }
  function strip(a, b, d, color, light) {
    face([a, b, offset(b, 0, 0, -d), offset(a, 0, 0, -d)], color, light)
  }
  function post(p, r, h, color, kind = 0) {
    const top = [
      [-r, -r],
      [-r, r],
      [r, r],
      [r, -r],
    ].map(([x, z]) => offset(p, x, z, h))
    face(top, color, 1.05, kind)
    for (let i = 0; i < 4; i++) {
      const a = top[i],
        b = top[(i + 1) % 4]
      face([a, b, offset(b, 0, 0, -h), offset(a, 0, 0, -h)], color, 0.72 + i * 0.1, kind)
    }
  }
  function oval(p, w, d, h, color, n = 6) {
    const top = vertex(offset(p, w * 0.24, d * 0.19, h), color, 1.18),
      bottom = vertex(offset(p, -w * 0.09, d * 0.13, -h), color, 0.5)
    const ring = []
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n
      ring.push(
        vertex(
          offset(p, w * Math.cos(a), d * Math.sin(a), h * (random() - 0.5) * 0.64),
          color,
          0.9 + 0.17 * Math.cos(a),
        ),
      )
    }
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % n]
      m.indices.push(a, b, top, b, a, bottom)
    })
  }
  function lamp(p) {
    post(p, 0.145, 0.64, iron)
    post(offset(p, 0, 0, 0.64), 0.065, 2.8, iron)
    post(offset(p, 0, 0, 3.44), 0.235, 0.1, iron)
    post(offset(p, 0, 0, 3.54), 0.205, 0.5, 0xffdea5, 9)
    oval(offset(p, 0, 0, 4.05), 0.42, 0.42, 0.28, iron, 4)
    post(offset(p, 0, 0, 4.3), 0.045, 0.19, iron)
  }
  function paths() {
    for (const [ri, route] of routes.entries()) {
      const radius = ri === 8 ? 1.75 : ri < 5 ? 2.1 : 2.52
      // Shared mitres keep even the tight bends sealed.
      const normals = route.slice(1).map(([x, z], i) => {
        const u = x - route[i][0],
          v = z - route[i][1],
          l = Math.hypot(u, v)
        return [-v / l, u / l]
      })
      const rims = route.map((p, i) => {
        const [a, b] = normals[i - 1] ?? normals[0],
          [d, e] = normals[i] ?? normals.at(-1),
          k = 1 + a * d + b * e
        return [(a + d) / k, (b + e) / k]
      })
      for (let i = 0; i < route.length - 1; i++) {
        const [x, z, h] = route[i],
          [u, v, y] = route[i + 1],
          len = Math.hypot(x - u, z - v),
          stairs = ri < 5 && y !== h
        const p = (t, r, e = 0) => [
          mix(x, u, t) + r * mix(rims[i][0], rims[i + 1][0], t),
          mix(z, v, t) + r * mix(rims[i][1], rims[i + 1][1], t),
          mix(h, y, t) + e,
        ]
        const n = stairs ? Math.ceil(Math.abs(y - h) / 0.156) : 1
        for (let j = 0; j < n; j++) {
          const a = j / n,
            b = (j + 1) / n,
            dy = (y - h) / n
          const l = p(a, -radius),
            r = p(a, radius),
            L = p(b, -radius, stairs ? -dy : 0),
            R = p(b, radius, stairs ? -dy : 0)
          face([l, r, R, L], stairs ? coping : path, stairs ? 0.93 + random() * 0.1 : 1, stairs ? 0 : -1)
          if (stairs) {
            strip(L, R, -dy, granite, 0.78)
            const t = b - 0.07 / len
            face(
              [
                offset(L, 0, 0, 0.01),
                offset(R, 0, 0, 0.01),
                p(t, radius, 0.01 - (y - h) * (t - a)),
                p(t, -radius, 0.01 - (y - h) * (t - a)),
              ],
              0xe1d6bf,
            )
          }
        }
        for (const sign of [-1, 1]) {
          const r = radius * sign,
            a = p(0, r),
            b = p(1, r)
          face(
            [
              offset(a, 0, 0, stairs ? 0.19 : 0),
              offset(b, 0, 0, stairs ? 0.19 : 0),
              [b[0], b[1], -1.98],
              [a[0], a[1], -1.98],
            ],
            granite,
            0.85,
          )
          const kerb = r - sign * (stairs ? 0.31 : 0.16),
            cap = stairs ? 0.19 : 0.022
          face([p(0, r, cap), p(0, kerb, cap), p(1, kerb, cap), p(1, r, cap)], coping)
          if (!stairs) continue
          strip(p(0, kerb, cap), p(1, kerb, cap), 0.41, granite)
          const count = Math.ceil(len / 2.3)
          for (let j = 0; j <= count; j++) post(p(j / count, r - sign * 0.14, 0.19), 0.045, 0.85, iron)
          for (const e of [0.58, 1.04]) {
            strip(p(0, r - sign * 0.14, e), p(1, r - sign * 0.14, e), 0.054, iron)
            face(
              [
                p(0, r - sign * 0.18, e),
                p(0, r - sign * 0.1, e),
                p(1, r - sign * 0.1, e),
                p(1, r - sign * 0.18, e),
              ],
              iron,
            )
          }
          for (const t of [0, 1]) post(p(t, r - sign * 0.14, -0.22), 0.27, 1, granite)
        }
        if (len > 17) lamp(p(0.48, radius - 0.26))
      }
    }
  }

  function terrain() {
    // Taper the hill back into the mapped park on all four sides. Linked
    // vertices keep the surface continuous and avoid a separate heightmap.
    let prev
    for (let j = 0; j <= 66; j++) {
      const v = 113 + j * 3.12,
        west = -133 + 0.263 * (v - 125) + 1,
        east = Math.min(43, -41 + 0.616 * (v - 60) - 1, 43 - 16 * unit((v - 248) / 25)),
        row = []
      for (let i = 0; i <= 46; i++) {
        const u = mix(west, east, i / 46),
          { y } = profile(u, v)
        row.push(vertex([u, v, y], 0x8eab56, 0.82 + random() * 0.22, 8))
        if (j && i) m.quad(prev[i - 1], row[i - 1], row[i], prev[i])
      }
      prev = row
    }
  }

  function crown(p, r, h, color, phase) {
    // Upper and lower rims offset in plan; vary highlights across the crown.
    const top = vertex(offset(p, -0.18 * r, 0.16 * r, h), color, 1.19),
      bottom = vertex(offset(p, 0.12 * r, -0.23 * r, -h), color, 0.48)
    const rim = (shift, y, light) =>
      Array.from({ length: 6 }, (_, i) => {
        const a = phase + (i * tau) / 6 + shift,
          w = r * (0.8 + random() * 0.22)
        return vertex(
          offset(p, w * Math.cos(a), w * Math.sin(a), h * (y + random() * 0.22)),
          color,
          light + 0.09 * Math.cos(a),
        )
      })
    const hi = rim(0, 0.32, 1.03),
      lo = rim(0.47, -0.49, 0.76)
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6
      m.indices.push(hi[i], hi[j], top, lo[j], lo[i], bottom)
      m.quad(lo[i], hi[i], hi[j], lo[j])
    }
  }
  function copses() {
    // Restore the canopy over the regraded hollow. Leave the water,
    // routes, and the sight line from the eastern bank clear.
    const occupied = []
    for (let i = 0; i < 490; i++) {
      const u = -47 + (random() - 0.5) * 140,
        v = 230 + (random() - 0.5) * 140
      if (
        Math.hypot(u + 47, v - 230) > 70 ||
        u < -132 + 0.263 * (v - 125) ||
        (u > -31 && u < 22 && v > 191 && v < 270)
      )
        continue
      const { clear, y } = profile(u, v)
      if (clear < 5 || occupied.some(({ x, z }) => Math.hypot(x - u, z - v) < 7)) continue

      const r = Math.min(clear - 1.8, 3.6 + random() * 2.1),
        h = 7 + random() * 6,
        p = [u, v, y]
      const root = Math.max(-1.98, y - 1.65)
      occupied.push({ x: u, z: v, p, r, h, clear })
      post([u, v, root], 0.21, 1.75, 0x584636)
    }
    const walkEnd = m.indices.length
    for (const { p, r, h, clear } of occupied) {
      post(p, 0.18, h, 0x584636)
      for (let k = 0; k < 4; k++) {
        const a = k * 2.09
        const center =
          k === 3
            ? offset(p, 0, 0, h + 2)
            : offset(p, r * 0.48 * Math.cos(a), r * 0.48 * Math.sin(a), h - 1.6 * random())
        crown(center, r * 0.84, r * (0.72 + 0.19 * Math.cos(a)), pick(leaves), a)
      }
      if (clear > 7 && p[2] > -0.9) oval(offset(p, 0.8, 1, 0.45), 2.2, 1.7, 1.35, pick(leaves))
    }
    return walkEnd
  }
  // Pale, steeply pitched planes and mica seams broken up by darker joints.
  // General character and willow planting: Wikimedia Commons, Morningside
  // Park pond and waterfall, Aug 2019 views 61, 63 and 66.
  // https://commons.wikimedia.org/wiki/Category:Morningside_Park_pond_and_waterfall
  function cliff() {
    const ledge = [
      [-25, 195],
      [-25, 202],
      [-26.8, 207],
      [-27.2, 211],
      [-27.8, 216],
      [-26.6, 222],
      [-22, 231],
      [-20, 240],
      [-15.6, 248],
      [-11, 253],
    ]
    for (let i = 1; i < ledge.length; i++) {
      const [x, z] = ledge[i - 1],
        [u, v] = ledge[i]
      const edge = (t, dx, dz, h) => [mix(x, u, t) + dx, mix(z, v, t) + dz, h]
      const height = i === 3 || i === 4 ? 6.5 : 8.1
      face(
        [edge(0, 0, 0, -1), edge(1, 0, 0, -1), edge(1, -2, 0, height), edge(0, -2, 0, height)],
        0x615e53,
      )
      face(
        [edge(0, -2, 0, height), edge(1, -2, 0, height), edge(1, -14, 0, 3), edge(0, -14, 0, 3)],
        0x5f753a,
        0.96,
        8,
      )
      for (let j = 0; j < 5; j++) {
        const t = j / 5,
          H = height * (0.93 + 0.21 * random()),
          color = pick(schist)
        const lean = 0.3 + random() * 1.4,
          boss = random() * 1.3
        const pieces = [
          [-0.1, 0, -1],
          [1 + boss, 0, 1 + random() * 1.6],
          [boss, lean * 0.27, H * 0.52],
          [-0.1, lean * 0.81, H * (0.55 + random() * 0.22)],
          [-1.9, lean, H],
          [-6, 1.6, H - 0.55],
        ]
        let old
        for (const [a, b, h] of pieces) {
          const l = edge(t, a, b, h),
            r = edge(t + 0.24, a + 0.2 + random() * 0.6, b, h - 0.68 * random())
          if (old) {
            face([old[0], old[1], r], color, 0.68 + h * 0.037 + 0.18 * random())
            face([old[0], r, l], color, 0.79 + h * 0.033 + 0.16 * random())
            face([old[0], l, offset(l, 0, 0.16, 0), offset(old[0], 0, 0.23, 0)], 0x4c5045)
          }
          old = [l, r]
        }
        const r = 0.62 + random() * 1.12
        oval(edge(t, 0.42, 0, 0.7), r, r * 0.83, r, pick(schist))
        if (j % 2) {
          oval(edge(t, -3, 1, H), r * 2, r * 1.5, r * 1.4, pick(leaves))
          oval(edge(t, 1, 0, 1.36), r * 0.8, 1.3, r * 0.73, pick(leaves))
        }
        if (i !== 3 && i !== 4 && j < 3) {
          oval(edge(t, -1, 1, H - 0.64), 1.7, 1.37, 1.33, pick(leaves))
          for (let q = 0; q < 8; q++) {
            const a = edge(t, -0.3, 0.2 * q, H - 0.36)
            face(
              [a, offset(a, 1.3, -0.14, -1.1 - random() * 2.3), offset(a, 0, 0.45, -0.28)],
              pick(leaves),
            )
          }
        }
      }
    }
  }

  function cascade() {
    // Approx. 20 ft (ilovetheupperwestside.com/morningside-park/).
    // The mechanical spillway sends separate threads over
    // the lip, a broken shelf, then the foaming run-out into the north cove.
    const shelves = [
      [-30, 209.8, 6.55],
      [-26.4, 210.4, 6.55],
      [-25.7, 210.5, 6.21],
      [-25.15, 210.6, 3.9],
      [-24.6, 210.7, 3.6],
      [-24.2, 211, 3.45],
      [-23.55, 211.15, 1.24],
      [-22.6, 211.2, 0.78],
      [-21.6, 211.3, 0.02],
    ]
    for (let i = 1; i < shelves.length; i++) {
      const a = shelves[i - 1],
        b = shelves[i]
      const w = (j) => 1.18 + 0.09 * j
      for (const sign of [-1, 1]) {
        const p = offset(a, -0.3, sign * (w(i - 1) + 0.4), -0.45)
        oval(p, 1.16, 0.93, 0.9, pick(schist))
      }
      face(
        [
          offset(a, -0.18, -w(i - 1), -0.1),
          offset(a, -0.18, w(i - 1), -0.1),
          offset(b, -0.18, w(i), -0.1),
          offset(b, -0.18, -w(i), -0.1),
        ],
        0x537f7e,
      )
      for (let k = 0; k < 17; k++) {
        const u = k / 8.5 - 1,
          strip = (p, j, r) =>
            offset(p, 0.18 * Math.sin(k * 2 + j), r * w(j), 0.02 + 0.025 * Math.cos(k))
        const q = u + 0.06 + random() * 0.05
        face(
          [strip(a, i - 1, u), strip(a, i - 1, q), strip(b, i, q), strip(b, i, u)],
          pick([0x70a6a5, 0xa6cbcc, 0xd7ecde, 0xf9fff7, 0x98c4cc]),
        )
      }
    }
    for (let i = 0; i < 76; i++) {
      const v = 209.6 + random() * 3.65,
        x = -22.5 + random() * 1.8
      oval(
        [x, v, 0.03],
        random() * 0.55 + 0.19,
        0.18,
        0.15 * random() + 0.04,
        pick([0xccdfce, 0xffffff, 0x94b5a8]),
        4,
      )
    }
  }

  function willow(u, v, h) {
    const p = [u, v, 0.36]
    post(p, 0.29, h * 0.86, 0x624d34)
    for (let j = 0; j < 8; j++) {
      const a = (j * tau) / 8,
        dx = Math.cos(a),
        dz = Math.sin(a)
      const point = (r, y) => offset(p, dx * r, dz * r, y)
      strip(point(0, h * 0.37), point(3, h * 0.78), 0.26, 0x624d34)
      oval(point(2, h * 0.83), 2.65, 2.52, 2.17, pick(leaves))
      for (let i = -4; i <= 4; i++) {
        const t = a + i * 0.099,
          r = 3.6 + random() * 1.3
        const leaf = (b, y) => offset(p, r * Math.cos(t + b), r * Math.sin(t + b), y)
        const drop = 0.6 + random() * h * 0.47
        face(
          [point(2, h * 0.9), leaf(-0.07, h * 0.75), leaf(0, drop), leaf(0.06, h * 0.72)],
          pick([0x8fa149, 0xa2ad54, 0x738836, 0x526929]),
        )
      }
    }
  }

  function pondEdge() {
    const ids = island.map(([u, v]) => vertex([u, v, 0.48], 0x758341, 1, 8))
    for (const i of earcut(island.flat())) m.indices.push(ids[i])
    for (const points of [island, bank]) {
      points.forEach(([u, v], i) => {
        const [x, z] = points[(i + 1) % points.length],
          length = Math.hypot(x - u, z - v)
        const isWall = points === bank && i >= 13 && i <= 21
        const p = (t, y) => [mix(u, x, t), mix(v, z, t), y]
        if (points === island) strip(p(0, 0.48), p(1, 0.48), 2.4, granite)
        if (isWall) {
          strip(p(0, 0.42), p(1, 0.42), 2, granite)
          face(
            [
              p(0, 0.42),
              p(1, 0.42),
              offset(p(1, 0.42), 0.45, 0.22, 0),
              offset(p(0, 0.42), 0.45, 0.22, 0),
            ],
            coping,
          )
          return
        }
        const n = Math.ceil(length / 1.2)
        for (let j = 0; j < n; j++) {
          const t = j / n,
            r = 0.42 + random() * 0.59
          oval(p(t, 0.08), r * 1.3, r, r, pick(schist), 5)
          if (random() > 0.55) oval(p(t, 0.66), r * 0.78, r, r * 0.88, pick(leaves), 5)
          for (let k = 0; k < 3; k++) {
            const base = p(t + 0.13 * random(), 0.12)
            face(
              [
                offset(base, 0.25, 0, 0),
                offset(base, 0.3 * random(), 0.4 * random(), random() + 0.7),
                offset(base, -0.18, 0, 0),
              ],
              pick(leaves),
            )
          }
        }
      })
    }
    willow(-8, 238, 9.2)
    willow(-14.2, 223, 7.3)
    for (let i = 0; i < 200; i++) {
      const u = 1.7 + random() * 8,
        v = 219 + random() * 41,
        r = 0.12 + random() * 0.65
      if (v < 227 && u > v - 220) continue
      face(
        [
          [u - r, v, 0.033],
          [u, v + 0.064, 0.033],
          [u + r, v, 0.033],
          [u, v - 0.038, 0.033],
        ],
        pick([0x90aa82, 0xb9ceaa, 0x718e85]),
      )
    }
  }

  function seat(u, v, h) {
    // Green slats on three cast-iron supports facing the pond.
    const p = (x, z, y) => [u + x, v + z, h + y]
    for (const k of [-1.25, 0, 1.25]) {
      for (const sign of [-1, 1]) post(p(sign * 0.19, k, -0.09), 0.036, 0.51, iron)
      face(
        [
          p(0.15, k - 0.04, 0.38),
          p(0.15, k + 0.04, 0.38),
          p(0.34, k + 0.04, 0.94),
          p(0.34, k - 0.04, 0.94),
        ],
        iron,
      )
      strip(p(-0.27, k, 0.42), p(0.29, k, 0.42), 0.077, iron)
      strip(p(-0.27, k, 0.68), p(0.25, k, 0.68), 0.035, iron)
      post(p(-0.22, k, 0.41), 0.023, 0.25, iron)
    }
    for (let j = 0; j < 8; j++) {
      const x = j < 5 ? -0.27 + j * 0.107 : 0.227 + 0.035 * (j - 5),
        y = j < 5 ? 0.45 : 0.55 + 0.136 * (j - 5)
      const dx = j < 5 ? 0.092 : 0.03,
        dy = j < 5 ? 0 : 0.112
      face([p(x, -1.4, y), p(x, 1.4, y), p(x + dx, 1.4, y + dy), p(x + dx, -1.4, y + dy)], 0x426448)
      strip(p(x, -1.4, y), p(x, 1.4, y), 0.024, iron)
    }
  }
  function promenade() {
    // Extend the path to the curved pond coping. The existing harbor water
    // surface is at y=0, above street grade; the walks ramp up at both ends.
    const edge = [
      [10.6, 194.3],
      [10.3, 199],
      [10.1, 205],
      [11.9, 215.3],
      [19.8, 226.6],
      [22.7, 230.1],
      [22.2, 234],
      [20.5, 246.1],
      [22.3, 261.4],
      [21.9, 266.8],
      [19.8, 268],
      [12, 273.3],
      [9, 276],
    ]
    for (let i = 1; i < edge.length; i++) {
      const a = [...bank[i + 9], 0.27],
        b = [...bank[i + 10], 0.27]
      face([a, b, [...edge[i], 0.27], [...edge[i - 1], 0.27]], path, 1, -1)
      strip(a, b, 1.5, granite)
    }
    for (const [x, z] of [
      [12, 201],
      [12.2, 208],
      [22, 241],
      [22, 247],
      [23, 256],
    ])
      seat(x, z, pond)
    for (const [x, z] of [
      [12.35, 204.6],
      [12.7, 212.3],
      [22.4, 238],
      [23.7, 252],
      [24.2, 263],
    ])
      lamp([x, z, pond])
    // Ducks dabbling in the still arm.
    for (const [x, z] of [
      [-0.9, 202],
      [0.6, 200.5],
      [-4.6, 204.5],
      [6, 229],
      [8.2, 232.2],
    ]) {
      oval([x, z, 0.08], 0.29, 0.14, 0.135, 0x8b8271)
      oval([x + 0.21, z, 0.23], 0.092, 0.082, 0.089, 0x255343)
      oval([x + 0.32, z, 0.215], 0.065, 0.05, 0.02, 0xe9b554, 4)
      face(
        [
          [x, z + 0.15, 0.026],
          [x - 0.87, z + 0.33, 0.026],
          [x - 0.3, z + 0.16, 0.026],
        ],
        0xc8dfd9,
      )
      face(
        [
          [x, z - 0.15, 0.026],
          [x - 0.87, z - 0.33, 0.026],
          [x - 0.3, z - 0.16, 0.026],
        ],
        0xc8dfd9,
      )
    }
  }
  function fountain() {
    // Natural boulders, patinated bronze bear, grotto and double basins:
    // NYC Parks' description of the Seligman Fountain (highlights/19582).
    const p = (x, z, h) => [-7.2 + x, 166.9 + z, street + h],
      bronze = 0x436556
    for (let i = 0; i < 3; i++) {
      const z = i - 1
      oval(p(-0.27, z, 0.33), 1, 0.86, 1.18, schist[i])
      oval(p(0.2, z, 0.06), 0.78, 0.68, 0.55, schist[i + 1])
    }
    oval(p(-0.16, 0, 1.28), 0.85, 1.33, 0.47, granite)
    oval(p(0.28, -0.27, 1.76), 0.37, 0.65, 0.31, bronze)
    oval(p(0.56, 0.13, 1.89), 0.24, 0.25, 0.23, bronze)
    oval(p(0.75, 0.22, 1.82), 0.14, 0.14, 0.098, 0x314e42)
    for (const d of [-1, 1]) {
      oval(p(0.54, 0.11 + d * 0.15, 2.08), 0.078, 0.078, 0.083, bronze)
      oval(p(0.65, -0.21 + d * 0.24, 1.59), 0.21, 0.1, 0.11, bronze)
    }
    for (const [u, v, h] of [
      [1, 0.07, 0.92],
      [1.36, 0.86, 0.31],
    ]) {
      post(p(u, v, -0.3), 0.144, h + 0.3, bronze)
      oval(p(u, v, h), 0.38, 0.37, 0.13, bronze, 10)
      oval(p(u, v, h + 0.08), 0.27, 0.27, 0.056, 0x89aba0, 10)
    }
  }
  function gates() {
    // Sandstone piers and iron wings set back clear of the avenue sidewalks.
    for (const [x, z, angle] of [
      [-96, 258.8, 0.255],
      [-120, 179, 0.25],
      [26, 165, -0.55],
      [73.9, 264, -0.1],
    ]) {
      const p = (dx, dz, h) => [
        x + dx * Math.cos(angle) + dz * Math.sin(angle),
        z + dz * Math.cos(angle) - dx * Math.sin(angle),
        street + h,
      ]
      for (const sign of [-1, 1]) {
        const at = (r, h) => p(0, sign * r, h)
        post(at(3, -1.22), 0.56, 1.55, granite)
        for (let j = 0; j < 4; j++)
          post(at(3, 0.33 + 0.36 * j), j % 2 ? 0.44 : 0.47, 0.36, j % 2 ? 0x967f6c : 0xb5a089)
        post(at(3, 1.77), 0.57, 0.12, coping)
        post(at(3, 1.89), 0.49, 0.14, granite)
        for (let j = 0; j < 19; j++) post(at(3.56 + j * 0.17, -0.99), 0.021, 2.16, iron)
        for (const h of [0.2, 1.06]) strip(at(3.36, h), at(6.71, h), 0.06, iron)
      }
    }
  }
  terrain()
  paths()
  cliff()
  cascade()
  pondEdge()
  promenade()
  fountain()
  gates()
  // Keep walkable ground under the canopy without making crown tops solid.
  const walkEnd = copses()
  const batch = m.pack()
  batch.walkIndex = batch.index.subarray(0, walkEnd)
  return batch
}
