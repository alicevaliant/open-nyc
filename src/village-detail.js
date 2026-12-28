import earcut from 'earcut'
import { TILE } from './geo.js'
import { storefront } from './shop-kit.js'

// Street furniture and relief only. The adjoining tiles retain the building
// shells, picking records, street trees and sign slots. See surveys/village-detail.json.
const iron = 0x252c31
const stone = 0xafa699
const unit = TILE / 4096

// Follow the circular walk, not the POI label near the northeast planting bed.
function fountain(m) {
  const steps = 24
  let ring
  function turn(radius, height, color, kind = 0) {
    const next = []
    for (let i = 0; i < steps; i++) {
      const a = (i * 2 * Math.PI) / steps
      next.push(
        m.vertex(
          86.2 + radius * Math.sin(a),
          height - 0.68,
          -2781.2 + radius * Math.cos(a),
          color,
          0.87 + 0.19 * Math.sin(a),
          kind,
        ),
      )
    }
    if (ring)
      for (let i = 0; i < steps; i++) {
        const j = (i + 1) % steps
        m.quad(ring[i], ring[j], next[j], next[i])
      }
    ring = next
  }
  turn(3.45, 0.02, stone)
  turn(3.45, 0.2, stone)
  turn(3.54, 0.24, 0xe3d8bd)
  turn(3.54, 0.35, 0xd0c4ac)
  turn(3.15, 0.35, 0xe8ddc6)
  turn(3.15, 0.26, 0x837c73)
  ring = null
  turn(3.15, 0.26, 0x628e92)
  turn(0.52, 0.26, 0x628e92)
  ring = null
  turn(0.54, 0.24, iron)
  turn(0.48, 0.65, 0x455250)
  turn(0.34, 0.72, iron)
  for (const [h, r] of [
    [1.68, 1.56],
    [2.74, 0.83],
    [3.72, 0.44],
  ]) {
    turn(r * 0.22, h - 0.54, 0x243333)
    turn(r * 0.77, h - 0.29, 0x364745)
    turn(r, h - 0.07, 0x536360)
    turn(r * 1.04, h, 0x273b39)
    turn(r * 0.21, h - 0.07, 0x598b8b)
    turn(r * 0.17, h + 0.12, 0x212e30)
    turn(r * 0.22, h + 0.23, 0x4e625e)
  }
  turn(0.02, 4.04, iron)
}

// Point the frame's right side along the fence or the façade. All elevations
// in this frame are measured up from the sidewalk.
function span(m, [x, z], [X, Z]) {
  const width = Math.hypot(X - x, Z - z)
  const frame = storefront(m, (X + x) / 2, (Z + z) / 2, (z - Z) / width, (X - x) / width)
  return { ...frame, width }
}

function gate({ panel, stroke, width }) {
  const half = width / 2
  for (const x of [-half, half]) {
    panel(x, 0, 0.08, 0.15, 2.29, iron, 0.16)
    for (const h of [0.13, 1.85, 2.24]) panel(x, h, 0.12, 0.23, 0.09, iron, 0.24)
    panel(x, 2.32, 0.04, 0.07, 0.18, iron, 0.08)
  }
  // A shallow peaked arch with open iron circles tapering to the piers.
  for (let i = -5; i <= 5; i++) {
    const x = (i * width) / 11,
      r = 0.153 - 0.016 * Math.abs(i)
    const y = 2.84 - 0.67 * (x / half) ** 2
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4,
        b = a + Math.PI / 4
      stroke(
        x + r * Math.sin(a),
        y + r * Math.cos(a),
        x + r * Math.sin(b),
        y + r * Math.cos(b),
        0,
        0.03,
        iron,
      )
    }
    if (Math.abs(i) === 5) {
      for (const d of [-1, 1])
        stroke(x, y + d * r, Math.sign(i) * half, 2.15 + d * 0.06, 0.01, 0.045, iron)
    }
    if (i === 5) break
    const X = ((i + 1) * width) / 11,
      Y = 2.84 - 0.67 * (X / half) ** 2
    for (const d of [-1, 1])
      stroke(x, y + d * r, X, Y + d * (0.153 - 0.016 * Math.abs(i + 1)), 0.01, 0.045, iron)
  }
}

function fence({ width, panel, face }) {
  const n = Math.ceil(width / 0.18)
  panel(0, -0.1, 0.1, width, 0.27, stone, 0.2)
  for (const h of [0.24, 1.18, 1.31]) panel(0, h, 0.036, width, 0.043, iron, 0.072)
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * width
    const major = i % 10 === 0
    panel(x, 0.17, 0.019, major ? 0.066 : 0.029, major ? 1.34 : 1.23, iron)
    face(
      [
        [x, 0.17, -0.025],
        [x, 0.17, 0.02],
        [x, 1.4, 0.02],
        [x, 1.4, -0.025],
      ],
      iron,
    )
    if (major)
      face(
        [
          [x, 1.4, 0.022],
          [x + 0.081, 1.52, 0.022],
          [x, 1.67, 0.022],
          [x - 0.081, 1.52, 0.022],
        ],
        iron,
      )
  }
}

// Low clipped planting, broken into facets rather than planting new tree
// instances on top of the neighborhood inventory. The beds taper to points
// clear of the paths and their entrance gates.
function bed(m, ring) {
  const cx = ring.reduce((a, [x]) => a + x, 0) / ring.length
  const cz = ring.reduce((a, [, z]) => a + z, 0) / ring.length
  const topFace = ring.map(([x, z]) => m.vertex(x, -0.45, z, 0x546039))
  for (const index of earcut(ring.flat())) m.indices.push(topFace[index])
  let n = 0
  for (let i = 0; i < ring.length; i++) {
    const [x, z] = ring[i],
      [X, Z] = ring[(i + 1) % ring.length]
    const len = Math.hypot(X - x, Z - z)
    const a = m.vertex(x, -0.45, z, stone),
      b = m.vertex(X, -0.45, Z, stone)
    m.quad(a, b, m.vertex(X, -0.69, Z, stone, 0.71), m.vertex(x, -0.69, z, stone, 0.71))
    const count = Math.ceil(len / 1.34)
    for (let j = 0; j < count; j++) {
      const t = (j + 0.5) / count
      const u = cx * 0.19 + 0.81 * (x + (X - x) * t),
        v = cz * 0.19 + 0.81 * (z + (Z - z) * t)
      const h = 0.06 + 0.21 * Math.sin(++n * 3.41)
      const color = [0x58783a, 0x456940, 0x6a843c, 0x3d6243][n % 4]
      const top = m.vertex(u, h + 0.22, v, color, 1.19)
      const edge = (k, base = false) => {
        const a = (k * Math.PI) / 3,
          r = base ? 0.6 : 0.74
        return m.vertex(
          u + r * Math.cos(a),
          base ? -0.46 : h - 0.07,
          v + r * Math.sin(a),
          color,
          base ? 0.5 : 1,
        )
      }
      let prev = edge(0),
        bottom = edge(0, true)
      for (let k = 1; k <= 6; k++) {
        const cur = edge(k)
        m.indices.push(prev, cur, top)
        const next = edge(k, true)
        m.quad(prev, cur, next, bottom)
        bottom = next
        prev = cur
      }
    }
  }
}

function jacksonSquare(m) {
  // Walkable paving under the fountain and through all three gates. Carry
  // it across the low gap where the two sidewalk strips meet at the point.
  m.flat(
    [
      [94.14, -2807.9],
      [111.79, -2769.43],
      [60.65, -2769.43],
      [78.75, -2788.44],
    ],
    -0.668,
    0xbab2a9,
    -10,
  )
  fountain(m)
  bed(m, [
    [65.2, -2771.1],
    [76.3, -2783.8],
    [71.4, -2775.8],
    [73, -2772.2],
    [82.7, -2771.6],
  ])
  bed(m, [
    [82, -2790.7],
    [93.75, -2804.25],
    [99.93, -2790.74],
    [94, -2800.1],
  ])
  bed(m, [
    [90, -2771.05],
    [105.8, -2772.1],
    [106.7, -2776],
    [103.5, -2783.4],
    [109.15, -2771.05],
  ])
}

function perimeter(m) {
  const corners = [
    [63, -2770.3],
    [93.96, -2805.9],
    [110.36, -2770.3],
  ]
  for (const [i, f] of [0.49, 0.49, 0.51].entries()) {
    const a = corners[i],
      b = corners[(i + 1) % 3]
    const half = 1.8 / Math.hypot(a[0] - b[0], a[1] - b[1])
    const point = (t) => a.map((v, j) => v + (b[j] - v) * t)
    const left = point(f - half),
      right = point(f + half)
    fence(span(m, a, left))
    gate(span(m, left, right))
    fence(span(m, right, b))
  }
}

// Left to right looking southeast. Small offsets in the three frontages
// matter: use each wall's actual pair of OpenFreeMap grid vertices.
const row = [
  [74, -6045],
  [67, -6036],
  [57, -6025],
  [48, -6015],
].map(([x, z]) => [x * unit, z * unit])

function house({ width, panel, stroke, face }, i) {
  const w = width - 0.013
  const h = [11.3, 11.7, 11.6][i] + 0.68
  const trim = [0x493536, 0x433433, 0x59443b][i]
  const frame = 0x302b2b
  // Three distinct painted storefront surrounds. Leave the fascia clear for
  // the live signs instead of freezing the tenants in the reference photo.
  panel(0, 0, 0.04, w, 4.04, trim, 0.05)
  const door = -w / 3
  panel(door, 0, 0.062, 1.38, 3.3, frame)
  panel(door, 0.09, 0.073, 1.14, 2.42, 0x503a33)
  for (const d of [-0.24, 0.24]) {
    panel(door + d, 0.25, 0.085, 0.36, 0.54, trim, 0.018)
    panel(door + d, 0.94, 0.085, 0.36, 1.4, i === 1 ? 0x402f2b : 0x34434a, 0.018)
  }
  panel(door + 0.42, 0.98, 0.14, 0.045, 0.25, 0xd3ab69, 0.06)
  if (i === 1) {
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 8,
        b = a + Math.PI / 8
      const edge = (t) => [door + 0.63 * Math.cos(t), 2.64 + 0.59 * Math.sin(t), 0.09]
      const center = [door, 2.64, 0.09]
      face([center, edge(a), edge((a + b) / 2), edge(b)], 0x728084)
      if (k % 2 === 0) stroke(door, 2.64, ...edge(a).slice(0, 2), 0.1, 0.032, frame)
    }
  } else panel(door, 2.63, 0.082, 1.18, 0.55, 0x5d6363)
  const bay = (w * 0.605) / 3
  for (let j = 0; j < 3; j++) {
    const x = w / 6 + (j - 1) * bay
    panel(x, 0.32, 0.074, bay - 0.06, 2.71, frame)
    panel(x, 0.45, 0.087, bay - 0.15, 2.03, 0x233034, 0, 9.25, 0x806548)
    panel(x, 2.55, 0.087, bay - 0.15, 0.39, 0x40535b)
  }
  panel(0, 3.93, 0.18, w, 0.13, frame, 0.18)
  panel(0, 4.06, 0.051, w, h - 4.06, [0xa4543f, 0x9d543f, 0xb06448][i], 0.055)
  for (let j = 0; j < 3; j++)
    for (let floor = 0; floor < 2; floor++) {
      const x = ((j - 1) * w) / 3,
        y = 4.46 + (h - 4.18) * 0.5 * floor
      const ww = w * 0.178
      panel(x, y, 0.084, ww, 2.64, frame, 0.04)
      panel(x, y + 0.07, 0.096, ww - 0.13, 2.5, 0x39434a, 0, 9.42, 0x9aafaf)
      for (const a of [-1, 1]) panel(x + (a * ww) / 6, y + 0.07, 0.111, 0.026, 2.5, frame)
      for (const b of [0.65, 1.28, 1.93]) panel(x, y + b, 0.115, ww, b === 1.28 ? 0.074 : 0.032, frame)
      panel(x, y - 0.11, 0.186, ww + 0.22, 0.11, trim, 0.15)
      panel(x, y + 2.64, 0.145, ww + 0.17, 0.16, trim, 0.11)
      panel(x, y + 2.8, 0.203, ww + 0.33, 0.063, 0x79544a, 0.16)
      if (j === 1 && (i === 1 || (i === 0 && floor === 1))) {
        panel(x, y, 0.43, 0.78, 0.42, 0xc2bfad, 0.34)
        for (let k = 0; k < 5; k++) panel(x, y + 0.065 + k * 0.065, 0.44, 0.65, 0.037, iron)
      }
    }
  panel(0, h - 0.55, 0.185, w, 0.34, trim, 0.18)
  panel(0, h - 0.21, 0.36, w, 0.21, frame, 0.36)
  for (let k = 0; k < 21; k++)
    panel(((k + 0.5) / 21 - 0.5) * w, h - 0.42, 0.254, 0.12, 0.2, 0x725047, 0.08)
}

export function villageDetail(m) {
  jacksonSquare(m)
  // Jane Street refuge, inside the mapped garden and off the diagonal crossing.
  bed(m, [
    [0.1, -2700.2],
    [0.7, -2701.83],
    [4, -2702.63],
    [3.67, -2700.25],
  ])
  for (let i = 0; i < 3; i++) house(span(m, row[i], row[i + 1]), i)
  // Ironwork stays in the rendering, never in the walking surface.
  m.walkIndex = m.indices.slice()
  perimeter(m)
}
