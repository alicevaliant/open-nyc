import { rowFrame } from './row-frame.js'

// Bialystoker Synagogue. Local X runs to the right along Willett Street;
// positive Z comes toward the steps. All elevations relative to the walk.
const ash = 0x837f75, mortar = 0xaaa492, trim = 0xe2d9bf, shade = 0x918875
const metal = 0x383537, iron = 0x272632, gold = 0xb99558, wood = 0x63351e
const middle = 8.53, axes = [3.59, middle, 13.46], platform = 1.445

function plane({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function stroke({ face }, a, b, z, width, color) {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = width / (2 * Math.hypot(dx, dy))
  const p = ([x, y], s) => [x - s * t * dy, y + s * t * dx, z]
  face([p(a, 1), p(b, 1), p(b, -1), p(a, -1)], color)
}

function star(f, x, y, z, r, color) {
  const tip = i => [x + r * Math.sin(i * Math.PI / 3), y + r * Math.cos(i * Math.PI / 3)]
  for (let i = 0; i < 6; i++) stroke(f, tip(i), tip(i + 2), z + (i % 2) * 0.009, r * 0.15, color)
}

// Separate courses on the street face. Vary joints and stone tones, not
// the actual opening dimensions; individual rubble outlines are illustrative.
function stonework(f, l, y, r, h, gable = false) {
  if (!gable) plane(f, l, y, r, h, 0, mortar)
  const colors = [0x817d74, 0x696667, 0x746c63, 0x625e5b, 0x878176, 0x756f64]
  let seed = Math.round(419 * l + 137 * y) + 13
  const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  const n = Math.round((h - y) / 0.234)
  for (let j = 0; j < n; j++) {
    const a = y + (h - y) * j / n, b = y + (h - y) * (j + 1) / n
    let x = l
    while (x < r) {
      const t = Math.min(r, x + 0.33 + next() * 0.49), end = t + 0.22 > r ? r : t
      const z = 0.016 + next() * 0.024
      if (!gable || b < 15.51 - 0.491 * Math.max(Math.abs(x - 8.5), Math.abs(end - 8.5))) {
        f.face([[x + 0.01, a + 0.013, z], [end - 0.05, a + 0.01, z],
          [end - 0.01, b - next() * 0.02, z], [x + 0.043, b - 0.01, z]], colors[Math.floor(next() * colors.length)])
      }
      x = end
    }
  }
}

function roof(f) {
  const { box, face, length: w } = f, peak = [8.5, 15.51], back = 21.783
  for (const [x, d] of [[0, 21.936], [w, 21.768]]) {
    const front = [x, 11.34], e = [...front, -d], p = [...peak, -back]
    face([[x, -1.2, 0], [x, -1.2, -d], e, [...front, 0]], ash, 0, x === 0 ? 0.81 : 0.93)
    face([[x, -1.2, -d], [8.5, -1.2, -back], p, e], ash)
    face([[...front, 0.296], [...peak, 0.296], p, e], 0x514b49, 5)
    face([[...front, 0.296], [...peak, 0.296], [8.5, 15.22, 0.296], [x, 11.05, 0.296]], metal)
    face([[x, 11.05, 0.296], [8.5, 15.22, 0.296], [8.5, 15.22, 0], [x, 11.05, 0]], iron)
    face([[...front, 0.296], [x, 11.05, 0.296], [x, 11.05, 0], [...front, 0]], metal)
  }
  box(-0.095, 10.62, -0.13, w + 0.095, 10.83, 0.174, 0x53473c)
  box(-0.136, 10.83, -0.13, w + 0.136, 11.09, 0.25, metal)
  box(-0.166, 11.09, -0.13, w + 0.166, 11.24, 0.334, 0x615448)
  box(8.456, 15.42, 0.083, 8.544, 15.8, 0.16, metal)
  star(f, 8.5, 15.89, 0.188, 0.376, metal)

  // Low L-shaped extension following the measured setback on the right.
  const wing = [[w, 19.498], [20.927, 19.582], [20.507, 26.726], [9.329, 26.642], [9.329, 21.768], [w, 21.768]]
  const at = (i, y) => [wing[i][0], y, -wing[i][1]]
  for (let i = 0; i < 4; i++) {
    face([at(i, -1.2), at(i, 8.99), at(i + 1, 8.99), at(i + 1, -1.2)], 0x79716a)
  }
  for (const corners of [[0, 1, 2, 5], [5, 2, 3, 4]]) face(corners.map(i => at(i, 8.99)), ash, 5)
}

// The arch and spandrel occupy a rectangular slot in the masonry.
function arch(f, x, base, spring, r, rise, top, depth, glass) {
  const { box, face } = f, l = x - r, u = x + r, z = -depth, t = 0.247
  const point = (i, dr, d) => {
    const a = i * Math.PI / 20
    return [x + (r + dr) * Math.cos(a), spring + (rise + dr) * Math.sin(a), d]
  }
  for (let i = 0; i < 20; i++) {
    const a = point(i, 0, 0.116), b = point(i + 1, 0, 0.116)
    const c = point(i, t, 0.116), d = point(i + 1, t, 0.116)
    face([a, b, d, c], trim)
    face([c, d, point(i + 1, t, 0), point(i, t, 0)], shade)
    face([point(i, t, 0), point(i + 1, t, 0), [d[0], top, 0], [c[0], top, 0]], ash)
    face([a, b, point(i + 1, 0, z), point(i, 0, z)], shade, 0, 0.79)
    face([[x, spring, z], point(i, 0, z), point(i + 1, 0, z)], glass ? 0x333948 : iron, glass ? 9.375 : 0)
  }
  if (spring > base) {
    box(l - t, base, z, l, spring, 0.116, trim)
    box(u, base, z, u + t, spring, 0.116, trim)
  }
  if (glass) box(l - t - 0.04, base - 0.155, z, u + t + 0.04, base, 0.192, trim)
}

function light(f, x) {
  const center = x === middle, n = center ? 5 : 6, r = 0.835, base = 5.88, spring = 8.73
  const l = x - r, right = x + r
  arch(f, x, base, spring, r, r, 10.05, 0.207, true)
  const colors = [0x4e6c72, 0x4a577b, 0x365473, 0x638070, 0x454668]
  const cell = 2 * r / n, line = (a, b) => stroke(f, a, b, -0.151, 0.022, 0xa6a28f)
  const rows = center ? [base, 6.38, 6.9, 7.43, 7.73, 8, 8.26, spring] : [base, 6.38, 6.9, 7.43, 7.95, 8.45, spring]
  for (let j = 0; j < n; j++) {
    const a = l + j * cell, b = a + cell
    for (let k = 1; k < rows.length; k++) {
      const y = rows[k - 1], h = rows[k]
      const color = center && k === 1 && j < 4 ? (j % 2 ? 0x684233 : 0x986432) : colors[(j + 2 * k) % 5]
      plane(f, a, y, b, h, -0.207, color, 9.375)
      if (!center && k > 1 && k < rows.length - 1) line([a, x < middle ? y : h], [b, x < middle ? h : y])
    }
    if (j > 0) line([a, base], [a, spring + Math.sqrt(r * r - (a - x) ** 2)])
  }
  for (const y of rows.slice(1)) plane(f, l, y - 0.018, right, y + 0.018, -0.131, metal)
  if (center) star(f, x, 8.62, -0.096, 0.261, 0xe7e7de)
}

function door(f, x) {
  const { box } = f, r = 0.875
  arch(f, x, platform, 3.81, r, r, 5.06, 0.237, false)
  plane(f, x - r, platform, x + r, 3.81, -0.237, wood)
  for (const s of [-1, 1]) {
    const m = x + s * r / 2
    for (const y of [2.074, 3.305]) {
      const tip = (i, radius) => [m + radius * Math.cos((i + 0.5) * Math.PI / 4), y + radius * Math.sin((i + 0.5) * Math.PI / 4)]
      for (let i = 0; i < 8; i++) {
        f.face([[...tip(i, 0.361), -0.231], [...tip(i + 1, 0.361), -0.231],
          [...tip(i + 1, 0.283), -0.176], [...tip(i, 0.283), -0.176]], i < 4 ? 0x915735 : 0x47281b)
      }
    }
    box(m - 0.357, 2.502, -0.244, m + 0.357, 2.872, -0.19, 0x47281b)
    plane(f, m - 0.296, 2.555, m + 0.296, 2.819, -0.181, 0x7d4228)
    box(m - 0.418, platform, -0.244, m + 0.418, 1.69, -0.192, gold)
    const a = x + 0.075 * s
    box(a - 0.016, 2.54, -0.24, a + 0.016, 2.77, -0.112, 0xe6c783)
  }
  box(x - 0.022, platform, -0.24, x + 0.022, 3.81, -0.177, 0x392419)
  box(x - r, 3.723, -0.247, x + r, 3.812, -0.118, 0x38221c)
  const point = (i, radius) => [x + radius * Math.cos(i * Math.PI / 16), 3.81 + radius * Math.sin(i * Math.PI / 16)]
  for (let i = 0; i < 16; i++) {
    for (const a of [0.27, 0.47, 0.683]) stroke(f, point(i, a), point(i + 1, a), -0.19, 0.021, 0x4a4140)
    if (i % 2) stroke(f, point(i, 0.07), point(i, r), -0.178, 0.022, 0x5b514e)
  }
}

function notices(f) {
  const { box } = f
  for (const x of [6.05, 11.02]) {
    box(x - 0.395, 2.69, -0.017, x + 0.395, 3.714, 0.165, iron)
    plane(f, x - 0.326, 2.773, x + 0.326, 3.622, 0.173, x < middle ? 0xe6e1d6 : 0x25465a)
    plane(f, x - 0.202, 2.926, x + 0.202, 3.333, 0.184, x < middle ? 0xaa747c : 0xd1e0db)
    for (const y of [3.964, 5.44]) box(x - 0.11, y, 0, x + 0.11, y + 0.12, 0.239, metal)
  }
  box(7.919, 5.12, -0.019, 9.14, 5.639, 0.094, 0x47362c)
  for (const y of [5.17, 5.589]) plane(f, 7.96, y, 9.1, y + 0.017, 0.102, gold)
}

function stairs(f) {
  const { box, face, length } = f, end = 1.66, low = 7.64, high = 9.42
  box(0, -1.2, -0.049, low, platform - 0.218, end, ash)
  box(high, -1.2, -0.049, length, platform - 0.218, end, ash)
  box(0, platform - 0.218, -0.247, length, platform, end + 0.036, trim)
  plane(f, low, -0.2, high, platform - 0.214, 1.31, 0x2b211d)
  for (const a of [low + 0.04, middle, high - 0.04]) box(a - 0.03, 0, 1.29, a + 0.03, 1.23, 1.42, metal)
  for (const [l, r] of [[3.35, low], [high, 13.71]]) {
    for (let j = 1; j <= 7; j++) {
      const z = end + (j - 1) * 0.308, y = platform * (8 - j) / 8
      box(l, -1.2, z, r, y - 0.056, z + 0.308, 0xb6afa1)
      box(l, y - 0.056, z, r, y, z + 0.329, 0xf4ecdb)
    }
    for (const x of [l + 0.052, r - 0.052]) {
      const rail = i => [x, platform + 0.901 - 1.439 * (1 - Math.cos(i * Math.PI / 16)), end + 2.156 * Math.sin(i * Math.PI / 16)]
      for (let i = 0; i < 8; i++) {
        const a = rail(i), b = rail(i + 1)
        face([a, b, [x, b[1] - 0.053, b[2]], [x, a[1] - 0.053, a[2]]], iron)
        face([[x - 0.021, a[1], a[2]], [x - 0.021, b[1], b[2]], [x + 0.021, b[1], b[2]], [x + 0.021, a[1], a[2]]], iron)
      }
      for (const i of [0, 3, 8]) {
        const [, h, z] = rail(i)
        box(x - 0.02, 0, z - 0.02, x + 0.02, h, z + 0.02, iron)
      }
    }
  }
  for (const [l, r] of [[1.9, 3.35], [low, high], [13.71, 15.16]]) {
    box(l, 2.306, end - 0.033, r, 2.355, end + 0.033, iron)
    for (let i = 0; i <= 14; i++) {
      const x = l + i * (r - l) / 14
      box(x - 0.013, platform, end - 0.013, x + 0.013, 2.33, end + 0.013, iron)
    }
  }
}

function facade(f) {
  const { face, length } = f
  plane(f, 0, -1.2, length, platform, 0, ash)
  for (const [y, h, r] of [[platform, 5.06, 1.122], [5.88, 10.05, 1.082]]) {
    let last = 0
    for (const x of axes) {
      stonework(f, last, y, x - r, h)
      last = x + r
    }
    stonework(f, last, y, length, h)
  }
  stonework(f, 0, 5.06, length, 5.88)
  stonework(f, 0, 10.05, length, 11.34)
  for (const x of axes) {
    door(f, x)
    light(f, x)
  }
  // Low elliptical opening above the heavy cornice.
  const l = 8.5 - 1.527, r = 8.5 + 1.527, y = 12.14, h = 13.38
  for (const [x, edge] of [[0, l], [length, r]]) {
    const top = 15.51 - (15.51 - 11.34) * Math.abs(edge - 8.5) / Math.abs(x - 8.5)
    face([[x, 11.34, 0], [edge, 11.34, 0], [edge, top, 0]], ash)
    face([[edge, top, 0], [edge, h, 0], [8.5, h, 0], [8.5, 15.51, 0]], ash)
    stonework(f, Math.min(x, edge), 11.34, Math.max(x, edge), 14.71, true)
  }
  stonework(f, l, 11.34, r, y)
  stonework(f, l, h, r, 15.51, true)
  arch(f, 8.5, y, y, 1.28, 0.87, h, 0.233, true)
  for (const x of [-0.67, -0.23, 0.23, 0.67]) {
    plane(f, 8.5 + x - 0.024, y, 8.5 + x + 0.024, y + 0.87 * Math.sqrt(1 - (x / 1.28) ** 2), -0.18, metal)
  }
  plane(f, 7.39, y + 0.29, 9.61, y + 0.332, -0.162, trim)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  roof(f)
  facade(f)
  notices(f)
  stairs(f)
}
