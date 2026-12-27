import { Batch } from './tiles.js'

const ink = 0x12151e,
  enamel = 0x262932,
  steel = 0x61636a,
  silver = 0xc2c0b7,
  ivory = 0xfff2d7,
  crimson = 0xb6192c,
  cherry = 0xf1303b,
  lit = 9,
  door = -0.46

// Narrow channel capitals. Each pair is a bend in a run of tubing, in eighths of cap height.
const type = {
  A: '00284860 1252',
  B: '00085867655404 5463615000',
  C: '681807011060',
  D: '00084867614000',
  E: '68080060 0454',
  G: '67581807011050616434',
  I: '3830',
  L: '080060',
  N: '00086068',
  O: '105061675818070110',
  P: '00085867655404',
  R: '00085867655404 3460',
  S: '681807051452615000',
  T: '0868 3830',
  U: '080110506168',
  V: '083068',
  W: '0810345068',
  Y: '083468 3430',
  2: '0718586765010060',
  1: '173830 1050',
  0: '105061675818070110',
}

// The fitted 7.5 m bay on feature 33403970 (859,459 → 887,416). Viewed from Thompson,
// local coordinates measure right, up from the sidewalk and out towards the curb.
function elevation(batch) {
  const length = Math.hypot(28, 43),
    u = -28 / length,
    v = 43 / length
  function point([x, y, d], color, light, kind) {
    return batch.vertex(398.98 + u * x - v * d, y - 0.68, -1661.75 + v * x + u * d, color, light, kind)
  }
  function face(corners, color, light = 1, kind = 0) {
    batch.quad(...corners.map((p) => point(p, color, light, kind)))
  }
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
      1,
      kind,
    )
    if (!depth) return
    for (const edge of [a, b])
      face(
        [
          [edge, y, d],
          [edge, y, r],
          [edge, t, r],
          [edge, t, d],
        ],
        color,
        0.74,
      )
    for (const level of [y, t])
      face(
        [
          [a, level, r],
          [b, level, r],
          [b, level, d],
          [a, level, d],
        ],
        color,
        level === t ? 1.08 : 0.59,
      )
  }
  function stroke(x, y, X, Y, d, width, color, kind = 0) {
    const k = width / (2 * Math.hypot(X - x, Y - y)),
      a = k * (X - x),
      b = k * (Y - y),
      cap = a && b ? 0.48 : 1
    face(
      [
        [x - a * cap - b, y - b * cap + a, d],
        [X + a * cap - b, Y + b * cap + a, d],
        [X + a * cap + b, Y + b * cap - a, d],
        [x - a * cap + b, y - b * cap - a, d],
      ],
      color,
      1,
      kind,
    )
  }
  function word(text, x, y, d, width, height, weight, color, kind = 0) {
    const space = (c) => (c === ' ' ? 5 : c === 'I' ? 4.5 : 10)
    const pitch = width / [...text].reduce((sum, c) => sum + space(c), 0)
    let left = x - width / 2
    for (const c of text) {
      const start = left + (space(c) / 2 - 3) * pitch
      if (c !== ' ')
        for (const line of type[c].split(' '))
          for (let i = 2; i < line.length; i += 2)
            stroke(
              start + line[i - 2] * pitch,
              y + (line[i - 1] * height) / 8,
              start + line[i] * pitch,
              y + (line[i + 1] * height) / 8,
              d,
              weight,
              color,
              kind,
            )
      left += space(c) * pitch
    }
  }
  function disc(x, y, d, r, color, n = 16, kind = 0) {
    const edge = (i) =>
      point(
        [x + r * Math.cos((2 * Math.PI * i) / n), y + r * Math.sin((2 * Math.PI * i) / n), d],
        color,
        1,
        kind,
      )
    const start = edge(0)
    let last = edge(1)
    for (let i = 2; i < n; i++) {
      const next = edge(i)
      batch.indices.push(start, last, next)
      last = next
    }
  }
  return { face, panel, word, disc, stroke }
}

// Huck Magazine’s NYC record store survey shows the black framing and red sign.
// The tubing, window signs and flyers are interpretations, not transcriptions.
function fascia({ panel, word, disc }) {
  panel(0, 2.6, 0.32, 7.44, 1.17, ink, 0.33)
  panel(0, 2.63, 0.344, 7.4, 0.35, crimson, 0.03)
  panel(0, 2.6, 0.386, 7.44, 0.04, steel, 0.07)
  panel(0, 2.98, 0.4, 7.46, 0.045, enamel, 0.1)
  panel(0, 3.71, 0.406, 7.48, 0.07, enamel, 0.44)
  panel(0, 3.776, 0.425, 7.5, 0.026, steel, 0.45)
  word('NEW   USED', -2.866, 2.72, 0.36, 1.356, 0.16, 0.032, ivory)
  word('VINYL   CDS', 2.107, 2.72, 0.36, 1.808, 0.16, 0.032, ivory)
  for (const x of [-2.946, 2.253]) disc(x, 2.8, 0.36, 0.037, ivory, 8)
  // Deep burgundy shadows, red enamel caps, bright cores.
  word('GENERATION RECORDS', 0, 3.12, 0.34, 7.2, 0.43, 0.105, 0x731c31)
  word('GENERATION RECORDS', 0, 3.155, 0.374, 7.2, 0.43, 0.09, cherry, lit)
  word('GENERATION RECORDS', 0, 3.155, 0.385, 7.2, 0.43, 0.033, 0xff8c62, lit)
}

// The September 2022 photo in blocks/100537-thompson-street.json shows a rounded red
// canopy numbered 210, set a little to the left. Keep the name visible over its crown.
function canopy({ panel, face, word, disc }) {
  const arc = (i, d, inset = 0) => [
    door + (0.78 - inset) * Math.cos((i * Math.PI) / 16),
    2.28 + (0.242 - inset) * Math.sin((i * Math.PI) / 16),
    d,
  ]
  for (let i = 0; i < 16; i++) {
    const a = arc(i, 1.59),
      b = arc(i + 1, 1.59)
    face(
      [arc(i, 0.14), a, b, arc(i + 1, 0.14)],
      crimson,
      0.65 + 0.43 * Math.sin(((i + 0.5) * Math.PI) / 16),
    )
    face([a, b, [b[0], 2.15, 1.59], [a[0], 2.15, 1.59]], crimson)
    face([arc(i, 1.6), arc(i + 1, 1.6), arc(i + 1, 1.6, 0.015), arc(i, 1.6, 0.015)], ivory)
    if (i % 2)
      face(
        [
          arc(i, 0.16, -0.003),
          arc(i, 1.59, -0.003),
          arc(i + 0.07, 1.59, -0.003),
          arc(i + 0.07, 0.16, -0.003),
        ],
        0x91182a,
      )
  }
  for (const side of [-1, 1]) {
    const x = door + side * 0.78
    face(
      [
        [x, 2.15, 0.14],
        [x, 2.15, 1.59],
        [x, 2.28, 1.59],
        [x, 2.28, 0.14],
      ],
      0x921426,
    )
    panel(x - side * 0.025, 2.14, 1.58, 0.033, 0.035, enamel, 1.38)
    for (let i = 0; i < 4; i++)
      disc(door + side * (0.38 + i * 0.11), 2.245, 1.598, 0.018, 0xffdf9b, 8, lit)
  }
  panel(door, 2.15, 1.6, 1.56, 0.017, ivory)
  word('210', door, 2.235, 1.603, 0.57, 0.19, 0.039, ivory, lit)
}

const paper = [0xf6d59c, 0x80bcc4, 0xf25848, 0xada4cb, 0xedb32e, 0xb9c794]

// Original miniature jackets: a split sun, a lightning bolt, a skyline and a
// record peeking from its sleeve. Alternate the ink, paper and price stickers.
function sleeve({ panel, stroke, disc }, x, y, i) {
  const base = paper[(i + Math.floor(i / 4)) % 6],
    accent = paper[(i + Math.floor(i / 4) + 2) % 6],
    motif = (i + Math.floor(i / 5)) % 7
  const offset = motif === 0 ? 0.035 : 0
  if (offset) {
    disc(x + 0.081, y + 0.175, 0.163, 0.16, ink, 20)
    for (const h of [0.13, 0.156]) stroke(x + 0.145, y + h, x + 0.21, y + h - 0.023, 0.17, 0.011, steel)
  }
  x -= offset
  panel(x, y, 0.181, 0.342, 0.342, motif === 0 ? ink : base)
  if (motif === 0) {
    disc(x, y + 0.17, 0.19, 0.085, base)
    disc(x, y + 0.17, 0.2, 0.01, ink, 6)
  } else if (motif === 1) {
    disc(x, y + 0.169, 0.19, 0.118, accent)
    for (let j = 0; j < 5; j++) panel(x, y + 0.068 + j * 0.025, 0.198, 0.257, 0.016 - 0.002 * j, ink)
  } else if (motif === 2) {
    for (let j = 0; j < 5; j++)
      stroke(
        x - 0.135 + j * 0.048,
        y + 0.048,
        x - 0.057 + j * 0.048,
        y + 0.265,
        0.189,
        0.029,
        j % 2 ? ink : accent,
      )
  } else if (motif === 3) {
    for (let j = 0; j < 7; j++)
      panel(x + (j - 3) * 0.047, y + 0.015, 0.193, 0.047, 0.135 + 0.078 * Math.cos(j * 5 + i), ink)
    disc(x + 0.082, y + 0.209, 0.188, 0.055, accent, 10)
  } else if (motif === 5) {
    for (let j = 0; j < 6; j++)
      disc(x + 0.012 * j, y + 0.146, 0.185 + j * 0.004, 0.128 - j * 0.02, j % 2 ? accent : ink)
  } else if (motif === 6) {
    for (let j = 0; j < 13; j++) {
      const h = 0.028 + 0.202 * Math.abs(Math.sin(0.754 * j) * Math.sin(0.262 * j))
      panel(x + (j - 6) * 0.022, y + 0.154 - h / 2, 0.192, 0.014, h, j % 3 ? ink : accent)
    }
  } else {
    const bolt = [
      [-0.04, 0.031],
      [0.073, 0.177],
      [-0.03, 0.177],
      [0.043, 0.274],
    ]
    for (let j = 1; j < bolt.length; j++) {
      const [a, b] = bolt[j - 1],
        [c, d] = bolt[j]
      stroke(x + a, y + b, x + c, y + d, 0.19, 0.047, ink)
    }
  }
  panel(x - 0.055, y + 0.302, 0.201, 0.186, 0.018, motif === 0 ? base : ink)
  if (i % 3) panel(x + 0.117, y + 0.292, 0.209, 0.065, 0.036, ivory)
}

function display(g, a, b, n) {
  const { panel, stroke, word, disc } = g
  const x = (a + b) / 2,
    w = b - a
  panel(x, 0.35, 0.11, w, 2.25, 0x293947)
  panel(x, 1.81, 0.116, w, 0.75, 0x435563)
  panel(x, 0, 0.281, w, 0.39, enamel, 0.204)
  for (let i = 0; i < 5; i++) panel(x, 0.086 + i * 0.05, 0.293, w - 0.21, 0.024, ink)
  panel(x, 0.352, 0.329, w, 0.057, steel, 0.243)
  for (let row = 0; row < 3; row++) {
    const y = 0.475 + row * 0.426
    for (let j = 0; j < n; j++) sleeve(g, a + ((j + 0.5) * w) / n, y, row * n + j + (a > 0 ? 15 : 0))
    panel(x, y - 0.039, 0.22, w, 0.059, ink, 0.117)
    panel(x, y + 0.01, 0.223, w, 0.008, silver)
  }
  for (const sign of [-1, 1]) {
    const center = x + sign * w * 0.247
    panel(center, 2.445, 0.16, w * 0.42, 0.045, ink)
    panel(center, 2.443, 0.165, w * 0.39, 0.019, 0xffdc9f, 0, lit)
    for (let j = 0; j < 2; j++) {
      const at = center + sign * (w * 0.114 + j * 0.06)
      stroke(at - 0.106, 1.782, at + 0.104, 2.38, 0.139, j ? 0.075 : 0.017, 0x647989)
    }
  }
  if (a < 0) {
    // Record-shaped window light with a pair of shine marks and a contrasting label.
    disc(x, 2.082, 0.15, 0.339, ink, 36)
    disc(x, 2.082, 0.155, 0.31, 0x60dfe8, 36, lit)
    disc(x, 2.082, 0.16, 0.296, ink, 36)
    disc(x, 2.082, 0.165, 0.16, 0x6b1b37, 24)
    for (const side of [-1, 1]) {
      for (const k of [0, 0.036])
        stroke(
          x + side * (0.047 + k),
          2.082 + side * 0.225,
          x + side * (0.105 + k),
          2.082 + side * 0.187,
          0.18,
          0.015,
          silver,
        )
    }
    panel(x, 1.949, 0.19, 0.78, 0.254, ink)
    word('OPEN', x, 1.996, 0.203, 0.721, 0.164, 0.027, 0xff5249, lit)
  } else {
    for (const s of [-1, 1]) panel(x + s * 0.713, 2.244, 0.15, 0.012, 0.312, ink)
    panel(x, 1.881, 0.18, 1.726, 0.397, ink, 0.041)
    word('WE BUY LPS', x, 2.005, 0.191, 1.543, 0.157, 0.031, 0xffc763, lit)
    for (const y of [1.916, 2.228]) panel(x, y, 0.193, 1.607, 0.012, cherry, 0, lit)
  }
  for (const s of [-1, 1]) panel(x + s * (w / 2 - 0.026), 0.398, 0.278, 0.052, 2.202, enamel, 0.18)
}

function entry({ panel, stroke, disc }) {
  panel(door, 0, 0.095, 1.34, 2.605, 0x29353c)
  panel(door, 1.52, 0.102, 1.09, 0.77, 0x526572)
  panel(door, 0, 0.32, 1.31, 0.04, silver, 0.375)
  panel(door, 0.04, 0.15, 1.11, 0.163, steel, 0.085)
  panel(door, 0.86, 0.151, 1.11, 0.084, enamel, 0.07)
  panel(door, 2.124, 0.186, 1.11, 0.092, enamel, 0.12)
  panel(door, 2.107, 0.175, 0.94, 0.021, 0xffdfa4, 0, lit)
  stroke(door - 0.468, 1.567, door - 0.12, 2.045, 0.109, 0.057, 0x758290)
  for (const s of [-1, 1]) {
    panel(door + s * 0.573, 0, 0.161, 0.074, 2.6, enamel, 0.115)
    panel(door + s * 0.542, 0.05, 0.174, 0.014, 2.06, steel)
    for (let i = 0; i < 12; i++) {
      const x = door + s * (0.677 + 0.016 * Math.sin(i * 2)),
        y = 0.18 + i * 0.149
      if (i % 3 === 1) disc(x, y, 0.325, 0.046, paper[(i + 1) % 6], 10)
      else panel(x, y, 0.326, 0.085, 0.091, paper[i % 6])
      panel(x, y + 0.007, 0.331, 0.052, 0.012, ink)
    }
  }
  // Handbills taped to the glass. Leave the centre of the door clear at eye level.
  for (let i = 0; i < 7; i++) {
    const x = door - 0.355 + (i % 4) * 0.236,
      y = i < 4 ? 0.238 : 0.565
    panel(x, y, 0.118, 0.21, 0.278, paper[(i + 4) % 6])
    for (let j = 0; j < 3; j++) panel(x, y + 0.031 + j * 0.023, 0.127, 0.134, 0.011, ink)
    disc(x, y + 0.15, 0.122, 0.056, ink, 10)
    panel(x, y + 0.223, 0.125, 0.18, 0.034, ink)
    panel(x, y + 0.26, 0.128, 0.075, 0.028, ivory)
  }
  panel(door + 0.212, 1.154, 0.12, 0.313, 0.352, ivory)
  panel(door + 0.212, 1.41, 0.127, 0.268, 0.06, crimson)
  for (let j = 0; j < 6; j++)
    panel(door + 0.212, 1.201 + j * 0.032, 0.129, j % 2 ? 0.2 : 0.245, 0.012, ink)
  for (const h of [0.824, 1.367]) panel(door - 0.427, h, 0.24, 0.047, 0.049, silver, 0.16)
  panel(door - 0.427, 0.789, 0.268, 0.049, 0.675, silver, 0.044)
  panel(door - 0.417, 0.804, 0.273, 0.011, 0.636, ivory)
}

export function generationFront() {
  const batch = new Batch(),
    g = elevation(batch)
  g.panel(0, -0.19, 0.053, 7.47, 2.84, ink, 0.07)
  for (const x of [-3.642, door - 0.682, door + 0.682, 3.642]) {
    g.panel(x, -0.14, 0.311, 0.157, 2.785, enamel, 0.31)
    for (const s of [-1, 1]) g.panel(x + s * 0.044, 0.12, 0.317, 0.019, 2.36, steel)
    for (const h of [0, 2.501]) g.panel(x, h, 0.342, 0.175, 0.101, ink, 0.29)
  }
  display(g, -3.565, door - 0.756, 5)
  display(g, door + 0.756, 3.565, 7)
  entry(g)
  fascia(g)
  canopy(g)
  return batch.pack()
}
