import { rowFrame } from './row-frame.js'

const stone = 0xb7a99c, trim = 0xd5c7b3, shadow = 0x675d58, metal = 0xc0a47f
const bronze = 0x59412d, brass = 0xbf9457, lamp = 0xffcf79, glass = 0x333338

function panel(f, x, y, r, h, z, color, kind = 0) {
  f.face([[x, y, z], [r, y, z], [r, h, z], [x, h, z]], color, kind)
}

function strap(f, x, y, r, h, z, t, color) {
  const k = t / (2 * Math.hypot(x - r, h - y)), a = (h - y) * k, b = (x - r) * k
  f.face([[x + a, y + b, z], [r + a, h + b, z], [r - a, h - b, z], [x - a, y - b, z]], color)
}

function trellis(f, x) {
  for (const t of [x - 0.15, x + 0.15]) f.box(t - 0.022, 4.64, 1.74, t + 0.022, 10.1, 1.92, metal)
  for (let j = 0; j < 11; j++) {
    const y = 4.69 + j * 0.49
    strap(f, x - 0.15, y, x + 0.15, y + 0.49, 1.898, 0.042, metal)
    strap(f, x + 0.15, y, x - 0.15, y + 0.49, 1.904, 0.042, metal)
  }
  for (let i = -2; i <= 2; i++) {
    strap(f, x, 10.22, x + i * 0.09, 10.54 - i * i * 0.031, 1.892, 0.065, brass)
  }
}

function arch(f, l, r) {
  const p = i => [l + (r - l) * i / 20, 9.67 - 0.916 * (i / 10 - 1) ** 2]
  for (let i = 0; i < 20; i++) {
    strap(f, ...p(i), ...p(i + 1), 1.91, 0.074, trim)
    if (i < 5 || i >= 15) strap(f, ...p(i < 5 ? i + 1 : i), i < 5 ? l : r, 9.76, 1.884, 0.026, metal)
  }
  for (let i = 0; i < 8; i++) {
    const a = l + (r - l) * i / 8, b = l + (r - l) * (i + 1) / 8
    strap(f, a, 9.77, a, 10.03, 1.89, 0.025, metal)
    if (i % 2 === 0) {
      strap(f, a, 9.77, b, 10.03, 1.89, 0.025, metal)
      strap(f, a, 10.03, b, 9.77, 1.886, 0.025, metal)
    }
    // Repeated open loops in the shallow balcony rail.
    for (let j = 0; j < 20; j++) {
      const loop = k => [a + (b - a) * (0.5 + 0.398 * Math.sin(k * Math.PI / 5)),
        5.35 + 0.57 * Math.cos(k * Math.PI / 10)]
      strap(f, ...loop(j), ...loop(j + 1), 1.792, 0.018, metal)
    }
  }
}

function arcade(f) {
  f.box(0, 4.39, 0, 17.93, 4.64, 2.01, shadow)
  f.box(0, 4.61, 0, 17.93, 4.71, 2.06, brass)
  f.box(0, 5.93, 1.754, 17.93, 5.997, 1.83, metal)
  f.box(0, 9.76, 1.77, 17.93, 9.8, 1.93, metal)
  f.box(0, 10.02, 0, 17.93, 10.23, 1.98, metal)
  f.box(0, 10.21, 0, 17.93, 10.3, 2.02, trim)
  const xs = [0.77, 4.03, 7.36, 10.72, 13.91, 17.11]
  for (const x of [0.17, ...xs, 17.74]) trellis(f, x)
  for (let j = 1; j < xs.length; j++) arch(f, xs[j - 1] + 0.15, xs[j] - 0.15)
}

function entrance(f, l, r, count) {
  f.box(l - 0.12, 0, 0, r + 0.12, 2.63, 0.122, shadow)
  panel(f, l, 0, r, 2.54, 0.13, bronze)
  for (let j = 0; j < count; j++) {
    const a = l + j * (r - l) / count, b = a + (r - l) / count, x = (a + b) / 2
    panel(f, a + 0.048, 0.073, b - 0.048, 2.21, 0.149, 0x89552f)
    panel(f, a + 0.1, 1.18, b - 0.1, 2.11, 0.17, glass, 9.375)
    panel(f, a + 0.025, 2.276, b - 0.025, 2.482, 0.169, 0xdea45e, 9.25)
    for (let n = 0; n < 6; n++) panel(f, a + 0.09, 0.21 + n * 0.137, b - 0.09, 0.28 + n * 0.137, 0.175, bronze)
    f.box(a + 0.06, 1.01, 0.15, b - 0.06, 1.06, 0.22, brass)
    f.face([[x, 1.29, 0.19], [x + 0.142, 1.65, 0.19], [x, 2.03, 0.19], [x - 0.142, 1.65, 0.19]], brass)
  }
}

function canopy(f) {
  // Limit projection to 2.38 m to clear the generated lamp pole at x 2.69, z 2.59.
  // Retain the bronze framing and perimeter lamps, not the advertising faces or projecting blade.
  f.box(1.12, 3.22, 0, 17.58, 4.42, 2.264, bronze)
  for (const y of [3.08, 3.29, 4.68]) {
    f.box(1.07, y, 0, 17.63, y + 0.15, 2.36, brass)
    for (let i = 0; i < 115; i++) {
      const x = 1.1 + i * 0.144
      panel(f, x, y + 0.023, x + 0.08, y + 0.112, 2.375, lamp, 9.25)
    }
  }
  for (let j = 0; j < 8; j++) {
    const x = 1.12 + j * 2.0575
    f.box(x, 3.44, 2.17, x + 2.0575, 4.68, 2.31, 0x96784d)
    panel(f, x + 0.044, 3.51, x + 2.01, 4.62, 2.33, 0xcab58d)
  }
  for (let j = 0; j < 4; j++) {
    const z = 0.28 + j * 0.54
    f.box(1.17, 3.043, z, 17.53, 3.09, z + 0.08, lamp, 9.25)
  }
}

function opening(f, x, y, width, h, vent = false) {
  const a = x - width / 2, b = x + width / 2
  panel(f, a, y, b, h, 0.037, shadow)
  panel(f, a + 0.069, y + 0.058, b - 0.069, h - 0.11, 0.053, glass, 9.375)
  panel(f, a + 0.04, (y + h) / 2, b - 0.04, (y + h) / 2 + 0.057, 0.067, bronze)
  f.box(a - 0.03, y - 0.072, 0, b + 0.03, y, 0.143, trim)
  if (vent) {
    f.box(a + 0.074, y, 0, b - 0.074, y + 0.4, 0.29, trim)
    for (let i = 0; i < 6; i++) panel(f, a + 0.11, y + 0.043 + 0.054 * i, b - 0.11, y + 0.08 + 0.054 * i, 0.296, shadow)
  }
}

function street(f) {
  const w = f.length
  panel(f, 0, -0.72, w, 14.61, 0, stone)
  for (let j = 1; j <= 36; j++) panel(f, 0, j * 0.39, w, j * 0.39 + 0.024, 0.012, 0xaa9c8f)
  panel(f, 0, 0, w, 0.514, 0.026, shadow)
  for (const [y, h, z, color] of [[13.7, 13.84, 0.16, shadow], [13.84, 14.34, 0.12, stone],
    [14.34, 14.55, 0.36, shadow], [14.55, 14.7, 0.58, trim]]) f.box(0, y, -0.25, w, h, z, color)
  for (const x of [22.97, 26.41]) {
    opening(f, x, 4.08, 0.84, 5.7, true)
    opening(f, x, 7.07, 0.84, 8.48, true)
    opening(f, x, 10.09, 0.84, 11.54, true)
  }
  for (const x of [2.31, 4.95, 14.61, 17.12]) opening(f, x, 8.94, 0.91, 9.99, true)
  for (const x of [2.5, 4.2, 11.89, 14.6, 16.92]) opening(f, x, 5.54, 0.87, 7.44)
  opening(f, 7.47, 5.54, 2.89, 7.47)
  entrance(f, 2.06, 5.07, 4)
  entrance(f, 5.98, 10.67, 6)
  for (const x of [1.06, 5.52, 11.25, 13.34, 15.66, 18.51, 25.12]) {
    const w = x === 5.52 || x === 11.25 ? 0.48 : 0.94
    f.box(x - w / 2, 0.68, 0, x + w / 2, 2.36, 0.11, bronze)
    panel(f, x - w / 2 + 0.039, 0.74, x + w / 2 - 0.039, 2.3, 0.129, 0x967c5c)
  }
  for (const [l, r] of [[19.64, 23.56], [26.81, 28.4]]) {
    panel(f, l, 0, r, 2.61, 0.064, bronze)
    for (let x = l + 0.08; x + 0.65 < r; x += 0.77) panel(f, x, 0.14, x + 0.65, 2.5, 0.08, 0x755c49)
  }
  panel(f, 18.21, 3.04, w, 3.79, 0.08, shadow)
  f.box(18.21, 3.77, 0, w, 3.91, 0.32, metal)
  arcade(f)
  canopy(f)
}

function roofs(f) {
  const w = f.length, end = 26.946, cut = 19.76, step = 4.33
  // The far edge of the mapped parallelogram is offset by 0.281 m.
  const point = (x, d, y) => [x - 0.28069 * d / end, y, -d]
  const strip = (x, r, d, t, y, h = y) => f.face([point(x, d, y), point(r, d, y), point(r, t, h), point(x, t, h)], 0x797675, 5)
  function wall(x, d, r, t, y, h, base, color) {
    f.face([point(x, d, base), point(r, t, base), point(r, t, h), point(x, d, y)], color)
  }
  // Lower roof: held-out spatial cells constrain the central ridge and the fall to the left.
  function low(x, d) {
    const across = Math.max(0, 11.39 - x)
    return 15.794 - 0.2604 * across - Math.abs(d - 15.307) * (0.12659 - 0.01218 * across)
  }
  const grid = [0, 2.85, 5.7, 8.55, 11.39, cut]
  const depths = [0, 2.165, step, 7.07, 9.82, 12.56, 15.307, 18.22, 21.13, 24.04, end]
  for (let i = 1; i < depths.length; i++) {
    const d = depths[i - 1], t = depths[i]
    wall(0, d, 0, t, low(0, d), low(0, t), -0.72, stone)
    for (let j = 1; j < grid.length; j++) {
      const a = grid[j - 1], b = grid[j]
      const p = (u, v) => point(u, v, low(u, v))
      f.face([p(a, d), p(b, d), p(b, t), p(a, t)], 0x928579, 5)
      if (t === end) wall(a, t, b, t, low(a, t), low(b, t), -0.72, stone)
    }
  }
  // Central flat patch, then a higher setback on the street-right part of the lot.
  f.box(9.04, 11.7, -step, 14.94, 15.1, -0.18, 0xa5988b)
  strip(cut, w, 0, step, 15.52)
  strip(cut, w, step, end, 19.52)
  wall(cut, 0, w, 0, 16.1, 16.1, 14.61, stone)
  wall(cut, 0, cut, step, 15.52, 15.52, 12.1, stone)
  wall(w, 0, w, step, 15.52, 15.52, -0.72, stone)
  wall(cut, step, w, step, 19.52, 19.52, 15.52, 0xa99b90)
  wall(cut, step, cut, end, 19.52, 19.52, 12.1, 0x8d7466)
  wall(w, step, w, end, 19.52, 19.52, -0.72, stone)
  wall(cut, end, w, end, 19.52, 19.52, -0.72, stone)
  f.box(cut - 0.04, 19.52, -4.63, w - 0.06, 20.34, -4.34, shadow)
  f.box(19.66, 19.52, -21.18, 19.88, 20.34, -4.63, shadow)
  f.box(12.4, 15.1, -16.27, 14.72, 18.04, -13.99, shadow)
  for (const d of [10.98, 15.23]) f.box(22.77, 19.52, -d - 3.55, 26.41, 22.07, -d, shadow)
}

export function draw(m, { ring: [a, b] }) {
  const f = rowFrame(m, a, b, -0.68)
  roofs(f)
  street(f)
}
