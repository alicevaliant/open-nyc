import { Batch } from './tiles.js'

// OpenFreeMap 14/4825/6163. Coordinates in metres along the short (+u east)
// and long (+v south) sides of the Audubon Center. Heights are illustrative:
// the plane of 214405193 is y=0 and the paths in the same tile are at -0.9.
// Architectural references: NYC LPC LP-0004, Prospect Park Handbook pl. 34
// and commons.wikimedia.org/wiki/File:Prospect_Park_boathouse_(61446p).jpg
const angle = Math.atan2(3.62, 31),
  c = Math.cos(angle),
  s = Math.sin(angle)
const paving = 0xc5b7a4,
  granite = 0xb4a89a,
  base = 0x968675,
  stone = 0xeadfca,
  cream = 0xfff1d7,
  reveal = 0xbba78d,
  iron = 0x264841,
  patina = 0x4b806a,
  glass = 0x34515b,
  brass = 0xbc8f4a,
  terra = 0xab4835,
  grade = -0.76,
  terrace = 1.36
const sides = [-1, 1]
export function prospectClearing(x, z) {
  return (x > 3235 && x < 3277 && z > 5882 && z < 5947) || (x > 3198 && x < 3220 && z > 5914 && z < 5955)
}

export function prospect() {
  const m = new Batch()
  // Reuse primitives for the independently aligned bridge and transverse walls.
  function frame(x, z, dx, dz) {
    function vertex([u, v, h], tint, light = 1, kind = 0) {
      return m.vertex(x + dx * u - dz * v, h, z + dz * u + dx * v, tint, light, kind)
    }
    function quad(a, b, d, e, tint, light, kind) {
      m.quad(...[a, b, d, e].map((p) => vertex(p, tint, light, kind)))
    }
    function face(a, b, lo, hi, tint, light = 1) {
      quad([...a, lo], [...b, lo], [...b, hi], [...a, hi], tint, light)
    }
    function box(l, r, a, b, lo, hi, tint) {
      quad([l, a, hi], [l, b, hi], [r, b, hi], [r, a, hi], tint, 1.04)
      face([l, a], [l, b], lo, hi, tint, 0.94)
      face([r, a], [r, b], lo, hi, tint, 0.76)
      face([l, a], [r, a], lo, hi, tint, 0.72)
      face([l, b], [r, b], lo, hi, tint, 0.99)
    }
    function post(u, v, r, y, h, tint) {
      box(u - r, u + r, v - r, v + r, y, h, tint)
    }
    function turn(u, v, n, rows, tint, kind = 0) {
      let prev
      for (const [y, r] of rows) {
        const row = []
        for (let i = 0; i < n; i++) {
          const a = (2 * Math.PI * i) / n
          row.push(
            vertex(
              [u + r * Math.cos(a), v + r * Math.sin(a), y],
              tint,
              0.91 - 0.18 * Math.cos(a + 0.4),
              kind,
            ),
          )
        }
        if (prev)
          for (let i = 0; i < n; i++) {
            const j = (i + 1) % n
            m.quad(prev[i], row[i], row[j], prev[j])
          }
        prev = row
      }
    }
    return { vertex, quad, box, face, post, turn }
  }
  const hall = frame(3258.9, 5911.9, c, s),
    { box, face, post, quad, turn } = hall
  const end = frame(3258.9, 5911.9, s, -c)

  // The tall lights have arched heads with two concentric mouldings and a
  // radiating fan. Leave the central mullion clear for a brass door pull.
  function arch(wall, u, v, d) {
    const p = (x, h, y) => [u + d * x, v + y, h]
    const panel = (x, y, Y, lo, hi, tint) =>
      wall.face([u + d * x, v + y], [u + d * x, v + Y], lo, hi, tint)
    panel(0.02, -1.21, 1.21, terrace, 4.24, reveal)
    panel(0.04, -1.1, 1.1, terrace, 4.22, glass)
    for (let j = -3; j <= 3; j++) panel(0.065, j * 0.36 - 0.028, j * 0.36 + 0.028, terrace, 4.21, stone)
    for (const h of [1.58, 2.16, 3, 3.72, 4.16])
      panel(0.073, -1.1, 1.1, h, h + (h > 4 ? 0.11 : 0.04), stone)
    for (const side of sides) {
      panel(0.09, side * 1.12, side * 1.23, terrace, 4.26, cream)
      panel(0.086, side * 0.08, side * 0.11, 2.22, 2.58, brass)
    }
    const point = (x, r, t) => p(x, 4.23 + r * Math.sin(t), r * Math.cos(t))
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * i) / 12,
        b = (Math.PI * (i + 1)) / 12
      const arc = (x, r, R, tint, start = a, stop = b) =>
        wall.quad(point(x, r, start), point(x, r, stop), point(x, R, stop), point(x, R, start), tint)
      arc(0.04, 0.025, 1.25, glass)
      arc(0.06, 0.62, 0.67, stone)
      arc(0.07, 1.04, 1.27, reveal)
      arc(0.09, 1.06, 1.16, cream)
      if (i % 2 === 1) arc(0.08, 0.04, 1.06, cream, a - 0.026, a + 0.026)
    }
    panel(0.12, -0.1, 0.1, 5.35, 5.57, cream)
  }

  // Balusters in silhouette, punctuated by larger masonry piers.
  function parapet(wall, x, a, b, y, count) {
    wall.box(x - 0.17, x + 0.17, a, b, y, y + 0.12, stone)
    wall.box(x - 0.2, x + 0.2, a, b, y + 0.82, y + 0.96, cream)
    const span = Math.abs(b - a) / count
    for (let i = 0; i <= count; i++)
      wall.post(x, a + Math.sign(b - a) * i * span, 0.21, y, y + 0.94, stone)
    for (let i = 0; i < count; i++)
      for (let j = 0.38; j < span - 0.2; j += 0.245) {
        const v = a + Math.sign(b - a) * (i * span + j)
        wall.face([x, v - 0.043], [x, v + 0.043], y + 0.1, y + 0.84, stone, 0.87)
        wall.quad(
          [x, v - 0.04, y + 0.19],
          [x, v - 0.088, y + 0.36],
          [x, v + 0.088, y + 0.36],
          [x, v + 0.04, y + 0.19],
          stone,
        )
        wall.quad(
          [x, v - 0.088, y + 0.36],
          [x, v - 0.04, y + 0.62],
          [x, v + 0.04, y + 0.62],
          [x, v + 0.088, y + 0.36],
          stone,
        )
      }
  }
  function window(wall, u, v, d) {
    function pane(x, a, b, l, h, tint) {
      wall.face([u + x * d, v + a], [u + x * d, v + b], l, h, tint)
    }
    pane(0.02, -0.61, 0.61, 7.13, 9.82, reveal)
    pane(0.045, -0.51, 0.51, 7.23, 9.72, glass)
    for (const y of [7.34, 8.05, 8.75, 9.43]) pane(0.065, -0.51, 0.51, y, y + 0.055, stone)
    for (const z of [-0.5, 0, 0.5]) pane(0.075, z - 0.025, z + 0.025, 7.25, 9.72, cream)
    pane(0.11, -0.68, 0.68, 9.8, 9.9, cream)
  }
  function boathouse() {
    // First plinth also supplies a solid low footprint to walkSurface.
    box(-6.16, 6.16, -15.65, 15.65, -1.4, 2.01, stone)
    box(-6.16, 6.16, -15.65, 15.65, 2.01, 5.7, stone)
    for (const side of sides) {
      for (let i = -4; i <= 4; i++) arch(hall, side * 6.16, i * 3.12, side)
      arch(end, side * 15.65, -3.55, side)
      for (const u of [-0.15, 3.15]) {
        end.face([side * 15.68, u - 0.92], [side * 15.68, u + 0.92], 2.15, 4.83, reveal)
        end.face([side * 15.7, u - 0.75], [side * 15.7, u + 0.75], 2.24, 4.68, glass)
        for (const k of [-0.37, 0, 0.37])
          end.face([side * 15.73, u + k - 0.026], [side * 15.73, u + k + 0.026], 2.24, 4.68, stone)
        for (const h of [2.23, 3.05, 3.88, 4.62])
          end.face([side * 15.76, u - 0.76], [side * 15.76, u + 0.76], h, h + 0.05, stone)
      }
      for (const u of [-3.4, 0.15, 3.7]) window(end, side * 11.86, u, side)
      for (let i = -5; i < 5; i++) {
        const v = (i + 0.5) * 3.12,
          x = side * 6.35
        post(x, v, 0.29, terrace, 1.54, reveal)
        turn(
          x,
          v,
          10,
          [
            [1.53, 0.29],
            [1.67, 0.29],
            [1.77, 0.21],
            [5.35, 0.18],
            [5.45, 0.27],
            [5.54, 0.29],
          ],
          cream,
        )
        post(x, v, 0.3, 5.52, 5.71, stone)
      }
      for (let i = -15; i <= 15; i++) {
        const u = side * 6.55,
          v = i * 1.02
        box(u - 0.12, u + 0.12, v - 0.11, v + 0.11, 5.86, 6.28, cream)
        face([side * 6.58, v + 0.24], [side * 6.58, v + 0.81], 5.9, 6.24, reveal)
        face([side * 6.59, v + 0.27], [side * 6.59, v + 0.78], 5.94, 6.21, stone)
      }
      parapet(hall, side * 6.48, -15.73, 15.73, 6.64, 10)
      parapet(end, side * 15.73, -6.31, 6.31, 6.64, 4)
      for (const v of [-10.5, -8.22, -6.86, -4.48, -3.12, -0.68, 0.68, 3.12, 4.48, 6.86, 8.22, 10.5])
        window(hall, side * 4.63, v, side)
    }
    box(-6.57, 6.57, -16, 16, 5.68, 6.37, stone)
    box(-6.7, 6.7, -16.11, 16.11, 5.67, 5.83, cream)
    box(-6.72, 6.72, -16.12, 16.12, 6.33, 6.51, reveal)
    box(-6.85, 6.85, -16.23, 16.23, 6.5, 6.64, cream)
    box(-4.63, 4.63, -11.86, 11.86, 6.64, 10.19, stone)
    box(-4.8, 4.8, -12.04, 12.04, 10.12, 10.33, reveal)
    box(-5.03, 5.03, -12.28, 12.28, 10.32, 10.51, cream)
    // Retractable striped sun canopy, rails and hanging scallops on the west.
    for (let i = 0; i < 96; i++) {
      const v = -9.6 + i * 0.2,
        tint = i % 2 ? cream : iron
      quad([-4.64, v, 9.96], [-6.48, v, 9.47], [-6.48, v + 0.2, 9.47], [-4.64, v + 0.2, 9.96], tint)
      face([-6.48, v], [-6.48, v + 0.2], 9.32, 9.47, tint)
    }
    for (let i = -3; i <= 3; i++) post(-6.41, i * 3.16, 0.026, 7.6, 9.48, iron)
    for (const side of sides) {
      const e = 5.1 * side
      quad(
        [e, -12.4, 10.52],
        [e, 12.4, 10.52],
        [0, 7.3, 12.06],
        [0, -7.3, 12.06],
        terra,
        side < 0 ? 1 : 0.76,
      )
      m.indices.push(
        ...[
          [-5.1, 12.4 * side, 10.52],
          [5.1, 12.4 * side, 10.52],
          [0, 7.3 * side, 12.06],
        ].map((p) => hall.vertex(p, terra, side < 0 ? 0.73 : 1.03)),
      )
      for (let i = -60; i <= 60; i++) {
        const v = i * 0.2,
          t = Math.min(1, (12.4 - Math.abs(v) - 0.04) / 5.1)
        quad(
          [e, v, 10.54],
          [e, v + 0.035, 10.54],
          [e * (1 - t), v + 0.035, 10.54 + t * 1.54],
          [e * (1 - t), v, 10.54 + t * 1.54],
          0xd0764f,
        )
      }
      post(1.3, side * 10.42, 0.43, 10.4, 12.48, stone)
      post(1.3, side * 10.42, 0.5, 12.4, 12.56, cream)
      post(1.3, side * 10.42, 0.33, 12.56, 12.84, reveal)
    }
  }

  // Deck 14209606832 and centerline 596647860. The pale green cast-iron
  // arch and ring ornament follow historicbridges.org/newyork/pplullwaterbridge/.
  function bridge() {
    const a = Math.atan2(7.24, 20.37)
    const span = frame(3208.44, 5934.65, Math.cos(a), -Math.sin(a))
    const edge = 2.93
    const h = (v) => 1.94 - 0.35 * (v / 10.8) ** 2
    const lip = (v) => 1.24 - 1.2 * (v / 10.8) ** 2 - 0.4 * (v / 10.8) ** 8
    for (let i = -12; i < 12; i++) {
      const v = i * 0.9,
        w = v + 0.9,
        y = h(v),
        Y = h(w)
      span.quad([-edge, v, y], [edge, v, y], [edge, w, Y], [-edge, w, Y], 0xb99e80, i % 2 ? 0.98 : 1)
      for (let k = 0; k < 4; k++) {
        const t = k / 4,
          V = v + 0.9 * t,
          H = y + (Y - y) * t + 0.012
        span.quad([-edge, V, H], [edge, V, H], [edge, V + 0.02, H], [-edge, V + 0.02, H], base)
      }
      for (const side of sides) {
        const x = side * edge
        const line = (u, r, s, tint) =>
          span.quad([u, v, y + r], [u, w, Y + r], [u, w, Y + s], [u, v, y + s], tint)
        span.quad([x, v, lip(v)], [x, w, lip(w)], [x, w, Y], [x, v, y], patina)
        span.quad(
          [x * 1.01, v, lip(v)],
          [x * 1.01, w, lip(w)],
          [x * 1.01, w, lip(w) + 0.1],
          [x * 1.01, v, lip(v) + 0.1],
          iron,
        )
        line(x * 1.01, -0.14, 0.08, iron)
        // Roundels on the arch fascia and diamond openwork under the handrail.
        for (let j = 0; j < 8; j++) {
          const ring = (k, r) => [
            x * 1.012,
            v + 0.45 + r * Math.cos((k * Math.PI) / 4),
            y - 0.32 + r * Math.sin((k * Math.PI) / 4),
          ]
          span.quad(ring(j, 0.105), ring(j, 0.159), ring(j + 1, 0.159), ring(j + 1, 0.105), 0x89a592)
        }
        const u = x * 0.935
        if (i % 2 === 0) span.post(u, v, 0.052, y - 0.04, y + 1.04, iron)
        line(u, 0.93, 1.02, 0x876145)
        line(u, 0.56, 0.63, patina)
        line(u, 0.09, 0.17, iron)
        span.quad(
          [u - 0.06, v, y + 1.02],
          [u + 0.06, v, y + 1.02],
          [u + 0.06, w, Y + 1.02],
          [u - 0.06, w, Y + 1.02],
          brass,
        )
        for (const d of [-1, 1])
          for (let j = 0; j < 2; j++) {
            const f = (k, r) => [
              u,
              v + k * 0.45,
              y + ((Y - y) * k) / 2 + 0.36 + d * 0.2 * (k === 1 ? 1 : -1) + r,
            ]
            span.quad(f(j, 0), f(j, 0.043), f(j + 1, 0.043), f(j + 1, 0), iron)
          }
      }
    }
    // Ten broad stone treads at each end. Meet the tile's path before
    // leaving the stair width; the middle deck clears the stock path at 1.5.
    for (const d of sides) {
      span.box(-edge, edge, 10 * d, 10.77 * d, -1.8, 1.55, base)
      for (let i = 0; i < 10; i++) {
        const v = 10.8 + i * 0.64,
          end = v + 0.64,
          y = 1.59 - (i + 1) * 0.235
        span.box(-edge, edge, v * d, end * d, -1.87, y, i % 2 ? granite : paving)
        for (const side of sides) {
          const x = (edge - 0.16) * side
          span.box(x - 0.19, x + 0.19, v * d, end * d, -1.88, y + 0.62, base)
          span.box(x - 0.22, x + 0.22, v * d, end * d, y + 0.61, y + 0.73, paving)
          if (!i) {
            span.post(x, d * v, 0.34, 0, 2.62, granite)
            span.post(x, d * v, 0.39, 2.62, 2.75, stone)
          }
        }
      }
    }
  }

  // Consecutive ribbon sections share a cross-section at the mapped bends.
  function path(wall, points, width) {
    let prev
    for (let i = 0; i < points.length; i++) {
      const [x, z, y = grade] = points[i],
        [a, b] = points[Math.max(0, i - 1)],
        [A, B] = points[Math.min(points.length - 1, i + 1)]
      const f = width / (2 * Math.hypot(A - a, B - b))
      const row = [-1, -0.92, 0.92, 1].map((k) => [x + (B - b) * f * k, z - (A - a) * f * k, y])
      if (prev)
        for (let j = 0; j < 3; j++) {
          wall.quad(prev[j], prev[j + 1], row[j + 1], row[j], j === 1 ? 0xcab695 : base, 1, -1)
        }
      for (const j of [0, 3])
        if (prev) {
          const p = prev[j],
            q = row[j]
          wall.quad(p, q, [q[0], q[1], -1.79], [p[0], p[1], -1.79], base)
        }
      prev = row
    }
  }
  function trails() {
    const park = frame(0, 0, 1, 0)
    path(
      park,
      [
        [3182.6, 5901.4, -0.88],
        [3193.5, 5908.2],
        [3200.3, 5915.4],
        [3203.5, 5921.8],
      ],
      3.6,
    )
    path(
      park,
      [
        [3213.4, 5947.5],
        [3219.8, 5959.8],
        [3227.5, 5971.5],
        [3232, 5976.5, -0.88],
      ],
      3.6,
    )
    path(
      park,
      [
        [3219.8, 5959.8, -0.8],
        [3232, 5959.8],
        [3245.6, 5954.8],
        [3260.9, 5945.7],
        [3264.6, 5944.4, -0.79],
      ],
      3.2,
    )
    path(
      hall,
      [
        [12.4, 61.33, -0.88],
        [9.4, 31.6],
        [9.6, 29],
        [9.6, 19, terrace - 0.02],
      ],
      4.8,
    )
    path(
      hall,
      [
        [9.6, -19, terrace - 0.02],
        [9.6, -29],
        [4.01, -37.94],
        [-2.86, -49.9, -0.88],
      ],
      4.8,
    )
    path(
      hall,
      [
        [11.55, -27.89],
        [9.6, -29, -0.8],
      ],
      2.6,
    )
  }

  function lamp(x, z, y) {
    post(x, z, 0.235, y, y + 0.29, iron)
    turn(
      x,
      z,
      7,
      [
        [y + 0.28, 0.21],
        [y + 0.57, 0.16],
        [y + 0.72, 0.08],
        [y + 2.86, 0.052],
        [y + 3.01, 0.16],
      ],
      patina,
    )
    turn(
      x,
      z,
      8,
      [
        [y + 3, 0.12],
        [y + 3.13, 0.224],
        [y + 3.32, 0.234],
        [y + 3.45, 0.16],
        [y + 3.51, 0.018],
      ],
      0xffdc93,
      9,
    )
  }
  function bench(wall, x, z, y) {
    for (const d of sides) {
      wall.post(x, z + d * 0.73, 0.061, y, y + 0.47, iron)
      wall.post(x + 0.25, z + d * 0.73, 0.043, y, y + 0.88, iron)
      wall.box(x - 0.23, x + 0.26, z + d * 0.74 - 0.025, z + d * 0.74 + 0.025, y + 0.62, y + 0.68, iron)
    }
    for (let j = 0; j < 4; j++) {
      const u = x - 0.26 + j * 0.12
      wall.box(u, u + 0.106, z - 0.96, z + 0.96, y + 0.42, y + 0.49, 0x896040)
      wall.face(
        [x + 0.19, z - 0.96],
        [x + 0.19, z + 0.96],
        y + 0.52 + j * 0.105,
        y + 0.606 + j * 0.105,
        0xb97d4a,
      )
    }
  }
  function plaza() {
    // Promenade 2591940382. A broad east walk rises from the two forked
    // paths to meet the upper landing; six risers descend to the floating dock.
    box(-13, 12, -19.4, 19.4, -1.9, terrace, paving)
    const joints = (l, r, a, b, h) => quad([l, a, h], [r, a, h], [r, b, h], [l, b, h], base)
    for (let j = -11; j <= 11; j++) {
      const v = j * 1.65
      joints(-12.99, 11.98, v, v + 0.027, terrace + 0.015)
      joints(-12.99, -6.28, v + 0.82, v + 0.84, terrace + 0.015)
    }
    for (let j = -7; j <= 7; j++) joints(j * 1.65, j * 1.65 + 0.026, -19.37, 19.37, terrace + 0.014)
    box(-18.39, -13, -19.4, 19.4, -1.92, 0.34, granite)
    for (const sign of sides) {
      // Continuous, darker waterline and staggered joints below the balustrades.
      const a = 14.2 * sign,
        b = 19.4 * sign
      face([-18.405, a], [-18.405, b], 0.02, 0.32, base)
      for (let j = 0; j < 4; j++) {
        const y = 0.32 + j * 0.255
        face([-18.41, a], [-18.41, b], y, y + 0.018, base)
        for (let k = 0; k < 4; k++) {
          const z = a + sign * (0.63 + 1.19 * k - (j % 2) * 0.59)
          face([-18.415, z], [-18.415, z + 0.023], y, y + 0.25, base)
        }
      }
    }
    for (let j = 0; j < 6; j++) {
      const u = -16.81 + j * 0.635,
        y = 0.51 + j * 0.17
      box(u, u + 0.635, -14.11, 14.11, 0.33, y, paving)
      face([u - 0.01, -14.11], [u - 0.01, 14.11], y - 0.039, y, stone)
    }
    for (const d of sides) {
      box(-18.37, -13, 14.12 * d, 19.4 * d, 0.32, terrace, granite)
      parapet(hall, -18.05, d * 14.3, d * 19.1, terrace, 2)
      parapet(end, d * 19.12, -18.1, -8.2, terrace, 3)
      for (let j = 0; j < 3; j++) lamp(-12.55, d * (2.78 + j * 5.41), terrace)
      lamp(-16.61, d * 16.68, terrace)
      lamp(-17.43, d * 16.68, terrace)
      lamp(11.57, d * 14.1, terrace)
      lamp(7.48, d * 28.64, grade)
      for (const side of sides) {
        const u = side * 8.2,
          v = d * 15.94
        turn(
          u,
          v,
          8,
          [
            [terrace, 0.31],
            [1.53, 0.35],
            [1.67, 0.25],
            [1.77, 0.23],
            [1.94, 0.49],
            [2.11, 0.53],
          ],
          0xa77b5d,
        )
        turn(
          u,
          v,
          7,
          [
            [2.1, 0.57],
            [2.33, 0.48],
            [2.5, 0.02],
          ],
          0x4f7637,
        )
        for (let k = 0; k < 9; k++) {
          const a = k * 2.4,
            x = u + 0.46 * Math.cos(a),
            z = v + 0.46 * Math.sin(a)
          turn(
            x,
            z,
            4,
            [
              [2.26, 0.07],
              [2.39, 0.13],
              [2.47, 0.025],
            ],
            k % 2 ? 0xf59c78 : 0xffde9c,
          )
        }
      }
      for (const v of [5.6, 10.61]) bench(hall, 11.49, v * d, terrace)
      bench(hall, -14.07, 17.09 * d, terrace)
    }
    // Slatted dock separated from the stair by the shoreline coping.
    box(-19.55, -18.34, -13.85, 13.85, 0.04, 0.24, 0x725442)
    for (let j = -69; j < 69; j++) {
      const v = 0.2 * j
      quad(
        [-19.53, v, 0.255],
        [-18.36, v, 0.255],
        [-18.36, v + 0.189, 0.255],
        [-19.53, v + 0.189, 0.255],
        0xb18355,
        0.94 + 0.08 * Math.sin(3 * j),
      )
    }
    for (let i = -7; i <= 7; i++) {
      const v = i * 2
      if (!i) continue
      post(-18, v, 0.061, 0.34, 1.23, iron)
      post(-18, v, 0.085, 1.22, 1.28, brass)
      if (i === 7 || i === -1) continue
      for (let j = 0; j < 6; j++) {
        const point = (t, h) => [-18, v + t / 3, 1.14 - 0.23 * Math.sin((Math.PI * t) / 6) + h]
        quad(point(j, 0), point(j, 0.027), point(j + 1, 0.027), point(j + 1, 0), iron)
      }
    }
  }

  const world = frame(0, 0, 1, 0)
  // Shore first, then an inland control point. Crown the shore slightly
  // above the water; the far side of each bank merges into the paths.
  function bank(rows) {
    let prev
    for (const [x, z, X, Z, Y] of rows) {
      const row = [
        [x, z, -0.19],
        [x, z, 0.16],
        [x * 0.91 + X * 0.09, z * 0.91 + Z * 0.09, 0.24],
        [X, Z, Y],
      ]
      if (prev)
        for (let i = 0; i < 3; i++)
          world.quad(
            prev[i],
            row[i],
            row[i + 1],
            prev[i + 1],
            i === 0 ? base : i === 1 ? 0x637637 : 0x789449,
            1,
            8,
          )
      prev = row
    }
  }
  function gardens() {
    bank([
      [3213.9, 5940.8, 3221.8, 5959, -1.1],
      [3217.9, 5938.9, 3225, 5959, -1.1],
      [3231.1, 5941.2, 3233, 5959.8, -0.96],
      [3233.3, 5939.9, 3245, 5955, -0.96],
      [3234.7, 5935.8, 3251, 5951.6, -0.95],
      [3240.6, 5930.3, 3262.2, 5944, -0.98],
      [3238.4, 5929, 3263.7, 5932, 0.3],
    ])
    bank([
      [3242.85, 5890.5, 3272, 5893, 0.52],
      [3245.1, 5890.1, 3268, 5885, -0.97],
      [3246.5, 5888.3, 3265, 5870, -1],
      [3248.3, 5887.8, 3262, 5864, -1],
      [3242.4, 5873.3, 3251, 5851, -1.6],
      [3237, 5867.4, 3242, 5850, -1.72],
    ])
    bank([
      [3189.4, 5896, 3182, 5901, -1.1],
      [3200.3, 5897.3, 3193.5, 5908.2, -1.02],
      [3208.4, 5904.6, 3200.3, 5915.4, -1.03],
      [3212.1, 5916.3, 3203.5, 5921.8, -1.2],
      [3209.8, 5924, 3204.8, 5924.4, 0.1],
    ])
    // Soften the ends of the landing with planted embankments.
    // Preserve the bridle path east of this planted slope.
    quad([11.99, -19.4, 1.32], [11.99, 19.4, 1.32], [23, 22, -1.81], [23, -22, -1.81], 0x80a246, 1, 8)
    for (const d of sides) {
      quad(
        [11.99, d * 19.4, 1.32],
        [23, d * 22, -1.81],
        [18, d * 31, -1.81],
        [11.99, d * 29, -0.91],
        0x80a246,
        1,
        8,
      )
      quad(
        [-13, d * 19.39, 1.32],
        [7.2, d * 19.39, 1.32],
        [7.2, d * 27, -0.8],
        [-11, d * 26, -0.62],
        0x92aa56,
        1,
        8,
      )
      for (let j = 0; j < 7; j++) {
        const u = -11 + 2.67 * j,
          v = 21.02 * d
        hall.turn(
          u,
          v,
          7,
          [
            [0.34, 0.86],
            [1.19, 1.22],
            [1.55, 0.76],
            [1.66, 0.08],
          ],
          j % 2 ? 0x496534 : 0x56783a,
        )
      }
    }
  }
  // Low, multi-lobed crowns and understory. Trunks have a solid base
  // below the walk ceiling, canopies rise above it.
  const trees = [
    [3187, 5912, 16],
    [3196, 5921, 12],
    [3199, 5902, 14],
    [3205, 5909, 10],
    [3204, 5949, 13],
    [3210, 5961, 14],
    [3223, 5949, 9],
    [3232, 5946, 13],
    [3243, 5941, 9],
    [3252, 5938, 13],
    [3273, 5937, 14],
    [3278, 5925, 16],
    [3279, 5908, 13],
    [3281, 5896, 15],
    [3251, 5883, 12],
    [3259, 5880, 11],
    [3247, 5874, 15],
    [3253, 5867, 13],
  ]
  function planting() {
    for (const [x, z, h] of trees) {
      world.post(x, z, 0.021 * h, -1.84, 1.65, 0x5e4333)
      world.turn(
        x,
        z,
        7,
        [
          [1.65, 0.021 * h],
          [0.34 * h, 0.016 * h],
          [0.65 * h, 0.065],
        ],
        0x624b37,
      )
    }
    for (const [x, z, dx, dz] of [
      [3217.9, 5938.9, 13.2, 2.3],
      [3234.7, 5935.8, 5.9, -5.5],
      [3208.4, 5904.6, 3.7, 11.7],
      [3242.4, 5873.3, 5.9, 14.5],
      [3189.4, 5896, 10.9, 1.3],
    ]) {
      for (let i = 0; i < 10; i++) {
        const u = x + (dx * i) / 10,
          v = z + (dz * i) / 10,
          r = 0.29 + 0.32 * Math.cos(3 * i + x) ** 2
        world.turn(
          u,
          v,
          5,
          [
            [-0.18, r],
            [r * 0.59, r * 0.8],
            [r * 0.88, 0.03],
          ],
          i % 3 ? 0x877d67 : 0x736855,
        )
        for (let j = 0; j < 8; j++) {
          const a = j * 2.4 + i,
            b = u + 0.4 * Math.cos(a),
            d = v + 0.4 * Math.sin(a)
          const tip = [
            b + 0.25 * Math.cos(a),
            d + 0.25 * Math.sin(a),
            0.42 + 0.73 * Math.sin(j * 7 + i) ** 2,
          ]
          m.indices.push(
            ...[[b - 0.061, d, -0.03], [b + 0.061, d + 0.045, -0.03], tip].map((p) =>
              world.vertex(p, j % 2 ? 0x93a746 : 0x596f37),
            ),
          )
        }
      }
    }
  }
  function lilies() {
    // Patches hugging the reed beds, leaving open water in front of the dock.
    for (const [x, z] of [
      [3220, 5939],
      [3229, 5939.8],
      [3235, 5933.1],
      [3214, 5916],
      [3242, 5879],
      [3245, 5887],
    ]) {
      for (let j = 0; j < 23; j++) {
        const a = 2.4 * j,
          r = 0.41 * Math.sqrt(j),
          u = x + r * Math.cos(a),
          v = z + r * 0.48 * Math.sin(a)
        const p = (k) => [u + 0.19 * Math.cos(k + a), v + 0.18 * Math.sin(k + a), 0.031 + 0.001 * j]
        for (let i = 0; i < 5; i++)
          m.indices.push(
            ...[[u, v, 0.029], p(i), p(i + 1)].map((q) => world.vertex(q, j % 3 ? 0x699045 : 0x91a64d)),
          )
        if (j % 8 === 0)
          world.turn(
            u,
            v,
            5,
            [
              [0.032, 0.05],
              [0.12, 0.09],
              [0.16, 0.04],
            ],
            0xffebc0,
          )
      }
    }
  }
  function canopy() {
    for (const [x, z, h] of trees) {
      for (let j = 0; j < 5; j++) {
        const a = x + j * 2.4,
          r = h * (j === 4 ? 0.25 : 0.205),
          u = x + (j === 4 ? 0 : r * Math.sin(a)),
          v = z + (j === 4 ? 0 : r * Math.cos(a)),
          y = h * (j === 4 ? 0.8 : 0.54 + 0.09 * Math.cos(a * 7))
        if (j !== 4) {
          const fork = Math.max(2.3, 0.29 * h)
          world.quad(
            [x - 0.1, z, fork],
            [x + 0.1, z, fork],
            [u + 0.06, v, y],
            [u - 0.06, v, y],
            0x5c4833,
          )
          world.quad(
            [x, z - 0.1, fork],
            [x, z + 0.1, fork],
            [u, v + 0.06, y],
            [u, v - 0.06, y],
            0x665039,
          )
        }
        world.turn(
          u,
          v,
          6,
          [
            [Math.max(3.71, y - r), 0.1],
            [Math.max(3.83, y - r * 0.54), r * 0.92],
            [y + 0.18 * r, r * 1.19],
            [y + r * 0.83, r * 0.72],
            [y + r, 0.09],
          ],
          [0x466833, 0x5c803a, 0x527539, 0x6f913c, 0x72974a][j],
        )
      }
    }
  }
  boathouse()
  bridge()
  trails()
  plaza()
  gardens()
  planting()
  lilies()
  canopy()
  return m.pack()
}
