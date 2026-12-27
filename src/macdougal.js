import { fireEscape } from './trim.js'
import { Batch } from './tiles.js'

const cream = 0xfff0cc,
  chalk = 0xfff8e7,
  gold = 0xe5aa56,
  cocoa = 0x482621,
  iron = 0x242331,
  wood = 0x98552e,
  steel = 0x91a1a6,
  red = 0xe74035,
  pine = 0x02513f,
  lit = 9

// Single-stroke capitals on a six-by-eight grid. Separate strokes are space delimited.
const brush = {
  A: '00284860 1454',
  B: '00085867655404 5463615000',
  C: '6658180701105062',
  E: '68080060 0454',
  F: '680800 0454',
  I: '1858 3830 1050',
  L: '080060',
  M: '0008336860',
  N: '00086068',
  O: '185867615010010718',
  P: '00085867655303',
  R: '00085867655303 3360',
  S: '675818070514546361500001',
  W: '0810335068',
  Y: '083468 3430',
  K: '0800 680360',
  Z: '08680060',
  U: '080110506168',
  "'": '3826',
  1: '163830 1050',
  2: '06185867650060',
  3: '0858676554245463615000',
  5: '6808045463615000',
  7: '086820',
  9: '64540407185867615010',
}

// X is screen right seen from the street, H above paving, D out from the common wall.
function storefront(m, x, z) {
  const u = 3 / Math.sqrt(13),
    v = 2 / Math.sqrt(13)
  function face(points, color, kind = 0, shade = 1, top = color) {
    m.quad(
      ...points.map(([a, h, d], i) =>
        m.vertex(x + a * v + d * u, h - 0.68, z - a * u + d * v, i < 2 ? color : top, shade, kind),
      ),
    )
  }
  function panel(a, h, d, w, t, c, depth = 0, kind = 0, top = c) {
    const l = a - w / 2,
      r = a + w / 2,
      b = d - depth,
      y = h + t
    face(
      [
        [l, h, d],
        [r, h, d],
        [r, y, d],
        [l, y, d],
      ],
      c,
      kind,
      1,
      top,
    )
    if (!depth) return
    for (const p of [l, r])
      face(
        [
          [p, h, b],
          [p, h, d],
          [p, y, d],
          [p, y, b],
        ],
        c,
        kind,
        0.72,
      )
    for (const p of [h, y])
      face(
        [
          [l, p, b],
          [r, p, b],
          [r, p, d],
          [l, p, d],
        ],
        c,
        kind,
        p === y ? 1.1 : 0.61,
      )
    if (b > 0.24)
      face(
        [
          [l, h, b],
          [r, h, b],
          [r, y, b],
          [l, y, b],
        ],
        c,
        kind,
        0.72,
      )
  }
  function stroke(a, h, b, y, d, w, c, kind = 0, slope = 0) {
    const s = w / (2 * Math.hypot(a - b, h - y)),
      dx = (b - a) * s,
      dy = (y - h) * s
    function point(p, q) {
      return [p, q, d - slope * q]
    }
    face(
      [
        point(a - dx * 0.65 - dy, h - dy * 0.65 + dx),
        point(b + dx * 0.65 - dy, y + dy * 0.65 + dx),
        point(b + dx * 0.65 + dy, y + dy * 0.65 - dx),
        point(a - dx * 0.65 + dy, h - dy * 0.65 - dx),
      ],
      c,
      kind,
    )
  }
  // Bend the baseline around the center or lay the paint on sloped canvas.
  function word(text, a, h, d, w, t, c, kind = 0, bend = 0, slope = 0) {
    const step = (ch) => (ch === "'" || ch === ' ' ? 0.5 : 1),
      advance = w / [...text].reduce((n, ch) => n + step(ch), 0)
    let left = a - w / 2
    for (const ch of text) {
      const x = left + (step(ch) * advance) / 2
      left += step(ch) * advance
      if (ch === ' ') continue
      const base = h - bend * x ** 2
      for (const line of brush[ch].split(' '))
        for (let i = 0; i < line.length - 2; i += 2) {
          const [p, q, r, s] = [...line.slice(i, i + 4)].map(Number)
          stroke(
            x + (p - 3) * advance * 0.11,
            base + (q * t) / 8,
            x + (r - 3) * advance * 0.11,
            base + (s * t) / 8,
            d,
            Math.min(advance * 0.155, t * 0.144),
            c,
            kind,
            slope,
          )
        }
    }
  }
  function disc(a, h, d, r, c, kind = 0) {
    const edge = (i) => [a + r * Math.cos((i * Math.PI) / 8), h + r * Math.sin((i * Math.PI) / 8), d]
    for (let i = 0; i < 16; i += 2) face([[a, h, d], edge(i), edge(i + 1), edge(i + 2)], c, kind)
  }
  return { panel, face, word, stroke, disc }
}

function pull({ panel }, x, c) {
  for (const y of [0.89, 1.38]) panel(x, y, 0.33, 0.058, 0.052, c, 0.16)
  panel(x, 0.89, 0.35, 0.042, 0.54, c, 0.05)
}

function bens(e) {
  const { panel, face, word, stroke, disc } = e
  // Emerald canvas with a second, vertical band of type on the hanging hem.
  panel(0, 0, 0.1, 8, 3.93, iron, 0.09)
  face(
    [
      [-4.08, 2.85, 1.18],
      [4.08, 2.85, 1.18],
      [4.08, 3.95, 0.08],
      [-4.08, 3.95, 0.08],
    ],
    0x007853,
    0,
    1,
    0x109e76,
  )
  for (const x of [-4.08, 4.08])
    face(
      [
        [x, 2.57, 0.08],
        [x, 2.57, 1.18],
        [x, 2.85, 1.18],
        [x, 3.95, 0.08],
      ],
      pine,
    )
  panel(0, 2.56, 1.19, 8.16, 0.29, pine, 0.026)
  panel(0, 2.56, 1.2, 8.16, 0.026, 0x34bd86)
  word("BEN'S PIZZERIA", 0.025, 3.23, 4.045, 6.54, 0.55, pine, 0, 0, 1)
  word("BEN'S PIZZERIA", 0, 3.26, 4.063, 6.54, 0.55, chalk, lit, 0, 1)
  word('NEW YORK', 0, 2.962, 4.056, 1.52, 0.145, cream, lit, 0, 1)
  for (const side of [-1, 1]) {
    stroke(side * 0.84, 3.038, side * 3, 3.038, 4.054, 0.022, cream, 0, 1)
    word('123', side * 3.46, 2.633, 1.208, 0.71, 0.149, cream, lit)
  }
  word('PIZZA   PIES   SLICES', 0, 2.642, 1.21, 3.76, 0.13, cream)
  // Polished metal piers, transom lights, paired glass doors.
  for (const x of [-3.81, 0, 3.81]) {
    panel(x, 0, 0.22, 0.34, 2.81, steel, 0.12)
    panel(x - 0.106, 0, 0.23, 0.058, 2.81, cream)
    panel(x + 0.106, 0, 0.23, 0.063, 2.81, 0x52616b)
  }
  for (const x of [-1.905, 1.905]) {
    panel(x, 2.185, 0.135, 3.42, 0.46, 0xad6841, 0, lit, 0xffde96)
    panel(x, 2.125, 0.2, 3.47, 0.055, steel, 0.1)
    for (const a of [-1, 0, 1]) {
      panel(x + a, 2.455, 0.15, 0.024, 0.25, iron)
      panel(x + a, 2.411, 0.16, 0.275, 0.06, iron)
      panel(x + a, 2.38, 0.17, 0.205, 0.036, chalk, 0, lit)
    }
  }
  for (const x of [-2.765, -1.045]) {
    panel(x, 0, 0.17, 1.71, 2.12, steel, 0.07)
    panel(x, 0.235, 0.18, 1.564, 1.824, 0x346071, 0, 9.25, 0x9b6349)
    for (const i of [-1, 1])
      stroke(
        x + i * 0.178 - 0.28,
        1.31,
        x + i * 0.178 + 0.28,
        1.9,
        0.193,
        i < 0 ? 0.084 : 0.029,
        0xd3b79b,
      )
    panel(x, 0.745, 0.215, 1.624, 0.08, steel, 0.034)
    panel(x, 0.056, 0.185, 1.55, 0.103, 0x62767a)
  }
  for (const x of [-2.04, -1.77]) pull(e, x, chalk)
  panel(-2.765, 1.37, 0.205, 1.12, 0.418, iron, 0.012)
  word('OPEN', -2.765, 1.465, 0.218, 0.916, 0.22, 0xff5240, lit)
  // Checkerboard enamel along the base of the two poster panes.
  panel(1.905, 0.015, 0.173, 3.44, 0.144, cream, 0.073)
  for (let i = 0; i < 48; i++)
    panel(0.22 + i * 0.0717, 0.015 + (i % 2) * 0.072, 0.183, 0.072, 0.072, red)
  // Illustrated pie and slice posters in the two right-hand panes.
  for (const x of [1.045, 2.765]) {
    panel(x, 0.16, 0.196, 1.705, 1.952, steel, 0.08)
    panel(x, 0.253, 0.205, 1.52, 1.787, cream)
    panel(x, 0.288, 0.212, 1.446, 1.716, x < 2 ? pine : 0xab241f)
    word(x < 2 ? 'PIES' : 'SLICES', x, 0.49, 0.229, 1.18, 0.187, chalk, lit)
    for (const y of [0.38, 1.89]) panel(x, y, 0.218, 1.29, 0.023, gold)
    if (x < 2) {
      disc(x, 1.301, 0.224, 0.527, gold)
      disc(x, 1.301, 0.232, 0.474, red)
      disc(x, 1.301, 0.24, 0.439, cream, lit)
      for (let i = 0; i < 8; i++) {
        const t = (i * Math.PI) / 4
        stroke(x, 1.301, x + 0.501 * Math.cos(t), 1.301 + 0.501 * Math.sin(t), 0.25, 0.016, wood)
        disc(x + 0.318 * Math.cos(t + 0.39), 1.301 + 0.318 * Math.sin(t + 0.39), 0.258, 0.088, red)
      }
    } else {
      face(
        [
          [x - 0.019, 0.828, 0.22],
          [x + 0.019, 0.828, 0.22],
          [x + 0.56, 1.67, 0.22],
          [x - 0.56, 1.67, 0.22],
        ],
        cream,
        lit,
      )
      panel(x, 1.583, 0.235, 1.17, 0.142, gold)
      for (const [p, y] of [
        [-0.27, 1.464],
        [0.155, 1.403],
        [0, 1.146],
      ])
        disc(x + p, y, 0.247, 0.099, red)
    }
  }
}

function mamouns(e) {
  const { panel, face, word, stroke, disc } = e
  const plum = 0x62393d,
    coffee = 0x34202a,
    oak = 0xcc8345
  panel(0, 0, 0.09, 8.35, 3.99, coffee, 0.08)
  // Frame the narrow shop with alternating masonry courses.
  for (const side of [-1, 1]) {
    const x = side * 3.64
    panel(x, 0, 0.14, 1.06, 3.99, 0xaf8264, 0.05)
    for (let row = 0; row < 24; row++) {
      const split = row % 2 ? 0.31 : 0.73
      for (const [left, width] of [
        [-0.52, split],
        [split - 0.52, 1.04 - split],
      ])
        panel(
          x + left + width / 2,
          0.013 + row * 0.165,
          0.152,
          width - 0.016,
          0.147,
          [0xc79473, 0xcc9977, 0xdaac87][(row + (width > 0.5 ? 1 : 0)) % 3],
        )
    }
    panel(side * 3.08, 0, 0.25, 0.177, 3.97, cocoa, 0.16)
    for (const y of [0.07, 2.23, 3.93]) panel(side * 3.08, y, 0.28, 0.215, 0.062, oak, 0.168)
  }
  // Ivory fascia, carved capitals with a gold drop shadow and a star rosette.
  panel(0, 3.07, 0.338, 6.1, 0.957, cocoa, 0.25)
  panel(0, 3.128, 0.35, 5.968, 0.84, gold)
  panel(0, 3.15, 0.36, 5.926, 0.795, cream, 0, lit)
  for (const side of [-1, 1]) {
    const name = side < 0 ? "MAMOUN'S" : 'FALAFEL',
      x = side * 1.61
    for (const offset of [0, 0.024]) {
      const y = 3.708 - offset
      // Stepped arc: keep the outside letters low, close to the awning.
      word(name, x + offset, y - 0.134, 0.389 - offset, 2.41, 0.313, offset ? gold : cocoa, 0, 0.043)
    }
    for (let i = 0; i < 3; i++) {
      const length = 0.16 + i * 0.123
      stroke(side * (2.89 - length), 3.891, side * 2.89, 3.891 - length * 0.62, 0.381, 0.016, wood)
    }
  }
  disc(0, 3.66, 0.383, 0.259, cocoa)
  for (let i = 0; i < 8; i++) {
    const t = (i * Math.PI) / 4
    stroke(
      0.04 * Math.cos(t),
      3.66 + 0.04 * Math.sin(t),
      0.19 * Math.cos(t),
      3.66 + 0.19 * Math.sin(t),
      0.393,
      0.054,
      gold,
      lit,
    )
  }
  disc(0, 3.66, 0.403, 0.079, cream, lit)
  word('1971', 0, 3.228, 0.389, 0.75, 0.137, cocoa)
  // Piped, scalloped canvas. Each stripe ends in its own rounded lobe.
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 0.48
    face(
      [
        [x - 0.24, 2.61, 1.105],
        [x + 0.24, 2.61, 1.105],
        [x + 0.24, 3.09, 0.215],
        [x - 0.24, 3.09, 0.215],
      ],
      i % 2 ? 0x845358 : cream,
    )
    function edge(j, hem) {
      return [x - 0.24 + j * 0.08, 2.344 - 0.078 * Math.sin((j * Math.PI) / 6) + hem, 1.105]
    }
    for (let j = 0; j < 6; j++) {
      face(
        [
          edge(j, 0.016),
          edge(j + 1, 0.016),
          [x - 0.16 + j * 0.08, 2.61, 1.105],
          [x - 0.24 + j * 0.08, 2.61, 1.105],
        ],
        plum,
      )
      face([edge(j, 0), edge(j + 1, 0), edge(j + 1, 0.016), edge(j, 0.016)], gold)
    }
  }
  for (const x of [-3.12, 3.12])
    face(
      [
        [x, 2.36, 0.215],
        [x, 2.36, 1.105],
        [x, 2.61, 1.105],
        [x, 3.09, 0.215],
      ],
      plum,
    )
  panel(0, 2.578, 1.122, 6.24, 0.029, coffee, 0.035)
  word("MAMOUN'S FALAFEL", 0, 2.376, 1.122, 3.417, 0.167, chalk, lit)
  // Dark frame, jewel-coloured lanterns and pierced screens over the glazing.
  for (const x of [-2.315, -1.024, 0.24, 1.375, 2.463]) {
    const w = x < 0 ? 1.17 : x === 0.24 ? 1.153 : 0.973
    panel(x, 0.158, 0.131, w, 2.45, wood, 0.037)
    panel(x, 0.216, 0.142, w - 0.082, 1.855, 0x333039, 0, 9.25, 0x95603f)
    panel(x, 2.106, 0.148, w - 0.082, 0.439, 0xc97332, 0, lit, 0xffca74)
    for (let j = -2; j <= 2; j++) {
      const a = x + j * 0.15
      for (const side of [-1, 1])
        stroke(a - side * 0.115, 2.106, a + side * 0.115, 2.545, 0.155, 0.02, coffee)
    }
    for (let j = 0; j < 4; j++)
      panel(x, 0.26 + j * 0.126, 0.154, w - 0.062, 0.117, j % 2 ? cocoa : 0x623626)
    panel(x, 0.76, 0.211, w, 0.054, oak, 0.085)
    panel(x, 1.927, 0.164, 0.019, 0.16, coffee)
    for (const side of [-1, 1]) {
      stroke(x, 1.953, x + side * 0.11, 1.879, 0.171, 0.036, gold)
      stroke(x, 1.65, x + side * 0.11, 1.724, 0.171, 0.036, gold)
    }
    panel(x, 1.718, 0.179, 0.22, 0.167, 0xffb640, 0.035, lit)
    for (const offset of [-0.087, 0.087])
      panel(x + offset, 1.718, 0.184, 0.043, 0.167, x < 0 ? 0xe85c36 : 0x67b895, 0, lit)
    panel(x, 1.626, 0.18, 0.044, 0.059, gold)
  }
  // Split off the entry a little to the left of centre.
  const door = -1.024
  panel(door, 0.025, 0.219, 1.279, 2.137, cocoa, 0.13)
  panel(door, 0.349, 0.227, 1.095, 1.721, 0x382630, 0, 9.25, 0x724331)
  for (const x of [door - 0.346, door + 0.346]) panel(x, 0.35, 0.241, 0.045, 1.718, wood, 0.021)
  for (const y of [0.349, 0.986, 1.622, 2.056]) panel(door, y, 0.247, 1.093, 0.045, wood, 0.023)
  pull(e, door + 0.474, gold)
  panel(door, 1.152, 0.26, 0.702, 0.289, plum, 0.023)
  word('OPEN', door, 1.233, 0.269, 0.582, 0.131, cream, lit)
  panel(door, 0, 0.366, 1.361, 0.037, oak, 0.282)
  // Gilded olive sprigs on the two panes behind the bench.
  for (const x of [0.24, 1.375]) {
    for (const side of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const p = x + side * (0.018 + 0.069 * j),
          h = 1.083 + 0.013 * j * j
        stroke(p, h, p + 0.069 * side, 1.083 + 0.013 * (j + 1) ** 2, 0.162, 0.013, gold)
        stroke(
          p,
          h,
          p + side * (j % 2 ? 0.11 : -0.027),
          h + (j % 2 ? -0.002 : 0.101),
          0.163,
          0.035,
          0xafd18f,
          lit,
        )
      }
    }
    disc(x, 1.277, 0.168, 0.063, gold, lit)
    disc(x, 1.277, 0.174, 0.034, plum)
  }
  // Window gilding and the wall menu.
  word("MAMOUN'S", 2.463, 1.31, 0.178, 0.87, 0.122, gold, lit)
  word('FALAFEL', 2.463, 1.091, 0.178, 0.792, 0.096, gold, lit)
  panel(-2.315, 0.846, 0.19, 0.799, 0.77, gold, 0.05)
  panel(-2.315, 0.865, 0.2, 0.76, 0.732, cream)
  word('MENU', -2.315, 1.423, 0.209, 0.469, 0.092, cocoa)
  for (let i = 0; i < 8; i++) {
    const y = 0.939 + i * 0.058
    panel(-2.398, y, 0.212, 0.348 + 0.052 * Math.sin(9 * i), 0.017, i % 3 ? wood : plum)
    panel(-2.073, y, 0.212, 0.09, 0.017, cocoa)
  }
  // Slatted bench against the windows, well behind the walking lane.
  for (const x of [0.429, 1.467, 2.505]) {
    for (const d of [0.321, 0.687]) panel(x, 0, d, 0.071, 0.444, cocoa, 0.067)
    panel(x, 0.42, 0.321, 0.071, 0.468, cocoa, 0.067)
    panel(x, 0.352, 0.701, 0.09, 0.069, wood, 0.458)
  }
  for (let i = 0; i < 3; i++) {
    panel(1.467, 0.422, 0.403 + 0.161 * i, 2.416, 0.041, i % 2 ? gold : oak, 0.154)
    panel(1.467, 0.54 + 0.12 * i, 0.355, 2.416, 0.086, i % 2 ? oak : 0xd69255, 0.041)
    for (const x of [0.429, 1.467, 2.505]) panel(x, 0.575 + 0.12 * i, 0.359, 0.021, 0.021, cocoa)
  }
}

// The map puts all three signs on a single wall. Fill the two remaining
// bays with illustrated joinery rather than another generic shop display.
function streetWall({ panel, word, face }) {
  const limestone = 0xb09170,
    brass = 0xd29f58
  function entry(x, width, number) {
    panel(x, 0, 0.048, width, 4.14, iron, 0.034)
    for (const s of [-1, 1]) {
      const edge = x + s * (width / 2 - 0.085)
      panel(edge, 0, 0.17, 0.17, 4.12, limestone, 0.14)
      for (let i = 0; i < 10; i++)
        panel(edge, i * 0.389, 0.193, 0.19, 0.365, i % 3 ? 0xc5a37f : 0xd0b18e)
      const leaf = x + (s * (width - 0.35)) / 4,
        w = (width - 0.39) / 2
      panel(leaf, 0.055, 0.066, w, 2.51, 0x513934)
      panel(leaf, 0.65, 0.078, w - 0.12, 1.8, 0x25353b, 0, 9.375)
      panel(leaf, 0.15, 0.08, w - 0.13, 0.38, 0x372723)
      for (let j = 1; j < 5; j++) panel(leaf, 0.65 + 0.335 * j, 0.092, w - 0.115, 0.038, iron)
      panel(x + s * 0.096, 0.855, 0.135, 0.026, 0.43, brass, 0.05)
    }
    panel(x, 2.61, 0.08, width - 0.28, 0.55, 0x715537, 0, lit, 0xe3ae63)
    panel(x, 3.19, 0.19, width, 0.105, limestone, 0.15)
    panel(x, 3.37, 0.07, width - 0.38, 0.56, 0x342e29)
    if (number) word(number, x, 3.49, 0.083, 0.62, 0.25, brass, lit)
    else for (let i = -6; i <= 6; i++) panel(x + i * 0.161, 3.45, 0.09, 0.027, 0.4, brass)
    for (let i = -2; i <= 2; i++) panel(x + (i * (width - 0.28)) / 6, 2.61, 0.095, 0.027, 0.55, iron)
  }
  entry(4.39, 1.41, '121')
  entry(-5.35, 3.36)
  panel(-1.26, 4.05, 0.213, 29.33, 0.16, limestone, 0.19)
  panel(-1.26, 4.21, 0.289, 29.33, 0.065, 0xdec6a4, 0.27)
  // Reuse the walk-up ironwork above the transoms, in the café's local frame.
  const quad = (points, color, shade) => face(points, color, 0, shade)
  fireEscape(
    {
      quad,
      light: 0.84,
      at: (i, t) => (26.68 / 7) * (i + t) + 0.52,
      front: (a, b, l, h, d, tint) => panel((a + b) / 2, l, d, b - a, h - l, tint),
      top: (a, b, y, c, d, tint, shade) =>
        quad(
          [
            [a, y, c],
            [b, y, c],
            [b, y, d],
            [a, y, d],
          ],
          tint,
          shade,
        ),
    },
    -6.1,
    -0.94,
    7,
  )
}

export function macdougal() {
  const m = new Batch()
  streetWall(storefront(m, 301.67, -1820.48))
  bens(storefront(m, 306.75, -1828.1))
  mamouns(storefront(m, 295.47, -1811.18))
  return m.pack()
}
