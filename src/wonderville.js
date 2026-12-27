import { TILE } from './geo.js'
import { Batch } from './tiles.js'
import { cosmos } from './cosmos.js'

const lamps = {
  H: [17, 17, 17, 31, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  N: [17, 25, 25, 21, 19, 19, 17],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  R: [30, 17, 17, 30, 20, 18, 17],
  I: [31, 4, 4, 4, 4, 4, 31],
  L: [16, 16, 16, 16, 16, 16, 31],
  B: [30, 17, 17, 30, 17, 17, 30],
  A: [14, 17, 17, 31, 17, 17, 17],
  P: [30, 17, 17, 30, 16, 16, 16],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  C: [14, 17, 16, 16, 16, 17, 14],
  U: [17, 17, 17, 17, 17, 17, 14],
  J: [7, 2, 2, 2, 2, 18, 12],
}

const ink = 0x121117,
  metal = 0x292a30,
  silver = 0xa5a6a9,
  cream = 0xffeada,
  glow = 9

// A street-side interpretation, not an interior or survey. The city tile retains
// the shell. Broadway edge of feature 2479162580 in 14/4827/6161 runs from
// (1978,1205) to (1936,1174) as seen left to right from under the tracks.
export function wonderville() {
  const m = new Batch()
  const scale = TILE / 4096,
    length = Math.hypot(42, 31)
  const x0 = (3 * 4096 + 1957) * scale,
    z0 = (4096 + 1189.5) * scale
  // Along the wall, height above pavement, depth out towards the el.
  function face(points, tint, light = 0.92, kind = 0) {
    m.quad(
      ...points.map(([u, h, d]) =>
        m.vertex(
          x0 + (31 * d - 42 * u) / length,
          h - 0.68,
          z0 - (42 * d + 31 * u) / length,
          tint,
          light,
          kind,
        ),
      ),
    )
  }
  // x is the center, y the bottom and d the front. Flat paint needs only one quad.
  function panel(x, y, d, w, h, color, depth = 0, kind = 0) {
    const a = x - w / 2,
      b = x + w / 2,
      t = y + h,
      r = d - depth
    face(
      [
        [a, y, d],
        [b, y, d],
        [b, t, d],
        [a, t, d],
      ],
      color,
      0.93,
      kind,
    )
    if (!depth) return
    face(
      [
        [a, y, d],
        [a, t, d],
        [a, t, r],
        [a, y, r],
      ],
      color,
      0.69,
    )
    face(
      [
        [b, y, d],
        [b, t, d],
        [b, t, r],
        [b, y, r],
      ],
      color,
      0.8,
    )
    face(
      [
        [a, t, d],
        [b, t, d],
        [b, t, r],
        [a, t, r],
      ],
      color,
      1.07,
    )
    face(
      [
        [a, y, d],
        [b, y, d],
        [b, y, r],
        [a, y, r],
      ],
      color,
      0.55,
    )
    if (r > 0.1)
      face(
        [
          [a, y, r],
          [b, y, r],
          [b, t, r],
          [a, t, r],
        ],
        color,
        0.68,
      )
  }
  function label(text, x, y, d, pitch, color, kind = 0) {
    const start = x - (3 * text.length - 1) * pitch
    for (let i = 0; i < text.length; i++) {
      lamps[text[i]].forEach((mask, row) => {
        for (let col = 0; col < 5; col++) {
          if (!(mask & (16 >> col))) continue
          panel(
            start + (6 * i + col) * pitch,
            y + (6 - row) * pitch,
            d,
            pitch * 0.94,
            pitch * 0.94,
            color,
            pitch > 0.05 ? 0.07 : 0,
            kind,
          )
        }
      })
    }
  }

  // BIN 3043688: ONE 23.4 m retail building, not a 23.4 m bar. The
  // city address points constrain the order, not the exact demising line.
  const left = -11.72,
    right = 3.68,
    mid = (left + right) / 2,
    width = right - left
  panel(0, -0.35, 0.036, 23.44, 6.43, 0x858589, 0.05)
  for (let i = 0; i < 14; i++) {
    const x = (i - 6.5) * 1.674
    panel(x, 3.6, 0.075, 1.663, 2.37, [0xb1b4b6, 0xb7b8bb, 0xb2b3b8][i % 3], 0.04)
    panel(x, 5.76, 0.08, 1.662, 0.095, 0x9fa0a6)
    for (let j = 0; j < 16; j++)
      panel(x + Math.sin(j * 128 + i) * 0.76, 5.08, 0.081, 0.012, 0.62 + Math.sin(j) * 0.1, 0xabacb0)
  }
  panel(0, 5.95, 0.19, 23.46, 0.14, silver, 0.19)
  panel(mid, -0.34, 0.09, width, 3.95, ink, 0.054)
  // Shallow black awning with old lettering showing through the valance.
  face(
    [
      [left, 3.14, 1.39],
      [right, 3.14, 1.39],
      [right, 4.33, 0.08],
      [left, 4.33, 0.08],
    ],
    0x25262c,
  )
  for (const x of [left, right])
    face(
      [
        [x, 4.33, 0.08],
        [x, 3.14, 1.39],
        [x, 2.89, 1.39],
        [x, 2.89, 0.08],
      ],
      ink,
    )
  panel(mid, 2.89, 1.4, width, 0.26, 0x1b1b21, 0.075)
  panel(mid, 2.887, 1.414, width, 0.014, 0x85848a, 0.02)
  for (const [text, x] of [
    ['BAR', -6.9],
    ['SECRET', -4.1],
    ['PROJECT', -3.04],
  ])
    label(text, x, 2.945, 1.411, 0.024, 0x2e2d33)
  for (let i = 0; i < 20; i++) {
    const u = left + 0.41 + i * 0.766
    panel(u, 2.9, 0.94, 0.055, 0.22, metal, 0.06)
    panel(u, 2.827, 0.948, 0.08, 0.09, 0xffdda2, 0.08, glow)
  }
  // Thin angular lettering on a small plate above the canopy.
  panel(mid, 4.38, 0.154, 3.26, 0.97, 0x14252c, 0.084)
  function stroke(x, y, X, Y, w, d, color, kind = 0) {
    const r = (0.5 * w) / Math.hypot(X - x, Y - y),
      u = (Y - y) * r,
      v = (x - X) * r
    face(
      [
        [x + u, y + v, d],
        [X + u, Y + v, d],
        [X - u, Y - v, d],
        [x - u, y - v, d],
      ],
      color,
      1,
      kind,
    )
  }
  const shapes = {
    W: [[0, 0.85, 0.4, 0.85, 0.72, 0.14, 0.74, 1.84, 1.02, 1.12, 1.36, 1.12]],
    O: [[0.2, 0, 0, 0.2, 0, 0.8, 0.2, 1, 0.8, 1, 1, 0.8, 1, 0.2, 0.8, 0, 0.2, 0]],
    N: [[0, 0, 0, 1, 1, 0, 1, 1]],
    D: [[0, 0, 0, 1, 0.65, 1, 1, 0.76, 1, 0.24, 0.65, 0, 0, 0]],
    E: [
      [1, 0, 0, 0, 0, 1, 1, 1],
      [0, 0.51, 0.86, 0.51],
    ],
    R: [
      [0, 0, 0, 1, 0.84, 1, 1, 0.88, 1, 0.61, 0.84, 0.5, 0, 0.5],
      [0.5, 0.5, 1, 0],
    ],
    V: [[0, 1, 0, 0, 1, 1]],
    I: [[0.36, 0, 0.36, 1]],
    L: [[0, 1, 0, 0, 1, 0]],
  }
  let pen = mid - 1.52
  for (const ch of 'WONDERVILLE') {
    for (const path of shapes[ch])
      for (let k = 2; k < path.length; k += 2)
        stroke(
          pen + path[k - 2] * 0.2,
          4.677 + path[k - 1] * 0.267,
          pen + path[k] * 0.2,
          4.677 + path[k + 1] * 0.267,
          0.042,
          0.175,
          cream,
          0.25,
        )
    pen += ch === 'W' ? 0.34 : ch === 'I' ? 0.16 : 0.277
  }
  stroke(mid - 1.32, 5.093, mid + 1.47, 5.093, 0.04, 0.175, cream, 0.25)
  // Painted bay, wired glass and video screens seen through it. A new
  // illustration in the two-tone space theme, not a scan of the artwork.
  const start = -11.35
  for (let j = 0; j < 3; j++) {
    const x = start + 2.075 + j * 1.25
    panel(x, 1.32, 0.101, 1.2, 1.47, j === 2 ? 0x434249 : 0x31323b, 0, 9.375)
    panel(x, 2.28, 0.102, 1.19, 0.48, 0x48474d)
    if (j === 2) continue
    panel(x, 1.43, 0.104, 0.82, 1.11, ink)
    for (let k = 0; k < 30; k++) {
      const c = [0xe75147, 0xdd3457, 0xec915c, 0x444c92, 0x782253, 0x32a6c1, 0xe08080]
      panel(x, 1.49 + 0.033 * k, 0.105, 0.688, 0.034, c[((k >> 2) + j) % c.length], 0, glow)
      panel(x + 0.19 * Math.sin(k * 0.23 + j), 1.49 + 0.033 * k, 0.106, 0.19, 0.034, 0x281b42)
    }
  }
  cosmos((points, ...rest) =>
    face(
      points.map(([x, y, d]) => [x + start, y, d]),
      ...rest,
    ),
  )
  for (let i = 0; i <= 3; i++) panel(start + 1.45 + 1.25 * i, 1.3, 0.18, 0.049, 1.53, ink, 0.095)
  for (const y of [1.29, 2.79]) panel(start + 3.325, y, 0.184, 3.86, 0.05, ink, 0.094)
  // White geometric fragments continue around the windows to the wood door.
  for (let i = 0; i < 3; i++) {
    const x = -3.73 + i * 0.99,
      y = 0.05 + i * 0.18
    for (const [a, b, w] of [
      [0, 0.71, 0.67],
      [0.77, 0.98, 0.73],
      [1.05, 1.25, 0.49],
    ])
      face(
        [
          [x, y + a, 0.12],
          [x + w, y + a + 0.22, 0.12],
          [x + w - 0.04, y + b + 0.22, 0.12],
          [x - 0.04, y + b, 0.12],
        ],
        0xd5d3cb,
      )
    panel(x + 0.22, y + 0.88, 0.13, 0.073, 0.07, ink)
  }
  for (const x of [-11.55, -4.23, 3.55]) {
    panel(x, 0, 0.235, 0.14, 3.1, metal, 0.15)
    for (let k = 0; k < 8; k++)
      panel(
        x + 0.015 * Math.cos(k),
        1 + 0.138 * k,
        0.24,
        0.077,
        0.063,
        [silver, 0x6e514c, 0x49424a][k % 3],
      )
  }
  for (const x of [-2.4, -1.045, 1.97, 3.01]) {
    const w = x < 0 ? 1.26 : 0.95
    panel(x, 1.1, 0.13, w, 1.63, 0x0c0d14, 0.04)
    panel(x, 1.19, 0.145, w - 0.14, 1.43, 0x303039)
    panel(x, 1.82, 0.149, w - 0.16, 0.41, 0x504250)
    for (let i = 0; i < 8; i++) {
      const h = 0.1 + 0.17 * Math.abs(Math.cos(i * 4 + x))
      panel(
        x + ((i - 3.5) * (w - 0.18)) / 8,
        1.21,
        0.155,
        0.059,
        h,
        [0xb98944, 0x8c6953, 0xb7a577][i % 3],
        0,
        glow,
      )
    }
    panel(x, 2.39, 0.156, w - 0.23, 0.05, 0xffcc7f, 0, glow)
  }
  // A small lit window sign, not a neon marquee.
  for (let i = 0; i < 2; i++)
    stroke(1.66, 1.67 + i * 0.1, 2.21, 1.83 + i * 0.1, 0.043, 0.16, i ? 0xff4829 : 0xffbd26, glow)
  const door = 0.56
  panel(door, 0, 0.15, 1.43, 2.73, 0x302121, 0.07)
  panel(door, 0, 0.181, 1.23, 2.54, 0x78422b, 0.04)
  for (const x of [door - 0.254, door + 0.254]) {
    panel(x, 0.15, 0.186, 0.43, 0.68, 0x4c281c)
    panel(x, 0.195, 0.191, 0.365, 0.59, 0x693724)
  }
  for (let i = -1; i <= 1; i++)
    for (let j = 0; j < 4; j++) {
      const x = door + i * 0.337,
        y = 0.97 + j * 0.368
      panel(x, y, 0.19, 0.304, 0.34, [0x59464a, 0x36343c, 0x302a34][(i + j + 1) % 3])
      stroke(x - 0.13, y + 0.12, x + 0.135, y + 0.16, 0.022, 0.2, 0x85716a)
    }
  panel(door + 0.56, 0.87, 0.29, 0.044, 0.31, 0xbfa479, 0.104)
  panel(door, 0, 0.27, 1.29, 0.065, silver, 0.16)
  // Thin square-picket fence; leave the actual entrance gap passable.
  for (const [a, b] of [
    [left, -0.24],
    [1.36, right],
  ]) {
    const n = Math.ceil((b - a) / 1.95)
    for (const y of [0.09, 1.1]) panel((a + b) / 2, y, 1.87, b - a, 0.048, metal, 0.055)
    for (let i = 0; i <= n; i++) {
      const x = a + ((b - a) * i) / n
      panel(x, 0, 1.89, 0.067, 1.19, metal, 0.085)
      panel(x, 1.17, 1.904, 0.093, 0.045, 0x42444a, 0.105)
      if (i < n)
        for (let j = 1; j < 11; j++)
          panel(x + ((b - a) * j) / (11 * n), 0.12, 1.852, 0.018, 0.99, ink, 0.023)
    }
  }
  // 1184 is separately licensed. Its sign design and display are illustrative.
  panel(7.7, 0, 0.102, 8.02, 4.12, 0x394047, 0.062)
  panel(7.7, 2.97, 0.4, 7.95, 1.17, 0x26443e, 0.32)
  for (const y of [3.01, 4.05]) panel(7.7, y, 0.415, 7.89, 0.043, 0xc9a967)
  for (const [word, u] of [
    ['SUPER', 5.38],
    ['SHOP', 7.42],
    ['DELI', 9.29],
  ])
    label(word, u, 3.32, 0.416, 0.064, 0xffe7bc)
  for (let i = 0; i < 6; i++) {
    const x = 4.43 + i * 1.3
    panel(x, i === 4 ? 0.08 : 0.43, 0.125, 1.19, i === 4 ? 2.49 : 2.14, 0x2d3941, 0.027)
    panel(x, 2.63, 0.128, 1.19, 0.21, 0x8da4a0)
    panel(x, 2.36, 0.128, 1.11, 0.036, cream, 0, glow)
    if (i === 4) {
      panel(x - 0.45, 1, 0.22, 0.035, 0.36, silver, 0.09)
      continue
    }
    for (let j = 0; j < 3; j++) {
      panel(x, 0.58 + j * 0.38, 0.132, 1.15, 0.043, metal)
      for (let k = 0; k < 9; k++)
        panel(
          x + (k - 4) * 0.123,
          0.633 + j * 0.38,
          0.137,
          0.1,
          0.205,
          [0xae7c40, 0x999e7a, 0x95452c, 0xc1b78d][(i + j * 3 + k) % 4],
        )
    }
  }
  return m.pack()
}
