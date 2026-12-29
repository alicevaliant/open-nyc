import { TILE } from './geo.js'
import { wallPlan } from './facades.js'
import { rowFrame } from './row-frame.js'

const grade = -0.68, trim = 0xe1d9cc, warm = 0xb8ada0, iron = 0x21232c
const blue = 0x333f4a, shadow = 0x56332e, brick = 0xad5e50

function rect({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Open all four tiers. The square cut for each oculus is closed back to
// the circular moulding with the same bond and horizontal texture phase.
function masonry(m, a, b, holes, axes, roundHeight) {
  const f = rowFrame(m, a, b, grade)
  const bond = wallPlan(f.length, 18.44, 1, f.length, 5, 0, 'blank')
  function vertex([x, y]) {
    const point = i => (a[i] + (b[i] - a[i]) * x / f.length) * TILE / 4096
    return m.vertex(point(0), grade + y, point(1), y < 1.23 ? warm : brick, 3, bond.code, x / 2.4)
  }
  const rects = holes.concat(axes.map(x => [x - 0.96, roundHeight - 0.96, x + 0.96, roundHeight + 0.96]))
  const cuts = [...new Set([-0.51, 18.44, ...rects.flatMap(([, y, , t]) => [y, t])])].sort((u, v) => u - v)
  for (let i = 1; i < cuts.length; i++) {
    const y = cuts[i - 1], top = cuts[i], edges = [0, f.length]
    for (const [l, low, r, high] of rects) if (low <= y && top <= high) edges.push(l, r)
    edges.sort((u, v) => u - v)
    for (let j = 0; j < edges.length; j += 2) {
      const l = edges[j], r = edges[j + 1]
      m.quad(vertex([l, y]), vertex([r, y]), vertex([r, top]), vertex([l, top]))
    }
  }
  for (const [l, y, r, t] of holes) {
    const corners = [[l, y], [r, y], [r, t], [l, t]]
    for (let i = 0; i < 4; i++) {
      const p = corners[i], q = corners[(i + 1) % 4]
      f.face([[...p, 0], [...q, 0], [...q, -0.32], [...p, -0.32]], shadow, 0, [1, 0.81, 0.52, 0.73][i])
    }
  }
  for (const x of axes) {
    const y = roundHeight
    function pt(i, r, z) {
      const angle = i * Math.PI / 12, u = Math.cos(angle), v = Math.sin(angle)
      const s = r || 0.96 / Math.max(Math.abs(u), Math.abs(v))
      return [x + u * s, y + v * s, z]
    }
    for (let i = 0; i < 24; i++) {
      const j = i + 1
      m.quad(...[pt(i, 0), pt(j, 0), pt(j, 0.916), pt(i, 0.916)].map(vertex))
      for (const [a, z, b, d, color] of [[0.916, 0, 0.902, 0.081, warm], [0.902, 0.081, 0.832, 0.081, trim],
        [0.832, 0.081, 0.71, -0.036, 0xcabfb0], [0.71, -0.036, 0.655, -0.044, trim], [0.655, -0.044, 0.655, -0.236, warm]]) {
        f.face([pt(i, a, z), pt(j, a, z), pt(j, b, d), pt(i, b, d)], color)
      }
      f.face([[x, y, -0.236], pt(i, 0.655, -0.236), pt(j, 0.655, -0.236)], 0x6d7882, 9.375)
    }
    for (const u of [-0.232, 0.232]) f.box(x + u - 0.022, y - 0.612, -0.242, x + u + 0.022, y + 0.612, -0.179, iron)
    for (const t of [-0.32, 0.31]) f.box(x - 0.576, y + t, -0.24, x + 0.576, y + t + 0.038, -0.173, iron)
  }
  return f
}

function guard({ box, face }, x, radius, z) {
  for (let j = -6; j <= 6; j++) {
    const u = x + radius * j / 6
    face([[u - 0.014, 6.052, z], [u + 0.014, 6.052, z], [u + 0.014, 6.887, z], [u - 0.014, 6.887, z]], iron)
    face([[u, 6.052, z - 0.014], [u, 6.052, z + 0.014], [u, 6.887, z + 0.014], [u, 6.887, z - 0.014]], iron)
  }
  for (const y of [6.148, 6.846]) box(x - radius - 0.02, y, z - 0.01, x + radius + 0.02, y + 0.044, z + 0.048, iron)
}

function sash(f, [l, y, r, h], central) {
  const { box } = f, tall = y > 5 && y < 7, x = (l + r) / 2, mid = (y + h) / 2
  rect(f, l, y, r, h, -0.224, tall ? 0x424f62 : 0x62717a, 9.375)
  for (const t of [l, r - 0.057]) rect(f, t, y, t + 0.057, h, -0.186, iron)
  for (const u of [x - 0.201, x + 0.201]) rect(f, u - 0.014, y, u + 0.014, h, -0.191, iron)
  for (const t of [y, mid - 0.03, h - 0.06]) rect(f, l + 0.056, t, r - 0.056, t + 0.06, -0.146, iron)
  for (const t of [mid, y]) {
    const n = tall ? 3 : 2
    for (let j = 1; j < n; j++) {
      const u = t + (mid - y) * j / n
      rect(f, l + 0.05, u, r - 0.05, u + 0.03, -0.183, iron)
    }
  }
  box(l - 0.156, h, -0.01, r + 0.156, h + 0.242, 0.052, trim)
  box(l - 0.069, y - 0.086, -0.242, r + 0.069, y, 0.122, trim)
  for (const s of [l - 0.652, r + 0.023]) {
    box(s, y + 0.032, 0, s + 0.63, h - 0.025, 0.083, blue)
    for (const [low, high] of [[y + 0.112, mid - 0.057], [mid + 0.055, h - 0.102]]) {
      rect(f, s + 0.058, low, s + 0.572, high, 0.089, iron)
      for (let j = 1; j < 5; j++) {
        const t = low + (high - low) * j / 5
        rect(f, s + 0.064, t, s + 0.566, t + 0.021, 0.094, 0x353d45)
      }
    }
  }
  if (tall && !central) guard(f, x, 0.65, 0.105)
}

function porch(f, x) {
  const { face, box } = f
  const spring = 3.472
  rect(f, x - 0.94, 0, x + 0.94, 5.13, -0.28, iron)
  for (let j = 0; j < 20; j++) {
    const arc = (i, z) => [x + Math.cos(i * Math.PI / 20) * 0.94, spring + Math.sin(i * Math.PI / 20) * 1.09, z]
    const a = arc(j, 0.58), b = arc(j + 1, 0.58)
    face([a, b, [b[0], 5.11, 0.58], [a[0], 5.11, 0.58]], trim)
    face([a, b, arc(j + 1, -0.28), arc(j, -0.28)], warm, 0, 0.69)
    face([[x, spring, -0.198], arc(j, -0.198), arc(j + 1, -0.198)], 0x343e46, 9.375)
  }
  for (const side of [-1, 1]) {
    const u = x + 1.247 * side
    box(u - 0.308, -0.061, -0.275, u + 0.308, 5.13, 0.58, trim)
    box(u - 0.269, -0.066, 0.57, u + 0.269, 4.866, 0.799, 0xd9cebb)
    for (const y of [0.18, 4.816, 4.94]) box(u - 0.32, y, 0.572, u + 0.32, y + 0.107, 0.877, warm)
    const edge = x + side * 1.534
    for (const y of [6.148, 6.846]) box(edge - 0.021, y, 0, edge + 0.021, y + 0.044, 1.046, iron)
    for (let i = 1; i <= 6; i++) box(edge - 0.013, 6.06, i * 0.145, edge + 0.013, 6.887, i * 0.145 + 0.024, iron)
  }
  box(x - 0.94, spring - 0.128, -0.24, x + 0.94, spring, -0.058, blue)
  box(x - 1.62, 5.11, 0, x + 1.62, 5.28, 0.922, warm)
  box(x - 1.56, 5.28, 0, x + 1.56, 5.876, 0.784, trim)
  box(x - 1.73, 5.876, 0, x + 1.73, 6.074, 1.102, trim)
  guard(f, x, 1.542, 1.016)
}

function elevation(m, a, b, fit, side) {
  const axes = fit.axes[side ? 1 : 0], center = axes[3]
  const holes = []
  for (const [y, h] of fit.levels) for (const x of axes) {
    if (x === center && y < 3) continue
    holes.push([x - fit.width / 2, y, x + fit.width / 2, h])
  }
  const low = side ? axes.slice(0, 3).map(x => [x - 0.47, 0.067, x + 0.47, 0.82]) : []
  const entry = side ? [[center - 0.94, 0, center + 0.94, 5.13]] : []
  const f = masonry(m, a, b, [...holes, ...low, ...entry], axes, fit.roundHeight)
  for (const hole of holes) sash(f, hole, side && Math.abs((hole[0] + hole[2]) / 2 - center) < 0.1)
  if (side) porch(f, center)
  for (const [l, y, r, h] of low) {
    rect(f, l, y, r, h, -0.161, 0x333b45, 9.375)
    for (let j = 1; j < 6; j++) f.box(l + j * 0.156, y, -0.03, l + j * 0.156 + 0.031, h, 0.029, iron)
  }
  const ends = [0, ...[...low, ...entry].flatMap(([l, , r]) => [l, r]), f.length]
  for (let i = 0; i < ends.length; i += 2) f.box(ends[i], -0.102, -0.01, ends[i + 1], 1.24, 0.048, trim)
  for (const [l, y, r, h] of low) {
    f.box(l, -0.12, -0.005, r, y, 0.048, trim)
    f.box(l, h, -0.005, r, 1.24, 0.048, trim)
  }
  const w = f.length
  for (const [y, top, z, color] of [[5.712, 5.97, 0.095, warm], [5.97, 6.071, 0.187, trim],
    [14.955, 15.193, 0.083, trim], [17.57, 17.7, 0.097, trim], [17.7, 18.061, 0.152, warm],
    [18.061, 18.23, 0.33, trim], [18.23, 18.44, 0.432, trim]]) {
    f.box(side ? -z : 0, y, -0.01, w, top, z, color)
  }
  f.box(0, 18.44, -0.45, w, 18.912, 0.038, trim)
  f.box(0, 19.81, -0.481, w, 19.96, 0.081, trim)
  for (let i = 0; i <= axes.length; i++) {
    const u = 0.302 + (w - 0.604) * i / axes.length
    f.box(u - 0.302, 18.893, -0.488, u + 0.302, 19.813, 0.057, trim)
    if (i === axes.length) break
    const count = side ? 9 : 10
    for (let j = 0; j < count; j++) {
      const v = u + 0.302 + ((w - 0.604) / axes.length - 0.604) * (j + 0.5) / count
      f.box(v - 0.054, 18.911, -0.27, v + 0.054, 19.81, -0.108, trim)
      rect(f, v - 0.099, 19.162, v + 0.099, 19.448, -0.105, warm)
    }
  }
  return f
}

function stacks({ box, face }, d, top) {
  box(6.176, 21.32, -d - 0.436, 9.285, top - 0.163, -d + 0.436, 0x884d45)
  box(6.117, top - 0.163, -d - 0.513, 9.344, top, -d + 0.513, warm)
  for (const x of [6.87, 7.77, 8.67]) {
    const rim = (i, h, r) => [x + r * Math.cos(i * Math.PI / 4), top + h, -d + r * Math.sin(i * Math.PI / 4)]
    for (let i = 0; i < 8; i++) {
      for (const [y, h, r, tint] of [[0, 0.411, 0.173, 0xad5c45], [0.411, 0.487, 0.207, shadow]]) {
        face([rim(i, y, r), rim(i + 1, y, r), rim(i + 1, h, r), rim(i, h, r)], tint, 0, 0.8 + i * 0.04)
      }
      face([[x, top + 0.487, -d], rim(i, 0.487, 0.207), rim(i + 1, 0.487, 0.207)], iron)
    }
  }
}

function mass(f, ring) {
  const { box, face } = f
  const [origin, end] = ring
  const angle = Math.atan2(end[1] - origin[1], end[0] - origin[0])
  const pts = ring.map(([x, z]) => {
    const dx = (x - origin[0]) * TILE / 4096, dz = (z - origin[1]) * TILE / 4096
    return [dx * Math.cos(angle) + dz * Math.sin(angle), 18.44, dz * Math.cos(angle) - dx * Math.sin(angle)]
  })
  const [a, b, c, d, e, g] = pts
  const join = [g[0] * d[2] / g[2], 18.44, d[2]]
  for (let i = 2; i < 6; i++) {
    const u = pts[i], v = pts[(i + 1) % 6]
    face([[u[0], -0.51, u[2]], [v[0], -0.51, v[2]], v, u], 0x894e44)
  }
  face([a, b, c, d], 0x817978, 5)
  face([a, d, join], 0x817978, 5)
  face([join, d, e, g], 0x817978, 5)
  box(0.038, 18.41, -31.31, 2.52, 20.69, -26.38, 0x807974, 5)
  // Hip slopes meet a deck which falls half a metre towards the east.
  const lower = [[0, 18.437, -0.37], [11.81, 18.437, -0.37], [11.56, 18.437, -25.63], [0, 18.437, -25.63]]
  const upper = [[0, 22.32, -3.47], [9.26, 22.32, -3.47], [9.26, 21.78, -22.26], [0, 21.78, -22.26]]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    face([lower[i], lower[j], upper[j], upper[i]], 0x5f6168, 5)
  }
  face(upper, 0x706b69, 5)
  box(0.164, 21.42, -22.34, 3.81, 25.276, -12.63, 0x766e6b, 5)
  // Long glazed strip visible between the stacks; shallow ridge from the scan.
  const ridge = (x, z) => [x, 24.823 - 0.278 * Math.abs(x - 6.5), z]
  for (const x of [4, 9]) {
    face([ridge(x, -7.45), ridge(6.5, -7.45), ridge(6.5, -18.36), ridge(x, -18.36)], 0x565965, 5)
    face([[x, 21.74, -7.45], [x, 21.74, -18.36], ridge(x, -18.36), ridge(x, -7.45)], blue)
  }
  for (const z of [-7.45, -18.36]) {
    face([[4, 21.74, z], [9, 21.74, z], ridge(9, z), ridge(4, z)], blue)
    face([ridge(4, z), ridge(6.5, z), ridge(9, z)], blue)
  }
  for (let i = 0; i < 10; i++) {
    const z = -8.06 - i * 0.968
    face([[9.019, 22.65, z], [9.019, 22.65, z - 0.907], [9.019, 23.99, z - 0.907], [9.019, 23.99, z]], 0x7e92a6, 9.375)
    box(9.011, 22.611, z - 0.481, 9.053, 24.02, z - 0.445, blue)
  }
  stacks(f, 7.45, 25.596)
  stacks(f, 18.36, 25.684)
}

export function draw(m, { ring, fit }) {
  const fifth = elevation(m, ring[0], ring[1], fit, false)
  elevation(m, ring[1], ring[2], fit, true)
  mass(fifth, ring)
}
