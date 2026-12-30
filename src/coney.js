import { furnish } from './amenities.js'
import { Batch } from './tiles.js'
import { rad } from './geo.js'

// Harbor 14/4824/6168: the Jump (2484747422) is our origin. Local u runs
// along Riegelmann Boardwalk (2300603632); v heads out towards the Atlantic.
const x0 = 1646.087,
  z0 = 15675.394,
  c = Math.cos(-8.81 * rad),
  s = Math.sin(-8.81 * rad)
const deck = 1.59,
  sand = -1.35,
  paving = -0.76
const red = 0xb73237,
  oxide = 0x7d2c31,
  gold = 0xf7bd32,
  blue = 0x22659b,
  white = 0xfff5db,
  iron = 0x385363,
  timber = 0x755549,
  granite = 0xc5b9a6
const mix = (a, b, t) => a + t * (b - a)
const polar = (r, a, h) => [r * Math.cos(a * rad), r * Math.sin(a * rad), h]

export function coneyClearing(x, z) {
  const u = (x - x0) * c + (z - z0) * s,
    v = (z - z0) * c - (x - x0) * s
  return (u > -26 && u < 66 && v > -19 && v <= 25) || (u > -74 && u < 170 && v > 25 && v < 50)
}

export function coney() {
  const m = new Batch()
  function face(points, color, light = 1, kind = 0) {
    const ids = points.map(([u, v, y]) =>
      m.vertex(x0 + c * u - s * v, y, z0 + s * u + c * v, color, light, kind),
    )
    for (let i = 2; i < ids.length; i++) m.indices.push(ids[0], ids[i - 1], ids[i])
  }
  const plane = (u, U, v, V, y, Y = y) => [
    [u, v, y],
    [U, v, y],
    [U, V, Y],
    [u, V, Y],
  ]
  function box(u, U, v, V, y, Y, color, kind) {
    const hi = plane(u, U, v, V, Y),
      lo = plane(u, U, v, V, y)
    face(hi, color, 1.03, kind)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([lo[i], lo[j], hi[j], hi[i]], color, [0.75, 0.83, 1, 0.92][i], kind)
    }
  }
  const post = (u, v, y, Y, r, color) => box(u - r, u + r, v - r, v + r, y, Y, color)

  // Crossed flanges for fine open ironwork; one web disappears edge-on.
  function bar(a, b, width, color, kind) {
    const [x, z, y] = a,
      [X, Z, Y] = b,
      t = Math.atan2(Z - z, X - x),
      k = Math.atan2(Y - y, Math.hypot(Z - z, X - x)),
      w = width / 2
    function web(du, dv, dh, light) {
      face(
        [
          [x - du, z - dv, y - dh],
          [x + du, z + dv, y + dh],
          [X + du, Z + dv, Y + dh],
          [X - du, Z - dv, Y - dh],
        ],
        color,
        light,
        kind,
      )
    }
    web(-w * Math.sin(t), w * Math.cos(t), 0, 1)
    web(-w * Math.cos(t) * Math.sin(k), -w * Math.sin(t) * Math.sin(k), w * Math.cos(k), 0.8)
  }

  // Harbor bridge paths sit at +1.5 m. Keep this walking surface just above
  // them. Approx. 80-foot width and chevron/straight runs: NYC LPC LP-2583.
  // The board pitch and weathering are illustrative, not a plank survey.
  const start = -73,
    finish = 166,
    near = 24,
    far = 49.36
  const planks = [0xb89679, 0xc3a387, 0xc9ad95, 0xb9967a, 0xc3a68c, 0xb89c81, 0xc8a98b]
  box(start, finish, near, far, 1.11, deck - 0.065, timber)
  // As on Bow Bridge, material -7 takes a normalized width and a grain
  // coordinate along the plank. Vary the latter so adjacent boards differ.
  function plank(u, v, across, along, i) {
    const color = planks[(i + Math.floor(i / 9)) % planks.length]
    return m.vertex(x0 + c * u - s * v, deck, z0 + s * u + c * v, color, along + i * 3, -7, across)
  }
  const boardCount = 750,
    skew = 15,
    run = Math.hypot(5.7, ((finish - start) * skew) / boardCount)
  for (let row = 0; row < 4; row++) {
    // Clip each diagonal to the two ends in whole board widths. The first
    // and last boards in a row taper to a point rather than a blank wedge.
    const v = 25.3 + row * 5.7
    for (let i = -skew; i < boardCount; i++) {
      const seed = i + skew + row * (boardCount + skew)
      function corner(edge, k) {
        const t = k / skew
        return plank(
          mix(start, finish, (i + edge + k) / boardCount),
          v + (row % 2 ? 1 - t : t) * 5.7,
          edge,
          t * run,
          seed,
        )
      }
      const a = corner(0, Math.max(0, -i)),
        b = corner(1, Math.max(0, -i - 1)),
        end = i === boardCount - 1 ? b : corner(1, Math.min(skew, boardCount - i - 1))
      if (b !== end) m.indices.push(a, b, end)
      if (i > -skew) m.indices.push(a, end, corner(0, Math.min(skew, boardCount - i)))
    }
  }
  for (const [a, b] of [
    [near, 25.3],
    [48.1, far],
  ]) {
    for (let i = 0; i < 5; i++) {
      const v = mix(a, b, i / 5),
        V = mix(a, b, (i + 1) / 5)
      m.quad(
        plank(start, v, 0, start, i),
        plank(finish, v, 0, finish, i),
        plank(finish, V, 1, finish, i),
        plank(start, V, 1, start, i),
      )
    }
  }
  // Under-deck concrete bents and an open view between the piers.
  for (let u = -71; u < finish; u += 6) {
    for (const v of [26, 37, 48]) post(u, v, -2, 1.15, 0.29, 0x928881)
    box(u - 0.32, u + 0.32, near, far, 0.72, 1.16, granite)
  }
  function fence(a, b, v) {
    const count = Math.ceil((b - a) / 3.4)
    for (let i = 0; i <= count; i++) post(mix(a, b, i / count), v, deck, deck + 1.17, 0.068, iron)
    for (const y of [1.84, 2.3, 2.71]) box(a, b, v - 0.055, v + 0.055, y, y + 0.1, iron)
  }
  for (const [a, b] of [
    [-73, -71],
    [-52, -32],
    [-26, 21],
    [33, 66],
    [72, 85],
    [111, 125],
    [144, 166],
  ])
    fence(a, b, 49.21)
  for (const [a, b] of [
    [-73, -60],
    [-52, -25],
    [65, 109],
    [116, 124],
    [131, 166],
  ])
    fence(a, b, 24.38)

  function incline(u, U, v, V, y, Y) {
    face(plane(u, U, v, V, y, Y), 0xcdb393)
    for (const x of [u, U]) {
      face(
        [
          [x, v, y],
          [x, V, Y],
          [x, V, Y - 0.32],
          [x, v, y - 0.32],
        ],
        timber,
      )
      for (const rise of [0.42, 1.04]) bar([x, v, y + rise], [x, V, Y + rise], 0.11, iron)
      const n = Math.ceil((V - v) / 2.8)
      for (let i = 0; i <= n; i++) {
        const h = mix(y, Y, i / n)
        post(x, mix(v, V, i / n), -2, h + 1.07, 0.082, iron)
      }
    }
  }
  // The western spur doubles back down to the east, away from the
  // service lane. Leave the mid-block landing clear at both ends.
  face(plane(-59, -54, 21, 24, deck), 0xcdb393)
  face(
    [
      [-54, 21, deck],
      [-54, 24, deck],
      [-38, 24, -0.9],
      [-38, 21, -0.9],
    ],
    0xcdb393,
  )
  for (const v of [21, 24]) {
    for (let i = 0; i <= 6; i++)
      post(mix(-54, -38, i / 6), v, -2, mix(deck, -0.9, i / 6) + 1, 0.064, iron)
    for (const y of [0.5, 1]) bar([-54, v, deck + y], [-38, v, -0.9 + y], 0.11, iron)
  }
  face(plane(109.6, 115, 17.25, 18, -0.84), 0xcdb393)
  incline(110.7, 115, 18, 24, -0.9, deck)
  incline(125, 130, 7, 24, -0.9, deck)
  for (const x of [-29, 69]) incline(x - 2.5, x + 2.5, far, 70, deck, sand + 0.04)

  // Apron and flared walks return to the park's paths (56749150),
  // stopping short of the service loop. Paver pattern is illustrative.
  face(plane(-23, 64, 1, 24, paving, deck), 0xe0c9ab, 1, -10)
  face(plane(-23, 64, -7, 1, paving), 0xd3bfa8, 1, -10)
  face(
    [
      [-23, -7, paving],
      [-14, -15, paving],
      [64, -15, paving],
      [64, -7, paving],
    ],
    0xd3bfa8,
    1,
    -10,
  )
  const grade = (v) => paving + (Math.max(0, v - 1) * (deck - paving)) / 23
  // Footway 56749150 runs east from the western spur, then turns into
  // the apron at (-23.73, 23.11). The flat tile walk otherwise ends at a
  // 2.3 m wall. Keep the low landing; infer a flared return up to the
  // existing apron grade. Width and rail details follow the nearby ramps.
  const toe = -35,
    join = -23,
    outer = 22.22,
    inner = 23.92,
    turn = 21.4,
    landing = -0.9
  face(
    [
      [toe, outer, landing],
      [toe, inner, landing],
      [join, inner, grade(inner)],
      [join, turn, grade(turn)],
    ],
    0xaaa399,
    1,
    -8,
  )
  for (const [a, b] of [
    [outer, turn],
    [inner, inner],
  ]) {
    face(
      [
        [toe, a, landing],
        [join, b, grade(b)],
        [join, b, -2],
        [toe, a, -2],
      ],
      granite,
      0.8,
    )
    for (const rise of [0.48, 1.04])
      bar([toe, a, landing + rise], [join, b, grade(b) + rise], 0.095, iron)
    for (let i = 0; i <= 5; i++) {
      const t = i / 5,
        h = mix(landing, grade(b), t)
      post(mix(toe, join, t), mix(a, b, t), h - 0.04, h + 1.08, 0.06, iron)
    }
  }
  for (const u of [-23, 64])
    face(
      [
        [u, 1, paving],
        [u, 24, deck],
        [u, 24, -2],
        [u, 1, -2],
      ],
      granite,
    )
  const apronEdge = [
    [-23, 1],
    [-23, -7],
    [-14, -15],
    [64, -15],
    [64, 1],
  ]
  for (let i = 1; i < apronEdge.length; i++) {
    const a = apronEdge[i - 1],
      b = apronEdge[i]
    face(
      [
        [...a, paving],
        [...b, paving],
        [...b, -2],
        [...a, -2],
      ],
      granite,
      0.84,
    )
  }
  for (const u of [-21, 31, 53])
    face(plane(u - 1.75, u + 1.75, 1, 24, paving + 0.042, deck + 0.042), 0xab8373)
  for (const [r, a, b] of [
    [12, -24, 28],
    [17, -24, 28],
    [13, 42, 110],
    [21, 55, 108],
  ]) {
    for (let i = a; i < b; i += 4) {
      function edge(d, t, h) {
        const [u, v] = polar(d, t, 0)
        return [u, v, grade(v) + h]
      }
      const end = Math.min(i + 4, b)
      for (const d of [r - 0.85, r + 0.85])
        face([edge(d, i, 0), edge(d, end, 0), edge(d, end, 0.35), edge(d, i, 0.35)], granite)
      for (const d of [-0.81, 0.81]) bar(edge(r + d, i, 0.35), edge(r + d, end, 0.35), 0.16, white)
      for (const t of [i, end]) {
        const [x, z, y] = edge(r, t, 0.71 + 0.13 * Math.sin(i))
        face([edge(r - 0.8, i, 0.32), edge(r + 0.8, i, 0.32), [x, z, y]], 0x6e963b)
        face([edge(r - 0.8, end, 0.32), edge(r + 0.8, end, 0.32), [x, z, y]], 0x9fba4c)
      }
      face(
        [
          edge(r - 0.8, i, 0.32),
          edge(r + 0.8, i, 0.32),
          edge(r + 0.8, end, 0.32),
          edge(r - 0.8, end, 0.32),
        ],
        0x799248,
      )
    }
  }

  // Coney Island Pump Track (136220783). A low banked circuit with
  // scalloped outer edges, following the stadium-side inset in the tile.
  function track(i, r) {
    const a = i * 10 * rad,
      d = Math.sin(a) * (5.5 + r),
      u = 44.3 + r * Math.cos(a) - 0.31 * d,
      v = -4 + d
    return [u, v, grade(v) + 0.07 + (r - 1.35) * (0.25 + 0.16 * Math.cos(a * 6))]
  }
  for (let i = 0; i < 36; i++) {
    const a = track(i, 3),
      b = track(i + 1, 3)
    face([a, b, track(i + 1, 1.35), track(i, 1.35)], 0x435663, 0.93 + 0.06 * Math.cos(i))
    face([a, b, [b[0], b[1], b[2] - 0.85], [a[0], a[1], a[2] - 0.85]], red)
    face([track(i, 1.35), track(i + 1, 1.35), [44.3, -4, paving + 0.07]], 0x84a044)
    bar(a, b, 0.081, white)
  }
  for (const [x, z] of [
    [-13, 3],
    [24, 1],
    [36, 8],
    [48, 13],
    [58, 18],
  ]) {
    for (let i = 0; i < 12; i++) {
      const p = (j, r, h) => {
        const [du, dv] = polar(r, 30 * j, 0)
        return [x + du, z + dv, grade(z + dv) + h]
      }
      face([p(i, 1.9, 0), p(i + 1, 1.9, 0), p(i + 1, 1.85, 0.43), p(i, 1.85, 0.43)], granite)
      face([p(i, 1.85, 0.43), p(i + 1, 1.85, 0.43), p(i + 1, 1.55, 0.43), p(i, 1.55, 0.43)], white)
      face([p(i, 1.55, 0.39), p(i + 1, 1.55, 0.39), p(i, 0, 1.3)], i % 2 ? 0x669334 : 0x88aa4c)
      for (const k of [0, 1, 2])
        bar(p(i, 1.24, 0.59), p(i + k, 1.32, 0.81 + 0.14 * k), 0.12, i % 3 ? gold : red)
    }
    const h = grade(z)
    post(x, z, h, h + 3.58, 0.097, iron)
    post(x, z, h + 3.55, h + 3.67, 0.32, iron)
    box(x - 0.21, x + 0.21, z - 0.21, z + 0.21, h + 3.67, h + 4.12, white, 9)
    post(x, z, h + 4.12, h + 4.22, 0.29, iron)
  }

  // Parks qnv7-p7a2 (amenities.gz) has two B169 fountain clusters at
  // or beyond the rail. Use one pedestal per Harbor drinking_water point
  // inside the deck (93334966711, 129804181261), not both inventories.
  // The apron has 93334966721 and the distinct B369 three-outlet filler.
  // The shared profiles and facing are illustrative, not measurements.
  const water = [
    [81.33, 48.56, 'fountain', -0.154],
    [116.08, 48.91, 'fountain', -0.154],
    [7.2, 21.5, 'fountain', 2.988],
    [21.95, 17.78, 'bottle3', 2.988],
  ]
  furnish(
    m,
    water.map(([u, v, kind, angle]) => [x0 + c * u - s * v, z0 + s * u + c * v, kind, angle]),
    (x, z) => grade(Math.min(near, (z - z0) * c - (x - x0) * s)),
  )
  // Bicycle parking 98908156571; show one illustrative loop between
  // the outer garden and the straight boards, not an inferred rack count.
  const rack = grade(23),
    steel = 0xc2cfcd
  for (const u of [-1.2, -0.44]) {
    post(u, 23, rack - 0.015, rack + 0.05, 0.082, iron)
    post(u, 23, rack + 0.05, rack + 0.75, 0.028, steel)
  }
  box(-1.228, -0.412, 22.972, 23.028, rack + 0.75, rack + 0.806, steel)

  // Slatted benches and paired globe standards.
  for (let u = -66; u < finish; u += 18) {
    const v = 46.6
    if ([-29, 27, 69].some((x) => Math.abs(x - u) < 6)) continue
    post(u, v, deck, 3.7, 0.117, iron)
    post(u, v, deck, deck + 0.55, 0.22, iron)
    post(u, v, 3.7, 6.1, 0.092, iron)
    box(u - 0.84, u + 0.84, v - 0.09, v + 0.09, 5.91, 6.09, iron)
    for (const t of [-1, 1]) {
      const x = u + t * 0.75
      bar([u, v, 5.25], [x, v, 6], 0.075, iron)
      post(x, v, 6.09, 6.23, 0.24, iron)
      for (let i = 0; i < 8; i++) {
        const rim = (j) => [
          x + 0.37 * Math.cos((j * Math.PI) / 4),
          v + 0.37 * Math.sin((j * Math.PI) / 4),
          6.62,
        ]
        for (const h of [6.13, 7.08]) face([rim(i), rim(i + 1), [x, v, h]], 0xffe6a9, 1, 9)
      }
      const a = u + t * 2.55
      for (const p of [a - 1, a + 1]) {
        box(p - 0.065, p + 0.065, v - 0.28, v + 0.28, deck, deck + 0.46, iron)
        post(p, v + 0.25, deck + 0.45, deck + 1, 0.055, iron)
      }
      for (const k of [0, 1, 2]) {
        box(
          a - 1.4,
          a + 1.4,
          v - 0.29 + k * 0.19,
          v - 0.12 + k * 0.19,
          deck + 0.44,
          deck + 0.51,
          0x467b79,
        )
        box(
          a - 1.4,
          a + 1.4,
          v + 0.16,
          v + 0.23,
          deck + 0.59 + k * 0.16,
          deck + 0.73 + k * 0.16,
          0x528a81,
        )
      }
    }
  }

  // Steeplechase Pier centerline (1011228812) over the beach. The narrow
  // seaward deck continues at +1.5 in the tile; no geometry on the water.
  const colors = [0xc2946e, 0xd6b28b, 0xc6a182, 0xbf9476, 0xd0aa89, 0xb98b67, 0xd4ad8c]
  const center = (v) => 27.2 + 0.016 * (v - 49.3)
  const pier = (v, d, y) => [center(v) + d, v, y]
  for (let i = 0; i < 40; i++) {
    const a = mix(far, 170, i / 40),
      b = mix(far, 170, (i + 1) / 40)
    face([pier(a, -4, deck), pier(a, 4, deck), pier(b, 4, deck), pier(b, -4, deck)], colors[i % 7])
    for (const d of [-4, 4]) {
      face([pier(a, d, deck), pier(b, d, deck), pier(b, d, 1.05), pier(a, d, 1.05)], timber)
      post(center(a) + d, a, sand, deck + 1.12, 0.118, iron)
      for (const rise of [0.48, 1.05])
        bar(pier(a, d, deck + rise), pier(b, d, deck + rise), 0.13, 0x72828e)
    }
  }
  for (const u of [-29, 69]) {
    face(plane(u - 0.95, u + 0.95, 70, 143, sand + 0.04), 0x4f9ba7)
    for (const d of [-0.88, 0.88]) face(plane(u + d - 0.05, u + d + 0.05, 70, 143, sand + 0.06), white)
  }
  // Low tape lines and open volleyball nets on the dry sand.
  for (const x of [120, 157]) {
    for (const k of [-1, 1]) {
      const a = x + k * 4,
        b = 97 + k * 8
      face(plane(a - 0.07, a + 0.07, 89, 105, sand + 0.042), blue)
      face(plane(x - 4, x + 4, b - 0.06, b + 0.06, sand + 0.05), blue)
      post(x + k * 4.6, 97, sand, sand + 2.69, 0.095, gold)
    }
    for (let i = 0; i <= 8; i++) {
      const y = sand + 1.41 + 0.12 * i
      bar([x - 4.6, 97, y], [x + 4.6, 97, y], i % 8 ? 0.022 : 0.09, i % 8 ? iron : white)
    }
    for (let j = -22; j <= 22; j++)
      bar([x + j * 0.2, 97, sand + 1.41], [x + j * 0.2, 97, sand + 2.37], 0.019, iron)
  }
  // Portable white lifeguard chairs: splayed legs, raised footboard and steps.
  const chairs = [-49, 9, 88, 142]
  for (const u of chairs) {
    for (const d of [-1, 1]) {
      for (const k of [-1, 1])
        bar([u + d, 146 + k, sand], [u + 0.61 * d, 146 + 0.61 * k, sand + 2.6], 0.16, white)
      bar([u + d, 145, sand], [u + d * 0.68, 146.68, sand + 2.2], 0.11, white)
      post(u + 0.62 * d, 146.55, sand, sand + 2.45, 0.072, white)
    }
    for (let i = 1; i <= 5; i++)
      box(
        u - 0.59,
        u + 0.59,
        145 + i * 0.1,
        145.21 + i * 0.1,
        sand + 0.32 * i,
        sand + 0.32 * i + 0.09,
        white,
      )
    box(u - 0.71, u + 0.71, 145.4, 146.95, sand + 1.71, sand + 1.84, white)
    box(u - 0.71, u + 0.71, 145.45, 146.13, sand + 2.06, sand + 2.2, red)
    box(u - 0.72, u + 0.72, 145.35, 145.49, sand + 2.14, sand + 2.81, white)
    post(u, 145.28, sand, sand + 3.67, 0.047, iron)
  }
  // Striped towels scattered on both sides of the beach access mats.
  const umbrellas = []
  for (let i = 0; i < 24; i++) {
    const u = [-54, -14, 6, 48, 102, 141][i % 6] + 6 * Math.cos(i * 3.74),
      v = 80 + 16 * Math.floor(i / 6) + 6 * Math.sin(i * 2.33),
      color = [red, 0xf88345, 0x1f94a1, blue, gold][i % 5]
    umbrellas.push([u, v, sand + 2.58, color])
    post(u, v, sand, sand + 1.3, 0.062, timber)
    face(plane(u + 0.15, u + 1.14, v + 0.4, v + 2.6, sand + 0.042), color)
    for (const z of [v + 0.53, v + 2.37]) face(plane(u + 0.15, u + 1.14, z, z + 0.1, sand + 0.06), white)
  }

  // LP-1638: six steel columns on a hexagonal base. A separate flat
  // collision lid keeps walkers outside the flared pavilion walls.
  const hex = Array.from({ length: 6 }, (_, i) => i * 60)
  face(
    hex.map((a) => polar(8.99, a, 3.7)),
    oxide,
  )
  face(
    hex.map((a) => polar(9.93, a, 0.69)),
    iron,
  )
  for (const angle of hex) {
    face(
      [
        polar(9.93, angle, -1),
        polar(9.93, angle + 60, -1),
        polar(9.93, angle + 60, 0.69),
        polar(9.93, angle, 0.69),
      ],
      iron,
    )
    const wall = (t, h, offset = 0) => {
      const r = 9.7 - 0.17 * h,
        [x, z] = polar(r, angle, 0),
        [X, Z] = polar(r, angle + 60, 0),
        [a, b] = polar(offset, angle + 30, 0)
      return [mix(x, X, t) + a, mix(z, Z, t) + b, h]
    }
    const panel = (a, b, y, Y, d, color, kind) =>
      face([wall(a, y, d), wall(b, y, d), wall(b, Y, d), wall(a, Y, d)], color, 1, kind)
    panel(0, 1, -1, 9.1, 0, gold)
    panel(0.29, 0.71, -1, 8, 0.12, red)
    for (const t of [0.07, 0.84])
      for (let i = 0; i < 5; i++)
        panel(t + i * 0.019, t + (i + 1) * 0.019, -1, 8, 0.09, i % 2 ? blue : 0x14466b)
    bar(wall(0, 7.91, 0.2), wall(1, 7.91, 0.2), 0.38, red)
    for (let i = 0; i < 6; i++) panel(0.04 + i / 6, 0.12 + i / 6, 8.2, 8.91, 0.04, white, 9)
  }
  const groundEnd = m.indices.length
  for (const u of chairs) umbrellas.push([u, 145.28, sand + 3.67, red])
  for (const [u, v, y, color] of umbrellas) {
    if (y < 2) post(u, v, sand + 1.3, y, 0.057, timber)
    function petal(i, r, h) {
      const [x, z] = polar(r, i * 30, 0)
      return [x + u, z + v, h + y]
    }
    for (let i = 0; i < 12; i++) {
      const a = petal(i, 1.58, -0.49),
        b = petal(i + 1, 1.58, -0.49)
      face([[u, v, y], a, b], i % 2 ? color : white)
      face([a, b, petal(i + 0.5, 1.56, -0.69)], i % 2 ? color : white, 0.83)
    }
  }

  // Six-sided taper with a maintenance gallery. The red trusses narrow
  // sharply over the pavilion, almost parallel at the upper end. No
  // chutes, cables or fair-era flagpole on the present-day landmark.
  const levels = 30
  function leg(a, k) {
    const t = k / levels
    return polar(2.6 + 4.97 * (1 - t) ** 2, a, mix(9, 72, t))
  }
  face(
    hex.map((a) => polar(8.18, a, 9.1)),
    oxide,
  )
  for (const angle of hex) {
    for (let i = 0; i < levels; i++) {
      const a = leg(angle, i),
        b = leg(angle + 60, i),
        A = leg(angle, i + 1),
        B = leg(angle + 60, i + 1)
      bar(a, A, 0.34, red)
      bar(a, b, 0.175, oxide)
      bar(a, B, 0.14, red)
      bar(A, b, 0.14, red)
      const [u, v, y] = a
      box(u - 0.19, u + 0.19, v - 0.19, v + 0.19, y - 0.155, y + 0.155, i % 4 ? red : gold, 9)
    }
    const [u, v, y] = leg(angle, 11),
      r = Math.hypot(u, v) + 0.52
    face([polar(r, angle, y), polar(r, angle + 60, y), [0, 0, y]], oxide)
    bar(polar(r, angle, y), polar(r, angle, y + 1.12), 0.095, red)
    for (const h of [0.45, 1.1]) bar(polar(r, angle, y + h), polar(r, angle + 60, y + h), 0.082, red)
    bar(leg(angle, levels), leg(angle + 60, levels), 0.32, red)
    bar(leg(angle, levels), polar(3, angle, 75.8), 0.34, red)
    bar(polar(3, angle, 75.8), polar(3, angle + 60, 75.8), 0.27, oxide)
  }
  face(
    hex.map((a) => polar(3, a, 75.76)),
    timber,
  )
  // Twelve box trusses on rising knees; each ends in a separate open
  // octagon. LPC LP-1638 pp. 8–9: 45 ft arm reach and 6 ft depth.
  for (let i = 0; i < 12; i++) {
    const point = (u, v, y) => {
      const [x, z] = polar(u, i * 30, 0),
        [a, b] = polar(v, i * 30 + 90, 0)
      return [x + a, z + b, y]
    }
    const end = 13.72
    for (const d of [-0.86, 0.86]) {
      for (const y of [73.94, 75.76]) bar(point(1.56, d, y), point(end, d, y), 0.22, red)
      bar(point(2.1, d, 68), point(8, d, 73.94), 0.235, red)
      bar(point(2.1, d, 71.92), point(5.2, d, 70.91), 0.14, oxide)
      for (let j = 0; j < 6; j++) {
        const x = mix(2.4, end, j / 6),
          X = mix(2.4, end, (j + 1) / 6)
        bar(point(x, d, 73.94), point(x, d, 75.76), 0.127, oxide)
        bar(point(x, d, j % 2 ? 73.94 : 75.76), point(X, d, j % 2 ? 75.76 : 73.94), 0.157, red)
      }
    }
    const drop = (j) => {
      const [u, v] = polar(3.71, j * 45 + 22.5, 0)
      return point(u + end, v, 73.17)
    }
    for (let j = 0; j < 8; j++) {
      bar(drop(j), drop(j + 1), 0.136, red)
      bar(point(end, 0, 74.01), drop(j), 0.113, oxide)
      if (j % 2 === 0) bar(point(end, 0, 75.76), drop(j), 0.142, red)
    }
    for (const y of [73.94, 75.76]) bar(point(end, 0, y), polar(end, (i + 1) * 30, y), 0.145, red)
    bar(point(end, 0, 73.94), polar(end, (i + 1) * 30, 75.76), 0.113, oxide)
    bar(point(end, 0, 73.94), point(end, 0, 75.76), 0.235, red)
    bar(point(end, -0.86, 75.76), point(end, 0.86, 75.76), 0.21, red)
    bar(point(end, -0.86, 73.94), point(end, 0.86, 73.94), 0.21, red)
    bar(point(3, 0, 75.75), point(end, 0, 75.75), 0.63, timber)
    bar(point(end, 0, 75.76), point(end, 0, 76.15), 0.37, gold, 9)
  }
  const packed = m.pack()
  packed.walkIndex = packed.index.slice(0, groundEnd)
  return packed
}
