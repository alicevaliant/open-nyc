import { TILE } from './geo.js'
import { storefront } from './shop-kit.js'

const iron = 0x201f25,
  black = 0x12131a,
  nickel = 0xc3bdb2,
  stone = 0xd9d4c9,
  brick = 0x924537,
  mortar = 0xc08b73,
  light = 9,
  glass = 9.25,
  rainbow = [0xf43040, 0xff7620, 0xffcf26, 0x29ba65, 0x235bea, 0x8b3bb9],
  trans = [0x55ceff, 0xffacbe, 0xfffafa, 0xffacbe, 0x55ceff]

// The red band runs continuously to the right of the visitor entrance.
// Reserve the openings when laying the staggered joints.
function masonry({ panel }, width, openings) {
  panel(width / 2, -0.04, 0.031, width, 2.93, brick, 0.028)
  panel(width / 2, 0, 0.048, width, 0.098, 0xaa7962)
  for (let i = 0; i <= 23; i++) {
    const y = 0.098 + i * 0.1096,
      soldier = i === 0 || i === 23,
      pitch = soldier ? 0.113 : 0.298
    if (i === 1) continue
    panel(width / 2, y, 0.048, width, 0.022, mortar)
    for (let a = (i % 2 ? 0.26 : 0.76) * pitch; a < width; a += pitch) {
      if (openings.some(([x, w, b, t]) => Math.abs(a - x) < w / 2 && y >= b && y < t)) continue
      panel(a, y, 0.048, 0.019, soldier ? 0.2192 : 0.1096, mortar)
    }
  }
  panel(width / 2, 2.83, 0.094, width, 0.061, 0x793a30, 0.085)
}

// Segmental brick heads. Each pair of radial joints frames one voussoir.
function arch({ panel, face, stroke }, x, width) {
  const n = width > 1.2 ? 22 : 15
  function arc(i, outer, d) {
    const u = (2 * i) / n - 1
    return [x + u * (width / 2 + 0.129 * outer), 2.085 + 0.305 * (1 - u * u) + 0.196 * outer, d]
  }
  for (let j = 0; j < n; j++) {
    const a = arc(j, 0, 0.062),
      b = arc(j + 1, 0, 0.062)
    face([a, b, arc(j + 1, 1, 0.062), arc(j, 1, 0.062)], mortar)
    face([a, b, [b[0], 2.052, 0.062], [a[0], 2.052, 0.062]], black)
    face(
      [
        arc(j + 0.08, 0, 0.068),
        arc(j + 0.92, 0, 0.068),
        arc(j + 0.92, 0.91, 0.068),
        arc(j + 0.08, 0.91, 0.068),
      ],
      j % 3 ? brick : 0x7e3931,
    )
  }
  for (let j = 1; j < 6; j++) {
    const [u, v] = arc((n * j) / 6, 0, 0)
    stroke(x, 2.085, u, v, 0.075, 0.025, 0x353039)
  }
  panel(x, 0, 0.071, width, 2.095, black, 0.051)
}

function entry(wall, x, w, visitor) {
  const { panel } = wall
  arch(wall, x, w)
  panel(x, 0, 0.32, w, visitor ? 0.034 : 0.071, 0x9a6855, 0.304)
  for (const s of [-1, 1]) {
    const a = x + (s * w) / 4,
      bottom = visitor ? 0.212 : 0.978
    panel(a, 0.074, 0.09, w / 2 - 0.032, 1.967, iron)
    panel(
      a,
      bottom,
      0.099,
      w / 2 - 0.19,
      1.94 - bottom,
      0x181929,
      0,
      glass,
      visitor ? 0x927154 : 0x512936,
    )
    for (const k of [-1, 1]) {
      panel(a + (k * (w / 2 - 0.19)) / 6, bottom, 0.114, 0.029, 1.94 - bottom, black)
      if (!visitor) {
        panel(a + k * 0.151, 0.23, 0.105, 0.243, 0.526, black)
        panel(a + k * 0.151, 0.251, 0.116, 0.208, 0.484, 0x302c31)
      }
    }
    for (let y = 1.604; y > bottom; y -= 0.329) panel(a, y, 0.115, w / 2 - 0.18, 0.032, black)
    if (visitor) panel(x + s * 0.021, 0.068, 0.109, 0.018, 1.959, nickel)
    if (visitor || s < 0) {
      panel(x + s * 0.098, 0.724, 0.139, 0.086, 0.426, nickel, 0.054)
      panel(x + s * 0.098, 0.838, 0.203, 0.034, 0.196, 0x837972, 0.072)
    }
  }
  if (!visitor) panel(x - 0.435, 0.86, 0.118, 0.314, 0.066, nickel)
}

function lantern({ panel }, x, y) {
  panel(x, y - 0.103, 0.217, 0.068, 0.195, iron, 0.18)
  panel(x, y, 0.276, 0.103, 0.164, 0xffbc69, 0.084, light)
  panel(x, y + 0.163, 0.304, 0.176, 0.04, iron, 0.15)
  panel(x, y + 0.202, 0.268, 0.063, 0.052, iron, 0.076)
  for (const s of [-1, 1]) panel(x + s * 0.053, y, 0.284, 0.016, 0.17, iron)
}

// A fan of small six-stripe flags above the rail and longer cloths below it.
// The central rack carries blue, pink and white in both 2025 autumn views.
function flags({ face, stroke }, x, y, center) {
  for (let i = -2; i <= 2; i++) {
    const a = x + i * 0.292,
      d = 0.512 - i * i * 0.016,
      lean = 0.023 * Math.sin(i * 4 + x)
    stroke(a, y + 0.16, a + lean, y + 0.64, d, 0.012, nickel)
    for (const hanging of [true, false]) {
      const colors = center && (hanging || i % 2) ? trans : rainbow
      function point(j, end) {
        const t = j / colors.length
        if (hanging) {
          return [
            a + (t - 0.5) * 0.259 + lean * end,
            y + 0.09 - end * (0.51 + lean),
            d + 0.022 + t * 0.083 + end * (0.11 + lean),
          ]
        }
        return [
          a + lean * (1 - 0.56 * t) - end * (0.237 + lean * 0.32),
          y + 0.639 - t * 0.353 - end * (0.103 + lean),
          d + end * 0.139,
        ]
      }
      for (const [j, color] of colors.entries()) {
        face([point(j, 0), point(j, 1), point(j + 1, 1), point(j + 1, 0)], color)
      }
    }
  }
}

function basket(wall, x, y, w) {
  const { panel, face } = wall
  const half = w / 2,
    point = (t, h, edge = 0) => [x + t * half, y + h, 0.49 - 0.097 * t ** 6 - edge]
  for (let i = 0; i < 14; i++) {
    const a = i / 7 - 1,
      b = (i + 1) / 7 - 1
    for (const h of [0, 0.197]) {
      face([point(a, h), point(b, h), point(b, h + 0.028), point(a, h + 0.028)], iron)
    }
    face([point(a, 0.02), point(a + 0.024, 0.02), point(a + 0.024, 0.2), point(a, 0.2)], iron)
  }
  for (const s of [-1, 1]) {
    face([point(s, 0), point(s, 0.22), point(s, 0.22, 0.022), point(s, 0, 0.022)], iron)
    for (const h of [0, 0.197]) {
      face(
        [
          point(s, h),
          point(s, h + 0.028),
          [x + s * half, y + h + 0.028, 0.02],
          [x + s * half, y + h, 0.02],
        ],
        iron,
      )
    }
  }
  for (const d of [0.162, 0.278, 0.389]) panel(x, y, d, w, 0.026, iron, 0.026)
  for (const s of [-1, 0, 1])
    panel(x + s * w * 0.31, y, 0.491 - Math.abs(s) * 0.005, 0.023, 0.026, iron, 0.474)
  face(
    [
      [x, y, 0.458],
      [x, y, 0.408],
      [x, y - 0.25, 0.02],
      [x, y - 0.29, 0.02],
    ],
    iron,
  )
}

function upper(wall, width, bays, visitor) {
  const { panel } = wall
  const height = visitor ? 8.08 : 6.68,
    course = (height - 2.89) / (visitor ? 14 : 9),
    sill = visitor ? 4.53 : 3.774,
    w = visitor ? 0.944 : 1.046,
    h = visitor ? 1.615 : 1.559
  panel(width / 2, -0.039, 0.018, width, height, stone, 0.026)
  for (let i = 0; 2.89 + i * course < height - 0.04; i++) {
    const y = 2.89 + i * course
    panel(width / 2, y, 0.033, width, 0.021, 0xb4aa9e)
    for (let a = 0.55 + (i % 2) * 0.824; a < width; a += 1.648) {
      panel(a, y, 0.033, 0.02, course, 0xb4aa9e)
    }
  }
  panel(width / 2, height - 0.134, 0.11, width, 0.096, 0xa89e90, 0.109)
  panel(width / 2, height - 0.069, 0.164, width, 0.068, 0xf3e6cd, 0.172)
  for (const [i, x] of bays.entries()) {
    panel(x, sill, 0.048, w, h, black, 0.044)
    for (const s of [-1, 1]) {
      const a = x + (s * w) / 4
      panel(
        a,
        sill + 0.098,
        0.063,
        w / 2 - 0.119,
        h - 0.206,
        0x252933,
        0,
        visitor && i === 1 ? glass : 9.375,
        visitor ? 0x897c6d : 0x54423e,
      )
      if (visitor) panel(a, sill + 0.072, 0.074, 0.022, h - 0.164, iron)
      const rows = visitor ? 3 : 6
      for (let j = 1; j < rows; j++) {
        panel(a, sill + 0.071 + ((h - 0.187) * j) / rows, 0.076, w / 2 - 0.072, 0.041, iron)
      }
    }
    panel(x, sill - 0.081, 0.177, w + 0.14, 0.093, 0xc3bcb2, 0.168)
    basket(wall, x, sill - 0.39, w + (visitor ? 0.263 : 0.438))
    if (!visitor) flags(wall, x, sill - 0.39, i === 1)
  }
}

// Three lines of red tubing in the picture window. The double-bent S,
// ascenders, round lowercase and wide w are not the visitor sign capitals.
function neon({ stroke }, x) {
  const bends = {
    T: [
      [0, 10, 8, 10],
      [4, 10, 4, 0],
    ],
    h: [
      [0, 10, 0, 0],
      [0, 3, 1, 5, 4, 5, 5, 4, 5, 0],
    ],
    e: [[5, 1, 4, 0, 1, 0, 0, 1, 0, 4, 1, 5, 4, 5, 5, 4, 5, 2.6, 0, 2.6]],
    S: [
      [7, 8, 5, 10, 2, 10, 0, 8, 0, 6.5, 1, 5.5, 6, 4, 7, 3, 7, 1.5, 5, 0, 2, 0, 0, 2],
      [6, 7.5, 4.7, 9, 2.5, 9, 1, 7.8, 1, 7, 2, 6.2, 6.5, 5],
    ],
    t: [
      [2, 7, 2, 1, 3, 0, 4, 0, 5, 1],
      [0, 5, 4, 5],
    ],
    o: [[0, 1.4, 0, 3.6, 1.6, 5, 4.4, 5, 6, 3.6, 6, 1.4, 4.4, 0, 1.6, 0, 0, 1.4]],
    n: [
      [0, 5, 0, 0],
      [0, 3, 2, 5, 4, 5, 5, 4, 5, 0],
    ],
    w: [[0, 5, 2, 0, 4, 4, 6, 0, 8, 5]],
    a: [
      [0, 4, 1, 5, 4, 5, 5, 4, 5, 0],
      [5, 3, 1, 3, 0, 2, 0, 1, 1, 0, 3, 0, 5, 1.5],
    ],
    l: [[0, 0, 0, 10]],
    I: [[0, 10, 0, 0]],
  }
  for (const [text, starts, y, scale] of [
    ['The', [-11, -1, 6], 1.879, 0.017],
    ['Stonewall', [-30, -21, -14, -6, 1, 8, 18, 26, 29], 1.603, 0.027],
    ['Inn', [-7, -4, 3], 1.396, 0.016],
  ]) {
    for (const [i, letter] of [...text].entries()) {
      const a = x + starts[i] * scale
      for (const p of bends[letter]) {
        for (let j = 2; j < p.length; j += 2) {
          stroke(
            a + p[j - 2] * scale,
            y + p[j - 1] * scale,
            a + p[j] * scale,
            y + p[j + 1] * scale,
            0.126,
            scale * 1.02,
            0xff294f,
            light,
          )
        }
      }
    }
  }
}

function inn(wall, width) {
  const { panel, disc, word } = wall,
    x = 3.717
  upper(wall, width, [1.645, 4.05, 6.744], false)
  masonry(wall, width, [
    [1.057, 1.05, 0, 2.05],
    [x, 3.177, 0.9, 2.25],
    [7.125, 1.744, 0, 2.05],
  ])
  arch(wall, 1.057, 1.05)
  panel(1.057, 0.082, 0.084, 0.938, 1.946, iron)
  panel(1.057, 0, 0.317, 1.05, 0.082, 0x906758, 0.302)
  entry(wall, 7.125, 1.744, false)
  panel(x, 0.857, 0.065, 3.25, 1.48, black, 0.049)
  panel(x, 0.91, 0.079, 3.142, 1.353, 0x14101c, 0, glass, 0x372137)
  panel(x, 0.772, 0.151, 3.282, 0.088, 0x804332, 0.144)
  const lights = [0xfc4867, 0xffba58, 0x5be189, 0x6385ff, 0xad62fa]
  for (let i = 0; i < 24; i++) {
    const a = x + (i - 11.5) * 0.13
    panel(a, 1.332, 0.086, 0.008, 0.925, 0x463140)
    for (let j = 0; j < 4; j++) {
      const y = 1.39 + j * 0.221 + 0.137 * Math.sin(3.67 * i + j)
      if (Math.abs(a - x) < 0.92 && y < 2.03) continue
      panel(a, y, 0.092, 0.016, 0.024, lights[Math.floor(i / 5)], 0, light)
    }
  }
  neon(wall, x)
  for (let i = 0; i < 9; i++) {
    const a = x + (i - 4) * 0.344,
      c = [0x295274, 0x56323e, 0x326366, 0x6f4f81, 0xb7ac8e][i % 5]
    panel(a, 0.93, 0.094, 0.306, 0.42, c)
    panel(a, 1.259, 0.101, 0.241, 0.051, nickel)
    panel(a, 1.003, 0.102, 0.129, 0.218, lights[(i * 2) % 5])
    for (const y of [0.956, 0.979]) panel(a, y, 0.105, 0.21, 0.009, stone)
  }
  // Twin plaques and the small brass-edged crest by the entrance.
  panel(5.82, 1.852, 0.086, 0.342, 0.287, 0x61544e, 0.052)
  panel(5.77, 1.187, 0.109, 0.496, 0.464, 0xc59959, 0.073)
  disc(5.77, 1.642, 0.115, 0.094, 0xc59959)
  disc(5.77, 1.642, 0.122, 0.073, iron)
  panel(5.77, 1.204, 0.129, 0.461, 0.429, iron)
  word('THE STONEWALL INN', 5.77, 1.535, 0.137, 0.405, 0.038, 0xe7c28b)
  for (let j = 0; j < 9; j++)
    panel(5.77, 1.255 + j * 0.029, 0.139, 0.36 + 0.039 * Math.sin(j), 0.009, nickel)
  panel(5.03, 0.418, 0.123, 0.354, 0.222, 0x2a755d, 0.089)
  for (const a of [4.945, 5.115]) disc(a, 0.508, 0.139, 0.07, 0x154535)
  for (const a of [0.342, 1.779, 5.926, 8.155]) lantern(wall, a, 2.287)
}

function visitorCenter(wall, width) {
  const { panel, word } = wall,
    x = 1.822
  upper(wall, width, [1.099, 2.675, 4.251, 5.827], true)
  masonry(wall, 5.636, [
    [x, 2.654, 0.851, 2.568],
    [4.371, 1.527, 0, 2.053],
  ])
  entry(wall, 4.371, 1.527, true)
  lantern(wall, 3.283, 2.084)
  lantern(wall, 5.443, 2.084)
  panel(x, 0.834, 0.091, 2.672, 1.786, iron, 0.065)
  panel(x, 0.918, 0.109, 2.502, 1.247, 0x171629, 0, glass, 0x473452)
  panel(x, 0.784, 0.171, 2.706, 0.068, 0x77392e, 0.143)
  word('STONEWALL NATIONAL MONUMENT', x, 2.456, 0.133, 2.118, 0.096, 0xfff8ed)
  word('VISITOR CENTER', x, 2.289, 0.133, 1.02, 0.104, 0xfff8ed)
  for (const [i, line] of [
    'IN THE NAME OF THOSE WHO CAME BEFORE ME',
    'I PLEDGE TO BE BRAVE TO BE TRUE TO MYSELF',
    'AND TO FIGHT LIKE HELL FOR EQUALITY',
  ].entries())
    word(line, x, 1.919 - i * 0.144, 0.136, i === 2 ? 1.967 : 2.331, 0.091, 0xc67aff, light)
  for (let i = 0; i < 6; i++) panel(x - 0.36 + i * 0.059, 1.127, 0.12, 0.044, 0.325, rainbow[i])
  panel(0.801, 1.212, 0.118, 0.209, 0.21, nickel)
  for (let i = 0; i < 3; i++) panel(0.964, 1.009 + i * 0.063, 0.12, 0.539, 0.029, stone)
  panel(2.706, 1.014, 0.121, 0.391, 0.146, 0x57879e)
  panel(3.391, 1.162, 0.12, 0.111, 0.224, iron, 0.086)
  // The narrow outer door sits beyond the brickwork, in the pale facing.
  panel(6.119, 0, 0.078, 0.814, 2.544, black, 0.066)
  panel(6.119, 2.121, 0.091, 0.678, 0.354, 0x292834, 0, 9.375)
  for (const a of [5.958, 6.28]) {
    for (const y of [0.21, 1.15]) panel(a, y, 0.094, 0.252, 0.701, iron)
  }
  panel(6.119, 0.897, 0.126, 0.294, 0.047, 0xd4b57c)
  word('51', 6.119, 1.941, 0.108, 0.115, 0.088, nickel)
}

// 14/4824/6158. From across Christopher, the lower inn is on the left.
// Keep both city-record roofs and their pick polygons. The two edges are not collinear.
export function stonewall(m) {
  const s = TILE / 4096,
    west = Math.hypot(18, 3),
    east = Math.hypot(15, 3)
  inn(storefront(m, 319 * s, (3317 - 8192) * s, 3 / west, 18 / west), west * s)
  visitorCenter(storefront(m, 337 * s, (3314 - 8192) * s, 3 / east, 15 / east), east * s)
}
