import { Batch } from './tiles.js'
import { geographic, rad } from './geo.js'
import { parkFixtures } from './park-fixtures.js'

// Harlem River Park, Phase I north of the railroad lift bridge. x is world east;
// t is north from z=-10800. OpenFreeMap 14/4827/6154 water's edge, OSM ways
// 226007056 (cycleway), 957766508 (highway) and drinking fountain 5171041622.
// Plaza extents from the city's 2024 ortho (18 / 98464–66 / 77234). Interpreted
// planting and furniture; original paving & painted panels, not reproductions.
// https://harlemriverpark.weebly.com/design--construction.html
// https://harlemriverpark.weebly.com/gallery.html
// https://nycgovparks.org/parks/grand-army-plaza/dailyplant/15242
const quay = [
  [3.44, 5874.23],
  [132.88, 5891.88],
  [236.98, 5901.38],
  [346.5, 5907.72],
]
const route = [
  [9, 5854.8],
  [27, 5858.9],
  [58, 5865.7],
  [74, 5868.7],
  [92, 5869.7],
  [102, 5869.4],
  [122, 5866.4],
  [134, 5865.75],
  [150, 5865.75],
  [169, 5866],
  [180, 5866.84],
  [205, 5868.66],
  [225, 5871],
  [250, 5874.6],
  [282, 5880.2],
  [293, 5887.9],
  [299, 5890.5],
  [312, 5892.45],
]
function interpolate(rows, t) {
  const i = rows.findIndex(([s]) => s >= t)
  const [a, x] = rows[i - 1],
    [b, y] = rows[i]
  return x + ((y - x) * (t - a)) / (b - a)
}
const river = (t) => interpolate(quay, t)
// At the pinch the base tile gives both carriageways a full motorway width.
const cycle = (t) => Math.max(interpolate(route, t), 5857 + 11 + (t - 166) * 0.079)
const iron = 0x283836,
  stone = 0xc5bfb0,
  milk = 0xffe8bb,
  dark = 0x304559,
  tau = 2 * Math.PI
const ground = -0.74
export function farm() {
  const m = new Batch(),
    benches = []
  const vertex = ([x, t, y], color, light = 1, kind = 0) =>
    m.vertex(x, y, -10800 - t, color, light, kind)
  const quad = (points, color, light, kind) =>
    m.quad(...points.map((p) => vertex(p, color, light, kind)))
  function strip(a, b, l, r, h, c, kind = 0, depth = 0) {
    const top = [
      [l(a), a, h],
      [r(a), a, h],
      [r(b), b, h],
      [l(b), b, h],
    ]
    quad(top, c, 1, kind)
    if (depth)
      for (let i = 0; i < 4; i++) {
        const p = top[i],
          q = top[(i + 1) % 4]
        quad(
          [p, q, [q[0], q[1], h - depth], [p[0], p[1], h - depth]],
          c,
          [0.77, 0.85, 0.68, 0.62][i],
          kind,
        )
      }
  }
  function box(x, t, w, d, h, y, c, kind = 0) {
    strip(
      t - d / 2,
      t + d / 2,
      () => x - w / 2,
      () => x + w / 2,
      y,
      c,
      kind,
      y - h,
    )
  }
  function band(fn, a, b, l, r, y, c, k = 0, d = 0) {
    strip(
      a,
      b,
      (t) => fn(t) + l,
      (t) => fn(t) + r,
      y,
      c,
      k,
      d,
    )
  }
  function paths() {
    const ends = [
      10, 27, 45, 58, 74, 92, 102, 122, 132.88, 134, 150, 169, 180, 205, 225, 236.98, 250, 270, 282, 293,
      299, 311,
    ]
    for (let i = 1; i < ends.length; i++) {
      const a = ends[i - 1],
        b = ends[i]
      const west = (t) =>
        t < 45 ? Math.min(5853.5, cycle(t) - 2.3) : t <= 122 ? 5853.5 + 0.129 * (t - 45) : cycle(t) - 2.3
      strip(a, b, west, river, -0.83, 0x8eaf58, 8, 1.15)
      band(cycle, a, b, -2.25, 2.25, -0.77, 0x777779, -1)
      for (const u of [-1.35, 1.35]) band(cycle, a, b, u - 0.055, u + 0.055, -0.746, 0x8cdabe)
      for (const u of [-2.2, 2.2]) band(cycle, a, b, u - 0.06, u + 0.06, -0.745, stone)
      band(river, a, b, -4.5, -0.38, ground, 0xcac3b7, -1)
      band(river, a, b, -0.6, 0.14, 0.09, 0x92877d, 0, 2)
      band(river, a, b, -0.65, 0.19, 0.13, stone, 0, 0.16)
      for (const h of [0.23, 0.65]) band(river, a, b, -0.42, -0.33, h, iron, 0, 0.075)
      // Double-sided narrow bars between solid newels, two metres per bay.
      const n = Math.round((b - a) / 2)
      for (let j = 0; j < n * 11; j++) {
        const t = a + ((b - a) * j) / (11 * n),
          x = river(t) - 0.37
        if (j % 11 === 0) box(x, t, 0.11, 0.11, 0.13, 0.68, iron)
        else
          quad(
            [
              [x, t, 0.21],
              [x, t + 0.033, 0.21],
              [x, t + 0.033, 0.6],
              [x, t, 0.6],
            ],
            iron,
          )
      }
    }
    for (let a = 11; a < 310; a += 1.9) band(river, a, a + 0.032, -4.48, -0.64, -0.71, 0x9c948b)
    for (let t = 20; t < 300; t += 34) {
      for (const side of [-1, 1]) {
        const x = cycle(t) + side * 0.72
        box(x, t, 0.105, 0.95, -0.77, -0.738, milk)
        for (const k of [-1, 1])
          quad(
            [
              [x, t + side * 0.65, -0.725],
              [x + k * 0.37, t + side * 0.15, -0.725],
              [x + k * 0.18, t + side * 0.15, -0.725],
              [x, t + side * 0.4, -0.725],
            ],
            milk,
          )
      }
    }
  }

  // A separately edged promenade links three colored paving carpets. Geometric
  // pinwheels use four triangles per tile; breaks in the seat arcs are crossings.
  const pigments = [0xcc5650, 0xd78a48, 0xf2c469, 0x388589, 0x426081, 0x8e4d59]
  function plaza(t, u, w, len, depth) {
    const apron = (s) => river(s) - depth + Math.max(0, Math.abs(s - t) - len * 0.37) ** 2 * 0.115
    for (let i = -8; i < 8; i++) {
      const a = t + (i * len) / 11,
        b = a + len / 11
      strip(a, b, apron, (s) => river(s) - 4.35, -0.708, 0xb8b1a6, -1)
      band(apron, a, b, -0.18, 0.04, -0.665, stone)
    }
    band(river, t - 1.9, t + 1.9, -(river(t) - cycle(t) - 2.1), -4, -0.675, 0xc7beb0, -1)
    band(
      river,
      t - len / 2 - 0.44,
      t + len / 2 + 0.44,
      -u - w / 2 - 0.44,
      -u + w / 2 + 0.44,
      -0.644,
      milk,
    )
    band(river, t - len / 2, t + len / 2, -u - w / 2, -u + w / 2, -0.624, dark)
    for (let i = 0; i < w; i++)
      for (let j = 0; j < len; j++) {
        const s = t + j + 0.5 - len / 2,
          at = (a, b) => [river(s + b) - u + i + 0.5 - w / 2 + a, s + b, -0.606]
        const p = [at(-0.46, -0.46), at(0.46, -0.46), at(0.46, 0.46), at(-0.46, 0.46)]
        const k = (Math.floor(i / 2) * 3 + Math.floor(j / 2)) % 6
        for (let l = 0; l < 4; l++) {
          const color = [pigments[k], milk, pigments[(k + 2) % 6], dark][
            (l + (i % 2 ? 1 : 0) + (j % 2 ? 2 : 0)) % 4
          ]
          m.indices.push(vertex(p[l], color), vertex(p[(l + 1) % 4], color), vertex(at(0, 0), color))
        }
      }
  }
  function seat(t, u, slope = 0) {
    const { lon, lat } = geographic(river(t) - u, -10800 - t)
    benches.push([lon, lat, -90 + Math.atan(slope) / rad, 'brown', 2.45, true, true])
  }
  function furniture() {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const v = 4 + i * 2.74
        seat(
          191 + v * side,
          22.3 - Math.max(0, v - 11) ** 2 * 0.11,
          0.09 + 0.22 * side * Math.max(0, v - 11),
        )
      }
      for (const v of [3.5, 6.25]) seat(75 + side * v, 11.95, 0.14)
    }
    for (const t of [27, 52, 106, 116, 131, 144, 155, 238, 251, 274, 283]) seat(t, 4.98, 0.1)
    parkFixtures(m, () => ground - 0.005, { benches, lamps: [] })
    // Leave a clear two-way entrance at each end of the greenway.
    for (const t of [12, 309])
      for (const side of [-1, 1]) {
        const x = cycle(t) + side * 2.06
        box(x, t, 0.24, 0.24, -0.85, 0.23, iron)
        box(x, t, 0.25, 0.25, 0.12, 0.18, milk)
        box(x, t, 0.27, 0.27, 0.23, 0.27, iron)
      }
    for (let t = 18; t < 310; t += 23) {
      const x = river(t) - 4.15
      box(x, t, 0.36, 0.36, -0.83, -0.12, iron)
      box(x, t, 0.16, 0.16, -0.13, 3.27, iron)
      box(x, t, 0.39, 0.39, 3.13, 3.25, iron)
      box(x, t, 0.36, 0.36, 3.25, 3.59, milk, 9)
      box(x, t, 0.61, 0.61, 3.59, 3.68, iron)
      box(x, t, 0.42, 0.42, 3.68, 3.78, iron)
      for (const dx of [-0.19, 0.19])
        for (const dz of [-0.19, 0.19]) box(x + dx, t + dz, 0.03, 0.03, 3.25, 3.59, iron)
    }
    // Mapped drinking water, plus litter baskets at the crossings.
    box(5857.74, 46.71, 0.29, 0.29, -0.83, 0.14, iron)
    box(5857.74, 46.71, 0.46, 0.5, 0.11, 0.22, stone)
    box(5857.74, 46.71, 0.3, 0.36, 0.22, 0.24, dark)
    box(5857.57, 46.71, 0.07, 0.07, 0.22, 0.31, iron)
    for (const t of [47, 92, 160, 227, 278]) {
      const x = river(t) - 5.55
      box(x, t, 0.53, 0.53, -0.86, 0.13, 0x355945)
      box(x, t, 0.62, 0.62, 0.09, 0.22, iron)
      box(x, t, 0.42, 0.42, 0.22, 0.23, 0x172223)
      for (let i = -2; i <= 2; i++) box(x + 0.274, t + i * 0.095, 0.027, 0.03, -0.76, 0.1, iron)
    }
  }
  // Spray season. Low brass grates with short arcs into the smaller south carpet.
  function sprays() {
    for (const s of [-1, 1])
      for (let j = -1; j <= 1; j++) {
        const t = 75 + j * 2.8,
          x = river(t) - 6.75 + s * 2.85
        box(x, t, 0.31, 0.31, -0.62, -0.57, 0xb28c49)
        for (let k = -1; k <= 1; k++) box(x, t + 0.08 * k, 0.22, 0.03, -0.57, -0.55, iron)
        function p(f, dt) {
          return [x - 2.4 * f * s, t + dt, -0.55 + (j ? 4 : 6) * f * (1 - f)]
        }
        for (let i = 0; i < 10; i++) {
          const a = i / 10,
            b = a + 0.096
          quad([p(a, -0.03), p(a, 0.03), p(b, 0.038), p(b, -0.038)], i % 3 ? 0x94cedb : 0xc1eafa)
        }
      }
  }

  // River-facing brick panels by the highway. Original skyline with rhythmic
  // windows, a rising sun, and two ribbons of water in the foreground.
  function mural() {
    const wall = (t) => 5855.4 + (t - 63) * 0.125
    band(wall, 63, 117, 0, 0.32, 3.36, 0x95594b, 0, 4.22)
    band(wall, 63, 117, -0.06, 0.38, 3.52, stone, 0, 0.16)
    band(wall, 63, 117, 0, 0.55, 0.12, 0x794737, 0, 0.97)
    for (let i = 0; i <= 9; i++) {
      const t = 63 + i * 6
      box(wall(t) + 0.17, t, 0.61, 0.56, -0.85, 3.6, 0xa85f48)
      box(wall(t) + 0.17, t, 0.71, 0.66, 3.6, 3.77, stone)
      if (i === 9) break
      const paint = (d, s, h) => [wall(t + s) + d, t + s, h]
      function panel(d, a, b, y, h, c) {
        quad([paint(d, a, y), paint(d, b, y), paint(d, b, h), paint(d, a, h)], c)
      }
      panel(0.34, 0.3, 5.7, 0.12, 3.24, [0x26898e, 0xb84c50, 0x3e6c95][i % 3])
      const sun = 1.6 + 2.8 * (i % 2),
        point = (j) =>
          paint(0.36, sun + 0.79 * Math.cos((j * tau) / 24), 2.29 + 0.79 * Math.sin((j * tau) / 24))
      for (let j = 0; j < 24; j++)
        m.indices.push(
          vertex(point(j), 0xffdc87),
          vertex(point(j + 1), 0xffdc87),
          vertex(paint(0.36, sun, 2.29), 0xf79947),
        )
      if (i % 3 === 1) {
        // Open steel arch with a suspended deck.
        const arch = (s) => 1.12 + 1.63 * Math.sin(((s - 0.3) * Math.PI) / 5.4)
        panel(0.38, 0.3, 5.7, 1.02, 1.23, dark)
        for (let j = 0; j < 18; j++) {
          const s = 0.3 + j * 0.3,
            e = s + 0.3
          quad(
            [
              paint(0.4, s, arch(s)),
              paint(0.4, e, arch(e)),
              paint(0.4, e, arch(e) + 0.18),
              paint(0.4, s, arch(s) + 0.18),
            ],
            milk,
          )
          if (j % 2 === 1) panel(0.38, s - 0.05, s + 0.05, 1.23, arch(s), dark)
        }
        for (const s of [0.48, 5.13]) panel(0.41, s, s + 0.36, 0.16, 1.94, 0xeca64e)
      } else
        for (let j = 0; j < 8; j++) {
          const s = 0.3 + j * 0.675,
            roof = 1.54 + 0.63 * Math.cos(i * 5 + j * 4.5)
          panel(0.38, s, s + 0.676, 0.13, roof, j % 2 ? dark : 0x312e49)
          for (let k = 0; k < 3; k++)
            panel(
              0.4,
              s + 0.16,
              s + 0.46,
              roof - 0.21 - 0.21 * k,
              roof - 0.1 - 0.21 * k,
              k % 2 ? 0xeda149 : milk,
            )
        }
      for (let j = 0; j < 20; j++) {
        const f = (j, y) => paint(0.42, 0.3 + 0.27 * j, 0.51 + y + 0.17 * Math.sin(i + (tau * j) / 10))
        for (const [a, b, c] of [
          [-0.18, 0.07, 0x50bbbd],
          [0.07, 0.17, milk],
        ])
          quad([f(j, a), f(j, b), f(j + 1, b), f(j + 1, a)], c)
      }
    }
  }
  function tree(t, u) {
    const x = river(t) - u,
      h = 8.7 + 2 * Math.cos(5 * t),
      bark = 0x655143
    box(x, t, 0.38, 0.38, -0.86, 1, bark)
    box(x, t, 0.33, 0.33, 0.98, h * 0.47, bark)
    for (let i = 0; i < 3; i++) {
      const a = t + (i * tau) / 3,
        dx = Math.cos(a) * 1.6,
        dz = Math.sin(a) * 1.6
      const X = x + dx,
        Z = t + dz,
        H = h * (i === 2 ? 0.78 : 0.59)
      quad(
        [
          [x - 0.16, t, 1],
          [x + 0.16, t, 1],
          [X + 0.08, Z, H],
          [X - 0.08, Z, H],
        ],
        bark,
      )
      quad(
        [
          [x, t - 0.16, 1],
          [x, t + 0.16, 1],
          [X, Z + 0.08, H],
          [X, Z - 0.08, H],
        ],
        bark,
        0.72,
      )
      let last
      const tint = [0x618344, 0x7f9b42, 0x587e4c, 0x91a947][(Math.floor(t) + i) % 4]
      for (const [r, y, light] of [
        [0.42, -2, 0.52],
        [1, -0.5, 0.76],
        [0.82, 1, 0.92],
        [0.21, 1.93, 1.14],
        [0, 2, 1.19],
      ]) {
        const row = []
        for (let j = 0; j < 6; j++) {
          const b = a + (j * tau) / 6 + y * 0.18,
            R = r * (2.18 + 0.35 * Math.sin(j * 17 + t))
          row.push(
            vertex([X + R * Math.cos(b), Z + R * Math.sin(b), H + y], tint, light - 0.11 * Math.cos(b)),
          )
        }
        if (last)
          for (let j = 0; j < 6; j++) {
            const k = (j + 1) % 6
            if (r) m.quad(last[j], last[k], row[k], row[j])
            else m.indices.push(last[j], last[k], row[j])
          }
        last = row
      }
    }
  }
  function plant() {
    for (const t of [
      15, 24, 32, 40, 49, 57, 93, 102, 111, 118, 128, 138, 149, 159, 220, 228, 237, 246, 256, 267, 277,
      286,
    ])
      tree(t, 7.3 + 0.85 * Math.sin(t))
    for (const t of [97, 107, 116, 124, 130, 140, 150, 158, 223, 234, 246, 257, 268, 281])
      tree(t, river(t) - cycle(t) - 4.4)
    for (const t of [180, 201]) tree(t, 24)
    for (const t of [68, 83, 97]) tree(t, river(t) - cycle(t) + 4.5)
    for (const t of [32, 55, 64, 88, 166, 214, 257, 272]) tree(t, 11.2)
    for (const t of [169, 213, 234, 255]) tree(t, 17.6)
    for (const [a, b, u] of [
      [17, 32, 5.9],
      [48, 62, 6.1],
      [99, 121, 6.25],
      [140, 158, 6.25],
      [231, 250, 6.4],
      [262, 281, 6.4],
      [177, 188, 23.4],
      [194, 205, 23.4],
      [64, 68, 8],
      [83, 86, 8],
    ]) {
      band(river, a, b, -u - 0.64, -u + 0.64, -0.59, 0x50713e, 0, 0.25)
      for (let j = 0; j < (b - a) * 2; j++) {
        const t = a + 0.5 * j,
          x = river(t) - u + 0.32 * Math.sin(t * 11),
          h = 0.04 + 0.19 * Math.cos(j * 4)
        for (let i = 0; i < 5; i++) {
          const dx = 0.47 * Math.cos(t + i),
            dt = 0.45 * Math.sin(t + i)
          m.indices.push(
            vertex([x - dt * 0.35, t + dx * 0.35, -0.6], 0x365433),
            vertex([x + dt * 0.35, t - dx * 0.35, -0.6], 0x4a7838),
            vertex([x + dx, t + dt, h], i % 2 ? 0xa4b850 : 0x699247),
          )
        }
        quad(
          [
            [x - 0.14, t, h],
            [x, t - 0.13, h + 0.16],
            [x + 0.14, t, h],
            [x, t + 0.13, h + 0.14],
          ],
          [0xffd16d, 0xe67958, 0xaa8cc5, milk][Math.floor(j / 6) % 4],
        )
      }
    }
  }
  paths()
  plaza(75, 6.75, 8, 10, 12.5)
  plaza(191, 11.3, 10, 28, 22.9)
  plaza(300, 7.6, 6, 8, 11.7)
  furniture()
  mural()
  plant()
  // Spray arcs are visible, not solid.
  const end = m.indices.length
  sprays()
  const packed = m.pack()
  packed.walkIndex = packed.index.subarray(0, end)
  return packed
}
