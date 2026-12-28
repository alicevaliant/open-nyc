import earcut from 'earcut'
import { Batch } from './tiles.js'
import ways from './snug.json' with { type: 'json' }

// Snug Harbor, New York Chinese Scholar's Garden. Coordinates in metres on
// the pavilion axes. snug.json: clipped way centerlines and rings projected
// from © OpenStreetMap contributors (ODbL), https://www.openstreetmap.org/way/55576393
// Pavilions, rockery and plantings interpreted from the campus description:
// https://snug-harbor.org/things-to-do/outdoor-exploration/chinese-scholars-garden/
const c = Math.cos(-0.164),
  s = Math.sin(-0.164),
  garden = ways[55576393]
const slate = 0x424952,
  tile = 0x5a6471,
  stone = 0xb0ada1,
  paper = 0xfff6db,
  timber = 0x75392a,
  walnut = 0x4a2920,
  gold = 0xe7af54,
  jade = 0x386658

export function inSnug(x, z) {
  if (x < -8523 || x > -8425 || z < 7909 || z > 8062) return false
  const u = (x + 8470) * c + (z - 7980) * s,
    v = (z - 7980) * c - (x + 8470) * s
  let inside = false,
    [a, b] = garden.at(-1)
  for (const [p, q] of garden) {
    if (q > v !== b > v && u < ((a - p) * (v - q)) / (b - q) + p) inside = !inside
    a = p
    b = q
  }
  return inside
}

function lerp([x, z], [X, Z], f) {
  return [x + (X - x) * f, z + (Z - z) * f]
}
function line([x, z], [X, Z]) {
  const d = Math.hypot(X - x, Z - z),
    u = (X - x) / d,
    v = (Z - z) / d
  return { d, p: (t, w = 0) => [x + t * u - w * v, z + t * v + w * u] }
}
function each(path, f) {
  for (let i = 1; i < path.length; i++) f(path[i - 1], path[i])
}

export function snug() {
  const m = new Batch()
  let seed = 8261
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const vtx = ([x, z], h, color, light = 1, kind = 0) =>
    m.vertex(-8470 + x * c - z * s, h - 0.78, 7980 + x * s + z * c, color, light, kind)
  function face(points, h, color, light, kind) {
    m.quad(...points.map((p, i) => vtx(p, Array.isArray(h) ? h[i] : h, color, light, kind)))
  }
  function polygon(ring, h, color, kind) {
    const start = m.pos.length / 3
    for (const p of ring) vtx(p, h, color, 1, kind)
    for (const i of earcut(ring.flat())) m.indices.push(start + i)
  }
  function rect(x, z, w, d) {
    return [
      [x - w / 2, z - d / 2],
      [x + w / 2, z - d / 2],
      [x + w / 2, z + d / 2],
      [x - w / 2, z + d / 2],
    ]
  }
  function block(r, lo, hi, color, kind) {
    face(r, hi, color, 1.06, kind)
    for (let i = 0; i < 4; i++) {
      const a = r[i],
        b = r[(i + 1) % 4]
      face([a, b, b, a], [lo, lo, hi, hi], color, [0.81, 0.72, 0.98, 1][i], kind)
    }
  }
  function box(x, z, w, d, lo, hi, color, kind) {
    block(rect(x, z, w, d), lo, hi, color, kind)
  }
  function beam(a, b, w, lo, hi, color) {
    const { d, p } = line(a, b),
      r = w / 2
    block([p(0, -r), p(d, -r), p(d, r), p(0, r)], lo, hi, color)
  }
  // Joined offsets keep switchbacks clear of overlapping paving and cracks.
  function path(points, w, h, chips = false) {
    const sides = points.map((a, i) => {
      const prev = points[i - 1],
        next = points[i + 1]
      const normal = (b, c) => {
        const { d } = line(b, c)
        return [(b[1] - c[1]) / d, (c[0] - b[0]) / d]
      }
      const [x, z] = prev ? normal(prev, a) : normal(a, next),
        [X, Z] = next ? normal(a, next) : [x, z]
      const k = w / 2 / (1 + x * X + z * Z)
      return [1, -1].map((t) => [a[0] + (x + X) * k * t, a[1] + (z + Z) * k * t])
    })
    each(sides, ([a, b], [A, B]) => {
      const strip = (u, v) => [lerp(a, b, u), lerp(a, b, v), lerp(A, B, v), lerp(A, B, u)]
      face(strip(0, 1), h, chips ? 0xbcb7a9 : 0xd1b894, 1, chips ? -8 : -9)
      if (chips) {
        for (const j of [0.02, 0.93]) face(strip(j, j + 0.05), h + 0.012, slate)
        const n = Math.ceil(line(a, A).d / 0.7)
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5) / n
          face(
            [lerp(a, A, t), lerp(b, B, t), lerp(b, B, t + 0.045 / n), lerp(a, A, t + 0.045 / n)],
            h + 0.01,
            0x7f7971,
          )
        }
      }
    })
  }
  polygon(garden, -0.31, 0x809f4e, 8)
  const routes = [78336471, 78336627, 78336638, 112731875, 923507261, 923507262, 923507263, 923507264]
  routes.forEach((id, i) => path(ways[id], 2.13, 0.003 * i, id === 112731875))
  for (const id of [923507265, 923507266, 923507268]) polygon(ways[id], -0.19, 0x5f9b9b, 3)
  for (const id of [923507267, 923507269, 923507270]) {
    const [a, b] = ways[id],
      { p, d } = line(a, b)
    face([p(-0.35, -0.4), p(d + 0.35, -0.4), p(d + 0.35, 0.4), p(-0.35, 0.4)], -0.18, 0x5f9b9b, 1, 3)
  }
  // Walk from Cottage E down the bamboo allée into a pebbled forecourt.
  path(
    [
      [5.2, -2.7],
      [5.2, 1.6],
      [-0.65, 1.6],
      [-0.65, 7],
    ],
    2,
    0.042,
    true,
  )
  path(
    [
      [-18, -8.9],
      [-17, -4.4],
      [-17, -0.5],
    ],
    1.9,
    0.05,
    true,
  )
  polygon(
    [
      [-8.1, 4.8],
      [-1, 4.8],
      [7.3, 4.6],
      [7.3, 12.2],
      [4.7, 12.2],
      [5.6, 30.4],
      [-1.2, 30.4],
      [-1.2, 43],
      [-7.5, 43],
      [-7.5, 29.7],
      [-11.8, 28.3],
      [-11.1, 21],
      [-13.5, 14.5],
      [-13.7, 9.7],
      [-10, 8],
      [-13.5, 6.4],
      [-13.3, 2],
      [-10, 4.2],
    ],
    0.065,
    0xbcb2a1,
    -1,
  )
  path(
    [
      [-0.7, 11],
      [-0.8, 16.4],
      [-9.3, 16.4],
      [-9.3, 26.3],
    ],
    2,
    0.085,
    true,
  )
  path(
    [
      [-5.6, 28],
      [-5.6, 41.5],
      [-10, 41.5],
    ],
    2,
    0.09,
    true,
  )
  for (const id of [1214227360, 1214227363, 1214227361]) path(ways[id], 1.85, 0.07, true)
  for (const id of [1214227359, 1214227362, 1214227364]) {
    const pts = ways[id],
      [a] = pts,
      b = pts.at(-1),
      { d, p } = line(a, b)
    beam(p(-0.3), p(d + 0.3), 1.85, -0.14, 0.19, stone)
    for (const i of [-0.89, 0.89]) beam(p(-0.2, i), p(d + 0.2, i), 0.13, 0.18, 0.31, slate)
  }

  // Wall follows way 923507271, offset on the west to clear the narrow
  // inner gallery. Keep a low plinth so walkSurface sees solid wall sections.
  function wall(a, b, h = 2.93) {
    const { d, p } = line(a, b)
    beam(p(-0.05), p(d + 0.05), 0.36, -0.34, 0.59, 0x807e78)
    beam(p(-0.04), p(d + 0.04), 0.31, 0.58, h, paper)
    beam(p(-0.1), p(d + 0.1), 0.53, h, h + 0.14, slate)
    beam(p(-0.08), p(d + 0.08), 0.22, h + 0.14, h + 0.26, tile)
  }
  function gate(x, z) {
    // Ring ends at ground level; the opening is cut through both faces.
    const sweep = 2.63,
      n = 30,
      R = 1.39,
      H = 0.08 - R * Math.cos(sweep)
    const arc = (i, r = R) => {
      const a = sweep * ((2 * i) / n - 1)
      return [x + r * Math.sin(a), H + r * Math.cos(a)]
    }
    for (const side of [-1, 1]) {
      const outline = [
        [x - 1.8, 0.08],
        [x - 1.8, 3.22],
        [x + 1.8, 3.22],
        [x + 1.8, 0.08],
      ]
      for (let i = n; i >= 0; i--) outline.push(arc(i))
      const start = m.pos.length / 3
      for (const [a, y] of outline) vtx([a, z + side * 0.15], y, paper, side === 1 ? 1 : 0.84)
      for (const i of earcut(outline.flat())) m.indices.push(start + i)
      for (let i = 0; i < n; i++) {
        const edge = [arc(i), arc(i + 1), arc(i + 1, R + 0.18), arc(i, R + 0.18)]
        face(
          edge.map(([a]) => [a, z + side * 0.168]),
          edge.map(([, y]) => y),
          i % 2 ? tile : slate,
        )
      }
      box(x + side * 1.57, z, 0.47, 0.33, -0.31, 0.64, slate)
    }
    for (let i = 0; i < n; i++) {
      const [a, y] = arc(i),
        [b, h] = arc(i + 1)
      face(
        [
          [a, z - 0.17],
          [a, z + 0.17],
          [b, z + 0.17],
          [b, z - 0.17],
        ],
        [y, y, h, h],
        tile,
      )
    }
    box(x, z, 3.85, 0.61, 3.21, 3.39, slate)
    box(x, z, 4, 0.22, 3.39, 3.55, tile)
    box(x, z, 2.8, 0.6, -0.32, 0.11, stone)
  }
  gate(-17, -4.2)
  gate(-0.7, 5)
  gate(-9.8, 43.3)
  each(
    [
      [-11.6, 43.3],
      [-24.7, 43.4],
      [-23.4, 35],
      [-23.7, 31],
      [-25, 29],
      [-24, 24],
      [-22.7, 21.3],
      [-22, 16.6],
      [-31.1, 16],
      [-33, 13],
      [-34, 8],
      [-34.4, 4],
      [-33, 1],
      [-29.8, 0.3],
      [-24, -0.2],
      [-21.7, -2.2],
      [-18.8, -4.2],
    ],
    wall,
  )
  each(
    [
      [-15.2, -4.2],
      [-13.1, -2.1],
      [-12.1, 1.8],
      [-9.8, 4.4],
      [-7.7, 5],
      [-2.5, 5],
    ],
    wall,
  )
  each(
    [
      [1.1, 5],
      [6.6, 5],
      [6.6, 11.9],
      [4.2, 11.9],
      [5.2, 30],
      [3.4, 30],
    ],
    wall,
  )
  each(
    [
      [-1.4, 30.4],
      [-1.3, 43.3],
      [-8, 43.3],
    ],
    wall,
  )

  // Tiled hipped roofs: sculpt each side in three runs between a narrow
  // ridge and a swept eave, with raised corners, alternating tile courses
  // and a deep fascia. All heights are relative to the paving datum.
  function roof(x, z, w, d, lo, rise) {
    const eave = rect(x, z, w, d),
      ridge = rect(x, z, w * 0.48, 0.18)
    box(x, z, w * 0.48, 0.18, lo + rise - 0.06, lo + rise + 0.16, slate)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4,
        n = Math.ceil(line(eave[i], eave[j]).d / 0.34)
      const point = (t, f) => lerp(lerp(ridge[i], ridge[j], t), lerp(eave[i], eave[j], t), f)
      const height = (t, f) => lo + rise * (1 - f) ** 1.78 + 0.55 * f * f * (2 * t - 1) ** 6
      for (let k = 0; k < n; k++) {
        const a = k / n,
          b = (k + 1) / n
        for (const f of [0, 1 / 3, 2 / 3]) {
          const g = f + 1 / 3
          face(
            [point(a, f), point(b, f), point(b, g), point(a, g)],
            [height(a, f), height(b, f), height(b, g), height(a, g)],
            k % 2 ? tile : slate,
            [0.9, 0.83, 1.09, 0.98][i],
          )
        }
        const A = point(a, 1),
          B = point(b, 1),
          h = height(a, 1),
          H = height(b, 1)
        face([A, B, B, A], [h, H, H - 0.18, h - 0.18], k % 2 ? slate : 0x363c43)
      }
      const [u, v] = eave[i],
        [a, b] = ridge[i]
      box(u, v, 0.12, 0.12, lo + 0.36, lo + 0.75, tile)
      box(a, b, 0.14, 0.14, lo + rise, lo + rise + 0.31, tile)
    }
  }
  const hanging = []
  function lantern(x, z, y) {
    box(x, z, 0.05, 0.05, y + 0.2, y + 0.67, walnut)
    box(x, z, 0.36, 0.36, y - 0.24, y + 0.24, 0xffb65a, 9)
    for (const i of [-1, 1]) {
      box(x, z, 0.4, 0.4, y + i * 0.26 - 0.04, y + i * 0.26 + 0.04, timber)
      for (const j of [-1, 1]) box(x + 0.17 * i, z + 0.17 * j, 0.04, 0.04, y - 0.26, y + 0.26, timber)
    }
    box(x, z, 0.04, 0.04, y - 0.39, y - 0.3, gold)
  }
  function screen(x, z, w, h) {
    box(x, z, w, 0.13, 0.12, 0.86, timber)
    for (const i of [0, 0.45, 0.84, 1.22]) box(x, z, w, 0.12, 0.86 + i, 0.91 + i, timber)
    const n = Math.floor(w / 0.3)
    for (let i = 0; i <= n; i++) box(x - w / 2 + (w * i) / n, z, 0.042, 0.1, 0.9, 2.1, timber)
    box(x, z, w, 0.14, 2.1, h - 0.2, walnut)
  }
  function hall(x, z, w, d, h, rise, panels = false) {
    box(x, z, w + 0.15, d + 0.15, -0.34, 0.205, stone)
    box(x, z, w - 0.3, d - 0.3, 0.205, 0.23, 0xd7c7ab)
    for (const i of [-1, 1]) {
      const u = x + i * (w / 2 - 0.32),
        v = z + i * (d / 2 - 0.32)
      box(x, v, w + 0.35, 0.24, h - 0.39, h, timber)
      box(u, z, 0.23, d + 0.35, h - 0.4, h, timber)
      box(x, v, w + 0.49, 0.27, h - 0.34, h - 0.29, gold)
      for (const j of [-1, 1]) {
        const p = z + j * (d / 2 - 0.32)
        box(u, p, 0.46, 0.46, 0.2, 0.68, slate)
        box(u, p, 0.29, 0.29, 0.68, h, timber)
        box(u, p, 0.54, 0.5, h - 0.58, h - 0.43, walnut)
        box(u, p, 0.84, 0.81, h - 0.43, h - 0.29, jade)
      }
      if (panels) {
        const span = (w - 3) / 2
        screen(x + i * (1.14 + span / 2), z + (d / 2 - 0.32), span, h)
        screen(x + i * (1.14 + span / 2), z - (d / 2 - 0.32), span, h)
      }
      hanging.push([u - i * 0.65, z + d / 2 + 0.21, h - 0.48])
    }
    roof(x, z, w + 1.65, d + 1.65, h, rise)
  }
  // Measured footprints 244177368/9 and 244177371; quiet reading room,
  // open gallery, and the taller two-tier hall looking out over the pond.
  hall(3.8, 8.4, 5.2, 6.6, 3.15, 1.15)
  hall(-5, 8.7, 5.1, 7, 3.45, 1.7, true)
  hall(-1.8, 24.8, 9.5, 10.65, 3.8, 1.55, true)
  box(-1.8, 24.8, 6, 6.4, 4.08, 5.75, walnut)
  for (const i of [-1, 1])
    for (let j = -4; j <= 4; j++) {
      box(-1.8 + j * 0.59, 24.8 + i * 3.21, 0.44, 0.08, 4.85, 5.58, 0x9fbbaf)
      box(-1.8 + i * 3.01, 24.8 + j * 0.65, 0.08, 0.48, 4.85, 5.58, 0x9fbbaf)
    }
  roof(-1.8, 24.8, 8.1, 8.3, 5.9, 1.54)
  hall(-36.7, -28.6, 4.4, 4.45, 3, 1.9)
  path(
    [
      [-36.7, -28.6],
      [-34.8, -24.9],
      [-33, -25],
    ],
    1.8,
    0.04,
  )
  // Covered galleries on the southern and far western walks.
  hall(-16.4, 41.35, 6.7, 2.8, 2.98, 1.18)
  hall(-26.1, 14.58, 6, 2.95, 3, 1.02)
  hall(-17.5, -0.53, 4.6, 3.4, 3.05, 1.66)
  hall(-3.1, 36.7, 3.9, 4.2, 3.1, 1.76)

  // Wedding marquee (923507259), service wing and western washroom.
  box(23.85, -26.5, 12.75, 33.7, -0.32, 0.04, stone)
  for (const i of [-1, 1]) {
    const x = 23.85 + i * 6.42
    for (let j = 0; j <= 11; j++) {
      const z = -43.55 + j * 3.1
      box(x, z, 0.14, 0.14, 0.03, 3.6, paper)
      if (j === 11) continue
      const a = [x, z],
        b = [x, z + 3.1]
      face(
        [a, b, [23.85, z + 3.1], [23.85, z]],
        [3.51, 3.51, 5.72, 5.72],
        j % 2 ? paper : 0xf2e7ce,
        i < 0 ? 1 : 0.85,
      )
      face([a, b, b, a], [3.1, 3.1, 3.51, 3.51], paper)
      for (const t of [0, 3.1])
        face(
          [
            [x, z + t],
            [x, z + t],
            [x, z + 1.55],
            [x, z + t * 0.75 + 0.39],
          ],
          [0.04, 3.15, 3.15, 1.1],
          0xe4d8c8,
        )
    }
  }
  for (const [x, z, w, d] of [
    [14.5, -41.95, 5.7, 5.65],
    [28.4, -47.95, 6.8, 8.72],
  ]) {
    box(x, z, w, d, -0.32, 0.7, stone)
    box(x, z, w, d, 0.7, 3.1, paper)
    box(x, z, w + 0.46, d + 0.46, 3.1, 3.34, slate)
    for (const i of [-1, 1]) box(x + w * i * 0.21, z + d / 2, 1.2, 0.12, -0.24, 2.35, jade)
  }
  for (const [x, z] of [
    [5.1, -63],
    [32.4, 2.9],
    [-43, -10.8],
    [-48, 47.8],
  ]) {
    const dx = x === 5.1 ? 1.47 : 0,
      dz = dx ? 0 : 1.84
    for (const i of [-1, 1]) {
      box(x + i * dx, z + i * dz, 0.38, 0.38, -0.34, 0.65, slate)
      box(x + i * dx, z + i * dz, 0.24, 0.24, 0.65, 3.14, timber)
      hanging.push([x + i * dx + 0.32, z + i * dz + 0.25, 2.55])
    }
    box(x, z, dx * 2 + 0.7, dz * 2 + 0.7, 3, 3.23, walnut)
  }
  function bench(x, z) {
    for (const dx of [-0.82, 0.82]) box(x + dx, z, 0.21, 0.45, -0.32, 0.46, slate)
    for (const dz of [-0.18, 0, 0.18]) box(x, z + dz, 2.1, 0.16, 0.46, 0.55, timber)
  }
  for (const p of [
    [2.8, -44],
    [2.8, -24],
    [-3, 14],
    [-14, 46.2],
    [-34, 36],
    [-36.6, -29.9],
    [-15, 42.54],
    [-24, 13.04],
  ])
    bench(...p)
  // Small stone stools around tea tables.
  for (const x of [-1.8, 3.8]) {
    const z = x < 0 ? 24.8 : 8.4
    for (const i of [-1, 1]) box(x + i * 1.18, z, 0.51, 0.51, 0.22, 0.7, slate)
    box(x, z, 0.55, 0.55, 0.22, 0.94, slate)
    box(x, z, 1.4, 1.2, 0.94, 1.03, stone)
  }

  // Low-poly clusters with irregular individually lit facets. Rings share
  // vertices so the planted edges do not dominate the district buffers.
  function mound(x, z, y, r, h, color, n = 6) {
    const top = vtx([x + r * (random() - 0.5), z], y + h, color, 1.12)
    const lo = [],
      mid = []
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.22) * 2 * Math.PI) / n,
        dx = Math.cos(a) * r,
        dz = Math.sin(a) * 0.79 * r,
        k = 0.74 + random() * 0.41
      lo.push(vtx([x + dx * 0.89, z + dz * 0.89], y, color, 0.61))
      mid.push(
        vtx(
          [x + dx * k, z + dz * k],
          y + h * (0.39 + 0.46 * random()),
          color,
          0.91 - 0.17 * Math.cos(a + 0.4),
        ),
      )
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      m.quad(lo[i], lo[j], mid[j], mid[i])
      m.indices.push(mid[i], mid[j], top)
    }
  }
  const rocks = [0x8e8e87, 0x7f8076, 0x626763, 0x90998a]
  for (const id of [923507265, 923507266, 923507268]) {
    const pts = ways[id]
    each([...pts, pts[0]], (a, b) => {
      const n = Math.ceil(line(a, b).d / 1.12)
      for (let i = 0; i < n; i++) {
        const [x, z] = lerp(a, b, i / n)
        if (Math.abs(x + 22) < 1.7 && Math.abs(z - 23) < 3.2) continue
        mound(x, z, -0.32, 0.38 + random() * 0.56, 0.36 + random() * 0.44, rocks[i % 4], 5)
      }
    })
  }
  // Tall scholar's stone: fissures between tapering shafts, perched cap
  // stones, and a narrow stepped cascade into the middle pool.
  for (const [x, z, h] of [
    [-13, 14, 4.57],
    [-13.5, 11.5, 2.7],
    [-11.7, 13.8, 2.3],
    [-16, 18, 3.2],
    [-34, 5.8, 2.25],
    [-25, 5.4, 1.52],
    [-18.5, 30.6, 2.6],
    [-19.5, 37.6, 2.25],
  ]) {
    for (let j = 0; j < 6; j++) {
      const t = (j / 6) * Math.PI * 2
      mound(
        x + Math.sin(t) * 0.83,
        z + Math.cos(t) * 0.83,
        -0.31,
        0.58 + random() * 0.35,
        (0.47 + 0.56 * random()) * h,
        rocks[j % 4],
      )
    }
    mound(x, z, -0.31, 1.06, h, slate)
    mound(x + 0.26, z, h * 0.72, 0.91, h * 0.28, rocks[0])
    mound(x + 0.13, z, h * 0.93, 0.6, 0.22, 0x788138)
  }
  for (let i = 0; i < 7; i++) {
    const x = -15.37 + i * 0.156
    face(
      [
        [x, 17.1],
        [x + 0.128, 17.1],
        [x + 0.17, 16],
        [x + 0.02, 16],
      ],
      [1.73, 1.73, -0.19, -0.19],
      i % 2 ? 0x86bfc9 : 0xd7f2ec,
    )
    face(rect(x, 16, 0.26, 0.56 + random() * 0.48), -0.161, 0xe1ede9)
  }
  for (const [x, z] of [
    [-12, 33],
    [-14, 35],
    [-13, 34],
    [-16, 35.4],
    [-17, 32],
    [-20.5, 6],
    [-16.3, 7.5],
    [-17, 5.8],
    [-30, 19.4],
    [-25, 24],
    [-14.7, 25],
  ]) {
    const t = random() * Math.PI * 2,
      p = (u, v) => [x + u * Math.cos(t) - v * Math.sin(t), z + u * Math.sin(t) + v * Math.cos(t)]
    face([p(-0.31, 0), p(0.04, 0.102), p(0.27, 0), p(0.06, -0.106)], -0.15, 0xe77734)
    face([p(-0.4, -0.112), p(-0.3, 0), p(-0.4, 0.112), p(-0.17, 0)], -0.143, paper)
    face([p(0.04, 0.09), p(0.19, 0.032), p(0.11, -0.08), p(0.02, -0.08)], -0.136, paper)
  }

  const pine = 0x447350,
    maple = 0xb74935
  const roots = []
  function tree(x, z, h, color = pine) {
    // Retain the red maples and low, cloud-pruned specimens in the courts.
    if (color === pine && h >= 6) {
      roots.push([x, z])
      m.tree(-8470 + x * c - z * s, -1.1, 7980 + x * s + z * c, h + 0.32)
      return
    }
    box(x, z, 0.38, 0.38, -0.32, 0.59, 0x665947)
    box(x, z, 0.28, 0.28, 0.59, h * 0.8, 0x6b5040)
    for (let i = 0; i < 3; i++) {
      const t = i * 2.6 + x
      const u = x + Math.sin(t) * h * 0.14,
        v = z + Math.cos(t) * h * 0.14
      const y = h * (0.53 + i * 0.125)
      face(
        [
          [x - 0.09, z],
          [x + 0.09, z],
          [u + 0.07, v],
          [u - 0.07, v],
        ],
        [y - 1.3, y - 1.3, y + 0.3, y + 0.3],
        0x654735,
      )
      mound(u, v, y, h * (0.32 - 0.053 * i), h * 0.28, color)
    }
  }
  for (const [x, z, h, color] of [
    [-38, -48, 10],
    [-26, -55, 11],
    [-22, -47, 8, maple],
    [-31, -35, 7],
    [-37, -38, 8],
    [-30, -22, 6],
    [-14, -26, 10],
    [-4, -28, 8],
    [-7, -45, 7],
    [-1, -20, 8, maple],
    [-37, -6, 6],
    [-24, -17, 8],
    [12, -22, 6],
    [10, -59, 9],
    [12, -33, 8, maple],
    [16, -11, 7],
    [21, -4, 5],
    [23, 16, 7],
    [14, 18, 8],
    [12, 7, 5, maple],
    [28, 35, 11],
    [23, 49, 9],
    [12, 51, 12],
    [4, 56, 8],
    [4, 36, 8],
    [-6, 48, 8, maple],
    [-14, 60, 9],
    [-31, 55, 9],
    [-41, 43, 9],
    [-35, 37, 11],
    [-42, 29, 7],
    [-4, 1.7, 4.3, maple],
    [-25.7, 11.6, 3.5],
    [-29, 7, 4],
    [-18, 12, 4, maple],
    [-22.2, 3.8, 3.4],
    [-10.7, 23.6, 4],
    [-3.7, 33.2, 4.9, maple],
    [-20.4, 33.9, 4.1],
    [-25, 36, 5],
    [1.8, 16.7, 5.6],
  ])
    tree(x, z, h, color)
  // Jointed thin green culms and sprays framing the approach. Keep an
  // opening at the north gate through the mapped bamboo grove 1214227365.
  function bamboo(x, z) {
    const h = 2.7 + random() * 3.2
    face(
      [
        [x - 0.05, z],
        [x + 0.05, z],
        [x + 0.13, z + 0.15],
        [x + 0.07, z + 0.15],
      ],
      [-0.31, -0.31, h, h],
      0x859342,
    )
    for (let i = 0; i < 4; i++) {
      const y = h - i * 0.41,
        t = x + i * 2.5,
        u = x + 0.76 * Math.cos(t),
        v = z + 0.65 * Math.sin(t)
      face(
        [
          [x, z],
          [u, v],
          [u - 0.2, v - 0.2],
          [x + 0.08, z + 0.1],
        ],
        [y - 0.1, y + 0.34, y + 0.6, y + 0.17],
        i % 2 ? 0x3e7032 : 0x688c43,
      )
    }
  }
  for (let i = 0; i < 34; i++) {
    const z = -49 + i * 1.28
    bamboo(3 - random(), z)
    bamboo(7.3 + random(), z + 0.7)
    const x = -30 + random() * 21
    if (Math.abs(x + 17) > 2) {
      bamboo(x, -11.9 + random())
      bamboo(x, -5.6 + random())
    }
  }
  for (const [x, z] of [
    [1, -14],
    [8, -28],
    [-21, -17],
    [-7.3, 18],
    [-9, 31],
    [9, 12],
    [-13, 45],
    [-33, 27],
    [-39, -26],
    [-30.4, 11],
  ]) {
    for (let i = 0; i < 5; i++) {
      const u = x + random() * 1.1,
        v = z + random() * 1.2,
        h = 0.45 + random() * 0.38
      mound(u, v, -0.31, 0.5, h + 0.24, i % 2 ? 0x527a43 : 0x76932f, 5)
      face(rect(u, v, 0.29, 0.3), h, i % 2 ? 0xe78889 : 0xf9ceaf)
    }
  }

  // Shadowed lattice panels spanning the eastern return of the court.
  for (const z of [17, 21, 25, 28]) {
    const x = 4.2 + (z - 11.9) / 18
    box(x - 0.27, z, 0.11, 1.7, 0.93, 2.26, slate)
    for (let i = -2; i <= 2; i++) {
      box(x - 0.35, z + i * 0.33, 0.06, 0.047, 0.93, 2.26, stone)
      box(x - 0.36, z, 0.05, 1.7, 1.58 + i * 0.3, 1.62 + i * 0.3, stone)
    }
  }
  // Pebble rosette at the turn between the north and west galleries.
  const polar = (r, t) => [-7.2 + r * Math.cos(t), 16.4 + r * Math.sin(t)]
  for (let i = 0; i < 32; i++) {
    const a = (Math.PI * i) / 16,
      b = (Math.PI * (i + 1)) / 16
    face([polar(1.22, a), polar(1.22, b), polar(1.45, b), polar(1.45, a)], 0.118, i % 2 ? slate : paper)
    face(
      [polar(0.19, a), polar(1.17, (a + b) / 2), polar(0.19, b), polar(0.12, (a + b) / 2)],
      0.12,
      i % 4 ? stone : walnut,
    )
  }
  for (const [x, z, h, color] of [
    [-24.5, 18.9, 6.2, maple],
    [-26, 3.8, 5.8],
    [-28, 8.7, 4.4],
    [-29, 25, 7.4],
    [-24, 40, 6.6],
    [-22, 10.7, 6.1],
    [-6, 3.1, 6.3],
    [-18, -17, 9.2],
    [9, 26, 11],
  ])
    tree(x, z, h, color)
  for (const [x, z] of [
    [-16.8, 37],
    [-14.4, 38.4],
    [-9.2, 31.8],
    [-16.4, 23.6],
    [-25.4, 27.6],
    [-18, 6.7],
  ]) {
    for (let i = 0; i < 6; i++) {
      const p = x + Math.cos(3 * i) * i * 0.146,
        q = z + Math.sin(3 * i) * i * 0.146
      face(
        [
          [p - 0.25, q],
          [p - 0.1, q + 0.19],
          [p + 0.22, q + 0.07],
          [p, q - 0.15],
        ],
        -0.152 + i * 0.006,
        i % 2 ? 0x568653 : 0x8fa956,
      )
      if (i % 3 === 0) face(rect(p, q, 0.19, 0.15), [-0.108, -0.061, -0.075, -0.02], 0xffd6c6)
    }
  }

  // Include solid trunk caps only for walking; hanging lanterns only for drawing.
  const end = m.indices.length
  for (const [x, z] of roots) face(rect(x, z, 0.38, 0.38), 0.59, 0x665947)
  const walkIndex = new Uint32Array(m.indices)
  m.indices.length = end
  for (const p of hanging) lantern(...p)
  return { ...m.pack(), walkIndex }
}
