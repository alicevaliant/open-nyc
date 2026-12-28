import { Batch } from './tiles.js'
import { rad } from './geo.js'

// Summer layout. Metres from the Lowell fountain toward Fifth Ave (+u) and
// W 40th (+v), measured in harbor/14-4824-6157: water 7020737752, recreation
// ground 1137229872, promenade beds 7020736222–7020736292 and path polygons.
// Furniture and planting are illustrative (bryantpark.org/the-park/the-grounds).
const c = Math.cos(29.06 * rad),
  s = Math.sin(29.06 * rad)
const iron = 0x253d35,
  green = 0x486348,
  limestone = 0xd6c8ae,
  shadow = 0x968878,
  gravel = 0xd1b995,
  cream = 0xffedc7
const circle = Math.PI * 2
const polar = (u, v, r, a, h) => [u + r * Math.cos(a), v + r * Math.sin(a), h]

export function bryant() {
  const m = new Batch()
  const vertex = ([u, v, h], color, light = 1, kind = 0) =>
    m.vertex(1671.9 + u * c - v * s, h - 0.74, -4457 + u * s + v * c, color, light, kind)
  function quad(points, color, light, kind) {
    m.quad(...points.map((p) => vertex(p, color, light, kind)))
  }
  function rect(a, b, l, r, h) {
    return [
      [a, l, h],
      [a, r, h],
      [b, r, h],
      [b, l, h],
    ]
  }
  function box(a, b, l, r, lo, hi, color, topKind) {
    const top = rect(a, b, l, r, hi),
      bottom = rect(a, b, l, r, lo)
    quad(top, color, 1.05, topKind)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      quad([bottom[i], bottom[j], top[j], top[i]], color, [0.95, 1, 0.7, 0.79][i])
    }
  }
  function post(u, v, lo, hi, radius, color) {
    box(u - radius, u + radius, v - radius, v + radius, lo, hi, color)
  }
  // Rotate a profile of [radius, height, tint] about a vertical axis.
  function turn(u, v, n, rows) {
    let prev
    for (const [r, h, color] of rows) {
      const ring = Array.from({ length: n }, (_, i) => {
        const a = (i * circle) / n
        return vertex(polar(u, v, r, a, h), color, 0.94 - 0.16 * Math.cos(a + 0.5))
      })
      if (prev)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n
          m.quad(prev[i], ring[i], ring[j], prev[j])
        }
      prev = ring
    }
  }
  function disk(u, v, r, h, n, color) {
    const center = vertex([u, v, h], color)
    for (let i = 0; i < n; i++) {
      const a = (i * circle) / n,
        b = ((i + 1) * circle) / n
      m.indices.push(center, vertex(polar(u, v, r, b, h), color), vertex(polar(u, v, r, a, h), color))
    }
  }

  function fountain() {
    // Rose granite, two concentric bowls. Cover the existing tile's y=0
    // water polygon with a slightly wider plinth and raised blue-green pool.
    const rose = 0xb58879,
      pink = 0xd7ab96,
      wet = 0x87685f,
      water = 0x65a8ac
    turn(0, 0, 48, [
      [5.96, 0, wet],
      [5.96, 0.2, rose],
      [5.58, 0.2, pink],
      [5.58, 0.39, rose],
      [5.21, 0.39, pink],
      [5.21, 0.58, rose],
      [5.1, 0.61, wet],
      [5.1, 0.9, rose],
      [5.2, 0.94, pink],
      [5.2, 1.07, rose],
      [5.12, 1.11, pink],
      [4.65, 1.11, pink],
      [4.59, 1.04, rose],
      [4.59, 0.77, wet],
    ])
    disk(0, 0, 4.61, 0.83, 48, water)
    turn(0, 0, 32, [
      [1.14, 0.8, wet],
      [1.14, 1.01, rose],
      [0.87, 1.04, pink],
      [0.64, 1.4, wet],
      [0.8, 1.54, rose],
      [1.43, 1.67, wet],
      [1.86, 1.91, rose],
      [1.98, 2.07, pink],
      [1.98, 2.22, rose],
      [1.78, 2.22, pink],
      [1.78, 2.09, wet],
    ])
    disk(0, 0, 1.8, 2.18, 32, water)
    turn(0, 0, 12, [
      [0.27, 2.16, water],
      [0.12, 2.53, 0xc2e2df],
      [0.05, 2.76, 0xe7f4e9],
    ])
    for (let i = 0; i < 48; i++) {
      const a = (circle * i) / 48,
        b = a + 0.045 + 0.043 * Math.sin(7 * i) ** 2
      const left = (r, h) => polar(0, 0, r, a, h),
        right = (r, h) => polar(0, 0, r, b, h)
      quad([left(1.82, 2.23), left(2.09, 2.15), right(2.09, 2.15), right(1.82, 2.23)], 0xcdeaea)
      const d = 2.29 + 0.14 * Math.sin(i)
      quad(
        [left(2.09, 2.15), left(d, 0.84), right(d, 0.84), right(2.09, 2.15)],
        i % 3 ? 0x98cbd1 : 0xd3e8e0,
      )
      quad(
        [left(d - 0.09, 0.85), left(d + 0.26, 0.85), right(d + 0.37, 0.85), right(d - 0.1, 0.85)],
        0xd0eae6,
      )
    }
    // Alternating courses with radial mortar joints.
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 72; i++) {
        const a = ((i + (j % 2) * 0.5) * circle) / 72,
          b = a + circle / 72 - 0.0025
        const r = 6.04 + j * 0.95,
          R = r + 0.91
        quad(
          [
            polar(0, 0, r, a, 0.025),
            polar(0, 0, r, b, 0.025),
            polar(0, 0, R, b, 0.025),
            polar(0, 0, R, a, 0.025),
          ],
          j === 0 || j === 6 ? shadow : limestone,
          0.94 + 0.08 * Math.sin(i * 11 + j),
        )
      }
  }

  function grounds() {
    box(-16, 102, -54, 54, -1.25, 0, gravel, -9)
    // Extend across the mapped steps to meet the path and sidewalk meshes.
    box(-32, -16, -10, 10, -1.25, -0.11, limestone, -10)
    for (const [u, h] of [
      [-29, -0.06],
      [-26, 0],
      [-23, 0.06],
    ])
      box(u, u + 3, -9.8, 9.8, -0.1, h, limestone, -10)
    for (const side of [-1, 1]) {
      for (const [l, r] of [
        [-2.7, 1.3],
        [28.6, 39.2],
        [88.3, 91.7],
      ]) {
        box(l, r, side * 54, side * 69.5, -1.25, -0.02, limestone, -10)
        for (const v of [56, 62, 67]) quad(rect(l, r, v * side, (v + 0.22) * side, 0.01), shadow)
      }
      box(-28.8, -20, side * 9.45, side * 10, -0.1, 0.57, shadow)
      box(-28.9, -19.9, side * 9.39, side * 10.06, 0.57, 0.68, limestone)
      for (const [a, b] of [
        [2.9, 24.4],
        [29, 61],
        [65.4, 95],
      ])
        border(a, b, side)
      for (const [a, b] of [
        [-12.5, -3],
        [1.6, 24.4],
        [65.3, 88],
        [92.1, 101.9],
      ]) {
        box(a, b, side * 39.95, side * 49.2, 0, 0.18, 0x6b913f)
        for (const v of [39.95, 49.2])
          box(a, b, side * (v - 0.11), side * (v + 0.11), 0, 0.21, limestone)
      }
      for (const v of [27.47, 30.9, 36.5, 39.45, 49.6, 53.45])
        quad(rect(3, 95, side * v, side * (v + 0.23), 0.027), limestone)
    }
    // Mowing passes clipped to the fountain arc and the curved library corners.
    const edge = (v) => Math.max(7.55, Math.sqrt(Math.max(0, 20 ** 2 - v ** 2)))
    const end = (v) => 95 - Math.sqrt(Math.max(0, 25 - (27.25 - Math.abs(v)) ** 2))
    for (let i = 0; i < 36; i++) {
      const a = (54.5 * i) / 36 - 27.25,
        b = (54.5 * (i + 1)) / 36 - 27.25
      quad(
        [
          [edge(a), a, 0.042],
          [edge(b), b, 0.042],
          [end(b), b, 0.042],
          [end(a), a, 0.042],
        ],
        i % 4 < 2 ? 0x93be58 : 0x89b550,
        1,
        8,
      )
    }
    // Upper Terrace, clear of the Grill and Schwarzman Building footprints.
    for (let i = 0; i < 6; i++)
      box(102 + i * 0.5, 102.5 + i * 0.5, -17, 17, -1.25, 0.15 * (i + 1), limestone)
    box(105, 115, -20, 20, -1.25, 0.93, limestone, -10)
  }

  function border(a, b, side) {
    box(a, b, side * 31.35, side * 35.75, 0, 0.2, 0x507836)
    for (const v of [31.3, 35.8]) {
      box(a, b, side * (v - 0.08), side * (v + 0.08), 0, 0.25, limestone)
      box(a, b, side * (v - 0.03), side * (v + 0.03), 0.61, 0.67, iron)
      for (let u = a; u < b; u += 2.6) post(u, side * v, 0.23, 0.78, 0.045, iron)
      post(b, side * v, 0.23, 0.78, 0.045, iron)
    }
    const blooms = [0xffce65, 0xe58b70, cream, 0xa488c1, 0xd45260]
    for (let i = 0; a + i * 0.46 < b - 0.35; i++) {
      const u = a + 0.2 + i * 0.46,
        v = side * (32.35 + 0.45 * Math.sin(i)),
        h = 0.7 + 0.24 * Math.cos(i * 3)
      const hue = blooms[Math.floor(i / 9) % blooms.length]
      quad(
        [
          [u - 0.4, v, 0.2],
          [u - 0.19, v, h],
          [u + 0.21, v, h + 0.05],
          [u + 0.46, v, 0.2],
        ],
        i % 2 ? 0x6e9538 : 0x3f712e,
      )
      quad(
        [
          [u - 0.21, v, h],
          [u, v - 0.23, h + 0.12],
          [u + 0.18, v, h],
          [u, v + 0.25, h + 0.12],
        ],
        hue,
      )
      quad(
        [
          [u - 0.34, v + side, 0.2],
          [u - 0.28, v + side, h + 0.22],
          [u + 0.25, v + side, h + 0.18],
          [u + 0.37, v + side, 0.2],
        ],
        green,
      )
    }
  }

  function chair(u, v, angle, h) {
    // Double-sided folded straps and slats keep the gaps between the X-legs.
    const p = (x, z, y) => [
      u + x * Math.cos(angle) - z * Math.sin(angle),
      v + x * Math.sin(angle) + z * Math.cos(angle),
      h + y,
    ]
    for (const x of [-0.19, 0.19]) {
      quad([p(x, -0.24, 0), p(x, -0.198, 0), p(x, 0.32, 0.86), p(x, 0.278, 0.86)], iron)
      quad([p(x, 0.22, 0), p(x, 0.178, 0), p(x, -0.212, 0.44), p(x, -0.17, 0.44)], iron)
    }
    for (let i = 0; i < 4; i++) {
      const z = -0.211 + 0.11 * i
      quad(
        [p(-0.225, z, 0.45), p(-0.225, z + 0.094, 0.45), p(0.225, z + 0.094, 0.45), p(0.225, z, 0.45)],
        green,
      )
    }
    for (const z of [0.19, 0.27]) {
      const y = 0.45 + z * 1.3
      quad(
        [p(-0.235, z, y), p(-0.235, z + 0.06, y + 0.08), p(0.235, z + 0.06, y + 0.08), p(0.235, z, y)],
        green,
      )
    }
  }

  function table(u, v, angle, parasol = false, h = 0) {
    for (const a of [angle, angle + Math.PI + 0.24]) {
      const [x, z] = polar(u, v, 0.77, a, h)
      chair(x, z, a - Math.PI / 2, h)
    }
    post(u, v, h, h + 0.74, 0.042, iron)
    disk(u, v, 0.265, h + 0.025, 8, iron)
    turn(u, v, 12, [
      [0.435, h + 0.703, iron],
      [0.435, h + 0.75, green],
    ])
    disk(u, v, 0.435, h + 0.75, 12, green)
    if (!parasol) return
    post(u, v, h + 0.75, h + 2.95, 0.032, shadow)
    for (let i = 0; i < 8; i++) {
      const a = (i * circle) / 8,
        b = ((i + 1) * circle) / 8
      const p = (t, y) => polar(u, v, 1.57, t, h + y)
      quad(
        [polar(u, v, 0.02, a, h + 2.9), p(a, 2.62), p(b, 2.62), polar(u, v, 0.02, b, h + 2.9)],
        cream,
        0.95 + 0.09 * Math.cos(a),
      )
      quad([p(a, 2.62), p(a, 2.48), p(b, 2.48), p(b, 2.62)], 0xdabc87)
    }
  }

  function lights(u, v) {
    post(u, v, 0, 0.39, 0.18, iron)
    post(u, v, 0.39, 1.1, 0.116, green)
    post(u, v, 1.1, 3.62, 0.062, iron)
    turn(u, v, 8, [
      [0.09, 3.62, iron],
      [0.26, 3.71, iron],
      [0.21, 3.78, cream],
      [0.26, 4.21, cream],
      [0.34, 4.26, iron],
      [0.08, 4.5, green],
      [0.018, 4.68, iron],
    ])
  }

  function kiosk(u, v, h) {
    // Pair of service counters, recessed windows, green-and-ivory valance.
    box(u - 1.93, u + 1.93, v - 1.52, v + 1.52, h, h + 1.08, green)
    box(u - 1.97, u + 1.97, v - 1.82, v + 1.82, h + 1.08, h + 1.18, limestone)
    box(u - 1.78, u + 1.78, v - 1.31, v + 1.31, h + 1.18, h + 2.59, 0x273738)
    for (const l of [-1.81, 0, 1.81])
      for (const r of [-1.43, 1.43]) post(u + l, v + r, h + 1.18, h + 2.59, 0.079, green)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 12; i++) {
        const a = u - 2.1 + i * 0.35,
          b = a + 0.35,
          color = i % 2 ? cream : green
        const p = (x) => [x, v + side * 2.14, h + 2.3]
        quad([[a, v + side * 1.53, h + 2.67], p(a), p(b), [b, v + side * 1.53, h + 2.67]], color)
        quad([p(a), [a, v + side * 2.14, h + 2.16], [b, v + side * 2.14, h + 2.16], p(b)], color, 0.86)
      }
    }
    box(u - 2.13, u + 2.13, v - 1.58, v + 1.58, h + 2.59, h + 2.74, iron)
    box(u - 1.9, u + 1.9, v - 1.39, v + 1.39, h + 2.74, h + 3.09, green)
  }

  function carousel() {
    const u = 45.46,
      v = 45.5,
      gold = 0xe6ac55,
      red = 0x923a39
    turn(u, v, 24, [
      [4.58, 0, green],
      [4.58, 0.23, gold],
    ])
    disk(u, v, 4.58, 0.23, 24, 0xb5845b)
    disk(u, v, 1.58, 1.22, 16, iron)
    turn(u, v, 16, [
      [1.69, 0.23, green],
      [1.69, 0.55, gold],
      [1.55, 0.64, red],
      [1.55, 3.2, red],
      [1.96, 3.4, gold],
    ])
    for (let i = 0; i < 24; i++) {
      const a = (circle * i) / 24,
        b = (circle * (i + 1)) / 24
      const ring = (r, h) => [polar(u, v, r, a, h), polar(u, v, r, b, h)]
      const band = (r, h, R, H, color) => quad([...ring(r, h), ...ring(R, H).reverse()], color)
      band(4.82, 3.08, 4.82, 3.27, gold)
      band(4.82, 3.27, 4.82, 3.81, i % 2 ? red : green)
      band(4.82, 3.81, 4.92, 3.96, gold)
      band(4.92, 3.96, 0.14, 5.45, i % 2 ? red : cream)
      const [x, z] = polar(u, v, i % 2 ? 3.94 : 2.67, a, 0)
      post(x, z, 0.23, 3.37, 0.042, gold)
      const q = (r, t, h) => polar(u, v, r, a + t, h)
      quad([q(4.84, 0.04, 3.56), q(4.84, 0.13, 3.34), q(4.84, 0.22, 3.56), q(4.84, 0.13, 3.74)], cream)
      if (i % 2) continue
      band(1.56, 0.93, 1.56, 2.88, cream)
      post(u + 1.6 * Math.cos(a), v + 1.6 * Math.sin(a), 0.55, 3.25, 0.075, gold)
    }
    post(u, v, 5.4, 5.99, 0.12, gold)
  }

  grounds()
  fountain()
  carousel()
  kiosk(-8.2, -24, 0)
  box(10, 15.5, 54, 60, -1.25, -0.03, gravel, -9)
  kiosk(12.75, 57.46, -0.03)
  for (const side of [-1, 1]) {
    for (const u of [4, 23.6, 30, 60, 66, 94.5]) lights(u, side * 30.6)
    for (const u of [-13, 12]) lights(u, side * 15)
    for (const u of [-12, -6, 1.7, 7]) table(u, side * 12.9, u * 0.52, u === -6)
    for (const u of [7, 12, 17, 22, 32, 37, 42, 47, 52, 57, 68, 73, 78, 83, 88, 93])
      table(u, side * 37.95, 0.23 * Math.sin(u), u % 3 === 1)
    for (let i = 0; i < 18; i++)
      chair(
        10 + i * 4.6,
        side * (27.93 + 0.15 * Math.sin(i)),
        side > 0 ? 0.31 * Math.sin(i) : Math.PI + 0.21 * Math.cos(i),
        0,
      )
    for (const v of [5, 10, 15]) table(111, side * v, v, true, 0.93)
  }
  return m.pack()
}
