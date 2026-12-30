import { Batch } from './tiles.js'
import { openFences } from './fences.js'
import { rad } from './geo.js'

// Center Street east and Court Place south, from their intersection. Harbor
// 14-4817-6168: courthouse 2462438400 (two rings), museum 2462437800,
// pedestrian axes 57137950 and walks 6887033790 / 8890941900. Elevations,
// planting and fittings are illustrative. Architecture & period photographs:
// https://www.historicrichmondtown.org/historic-houses/2018/11/19/third-county-courthouse-1
// https://www.historicrichmondtown.org/historic-houses/2018/11/19/historical-museum-former-county-clerks-and-surrogates-office-2
const c = Math.cos(10 * rad),
  s = Math.sin(10 * rad),
  tau = 2 * Math.PI
const trim = 0xfff6e1,
  shade = 0xccc4af,
  stone = 0x958f80,
  brick = 0xb47054,
  trap = 0xa56e59,
  copper = 0x77a598,
  iron = 0x28393a,
  oak = 0x785338

export function richmondClearing(x, z) {
  const u = c * (x + 11960) - s * (z - 15886),
    v = s * (x + 11960) + c * (z - 15886)
  return (u > -41 && u < 9 && v > -47 && v < 10) || (u > -20 && u < 22 && v > -10 && v < 36)
}

export function richmond() {
  const m = new Batch()
  let seed = 1837
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function face(points, color, light = 1, kind = 0) {
    const ids = points.map(([u, v, h]) =>
      m.vertex(-11960 + c * u + s * v, h, 15886 - s * u + c * v, color, light, kind),
    )
    for (let i = 2; i < ids.length; i++) m.indices.push(ids[0], ids[i - 1], ids[i])
  }
  const frame =
    (x, z, dx = 1, dz = 0) =>
    (u, v, h) => [x + dx * u - dz * v, z + dz * u + dx * v, h]
  const local = frame(0, 0)
  const rect = (x, X, z, Z, h, p = local) => [p(x, z, h), p(X, z, h), p(X, Z, h), p(x, Z, h)]
  function box(x, X, z, Z, lo, hi, color, p, kind, topKind = kind) {
    const a = rect(x, X, z, Z, lo, p),
      b = rect(x, X, z, Z, hi, p)
    face(b, color, 1.05, topKind)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([a[i], a[j], b[j], b[i]], color, [0.85, 0.77, 1, 0.94][i], kind)
    }
  }
  const post = (x, z, r, y, Y, color) => box(x - r, x + r, z - r, z + r, y, Y, color)
  function drum(x, z, lo, hi, r, R, color, n = 12, kind) {
    const ring = (h, radius) =>
      Array.from({ length: n }, (_, i) => [
        x + radius * Math.cos((tau * i) / n),
        z + radius * Math.sin((tau * i) / n),
        h,
      ])
    const a = ring(lo, r),
      b = ring(hi, R)
    if (R) face(b, color, 1, kind)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      face(
        R ? [a[i], a[j], b[j], b[i]] : [a[i], a[j], b[i]],
        color,
        0.91 + 0.14 * Math.sin((tau * i) / n - 0.7),
        kind,
      )
    }
  }
  function crown(x, z, y, r, h, color, n = 7, kind) {
    const ring = Array.from({ length: n }, (_, i) => [
      x + r * Math.cos((tau * i) / n),
      z + r * Math.sin((tau * i) / n),
      y,
    ])
    for (let i = 0; i < n; i++) {
      const a = ring[i],
        b = ring[(i + 1) % n]
      face([a, b, [x, z, y + h]], color, 0.9 + rand() * 0.23, kind)
      face([a, b, [x, z, y - h * 0.8]], color, 0.62 + rand() * 0.24, kind)
    }
  }

  // Keep both branches of the east walk on the level lawn: the 2 m path
  // reaches u=8.32, then turns at (8.29, -9.49). Stop the bank short of
  // the neighboring buildings at u=9.10 and v=-12.01.
  const edge = [
    [-39, -44],
    [8.4, -44],
    [8.4, -10.85],
    [18, -10.85],
    [18, 32],
    [-16, 32],
    [-16, 7],
    [-39, 7],
  ]
  const outer = [
    [-43, -48],
    [9.05, -48],
    [9.05, -12],
    [22, -12],
    [22, 36],
    [-20, 36],
    [-20, 11],
    [-43, 11],
  ]
  const grass = 0x92ae55
  // Share the rim vertices with the bank. Splitting rectangles at the
  // inside corners left cracks on the long edges after Float32 packing.
  for (const polygon of [
    [0, 1, 2, 6, 7],
    [2, 3, 4, 5, 6],
  ])
    face(polygon.map((i) => [...edge[i], -0.99]), grass, 1, 8)
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8
    face(
      [
        [...edge[i], -0.99],
        [...edge[j], -0.99],
        [...outer[j], -1.78],
        [...outer[i], -1.78],
      ],
      grass,
      0.96,
      8,
    )
  }
  // Court Place and the two flanking footways, clipped to the lawn and
  // short of the diagonal crossing and east fork. The city supplies the
  // actual paving at -0.90. Return its open edges to the turf below;
  // the stone courses, worn margins and their widths are illustrative.
  // x and X follow the clipped centerline; offset is signed half-width (+west).
  function verge(x, X, end, offset) {
    const start = -43.96,
      length = Math.hypot(X - x, end - start),
      p = frame(x, start, (X - x) / length, (end - start) / length),
      d = Math.sign(offset),
      inner = offset - d * 0.008,
      court = Math.abs(offset) === 2,
      outer = offset + d * (court ? 0.33 : 0.22),
      lip = offset + d * 0.275
    const top = (t) => p(t, inner, -0.903),
      bevel = (t) => p(t, lip, -0.93),
      foot = (t) => p(t, outer, -0.99)
    for (const t of [0, length]) {
      const cap = [p(t, inner, -0.99), top(t)]
      if (court) cap.push(bevel(t))
      face([...cap, foot(t)], court ? stone : 0x917d58, 0.8)
    }
    // The narrower walks have an earthen margin on the lawn side.
    if (!court) {
      face([top(0), top(length), foot(length), foot(0)], 0x917d58, 1, -9)
      return
    }
    const count = Math.round(length / 0.98)
    for (let i = 0; i < count; i++) {
      const a = (length * i) / count,
        b = (length * (i + 1)) / count,
        color = [0xa29784, 0xb5aa96, 0xaea290][i % 3]
      face([top(a), top(b), bevel(b), bevel(a)], color, 1, -8)
      face([bevel(a), bevel(b), foot(b), foot(a)], color, 0.83)
    }
  }
  verge(0.02, -0.243, -5.3, 2)
  verge(0.02, -0.267, -1.9, -2)
  verge(-7.102, -7.6, -11.6, -1)
  verge(7.315, 7.046, -11.6, 1)
  // Continue the mapped north-south allee up the two flights. The narrower
  // upper run fits between the inboard columns and opens onto a deep stoop.
  box(-1.8, 1.8, 0.3, 2.4, -1.03, -0.86, 0xccbaa2, local, 0, -10)
  const deck = 1.01
  for (let i = 0; i < 3; i++)
    box(-1.85, 1.85, 2.32 + i * 0.37, 2.69 + i * 0.37, -1.05, -0.69 + i * 0.17, stone)
  box(-6.94, 6.94, 3.43, 7.6, -1.05, -0.35, 0xbeb39f)
  for (let i = 0; i < 7; i++)
    box(-1.47, 1.47, 5.4 + 0.3 * i, 5.7 + 0.3 * i, -0.4, -0.35 + ((deck + 0.35) * (i + 1)) / 7, stone)
  for (const d of [-1, 1]) {
    const p = frame(0, 0, d, 0)
    // The east-west footway crosses the landing below the handrails.
    box(6.94, 7.36, d * 3.72, d * 6.18, -1, -0.53, stone, p)
    box(7.36, 7.78, d * 3.72, d * 6.18, -1, -0.71, stone, p)
    for (let i = 0; i < 3; i++) {
      const y = -0.35 + i * 0.45
      for (let j = 0; j < 4; j++) {
        const x = 1.47 + j * 1.37
        box(x, x + 1.35, d * 7.46, d * 7.5, y, y + 0.43, 0x887f70, p)
      }
    }
    for (const z of [5.54, 7.45]) post(d * 1.36, z, 0.032, -0.3, 0.64 + (z - 5.54) * 0.66, iron)
    for (const x of [d * 2.03, d * 6.19]) drum(x, 8.13, deck, 1.65, 0.51, 0.5, trim, 20)
  }
  box(-6.94, 6.94, 7.5, 8.5, -1, deck, stone)
  box(-6.94, 6.94, 8.5, 11.55, -1, deck, 0xd8cebc)
  // Southern approach: connect the raised rear door to visitor parking.
  face(
    [
      [-1.4, 31, -0.84],
      [1.4, 31, -0.84],
      [3.9, 42, -0.92],
      [1.1, 42, -0.92],
    ],
    0xd5bf9e,
    1,
    -9,
  )
  for (const d of [-1, 1]) {
    const x = d * 1.4
    face(
      [
        [x, 31, -0.84],
        [x + 2.5, 42, -0.92],
        [x + 2.5 + 3 * d, 42, -1.78],
        [x + 3 * d, 31, -1.78],
      ],
      grass,
      0.93,
      8,
    )
  }
  for (let i = 0; i < 11; i++) {
    const z = 31.02 - 0.36 * i
    box(-1.38, 1.38, z - 0.36, z, -1.08, -0.84 + ((i + 1) * (deck + 0.84)) / 11, stone)
  }
  box(-1.38, 1.38, 26, 27.06, -1.08, deck, 0xbdb29e)
  for (const d of [-1, 1]) {
    const x = d * 1.29
    for (const z of [26.2, 27.2, 30.84]) post(x, z, 0.04, -1, 1.94 - Math.max(0, z - 27.2) * 0.46, iron)
    box(x - 0.035, x + 0.035, 26.2, 27.2, 1.89, 1.95, iron)
    face(
      [
        [x, 27.2, 1.95],
        [x, 27.2, 1.89],
        [x, 30.84, 0.213],
        [x, 30.84, 0.273],
      ],
      iron,
    )
  }
  // Actual masonry top courses block the two footprints without blocking the porch.
  box(-6.94, 6.94, 11.55, 26, -1.1, 1.92, trap)
  for (const x of [-10.47, 10.47]) box(x - 3.53, x + 3.53, 11.7, 19.2, -1.1, 1.03, shade)
  box(-35.2, -18, -22.7, -15.3, -1.1, 0.05, stone)
  box(-18, -8.55, -40.1, -15.3, -1.1, 0.05, stone)
  box(-16.9, -8.55, -15.3, -12.5, -1.1, 0.05, stone)
  box(-31.7, -17.9, -24.4, -22.6, -1.1, 0.05, stone)
  box(-20.8, -17.9, -27, -24.4, -1.1, 0.05, stone)
  box(-28, -24.2, -14, -9.7, -1.03, -0.83, 0xcebaa0, local, 0, -10)
  for (let i = 0; i < 4; i++) box(-27.8, -24.4, -15.3, -13.5 - i * 0.38, -1, -0.65 + i * 0.18, stone)

  function bench(x, z, h, width = 2.5) {
    const a = width / 2
    for (const d of [-1, 1]) {
      const u = x + d * (a - 0.29)
      box(u - 0.05, u + 0.05, z - 0.28, z + 0.28, h - 0.15, h + 0.46, iron)
      post(u, z - 0.27, 0.04, h + 0.4, h + 0.96, iron)
      box(u - 0.04, u + 0.04, z - 0.3, z + 0.26, h + 0.64, h + 0.72, oak)
    }
    for (let i = 0; i < 4; i++) {
      const y = h + 0.52 + i * 0.125,
        b = z - 0.24 + 0.14 * i
      box(x - a, x + a, b, b + 0.12, h + 0.45, h + 0.5, 0x9c714e)
      box(x - a, x + a, z - 0.29, z - 0.23, y, y + 0.103, oak)
    }
  }
  bench(-32.1, -13.13, -0.99, 2.9)
  for (const u of [-22.2, -15, -11.9]) bench(u, -11.56, -0.99, 2.9)
  const lamps = [
    [-3.2, -7.3],
    [4.7, -16],
    [-4, -31.3],
    [-21.2, -7.7],
    [-34.7, -7.8],
    [10, 3.4],
    [-14, 3.4],
    [4, 29],
  ]
  for (const [x, z] of lamps) {
    drum(x, z, -1, -0.54, 0.21, 0.145, iron)
    drum(x, z, -0.54, 1.89, 0.095, 0.056, iron, 8)
    drum(x, z, 1.89, 2.08, 0.07, 0.21, iron, 8)
    drum(x, z, 2.08, 2.51, 0.166, 0.238, 0xffdb8d, 6, 9)
    drum(x, z, 2.51, 2.72, 0.28, 0, iron, 6)
    post(x, z, 0.032, 2.69, 2.83, iron)
  }
  for (const d of [-1, 1]) {
    const x = d * 1.36
    face(
      [
        [x, 5.48, 0.61],
        [x, 5.48, 0.67],
        [x, 7.54, 1.97],
        [x, 7.54, 1.91],
      ],
      iron,
    )
    face(
      [
        [x - 0.03, 5.48, 0.67],
        [x + 0.03, 5.48, 0.67],
        [x + 0.03, 7.54, 1.97],
        [x - 0.03, 7.54, 1.97],
      ],
      iron,
    )
    for (let i = 0; i <= 8; i += 2) {
      const u = d * (1.62 + i * 0.55),
        z = 9.46
      drum(u, z, deck, 1.48, 0.178, 0.288, 0xb45637, 8)
      drum(u, z, 1.42, 1.54, 0.312, 0.312, 0xd77b52, 8)
      crown(u, z, 1.62, 0.37, 0.32, 0x559643)
      for (let j = 0; j < 7; j++) {
        const a = (j * tau) / 7
        crown(
          u + Math.cos(a) * 0.25,
          z + Math.sin(a) * 0.25,
          1.77 + 0.14 * rand(),
          0.11,
          0.14,
          [0xffb997, 0xdd3748, 0xffeddb, 0xd45a79][(i + j) % 4],
          5,
        )
      }
    }
  }
  for (const [a, b, z] of [
    [-34.8, -28.3, -14.83],
    [-24, -17.4, -14.83],
    [-16.5, -9, -12.06],
  ]) {
    for (let x = a; x < b; x += 0.45) crown(x, z, -0.55, 0.58, 0.46 + 0.23 * rand(), 0x467440)
  }
  const trees = [
    [-4.8, -18, 11],
    [5.3, -9, 11],
    [-4.5, -37, 12],
    [4.6, -31, 13],
    [-5.5, -4.6, 10],
    [-16.7, -7.8, 13],
    [-35, -6, 13],
    [-37.9, -25, 14],
    [-34, -37, 10],
    [-24, -39, 12],
    [15.9, 7.6, 13],
    [-13.1, 6.8, 10],
    [-16, 16.5, 14],
    [14, 25, 13],
    [7.3, 30, 11],
    [-11, 28, 13],
  ]
  for (const [x, z, h] of trees) {
    m.tree(-11960 + c * x + s * z, -0.99, 15886 - s * x + c * z, h + 1, 0.78)
  }
  const fenceStart = m.indices.length
  for (let i = 0; i <= 48; i++) post(-36 + 0.32 * i, -29, 0.023, -0.99, 0.4, iron)
  for (const y of [-0.74, 0.18]) box(-36, -20.64, -29.04, -28.96, y, y + 0.05, iron)
  // Keep the masonry, trunks and lamps solid, excluding the fence and overhead work.
  const walkEnd = m.indices.length
  for (const [x, z, h] of trees) drum(x, z, -1.2, 1.36, h * 0.026, h * 0.018, oak, 8)
  const walkIndex = new Uint32Array(m.indices)
  m.indices.length = walkEnd

  // Wall frames run along the facade, with negative depth toward the viewer.
  function panel(p, x, X, h, H, depth, color, light) {
    face([p(x, -depth, h), p(X, -depth, h), p(X, -depth, H), p(x, -depth, H)], color, light)
  }
  function sash(p, x, h, H, r = 0.48, shutters = false) {
    const a = x - r,
      b = x + r
    box(a - 0.13, b + 0.13, -0.16, 0, h - 0.16, h - 0.04, stone, p)
    panel(p, a - 0.105, b + 0.105, h - 0.055, H + 0.095, 0.027, trim)
    panel(p, a, b, h, H, 0.045, rand() > 0.5 ? 0x304250 : 0x475560)
    for (let i = 1; i < 4; i++) {
      const u = a + ((b - a) * i) / 4
      panel(p, u - 0.014, u + 0.014, h, H, 0.056, shade)
    }
    for (let i = 1; i < 8; i++) {
      const y = h + ((H - h) * i) / 8,
        rise = i === 4 ? 0.035 : 0.013
      panel(p, a, b, y - rise, y + rise, 0.067, trim)
    }
    for (const d of [-1, 1]) {
      const u = x + d * (r + 0.064)
      box(u - 0.041, u + 0.041, -0.098, -0.025, h, H + 0.09, trim, p)
      if (shutters) {
        const v = x + d * (r + 0.38)
        box(v - 0.25, v + 0.25, -0.135, 0, h - 0.07, H + 0.11, iron, p)
        for (let i = 0; i < 16; i++) {
          const y = h + ((H - h) * i) / 16
          panel(p, v - 0.195, v + 0.195, y, y + 0.045, 0.14, 0x40514c)
        }
      }
    }
  }
  function door(p, y, r) {
    const top = y + 2.44
    box(-r - 0.16, r + 0.16, -0.12, 0, y, top + 0.57, shade, p)
    panel(p, -r, r, top + 0.09, top + 0.48, 0.13, 0x344552)
    for (let i = -2; i <= 2; i++)
      panel(p, (i * r) / 3 - 0.018, (i * r) / 3 + 0.018, top + 0.09, top + 0.48, 0.15, trim)
    box(-r - 0.24, r + 0.24, -0.25, 0, top + 0.57, top + 0.7, trim, p)
    for (const d of [-1, 1]) {
      const x = (d * r) / 2
      box(x - r * 0.49, x + r * 0.49, -0.16, -0.12, y, top, trim, p)
      for (const t of [0.15, 1.18]) {
        panel(p, x - r * 0.39, x + r * 0.39, y + t, y + t + 0.92, 0.17, shade)
        panel(p, x - r * 0.33, x + r * 0.33, y + t + 0.06, y + t + 0.85, 0.18, 0xf0e6d2)
      }
      box(d * 0.1 - 0.03, d * 0.1 + 0.03, -0.215, -0.16, y + 1, y + 1.22, 0xba914d, p)
    }
  }
  function swag(x, z, y, w) {
    const point = (i, r) => [
      x + w * (i / 16 - 0.5),
      z - 0.032 * (i % 2),
      y - (0.05 + r * 0.195) * Math.sin((i * Math.PI) / 16) - 0.04 * r,
    ]
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 16; i++)
        face(
          [point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1)],
          [0x222d54, trim, 0xc03943][j],
          i % 2 ? 0.87 : 1.08,
        )
  }
  function gable(p, w, len, y, rise, color) {
    face(rect(-w, w, 0, len, y - 0.02, p), shade)
    for (const v of [0, len]) face([p(-w, v, y), p(w, v, y), p(0, v, y + rise)], color)
    for (const d of [-1, 1]) {
      const x = d * w,
        top = y + rise
      face([p(x, 0, y), p(x, len, y), p(0, len, top), p(0, 0, top)], copper, d > 0 ? 0.82 : 1.06)
      for (let v = 0.2; v < len; v += 0.62)
        face([p(x, v, y), p(x, v, y + 0.047), p(0, v, top + 0.047), p(0, v, top)], 0x567974)
      for (const v of [0, len])
        for (const [a, h, t] of [
          [0, 0.12, trim],
          [0.12, 0.19, shade],
          [0.19, 0.29, trim],
        ]) {
          const b = v === 0 ? -0.035 : len + 0.035
          face([p(x, b, y - a), p(x, b, y - h), p(0, b, top - h), p(0, b, top - a)], t)
        }
    }
  }

  // Third County Courthouse: brick wings, darker north elevation, four
  // tapered columns with turned capitals carrying a deep Doric entablature.
  box(-6.94, 6.94, 11.55, 26, 1.92, 9.84, brick)
  const north = frame(0, 11.55),
    rear = frame(0, 26, -1)
  panel(north, -6.94, 6.94, 1.92, 9.53, 0.01, trap)
  for (let j = 0; j < 22; j++) {
    const y = 1.97 + j * 0.34
    for (let i = 0; i < 13; i++) {
      const x = -6.9 + i * 1.03 + 0.47 * (j % 2)
      panel(north, x, x + 1, y, y + 0.322, 0.019, trap, 0.94 + 0.1 * rand())
    }
  }
  for (const wall of [north, rear]) {
    door(wall, deck, 0.95)
    sash(wall, 0, 5.86, 8.61, 0.88)
    for (const x of [-5.48, -2.82, 2.82, 5.48]) {
      sash(wall, x, 2.05, 3.98)
      sash(wall, x, 5.99, 8.62)
    }
  }
  for (const d of [-1, 1]) {
    crown(d * 1.55, 11.21, 3.61, 0.16, 0.21, 0xffebad, 9, 9)
    post(d * 1.55, 11.29, 0.045, 3.11, 3.51, iron)
    for (const x of [d * 2.84, d * 5.54]) swag(x, 7.38, 0.98, 2.66)
    for (const x of [d * 5.48, d * 2.82]) swag(x, 11.34, 5.8, 1.33)
    for (const x of [d * 2.03, d * 6.19]) {
      drum(x, 8.13, 1.65, 8.72, 0.5, 0.391, trim, 20)
      for (const [a, b, r, R] of [
        [8.72, 8.79, 0.43, 0.43],
        [8.79, 8.93, 0.415, 0.415],
        [8.93, 9.09, 0.415, 0.56],
        [9.09, 9.16, 0.56, 0.56],
      ])
        drum(x, 8.13, a, b, r, R, trim, 20)
      post(x, 8.13, 0.56, 9.16, 9.38, trim)
    }
    const x = d * 10.47
    box(x - 3.53, x + 3.53, 11.7, 19.2, 1.03, 7.88, brick)
    box(x - 3.72, x + 3.72, 11.43, 19.47, 7.7, 8.02, trim)
    box(x - 3.8, x + 3.8, 11.36, 19.54, 8.02, 8.18, copper)
    for (const i of [-2.35, 0, 2.35]) {
      for (const p of [frame(x, 11.7), frame(x, 19.2, -1), frame(14 * d, 15.45, 0, d)]) {
        sash(p, i, 2.05, 3.94, 0.44)
        sash(p, i, 5.36, 6.91, 0.44)
      }
    }
    for (const i of [20.85, 24.3]) {
      sash(frame(6.94 * d, i, 0, d), 0, 2.05, 3.98)
      sash(frame(6.94 * d, i, 0, d), 0, 5.99, 8.62)
    }
  }
  for (const [w, y, Y, t] of [
    [6.99, 9.38, 9.57, trim],
    [6.92, 9.57, 10.27, trim],
    [7.05, 10.27, 10.38, shade],
    [7.26, 10.38, 10.58, trim],
  ])
    box(-w, w, 14.42 - w, 19.07 + w, y, Y, t)
  face(rect(-6.99, 6.99, 7.43, 11.55, 9.38), shade)
  gable(frame(0, 7.12), 7.32, 19.3, 10.58, 2.09, trim)
  // Square louvered belfry and brass weather vane over the ridge.
  post(0, 14, 1.68, 11.7, 13.64, trim)
  post(0, 14, 1.42, 13.64, 16.36, trim)
  for (let i = 0; i < 4; i++) {
    const a = (i * tau) / 4,
      dx = Math.cos(a),
      dz = Math.sin(a)
    const p = frame(dz * 1.42, 14 - dx * 1.42, dx, dz)
    panel(p, -0.47, 0.47, 14.03, 15.93, 0.025, iron)
    for (let j = 0; j < 15; j++) {
      const y = 14.09 + 0.119 * j
      box(-0.47, 0.47, -0.08, 0, y, y + 0.051, 0x527367, p)
    }
    for (const x of [-1.12, 1.12]) box(x - 0.11, x + 0.11, -0.12, 0, 13.64, 16.36, trim, p)
    face([p(-1.69, -0.27, 16.7), p(1.69, -0.27, 16.7), [0, 14, 17.83]], 0x495356, 0.81 + 0.09 * i)
  }
  post(0, 14, 1.57, 16.36, 16.52, shade)
  post(0, 14, 1.69, 16.52, 16.7, trim)
  post(0, 14, 0.037, 17.75, 19.16, iron)
  crown(0, 14, 18.13, 0.18, 0.21, 0xc59d50, 10)
  box(-0.76, 0.94, 13.97, 14.03, 18.72, 18.78, iron)
  face(
    [
      [-0.95, 14, 18.44],
      [-0.54, 14, 18.75],
      [-0.95, 14, 19.06],
    ],
    0xba8841,
  )

  // Former County Clerk's office: five shuttered bays on Center Street
  // with the two-window east front of the longer Court Place wing.
  const warm = 0xbd8860
  box(-35.2, -18, -22.7, -15.3, 0.05, 7.19, warm)
  box(-18, -8.55, -40.1, -15.3, 0.05, 7.19, warm)
  box(-16.9, -8.55, -15.3, -12.5, 0.05, 7.19, warm)
  box(-31.7, -17.9, -24.4, -22.6, 0.05, 3.51, warm)
  box(-20.8, -17.9, -27, -24.4, 0.05, 7.19, warm)
  box(-31.95, -17.94, -24.6, -22.55, 3.51, 3.67, copper)
  function museumBay(wall, x, shutters, entry = false) {
    if (entry) door(wall, -0.11, 0.7)
    else sash(wall, x, 0.68, 2.81, 0.59, shutters)
    sash(wall, x, 4.45, 6.33, 0.53, shutters)
  }
  const front = frame(-26.1, -15.3, -1)
  for (let i = -2; i <= 2; i++) museumBay(front, i * 3.6, true, i === 0)
  box(-27.24, -24.96, -15.33, -14.65, 3.04, 3.18, copper)
  for (const x of [-2.1, 2.1]) museumBay(frame(-12.72, -12.5, -1), x, true)
  for (const z of [-14.8, -18.4, -22, -25.6, -29.4, -33.2, -37.1])
    museumBay(frame(-8.55, z, 0, 1), 0, false)
  for (const z of [-29.3, -33.1, -36.9]) museumBay(frame(-18, z, 0, -1), 0, false)
  for (const x of [-33, -29.7, -26.15, -22.6]) sash(frame(x, -22.7), 0, 4.45, 6.33)
  for (const x of [-15.5, -11.1]) museumBay(frame(x, -40.1), 0, false)
  for (const z of [-17.2, -20.8]) museumBay(frame(-35.2, z, 0, -1), 0, false)
  for (const [x, X, z, Z] of [
    [-35.55, -16.71, -23.05, -14.95],
    [-18.35, -8.2, -40.45, -12.15],
  ]) {
    box(x, X, z, Z, 7.08, 7.26, shade)
    box(x - 0.08, X + 0.08, z - 0.08, Z + 0.08, 7.26, 7.4, copper)
  }
  for (const [p, w, len] of [
    [frame(-26.1, -14.88, -1), 4.65, 8.23],
    [frame(-13.28, -12.08, -1), 5.16, 28.45],
  ]) {
    gable(p, w, len, 7.4, 1.97, warm)
    const at = (i, r) => p(r * Math.cos((tau * i) / 16), -0.06, 7.92 + r * Math.sin((tau * i) / 16))
    for (let i = 0; i < 16; i++) {
      face([at(i, 0.48), at(i + 1, 0.48), at(i + 1, 0.39), at(i, 0.39)], trim)
      face([at(i, 0.39), at(i + 1, 0.39), at(0, 0)], iron)
      if (i % 2) face([at(i, 0.39), at(i + 0.25, 0.39), p(0, -0.081, 7.92)], trim)
    }
  }
  for (const [p, n] of [
    [frame(-17.3, -15.3, -1), 18],
    [frame(-8.55, -12.67, -1), 8],
    [frame(-8.55, -40.1, 0, 1), 27],
  ])
    for (let i = 0; i < n; i++) {
      const x = i + 0.32
      box(x - 0.08, x + 0.08, -0.3, 0, 6.93, 7.12, trim, p)
      box(x - 0.055, x + 0.055, -0.18, 0, 6.76, 6.93, shade, p)
    }
  for (const [x, z] of [
    [-15, -34],
    [-10, -18],
    [-31.6, -20],
  ]) {
    post(x, z, 0.39, 7.31, 9.76, trap)
    post(x, z, 0.46, 9.76, 9.94, warm)
  }
  return openFences({ ...m.pack(), walkIndex }, [[fenceStart, walkEnd]])
}
