import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const stone = 0xeadcc6, trim = 0xfff2da, shade = 0xaa9481
const metal = 0x43444a, sash = 0x24252a, glass = 0x4c6174

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// A pierced stone frame, backed by one plane of recessed glazing. The dark
// north range on Broadway has slender metal divisions instead of stone.
function opening(f, x, half, bottom, head, dark, arched = false) {
  const { face } = f, l = x - half, r = x + half
  const z = dark ? 0.025 : 0.09, color = dark ? metal : stone
  face([[l, bottom, z], [l, head, z], [l, head, -0.26], [l, bottom, -0.26]], color, 0, 0.72)
  face([[r, bottom, z], [r, head, z], [r, head, -0.26], [r, bottom, -0.26]], color, 0, 0.8)
  face([[l, head, z], [r, head, z], [r, head, -0.26], [l, head, -0.26]], color, 0, 0.52)
  face([[l, bottom, z], [r, bottom, z], [r, bottom, -0.26], [l, bottom, -0.26]], color)
  const mid = (bottom + head) / 2
  panel(f, l, mid - 0.045, r, mid + 0.045, -0.21, sash)
  const m = dark ? 0.068 : 0.145
  panel(f, x - m, bottom, x + m, head, z, color)
  for (const u of [x - m, x + m]) {
    face([[u, bottom, z], [u, head, z], [u, head, -0.265], [u, bottom, -0.265]], color, 0, 0.7)
  }
  if (!arched) return
  for (const center of [(l + x - m) / 2, (r + x + m) / 2]) {
    const radius = (half - m) / 2
    const arc = (i) => [center + radius * Math.cos(i * Math.PI / 6), head - radius + radius * Math.sin(i * Math.PI / 6), z]
    for (let i = 0; i < 6; i++) {
      const p = arc(i), q = arc(i + 1)
      const corner = [center + (i < 3 ? radius : -radius), head, z]
      face([corner, p, q], color)
      face([p, q, [q[0], q[1], -0.26], [p[0], p[1], -0.26]], color, 0, 0.62)
    }
  }
}

function lower(f, x, half, door) {
  const { box } = f, l = x - half, r = x + half
  panel(f, l, 0, r, 10, -0.36, 0x31444f, 9.375)
  for (const y of [0.22, 3.4, 7.9]) box(l, y, -0.36, r, y + 0.11, -0.19, metal)
  for (const u of [x - 0.07, l, r - 0.14]) box(u, 0, -0.36, u + 0.14, 9.68, -0.16, metal)
  if (door) {
    for (const u of [x - 1.08, x - 0.04, x + 1]) box(u, 0, -0.28, u + 0.08, 2.68, -0.06, 0xb0b6ae)
    box(x - 1.08, 2.6, -0.28, x + 1.08, 2.72, -0.06, 0xb0b6ae)
    for (const u of [x - 0.15, x + 0.09]) box(u, 1, -0.2, u + 0.06, 1.56, 0, trim)
    box(l, -0.15, -0.39, r, 0.09, 0.16, shade)
  } else box(l, -0.38, -0.4, r, 0.54, -0.05, metal)
  box(l, 4.41, -0.37, r, 5.81, 0, metal)
  box(l, 5.81, -0.15, r, 6.09, 0.21, sash)
  for (const u of [x - 0.62, x, x + 0.62]) {
    const y = 5.17
    f.face([[u - 0.26, y, 0.022], [u, y - 0.31, 0.022], [u + 0.26, y, 0.022], [u, y + 0.31, 0.022]], 0x767372)
  }
}

function pier(f, l, r, dark) {
  const { box } = f, color = dark ? metal : stone
  box(l, -0.5, -0.38, r, 2.31, 0.32, shade)
  box(l - 0.06, 2.24, -0.39, r + 0.06, 2.51, 0.45, trim)
  box(l, 2.51, -0.37, r, 9.77, 0.19, stone)
  for (let i = 0; i < 13; i++) {
    const y = 2.51 + 0.55 * i
    box(l + 0.05, y, 0.15, r - 0.05, y + 0.48, 0.37, i % 2 ? stone : 0xdecebd)
  }
  box(l, 10.6, -0.29, r, 14.65, 0.27, stone)
  box(l, 15.1, -0.28, r, 38.89, 0.34, color)
  box(l, 38.89, -0.28, r, 50.67, 0.13, color)
  if (dark) return
  for (const u of [l + 0.1, r - 0.19]) box(u, 15.6, 0.33, u + 0.09, 38.17, 0.42, trim)
  for (const y of [14.07, 38.06, 49.1]) {
    box(l - 0.04, y, 0.1, r + 0.04, y + 0.34, 0.43, shade)
    box(l - 0.1, y + 0.34, 0.1, r + 0.1, y + 0.52, 0.5, trim)
  }
}

// Sills and heads, metres above sidewalk. The short tier under the arches
// is separate from the long pilasters below.
const tiers = [[10.8, 14.15], [15.4, 18.27], [19.44, 22.5], [23.6, 26.3], [27.7, 30.4],
  [31.62, 34.27], [35.53, 38], [38.95, 41.75], [43.2, 44.85], [45.7, 48.5]]

function facade(f, centers, north = false) {
  const { box, length: width } = f
  let left = 0
  for (const [i, x] of centers.entries()) {
    const dark = north && i >= 3, half = dark ? 1.41 : 1.34
    const l = x - half, r = x + half
    pier(f, left, l, dark && i > 3)
    left = r
    lower(f, x, half, !north && i === 6)
    panel(f, l, 10.2, r, 49.5, -0.26, glass, 9.375)
    for (const [j, [y, h]] of tiers.entries()) {
      opening(f, x, half, y, h, dark, j === 9 && !dark)
      const t = tiers[j + 1]?.[0] ?? 50.75
      panel(f, l, h, r, t, dark ? 0.025 : 0.09, dark ? metal : stone)
      if (j >= 1 && j < 7) {
        panel(f, l, t - 0.28, r, t - 0.1, 0.102, dark ? sash : shade)
        panel(f, l, h, r, h + 0.13, 0.104, dark ? metal : trim)
      }
    }
  }
  pier(f, left, width, false)
  for (const [y, h, d, color] of [
    [9.54, 10.56, 0.39, shade], [10.56, 10.8, 0.58, trim],
    [14.12, 14.83, 0.47, shade], [14.83, 15.18, 0.64, stone], [15.18, 15.4, 0.88, trim],
    [38.43, 38.78, 0.55, shade], [38.78, 38.95, 0.66, trim],
    [42.98, 43.2, 0.37, trim], [49.75, 50.5, 0.46, shade], [50.5, 50.85, 0.53, trim],
  ]) box(0, y, -0.37, width, h, d, color)
}

export function draw(batch, spec) {
  const { ring } = spec, [[x, z], [X, Z]] = ring
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const scale = TILE / 4096 / Math.hypot(X - x, Z - z)
  const plan = ring.map(([u, v]) => [
    ((u - x) * (X - x) + (v - z) * (Z - z)) * scale,
    ((v - z) * (X - x) - (u - x) * (Z - z)) * scale,
  ])
  const at = (i, h) => [plan[i][0], h, plan[i][1]]
  const roof = earcut(plan.flat())
  for (let i = 0; i < roof.length; i += 3) f.face(roof.slice(i, i + 3).map(j => at(j, 50.75)), 0x777372, 5)
  for (let i = 1; i < plan.length - 1; i++) {
    f.face([at(i, -0.5), at(i + 1, -0.5), at(i + 1, 50.75), at(i, 50.75)], shade, 0, 0.8)
  }
  for (const [l, r, near, far, h] of spec.fit.blocks) f.box(l, 50.74, -far, r, h, -near, 0x91897f)
  facade(f, [2.4, 7, 11.7, 17.14, 20.83, 24.52], true)
  facade(rowFrame(batch, ring.at(-1), ring[0], -0.68), [2.26, 6.85, 11.45, 16.15, 20.95, 25.75, 30.8, 35.91, 41.44])
}
