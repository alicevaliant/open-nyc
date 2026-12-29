import { TILE } from './geo.js'
import { lettering } from './lettering.js'
import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'

// 33 Union Square West. The 2008 view starts above street level.
const grade = -0.9
const stone = 0xe9dbc1, band = 0xc2aa8e, relief = 0xf5e9d1, buff = 0xd3b494
const iron = 0x3c3536, reveal = 0x776356, dark = 0x554339
const W = Math.hypot(9, 17) * TILE / 4096, mid = W / 2

function panel(f, l, y, r, h, z, c, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], c, kind)
}

// Repeated diamonds stand in for small carved rosettes, not a carving survey.
function lace(f, l, y, r, h, z, n) {
  panel(f, l, y, r, y + h, z, reveal)
  const p = (r - l) / n
  for (let i = 0; i < n; i++) {
    const x = l + p * (0.5 + i)
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      f.face([[x, y + h * (0.5 + 0.5 * s), z + 0.013], [x + t * p / 2, y + h / 2, z + 0.013],
        [x + t * p * 0.32, y + h / 2, z + 0.013], [x, y + h * (0.5 + 0.3 * s), z + 0.013]], relief)
    }
  }
}

function opening(f, x, sill, h, half, paired = false) {
  const l = x - half, r = x + half, top = sill + h
  const { box } = f
  panel(f, l, sill, r, top, -0.145, paired ? 0x394450 : 0x475361, 9.375)
  for (const a of [l, r]) {
    box(a - 0.068, sill, -0.17, a + 0.068, top, 0.046, stone)
    box(a - 0.05, sill, -0.143, a + 0.05, top, -0.065, dark)
  }
  box(l - 0.07, top - 0.09, -0.15, r + 0.07, top + 0.11, 0.046, stone)
  box(l - 0.11, sill - 0.105, -0.17, r + 0.11, sill, 0.167, band)
  lace(f, l + 0.04, top - 0.29, r - 0.04, 0.235, -0.044, paired ? 9 : 5)
  if (paired) box(x - 0.053, sill, -0.14, x + 0.053, top - 0.22, -0.024, iron)
  for (const y of [sill + h * 0.43, top - 0.37]) panel(f, l, y, r, y + 0.071, -0.052, iron)
}

function arch(f) {
  const { box, face } = f
  const spring = 21.07
  panel(f, mid - 1.024, 18.7, mid + 1.024, spring, -0.145, 0x38424c, 9.375)
  box(mid - 0.058, 18.7, -0.143, mid + 0.058, 22.02, -0.034, iron)
  for (const y of [19.8, 20.96]) panel(f, mid - 1, y, mid + 1, y + 0.08, -0.062, iron)
  for (const s of [-1, 1]) {
    const x = mid + 1.18 * s
    box(x - 0.17, 15.39, -0.15, x + 0.17, 23.87, 0.13, stone)
    box(x - 0.12, 15.45, 0.126, x + 0.12, 23.32, 0.179, band)
    for (let j = 0; j < 26; j++) {
      const y = 15.5 + 0.293 * j
      face([[x, y, 0.197], [x + 0.092, y + 0.13, 0.197], [x, y + 0.26, 0.197], [x - 0.092, y + 0.13, 0.197]], relief)
    }
  }
  // Short scallops in the soffit, framed by a plain outer arch.
  const arc = (i, r, z) => [mid + r * Math.cos(i * Math.PI / 32), spring + 0.99 * r * Math.sin(i * Math.PI / 32), z]
  for (let i = 0; i < 32; i++) {
    const a = i % 2 ? 0.931 : 1.01, b = i % 2 ? 1.01 : 0.931
    face([arc(0, 0, -0.145), arc(i, a, -0.145), arc(i + 1, b, -0.145)], 0x343233)
    face([arc(i, a, -0.145), arc(i + 1, b, -0.145), arc(i + 1, b, 0.22), arc(i, a, 0.22)], reveal)
    face([arc(i, a, 0.22), arc(i + 1, b, 0.22), arc(i + 1, 1.23, 0.22), arc(i, 1.23, 0.22)], i % 4 ? stone : band)
  }
  lace(f, mid - 1.01, 18.16, mid + 1.01, 0.43, 0.087, 4)
}

function balcony(f, x, y, half) {
  f.box(x - half, y, -0.1, x + half, y + 0.184, 0.533, stone)
  for (const a of [x - half + 0.074, x + half - 0.074]) {
    f.box(a - 0.094, y - 0.74, -0.028, a + 0.094, y, 0.293, band)
    f.box(a - 0.115, y - 0.41, 0.21, a + 0.115, y, 0.438, stone)
  }
  lace(f, x - half, y + 0.186, x + half, 0.44, 0.528, 11)
  f.box(x - half, y + 0.626, 0.481, x + half, y + 0.72, 0.557, relief)
}

function inscription(f) {
  const rise = (x) => 0.382 * Math.max(0, 1 - Math.abs(x - mid) / 2.62)
  f.box(0, 9.58, -0.07, W, 10.21, 0.266, stone)
  for (const [l, r] of [[0, mid - 2.62], [mid - 2.62, mid], [mid, mid + 2.62], [mid + 2.62, W]]) {
    const p = (x, y, z) => [x, y + rise(x), z]
    f.face([p(l, 9.88, 0.34), p(r, 9.88, 0.34), p(r, 10.69, 0.34), p(l, 10.69, 0.34)], band)
    for (const y of [9.86, 10.67]) {
      f.face([p(l, y, 0.403), p(r, y, 0.403), p(r, y + 0.093, 0.403), p(l, y + 0.093, 0.403)], relief)
      f.face([p(l, y, 0.403), p(r, y, 0.403), p(r, y, -0.06), p(l, y, -0.06)], stone)
    }
  }
  const curve = { face: (points, ...args) => f.face(points.map(([x, y, z]) => [x, y + rise(x), z]), ...args) }
  lettering(curve, 'DECKER BUILDING', mid, 10.235, 0.364, 4.81, 0.352, 0xfff6e6, 1, 0)
  for (let i = 0; i < 15; i++) {
    const x = 0.22 + (W - 0.44) * i / 14
    f.box(x - 0.089, 9.61, 0.22, x + 0.089, 9.92 + rise(x), 0.378, stone)
  }
}

function front(f) {
  const { box } = f
  // Recessed backing; stone and buff masonry in front of it are interrupted at each light.
  panel(f, 0, 5.45, W, 46.26, -0.21, stone)
  panel(f, 0.34, 5.45, W - 0.34, 9.14, -0.151, 0x39424f, 9.25)
  panel(f, 0.34, 7.18, W - 0.34, 7.27, -0.103, iron)
  for (const a of [0, W - 0.39]) box(a, 5.45, -0.233, a + 0.39, 9.14, 0.048, stone)
  for (const a of [2.68, W - 2.68]) {
    box(a - 0.117, 5.45, -0.1, a + 0.117, 8.58, 0.135, band)
    for (let i = 0; i < 4; i++) {
      const w = 0.16 + i * 0.048
      box(a - w, 7.98 + 0.137 * i, -0.111, a + w, 8.12 + 0.137 * i, 0.171, stone)
    }
  }
  lace(f, 0.34, 8.33, W - 0.34, 0.25, 0.02, 35)
  box(0, 8.53, -0.175, W, 11.02, 0.058, stone)
  lace(f, 0, 9.05, W, 0.423, 0.083, 26)
  inscription(f)
  box(0, 10.99, -0.22, W, 11.055, 0.061, stone)
  box(0, 5.43, -0.215, W, 5.58, 0.077, band)
  const rows = [[11.05, 13.85], [15.46, 18.07], [19.26, 22.18], [23.1, 25.92], [27.08, 29.88],
    [30.88, 33.78], [34.78, 37.67], [38.77, 41.52], [42.79, 45.52]]
  for (let i = 0; i < rows.length; i++) {
    const [y, h] = rows[i], tint = i === 0 ? stone : buff
    for (const [l, r] of [[0, 1.32], [2.44, 3.31], [W - 3.31, W - 2.44], [W - 1.32, W]]) {
      box(l, y - 0.03, -0.225, r, h + 0.02, 0, tint)
    }
    for (const x of [1.88, W - 1.88]) opening(f, x, y, h - y, 0.57)
    if (i !== 2) opening(f, mid, y, h - y, 1.043, true)
    const top = i === 8 ? 46.36 : rows[i + 1][0]
    if (i === 1) {
      for (const x of [0, W - 3.3]) box(x, h, -0.23, x + 3.3, top, 0.008, buff)
    } else box(0, h, -0.23, W, top, 0.008, tint)
    if (i > 0) {
      for (let j = 0; j < 9; j++) for (const x of [0, W - 0.54]) {
        panel(f, x, y + 0.36 * j, x + 0.54, y + 0.36 * j + 0.169, 0.023, stone)
      }
    }
  }
  arch(f)
  lace(f, 1.27, 14.19, W - 1.27, 0.719, 0.093, 12)
  for (const y of [14.02, 15.27, 26.3, 38.12, 42.15, 46.21]) box(0, y, -0.155, W, y + 0.124, 0.197, stone)
  balcony(f, mid, 22.76, 1.406)
  for (const x of [1.88, W - 1.88]) balcony(f, x, 26.61, 0.916)
  balcony(f, mid, 34.18, 1.204)
}

// Below the image keep the shipped side-wall shader, including its street
// orientation, masonry finish, pitch and lighting. No tenant or entry fit.
function streetBase(batch, [a, b]) {
  const p = wallPlan(W, 51, 1, 0, 11, 1893, 'lobby', 'mixed')
  const vertex = ([x, z], y, u) => batch.vertex(x * TILE / 4096, y, z * TILE / 4096,
    0xad5a47, 130 + 0.69307 * (0.75 + 0.25 * (y + 2) / 53), p.code, u)
  const high = grade + 5.45
  batch.quad(vertex(b, -2, p.left), vertex(a, -2, p.left + p.bays),
    vertex(a, high, p.left + p.bays), vertex(b, high, p.left))
}

export function draw(batch, spec) {
  const [a, b] = spec.ring, f = rowFrame(batch, a, b, grade)
  streetBase(batch, spec.ring)
  const p = spec.ring.map(([x, z]) => {
    const t = (x - a[0]) * TILE / 4096, u = (z - a[1]) * TILE / 4096
    return [(9 * t - 17 * u) / Math.hypot(9, 17), (17 * t + 9 * u) / Math.hypot(9, 17)]
  })
  const at = (i, y) => [p[i][0], y, p[i][1]]
  for (let i = 1; i <= 3; i++) {
    const j = (i + 1) % 4
    f.face([at(i, -1.1), at(j, -1.1), at(j, 45.86), at(i, 45.86)], 0x9e725c, 0, 0.77)
  }
  f.face(p.map((_, i) => at(i, 45.86)), 0x756d69)
  front(f)
  f.box(0.01, 45.84, -13.96, W, 46.26, 0, 0x817777)
  f.box(0, 46.23, -3.13, W, 48.58, 0.06, stone)
  f.box(2.14, 46.24, -4.95, W - 2.14, 51.41, 0.081, buff)
  f.box(0, 46.42, -0.15, W, 46.72, 0.463, band)
  f.box(0, 47.54, -0.14, W, 47.89, 0.54, relief)
  for (let i = 0; i < 19; i++) {
    const x = 0.17 + (W - 0.34) * i / 18
    f.box(x - 0.109, 46.63, -0.012, x + 0.109, 47.58, 0.508, stone)
  }
  lace(f, 2.77, 49.16, W - 2.77, 0.97, 0.105, 5)
  f.box(2.07, 51.09, -0.21, W - 2.07, 51.4, 0.24, iron)
  f.box(0.23, 46.22, -12.95, 2.9, 49.9, -6.44, 0x907767)
  f.box(0.64, 45.83, -39.82, 3.24, 49.25, -34.65, 0x8c7363)
}
