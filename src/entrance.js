import * as THREE from 'three'
import { Batch } from './tiles.js'

// Local meters: centered at sidewalk grade (y=0), with the stair mouth at +Z.
// All treads stay above grade so an uncut sidewalk cannot hide the stairs.
export const entranceDimensions = Object.freeze({ width: 2.08, length: 5.7, height: 2.555 })

const iron = 0x285d44
const rail = 0x3d7256
const trim = 0x548264
const stone = 0x777970
const sides = [-1, 1]
const lettering = [
  ['.###.', '#...#', '#....', '.###.', '....#', '#...#', '.###.', '.....'],
  ['.....', '.....', '#...#', '#...#', '#...#', '#..##', '.##.#', '.....'],
  ['#....', '#....', '#.##.', '##..#', '#...#', '##..#', '#.##.', '.....'],
  ['.....', '.....', '#...#', '#...#', '#.#.#', '#.#.#', '.#.#.', '.....'],
  ['.....', '.....', '.###.', '....#', '.####', '#...#', '.####', '.....'],
  ['.....', '.....', '#...#', '#...#', '#...#', '.####', '....#', '.###.'],
]

export function entrance() {
  const m = new Batch()
  const half = entranceDimensions.width / 2
  const end = entranceDimensions.length / 2
  const post = 0.88
  const front = 2.67
  const back = -2.76
  const inner = 0.79

  function panel(points, color, light = 1) {
    m.quad(...points.map((p) => m.vertex(...p, color, light)))
  }

  function floor(x, X, z, Z, y, color, light = 1) {
    panel(
      [
        [x, y, Z],
        [X, y, Z],
        [X, y, z],
        [x, y, z],
      ],
      color,
      light,
    )
  }

  function face(x, X, y, Y, z, color, light = 1, side = 1) {
    panel(
      [
        [side * x, y, z],
        [side * X, y, z],
        [side * X, Y, z],
        [side * x, Y, z],
      ],
      color,
      light,
    )
  }

  function box(x, X, y, Y, z, Z, color, closed = true) {
    panel(
      [
        [x, y, z],
        [x, y, Z],
        [x, Y, Z],
        [x, Y, z],
      ],
      color,
      0.98,
    )
    panel(
      [
        [X, y, Z],
        [X, y, z],
        [X, Y, z],
        [X, Y, Z],
      ],
      color,
      0.78,
    )
    face(x, X, y, Y, Z, color, 0.9)
    face(-X, -x, y, Y, z, color, 0.83, -1)
    if (!closed) return
    floor(x, X, z, Z, Y, color, 1.12)
    panel(
      [
        [x, y, z],
        [X, y, z],
        [X, y, Z],
        [x, y, Z],
      ],
      color,
      0.7,
    )
  }

  function shaft(x, z, w, y, Y, color, closed = true) {
    box(x - w / 2, x + w / 2, y, Y, z - w / 2, z + w / 2, color, closed)
  }

  // Stone cheek walls and coping have their dark inner faces separate from the ironwork.
  for (const side of sides) {
    const [x, X] = side === 1 ? [inner, half] : [-half, -inner]
    box(x + 0.022, X - 0.022, 0, 0.19, -end, end, stone, false)
    box(x, X, 0.19, 0.24, -end, end, 0x99998a)
    const w = side * inner
    panel(
      [
        [w, 0.02, -side * end],
        [w, 0.02, side * end],
        [w, 0.19, side * end],
        [w, 0.19, -side * end],
      ],
      0x353a37,
      0.85,
    )
  }
  box(-inner, inner, 0, 0.24, -end, -2.68, stone)

  // A compressed stair profile, picked out by metal nosings and deepening shadows.
  const stairStart = 2.7
  floor(-inner, inner, stairStart, end, 0.21, 0x7e7c70)
  face(-inner, inner, 0, 0.21, end, 0x625e54, 0.94)
  for (let i = 0; i < 8; i++) {
    const z = stairStart - i * 0.34
    const top = 0.185 - i * 0.022
    const tread = [0x666560, 0x585956, 0x50514e, 0x454846, 0x3a3e3d, 0x303435, 0x262c2e, 0x1c2427][i]
    const edge = [0xb5a488, 0x969488, 0x82847e, 0x717571, 0x5d6462, 0x4b5352, 0x394344, 0x2c3739][i]
    face(-inner, inner, top, top + (i ? 0.022 : 0.025), z, 0x252a28, 0.9, -1)
    floor(-inner, inner, z - 0.34, z - 0.026, top, tread)
    floor(-inner, inner, z - 0.026, z, top, edge)
  }
  // The stair disappears into an unlit landing. A small lip hides the seam at its rear.
  panel(
    [
      [-inner, 0.031, stairStart - 8 * 0.34],
      [inner, 0.031, stairStart - 8 * 0.34],
      [inner, 0.013, -2.68],
      [-inner, 0.013, -2.68],
    ],
    0x090e11,
  )

  for (const side of sides) {
    const x = side * post
    for (const [y, h, w, color] of [
      [0.31, 0.035, 0.064, iron],
      [0.91, 0.036, 0.055, iron],
      [0.981, 0.064, 0.092, rail],
    ])
      box(x - w / 2, x + w / 2, y, y + h, back, front, color)

    for (let i = 1; i < 20; i++) {
      const z = back + ((front - back) * i) / 20
      if (i % 5 === 0) {
        shaft(x, z, 0.099, 0.24, 1.064, rail, false)
        shaft(x, z, 0.125, 1.04, 1.104, trim)
      } else shaft(x, z, 0.028, 0.33, 1, iron, false)
    }
    shaft(x, back, 0.108, 0.24, 1.08, iron, false)
    shaft(x, back, 0.153, 1.068, 1.118, trim)

    // Molded newel and globe: profile rings carry their own baked reflections.
    shaft(x, front, 0.169, 0.21, 0.34, rail)
    shaft(x, front, 0.106, 0.33, 2.25, iron, false)
    shaft(x, front, 0.134, 1.01, 1.092, trim)
    shaft(x, front, 0.164, 2.24, 2.293, rail)
    const top = m.vertex(x, entranceDimensions.height, front, 0xfff7d4, 1.13)
    const bottom = m.vertex(x, 2.27, front, 0x215645, 0.83)
    const rings = [
      [2.294, 0.089, 0x368368],
      [2.349, 0.138, 0x75bd91],
      [2.408, 0.151, 0xc1e3ae],
      [2.471, 0.133, 0xf2edc6],
      [2.525, 0.085, 0xfcf4d1],
    ].map(([y, radius, color]) =>
      Array.from({ length: 8 }, (_, i) => {
        const angle = (i * Math.PI) / 4
        const c = Math.cos(angle)
        const s = Math.sin(angle)
        return m.vertex(x + radius * c, y, front + radius * s, color, 0.98 - 0.09 * c + 0.07 * s)
      }),
    )
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      m.indices.push(bottom, rings[0][i], rings[0][j])
      for (let k = 1; k < rings.length; k++)
        m.quad(rings[k - 1][i], rings[k][i], rings[k][j], rings[k - 1][j])
      m.indices.push(rings.at(-1)[i], top, rings.at(-1)[j])
    }
  }
  for (const [y, h, d, color] of [
    [0.31, 0.035, 0.064, iron],
    [0.91, 0.036, 0.055, iron],
    [0.981, 0.064, 0.092, rail],
  ])
    box(-post, post, y, y + h, back - d / 2, back + d / 2, color)
  for (let i = 1; i < 9; i++) shaft(post * (i / 4.5 - 1), back, 0.029, 0.33, 1, iron, false)

  // Lettering is cut into white quad strips on both faces; no texture or route marks.
  box(-post, post, 2.018, 2.322, front - 0.038, front + 0.038, 0x111719)
  for (const side of sides) {
    const z = front + side * 0.0395
    const unit = 0.027
    for (const [i, glyph] of lettering.entries()) {
      const x = (6 * i - 17.5) * unit
      const rows = glyph.map((row) => [...row.matchAll(/#+/g)])
      for (const [j, row] of rows.entries()) {
        for (const run of row) {
          const match = (p) => p.index === run.index && p[0] === run[0]
          if (rows[j - 1]?.some(match)) continue
          let n = j + 1
          while (rows[n]?.some(match)) n++
          face(
            x + run.index * unit,
            x + (run.index + run[0].length) * unit,
            2.255 - (n - 1) * unit,
            2.255 - (j - 1) * unit,
            z,
            0xf6f4df,
            1.05,
            side,
          )
        }
      }
    }
  }

  const { position, detail, tint, index } = m.pack()
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3))
  geometry.setAttribute('detail', new THREE.BufferAttribute(detail, 3))
  geometry.setAttribute('tint', new THREE.BufferAttribute(tint, 3, true))
  geometry.setIndex(new THREE.BufferAttribute(index, 1))
  geometry.computeBoundingBox()
  return geometry
}
