import { rowFrame } from '../../row-frame.js'

// Brick Presbyterian Church, Park Avenue. +x is uptown; -z is into the lot.
const brick = 0x934d3e, slate = 0x787679, shadow = 0x4b3330
const ridge = 10.46, eave = 13.4, peak = 18.38, end = 21.28

function hall({ face, box }) {
  // Two near-constant cross slopes; keep the slightly tapered rear corners.
  for (const [x, rear, y, d] of [[0, -0.13, eave, 40.93], [end, 21.3, 13.23, 41.05]]) {
    face([[x, -1, -3.6], [rear, -1, -d], [rear, y, -d], [x, y, -3.6]], brick, 0, 0.87)
    face([[x, 13.16, 0], [x, 13.16, -3.6], [x, y, -3.6], [x, y, 0]], trim)
    face([[x, y, 0], [rear, y, -d], [ridge, peak, -41], [ridge, peak, 0]], slate)
  }
  face([[-0.13, -1, -40.93], [21.3, -1, -41.05], [21.3, 13.23, -41.05], [-0.13, eave, -40.93]], brick)
  face([[-0.13, eave, -40.93], [21.3, 13.23, -41.05], [ridge, peak, -41]], brick)
  // Lower wing with a short flat section before the raised rear cap.
  box(21, -1, -41, 28.6, 7.93, -8.1, brick)
  box(21, 7.92, -41, 28.6, 8.36, -25.7, slate)
  box(21.25, 8.35, -41, 28, 11.14, -35.7, shadow)
  for (const x of [21.1, 28.55]) {
    face([[x, 7.93, -8.1], [x, 7.93, -25.7], [24.7, 10.05, -25.7], [24.7, 10.05, -8.1]], slate)
  }
  for (const d of [8.1, 25.7]) {
    face([[21.1, 7.93, -d], [28.55, 7.93, -d], [24.7, 10.05, -d]], brick)
  }
}

const stone = 0xeee4d6, trim = 0xd1bfaa, recess = 0x382f30, glass = 0x44494d
const gold = 0xb89a55, bronze = 0x5b503e, axis = 10.45
const pi = Math.PI

function panel(f, x, y, z, width, height, color, kind = 0) {
  const l = x - width / 2, r = l + width
  f.face([[l, y, z], [r, y, z], [r, y + height, z], [l, y + height, z]], color, kind)
}

function band(f, x, y, z, w, h, t, color) {
  f.box(x - w / 2, y, z - t, x + w / 2, y + h, z, color)
}

function rod(f, [x, y], [u, v], z, width, color) {
  const k = width / (2 * Math.hypot(u - x, v - y)), a = k * (v - y), b = k * (x - u)
  f.face([[x + a, y + b, z], [u + a, v + b, z], [u - a, v - b, z], [x - a, y - b, z]], color)
}

function disk(f, x, y, z, r, color, n = 20) {
  const pt = i => [x + r * Math.cos(i * 2 * pi / n), y + r * Math.sin(i * 2 * pi / n), z]
  for (let i = 0; i < n; i++) f.face([[x, y, z], pt(i), pt(i + 1)], color)
}

function arch(f, x, y, z, r, w, color, border) {
  const pt = (i, a) => [x + a * Math.cos(i * pi / 12), y + a * Math.sin(i * pi / 12), z]
  for (let i = 0; i < 12; i++) {
    f.face([[x, y, z], pt(i, r), pt(i + 1, r)], color)
    f.face([pt(i, r), pt(i, r + w), pt(i + 1, r + w), pt(i + 1, r)], border)
  }
}

function turned(f, x, z, n, profile) {
  for (let j = 1; j < profile.length; j++) {
    const [y, r] = profile[j - 1], [t, s, color] = profile[j]
    const point = (i, h, a) => [x + a * Math.sin(i * 2 * pi / n), h, z + a * Math.cos(i * 2 * pi / n)]
    for (let i = 0; i < n; i++) {
      f.face([point(i, y, r), point(i + 1, y, r), point(i + 1, t, s), point(i, t, s)], color, 0,
        t === y ? 0.81 : 0.87 + 0.13 * Math.cos((i + 1) * 2 * pi / n))
    }
  }
}

function porch(f) {
  const { box, face } = f
  // Deep portico behind two freestanding columns and two pairs of flat brick pilasters.
  box(0, -1, -3.62, end, 13.05, -3.48, 0x68362e)
  box(0, -1, -3.49, 4.55, 11.65, -1.15, brick)
  box(16.29, -1, -3.49, end, 11.65, -1.15, brick)
  for (const x of [0.87, 3.99, 16.86, 20.42]) {
    band(f, x, -0.5, -0.85, 1.18, 11.37, 0.36, brick)
    band(f, x, 10.81, -0.76, 1.26, 0.23, 0.6, trim)
    band(f, x, 11.04, -0.68, 1.48, 0.16, 0.6, stone)
  }
  box(4.48, -0.6, -3.6, 16.35, 0.54, -1.78, trim)
  for (let i = 0; i < 3; i++) box(4.5, -0.34, -1.81, 16.32, 0.18 * i, -0.53 - i * 0.42, stone)
  for (const x of [8.13, 12.67]) {
    turned(f, x, -1.02, 16, [[0, 0.72], [0.24, 0.72, trim], [0.31, 0.76, stone], [0.49, 0.76, stone],
      [0.61, 0.63, trim], [0.85, 0.61, stone], [0.9, 0.67, trim], [1, 0.66, stone], [1.05, 0.59, trim],
      [10.05, 0.48, stone], [10.13, 0.53, trim], [10.32, 0.49, stone], [10.84, 0.74, trim]])
    band(f, x, 10.84, -0.21, 1.55, 0.28, 1.6, stone)
    for (const dx of [-0.48, 0, 0.48]) disk(f, x + dx, 10.64, -0.29, 0.17, stone, 10)
  }
  for (const x of [6.15, axis, 14.57]) {
    band(f, x, 0.53, -3.24, 2.08, 3.65, 0.3, trim)
    panel(f, x, 0.54, -3.22, 1.7, 3.45, recess)
    for (const dx of [-0.38, 0.38]) {
      panel(f, x + dx, 0.56, -3.19, 0.73, 3.32, stone)
      disk(f, x + dx * 0.35, 2, -3.15, 0.05, bronze, 8)
    }
    band(f, x, 4, -3.06, 2.3, 0.26, 0.46, stone)
    if (x === axis) {
      face([[x - 1.26, 4.26, -3.13], [x + 1.26, 4.26, -3.13], [x, 5.56, -3.13]], trim)
      for (const s of [-1, 1]) rod(f, [x, 5.52], [x + s * 1.32, 4.4], -3.02, 0.18, stone)
      disk(f, x, 4.76, -3, 0.35, stone)
    }
    band(f, x, 6.02, -3.08, 2.19, 0.2, 0.42, stone)
    panel(f, x, 6.22, -3.41, 1.72, 2.76, glass, 9.375)
    arch(f, x, 8.98, -3.4, 0.86, 0.15, glass, trim)
    for (let i = -2; i <= 2; i++) panel(f, x + i * 0.43, 6.22, -3.36, 0.046, 2.76 + Math.sqrt(4 - i * i) * 0.43, trim)
    for (let j = 1; j <= 5; j++) panel(f, x, 6.22 + j * 0.55, -3.33, 1.73, 0.043, trim)
  }
  box(0, 11.2, -3.6, end, 13.16, -0.68, brick)
  box(-0.05, 11.1, -3.6, end, 11.4, -0.34, stone)
  box(0, 11.4, -3.6, end, 12.58, -0.49, trim)
  for (const x of [0.94, 4, 8.13, 12.67, 16.86, 20.38]) disk(f, x, 11.92, -0.43, 0.26, 0xb59c7c, 12)
  box(-0.18, 12.49, -3.55, end + 0.16, 12.82, -0.21, shadow)
  box(-0.3, 12.82, -3.6, end + 0.26, 13.17, 0.18, stone)
  face([[0, 13.16, -0.15], [end, 13.16, -0.15], [ridge, peak, -0.15]], brick)
  for (const x of [0, end]) {
    rod(f, [x, 13.08], [ridge, 18.28], 0.01, 0.54, trim)
    rod(f, [x, 13.27], [ridge, 18.43], 0.13, 0.21, stone)
  }
  // Shield flanked by swags with pendant ends.
  panel(f, axis, 14.35, 0, 1.98, 1.97, stone)
  disk(f, axis, 14.64, 0.02, 0.86, stone)
  disk(f, axis, 16.05, 0.03, 0.78, stone)
  for (const s of [-1, 1]) {
    disk(f, axis + s * 2.48, 15.64, 0.02, 0.26, stone, 12)
    rod(f, [axis + s * 2.48, 15.53], [axis + s * 2.48, 14.03], 0, 0.27, stone)
    for (let i = 0; i < 7; i++) {
      const p = t => [axis + s * (0.66 + 1.8 * t), 15.68 - 0.49 * Math.sin(pi * t)]
      rod(f, p(i / 7), p((i + 1) / 7), 0.07, 0.32, stone)
    }
  }
}

function stage(f, bottom, top, r, cut, color) {
  const a = r - cut
  const ring = [[a, r], [r, a], [r, -a], [a, -r], [-a, -r], [-r, -a], [-r, a], [-a, r]]
  for (let i = 0; i < 8; i++) {
    const pt = (j, h) => [ring[j%8][0], h, ring[j%8][1]]
    f.face([pt(i, bottom), pt(i + 1, bottom), pt(i + 1, top), pt(i, top)], color, 0, i%2?1:0.81)
    f.face([pt(i, top), pt(i + 1, top), [0, top, 0]], color)
  }
}

function tower(f) {
  f.box(axis - 3.01, 16, -9.25, axis + 3.01, 23.41, -3.29, brick)
  for (const [y, r, h, c] of [[23.1, 3.14, 0.18, trim], [23.28, 3.29, 0.21, stone], [23.49, 3.12, 0.32, trim]]) {
    f.box(axis - r, y, -6.27 - r, axis + r, y + h, -6.27 + r, c)
  }
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    turned(f, axis + s * 2.77, -6.27 + t * 2.77, 10, [[23.81, 0.29], [24.08, 0.19, stone], [24.59, 0.37, trim],
      [24.69, 0.39, stone], [24.86, 0.09, stone], [25.12, 0.04, stone]])
  }
  for (let side = 0; side < 4; side++) {
    const c = Math.cos(side * pi / 2), s = Math.sin(side * pi / 2)
    const g = {face: (loop, ...style) => f.face(loop.map(([x, y, z])=>[axis + x * c + z * s, y, -6.27 + z * c - x * s]), ...style)}
    if (side === 0) {
      for (const args of [[23.81, 25, 2.72, 1.15, trim], [25, 25.22, 2.88, 1.22, stone],
        [25.22, 30.24, 2.68, 1.1, stone], [30.24, 30.54, 2.8, 1.2, trim], [30.54, 30.74, 3.03, 1.32, stone],
        [30.74, 31.82, 2.38, 1.04, trim], [31.82, 32.02, 2.55, 1.09, stone], [32.02, 35.74, 2.38, 1.04, stone],
        [35.74, 36.07, 2.5, 1.12, trim], [36.07, 36.29, 2.61, 1.14, stone]]) stage(g, ...args)
    }
    // Clock hands and the two orders of round-headed openings.
    disk(g, 0, 21.14, 3.035, 1.04, stone, 36)
    for (let i = 0; i < 12; i++) {
      const p = t=>[Math.sin(i * pi / 6) * t, 21.14 + Math.cos(i * pi / 6) * t]
      rod(g, p(0.77), p(0.96), 3.052, 0.074, bronze)
      if (i%3 === 0) rod(g, p(1.04), p(1.32), 3.04, 0.22, trim)
    }
    rod(g, [0, 21.14], [-0.29, 21.67], 3.061, 0.095, bronze)
    rod(g, [0, 21.14], [0.72, 20.75], 3.067, 0.075, bronze)
    for (const [z, b, t, r] of [[2.68, 25.6, 28.8, 0.83], [2.38, 32.36, 34.63, 0.64]]) {
      for (const sign of [-1, 1]) {
        panel(g, sign * (r + 0.13), b, z + 0.025, 0.26, t - b, trim)
        panel(g, sign * (r + 0.56), b - 0.39, z + 0.034, 0.125, t - b + 1.48, trim)
      }
      panel(g, 0, b, z + 0.04, r * 2, t - b, recess)
      arch(g, 0, t, z + 0.04, r, 0.18, recess, trim)
      const shutter = b < 30
      for (let i = 1; i <= (shutter?13:6); i++) {
        const y = b + i * (shutter?0.282:0.443)
        panel(g, 0, y, z + 0.07, 2 * Math.sqrt(r * r - Math.max(y - t, 0)**2), shutter?0.15:0.059, shutter?0x928c64:stone)
      }
      if (!shutter) for (let i = -2; i <= 2; i++) panel(g, i * 0.225, b, z + 0.08, 0.052, t - b + Math.sqrt(r * r - (i * 0.225)**2), stone)
    }
    for (let i = -5; i <= 5; i++) panel(g, i * 0.273, 30.22, 2.84, 0.122, 0.157, shadow)
  }
  // Bell-shaped roof and gilt globe at the finial.
  turned(f, axis, -6.27, 16, [[36.29, 2.48], [36.8, 2.41, trim], [37.24, 2.23, slate], [37.94, 1.35, slate],
    [38.83, 0.83, slate], [39.84, 0.54, slate], [40.02, 0.61, trim], [40.27, 0.3, slate], [41.21, 0.21, bronze],
    [41.48, 0.38, gold], [41.83, 0.41, gold], [42.16, 0.28, gold], [42.31, 0.07, gold], [44.71, 0.035, gold]])
  f.face([[axis - 0.59, 43.81, -6.27], [axis + 0.49, 44.56, -6.27], [axis - 0.43, 44.29, -6.27]], gold)
}

function annex(f) {
  const corners = [[21, 5.05], [23.15, 3.13], [26.8, 3.1], [27.77, 4.16], [27.79, 7.81], [28.58, 8.25], [21, 8.25]]
  for (const [i, [x, d]] of corners.entries()) {
    const [u, t] = corners[(i + 1)%corners.length]
    f.face([[x, -1, -d], [u, -1, -t], [u, 8.08, -t], [x, 8.08, -d]], brick)
    f.face([[x, 8.08, -d], [u, 8.08, -t], [u, 8.36, -t], [x, 8.36, -d]], stone)
    f.face([[x, 8.36, -d], [u, 8.36, -t], [24.7, 10.62, -6.15]], slate)
  }
  const x = 25.22
  band(f, x, 0, -2.96, 2.14, 3.81, 0.33, trim)
  panel(f, x, 0.56, -2.94, 1.68, 3.03, stone)
  panel(f, x, 0.57, -2.91, 0.04, 2.97, bronze)
  band(f, x, 3.8, -2.78, 2.44, 0.21, 0.41, stone)
  band(f, x, 5.43, -3, 1.41, 1.41, 0.22, stone)
  disk(f, x, 6.13, -2.97, 0.5, recess)
  for (const a of [0, pi / 4, pi / 2, 3 * pi / 4]) {
    const pt = k=>[x + k * Math.cos(a), 6.13 + k * Math.sin(a)]
    rod(f, pt(-0.47), pt(0.47), -2.95, 0.046, trim)
  }
  for (let i = 0; i < 4; i++) band(f, x, -0.14, -1.63 - i * 0.32, 2.54, 0.28 + i * 0.14, 1.81 - i * 0.32, stone)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  hall(f)
  porch(f)
  tower(f)
  annex(f)
}
