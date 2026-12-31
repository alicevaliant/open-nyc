import earcut from 'earcut'
import { archHead } from '../../kit/arches.js'
import { trimBands } from '../../kit/trim.js'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'

const grade = -0.9
const masonry = 0x8c7767, stone = 0xb6a394, trim = 0xddd2bd, shadow = 0x574c48
const roof = 0x59575a, metal = 0x373739, glass = 0x4b6282
const tau = Math.PI * 2

function arc({ face }, x, y, z, inner, outer, color, sweep = tau, n = 24) {
  const pt = (a, r) => [x + r * Math.cos(a), y + r * Math.sin(a), z]
  for (let i = 0; i < n; i++) {
    const a = sweep * i / n, b = sweep * (i + 1) / n
    const wedge = [pt(a, inner), pt(a, outer), pt(b, outer)]
    if (inner) wedge.push(pt(b, inner))
    face(wedge, color)
  }
}

function bar({ face }, x, y, u, v, z, halfWidth, color) {
  const d = Math.hypot(u - x, v - y), a = (v - y) * halfWidth / d, b = (x - u) * halfWidth / d
  face([[x + a, y + b, z], [u + a, v + b, z], [u - a, v - b, z], [x - a, y - b, z]], color)
}


// Preserve the slight skew of the nave behind the porch. The ridge tracks
// the centre of the long side walls rather than the shorter porch edge.
function nave(m, ring) {
  const frame = (i, j) => rowFrame(m, ring[i], ring[j], grade)
  const f = frame(13, 3), back = frame(4, 12)
  const eave = 10.94, ridge = 17, unit = TILE / 4096
  for (const wall of [f, frame(3, 4), back, frame(12, 13)]) {
    panel(wall, 0, -1.2, wall.length, eave, 0, masonry)
    wall.box(-0.06, eave - 0.24, -0.025, wall.length + 0.06, eave, 0.22, trim)
    wall.box(-0.09, eave - 0.07, -0.04, wall.length + 0.09, eave + 0.11, 0.28, roof)
  }
  for (const wall of [f, back]) {
    const w = wall.length
    wall.face([[0, eave, 0], [w, eave, 0], [w / 2, ridge, 0]], masonry)
  }
  const vertex = ([x, z], y, light) => m.vertex(x * unit, y + grade, z * unit, roof, light, 5)
  const mid = (i, j) => ring[i].map((v, k) => (v + ring[j][k]) / 2)
  for (const [i, j, light] of [[13, 12, 0.86], [3, 4, 1.03]]) {
    m.quad(vertex(ring[i], eave, light), vertex(mid(13, 3), ridge, light),
      vertex(mid(12, 4), ridge, light), vertex(ring[j], eave, light))
  }
  // The irregular rear range reads as a lower roof; no rear photo.
  const wing = ring.slice(4, 13)
  for (let i = 4; i < 12; i++) {
    const wall = frame(i, i + 1)
    panel(wall, 0, -1.2, wall.length, 13.1, 0, masonry)
  }
  panel(back, 0, eave, back.length, 13.1, -0.025, masonry)
  const top = wing.map(p => vertex(p, 13.1, 1))
  m.indices.push(...earcut(wing.flat()).map(i => top[i]))
  return f
}

function pediment(f) {
  const { length: w, box } = f, mid = w / 2 - 0.13
  // Broken stone courses, limited to the exposed part of the gable.
  const chips = [0xa08f82, 0x856f66, 0xb19780, 0x6e5f56, 0x897d77]
  for (let i = 0; i < 22; i++) {
    const y = 11.08 + 0.23 * i, left = 0.64 + i * 0.39
    for (let j = 0, l = left; l < w - left - 0.18; j++) {
      const r = Math.min(l + 0.33 + (j * 7 + i * 3) % 11 * 0.053, w - left)
      panel(f, l, y, r, y + 0.205, 0.031, chips[(i + j * 3) % 5])
      l = r + 0.024
    }
  }
  for (const side of [0, w]) {
    for (const [dy, width, c] of [[0, 0.14, roof], [-0.23, 0.17, trim], [-0.46, 0.08, shadow], [-0.6, 0.08, trim]]) {
      bar(f, side, 10.94 + dy, mid, 17 + dy, 0.24, width, c)
    }
  }
  box(-0.2, 10.05, 0.01, w + 0.2, 10.7, 0.15, trim)
  box(-0.16, 9.91, 0, w + 0.16, 10.07, 0.21, stone)
  for (const x of [0.68, 1.42, 5.9, 8.03, w - 8.03, w - 5.9, w - 1.42, w - 0.68]) {
    box(x - 0.18, 9.77, 0.02, x + 0.18, 10.59, 0.31, trim)
    box(x - 0.25, 10.47, 0.1, x + 0.25, 10.69, 0.38, stone)
  }
  arc(f, mid, 12.48, 0.08, 0, 1, glass)
  arc(f, mid, 12.48, 0.12, 0.75, 1.01, trim)
  arc(f, mid, 12.48, 0.16, 0.71, 0.79, shadow)
  for (const r of [0.23, 0.56]) arc(f, mid, 12.48, 0.14, r, r + 0.036, stone)
  for (let i = 0; i < 10; i++) {
    const a = i * tau / 10, c = Math.cos(a), s = Math.sin(a)
    bar(f, mid + 0.24 * c, 12.48 + 0.24 * s, mid + 0.75 * c, 12.48 + 0.75 * s, 0.15, 0.018, stone)
  }
}

function entry(f) {
  for (const x of [3.64, f.length / 2, f.length - 3.64]) {
    const middle = x === f.length / 2, { box } = f
    panel(f, x - 0.75, 6.66, x + 0.75, 8.37, 0.05, glass, 9.375)
    arc(f, x, 8.37, 0.05, 0, 0.77, glass, Math.PI)
    arc(f, x, 8.37, 0.07, 0.74, 0.98, trim, Math.PI)
    for (let i = 1; i < 6; i++) {
      const t = Math.PI * i / 6
      bar(f, x, 8.37, x + 0.75 * Math.cos(t), 8.37 + 0.75 * Math.sin(t), 0.09, 0.025, stone)
    }
    box(x - 0.02, 6.65, 0.05, x + 0.02, 8.37, 0.105, trim)
    const r = middle ? 1.04 : 0.78
    panel(f, x - r, 0.65, x + r, 3.86, 0.064, middle ? 0x8f7961 : 0x665545)
    for (const side of [-1, 1]) {
      const p = x + side * 0.86, u = x + side * (r + 0.15)
      box(p - 0.12, 6.64, 0, p + 0.12, 8.37, 0.137, trim)
      box(u - 0.16, 0.65, 0, u + 0.16, 3.88, 0.19, stone)
      if (middle) {
        // Two columns of panels on each leaf; short rows frame the tall ones.
        for (const dx of [0.25, 0.7]) {
          const k = x + side * dx
          for (const [y, h] of [[1, 0.27], [1.38, 0.68], [2.17, 0.27], [2.55, 0.68], [3.34, 0.27]]) {
            box(k - 0.16, y, 0.05, k + 0.16, y + h, 0.1, 0xb29b7c)
          }
        }
      } else {
        for (const dy of [0.91, 2.15, 3.36]) {
          const k = x + side * r / 2, h = dy === 3.36 ? 0.35 : 1.07
          box(k - 0.36 * r, dy, 0.06, k + 0.36 * r, dy + h, 0.1, 0x917963)
        }
      }
    }
    if (middle) {
      box(x - 0.04, 0.75, 0.04, x + 0.04, 3.86, 0.13, shadow)
      arc(f, x, 3.86, 0.05, 0, r, 0x554937, Math.PI)
      arc(f, x, 3.86, 0.08, r, r + 0.31, stone, Math.PI)
      for (const dx of [-0.7, 0, 0.7]) bar(f, x, 3.86, x + dx, 4.88 - Math.abs(dx) * 0.39, 0.1, 0.03, trim)
    } else box(x - r - 0.43, 3.84, 0, x + r + 0.43, 4.63, 0.32, stone)
  }
}

function taper(f, x, z, y, r, h, top, color) {
  function point(i, radius, t) {
    const a = tau * i / 12
    return [x + radius * Math.cos(a), t, z + radius * Math.sin(a)]
  }
  for (let i = 0; i < 12; i++) {
    f.face([point(i, r, y), point(i + 1, r, y), point(i + 1, top, h), point(i, top, h)],
      color, 0, 0.87 + 0.18 * Math.cos(tau * i / 12))
  }
}

function porch(f) {
  const { length: w, box } = f
  box(0, -1.2, -4, w, 0.68, 0.05, shadow)
  box(-0.09, 0.61, -4, w + 0.09, 0.75, 0.14, stone)
  for (let i = 0; i < 4; i++) {
    const h = 0.15 * (i + 1), z = 1.46 - 0.32 * i
    box(7.35, -0.15, 0.04, 10.35, h, z, masonry)
    box(7.33, h - 0.035, z - 0.28, 10.37, h + 0.01, z + 0.03, trim)
  }
  box(-0.05, 5.15, -4, w + 0.05, 6.07, 0.1, stone)
  box(-0.1, 5.19, -4, w + 0.1, 5.34, 0.23, trim)
  box(-0.17, 5.83, -4, w + 0.17, 6.1, 0.28, trim)
  box(-0.08, 6.79, -0.12, w + 0.08, 6.92, 0.15, trim)
  for (let i = 1; i < 89; i++) {
    const x = i * w / 89
    const p = (y, a) => [[x - a, y, 0.04], [x + a, y, 0.04]]
    f.face([...p(6.1, 0.067), ...p(6.52, 0.033).reverse()], trim)
    f.face([...p(6.52, 0.033), ...p(6.79, 0.081).reverse()], trim)
  }
  for (const x of [0.28, 0.91, 4.77, 6.62, w - 6.79, w - 4.93, w - 0.91, w - 0.28]) {
    box(x - 0.24, 6.1, -0.23, x + 0.24, 6.98, 0.22, trim)
    panel(f, x - 0.16, 6.25, x + 0.16, 6.84, 0.23, stone)
    box(x - 0.27, 0.75, -0.46, x + 0.27, 1.06, 0.08, stone)
    taper(f, x, -0.19, 1.06, 0.23, 4.88, 0.176, trim)
    taper(f, x, -0.19, 4.88, 0.18, 5.04, 0.26, stone)
    box(x - 0.28, 5.04, -0.47, x + 0.28, 5.18, 0.09, trim)
  }
  // The fascia breaks forward with the four paired shafts. The two
  // broader breaks carry keyed arches around the inset coloured lights.
  for (const [x, radius] of [[0.595, 0.61], [5.695, 1.14], [w - 5.86, 1.14], [w - 0.595, 0.61]]) {
    trimBands(f, x - radius, x + radius, [
      [5.13, 5.82, 0, -0.03, 0.26, stone],
      [5.16, 5.29, 0.045, 0.11, 0.36, trim],
      [5.43, 5.5, 0.03, 0.19, 0.32, trim],
      [5.8, 6.02, 0.15, 0.15, 0.45, trim],
      [6.02, 6.14, 0.21, 0.16, 0.5, stone],
    ])
  }
  colouredLight(f, 5.695, true)
  colouredLight(f, w - 5.86, false)

  // Two square ceiling lights flank a lower, narrow pendant.
  for (const [x, r, y, h] of [[3.05, 0.2, 4.73, 5.1], [9.1, 0.12, 3.58, 4.21], [w - 3.05, 0.2, 4.73, 5.1]]) {
    const hanging = h < 5
    if (hanging) box(x - 0.03, h, -1.86, x + 0.03, 5.16, -1.8, metal)
    box(x - r, y, -1.83 - r, x + r, h, -1.83 + r, hanging ? 0xf8bd6f : 0xf5e5bd)
    for (const t of [y, h]) box(x - r - 0.04, t - 0.05, -1.87 - r, x + r + 0.04, t + 0.06, -1.79 + r, metal)
  }
}

function colouredLight(f, x, left) {
  const { box, face } = f, spring = 4.16
  const field = left ? 0x77bdb4 : 0xe09475, border = 0x426d99
  panel(f, x - 0.55, 1.01, x + 0.55, spring, -0.19, border)
  panel(f, x - 0.46, 1.08, x + 0.46, spring, -0.17, field)
  archHead(f, { x, spring, radius: 0.46, segments: 12 }, ({ fan, band }) => {
    fan(-0.17, field)
    band(0, -0.17, 0.09, -0.19, border)
    band(0.09, -0.19, 0.09, -0.04, metal)
    band(0.09, -0.04, 0.18, -0.04, trim)
    band(0.18, -0.04, 0.22, 0.035, stone)
    band(0.22, 0.035, 0.29, 0.035, trim)
    band(0.29, 0.035, 0.29, -0.26, stone)
  })
  box(x - 0.1, 4.72, -0.15, x + 0.1, 5.15, 0.1, stone)
  for (const side of [-1, 1]) {
    const u = x + side * 0.66
    box(u - 0.11, 1, -0.26, u + 0.11, spring, -0.04, trim)
    box(u - 0.16, spring - 0.11, -0.29, u + 0.16, spring, 0.055, stone)
  }

  // Abstract the foliage to panes along a stem. Two green heads at
  // different levels on the left; one yellow head on the right.
  bar(f, x, 1.12, x, 3.98, -0.14, 0.035, metal)
  for (let i = 0; i < 6; i++) {
    const dx = i % 2 ? 0.43 : -0.43, y = 1.12 + i * 0.43
    face([[x, y, -0.13], [x + dx, y + 0.44, -0.13], [x + dx, y + 0.89, -0.13],
      [x, y + 0.57, -0.13]], i % 3 === 1 ? 0xffbe71 : 0x398966)
    bar(f, x, y, x + dx, y + 0.44, -0.115, 0.028, metal)
  }
  for (const y of left ? [3.99, 2.95] : [3.99]) {
    const u = x + (left ? -0.11 : 0), color = left ? 0x96d653 : 0xf2ce4c
    arc(f, u, y, -0.1, 0, 0.35, metal, tau, 12)
    for (let i = 0; i < 6; i++) {
      const a = i * tau / 6
      const point = (t, r) => [u + r * Math.cos(t), y + r * Math.sin(t), -0.08]
      face([point(a, 0.04), point(a - 0.51, 0.23), point(a, 0.33), point(a + 0.51, 0.23)], color)
    }
    arc(f, u, y, -0.06, 0, 0.12, 0xffeaad, tau, 8)
  }
}

function tower(f) {
  const { box } = f, x = 9.1, z = -7
  function square(r, y, h, c) {
    box(x - r, y, z - r, x + r, h, z + r, c)
  }
  square(3.02, 13, 16.74, masonry)
  square(2.87, 16.74, 17.56, stone)
  for (const [y, r, h, width] of [[17.56, 2.46, 22.95, 0.45], [23.48, 1.84, 28.25, 0.32]]) {
    square(r, y, h - 0.26, stone)
    square(r + 0.1, h - 0.78, h - 0.42, trim)
    square(r + 0.31, h - 0.42, h, masonry)
    square(r + 0.39, h, h + 0.14, shadow)
    const front = z + r
    panel(f, x - width, y + 0.25, x + width, h - 2.02, front + 0.04, metal)
    for (let j = 0; j < 13; j++) {
      const t = y + 0.28 + j * (h - 2.42 - y) / 13
      box(x - width, t, front + 0.04, x + width, t + 0.063, front + 0.14, roof)
    }
    box(x - width - 0.42, h - 2.04, front, x + width + 0.42, h - 1.8, front + 0.26, shadow)
    for (const side of [-1, 1]) {
      const a = x + side * (width + 0.15), b = x + side * (r - 0.21)
      box(a - 0.15, y + 0.21, front, a + 0.15, h - 2.04, front + 0.17, trim)
      box(b - 0.27, y, front, b + 0.27, h - 0.76, front + 0.13, stone)
    }
  }
  square(2.13, 23.09, 23.52, stone)
  for (const dx of [-1.93, 1.93]) bar(f, x, 23.55, x + dx, 23.1, z + 2.28, 0.067, shadow)
  square(1.55, 28.39, 31.35, stone)
  square(1.79, 31.35, 31.59, shadow)
  arc(f, x, 29.77, z + 1.59, 0, 0.9, 0xeeeae4)
  arc(f, x, 29.77, z + 1.61, 0.85, 0.95, metal)
  for (let j = 0; j < 12; j++) {
    const a = tau * j / 12, c = Math.cos(a), s = Math.sin(a)
    bar(f, x + 0.7 * c, 29.77 + 0.7 * s, x + 0.83 * c, 29.77 + 0.83 * s, z + 1.63, 0.03, metal)
  }
  bar(f, x, 29.28, x + 0.065, 30.47, z + 1.62, 0.039, metal)
  taper(f, x, z, 31.59, 1.13, 41.5, 0.13, 0xc4a793)
  square(0.15, 41.41, 41.67, metal)
  square(0.043, 41.67, 43.6, metal)
  box(x - 0.72, 42.68, z - 0.05, x + 0.72, 42.76, z + 0.05, metal)
}

export function draw(m, { ring }) {
  const front = rowFrame(m, ring[0], ring[1], grade)
  const wall = nave(m, ring)
  pediment(wall)
  entry(wall)
  porch(front)
  tower(front)
}
