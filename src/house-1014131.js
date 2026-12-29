import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

// Emunath Israel. The three lights sit between four thin, projecting piers.
// Height and depth are relative to the West 23rd Street end of the lot.
const cream = 0xead3ba, ashlar = 0xd3b89d, band = 0xc5b39d, base = 0xa99c91
const cap = 0xf3e5d0, reveal = 0x857566, metal = 0x221f24, lead = 0x302e39
const bronze = 0xa48b56, gilt = 0xc2a260, blue = 0x354674, indigo = 0x353753

function rect({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function blocks(f, l, y, r, h) {
  let a = y
  for (let i = Math.floor(y / 0.492); a < h - 0.0001; i++) {
    const b = Math.min(h, (i + 1) * 0.492)
    if (b > a + 0.001) {
      rect(f, l, a, r, b, 0, i % 4 === 2 ? 0xe6cfb9 : cream)
      if (b < h) rect(f, l, b - 0.012, r, b, 0.018, 0xd3c0ad)
    }
    a = b
  }
}

function stroke({ face }, x, y, u, v, z, width, color) {
  const s = width / (2 * Math.hypot(x - u, y - v))
  const a = (y - v) * s, b = (u - x) * s
  face([[x - a, y - b, z], [x + a, y + b, z], [u + a, v + b, z], [u - a, v - b, z]], color)
}

function ring({ face }, x, y, r, t, z, color, start = 0, angle = 2 * Math.PI) {
  const point = (i, d) => [x + d * Math.cos(start + i * angle / 24), y + d * Math.sin(start + i * angle / 24), z]
  for (let i = 0; i < 24; i++) face([point(i, r), point(i + 1, r), point(i + 1, r + t), point(i, r + t)], color)
}

// Build both the arched head and the spandrel in radial strips. Keep the
// return open to the inset glass instead of layering an arch over a wall.
function opening(f, x, r, y, spring, rise, top, low = false) {
  const { face, box } = f, left = x - r, right = x + r
  const point = (i, offset, depth) => {
    const a = i * Math.PI / 24
    return [x + (r + offset) * Math.cos(a), spring + (rise + offset) * Math.sin(a), depth]
  }
  const head = (i) => [point(i, 0, 0)[0], top, 0]
  const color = low ? 0x313845 : blue
  for (let i = 0; i < 24; i++) {
    const a = point(i, 0, 0), b = point(i + 1, 0, 0)
    face([a, b, head(i + 1), head(i)], low ? base : cream)
    face([a, b, point(i + 1, 0, -0.212), point(i, 0, -0.212)], reveal)
    face([[x, spring, -0.212], point(i, 0, -0.212), point(i + 1, 0, -0.212)], color, 9.375)
    if (low) continue
    for (const [lo, hi, z, paint] of [[0, 0.14, 0.049, ashlar], [0.14, 0.195, 0.086, reveal], [0.195, 0.257, 0.122, cap]]) {
      face([point(i, lo, z), point(i + 1, lo, z), point(i + 1, hi, z), point(i, hi, z)], paint)
    }
  }
  rect(f, left, y, right, spring, -0.212, low ? color : indigo, 9.375)
  for (const a of [left, right]) {
    face([[a, y, 0], [a, spring, 0], [a, spring, -0.212], [a, y, -0.212]], reveal)
    box(a - 0.02, y, -0.217, a + 0.02, spring, -0.151, metal)
    if (!low) {
      const q = a + Math.sign(a - x) * 0.194
      box(q - 0.054, spring - 0.09, 0, q + 0.054, spring + 0.044, 0.105, band)
    }
  }
  box(left - 0.037, y - 0.067, -0.217, right + 0.037, y + 0.023, 0.045, band)
}

function medallion(f, x, y, r, color) {
  ring(f, x, y, r, 0.018, -0.172, color)
  const a = (i) => x + r * Math.sin(i * Math.PI / 3)
  const b = (i) => y + r * Math.cos(i * Math.PI / 3)
  for (let i = 0; i < 6; i++) stroke(f, a(i), b(i), a(i + 2), b(i + 2), -0.164, 0.018, color)
}

function stained(f, x, main, left = false) {
  const r = main ? 1.32 : 0.616, y = main ? 3.95 : 4.29, spring = main ? 11.16 : 9.624
  opening(f, x, r, y, spring, r, spring + r + 0.31)
  const borders = main ? [-0.918, 0, 0.918] : [-0.466, 0.466]
  for (const a of borders) {
    const h = spring + Math.sqrt(r * r - a * a)
    f.box(x + a - 0.027, y, -0.217, x + a + 0.027, h, -0.083, metal)
  }
  const rows = main ? [3.95, 4.48, 5.21, 5.96, 6.73, 7.49, 8.27, 9.04, 9.81, 10.58, 11.35] :
    [4.29, 5.09, 5.88, 6.66, 7.43, 8.22, 9.03]
  for (const [i, h] of rows.entries()) {
    const a = Math.sqrt(r * r - Math.max(0, h - spring) ** 2)
    f.box(x - a, h - 0.029, -0.209, x + a, h + 0.029, -0.067, metal)
    if (!i) continue
    const l = rows[i - 1]
    if (h < spring && i % 2 === 0) rect(f, x - r + 0.04, l, x + r - 0.04, h, -0.2, blue, 9.375)
    for (const offset of borders) {
      if (!offset) continue
      const q = x + offset + Math.sign(offset) * (main ? 0.196 : 0.08)
      rect(f, q - 0.032, l + 0.08, q + 0.032, h - 0.08, -0.181, 0x666178)
    }
  }
  ring(f, x, spring, r - 0.109, 0.043, -0.184, lead, 0, Math.PI)
  if (main) {
    for (const h of [5.586, 7.881]) for (const a of [-0.45, 0.45]) medallion(f, x + a, h, 0.268, bronze)
    for (const h of [4.815, 6.353, 7.104, 8.651]) {
      for (let i = -6; i <= 6; i++) {
        const a = x + i * 0.129
        rect(f, a - 0.019, h - 0.231, a + 0.019, h + 0.221, -0.173, 0x696982)
      }
    }
    medallion(f, x, 10.881, 0.745, 0x706c67)
    ring(f, x, 10.881, 0.849, 0.034, -0.184, 0x606397)
  } else if (left) {
    // Seven-branched lamp in the visible left light.
    for (const rad of [0.12, 0.229, 0.338]) {
      ring(f, x, 7.978, rad, 0.026, -0.166, gilt, Math.PI, Math.PI)
      for (const s of [-1, 1]) rect(f, x + s * rad - 0.014, 7.971, x + s * rad + 0.014, 8.157, -0.166, gilt)
    }
    rect(f, x - 0.025, 6.11, x + 0.025, 8.163, -0.166, gilt)
    for (const a of [-0.241, 0.241]) stroke(f, x, 6.391, x + a, 6.041, -0.166, 0.042, gilt)
  }
}

function grille(f, x) {
  const { box } = f, r = 1.186, sill = 0.266, spring = 1.885
  opening(f, x, r, sill, spring, 0.189, 2.866, true)
  for (const y of [0.954, 1.427]) box(x - r, y, -0.181, x + r, y + 0.069, -0.039, cap)
  box(x - 0.051, sill, -0.18, x + 0.051, 2.068, -0.033, cap)
  rect(f, x - r, sill, x + r, sill + 0.166, -0.125, cap)
  for (let i = 0; i < 16; i++) {
    const a = x - 1.167 + i * 0.145
    for (let j = 0; j < 5; j++) {
      const y = sill + 0.171 + j * 0.286
      stroke(f, a, y, a + 0.145, y + 0.286, -0.028, 0.013, metal)
      stroke(f, a, y + 0.286, a + 0.145, y, -0.028, 0.013, metal)
    }
  }
}

// The lintel reads אמונת ישראל. Stroke centers from the 120 × 94 px
// doorway crop (origin 214,484) read at seven times preview scale.
function lintel(f, x) {
  const strokes = [
    [[224, 303], [224, 322], [262, 322], [260, 343], [238, 370], [238, 378]],
    [[276, 324], [309, 375]], [[303, 323], [297, 343]], [[286, 354], [280, 374]],
    [[320, 326], [352, 326], [352, 375]],
    [[369, 327], [371, 370], [402, 372], [422, 332], [409, 328]], [[389, 327], [394, 333], [379, 369]],
    [[430, 328], [441, 328], [438, 347]],
    [[481, 331], [513, 331], [514, 379]], [[490, 334], [487, 375], [479, 377]],
    [[534, 333], [543, 333], [543, 378], [526, 378]],
    [[556, 333], [565, 333], [565, 378]],
    [[580, 380], [592, 335], [605, 336], [616, 380], [591, 380]], [[579, 332], [592, 345]],
    [[629, 334], [661, 380]], [[655, 334], [650, 354]], [[638, 361], [633, 379]],
  ]
  const u = (a) => x + (a - 441) * 0.00442, v = (b) => 2.755 - (b - 343) * 0.00341
  for (const path of strokes) {
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1], [c, d] = path[i]
      stroke(f, u(a), v(b), u(c), v(d), 0.161, 0.032, metal)
    }
  }
}

function portal(f, x) {
  const { box, face } = f
  const wood = 0x4a271f, dark = 0x341e1a
  box(x - 1.742, -0.122, -0.414, x + 1.742, 0.112, 0.329, base)
  for (const i of [-1, 0, 1]) {
    const a = x + i * 0.941
    box(a - 0.471, 0.097, -0.384, a + 0.471, 2.513, -0.283, dark)
    for (let j = -2; j <= 2; j++) {
      const b = a + j * 0.185
      rect(f, b - 0.089, 0.244, b + 0.089, 2.485, -0.276, wood)
    }
    box(a - 0.455, 0.122, -0.29, a + 0.455, 0.306, -0.228, gilt)
    rect(f, a - 0.161, 0.912, a + 0.161, 1.879, -0.257, metal)
    if (i) rect(f, a - 0.108, 0.989, a + 0.108, 1.763, -0.23, 0xdadce0)
  }
  lettering(f, '236', x, 2.044, -0.219, 0.448, 0.143, gilt, 1, 0)
  for (const s of [-1, 1]) {
    const a = x + s * 1.557, b = x + s * 0.507, u = x + s * 2.46
    box(a - 0.148, 0.02, -0.391, a + 0.148, 2.61, 0.095, 0x846958)
    box(b - 0.04, 1.02, -0.288, b + 0.04, 1.527, -0.171, gilt)
    box(u - 0.336, 1.19, 0.001, u + 0.336, 2.247, 0.139, metal)
    face([[u - 0.336, 2.239, 0.139], [u + 0.336, 2.239, 0.139], [u, 2.432, 0.139]], metal)
    rect(f, u - 0.268, 1.267, u + 0.268, 2.156, 0.15, s === 1 ? 0xd7dee0 : 0x56404c)
  }
  box(x - 1.736, 2.501, -0.404, x + 1.736, 2.983, 0.136, 0x9c806a)
  box(x - 1.63, 2.981, -0.12, x + 1.63, 3.964, 0.062, band)
  for (const s of [-1, 1]) {
    // Paired round-headed tablets with the flanking relief reduced to its silhouette.
    const a = x + s * 0.196
    box(a - 0.186, 2.99, 0.054, a + 0.186, 3.723, 0.154, cream)
    const arc = (t) => [a + 0.186 * Math.cos(t), 3.723 + 0.186 * Math.sin(t), 0.154]
    for (let j = 0; j < 10; j++) face([[a, 3.723, 0.154], arc(j * Math.PI / 10), arc((j + 1) * Math.PI / 10)], cream)
    for (let i = 0; i < 5; i++) rect(f, a - 0.102, 3.166 + i * 0.109, a + 0.102, 3.193 + i * 0.109, 0.168, reveal)
    const pt = (t, y) => [x + s * t, y, 0.129]
    face([pt(0.48, 3.757), pt(0.77, 3.794), pt(1.085, 3.364), pt(0.824, 3.284)], ashlar)
    for (const [l, y, r, h] of [[0.692, 3.827, 0.64, 3.66], [0.596, 3.596, 0.39, 3.497], [1.01, 3.377, 0.866, 3.123], [1.051, 3.386, 1.188, 3.604]]) {
      stroke(f, x + s * l, y, x + s * r, h, 0.135, 0.081, cream)
    }
  }
}

function pier({ box, face }, x) {
  const l = x - 0.31, r = x + 0.31
  box(l - 0.083, -1.204, -0.15, r + 0.083, 2.898, 0.422, base)
  box(l, 2.87, -0.126, r, 9.571, 0.341, ashlar)
  box(l + 0.066, 9.54, -0.071, r - 0.066, 15.553, 0.177, ashlar)
  face([[l, 9.57, 0.341], [r, 9.57, 0.341], [r - 0.066, 9.785, 0.176], [l + 0.066, 9.785, 0.176]], cap)
  box(l - 0.035, 15.484, -0.469, r + 0.035, 15.662, 0.23, band)
  box(l - 0.087, 15.646, -0.488, r + 0.087, 15.772, 0.275, cap)
}

function bay(f, l, r, x, left) {
  const { box } = f, top = 14.528
  const center = left ? 2.229 : 13.243
  grille(f, center)
  for (const [a, b] of [[l, center - 1.186], [center + 1.186, r]]) rect(f, a, -1.201, b, 2.866, 0, base)
  rect(f, center - 1.186, -1.201, center + 1.186, 0.266, 0, base)
  box(l, 2.836, -0.67, r, 3.011, 0.477, band)
  box(l, 2.948, -0.67, r, 3.04, 0.511, ashlar)
  box(l, 3.033, -0.683, r, 4.217, -0.026, band)
  box(l, 4.175, -0.475, r, 4.267, 0.119, cap)
  for (const [a, b] of [[l, x - 0.616], [x + 0.616, r]]) blocks(f, a, 4.236, b, top)
  stained(f, x, false, left)
  blocks(f, x - 0.616, 10.55, x + 0.616, top)
  box(l, 14.01, -0.104, r, 14.156, 0.13, band)
  box(l, 14.454, -0.574, r, 14.561, 0.059, cap)
  for (const t of [0.338, 0.662]) {
    const a = l + t * (r - l)
    box(a - 0.241, 14.48, -0.549, a + 0.241, 15.137, -0.037, cream)
    box(a - 0.289, 15.104, -0.576, a + 0.289, 15.216, 0.013, cap)
  }
}

function roof({ face, box }) {
  const slate = 0x625f60, ridge = 7.744, summit = 17.94
  for (const [x, end, y, rear] of [[0, 0.383, 11.151, 25.54], [14.99, 14.977, 11.661, 25.321]]) {
    const rise = (summit - y) * (end - x) / (ridge - x)
    const r = [end, y + rise, -rear], p = [ridge, summit, -25.43]
    face([[x, -1.206, 0], [end, -1.206, -rear], r, [x, y, 0]], band)
    face([[x, y, -0.43], r, p, [ridge, summit, -0.43]], slate)
    face([r, p, [ridge, -1.206, -25.43], [end, -1.206, -rear]], band)
  }
  box(7.659, 17.786, -25.41, 7.837, 17.996, -0.293, 0x514d4c)
  // The side screens rise above both eaves; the center rake joins the ridge.
  for (const [a, b, y] of [[0, 4.02, 11.151], [14.99, 11.53, 11.661]]) {
    face([[a, y, -0.43], [a, 14.515, -0.43], [b, 14.515, -0.43]], ashlar)
    face([[a, y, 0], [a, 14.515, 0], [a, 14.515, -0.43], [a, y, -0.43]], band)
    const left = Math.min(b, ridge), right = Math.max(b, ridge)
    const at = (x, z, drop) => [x, (x === ridge ? summit : 14.596) - drop, z]
    face([at(left, 0, 0), at(right, 0, 0), at(right, -0.546, 0), at(left, -0.546, 0)], cap)
    face([at(left, 0.102, 0), at(right, 0.102, 0), at(right, 0.102, 0.144), at(left, 0.102, 0.144)], band)
    face([at(left, 0.102, 0), at(right, 0.102, 0), at(right, 0, 0), at(left, 0, 0)], cap)
  }
  face([[4.02, 14.588, 0], [11.53, 14.588, 0], [ridge, summit, 0]], cream)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68), { box } = f
  const x = 7.355
  roof(f)
  bay(f, 0, 4.02, 2.1, true)
  bay(f, 11.53, 14.99, 13.175, false)
  for (const a of [0.41, 4.02, 11.53, 14.61]) pier(f, a)
  for (const [a, b] of [[4.02, x - 1.703], [x + 1.703, 11.53]]) rect(f, a, -1.201, b, 2.98, 0, base)
  box(x - 1.703, -1.203, -0.326, x + 1.703, 0.029, 0.027, base)
  portal(f, x)
  lintel(f, x)
  for (const [a, b] of [[4.02, x - 1.32], [x + 1.32, 11.53]]) blocks(f, a, 2.979, b, 14.59)
  stained(f, x, true)
  blocks(f, x - 1.32, 12.79, x + 1.32, 14.59)
}
