import { rowFrame } from './row-frame.js'

const brick = 0x9b4939, rust = 0xa94e39, dark = 0x68382d, sill = 0xd8d5c3
const sash = 0x215053, pane = 0x273039, blue = 0x087fbd
const stones = [0x847f79, 0xa39e94, 0x68666b, 0x948c86, 0x726c69, 0x918980, 0xb5aaa0]

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Segment the observed stone courses at every opening, leaving the reveals open.
function masonry(f, cuts) {
  const w = f.length
  const levels = [...new Set([-0.5, 11, ...cuts.flatMap(([, b, , t]) => [b, t])])].sort((a, b) => a - b)
  let n = 0
  for (let i = 1; i < levels.length; i++) {
    const b = levels[i - 1], t = levels[i], edges = [0, w]
    for (const [l, y, r, h] of cuts) if (y <= b && h >= t) edges.push(l, r)
    edges.sort((a, b) => a - b)
    const rows = Math.max(1, Math.round((t - b) / 0.235))
    for (let j = 0; j < edges.length; j += 2) {
      const l = edges[j], r = edges[j + 1]
      panel(f, l, b, r, t, 0, 0xb0a99c)
      for (let row = 0; row < rows; row++) {
        const y = b + row * (t - b) / rows
        for (let x = l; x < r - 0.05;) {
          const end = Math.min(x + 0.53 + (n * 7 % 13) / 21, r)
          panel(f, x + 0.01, y + 0.009, end - 0.01, y + (t - b) / rows - 0.009, 0.009, stones[(n + row) % 7])
          x = end
          n++
        }
      }
      for (const y of [0.8, 1.65, 4.72, 7.08, 8.05]) {
        if (b <= y && y < t) panel(f, l, y, r, y + 0.114, 0.017, brick)
      }
    }
  }
  for (const x of [0, w - 0.2]) panel(f, x, 0, x + 0.2, 11, 0.022, brick)
}

function opening(f, x, low, high, radius, arch = false, gate = false) {
  const l = x - radius, r = x + radius, spring = high - (arch ? radius : 0)
  const trim = arch ? 0.31 : 0.19, z = gate ? -0.255 : -0.19
  const frame = gate ? blue : sash
  for (const [a, b] of [[l - trim, l], [r, r + trim]]) {
    f.box(a, low, z - 0.01, b, spring, 0.038, brick)
    if (!arch) for (let y = low; y < spring - 0.15; y += 0.41) {
      panel(f, a - 0.105, y, b + 0.105, y + 0.13, 0.044, rust)
    }
  }
  if (arch) {
    const point = (a, rad, d) => [x + rad * Math.cos(a), spring + rad * Math.sin(a), d]
    const center = [x, spring, z]
    for (let i = 0; i < 24; i++) {
      const a = Math.PI * i / 24, b = Math.PI * (i + 1) / 24
      const pa = point(a, radius, 0.038), pb = point(b, radius, 0.038)
      f.face([pa, pb, point(b, radius, z), point(a, radius, z)], dark)
      const outer = radius + trim + (i % 3 === 1 ? 0.17 : 0)
      f.face([pa, point(a, outer, 0.038), point(b, outer, 0.038), pb], i % 2 ? brick : rust)
      f.face([center, point(a, radius, z), point(b, radius, z)], pane, 9.375)
      f.face([point(a, radius - 0.082, z + 0.02), point(a, radius, z + 0.02),
        point(b, radius, z + 0.02), point(b, radius - 0.082, z + 0.02)], frame)
      const top = (p) => [p[0], high, 0]
      const p = point(a, radius, 0), q = point(b, radius, 0)
      if (i !== 11) f.face([p, top(q), q], stones[0])
      if (i !== 12) f.face([p, top(p), top(q)], stones[0])
    }
  } else {
    f.box(l - 0.29, high, z, r + 0.29, high + 0.37, 0.061, brick)
    for (let j = 0; j < 9; j++) {
      const a = (j - 4) / 9
      panel(f, x + a * 1.5 - 0.015, high, x + a * 1.5 + 0.015, high + 0.37, 0.069, dark)
    }
  }
  panel(f, l, low, r, spring, z, pane, 9.375)
  const base = gate ? 1.33 : low
  for (const x0 of [l + 0.04, x, r - 0.04]) {
    f.box(x0 - 0.04, low, z, x0 + 0.04, x0 === x ? high : spring, z + 0.048, frame)
  }
  const bar = arch ? spring : high - 0.94
  for (const y of [base, bar]) f.box(l, y - 0.03, z, r, y + 0.032, z + 0.046, frame)
  for (const side of [-1, 1]) {
    const u = x + radius * 0.55 * side
    panel(f, u - 0.018, arch ? base : bar, u + 0.018, high - (arch ? radius * 0.17 : 0), z + 0.026, frame)
    if (gate) {
      const mid = x + radius * side / 2
      f.box(mid - 0.46, low, z, mid + 0.46, base, z + 0.053, blue)
      for (const dx of [-0.18, 0.18]) panel(f, mid + dx - 0.145, 0.21, mid + dx + 0.145, 0.99, z + 0.064, 0x1169a0)
      f.box(x + side * 0.104 - 0.02, 0.92, z + 0.055, x + side * 0.104 + 0.02, 1.11, z + 0.109, sill)
    }
  }
  if (!arch) panel(f, l, high - 0.5, r, high - 0.465, z + 0.034, sash)
  if (!gate) f.box(l - 0.08, low - 0.088, z, r + 0.08, low, 0.09, sill)
}

function cornice(f, cap) {
  const w = f.length
  f.box(0, 10.62, -0.32, w, 11, -0.05, dark)
  f.box(0, 10.99, -0.32, w, cap - 0.22, 0.083, brick)
  for (const [offset, depth] of [[0.84, 0.13], [0.48, 0.21], [0.22, 0.52], [0.11, 0.61]]) {
    f.box(-depth, cap - offset, -0.34, w + depth, cap - offset + 0.11, depth, dark)
  }
  for (let x = 0.12; x < w - 0.12; x += 0.56) f.box(x, cap - 0.39, 0, x + 0.13, cap - 0.22, 0.39, brick)
}

export function draw(batch, { ring, fit }) {
  const frame = (i) => rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -0.9)
  const f = frame(0), side = frame(7)
  const bays = fit.windows.flatMap(([y, h], i) => fit.axes.filter((_, j) => i || j !== 1).map(x => [x, y, h, 0.49]))
  bays.push([6.53, -0.5, 2.94, 0.95, true, true])
  for (const [face, holes] of [[f, bays], [side, [[3.4, 0.9, 6.63, 1.45, true], [3.4, 8.16, 10.47, 1.45, true]]]]) {
    masonry(face, holes.map(([x, y, h, r]) => [x - r, y, x + r, h]))
    for (const args of holes) opening(face, ...args)
  }
  side.box(1.95, 3.58, -0.21, 4.85, 4.82, -0.094, brick)
  side.box(1.89, 4.73, -0.22, 4.91, 4.82, 0.095, sill)
  f.box(5.08, 4.06, 0, 8.01, 4.45, 0.092, brick)
  panel(f, 5.17, 4.11, 7.92, 4.4, 0.1, dark)
  panel(f, 5.21, 4.15, 7.88, 4.36, 0.108, rust)
  for (const x of [4.69, 8.38]) {
    f.box(x - 0.052, 2.32, 0, x + 0.052, 2.65, 0.24, dark)
    f.box(x - 0.108, 2.6, 0.118, x + 0.108, 2.82, 0.342, 0xf3efdf)
  }

  // The high bar has a depressed roof; the tail drops to a separate gable.
  const rear = rowFrame(batch, ring[2], ring[7], -0.9)
  for (const wall of [rear, frame(1)]) panel(wall, 0, -0.5, wall.length, 11, 0, stones[3])
  for (const wall of [f, side, frame(1), rear]) cornice(wall, fit.cornice)
  const pt = (i, y) => [ring[i][0], y, ring[i][1]]
  const mid = (i, j) => pt(i, fit.ridge).map((a, k) => (a + pt(j, fit.ridge)[k]) / 2)
  const mesh = (points, color) => f.face(points.map(([x, y, z]) => {
    const [a, b] = ring, u = b[0] - a[0], v = b[1] - a[1]
    const scale = f.length / (u * u + v * v)
    return [((x - a[0]) * u + (z - a[1]) * v) * scale, y, ((z - a[1]) * u - (x - a[0]) * v) * scale]
  }), color)
  mesh([0, 1, 2, 7].map(i => pt(i, fit.well)), 0x635e58)
  const eave = fit.ridge - fit.slope * 4.21
  for (const i of [3, 4, 5]) panel(frame(i), 0, -0.5, frame(i).length, eave, 0, stones[3])
  mesh([pt(4, eave), pt(5, eave), mid(4, 5)], stones[3])
  mesh([mid(3, 6), pt(3, eave), pt(4, eave), mid(4, 5)], 0x514c4a)
  mesh([pt(6, eave), mid(3, 6), mid(4, 5), pt(5, eave)], 0x5f5851)
}
