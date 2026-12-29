import earcut from 'earcut'
import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

const brick = 0x87594a, edge = 0xcaba9f, stone = 0xb0a18e, shade = 0x776b5d
const dark = 0x292728, trim = 0xdfcfb4, roof = 0x736e68

// The tall body stops well short of both ends of the map outline.
function terraces({ face, box }, ring) {
  const [a, b] = ring
  const u = b[0] - a[0], v = b[1] - a[1], s = TILE / (4096 * Math.hypot(u, v))
  const outline = ring.map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) * s,
    ((z - a[1]) * u - (x - a[0]) * v) * s,
  ])
  function tier(plan, low, high) {
    const cap = plan.map(([x, z]) => [x, high, z])
    const indices = earcut(plan.flat())
    for (let i = 0; i < indices.length; i += 3) face(indices.slice(i, i + 3).map((k) => cap[k]), roof)
    for (let i = 0; i < plan.length; i++) {
      const [x, z] = plan[i], [X, Z] = plan[(i + 1) % plan.length]
      face([[x, low, z], [X, low, Z], [X, high, Z], [x, high, z]], brick, 0, z === 0 && Z === 0 ? 1 : 0.78)
    }
  }
  tier(outline, -1.35, 6.05)
  const lower = [outline[0], outline[1], [20.94, -15.2], [18.95, -15.2], [18.7, -30.2], [1.6, -30.2], ...outline.slice(4)]
  tier(lower, 6.05, 15.23)
  const mid = [...lower.slice(0, 4), [18.74, -28.5], [3.52, -28.5], ...outline.slice(5)]
  tier(mid, 15.23, 25.02)
  const upper = [[-0.08, -2.5], [21.22, -2.5], ...mid.slice(2, 4), [18.78, -25.65], [3.51, -25.65], ...outline.slice(6)]
  tier(upper, 25.02, 35.98)
  box(5.56, 25.02, -2.53, 15.74, 31.51, 0, brick)
  box(7.43, 31.51, -2.54, 13.91, 35.76, 0, brick)
  for (const [l, d, r, back, y] of [[0.06, 7.3, 2.84, 12, 38.8], [18.4, 11.4, 20.35, 15, 39.02],
    [8.4, 10.05, 15.73, 20.46, 41.28], [8.68, 15.06, 12.85, 19.95, 46.2]]) {
    box(l, 35.97, -back, r, y, -d, 0x866755)
    box(l - 0.04, y, -back - 0.04, r + 0.04, y + 0.09, 0.04 - d, roof)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, ...spec.ring.slice(0, 2), -0.68)
  const { box, face, length: width } = f
  terraces(f, spec.ring)
  const center = width / 2
  function panel(a, y, b, h, z, color, kind = 0) {
    face([[a, y, z], [b, y, z], [b, h, z], [a, h, z]], color, kind)
  }
  function belt(l, r, y, z = 0) {
    box(l, y - 0.55, z - 0.06, r, y - 0.24, z + 0.15, edge)
    box(l, y - 0.24, z - 0.06, r, y - 0.13, z + 0.27, shade)
    box(l - 0.045, y - 0.13, z - 0.08, r + 0.045, y, z + 0.39, trim)
  }
  function sash(x, y, w, h, z = 0) {
    const a = x - w / 2, b = x + w / 2
    panel(a, y, b, y + h, z + 0.019, dark)
    for (const j of [0, 1]) {
      const pane = (Math.round(3 * x + y) + j) % 3 ? 0x587076 : 0x6c7e83
      panel(a + 0.095, y + j * h / 2 + 0.066, b - 0.095, y + (j + 1) * h / 2 - 0.047, z + 0.035, pane, 9.25)
    }
    for (const t of [a, b]) box(t - 0.044, y, z, t + 0.044, y + h, z + 0.108, shade)
    box(a - 0.1, y - 0.077, z, b + 0.1, y + 0.016, z + 0.18, trim)
  }
  function arch(x, y, a, b, band, z, inner) {
    for (let i = 0; i < 20; i++) {
      const point = (k, t) => [x + (a + t) * Math.cos(k * Math.PI / 20), y + (b + t) * Math.sin(k * Math.PI / 20), z]
      const p = point(i, 0), q = point(i + 1, 0)
      face([[x, y, z], p, q], inner)
      face([p, point(i, band), point(i + 1, band), q], i % 2 ? edge : trim)
      if (inner === stone) {
        const lip = (k, t) => point(k, t).map((value, j) => j === 2 ? value + 0.02 : value)
        face([lip(i, -0.11), lip(i, -0.07), lip(i + 1, -0.07), lip(i + 1, -0.11)], shade)
        if (i % 4 === 1) face([lip(i, -0.19), lip(i, -0.12), lip(i + 1, -0.12), lip(i + 1, -0.19)], edge)
      }
    }
    box(x - 0.093, y + b - 0.05, z - 0.04, x + 0.093, y + b + band + 0.09, z + 0.06, trim)
  }

  // Stone at the street, an arched passage between broad glazed openings.
  box(0, -0.24, -0.04, width, 5.89, 0.025, stone)
  for (const [l, r, n] of [[0.46, 5.42, 3], [6.12, 8.37, 1], [12.83, 20.75, 4]]) {
    panel(l, 0.04, r, 4.99, 0.052, dark)
    for (let i = 0; i < n; i++) {
      const a = l + i * (r - l) / n, b = a + (r - l) / n
      panel(a + 0.09, 0.37, b - 0.09, 3.21, 0.075, 0x455455, 9.25)
    }
    box(l - 0.09, 3.3, 0, r + 0.09, 3.47, 0.27, shade)
    panel(l + 0.09, 3.53, r - 0.09, 4.92, 0.076, 0x675d53)
  }
  panel(center - 1.47, 0, center + 1.47, 3.43, 0.065, dark)
  arch(center, 3.43, 1.47, 1.32, 0.19, 0.087, dark)
  for (const side of [-1, 1]) {
    const x = center + side * 1.59
    box(x - 0.13, 0, 0, x + 0.13, 3.41, 0.22, edge)
    box(x - 0.24, 3.29, 0, x + 0.24, 3.47, 0.33, trim)
    box(x - 0.19, 0, 0, x + 0.19, 0.52, 0.28, stone)
    const t = center + side * 0.45
    panel(t - 0.43, 0.1, t + 0.43, 2.72, 0.082, shade)
    panel(t - 0.33, 0.4, t + 0.33, 2.62, 0.105, 0x343c3f, 9.25)
    box(center + side * 0.17 - 0.02, 0.87, 0.1, center + side * 0.17 + 0.02, 1.31, 0.16, edge)
  }
  belt(0, width, 6.07)
  const axes = [2.08, 4.29, 7.58, 9.62, 11.66, 13.7, 16.99, 19.2]
  for (const x of axes) {
    if (Math.abs(x - center) > 1.2) {
      sash(x, 6.21, 1.28, 2.01)
      arch(x, 8.22, 0.59, 0.62, 0.16, 0.134, stone)
    }
    for (const y of [9.45, 12.69, 15.93, 19.17, 22.41]) sash(x, y, 1.25, 1.94)
    box(x - 0.095, 24.35, 0, x + 0.095, 24.89, 0.09, edge)
  }
  for (const dx of [-1.19, 0, 1.19]) sash(center + dx, 6.21, dx ? 0.83 : 1.27, 2.01)
  arch(center, 8.22, 1.57, 0.73, 0.16, 0.14, stone)
  for (const [i, levels] of [[0, [12.2, 21.89]], [1, [21.89]], [2, [21.89]], [3, [12.2, 15.45, 18.7]],
    [4, [12.2, 21.89]], [5, [15.45, 18.7]], [6, [12.2, 15.45, 18.7, 21.89]], [7, [15.45, 18.7]]]) {
    for (const y of levels) panel(axes[i] - 0.43, y, axes[i] + 0.43, y + 0.31, 0.035, 0x433934)
  }
  for (const [l, r, sign] of [[0, 0.44, 1], [5.62, 6.08, 1], [15.19, 15.65, -1], [20.84, width, -1]]) {
    box(l, 6, 0, r, 25.08, 0.083, edge)
    for (let y = 6.11; y < 24.86; y += 0.82) box(l - (sign < 0 ? 0.22 : 0), y, 0, r + (sign > 0 ? 0.22 : 0), y + 0.41, 0.103, edge)
  }
  for (const [l, r] of [[0, 5.59], [15.68, width]]) {
    box(l, 21.52, 0, r, 21.72, 0.21, edge)
    belt(l, r, 25.64)
  }
  belt(5.52, 15.76, 25.78)
  // Wings step back behind a three-window pavilion, then a narrower gabled attic.
  for (const s of [-1, 1]) {
    for (const offset of [6.41, 8.79]) {
      const x = center + s * offset
      sash(x, 28.45, 1.25, 2.09, -2.5)
      for (const i of [-1, 1]) sash(x + i * 0.53, 31.68, 1.03, 2.31, -2.5)
      for (const y of [30.56, 34.01]) box(x - 0.12, y, -2.52, x + 0.12, y + 0.39, -2.34, trim)
    }
    const seam = s < 0 ? -0.035 : 20.69
    box(seam, 25.02, -2.52, seam + 0.49, 34.86, -2.39, edge)
    const l = s < 0 ? 0 : 14.03, r = s < 0 ? 7.34 : width
    box(l, 31.42, -2.53, r, 31.61, -2.27, edge)
    belt(l, r, 35.35, -2.5)
    box(l, 35.35, -2.53, r, 36.48, -2.4, 0x967765)
    for (let t = l + 0.57; t < r; t += 2.11) box(t, 35.45, -2.42, t + 0.3, 36.29, -2.34, edge)
    for (const [a, y, h] of [[4.51, 25.78, 31.6], [3.86, 25.78, 31.6], [2.76, 32.13, 35.45], [2.21, 32.13, 35.45]]) {
      const t = center + a * s
      box(t - 0.15, y, 0, t + 0.15, h, 0.17, edge)
    }
  }
  for (const x of [8.38, center, 12.9]) {
    sash(x, 26, 1.23, 1.93)
    sash(x, 28.98, 1.23, 1.88)
    for (const side of [-1, 1]) box(x + side * 0.65 - 0.08, 25.83, 0, x + side * 0.65 + 0.08, 28.1, 0.17, edge)
    box(x - 0.76, 28.03, 0, x + 0.76, 28.28, 0.24, trim)
    for (const y of [25.89, 26.49]) box(x - 0.76, y, 0.23, x + 0.76, y + 0.052, 0.32, dark)
    for (let i = -3; i <= 3; i++) box(x + i * 0.19, 25.9, 0.24, x + i * 0.19 + 0.035, 26.5, 0.29, dark)
  }
  belt(5.51, 15.81, 32.13)
  for (const dx of [-1.3, 0, 1.3]) sash(center + dx, 32.18, dx ? 0.47 : 1.32, 2.1)
  belt(7.39, 13.94, 35.69)
  const ridge = [center, 37.17, 0], rear = [center, 37.17, -2.56]
  face([[7.43, 35.69, 0.022], [13.91, 35.69, 0.022], ridge], stone)
  for (const x of [7.43, 13.91]) {
    face([[x, 35.76, -2.56], [center, 35.76, -2.56], rear], brick)
    face([[x, 35.69, 0], ridge, rear, [x, 35.69, -2.56]], roof)
    face([[x, 35.59, 0.18], [center, 37.04, 0.18], [center, 37.23, 0.18], [x, 35.78, 0.18]], trim)
  }
}
