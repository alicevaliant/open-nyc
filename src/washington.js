import { project, rad } from './geo.js'
import { Batch } from './tiles.js'
import { parkFixtures } from './park-fixtures.js'
import mapped from './washington-data.json' with { type: 'json' }

// Distances above the plaza, along the facade, and toward Washington Square South.
// The mapped Arch footprint is 19.1 by 7 m. Details are illustrative, not a scan.
const grade = -0.845
const marble = 0xf5ebda,
  pearl = 0xfff7e9,
  limestone = 0xe5dac7,
  shadow = 0xb6ab9f
const pi = Math.PI

function frame(m, origin) {
  const { x, z } = project(...origin)
  const c = Math.cos(32.56 * rad),
    s = Math.sin(32.56 * rad)
  function vertex([u, h, v], color, light) {
    return m.vertex(x + u * c - v * s, grade + h, z + v * c + u * s, color, light)
  }
  function quad(a, b, d, e, color, light = 1) {
    m.quad(...[a, b, d, e].map((p) => vertex(p, color, light)))
  }
  function box(u, v, width, depth, low, high, color) {
    const corners = (h) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([i, j]) => [u + (i * width) / 2, h, v + (j * depth) / 2])
    const a = corners(low),
      b = corners(high)
    quad(...a, color, 0.62)
    quad(...b, color, 1.09)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      quad(a[i], a[j], b[j], b[i], color, [0.89, 0.79, 1, 0.92][i])
    }
  }
  // Sweep a tapered section along a polyline. Used for both spray and sculpture.
  function sweep(rows, color, n = 6) {
    let prev
    for (const [u, h, v, r, d = r] of rows) {
      const ring = Array.from({ length: n }, (_, i) => {
        const a = (2 * pi * i) / n
        return vertex(
          [u + r * Math.cos(a), h, v + d * Math.sin(a)],
          color,
          0.91 - 0.18 * Math.cos(a + 0.55),
        )
      })
      if (prev)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n
          m.quad(prev[i], prev[j], ring[j], ring[i])
        }
      prev = ring
    }
  }
  return { vertex, quad, box, sweep }
}

// North face: standing Washington figures, flanked by allegorical attendants.
function figure({ sweep }, x, y, z, size, pose) {
  function model(color, ...rows) {
    sweep(
      rows.map(([u, h, v, r, d = r]) => [x + u * size, y + h * size, z + v * size, r * size, d * size]),
      color,
      8,
    )
  }
  for (const side of [-1, 1]) {
    const u = side * 0.32
    model(
      limestone,
      [u, 0, -0.23, 0.28, 0.49],
      [u, 0.22, -0.15, 0.25, 0.38],
      [u, 0.48, 0, 0.18],
      [u, 1.36, 0, 0.26],
    )
    model(
      marble,
      [side * 0.55, 1.3, 0.19, 0.3],
      [side * 0.49, 2.26, 0, 0.29],
      [side * 0.58, 3.05, 0, 0.26],
      [side * 0.46, 3.25, 0, 0.1],
    )
    const hand = side === pose ? 2.88 : 1.9
    model(
      pearl,
      [side * 0.72, 2.2, -0.26, 0.19],
      [side * 0.5, 2.15, -0.44, 0.19],
      [side * 0.26, hand, -0.62, 0.16],
      [side * 0.26, hand + 0.18, -0.62, 0.07],
    )
  }
  model(limestone, [0, 0.42, 0.29, 0.85, 0.39], [0, 1.4, 0.28, 0.81, 0.57], [0, 3.11, 0.12, 0.72, 0.39])
  model(
    marble,
    [0, 1.08, 0, 0.59],
    [0, 1.28, 0, 0.68],
    [0, 2.28, 0, 0.45],
    [0, 2.95, 0, 0.65, 0.52],
    [0, 3.28, 0, 0.5, 0.31],
    [0, 3.36, 0, 0.21],
  )
  model(pearl, [0, 2.37, -0.38, 0.08], [0, 3.08, -0.4, 0.26], [0, 3.31, -0.22, 0.18])
  model(
    limestone,
    [0, 3.24, 0, 0.23],
    [0, 3.46, -0.09, 0.23],
    [0, 3.75, -0.06, 0.36, 0.4],
    [0, 4.02, 0, 0.32],
    [0, 4.14, 0, 0.09],
  )
  model(pearl, [0, 3.58, -0.41, 0.09], [0, 3.8, -0.38, 0.055])
  model(
    marble,
    [0, 3.48, 0.19, 0.38, 0.24],
    [0, 3.95, 0.08, 0.42, 0.43],
    [0, 4.11, 0, 0.34],
    [0, 4.17, 0, 0.025],
  )
}

const spring = 9.7
function abutments(f) {
  const { box } = f
  for (const side of [-1, 1]) {
    const x = side * 7.05
    box(x, 0, 5.1, 6.96, -0.3, spring, shadow)
    for (let i = 0; i < 14; i++) {
      const h = 2.1 + 0.5 * i
      box(x, 0, 5.14, 7, h, h + 0.485, i % 3 ? marble : 0xf2e6d5)
    }
    for (const [lo, hi, out, color] of [
      [-0.2, 0.25, 0.43, shadow],
      [0.25, 0.47, 0.36, limestone],
      [0.47, 0.61, 0.27, marble],
      [0.61, 1.81, 0.13, limestone],
      [1.81, 1.94, 0.17, shadow],
      [1.94, 2.1, 0.26, pearl],
      [9.1, 9.22, 0.12, limestone],
      [9.22, 9.49, 0.23, shadow],
      [9.49, spring, 0.37, pearl],
    ])
      box(x, 0, 5.1 + 2 * out, 7 + 2 * out, lo, hi, color)
    for (const a of [-1, 1]) {
      box(x, 3.53 * a, 3.38, 0.18, 2.1, 9.1, limestone)
      box(x, 3.65 * a, 3.02, 0.14, 2.24, 8.92, marble)
      box(x, 3.77 * a, 3.28, 0.18, 8.74, 9.14, pearl)
      for (const b of [-1, 1]) box(x + b * 2.34, 3.51 * a, 0.32, 0.15, 2.08, 9.15, pearl)
      // Recessed panels on the walls of the passage and on both short ends.
      for (const z of [-1, 1]) {
        box(x + a * 2.59, z * 1.63, 0.08, 2.95, 2.36, 8.87, limestone)
        box(x + a * 2.64, z * 1.63, 0.06, 2.65, 2.59, 8.64, marble)
      }
    }
    box(x, -4, 3.27, 1.49, -0.11, 0.51, shadow)
    box(x, -4, 2.86, 1.24, 0.51, 2.89, limestone)
    box(x, -4, 3.21, 1.63, 2.88, 3.12, pearl)
    for (const b of [-1, 1]) figure(f, x + b * 0.87, 3.12, -3.99, 1.06, b)
    figure(f, x, 3.12, -4.49, 1.29, side)
    box(x, 3.84, 1.08, 0.085, 3.2, 4.18, 0x736352)
    for (let i = 0; i < 6; i++)
      box(x, 3.89, i === 5 ? 0.44 : 0.81, 0.03, 3.38 + i * 0.105, 3.398 + i * 0.105, 0xd9be89)
  }
}

function vault({ box, quad }) {
  // Split each spandrel into vertical strips above a semicircular opening.
  const arc = (i, r, z) => [r * Math.cos((i * pi) / 48), spring + r * Math.sin((i * pi) / 48), z]
  for (let i = 0; i < 48; i++) {
    quad(
      arc(i, 4.5, -3.5),
      arc(i, 4.5, 3.5),
      arc(i + 1, 4.5, 3.5),
      arc(i + 1, 4.5, -3.5),
      limestone,
      0.69,
    )
    for (const face of [-1, 1]) {
      const a = arc(i, 4.5, face * 3.5),
        b = arc(i + 1, 4.5, face * 3.5)
      quad(a, b, [b[0], 15.55, b[2]], [a[0], 15.55, a[2]], marble, face < 0 ? 0.89 : 1)
      let r = 4.5,
        z = 3.5
      for (const [R, Z, color] of [
        [4.5, 3.88, shadow],
        [4.66, 3.88, pearl],
        [4.74, 3.63, shadow],
        [5.16, 3.63, i % 3 ? limestone : marble],
        [5.24, 3.9, shadow],
        [5.44, 3.9, pearl],
        [5.44, 3.5, limestone],
      ]) {
        quad(
          arc(i, r, z * face),
          arc(i + 1, r, z * face),
          arc(i + 1, R, Z * face),
          arc(i, R, Z * face),
          color,
        )
        r = R
        z = Z
      }
    }
  }
  // Bevels step inward from the vault surface around each recessed panel.
  for (let i = 0; i < 12; i++)
    for (let j = -2; j <= 2; j++) {
      const panel = (a, d, r) =>
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([u, v]) => arc(4 * i + 2 + u * a, r, j * 1.25 + v * d))
      let prev = panel(1.96, 0.613, 4.5)
      for (const [a, d, r, light] of [
        [1.92, 0.6, 4.29, 0.68],
        [1.53, 0.46, 4.29, 0.93],
        [1.35, 0.4, 4.41, 0.72],
        [1.23, 0.36, 4.41, 0.88],
        [1.17, 0.34, 4.49, 0.59],
      ]) {
        const next = panel(a, d, r)
        for (let k = 0; k < 4; k++) {
          const l = (k + 1) % 4
          quad(prev[k], prev[l], next[l], next[k], marble, light)
        }
        prev = next
      }
    }
  for (const side of [-1, 1]) {
    box(7.05 * side, 0, 5.1, 7, spring, 15.55, marble)
    for (const face of [-1, 1]) {
      // Feathered relief on the spandrels, with a raised central boss.
      const point = (x, h, z) => [side * x, h, face * z]
      for (let i = 0; i < 11; i++) {
        const u = 4.35 + i * 0.38,
          h = 14.85 - i * 0.32
        quad(
          point(6.6, 13.6, 3.86),
          point(6.44, 13.24, 3.81),
          point(u + 0.46, h - 0.3, 3.56),
          point(u, h + 0.36, 3.64),
          i % 2 ? pearl : limestone,
        )
      }
      box(side * 6.7, face * 3.64, 0.46, 0.54, 13.4, 14.16, marble)
      box(side * 6.7, face * 3.73, 0.37, 0.44, 14.17, 14.65, pearl)
      box(side * 9.2, face * 3.59, 0.44, 0.23, spring, 15.55, pearl)
    }
  }
}

function attic({ box, quad }) {
  let low = 15.55
  for (const [high, offset, color] of [
    [15.77, 0.28, shadow],
    [15.94, 0.39, pearl],
    [17.47, 0.05, limestone],
    [17.59, 0.3, marble],
    [17.96, 0.39, shadow],
    [18.22, 0.84, limestone],
    [18.4, 0.96, pearl],
    [18.62, 0.28, shadow],
    [21.78, 0.02, marble],
    [21.97, 0.23, limestone],
    [22.21, 0.41, pearl],
  ]) {
    box(0, 0, 19.2 + 2 * offset, 7 + 2 * offset, low, high, color)
    low = high
  }
  for (const side of [-1, 1]) {
    for (let i = -24; i <= 24; i++) box(i * 0.4, side * 3.93, 0.23, 0.43, 17.64, 17.97, marble)
    for (let i = -9; i <= 9; i++) box(side * 10.02, i * 0.4, 0.42, 0.23, 17.64, 17.97, marble)
    box(0, side * 3.88, 0.96, 0.93, 14.13, 15.74, marble)
    box(0, side * 4.35, 0.64, 0.14, 14.55, 15.48, pearl)
    for (const x of [-7.4, 7.4, 0]) {
      const w = x ? 3.37 : 10.74
      box(x, side * 3.56, w, 0.18, 18.9, 21.57, shadow)
      box(x, side * 3.67, w - 0.16, 0.13, 19.01, 21.46, pearl)
      box(x, side * 3.75, w - 0.48, 0.09, 19.17, 21.3, limestone)
    }
    // Circular wreaths on the frieze with ribbon tails, silhouetted above the archivolt.
    for (let i = -5; i <= 5; i++) {
      const x = i * 1.77
      function p(j, r, z) {
        return [x + r * Math.sin((j * pi) / 10), 16.73 + r * Math.cos((j * pi) / 10), side * z]
      }
      for (let j = 0; j < 20; j++) {
        quad(
          p(j, 0.38, 3.67),
          p(j, 0.55, 3.9),
          p(j + 1, 0.55, 3.9),
          p(j + 1, 0.38, 3.67),
          j % 2 ? marble : pearl,
        )
        quad(p(j, 0.55, 3.9), p(j, 0.63, 3.55), p(j + 1, 0.63, 3.55), p(j + 1, 0.55, 3.9), shadow)
      }
      for (const b of [-1, 1]) box(x + b * 0.16, side * 3.72, 0.115, 0.12, 16.01, 16.25, marble)
    }
  }
}

// Letter paths on a 4 x 6 grid. Attic texts after NYC Parks, monument 1657.
const letters = {
  A: '002640 1232',
  C: '46060040',
  D: '00063645413000',
  E: '46060040 0333',
  F: '000646 0333',
  G: '460600404323',
  H: '0006 4046 0343',
  I: '0040 2026 0646',
  L: '060040',
  M: '0006234640',
  N: '00064046',
  O: '0006464000',
  P: '0006464303',
  R: '0006464303 2340',
  S: '004043030646',
  T: '0646 2620',
  U: '06004046',
  V: '062046',
  W: '0600234046',
  Y: '062346 2320',
}
function inscription({ quad }, side, lines) {
  lines.forEach((line, row) => {
    for (let k = 0; k < line.length; k++) {
      const glyph = letters[line[k]]
      if (!glyph) continue
      for (const path of glyph.split(' '))
        for (let i = 2; i < path.length; i += 2) {
          const x = (k - line.length / 2) * 0.225 + Number(path[i - 2]) * 0.04
          const y = 20.82 - row * 0.49 + Number(path[i - 1]) * 0.049
          const dx = 0.04 * (path[i] - path[i - 2]),
            dy = 0.049 * (path[i + 1] - path[i - 1])
          const width = 0.018 / Math.hypot(dx, dy)
          const p = (t, d) => [
            side * (x + t * dx - d * dy * width),
            y + t * dy + d * dx * width,
            side * 3.816,
          ]
          quad(p(0, 1), p(1, 1), p(1, -1), p(0, -1), 0x9a8f82)
        }
    }
  })
}

function treeWell({ box, sweep }, i) {
  const bark = 0x605043
  box(0, 0, 1.64, 1.64, 0, 0.09, 0x766f5d)
  box(0, 0, 1.47, 1.47, 0.09, 0.106, 0x514735)
  sweep(
    [
      [0, 0, 0, 0.34],
      [0, 0.54, 0, 0.21],
      [0.09, 3.35, 0, 0.19],
      [-0.05, 7, 0.08, 0.1],
    ],
    bark,
  )
  for (let j = 0; j < 8; j++) {
    const a = i + j * 2.4,
      r = 1.94 - 0.18 * j
    const x = r * Math.cos(a),
      z = r * Math.sin(a),
      h = 4.9 + j * 0.72 + Math.sin(5 * i + j) * 0.52
    sweep(
      [
        [0, 2.48 + j * 0.42, 0, 0.127],
        [x * 0.68, h - 1.14, z * 0.71, 0.085],
        [x, h, z, 0.056],
      ],
      bark,
      5,
    )
    const w = 1.56 + 0.32 * Math.sin(j * i + 1)
    sweep(
      [
        [x, h - 1.83, z, 0.1],
        [x, h - 1.25, z, w * 0.76],
        [x + 0.08, h, z, w],
        [x + 0.21, h + 1.42, z, w * 0.75],
        [x, h + 2.04, z, 0.04],
      ],
      [0x748945, 0x8a9b50, 0x658048, 0x738f46, 0x8da843][(i + 2 * j) % 5],
      7,
    )
  }
}

function lettering(arch) {
  inscription(arch, 1, [
    'LET US RAISE A STANDARD TO WHICH',
    'THE WISE AND HONEST CAN REPAIR',
    'THE EVENT IS IN THE HAND OF GOD',
    'WASHINGTON',
  ])
  inscription(arch, -1, [
    'TO COMMEMORATE THE ONE HUNDREDTH',
    'ANNIVERSARY OF THE INAUGURATION OF',
    'GEORGE WASHINGTON AS FIRST PRESIDENT',
    'OF THE UNITED STATES',
  ])
}

function plaza({ quad, box }) {
  box(0, 0, 32, 16, -1, -0.008, 0xbeb3a1)
  box(0, 16, 26, 16, -1, -0.009, 0xbeb3a1)
  for (let i = -12; i < 12; i++)
    for (let j = -6; j < 16; j++) {
      if (Math.abs(i + 0.5) > 10 && j > 5) continue
      const left = i * 1.28,
        right = left + 1.252,
        start = j * 1.36,
        end = start + 1.333
      quad(
        [left, 0, start],
        [right, 0, start],
        [right, 0, end],
        [left, 0, end],
        Math.abs(i + 0.5) === 3.5 ? 0xa79b89 : [0xd9d0bf, 0xe3d8c4, 0xddd2be][Math.abs(i + 2 * j) % 3],
      )
    }
}

function fountain({ quad, vertex, sweep }, m) {
  const n = 128
  const point = (i, r, h) => [r * Math.cos((2 * pi * i) / n), h, r * Math.sin((2 * pi * i) / n)]
  function strip(i, j, r, h, R, H, color) {
    quad(point(i, r, h), point(j, r, h), point(j, R, H), point(i, R, H), color)
  }
  const center = vertex([0, 0.295, 0], 0x5097ad, 1)
  const granite = [0xb99e89, 0xc1a792, 0xb69987, 0xb39a8a, 0xc5ac96]
  for (let i = 0; i < n; i++) {
    m.indices.push(
      center,
      vertex(point(i, 11.78, 0.295), 0x80cccf, 1),
      vertex(point(i + 1, 11.78, 0.295), 0x80cccf, 1),
    )
    strip(i, i + 1, 12.3, 0.006, 34.67, 0.006, 0xb5a695)
    strip(i, i + 1, 34.67, 0.006, 34.67, -1, 0x98897a)
    for (let j = 0; j < 16; j++) {
      const r = 12.41 + j * 1.39
      const dark = [0, 4, 5, 14].includes(j)
      strip(
        i + 0.009,
        i + 0.991,
        r,
        0.018,
        r + 1.361,
        0.018,
        dark ? 0xb49d89 : [0xd8c9b5, 0xe1d0ba, 0xdcccb8][(i * 7 + j) % 3],
      )
    }
    // Continuous coping over hand-set blocks, worn arris and a darker reveal.
    strip(i, i + 1, 11.67, 0.19, 11.67, 0.45, 0x836f62)
    strip(i, i + 1, 12.31, -0.05, 12.31, 0.41, 0x937868)
    strip(i, i + 1, 12.31, 0.41, 12.42, 0.41, 0x806553)
    const tint = granite[(i * 17) % 5]
    strip(i, i + 1, 12.42, 0.41, 12.42, 0.61, tint)
    strip(i, i + 1, 12.42, 0.61, 12.34, 0.69, 0xdfc3a9)
    strip(i, i + 1, 12.34, 0.69, 11.68, 0.69, 0x796d64)
    strip(i + 0.02, i + 0.98, 12.34, 0.697, 11.68, 0.697, tint)
    strip(i, i + 1, 11.68, 0.69, 11.58, 0.61, 0xe3c4af)
    strip(i, i + 1, 11.58, 0.61, 11.58, 0.34, 0xad9585)
    for (let j = 0; j < 4; j++) {
      const r = 1.1 + 10 * Math.abs(Math.sin(67 * i + 43 * j))
      strip(i, i + 0.86, r, 0.31, r + 0.055, 0.31, j % 2 ? 0x97d6d6 : 0xc1ebea)
    }
  }
  // Jets cast outward from the center and back toward it from the perimeter.
  for (const [count, start, end, height, thickness] of [
    [24, 10.55, 5.05, 1.84, 0.048],
    [18, 0.65, 4.1, 3.02, 0.078],
    [11, 0.17, 1.52, 5.37, 0.12],
  ]) {
    for (let i = 0; i < count; i++) {
      const angle = (i * 2 * pi) / count,
        c = Math.cos(angle),
        s = Math.sin(angle)
      const peak = height * (1 + 0.09 * Math.sin(i * 5))
      const jet = Array.from({ length: 15 }, (_, j) => {
        const t = j / 14,
          r = start + (end - start) * t
        return [c * r, 0.27 + 4 * t * (1 - t) * peak, s * r, thickness * (1 + 0.33 * Math.sin(i + j))]
      })
      sweep(jet, i % 3 === 0 ? 0xace5ee : 0xeeffff, 5)
      for (let j = 0; j < 5; j++) {
        const r = end + Math.sin(i + j) * 0.32,
          v = s * r + Math.cos(i * j) * 0.26,
          u = c * r
        const h = 0.39 + 0.29 * Math.abs(Math.sin(i * j))
        sweep(
          [
            [u, 0.29, v, 0.12],
            [u + 0.13, h, v + 0.09, 0.01],
          ],
          0xe7ffff,
          4,
        )
      }
    }
  }
}

// One static detail draw for the central axis of Washington Square Park.
export function washington() {
  const m = new Batch()
  const arch = frame(m, mapped.arch)
  plaza(arch)
  abutments(arch)
  vault(arch)
  attic(arch)
  lettering(arch)
  mapped.wells.forEach((well, i) => treeWell(frame(m, well), i))
  fountain(frame(m, mapped.fountain), m)
  parkFixtures(m, () => grade + 0.018, { lamps: mapped.lamps, benches: [] })
  return m.pack()
}
