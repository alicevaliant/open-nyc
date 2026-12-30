import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

// William Goadby Loew House, East 93rd Street. The two wings flank a
// concave court. Measure the lower orders along the seven mapped edges,
// and the attic along the straight chord between the two outside corners.
const stone = 0xd8ccbb, highlight = 0xeee3cf, joint = 0xab9d89, mid = 0xc6b6a1
const metal = 0x292a2a, dark = 0x161c21, slate = 0x647481, pewter = 0x54616c
const pi = Math.PI

function frontage(f, points) {
  const s = [0], normals = []
  for (let j = 1; j < points.length; j++) {
    const dx = points[j][0] - points[j - 1][0], dd = points[j][1] - points[j - 1][1]
    const l = Math.hypot(dx, dd)
    normals.push([dd / l, -dx / l])
    s.push(s[j - 1] + l)
  }
  // Share offset endpoints at every turn, so projecting bands also meet.
  const miter = points.map((_, i) => {
    const [a, b] = normals[i - 1] || normals[i], [u, v] = normals[i] || normals[i - 1]
    const k = 1 + a * u + b * v
    return [(a + u) / k, (b + v) / k]
  })
  function at([x, y, z]) {
    let i = 1
    while (i < s.length - 1 && x > s[i]) i++
    const t = (x - s[i - 1]) / (s[i] - s[i - 1])
    const offset = (j, axis) => points[j][axis] + z * miter[j][axis]
    const mix = (axis) => (1 - t) * offset(i - 1, axis) + t * offset(i, axis)
    return [mix(0), y, -mix(1)]
  }
  const face = (loop, ...style) => f.face(loop.map(at), ...style)
  function panel(l, b, r, h, z, color, kind = 0, back) {
    const steps = [l, ...s.filter((x) => x > l && x < r), r]
    for (let i = 1; i < steps.length; i++) {
      const a = steps[i - 1], c = steps[i]
      const loop = (d) => [[a, b, d], [c, b, d], [c, h, d], [a, h, d]]
      const p = loop(z)
      face(p, color, kind)
      if (back === undefined) continue
      const q = loop(back)
      for (const j of [0, 1, 2, 3]) {
        if ((j === 1 && c !== r) || (j === 3 && a !== l)) continue
        const k = (j + 1) % 4
        face([p[j], p[k], q[k], q[j]], color, 0, [0.63, 0.84, 1.06, 0.78][j])
      }
    }
  }
  const box = (l, b, z, r, h, d, color) => panel(l, b, r, h, d, color, 0, z)
  return { panel, face, box, w: s.at(-1) }
}

function line(g, a, b, z, width, color) {
  const dx = b[0] - a[0], dy = b[1] - a[1], k = width / (2 * Math.hypot(dx, dy))
  const p = ([x, y], side) => [x + dy * k * side, y - dx * k * side, z]
  g.face([p(a, 1), p(b, 1), p(b, -1), p(a, -1)], color)
}

function circle(g, x, y, r, R, z, d, color, n = 24, full = false) {
  const p = (i, a, t) => [x + a * Math.cos(i * pi / n), y + a * Math.sin(i * pi / n), t]
  for (let i = 0; i < n * (full ? 2 : 1); i++) {
    const pts = [p(i + 1, R, d), p(i, R, d), p(i, r, z)]
    if (r) pts.push(p(i + 1, r, z))
    g.face(pts, typeof color === 'function' ? color(i) : color)
  }
}

function reveal(g, l, b, r, t, z, color, kind = 0, arch = false) {
  g.panel(l, b, r, t, z, color, kind)
  for (const a of [l, r]) g.face([[a, b, 0], [a, t, 0], [a, t, z], [a, b, z]], joint)
  for (const a of arch ? [b] : [b, t]) g.face([[l, a, 0], [r, a, 0], [r, a, z], [l, a, z]], mid)
}

function sash(g, l, b, r, h, nx, ny, pane, arched = false) {
  reveal(g, l, b, r, h, -0.232, pane, 9.375, arched)
  for (let i = 0; i <= nx; i++) {
    const x = l + (r - l) * i / nx, a = i === 0 || i === nx ? 0.024 : 0.014
    g.box(x - a, b, -0.231, x + a, h, -0.17, metal)
  }
  for (let j = 0; j <= ny; j++) {
    const y = b + (h - b) * j / ny, a = j * 2 === ny ? 0.025 : 0.015
    g.panel(l, y - a, r, y + a, -0.164, metal)
  }
}

function grille(g, x, w, h) {
  const a = x - w / 2, b = x + w / 2
  reveal(g, a, -0.22, b, h, -0.23, dark)
  const n = w > 2 ? 8 : 6
  for (let i = 0; i <= n; i++) {
    const t = a + w * i / n
    g.box(t - 0.018, 0, -0.22, t + 0.018, h, -0.136, metal)
    if (!i) continue
    for (let j = 0; j < 7; j++) {
      const y = h * j / 7
      for (const s of [0, 1]) line(g, [t - w / n, y + s * h / 7], [t, y + (1 - s) * h / 7], -0.13, 0.022, 0x38383a)
    }
  }
  for (const y of [0.03, h * 0.59, h - 0.1]) g.box(a, y, -0.216, b, y + 0.069, -0.117, metal)
  g.panel(a - 0.39, h + 0.034, b + 0.39, 3.93, 0.016, mid)
  for (let i = -2; i <= 2; i++) {
    line(g, [x + i * w / 4, h], [x + i * (w / 4 + 0.19), 3.93], 0.024, 0.017, joint)
  }
}

function railing(g, x, w, n) {
  const l = x - w / 2, r = x + w / 2
  g.panel(l, 4.17, r, 5.09, 0.014, 0x847666)
  for (let i = 0; i < n; i++) {
    const a = l + w * (i + 0.5) / n
    const profile = [[4.23, 0.093], [4.36, 0.052], [4.49, 0.083], [4.63, 0.045], [4.76, 0.081], [4.92, 0.048], [5.05, 0.093]]
    for (let k = 1; k < profile.length; k++) {
      const p = ([y, t], s) => [a + s * t, y, 0.04 + t]
      const u = profile[k - 1], v = profile[k]
      g.face([p(u, -1), p(u, 1), p(v, 1), p(v, -1)], highlight, 0, k % 2 ? 0.84 : 1)
      for (const s of [-1, 1]) g.face([p(u, s), p(v, s), [a + s * v[1], v[0], 0], [a + s * u[1], u[0], 0]], mid)
    }
  }
  g.box(l - 0.12, 5, 0, r + 0.12, 5.108, 0.181, highlight)
}

// Both end windows have a round-headed middle light and flanking slits,
// under a much wider relieving arch. Close the wall above the semicircle.
function palladian(g, x, b, y, r, pane) {
  const t = 10.53
  for (const s of [-1, 1]) {
    const a = x + s * 1.093
    sash(g, a - 0.222, b, a + 0.222, 7.72, 1, 4, pane)
    g.box(a - 0.257, 7.72, -0.01, a + 0.257, 7.84, 0.105, highlight)
    g.panel(a - 0.222, 7.72, a + 0.222, t, 0, stone)
  }
  sash(g, x - r, b, x + r, y, 3, 5, pane, true)
  circle(g, x, y, 0, r, -0.232, -0.232, pane)
  circle(g, x, y, r, r, -0.234, 0, joint)
  circle(g, x, y, r - 0.033, r, -0.18, -0.18, metal)
  circle(g, x, y, r, r + 0.168, 0, 0.064, highlight)
  circle(g, x, y, r + 0.168, 1.47, 0.064, 0.02, (i) => i % 3 === 2 ? mid : stone)
  circle(g, x, y, 1.47, 1.51, 0.02, 0.05, joint)
  circle(g, x, y, 0.194, 0.222, -0.16, -0.16, metal, 12)
  for (const s of [-1, 1]) line(g, [x + 0.145 * s, y + 0.149], [x + r * s * 0.71, y + r * 0.71], -0.155, 0.03, metal)
  for (let i = 0; i < 24; i++) {
    const a = (k) => x + r * Math.cos(k * pi / 24)
    const p = (k) => [a(k), y + r * Math.sin(k * pi / 24), 0]
    g.face([p(i), p(i + 1), [a(i + 1), t, 0], [a(i), t, 0]], stone)
  }
  for (const s of [-1, 1]) {
    const a = x + s * 2.12
    circle(g, a, 9.42, 0, 0.27, 0.026, 0.024, joint, 12, true)
    circle(g, a, 9.42, 0.182, 0.245, 0.102, 0.047, highlight, 12, true)
    circle(g, a, 9.42, 0, 0.081, 0.154, 0.027, mid, 8, true)
  }
  railing(g, x, 2.91, 12)
}

function oculus(g, x, y) {
  const a = 0.647
  for (let i = 0; i < 40; i++) {
    const p = (j, out) => {
      const u = Math.cos(j * pi / 20), v = Math.sin(j * pi / 20)
      const r = out ? a / Math.max(Math.abs(u), Math.abs(v)) : a
      return [x + r * u, y + r * v, 0]
    }
    const q = [p(i, false), p(i + 1, false), p(i + 1, true), p(i, true)]
    if (i % 10 === 0) q.pop()
    if (i % 10 === 9) q.splice(2, 1)
    g.face(q, stone)
  }
  circle(g, x, y, 0, a, -0.24, -0.24, 0x84aab4, 20, true)
  circle(g, x, y, a, a, -0.24, 0, joint, 20, true)
  circle(g, x, y, a, 0.837, 0, 0.092, highlight, 20, true)
  circle(g, x, y, 0.837, 0.89, 0.092, 0, joint, 20, true)
  circle(g, x, y, 0.837, 1.49, 0.072, 0.024, (i) => i % 3 === 0 ? mid : stone)
  circle(g, x, y, 1.49, 1.54, 0.024, 0.056, joint)
  circle(g, x, y, 0.196, 0.234, -0.162, -0.162, metal, 12, true)
  for (let j = 0; j < 6; j++) {
    const p = (r) => [x + Math.cos(j * pi / 3) * r, y + Math.sin(j * pi / 3) * r]
    line(g, p(0.217), p(a), -0.163, 0.031, metal)
  }
}

function entrance(g, x) {
  const { box, face } = g
  reveal(g, x - 0.791, 0, x + 0.791, 2.495, -0.32, dark, 0, true)
  box(x - 1.795, -0.85, -0.32, x + 1.795, 0, 1.296, mid)
  box(x - 0.802, 2.419, -0.325, x + 0.802, 2.497, -0.14, metal)
  for (let i = 0; i < 24; i++) {
    const edge = (j, y) => [x + 0.791 * Math.cos(j * pi / 24), y ?? 2.495 + 0.791 * Math.sin(j * pi / 24), 0]
    face([edge(i), edge(i + 1), edge(i + 1, 3.3), edge(i, 3.3)], stone)
  }
  circle(g, x, 2.495, 0.791, 0.791, -0.26, 0, joint)
  for (const s of [-1, 1]) {
    const a = x + s * 0.39
    for (const y of [0.12, 0.88, 1.75]) {
      box(a - 0.316, y, -0.32, a + 0.316, y + 0.582, -0.259, metal)
      box(a - 0.257, y + 0.072, -0.26, a + 0.257, y + 0.53, -0.224, dark)
    }
    box(x + s * 0.108 - 0.021, 1.02, -0.32, x + s * 0.108 + 0.021, 1.27, -0.153, 0xb09758)
    const c = x + s * 1.365
    const profile = [[0, 0.307], [0.189, 0.307], [0.254, 0.256], [0.312, 0.28],
      [0.389, 0.235], [3.503, 0.199], [3.57, 0.255], [3.72, 0.298], [3.89, 0.317]]
    for (let j = 1; j < profile.length; j++) {
      const p = (i, [y, r]) => [c + r * Math.cos(i * pi / 6), y, 0.935 + r * Math.sin(i * pi / 6)]
      for (let i = 0; i < 12; i++) {
        const low = profile[j - 1], high = profile[j]
        face([p(i, low), p(i + 1, low), p(i + 1, high), p(i, high)], stone, 0, 0.885 + Math.cos((i - 4) * pi / 6) * 0.164)
      }
    }
    for (const a of [c - 0.178, c + 0.178]) circle(g, a, 3.74, 0.046, 0.102, 1.25, 1.231, highlight, 9, true)
  }
  circle(g, x, 2.495, 0, 0.791, -0.249, -0.249, 0x675442)
  for (let i = 1; i < 8; i++) line(g, [x, 2.495], [x + 0.79 * Math.cos(i * pi / 8), 2.495 + 0.79 * Math.sin(i * pi / 8)], -0.193, 0.032, metal)
  circle(g, x, 2.495, 0.791, 1.07, 0, 0.06, mid)
  box(x - 1.74, 3.89, -0.01, x + 1.74, 4.13, 1.289, highlight)
  box(x - 1.63, 4.13, -0.01, x + 1.63, 4.526, 1.194, stone)
  box(x - 1.811, 4.526, -0.01, x + 1.811, 4.659, 1.365, highlight)
  face([[x - 1.81, 4.659, 1.26], [x, 5.65, 1.26], [x + 1.81, 4.659, 1.26]], mid)
  for (const s of [-1, 1]) {
    face([[x, 5.65, 0], [x, 5.65, 1.345], [x + s * 1.81, 4.659, 1.345], [x + s * 1.81, 4.659, 0]], joint)
    line(g, [x, 5.65], [x + s * 1.81, 4.659], 1.346, 0.14, highlight)
    for (let j = 1; j < 9; j++) {
      const a = x + s * j * 0.169, y = 5.488 - j * 0.092
      box(a - 0.048, y - 0.041, 1.219, a + 0.048, y + 0.041, 1.312, stone)
    }
  }
}

function elevation(g) {
  const { panel, box, w } = g
  function fill(b, t, openings, courses = false) {
    let start = 0
    for (const [l, r] of [...openings, [w, w]]) {
      panel(start, b, l, t, 0, stone)
      if (courses) {
        for (let y = 0.366; y < 3.8; y += 0.502) panel(start, y, l, y + 0.024, 0.012, joint)
      }
      start = r
    }
  }
  const axis = 14.159, slots = [[2.681, 2.285, 3.334], [9.26, 1.483, 3.109], [18.84, 1.366, 3.1], [24.59, 2.062, 3.32]]
  const ground = slots.map(([x, width, height]) => {
    grille(g, x, width, height)
    panel(x - width / 2, height, x + width / 2, 4.18, 0, stone)
    return [x - width / 2, x + width / 2]
  })
  ground.splice(2, 0, [axis - 0.791, axis + 0.791])
  fill(-1.5, 4.18, ground, true)
  panel(axis - 0.791, 3.3, axis + 0.791, 4.18, 0, stone)
  panel(axis - 0.791, -1.5, axis + 0.791, 0, 0, mid)
  entrance(g, axis)
  panel(0, 4.18, w, 5.085, 0, stone)
  const openings = []
  for (const [x, b, y, r, pane] of [[3.07, 5.085, 8.037, 0.676, 0x83a0a8], [24.606, 5.085, 8.115, 0.648, 0x718991]]) {
    openings.push([x - 1.315, x - 0.871], [x - r, x + r], [x + 0.871, x + 1.315])
    palladian(g, x, b, y, r, pane)
  }
  for (const [x, width, h] of [[9.254, 1.535, 8.075], [18.838, 1.313, 7.995]]) {
    const a = x - width / 2, b = x + width / 2
    openings.push([a, b])
    sash(g, a, 5.085, b, h, 3, 5, 0x89abb3)
    panel(a, h, b, 10.53, 0, stone)
    for (const t of [a - 0.094, b]) box(t, 5.09, 0, t + 0.094, h + 0.1, 0.058, mid)
    box(a - 0.133, h, -0.01, b + 0.133, h + 0.145, 0.085, highlight)
    railing(g, x, width + 0.14, 6)
  }
  const eye = axis + 0.062
  openings.push([eye - 0.647, eye + 0.647])
  panel(eye - 0.647, 5.085, eye + 0.647, 7.243, 0, stone)
  panel(eye - 0.647, 8.537, eye + 0.647, 10.53, 0, stone)
  oculus(g, eye, 7.89)
  fill(5.085, 10.53, openings.sort((a, b) => a[0] - b[0]))
  for (const [b, h, d, color] of [[3.938, 4.045, 0.083, mid], [4.045, 4.222, 0.189, highlight],
    [10.357, 10.429, 0.064, mid], [10.429, 10.668, 0.091, joint], [10.668, 10.736, 0.191, stone], [10.736, 10.845, 0.297, highlight]]) {
    box(0, b, -0.03, w, h, d, color)
  }
  for (let i = 0; i < 93; i++) {
    const x = w * (i + 0.5) / 93, y = 10.543
    g.face([[x - 0.125, y, 0.108], [x, y + 0.106, 0.108], [x + 0.125, y, 0.108], [x, y - 0.106, 0.108]], highlight)
    g.face([[x - 0.06, y, 0.115], [x, y + 0.055, 0.115], [x + 0.06, y, 0.115], [x, y - 0.055, 0.115]], joint)
  }
}

function attic(f, width, eave, ridge) {
  const g = frontage(f, [[0, 3], [width, 3]])
  const { face, box, panel } = g
  let end = 0
  for (const [x, half] of [[7.593, 0.534], [12.395, 0.569], [17.127, 0.592]]) {
    const a = x - half, b = x + half
    panel(end, 9.64, a, 14.79, 0, stone)
    panel(a, 9.64, b, 10.923, 0, stone)
    sash(g, a, 10.923, b, 12.737, 3, 3, 0x819aa3)
    panel(a, 12.737, b, 14.79, 0, stone)
    box(a - 0.096, 12.737, -0.01, b + 0.096, 12.819, 0.071, mid)
    end = b
  }
  panel(end, 9.64, width, 14.79, 0, stone)
  for (const s of [-1, 1]) {
    const a = 12.395 + s * 0.744, m = 12.395 + s * 1.707
    box(a - 0.064, 10.881, -0.01, a + 0.064, 13.008, 0.064, highlight)
    for (const y of [11.274, 11.375, 11.476]) {
      const p = (j) => [a + s * 0.112 * j, y + 0.014 * (j - 6) ** 2]
      for (let j = 0; j < 8; j++) line(g, p(j), p(j + 1), 0.064, 0.036, mid)
    }
    box(m - 0.226, 10.81, -0.012, m + 0.226, 11.41, 0.045, mid)
    const x = width / 2 + s * 9.17
    box(x - 0.832, 13.783, -0.013, x + 0.832, 14.391, 0.079, joint)
    box(x - 0.791, 13.821, 0.078, x + 0.791, 14.353, 0.111, stone)
  }
  for (const [a, b, z, color] of [[12.931, 13.007, 0.12, mid], [13.007, 13.26, 0.075, stone],
    [13.26, 13.373, 0.163, highlight], [14.69, 14.817, 0.125, mid], [14.817, eave, 0.218, highlight]]) box(0, a, -0.069, width, b, z, color)
  // Just the small curved lips can be read over the parapet.
  for (const x of [3.11, 7.593, 12.395, 17.127, 21.52]) {
    const p = (j, z) => [x + 0.116 * (j - 6), eave + 0.224 * (1 - ((j - 6) / 6) ** 2), z]
    for (let i = 0; i < 12; i++) {
      face([p(i, -0.65), p(i + 1, -0.65), [x, eave - 0.033, -0.65]], pewter)
      face([p(i, -0.65), p(i + 1, -0.65), p(i + 1, -1.27), p(i, -1.27)], slate)
    }
  }
  const at = (j, x, d = 0) => [x, 14 + (ridge - 14) * j / 36, -(3.43 + (6.75 - 3.43) * j / 36) + d]
  for (let i = 0; i < 36; i++) {
    const a = at(i, 0, 0.038), b = at(i, width, 0.038)
    f.face([a, b, at(i + 1, width), at(i + 1, 0)], i % 4 ? slate : 0x697b88)
    f.face([a, b, at(i, width), at(i, 0)], pewter)
  }
  for (const x of [0, width]) f.face([at(0, x), at(36, x), [x, 14, -6.75]], mid)
  f.box(0, ridge - 0.066, -7.967, width, ridge, -6.75, pewter)
}

function mass(f, ring, fit) {
  const { face, box, length: w } = f
  const [[x, z], , , , , , , [b, t]] = ring, unit = TILE / 4096
  const u = (b - x) * unit / w, v = (t - z) * unit / w
  const plan = ring.map(([a, c]) => [(u * (a - x) + v * (c - z)) * unit, (v * (a - x) - u * (c - z)) * unit])
  const front = plan.slice(0, 8)
  const { deck, rear, low, yard, lifts, stacks } = fit
  const left = (d) => [plan[9][0] * d / plan[9][1], d], right = (d) => [left(d)[0] + w, d]
  const point = ([x, d], y) => [x, y, -d]
  const wall = (a, b, top, foot = -1.4) => face([point(a, foot), point(b, foot), point(b, top), point(a, top)], mid, 0, 0.81)
  function terrace(a, b, c, d, y) {
    face([a, b, c, d].map((p) => point(p, y)), 0x888782, 5)
  }
  // A narrow terrace behind the lower entablature; attic stands behind both wings.
  const ledge = [...front, [w, 3], [0, 3]]
  const indices = earcut(ledge.flat())
  for (let i = 0; i < indices.length; i += 3) {
    face(indices.slice(i, i + 3).map((j) => point(ledge[j], 9.65)), 0x888782, 5)
  }
  const g = frontage(f, front)
  elevation(g)
  g.panel(0, 9.65, g.w, 10.84, -0.164, mid)
  for (const edge of [left, right]) {
    const a = edge(0)[0]
    wall(edge(0), [a, 3], 10.844)
    wall([a, 3], [a, 6.75], 14.01)
    wall([a, 6.75], edge(7.96), fit.ridge)
  }
  terrace([0, 3], [w, 3], [w, 3.46], [0, 3.46], 14)
  terrace([0, 3], [w, 3], [w, 3.018], [0, 3.018], fit.eave)
  wall([0, 3], [w, 3], fit.eave, 14.79)
  wall([0, 3.018], [w, 3.018], fit.eave, 14)
  // Main high roof is L-shaped, not a 22 m extrusion across the rear court.
  const a = [9.64, 14.5], b1 = [9.64, 24.54], c = [15.47, 24.54], d = [15.47, plan[9][1]]
  const frontLeft = left(7.96), frontRight = right(7.96)
  terrace(frontLeft, frontRight, right(14.5), left(14.5), deck)
  wall(frontLeft, frontRight, deck, fit.ridge - 0.08)
  wall(frontLeft, left(14.5), deck)
  wall(frontRight, right(14.5), deck)
  wall(left(14.5), a, deck, low)
  wall(a, right(14.5), rear, deck)
  terrace(a, right(14.5), right(24.54), b1, rear)
  wall(a, b1, rear, low)
  wall(right(14.5), right(24.54), rear)
  wall(b1, right(24.54), rear, yard)
  terrace(left(14.5), a, b1, left(24.54), low)
  terrace(left(24.54), c, d, plan[9], low)
  wall(left(14.5), plan[9], low)
  wall(c, d, low, yard)
  wall(d, plan[9], low)
  terrace(c, right(24.54), plan[8], d, yard)
  wall(right(24.54), plan[8], yard)
  wall(d, plan[8], yard)
  for (const [l, r, start, end, y] of lifts) box(l, rear - 0.023, -end, r, y, -start, joint)
  for (const [l, r, y] of stacks) {
    box(l, 17.65, -8.55, r, y - 0.26, -6.26, stone)
    box(l - 0.044, y - 0.26, -8.618, r + 0.044, y - 0.154, -6.191, mid)
    box(l - 0.063, y - 0.154, -8.67, r + 0.063, y, -6.137, highlight)
  }
}

function fence(f) {
  const { box } = f
  for (const [l, r] of [[6.028, 10.24], [14.864, 18.53]]) {
    for (const x of [l, r]) {
      box(x - 0.057, -0.18, -0.23, x + 0.057, 2.298, -0.111, metal)
      box(x - 0.091, 2.298, -0.26, x + 0.091, 2.408, -0.079, metal)
    }
    for (const y of [0.134, 0.251, 1.783, 1.924]) box(l, y, -0.194, r, y + 0.038, -0.119, metal)
    for (let i = 1; i < 24; i++) {
      const x = l + (r - l) * i / 24
      box(x - 0.014, 0, -0.191, x + 0.014, 2.09, -0.158, metal)
    }
    const x = l < 10 ? l + 0.47 : r - 0.47
    box(x - 0.04, -0.12, -0.104, x + 0.04, 3.783, -0.019, metal)
    box(x - 0.18, 3.593, -0.212, x + 0.18, 3.681, 0.111, metal)
    box(x - 0.119, 3.681, -0.17, x + 0.119, 4.011, 0.082, 0xf7deb0, 9)
    box(x - 0.189, 4.011, -0.217, x + 0.189, 4.084, 0.119, metal)
    box(x - 0.065, 4.084, -0.117, x + 0.065, 4.195, 0.012, metal)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[7], -0.68)
  mass(f, ring, fit)
  attic(f, f.length, fit.eave, fit.ridge)
  fence(f)
}
