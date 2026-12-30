import { Batch } from './tiles.js'

// Harbor 14/4829/6150–51: origin at the Palm House (3339332470), u along
// Houses 5–7 toward the southeast and v into the water-lily court. Building
// 2848357392 spans the seam; keep the service building behind it intact.
// Pavilion dimensions and numbering: en.wikipedia.org/wiki/Enid_A._Haupt_Conservatory
// Exterior references: Commons Haupt_Conservatory,_Mar_2019.jpg and
// New_York_Botanical_Garden_October_2016_004_edit.jpg. Illustrative planting.
const X = 10290.648,
  Z = -16712.968,
  c = 44 / Math.hypot(44, 69),
  s = 69 / Math.hypot(44, 69),
  grade = -0.78
export function nybgClearing(x, z) {
  if (Math.abs(x - X) > 112 || Math.abs(z - Z) > 118) return false
  const u = (x - X) * c + (z - Z) * s,
    v = (z - Z) * c - (x - X) * s
  return Math.abs(u) < 91 && v > -61 && v < 63
}

const iron = 0x244740,
  white = 0xfff9ea,
  stone = 0xb8a48e,
  cap = 0xe6d1ae,
  peacock = 0x3c6770,
  sky = 0x98c3c8,
  verdigris = 0x579989,
  leaf = 0x477046
const { PI, sin, cos } = Math
const frame =
  (u, v, a = 0) =>
  (x, z, h) => [u + x * cos(a) - z * sin(a), v + x * sin(a) + z * cos(a), h]
const local = frame(0, 0)

export function nybg() {
  const m = new Batch()
  let seed = 1902
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  function face(points, color, light = 1, kind = 0) {
    const ids = points.map(([u, v, h]) =>
      m.vertex(
        X + u * c - v * s,
        grade + h,
        Z + u * s + v * c,
        color,
        kind === -2 ? v : light,
        kind,
        kind === -2 ? u : 0,
      ),
    )
    for (let i = 2; i < ids.length; i++) m.indices.push(ids[0], ids[i - 1], ids[i])
  }
  function slab(x, X, z, Z, h, color, p = local, kind = 0) {
    face([p(x, z, h), p(x, Z, h), p(X, Z, h), p(X, z, h)], color, 1, kind)
  }
  function box(x, X, z, Z, y, Y, color, p = local) {
    slab(x, X, z, Z, Y, color, p)
    for (const [a, b, d, e, l] of [
      [x, z, x, Z, 0.82],
      [X, z, X, Z, 0.95],
      [x, z, X, z, 1],
      [x, Z, X, Z, 0.76],
    ])
      face([p(a, b, y), p(a, b, Y), p(d, e, Y), p(d, e, y)], color, l)
  }
  function panel(p, a, b, z, y, Y, color, light = 1) {
    face([p(a, z, y), p(a, z, Y), p(b, z, Y), p(b, z, y)], color, light)
  }
  function round(x, z, r, R, h, H, n, color, kind = 0) {
    const at = (i, r, h) => [x + r * cos((2 * PI * i) / n), z + r * sin((2 * PI * i) / n), h]
    for (let i = 0; i < n; i++) {
      const row = [at(i, r, h), at(i + 1, r, h), at(i + 1, R, H)]
      if (R) row.push(at(i, R, H))
      face(row, color, 0.91 + 0.13 * cos((2 * PI * i) / n), kind)
    }
  }
  // Double-tier dome. Twenty facets, each split by secondary glazing bars.
  // Thin white strips follow the actual chords (not a larger curved shell).
  function dome(x, z, n, profile, bars) {
    const ring = (i, r, h) => [
      x + r * cos(((2 * i - 1) * PI) / n),
      z + r * sin(((2 * i - 1) * PI) / n),
      h,
    ]
    for (let j = 1; j < profile.length; j++) {
      const [r, h] = profile[j - 1],
        [R, H, color] = profile[j]
      for (let i = 0; i < n; i++) {
        const row = [ring(i, r, h), ring(i + 1, r, h), ring(i + 1, R, H)]
        if (R) row.push(ring(i, R, H))
        face(row, color, 0.92 + 0.11 * cos((i * 2 * PI) / n) + 0.05 * rand())
        if (!R || color === white) continue
        for (let k = 0; k < bars; k++) {
          const edge = (r, h, d, offset = 1) => {
            const a = ring(i, r + 0.055 * offset, h + 0.04 * offset),
              b = ring(i + 1, r + 0.055 * offset, h + 0.04 * offset)
            const t = k / bars + (d * (k ? 0.037 : 0.079)) / (2 * r * sin(PI / n))
            return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2]]
          }
          face([edge(r, h, -1), edge(r, h, 1), edge(R, H, 1), edge(R, H, -1)], white)
          if (!k && bars > 1)
            face([edge(r, h, -1, -2), edge(r, h, 1, -2), edge(R, H, 1, -2), edge(R, H, -1, -2)], white)
        }
        if (bars > 1)
          face(
            [
              ring(i, r + 0.032, h + 0.02),
              ring(i + 1, r + 0.032, h + 0.02),
              ring(i + 1, r + 0.08, h + 0.1),
              ring(i, r + 0.08, h + 0.1),
            ],
            white,
          )
      }
    }
  }
  dome(
    0,
    0,
    20,
    [
      [14.6, 7.64],
      [14.9, 7.94, white],
      [14.52, 8.14, white],
      [14.21, 10.02, peacock],
      [13.54, 12.12, 0x638999],
      [12.36, 14.21, 0x779ba8],
      [10.69, 16.14, sky],
      [8.61, 17.68, 0xa7cbd1],
      [6.2, 18.59, 0xc5dfe1],
      [5.92, 18.74, white],
      [5.92, 20.52, peacock],
      [6.18, 20.76, white],
      [6.18, 21.07, white],
      [5.86, 21.35, white],
      [5.35, 22.16, 0x759da9],
      [4.42, 23.01, sky],
      [3.04, 23.69, sky],
      [0.83, 24.04, 0xc5dfe1],
    ],
    3,
  )
  dome(
    0,
    0,
    8,
    [
      [0.83, 24.04],
      [0.83, 25.42, peacock],
      [1.04, 25.62, white],
      [0.16, 26.66, white],
    ],
    1,
  )
  round(0, 0, 0.19, 0, 26.66, 27.43, 8, verdigris)

  // Fanlights with radial muntins. Leave both opposing doors open so the
  // axial walk continues through House 6 and out into the lily court.
  const half = 14.6 * sin(PI / 20),
    depth = 14.6 * cos(PI / 20)
  for (let i = 0; i < 20; i++) {
    const a = (i * PI) / 10,
      p = frame(-depth * sin(a), depth * cos(a), a)
    const door = i % 10 === 0
    if (!door) {
      box(-half, half, -0.27, 0.1, 0, 1.05, stone, p)
      panel(p, -half, half, 0, 1, 4.76, peacock, 0.87 + rand() * 0.24)
      for (const h of [1, 3.72, 4.62]) panel(p, -half, half, 0.04, h, h + 0.14, white)
      for (const x of [-1.37, 0, 1.37]) panel(p, x - 0.059, x + 0.059, 0.056, 1, 4.76, white)
    } else {
      for (const sign of [-1, 1]) {
        const x = sign * 1.94
        box(x - 0.31, x + 0.31, -0.66, 0.46, 0, 4.75, white, p)
        box(x - 0.16, x + 0.16, -0.91, 0.67, 0, 1.2, stone, p)
      }
      panel(p, -half, half, 0, 3.42, 4.76, peacock)
      for (const x of [-1, 0, 1]) panel(p, x - 0.06, x + 0.06, 0.03, 3.42, 4.76, white)
      box(-half, half, -0.66, 0.45, 3.28, 3.52, white, p)
      box(-half, half, -0.66, 0.45, 4.56, 4.76, white, p)
      box(-2.59, 2.59, -0.33, 0.51, 7.15, 8.29, white, p)
      face([p(-2.45, 0.36, 8.29), p(0, 0.36, 9.48), p(2.45, 0.36, 8.29)], white)
      for (const x of [-2.3, -1.15, 0, 1.15, 2.3]) {
        const [u, v] = p(x, 0.46, 8.29)
        round(u, v, 0.145, 0, 8.29, 8.98, 6, white)
      }
    }
    // The interior has its own transom and bowed ironwork beneath the glass.
    const arc = (t, r, z) => p(r * cos(t), z, 4.75 + r * sin(t))
    panel(p, -half, half, -0.08, 4.75, 7.71, white)
    for (let j = 0; j < 12; j++) {
      const t = (j * PI) / 12,
        T = ((j + 1) * PI) / 12
      face([p(0, -0.12, 4.75), arc(t, 1.86, -0.12), arc(T, 1.86, -0.12)], 0x67969d)
      face([p(0, -0.15, 4.75), arc(t - 0.02, 1.86, -0.15), arc(t + 0.02, 1.86, -0.15)], white)
      face([p(0, 0, 4.75), arc(t, 1.86, 0), arc(T, 1.86, 0)], 0x496c80)
      face([arc(t, 1.86, 0.02), arc(T, 1.86, 0.02), arc(T, 1.99, 0.02), arc(t, 1.99, 0.02)], cap)
      face([p(0, 0.05, 4.75), arc(t - 0.02, 1.86, 0.05), arc(t + 0.02, 1.86, 0.05)], white)
    }
    panel(p, -half, half, -0.09, 4.62, 4.76, white)
    box(-half, half, -0.28, 0.28, 6.9, 7.12, white, p)
    box(half - 0.21, half + 0.21, -0.28, 0.21, 0.68, 6.89, white, p)
    box(half - 0.32, half + 0.32, -0.32, 0.31, 6.56, 6.93, white, p)
  }

  function palm(x, z, h, r) {
    round(x, z, 0.225, 0.13, 0.58, h, 6, 0x775036)
    for (let j = 0; j < 11; j++) {
      const a = j * 2.4,
        d = r * (0.68 + rand() * 0.35)
      const p = frame(x, z, a),
        color = [leaf, 0x387358, 0x698e3c][j % 3]
      const A = p(0, 0, h),
        B = p(0.51 * d, 0, h + 0.42 * d),
        C = p(d, 0, h + d * (0.4 - rand()))
      for (const w of [-0.12, 0.12]) {
        const D = p(0.52 * d, w * d, h + 0.22 * d)
        face([A, B, D], color)
        face([B, C, D], color, 0.82)
      }
    }
  }
  for (const k of [-1, 1]) {
    box(k * 6 - 3.4, k * 6 + 3.4, -8, 8, 0, 0.76, stone)
    box(k * 6 - 3.5, k * 6 + 3.5, -8.1, 8.1, 0.72, 0.91, cap)
    slab(k * 6 - 3.22, k * 6 + 3.22, -7.83, 7.83, 0.93, leaf)
    for (const v of [-6, -3, 0, 3, 6]) palm(k * (5 + rand() * 2), v, 11.5 - Math.abs(v) + rand(), 3.4)
    for (let j = 0; j < 12; j++) palm(k * (3.4 + rand() * 1.6), j * 1.24 - 6.8, 1.3 + rand(), 1.4)
  }

  // Six long ranges. At both ends the vault springs into its neighbor.
  function range(u, v, theta, length, r) {
    const p = frame(u, v, theta)
    const n = Math.round(length / 2.5),
      span = length / n
    for (const side of [-1, 1]) {
      const z = side * r
      box(0, length, z - 0.13, z + 0.13, -0.37, 0.86, stone, p)
      for (const y of [0.86, 2.89, 3.52]) panel(p, 0, length, z + side * 0.05, y, y + 0.18, white)
      for (let i = 0; i < n; i++) {
        const a = i * span
        panel(p, a, a + span, z, 0.85, 3.69, rand() < 0.5 ? 0x375952 : 0x44645e)
        for (const t of [0, 0.5])
          panel(p, a + t * span - 0.057, a + t * span + 0.057, z + side * 0.06, 0.81, 3.71, white)
      }
    }
    const at = (x, i, d) => p(x, (r + d) * cos((i * PI) / 10), 3.69 + (4.2 + d) * sin((i * PI) / 10))
    for (let j = 0; j < 10; j++) {
      face(
        [at(0, j, 0), at(0, j + 1, 0), at(length, j + 1, 0), at(length, j, 0)],
        sky,
        0.67 + 0.35 * sin(((j + 0.5) * PI) / 10),
      )
      face(
        [at(0, j, 0.03), at(0, j + 0.065, 0.03), at(length, j + 0.065, 0.03), at(length, j, 0.03)],
        white,
      )
      for (let i = 0; i < n; i++) {
        const a = i * span
        face(
          [at(a, j, 0.045), at(a, j + 1, 0.045), at(a + 0.13, j + 1, 0.045), at(a + 0.13, j, 0.045)],
          white,
        )
      }
    }
    box(0, length, -0.24, 0.24, 7.83, 8.04, white, p)
  }
  // Glazed bay ends and hipped roofs, in the local frame of each arm.
  function pavilion(x, z, r, eave, h, cruciform) {
    for (let side = 0; side < 4; side++) {
      const a = (side * PI) / 2,
        p = frame(x, z, a)
      const d = cruciform ? r + 5.15 : r
      box(-r, r, d - 0.27, d + 0.16, -0.48, 0.94, stone, p)
      panel(p, -r, r, d, 0.94, eave, peacock)
      for (let i = -5; i <= 5; i++) {
        const k = (i * r) / 5
        panel(p, k - 0.083, k + 0.083, d + 0.03, 0.91, eave, white)
      }
      for (const y of [0.91, 2.95, eave - 0.55]) panel(p, -r, r, d + 0.05, y, y + 0.13, white)
      box(-r - 0.1, r + 0.1, d - 0.23, d + 0.24, eave - 0.19, eave + 0.17, white, p)
      if (cruciform) {
        for (const sign of [-1, 1]) {
          const k = sign * r
          face([p(k, r, 0), p(k, d, 0), p(k, d, eave), p(k, r, eave)], peacock)
          box(k - 0.13, k + 0.13, r, d, 0, 0.92, stone, p)
          for (const t of [r, r + 1.68, r + 3.37, d])
            box(k - 0.08, k + 0.08, t - 0.07, t + 0.07, 0.92, eave, white, p)
        }
        face([p(-r, d, eave), p(r, d, eave), p(0, d, 8.45)], peacock)
        box(-0.09, 0.09, d, d + 0.15, eave, 8.45, white, p)
        for (const sign of [-1, 1]) {
          const at = (z, t, h) => p(sign * r * t, z, 8.45 - t * (8.45 - eave) + h)
          face([at(d, 0, 0), at(r, 0, 0), at(r, 1, 0), at(d, 1, 0)], sky)
          for (let i = 0; i <= 4; i++) {
            const w = r + i * 1.28
            face([at(w, 0, 0.04), at(w + 0.15, 0, 0.04), at(w + 0.15, 1, 0.04), at(w, 1, 0.04)], white)
          }
        }
      }
      // Square hip, clerestory and raised ventilator.
      const radius = cruciform ? 4.55 : 2.56
      const bands = [
        [r, eave],
        [r - 0.52, eave + 1.94],
        [radius, h - 3.4],
        [radius, h - 2.08],
        [0.44, h],
      ]
      for (let j = 1; j < bands.length; j++) {
        const [b, y] = bands[j - 1],
          [B, Y] = bands[j]
        const edge = (b, y, t, o) => p(t * b, b + o, y + o)
        const stripe = (a, b1, o, color) =>
          face([edge(b, y, a, o), edge(b, y, b1, o), edge(B, Y, b1, o), edge(B, Y, a, o)], color)
        stripe(-1, 1, 0, [0, 0x779aa8, sky, peacock, 0xaed4db][j])
        for (let i = -5; i < 5; i++) stripe(i / 5, i / 5 + 0.023, 0.05, white)
      }
      box(-radius - 0.1, radius + 0.1, radius - 0.14, radius + 0.21, h - 2.19, h - 1.99, white, p)
    }
    box(x - 0.47, x + 0.47, z - 0.47, z + 0.47, h - 0.03, h + 0.24, white)
    round(x, z, 0.17, 0, h + 0.24, h + 1.09, 6, verdigris)
  }
  for (const sign of [-1, 1]) {
    const x = sign * 63.8
    range(13.4 * sign, 0, sign < 0 ? PI : 0, 38, 4.33)
    range(x, 12.51, PI / 2, 24.24, 4.28)
    range(sign * 30.53, 43.85, sign < 0 ? PI : 0, 26.14, 5.53)
    pavilion(x, 0, 7.5, 4.94, 14, true)
    pavilion(x, 43.85, 7.34, 4.24, 11, false)
    // Houses 1 & 11 terminate in two half-round bays, facing one another.
    const point = (i, r, h) => [
      sign * (30.53 - r * sin((i * PI) / 10)),
      43.85 + r * cos((i * PI) / 10),
      h,
    ]
    for (let i = 0; i < 10; i++) {
      const courses = [
        [5.53, -0.24],
        [5.53, 0.86, stone],
        [5.53, 3.69, peacock],
        [5.64, 3.86, white],
        [4.7, 6.02, sky],
        [2.86, 7.34, sky],
        [0, 7.93, sky],
      ]
      for (let j = 1; j < courses.length; j++) {
        const [r, h] = courses[j - 1],
          [R, H, color] = courses[j]
        const strip = (a, d, tint) => {
          const row = [point(i, r + d, h), point(i + a, r + d, h), point(i + a, R + d, H)]
          if (R) row.push(point(i, R + d, H))
          face(row, tint)
        }
        strip(1, 0, color)
        if (R) strip(0.075, 0.042, white)
      }
    }
  }
  box(-85.51, -67.9, 15.72, 33.22, -0.45, 0.77, cap)
  box(-85.47, -67.9, 15.78, 33.17, -0.47, 3.92, stone)
  box(-85.64, -67.88, 15.61, 33.33, 3.91, 4.16, 0x7f8e81)

  // Forecourt crosswalk, approaches to the three doors and the return
  // behind the ranges. Match path groups 1081903120, 1530082300 and
  // 1031099490. No raised mesh on the service drive at v = -63.
  const gravel = 0xdac6a3
  // Carry the lawn under the edge of the service drive (-0.9 m) rather
  // than leaving a narrow strip of underlying garden at -1.56 m.
  slab(-89.6, 87.4, -61.5, 61.9, -0.31, 0x91ad5e, local, 8)
  slab(-60, 60, -4.45, 44, 0, 0xd4cabe, local, -2)
  slab(-18, 18, -18, -4.45, 0, 0xd4cabe, local, -2)
  slab(-25, 25, 44, 50, 0, 0xd4cabe, local, -2)
  slab(-2.5, 3.5, -61.06, -18, 0, gravel, local, -2)
  slab(-2.7, 1.45, 50, 65.19, 0, gravel, local, -2)
  slab(-88.92, 86.9, -22.15, -18.31, -0.035, gravel, local, -2)
  slab(-89.37, -86.31, -18.31, 61.83, -0.03, gravel, local, -2)
  slab(83.11, 86.92, -18.31, 61.8, -0.03, gravel, local, -2)
  slab(-86.31, -29, 58.56, 61.83, -0.04, gravel, local, -2)
  slab(29, 83.11, 58.56, 61.8, -0.04, gravel, local, -2)
  for (const k of [-1, 1]) {
    slab(63.8 * k - 2, 63.8 * k + 2, -61.06, -12.68, -0.02, gravel, local, -2)
    slab(63.8 * k - 1.52, 63.8 * k + 1.52, 51.2, 61.88, -0.02, gravel, local, -2)
    slab(19 * k - 2, 19 * k + 2, -34, -23, -0.09, gravel, local, -2)
    slab(Math.min(2 * k, 20 * k), Math.max(2 * k, 20 * k), -34, -30, -0.07, gravel, local, -2)
    slab(0, 17, -1.65, 1.65, -0.017, gravel, frame(18.44 * k, 48.75, Math.atan2(11, 11 * k)), -2)
  }
  function lamp(x, z) {
    box(x - 0.22, x + 0.22, z - 0.22, z + 0.22, -0.33, 0.54, iron)
    round(x, z, 0.24, 0.13, 0.54, 0.78, 6, iron)
    round(x, z, 0.08, 0.064, 0.78, 3.26, 5, iron)
    round(x, z, 0.15, 0.31, 3.24, 3.87, 6, 0xffe598, 9)
    round(x, z, 0.39, 0, 3.87, 4.23, 6, iron)
    round(x, z, 0.07, 0, 4.17, 4.4, 5, iron)
  }
  function bench(x, z, a) {
    const p = frame(x, z, a)
    for (const u of [-0.83, 0.83]) {
      box(u - 0.06, u + 0.06, -0.23, 0.24, -0.34, 0.52, iron, p)
      box(u - 0.04, u + 0.04, 0.23, 0.29, 0.52, 0.98, iron, p)
    }
    for (const v of [-0.18, 0, 0.18]) box(-1.1, 1.1, v - 0.075, v + 0.075, 0.46, 0.53, 0x427064, p)
    for (const y of [0.64, 0.85]) box(-1.1, 1.1, 0.19, 0.26, y, y + 0.16, 0x427064, p)
  }
  const flowers = [0xd94869, 0xffde86, 0xf0894a, 0xffeee3, 0xb79adf]
  function bouquet(x, z, h, color) {
    round(x, z, 0.53, 0, h, h + 0.47, 7, leaf)
    for (let i = 0; i < 4; i++) {
      const a = (i * PI) / 2 + rand()
      round(x + 0.24 * cos(a), z + 0.24 * sin(a), 0.17, 0, h + 0.26, h + 0.42 + rand() * 0.19, 5, color)
    }
  }
  // Harbor 14/4829/6150 water 3352220642 and 3352219832 (also on 6151),
  // rounded to centimetres in the House frame. Follow all twelve returns of
  // each ring; the city supplies the water at y=0. Coping section, block
  // joints and planting are illustrative, not dimensions from the map.
  function pool(ring) {
    const normals = ring.map(([u, v], i) => {
      const [x, z] = ring[(i + 1) % ring.length]
      const d = Math.hypot(x - u, z - v)
      return [(z - v) / d, (u - x) / d, d]
    })
    // Offset both sides of each turn along the same mitre. The inside
    // corners of the steps then meet instead of filling the recess.
    const turns = ring.map(([u, v], i) => {
      const [a, b] = normals.at(i - 1),
        [c, d] = normals[i],
        scale = 1 + a * c + b * d
      return (r, h) => [u + ((a + c) * r) / scale, v + ((b + d) * r) / scale, h]
    })
    for (let i = 0; i < turns.length; i++) {
      const a = turns[i],
        b = turns[(i + 1) % turns.length],
        [du, dv, length] = normals[i],
        light = 0.85 + 0.09 * du - 0.1 * dv
      const band = (r, h, R, H, color, shade) => face([a(r, h), b(r, h), b(R, H), a(R, H)], color, shade)
      band(-0.36, 0, -0.36, 0.83, stone, 0.72)
      band(-0.36, 0.83, -0.45, 0.87, stone, 0.56)
      band(-0.45, 0.87, -0.45, 1, cap, 0.84)
      band(0.41, 1, 0.45, 0.96, cap, 1.03)
      band(0.45, 0.87, 0.36, 0.83, stone, 0.58)
      band(0.36, 0.18, 0.4, 0.14, cap, 0.93)
      band(0.4, 0.14, 0.4, 0, stone, light * 0.84)
      const n = Math.round(length / 1.4)
      const at = (t, r, h) => {
        const [x, z] = a(r, h),
          [X, Z] = b(r, h)
        return [x + (X - x) * t, z + (Z - z) * t, h]
      }
      // Split the faces for mortar rather than laying strips over the stone.
      for (let j = 0; j < n; j++) {
        const joint = j / n + 0.028 / length
        for (const [lo, hi, shade] of [
          [j / n, joint, 0.61],
          [joint, (j + 1) / n, 1 - 0.024 * ((i + 3 * j) % 5)],
        ]) {
          const course = (r, h, R, H, color, sun) =>
            face([at(lo, r, h), at(hi, r, h), at(hi, R, H), at(lo, R, H)], color, shade * sun)
          course(-0.45, 1, 0.41, 1, cap, 1)
          course(0.45, 0.96, 0.45, 0.87, cap, light)
          course(0.36, 0.83, 0.36, 0.18, stone, light)
        }
      }
    }
  }
  pool([
    [-50.52, 16.09], [-49.27, 15.82], [-49.3, 14.19], [-23.44, 14.04],
    [-23.41, 15.67], [-21.78, 15.64], [-21.55, 27.06], [-23.56, 26.85],
    [-23.53, 28.48], [-48.76, 28.49], [-48.8, 26.86], [-50.81, 26.65],
  ])
  pool([
    [19.91, 15.92], [21.54, 15.88], [21.51, 14.25], [47.37, 14.1],
    [47.4, 15.73], [49.03, 15.7], [48.88, 26.88], [47.25, 26.91],
    [47.29, 28.54], [22.05, 28.55], [22.26, 26.54], [20, 26.71],
  ])
  for (const x of [-36.15, 34.45]) {
    for (let i = 0; i < 58; i++) {
      // Jitter within a 23 × 12.6 m inset, leaving the notches and the
      // upturned edges of neighbouring giant pads clear of one another.
      const cell = (i * 23 + 9) % 60,
        r = (i % 6 ? 0.3 : 0.72) + rand() * 0.31,
        u = x + ((cell % 10) - 4.5) * 2.3 + (rand() - 0.5) * (2.26 - 2 * r),
        v = 21.36 + (Math.floor(cell / 10) - 2.5) * 2.1 + (rand() - 0.5) * (2.06 - 2 * r),
        h = 0.811 + 0.028 * rand()
      const pad = (j) => [u + r * cos(j * 0.645 + i), v + r * sin(j * 0.645 + i), h]
      const color = [0x819347, 0x599452, 0x92a849, 0x6f833f][i % 4]
      for (let j = 0; j < 9; j++) {
        const a = pad(j),
          b = pad(j + 1)
        face([[u, v, h - 0.024], a, b], color, 0.88 + rand() * 0.14)
        if (r > 0.85) face([a, b, [b[0], b[1], h + 0.14], [a[0], a[1], h + 0.14]], 0xb28e53)
      }
      if (i % 3 === 0) {
        for (let j = 0; j < 8; j++) {
          const a = (j * PI) / 4,
            p = frame(u, v, a)
          face(
            [p(0, 0, h - 0.024), p(0.16, 0.06, h + 0.13), p(0.27, 0, h + 0.24), p(0.16, -0.06, h + 0.13)],
            j % 2 ? 0xffe0dc : 0xee7f99,
          )
        }
        round(u, v, 0.085, 0, h + 0.23, h - 0.024, 6, 0xf8aa3b)
        round(u, v, 0.085, 0, h + 0.23, h + 0.29, 6, 0xffde66)
      }
    }
    for (let j = 0; j < 11; j++) {
      const u = x - 14 + 2.8 * j
      round(u, 6.13, 0.28, 0.49, 0, 0.52, 8, 0xaa6542)
      round(u, 6.13, 0.55, 0.55, 0.48, 0.63, 8, 0xd6895b)
      bouquet(u, 6.13, 0.63, flowers[j % 5])
    }
    for (const u of [-9, 1, 9]) bench(x + u, 36.54, 0)
    for (const u of [-15.8, 15.8]) {
      lamp(x + u, 12.62)
      lamp(x + u, 30.3)
    }
  }
  // Perennial and Herb Gardens (4740781482). Keep the cross aisle and
  // each of the three narrow rectangular footway loops open to walkers.
  slab(9.35, 12.05, -30.6, -21.3, -0.046, gravel, local, -2)
  // Continue the short return from (18.84,-30.39) to (10.82,-29.6).
  face(
    [[12.05, -30, -0.07], [12.05, -28.7, -0.07], [17, -29.2, -0.07], [17, -30, -0.07]],
    gravel, 1, -2,
  )
  // The paved links of 1530082300 veer slightly across the first bed,
  // then jog at the third loop. Stop at each loop apron rather than running
  // a second almost-coplanar slab under the walk. Border stone is illustrative.
  function aisle(x, v, X, V) {
    const a = (offset, h = -0.04) => local(x, v + offset, h),
      b = (offset, h = -0.04) => local(X, V + offset, h)
    face([a(-1.3), a(1.3), b(1.3), b(-1.3)], gravel, 1, -2)
    for (const k of [-1, 1]) {
      const d = k * 1.55
      face([a(k * 1.3), a(d), b(d), b(k * 1.3)], stone, 1, -2)
      face([a(d), a(d, -0.31), b(d, -0.31), b(d)], stone, 0.78)
    }
  }
  aisle(3.5, -45.98, 14.31, -45.45)
  aisle(22.15, -44.61, 27.68, -44.58)
  aisle(34.16, -44.55, 44.11, -44.5)
  aisle(52.49, -40.57, 61.8, -39.91)
  aisle(65.8, -39.78, 87.23, -39.41)

  // Low perennial clumps inside the existing beds. Heights, spacing and
  // bloom colours illustrate the garden, not a species or season survey.
  function clump(x, z, y, r, color, foliage) {
    const h = y + 0.23 + 0.48 * r
    round(x, z, r, r * 0.58, y, h, 6, foliage)
    round(x, z, r * 0.58, 0, h, h + 0.14, 6, leaf)
    for (let j = 0; j < 4; j++) {
      const a = (j * PI) / 2 + rand() * 0.2,
        u = x + 0.48 * r * cos(a),
        v = z + 0.48 * r * sin(a),
        top = h + 0.22 + rand() * 0.32,
        radius = Math.min(0.18, r * 0.27)
      round(u, v, radius, 0, top, h, 5, color)
      round(u, v, radius, 0, top, top - 0.07, 5, 0xffd575)
    }
  }
  // Plant inside the narrowest return of each packed loop, allowing a
  // metre to either side of its centreline even at the skew corners.
  for (const [apron, bed, cross, cols] of [
    [[14.31, 22.15, -51.79, -38.61], [16.67, 19.66, -49.28, -40.97], -45.1, 3],
    [[27.68, 34.16, -54.69, -37.97], [29.79, 31.98, -52.53, -40.13], -44.55, 2],
    [[44.11, 52.49, -49.5, -39.02], [46.35, 50.25, -47.38, -42.09], -44.5, 3],
  ]) {
    slab(...apron, -0.04, gravel, local, -2)
    const [a, b, d, e] = bed
    for (const [lo, hi] of [[d, cross - 1.2], [cross + 1.2, e]]) {
      box(a, b, lo, hi, -0.04, 0.44, leaf)
      const width = (b - a) / cols,
        depth = (hi - lo) / (6 / cols),
        r = Math.min(width, depth) * 0.44
      for (let i = 0; i < 6; i++) {
        const u = a + width * ((i % cols) + 0.45 + 0.1 * rand()),
          v = lo + depth * (Math.floor(i / cols) + 0.5)
        clump(u, v, 0.44, r, flowers[i % 5], i % 2 ? 0x718b42 : 0x447444)
      }
    }
  }
  for (const k of [-1, 1]) {
    // Clipped box parterres, low flowering drifts and standards along the axis.
    for (const v of [-55, -41, -19, 22, 38, 46]) lamp(k * 4.75, v)
    for (const u of [25, 45, 59, 69]) lamp(k * u, -17.45)
    for (const u of [33, 49]) bench(k * u, -17.33, 0)
    for (const [a, b, d, e, herb] of [
      [5, 9, -29, -23.7],
      [12.4, 16, k > 0 ? -28.25 : -29, k > 0 ? -23.4 : -23.7],
      [k > 0 ? 7.4 : 6, 13, -53.5, -48.4, k > 0],
      [k > 0 ? 7.4 : 6, 13, -42.1, -36, k > 0],
      [7, 13, 22.2, 39.3],
      [24, 56, -15.09, -9.57],
    ]) {
      const lo = Math.min(k * a, k * b),
        hi = Math.max(k * a, k * b)
      box(lo, hi, d, e, -0.32, 0.26, 0x658837)
      for (const u of [lo, hi]) box(u - 0.39, u + 0.39, d, e, -0.31, 0.74, leaf)
      for (const v of [d, e]) box(lo, hi, v - 0.38, v + 0.38, -0.31, 0.69, leaf)
      if (herb) {
        for (let i = 0; i < 4; i++) {
          const u = lo + (hi - lo) * (i % 2 ? 0.71 : 0.29),
            v = d + (e - d) * (i < 2 ? 0.29 : 0.71)
          clump(u, v, 0.26, 1.06, flowers[i + 1], i % 2 ? 0x6f963e : 0x488858)
        }
        continue
      }
      const n = Math.floor(Math.max(b - a, e - d) / 1.59)
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n,
          w = 0.5 + 0.23 * sin(0.84 * i)
        const u = lo + (hi - lo) * (b - a > e - d ? t : w),
          v = d + (e - d) * (b - a > e - d ? w : t)
        bouquet(u, v, 0.28, flowers[Math.floor(i / 4) % 5])
      }
    }
    for (const u of [17, 31, 44, 57, 72, 82]) {
      const x = k * u,
        z = -56 + 1.3 * rand()
      box(x - 0.26, x + 0.26, z - 0.26, z + 0.26, -0.41, 0.63, 0x644635)
      box(x - 0.22, x + 0.22, z - 0.22, z + 0.22, -0.4, 5, 0x644635)
      for (let i = 0; i < 4; i++) {
        const a = x + 1.34 * cos(i * 1.75),
          b = z + 1.34 * sin(i * 1.75),
          h = 5.3 + rand() * 1.9
        const color = [0x799443, 0x53784a, 0x88a755, 0x709843][i]
        round(a, b, 2.2, 0, h, h + 2.76, 6, color)
        round(a, b, 2.2, 0, h, h - 1.81, 6, leaf)
      }
    }
  }
  const packed = m.pack()
  // Sample solid plinths and furniture, not overhead glazing or palm crowns.
  const walk = []
  for (let i = 0; i < m.indices.length; i += 3) {
    const a = m.indices[i],
      b = m.indices[i + 1],
      c = m.indices[i + 2]
    if (Math.max(m.pos[3 * a + 1], m.pos[3 * b + 1], m.pos[3 * c + 1]) < 1.5) walk.push(a, b, c)
  }
  packed.walkIndex = new Uint32Array(walk)
  return packed
}
