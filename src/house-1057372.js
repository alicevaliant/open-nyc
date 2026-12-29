import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const brick = 0xa66f50, dark = 0x4d403d, stone = 0xd9c9ac, light = 0xeee1c6
const shadow = 0x8c7363, sill = 0xb69f85, slate = 0x767168

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// A small ledge, including the dark lower edge and sloped top.
function ledge(f, l, r, y, h, z, color) {
  panel(f, l, y, r, y + h, z, color)
  f.face([[l, y, 0], [r, y, 0], [r, y, z], [l, y, z]], shadow)
  f.face([[l, y + h, z], [r, y + h, z], [r, y + h + 0.04, 0], [l, y + h + 0.04, 0]], light)
  for (const x of [l, r]) f.face([[x, y, 0], [x, y, z], [x, y + h, z], [x, y + h + 0.04, 0]], sill)
}

function segment(f, x, r, y) {
  const p = t => [x + r * t, y + 0.48 * (1 - t * t), 0.16]
  const center = [x, y, 0.16]
  for (let i = -6; i < 6; i++) f.face([center, p(i / 6), p((i + 1) / 6)], stone)
  ledge(f, x - r - 0.12, x + r + 0.12, y - 0.09, 0.1, 0.2, light)
  panel(f, x - 0.11, y + 0.02, x + 0.11, y + 0.63, 0.19, light)
}

function sash(f, x, cy, row, narrow, column) {
  const r = narrow ? 0.49 : row === 0 ? 1.21 : 1.04
  const half = row === 0 ? 0.9 : row < 4 ? 0.96 : 0.855
  const y = cy - half, h = cy + half, l = x - r, u = x + r
  const trim = row >= 13 || row === 2 || row === 4
  const frame = trim ? stone : dark
  const pane = [0x475059, 0x393c42, 0x677077, 0x515157][(column * 3 + row) % 4]
  panel(f, l - 0.075, y - 0.07, u + 0.075, h + 0.08, 0.077, frame)
  panel(f, l, y, u, h, 0.091, pane, 9.375)
  const divisions = narrow ? [] : row === 1 || row === 6 ? [0] : [-0.42, 0.42]
  const bar = (column + row * 3) % 5 === 0 ? stone : dark
  for (const t of divisions) panel(f, x + t - 0.055, y, x + t + 0.055, h, 0.119, bar)
  panel(f, l, cy - 0.032, u, cy + 0.032, 0.13, bar)
  if (trim || row === 3 || row === 0) {
    ledge(f, l - 0.13, u + 0.13, y - 0.14, 0.1, 0.185, sill)
  } else {
    panel(f, l - 0.09, y - 0.12, u + 0.09, y - 0.035, 0.125, shadow)
  }
}

function stack(f, x, column, narrow, arch, centers) {
  const r = narrow ? 0.68 : 1.25
  if (arch) {
    panel(f, x - 1.26, 3.9, x + 1.26, 8.94, 0.057, stone)
    segment(f, x, 1.26, 8.98)
  }
  panel(f, x - r, 38.19, x + r, 43.19, 0.064, stone)
  ledge(f, x - r - 0.15, x + r + 0.15, 37.87, 0.3, 0.42, shadow)
  ledge(f, x - r - 0.24, x + r + 0.24, 38.17, 0.11, 0.5, stone)
  ledge(f, x - r - 0.13, x + r + 0.13, 43.17, 0.13, 0.23, light)
  for (let j = 0; j < centers.length; j++) sash(f, x, centers[j], j, narrow, column)
}

function courses(f) {
  const { length: w, box } = f
  panel(f, 0, -0.82, w, 3.84, 0.04, stone)
  for (const [y, h, z, color] of [
    [3.75, 0.16, 0.16, light], [11.93, 0.45, 0.18, stone], [12.38, 0.18, 0.27, light],
    [12.56, 0.14, 0.23, dark], [34.92, 0.12, 0.13, stone], [37.71, 0.22, 0.23, stone],
    [46.49, 0.21, 0.23, stone], [46.7, 0.56, 0.24, shadow], [47.26, 0.23, 0.52, stone],
    [47.49, 0.17, 0.62, light], [47.66, 0.09, 0.68, sill],
  ]) box(-0.02, y, -0.015, w + 0.02, y + h, z, color)
  for (let x = 0.29; x < w - 0.1; x += 0.78) box(x - 0.135, 46.85, 0.22, x + 0.135, 47.26, 0.48, stone)
}

function entry(f) {
  const { box } = f
  panel(f, 18.68, 0, 21.32, 3.5, 0.16, dark)
  for (const x of [19.41, 20.55]) {
    panel(f, x - 0.5, 0.23, x + 0.5, 3.05, 0.19, 0x373130, 9.375)
    box(x - 0.04, 0.9, 0.17, x + 0.04, 1.51, 0.28, sill)
  }
  for (const x of [18.51, 21.36]) box(x - 0.12, 0, 0.03, x + 0.12, 3.48, 0.39, light)
  ledge(f, 18.19, 21.53, 3.42, 0.21, 0.51, light)
  f.face([[18.21, 3.63, 0.36], [21.54, 3.63, 0.36], [19.99, 4.38, 0.36]], stone)
}

// Keep the whole irregular courtyard in plan. The upper wings are coarse envelopes
// of distinct high returns rather than a level extended over all three wings.
function shell(f, ring) {
  const [a, b] = ring
  const u = b[0] - a[0], v = b[1] - a[1], scale = TILE / (4096 * Math.hypot(u, v))
  const outline = ring.map(([x, z]) => [((x - a[0]) * u + (z - a[1]) * v) * scale, ((z - a[1]) * u - (x - a[0]) * v) * scale])
  const volume = (plan, base, top, color) => {
    const at = (i, y) => [plan[i][0], y, plan[i][1]]
    const tri = earcut(plan.flat())
    for (let i = 0; i < tri.length; i += 3) f.face(tri.slice(i, i + 3).map(j => at(j, top)), slate, 5)
    for (let i = 0; i < plan.length; i++) {
      const j = (i + 1) % plan.length
      f.face([at(i, base), at(j, base), at(j, top), at(i, top)], color, 0, i === 0 ? 1 : 0.91)
    }
  }
  volume(outline, -0.85, 47.74, brick)
  volume([[8.4, -12.5], [8.4, -5], [10, -5], [10, -3.5], [14.7, -3.5], [14.7, -6.2], [24.8, -6.2], [24.8, -4.1], [36.6, -5.1], [36.6, -13.6], [22, -13.3]], 47.72, 50.88, sill)
  volume([[24.1, -26.1], [28.1, -26.1], [28.1, -30.5], [24.1, -30.5]], 47.72, 57.3, shadow)
  volume([[17, -36], [19.7, -36], [19.7, -39.3], [17, -39.3]], 47.72, 54.4, sill)
  volume([[13.5, -46.5], [16.4, -46.5], [16.4, -51], [13.5, -51]], 47.72, 51.1, shadow)
}

export function draw(batch, { ring, fit }) {
  const left = rowFrame(batch, ring[0], ring[1], -0.68)
  const right = rowFrame(batch, ring[1], ring[2], -0.68)
  const side = rowFrame(batch, ring.at(-1), ring[0], -0.68)
  shell(left, ring)
  for (const f of [left, right, side]) courses(f)
  fit.stackX.forEach((x, i) => {
    const f = x < left.length ? left : right
    const u = f === left ? x : (x - left.length) * 1.0046
    stack(f, u, i, i === 3 || i === 5 || i === 7, i < 3 || i > 7, fit.centers)
  })
  fit.returnDepth.forEach((d, i) => {
    stack(side, side.length - d * 1.00346, i, i === 0 || i === 4 || i === 5, i < 4, fit.centers)
  })
  entry(left)
  // The central projecting sills straddle the bend, but the lower solitary one
  // sits under the second stack rather than the middle.
  ledge(left, 6.08, 9.01, 18.02, 0.33, 0.41, shadow)
  ledge(left, 5.95, 9.12, 18.35, 0.1, 0.49, stone)
  for (const [f, l, r] of [[left, 15.83, left.length], [right, 0, 2.9]]) {
    ledge(f, l, r, 28.99, 0.33, 0.41, shadow)
    ledge(f, l, r, 29.32, 0.12, 0.5, light)
    ledge(f, l, r, 9.33, 0.26, 0.44, stone)
    for (let u = l + 0.06; u < r; u += 0.31) panel(f, u - 0.026, 9.58, u + 0.026, 10.26, 0.38, dark)
    panel(f, l, 10.24, r, 10.31, 0.38, dark)
  }
}
