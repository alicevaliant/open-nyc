import { project } from './geo.js'
import { Batch } from './tiles.js'

// Conservancy's 2025 Conservatory Garden plan; pool, planting and walk extents
// fitted to OpenFreeMap 3864692022, 3864692032–3864692222 and 349681350 (© OSM contributors).
// Local x points uptown, z toward Fifth Ave. Heights below are metres above water.
const center = project(-73.9519537, 40.7942626)
const tau = Math.PI * 2,
  { sin, cos } = Math
const world = (x, z) => [
  center.x + 0.48480078 * x + 0.87462461 * z,
  center.z - 0.87462461 * x + 0.48480078 * z,
]
const stone = 0xc2ac94,
  lip = 0xedd5ba,
  bronze = 0x655042,
  verdigris = 0x495c52
const around = (n, f) => Array.from({ length: n }, (_, i) => f((tau * i) / n, i))

export function northgarden(ground) {
  const m = new Batch()
  // The survey dips under the pond. Set the entire waterline
  // from its highest bank, blending only the surrounding flagstones to grade.
  const bank = (x, z) => ground(...world(x, z))
  const rim = (a, r) => [2.95 * Math.sign(cos(a)) + r * cos(a), r * sin(a)]
  const angles = around(64, (a) => a + tau / 128)
  const level = Math.max(...angles.map((a) => bank(...rim(a, 3.48)))) + 0.09
  const grade = (x, z) => bank(x, z) - level
  function v(x, y, z, color, light = 1) {
    const [X, Z] = world(x, z)
    return m.vertex(X, level + y, Z, color, light)
  }
  function join(a, b, closed = true) {
    for (let i = 0; i < a.length - (closed ? 0 : 1); i++) {
      const j = (i + 1) % a.length
      m.quad(a[i], a[j], b[j], b[i])
    }
  }
  function turn(x, z, profile, n) {
    let prev
    for (const [y, r, color] of profile) {
      const ring = around(n, (a) =>
        v(x + r * cos(a), y, z + r * sin(a), color, 0.91 - 0.17 * cos(a - 0.7)),
      )
      if (prev) join(prev, ring)
      prev = ring
    }
  }
  function disc(x, y, z, r, color, n) {
    const mid = v(x, y, z, color),
      edge = around(n, (a) => v(x + r * cos(a), y, z + r * sin(a), color))
    for (let i = 0; i < n; i++) m.indices.push(mid, edge[(i + 1) % n], edge[i])
  }
  // Dressed coping, dark reveal and a narrow brick border to the paving.
  let last
  for (const [r, h, color] of [
    [2.76, -0.09, 0x45504a],
    [2.76, 0.32, 0x645a53],
    [2.79, 0.4, stone],
    [2.83, 0.46, lip],
    [3.18, 0.46, lip],
    [3.22, 0.41, stone],
    [3.22, 0.02, stone],
    [3.27, 0.02, 0x99634b],
    [3.48, 0.02, 0xad7158],
  ]) {
    const ring = angles.map((a, i) => {
      const [x, z] = rim(a, r)
      return v(x, h, z, color, 0.94 + 0.065 * cos(3.2 * i))
    })
    if (last) join(last, ring)
    last = ring
  }
  const water = v(0, 0, 0, 0x255752),
    edge = angles.map((a) => {
      const [x, z] = rim(a, 2.78)
      return v(x, 0, z, 0x659d91)
    })
  for (let i = 0; i < 64; i++) m.indices.push(water, edge[(i + 1) % 64], edge[i])
  m.quad(
    v(-0.31, 0.471, 2.86, verdigris),
    v(0.31, 0.471, 2.86, verdigris),
    v(0.31, 0.471, 3.12, verdigris),
    v(-0.31, 0.471, 3.12, verdigris),
  )
  function slab(x, y, z, color) {
    const [X, Z] = world(x, z)
    // Paving shader carries tile coordinates in its first two detail channels.
    return m.vertex(X, level + y, Z, color, z * 2.1, -2, x * 1.45)
  }
  last = angles.map((a) => {
    const [x, z] = rim(a, 3.48)
    return slab(x, 0.02, z, 0xd7bfa4)
  })
  // Match the stadium ends to concentric ellipses with equal angular spacing.
  for (const r of [5.8, 7.85, 9.6, 11.5, 11.7, 13.1, 14.5, 14.7, 16.6, 18.5, 21.2, 21.4, 22.5, 23.85]) {
    const ring = angles.map((a) => {
      const x = (r + 3) * cos(a),
        z = r * sin(a)
      return slab(
        x,
        grade(x, z) + (r === 23.85 ? 0.06 : 0.098),
        z,
        r === 11.5 || r === 14.5 || r === 21.2 ? 0xb2997f : 0xe1ceb7,
      )
    })
    join(last, ring)
    last = ring
  }
  // The relief is shallow but the top of the drum must stop a walker.
  turn(
    0,
    0,
    [
      [-0.08, 1.26, stone],
      [0.095, 1.26, stone],
      [0.14, 1.21, lip],
      [0.18, 1.19, stone],
      [0.95, 1.19, 0xb69777],
      [1.02, 1.23, stone],
      [1.1, 1.24, lip],
      [1.14, 1.2, bronze],
      [1.21, 1.2, bronze],
      [1.21, 0.78, verdigris],
      [1.16, 0.78, verdigris],
    ],
    48,
  )
  disc(0, 1.168, 0, 0.79, 0x527a74, 48)

  // Four islands open on the main axes; four longer parterres open on
  // the diagonals. Keep the circuits and the bench recesses unobstructed.
  function arc(axis, span, r, t) {
    const a = axis + (t - 0.5) * span
    return [(r + 3) * cos(a), r * sin(a)]
  }
  function border(axis, span, profile, count) {
    const rows = []
    for (const [r, h, col] of profile) {
      const row = Array.from({ length: count + 1 }, (_, i) => {
        const [x, z] = arc(axis, span, r, i / count)
        return v(x, grade(x, z) + h, z, col, 0.94 + 0.08 * cos(i * 9))
      })
      if (rows.length) join(rows.at(-1), row, false)
      rows.push(row)
    }
    for (const j of [0, count])
      for (let i = 1; i < rows.length - 1; i++) m.indices.push(rows[0][j], rows[i][j], rows[i + 1][j])
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * tau) / 4
    for (const [axis, span, r, width] of [
      [a + tau / 8, 1.22, 7.95, 3.45],
      [a, 1.38, 14.76, 3.76],
    ]) {
      border(
        axis,
        span,
        [
          [r, 0.01, 0x4b5332],
          [r, 0.32, 0x66803e],
          [r + 0.63, 0.41, 0x9ea549],
          [r + width - 0.6, 0.4, 0x839543],
          [r + width, 0.32, 0x5a753a],
          [r + width, 0.01, 0x454e28],
        ],
        19,
      )
    }
    border(
      a,
      1.38,
      [
        [18.45, 0.02, 0x324129],
        [18.49, 1.24, 0x405e32],
        [18.69, 1.47, 0x67843c],
        [20.86, 1.46, 0x748843],
        [21.07, 1.29, 0x506a34],
        [21.13, 0.02, 0x354a2c],
      ],
      28,
    )
  }
  const trees = []
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 5; j++) {
      const a = ((i + (j + 1) / 6) * tau) / 4 + 0.055 * sin(i * 13 + j * 7)
      const [x, z] = arc(a, 0, 25 + 0.41 * sin(i + j), 0),
        y = grade(x, z)
      turn(
        x,
        z,
        [
          [y - 0.1, 0.18, 0x665240],
          [y + 1.35, 0.127, 0x665240],
        ],
        6,
      )
      disc(x, y + 1.35, z, 0.127, 0x665240, 6)
      trees.push({ x, y, z, a, flowering: (i + j) % 5 === 0 })
    }
  const walkEnd = m.indices.length

  // Sweep tapered sections perpendicular to the gesture rather than stacking
  // horizontal slices; the same tool carries the garlands around the pedestal.
  function sweep(points, col, n = 8, up = false) {
    let last
    for (let j = 0; j < points.length; j++) {
      const [x, y, z, r, w = r] = points[j],
        p = points[Math.max(j - 1, 0)],
        q = points[Math.min(j + 1, points.length - 1)]
      const dx = q[0] - p[0],
        dy = q[1] - p[1],
        dz = q[2] - p[2],
        length = Math.hypot(dx, dy, dz)
      const d = up ? Math.hypot(dx, dz) : Math.hypot(dx, dy)
      const u = up ? [-dz / d, 0, dx / d] : [dy / d, -dx / d, 0]
      const b = [dy * u[2] - dz * u[1], dz * u[0] - dx * u[2], dx * u[1] - dy * u[0]]
      const row = around(n, (a) => {
        const l = r * cos(a),
          k = (w * sin(a)) / length
        return v(
          x + l * u[0] + k * b[0],
          y + l * u[1] + k * b[1],
          z + l * u[2] + k * b[2],
          col,
          0.91 - 0.22 * cos(a + 0.62),
        )
      })
      if (last) join(last, row)
      last = row
    }
  }
  function bead(x, y, z, r, col, n = 6) {
    turn(
      x,
      z,
      [
        [y - r, 0.12 * r, col],
        [y, 0.98 * r, col],
        [y + r, 0.12 * r, col],
      ],
      n,
    )
  }
  // Schott's Three Dancing Maidens. About five feet over a four-foot
  // limestone drum (Smithsonian SIRIS 302810). Sightline from Fifth Avenue:
  // https://www.centralparknyc.org/locations/untermyer-fountain
  const firstFigure = m.pos.length
  const patina = 0x735d4c,
    recess = 0x403932,
    ridge = 0x8b7860
  const dancers = [
    // hip, ribcage, shoulders, head, face azimuth, supporting toe, free toe
    [
      [-1.08, 0.82, 0.42],
      [-0.98, 1.1, 0.43],
      [-0.78, 1.29, 0.42],
      [-0.63, 1.43, 0.43],
      1.14,
      [-0.82, 0, 0.52],
      [-0.91, 0.02, 0.68],
    ],
    [
      [1.03, 0.84, 0.45],
      [0.93, 1.16, 0.44],
      [0.71, 1.29, 0.45],
      [0.54, 1.42, 0.48],
      -1.12,
      [0.82, 0, 0.37],
      [1.22, 0.03, 0.58],
    ],
    [
      [-0.16, 0.88, -1.01],
      [-0.08, 1.15, -0.94],
      [0.02, 1.32, -0.83],
      [0.13, 1.48, -0.75],
      -0.58,
      [0.07, 0, -1.01],
      [-0.6, 0.56, -0.88],
    ],
  ]
  const hands = [
    [0, 0.96, 0.8],
    [0.52, 0.85, -0.47],
    [-0.48, 1.63, -0.47],
  ]
  const knees = [
    [
      [-0.99, 0.44, 0.49],
      [-0.84, 0.5, 0.6],
    ],
    [
      [0.93, 0.46, 0.33],
      [0.83, 0.56, 0.63],
    ],
    [
      [0.02, 0.48, -1.1],
      [-0.17, 0.57, -0.88],
    ],
  ]
  const heels = [
    [
      [-1.02, 0.08, 0.53],
      [-1.04, 0.15, 0.67],
    ],
    [
      [1.01, 0.08, 0.32],
      [1.24, 0.19, 0.56],
    ],
    [
      [-0.04, 0.15, -1.07],
      [-0.53, 0.68, -0.96],
    ],
  ]
  for (const [i, [hip, chest, shoulder, head, facing, toe, lift]] of dancers.entries()) {
    const between = (a, b, t, r) => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
      r,
    ]
    for (let j = 0; j < 2; j++) {
      const knee = knees[i][j],
        ankle = heels[i][j],
        tip = j ? lift : toe
      sweep(
        [
          [...hip, 0.095],
          between(hip, knee, 0.48, 0.115),
          [...knee, 0.075],
          between(knee, ankle, 0.42, 0.082),
          [...ankle, 0.043],
          between(ankle, tip, 0.25, 0.05),
          between(ankle, tip, 0.84, 0.042),
          [...tip, 0.017],
        ],
        patina,
      )
      // An open ring of six arms, one pair raised and two pairs dipping.
      const end = hands[(i + 2 * j) % 3],
        cap = between(shoulder, end, 0.21, 0.079),
        elbow = between(cap, end, 0.5, 0.049)
      elbow[1] -= i === 2 ? 0.025 : 0.049
      sweep(
        [
          [...shoulder, 0.087],
          cap,
          between(cap, elbow, 0.38, 0.07),
          elbow,
          between(elbow, end, 0.3, 0.055),
          between(elbow, end, 0.79, 0.032),
          between(elbow, end, 0.93, 0.041),
          [...end, 0.034],
        ],
        patina,
        10,
      )
    }
    sweep(
      [
        between(hip, chest, -0.24, 0.107),
        [...hip, 0.149, 0.175],
        between(hip, chest, 0.44, 0.116),
        [...chest, 0.147, 0.145],
        [...shoulder, 0.117, 0.162],
        between(shoulder, head, 0.49, 0.064),
        [...head, 0.062],
      ],
      bronze,
      16,
    )
    // Wind picks up each hem at a different point. Twist the flutes and
    // brighten the folds catching sunlight, leaving the valleys dark.
    let last
    for (const [t, r] of [
      [0, 0.112],
      [0.1, 0.169],
      [0.36, 0.173],
      [0.63, 0.189],
      [0.86, 0.246],
      [1, 0.31],
      [1.02, 0.285],
      [0.91, 0.224],
    ]) {
      const row = around(32, (a) => {
        const phase = a * 8 + t * 1.6 + i,
          fold = cos(phase),
          b = a + 0.39 * t
        const radius = r * (1 + t * (0.18 * fold + 0.11 * sin(b * 3)))
        const x = hip[0] + [0.107, -0.08, 0.033][i] * t + radius * cos(b)
        const z = hip[2] + radius * sin(b)
        const y =
          hip[1] +
          0.161 -
          t * (0.61 + 0.12 * t * sin(b * 2 + i) + 0.039 * fold) +
          t * t * (i === 1 ? 0.08 * cos(b) : 0)
        return v(x, y, z, t > 1 ? recess : bronze, 0.89 + fold * 0.31 - 0.12 * cos(b))
      })
      if (last) join(last, row)
      last = row
    }
    const [x, y, z] = head
    sweep(
      [
        [x, y - 0.116, z, 0.04],
        [x, y - 0.066, z, 0.088],
        [x, y + 0.03, z, 0.104],
        [x, y + 0.111, z, 0.044],
      ],
      patina,
      12,
    )
    function face(t, h, d, r, color) {
      bead(x + d * sin(facing) + t * cos(facing), y + h, z + d * cos(facing) - t * sin(facing), r, color)
    }
    face(0, -0.025, 0.101, 0.023, ridge)
    for (const t of [-1, 1]) {
      face(t * 0.04, 0.004, 0.092, 0.014, recess)
      face(t * 0.098, -0.018, -0.012, 0.029, patina)
    }
    face(0, 0.048, -0.043, 0.116, recess)
    face(0, i === 1 ? 0.022 : 0.088, -0.153, 0.082, bronze)
    for (let j = 0; j < 11; j++) {
      const a = (tau * j) / 11
      face(
        0.098 * cos(a),
        0.028 + 0.065 * sin(a) + 0.017 * cos(a * 4),
        0.116 * sin(a) - 0.017,
        0.039 + 0.009 * cos(a * 5),
        j % 2 ? recess : bronze,
      )
    }
  }
  // Ribbon looped over the high hands, sagging under the low pair.
  for (const [start, end] of [
    [hands[2], [-0.16, 0.95, -0.83]],
    [[-0.16, 0.95, -0.83], hands[1]],
    [hands[1], [0.92, 0.61, 0.22]],
  ]) {
    let prev
    for (let j = 0; j <= 18; j++) {
      const t = j / 18
      const row = Array.from({ length: 5 }, (_, k) => {
        const u = k / 4,
          fold = sin(13 * t + u * 4)
        const x = start[0] + (end[0] - start[0]) * t + 0.048 * fold
        const z = start[2] + (end[2] - start[2]) * t + 0.064 * cos(11 * t + u * 3)
        const y =
          start[1] +
          (end[1] - start[1]) * t -
          (0.045 + 0.14 * sin(Math.PI * t)) * (u + 0.42) +
          0.034 * fold
        return v(x, y, z, k ? bronze : ridge, 0.83 + 0.22 * fold)
      })
      if (prev) join(prev, row, false)
      prev = row
    }
  }

  for (let i = firstFigure + 1; i < m.pos.length; i += 3) m.pos[i] += 1.21

  // Carved floral swags and the small spouting masks between them.
  for (let j = 0; j < 6; j++) {
    const a = ((j + 0.5) * tau) / 6
    const relief = (t, r, h) => [r * cos(t), h, r * sin(t)]
    const loop = Array.from({ length: 15 }, (_, k) => {
      const t = k / 14
      return [
        ...relief(a + (t * tau) / 6, 1.194, 0.764 - 0.356 * sin((t * tau) / 2)),
        0.049 + 0.017 * cos(k * 3),
      ]
    })
    sweep(loop, stone, 6, true)
    bead(...relief(a, 1.22, 0.688), 0.13, stone, 9)
    bead(...relief(a, 1.33, 0.64), 0.055, 0x9f8164)
    for (const side of [-1, 1]) bead(...relief(a + side * 0.054, 1.31, 0.746), 0.047, lip, 5)
    sweep(
      [
        [...relief(a, 1.35, 0.63), 0.016],
        [...relief(a, 1.47, 0.47), 0.013],
        [...relief(a, 1.55, 0), 0.011],
      ],
      0x9bc7bf,
      4,
    )
  }
  // Pale broken strips, not a solid cone, let the dance read through the spray.
  const spray = [0x99cbc8, 0xdbeae2, 0x88b3bb]
  for (const x of [-3.54, 0, 3.54]) {
    const y = x ? 0 : 1.17,
      h = x ? 0.72 : 1.78,
      r = x ? 0.12 : 0.32
    turn(
      x,
      0,
      [
        [y, 0.053, bronze],
        [y + 0.12, 0.025, ridge],
      ],
      8,
    )
    sweep(
      [
        [x, y + 0.1, 0, 0.016],
        [x, y + 0.73 * h, 0, 0.013],
        [x, y + h, 0, 0.022],
      ],
      spray[0],
      7,
    )
    for (let i = 0; i < (x ? 5 : 11); i++) {
      const a = i * 2.4,
        peak = h * (0.91 + 0.08 * cos(i * 9))
      const stream = (t) => [x + r * t * cos(a), y + peak * t * (2 - t), r * t * sin(a)]
      for (let j = 2; j < 16; j++) {
        const t = j / 8
        if ((j + i) % 5 === 1) continue
        const p = stream(t),
          q = stream(t + 0.102),
          color = spray[(i + j) % 3]
        const side = (p, d) => v(p[0] - d * sin(a + 0.84), p[1], p[2] + d * cos(a + 0.84), color)
        m.quad(side(p, 0.008), side(q, 0.004), side(q, -0.004), side(p, -0.008))
      }
    }
    for (let i = 0; i < 3; i++) {
      const radius = 0.17 + 0.24 * i
      const ring = (d) =>
        around(26, (a) => v(x + (radius + d) * cos(a), y + 0.009, (radius + d) * sin(a), spray[i]))
      const inner = ring(0),
        outer = ring(0.023)
      for (let j = 0; j < 25; j++)
        if ((j + 3 * i) % 7 > 1) m.quad(inner[j], inner[j + 1], outer[j + 1], outer[j])
    }
  }

  // The spring display, in alternating drifts of lilac, cherry and yellow.
  // Each faceted cup stands above a pair of pointed leaves.
  const tulips = [
    [0xfaa143, 0xffd450, 0xffed8a],
    [0xde3754, 0xff7160, 0xe64d64],
    [0xb36aad, 0xebacd3, 0xf8e7db],
  ]
  for (let i = 0; i < 4; i++) {
    for (const [axis, span, start, count] of [
      [(i * tau) / 4 + tau / 8, 1.22, 8.04, 31],
      [(i * tau) / 4, 1.38, 14.92, 51],
    ]) {
      for (let j = 0; j < count; j++)
        for (let k = 0; k < 5; k++) {
          const seed = i * 7.9 + j * 33.1 + k * 4.2
          const [x, z] = arc(
            axis,
            span,
            start + 0.31 + 0.65 * k + 0.17 * cos(seed),
            (j + 0.5 + 0.33 * sin(seed)) / count,
          )
          const y = grade(x, z) + 0.54 + 0.07 * sin(seed * 4)
          const color = tulips[k === 0 || k === 4 ? 0 : j % 27 < 14 ? 1 : 2][(k + j) % 3]
          const tip = v(x, y, z, color, 0.66),
            heart = v(x, y + 0.099, z, 0xffbd49)
          const bloom = around(3, (a) =>
            v(
              x + 0.16 * cos(a + seed),
              y + 0.169 + 0.035 * cos(4 * a + seed),
              z + 0.16 * sin(a + seed),
              color,
              1.13,
            ),
          )
          for (let n = 0; n < 3; n++) {
            const a = bloom[n],
              b = bloom[(n + 1) % 3]
            m.indices.push(a, b, tip, b, a, heart)
          }
          for (const sign of [-1, 1])
            m.indices.push(
              v(x, y - 0.31, z, 0x436434),
              v(x + 0.19 * sign, y + 0.07, z + 0.13 * sign, 0x97b742),
              tip,
            )
        }
    }
  }
  // Low branching trees and shrubs stand outside the last walk, not on the
  // parterres. Existing survey trees and mapped benches remain in place.
  for (const { x, y, z, a, flowering } of trees) {
    const h = 3.2 + 0.8 * cos(19 * a)
    for (let k = 0; k < 5; k++) {
      const b = a + (k * tau) / 5,
        dx = 1.45 * cos(b),
        dz = 1.45 * sin(b),
        t = y + h + 0.41 * sin(5 * b) + 0.66 * cos(k * 4),
        r = 1.43 + 0.39 * cos(7 * b)
      sweep(
        [
          [x, y + 1.23, z, 0.081],
          [x + dx, y + (h + 1) / 2, z + dz, 0.05],
          [x + dx, t, z + dz, 0.02],
        ],
        0x6b5c43,
        5,
      )
      const leaf = flowering ? 0xedd4c0 : [0x64843e, 0x7c963e, 0x96aa52][k % 3]
      turn(
        x + dx,
        z + dz,
        [
          [t - r * 0.73, 0.17, 0x4e6332],
          [t - 0.46, r * 0.86, 0x6b853c],
          [t + 0.14, r, leaf],
          [t + 0.89 * r, 0.04, leaf],
        ],
        7,
      )
    }
  }
  const batch = m.pack()
  return { ...batch, walkIndex: batch.index.subarray(0, walkEnd) }
}
