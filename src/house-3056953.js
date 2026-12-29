import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// Putnam Avenue: all lengths from the left street corner. The ground
// entrance is set back behind the turret, not at the tip of the map ring.
const wall = 0x987565, ashlar = 0x89685b, stone = 0xb09380, reveal = 0x503931
const coping = 0xc0a897, gold = 0xc6944b, oak = 0x73482f, bronze = 0x966021
const iron = 0x312e30, slate = 0x565154, glass = 0x475767, sky = 0x657584

function rect({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function shell(f, ring) {
  const { face, box } = f
  const [[x0, z0], [x1, z1]] = ring
  const u = (x1 - x0) * TILE / 4096 / f.length, v = (z1 - z0) * TILE / 4096 / f.length
  const points = ring.map(([x, z]) => [
    ((x - x0) * u + (z - z0) * v) * TILE / 4096,
    ((z - z0) * u - (x - x0) * v) * TILE / 4096,
  ])
  const join = (i, j) => {
    const [a, b] = points[i], [c, d] = points[j]
    const t = (-15.35 - b) / (d - b)
    return [a + t * (c - a), -15.35]
  }
  const left = join(0, 11), right = join(5, 6)
  function part(plan, top, front) {
    const tri = earcut(plan.flat())
    const roof = plan.map(([x, z]) => [x, top(z), z])
    for (let i = 0; i < tri.length; i += 3) face(tri.slice(i, i + 3).map(k => roof[k]), slate)
    for (let i = 0; i < plan.length; i++) {
      const j = (i + 1) % plan.length
      const [a, , b] = roof[i], [c, , d] = roof[j]
      const street = i < 3 && front
      face([[a, -1, b], [c, -1, d], roof[j], roof[i]], street ? wall : ashlar)
    }
  }
  // End the deck behind the right eave: including that low edge in the
  // triangulation would pull the roof down by two metres midway back.
  part([[0, 0], [6.47, 0], [6.47, -3.1], [13.19, -3.1], right, left],
    z => 16.84 + 0.035 * Math.min(-4, z), true)
  rect(f, 6.47, -1, 13.31, 13.71, -1.61, wall)
  face([[13.31, -1, -1.61], [13.19, -1, -3.1], [13.19, 17.94, -3.1], [13.31, 13.71, -1.61]], ashlar)
  part([left, right, ...points.slice(6)], () => 9.65, false)

  // The left pitch runs back only to the shallow upper deck.
  const peak = [3.36, 19.48, 0.048]
  face([[0, 16.56, 0.048], peak, [6.57, 16.56, 0.048]], wall)
  for (const x of [0, 6.57]) {
    face([[x, 16.56, 0.048], peak, [3.36, 19.02, -4.07], [x, 16.61, -4.07]], slate)
    face([[x, 16.65, 0.12], [3.36, 19.58, 0.12], [3.36, 19.44, 0.12], [x, 16.47, 0.12]], coping)
  }
  face([[0, 16.61, -4.07], [3.36, 19.02, -4.07], [6.57, 16.61, -4.07]], ashlar)
  box(0.06, 16.43, -1.37, 0.81, 19.23, -0.13, ashlar)
  box(0.01, 19.23, -1.42, 0.86, 19.45, -0.09, stone)
  for (const x of [0.12, 0.37, 0.62]) box(x, 16.79, -0.14, x + 0.112, 19.2, -0.07, stone)

  face([[6.48, 13.62, -1.23], [6.48, 17.94, -3.1], [6.48, 16.66, -5.39]], slate)
  face([[13.31, 13.62, -1.23], [13.19, 17.94, -3.1], [13.03, 16.66, -5.39]], ashlar)
  face([[6.48, 17.94, -3.1], [13.19, 17.94, -3.1], [13.03, 16.66, -5.39], [6.48, 16.66, -5.39]], slate)
}

function turret({ face }) {
  const n = 32
  const point = (t, r, y) => [6.96 + r * Math.sin(t), y, -0.65 + r * Math.cos(t)]
  function course(y, r, h, s, color, kind = 0) {
    for (let i = 0; i < n; i++) {
      const a = i * 2 * Math.PI / n, b = (i + 1) * 2 * Math.PI / n
      face([point(a, r, y), point(b, r, y), point(b, s, h), point(a, s, h)], color, kind,
        0.86 + 0.14 * Math.cos(a + 0.6))
    }
  }
  for (const [y, r, h, s, color] of [
    [9.08, 0.07, 9.26, 0.5, ashlar], [9.26, 0.5, 9.63, 0.92, wall], [9.63, 0.92, 10.13, 1.21, wall],
    [10.13, 1.21, 10.28, 1.34, reveal], [10.28, 1.34, 10.44, 1.36, stone],
    [10.44, 1.36, 10.54, 1.23, coping], [10.54, 1.23, 13.58, 1.23, wall],
    [13.58, 1.23, 13.72, 1.33, stone], [13.72, 1.33, 13.85, 1.26, reveal],
    [13.85, 1.26, 14.42, 1.26, wall], [14.42, 1.26, 14.55, 1.34, stone],
    [14.55, 1.34, 14.68, 1.27, coping], [14.68, 1.27, 18.49, 1.27, wall],
    [18.49, 1.27, 18.62, 1.35, gold], [18.62, 1.35, 19.12, 1.4, bronze],
    [19.12, 1.4, 19.31, 1.56, gold], [19.31, 1.56, 19.48, 1.59, oak],
    [19.48, 1.59, 23.01, 0.136, 0xa4c6ba], [23.01, 0.136, 23.19, 0.026, 0x658e86],
  ]) course(y, r, h, s, color)
  for (let i = 0; i < n; i++) {
    const a = i * 2 * Math.PI / n
    face([point(a, 1.375, 18.65), point(a + 0.087, 1.402, 18.9), point(a, 1.425, 19.08),
      point(a - 0.087, 1.402, 18.9)], gold)
    if (i % 2) face([point(a, 1.6, 19.48), point(a + 0.015, 1.6, 19.48), point(a, 0.15, 23.02)], 0x729990)
  }
  const window = { face(points, color, kind) {
    face(points.map(([x, y, z]) => point(x / 1.27 - 0.18, z + 1.27, y - 0.61)), color, kind)
  } }
  rect(window, -0.43, 14.7, 0.43, 15.94, 0.104, reveal)
  rect(window, -0.31, 14.7, 0.31, 15.94, 0.126, glass, 9.375)
  arch(window, 0, 15.94, 0.31, 0.38, 0.126, 0.13, reveal, glass)
  rect(window, -0.04, 14.7, 0.04, 16.23, 0.162, gold)
}

// Arch spring and intrados are independent of the thickness of the molding.
function arch(f, x, y, r, rise, z, w, color, fill, kind = 9.375) {
  const point = (i, t, d) => {
    const a = i * Math.PI / 18
    return [x + (r + t) * Math.cos(a), y + (rise + t) * Math.sin(a), z + d]
  }
  for (let i = 0; i < 18; i++) {
    const p = point(i, 0, 0), q = point(i + 1, 0, 0)
    f.face([p, q, point(i + 1, w, 0.037), point(i, w, 0.037)], color, 0, i % 2 ? 1 : 0.94)
    if (fill) f.face([[x, y, z], p, q], fill, kind)
  }
}

function opening(f, x, r, z, door = false) {
  const { box } = f, b = door ? 1.57 : 2.12
  rect(f, x - r, b, x + r, 3.92, z + 0.048, reveal)
  arch(f, x, 3.92, r, r * 0.93, z + 0.043, 0.074, bronze, door ? iron : sky, door ? 0 : 9.375)
  arch(f, x, 3.92, r + 0.074, r * 0.93 + 0.074, z + 0.081, 0.11, gold)
  arch(f, x, 3.92, r + 0.18, r * 0.93 + 0.18, z + 0.123, 0.071, bronze)
  arch(f, x, 3.92, r + 0.246, r * 0.93 + 0.246, z + 0.16, 0.18, gold)
  arch(f, x, 3.92, r + 0.422, r * 0.93 + 0.422, z + 0.201, 0.052, coping)
  for (const s of [-1, 1]) {
    const t = x + s * r
    box(t - 0.09, b - 0.06, z, t + 0.09, 3.93, z + 0.1, door ? reveal : bronze)
  }
  if (door) {
    for (const s of [-1, 1]) {
      const t = x + s * r * 0.475
      rect(f, t - 0.39, b, t + 0.39, 3.75, z + 0.06, oak)
      for (let i = -1; i <= 1; i++) {
        const k = t + i * 0.245
        rect(f, k - 0.09, 2.03, k + 0.09, 3.25, z + 0.081, ashlar)
        rect(f, k - 0.045, 3.47, k + 0.045, 3.58, z + 0.091, coping)
      }
    }
    for (let i = 1; i < 4; i++) arch(f, x, 3.92, 0.23 * i, 0.22 * i, z + 0.08, 0.024, stone)
  } else {
    for (let i = 0; i < 3; i++) {
      const l = x - r + 2 * i * r / 3
      rect(f, l + 0.076, b + 0.09, l + 2 * r / 3 - 0.076, 3.84, z + 0.073, glass, 9.375)
      if (i > 0) box(l - 0.039, b, z + 0.022, l + 0.039, 3.91, z + 0.139, gold)
    }
    for (const t of [x - 0.45 * r, x + 0.45 * r]) rect(f, t - 0.029, 3.91, t + 0.029, 3.92 + r * 0.818, z + 0.083, oak)
    box(x - r - 0.11, b - 0.123, z, x + r + 0.11, b, z + 0.235, stone)
  }
  box(x - r - 0.04, 3.85, z, x + r + 0.04, 3.952, z + 0.146, oak)
}

function sash(f, x, b, w, h, z, transom = true) {
  const l = x - w / 2, r = x + w / 2, head = b + h
  rect(f, l, b, r, head, z + 0.024, reveal)
  rect(f, l + 0.076, b + 0.074, r - 0.076, head - 0.08, z + 0.05, oak)
  rect(f, l + 0.135, b + 0.101, r - 0.135, head - 0.14, z + 0.071, glass, 9.375)
  if (transom) {
    rect(f, l + 0.138, head - 0.55, r - 0.138, head - 0.14, z + 0.085, 0x464040, 9.375)
    rect(f, l, head - 0.642, r, head - 0.55, z + 0.12, stone)
    rect(f, l + 0.115, b + 0.77, r - 0.115, b + 0.829, z + 0.097, oak)
  }
}

function ornament(f, x, y, z, radius) {
  for (let i = 0; i < 8; i++) {
    const point = (a, r, d) => [x + Math.cos(a) * r, y + Math.sin(a) * r, z + d]
    const a = i * Math.PI / 4
    f.face([point(a, 0, 0.042), point(a - 0.31, radius * 0.53, 0.005),
      point(a, radius, 0.03), point(a + 0.31, radius * 0.53, 0.005)], coping, 0, 0.88 + 0.12 * Math.cos(a))
  }
}

function bow(f) {
  const profile = [[1.17, 0], [2.23, 0.59], [4.39, 0.59], [5.32, 0]]
  for (let i = 0; i < profile.length - 1; i++) {
    const [a, z] = profile[i], [b, d] = profile[i + 1]
    const slope = (d - z) / (b - a)
    const facet = { face(points, ...args) {
      f.face(points.map(([u, y, t]) => [u, y, z + slope * (u - a) + t]), ...args)
    } }
    rect(facet, a, 6.14, b, 13.79, 0.012, wall)
    for (const y of [6.61, 10.52]) {
      const mid = (a + b) / 2
      if (i === 1) {
        sash(facet, mid - 0.52, y, 0.96, 2.46, 0.013)
        sash(facet, mid + 0.52, y, 0.96, 2.46, 0.013)
      } else sash(facet, mid, y, 0.91, 2.46, 0.013)
    }
    for (const h of [6.16, 6.5, 9.49, 10.39, 13.21, 13.76]) {
      rect(facet, a, h - 0.092, b, h + 0.032, 0.099, stone)
      rect(facet, a, h - 0.145, b, h - 0.092, 0.074, reveal)
      f.face([[a, h + 0.032, z + 0.099], [b, h + 0.032, d + 0.099],
        [b, h + 0.032, 0], [a, h + 0.032, 0]], coping)
    }
  }
  for (let i = 0; i < 7; i++) ornament(f, 2.26 + 0.31 * i, 13.47, 0.63, 0.133)
}

function gables(f) {
  const { box, face } = f
  for (const x of [2.42, 4.28]) {
    sash(f, x, 13.82, 1.04, 1.88, 0.02, false)
    box(x - 0.74, 15.67, -0.02, x + 0.74, 16.61, 0.097, stone)
    box(x - 0.81, 16.54, 0.02, x + 0.81, 16.75, 0.173, reveal)
  }
  face([[1.55, 17.07, 0.11], [3.36, 19.15, 0.11], [5.24, 17.07, 0.11]], reveal)
  for (const [x, y, r] of [[2.35, 17.44, 0.32], [3.37, 18.51, 0.31], [4.47, 17.44, 0.32], [3.4, 17.76, 0.59]]) ornament(f, x, y, 0.13, r)
  // Lower right wing: stone cornice and a dormer between smaller shoulders.
  face([[6.54, 13.62, -1.23], [13.32, 13.62, -1.23], [13.19, 17.94, -3.1], [6.54, 17.94, -3.1]], slate)
  box(7.3, 13.19, -1.66, 13.35, 13.86, -1.22, reveal)
  box(7.3, 13.86, -1.66, 13.42, 13.99, -1.16, stone)
  for (let i = 0; i < 13; i++) ornament(f, 7.76 + i * 0.44, 13.53, -1.2, 0.203)
  for (const [x, r, y] of [[8.69, 0.71, 16.21], [10.59, 0.98, 17.45], [12.64, 0.49, 15.78]]) {
    box(x - r, 13.97, -2.86, x + r, y - 1.06, -1.45, stone)
    face([[x - r - 0.16, y - 1.06, -1.37], [x, y, -1.37], [x + r + 0.16, y - 1.06, -1.37]], ashlar)
    if (r > 0.9) sash(f, x, 14.04, 1.18, y - 15.18, -1.45, false)
  }
}

function steps(f) {
  const { box } = f
  box(7.28, -0.6, -1.58, 10.49, 1.57, -0.49, stone)
  for (let i = 0; i < 9; i++) {
    const z = -0.49 + i * 0.273, y = 1.57 - (i + 1) * 0.157
    box(7.42, -0.5, z, 10.34, y, z + 0.273, ashlar)
    box(7.4, y - 0.053, z + 0.22, 10.36, y, z + 0.296, stone)
  }
  for (const x of [7.34, 10.42]) {
    for (const z of [-0.69, 1.74]) {
      const y = z > 0 ? 1.05 : 2.53
      box(x - 0.149, -0.52, z - 0.15, x + 0.149, y, z + 0.15, stone)
      box(x - 0.19, y, z - 0.19, x + 0.19, y + 0.09, z + 0.19, coping)
    }
    for (let i = 0; i < 14; i++) {
      const z = -0.52 + i * 0.164, y = 2.5 - 0.61 * (z + 0.52)
      box(x - 0.026, y - 1.04, z, x + 0.026, y, z + 0.041, iron)
    }
    f.face([[x, 2.54, -0.56], [x, 1.17, 1.73], [x, 1.09, 1.73], [x, 2.46, -0.56]], iron)
  }
}

function elevation(f) {
  const { box } = f
  for (const [l, r, z] of [[0, 6.47, 0], [6.47, 13.31, -1.61]]) {
    rect(f, l, -0.61, r, 6.03, z + 0.014, ashlar)
    const tones = [0x926e5d, 0x886354, 0x956f5e, 0x906a5b]
    for (let i = 0; i < 14; i++) {
      const y = 0.22 + i * 0.411
      for (let j = 0; j < 6; j++) {
        const a = l + 1.34 * j - 0.67 * (i % 2)
        if (a < r) rect(f, Math.max(l, a), y, Math.min(r, a + 1.326), y + 0.377,
          z + 0.032, tones[(i * 3 + j) % tones.length])
      }
    }
    box(l, 5.87, z - 0.03, r, 6.02, z + 0.148, reveal)
    box(l, 6.02, z - 0.02, r, 6.18, z + 0.217, stone)
    box(l, 1.88, z - 0.012, r, 2.01, z + 0.129, coping)
  }
  opening(f, 1.62, 0.945, 0)
  opening(f, 4.83, 0.91, 0)
  opening(f, 8.87, 0.9, -1.61, true)
  opening(f, 11.83, 0.856, -1.61)
  ornament(f, 3.29, 5.49, 0.15, 0.33)
  box(3.11, 3.54, -0.006, 3.51, 4.13, 0.27, stone)
  arch(f, 11.77, 0.18, 0.865, 0.68, -1.54, 0.149, stone, iron, 0)
  for (let i = -4; i <= 4; i++) {
    const x = 11.77 + i * 0.169
    rect(f, x, 0.18, x + 0.027, 0.79 - i * i * 0.016, -1.51, slate)
  }
  for (let i = 0; i < 4; i++) sash(f, 8.25 + i * 1.028, 6.9, 0.957, 2.23, -1.61)
  box(7.67, 9.12, -1.62, 11.96, 9.42, -1.42, stone)
  rect(f, 10.53, 10.03, 11.79, 11.32, -1.56, glass, 9.375)
  arch(f, 11.16, 11.32, 0.63, 0.71, -1.56, 0.176, ashlar, glass)
  rect(f, 10.53, 10.76, 11.79, 10.83, -1.51, oak)
  box(7.6, 9.91, -1.66, 13.29, 10.04, -1.48, coping)
  bow(f)
  gables(f)
  turret(f)
  steps(f)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, ring)
  elevation(f)
}
