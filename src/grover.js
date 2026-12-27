import { Batch } from './tiles.js'
import earcut from 'earcut'

// Metres along the cemetery wall (+u toward Stanhope, −v toward Grandview).
// OpenStreetMap 113757309, 627287150, 667768219–227, 1317749318–20;
// placement within the play yards approximated from NYC OTI 2024 orthos.
// Equipment reference: brooklynplaygrounds.com/playgrounds-of-nyc/grover-cleveland-playground
// Masonry reference: stoneworld.com/articles/82948-new-york-city-park-renovation-incorporates-stone
const c = 0.791657,
  s = 0.610966,
  tau = Math.PI * 2
const iron = 0x29433e,
  cream = 0xffefcb,
  gravel = 0xc5b9a7,
  stone = 0xaba394,
  navy = 0x24476a,
  blue = 0x709bc0,
  gold = 0xf8ab3f,
  steel = 0xb6c1c7,
  mat = 0x59595c
const polar = (u, v, r, a, h) => [u + r * Math.cos(a), v + r * Math.sin(a), h]

export function grover() {
  const m = new Batch()
  const vertex = ([u, v, h], color, light = 1, kind = 0) =>
    m.vertex(7727.601 + c * u - s * v, h - 0.84, 388.774 + s * u + c * v, color, light, kind)
  function face(points, color, light, kind) {
    const ids = points.map((p) => vertex(p, color, light, kind))
    for (let i = 2; i < ids.length; i++) m.indices.push(ids[0], ids[i - 1], ids[i])
  }
  function paving(points, h, color) {
    const ids = points.map(([u, v]) => vertex([u, v, h], color, 1, -0.75))
    for (const i of earcut(points.flat())) m.indices.push(ids[i])
  }
  const rect = (u, v, w, d, h) => [
    [u - w / 2, v - d / 2, h],
    [u + w / 2, v - d / 2, h],
    [u + w / 2, v + d / 2, h],
    [u - w / 2, v + d / 2, h],
  ]
  function box(u, v, w, d, lo, hi, color, kind) {
    const top = rect(u, v, w, d, hi),
      base = rect(u, v, w, d, lo)
    face(top, color, 1.04, kind)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([base[i], base[j], top[j], top[i]], color, [0.78, 0.92, 0.99, 0.72][i], kind)
    }
  }
  // Triangular sections keep guardrails, limbs and netting inexpensive.
  function beam(a, b, r, color) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      dh = b[2] - a[2],
      len = Math.hypot(dx, dz, dh)
    const angle = Math.atan2(dz, dx),
      x = Math.cos(angle),
      z = Math.sin(angle)
    const ring = ([u, v, h]) =>
      [0, 1, 2].map((i) => {
        const side = r * Math.cos((tau * i) / 3),
          up = r * Math.sin((tau * i) / 3)
        return [
          u - z * side - (up * x * dh) / len,
          v + x * side - (up * z * dh) / len,
          h + (up * Math.hypot(dx, dz)) / len,
        ]
      })
    const A = ring(a),
      B = ring(b)
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3
      face([A[i], A[j], B[j], B[i]], color, 0.77 + i * 0.12)
    }
  }
  const post = (u, v, h, r, color, lo = 0) => beam([u, v, lo], [u, v, h], r, color)
  function disc(u, v, r, h, color, n = 16) {
    face(
      Array.from({ length: n }, (_, i) => polar(u, v, r, (tau * i) / n, h)),
      color,
    )
  }
  function line(a, b, w, h, color) {
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2
    const p = (a, r) => polar(...a, r, angle, h)
    face([p(a, w / 2), p(b, w / 2), p(b, -w / 2), p(a, -w / 2)], color)
  }
  function path(w, ...points) {
    points.forEach((p, i) => {
      if (i) line(points[i - 1], p, w, 0.085, gravel)
      if (i > 0 && i < points.length - 1) disc(...p, w / 2, 0.085, gravel, 10)
    })
  }
  const perimeter = [
    [0, 0],
    [105, 0],
    [105, -164.5],
    [91.7, -168.5],
    [79.7, -175.2],
    [69, -183.6],
    [55, -195.7],
    [38, -203.4],
    [27, -205],
    [-8, -204.5],
  ]
  paving(perimeter, 0, 0x8ea455)
  perimeter.forEach((a, i) => {
    const b = perimeter[(i + 1) % perimeter.length]
    face(
      [
        [...a, -1],
        [...b, -1],
        [...b, 0],
        [...a, 0],
      ],
      0x827f57,
    )
  })
  path(4, [49, -196], [49, -175], [49.5, -145.8], [49.2, -58], [86.9, -59], [105, -59.5])
  path(4, [-5, -204], [-5, -199], [-2, -192], [8, -183], [49, -184], [64, -173], [88, -155])
  path(4, [49.5, -145.8], [60, -145], [77, -154], [98, -156], [104, -163])
  path(3.6, [98, -156], [99.5, -59])
  path(3.8, [49.5, -121], [54, -134], [59, -141], [68, -149])
  path(3.8, [49.3, -92], [54, -84], [62, -74], [72, -66], [87, -59])
  path(3, [41, -59], [41, -124], [49, -124])
  path(3, [41, -107], [49, -107])
  path(3, [41, -91], [49, -91])
  path(4, [49, -107], [99, -107])
  path(3, [71, -107], [71, -124], [51, -124])
  path(3, [71, -107], [71, -92], [49, -92])

  // Keep the solid shell (OSM 250449051). Granite arch over a shadowed
  // recess on each long side; two hipped slate roofs and a central link.
  function parkHouse() {
    const u = 62.45,
      v = -107.7
    box(u, v, 10, 24, 0, 5.92, 0xb16d52)
    box(u, v, 10.3, 24.3, 0, 0.86, stone)
    box(u, v, 10.7, 24.7, 5.59, 5.9, 0x475b59)
    box(u, v, 10.95, 24.95, 5.91, 6.04, 0x635f66)
    for (const sign of [-1, 1]) {
      const z = v + sign * 7.6,
        eaves = rect(u, z, 11, 10, 6.06)
      for (let i = 0; i < 4; i++)
        face([eaves[i], eaves[(i + 1) % 4], [u, z, 8.35]], [0x666b70, 0x596569, 0x70757b, 0x505759][i])
      const x = u + sign * 5.09
      for (const offset of [-11.6, -2.7, 2.7, 11.6]) box(x, v + offset, 0.48, 0.75, 0.85, 5.6, stone)
      for (const offset of [-9.8, -7.3, -4.8, 4.8, 7.3, 9.8]) {
        const z = v + offset
        box(x, z, 0.22, 1.72, 1.72, 4.53, 0x344349)
        box(x, z, 0.5, 1.95, 1.5, 1.75, 0xd8c8b1)
        for (const dz of [-0.37, 0.37])
          for (const h of [1.88, 3.2]) box(x + sign * 0.125, z + dz, 0.06, 0.59, h, h + 1.16, 0x82a0ac)
      }
      const arch = (a, r) => [x + sign * 0.24, v + r * Math.cos(a), 2.64 + r * Math.sin(a)]
      for (let i = 0; i < 15; i++) {
        const a = (Math.PI * i) / 15,
          b = a + Math.PI / 15
        face([arch(a, 2.25), arch(a, 2.82), arch(b, 2.82), arch(b, 2.25)], i % 2 ? stone : 0xc7baa9)
        face([[x + sign * 0.24, v, 2.64], arch(a, 2.25), arch(b, 2.25)], 0x26242a)
      }
      box(x, v, 0.45, 4.6, 0.03, 2.66, 0x26242a)
      for (const dz of [-2.88, 2.88]) box(x + sign * 0.42, v + dz, 0.4, 0.36, 2.15, 2.8, 0xffdf9c, 9)
    }
    box(61, -98, 1.1, 1.24, 6, 8.65, stone)
    box(61, -98, 1.4, 1.52, 8.65, 8.9, 0x847967)
  }
  parkHouse()

  // Rubber tile islands in the two play yards. The north village and plane
  // share the light surfacing beyond the cove.
  paving(
    [
      [-2, -176],
      [44, -176],
      [44, -124],
      [-2, -124],
    ],
    0.06,
    0xb1a89b,
  )
  paving(
    [
      [10, -141],
      [17, -147],
      [34, -147],
      [36, -142],
      [31, -137],
      [30, -125],
      [20, -125],
      [19, -136],
    ],
    0.095,
    mat,
  )
  paving(
    [
      [8, -172],
      [26, -174],
      [29, -168],
      [20, -162],
      [9, -164],
    ],
    0.095,
    mat,
  )
  // Recessed joints in the rubber pads and a warm border of replacement
  // tiles. Keep the narrow seams within the straight parts of each island.
  for (let x = 21; x < 30; x++) line([x, -125], [x, -143], 0.024, 0.102, 0x44454a)
  for (let v = -143; v < -125; v++) line([20, v], [30, v], 0.024, 0.102, 0x44454a)
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 5; j++) {
      const tint = (i + j) % 3 === 0 ? 0x876a62 : (i + j) % 2 ? 0x776a63 : 0x645e5c
      face(rect(29.5 + i, -173 + j, 0.98, 0.98, 0.094), tint)
    }
  }
  function guard(u, v, U, V, h, color = blue) {
    beam([u, v, h + 1], [U, V, h + 1], 0.05, color)
    const n = Math.ceil(Math.hypot(U - u, V - v) / 0.24)
    for (let i = 0; i <= n; i++)
      post(u + ((U - u) * i) / n, v + ((V - v) * i) / n, h + 1, 0.03, color, h)
  }
  function deck(u, v, h, color = navy) {
    box(u, v, 2.1, 2.1, h - 0.16, h, steel)
    for (const a of [-1, 1]) for (const b of [-1, 1]) post(u + a, v + b, h + 1.12, 0.1, color)
  }
  function steps(u, v, h, n) {
    for (let i = 0; i < n; i++)
      box(u, v + 0.15 + i * 0.3, 1.26, 0.3, 0.08, h - ((i + 1) * (h - 0.1)) / (n + 1), steel)
    for (const dx of [-0.6, 0.6]) {
      post(u + dx, v + n * 0.3, 1, 0.06, navy)
      beam([u + dx, v, h + 0.96], [u + dx, v + n * 0.3, 1], 0.045, blue)
    }
  }
  function balloon() {
    const u = 24.8,
      v = -129.5
    deck(u, v, 1.28, gold)
    guard(u - 1, v - 1, u - 1, v + 1, 1.28, gold)
    guard(u + 1, v - 1, u + 1, v + 1, 1.28, gold)
    steps(u, v + 1, 1.28, 5)
    for (const x of [-1, 1]) for (const z of [-1, 1]) post(u + x, v + z, 3.85, 0.085, gold, 2.4)
    // Octagonal wire envelope with cobalt belly bands, orange ribs and crown.
    const ribs = [
      [1.44, 3.8],
      [1.48, 4.08],
      [1.95, 5.57],
      [1.92, 5.85],
      [1.65, 6.63],
      [1, 7.17],
      [0.18, 7.42],
    ]
    for (let i = 0; i < 8; i++) {
      const pt = ([r, h], step) => polar(u, v, r, ((i + step + 0.5) * tau) / 8, h)
      for (let j = 1; j < ribs.length; j++) {
        const a = ribs[j - 1],
          b = ribs[j]
        beam(pt(a, 0), pt(b, 0), 0.062, i % 2 ? gold : 0xd57437)
        if (j === 1 || j === 3) face([pt(a, 0), pt(a, 1), pt(b, 1), pt(b, 0)], 0x244490)
        else {
          for (let k = 1; k < 5; k++) beam(pt(a, k / 5), pt(b, k / 5), 0.016, 0xce7432)
          for (let k = 1; k <= 3; k++) {
            const ring = a.map((r, t) => r + ((b[t] - r) * k) / 3)
            beam(pt(ring, 0), pt(ring, 1), 0.018, gold)
          }
        }
      }
    }
    disc(u, v, 0.2, 7.43, gold, 8)
  }
  balloon()
  deck(24.8, -135, 1.28)
  deck(24.8, -141, 1.8)
  // A continuous walking surface across the slats keeps the 28 cm
  // collision footprint from falling into the joints.
  function bridge(u, v, end, h, H) {
    const n = 12
    const height = (t) => h + (H - h) * t - 0.22 * Math.sin(Math.PI * t)
    for (let i = 0; i < n; i++) {
      const z = v + ((end - v) * i) / n,
        k = height(i / n),
        next = height((i + 1) / n)
      const z2 = v + ((end - v) * (i + 1)) / n
      face(
        [
          [u - 0.72, z, k],
          [u + 0.72, z, k],
          [u + 0.72, z2, next],
          [u - 0.72, z2, next],
        ],
        i % 2 ? 0x8b969e : 0xa2abb3,
      )
      for (const dx of [-0.71, 0.71]) {
        const x = u + dx
        beam([x, z, k + 0.92], [x, z2, next + 0.92], 0.042, navy)
        post(x, z, k + 0.92, 0.026, blue, k)
      }
    }
  }
  bridge(24.8, -130.5, -134, 1.28, 1.28)
  bridge(24.8, -136, -140, 1.28, 1.8)
  guard(23.8, -136, 23.8, -134, 1.28)
  guard(25.8, -136, 25.8, -134, 1.28)
  guard(23.8, -142, 25.8, -142, 1.8)
  box(19.3, -141, 9, 1.6, 1.63, 1.8, steel)
  guard(14.8, -141.8, 23.8, -141.8, 1.8)
  guard(16.2, -140.2, 23.8, -140.2, 1.8)
  for (const x of [14.8, 19.2]) for (const z of [-141.8, -140.2]) post(x, z, 2.85, 0.09, navy)
  steps(15.5, -140.2, 1.8, 8)
  function slide(n, sample) {
    for (let i = 0; i < n; i++) {
      const a = i / n,
        b = (i + 1) / n
      face([sample(a, -0.48), sample(a, 0.48), sample(b, 0.48), sample(b, -0.48)], 0xc7d3d9)
      for (const d of [-0.48, 0.48]) {
        const p = sample(a, d),
          q = sample(b, d)
        face([p, q, [q[0], q[1], q[2] + 0.18], [p[0], p[1], p[2] + 0.18]], 0x778ea1)
      }
    }
  }
  slide(18, (t, d) => polar(25.8, -139.6, 1.4 + d, (t * 1.25 - 0.5) * Math.PI, 1.8 - 1.47 * t))
  for (const dx of [-2.3, 2.3]) {
    deck(20 + dx, -169, 0.94)
    steps(20 + dx, -168, 0.94, 4)
    guard(19 + dx, -170, 21 + dx, -170, 0.94)
    slide(6, (t, d) => [
      20 + dx + Math.sign(dx) * (1 + t * 2.1),
      -169 + d,
      0.94 - 0.66 * Math.sin(t * 1.57),
    ])
  }
  box(20, -169, 2.6, 1.5, 0.82, 0.94, steel)
  guard(18.7, -169.75, 21.3, -169.75, 0.94)
  guard(18.7, -168.25, 21.3, -168.25, 0.94)

  function cove() {
    disc(10, -160, 5.3, 0.1, 0x98b5c2, 28)
    disc(10, -160, 1.45, 0.114, 0x81a3b3)
    // Rough-faced, staggered rock courses and a blue rail enclosing the ramp.
    for (const radius of [5.1, 7.6]) {
      const at = (i, r, h) => polar(10, -160, r, (0.42 + i / 16) * Math.PI, h)
      for (let i = 0; i < 16; i++) {
        const height = 0.72 + Math.sin((i + 3) * 0.16) * 0.76
        const a = at(i, radius, height + 0.16),
          b = at(i + 1, radius, height + 0.16)
        for (const d of [-0.37, 0.37]) {
          const low = at(i, radius + d, 0.05),
            high = at(i, radius + d * 0.76, height)
          const end = at(i + 1, radius + d * 0.76, height)
          face([low, high, end, at(i + 1, radius + d, 0.05)], [0x756d63, 0x837c73, 0x68675e][i % 3])
          face([high, end, at(i + 1, radius, height + 0.06), at(i, radius, height + 0.06)], stone)
          face([high, low, at(i, radius, 0.05), at(i, radius, height + 0.06)], 0x615d56)
        }
        beam(a, b, 0.072, blue)
        post(a[0], a[1], height + 0.16, 0.045, steel, height)
      }
    }
    // Ground sprays; the upturned prow is low enough to sit on.
    for (const d of [-1, 1]) {
      beam([13.5, -160, 0.52], [11.6, -160 + d, 0.38], 0.15, 0x92583e)
      beam([11.6, -160 + d, 0.38], [10.5, -160 + d, 0.33], 0.15, 0x92583e)
      for (let i = 0; i < 7; i++) {
        const p = (t) => [8.6 + t, -160 + d * 0.7, 0.12 + 2.85 * t * (1 - t)]
        beam(p(i / 7), p((i + 1) / 7), 0.025, 0xd3faff)
      }
    }
    box(11.5, -160, 0.49, 2, 0.19, 0.39, 0xb67a51)
  }
  cove()
  function village() {
    const pine = 0x2e6652,
      wheat = 0xf2d599
    for (const [x, z, color] of [
      [30, -162, pine],
      [36, -162, wheat],
      [34, -157, pine],
      [28, -157, wheat],
      [32, -153, wheat],
    ]) {
      for (const d of [-1, 1]) {
        box(x + d * 0.72, z, 0.58, 0.11, 0.08, 1.58, color)
        box(x + d * 0.72, z, 0.37, 0.13, 0.84, 1.31, 0x424e50)
        beam([x + d * 1.07, z, 1.56], [x, z, 2.22], 0.09, pine)
        box(x + d * 0.73, z, 0.046, 0.14, 0.85, 1.3, wheat)
      }
      box(x, z, 2, 0.14, 1.38, 1.61, color)
      face(
        [
          [x - 1, z, 1.59],
          [x, z, 2.2],
          [x + 1, z, 1.59],
        ],
        wheat,
      )
      guard(x - 1, z, x - 1, z + 1.8, 0.12, pine)
    }
    // Two cockpits, wings and tail of the small blue play plane.
    const aqua = 0x5f9ebe
    box(32, -171, 0.76, 3, 0.1, 0.57, aqua)
    box(32, -171.9, 3.8, 0.76, 0.59, 0.74, aqua)
    for (const x of [30.7, 33.3]) post(x, -171.9, 0.6, 0.067, steel)
    for (const z of [-171, -170.34]) box(32, z, 0.57, 0.51, 0.57, 0.65, navy)
    box(32, -169.62, 1.5, 0.4, 0.5, 0.62, aqua)
    box(32, -169.62, 0.12, 0.46, 0.61, 0.99, aqua)
    box(32, -172.54, 0.72, 0.16, 0.1, 0.56, cream)
  }
  village()
  function swings(u, v) {
    face(rect(u, v, 8, 19, 0.09), mat)
    beam([u, v - 8, 2.7], [u, v + 8, 2.7], 0.1, steel)
    for (const dz of [-8, -4, 0, 4, 8])
      for (const dx of [-1.4, 1.4]) beam([u + dx, v + dz, 0.1], [u, v + dz, 2.7], 0.08, steel)
    for (let i = -7; i <= 7; i += 2) {
      for (const d of [-0.29, 0.29]) post(u, v + i + d, 2.7, 0.017, iron, 0.52)
      box(u, v + i, 0.31, 0.62, 0.48, 0.55, iron)
    }
  }
  swings(7, -137)

  function outline(u, v, w, d, h = 0.105) {
    const corners = rect(u, v, w, d, 0).map(([x, z]) => [x, z])
    corners.forEach((p, i) => line(p, corners[(i + 1) % 4], 0.095, h, cream))
  }
  function arc(u, v, r, h, color, width = 0.088, start = 0, angle = tau, n = 24) {
    const p = (i, d) => polar(u, v, r + (d * width) / 2, start + (angle * i) / n, h)
    for (let i = 0; i < n; i++) face([p(i, -1), p(i, 1), p(i + 1, 1), p(i + 1, -1)], color)
  }
  function basketball(u, v, w, d) {
    const court = 0x67696a,
      key = 0xc37854
    face(rect(u, v, w + 1.55, d + 1.55, 0.06), court)
    line([u - w / 2, v], [u + w / 2, v], 0.1, 0.09, cream)
    disc(u, v, 1.75, 0.099, 0x4f9382, 20)
    arc(u, v, 1.74, 0.112, cream)
    outline(u, v, w, d)
    for (const sign of [-1, 1]) {
      const z = v - (sign * d) / 2,
        free = z + sign * 5.6
      const start = sign === 1 ? 0 : Math.PI
      const chalk = 0xece3ca
      const paint = [u, v - sign * (d / 2 - 2.8)]
      const p = (i) => polar(u, z, 6.6, start + (Math.PI * i) / 20, 0.074)
      face(
        Array.from({ length: 21 }, (_, i) => p(i)),
        0x697c6c,
      )
      arc(u, z, 6.6, 0.1, chalk, 0.1, start, Math.PI)
      face(rect(...paint, 3.7, 5.6, 0.08), 0xac815e)
      disc(u, free, 1.85, 0.087, key)
      outline(...paint, 3.7, 5.6)
      arc(u, free, 1.85, 0.106, chalk, 0.09, 0, tau, 16)
      const board = z + sign,
        rim = board + sign * 0.31
      post(u, z - sign * 0.55, 3.38, 0.12, iron)
      beam([u, z - sign * 0.55, 3.38], [u, board, 3.38], 0.09, iron)
      box(u, board, 1.8, 0.1, 2.94, 4, 0xe1e1d6)
      box(u, board + sign * 0.06, 0.63, 0.04, 3.1, 3.58, key)
      box(u, board + sign * 0.09, 0.54, 0.04, 3.14, 3.54, cream)
      arc(u, rim, 0.23, 3.11, 0xe4562f, 0.05, 0, tau, 12)
      for (let i = 0; i < 7; i++)
        beam(
          polar(u, rim, 0.23, (i * tau) / 7, 3.11),
          polar(u, rim, 0.155, ((i + 0.5) * tau) / 7, 2.76),
          0.015,
          cream,
        )
    }
  }
  paving(
    [
      [1, -122],
      [39, -122],
      [39, -61],
      [1, -61],
    ],
    0.04,
    0xc9beb0,
  )
  basketball(11.75, -106.25, 15.5, 29)
  basketball(11.45, -76.17, 15.4, 26.2)
  basketball(28.93, -76.74, 14.8, 25.2)
  swings(29, -107)

  function courts() {
    paving(
      [
        [1, -54],
        [27, -54],
        [27, -3],
        [1, -3],
      ],
      0.06,
      0x9e9688,
    )
    for (const z of [-39, -15.7]) {
      // Volleyball's two attack lines and white-taped top band.
      face(rect(21.3, z, 12, 22, 0.075), 0x556a5b)
      face(rect(21.3, z, 9, 18, 0.085), 0x996c5e)
      outline(21.3, z, 9, 18)
      for (const dz of [-3, 0, 3]) line([16.8, z + dz], [25.8, z + dz], 0.11, 0.1, cream)
      for (const u of [16.25, 26.35]) post(u, z, 2.7, 0.08, iron)
      for (let i = 0; i <= 4; i++)
        beam(
          [16.25, z, 1.5 + i * 0.25],
          [26.35, z, 1.5 + i * 0.25],
          i === 4 ? 0.04 : 0.015,
          i === 4 ? cream : iron,
        )
      for (let i = 0; i < 35; i++) post(16.4 + i * 0.29, z, 2.5, 0.015, iron, 1.5)
      const sign = z < -25 ? 1 : -1
      face(rect(8, z - sign * 4.8, 10, 10, 0.083), 0xb8b0a1)
      box(8, z, 8, 0.32, 0.06, 4.96, 0xc3bcaf)
      box(8, z, 8.12, 0.44, 4.96, 5.1, 0x8d857a)
      outline(8, z - sign * 5.2, 7.6, 10.4)
      for (const d of [-1, 1]) line([4.2, z + d * 4.9], [11.8, z + d * 4.9], 0.08, 0.115, cream)
    }
    // Shared synthetic field, with faint secondary striping. Goals nearest
    // volleyball and Stanhope face inward, clear of the promenade.
    for (let i = 0; i < 10; i++)
      face(rect(31.75 + i * 7.5, -27.5, 7.5, 49, 0.055), i % 2 ? 0x618858 : 0x688f5d)
    outline(65, -27.5, 68, 42)
    arc(65, -27.5, 6.2, 0.1, cream)
    line([65, -6.5], [65, -48.5], 0.1, 0.1, cream)
    for (const sign of [-1, 1]) {
      const x = 65 + sign * 34,
        X = x + sign * 1.7
      outline(x - sign * 5, -27.5, 10, 22)
      for (const z of [-30.55, -24.45]) {
        post(x, z, 2.35, 0.085, cream)
        post(X, z, 1.55, 0.046, cream)
        beam([x, z, 2.35], [X, z, 1.55], 0.052, cream)
      }
      beam([x, -30.55, 2.35], [x, -24.45, 2.35], 0.088, cream)
      for (let i = 0; i < 6; i++)
        beam([X, -30.55, 0.15 + i * 0.28], [X, -24.45, 0.15 + i * 0.28], 0.018, cream)
      for (let i = 1; i < 15; i++) {
        const z = -30.55 + (i * 6.1) / 15
        post(X, z, 1.55, 0.018, cream)
        beam([X, z, 1.55], [x, z, 2.35], 0.018, cream)
      }
    }
  }
  courts()

  function fence(height, ...points) {
    points.forEach(([u, v], i) => {
      post(u, v, height + 0.1, 0.081, iron)
      if (!i) return
      const [U, V] = points[i - 1],
        du = U - u,
        dv = V - v,
        n = Math.ceil(Math.hypot(du, dv) / 3)
      for (const h of [0.26, height]) beam([u, v, h], [U, V, h], 0.05, iron)
      for (let j = 1; j < n; j++) post(u + (du * j) / n, v + (dv * j) / n, height + 0.06, 0.068, iron)
      // Narrow two-sided pickets, not an opaque fence texture. Tall
      // backstops have diagonal ties instead of a dense chain-link mesh.
      const pt = (t, h) => [u + (du * t) / n, v + (dv * t) / n, h]
      for (let j = 0; j < n; j++) {
        if (height > 2) {
          for (const a of [j, j + 1]) {
            const b = 2 * j + 1 - a
            face([pt(a, 0.26), pt(a, 0.3), pt(b, height), pt(b, height - 0.04)], iron)
          }
        } else
          for (let k = 1; k <= 7; k++) {
            const a = j + k / 8
            face(
              [pt(a - 0.007, 0.24), pt(a + 0.007, 0.24), pt(a + 0.007, height), pt(a - 0.007, height)],
              iron,
            )
          }
      }
    })
  }
  fence(3.6, [102, -56], [103, -2], [1, -2], [1, -56], [40, -56])
  fence(3.6, [45, -56], [80, -56])
  fence(3.6, [84, -56], [93, -56])
  fence(3.6, [27.8, -2], [27.8, -50])
  fence(3, [38, -86], [38, -61], [0.5, -61], [0.5, -122], [21, -122], [21, -92])
  fence(1.2, [1, -125], [1, -151], [-1, -151], [-1, -177], [35, -177])
  fence(1.2, [39, -177], [44, -177], [44, -149])
  fence(1.2, [44, -144], [44, -125], [31, -125])
  fence(1.2, [21, -125], [1, -125])
  fence(1.15, [104, -62], [104, -158])
  fence(1.15, [99, -165], [91, -167], [80, -173], [68, -182], [56, -192])
  fence(1.15, [45, -199], [37, -202], [27, -204], [-2, -203])
  fence(1.15, [-6, -192], [-2, -126])
  function bench(u, v, along = false) {
    function piece(x, z, w, d, lo, hi, tint) {
      if (along) box(u + z, v + x, d, w, lo, hi, tint)
      else box(u + x, v + z, w, d, lo, hi, tint)
    }
    for (const dx of [-0.84, 0.84]) {
      piece(dx, 0, 0.12, 0.51, 0, 0.49, iron)
      piece(dx, 0.24, 0.08, 0.08, 0.42, 1, iron)
      piece(dx, 0.05, 0.08, 0.45, 0.69, 0.75, iron)
    }
    for (const dz of [-0.16, 0, 0.16]) piece(0, dz, 2.35, 0.135, 0.48, 0.55, 0x416257)
    for (const y of [0.68, 0.87]) piece(0, 0.205, 2.35, 0.08, y, y + 0.16, 0x36584c)
  }
  for (const u of [8, 14, 21, 29, 39]) bench(u, -180)
  for (const u of [9, 19, 30, 55, 61, 70, 79]) bench(u, -61.5)
  for (const v of [-164, -158, -136, -131, -115, -96, -83, -73]) bench(46.5, v, true)
  for (const v of [-139, -113, -94, -76]) bench(101.8, v, true)
  function lantern(u, v, bin) {
    box(u, v, 0.33, 0.33, 0, 0.62, iron)
    post(u, v, 3.98, 0.105, iron)
    box(u, v, 0.44, 0.44, 3.9, 4.07, iron)
    box(u, v, 0.35, 0.35, 4.07, 4.57, 0xffdc96, 9)
    box(u, v, 0.56, 0.56, 4.57, 4.68, iron)
    const corners = rect(u, v, 0.56, 0.56, 4.68)
    for (let i = 0; i < 4; i++)
      face([corners[i], corners[(i + 1) % 4], [u, v, 4.97]], iron, 0.73 + i * 0.08)
    if (bin) {
      box(u, v + 1, 0.64, 0.64, 0, 0.96, 0x44644f)
      box(u, v + 1, 0.72, 0.72, 0.93, 1.04, iron)
      disc(u, v + 1, 0.25, 1.052, 0x202825, 10)
    }
  }
  for (const v of [-178, -151, -127, -102, -80, -65]) lantern(52.2, v, v < -110)
  for (const u of [8, 27, 42]) lantern(u, -186, false)
  for (const v of [-151, -126, -103, -72]) lantern(95.1, v, true)
  for (const u of [64, 88]) lantern(u, -62, false)
  // Stone gate piers and caps framing the mapped path ends.
  for (const [x, z] of [
    [103, -56.7],
    [103, -62],
    [47, -197],
    [50.7, -195],
    [-7, -199],
    [-2.8, -199],
    [99, -165],
    [104, -160],
  ]) {
    box(x, z, 0.81, 0.81, 0, 1.55, stone)
    box(x, z, 0.98, 0.98, 1.55, 1.71, 0xd7cbb6)
    box(x, z, 0.71, 0.71, 1.71, 1.84, stone)
  }

  // Plane trees in loose rows along the yards. Forked trunks support
  // asymmetric crowns with shaded undersides and brighter terminal growth.
  function crown(u, v, h, r, a, color) {
    const point = (i, k, b) => polar(u, v, r * k, a + (i * tau) / 6, h + b * r)
    for (let i = 0; i < 6; i++) {
      const p = point(i, 1, 0),
        q = point(i + 1, 1, 0),
        P = point(i + 0.3, 0.72, 0.74),
        Q = point(i + 1.3, 0.72, 0.74)
      face([p, q, [u, v, h - r * 0.75]], color, 0.59)
      face([p, q, Q, P], color, 0.83 + 0.14 * Math.sin(i + a))
      face([P, Q, [u, v, h + r * 1.13]], color, 1.14)
    }
  }
  let tree = 0
  function plane(u, v) {
    const a = tree++ * 2.4,
      r = 3.4 + 0.72 * Math.sin(a),
      h = r * 2.12 + 1.6 + Math.cos(a * 4)
    const leaves = [0x729447, 0x55834a, 0x709545, 0x698853, 0x819b4d]
    const fork = [u, v, h * 0.37]
    // Rounded soil collar slopes into both the lawn and the paved areas.
    for (let i = 0; i < 9; i++) {
      const a = (tau * i) / 9,
        b = (tau * (i + 1)) / 9
      face(
        [
          polar(u, v, 1.08, a, 0),
          polar(u, v, 0.85, a, 0.117),
          polar(u, v, 0.85, b, 0.117),
          polar(u, v, 1.08, b, 0),
        ],
        0x796147,
      )
    }
    disc(u, v, 0.85, 0.117, 0x856f52, 9)
    box(u, v, 0.49, 0.49, 0, 1.25, 0x776853)
    beam([u, v, 1.15], fork, 0.32, 0x98876b)
    for (const d of [-1, 1]) {
      const [x, z, y] = polar(u, v, d * r * 0.58, a, h + d * 0.78)
      beam(fork, [x, z, y], 0.235, 0xac9b7b)
      crown(x, z, y, r, a + d, leaves[(tree + d) % 5])
    }
  }
  for (const v of [-192, -178, -157, -148, -136, -124, -111, -99, -85, -72, -59])
    plane(v > -120 ? -0.7 : -2.3, v)
  for (const u of [4, 17, 31, 40]) plane(u, -192)
  for (const u of [4, 13, 25, 32, 41]) plane(u, -179.6)
  for (const [x, z] of [
    [40, -169],
    [38, -150],
    [42, -140],
    [42, -128],
    [12, -129],
    [15, -152],
    [22, -156],
    [6, -174],
    [36, -122],
    [45, -110],
    [44, -95],
    [45, -78],
    [45, -65],
  ])
    plane(x, z)
  for (const u of [5, 14, 23, 36, 53, 65, 75, 87]) plane(u, -54)
  for (const u of [34, 44, 55, 62, 71, 83, 95]) plane(u, -3)
  for (const v of [-152, -144, -132, -120, -110, -100, -90, -76, -66]) plane(102.8, v)
  for (const [x, z] of [
    [55, -176],
    [67, -163],
    [54, -151],
    [53, -162],
    [60, -158],
    [61, -138],
    [65, -134],
    [70, -144],
    [79, -149],
    [90, -146],
    [77, -136],
    [89, -130],
    [80, -120],
    [92, -117],
    [54, -115],
    [54, -99],
    [80, -98],
    [92, -94],
    [57, -87],
    [69, -85],
    [81, -87],
    [91, -81],
    [75, -74],
    [86, -68],
    [94, -67],
  ])
    plane(x, z)

  return m.pack()
}
