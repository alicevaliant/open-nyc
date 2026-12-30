import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'
import { bars } from '../../kit/bars.js'
import { corniceBands } from '../../kit/cornice.js'
import { trimBands } from '../../kit/trim.js'

const brick = 0xc9a679, sand = 0xc9b79c, light = 0xe2cfb2, relief = 0x9d8975
const iron = 0x282225, wood = 0x362928, glass = 0x42424a

export function draw(batch, spec) {
  const [a, b] = spec.ring, f = rowFrame(batch, a, b, -0.68)
  const { box, face, length: w } = f
  const { openings, roof: [height, slope] } = spec.fit
  const unit = TILE / 4096
  const u = (b[0] - a[0]) * unit / w, v = (b[1] - a[1]) * unit / w
  const roof = spec.ring.map(([x, z]) => {
    const d = ((x - a[0]) * v - (z - a[1]) * u) * unit
    return [((x - a[0]) * u + (z - a[1]) * v) * unit, height + d * slope, -d]
  })
  face(roof, 0x786d61)
  for (let i = 1; i < 4; i++) {
    const p = roof[i], q = roof[(i + 1) % 4]
    face([p, q, [q[0], -0.6, q[2]], [p[0], -0.6, p[2]]], 0xad865f, 0, 0.87)
  }
  function panel(l, y, r, h, z, color, kind = 0) {
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  }
  // Individual radiating stones. The medallion and fanlight use the same arc.
  function arc(x, y, inner, outer, z, count, color, start = 0, sweep = Math.PI) {
    const at = (r, i) => {
      const t = start + i * sweep / count
      return [x + Math.cos(t) * r, y + Math.sin(t) * r, z]
    }
    for (let i = 0; i < count; i++) {
      face([at(inner, i), at(outer, i), at(outer, i + 1), at(inner, i + 1)], i % 2 ? color : relief)
    }
  }
  const basement = [3.18, -0.22, 4.4, 1.17]
  const holes = [...openings, basement]
  const wall = [[0, -0.6], [w, -0.6], [w, height], [0, height]], cuts = []
  for (const [l, y, r, h] of holes) {
    cuts.push(wall.length)
    wall.push([l, y], [l, h], [r, h], [r, y])
  }
  const triangles = earcut(wall.flat(), cuts)
  for (let i = 0; i < triangles.length; i += 3) {
    face(triangles.slice(i, i + 3).map(j => [...wall[j], 0]), brick)
  }
  // Low contrast horizontal bed joints stop at the window reveals.
  for (let y = 1.61; y < 13.21; y += 0.086) {
    let x = 0
    for (const [l, low, r, high] of openings) {
      if (y < low - 0.01 || y > high) continue
      panel(x, y, l, y + 0.009, 0.012, 0xbb976d)
      x = r
    }
    panel(x, y, w, y + 0.009, 0.012, 0xbb976d)
  }
  for (let i = 0; i < 34; i++) {
    const y = 1.57 + i * 0.344
    box(w - (i % 2 ? 0.44 : 0.66), y, -0.04, w, y + 0.34, 0.045, 0xbca68c)
  }
  box(0, -0.56, -0.04, 3.18, 1.18, 0.035, relief)
  box(4.4, -0.56, -0.04, w, 1.18, 0.035, relief)
  box(0, 1.17, -0.04, w, 1.57, 0.09, sand)
  for (const [i, [l, y, r, h]] of holes.entries()) {
    const door = i === 0, z = door ? -0.31 : -0.17, x = (l + r) / 2
    for (const a of [l, r]) {
      face([[a, y, z], [a, h, z], [a, h, 0], [a, y, 0]], relief)
      box(a - 0.058, y, -0.02, a + 0.058, h, 0.067, sand)
      box(a - 0.034, y, z, a + 0.034, h, z + 0.044, wood)
    }
    for (const b of [y, h]) {
      box(l - 0.08, b - 0.048, z, r + 0.08, b + 0.048, 0.08, sand)
    }
    panel(l, y, r, h, z, door ? wood : glass, door ? 0 : 9.375)
    if (door) {
      const spring = h - (r - l) / 2
      for (const a of [l, r]) {
        box(a - 0.13, spring - 0.1, -0.04, a + 0.13, spring + 0.08, 0.13, light)
        box(a - 0.07, spring + 0.09, -0.03, a + 0.07, h + 0.06, 0.081, brick)
      }
      // Fill the spandrels above the arch without glazing their corners.
      for (let j = 0; j < 20; j++) {
        const p = i => [x + 0.68 * Math.cos(i * Math.PI / 20), spring + 0.68 * Math.sin(i * Math.PI / 20), 0.09]
        const a = p(j), b = p(j + 1)
        face([a, b, [b[0], h + 0.07, 0.09], [a[0], h + 0.07, 0.09]], brick)
      }
      arc(x, spring, 0.65, 0.84, 0.11, 23, sand)
      arc(x, spring, 0.59, 0.655, 0.119, 21, light)
      arc(x, spring, 0.23, 0.26, z + 0.015, 12, wood)
      box(x - 0.078, h - 0.04, -0.02, x + 0.078, h + 0.53, 0.181, light)
      for (const a of [x - 0.38, x, x + 0.38]) box(a - 0.022, y, z, a + 0.022, spring, z + 0.054, iron)
      for (const a of [y + 0.1, y + 0.35, spring - 0.14, spring]) box(l, a, z, r, a + 0.048, z + 0.057, iron)
      box(x + 0.09, 2.78, z, x + 0.13, 3, -0.16, 0xbb9260)
      continue
    }
    const mid = i === 1 ? 3.69 : (h + y) / 2
    box(l, mid - 0.043, z, r, mid + 0.043, z + 0.067, iron)
    if (i === 1 || i === 8) {
      bars(f, { x: l, count: 7, span: r - l, divisions: 8, first: 1 }, [
        [0.012, y, mid, z, z + 0.053, iron],
      ])
    }
    if (i === 1 || (i >= 5 && i <= 7)) {
      const radius = (r - l) / 2 + 0.1, rise = i === 1 ? 0.5 : 0.39
      for (let k = -4; k <= 4; k++) {
        const p = (j, a) => [x + j / 4.5 * (radius + a * 0.19), h + 0.055 + rise * a, 0.09]
        face([p(k - 0.46, 0), p(k + 0.46, 0), p(k + 0.46, 1), p(k - 0.46, 1)], k % 2 ? sand : light)
        const u = x + k / 4.5 * (radius + 0.09)
        panel(u - 0.014, h + 0.16, u + 0.014, h + rise, 0.1, relief)
      }
      box(x - 0.075, h + 0.03, 0, x + 0.075, h + rise + 0.18, 0.173, sand)
    }
  }
  for (const y of [6.4, 10.04]) {
    trimBands(f, 1.12, 4.77, [
      [y - 0.14, y - 0.069, 0, -0.05, 0.125, relief],
      [y - 0.08, y, 0.04, -0.06, 0.215, light],
    ])
  }
  for (const x of [2.175, 3.795]) {
    for (let j = 0; j < 10; j++) {
      const p = (k, y) => [x + Math.cos(k * Math.PI / 10) * 0.123, y, 0.08 + 0.132 * Math.sin(k * Math.PI / 10)]
      face([p(j, 6.4), p(j + 1, 6.4), p(j + 1, 8.4), p(j, 8.4)], sand, 0, 0.8 + 0.05 * j)
    }
    for (const y of [6.41, 8.27]) {
      box(x - 0.153, y, 0, x + 0.153, y + 0.1, 0.224, light)
    }
  }
  box(1.16, 8.41, -0.03, 4.72, 8.84, 0.169, sand)
  box(1.06, 8.76, -0.03, 4.82, 8.92, 0.28, light)
  for (let i = 0; i < 18; i++) box(1.2 + i * 0.196, 8.53, 0.16, 1.31 + i * 0.196, 8.63, 0.2, relief)
  arc(2.94, 8.91, 0.01, 0.68, 0.087, 13, sand)
  arc(2.94, 8.91, 0.65, 0.8, 0.14, 17, light)
  arc(2.94, 9.16, 0.114, 0.201, 0.17, 16, light, 0, Math.PI * 2)
  box(2.885, 9.57, 0, 2.995, 9.85, 0.18, light)

  // Dentil line, projecting eave and pierced balustrade with solid end blocks.
  trimBands(f, 0, w, [
    [13.22, 13.71, 0, -0.28, 0.077, sand],
    [13.19, 13.26, 0, -0.28, 0.146, light],
  ])
  for (let j = 0; j < 54; j++) {
    const x = j * w / 54
    box(x, 13.3, 0.075, x + 0.069, 13.64, 0.149, light)
  }
  corniceBands(f, 0, w, 13.62, [
    [13.76, -0.38, 0.28, relief],
    [13.87, -0.43, 0.43, light],
  ])
  for (const x of [0, w - 1.22]) {
    box(x, 13.85, -0.405, x + 1.22, 14.43, 0.043, brick)
    box(x, 14.41, -0.44, x + 1.22, 14.51, 0.08, relief)
  }
  box(1.21, 14.29, -0.32, w - 1.21, 14.41, 0.043, sand)
  bars(f, { x: 1.36, count: 13, span: w - 2.72, divisions: 12 }, [
    [0.05, 13.87, 14.29, -0.214, -0.045, sand],
    [0.085, 14.08, 14.24, -0.25, -0.021, light],
  ])

  box(2.81, 1.64, -0.017, 4.82, 1.86, 0.705, relief)
  for (const x of [2.84, 4.79]) {
    box(x - 0.034, 1.84, 0, x + 0.034, 2.69, 0.073, iron)
    box(x - 0.034, 2.62, 0, x + 0.034, 2.69, 0.7, iron)
  }
  for (const y of [1.87, 2.05, 2.53, 2.66]) box(2.8, y, 0.648, 4.83, y + 0.042, 0.708, iron)
  for (let i = 0; i <= 16; i++) {
    const x = 2.84 + 1.95 * i / 16
    box(x - 0.017, 1.86, 0.642, x + 0.017, 2.73, 0.68, iron)
    if (i % 2 === 0) arc(x, 2.15, 0.063, 0.087, 0.704, 10, iron, 0, Math.PI * 2)
  }
  box(2.09, 3.01, 0, 2.21, 3.52, 0.12, iron)
  box(2.07, 3.16, 0.1, 2.23, 3.37, 0.242, 0xb79567)
  box(2.04, 3.37, 0.08, 2.26, 3.42, 0.256, iron)
  box(0.12, -0.45, -0.011, 1.99, 1.96, 1.13, relief)
  for (let j = 0; j < 10; j++) {
    const z = 1.13 + 0.276 * j, h = 1.96 * (10 - j) / 11
    box(0.12, -0.45, z, 1.99, h, z + 0.276, sand)
    box(1.87, h, z, 1.92, h + 0.85, z + 0.055, iron)
  }
  for (const z of [0.12, 0.58, 1.05]) box(1.86, 1.96, z, 1.93, 2.81, z + 0.071, iron)
  box(1.85, 2.73, 0.11, 1.94, 2.82, 1.14, iron)
  for (const x of [1.85, 1.94]) {
    face([[x, 2.74, 1.03], [x, 2.82, 1.03], [x, 1.02, 3.86], [x, 0.94, 3.86]], iron)
  }
  face([[1.85, 2.82, 1.03], [1.94, 2.82, 1.03], [1.94, 1.02, 3.86], [1.85, 1.02, 3.86]], iron)
}
