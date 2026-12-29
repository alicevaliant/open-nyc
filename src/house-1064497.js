import { TILE } from './geo.js'
import { lettering } from './lettering.js'
import { rowFrame } from './row-frame.js'
import { wallPlan } from './facades.js'

const unit = TILE / 4096, grade = -0.68
const bronze = 0x393634, reveal = 0x522728, concrete = 0xd5d1ca, seam = 0x867c74
const bond = wallPlan(23.9, 6.5, 1, 23.9, 2, 1976, 'blank')

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Work out from the corner along Tenth and West 205th respectively.
function along(a, b, distance) {
  const dx = b[0] - a[0], dz = b[1] - a[1]
  const t = distance / (unit * Math.hypot(dx, dz))
  return [a[0] + t * dx, a[1] + t * dz]
}

function brick(m, a, b, y, left, right = left, tint = 0xc06445) {
  const len = unit * Math.hypot(b[0] - a[0], b[1] - a[1])
  function p([x, z], h, t) {
    return m.vertex(x * unit, grade + h, z * unit, tint, 2.94, bond.code, t / 2.39)
  }
  m.quad(p(a, y, 0), p(b, y, len), p(b, right, len), p(a, left, 0))
}

function wing(m, a, b, door, end, lintel, crown, west) {
  const f = rowFrame(m, a, b, grade), width = f.length
  const pier = along(a, b, end), sign = west ? -1 : 1
  brick(m, pier, b, -0.62, 5.04)
  brick(m, pier, door, -0.62, lintel, 2.61, 0xa85039)
  const panels = Math.round((width - end) / 1.34)
  for (let j = 0; j < 3 + panels; j++) {
    const edge = (i) => i < 3 ? i * end / 3 : end + (width - end) * (i - 3) / panels
    const l = edge(j), r = edge(j + 1)
    const base = (x) => j < 3 ? 5.09 - (5.09 - lintel) * x / end : 5.04
    f.face([[l, base(l), 0], [r, base(r), 0], [r, crown, 0], [l, crown, 0]],
      [concrete, 0xd0ccc6, 0xdad5cd][j % 3], 0, west ? 0.82 : 1)
    panel(f, l, base(l), l + 0.02, crown, sign * 0.008, seam)
    if (j < 3) {
      f.face([[l, base(l), sign * 0.01], [r, base(r), sign * 0.01],
        [r, base(r) + 0.029, sign * 0.01], [l, base(l) + 0.029, sign * 0.01]], bronze)
    }
  }
  const box = (x, y, r, h, d, color) => f.box(x, y, west ? -d : 0, r, h, west ? 0 : d, color)
  box(end, 5.01, width, 5.065, 0.08, bronze)
  box(0, crown - 0.049, width, crown, 0.04, seam)
  box(end, -0.04, end + 0.65, 5.025, 0.076, 0xb55d45)
  for (let i = 1; i < 66; i++) {
    const y = i * 0.076
    panel(f, end, y, end + 0.65, y + 0.009, sign * 0.084, 0xc49172)
  }
  if (west) {
    const g = rowFrame(m, b, a, grade)
    lettering(g, 'JUDE', width - 1.54, 5.1, 0.059, 1.03, 0.269, bronze, 0.82, 0)
    const ret = rowFrame(m, pier, door, grade)
    ret.box(0.22, 0.26, 0, 0.72, 0.94, 0.044, 0x795d50)
  } else {
    lettering(f, 'SAINT JUDE', 2.01, 5.1, 0.062, 2.02, 0.263, bronze, 0.8, 0)
    lettering(f, 'CHURCH', 9.87, 5.97, 0.062, 1.74, 0.337, bronze, 0.83, 0)
    f.box(5.84, 1.88, 0, 7.58, 3.09, 0.115, bronze)
    panel(f, 5.91, 1.95, 7.51, 2.97, 0.121, 0xa8a6a0)
    f.box(5.36, 4.54, 0, 5.63, 4.81, 0.049, 0xd8bb88)
    for (const x of [5.43, 5.54]) for (const y of [4.61, 4.73]) {
      panel(f, x - 0.02, y - 0.02, x + 0.02, y + 0.02, 0.057, seam)
    }
  }
}

function doors(f) {
  const step = f.length / 4
  panel(f, 0, -0.6, f.length, 2.61, 0, reveal)
  for (let j = 0; j < 4; j++) {
    const l = j * step, r = l + step, pull = j % 2 ? l + 0.088 : r - 0.088
    f.box(l + 0.01, 0.024, 0, r - 0.01, 2.54, 0.049, j % 2 ? 0xa21e29 : 0x981c26)
    for (let u = 1; u < 4; u++) {
      const x = l + step * u / 4
      for (let i = 0; i < 4; i++) {
        const y = 0.262 + i * 0.54
        panel(f, x - 0.043, y, x + 0.043, y + 0.368, 0.055, reveal)
        panel(f, x - 0.034, y + 0.01, x + 0.034, y + 0.35, 0.063, 0x372931, 9.375)
      }
    }
    f.box(pull - 0.015, 0.88, 0.047, pull + 0.015, 1.16, 0.132, 0xc89951)
  }
  f.box(0, 0, -0.03, f.length, 0.045, 0.17, seam)
  f.box(0, 2.54, -0.02, f.length, 2.61, 0.081, bronze)
}

function canopy(f) {
  const apex = [0, 5.09, 0], l = [1.18, 2.61, -4.135], r = [4.01, 2.61, -1.305]
  const edge = [[-0.0304, 3.01, -4.135], l, r, [4.01, 3.12, 0]]
  // The generated street paving stops short of the map ring. Run the stone
  // landing out to meet it without changing the public sidewalk height.
  const floor = (x, d) => [x, 0.008, -d]
  f.face([floor(-1, -1), floor(4.08, -1), floor(4.08, 1.26), floor(-1, 1.26)], 0xb6ada2)
  f.face([floor(-1, 1.26), floor(4.08, 1.26), floor(1.18, 4.15), floor(-1, 4.15)], 0xb6ada2)
  for (let j = 0; j <= 3; j++) {
    const end = Math.min(4.1, 5.3 - j)
    f.face([[j, 0.014, 1], [j + 0.014, 0.014, 1], [j + 0.014, 0.014, -end], [j, 0.014, -end]], seam)
    f.face([[-1, 0.014, -j], [end, 0.014, -j], [end, 0.014, -j - 0.014], [-1, 0.014, -j - 0.014]], seam)
  }
  f.face([apex, edge[0], l], 0x958373)
  f.face([apex, l, r], 0xac9c8c)
  f.face([apex, r, edge[3]], 0x948374)
  // Panel joints and round downlights on the sloping central soffit.
  const underside = (x, d) => [x, 5.09 - (x + d) * 2.48 / 5.315 - 0.012, -d]
  for (let i = 1; i < 4; i++) {
    const a = 1.18 + i * 2.83 / 4, b = 5.315 - a
    f.face([underside(a, b), underside(a + 0.019, b - 0.019),
      underside(0.06 * a + 0.019, 0.06 * b - 0.019), underside(0.06 * a, 0.06 * b)], seam)
  }
  for (const [x, d] of [[0.645, 2.19], [1.96, 0.835]]) {
    const center = underside(x, d), h = center[1] - 0.108
    const at = (j) => [x + 0.144 * Math.sin(j * Math.PI / 7), h, -d + 0.144 * Math.cos(j * Math.PI / 7)]
    for (let j = 0; j < 14; j++) {
      const a = at(j), b = at(j + 1)
      f.face([[x, h, -d], a, b], 0xf5e5be)
      f.face([a, b, [b[0], h + 0.228, b[2]], [a[0], h + 0.228, a[2]]], 0xcebe9a)
    }
  }
}

function planting(f, x, n) {
  const end = x + n * 0.128
  for (const y of [0.13, 0.89]) f.box(x, y, 0.774, end, y + 0.037, 0.812, bronze)
  for (let i = 0; i <= n; i++) {
    const a = x + 0.128 * i, t = i % 12 ? 0.01 : 0.025
    f.box(a - t, -0.035, 0.79 - t, a + t, 1.08, 0.79 + t, 0x232925)
  }
  f.box(x, 0.02, 0.19, end, 1.23, 0.715, 0x203b27)
  for (let i = 0; i < n; i++) {
    const a = x + i * 0.128, h = 1.48 + 0.081 * Math.sin(5 * i + 0.8)
    const d = 0.79 + 0.06 * Math.cos(i)
    f.box(a, 0.99, 0.12, a + 0.128, h, d, [0x3d602f, 0x436b34, 0x375b30][i % 3])
    for (let j = 0; j < 6; j++) {
      const x = a + 0.05 + 0.07 * Math.cos(i + 5 * j), y = h - j * 0.083
      f.face([[x - 0.073, y, d], [x, y - 0.088, d + 0.032], [x + 0.07, y, d],
        [x, y + 0.06, d + 0.03]], [0x547239, 0x35502c, 0x486a31][(j + i) % 3])
    }
  }
}

function roof(m, f, ring, { crown, roof: [a, b, c] }) {
  const [[x, z], [r, s]] = ring
  const u = (r - x) * unit / f.length, v = (s - z) * unit / f.length
  const corners = ring.map(([p, q]) => [((p - x) * u + (q - z) * v) * unit,
    ((p - x) * v - (q - z) * u) * unit])
  const height = (x, d) => a + b * x + c * d
  const deck = corners.map(([x, d]) => [x, height(x, d), -d])
  f.face(deck, 0x88817a, 5)
  const cap = (i, inset) => {
    const [x, d] = corners[i]
    return [x + (x < 10 ? inset : -inset), crown, -d + (d < 10 ? -inset : inset)]
  }
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, l = cap(i, 0.2), r = cap(j, 0.2)
    f.face([cap(i, 0), cap(j, 0), r, l], 0xb4ada2)
    f.face([l, r, [r[0], 6.1, r[2]], [l[0], 6.1, l[2]]], seam)
    if (i === 1 || i === 2) {
      brick(m, ring[i], ring[j], -0.62, 5.04)
      panel(rowFrame(m, ring[i], ring[j], grade), 0, 5.04, unit * Math.hypot(ring[i][0] - ring[j][0],
        ring[i][1] - ring[j][1]), crown, 0, concrete)
    }
  }
  for (const [x, d, h] of [[19.24, 6.81, 7.085], [7.01, 18.67, 7.01]]) {
    f.box(x - 0.69, 6.3, -d - 0.71, x + 0.69, h - 0.09, -d + 0.71, seam)
    f.box(x - 0.75, h - 0.09, -d - 0.77, x + 0.75, h, -d + 0.77, 0xb5aca0, 5)
  }
}

export function draw(m, { ring, fit }) {
  const [a, b, , d] = ring, f = rowFrame(m, a, b, grade)
  const at = (x, depth) => [a[0] + ((b[0] - a[0]) * x + (b[1] - a[1]) * depth) / f.length,
    a[1] + ((b[1] - a[1]) * x - (b[0] - a[0]) * depth) / f.length]
  const left = at(1.18, 4.135), right = at(4.01, 1.305)
  wing(m, a, b, right, 4.01, 3.12, fit.crown, false)
  wing(m, a, d, left, 4.135, 3.01, fit.crown, true)
  doors(rowFrame(m, left, right, grade))
  canopy(f)
  roof(m, f, ring, fit)
  planting(f, 4.97, 96)
  const west = rowFrame(m, d, a, grade)
  planting(west, west.length - 12.58, 60)
}
