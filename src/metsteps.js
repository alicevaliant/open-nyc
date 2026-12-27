import { parkPoint } from './relief.js'
import { Batch } from './tiles.js'

// Richard Morris Hunt's Fifth Avenue entrance, with the flanking galleries
// and the paired fountains on the 2014 plaza. The tile retains the entire
// museum (36988943); dimensions here are interpretations, not survey heights.
// Building and plaza coordinates © OpenStreetMap contributors (ODbL).
// Local x runs uptown, d out towards Fifth, y up from the paving. In park
// coordinates the central face spans v=1832.1..1893 and sits at u=829.7..829.9.
const stone = 0xdbcab5,
  cream = 0xf2e5ce,
  limestone = 0xe6d6bf,
  ochre = 0xb2997c,
  shade = 0x937f6d,
  recess = 0x665447,
  bronze = 0x554131,
  iron = 0x252931,
  glass = 0x364454,
  gilt = 0xd5b779,
  lamp = 0xffdb8f
const sides = [-1, 1]
const grade = -0.66,
  rise = 0.17,
  run = 0.5,
  count = 26,
  landing = rise * count

function frame(batch) {
  function face(points, color, light = 1, kind = 0) {
    const ids = points.map(([x, y, d]) => {
      const p = parkPoint(830 + d, 1862.5 + x)
      return batch.vertex(p.x, y + grade, p.z, color, light, kind)
    })
    if (ids.length === 3) batch.indices.push(...ids)
    else batch.quad(...ids)
  }
  function panel(x, d, w, a, b, color, kind = 0) {
    const l = x - w / 2,
      r = x + w / 2
    face(
      [
        [l, a, d],
        [r, a, d],
        [r, b, d],
        [l, b, d],
      ],
      color,
      1,
      kind,
    )
  }
  function box(x, w, back, front, lo, hi, color) {
    const corners = (y) => [
      [x - w / 2, y, back],
      [x - w / 2, y, front],
      [x + w / 2, y, front],
      [x + w / 2, y, back],
    ]
    const a = corners(lo),
      b = corners(hi)
    face(a, color, 0.65)
    face(b, color, 1.07)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([a[i], a[j], b[j], b[i]], color, [0.75, 0.98, 0.88, 0.77][i])
    }
  }
  // A radial section about the spring line. Successive courses can step
  // both outwards and forwards, including a deep shaded soffit.
  function arc(x, y, segments, profile, full = false) {
    for (let i = 0; i < segments; i++) {
      function p(j, [r, d]) {
        const t = ((i + j) * Math.PI * (full ? 2 : 1)) / segments
        return [x + r * Math.cos(t), y + r * Math.sin(t), d]
      }
      for (let k = 1; k < profile.length; k++) {
        const a = profile[k - 1],
          b = profile[k]
        face(
          a[0] ? [p(0, a), p(0, b), p(1, b), p(1, a)] : [p(0, a), p(0, b), p(1, b)],
          b[2],
          i % 2 ? 0.97 : 1,
        )
      }
    }
  }
  return { face, panel, box, arc }
}

function entrance({ box, panel, face }) {
  // Three tall glazed bronze doors, pilasters and a deep projecting lintel.
  for (let i = -1; i <= 1; i++) {
    const x = i * 2.35
    box(x, 1.85, 0.32, 0.57, landing, 9.9, bronze)
    for (const s of sides) {
      const u = x + s * 0.427
      panel(u, 0.6, 0.78, 4.66, 7.66, i ? 0x2a3137 : glass)
      panel(u, 0.61, 0.78, 7.8, 9.7, i ? glass : 0xe5bf79, i ? 0 : 9)
      panel(u, 0.62, 0.62, 4.71, 4.85, gilt)
      box(x + s * 0.13, 0.05, 0.59, 0.69, 5.34, 5.89, gilt)
    }
  }
  for (let i = -1.5; i < 2; i++) {
    const x = i * 2.35
    box(x, 0.41, 0.28, 0.88, landing, 9.7, limestone)
    box(x, 0.57, 0.26, 0.99, 9.45, 9.7, cream)
    box(x, 0.7, 0.28, 1.03, 9.7, 9.97, ochre)
  }
  box(0, 7.92, 0.32, 1.09, 9.97, 10.45, stone)
  box(0, 8.2, 0.28, 1.28, 10.45, 10.62, cream)
  panel(0, 0.51, 7.74, 10.82, 13.09, 0xc12234)
  // Plain, widely spaced architectural lettering (not the museum wordmark).
  for (const x of [-1.98, -0.94, -0.38, 1.38]) panel(x, 0.53, 0.17, 11.35, 12.55, cream)
  for (const y of [11.35, 11.86, 12.39]) panel(0.04, 0.54, 0.83, y, y + 0.16, cream)
  panel(1.38, 0.54, 1.05, 12.39, 12.55, cream)
  for (const s of sides)
    face(
      [
        [-1.46 + s * 0.52, 12.55, 0.55],
        [-1.46 + s * 0.36, 12.55, 0.55],
        [-1.46, 11.96, 0.55],
        [-1.46, 11.7, 0.55],
      ],
      cream,
    )
}

function portal(m, x) {
  const { box, arc, panel } = m
  const y = 13.4
  panel(x, 0.26, 9.7, landing, y, shade)
  panel(x, 0.29, 8.15, landing, y, recess)
  arc(x, y, 24, [
    [0, 0.3],
    [3.85, 0.3, iron],
    [4.05, 0.46, ochre],
    [4.23, 0.62, cream],
    [4.36, 0.39, shade],
    [4.93, 1.19, stone],
    [5.24, 1.19, cream],
    [5.3, 0.76, shade],
    [5.6, 0.76, stone],
    [5.67, 0.3, ochre],
    [5.78, 0.3, cream],
  ])
  // Leaded fanlights with deep dividing mullions and a scalloped key block.
  for (let j = -5; j <= 5; j++) {
    const w = 0.615,
      h = Math.sqrt(3.78 ** 2 - (Math.abs(j * w) + 0.27) ** 2)
    for (let i = 0; i < 5; i++)
      panel(
        x + j * w,
        0.33,
        0.55,
        y + 0.06 + (h * i) / 5,
        y + (h * (i + 1)) / 5,
        (i + j) % 2 ? glass : 0x455260,
      )
  }
  for (const side of sides) {
    const u = x + side * 4.76
    box(u, 0.85, 0.21, 0.86, landing, y, limestone)
    box(u, 1, 0.26, 1.02, y - 0.53, y - 0.28, ochre)
    box(u, 1.2, 0.24, 1.2, y - 0.28, y, cream)
    box(x + side * 1.28, 0.38, 0.31, 0.73, y, y + 3.7, stone)
    arc(
      u,
      y + 5.75,
      16,
      [
        [0, 0.47],
        [0.63, 0.47, stone],
        [0.72, 0.8, cream],
        [0.83, 0.3, shade],
        [0.95, 0.3, limestone],
      ],
      true,
    )
    arc(
      u,
      y + 5.75,
      10,
      [
        [0, 0.49],
        [0.28, 0.52, ochre],
      ],
      true,
    )
  }
  box(x, 0.64, 0.24, 1.24, y + 5.04, y + 5.96, ochre)
  box(x, 0.93, 0.27, 1.44, y + 5.69, y + 6.1, cream)
  box(x, 8.45, 0.27, 0.87, 13.18, y, limestone)
  if (!x) entrance(m)
  else {
    // Two invented colour-field hangings with sun discs over a folded hem.
    box(x, 8, 0.12, 0.68, 5.8, 13.2, bronze)
    panel(x, 0.71, 7.73, 5.92, 12.98, x > 0 ? 0x234256 : 0x803934)
    arc(
      x,
      9.87,
      24,
      [
        [0, 0.73],
        [1.67, 0.73, x > 0 ? 0x437d85 : 0xcc7748],
        [1.76, 0.73, gilt],
      ],
      true,
    )
    arc(
      x - 0.49,
      10.26,
      20,
      [
        [0, 0.75],
        [0.76, 0.75, gilt],
      ],
      true,
    )
    for (let i = -2; i <= 2; i++) panel(x + i * 0.81, 0.77, 0.64, 6.4, 6.54, cream)
  }
}

function column({ face, box, panel }, x) {
  const d = 2.12
  box(x, 2.21, 0.82, 3.39, 5.54, 6, stone)
  panel(x, 3.41, 0.76, 5.69, 5.78, lamp, 9)
  function point(i, y, r) {
    const a = (i * Math.PI) / 8
    return [x + r * Math.sin(a), y, d + r * Math.cos(a)]
  }
  // Turn the torus mouldings and shaft, folding each flute into the next.
  const profile = [
    [6, 1.03, cream],
    [6.2, 1.03, cream],
    [6.38, 0.88, ochre],
    [6.53, 1.02, limestone],
    [6.71, 0.91, cream],
    [17.65, 0.76, limestone],
    [17.73, 0.91, cream],
    [17.94, 0.91, ochre],
    [18.81, 1.11, stone],
  ]
  for (let i = 0; i < 16; i++) {
    for (let k = 1; k < profile.length; k++) {
      const [lo, r] = profile[k - 1],
        [hi, R, color] = profile[k]
      const light = 0.83 + 0.17 * Math.cos((i * Math.PI) / 8 + 0.46)
      if (k === 5) {
        face(
          [
            point(i, lo, r),
            point(i + 0.5, lo, r - 0.069),
            point(i + 0.5, hi, R - 0.054),
            point(i, hi, R),
          ],
          color,
          light * 0.89,
        )
        face(
          [
            point(i + 0.5, lo, r - 0.069),
            point(i + 1, lo, r),
            point(i + 1, hi, R),
            point(i + 0.5, hi, R - 0.054),
          ],
          color,
          light * 1.09,
        )
      } else
        face([point(i, lo, r), point(i + 1, lo, r), point(i + 1, hi, R), point(i, hi, R)], color, light)
    }
    // Two ranks of spreading leaves, their tips catching light above the neck.
    for (let tier = 0; tier < 2; tier++) {
      const j = i + tier * 0.5,
        y = 17.89 + tier * 0.42,
        r = 0.85 + tier * 0.1
      face(
        [
          point(j, y, r),
          point(j + 0.85, y + 0.31, r + 0.2),
          point(j + 0.45, y + 0.48, r + 0.39),
          point(j + 0.06, y + 0.31, r + 0.2),
        ],
        tier ? cream : ochre,
        i % 2 ? 1 : 0.85,
      )
    }
  }
  box(x, 2.53, 0.86, 3.38, 18.81, 19.08, cream)
}

function hall(m) {
  const { box, panel, arc } = m
  box(0, 60.95, -1.1, 0.15, -1.54, 27.76, stone)
  box(0, 61.16, -1.12, 0.37, 19.98, 20.34, cream)
  for (const [lo, hi, d, color] of [
    [20.34, 21.22, 0.51, stone],
    [21.22, 21.41, 0.74, ochre],
    [21.41, 22.08, 0.87, limestone],
    [22.08, 22.75, 1.55, cream],
    [22.75, 23.04, 1.22, ochre],
    [23.04, 25.79, 0.57, limestone],
    [25.79, 26.06, 0.87, shade],
    [26.06, 26.5, 1.14, cream],
  ])
    box(0, 60.97 + d, -0.98, d, lo, hi, color)
  for (let i = -33; i <= 33; i++) {
    box(i * 0.9, 0.32, 0.81, 1.29, 21.6, 22.08, stone)
    if (i % 2)
      arc(
        i * 0.9,
        27.68,
        10,
        [
          [0, 0.22],
          [0.47, 0.43, stone],
          [0.55, 0.13, ochre],
        ],
        true,
      )
  }
  for (const x of [-16.8, 0, 16.8]) portal(m, x)
  for (const x of [-25.2, -8.4, 8.4, 25.2]) {
    box(x, 5.56, 0.13, 0.46, landing, 19.98, ochre)
    panel(x, 0.48, 2.86, 6.16, 18.54, stone)
    panel(x, 0.52, 1.86, 6.14, 9.23, shade)
    arc(x, 9.23, 12, [
      [0, 0.52],
      [0.93, 0.52, shade],
      [1.01, 0.72, cream],
      [1.14, 0.47, ochre],
    ])
    box(x, 1.17, 0.39, 1.38, 6.17, 6.67, limestone)
    // Faceted bronze figures in the four shallow niches.
    const p = (i, r, y) => [
      x + r * Math.sin((i * Math.PI) / 4),
      y,
      0.85 + r * Math.cos((i * Math.PI) / 4),
    ]
    for (let i = 0; i < 8; i++) {
      for (const [a, y, b, h] of [
        [0.46, 6.67, 0.25, 7.69],
        [0.25, 7.69, 0.38, 8.14],
        [0.38, 8.14, 0.12, 8.35],
        [0.12, 8.35, 0.21, 8.48],
        [0.21, 8.48, 0.13, 8.73],
        [0.13, 8.73, 0.04, 8.79],
      ])
        m.face(
          [p(i, a, y), p(i + 1, a, y), p(i + 1, b, h), p(i, b, h)],
          0x4b4138,
          0.84 + 0.26 * Math.cos(i * 0.8),
        )
    }
    for (const s of sides) column(m, x + s * 1.95)
    // Strong shadow courses connect the pairs above and below. Silhouette
    // steps at the top suggest Hunt's famously unfinished stone groups.
    for (const [a, b, w, d, color] of [
      [landing, 4.84, 6.73, 3.68, ochre],
      [4.84, 5.46, 6.23, 3.5, stone],
      [5.46, 5.54, 6.61, 3.61, cream],
      [19.08, 19.28, 6.85, 3.5, ochre],
      [19.28, 20.91, 6.18, 3.26, limestone],
      [20.91, 21.19, 6.49, 3.54, cream],
      [21.19, 21.97, 6.38, 3.42, stone],
      [21.97, 22.46, 7.18, 3.92, cream],
      [22.46, 22.81, 7.58, 4.13, limestone],
      [22.81, 23.39, 5.99, 3.19, shade],
      [23.39, 24.12, 6.15, 3.37, cream],
      [24.12, 25.69, 5.76, 3.1, stone],
      [25.69, 26.66, 4.17, 2.85, limestone],
      [26.66, 27.42, 2.35, 2.67, stone],
      [27.42, 28.17, 1.03, 2.53, cream],
    ])
      box(x, w, -0.45, d, a, b, color)
    for (let i = -3; i <= 3; i++) box(x + i * 0.91, 0.38, 3.4, 3.85, 21.49, 21.97, limestone)
  }
}

function steps({ box, face, panel }) {
  const granite = 0xaaa49f
  box(0, 61.11, -0.25, 5, -1.38, landing - 0.27, stone)
  box(0, 61.26, -0.21, 5, landing - 0.27, landing + 0.005, granite)
  for (let i = 1; i < 6; i++) panel(0, 5.02, 60.84, i * 0.68, i * 0.68 + 0.052, shade)
  // Three sides of each tread turn down to meet the one below it.
  for (let i = 0; i < count; i++) {
    const y = landing - i * rise,
      d = 5 + i * run,
      a = 13 + i * 0.67,
      b = a - 0.67
    // Extend a centimetre under the next riser: separately rounded float
    // endpoints on consecutive treads otherwise leave sub-mm collision gaps.
    face(
      [
        [-a, y, d - 0.01],
        [a, y, d - 0.01],
        [a, y, d + run],
        [-a, y, d + run],
      ],
      0xd2cbc0,
    )
    panel(0, d + run, a * 2, y - rise, y - 0.034, granite)
    panel(0, d + run, a * 2, y - 0.034, y, cream)
    for (const s of sides) {
      face(
        [
          [s * a, y, 5],
          [s * a, y, d + run],
          [s * a, y - rise, d + run],
          [s * a, y - rise, 5],
        ],
        shade,
      )
      // Continue the run down both sides of the staircase.
      if (i)
        face(
          [
            [s * a, y, 5],
            [s * a, y, d - 0.01],
            [s * b, y, d - 0.01],
            [s * b, y, 5],
          ],
          0xccc7bf,
        )
    }
  }
  for (const s of sides) {
    // Recessed footlights trace the center rails down to the plaza.
    const x = s * 4.31
    for (let i = 0; i < count; i++)
      panel(
        x,
        5.01 + (i + 1) * run,
        0.57,
        landing - i * rise - 0.122,
        landing - i * rise - 0.064,
        lamp,
        9,
      )
    for (const i of [0, 4, 8, 12, 16, 20, 24, count]) {
      const d = 5.18 + i * run,
        y = landing - i * rise
      box(x, 0.076, d - 0.04, d + 0.04, y, y + 0.94, iron)
    }
    for (const edge of sides) {
      const u = x + edge * 0.04
      face(
        [
          [u, 0.94, 18.18],
          [u, landing + 0.94, 5.18],
          [u, landing + 0.86, 5.18],
          [u, 0.86, 18.18],
        ],
        iron,
      )
    }
    face(
      [
        [x - 0.04, 0.94, 18.18],
        [x - 0.04, landing + 0.94, 5.18],
        [x + 0.04, landing + 0.94, 5.18],
        [x + 0.04, 0.94, 18.18],
      ],
      bronze,
    )
    // Openwork iron screens across the two upper landings.
    for (const h of [0.14, 1.03]) box(s * 16.8, 9.7, 4.19, 4.27, landing + h - 0.07, landing + h, iron)
    for (let i = -4; i <= 4; i++) {
      const u = s * 16.8 + i * 1.06
      box(u, 0.066, 4.18, 4.28, landing, landing + 1.05, iron)
      if (i !== 4)
        for (const side of sides) {
          const a = u + 0.53 - side * 0.51,
            b = u + 0.53 + side * 0.51
          face(
            [
              [a, landing + 0.12, 4.205],
              [b, landing + 0.96, 4.205],
              [b, landing + 1.02, 4.205],
              [a, landing + 0.18, 4.205],
            ],
            iron,
          )
        }
    }
  }
}

function gallery({ box, panel, arc }, side) {
  const center = 59.68 * side
  box(center, 58.57, -4.71, -2.86, -1.42, 27.78, limestone)
  box(center, 58.63, -4.45, -2.61, -1.32, 4.76, stone)
  for (let j = 1; j < 7; j++) panel(center, -2.59, 58.4, j * 0.66, j * 0.66 + 0.043, shade)
  for (const [h, d] of [
    [4.65, -2.18],
    [6.49, -2.45],
    [16.86, -2.26],
    [19.33, -2.1],
    [25.41, -2.13],
    [27.49, -2.44],
  ]) {
    box(center, 58.75, -3.35, d, h - 0.26, h, ochre)
    box(center, 58.79, -3.3, d + 0.24, h, h + 0.28, cream)
  }
  for (let i = 0; i < 9; i++) {
    const x = side * (33.97 + i * 6.41)
    panel(x, -2.55, 2.04, 0.85, 3.91, iron)
    panel(x, -2.48, 1.72, 1.1, 3.63, glass)
    for (const j of [-1, 0, 1]) panel(x + j * 0.39, -2.42, 0.077, 1.1, 3.63, iron)
    panel(x, -2.81, 3.39, 6.48, 13.5, recess)
    panel(x, -2.73, 2.94, 6.49, 13.5, glass)
    panel(x, -2.66, 0.18, 6.49, 13.5, iron)
    panel(x, -2.64, 2.99, 11.76, 11.95, iron)
    arc(x, 13.5, 12, [
      [0, -2.68],
      [1.46, -2.68, glass],
      [1.7, -2.49, iron],
      [1.91, -2.08, cream],
      [2.16, -2.85, ochre],
    ])
    box(x, 0.46, -2.81, -2, 15.28, 15.92, stone)
    box(x + side * 3.19, 0.87, -2.92, -2.53, 4.94, 16.62, stone)
    box(x + side * 3.19, 1.27, -2.83, -2.25, 15.94, 16.6, cream)
    for (const y of [17.24, 21.7]) {
      panel(x, -2.8, 5.04, y, y + 1.46, ochre)
      panel(x, -2.77, 4.86, y + 0.09, y + 1.37, limestone)
    }
  }
}

function fountain({ face, box, panel }, side) {
  // Square bounds in the bundled pedestrian polygon, round spray inside.
  const x = 38.5 * side,
    d = 11.83,
    r = 6.82,
    granite = 0x827972
  box(x, 13.62, d - r, d + r, 0, 0.31, granite)
  for (const s of sides) {
    box(x + s * 6.52, 0.64, d - r - 0.02, d + r + 0.02, 0.31, 0.54, 0xaca097)
    box(x, 12.4, d + s * 6.52 - 0.3, d + s * 6.52 + 0.3, 0.31, 0.54, 0xaca097)
    panel(x + s * 5.95, d + r + 0.02, 0.44, 0.09, 0.16, lamp, 9)
  }
  face(
    [
      [x - 6.21, 0.43, d - 6.23],
      [x + 6.21, 0.43, d - 6.23],
      [x + 6.21, 0.43, d + 6.23],
      [x - 6.21, 0.43, d + 6.23],
    ],
    0x3d818c,
  )
  for (let i = 0; i < 28; i++) {
    const theta = (i * Math.PI) / 14,
      c = Math.cos(theta),
      s = Math.sin(theta)
    function jet(t, w, h) {
      const a = 1.34 + 4.48 * t
      return [
        x + c * a - w * s,
        0.43 + (1.74 + 0.4 * Math.sin(3 * theta)) * 4 * t * (1 - t) + h,
        d + s * a + w * c,
      ]
    }
    for (let j = 0; j < 10; j++) {
      const t = j * 0.1,
        b = (j + 1) * 0.1
      face([jet(t, -0.061, 0), jet(t, 0.061, 0), jet(b, 0.061, 0), jet(b, -0.061, 0)], 0x9be0ff, 1, 9)
      face([jet(t, 0, -0.057), jet(t, 0, 0.057), jet(b, 0, 0.057), jet(b, 0, -0.057)], 0xdcf8ff, 1, 9)
    }
    const u = x + 5.82 * c,
      v = d + 5.82 * s
    face(
      [
        [u - 0.15, 0.45, v],
        [u, 0.45, v + 0.16],
        [u + 0.15, 0.45, v],
        [u, 0.45, v - 0.16],
      ],
      cream,
      1,
      9,
    )
  }
}

function tree({ box, face }, x, d) {
  box(x, 1.3, d - 0.65, d + 0.65, 0.06, 0.09, bronze)
  box(x, 0.24, d - 0.12, d + 0.12, 0.09, 4.8, 0x7e6247)
  const top = 6.5 + Math.cos(x + d) * 0.6
  function p(i, h, r) {
    const theta = (i * Math.PI) / 4
    return [x + Math.cos(theta) * r, h, d + Math.sin(theta) * r]
  }
  for (let i = 0; i < 8; i++) {
    const r = 1.86 + 0.21 * Math.cos(x + d)
    face([[x, 2.5, d], p(i, 4.2, r), p(i + 1, 4.2, r)], 0x557348, i % 2 ? 0.86 : 1)
    face(
      [p(i, 4.2, r), p(i + 1, 4.2, r), p(i + 1, top - 0.92, 1.34), p(i, top - 0.92, 1.34)],
      0x749653,
      i % 2 ? 1 : 0.95,
    )
    face([p(i, top - 0.92, 1.34), p(i + 1, top - 0.92, 1.34), [x, top, d]], 0x92ac69)
  }
}

function plaza(m) {
  const { box } = m
  box(0, 189, -4.6, 24.5, -1.46, 0, 0xc3b7aa)
  for (const side of sides) {
    gallery(m, side)
    fountain(m, side)
    for (let i = 0; i < 12; i++) box((8 * i + 4) * side, 0.11, 0.17, 24.48, 0, 0.01, 0xab9c91)
    for (const x of [55.84, 72.35]) {
      // Paved tree courts north and south of the basins.
      box(x * side, 13.75, 4.52, 16.66, 0, 0.04, cream)
      box(x * side, 13.33, 4.73, 16.45, 0.04, 0.06, 0xa7998a)
      for (const i of [-4.4, 0, 4.4]) for (const d of [6.7, 14.32]) tree(m, x * side + i, d)
    }
  }
}

export function metsteps() {
  const batch = new Batch()
  const m = frame(batch)
  plaza(m)
  steps(m)
  hall(m)
  return batch.pack()
}
