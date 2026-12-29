import { rowFrame } from './row-frame.js'

const brick = 0xb9a688, buff = 0xcab899, cream = 0xe0d5c3, terra = 0x998267
const bronze = 0x726250, iron = 0x433e3a, blue = 0x607483, gold = 0xbba47e

// Work in the same survey frame for both faces. Court runs right to left
// from the corner, so u is negative depth and projection is toward the east.
function court(f) {
  return {
    face(points, ...args) {
      f.face(points.map(([x, y, z]) => [-z, y, x]), ...args)
    },
    box(l, y, z, r, h, t, color) {
      f.box(-t, y, l, -z, h, r, color)
    },
  }
}

function panel(f, x, y, r, h, z, color, kind = 0) {
  f.face([[x, y, z], [r, y, z], [r, h, z], [x, h, z]], color, kind)
}

function light(f, x, y, z, w, h, divided = false) {
  const l = x - w / 2, r = x + w / 2
  panel(f, l - 0.08, y - 0.1, r + 0.08, y + h + 0.1, z + 0.042, iron)
  panel(f, l, y, r, y + h, z + 0.063, blue, 9.375)
  panel(f, l, y + 0.55 * h, r, y + 0.55 * h + 0.08, z + 0.083, iron)
  if (divided) panel(f, x - 0.041, y, x + 0.041, y + h, z + 0.09, iron)
  panel(f, l - 0.1, y - 0.18, r + 0.1, y - 0.12, z + 0.11, buff)
}

function belt(f, l, r, y, z, brackets) {
  f.box(l, y, z - 0.05, r, y + 0.93, z + 0.14, bronze)
  f.box(l - 0.22, y + 0.93, z - 0.06, r + 0.22, y + 1.22, z + 0.41, terra)
  f.box(l - 0.47, y + 1.22, z - 0.1, r + 0.47, y + 1.6, z + 0.52, buff)
  for (let i = 0; i < brackets; i++) {
    const x = l + (i + 0.5) * (r - l) / brackets
    f.box(x - 0.14, y + 0.15, z + 0.1, x + 0.14, y + 0.93, z + 0.32, gold)
  }
}

function arches(f, l, r, count) {
  const step = (r - l) / count
  f.box(l, 61, -0.18, r, 65.3, 0.09, buff)
  f.box(l, 61.1, 0, r, 61.43, 0.36, terra)
  f.box(l, 64.94, 0, r, 65.3, 0.43, buff)
  for (let i = 0; i < count; i++) {
    const x = l + (i + 0.5) * step, rad = step * 0.37
    panel(f, x - rad, 61.43, x + rad, 63.55, 0.112, bronze)
    if (i % 4 !== 3) light(f, x, 61.57, 0.106, rad * 1.43, 1.6)
    const arc = (i, radius, z) => [x + radius * Math.cos(i * Math.PI / 8),
      63.55 + radius * Math.sin(i * Math.PI / 8), z]
    for (let j = 0; j < 8; j++) {
      f.face([[x, 63.55, 0.112], arc(j, rad, 0.112), arc(j + 1, rad, 0.112)], bronze)
      f.face([arc(j, rad, 0.14), arc(j, rad + 0.12, 0.22),
        arc(j + 1, rad + 0.12, 0.22), arc(j + 1, rad, 0.14)], terra)
    }
    const p = x - step / 2
    f.box(p - 0.105, 61.43, 0.08, p + 0.105, 63.54, 0.27, cream)
    f.box(p - 0.17, 63.36, 0.07, p + 0.17, 63.59, 0.33, gold)
  }
}

function shoulder(f, l, r, axes) {
  // Below the photographed pale band only continue the pier rhythm.
  f.box(l, -0.58, -0.07, r, 17.52, 0.07, cream)
  for (const x of axes) {
    for (let j = 0; j < 4; j++) {
      const y = 0.58 + 4.03 * j
      light(f, x, y, 0.08, 2.82, 3.01, true)
    }
    f.box(x - 1.95, 0, 0.06, x - 1.5, 16.26, 0.32, buff)
    f.box(x - 2.08, 16.15, 0.07, x - 1.37, 16.45, 0.42, cream)
    panel(f, x - 1.55, 17.5, x + 1.55, 20.33, 0.02, bronze)
    light(f, x, 17.78, 0.022, 2.3, 1.79, true)
    for (let i = -3; i <= 3; i++)
      panel(f, x + 0.39 * i - 0.1, 19.8, x + 0.39 * i + 0.1, 20.28, 0.08, gold)
  }
  f.box(l, 16.9, -0.02, r, 17.48, 0.46, cream)
  f.box(l, 20.34, 0, r, 20.68, 0.31, bronze)
  for (const [i, x] of axes.entries()) {
    const end = i === 0 || i === axes.length - 1
    const off = end ? 0.68 : 1.02
    f.box(x - 0.17, 20.68, -0.04, x + 0.17, 59.9, 0.16, buff)
    for (let j = 0; j < 12; j++) {
      const y = 20.96 + 3.33 * j
      for (const sign of [-1, 1]) {
        const a = x + sign * off
        light(f, a, y, 0, end ? 0.82 : 1.25, 1.87)
        if (j < 11) panel(f, a - 0.54, y + 2.11, a + 0.54, y + 2.86, 0.023, terra)
      }
    }
    if (i > 0) {
      const cx = (x + axes[i - 1]) / 2
      f.box(cx - 0.48, 20.69, -0.03, cx + 0.48, 59.9, 0.23, buff)
    }
  }
  belt(f, l, r, 59.65, 0, axes.length * 4)
  arches(f, axes[0] + 2, axes.at(-1) - 2, 4 * (axes.length - 2) + 1)
}

function shaft(f, z, axes, n, y, pitch) {
  for (const [i, [x, width]] of axes.entries()) {
    if (i > 0) {
      const mid = (x + axes[i - 1][0]) / 2
      f.box(mid - 0.19, y - 0.5, z - 0.1, mid + 0.19, y + n * pitch - 0.51, z + 0.18, buff)
    }
    for (let j = 0; j < n; j++) light(f, x, y + j * pitch, z, width, 2.02, width > 1.7)
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68), c = court(f)
  const [east, north, mid, cornice, cap] = spec.fit.roof
  // Two wings follow the notch in the L. Keep the lower Court roof visible.
  f.box(0, -0.65, -20.56, f.length, east, 0, brick)
  f.box(0, -0.65, -28.55, 22.69, east, -20.56, brick)
  f.box(6.9, east, -20.56, f.length, north, 0, brick)
  shoulder(f, 0, f.length, [2.76, 8.45, 13.55, 18.62, 23.67, 28.72, 34.3])
  shoulder(c, -28.5, 0, [-25.6, -20.2, -14.68, -9.25, -3.27])
  f.box(-0.14, 17.54, -0.78, 0.8, 59.65, 0.16, cream)
  f.box(7.2, north, -20.56, f.length, mid, -4.4, brick)
  f.box(7.2, east, -28.55, 15.65, mid, -20.56, brick)
  shaft(f, -4.4, [[9.24, 0.97], [12.6, 1.37], [14.73, 1.37], [17.62, 1.37],
    [19.78, 1.37], [22.71, 1.37], [24.84, 1.37], [28.14, 0.97], [32.23, 1.04], [33.64, 1.04]], 6, 69.95, 3.32)
  shaft(c, -7.2, [-24.92, -21.4, -19.24, -16.3, -14.12, -11.13, -8.96].map(x => [x, 1.39]), 6, 69.95, 3.32)
  belt(f, 7.2, f.length, 89.38, -4.4, 44)
  belt(c, -20.56, -4.4, 89.38, -7.2, 24)
  f.box(7.2, mid, -6.5, 31.25, 91.6, -4.4, brick)
  f.box(31.25, mid, -6.5, f.length, 89.42, -4.4, brick)
  f.box(7.2, mid, -20.56, 31.25, cornice, -6.5, brick)
  shaft(f, -6.5, [[9.4, 1], [12.56, 1.66], [14.94, 1.66], [17.43, 1.66],
    [19.89, 1.66], [22.36, 1.66], [24.82, 1.66], [28.14, 1]], 11, 91.88, 3.18)
  shaft(c, -7.2, [-18.22, -15.53, -12.82, -10.13].map(x => [x, 1.83]), 11, 91.88, 3.18)
  belt(f, 7.2, 31.25, 127.2, -6.5, 35)
  belt(c, -20.56, -6.5, 127.2, -7.2, 21)
  f.box(9.88, cornice, -18.96, 28.44, cap, -9.1, 0x514f4a)
  f.box(9.73, cap - 0.12, -19.1, 28.56, cap + 0.26, -8.95, terra)
}
