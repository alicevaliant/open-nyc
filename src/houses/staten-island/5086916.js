import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const wood = 0x64383a, rail = 0xdac195, buff = 0xdbc299, sage = 0x87917b
const sash = 0xf4e0b9, dark = 0x382731, pane = 0x435060, shingle = 0x797371

// Face the south gable instead of the west porch. Along this face x is depth.
function south(f) {
  return {
    face: (ps, ...args) => f.face(ps.map(([x, y, z]) => [z, y, -x]), ...args),
    box: (l, y, z, r, h, t, ...args) => f.box(z, y, -r, t, h, -l, ...args),
  }
}

function light({ box, face }, x, z, y = 5.64, h = 7.45, r = 0.43, divided = false) {
  box(x - r - 0.096, y - 0.138, z, x + r + 0.096, h + 0.068, z + 0.062, wood)
  box(x - r, y, z + 0.06, x + r, h, z + 0.084, sash)
  for (const i of [0, 1]) {
    const lo = y + i * (h - y) / 2 + 0.034, hi = lo + (h - y) / 2 - 0.071
    const a = x - r + 0.036, b = x + r - 0.036
    face([[a, lo, z + 0.099], [b, lo, z + 0.099], [b, hi, z + 0.099], [a, hi, z + 0.099]], pane, 9.375)
  }
  if (divided) box(x - 0.022, y, z + 0.095, x + 0.022, h, z + 0.127, sash)
  box(x - r - 0.12, y - 0.095, z + 0.062, x + r + 0.12, y, z + 0.199, wood)
}

function trim({ box, face }, l, r, z, posts) {
  for (const y of [5.04, 5.48, 7.34, 7.62]) box(l, y, z, r, y + 0.106, z + 0.094, wood)
  for (const x of posts) box(x - 0.061, 4.94, z, x + 0.061, 7.63, z + 0.116, wood)
  for (let x = l + 0.15; x < r - 0.1; x += 0.217) {
    face([[x - 0.052, 5.32, z + 0.011], [x, 5.21, z + 0.011], [x + 0.052, 5.32, z + 0.011], [x, 5.42, z + 0.011]], wood)
  }
}

// Preserve the irregular mapped perimeter at deck height. The low roof steps
// follow the veranda, not the inner walls of the two-storey volume.
function veranda(f, ring) {
  const { box, face } = f
  const [[a, b]] = ring, unit = TILE / 4096 / Math.sqrt(26)
  const plan = ring.map(([x, z]) => [(a - x + 5 * (z - b)) * unit, (5 * (a - x) + b - z) * unit])
  const deck = plan.map(([x, z]) => [x, 0.81, z])
  const indices = earcut(plan.flat())
  for (let i = 0; i < indices.length; i += 3) face(indices.slice(i, i + 3).map(j => deck[j]), 0x81605a)
  for (let i = 0; i < deck.length; i++) {
    const p = deck[i], q = deck[(i + 1) % deck.length]
    face([p, q, [q[0], -1.2, q[2]], [p[0], -1.2, p[2]]], 0x796156, 0, 0.75)
    if (i > 3 && i < 17) continue
    const n = Math.ceil(Math.hypot(q[0] - p[0], q[2] - p[2]) / 2.56)
    const pt = (t, h) => [p[0] + (q[0] - p[0]) * t, h, p[2] + (q[2] - p[2]) * t]
    // Perimeter posts and crossed infill stop at the opening above the steps.
    for (let j = 0; j < n; j++) {
      const [x, , z] = pt(j / n, 0)
      for (const [lo, hi, r, color] of [[0.8, 1.92, 0.079, buff], [1.92, 3.83, 0.048, wood], [3.83, 4.46, 0.072, buff]]) {
        box(x - r, lo, z - r, x + r, hi, z + r, color)
      }
      for (const y of [2, 3.54]) box(x - 0.072, y, z - 0.072, x + 0.072, y + 0.12, z + 0.072, rail)
      if (i === 0 && j === 1) continue
      for (const y of [0.91, 1.61]) face([pt(j / n, y), pt((j + 1) / n, y), pt((j + 1) / n, y + 0.092), pt(j / n, y + 0.092)], wood)
      for (let m = 0; m < 3; m++) {
        const l = (j + m / 3) / n, r = (j + (m + 1) / 3) / n
        for (const [y, h] of [[0.963, 1.578], [1.578, 0.963]]) face([pt(l, y), pt(r, h), pt(r, h + 0.066), pt(l, y + 0.066)], rail)
      }
    }
    const lip = (v, y) => [v[0], y, v[2]]
    const inner = i === 3 ? v => [4.02, 5.06, Math.min(-3.05, v[2])] : v => [Math.max(-8.62, Math.min(4.02, v[0])), 5.06, Math.min(-3.05, v[2])]
    face([lip(p, 4.35), lip(q, 4.35), lip(q, 4.49), lip(p, 4.49)], wood)
    const c = inner(q), d = inner(p)
    if (Math.hypot(c[0] - d[0], c[2] - d[2]) < 0.001) face([lip(p, 4.49), lip(q, 4.49), c], 0x949da1, 5)
    else face([lip(p, 4.49), lip(q, 4.49), c, d], 0x949da1, 5)
  }
  box(6.137, 0.79, -8.22, 6.268, 4.46, -8.1, wood)
  for (let i = 0; i < 5; i++) box(2.14, -1.2, -0.45, 3.97, 0.81 - i * 0.162, 0.054 + 0.27 * i, 0xbab3a3)
}

function turret(f) {
  const { face, box } = f
  const pt = (i, r, y) => [-5.65 + r * Math.cos(i * Math.PI / 4), y, -3.32 + r * Math.sin(i * Math.PI / 4)]
  for (let i = 0; i < 8; i++) {
    const band = (r, y, s, h, color, kind = 0) => face([pt(i, r, y), pt(i + 1, r, y), pt(i + 1, s, h), pt(i, s, h)], color, kind, 0.86 + 0.14 * Math.sin(i))
    band(1.37, 0.79, 1.37, 7.99, wood)
    band(1.45, 5.19, 1.45, 5.32, buff)
    band(1.39, 5.57, 1.39, 7.37, sash)
    for (const y of [5.64, 6.51]) face([pt(i + 0.13, 1.372, y), pt(i + 0.87, 1.372, y), pt(i + 0.87, 1.372, y + 0.781), pt(i + 0.13, 1.372, y + 0.781)], pane, 9.375)
    band(1.37, 7.83, 1.57, 7.99, rail)
    band(1.57, 7.99, 1.57, 8.09, wood)
    face([pt(i, 1.57, 8.09), pt(i + 1, 1.57, 8.09), [-5.65, 8.09, -3.32]], dark)
    const [x, , z] = pt(i, 1.31, 0)
    box(x - 0.06, 8.09, z - 0.06, x + 0.06, 11.23, z + 0.06, wood)
    for (let j = 1; j < 5; j++) {
      const t = i + j / 5
      face([pt(t - 0.068, 1.29, 8.09), pt(t + 0.068, 1.29, 8.09), pt(t + 0.068, 1.29, 8.81), pt(t - 0.068, 1.29, 8.81)], rail)
    }
    band(1.32, 8.81, 1.32, 8.92, buff)
    // Small curved spandrels under the pointed roof.
    for (let j = 0; j < 6; j++) {
      const arch = t => pt(i + t / 6, 1.311, 10.44 + Math.sqrt(t * (6 - t)) * 0.136)
      face([arch(j), arch(j + 1), pt(i + (j + 1) / 6, 1.31, 10.92), pt(i + j / 6, 1.31, 10.92)], wood)
    }
    band(1.31, 10.92, 1.64, 11.17, wood)
    band(1.64, 11.17, 1.64, 11.29, dark)
    band(1.64, 11.29, 1.14, 12.08, shingle, 5)
    band(1.14, 12.08, 0.22, 15.12, shingle, 5)
    face([pt(i, 0.22, 15.12), pt(i + 1, 0.22, 15.12), [-5.65, 15.94, -3.32]], wood)
  }
}

function dormer(f, x, d, y) {
  const { face, box } = f
  box(x - 0.563, y - 0.14, -d - 1.1, x + 0.563, y + 0.96, -d, wood)
  light(f, x, -d, y + 0.086, y + 0.942, 0.33, true)
  face([[x - 0.56, y + 0.96, -d], [x + 0.56, y + 0.96, -d], [x, y + 2.09, -d]], sage)
  for (const sign of [-1, 1]) {
    const p = [x + sign * 0.69, y + 0.91, -d + 0.147], q = [x, y + 2.22, -d + 0.147]
    face([p, q, [x, y + 2.22, -d - 2.36], [p[0], p[1], -d - 1.2]], shingle, 5)
    face([p, q, [x, q[1] - 0.226, q[2]], [p[0] - sign * 0.12, p[1], p[2]]], wood)
  }
}

function roof(f) {
  const { face, box } = f
  const a = [-5.75, 7.7, -2.7], b = [4.29, 7.7, -2.7]
  const c = [4.29, 7.7, -19.28], d = [-5.75, 7.7, -19.28]
  const p = [-0.73, 12.72, -7.72], q = [-0.73, 12.72, -14.26]
  face([a, b, p], shingle, 5)
  face([b, c, q, p], shingle, 5, 0.9)
  face([c, d, q], shingle, 5, 0.86)
  face([d, a, p, q], shingle, 5, 0.8)
  box(a[0], 7.59, c[2], b[0], 7.7, a[2], wood)
  // South gable crosses the long hip.
  const s = south(f), peak = [12.18, 12.08, 7.32]
  s.face([[8, 7.7, 7], [12.18, 12.08, 7], [16.85, 7.7, 7]], sage)
  for (const x of [8, 16.85]) {
    const t = [x, 7.7, peak[2]], u = [x, 7.56, peak[2]]
    s.face([t, peak, [12.18, 12.08, -0.53], [x, 7.7, -0.53]], shingle, 5, x === 8 ? 1 : 0.82)
    s.face([t, u, [12.18, 11.91, peak[2]], peak], wood)
  }
  for (const x of [11.54, 12.55]) {
    light(s, x, 7, 8.78, 10.03, 0.392, true)
    s.box(x - 0.445, 7.79, 7, x + 0.445, 8.61, 7.07, wood)
    for (const dx of [-0.24, 0, 0.24]) s.box(x + dx - 0.098, 7.84, 7.07, x + dx + 0.098, 8.55, 7.094, rail)
  }
  dormer(f, -1.09, 4.1, 9.05)
  dormer(f, 5.08, 9.17, 8.98)
  for (const [x, depth, top] of [[0.98, 6.23, 13.92], [3.75, 14.8, 14.2], [-3.23, 14.7, 13.26]]) {
    const stack = (lo, hi, r, color) => box(x - r, lo, -depth - r, x + r, hi, -depth + r, color)
    stack(7.32, top - 0.86, 0.44, 0xba9b79)
    stack(top - 0.86, top - 0.18, 0.508, 0xc8ac88)
    stack(top - 0.18, top, 0.579, 0x94755b)
    stack(top - 0.84, top - 0.72, 0.556, 0x977356)
    stack(top - 0.46, top - 0.4, 0.522, 0x977356)
  }
}

function hood({ face }, l, r, z, h) {
  face([[l, h, z], [r, h, z], [r, h - 1.2, z + 1.35], [l, h - 1.2, z + 1.35]], shingle, 5)
  for (const x of [l, r]) face([[x, h, z], [x, h - 1.2, z + 1.35], [x, h - 1.2, z]], wood)
}

function annex(f, s) {
  const { box, face } = f
  box(6.96, 0.797, -18.13, 10.22, 4.18, -12.24, sage)
  box(6.98, 0.807, -12.24, 9.16, 4.13, -8.85, sage)
  for (const [l, r, a, b] of [[8.76, 12.23, 9.3, 4.44], [12.15, 18.35, 10.35, 4.39]]) {
    face([[7, 4.92, -l], [7, 4.92, -r], [a, b, -r], [a, b, -l]], shingle, 5)
    box(7, 4.081, -r, a, b, -l, wood)
    for (const d of [l, r]) face([[7, 4.92, -d], [a, b, -d], [7, b, -d]], wood)
  }
  for (let i = 0; i < 18; i++) {
    const h = 0.98 + i * 0.178
    s.face([[12.24, h, 10.228], [18.13, h, 10.228], [18.13, h + 0.024, 10.228], [12.24, h + 0.024, 10.228]], 0x586350)
  }
  light(s, 15.69, 10.23, 1.4, 3.35, 0.486, true)
  light(s, 11.25, 9.16, 1.34, 3.39, 0.427)
  for (const [x, z] of [[9.79, 9.16], [17.39, 10.23]]) {
    s.box(x - 0.521, 0.784, z, x + 0.521, 3.124, z + 0.075, wood)
    s.box(x - 0.461, 0.807, z + 0.075, x + 0.461, 3.067, z + 0.098, sage)
    s.box(x - 0.314, 1.82, z + 0.098, x + 0.314, 2.93, z + 0.13, dark)
    hood(s, x - 1.01, x + 1.01, z, 4.281)
    for (let i = 0; i < 5; i++) s.box(x - 0.59, -1.2, z - 0.016, x + 0.59, 0.805 - i * 0.161, z + 0.29 * (i + 1), 0xcac3ba)
  }
}

export function draw(batch, { ring }) {
  const [[a, b]] = ring
  const f = rowFrame(batch, ring[0], [a - 1, b + 5], -2), s = south(f)
  const { box, face } = f
  veranda(f, ring)
  box(-5.48, 0.8, -18.14, 4, 4.97, -3, 0x795950)
  box(-5.48, 4.97, -18.14, 4, 7.64, -3, buff)
  box(-8.29, 0.799, -18.11, -5.46, 7.6, -5.029, sage)
  box(-1.96, 0.8, -18.99, 6.73, 7.54, -16.61, buff)
  box(3.98, 0.802, -16.85, 7, 7.7, -8, buff)
  // Northern return is screened in the photograph. Carry its roof
  // to the mapped back wall without repeating south-facing details.
  for (const [l, r, d, e, top] of [[-8.5, -4.15, 4.83, 18.29, 9.81], [3.98, 6.92, 16.61, 19.17, 8.63]]) {
    const h = (l + r) / 2
    face([[l, 7.59, -d], [h, top, -d], [h, top, -e], [l, 7.59, -e]], shingle, 5)
    face([[r, 7.59, -d], [h, top, -d], [h, top, -e], [r, 7.59, -e]], shingle, 5)
    for (const z of [-d, -e]) face([[l, 7.59, z], [r, 7.59, z], [h, top, z]], sage)
    box(l, 7.48, -e, r, 7.59, -d, wood)
  }
  trim(f, -5.4, 4, -3, [-4.32, -1.45, 1.09, 3.87])
  for (const x of [-3.25, -0.52, 2.32]) light(f, x, -3)
  for (const x of [-3.25, -0.52]) light(f, x, -3, 1.23, 3.89)
  box(1.65, 0.798, -3, 3.02, 3.82, -2.9, dark)
  for (const x of [1.993, 2.675]) {
    box(x - 0.31, 0.82, -2.9, x + 0.31, 3.64, -2.845, wood)
    box(x - 0.211, 1.15, -2.845, x + 0.211, 2.002, -2.808, 0x8b6051)
    box(x - 0.211, 2.24, -2.845, x + 0.211, 3.53, -2.808, dark)
  }
  trim(s, 3, 8, 4, [3.12, 5.45, 7.84])
  light(s, 6.16, 4)
  light(s, 6.16, 4, 1.37, 3.9)
  light(f, 5.41, -8)
  trim(f, 4, 7, -8, [4.19, 6.88])
  trim(s, 8, 16.85, 7, [8.22, 11.41, 12.34, 14.4, 16.48])
  for (const x of [9.03, 9.91, 10.79, 12.83, 15.33]) light(s, x, 7, 5.64, 7.45, 0.34)
  turret(f)
  roof(f)
  annex(f, s)
}
