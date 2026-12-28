import earcut from 'earcut'
import { parkFixtures } from './park-fixtures.js'
import { geographic, project, rad } from './geo.js'
import { Batch } from './tiles.js'
import { openFences } from './fences.js'
import mapped from './dog-runs.json' with { type: 'json' }

// Washington Square dog runs, © OpenStreetMap contributors, ODbL, 2026-12-27.
// Gates 3581500675, 11436266384 and 11436266734 are on connecting footpaths.
const grade = -0.84
const iron = 0x293c3c
const runs = [
  // Fence 1232818474 ends at the Park House; the last four edges are its wall.
  enclosure(336863051, [3, 13], 1.28, 4),
  enclosure(1232818504, [18], 1),
]

export const dogRunFences = runs.flatMap(({ spans }) => spans.map(({ start, end }) => [start, end]))

function enclosure(id, gates, height, wallEdges = 0) {
  const ring = mapped[id].map(([lon, lat]) => {
    const { x, z } = project(lon, lat)
    return [x, z]
  })
  const spans = []
  for (let i = 0; i < ring.length - wallEdges; i++) {
    const j = (i + 1) % ring.length
    const [x, z] = ring[i],
      [X, Z] = ring[j]
    const angle = Math.atan2(Z - z, X - x)
    const gate = gates.includes(i),
      latch = gates.includes(j)
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const start = gate ? [x + 0.8 * c, z + 0.8 * s] : ring[i]
    const end = latch ? [X - 0.8 * c, Z - 0.8 * s] : ring[j]
    spans.push({ start, end, angle, gate })
    if (latch) {
      // Both rings run counterclockwise on the map. Swing the gate into the run.
      spans.push({
        start: end,
        end: [end[0] + 1.45 * s, end[1] - 1.45 * c],
        angle: angle - Math.PI / 2,
        leaf: true,
      })
    }
  }
  return { ring, spans, height }
}

function frame(m, x, z, angle, scale = 1) {
  const c = Math.cos(angle) * scale,
    s = Math.sin(angle) * scale
  function vertex(u, h, v, color, light = 1) {
    return m.vertex(x + u * c - v * s, grade + h * scale, z + u * s + v * c, color, light)
  }
  function cap(row) {
    for (let i = 2; i < row.length; i++) m.indices.push(row[0], row[i - 1], row[i])
  }
  function bridge(a, b) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length
      m.quad(a[i], a[j], b[j], b[i])
    }
  }
  function box(u, v, width, depth, bottom, top, color) {
    const row = (h, light) => [
      vertex(u - width / 2, h, v - depth / 2, color, light * 0.86),
      vertex(u + width / 2, h, v - depth / 2, color, light),
      vertex(u + width / 2, h, v + depth / 2, color, light),
      vertex(u - width / 2, h, v + depth / 2, color, light * 0.86),
    ]
    const a = row(bottom, 0.74),
      b = row(top, 1.1)
    cap(a)
    bridge(a, b)
    cap(b)
  }
  // Sweep horizontal rings (or transverse sections down a dog's spine).
  function loft(color, n, rows, along = false) {
    let last
    for (const [u, h, v, r, depth = r] of rows) {
      const row = Array.from({ length: n }, (_, i) => {
        const a = (i * 2 * Math.PI) / n
        const d = r * Math.cos(a)
        return vertex(
          u + (along ? 0 : d),
          h + (along ? d : 0),
          v + depth * Math.sin(a),
          color,
          0.88 + 0.21 * Math.cos(a + (along ? 0.3 : 2.5)),
        )
      })
      if (last) bridge(last, row)
      else cap(row)
      last = row
    }
    cap(last)
  }
  return { vertex, box, loft, cap }
}

function fence(m, span, height) {
  const {
    start: [x, z],
    end: [X, Z],
    angle,
    gate,
    leaf,
  } = span
  const length = Math.hypot(X - x, Z - z)
  const { vertex, box, cap } = frame(m, x, z, angle)
  const bays = Math.ceil(length / 2.2)
  for (let i = 0; i < bays; i++) {
    const u = (length * i) / bays
    box(u, 0, 0.083, 0.083, -0.1, gate ? 1.56 : height + 0.045, iron)
  }
  if (leaf) {
    box(length, 0, 0.049, 0.049, 0.055, height, iron)
    box(length - 0.05, 0, 0.18, 0.064, height - 0.19, height - 0.14, 0xb5ac92)
  }
  for (const h of [0.1, height]) box(length / 2, 0, length, 0.055, h - 0.045, h, iron)
  // Crossed strips keep the narrow palings visible from both sides and along the fence.
  const bars = Math.round(length / 0.145)
  for (let i = 1; i < bars; i++) {
    const u = (length * i) / bars
    for (const [a, b] of [
      [0.013, 0],
      [0, 0.013],
    ]) {
      const point = (k, h) => vertex(u + k * a, h, k * b, iron)
      m.quad(point(-1, 0.1), point(1, 0.1), point(1, height), point(-1, height))
    }
  }
  if (!gate) return
  // Enamel paw marker beside each open gate.
  box(0.23, 0.065, 0.55, 0.038, 1.03, 1.59, 0x146452)
  for (const side of [0.041, 0.089]) {
    function pad(u, h, r) {
      cap(
        Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4
          return vertex(0.23 + u + r * Math.cos(a), h + r * Math.sin(a), side, 0xfff7d8)
        }),
      )
    }
    pad(0, 1.235, 0.108)
    for (const k of [-1, 1]) {
      pad(k * 0.057, 1.414, 0.047)
      pad(k * 0.152, 1.344, 0.043)
    }
  }
}

const cream = 0xffecd2,
  black = 0x302c2b,
  cocoa = 0x804127
const retriever = [0xe7a352, 0xbe682c, 0xf4c074, 0xc62c30]
const collie = [black, black, cream, 0x12b2ae, true]
const terrier = [cream, cocoa, cream, 0x2770ac]
const shepherd = [0xae612a, black, 0x593321, 0x52ad76, true]
const chocolate = [cocoa, 0x522915, 0xa9643c, 0xf89a21]

// Local +u points toward the nose. Vary shoulder height, stride and head
// carriage so pairs play-bow, greet each other and chase the same ball.
function dog(m, x, z, direction, size, coat, pose) {
  const { loft, box, vertex, cap } = frame(m, x, z, direction * rad, size)
  const [fur, ear, bib, collar, pointed] = coat
  const bow = pose === 'bow',
    run = pose === 'run'
  const shoulders = bow ? 0.22 : 0.47
  const head = bow ? 0.33 : run ? 0.59 : 0.71
  const chin = run || bow ? 0.42 : 0.36
  const ink = 0x17171c
  cap(
    Array.from({ length: 10 }, (_, i) => {
      const a = (i * Math.PI) / 5
      return vertex(0.035 + 0.56 * Math.cos(a), 0.009, 0.21 * Math.sin(a), 0xa0886d)
    }),
  )
  loft(
    fur,
    8,
    [
      [-0.36, 0.45, 0, 0.075],
      [-0.25, 0.45, 0, 0.15, 0.135],
      [-0.08, bow ? 0.39 : 0.46, 0, 0.13, 0.11],
      [0.2, shoulders, 0, 0.18, 0.14],
      [0.33, shoulders, 0, 0.096],
    ],
    true,
  )
  loft(bib, 6, [
    [0.245, shoulders - 0.126, 0, 0.08],
    [0.26, shoulders, 0, 0.146],
    [chin, head, 0, 0.112],
  ])
  const neck = shoulders + (head - shoulders) * 0.39
  loft(collar, 8, [
    [0.3, neck - 0.018, 0, 0.146],
    [0.31, neck + 0.032, 0, 0.144],
  ])
  loft(fur, 8, [
    [chin - 0.01, head - 0.11, 0, 0.091],
    [chin, head, 0, 0.157, 0.139],
    [chin, head + 0.089, 0, 0.128],
    [chin, head + 0.135, 0, 0.082],
  ])
  loft(
    bib,
    6,
    [
      [chin + 0.072, head - 0.04, 0, 0.089, 0.101],
      [chin + 0.25, head - 0.052, 0, 0.052, 0.066],
    ],
    true,
  )
  box(chin + 0.254, 0, 0.045, 0.082, head - 0.047, head + 0.004, ink)
  box(chin + 0.194, 0, 0.043, 0.055, head - 0.158, head - 0.09, 0xef7585)
  for (const k of [-1, 1]) {
    box(chin + 0.125, k * 0.076, 0.025, 0.032, head + 0.008, head + 0.042, ink)
    if (pointed) {
      loft(ear, 4, [
        [chin - 0.03, head + 0.072, k * 0.087, 0.08],
        [chin - 0.06, head + 0.249, k * 0.128, 0.008],
      ])
    } else {
      loft(ear, 5, [
        [chin - 0.05, head - 0.104, k * 0.153, 0.04, 0.019],
        [chin - 0.041, head + 0.033, k * 0.14, 0.094, 0.04],
        [chin - 0.04, head + 0.113, k * 0.082, 0.048],
      ])
    }
    for (const front of [false, true]) {
      const u = front ? 0.218 : -0.232
      const v = k * 0.082
      const foot = u + (front && bow ? 0.31 : run ? k * 0.22 : k * 0.04)
      const lift = run && k > 0 ? 0.087 : 0
      loft(fur, 4, [
        [foot, lift + 0.03, v, 0.04],
        [(u + foot) / 2 + (front ? -0.03 : 0.04), lift + (bow && front ? 0.09 : 0.19), v, 0.048],
        [u, front ? shoulders : 0.46, v, front ? 0.066 : 0.1],
      ])
      box(foot + 0.015, v, 0.103, 0.075, lift, lift + 0.062, bib)
    }
  }
  loft(
    fur,
    5,
    [
      [-0.29, 0.5, 0, 0.05],
      [-0.48, 0.58, 0.035, 0.059],
      [run ? -0.7 : -0.55, run ? 0.61 : 0.75, 0.07, 0.028],
    ],
    true,
  )
}

function ball(m, x, z) {
  frame(m, x, z, 0).loft(0xd8f134, 6, [
    [0, 0, 0, 0.022],
    [0, 0.05, 0, 0.054],
    [0, 0.1, 0, 0.022],
  ])
}

function bubbler(m, x, z) {
  const { loft } = frame(m, x, z, 0.5)
  loft(0x335e53, 8, [
    [0, 0, 0, 0.21],
    [0, 0.11, 0, 0.121],
    [0, 0.82, 0, 0.106],
  ])
  for (const [h, v] of [
    [0.89, 0],
    [0.13, 0.32],
  ]) {
    loft(0x81938f, 10, [
      [0, h - 0.13, v, 0.139],
      [0, h, v, 0.23],
    ])
    loft(0x8bd7de, 10, [
      [0, h, v, 0.203],
      [0, h + 0.008, v, 0.204],
    ])
  }
}

// The big run has seating around a shade tree. Approximate with six slatted
// seats around the existing canopy; the four small-run seats are mapped separately.
function treeSeats(m) {
  const benches = []
  for (let angle = 0; angle < 360; angle += 60) {
    const { lon, lat } = geographic(
      458.96 - 1.48 * Math.sin(angle * rad),
      -1859.52 + 1.48 * Math.cos(angle * rad),
    )
    benches.push([lon, lat, angle, 'brown', 1.36, true, false])
  }
  parkFixtures(m, () => grade, { benches, lamps: [] })
}

export function dogRuns() {
  const m = new Batch()
  const fences = []
  for (const { ring, spans, height } of runs) {
    const start = m.pos.length / 3
    // The pavement shader lends fine grain to the granite sand, without slab joints.
    for (const [x, z] of ring) m.vertex(x, grade, z, 0xd4bfa2, 1, -1)
    for (const i of earcut(ring.flat())) m.indices.push(start + i)
    const fenceStart = m.indices.length
    for (const panel of spans) fence(m, panel, height)
    fences.push([fenceStart, m.indices.length])
  }
  treeSeats(m)
  bubbler(m, 450.5, -1874.7)
  dog(m, 450.9, -1870.9, 25, 1.1, retriever, 'bow')
  dog(m, 453.6, -1869.7, 205, 0.96, collie)
  ball(m, 452.33, -1870.23)
  dog(m, 456.4, -1868, -17, 0.9, terrier, 'run')
  dog(m, 449.1, -1864.7, -17, 1.04, shepherd, 'run')
  dog(m, 452.2, -1865.7, 152, 1.16, chocolate)
  dog(m, 443.4, -1868.6, -62, 0.92, terrier)
  dog(m, 463.8, -1861.4, 34, 1.15, retriever, 'run')
  dog(m, 466.5, -1859, 24, 0.98, collie, 'run')
  ball(m, 468.6, -1858.1)
  dog(m, 475.5, -1851.5, 165, 1.12, shepherd, 'bow')
  dog(m, 473.3, -1851, -15, 0.95, terrier)

  // Robin Kovary Run for Small Dogs, including drinking water node 11436266738.
  bubbler(m, 541.55, -1809.28)
  dog(m, 536.25, -1808.3, 40, 0.56, terrier, 'run')
  dog(m, 537.6, -1807.1, 212, 0.61, shepherd, 'bow')
  ball(m, 536.55, -1807.5)
  dog(m, 540.6, -1806.3, 200, 0.52, chocolate)
  dog(m, 542.2, -1804.1, 238, 0.48, collie, 'run')
  dog(m, 532.7, -1810.2, 5, 0.59, retriever)
  return openFences(m.pack(), fences)
}
