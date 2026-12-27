import { TILE } from './geo.js'
import { Batch } from './tiles.js'

// W 125th edge of 35715840 in 14/4826/6154, (1817,955)–(1846,973).
// Keep the mapped shell. Interpret the pre-renovation facade at its roof height.
const unit = TILE / 4096,
  x0 = (2 * 4096 + 1831.5) * unit,
  z0 = (-6 * 4096 + 964) * unit,
  span = Math.hypot(29, 18),
  width = unit * span
const axis = -3.65 // the entrance, canopy and blade occupy the western two bays
const stone = 0xd4c5ae,
  cream = 0xf7ead4,
  shadow = 0x82766b,
  bronze = 0x967454,
  gold = 0xeeb96f,
  steel = 0x374046,
  ink = 0x151824,
  warm = 0xffdb92,
  blue = 0x76bfff,
  glow = 9
const sides = [-1, 1]

// Local x to the right, y above the pavement and d out over the sidewalk.
// On returns, turn the same tools to face east (+1) or west (-1).
function frame(m, side = 0, u = 0, v = 0) {
  function vertex([x, y, d], color, light, kind) {
    const a = side ? u + side * d : x,
      b = side ? v - side * x : d
    return m.vertex(
      x0 + (29 * a - 18 * b) / span,
      y - 0.68,
      z0 + (18 * a + 29 * b) / span,
      color,
      light,
      kind,
    )
  }
  function face(points, color, light = 1, kind = 0) {
    const ids = points.map((p) => vertex(p, color, light, kind))
    if (ids.length === 4) m.quad(...ids)
    else m.indices.push(...ids)
  }
  // y is the bottom; d is the front. Zero thickness for surface decoration.
  function panel(x, y, d, w, h, color, depth = 0, kind = 0) {
    const l = x - w / 2,
      r = x + w / 2,
      t = y + h,
      b = d - depth
    const ring = (z) => [
      [l, y, z],
      [r, y, z],
      [r, t, z],
      [l, t, z],
    ]
    const front = ring(d)
    face(front, color, 1, kind)
    if (!depth) return
    const back = ring(b)
    face(back, color, 0.72)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face([front[i], front[j], back[j], back[i]], color, [0.55, 0.87, 1.08, 0.73][i])
    }
  }
  function disc(x, y, d, r, color, kind = 0, n = 10) {
    const p = (i) => [
      x + r * Math.cos((i * 2 * Math.PI) / n),
      y + r * Math.sin((i * 2 * Math.PI) / n),
      d,
    ]
    for (let i = 0; i < n; i++) face([[x, y, d], p(i), p(i + 1)], color, 1, kind)
  }
  return { face, panel, disc }
}

// Pairs of points across the channel at each bend. The same profiles carry
// dark enamel returns, a red face and twin glowing tubes around the curves.
function arc(x, y, r, start, end, count) {
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = start + ((end - start) * i) / count
    return [r, r - 0.185].flatMap((s) => [x + Math.cos(t) * s, y + Math.sin(t) * s])
  })
}
const letters = {
  A: [
    [
      [-0.48, 0, -0.28, 0],
      [-0.12, 1, -0.01, 0.746],
      [0.12, 1, 0.01, 0.746],
      [0.48, 0, 0.28, 0],
    ],
    [
      [-0.1895, 0.25, -0.1316, 0.41],
      [0.1895, 0.25, 0.1316, 0.41],
    ],
  ],
  P: [
    [
      [-0.365, 0, -0.18, 0],
      [-0.365, 1, -0.18, 0.815],
      ...arc(0.095, 0.685, 0.315, Math.PI / 2, -Math.PI / 2, 10),
      [-0.18, 0.37, -0.18, 0.555],
    ],
  ],
  L: [
    [
      [-0.32, 1, -0.135, 1],
      [-0.32, 0, -0.135, 0.185],
      [0.36, 0, 0.36, 0.185],
    ],
  ],
  O: [arc(0, 0.5, 0.5, 0, 2 * Math.PI, 24)],
}
function channel({ face }, ch, x, y, d, size) {
  const depth = size * 0.075
  const p = ([a, b, c, e], s, z = 0) => [
    x + (a + (c - a) * s) * size,
    y + (b + (e - b) * s) * size,
    d + z,
  ]
  for (const path of letters[ch]) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i]
      const band = (s, t, z, color, kind) =>
        face([p(a, s, z), p(a, t, z), p(b, t, z), p(b, s, z)], color, 1, kind)
      for (const s of [0, 1]) face([p(a, s), p(b, s), p(b, s, depth), p(a, s, depth)], 0x5a1924)
      band(0, 1, depth, 0x821622)
      band(0.085, 0.915, depth + 0.008, 0xe82124, glow)
      for (const s of [0.2, 0.64]) band(s, s + 0.16, depth + 0.016, 0xff824f, glow)
    }
    if (ch !== 'O')
      for (const a of [path[0], path.at(-1)])
        face([p(a, 0), p(a, 1), p(a, 1, depth), p(a, 0, depth)], 0x521420)
  }
}

function blade(m, f) {
  const { panel } = f
  // Steel roof tower, cantilever arms and diagonal braces. The original
  // building roof sits at y=20, i.e. 20.68 above our sidewalk datum.
  const top = 27.65,
    base = 11.35,
    front = 3.98,
    back = 0.98
  panel(axis, base, front, 0.235, top - base, 0xdab478, front - back)
  panel(axis, base + 0.04, front + 0.01, 0.16, top - base - 0.08, cream)
  for (const side of sides) {
    const f = frame(m, side, axis, (front + back) / 2)
    f.panel(0, base, 0.128, 3, top - base, 0xb17b42, 0.025)
    f.panel(0, base + 0.06, 0.14, 2.89, top - base - 0.12, 0xe4b76d)
    for (const s of sides) {
      f.panel(s * 1.466, base + 0.022, 0.152, 0.036, top - base - 0.044, 0xff6040, 0, glow)
      f.panel(0, s < 0 ? base + 0.022 : top - 0.058, 0.152, 2.88, 0.036, 0xff6040, 0, glow)
    }
    for (const [i, ch] of [...'APOLLO'].entries()) channel(f, ch, 0, top - 2.53 - i * 2.61, 0.137, 2.08)
  }
  // Crossed straps in the planes of the roof truss.
  function diagonal({ face }, x, y, X, Y, d, t = 0.074) {
    const s = (t * 0.5) / Math.hypot(X - x, Y - y),
      u = (Y - y) * s,
      v = (x - X) * s
    face(
      [
        [x - u, y - v, d],
        [x + u, y + v, d],
        [X + u, Y + v, d],
        [X - u, Y - v, d],
      ],
      steel,
    )
  }
  for (const s of sides) {
    const x = axis + s * 0.96,
      d = -2.02 + s * 1.24
    for (const z of [-0.78, -3.26]) {
      panel(x, 20.56, z + 0.06, 0.13, 6.91, steel, 0.13)
      panel(x, 20.57, z + 0.23, 0.46, 0.22, shadow, 0.46)
    }
    const truss = frame(m, 1, x, 0)
    for (let i = 0; i < 4; i++) {
      const h = 20.82 + i * 2.16
      panel(axis, h, d + 0.05, 2.02, 0.105, steel, 0.1)
      panel(x, h, -0.75, 0.085, 0.105, steel, 2.55)
      if (i === 3) continue
      diagonal(truss, 0.78, h, 3.26, h + 2.16, -0.044 * s)
      diagonal(truss, 3.26, h, 0.78, h + 2.16, 0.044 * s)
      diagonal(f, axis - 0.96, h, axis + 0.96, h + 2.16, d - 0.052 * s)
      diagonal(f, axis + 0.96, h, axis - 0.96, h + 2.16, d + 0.052 * s)
    }
    diagonal(truss, 3.26, 27.3, 8.6, 20.63, 0, 0.038)
    diagonal(truss, 3.26, 27.3, 9.12, 20.63, 0.02, 0.038)
  }
  const mid = frame(m, 1, axis, 0)
  for (const h of [11.62, 16.82, 20.88, 23.04, 25.2, 27.36]) {
    panel(axis, h - 0.08, 1.18, 0.185, 0.16, steel, h < 20 ? 1.03 : 2.04)
    if (h > 21) diagonal(mid, 0.77, h - 2.16, -1.01, h, 0, 0.105)
  }
  diagonal(mid, -2.98, base, -0.25, 8.42, 0, 0.097)
}

const type = {
  A: [14, 17, 17, 31, 17, 17, 17],
  C: [14, 17, 16, 16, 16, 17, 14],
  K: [17, 18, 20, 24, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  2: [14, 17, 1, 2, 4, 8, 31],
  5: [31, 16, 16, 30, 1, 1, 30],
  M: [17, 27, 21, 21, 17, 17, 17],
  T: [31, 4, 4, 4, 4, 4, 4],
  E: [31, 16, 16, 30, 16, 16, 31],
  U: [17, 17, 17, 17, 17, 17, 14],
  R: [30, 17, 17, 30, 20, 18, 17],
  N: [17, 25, 25, 21, 19, 19, 17],
  I: [14, 4, 4, 4, 4, 4, 14],
  G: [14, 17, 16, 23, 17, 17, 14],
  H: [17, 17, 17, 31, 17, 17, 17],
  W: [17, 17, 17, 21, 21, 27, 17],
  D: [30, 17, 17, 17, 17, 17, 30],
  P: [30, 17, 17, 30, 16, 16, 16],
  7: [31, 1, 2, 4, 8, 8, 8],
  3: [30, 1, 1, 14, 1, 1, 30],
  0: [14, 17, 17, 17, 17, 17, 14],
  ':': [0, 4, 4, 0, 4, 4, 0],
}
function bill({ panel }, text, x, y, d, w, h, color = ink, kind = 0) {
  const step = w / (6 * text.length - 1)
  for (const [i, ch] of [...text].entries()) {
    if (ch === ' ') continue
    type[ch].forEach((mask, row) => {
      for (let j = 0; j < 5;) {
        if (!(mask & (16 >> j))) {
          j++
          continue
        }
        const start = j++
        while (mask & (16 >> j)) j++
        panel(
          x - w / 2 + step * (6 * i + (start + j) / 2),
          y + ((6 - row) * h) / 7,
          d,
          step * (j - start),
          h / 7,
          color,
          0,
          kind,
        )
      }
    })
  }
}

function marquee(m, f) {
  const { panel, face } = f,
    reach = 5.78,
    half = 3.948
  panel(axis, 3.59, reach, 2 * half, 2.27, steel, reach - 0.05)
  // Wrap the front and both returns in matching billboards.
  function board({ panel, disc }, x, d, w) {
    panel(x, 3.88, d + 0.03, w, 1.7, 0xc9def1, 0.042, glow)
    for (const y of [3.63, 5.62]) {
      panel(x, y, d + 0.085, w + 0.3, 0.19, 0x968272, 0.12)
      panel(x, y + 0.023, d + 0.1, w + 0.3, 0.055, blue, 0, glow)
      panel(x, y + 0.114, d + 0.096, w + 0.3, 0.045, cream)
    }
    bill({ panel }, 'AMATEUR NIGHT', x, 4.8, d + 0.047, w * 0.91, 0.62)
    bill({ panel }, 'WED 7:30 PM', x, 4.08, d + 0.047, w * 0.65, 0.48)
    const n = Math.ceil(w / 0.205)
    for (let i = 0; i < n; i++) {
      const u = x + w * ((i + 0.5) / n - 0.5)
      for (const y of [3.83, 5.625]) disc(u, y, d + 0.107, 0.051, warm, glow, 7)
    }
  }
  board(f, axis, reach, 7.55)
  for (const s of sides) {
    const x = axis + s * half,
      side = frame(m, s, x, 3.04)
    board(side, 0, 0, 5)
    // Rounded brass end posts with a narrow highlight on the bend.
    for (let i = 0; i < 9; i++) {
      const p = (k, y) => [
        x + s * (Math.cos((k * Math.PI) / 18) * 0.26 - 0.14),
        y,
        reach + Math.sin((k * Math.PI) / 18) * 0.26 - 0.14,
      ]
      face(
        [p(i, 3.61), p(i + 1, 3.61), p(i + 1, 5.84), p(i, 5.84)],
        0xb79a79,
        i === 3 ? 1.48 : 1 - 0.09 * Math.abs(i - 4),
      )
    }
    side.panel(0, 5.83, -0.02, 4.54, 1.04, 0xdeaa69, 0.14)
    side.panel(0, 5.865, -0.011, 4.44, 0.94, 0xf2cc8c)
    for (const [i, ch] of [...'APOLLO'].entries())
      channel(side, ch, (i - 2.5) * 0.72, 5.98, -0.015, 0.655)
    for (let i = 0; i < 4; i++) panel(x - s * 0.07, 5.947 + i * 0.233, 5.39, 0.12, 0.115, bronze, 0.113)
  }
  // Bulb banks below the valance; recessed warm lights in the ceiling.
  panel(axis, 3.5, reach - 0.07, 7.79, 0.108, 0x947861, 5.59)
  for (let i = -8; i <= 8; i++) {
    const x = axis + i * 0.442
    panel(x, 3.472, reach - 0.198, 0.423, 0.038, 0x59493e, 5.21)
    for (let j = 0; j < 12; j++) {
      if (i % 4 !== 0 && j !== 11 && j !== 0) continue
      const d = 0.63 + j * 0.426,
        r = i % 4 === 0 && j % 3 === 1 ? 0.135 : 0.052
      face(
        [
          [x - r, 3.464, d - r],
          [x + r, 3.464, d - r],
          [x + r, 3.464, d + r],
          [x - r, 3.464, d + r],
        ],
        warm,
        1,
        glow,
      )
    }
  }
}

function upper({ panel, face, disc }) {
  panel(0, -0.22, 0.077, width, 20.94, stone, 0.094)
  for (const [y, d, h, color] of [
    [5.54, 0.24, 0.33, shadow],
    [5.85, 0.39, 0.21, cream],
    [6.05, 0.31, 0.15, bronze],
    [6.17, 0.5, 0.16, cream],
    [17.27, 0.5, 0.18, cream],
    [17.43, 0.31, 0.88, stone],
    [18.28, 0.6, 0.23, cream],
    [18.49, 0.45, 0.45, shadow],
    [18.92, 0.86, 0.21, stone],
    [19.11, 0.93, 0.16, cream],
    [19.26, 0.24, 1.37, shadow],
    [20.61, 0.52, 0.23, cream],
  ])
    panel(0, y, d, width, h, color, d - 0.046)
  for (let i = -27; i <= 27; i++) panel(i * 0.277, 6.038, 0.375, 0.17, 0.13, cream, 0.114)
  for (let i = -13; i <= 13; i++) panel(i * 0.568, 18.48, 0.79, 0.29, 0.47, stone, 0.38)
  // Two tall floors of plate glass, with transom lights over each pane.
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 3.61
    for (const y of [6.46, 12.25]) {
      panel(x, y, 0.13, 2.91, 4.44, ink, 0.068)
      panel(x, y + 0.12, 0.142, 2.66, 3.24, y < 8 ? 0x49606c : 0x7e99a0)
      panel(x, y + 3.52, 0.143, 2.66, 0.754, 0xa9c0c2)
      face(
        [
          [x - 1.32, y + 0.13, 0.154],
          [x + 1.32, y + 1.22, 0.154],
          [x + 1.32, y + 1.63, 0.154],
          [x - 1.32, y + 0.53, 0.154],
        ],
        y < 8 ? 0x556f78 : 0x8ba8af,
      )
      panel(x, y + 3.34, 0.198, 2.75, 0.11, steel, 0.08)
      panel(x, y - 0.096, 0.36, 2.96, 0.17, cream, 0.306)
      panel(x, y + 4.39, 0.25, 2.93, 0.12, shadow, 0.2)
    }
    panel(x, 10.96, 0.205, 2.99, 1.09, stone, 0.146)
    for (const s of sides) {
      panel(x + s * 0.88, 11.26, 0.23, 1.054, 0.51, shadow)
      for (let k = 0; k < 9; k++) panel(x + s * (0.404 + k * 0.115), 11.265, 0.246, 0.069, 0.5, cream)
    }
    panel(x, 11.12, 0.294, 0.665, 0.82, cream, 0.12)
    disc(x, 11.535, 0.302, 0.285, shadow)
    for (let j = 0; j < 8; j++)
      disc(
        x + 0.146 * Math.cos((j * Math.PI) / 4),
        11.535 + 0.146 * Math.sin((j * Math.PI) / 4),
        0.315,
        0.084,
        stone,
        0,
        6,
      )
    disc(x, 11.535, 0.326, 0.093, cream)
    for (let j = -3; j <= 3; j++) {
      panel(x + j * 0.435, 19.26, 0.34, 0.165, 1.42, stone, 0.125)
      for (const y of [19.32, 20.36]) panel(x + j * 0.435, y, 0.39, 0.276, 0.197, cream, 0.154)
    }
    panel(x, 17.64, 0.334, 3.326, 0.49, shadow)
    panel(x, 17.69, 0.352, 3.22, 0.39, stone)
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 3.61,
      end = Math.abs(i) === 2
    panel(x, 6.29, 0.334, end ? 0.98 : 0.67, 11, stone, 0.29)
    if (end) {
      panel(x, 6.79, 0.35, 0.69, 9.71, shadow)
      panel(x, 6.87, 0.363, 0.575, 9.56, stone)
      for (let k = 0; k < 17; k++) panel(x, 6.65 + k * 0.59, 0.371, 0.95, 0.023, 0xaa9985)
    } else {
      for (let k = -2; k <= 2; k++) {
        panel(x + 0.121 * k, 6.79, 0.346, 0.085, 9.68, shadow)
        panel(x + 0.121 * k + 0.026, 6.79, 0.355, 0.034, 9.68, cream)
      }
      for (const s of sides) {
        disc(x + s * 0.312, 16.908, 0.509, 0.214, shadow)
        disc(x + s * 0.312, 16.908, 0.524, 0.166, cream)
        disc(x + s * 0.312, 16.908, 0.542, 0.091, shadow)
      }
    }
    panel(x, 6.32, 0.481, 0.93, 0.25, stone, 0.261)
    panel(x, 6.56, 0.417, 0.806, 0.166, cream, 0.14)
    panel(x, 16.49, 0.42, 0.889, 0.197, cream, 0.19)
    panel(x, 16.68, 0.488, 0.944, 0.58, stone, 0.24)
    panel(x, 17.15, 0.573, 0.98, 0.134, cream, 0.31)
    panel(x, 19.25, 0.39, 0.77, 1.4, stone, 0.23)
    panel(x, 19.48, 0.408, 0.574, 0.9, shadow)
    panel(x, 19.55, 0.422, 0.45, 0.76, cream)
  }
}

function entrance(f) {
  const { panel, disc, face } = f
  panel(-3.63, -0.19, 0.1, 7.31, 3.89, 0x302a2d)
  function door(x) {
    panel(x, 0.01, 0.18, 1.023, 2.7, bronze, 0.116)
    panel(x, 0.32, 0.193, 0.913, 2.28, 0x192732)
    panel(x, 0.375, 0.205, 0.119, 2.18, 0x3a4a4e)
    panel(x, 0.035, 0.203, 0.919, 0.203, gold)
    panel(x, 1.017, 0.287, 0.839, 0.069, gold, 0.118)
    panel(x, 2.74, 0.189, 1, 0.548, 0x4b3830, 0.106)
    panel(x, 3.15, 0.2, 0.678, 0.06, warm, 0, glow)
  }
  for (let i = 0; i < 4; i++) door(-6.51 + i * 1.06)
  panel(-4.91, 3.32, 0.418, 4.43, 0.145, bronze, 0.351)
  panel(-4.92, 2.765, 0.239, 1.11, 0.511, bronze, 0.151)
  panel(-4.92, 2.797, 0.25, 1.04, 0.451, ink)
  bill(f, '253', -4.92, 2.875, 0.265, 0.847, 0.297, warm, glow)
  // The ticket booth steps forward under the canopy; clear space in front
  // of the doors is left at the actual city sidewalk grade.
  panel(-1.56, -0.2, 0.524, 2.23, 3.71, bronze, 0.475)
  panel(-1.56, 0.16, 0.537, 2.08, 0.8, 0x695247)
  for (let i = 0; i < 2; i++) {
    const x = -2.079 + i * 1.041
    panel(x, 1.21, 0.548, 0.965, 1.61, 0x293942)
    panel(x - 0.28, 1.245, 0.56, 0.061, 1.55, 0x4d6266)
    disc(x, 1.71, 0.57, 0.128, gold)
    disc(x, 1.71, 0.58, 0.095, steel)
    for (let j = -2; j <= 2; j++)
      panel(x, 1.703 + j * 0.029, 0.593, 0.158 - 0.012 * Math.abs(j), 0.012, gold)
    panel(x, 1.23, 0.582, 0.302, 0.08, ink)
    panel(x, 0.22, 0.549, 0.952, 0.664, bronze)
    panel(x, 0.265, 0.561, 0.875, 0.575, 0x76513b)
    for (let j = -3; j <= 3; j++) panel(x + j * 0.107, 0.303, 0.573, 0.026, 0.501, bronze)
    panel(x, 2.423, 0.586, 0.473, 0.23, cream)
    panel(x, 2.511, 0.596, 0.367, 0.036, steel)
  }
  panel(-1.56, 1.028, 0.812, 2.32, 0.124, cream, 0.359)
  panel(-1.56, 2.89, 0.758, 2.31, 0.362, 0x603338, 0.327)
  bill(f, 'TICKETS', -1.56, 2.963, 0.775, 1.52, 0.214, warm, glow)
  for (const s of sides)
    for (let i = 0; i < 2; i++) disc(-1.56 + s * (0.891 + i * 0.146), 3.08, 0.773, 0.049, warm, glow, 8)
  for (const x of [-7.364, 0.008, 7.365]) {
    panel(x, -0.12, 0.501, 0.709, 5.71, shadow, 0.441)
    for (let i = 0; i < 13; i++) panel(x, 0.06 + i * 0.418, 0.515, 0.691, 0.39, stone)
    panel(x, -0.12, 0.549, 0.71, 0.44, 0x5a524e, 0.125)
  }
  // Gold shop fascia and a series of record-themed display cards.
  panel(3.69, 0.03, 0.132, 6.6, 3.97, 0x2b3541, 0.067)
  door(6.46)
  for (let i = 0; i < 4; i++) {
    const x = 1.114 + i * 1.37
    panel(x, 0.19, 0.154, 1.316, 3.17, 0x46606c)
    panel(x, 0.56, 0.17, 1.148, 2.39, ink)
    const color = [0xe9835f, 0xe9b251, 0x4faba6, 0xb9544e][i]
    panel(x, 0.64, 0.181, 1.013, 2.209, color)
    disc(x, 1.948, 0.194, 0.459, ink, 0, 24)
    disc(x, 1.948, 0.209, 0.166, cream)
    disc(x, 1.948, 0.22, 0.051, color)
    for (let j = 0; j < 4; j++) panel(x, 0.799 + 0.096 * j, 0.199, 0.818 - j * 0.112, 0.044, ink)
    face(
      [
        [x - 0.48, 2.523, 0.208],
        [x + 0.48, 2.727, 0.208],
        [x + 0.48, 2.809, 0.208],
        [x - 0.48, 2.606, 0.208],
      ],
      cream,
    )
  }
  panel(3.177, 0.01, 0.321, 5.53, 0.182, bronze, 0.24)
  panel(3.69, 3.31, 0.546, 6.616, 1.305, 0xeab760, 0.502)
  for (const [i, ch] of [...'APOLLO'].entries())
    channel(f, ch, 3.69 + (i - 2.5) * 1.054, 3.487, 0.545, 0.963)
  for (let i = 0; i < 8; i++) panel(3.69, 4.663 + i * 0.104, 0.129, 6.546, 0.045, shadow)
}

export function apollo() {
  const m = new Batch(),
    f = frame(m)
  upper(f)
  entrance(f)
  marquee(m, f)
  blade(m, f)
  return m.pack()
}
