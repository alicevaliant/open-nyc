import { Batch } from './tiles.js'
import { clamp } from './geo.js'
import { indexSurface } from './surfaces.js'

// Fort Greene Park. OpenFreeMap 14/4825/6161: column 2961575762, steps
// 1803324270, terrace 39390253, landcover 205121382. +v runs uphill SE, +u NE.
// Dimensions: NYC Parks monuments 1222 & 429 and the 1908 dedication
// program (archive.org/details/programofdedicat00unse_0). Relief between
// landings, plantings and sculptural details are interpretations.
const c = Math.cos(0.81245),
  s = Math.sin(0.81245),
  mx = 2393.77,
  mz = 2467.09
const park = [
  [2496.97, 2313.66],
  [2496.97, 2330.86],
  [2509.64, 2343.08],
  [2526.38, 2340.37],
  [2577.53, 2678.91],
  [2568.48, 2692.03],
  [2259.81, 2676.65],
  [2236.27, 2525.48],
  [2225.41, 2526.84],
  [2218.62, 2478.41],
  [2243.96, 2474.34],
  [2238.53, 2435.87],
  [2242.15, 2431.79],
  [2238.53, 2428.62],
  [2236.27, 2429.08],
  [2233.56, 2427.27],
  [2218.62, 2328.15],
  [2219.07, 2320.91],
  [2221.79, 2313.66],
  [2226.77, 2307.78],
  [2233.56, 2303.25],
  [2241.7, 2301.44],
]
function within(x, z) {
  let inside = false,
    [a, b] = park.at(-1)
  for (const [u, v] of park) {
    if (v > z !== b > z && x < ((a - u) * (z - v)) / (b - v) + u) inside = !inside
    a = u
    b = v
  }
  return inside
}
const base = -0.78,
  rise = 0.1524,
  summit = base + 100 * rise
// v stations, first riser, last riser. Two broad crossing walks.
const flights = [
  [-106.45, -93.8, 0, 33],
  [-76, -62.4, 33, 67],
  [-46.25, -33, 67, 100],
]
function spine(v) {
  for (const [a, b, i, j] of flights)
    if (v <= b) return base + rise * along(i, j, clamp((v - a) / (b - a), 0, 1))
  return summit
}
// Roll down to the tile's lawns before reaching the visitor center or courts.
function hill(u, v) {
  // The lawn follows the stair profile through the full width of both runs.
  // Blend into the west belvedere and fade before the diagonal tennis fence.
  const side = Math.max(0, (-u - 34) / 73, (u - 34) / 38)
  const depth = Math.max(0, (v - 33) / 61, (-v - 50) / 57)
  const slope = 1 - Math.hypot(side, depth)
  const overlook = 1 - Math.hypot(Math.max(0, -u - 67, u), Math.max(0, Math.abs(v) - 9)) / 32
  const apron = 1 - Math.hypot(Math.max(0, Math.abs(u) - 17) / 14, Math.max(0, -v - 117, v + 40) / 10)
  const courts = clamp((u + 102 - 0.33 * v) / 20, 0, 1)
  const lowerCourt = Math.abs(u) < 8 ? clamp((v + 113) / 3, 0, 1) : 1
  const weight = clamp(Math.max(slope, overlook, apron), 0, 1) * courts * lowerCourt
  return along(-1.8, spine(v) - 0.11, weight)
}
// Leave the perimeter, playgrounds and tennis courts to the tile layer.
export function inFortGreene(x, z) {
  const u = (x - mx) * c - (z - mz) * s,
    v = (x - mx) * s + (z - mz) * c
  return u > -110 && u < 76 && v > -130 && v < 100 && within(x, z) && hill(u, v) > -1.79
}
// Hillside centerlines from paths 56742410 and 9262629810.
const trails = [
  [
    [-11.9, -57.3],
    [-36.5, -57.6],
    [-68.4, -63.0],
    [-83.6, -69.8],
    [-102.0, -75.4],
    [-111.3, -74.7],
  ],
  [
    [61.6, 30.2],
    [34, 30.4],
  ],
  [
    [61.8, 24.4],
    [96.7, 23.7],
  ],
  [
    [64.9, 62.6],
    [61.4, 51.6],
    [61.4, -10.8],
    [60.4, -18.5],
    [57.4, -28.2],
    [50.1, -41.9],
    [44.8, -48.1],
    [40.5, -51.4],
    [35.7, -54.4],
    [29.7, -56.2],
    [24.6, -57.0],
    [12.7, -57.0],
  ],
  [
    [84.2, 69.2],
    [64.9, 62.6],
    [56.8, 66.5],
    [49.6, 72.7],
    [32.4, 92.8],
    [14.6, 109.6],
  ],
  [
    [61.5, 0.4],
    [34, 0.4],
  ],
  [
    [-53.3, 101.7],
    [-57.3, 94.2],
    [-70.6, 53.8],
    [-76.5, 46.9],
    [-83.7, 40.6],
    [-90.3, 36.9],
    [-97.3, 34.2],
    [-105.3, 33.0],
    [-113.0, 33.5],
  ],
  [
    [12.4, -104.0],
    [39.0, -103.6],
  ],
  [
    [12.3, -77.8],
    [19.1, -78.6],
    [24.6, -81.9],
    [39.0, -103.6],
    [45.8, -108.2],
    [55.5, -111.8],
    [70.0, -113.7],
    [94.9, -111.1],
  ],
  [
    [-97.3, 34.2],
    [-94.5, 25.9],
    [-93.9, 4.8],
    [-90.0, -10.8],
    [-84.7, -17.0],
    [-68.1, -28.4],
  ],
  [
    [-53.2, -128.5],
    [-40.6, -110.6],
    [-34.3, -104.0],
    [-11.9, -104.1],
  ],
  [
    [-83.6, -69.8],
    [-82.7, -57.0],
    [-63.2, -20.0],
    [-58.1, -8.0],
  ],
]
const tau = Math.PI * 2
const granite = 0xc9c0ad,
  graniteDark = 0xa89f8c,
  graniteLight = 0xd8d0bf,
  bronze = 0x507268,
  bronzeDark = 0x304d47,
  bronzeLight = 0x829989,
  iron = 0x2f3a38,
  lawn = 0x93b95f,
  lawnDark = 0x769a4e,
  path = 0xb7b0a3,
  pathLight = 0xc6bfb2,
  trunk = 0x594737

const along = (a, b, t) => a + (b - a) * t
const ring = (x, z, r, a, h) => [x + r * Math.cos(a), z + r * Math.sin(a), h]
const X = (u, v) => mx + c * u + s * v,
  Z = (u, v) => mz - s * u + c * v
export function fortgreene() {
  const m = new Batch()
  let seed = 571
  const vertex = ([u, v, h], color, light = 1, kind = 0) =>
    m.vertex(X(u, v), h, Z(u, v), color, light, kind)
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function quad(points, color, l, k) {
    m.quad(...points.map((p) => vertex(p, color, l, k)))
  }
  function face(a, b, d, color, l) {
    quad([a, b, [b[0], b[1], b[2] + d], [a[0], a[1], a[2] + d]], color, l)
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

  function hillside() {
    const soil = []
    const stations = [
      -110, -103, -96, -89, -82, -75, -67, -59, -51, -43, -34, -25, -17, -9, -7, 0, 7, 9, 17, 25, 34, 41,
      48, 55, 62, 69, 74,
    ]
    let last
    for (const v of [
      -128, -117, -113, -110, -106.45, -93.8, -84, -76, -62.4, -54, -46.25, -33, -25, -17, -9, 0, 9, 17,
      25, 33, 41, 49, 57, 65, 73, 81, 89, 96,
    ]) {
      const row = stations.map((u) => [u, v, hill(u, v)])
      if (last)
        for (let i = 1; i < row.length; i++) {
          const [a, b, d, e] = [last[i - 1], last[i], row[i], row[i - 1]]
          for (const tri of [
            [a, b, d],
            [d, e, a],
          ]) {
            if (!tri.some((p) => p[2] > -1.79) || !tri.every(([x, z]) => within(X(x, z), Z(x, z))))
              continue
            soil.push(tri)
            m.indices.push(...tri.map((p) => vertex(p, lawn, 0.92 + 0.1 * random(), 8)))
          }
        }
      last = row
    }
    // Project the walks onto the exact terrain triangles, not a second height field.
    const land = indexSurface(m.pos, m.indices.slice())
    const ground = (x, z) => land(X(x, z), Z(x, z))

    function clip(poly, distance) {
      const out = []
      let a = poly.at(-1),
        d = distance(a)
      for (const b of poly) {
        const e = distance(b)
        if (d * e < 0) out.push(a.map((x, i) => along(x, b[i], d / (d - e))))
        if (e >= 0) out.push(b)
        a = b
        d = e
      }
      return out
    }

    const clear = []
    for (const line of trails)
      for (let i = 1; i < line.length; i++) {
        const [a, b] = line[i - 1],
          [u, v] = line[i],
          len = Math.hypot(a - u, b - v),
          dx = (u - a) / len,
          dz = (v - b) / len
        const forward = ([x, z]) => (x - a) * dx + (z - b) * dz
        const side = ([x, z]) => (x - a) * dz - (z - b) * dx
        const bounds = [
          (p) => 1.7 + side(p),
          (p) => 1.7 - side(p),
          (p) => forward(p) + 0.7,
          (p) => len + 0.7 - forward(p),
        ]
        clear.push((p) => bounds.every((fn) => fn(p) > -2.2))
        for (const tri of soil) {
          if (tri.every((p) => p[1] < Math.min(b, v) - 3) || tri.every((p) => p[1] > Math.max(b, v) + 3))
            continue
          let poly = tri
          for (const fn of bounds) {
            poly = clip(poly, fn)
            if (poly.length < 3) break
          }
          if (poly.length < 3) continue
          const ix = poly.map(([x, z, h]) => vertex([x, z, h + 0.07 + 0.009 * (i % 2)], path, 1, -0.75))
          for (let j = 2; j < ix.length; j++) m.indices.push(ix[0], ix[j - 1], ix[j])
        }
      }
    const trees = []
    for (let u = -100; u < 70; u += 10)
      for (let v = -110; v < 94; v += 10) {
        const x = u + 6 * random(),
          z = v + 6 * random(),
          y = ground(x, z)
        if (
          y < -1.72 ||
          (Math.abs(x) < 21 && z < 38) ||
          (Math.abs(x) < 37 && Math.abs(z) < 37) ||
          (x < 0 && x > -79 && Math.abs(z) < 13) ||
          clear.some((fn) => fn([x, z]))
        )
          continue
        if (Math.abs(x) < 43 || random() < 0.72) trees.push([x, z, y])
      }
    return trees
  }

  function staircase() {
    const landing = (a, b, h) => {
      rect(-15.05, 15.65, a, b, h, pathLight, 0.15)
      for (const x of [-14.6, -9.4, 9.9, 15.1]) rect(x - 0.11, x + 0.11, a, b, h + 0.01, graniteDark)
    }
    for (const x of [-12, 12.6]) rect(x - 3.05, x + 3.05, -117, -110, base, pathLight, 0.15)
    landing(-110, -106.45, base)
    landing(-93.8, -76, spine(-76))
    landing(-62.4, -46.25, spine(-46.25))
    for (const [a, b, i, j] of flights) {
      const low = base + rise * i,
        hi = base + rise * j
      for (const side of [-1, 1]) {
        const x = 0.3 + 12.3 * side
        for (let k = i; k < j; k++) {
          const v = along(a, b, (k - i) / (j - i)),
            end = along(a, b, (k + 1 - i) / (j - i)),
            h = base + rise * (k + 1)
          rect(x - 2.8, x + 2.8, v, end, h, granite, 0, 0.98 + 0.05 * random())
          rect(x - 2.8, x + 2.8, v, v + 0.054, h + 0.006, graniteLight)
          face([x - 2.8, v, h], [x + 2.8, v, h], -rise, graniteDark, 0.83)
        }
        for (const u of [x - 2.84, x + 2.84]) {
          // Granite strings with continuous iron handrails, leaving both crossings open.
          const strip = (w, h, d, col) =>
            pad(
              [
                [u - w, a, low + h],
                [u + w, a, low + h],
                [u + w, b, hi + h],
                [u - w, b, hi + h],
              ],
              col,
              1,
              d,
            )
          strip(0.15, 0.23, 0.39, graniteLight)
          strip(0.04, 1, 0.08, iron)
          for (let n = 0; n <= 6; n++) {
            const y = along(low, hi, n / 6)
            post(u, along(a, b, n / 6), y + 0.21, y + 1, 0.037, iron)
          }
        }
      }
    }
    // Face of the vault in the center of the middle tier.
    const y = spine(-76)
    for (let i = 0; i < 7; i++)
      rect(-3, 3, -76.35, -66, y + 0.53 * (i + 1), i % 2 ? granite : graniteDark, 0.53)
    rect(-3.25, 3.25, -76.57, -66, y + 3.92, graniteLight, 0.22)
    rect(-1.15, 1.15, -76.46, -76.33, y + 3, bronzeDark, 3)
    for (const u of [-0.57, 0.57])
      for (const h of [1.28, 2.69]) {
        rect(u - 0.49, u + 0.49, -76.52, -76.45, y + h, bronze, 1.17)
        rect(u - 0.39, u + 0.39, -76.54, -76.5, y + h - 0.1, bronzeDark, 0.97)
      }
    for (const x of [-1.39, 1.39]) post(x, -76.47, y, y + 3.2, 0.22, graniteLight)
    rect(-1.78, 1.78, -76.8, -76.22, y + 3.48, granite, 0.29)
  }

  function terrace() {
    rect(-33, 34, -33, 33, summit, path, 0.24)
    rect(-67, -33, -8, 8, summit, path, 0.24)
    for (let i = 0; i < 12; i++) {
      const end = (k) => ring(-67, 0, 8, tau * (0.25 + k / 24), summit)
      m.indices.push(vertex([-67, 0, summit], path), vertex(end(i), path), vertex(end(i + 1), path))
      face(end(i), end(i + 1), -4.6, graniteDark)
      const rim = (k, r) => ring(-67, 0, r, tau * (0.25 + k / 24), summit + 0.64)
      pad([rim(i, 8), rim(i + 1, 8), rim(i + 1, 7.6), rim(i, 7.6)], granite, 1, 0.66)
    }
    for (const [l, r, a, b] of [
      [19, 29, -28.5, 29.5],
      [-28, -18, 6, 29.5],
      [-28, -18, -28.5, -5.5],
      [-14, 15, 18.5, 29.5],
    ]) {
      rect(l - 0.28, r + 0.28, a - 0.28, b + 0.28, summit + 0.13, graniteLight, 0.14)
      rect(l, r, a, b, summit + 0.15, lawnDark)
    }
    for (const n of [-16, 16]) {
      rect(n - 0.2, n + 0.2, -33, 33, summit + 0.014, graniteLight)
      rect(-16, 16, n - 0.2, n + 0.2, summit + 0.016, graniteLight)
    }
    for (const side of [-1, 1]) {
      for (const v of [-23, -13, 13, 23]) bench(17.4 * side, v, summit, side)
      for (const v of [-28, 28]) lamp(15.1 * side, v, summit)
      for (const v of [-89, -80, -60, -49]) bench(0.3 + side * 14.1, v, spine(v), side)
      for (const v of [-111, -84, -53]) lamp(0.3 + side * 14.5, v, spine(v))
      for (const v of [-31, 31]) eagle(0.4 + 31.1 * side, v)
      const z = side * 7.8
      rect(-67, -33, z - 0.2, z + 0.2, summit + 0.64, granite, 0.69)
      for (const x of [-45, -57]) lamp(x, z, summit + 0.64)
    }
  }

  // Each profile station gives height above plaza, radius and finish. Recess
  // alternate vertices on the shafts for true flutes rather than painted stripes.
  function turn(x, z, n, profile, flute = 0) {
    let prev
    for (const [y, r, col, shift = 0] of profile) {
      const row = []
      for (let i = 0; i < n; i++) {
        const a = (i * tau) / n,
          cut = i % 2 ? flute : 0
        row.push(
          vertex(
            ring(x, z + shift, r - cut, a, summit + y),
            col,
            0.93 + 0.12 * Math.cos(a + 0.42) - cut * 1.9,
          ),
        )
      }
      if (prev)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n
          m.quad(prev[i], prev[j], row[j], row[i])
        }
      prev = row
    }
    const [y, , col, shift = 0] = profile.at(-1)
    const center = vertex([x, z + shift, summit + y], col)
    for (let i = 0; i < n; i++) m.indices.push(center, prev[i], prev[(i + 1) % n])
  }
  function column() {
    for (let k = 0; k < 4; k++)
      post(
        0,
        0,
        summit + 0.16 * k,
        summit + 0.16 * (k + 1),
        4.1 - 0.27 * k,
        k % 2 ? graniteLight : granite,
      )
    post(0, 0, summit + 0.64, summit + 1.15, 3, graniteDark)
    turn(
      0,
      0,
      40,
      [
        [1.15, 2.67, granite],
        [2, 2.67, granite],
        [14, 2.55, graniteLight],
        [35.9, 2.08, granite],
      ],
      0.108,
    )
    // Bronze entrance facing the approach, with raised panels and lintel.
    for (const u of [-1, 1]) post(u, -2.56, summit + 1.15, summit + 4.55, 0.19, graniteLight)
    rect(-1.35, 1.35, -2.87, -2.06, summit + 4.89, granite, 0.34)
    rect(-0.87, 0.87, -2.71, -2.32, summit + 4.55, bronzeDark, 3.4)
    for (const u of [-0.41, 0.41])
      for (let i = 0; i < 4; i++)
        rect(u - 0.34, u + 0.34, -2.75, -2.7, summit + 2 + 0.79 * i, bronze, 0.67)
    turn(0, 0, 40, [
      [35.9, 2.1, graniteDark],
      [36, 2.32, graniteLight],
      [36.17, 2.32, granite],
      [36.32, 2.14, graniteDark],
      [36.86, 2.7, granite],
      [37.04, 2.72, graniteLight],
    ])
    post(0, 0, summit + 37.04, summit + 37.57, 2.81, graniteLight)
    turn(0, 0, 8, [
      [37.57, 2.32, bronzeDark],
      [38, 2.12, bronze],
      [38.1, 2.18, bronzeDark],
    ])
    turn(0, 0, 32, [
      [38.1, 1.73, bronzeLight],
      [38.32, 1.68, bronze],
      [38.71, 1.1, bronzeDark],
      [39.12, 0.96, bronze],
      [39.34, 1.28, bronzeLight],
      [39.49, 1.29, bronzeDark],
      [40.12, 1.79, bronze],
      [41.3, 2.04, bronzeLight],
      [41.6, 2.1, bronze],
      [41.75, 2.1, bronzeDark],
      [42.34, 1.61, bronze],
      [42.65, 1.57, bronzeDark],
      [42.81, 1.89, bronzeLight],
      [43, 1.89, bronze],
      [43.5, 0.73, bronzeDark],
      [43.65, 0.45, bronze],
      [44.02, 0.48, bronzeLight],
      [44.4, 0.065, bronze],
    ])
    for (let i = 0; i < 16; i++) {
      const [u, v] = ring(0, 0, 1.83, (i * tau) / 16, 0)
      turn(u, v, 6, [
        [40.28, 0.04, bronze],
        [40.86, 0.22, bronzeLight],
        [41.35, 0.19, bronze],
      ])
    }
  }
  function eagle(x, z) {
    const d = Math.sign(z)
    post(x, z, summit, summit + 0.65, 0.75, granite)
    turn(
      x,
      z,
      24,
      [
        [0.65, 0.49, graniteDark],
        [0.77, 0.46, graniteLight],
        [2.74, 0.38, granite],
      ],
      0.044,
    )
    post(x, z, summit + 2.74, summit + 3.05, 0.58, graniteLight)
    turn(x, z, 10, [
      [3.05, 0.36, bronzeDark],
      [3.19, 0.32, bronze],
      [3.38, 0.18, bronzeDark],
      [3.8, 0.268, bronze],
      [4, 0.18, bronzeLight, 0.1 * d],
      [4.17, 0.135, bronze, 0.17 * d],
      [4.25, 0.06, bronzeLight, 0.18 * d],
    ])
    turn(x, z + 0.31 * d, 6, [
      [3.98, 0.02, bronzeDark, 0.11 * d],
      [4.1, 0.12, bronzeLight],
      [4.15, 0.065, bronze],
    ])
    for (const side of [-1, 1]) {
      const p = (a, b, h) => [x + side * a, z + b * d, summit + h]
      const root = p(0.15, 0.04, 3.84),
        tip = p(0.45, -0.08, 4.09)
      quad([root, tip, p(0.56, -0.16, 3.84), p(0.27, -0.11, 3.65)], bronzeLight)
      const shoulder = (k) => p(0.27 + k * 0.048, -0.11 - k * 0.008, 3.65 + k * 0.032)
      const feather = (k) => p(0.24 + k * 0.055, -0.24, 3.28 + k * 0.063)
      quad([root, shoulder(0), feather(0), p(0.15, -0.18, 3.6)], bronzeDark, 0.8)
      for (let k = 0; k < 6; k++) {
        quad([shoulder(k), shoulder(k + 1), feather(k + 1), feather(k)], k % 2 ? bronzeLight : bronze)
        m.indices.push(
          ...[p(0.15, -0.18, 3.6), feather(k), feather(k + 1)].map((q) => vertex(q, bronzeDark, 0.85)),
        )
      }
    }
  }
  function lamp(x, z, h) {
    post(x, z, h, h + 0.4, 0.16, iron)
    post(x, z, h + 0.4, h + 3.6, 0.055, iron)
    post(x, z, h + 3.6, h + 3.72, 0.22, iron)
    for (let i = 0; i < 4; i++) {
      const a = (i * tau) / 4,
        b = a + tau / 4
      quad(
        [
          ring(x, z, 0.2, a, h + 3.72),
          ring(x, z, 0.2, b, h + 3.72),
          ring(x, z, 0.27, b, h + 4.1),
          ring(x, z, 0.27, a, h + 4.1),
        ],
        0xffdf9a,
        1,
        9,
      )
    }
    post(x, z, h + 4.1, h + 4.18, 0.25, iron)
  }

  function bench(x, z, h, direction) {
    for (const side of [-1, 1]) {
      const v = z + side * 0.8
      rect(x - 0.2, x + 0.2, v - 0.04, v + 0.04, h + 0.42, iron, 0.42)
      post(x + 0.2 * direction, v, h + 0.38, h + 0.85, 0.04, iron)
    }
    for (let i = 0; i < 3; i++)
      rect(x - 0.24 + i * 0.17, x - 0.08 + i * 0.17, z - 1.05, z + 1.05, h + 0.44, 0xba8451, 0.05)
    for (let i = 0; i < 2; i++) {
      const u = x + 0.23 * direction
      rect(u - 0.033, u + 0.033, z - 1.05, z + 1.05, h + 0.68 + i * 0.15, 0xb27d4e, 0.12)
    }
  }

  function tree([x, z, h]) {
    const r = 3 + 2.9 * random(),
      color = [0x6a913f, 0x4d783c, 0x8da548, 0x608746, 0x587343][Math.floor(random() * 5)]
    post(x, z, Math.max(-2, h - 0.48), h + r * 1.89, r * 0.051, trunk)
    for (const side of [-1, 1]) {
      const center = [x + side * r * 0.4, z + side * r * 0.29, h + 2 * r + (side < 0 ? 0 : 0.42 * r)]
      const top = vertex([center[0], center[1], center[2] + r], color, 1.18),
        bottom = vertex([center[0], center[1], center[2] - r], color, 0.59)
      let previous
      for (let j = 0; j <= 5; j++) {
        const a = (j * tau) / 5,
          w = 0.87 + 0.11 * Math.sin(3 * a + x)
        const point = (k, dy, l) =>
          vertex(
            [
              center[0] + r * w * k * Math.cos(a),
              center[1] + r * w * k * Math.sin(a),
              center[2] + dy * r,
            ],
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

  const trees = hillside()
  staircase()
  terrace()
  column()
  for (const u of [-23, 24]) for (const v of [-18, 17]) trees.push([u, v, summit + 0.15])
  // Exclude the canopy from walkSurface even where it dips below the 16.5 m ceiling.
  const walkEnd = m.indices.length
  trees.forEach(tree)
  const batch = m.pack()
  return { ...batch, walkIndex: batch.index.subarray(0, walkEnd) }
}
