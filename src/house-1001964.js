import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

const red = 0xb65d4b, wine = 0x873a33, dark = 0x65312e, terra = 0xcc785d
const buff = 0xceb08a, stone = 0xe3c7a0, ochre = 0x927051
const iron = 0x33353e, grey = 0x65656b, black = 0x242430
const bays = [1.264, 3.341, 5.418]
const stripes = [0.22, 2.302, 4.38, 6.461]

function panel(f, l, b, r, t, z, color, kind = 0) {
  f.face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

function cross(f, x, y) {
  panel(f, x - 0.101, y - 0.037, x + 0.101, y + 0.037, 0.013, stone)
  panel(f, x - 0.042, y - 0.107, x + 0.042, y + 0.107, 0.016, buff)
}

// A shallow red soldier course over each light, with a wider corbeled
// arch and a pale crest above it. Each brick steps out of the wall.
function header(f, x, crown, upper) {
  function band(span, y, rise, width, z, color, n) {
    const point = (i, dy, depth) => {
      const u = (i * 2) / n - 1
      return [x + u * span, y + dy - rise * u * u, depth]
    }
    for (let i = 0; i < n; i++) {
      const a = point(i, 0, z), b = point(i + 1, 0, z)
      f.face([a, b, point(i + 1, width, z), point(i, width, z)], color, 0, i % 2 ? 0.93 : 1)
      f.face([a, b, point(i + 1, 0, 0), point(i, 0, 0)], dark)
      f.face([point(i, width, z), point(i + 1, width, z), point(i + 1, width, 0), point(i, width, 0)], terra)
    }
  }
  band(0.591, crown + 0.063, 0.121, 0.091, 0.073, wine, 12)
  band(0.745, crown + 0.349, 0.138, 0.09, 0.142, dark, 12)
  band(0.84, crown + 0.515, 0.156, 0.111, 0.194, red, 12)
  band(0.93, crown + 0.628, 0.179, 0.08, 0.235, buff, 12)
  for (let i = -5; i <= 5; i++) {
    const a = x + i * 0.14, y = crown + 0.412 - 0.0046 * i * i
    f.box(a - 0.043, y, 0, a + 0.043, y + 0.125, 0.193, i % 2 ? terra : red)
    if (upper) {
      const p = x + i * 0.109
      f.box(p - 0.034, y - 0.213, 0, p + 0.034, y - 0.076, 0.108, red)
    }
  }
  f.box(x - 0.091, crown + 0.474, 0.154, x + 0.091, crown + 0.792, 0.284, stone)
}

function sash(f, x, sill, rail, crown, pane) {
  const l = x - 0.564, r = x + 0.564, z = -0.23, h = crown - 0.1
  panel(f, l, sill, r, h, z, pane, 9.375)
  f.box(l, rail - 0.042, z, r, rail + 0.04, -0.127, iron)
  for (const a of [l, r]) {
    f.face([[a, sill, z], [a, sill, 0], [a, h, 0], [a, h, z]], wine)
    f.box(a - 0.033, sill, z, a + 0.033, h, -0.162, grey)
    panel(f, a - 0.036, sill, a + 0.036, h, 0.016, wine)
  }
  for (let i = -5; i < 5; i++) {
    const arc = (j, depth, dy) => [x + j * 0.1128, crown - 0.004 * j * j + dy, depth]
    const a = arc(i, z, 0), b = arc(i + 1, z, 0), c = arc(i + 1, 0, 0), d = arc(i, 0, 0)
    f.face([a, b, [x, h, z]], pane, 9.375)
    f.face([a, b, c, d], black)
    f.face([d, c, [c[0], crown + 0.906, 0], [d[0], crown + 0.906, 0]], red)
    f.face([d, c, arc(i + 1, 0.024, 0.063), arc(i, 0.024, 0.063)], dark)
  }
}

function tier(f, bottom, rail, crown, top, pane) {
  const sill = bottom + 0.072
  f.box(0, bottom - 0.072, -0.28, f.length, sill, 0.169, buff)
  f.box(0, bottom - 0.104, -0.08, f.length, bottom - 0.072, 0.143, wine)
  let l = 0
  for (const x of bays) {
    panel(f, l, sill, x - 0.564, crown + 0.906, 0, red)
    l = x + 0.564
    sash(f, x, sill, rail, crown, pane)
    header(f, x, crown, bottom > 12)
  }
  panel(f, l, sill, f.length, crown + 0.906, 0, red)
  panel(f, 0, crown + 0.906, f.length, top, 0, red)
  for (const x of stripes) {
    cross(f, x, rail - 0.038)
    if (bottom < 12) cross(f, x, top - 0.374)
    f.box(x - 0.203, sill, 0, x + 0.203, sill + 0.171, 0.084, buff)
    f.box(x - 0.086, sill + 0.171, 0, x + 0.086, sill + 0.268, 0.086, stone)
    f.box(x - 0.211, crown - 0.005, 0, x + 0.211, crown + 0.292, 0.096, stone)
    f.box(x - 0.154, crown + 0.292, 0, x + 0.154, crown + 0.444, 0.121, buff)
  }
}

function parapet(f) {
  const { face, box, length: w } = f
  box(0, 15.92, -0.32, w, 17.882, 0, wine)
  box(0, 16.098, 0, w, 16.174, 0.143, terra)
  box(0, 16.464, 0, w, 16.544, 0.202, buff)
  box(0, 17.827, -0.34, w, 18.03, 0.198, ochre)
  box(0, 17.953, -0.369, w, 18.048, 0.229, stone)
  for (const x of bays) {
    for (let i = -7; i <= 7; i++) {
      const a = x + 0.111 * i
      box(a - 0.034, 16.174, 0, a + 0.034, 16.464, 0.123, red)
    }
    // Black-red recesses form a pair of stepped lozenges per panel.
    for (const offset of [-0.48, 0.48]) {
      const a = x + offset
      for (let i = -2; i <= 2; i++) {
        const y = 17.086 + 0.13 * i, r = 0.12 + Math.abs(i) * 0.08
        panel(f, a - r, y, a + r, y + 0.13, 0.022, dark)
        box(a - r - 0.101, y, 0, a - r, y + 0.121, 0.102, terra)
        box(a + r, y, 0, a + r + 0.101, y + 0.121, 0.102, red)
      }
    }
  }
  for (const x of stripes) {
    box(x - 0.203, 15.955, 0, x + 0.203, 18.015, 0.166, red)
    for (let i = 0; i < 8; i++) {
      const y = 16.067 + 0.226 * i
      box(x - 0.125, y, 0.16, x + 0.125, y + 0.108, 0.257, i % 3 ? wine : buff)
    }
    box(x - 0.219, 17.793, -0.307, x + 0.219, 18.049, 0.289, buff)
    const arc = (i, z) => [x - 0.2 * Math.cos(i * Math.PI / 10), 18.049 + 0.254 * Math.sin(i * Math.PI / 10), z]
    for (let i = 0; i < 10; i++) {
      face([arc(i, 0.273), arc(i + 1, 0.273), [x, 18.049, 0.273]], stone)
      face([arc(i, 0.273), arc(i + 1, 0.273), arc(i + 1, -0.237), arc(i, -0.237)], buff)
      face([arc(i, -0.237), arc(i + 1, -0.237), [x, 18.049, -0.237]], ochre)
    }
    panel(f, x - 0.057, 18.049, x + 0.057, 18.175, 0.278, ochre)
  }
}

function base(f) {
  const { box, face, length: w } = f
  panel(f, 0, -1.31, w, 5.73, -0.35, black)
  for (const a of [0, w - 0.554]) {
    box(a, -1.31, -0.35, a + 0.554, 5.73, 0.019, red)
    for (let i = 0; i < 4; i++) {
      const y = 1.258 + i * 0.979
      box(a, y, -0.031, a + 0.554, y + 0.252, 0.058, buff)
    }
    box(a, -1.31, -0.193, a + 0.554, 1.131, 0.113, grey)
    box(a, 1.131, -0.133, a + 0.554, 1.31, 0.147, stone)
    for (let i = 0; i < 4; i++) {
      box(a, 4.624 + 0.256 * i, -0.066, a + 0.554, 4.889 + 0.256 * i, 0.159 + 0.089 * i, ochre)
      box(a, 4.624 + 0.256 * i, 0.121, a + 0.554, 4.675 + 0.256 * i, 0.207 + 0.089 * i, stone)
    }
  }
  // Recess the two displays behind the posts and keep the fascia blank.
  for (const [a, b] of [[0.554, 2.227], [2.427, 4.24]]) {
    panel(f, a, 1.973, b, 4.018, -0.195, 0x363435, 9.375)
    panel(f, a, 4.018, b, 4.819, -0.195, 0x899499, 9.375)
    box(a, 3.978, -0.23, b, 4.061, -0.09, iron)
    box(a, 1.321, -0.252, b, 1.973, -0.067, grey)
    for (const y of [1.373, 1.701, 1.889]) box(a, y, -0.082, b, y + 0.06, 0.028, iron)
    const x = (a + b) / 2
    face([[x - 0.145, 1.58, 0], [x, 1.483, 0], [x + 0.145, 1.58, 0], [x, 1.677, 0]], iron)
  }
  for (const x of [2.327, 4.375]) {
    box(x - 0.132, -1.3, -0.35, x + 0.132, 4.832, 0.096, grey)
    box(x - 0.088, 1.72, 0.087, x + 0.088, 4.53, 0.134, iron)
    for (const y of [1.247, 1.72, 4.539, 4.661]) box(x - 0.146, y, 0.079, x + 0.146, y + 0.067, 0.173, grey)
  }
  box(4.506, 1.31, -0.321, 6.134, 3.963, -0.19, iron)
  box(4.697, 1.32, -0.259, 5.933, 3.837, -0.108, grey)
  panel(f, 4.82, 2.19, 5.805, 3.659, -0.099, 0x373536, 9.375)
  panel(f, 4.823, 1.542, 5.81, 2.032, -0.085, iron)
  box(4.747, 2.139, -0.113, 4.791, 2.465, -0.023, buff)
  box(4.504, 3.902, -0.218, 6.13, 4.012, -0.057, grey)
  panel(f, 4.507, 4.012, 6.128, 4.819, -0.178, 0x434c4f, 9.375)
  lettering(f, '175', 5.308, 4.186, -0.164, null, 0.264, stone, 0.8, 0)
  box(0.411, 4.819, -0.367, w - 0.411, 5.293, 0.136, iron)
  box(0, 5.286, -0.373, w, 5.731, 0.181, ochre)
  for (const y of [5.306, 5.428, 5.631]) box(0, y, 0.166, w, y + 0.065, 0.337, buff)

  // The basement is below the raised threshold. The photo loses the
  // approach behind a car; run the treads down to the sidewalk.
  box(0.518, 1.122, -0.332, 4.491, 1.321, 0.177, stone)
  panel(f, 0.858, 0, 1.927, 0.644, -0.171, 0x49605c, 9.375)
  for (let i = 0; i <= 19; i++) {
    const x = 0.519 + i * 0.2
    box(x, -0.059, 0.313, x + 0.035, 1.024, 0.354, black)
  }
  box(0.515, 1.023, 0.29, 4.372, 1.084, 0.382, iron)
  for (let i = 0; i < 7; i++) {
    box(4.454, -0.22, i ? 0.429 + i * 0.26 : -0.321, 6.15, 1.31 * (7 - i) / 7, 0.689 + i * 0.26, buff)
  }
}

function escape(f) {
  const a = f.length - 3.195, b = f.length - 0.651
  for (const y of [5.28, 9.047, 12.608]) {
    f.box(a, y, 0, b, y + 0.112, 0.991, black)
    for (const x of [a, b]) {
      f.box(x, y + 0.96, 0, x + 0.04, y + 1.013, 0.99, iron)
      for (let i = 0; i <= 5; i++) {
        f.box(x, y + 0.11, i * 0.19, x + 0.028, y + 0.96, i * 0.19 + 0.041, black)
      }
    }
    f.box(a, y + 0.96, 0.95, b, y + 1.013, 1.006, black)
    for (let i = 0; i < 13; i++) {
      const x = a + i * 0.197
      panel(f, x, y, x + 0.032, y + 0.96, 0.976, black)
    }
  }
  for (const x of [b - 0.684, b - 0.094]) f.box(x, 3.87, 0.99, x + 0.045, 13.579, 1.041, black)
  for (let i = 0; i < 32; i++) panel(f, b - 0.67, 3.959 + i * 0.3, b - 0.083, 3.991 + i * 0.3, 1.01, iron)
}

function shell(f, { ring, fit: { deck } }) {
  const [a, b] = ring, unit = TILE / 4096
  const u = (b[0] - a[0]) * unit / f.length, v = (b[1] - a[1]) * unit / f.length
  const roof = ring.map(([x, z]) => {
    const dx = (x - a[0]) * unit, dz = (z - a[1]) * unit
    return [dx * u + dz * v, deck, dz * u - dx * v]
  })
  f.face(roof, 0x867b71, 5)
  for (let i = 1; i < 4; i++) {
    const p = roof[i], q = roof[(i + 1) % 4]
    f.face([p, q, [q[0], -1.31, q[2]], [p[0], -1.31, p[2]]], wine)
  }
  for (const [d, end, h] of [[5, 6.45, 20.13], [6.45, 7.6, 19.7]]) {
    f.box(4.36, deck, -end, 6.4, h - 0.12, -d, 0x8c6b5a)
    f.box(4.33, h - 0.12, -end, 6.43, h, -d, grey, 5)
  }
}

export function draw(batch, spec) {
  const [a, b, , d] = spec.ring
  const f = rowFrame(batch, a, b, -0.68)
  shell(f, spec)
  base(f)
  tier(f, 5.73, 6.894, 8.001, 9.39, 0x818987)
  tier(f, 9.39, 10.486, 11.524, 13.028, 0xa3b4be)
  tier(f, 13.028, 13.88, 14.823, 15.92, 0xb8cbde)
  parapet(f)
  escape(rowFrame(batch, d, a, -0.68))
}
