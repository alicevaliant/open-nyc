import { rowFrame } from '../../row-frame.js'
import { lettering } from '../../lettering.js'
import { bars } from '../../kit/bars.js'
import { trimBands } from '../../kit/trim.js'

const brick = 0xc6654a, brown = 0x896352, lintel = 0x9f7969, stone = 0xb48c78
const slate = 0x535259, black = 0x262328, sash = 0x34383d, door = 0x344154, glass = 0x424c58
const center = 7.9, join = 5.670962

// The first three map vertices sample a curve, not a pointed oriel.
function bow(x) {
  if (x <= 0 || x >= join) return 0
  return 1.288855 * x * (join - x) / (3.291537 * (join - 3.291537))
}

function roof({ face, box, length: w }) {
  // Front and back chords parallel; the rear is 99 mm to the left.
  const p = (x, z, h) => [x + 0.099143 * z / 18.02414, h, z]
  const eave = (x) => 15.002 - 0.17106 * bow(x)
  for (const [l, r] of [[0, join], [join, w]]) {
    const n = l === 0 ? 28 : 1
    for (let i = 0; i < n; i++) {
      const a = l + (r - l) * i / n, b = l + (r - l) * (i + 1) / n
      face([[a, eave(a), bow(a)], [b, eave(b), bow(b)], p(b, -9.865, 16.69), p(a, -9.865, 16.69)], 0x595055, 5)
    }
  }
  for (const x of [0, w]) {
    for (const [d, z, h, t] of [[0, 9.865, 15.002, 16.69], [9.865, 15.37, 16.69, 16.2], [15.37, 18.02414, 10.95, 10.61]]) {
      face([p(x, -d, -0.7), p(x, -z, -0.7), p(x, -z, t), p(x, -d, h)], 0x99594a)
    }
  }
  for (const [d, z, h, t] of [[9.865, 15.37, 16.69, 16.2], [15.37, 18.02414, 10.95, 10.61]]) {
    face([p(0, -d, h), p(w, -d, h), p(w, -z, t), p(0, -z, t)], 0x665b57, 5)
  }
  for (const [d, h, t] of [[15.37, 10.95, 16.2], [18.02414, -0.7, 10.61]]) {
    face([p(0, -d, h), p(w, -d, h), p(w, -d, t), p(0, -d, t)], 0xa45e4c)
  }
  for (const [x, radius, top] of [[2.96, 0.69, 15.61], [7.83, 0.78, 15.67]]) {
    box(x - radius, 15.01, -3.25, x + radius, top, -0.35, 0x6b5d5b, 5)
  }
  for (const [x, top] of [[2.57, 11.99], [6.27, 12.55]]) {
    box(x - 0.57, 10.51, -17.7, x + 0.57, top, -15.82, 0x817a73, 5)
  }
}

// Horizontal strips follow the wall even across the return to the flat entry bay.
function band({ face }, l, r, y, h, z, color, back, kind = 0) {
  const n = l < join ? Math.ceil((r - l) / 0.29) : 1
  function pt(x, t, d) { return [x, t, bow(x) + d] }
  for (let i = 0; i < n; i++) {
    const a = l + (r - l) * i / n, b = l + (r - l) * (i + 1) / n
    face([pt(a, y, z), pt(b, y, z), pt(b, h, z), pt(a, h, z)], color, kind,
      a < join ? 0.91 + 0.029 * a : 0.97)
    if (back == null) continue
    for (const t of [y, h]) face([pt(a, t, back), pt(b, t, back), pt(b, t, z), pt(a, t, z)], kind ? brown : color, 0, t === h ? 1.07 : 0.65)
  }
  if (back != null) for (const x of [l, r]) {
    face([pt(x, y, back), pt(x, h, back), pt(x, h, z), pt(x, y, z)], kind ? brown : color, 0, 0.8)
  }
}

function windowBay(f, x, r, y, h) {
  const l = x - r, b = x + r, wide = x === center, garden = y < 1
  band(f, l, b, y, h, -0.21, glass, 0, 9.375)
  const rail = (y, height) => band(f, l, b, y, y + height, -0.119, sash, -0.215)
  for (const t of [l + 0.052, b - 0.052]) band(f, t - 0.052, t + 0.052, y, h, -0.103, sash, -0.21)
  if (garden) {
    for (let i = 1; i < 9; i++) {
      const t = l + 2 * r * i / 9
      band(f, t - 0.021, t + 0.021, y, h, -0.05, black, -0.114)
    }
    return
  }
  rail(y, 0.08)
  rail(h - 0.1, 0.1)
  rail(y === 2.25 ? 4.39 : (y + h) / 2, 0.095)
  if (wide) {
    for (const t of [x - 0.66, x + 0.66]) band(f, t - 0.076, t + 0.076, y, h, -0.076, sash, -0.21)
  }
  if (y === 2.25) {
    band(f, x - 0.037, x + 0.037, y, h, -0.14, sash, -0.216)
    for (const t of [3, 3.7]) rail(t, 0.036)
  } else {
    for (const t of [x - 0.195, x + 0.195]) band(f, t - 0.017, t + 0.017, y, h, -0.152, sash, -0.21)
    for (const t of [0.25, 0.75]) rail(y + (h - y) * t, 0.033)
  }
  // Keep the curved relief and its face order even when fitting standard courses.
  const curvedTrim = { box: (l, y, back, r, h, z, color) => band(f, l, r, y, h, z, color, back) }
  const courses = [
    [y - 0.126, y, 0.079, -0.032, 0.142, lintel],
    [h, h + 0.27, 0.097, -0.03, 0.066, lintel],
  ]
  if (h < 12) courses.push(
    [h + 0.26, h + 0.298, 0.138, -0.018, 0.105, brown],
    [h + 0.298, h + 0.358, 0.173, -0.018, 0.155, stone],
  )
  trimBands(curvedTrim, l, b, courses)
}

function front(f) {
  const { length: w } = f
  const columns = [[1.48, 0.67], [4.41, 0.58], [center, 1.23]]
  // End bands exactly at the openings to keep the curved reveals clear.
  for (const [a, b, apertures] of [
    [-0.7, 2.08, [[0.16, 1.55], [2.01, 2.08]]],
    [2.08, 6.52, [[2.25, 5.23], [2.08, 5.42]]],
    [6.52, 10.48, [[7.13, 9.5]]], [10.48, 14.61, [[11.11, 12.93]]],
  ]) {
    let left = 0
    const material = a < 0 ? lintel : brick
    for (const [x, width] of columns) {
      const entrance = x === center && apertures.length > 1
      const [y, h] = apertures[entrance ? 1 : 0]
      const r = entrance ? 1.02 : width
      if (left < join && x > join) {
        band(f, left, join, a, b, 0, material)
        left = join
      }
      band(f, left, x - r, a, b, 0, material)
      if (y > a) band(f, x - r, x + r, a, y, 0, material)
      if (h < b) band(f, x - r, x + r, h, b, 0, material)
      if (!entrance) windowBay(f, x, width, y, h)
      left = x + r
    }
    band(f, left, w, a, b, 0, material)
  }
  for (const [l, r] of [[0, join], [join, w]]) {
    band(f, l, r, 14.39, 14.59, 0.133, slate, -0.04)
    band(f, l, r, 14.59, 14.77, 0.273, door, -0.13)
    band(f, l, r, 14.77, 14.9, 0.406, black, -0.26)
    band(f, l, r, 14.9, 15.046, 0.47, slate, -0.236)
  }
  bars(f, { x: 0.17, count: 23, pitch: 0.45 }, (_, x) => {
    const z = bow(x)
    return [
      [0.091, 14.48, 14.78, z - 0.03, z + 0.38, sash],
      [0.111, 14.71, 14.79, z + 0.26, z + 0.409, 0xa7a29b],
    ]
  })
}

function portal(f) {
  const { box } = f, x = center, l = x - 1.02, r = x + 1.02
  box(l, 2.01, -0.69, r, 5.42, -0.648, black)
  for (const s of [-1, 1]) {
    const a = x + s * 1.224
    box(a - 0.205, 2.01, -0.65, a + 0.205, 5.88, 0.208, lintel)
    box(a - 0.24, 2.01, 0, a + 0.24, 2.27, 0.272, brown)
    box(a - 0.21, 5.42, -0.65, a + 0.21, 5.73, 0.27, brown)
    const post = a + s * 0.116
    box(post - 0.038, 2.27, 0.185, post + 0.038, 5.77, 0.282, stone)
    const side = x + s * 0.858
    box(side - 0.107, 2.84, -0.65, side + 0.107, 4.59, -0.618, glass, 9.375)
    for (const y of [3.44, 4.03]) box(side - 0.107, y, -0.63, side + 0.107, y + 0.04, -0.56, black)
    const leaf = x + s * 0.329
    box(leaf - 0.319, 2.17, -0.65, leaf + 0.319, 4.54, -0.568, door)
    for (const [y, h] of [[2.41, 2.96], [3.16, 4.04], [4.17, 4.46]]) {
      box(leaf - 0.22, y, -0.57, leaf + 0.22, h, -0.54, black)
      box(leaf - 0.19, y + 0.04, -0.55, leaf + 0.19, h - 0.036, -0.515, door)
    }
    const jamb = x + s * 0.693
    box(jamb - 0.059, 2.17, -0.65, jamb + 0.059, 4.76, -0.42, sash)
  }
  box(l, 2.01, -0.65, r, 2.17, 0.042, stone)
  box(x - 0.13, 3.08, -0.55, x - 0.058, 3.22, -0.443, 0xc49c62)
  box(l, 4.61, -0.65, r, 4.785, -0.456, sash)
  for (let i = 0; i < 4; i++) {
    const a = l + 0.039 + i * 0.5
    box(a, 4.79, -0.65, a + 0.456, 5.318, -0.618, 0x9a7452, 9.375)
  }
  box(x + 0.093, 4.86, -0.62, x + 0.33, 5.04, -0.581, black)
  lettering(f, '17', x + 0.211, 4.887, -0.557, 0.177, 0.121, 0xf4e5cd, 0.86, 0)
  box(l, 5.42, -0.65, r, 5.88, 0.211, lintel)
  box(x - 1.37, 5.731, 0.198, x + 1.37, 5.808, 0.286, stone)
  box(x - 1.46, 5.88, -0.04, x + 1.46, 6.02, 0.288, brown)
  bars(f, { x, count: 15, pitch: 0.195, first: -7 }, [[0.055, 5.996, 6.11, 0.185, 0.403, lintel]])
  box(x - 1.61, 6.11, -0.04, x + 1.61, 6.19, 0.484, brown)
  box(x - 1.69, 6.19, -0.04, x + 1.69, 6.32, 0.547, stone)
  box(9.583, 3.22, 0, 10.151, 3.695, 0.071, 0x515557)
  box(9.627, 2.7, 0, 10.093, 3.099, 0.08, 0xc39867)
  box(9.655, 2.73, 0.08, 10.065, 3.067, 0.092, black)
}

function stair({ box, face }) {
  for (let i = 0; i < 12; i++) {
    const h = 2.01 * (i + 1) / 12, z = 3.79 - i * 0.254
    box(center - 1.51, -0.18, i === 11 ? -0.12 : z - 0.255, center + 1.51, h, z, brown)
    box(center - 1.56, h - 0.053, z - 0.109, center + 1.56, h + 0.011, z + 0.051, stone)
  }
  for (const x of [center - 1.34, center + 1.34]) {
    box(x - 0.039, 2.931, 0.156, x + 0.039, 3, 1.018, black)
    for (let i = 0; i < 5; i++) {
      const z = 0.289 + i * 0.152
      box(x - 0.02, 2, z, x + 0.02, 2.96, z + 0.037, black)
    }
    for (let j = 0; j < 23; j++) {
      const z = 0.996 + j * 0.127, y = 2.01 - j * 2.01 / 24
      box(x - 0.022, y - 0.18, z - 0.022, x + 0.022, y + 0.968, z + 0.022, black)
    }
    for (const t of [x - 0.038, x + 0.038]) {
      face([[t, 2.93, 1], [t, 1.084, 3.79], [t, 1.164, 3.79], [t, 3, 1]], black)
    }
    face([[x - 0.038, 3, 1], [x + 0.038, 3, 1], [x + 0.038, 1.164, 3.79], [x - 0.038, 1.164, 3.79]], sash)
    box(x - 0.063, 0.163, 3.73, x + 0.063, 1.233, 3.855, black)
    box(x - 0.097, 1.176, 3.704, x + 0.097, 1.247, 3.89, sash)
  }
}

function balcony(f) {
  const { box, face } = f
  // The balcony bows less sharply than the masonry below it.
  const rail = (x) => 0.937 + bow(x) * 0.65
  for (let i = 0; i < 24; i++) {
    const l = i * join / 24, r = (i + 1) * join / 24, x = (l + r) / 2
    for (const [y, h] of [[1.896, 2.062], [2.153, 2.192], [2.902, 2.959]]) {
      const a = rail(l), b = rail(r)
      face([[l, y, a], [r, y, b], [r, h, b], [l, h, a]], black)
      const left = y < 2 ? bow(l) - 0.1 : a - 0.086, right = y < 2 ? bow(r) - 0.1 : b - 0.086
      for (const t of [y, h]) face([[l, t, left], [r, t, right], [r, t, b], [l, t, a]], sash)
    }
    box(l - 0.016, 2.04, rail(l) - 0.061, l + 0.016, 2.932, rail(l) - 0.018, black)
    for (const y of [2.36, 2.72]) {
      const loop = (j, radius) => {
        const a = j * Math.PI / 5, t = x + radius * Math.cos(a)
        return [t, y + radius * 1.51 * Math.sin(a), rail(t) - 0.032]
      }
      for (let j = 0; j < 10; j++) face([loop(j, 0.123), loop(j + 1, 0.123), loop(j + 1, 0.088), loop(j, 0.088)], black)
    }
  }
  for (const x of [0, join]) {
    box(x - 0.02, 1.896, 0, x + 0.02, 2.062, rail(x), black)
    for (let j = 0; j < 6; j++) box(x - 0.021, 2.045, 0.023 + 0.17 * j, x + 0.021, 2.93, 0.062 + 0.17 * j, black)
    box(x - 0.033, 2.9, 0, x + 0.033, 2.959, rail(x), black)
  }
  bars(f, { x: 0.071, count: 33, pitch: 0.194 }, [[0.018, -0.06, 1.051, 3.57, 3.608, black]])
  for (const y of [0.23, 1.016]) box(0.024, y, 3.548, 6.39, y + 0.054, 3.626, black)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[3], -0.68)
  roof(f)
  front(f)
  portal(f)
  stair(f)
  balcony(f)
}
