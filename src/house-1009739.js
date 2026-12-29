import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'
import { lettering } from './lettering.js'
import { wallPlan } from './facades.js'

const ashlar = 0xc6b7a0, light = 0xe1d5bb, gray = 0x958d81, joint = 0x75685c
const red = 0x982229, wine = 0x711a21, brick = 0x854741, glass = 0x35353c
const dark = 0x241f25, grade = -0.68

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function surround({ face }, [l, y, r, h], depth, color, arch = false) {
  const pts = [[l, y], [r, y], [r, h], [l, h]]
  pts.forEach((p, i) => {
    if (arch && i === 2) return
    const q = pts[(i + 1) % 4]
    face([[...p, 0], [...q, 0], [...q, depth], [...p, depth]], color, 0, [1.07, 0.7, 0.58, 0.88][i])
  })
}

// One parabola for the opening, its soffit and the foot of the radiating stones.
function arch(f, [l, y, r, h], bay) {
  const { face, box } = f, x = (l + r) / 2, w = (r - l) / 2
  const spring = h - 0.52, z = [-0.33, -1.9, -0.47][bay]
  const head = (t, depth) => [x + t * w, h - t * t * 0.52, depth]
  const color = [wine, dark, glass][bay]
  surround(f, [l, y, r, spring], z, bay === 1 ? joint : wine, true)
  panel(f, l, y, r, spring, z, color, bay === 2 ? 9.375 : 0)
  panel(f, l, -0.56, r, y, 0, gray)
  for (let i = 0; i < 18; i++) {
    const a = i / 9 - 1, b = (i + 1) / 9 - 1
    face([[x, spring, z], head(a, z), head(b, z)], color, bay === 2 ? 9.375 : 0)
    face([head(a, 0), head(b, 0), head(b, z), head(a, z)], wine)
    face([head(a, 0), head(b, 0), [x + b * w, 5.11, 0], [x + a * w, 5.11, 0]], joint)
    const top = (t) => [x + t * (w + 0.56), 4.97, 0.172]
    const u = a + (i % 2 ? 0 : 0.008), v = b - (i % 2 ? 0.008 : 0)
    face([head(u, 0.172), head(v, 0.172), top(v), top(u)], i === 8 || i === 9 ? light : ashlar)
    face([head(u, 0), head(v, 0), head(v, 0.172), head(u, 0.172)], joint)
  }
  box(x - 0.126, h - 0.016, 0.168, x + 0.126, 5.02, 0.252, gray)
  box(x - 0.079, h + 0.097, 0.248, x + 0.079, 4.94, 0.299, ashlar)
  for (const a of [l, r - 0.108]) box(a, y, z, a + 0.108, spring, -0.114, red)
  if (!bay) {
    for (let i = 1; i <= 35; i++) {
      const t = y + i * 0.099, half = w * Math.min(1, Math.sqrt((h - t - 0.03) / 0.52))
      panel(f, x - half, t, x + half, t + 0.03, z + 0.029, red)
    }
  } else if (bay === 1) {
    for (const a of [l + 0.095, r - 0.275]) box(a, y, z, a + 0.18, spring, -1.42, 0x443c36)
  } else {
    for (const a of [x - 0.28, r - 0.38]) box(a, y, z, a + 0.101, spring, z + 0.126, red)
    box(l, y, z, r, y + 0.38, z + 0.105, red)
    box(l, 2.65, z, r, 2.75, z + 0.14, wine)
  }
}

function door(f, hole) {
  const { box } = f, [l, y, r, h] = hole, x = (l + r) / 2
  surround(f, hole, -0.361, gray)
  panel(f, l, y, r, h, -0.361, red)
  box(r - 0.125, 0.94, -0.36, r - 0.061, 1.13, -0.29, light)
  panel(f, l, -0.56, r, y, 0, gray)
  panel(f, l, h, r, 5.11, 0, ashlar)
  for (const a of [x - 0.53, x - 0.079, x + 0.372]) {
    box(a, h + 0.025, 0, a + 0.157, 3.17, 0.234, gray)
    box(a - 0.035, 2.89, 0.23, a + 0.192, 3.17, 0.37, light)
  }
  box(x - 0.81, 3.17, 0, x + 0.81, 3.31, 0.449, ashlar)
  box(x - 0.85, 3.31, 0, x + 0.85, 3.394, 0.49, light)
  box(x - 0.57, 3.77, 0, x + 0.57, 4.62, 0.189, ashlar)
  panel(f, x - 0.476, 3.91, x + 0.476, 4.53, 0.202, glass)
  box(x - 0.28, 3.75, 0.18, x + 0.28, 3.88, 0.267, gray)
}

function base(f, holes) {
  const { box, length: w } = f
  let start = 0
  for (let i = 0; i <= 5; i++) {
    const end = i === 5 ? w : holes[i][0]
    panel(f, start, -0.56, end, 5.11, 0, joint)
    box(start, -0.56, -0.015, end, 0.77, 0.138, gray)
    for (let j = 0; j < 6; j++) {
      const y = 0.77 + j * 0.704
      box(start, y + 0.048, -0.01, end, y + 0.698, 0.113, ashlar)
    }
    if (i === 5) break
    if (i % 2) door(f, holes[i])
    else arch(f, holes[i], i / 2)
    start = holes[i][2]
  }
  box(0, 4.99, 0, w, 5.11, 0.249, gray)
  box(0, 5.11, 0, w, 5.47, 0.291, ashlar)
  box(0, 5.47, 0, w, 5.535, 0.339, light)
  box(9.25, 5.035, 0.28, 13.1, 5.621, 0.447, light)
  lettering(f, '30 ENGINE 30', 11.175, 5.14, 0.467, 3.51, 0.355, joint, 0.74, 0)
  for (const x of [9.8, 12.55]) box(x - 0.035, 5.274, 0.45, x + 0.035, 5.341, 0.49, joint)
}

function windowBay(f, aperture, index) {
  const { box, face } = f, [l, y, r, h] = aperture, x = (l + r) / 2
  const paired = index % 5 % 2 === 0, high = index >= 10
  surround(f, aperture, -0.238, gray)
  panel(f, l, y, r, h, -0.238, glass, 9.375)
  for (const a of paired ? [l, x - 0.075, r - 0.097] : [l, r - 0.097])
    box(a, y, -0.235, a + (a === l || a > x ? 0.097 : 0.15), h, -0.081, red)
  for (const a of [y, (y + h) / 2, h - 0.097])
    box(l, a, -0.23, r, a + 0.097, -0.106, red)
  if (paired) box(l, h - 0.82, -0.23, r, h - 0.742, -0.112, wine)
  box(l - 0.091, y - 0.124, -0.057, r + 0.091, y, 0.154, light)
  for (const [w, z, color] of [[0.211, 0.089, gray], [0.161, 0.11, light]]) {
    const top = h + (paired ? 0.716 : 0.459)
    face([[x - w * 0.63, h, z], [x + w * 0.63, h, z], [x + w, top, z], [x - w, top, z]], color)
  }
  if (paired && high) {
    for (const a of [l + 0.071, r - 0.307])
      box(a, y - 0.62, 0, a + 0.236, y - 0.124, 0.119, gray)
    box(l + 0.15, y - 0.58, 0, r - 0.15, y - 0.194, 0.061, 0xb19e84)
  } else if (paired) {
    for (const a of [l - 0.13, x - 0.068, r - 0.006])
      box(a, 5.52, 0.071, a + 0.136, 6.114, 0.254, ashlar)
    box(l - 0.189, 6.11, 0.045, r + 0.189, 6.251, 0.326, light)
  }
}

// Small dark brick panels within a continuous stone field. The blank shader
// supplies mortar; the lighter diagonal header bands are explicit geometry.
function brickwork(m, f, [a, b], holes, panels, top) {
  const w = f.length, code = wallPlan(w, top, 1, w, 3, 1912, 'blank').code
  const vertex = (x, y) => {
    const coord = (j) => (a[j] + (b[j] - a[j]) * x / w) * TILE / 4096
    return m.vertex(coord(0), y + grade, coord(1), brick, 3, code, x / 2.39)
  }
  for (const [l, low, r, h] of panels) {
    m.quad(vertex(l, low), vertex(r, low), vertex(r, h), vertex(l, h))
    for (let i = 0; i < 7; i++) {
      const y = low + (h - low) * i / 7, d = (h - low) / 14
      for (const x of [l, r]) for (const j of [0, 2]) {
        const s = (l + r) / 2, t = y + j * d
        f.face([[x, y + d - 0.043, 0.02], [x, y + d + 0.043, 0.02],
          [s, t + 0.043, 0.02], [s, t - 0.043, 0.02]], 0xb08372)
      }
    }
  }
  const gaps = [...holes.slice(5), ...panels]
  let y = 5.11
  for (const h of [...new Set([top, ...gaps.flatMap(([, s, , t]) => [s, t])])].sort((u, v) => u - v)) {
    const xs = [0, w]
    for (const [l, s, r, t] of gaps) if (s <= y && h <= t) xs.push(l, r)
    xs.sort((u, v) => u - v)
    for (let i = 0; i < xs.length; i += 2) panel(f, xs[i], y, xs[i + 1], h, 0, ashlar)
    y = h
  }
  for (let i = 5; i < holes.length; i++) windowBay(f, holes[i], i)
  for (const [l, , r] of panels) {
    for (const x of [l - 0.105, r]) f.box(x, 5.55, -0.018, x + 0.105, 14.19, 0.08, light)
    f.box(l - 0.157, 13.94, 0, r + 0.157, 14.26, 0.144, light)
    f.box(l, 14.59, 0, r, 15.07, 0.016, brick)
  }
}

function parapet({ box, length: w }, top) {
  box(0, 14.47, 0, w, 14.59, 0.222, gray)
  box(0, 15.07, 0, w, 15.27, 0.23, gray)
  box(0, 15.61, 0, w, 15.76, 0.557, gray)
  box(0, 15.76, -0.33, w, 16.08, 0.491, ashlar)
  box(0, 16.08, -0.33, w, 16.164, 0.593, light)
  for (let i = 0; i < 31; i++) {
    const x = (i + 0.5) * w / 31
    box(x - 0.122, 14.967, 0, x + 0.122, 15.61, 0.355, ashlar)
    box(x - 0.158, 15.29, 0.34, x + 0.158, 15.61, 0.486, light)
  }
  let l = 0
  for (const x of [4.06, 11.33, 18.62]) {
    box(l, 16.164, -0.276, x - 1.29, top - 0.15, 0.071, ashlar)
    for (const a of [x - 3.05, x + 1.67]) box(a, 16.23, 0.065, a + 1.26, top - 0.21, 0.092, brick)
    for (let j = 0; j < 8; j++) {
      const a = x - 1.149 + j * 0.329
      box(a - 0.053, 16.164, -0.193, a + 0.053, top - 0.15, 0.037, light)
      box(a - 0.088, 16.277, -0.224, a + 0.088, 16.537, 0.072, ashlar)
    }
    l = x + 1.29
  }
  box(l, 16.164, -0.276, w, top - 0.15, 0.071, ashlar)
  box(0, top - 0.15, -0.327, w, top, 0.139, light)
  for (const x of [0.57, 7.72, 15.04, w - 0.57]) {
    box(x - 0.37, 16.15, -0.304, x + 0.37, top + 0.13, 0.178, gray)
    box(x - 0.29, 16.51, 0.151, x + 0.29, top + 0.136, 0.218, ashlar)
    if (x < 1 || x > w - 1) {
      box(x - 0.184, top - 0.26, -0.21, x + 0.184, top + 0.456, 0.233, ashlar)
      box(x - 0.092, top - 0.52, 0.21, x + 0.092, top + 0.26, 0.28, light)
    }
  }
}

function roof(f, ring, fit) {
  const [a, b] = ring, unit = TILE / 4096
  const u = (b[0] - a[0]) * unit / f.length, v = (b[1] - a[1]) * unit / f.length
  const [A, B, C, D, E, F] = ring.map(([x, z]) => [
    (u * (x - a[0]) + v * (z - a[1])) * unit, (v * (x - a[0]) - u * (z - a[1])) * unit,
  ])
  const along = (p, q, x) => [x, p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0])]
  const right = (d) => [B[0] + (C[0] - B[0]) * d / C[1], d]
  const left = (d) => [F[0] * d / F[1], d]
  const main = ([x, d]) => [x, fit.intercept + fit.slope * d, -d]
  const wing = ([x, d]) => [x, fit.lowIntercept + fit.lowSlope * d, -d]
  const tail = (i) => ([x, d]) => [x, fit.tail[i], -d]
  function side(p, q, high, low = ([x, d]) => [x, -0.56, -d]) {
    f.face([high(p), high(q), low(q), low(p)], brick)
  }
  const plane = (h, ...points) => f.face(points.map(h), 0x817c74, 5)
  const t = 15.4, L = left(t), R = right(t), P = [15.67, t], Q = [15.67, E[1]]
  const U = right(E[1]), V = [19.5, E[1]], W = along(D, C, V[0])
  plane(main, A, B, R, L)
  plane(main, L, P, Q, E)
  plane(main, L, E, F)
  side(A, F, main)
  side(B, R, main)
  side(F, E, main)
  side(P, R, main, wing)
  side(P, Q, main, wing)
  side(E, Q, main, tail(0))
  plane(wing, P, R, U, Q)
  side(R, U, wing)
  side(Q, V, wing, tail(0))
  side(V, U, tail(1), wing)
  plane(tail(0), E, V, W, D)
  plane(tail(1), V, U, C, W)
  side(V, W, tail(1), tail(0))
  side(D, E, tail(0))
  side(D, W, tail(0))
  side(W, C, tail(1))
  side(U, C, tail(1))
  for (const [l, r, start, end, h] of fit.raised) f.box(l, 15.92, -end, r, h, -start, 0x967368, 5)
}

export function draw(m, { front, fit, ring }) {
  const f = rowFrame(m, ring[0], ring[1], grade)
  base(f, front.openings)
  brickwork(m, f, ring, front.openings, front.panels, fit.intercept)
  parapet(f, fit.eave)
  roof(f, ring, fit)
}
