import earcut from 'earcut'
import { project, rad } from './geo.js'
import { Batch } from './tiles.js'

// Fifth Avenue / 88th–89th. Local u runs away from the park; v down Fifth.
// Fitted to the bundled OpenStreetMap footprint; heights and profiles illustrative.
const origin = project(-73.959, 40.783)
const c = Math.cos(29 * rad),
  s = Math.sin(29 * rad),
  tau = 2 * Math.PI
const ivory = 0xfff9ef,
  limestone = 0xe0cfb8,
  glass = 0x364852,
  aluminum = 0x9fa7a3,
  charcoal = 0x212d37

function builder(m) {
  function vertex([u, v, h], color, light, kind = 0) {
    return m.vertex(origin.x + c * u - s * v, h - 0.68, origin.z + s * u + c * v, color, light, kind)
  }
  function quad(a, b, d, e, color, light = 1, kind) {
    m.quad(...[a, b, d, e].map((p) => vertex(p, color, light, kind)))
  }
  function wall([u, v], [x, z], lo, hi, color, light = 1, kind) {
    quad([u, v, lo], [x, z, lo], [x, z, hi], [u, v, hi], color, light, kind)
  }
  function solid(path, lo, hi, color) {
    const tris = earcut(path.flat())
    for (const h of [lo, hi]) {
      const ids = path.map((p) => vertex([...p, h], color, h === lo ? 0.55 : 0.98))
      for (const j of tris) m.indices.push(ids[j])
    }
    path.forEach((a, i) => {
      const b = path[(i + 1) % path.length],
        dx = b[0] - a[0],
        dz = b[1] - a[1]
      wall(a, b, lo, hi, color, 0.86 + (0.06 * dx - 0.15 * dz) / Math.hypot(dx, dz))
    })
  }
  function box(u, v, x, z, lo, hi, color = ivory) {
    solid(
      [
        [u, v],
        [x, v],
        [x, z],
        [u, z],
      ],
      lo,
      hi,
      color,
    )
  }
  function drum(u, v, r, lo, hi, color = ivory, n = 48) {
    solid(arc(u, v, r, 0, tau, n).slice(1), lo, hi, color)
  }
  function disk(points, color, kind) {
    const ids = points.map((p) => vertex(p, color, 1, kind))
    for (let i = 2; i < ids.length; i++) m.indices.push(ids[0], ids[i - 1], ids[i])
  }
  return { vertex, quad, wall, solid, box, drum, disk }
}

function arc(u, v, r, start, end, n) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = start + ((end - start) * i) / n
    return [u + r * Math.cos(a), v + r * Math.sin(a)]
  })
}

// One continuous rising ribbon, returning under itself at each window slot.
// Start and finish the helix inside the stair tower on the north side.
function rotunda({ vertex, drum, box }, m) {
  const u = 7.85,
    v = 6.9,
    n = 80
  drum(u, v, 13.65, -1.34, 8.38)
  const point = (i, r, h) => {
    const a = -tau * (0.25 + i / n)
    return [u + r * Math.cos(a), v + r * Math.sin(a), h]
  }
  function section(j) {
    const a = (tau * j) / n,
      t = j / n,
      h = 4.22 + 4.05 * t,
      r = 13.84 + 0.98 * t
    const light = 0.865 + 0.13 * Math.sin(a) - 0.09 * Math.cos(a)
    return [
      [r, h, light],
      [r + 0.24, h + 3.22, light * 0.96],
      [r - 0.18, h + 3.22, 0.79],
      [r - 0.18, h + 3.97, 0.77],
      [r + 0.98, h + 3.97, 0.54],
      [r + 0.98, h + 4.05, 1.03],
      [r, 27.95, light],
      [17.41, 27.95, 1.03],
      [17.41, 27.24, 0.78],
      [13.3, h, 0.61],
    ]
  }
  for (let i = 0; i < 5 * n; i++) {
    const a = section(i),
      b = section(i + 1)
    function strip(j, color, kind = 0, end = j + 1) {
      const p = (k, [r, h, l]) => vertex(point(k, r, h), color, l, kind)
      m.quad(p(i, a[j]), p(i + 1, b[j]), p(i + 1, b[end]), p(i, a[end]))
    }
    if (i < 4 * n) {
      if (i < n) strip(0, ivory, 0, 9)
      strip(0, ivory)
      strip(1, aluminum)
      strip(2, i % 4 === 0 ? charcoal : 0x716856, i % 4 === 0 ? 0 : 9)
      strip(3, 0xccc1b0)
      strip(4, ivory)
    } else {
      // The parapet's lower rim spirals; its crown is level.
      strip(0, ivory, 0, 6)
      strip(6, ivory)
      strip(7, ivory)
    }
  }
  drum(u, v, 17.54, 26.83, 27.29, 0xc8c1ae, n)
  box(4.9, -13.2, 11.25, -6.4, 0, 29.42)
  box(10.3, -11.85, 15.5, -5.1, 7.9, 24.3)
}

function skylight({ quad, drum }) {
  const u = 7.85,
    v = 6.9
  for (const a of [0.2, 2.3, 4.4]) {
    const x = u + 13.15 * Math.cos(a),
      z = v + 13.15 * Math.sin(a)
    drum(x, z, 1.64, 27.24, 27.73, ivory, 24)
    drum(x, z, 1.46, 27.7, 27.86, 0x70929e, 24)
  }
  drum(u, v, 9.68, 27.26, 27.65, ivory)
  const rings = [
    [9.37, 27.65],
    [7.15, 28.52],
    [4.2, 29.22],
    [1.55, 29.56],
  ]
  for (let i = 0; i < 48; i++) {
    const p = (j, k, d = 0) => {
      const [r, h] = rings[k],
        a = (j * tau) / 48
      return [u + r * Math.cos(a), v + r * Math.sin(a), h + d]
    }
    for (let k = 0; k < 3; k++) {
      quad(
        p(i, k),
        p(i + 1, k),
        p(i + 1, k + 1),
        p(i, k + 1),
        i % 4 === 0 ? 0x80a2b0 : 0x93b2bd,
        0.94 + 0.1 * Math.sin((i * tau) / 48),
      )
      const thick = i % 4 === 0 ? 0.14 : 0.035
      quad(
        p(i, k, 0.035),
        p(i + thick, k, 0.035),
        p(i + thick, k + 1, 0.035),
        p(i, k + 1, 0.035),
        i % 4 === 0 ? ivory : glass,
      )
    }
  }
  drum(u, v, 1.61, 29.33, 29.63, ivory, 24)
  drum(u, v, 1.41, 29.61, 29.69, 0xa1c4c9, 24)
}

// Gwathmey Siegel addition: honed limestone grid interrupted by narrow ribbons
// on the park side, and a tall glazed cut into the end wall on 89th.
function annex({ box, wall }) {
  box(12.9, -35.1, 22.55, -5.45, -1.35, 41.48, limestone)
  box(14.2, -32.6, 21.1, -9.5, 41.42, 42.61, 0xb9afa4)
  for (let i = 0; i < 5; i++) box(14.8, -31 + i * 4.5, 20.5, -27.3 + i * 4.5, 42.6, 43, aluminum)
  const joint = 0xb9ab9b
  for (let j = 1; j < 27; j++) {
    const h = 1.53 * j
    wall([12.866, -35.1], [12.866, -5.45], h, h + 0.044, joint)
    wall([12.9, -35.14], [22.55, -35.14], h, h + 0.044, joint, 0.82)
    if (j % 2 === 0) wall([12.861, -35.1], [12.861, -5.45], h + 0.28, h + 0.31, joint)
  }
  for (let j = 1; j < 18; j++) {
    const z = -35.1 + j * 1.64
    wall([12.879, z], [12.879, z + 0.035], 0, 41.48, joint)
  }
  for (let j = 0; j < 4; j++) {
    const h = 26.5 + 3.06 * j
    box(12.74, -23, 12.94, -12.74, h, h + 0.74, charcoal)
    for (let k = 0; k < 9; k++) {
      const z = -22.88 + 1.11 * k
      wall(
        [12.71, z],
        [12.71, z + 1.02],
        h + 0.08,
        h + 0.66,
        k % 4 === j ? 0xa18765 : glass,
        1,
        k % 4 === j ? 9 : 0,
      )
    }
  }
  box(16.4, -35.24, 22, -35.05, 22.88, 38.31, charcoal)
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 14; j++) {
      const u = 16.48 + 0.91 * i,
        h = 23 + j * 1.09
      wall([u, -35.28], [u + 0.84, -35.28], h, h + 1.02, 0x7895a1, 0.82 + 0.1 * (i % 2))
    }
  box(12.68, -35.28, 22.51, -33.4, 0, 4.7, glass)
  for (let j = 0; j < 8; j++) box(12.76 + j * 1.35, -35.39, 12.84 + j * 1.35, -35, 0, 4.7, aluminum)
  box(12.4, -36.35, 22.6, -35, 4.57, 4.76, charcoal)
  box(10.6, -33.3, 14.3, -10, -1.4, 14.36, glass)
}

function monitor({ drum, box, quad, solid }) {
  const u = 2.1,
    v = -24.22
  drum(u, v, 8.67, -1.4, 3.34)
  drum(u, v, 11, 3.18, 8.37)
  drum(u, v, 9.93, 8.31, 10.92, glass, 32)
  // Half-round aluminum details hanging from the mullions.
  for (let i = 0; i < 32; i++) {
    function p(t, h) {
      const a = ((i + t) * tau) / 32
      return [u + 9.998 * Math.cos(a), v + 9.998 * Math.sin(a), h]
    }
    quad(p(0, 8.3), p(0.043, 8.3), p(0.043, 10.81), p(0, 10.81), aluminum)
    const scallop = (j, d) =>
      p(0.5 - 0.48 * Math.cos((j * tau) / 16), 10.65 - 0.99 * Math.sin((j * tau) / 16) + d)
    for (let k = 0; k < 8; k++)
      quad(scallop(k, 0), scallop(k + 1, 0), scallop(k + 1, 0.067), scallop(k, 0.067), ivory, 0.93)
  }
  box(-8.27, -34.62, 12.47, -13.83, 10.74, 12.84)
  drum(u, v, 8.82, 12.79, 15.26, glass, 32)
  for (let i = 0; i < 32; i++) {
    const [a, b] = arc(u, v, 8.91, (i * tau) / 32, ((i + 0.065) * tau) / 32, 1)
    quad([...a, 12.8], [...a, 15.1], [...b, 15.1], [...b, 12.8], aluminum)
  }
  drum(u, v, 9.52, 15.06, 15.55, charcoal)
  drum(u, v, 8.87, 15.53, 15.79, aluminum, 6)
  solid(
    [
      [1, -27],
      [5.6, -29],
      [7.4, -24.5],
      [2.8, -22.5],
    ],
    15.4,
    16.97,
    ivory,
  )
}

// The general walk query sees only the highest surface. Let the entrance
// path reach the recessed doors rather than stop at the canopy's leading edge.
export function underBridge(x, z) {
  const dx = x - origin.x,
    dz = z - origin.z,
    u = dx * c + dz * s,
    v = dz * c - dx * s
  return u >= -13 && u <= -5.5 && v >= -11 && v <= -4
}

// Loose-tracked capitals cut from line segments, just above the soffit.
const letters = {
  S: '453616050414334241301001',
  O: '011030414536160501',
  L: '060040',
  M: '0006234640',
  N: '00064046',
  R: '00063645443303 2340',
  G: '45361605011030414323',
  U: '060110304146',
  E: '46060040 0333',
  H: '0006 0343 4046',
  I: '2026',
}
function inscription({ wall, quad }) {
  const line = 'SOLOMON R GUGGENHEIM MUSEUM'
  for (let j = 0; j < line.length; j++) {
    const letter = letters[line[j]]
    if (!letter) continue
    for (const stroke of letter.split(' ')) {
      for (let i = 2; i < stroke.length; i += 2) {
        const v = j * 0.88 - 12.58 + stroke[i - 2] * 0.073,
          h = 3.29 + stroke[i - 1] * 0.072
        const dx = (stroke[i] - stroke[i - 2]) * 0.073,
          dy = (stroke[i + 1] - stroke[i - 1]) * 0.072
        const d = 0.025 / Math.hypot(dx, dy)
        const p = (a, b) => [-12.354, v + dx * a - dy * b * d, h + dy * a + dx * b * d]
        quad(p(0, 1), p(1, 1), p(1, -1), p(0, -1), charcoal)
      }
    }
  }
  wall([-12.355, -5.11], [-12.355, -5.045], 3.28, 3.35, charcoal)
}

function bridge({ solid, box, drum, disk, wall }) {
  solid(
    [
      [-12.31, -18],
      [-6, -27],
      [7, -27],
      [12, -14],
      [12, 23],
      ...arc(-2.31, 13, 10, tau / 4, tau / 2, 18),
    ],
    3.17,
    7.94,
    ivory,
  )
  box(-5.19, -21.5, 9, 3, -1.31, 3.23, glass)
  drum(1.39, 6.8, 8.62, -1.37, 3.18)
  for (const v of [-13.62, -2.02]) {
    solid(
      [
        [-10.74, v],
        [-9.67, v - 0.51],
        [-8.6, v],
        [-9.67, v + 0.51],
      ],
      -0.24,
      3.19,
      ivory,
    )
  }
  for (let i = 0; i < 12; i++) {
    const v = -15.5 + i * 1.16
    box(-5.33, v, -5.14, v + 0.076, 0, 3.2, aluminum)
    wall([-5.223, v + 0.08], [-5.223, v + 1.16], 0.06, 2.29, i % 2 ? 0x293843 : 0x415460)
    if (i >= 4 && i < 10) {
      box(-5.35, v, -5.19, v + 1.16, 0.05, 0.21, aluminum)
      box(-5.38, v + 0.13, -5.21, v + 0.18, 0.79, 1.36, ivory)
    }
  }
  box(-5.34, -15.5, -5.19, -2.1, 2.3, 2.39, aluminum)
  wall([-5.21, -14.78], [-5.21, -2.1], 2.79, 2.88, 0xdbb979, 1, 9)
  for (const u of [-11.1, -7.33])
    for (let i = 0; i < 11; i++) {
      const path = arc(u, -15 + i * 2.91, 0.122, 0, tau, 8)
      disk(
        path.slice(1).map((p) => [...p, 3.15]),
        0xffdb93,
        9,
      )
    }
}

function gallery({ box, quad, disk, solid }) {
  box(8.7, 17, 24.11, 25.03, -1.32, 8.9)
  box(19.5, -4.76, 27.65, 17.8, -1.34, 9.43)
  box(24.07, 14, 27.48, 24.83, -1.33, 4.56, aluminum)
  for (let i = 0; i < 5; i++) {
    const p = (t, r, v) => [
      10.4 + i * 2.97 + r * Math.cos((t * tau) / 24),
      v,
      1.57 + r * Math.sin((t * tau) / 24),
    ]
    for (let j = 0; j < 24; j++) {
      quad(p(j, 0.77, 25.05), p(j + 1, 0.77, 25.05), p(j + 1, 0.84, 25.16), p(j, 0.84, 25.16), aluminum)
      quad(p(j, 0.84, 25.16), p(j + 1, 0.84, 25.16), p(j + 1, 0.88, 25.01), p(j, 0.88, 25.01), ivory)
    }
    disk(
      Array.from({ length: 24 }, (_, j) => p(j, 0.81, 25.07)),
      glass,
    )
  }
  for (let i = 0; i < 14; i++) {
    const u = 24.22 + i * 0.23
    box(u, 24.76, u + 0.055, 24.92, 0.05, 4.42, glass)
  }
  // Low coping curling around the 88th Street approach.
  solid(
    [
      [-12, 3],
      ...arc(-4, 17, 8, Math.PI, tau / 4, 16),
      [7.9, 25],
      [7.9, 24.66],
      ...arc(-4, 17, 7.66, tau / 4, Math.PI, 16),
      [-11.66, 3],
    ],
    0,
    1.06,
    ivory,
  )
}

function garden({ drum, quad }) {
  for (const v of [-14.15, -1.04]) {
    drum(-11, v, 2.61, 0, 0.56, ivory, 32)
    drum(-11, v, 2.35, 0.54, 0.61, 0x4b5e3c, 32)
    for (let i = 0; i < 115; i++) {
      const a = i * 2.4,
        r = 2.19 * Math.sqrt(i / 115),
        x = -11 + r * Math.cos(a),
        z = v + r * Math.sin(a)
      const h = 0.78 + 0.23 * Math.cos(i * 5) ** 2
      quad(
        [x - 0.16, z, 0.61],
        [x + 0.16, z, 0.61],
        [x + 0.34, z + 0.26, h],
        [x + 0.1, z + 0.26, h + 0.13],
        i % 2 ? 0x819652 : 0x567245,
      )
    }
  }
}

export function spiral() {
  const m = new Batch(),
    b = builder(m)
  b.solid(
    [
      [-15.63, -36.36],
      [22.64, -36.36],
      [22.65, -5.03],
      [27.71, -4.96],
      [27.69, 27.29],
      [-15.63, 27.29],
    ],
    -1.51,
    0.03,
    0xbbb5a9,
  )
  annex(b)
  monitor(b)
  rotunda(b, m)
  skylight(b)
  bridge(b)
  inscription(b)
  gallery(b)
  garden(b)
  return m.pack()
}
