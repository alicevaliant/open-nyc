import { rowFrame } from './row-frame.js'

const stone = 0x82796e, brown = 0x926554, pale = 0xf5ecda, shadow = 0x493d3b
const iron = 0x31363c, glass = 0x425562, roof = 0x545255

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function coursing(f, length) {
  const rock = [0x797570, 0x777069, 0x716b66, 0x867b70, 0x766e6a]
  for (let i = 0; i < 38; i++) {
    const h = i * 0.29
    for (let j = 0; j * 0.72 - 0.36 < length; j++) {
      const x = j * 0.72 - (i % 2) * 0.36
      if (x < length - 0.03)
        panel(f, Math.max(x, 0), h, Math.min(x + 0.7, length), h + 0.27, 0.012, rock[(j * 7 + i * 3 + i * j) % 5])
    }
    const w = i % 2 ? 0.37 : 0.66
    for (const l of [0, length - w]) f.box(l, h, -0.04, l + w, h + 0.269, 0.09, brown)
  }
  for (const [bottom, top, out, color] of [
    [10.98, 11.09, 0.16, pale], [11.09, 11.18, 0.19, shadow], [11.18, 11.72, 0.15, pale],
    [11.72, 11.82, 0.28, shadow], [11.82, 12, 0.36, pale],
  ]) f.box(-out, bottom, -0.08, length + out, top, out, color)
}

function lancet(f, x, entry, tall) {
  const rad = entry ? 1.08 : 1.02, l = x - rad, r = x + rad
  const base = entry ? 0.76 : tall ? 2.45 : 6.11
  const spring = entry ? 3.53 : tall ? 8.22 : 8.33
  const rise = (entry ? 5.57 : tall ? 10.18 : 10.39) - spring
  for (const u of [l - 0.18, r]) f.box(u, base, -0.045, u + 0.18, spring, 0.18, brown)
  f.box(l - 0.19, base - 0.115, -0.04, r + 0.19, base, 0.21, brown)
  panel(f, l, base, r, spring, 0.055, entry ? 0xac1321 : glass, entry ? 0 : 9.375)
  // Parabolic half-width shrinks to a point. Tracery follows the narrowing head.
  for (const sign of [-1, 1]) {
    const p = (t, extra, z) => [x + sign * (rad + extra) * (1 - t * t), spring + t * (rise + extra), z]
    for (let i = 0; i < 10; i++) {
      const t = i / 10, u = (i + 1) / 10
      const fan = [[x, spring, 0.053], p(t, 0, 0.053), p(u, 0, 0.053)]
      f.face(fan, 0x758185, 9.375)
      for (const [a, b, z, color] of [[-0.064, 0, 0.102, pale], [0, 0.18, 0.18, brown]])
        f.face([p(t, a, z), p(u, a, z), p(u, b, z), p(t, b, z)], color)
      f.face([p(t, 0, 0.09), p(u, 0, 0.09), p(u, 0, 0.18), p(t, 0, 0.18)], shadow)
      f.face([p(t, 0.18, 0.01), p(u, 0.18, 0.01), p(u, 0.18, 0.18), p(t, 0.18, 0.18)], brown)
    }
    for (const s of [-0.39, 0.46]) {
      const a = x + sign * rad * s, b = x + sign * rad * 0.45
      f.face([[a - 0.023, spring, 0.09], [a + 0.023, spring, 0.09],
        [b + 0.023, spring + rise * 0.74, 0.09], [b - 0.023, spring + rise * 0.74, 0.09]], pale)
    }
  }
  panel(f, x - 0.033, spring, x + 0.033, spring + rise, 0.103, pale)
  f.box(l, spring - 0.065, 0.02, r, spring + 0.046, 0.147, pale)
  if (entry) {
    for (let j = 0; j < 4; j++) {
      const a = l + rad * j / 2 + 0.03, b = a + rad / 2 - 0.06
      panel(f, a, base + 0.03, b, spring - 0.08, 0.074, 0xdc1e27)
      for (const y of [0.98, 1.84, 2.7]) {
        panel(f, a + 0.074, y, b - 0.074, y + 0.58, 0.083, 0xab1122)
        panel(f, a + 0.11, y + 0.03, b - 0.11, y + 0.55, 0.095, 0xca1522)
      }
    }
    for (let i = 0; i < 4; i++) f.box(l - 0.24, -0.15, i * 0.32, r + 0.24, base * (1 - i / 4), (i + 1) * 0.32, stone)
  } else {
    for (let j = 0; j <= 6; j++) {
      const a = l + rad * j / 3, w = j % 6 ? 0.018 : 0.045
      panel(f, a - w, base, a + w, spring, 0.099, pale)
    }
    const bars = tall ? 12 : 4
    for (let i = 0; i < bars; i++) {
      const h = base + (spring - base) * i / bars, w = i % 3 ? 0.018 : 0.044
      panel(f, l, h - w, r, h + w, 0.106, pale)
    }
  }
}

function gable(f) {
  for (let i = 0; i < 19; i++) {
    const y = 12 + i * 0.29
    const run = (18.41 - y - 0.27) / 0.60253
    for (let j = -14; j < 15; j++) {
      const x = 10.66 + j * 0.72 - (i % 2) * 0.36
      const l = Math.max(x, 10.66 - run), r = Math.min(x + 0.7, 10.66 + run)
      if (r - l > 0.02) panel(f, l, y, r, y + 0.27, 0.012, (j + i) % 3 ? 0x797570 : stone)
    }
  }
  for (const end of [0, f.length]) {
    const eave = end ? 12.21 : 11.984
    function p(t, dy, z) {
      return [end + (10.66 - end) * t, eave + (18.41 - eave) * t + dy, z]
    }
    for (const [lo, hi, z, color] of [[-0.48, -0.23, 0.12, shadow], [-0.23, 0.03, 0.31, pale], [0.03, 0.11, 0.34, roof]]) {
      f.face([p(0, lo, z), p(1, lo, z), p(1, hi, z), p(0, hi, z)], color)
      f.face([p(0, hi, 0), p(1, hi, 0), p(1, hi, z), p(0, hi, z)], color)
    }
    for (let i = 2; i < 24; i++) {
      const t = i / 24, u = t + 0.018
      f.face([p(t, -0.45, 0.22), p(u, -0.45, 0.22), p(u, -0.23, 0.22), p(t, -0.23, 0.22)], pale)
    }
  }
  const x = 10.42, base = 13.9
  const arch = (i, r, z) => [x + (2.36 + r) * Math.cos(i * Math.PI / 20), base + (1.6 + r) * Math.sin(i * Math.PI / 20), z]
  for (let i = 0; i < 20; i++) {
    f.face([[x, base, 0.04], arch(i, 0, 0.04), arch(i + 1, 0, 0.04)], glass, 9.375)
    f.face([arch(i, 0, 0.16), arch(i, 0.2, 0.16), arch(i + 1, 0.2, 0.16), arch(i + 1, 0, 0.16)], brown)
  }
  for (let i = -5; i <= 5; i++) {
    const a = x + i * 0.4
    panel(f, a - 0.043, base, a + 0.043, base + 1.6 * Math.sqrt(1 - (0.4 * i / 2.36) ** 2), 0.08, pale)
  }
  f.box(x - 2.64, base - 0.12, -0.06, x + 2.64, base, 0.2, brown)
}

function belfry(f) {
  const x = 10.66, z = -3.6, w = 2.81
  f.box(x - w, 16, z - w, x + w, 23.83, z + w, pale)
  for (const y of [18.83, 23.79]) f.box(x - 2.95, y, z - 2.95, x + 2.95, y + 0.14, z + 2.95, iron)
  for (const [u, v] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const p = (a, h, b) => [x + a * u - b * v, h, z + a * v + b * u]
    f.face([p(-2.95, 23.93, 2.95), p(2.95, 23.93, 2.95), [x, 24.655, z]], roof)
    const side = { face: (points, color) => f.face(points.map(q => p(...q)), color) }
    for (const l of [-w, w - 0.17]) panel(side, l, 18.97, l + 0.17, 23.79, 2.832, 0xc0bfb8)
    for (let i = 0; i < 25; i++) panel(side, -w, 19 + i * 0.19, w, 19.022 + i * 0.19, 2.822, 0xd6d0c7)
    panel(side, -1.03, 20.1, 1.03, 22.61, 2.86, iron)
    for (let i = 0; i < 12; i++) {
      const t = (i - 6) / 6, s = t + 1 / 6
      side.face([[t * 1.03, 22.61, 2.86], [s * 1.03, 22.61, 2.86],
        [s * 1.03, 23.08 - s * s * 0.38, 2.86], [t * 1.03, 23.08 - t * t * 0.38, 2.86]], iron)
    }
    for (let i = 1; i < 18; i++) {
      const h = 20.1 + i * 0.15
      panel(side, -1, h, 1, h + 0.041, 2.88, 0x73777b)
    }
    panel(side, -0.027, 20.1, 0.027, 23.03, 2.9, 0xa9a8a4)
  }
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m, ring[0], ring[1], -0.68)
  const side = rowFrame(m, ring[5], ring[0], -0.68)
  // Front, ridge, north wall and rear notch in the local Market Street frame.
  const plan = [[0, 0], [10.66, 0], [f.length, 0], [20.932, 25.04], [10.66, 25.075],
    [3.639, 25.099], [3.443, 23.299], [0.245, 23.192]]
  const top = plan.map(([x, d]) => [x, 18.41 - 0.60253 * Math.abs(x - 10.66), -d])
  for (let i = 0; i < top.length; i++) {
    const a = top[i], b = top[(i + 1) % top.length]
    f.face([[a[0], -0.36, a[2]], [b[0], -0.36, b[2]], b, a], i === 0 || i === 1 || i === 7 ? 0x999187 : stone)
  }
  for (const part of [[1, 2, 3, 4], [1, 4, 5, 6], [0, 1, 6, 7]]) f.face(part.map(i => top[i]), roof)
  coursing(f, f.length)
  coursing(side, side.length)
  f.box(0, 5.96, -0.035, f.length, 6.08, 0.105, brown)
  for (const x of fit.axes) {
    lancet(f, x, true, false)
    lancet(f, x, false, false)
  }
  for (const d of fit.henryDepths) lancet(side, side.length - d, false, true)
  gable(f)
  belfry(f)
}
