import earcut from 'earcut'
import { Batch } from './tiles.js'
import { TILE } from './geo.js'

// © OpenStreetMap contributors, 14/4823/6160. The construction scene
// illustrates the project, not its progress on a particular day.
const site = [
  [2859, 443],
  [2833, 502],
  [2835, 503],
  [2828, 521],
  [2704, 486],
  [2686, 478],
  [2634, 445],
  [2678, 354],
  [2733, 371],
  [2753, 380],
]
const seven = [
  [2510, 178],
  [2536, 39],
  [2636, 98],
  [2609, 236],
]
const point = ([x, z]) => [((x - 4096) * TILE) / 4096, (z * TILE) / 4096]
const steel = 0x838e97,
  dark = 0x394453,
  stone = 0xbdb7ab,
  gold = 0xe49932,
  glass = 0x527085

function shell(m, points, y, color, build) {
  const path = points.map(point)
  for (const i of earcut(path.flat())) m.indices.push(m.vertex(path[i][0], y, path[i][1], color))
  path.forEach(([x, z], i) => {
    const [X, Z] = path[(i + 1) % path.length],
      length = Math.hypot(X - x, Z - z),
      dx = (X - x) / length,
      dz = (Z - z) / length
    const v = (a, b, d, c, kind) =>
      m.vertex(x + dx * a + dz * d, b, z + dz * a - dx * d, c, 0.87 + 0.11 * dz - 0.12 * dx, kind)
    const face = (u, U, l, h, d, c, kind = 0) =>
      m.quad(v(u, l, d, c, kind), v(U, l, d, c, kind), v(U, h, d, c, kind), v(u, h, d, c, kind))
    build(face, length, i)
  })
}

export function sevenWTC() {
  const m = new Batch()
  shell(m, seven, 228, steel, (f, w, i) => {
    const south = i === 3
    f(0, w, -2, 228, 0, glass)
    f(0, w, -0.68, 32, 0.03, dark)
    // Pleated stainless screen encloses the substation above the lobby.
    for (let k = 0; k < 90; k++) {
      const x = (k * w) / 90
      f(x, x + (w / 90) * 0.84, south ? 10 : 0.05, 32, 0.08, k % 2 ? steel : 0xb0bdc3)
    }
    if (south) {
      f(0, w, -0.68, 10, 0.055, 0x426177)
      for (let j = 0; j <= 24; j++) f((j * w) / 24 - 0.06, (j * w) / 24 + 0.06, -0.68, 10, 0.14, steel)
      for (let j = 0; j < 4; j++) {
        const a = 16 + j * 5
        f(a, a + 4, -0.68, 4, 0.19, dark)
        f(a + 0.12, a + 3.88, -0.59, 3.75, 0.2, 0x729598, 9)
        f(a + 1.92, a + 2.08, -0.68, 3.8, 0.22, steel)
      }
      f(14, 38, 4, 4.45, 0.44, stone)
      f(14, 38, 4.09, 4.2, 0.45, 0xffe5b5, 9)
    }
    const n = Math.round(w / 2.55),
      step = w / n
    for (let j = 0; j < 44; j++) {
      const h = 32 + j * 4.4
      f(0, w, h, h + 0.94, 0.035, 0x7d9aaa)
      for (let k = 0; k < n; k += 2) {
        const lit = (j * 29 + k * 13 + i) % 11 < 2
        f(
          k * step,
          Math.min(w, (k + 2) * step),
          h + 0.99,
          h + 4.36,
          0.045,
          lit ? 0x8399a4 : (k + j) % 3 ? 0x587789 : 0x618393,
          lit ? 9 : 0,
        )
      }
    }
    for (let j = 0; j <= n; j++) f(j * step - 0.049, j * step + 0.049, 32, 227, 0.09, 0x9cadb8)
    f(0, w, 226, 228, 0.11, steel)
  })
  return m.pack()
}

export function twoWTC() {
  const m = new Batch()
  shell(m, site, -0.74, 0x958b79, (f, w, i) => {
    f(0, w, -2, 3, 0, 0x24475d)
    f(0, w, 2.84, 3.03, 0.022, steel)
    for (let d = 1; d < w; d += 2.5) f(d - 0.04, d + 0.04, -0.74, 2.9, 0.04, 0x526e80)
    if (i === 6 || i === 9) {
      f(6, 17, -0.74, 3.1, 0.1, dark)
      for (let d = 6; d < 17; d += 0.55) f(d, d + 0.17, 0.16, 0.63, 0.15, gold)
    }
  })
  function box(x, z, w, d, y, h, c, kind = 0) {
    const p = [
      [x - w / 2, z - d / 2],
      [x + w / 2, z - d / 2],
      [x + w / 2, z + d / 2],
      [x - w / 2, z + d / 2],
    ]
    const a = p.map(([x, z]) => m.vertex(x, y, z, c, 0.69, kind)),
      b = p.map(([x, z]) => m.vertex(x, h, z, c, 1, kind))
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4
      m.quad(a[j], a[k], b[k], b[j])
    }
    m.quad(...b)
    m.quad(...a)
  }
  // Lift cores, formwork, protruding vertical bars and exposed steel bays.
  for (let j = 0; j < 2; j++) {
    const x = -616 + j * 10,
      h = j ? 16 : 13
    box(x, 193, 9, 14, -1, h, stone)
    box(x, 193, 9.4, 14.4, h - 3, h - 0.3, gold)
    for (let k = -4; k <= 4; k++)
      for (let side of [-1, 1]) box(x + k, 193 + side * 6, 0.08, 0.08, h, h + 1.4, dark)
  }
  for (let j = 0; j <= 4; j++)
    for (let k = 0; k < 4; k++) {
      const x = -627 + j * 9,
        z = 183 + k * 9
      box(x, z, 0.5, 0.5, -1, 8.9, steel)
      for (let h of [3.3, 7.4]) {
        if (j < 4) box(x + 4.5, z, 8.5, 0.35, h, h + 0.51, dark)
        if (k < 3) box(x, z + 4.5, 0.36, 8.5, h, h + 0.55, steel)
      }
    }
  for (let i = 0; i < 6; i++) box(-642 + i * 1.2, 198, 1, 12, -1, 1.25, 0x905539)
  // Tower crane with lattice diagonals, visible hook, cab and counterweights.
  const x = -588,
    z = 204
  const beam = (a, b, y, h, w, c) => {
    for (const t of [-1, 1]) {
      const v = (u, v) => m.vertex(x + u, v, z + t, c)
      m.quad(v(a - w, y), v(a + w, y), v(b + w, h), v(b - w, h))
    }
  }
  for (let i of [-1, 1]) for (let k of [-1, 1]) box(x + i, z + k, 0.2, 0.2, -1, 48, gold)
  for (let i = 0; i < 16; i++) {
    box(x, z, 2.1, 2.1, i * 3, i * 3 + 0.12, 0xd27e28)
    beam(i % 2 ? 1 : -1, i % 2 ? -1 : 1, i * 3, i * 3 + 3, 0.095, gold)
  }
  box(x, z, 3, 3, 48, 49, dark)
  box(x - 2, z, 1.6, 2.4, 48.35, 51, glass)
  box(x - 16, z, 58, 2, 49.1, 49.46, gold)
  box(x - 16, z, 58, 1.95, 51.2, 51.4, gold)
  for (let j = -45; j < 13; j += 2)
    beam(j, j + 2, j % 4 === -1 ? 51.2 : 49.46, j % 4 === -1 ? 49.46 : 51.2, 0.13, gold)
  box(x + 10, z, 5, 2.25, 47, 49, stone)
  box(x, z, 0.65, 0.65, 51, 58, gold)
  beam(0, -33, 57.9, 51.4, 0.22, dark)
  beam(0, 12, 57.9, 51.4, 0.15, dark)
  box(x - 28, z, 0.085, 0.085, 23, 49, dark)
  box(x - 28, z, 0.88, 0.6, 22, 23, gold)
  box(x, z, 0.43, 0.43, 58, 58.48, 0xff6851, 9)
  return m.pack()
}
