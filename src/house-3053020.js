import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const brick = 0xa65140, red = 0x894338, stone = 0xb2947c, pale = 0xdbc9b5
const dark = 0x483b37, sash = 0xdcd5c7, slate = 0x455364, iron = 0x323d46

function envelope(f, ring) {
  const { face, length } = f
  const [[x, z], [X, Z]] = ring
  const scale = (TILE / 4096) ** 2 / length
  const plan = ring.map(([a, b]) => [
    ((a - x) * (X - x) + (b - z) * (Z - z)) * scale,
    ((b - z) * (X - x) - (a - x) * (Z - z)) * scale,
  ])
  const at = (i, h) => [plan[i][0], h, plan[i][1]]
  for (let i = 0; i < plan.length; i++) {
    const j = (i + 1) % plan.length
    face([at(i, -1.32), at(j, -1.32), at(j, 19), at(i, 19)], brick, 0.25, i === 0 ? 1 : 0.83)
  }
  const ids = earcut(plan.flat())
  for (let i = 0; i < ids.length; i += 3) face(ids.slice(i, i + 3).map((p) => at(p, 19)), slate)

  // The low transverse roof intersects the long ridge running back up the lot.
  function roof(base, ridge, end = slate) {
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      const p = [base[i], base[j], ridge[j]]
      if (ridge[i] !== ridge[j]) p.push(ridge[i])
      face(p, i === 0 ? end : slate, 0, [1.12, 0.81, 0.96, 1][i])
    }
  }
  function hip(l, r, d, D, a, b, front, back, h, end) {
    const base = [[l, 19, -d], [r, 19, -d], [r, 19, -D], [l, 19, -D]]
    const top = (q) => [[a, h, -q], [b, h, -q]]
    const ridge = [...top(front), ...top(back).reverse()]
    roof(base, ridge, end)
    face(ridge, slate)
  }
  const left = [-0.1, 21.28, -6.42], right = [24.48, 21.28, -6.42]
  roof([[-0.1, 19, 0.29], [24.48, 19, 0.29], [24.48, 19, -11.95], [-0.1, 19, -11.95]],
    [left, right, right, left])
  hip(2.5, 22.85, 6, 47.35, 12.65, 12.75, 6, 38, 22.45)
  hip(-8.73, 0.23, -2.37, 13, -4.68, -4.17, 2.5, 8.5, 26.24)
  hip(24.12, 33.62, -2.99, 11.95, 28.3, 29.1, 2, 7.5, 26.37)
  hip(32.28, 43.57, 1.29, 29, 37.55, 38.28, 7, 24.6, 26.14)
  hip(0, 25.28, 29.7, 37.84, 5, 18, 34.1, 34.65, 26.02)
}

function belfry({ face, box }) {
  const cx = 12.2, cz = -3.1
  function rim(y, h, r) { box(cx - r, y, cz - r, cx + r, h, cz + r, iron) }
  function square(h, r) {
    return [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [cx + a * r, h, cz + b * r])
  }
  function slope(y, Y, r, R) {
    const a = square(y, r), b = square(Y, R)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      face(R ? [a[i], a[j], b[j], b[i]] : [a[i], a[j], b[i]], slate, 0, [1.32, 0.95, 1.11, 0.71][i])
    }
  }
  rim(22.39, 22.8, 3.94)
  slope(22.8, 28.26, 3.77, 1.66)
  rim(28.11, 28.34, 2.06)
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      const x = cx + s * 1.52, z = cz + t * 1.52
      box(x - 0.22, 28.3, z - 0.22, x + 0.22, 31.25, z + 0.22, slate)
    }
    for (const t of [-0.45, 0.45]) {
      box(cx + t - 0.115, 28.3, cz + s * 1.57 - 0.15, cx + t + 0.115, 31.25, cz + s * 1.57 + 0.15, iron)
      box(cx + s * 1.57 - 0.15, 28.3, cz + t - 0.115, cx + s * 1.57 + 0.15, 31.25, cz + t + 0.115, iron)
    }
  }
  rim(31, 31.31, 1.78)
  rim(31.31, 31.5, 2.03)
  slope(31.5, 39.92, 1.86, 0)
}

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Ten radial voussoirs and a shallow fan over each lower sash.
function light(f, x, b, t, z, rise, w = 0.68) {
  const { box, face } = f
  const l = x - w, r = x + w, y = t - rise
  panel(f, l - 0.06, b, r + 0.06, y, z + 0.035, dark)
  panel(f, l, b, r, y, z + 0.06, 0x354554, 9.375)
  for (const i of [1, 2, 3]) {
    const a = b + ((y - b) * i) / 4
    panel(f, l, a, r, a + 0.043, z + 0.084, sash)
  }
  for (const a of [l - 0.02, r - 0.026]) panel(f, a, b, a + 0.046, y, z + 0.087, sash)
  box(l - 0.13, b - 0.18, z - 0.05, r + 0.13, b, z + 0.23, stone)
  if (!rise) {
    box(l - 0.14, y, z, r + 0.14, y + 0.22, z + 0.18, stone)
    box(l - 0.22, y + 0.22, z, r + 0.22, y + 0.34, z + 0.27, pale)
    return
  }
  function arc(i, offset, depth) {
    const a = (i * Math.PI) / 10
    return [x + (w + offset) * Math.cos(a), y + (rise + offset) * Math.sin(a), z + depth]
  }
  for (let i = 0; i < 10; i++) {
    face([[x, y, z + 0.06], arc(i, 0, 0.06), arc(i + 1, 0, 0.06)], 0x354554, 9.375)
    const a = arc(i, 0, 0.2), b = arc(i + 1, 0, 0.2)
    face([a, b, arc(i + 1, 0.28, 0.2), arc(i, 0.28, 0.2)], i % 2 ? stone : 0x977864)
    face([a, b, arc(i + 1, 0, 0.04), arc(i, 0, 0.04)], dark)
    face([arc(i, 0.28, 0), arc(i + 1, 0.28, 0), arc(i + 1, 0.28, 0.2), arc(i, 0.28, 0.2)], stone)
  }
  box(x - 0.12, t - 0.04, z, x + 0.12, t + 0.42, z + 0.26, pale)
  panel(f, l, y - 0.035, r, y + 0.025, z + 0.1, sash)
}

function portico(f) {
  const { box, face } = f
  const brown = 0x8c715e
  box(9.06, 0, -6.4, 15.31, 22.51, 0.8, brick)
  for (const x of [9.06, 14.91]) box(x, 7.5, 0.79, x + 0.4, 22.53, 0.98, red)
  for (let i = 0; i < 18; i++) {
    const y = i * 0.407
    box(9.03, y, 0.73, 15.34, y + 0.381, 0.96, brown)
  }
  for (let i = 0; i < 8; i++) box(10.3, -0.26, 0.87, 14.08, 1.32 - i * 0.165, 2.36 + i * 0.29, stone)
  panel(f, 10.76, 1.31, 13.61, 6.55, 0.994, dark)
  for (const x of [10.88, 12.23]) {
    panel(f, x, 1.33, x + 1.26, 5.2, 1.02, 0x242830)
    panel(f, x, 5.27, x + 1.26, 6.31, 1.02, 0x25323e, 9.375)
  }
  for (const x of [10.17, 14.21]) {
    box(x - 0.44, -0.18, 0.9, x + 0.44, 1.62, 2.55, brown)
    for (const [y, Y, radius] of [[1.6, 1.84, 0.44], [1.84, 6.7, 0.322], [6.7, 6.96, 0.4], [6.96, 7.22, 0.48]]) {
      const at = (i, h) => [x + radius * Math.cos(i * Math.PI / 6), h, 2.07 + radius * Math.sin(i * Math.PI / 6)]
      for (let i = 0; i < 12; i++) face([at(i, y), at(i + 1, y), at(i + 1, Y), at(i, Y)], stone, 0, 0.87 + 0.21 * Math.cos(i * Math.PI / 6))
      box(x - radius, Y - 0.09, 2.07 - radius, x + radius, Y, 2.07 + radius, brown)
    }
    box(x - 0.28, 7.88, 1.99, x + 0.28, 9.26, 2.52, stone)
  }
  box(9.56, 7.21, 0.68, 14.82, 7.88, 2.59, brown)
  box(9.46, 7.87, 0.7, 14.93, 8.04, 2.67, stone)
  for (let i = 0; i <= 10; i++) box(10.4 + i * 0.34, 8, 2.26, 10.56 + i * 0.34, 8.75, 2.5, brown)
  box(9.88, 8.7, 2.16, 14.5, 8.84, 2.56, stone)
  for (const x of [11.42, 12.89]) {
    light(f, x, 9.06, 11.55, 0.81, 0.61, 0.56)
    light(f, x, 13.94, 17.29, 0.81, 0, 0.55)
  }
  box(10.49, 12.09, 0.7, 13.89, 13.39, 1.11, brown)
  box(10.33, 13.32, 0.69, 14.05, 13.62, 1.28, stone)
  for (const x of [10.56, 12.06, 13.56]) box(x, 9.16, 0.77, x + 0.2, 12.2, 1.05, stone)
  for (let i = 0; i < 13; i++) box(9.17 + 0.49 * i, 21.92, 0.78, 9.36 + 0.49 * i, 22.47, 1.08, iron)
  panel(f, 10.16, 19.34, 14.23, 20.16, 0.84, pale)
  for (let i = 0; i < 8; i++) {
    const x = 10.43 + i * 0.5
    face([[x - 0.21, 19.75, 0.87], [x, 19.47, 0.87], [x + 0.21, 19.75, 0.87], [x, 20.03, 0.87]], stone)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  envelope(f, spec.ring)
  const { box, face } = f
  for (const [l, r, z, xs] of [[0, 24.33, 0, [1.25, 3.83, 6.47, 17.52, 20.29, 22.94]],
    [-8.57, 0.06, 2.34, [-6.36, -4.18, -2]], [24.33, 33.46, 2.96, [26.88, 28.9, 30.92]]]) {
    box(l, -0.6, z - 0.28, r, 2.05, z + 0.09, 0x796655)
    for (const [y, h, color] of [[2.04, 2.27, pale], [7.63, 7.89, stone], [18.45, 18.93, iron], [18.91, 19.12, slate]]) {
      box(l, y, z - 0.32, r, h, z + (h > 19 ? 0.48 : 0.26), color)
    }
    for (const x of xs) {
      panel(f, x - 0.62, 0.61, x + 0.62, 1.84, z + 0.12, dark)
      for (const a of [x - 0.55, x + 0.04]) {
        panel(f, a, 0.76, a + 0.51, 1.73, z + 0.15, 0x3d4147, 9.375)
      }
      light(f, x, 3.32, 6.75, z, 0.72)
      light(f, x, 8.04, 11.73, z, 0.33)
      light(f, x, 13.6, 16.52, z, 0)
    }
    if (!z) continue
    const x = xs[1]
    // The south peak is visible; the north peak repeats its trim by inference.
    face([[x - 2.38, 19, z + 0.08], [x + 2.38, 19, z + 0.08], [x, 23.44, z + 0.08]], red)
    for (const s of [-1, 1]) {
      face([[x, 23.44, z + 0.1], [x + 2.58 * s, 19, z + 0.1], [x + 2.24 * s, 19, z + 0.1], [x, 22.8, z + 0.1]], pale)
      face([[x, 23.44, z + 0.08], [x + 2.38 * s, 19, z + 0.08], [x + 2.38 * s, 19, z - 5], [x, 23.44, z - 5]], slate)
      light(f, x + 0.51 * s, 19.06, 20.95, z + 0.11, 0.4, 0.34)
    }
  }
  portico(f)
  belfry(f)
}
