import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const silver = 0xb2c0c5, trim = 0x677c87, steel = 0x344753, dark = 0x1e303c
const limestone = 0xd7c7b5, shadow = 0x968f85, pane = 9.375

// x along West Broadway, d into the site. Keep the two narrow wings and
// open the low court behind the entrance block rather than filling to 36 m.
function masses(f, [a, b, ...others]) {
  const scale = TILE / 4096, u = (b[0] - a[0]) * scale / f.length, v = (b[1] - a[1]) * scale / f.length
  const [c, d, e, g, h, j, k, l] = others.map(([x, z]) => {
    const dx = (x - a[0]) * scale, dz = (z - a[1]) * scale
    return [u * dx + v * dz, v * dx - u * dz]
  })
  function prism(path, bottom, top, color) {
    const tris = earcut(path.flat())
    const roof = path.map(([x, depth]) => [x, top, -depth])
    for (let i = 0; i < tris.length; i += 3) f.face(tris.slice(i, i + 3).map(n => roof[n]), 0x919a9c, 5)
    for (let i = 0; i < path.length; i++) {
      const p = roof[i], q = roof[(i + 1) % path.length]
      f.face([p, q, [q[0], bottom, q[2]], [p[0], bottom, p[2]]], color, 0, q[0] < p[0] ? 0.87 : 1)
    }
  }
  const w = f.length
  const edge = (depth) => [l[0] * depth / l[1], depth]
  const court = [[29.86, 29.3], [21.8, 29.3], [21.8, 37.6], e]
  prism(court, -1.3, 6.59, shadow)
  prism([edge(0.83), [w, 0.83], c, d, ...court, g, h, j, k, l], -1.3, 21.12, 0x8a989e)
  prism([[5.6, 2.38], [14.45, 2.38], [14.45, 0.83], [w, 0.83], c, d, ...court,
    g, h, j, k, l, edge(38.8), [5.6, 38.8]], 21.12, 26.26, 0x788993)
  prism([[8.1, 4.92], [21.5, 4.92], [21.5, 15.2], [29.9, 15.2], [29.45, 29.1], [21.6, 29.1],
    [21.6, 38.3], [54, 38.3], [54, 52.2], [8.1, 52.2], [8.1, 44], [15.7, 38.2],
    [15.7, 21.8], [19, 21.8], [19, 15], [8.1, 15]], 26.26, 33.02, 0x637985)
  f.box(22, 33.02, -44, 27, 36.63, -39.4, trim)
  for (let i = 0; i < 9; i++) f.box(8.15, 26.44 + i * 0.48, -4.96, 19, 26.64 + i * 0.48, -4.76, steel)
  for (const x of [8.15, 11.65, 15.15, 18.9]) f.box(x, 26.26, -4.98, x + 0.085, 33, -4.71, silver)
}

function curtain(f) {
  const { box } = f
  const joints = [3.25, 4.08, 6.07, 8.03, 9.96, 11.97, 13.83, 14.45]
  const fins = [4.95, 5.4, 6.2, 7.02, 7.82, 8.62, 9.45, 10.26, 10.78, 11.6, 12.42,
    13.26, 14.08, 14.9, 15.7, 16.22, 17.02, 17.8, 18.6, 19.36, 20.1, 20.9, 21.44, 22.2]
  const colors = [0x53727e, 0x80969a, 0x6e8b99, 0x789099, 0x8b9fa2, 0x678697, 0x58788b]
  box(3.25, 4.06, -0.85, 14.45, 22.2, -0.11, steel)
  for (let j = 1; j < joints.length; j++) {
    const x = joints[j - 1], r = joints[j]
    for (let i = 1; i < fins.length; i++) {
      const y = fins[i - 1], t = fins[i]
      const color = t - y < 0.6 ? trim : colors[(j + Math.floor(i / 7)) % colors.length]
      f.face([[x, y, 0], [r, y, 0], [r, t, 0], [x, t, 0]], color, pane)
    }
  }
  for (const x of joints) box(x - 0.024, 4.9, -0.14, x + 0.024, 22.2, 0.048, steel)
  for (const y of fins) {
    box(3.18, y - 0.065, -0.08, 14.48, y, 0.24, dark)
    box(3.18, y, -0.08, 14.48, y + 0.039, 0.25, silver)
  }
  box(3.24, 4.04, -0.19, 14.48, 4.9, 0.085, silver)
  for (const x of joints) box(x - 0.012, 4.04, 0.083, x + 0.012, 4.9, 0.096, trim)
  // Narrow inset corner strip and the projecting blade at its left edge.
  box(0.03, 3.6, -0.86, 3.25, 19.31, -0.36, steel)
  box(0.03, 19.31, -0.86, 3.25, 21.12, -0.8, 0x738795)
  const levels = [3.6, 4.75, 8.93, 9.32, 13.22, 13.61, 17.74, 18.1, 19.31]
  for (let i = 1; i < levels.length; i++) {
    const y = levels[i - 1], t = levels[i]
    if (t - y < 1.3) box(0.08, y, -0.37, 3.25, t, -0.14, silver)
    else {
      box(0.1, y, -0.37, 3.24, t, -0.3, 0x49779b, pane)
      for (let j = 1; j <= 2; j++) box(0.12, y + j * 0.91, -0.36, 3.24, y + j * 0.91 + 0.065, -0.15, silver)
    }
  }
  for (const x of [0.14, 1.35, 2.54]) box(x, 4.75, -0.36, x + 0.065, 19.31, -0.12, steel)
  box(0, 3.62, -0.79, 0.17, 22.15, 0.44, silver)
  for (const y of levels) box(0, y, -0.79, 0.31, y + 0.09, 0.46, dark)
}

function entry(f) {
  const { box } = f
  box(0.1, -1.3, -0.85, 14.45, 4.06, -0.71, dark)
  for (const x of [1.28, 3.25, 4.04, 6.08, 6.95, 8.99, 10.09, 11.94, 13.7]) {
    box(x, 0, -0.74, x + 0.065, 4.04, -0.46, trim)
  }
  box(0.17, 0, -0.7, 14.44, 4.04, -0.65, 0x39536a, pane)
  for (const start of [4.04, 6.95]) {
    for (let i = 0; i < 2; i++) {
      const x = start + i * 1.02
      box(x, 0, -0.64, x + 1.02, 2.22, -0.37, silver)
      box(x + 0.09, 0.17, -0.39, x + 0.93, 2.06, -0.34, 0x213343, pane)
      const handle = x + (i ? 0.15 : 0.87)
      box(handle, 0.78, -0.35, handle + 0.041, 1.27, -0.23, silver)
    }
  }
  for (const y of [2.27, 2.57, 3.96]) box(3.25, y, -0.67, 14.45, y + 0.068, -0.35, trim)
  // Slatted projecting canopy and round support under the corner strip.
  for (const x of [3.58, 6.3, 9.1, 11.88, 13.55]) box(x, 3.02, -0.79, x + 0.095, 3.27, 1.6, dark)
  for (let i = 0; i < 34; i++) box(3.55 + 0.3 * i, 3.26, -0.74, 3.65 + 0.3 * i, 3.44, 1.73, silver)
  box(3.52, 3.05, 1.49, 13.69, 3.29, 1.65, trim)
  for (let i = 0; i < 12; i++) {
    const at = (n, y) => [1.28 + 0.24 * Math.cos(n * Math.PI / 6), y, -0.13 + 0.24 * Math.sin(n * Math.PI / 6)]
    f.face([at(i, -1), at(i + 1, -1), at(i + 1, 3.6), at(i, 3.6)], silver, 0, 0.82 + 0.2 * Math.cos(i * Math.PI / 6))
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  masses(f, spec.ring)
  curtain(f)
  entry(f)
  const { box, length } = f
  box(14.45, -1.3, -0.86, length, 27.7, -0.18, 0x57798c)
  for (let i = 0; i < 7; i++) box(18.35, 3.9 * i + 3.63, -0.22, length, i * 3.9 + 3.72, 0, steel)
  box(14.45, -1.3, -0.86, 18.38, 27.7, 0.15, limestone)
  box(14.43, 0, 0.14, 14.59, 27.69, 0.19, shadow)
  for (let i = 1; i < 28; i++) box(14.59, i, 0.14, 18.38, i + 0.016, 0.16, 0xb9ab9d)
}
