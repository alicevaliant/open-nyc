import earcut from 'earcut'
import { TILE } from './geo.js'
import { wallPlan } from './facades.js'
import { lettering } from './lettering.js'
import { rowFrame } from './row-frame.js'

const brick = 0x916d51, ashlar = 0xc4ae8b, cap = 0xdfcba3, seam = 0x8a7157
const dark = 0x302922, metal = 0x25262a, pane = 0x50626a, roof = 0x746961

function panel(f, l, b, r, t, z, color, kind = 0) {
  f.face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

function reveal(f, l, b, r, t, z) {
  const corners = [[l, b], [r, b], [r, t], [l, t]]
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4]
    f.face([[...a, 0], [...b, 0], [...b, z], [...a, z]], seam, 0, [1, 0.76, 0.54, 0.86][i])
  }
  panel(f, l, b, r, t, z, dark)
}

function glass(f, l, b, r, t, z, n) {
  panel(f, l + 0.07, b + 0.07, r - 0.07, t - 0.07, z, pane, 9.375)
  panel(f, l, b + 0.83, r, b + 0.89, z + 0.024, metal)
  for (let i = 1; i < n; i++) {
    const x = l + (r - l) * i / n
    panel(f, x - 0.04, b, x + 0.04, t, z + 0.04, metal)
  }
}

function grating(f, l, b, r) {
  const count = Math.round((r - l) / 0.27), w = (r - l) / count
  for (let j = 0; j < 3; j++) {
    const y = b + (1.94 - b) * j / 3, h = b + (1.94 - b) * (j + 1) / 3
    for (let i = 0; i < count; i++) {
      const x = l + i * w
      for (const s of [0, 1]) {
        const a = x + s * w, c = x + (1 - s) * w, z = -0.04 + s * 0.014
        f.face([[a - 0.019, y, z], [a + 0.019, y, z], [c + 0.019, h, z], [c - 0.019, h, z]], metal)
      }
    }
  }
  f.box(l, 1.91, -0.13, r, 1.96, 0.01, metal)
  f.box(l - 0.05, b - 0.12, -0.2, r + 0.05, b, 0.065, cap)
}

// Two bands cross the flanks: a dentilled coping and small corbelled heads.
function corbels(f, l, r) {
  f.box(l, 2.9, -0.02, r, 3.12, 0.105, ashlar)
  f.box(l, 3.09, -0.01, r, 3.15, 0.15, cap)
  for (let x = l; x < r - 0.1; x += 0.1) panel(f, x, 2.92, x + 0.04, 3.01, 0.114, seam)
  const n = Math.round((r - l) / 0.47), w = (r - l) / n
  for (let i = 0; i < n; i++) {
    const x = l + i * w
    const arc = [[0, 2.49], [0.28, 2.7], [0.72, 2.7], [1, 2.49]]
    const pt = (j, offset, z) => [x + w * arc[j][0], arc[j][1] + offset, z]
    f.face(arc.map((_, j) => pt(j, 0, 0.017)), 0x5d4836)
    for (let j = 0; j < 3; j++) f.face([pt(j, 0, 0.017), pt(j + 1, 0, 0.017), pt(j + 1, 0.075, 0.084), pt(j, 0.075, 0.084)], brick)
    const m = x + w / 2
    f.face([[m - 0.018, 2.49, 0.033], [m + 0.018, 2.49, 0.033], [m + 0.11, 2.58, 0.033], [m + 0.075, 2.58, 0.033]], seam)
    f.face([[m - 0.018, 2.49, 0.033], [m + 0.018, 2.49, 0.033], [m - 0.075, 2.58, 0.033], [m - 0.11, 2.58, 0.033]], seam)
    panel(f, x - 0.046, 2.43, x + 0.046, 2.51, 0.09, cap)
  }
}

function frontage(batch, f, [a, b]) {
  const code = wallPlan(f.length, 27.45, 1, f.length, 9, 0, 'blank').code
  function vertex(x, y) {
    const at = i => (a[i] + (b[i] - a[i]) * x / f.length) * TILE / 4096
    return batch.vertex(at(0), y - 0.68, at(1), brick, 3, code, x / 2.6)
  }
  function wall(l, y, r, h) {
    batch.quad(vertex(l, y), vertex(r, y), vertex(r, h), vertex(l, h))
  }
  let edge = 0
  for (const [l, r, bottom] of [[1.28, 2.48, 0.57], [3.6, 5.04, 0.31], [6.39, 8.08, 0.31], [8.75, 9.7, 0.6],
    [10.83, 11.96, 0], [14.12, 16.57, 0], [17.76, 20, 0.39], [20.9, 21.83, 0.62], [22.45, 24.11, 0.26],
    [25.59, 27.16, 0.28], [27.98, 29.07, 0.61]]) {
    const t = bottom ? 2.04 : l < 12 ? 2.23 : 2.71
    wall(edge, -0.5, l, 3.25)
    wall(l, -0.5, r, bottom)
    wall(l, t, r, 3.25)
    reveal(f, l, bottom, r, t, bottom ? -0.21 : -0.58)
    if (bottom) {
      glass(f, l, bottom, r, t, -0.18, 1)
      grating(f, l, bottom, r)
    } else if (l < 12) {
      for (const x of [l - 0.14, r]) f.box(x, 0, -0.06, x + 0.14, t, 0.045, seam)
      f.box(l - 0.19, t, -0.03, r + 0.19, t + 0.085, 0.12, ashlar)
      panel(f, l + 0.09, 0.12, r - 0.09, t - 0.11, -0.55, pane, 9.375)
    }
    edge = r
  }
  wall(edge, -0.5, f.length, 3.25)
  corbels(f, 0.05, 13.02)
  corbels(f, 17.62, f.length - 0.06)
  // Beyond the photographed lower floors this is an inferred continuation.
  const bays = [[1.3, 2.7, 1], [3.84, 5.67, 2], [6.75, 9.61, 3], [10.87, 12.6, 2],
    [14.16, 14.94, 1], [15.73, 16.52, 1], [17.73, 19.57, 2], [20.79, 23.55, 3], [24.9, 26.76, 2], [27.95, 29.22, 1]]
  function rows(left, right, bottom, top, first, stop) {
    for (let i = first; i < stop; i++) {
      const y = 3.49 + 3.055 * i, h = y + 1.93
      wall(left, bottom, right, y)
      let x = left
      for (const [l, r, n] of bays) {
        if (l < left || r > right) continue
        wall(x, y, l, h)
        reveal(f, l, y, r, h, -0.195)
        glass(f, l, y, r, h, -0.17, n)
        f.box(l - 0.03, y - 0.078, -0.185, r + 0.03, y, 0.063, seam)
        if (i && n === 3) {
          const mid = (l + r) / 2
          panel(f, mid - 0.4, y - 0.6, mid + 0.4, y - 0.13, 0.026, dark)
          for (let j = 0; j < 5; j++) panel(f, mid - 0.38, y - 0.55 + j * 0.08, mid + 0.38, y - 0.52 + j * 0.08, 0.045, roof)
        }
        x = r
      }
      wall(x, y, right, h)
      bottom = h
    }
    wall(left, bottom, right, top)
  }
  rows(0, f.length, 3.25, 27.45, 0, 8)
  for (const [l, r] of [[3.59, 10.25], [20.25, 27.47]]) {
    rows(l, r, 27.45, 33.32, 8, 10)
    for (const x of [l, r]) f.face([[x, 27.45, 0], [x, 27.45, -2.3], [x, 33.32, -2.3], [x, 33.32, 0]], brick)
    f.face([[l, 33.32, 0], [l, 33.32, -2.3], [r, 33.32, -2.3], [r, 33.32, 0]], roof, 5)
    f.box(l, 33.26, -0.27, r, 33.75, 0.06, brick)
  }
}

function portal(f) {
  for (const l of [13.02, 16.57]) {
    f.box(l, -0.13, -0.05, l + 1.05, 5.51, 0.145, ashlar)
    f.box(l + 0.14, 0.28, 0.12, l + 0.91, 5.44, 0.245, ashlar)
    f.box(l - 0.04, -0.06, -0.045, l + 1.1, 0.24, 0.28, seam)
    f.box(l - 0.08, 0.21, -0.05, l + 1.14, 0.34, 0.32, ashlar)
    for (let i = 1; i <= 8; i++) {
      const y = 0.34 + i * 0.57
      panel(f, l + 0.14, y, l + 0.91, y + 0.018, 0.259, seam)
    }
    f.box(l - 0.05, 5.42, -0.03, l + 1.12, 5.59, 0.29, cap)
    const x = l + 0.61
    f.box(x - 0.065, 2.12, 0.24, x + 0.065, 2.36, 0.3, metal)
    f.box(x - 0.032, 2.18, 0.26, x + 0.032, 2.25, 0.54, metal)
    f.box(x - 0.039, 2.21, 0.47, x + 0.039, 2.48, 0.55, metal)
    f.box(x - 0.1, 2.47, 0.41, x + 0.1, 2.92, 0.61, 0xffedce, 9.25)
    for (const z of [0.4, 0.6]) for (const u of [x - 0.11, x + 0.09]) f.box(u, 2.47, z, u + 0.02, 2.92, z + 0.02, metal)
    for (const y of [2.44, 2.91]) f.box(x - 0.13, y, 0.38, x + 0.13, y + 0.05, 0.64, metal)
  }
  f.box(14.95, 3.35, -0.04, 15.72, 5.57, 0.115, ashlar)
  panel(f, 15.04, 3.6, 15.63, 5.35, 0.132, seam)
  panel(f, 15.08, 3.64, 15.59, 5.31, 0.148, ashlar)
  f.box(12.96, 5.56, -0.04, 17.68, 6.04, 0.24, ashlar)
  f.box(12.87, 6.01, -0.04, 17.77, 6.14, 0.34, cap)
  f.box(14.05, 3.25, -0.07, 16.61, 3.43, 0.31, cap)
  for (const x of [14.17, 15.37]) {
    panel(f, x, 0.04, x + 1.14, 2.24, -0.54, metal)
    panel(f, x + 0.09, 0.69, x + 1.05, 2.12, -0.509, pane, 9.375)
    panel(f, x + 0.02, 0.045, x + 1.12, 0.31, -0.495, 0xb39b63)
    for (const y of [0.94, 1.03]) f.box(x + 0.08, y, -0.52, x + 1.06, y + 0.025, -0.44, 0xb39b63)
  }
  const canvas = 0x21212a
  f.box(14.08, 2.99, -0.04, 16.58, 3.065, 3.75, canvas)
  for (const x of [14.08, 16.51]) f.box(x, 2.51, -0.03, x + 0.07, 3.02, 3.75, canvas)
  f.box(14.1, 2.51, 3.68, 16.56, 3.02, 3.76, canvas)
  for (const x of [14.18, 16.47]) f.box(x - 0.038, -0.25, 3.5, x + 0.038, 2.65, 3.58, metal)
  // The street number is on the side of the valance, not the wall.
  for (const [x, sign] of [[14.059, 1], [16.601, -1]]) {
    const face = (points, color) => f.face(points.map(([u, y]) => [x, y, 1.92 + sign * u]), color)
    lettering({ face }, '235', 0, 2.6, 0, 0.48, 0.164, 0xfff1d8, 1, 0)
  }
}

export function draw(batch, { ring }) {
  const [a, b] = ring, f = rowFrame(batch, a, b, -0.68)
  const u = b[0] - a[0], v = b[1] - a[1], k = TILE / (4096 * Math.hypot(u, v))
  const outline = ring.map(([x, z]) => [k * ((x - a[0]) * u + (z - a[1]) * v), k * ((z - a[1]) * u - (x - a[0]) * v)])
  const p = (i, y) => [outline[i][0], y, outline[i][1]]
  for (let i = 1; i < outline.length; i++) {
    const j = (i + 1) % outline.length
    f.face([p(i, -0.5), p(j, -0.5), p(j, 27.45), p(i, 27.45)], brick)
  }
  const indices = earcut(outline.flat())
  for (let i = 0; i < indices.length; i += 3) f.face(indices.slice(i, i + 3).map(j => p(j, 27.45)), roof, 5)
  frontage(batch, f, ring)
  portal(f)
  for (const [l, r] of [[3.59, 10.25], [20.25, 27.47]]) {
    f.face([[l, 27.45, -2.3], [r, 27.45, -2.3], [r, 33.32, -2.3], [l, 33.32, -2.3]], brick)
    f.box(l + 0.96, 33.28, -2.68, r - 0.5, 36.62, -1.36, brick)
  }
  for (const [l, r] of [[0.03, 3.59], [10.25, 20.25], [27.47, f.length - 0.03]]) f.box(l, 27.42, -0.21, r, 27.98, 0.06, brick)
  f.box(3.88, 27.41, -23.18, 27.39, 33.24, -2.12, brick)
  f.box(4.66, 33.19, -20.11, 26.57, 36.5, -2.38, brick)
  f.box(9.37, 36.45, -15.32, 20.72, 40.09, -3.69, brick)
  f.box(15.09, 40.04, -13.79, 18.86, 42.83, -9.15, brick)
  f.box(12.03, 36.43, -9.53, 19.85, 47.24, -3.04, brick)
  for (const x of [12.03, 19.52]) f.box(x, 47.2, -9.53, x + 0.33, 48.62, -3.04, brick)
  f.box(12.02, 47.21, -3.36, 19.86, 48.61, -3.02, brick)
}
