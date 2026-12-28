import { Batch } from './tiles.js'
import { TILE } from './geo.js'
import { storefront } from './shop-kit.js'

// BIN 1009208, Broadway at E 12th. Bay rhythm and awning lettering after
// NYC LPC LP-2615, pp. 7–8 and street photographs. The book jackets,
// posters, hanging banners and open-book devices are illustrations.
const cherry = 0xc4152a,
  scarlet = 0xee2635,
  merlot = 0x7e1725,
  cream = 0xfff1d6,
  stone = 0xdec2a7,
  shadow = 0x9c7966,
  bronze = 0x523735,
  brass = 0xe1a04a,
  ink = 0x251d24,
  lamp = 9,
  glass = 9.25

const covers = [
  0x168c91, 0xd67a29, 0x493350, 0xdb3840, 0x345587, 0xf4d889, 0xdd815e, 0x174d47, 0xefe3cc, 0x84405f,
  0x9db989, 0x292541, 0x7fb3c6,
]

function cart({ panel, disc, face, word }, x, seed) {
  // White enameled returns and casters. Tilt some spines into their neighbors;
  // the gold tooling and little paper labels follow them.
  panel(x, 0.135, 0.817, 1.25, 1.01, ink, 0.44)
  for (const s of [-1, 1]) {
    panel(x + s * 0.628, 0.126, 0.902, 0.047, 1.065, cream, 0.56)
    disc(x + s * 0.517, 0.071, 0.84, 0.072, ink)
    panel(x + s * 0.517, 0.047, 0.852, 0.053, 0.106, shadow)
  }
  for (let row = 0; row < 3; row++) {
    const y = 0.19 + row * 0.33
    panel(x, y - 0.052, 0.91, 1.26, 0.05, stone, 0.54)
    panel(x, y - 0.028, 0.92, 1.26, 0.026, cream)
    const count = 15 + ((seed + row) % 3),
      w = 1.19 / count
    for (let i = 0; i < count; i++) {
      const id = (seed * 29 + row * 83 + i * 7 + i * i * 3) % 101,
        a = x - 0.595 + w * i,
        h = 0.186 + (id % 11) * 0.011,
        lean = i > 0 && i < count - 3 && id % 7 === 0 ? 0.019 : 0,
        d = 0.85 + (id % 5) * 0.01
      function strip(t, b, width, color, z) {
        const l = a + lean * t,
          r = a + lean * b
        face(
          [
            [l, y + t * h, z],
            [l + width, y + t * h, z],
            [r + width, y + b * h, z],
            [r, y + b * h, z],
          ],
          color,
          0.25,
        )
      }
      strip(0, 1, w - 0.004, covers[id % covers.length], d)
      strip(0.7, 0.81, w * 0.82, id % 3 ? cream : brass, d + 0.004)
      if (id % 3 === 0) strip(0.14, 0.18, w * 0.94, cream, d + 0.005)
    }
  }
  panel(x, 1.144, 0.911, 1.28, 0.046, cream, 0.57)
  panel(x, 1.09, 0.928, 0.375, 0.156, cherry, 0.035)
  word('S1', x, 1.124, 0.943, 0.186, 0.083, cream)
  panel(x - 0.047, 1.108, 0.941, 0.012, 0.115, cream)
}

function door({ panel }, x, w, c) {
  panel(x, 0, 0.139, w + 0.32, 2.89, ink, 0.115)
  for (const s of [-1, 1]) {
    const center = x + s * w * 0.25
    panel(center, 0.04, 0.16, w * 0.5 - 0.02, 2.46, c, 0.045)
    panel(center, 0.23, 0.17, w * 0.5 - 0.152, 2.2, 0x382634, 0, glass, 0xb77741)
    panel(center, 0.94, 0.19, w * 0.5 - 0.08, 0.065, c, 0.022)
    panel(x + s * 0.144, 0.834, 0.258, 0.035, 0.44, brass, 0.078)
  }
  panel(x, 2.55, 0.154, w, 0.26, 0xffd181, 0, glass)
}

function pier({ panel }, x, w, portal = false) {
  panel(x, 0, 0.239, w, portal ? 4.085 : 8.56, stone, 0.225)
  panel(x, 0.02, 0.28, w + 0.04, 1.02, 0xad9483, 0.081)
  for (let i = 0; i < (portal ? 5 : 12); i++) panel(x, 1.06 + i * 0.616, 0.247, w, 0.033, shadow)
  if (portal) return
  panel(x, 8.065, 0.285, w + 0.1, 0.31, shadow, 0.1)
  for (let i = -2; i <= 2; i++) panel(x + i * w * 0.18, 8.09, 0.318, w * 0.112, 0.256, stone, 0.09)
  panel(x, 8.357, 0.36, w + 0.164, 0.128, stone, 0.15)
}

// Two triples on Broadway; seven triples and a double facing 12th.
function base(f, left, right, bays) {
  const { panel } = f,
    mid = (left + right) / 2,
    w = right - left
  panel(mid, -0.02, 0.056, w, 9.18, stone, 0.055)
  for (const [a, b, n] of bays) {
    const span = (b - a - 1.04) / n
    for (let i = 0; i < n; i++) {
      const x = a + 0.52 + (i + 0.5) * span
      panel(x, 4.85, 0.081, span - 0.13, 3.52, bronze)
      panel(x, 4.929, 0.097, span - 0.29, 3.212, 0x3d353c, 0, 9.375, 0x9cafac)
      for (const y of [5.95, 7.108]) panel(x, y, 0.118, span - 0.25, 0.067, bronze)
      if (i > 0) panel(x - span / 2, 4.786, 0.157, 0.246, 3.565, stone, 0.1)
    }
    panel((a + b) / 2, 4.63, 0.275, b - a - 0.94, 0.202, stone, 0.224)
    pier(f, a, 1.01)
  }
  pier(f, bays.at(-1)[1], 1.01)
  panel(mid, 8.49, 0.27, w, 0.7, stone, 0.25)
  panel(mid, 8.65, 0.33, w, 0.105, shadow, 0.086)
  for (let i = left + 0.18; i < right; i += 0.286) panel(i, 8.766, 0.332, 0.135, 0.19, 0xc4a487)
  panel(mid, 8.964, 0.46, w, 0.231, stone, 0.412)
}

function emblem({ face, stroke }, x) {
  for (const s of [-1, 1]) {
    face(
      [
        [x, 3.046, 1.823],
        [x + s * 0.341, 3.137, 1.823],
        [x + s * 0.341, 3.49, 1.823],
        [x, 3.401, 1.823],
      ],
      cream,
      lamp,
    )
    stroke(x, 2.987, x + s * 0.382, 3.084, 1.831, 0.022, cream, lamp)
    for (const y of [3.124, 3.193, 3.262])
      stroke(x + s * 0.059, y, x + s * 0.271, y + 0.054, 1.834, 0.015, cherry)
  }
}

// The two front hems extend to the intersection of the offset street walls.
function canopy(f, side, miter) {
  const { face, panel, word } = f
  const end = side ? 47.24 : -9.95,
    l = side ? -1.8 * miter : end,
    r = side ? end : 1.8 * miter,
    a = side ? -0.28 * miter : end,
    b = side ? end : 0.28 * miter
  face(
    [
      [l, 3.805, 1.8],
      [r, 3.805, 1.8],
      [b, 4.461, 0.28],
      [a, 4.461, 0.28],
    ],
    scarlet,
    0,
    1,
    0xff5948,
  )
  face(
    [
      [l, 2.689, 1.8],
      [r, 2.689, 1.8],
      [b, 2.689, 0.28],
      [a, 2.689, 0.28],
    ],
    merlot,
  )
  face(
    [
      [end, 2.689, 0.28],
      [end, 2.689, 1.8],
      [end, 3.805, 1.8],
      [end, 4.461, 0.28],
    ],
    cherry,
  )
  face(
    [
      [a, 2.689, 0.28],
      [b, 2.689, 0.28],
      [b, 4.461, 0.28],
      [a, 4.461, 0.28],
    ],
    merlot,
  )
  const mid = (l + r) * 0.5
  panel(mid, 2.689, 1.8, r - l, 1.116, cherry, 0, 0.25, scarlet)
  panel(mid, 2.674, 1.812, r - l, 0.033, 0xfa715a)
  for (let x = l + 1.52; x < r - 1; x += 3.4) {
    panel(x, 2.633, 1.26, 1.32, 0.056, bronze, 0.21)
    panel(x, 2.597, 1.245, 1.19, 0.036, cream, 0.18, lamp)
  }
  if (side) {
    const lines = [
      'STRAND BOOKSTORE',
      'EVERY BOOK IMAGINABLE',
      'OLD  RARE  NEW',
      '18 MILES OF BOOKS',
      'BOOKS BOUGHT AND SOLD',
      'STRAND BOOKSTORE',
    ]
    let start = l
    for (const [i, text] of lines.entries()) {
      const width = [7.26, 8.67, 6.78, 8.32, 9.41, 7.67][i]
      word(text, start + width / 2, 3.041, 1.832, width - 1.16, 0.387, cream, lamp)
      start += width
      if (i < lines.length - 1) emblem(f, start)
    }
  } else {
    emblem(f, -8.856)
    word('STRAND BOOKSTORE', -4.046, 3.024, 1.83, 7.411, 0.457, cream, lamp)
    for (const [i, text] of ['OLD', 'RARE', 'NEW'].entries())
      word(text, 0.178 + i * 0.258, 3.531 - i * 0.277, 1.83, text.length * 0.24, 0.189, cream, lamp)
  }
}

function banner(m, x, z, u, v, offset) {
  const cx = x + v * offset,
    cz = z - u * offset
  const f = storefront(m, cx, cz, u, v)
  for (const h of [5.219, 8.495]) f.panel(0, h, 2.296, 0.066, 0.075, bronze, 2.28)
  for (const s of [-1, 1]) {
    const { panel, word } = storefront(m, cx, cz, s * v, -s * u)
    const mid = -s * 1.363
    panel(mid, 5.278, 0.016, 1.741, 3.216, cherry, 0, 0.25, scarlet)
    word('EST. 1927', mid, 8.114, 0.028, 1.33, 0.181, cream, lamp)
    for (const [i, ch] of [...'STRAND'].entries())
      word(ch, mid - 0.321, 7.592 - i * 0.446, 0.028, 0.535, 0.342, cream, lamp)
    for (const [i, ch] of [...'BOOKS'].entries())
      word(ch, mid + 0.321, 7.584 - i * 0.533, 0.028, 0.52, 0.36, cream, lamp)
  }
}

function broadway(f) {
  const { panel, word } = f
  base(f, -14.206, 0, [
    [-13.655, -7.105, 3],
    [-7.105, -0.555, 3],
  ])
  // Separate brass-framed 826 portal to the left of the shop entrance.
  door(f, -11.987, 1.856, brass)
  word('826', -11.987, 3.316, 0.129, 1.084, 0.308, bronze)
  pier(f, -10.54, 0.61, true)
  panel(-11.987, 4.088, 0.347, 3.334, 0.218, stone, 0.318)
  panel(-4.896, 0, 0.096, 9.255, 3.863, ink)
  for (const [x, w] of [
    [-8.442, 2.111],
    [-1.559, 1.734],
    [-5.875, 1.032],
  ]) {
    panel(x, 0.202, 0.104, w, 2.648, 0x3d2526, 0, glass, 0xe2843c)
    panel(x, 0.04, 0.151, w, 0.221, bronze, 0.055)
    panel(x, 2.216, 0.138, w, 0.08, ink)
    // A row of face-out hardbacks on the window ledge.
    panel(x, 1.294, 0.18, w, 0.054, brass, 0.077)
    const books = Math.floor(w / 0.258)
    for (let j = 0; j < books; j++) {
      const a = x + (j - (books - 1) / 2) * 0.253,
        h = 0.282 + ((j * 11 + books) % 5) * 0.027
      panel(a, 1.348, 0.158, 0.207, h, covers[(j * 7 + books) % covers.length], 0.052, 0.25)
      panel(a, 1.274 + h, 0.163, 0.162, 0.036, cream, 0, lamp)
      panel(a - 0.076, 1.348, 0.164, 0.012, h, bronze)
    }
  }
  door(f, -4.016, 2.224, ink)
  word('828', -4.016, 2.567, 0.198, 0.591, 0.17, ink)
  for (const [i, x] of [-9.45, -8.065, -1.595].entries()) cart(f, x, i)
}

function twelfth(f) {
  const { panel, disc, word } = f
  const bays = Array.from({ length: 8 }, (_, i) => [
    0.55 + i * 6.01,
    i === 7 ? 46.874 : 0.55 + (i + 1) * 6.01,
    i === 7 ? 2 : 3,
  ])
  base(f, 0, 47.43, bays)
  for (const [i, [a, b]] of bays.entries()) {
    const x = (a + b) / 2
    if (i === 7) {
      door(f, x, 2.152, bronze)
      continue
    }
    panel(x, 0, 0.085, b - a - 1.04, 3.11, bronze)
    if (i === 0 || i === 1) {
      for (const j of [-1, 0, 1])
        panel(x + j * 1.591, 0.416, 0.111, 1.51, 2.447, 0x493437, 0, glass, 0xeea552)
    } else {
      // Bold graphic posters on the sun screens: rising suns
      // over a skyline made of book spines.
      panel(x, 0.459, 0.101, 4.682, 2.401, covers[i], 0, 0, covers[i + 3])
      disc(x - 0.529, 1.969, 0.127, 0.486, cream, lamp)
      for (let j = -7; j <= 7; j++) {
        const h = 0.333 + ((j * j + i * 7 + j * 4) % 13) * 0.078
        panel(x + j * 0.305, 0.467, 0.143, 0.287, h, covers[(j + 8 + i * 2) % 13])
        panel(x + j * 0.305, 0.357 + h, 0.148, 0.233, 0.036, brass)
      }
      word(
        ['READ', 'ART', 'POETRY', 'FICTION', 'RARE'][i - 2],
        x + 0.913,
        2.023,
        0.158,
        1.656,
        0.314,
        ink,
      )
    }
    if (i < 6) for (const s of i < 3 ? [-1, 1] : [0]) cart(f, x + s * 0.743, i * 2 + 4 + Number(s > 0))
  }
}

export function strand() {
  const m = new Batch(),
    step = TILE / 4096,
    x = 2410 * step,
    z = (3450 - 8192) * step
  const west = Math.hypot(5, 31),
    south = Math.hypot(91, 52)
  const u = -31 / west,
    v = -5 / west,
    p = -52 / south,
    q = 91 / south
  const miter = (1 - u * p - v * q) / (v * p - u * q)
  const front = storefront(m, x, z, u, v),
    side = storefront(m, x, z, p, q)
  broadway(front)
  twelfth(side)
  canopy(front, false, miter)
  canopy(side, true, miter)
  // Return the courses around the obtuse stone corner on a small chamfer.
  const corner = storefront(
    m,
    x,
    z,
    (u + p) / Math.hypot(u + p, v + q),
    (v + q) / Math.hypot(u + p, v + q),
  )
  corner.panel(0, 0.01, 0.259, 0.468, 8.55, stone, 0.23)
  corner.panel(0, 0.02, 0.294, 0.461, 1.02, 0xad9483, 0.095)
  for (let i = 0; i < 12; i++) corner.panel(0, 1.06 + i * 0.616, 0.268, 0.45, 0.033, shadow)
  corner.panel(0, 8.49, 0.288, 0.475, 0.692, stone, 0.26)
  corner.panel(0, 8.964, 0.468, 0.74, 0.231, stone, 0.42)
  banner(m, x, z, u, v, -7.12)
  banner(m, x, z, p, q, 0.579)
  return m.pack()
}
