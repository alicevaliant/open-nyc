import { storefront } from './shop-kit.js'
import { Batch } from './tiles.js'

const plum = 0x552043,
  iron = 0x252631,
  ivory = 0xfff0cd,
  brass = 0xe7ae5d,
  lit = 9,
  washed = 0.25
const pi = Math.PI

// The two openings spring at different heights. Fanlight bars meet the curved
// reveal; the projecting cream bricks follow the same radial joints.
function arch({ face, panel, stroke }, x, sill, y, r, n) {
  const arc = (i, radius, d) => [
    x + radius * Math.cos((i * pi) / n),
    y + radius * Math.sin((i * pi) / n),
    d,
  ]
  const glass = 0x46606a
  panel(x, sill, 0.134, 2 * r, y - sill, 0x283842, 0, 9.25, glass)
  for (const side of [-1, 1]) panel(x + side * (r + 0.03), sill, 0.198, 0.06, y - sill, iron, 0.09)
  for (let i = 0; i < n; i++) {
    const a = arc(i, r, 0.134),
      b = arc(i + 1, r, 0.134)
    face([[a[0], y - 0.015, 0.135], [b[0], y - 0.015, 0.135], b, a], glass, 9.25, 1, 0xbd8967)
    face([arc(i, r, 0.134), arc(i + 1, r, 0.134), arc(i + 1, r, 0.2), arc(i, r, 0.2)], iron)
    face([arc(i, r, 0.2), arc(i + 1, r, 0.2), arc(i + 1, r + 0.054, 0.2), arc(i, r + 0.054, 0.2)], iron)
    face(
      [
        arc(i, r + 0.161, 0.106),
        arc(i + 1, r + 0.161, 0.106),
        arc(i + 1, r + 0.161, 0.184),
        arc(i, r + 0.161, 0.184),
      ],
      0xb6a88e,
    )
    face(
      [
        arc(i + 0.03, r + 0.054, 0.201),
        arc(i + 0.97, r + 0.054, 0.201),
        arc(i + 0.97, r + 0.161, 0.184),
        arc(i + 0.03, r + 0.161, 0.184),
      ],
      [0xe9d6af, 0xf4e3c2, 0xf9eac7][i % 3],
      washed,
    )
    if (i && !(i % 4)) stroke(x, y, a[0], a[1], 0.16, 0.024, brass)
  }
  panel(x, y - 0.024, 0.177, r * 2, 0.048, iron, 0.06)
}

// Fold each petal towards the viewer; stagger the cupped heads in depth.
function bloom({ face }, a, y, d, r, color, center, n) {
  const point = (i, t, z) => [
    a + r * t * Math.cos((2 * pi * i) / n),
    y + r * t * Math.sin((2 * pi * i) / n),
    d + z * r,
  ]
  for (let i = 0; i < n; i++) {
    face(
      [[a, y, d], point(i - 0.52, 0.7, 0.06), point(i, 1, 0.32), point(i + 0.52, 0.7, 0.06)],
      color,
      washed,
      i % 2 ? 0.93 : 1.1,
    )
    if (!(i % 2))
      face(
        [
          [a, y, d + 0.22 * r],
          point(i, 0.35, 0.025),
          point(i + 1, 0.35, 0.025),
          point(i + 2, 0.35, 0.025),
        ],
        center,
        washed,
      )
  }
}

function marquee(e) {
  const { panel, word, stroke } = e
  panel(0, 2.99, 0.29, 4.86, 0.91, iron, 0.3)
  panel(0, 3.035, 0.31, 4.76, 0.82, plum, 0.03, washed, 0x822e4e)
  for (const y of [3.08, 3.81]) panel(0, y, 0.32, 4.68, 0.014, brass)
  for (const s of [-1, 1]) {
    panel(s * 2.335, 3.08, 0.32, 0.014, 0.74, brass)
    for (const dir of [-1, 1]) {
      stroke(s * 2.12, 3.43, s * 1.89, 3.44 + dir * 0.29, 0.322, 0.013, brass, washed)
      stroke(s * 1.99, 3.44 + dir * 0.17, s * 2.02, 3.44 + dir * 0.26, 0.323, 0.032, 0x9cc399, washed)
    }
    panel(s * 2.13, 3.394, 0.325, 0.063, 0.07, plum, 0.021)
    bloom(e, s * 2.13, 3.43, 0.323, 0.156, 0xff9fbb, brass, 8)
    panel(s * 1.29, 3.855, 0.6, 0.04, 0.04, iron, 0.34)
    panel(s * 1.29, 3.791, 0.66, 0.27, 0.09, iron, 0.13)
    panel(s * 1.29, 3.778, 0.65, 0.238, 0.015, ivory, 0.104, lit)
  }
  word('FLOWERS', -0.918, 3.3, 0.331, 1.87, 0.3, ivory, lit)
  word('BY', 0.298, 3.363, 0.331, 0.352, 0.16, 0xffbdb7, lit)
  word('NONNA', 1.204, 3.3, 0.331, 1.34, 0.3, ivory, lit)
  for (const y of [3.253, 3.648]) panel(0.298, y, 0.328, 0.25, 0.015, brass, 0, lit)
}

function masonry({ panel }) {
  panel(0, 0, 0.11, 4.84, 3.1, 0xd5bf9c, 0.13)
  for (let j = 0; j < 31; j++) {
    const y = j * 0.097
    panel(0, y, 0.116, 4.33, 0.008, 0xb59d7f)
    for (let x = -2.1 + (j % 2) * 0.148; x < 2.16; x += 0.296) {
      if ((y < 2.26 && x < -0.99) || (y > 0.58 && y < 1.72 && x > -0.56 && x < 1.84)) continue
      panel(x, y, 0.116, 0.009, 0.094, 0xb59d7f)
    }
  }
  for (const s of [-1, 1]) {
    panel(s * 2.285, 0, 0.178, 0.27, 3, 0x947d72, 0.09)
    for (let i = 0; i < 18; i++)
      panel(s * 2.285, i / 6, 0.209, 0.268, 0.156, [0xcab9a3, 0xddceb8, 0xd2bfaa][i % 3], 0.041)
  }
  // Cast iron wall light between door and display.
  panel(-0.82, 1.736, 0.206, 0.115, 0.34, iron, 0.11)
  panel(-0.82, 1.79, 0.33, 0.144, 0.198, 0xffd988, 0.134, lit)
  for (const s of [-1, 1]) panel(-0.82 + s * 0.069, 1.782, 0.343, 0.018, 0.229, iron, 0.15)
  panel(-0.82, 1.76, 0.35, 0.181, 0.046, iron, 0.17)
  panel(-0.82, 1.978, 0.36, 0.215, 0.042, iron, 0.188)
  panel(-0.82, 2.02, 0.34, 0.148, 0.042, brass, 0.148)
}

function garland(e) {
  // A spray of small blossoms wired along the brass sunburst.
  const { stroke, face, disc, panel } = e
  panel(0.638, 1.79, 0.176, 0.11, 0.09, brass, 0.052)
  disc(0.638, 1.837, 0.179, 0.177, plum)
  bloom(e, 0.638, 1.837, 0.18, 0.158, 0xfca3af, brass, 10)
  for (const s of [-1, 1]) {
    const vine = (i) => [
      0.638 + s * 1.103 * Math.cos((i * pi) / 20),
      1.683 + 1.103 * Math.sin((i * pi) / 20),
    ]
    for (let i = 0; i < 10; i++) {
      const [x, y] = vine(i),
        [a, b] = vine(i + 1)
      stroke(x, y, a, b, 0.168, 0.022, 0x2b543f, washed)
      const dx = 0.5 * (a - x),
        dy = 0.5 * (b - y)
      face(
        [
          [x, y, 0.17],
          [x + dx, y + dy, 0.188],
          [a - s * dy, b + s * dx, 0.19],
          [x + dx - s * dy, y + dy + s * dx, 0.18],
        ],
        0x4c935b,
        washed,
        1,
        0xbcd36d,
      )
      if (i % 2) bloom(e, x, y, 0.169, 0.086, i % 4 === 1 ? 0xff687e : ivory, brass, 6)
    }
  }
}

function entrance(e) {
  const { panel, word, stroke, disc } = e
  const door = -1.545
  arch(e, door, 0.02, 2.25, 0.485, 12)
  panel(door, 0, 0.2, 0.98, 0.19, iron, 0.11)
  panel(door, 0.042, 0.206, 0.89, 0.115, 0x8e7964)
  panel(door, 1.956, 0.156, 0.97, 0.268, plum)
  word('66-33', door, 2.026, 0.17, 0.702, 0.12, ivory, lit)
  for (const s of [-1, 1]) stroke(door, 1.942, door + s * 0.22, 1.59, 0.166, 0.01, brass)
  panel(door, 1.924, 0.171, 0.022, 0.022, brass, 0.042)
  disc(door, 1.934, 0.173, 0.023, brass)
  panel(door, 1.378, 0.181, 0.58, 0.225, brass, 0.05)
  panel(door, 1.39, 0.186, 0.55, 0.2, plum)
  word('OPEN', door, 1.44, 0.191, 0.444, 0.105, ivory, lit)
  for (const y of [0.808, 1.315]) panel(-1.11, y, 0.285, 0.053, 0.055, brass, 0.157)
  panel(-1.11, 0.805, 0.303, 0.045, 0.57, brass, 0.04)
  panel(door, 0, 0.315, 1.1, 0.032, 0x9d9584, 0.32)
}

// Tapered metal flower pails. The lip and the dark water meet the cut stems.
function bucket(e, a, h, d, color, heart, n, phase) {
  const { face } = e
  const pt = (i, y, r) => [a + r * Math.cos((i * pi) / 4), h + y, d + r * Math.sin((i * pi) / 4)]
  for (let i = 0; i < 8; i++) {
    const shade = 0.86 + 0.24 * Math.cos(((i + 2) * pi) / 4)
    face(
      [pt(i, 0, 0.105), pt(i + 1, 0, 0.105), pt(i + 1, 0.305, 0.15), pt(i, 0.305, 0.15)],
      0x496473,
      washed,
      shade,
      0x95acaa,
    )
    face(
      [pt(i, 0.292, 0.147), pt(i + 1, 0.292, 0.147), pt(i + 1, 0.326, 0.15), pt(i, 0.326, 0.15)],
      brass,
      washed,
      shade,
    )
    face(
      [pt(i, 0.055, 0.115), pt(i + 1, 0.055, 0.115), pt(i + 1, 0.072, 0.118), pt(i, 0.072, 0.118)],
      0xbfd0c9,
      washed,
      shade,
    )
    if (!(i % 2))
      face([[a, h + 0.321, d], pt(i, 0.321, 0.15), pt(i + 1, 0.321, 0.15), pt(i + 2, 0.321, 0.15)], iron)
  }
  for (const s of [-1, 1])
    face(
      [
        [a + s * 0.119, h + 0.25, d + 0.047],
        [a, h + 0.166, d + 0.148],
        [a, h + 0.18, d + 0.148],
        [a + s * 0.119, h + 0.264, d + 0.047],
      ],
      iron,
    )
  for (let i = -3; i <= 3; i++) {
    const t = i * 2.4 + phase
    const x = a + i * 0.075,
      z = d + 0.107 * Math.sin(t),
      y = h + 0.64 + 0.092 * Math.cos(t) - 0.012 * i * i
    const stem = (p, w = 0) => [a + (x - a) * p + w, h + 0.285 + (y - h - 0.285) * p, d + (z - d) * p]
    face([stem(0, -0.009), stem(0, 0.009), stem(1, 0.006), stem(1, -0.006)], 0x537e36, washed)
    for (const s of [-1, 1]) {
      const [b, c, f] = stem(0.49 + 0.14 * s)
      face(
        [
          [b, c, f],
          [b + s * 0.042, c + 0.084, f + 0.028],
          [b + s * 0.151, c + 0.122, f + 0.055],
          [b + s * 0.086, c + 0.024, f + 0.037],
        ],
        s === 1 ? 0x45814f : 0x235e46,
        washed,
        1,
        0x8bba59,
      )
    }
    bloom(e, x, y, z, 0.084 + 0.015 * Math.sin(t), color, heart, n)
  }
}

function flowerStand(e) {
  const { panel } = e
  for (const a of [-0.69, 0.68, 2.05]) panel(a, 0, 0.599, 0.076, 0.48, 0x6a4130, 0.315)
  panel(0.68, 0.437, 0.613, 2.86, 0.067, 0xa9673a, 0.344)
  panel(0.68, 0.463, 0.619, 2.86, 0.015, 0xe0ab60)
  const raspberry = 0xe6245b,
    peach = 0xff7859,
    yellow = 0xffbc26,
    lilac = 0xc896ff
  const bunches = [raspberry, peach, ivory, lilac, yellow]
  for (let i = 0; i < 5; i++) {
    const color = bunches[i]
    bucket(e, -0.49 + 0.58 * i, 0.504, 0.439, color, color === yellow ? plum : yellow, i % 2 ? 6 : 8, i)
  }
  for (let i = 0; i < 4; i++)
    bucket(e, -0.2 + 0.58 * i, 0, 0.812, bunches[(i + 3) % 5], plum, 6, 2 * i + 0.9)
}

// 66-33R Fresh Pond Road, a historical interpretation of the right-hand
// storefront. Arched masonry and sign lamps reference the building today.
export function nonna() {
  const m = new Batch()
  const angle = -2.0702
  const e = storefront(m, 8974.65, 667.631, Math.sin(angle), -Math.cos(angle))
  const { panel, word, stroke, disc } = e
  masonry(e)
  entrance(e)
  arch(e, 0.638, 0.627, 1.683, 1.148, 32)
  garland(e)
  panel(0.638, 0.51, 0.236, 2.52, 0.122, ivory, 0.143)
  panel(0.638, 0.53, 0.245, 2.52, 0.024, 0xb0997e)
  word('FRESH POND', 0.638, 1.477, 0.151, 1.49, 0.133, ivory, lit)
  word('FLORIST', 0.638, 1.31, 0.152, 0.832, 0.09, 0xf6c880, lit)
  for (const s of [-1, 1]) {
    stroke(0.638 + s * 0.473, 1.356, 0.638 + s * 0.815, 1.356, 0.15, 0.012, brass, lit)
    disc(0.638 + s * 0.868, 1.356, 0.151, 0.026, brass, lit)
  }
  marquee(e)
  flowerStand(e)
  return m.pack()
}
