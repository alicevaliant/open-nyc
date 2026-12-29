import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const cream = 0xe1d3bb, limestone = 0xd4c3a9, trim = 0xf1e3c9, shaded = 0x9d8d78
const iron = 0x353535, timber = 0x563526, pane = 0x475968, bronze = 0x937753
const axes = [4.1, 9.2, 14.15]

function panel(f, l, b, r, h, z, color, kind = 0) {
  f.face([[l, b, z], [r, b, z], [r, h, z], [l, h, z]], color, kind)
}

// Thin wrought details: ribbons parallel to the façade.
function stroke(f, x, y, u, v, z, w, c = iron) {
  const t = 0.5 * w / Math.hypot(u - x, v - y)
  const a = (v - y) * t, b = (x - u) * t
  f.face([[x - a, y - b, z], [x + a, y + b, z], [u + a, v + b, z], [u - a, v - b, z]], c)
}

function guard(f, x, y, w, depth, upper) {
  const h = upper ? 0.84 : 0.58
  for (const t of [y, y + h]) f.box(x - w, t, depth - 0.07, x + w, t + 0.052, depth, iron)
  if (!upper) {
    for (let i = -6; i <= 6; i++) {
      const p = x + w * i / 6
      for (let j = 0; j < 5; j++) {
        const end = (k) => [p, y + k * h / 5, depth + 0.15 * Math.sin(k * Math.PI / 5)]
        const a = end(j), b = end(j + 1)
        f.face([a, b, [p + 0.039, b[1], b[2]], [p + 0.039, a[1], a[2]]], iron)
      }
    }
    return
  }
  for (let i = 0; i < 20; i++) {
    const point = (j, r) => [x + r * Math.cos(j * Math.PI / 10), y + 0.44 + r * Math.sin(j * Math.PI / 10), depth]
    f.face([[x, y + 0.44, depth], point(i, 0.32), point(i + 1, 0.32)], iron)
    f.face([point(i, 0.32), point(i, 0.38), point(i + 1, 0.38), point(i + 1, 0.32)], bronze)
  }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const a = x + s * (0.45 + i * (w - 0.45) / 4)
    stroke(f, a, y, a, y + h, depth, 0.046)
    for (const t of [-1, 1]) {
      const curl = (j) => [a + s * (0.2 - 0.168 * Math.cos(0.49 * j)), y + 0.44 + t * (0.19 + 0.176 * Math.sin(0.49 * j))]
      for (let j = 0; j < 12; j++) stroke(f, ...curl(j), ...curl(j + 1), depth, 0.039)
    }
  }
}

// Open jambs and soffits cut all the way to deeply set glazing. The
// shallow segmental heads below use the same divisions as the round arches.
function recess(f, x, w, b, spring, rise, top, door = false) {
  const { face, box } = f, high = b > 8, z = high ? -0.82 : door ? -0.95 : -0.57
  const l = x - w, r = x + w, back = door ? timber : high ? pane : 0x30353a
  panel(f, l, b, r, spring, z, back, door ? 0 : 9.375)
  for (const a of [l, r]) face([[a, b, z], [a, b, 0], [a, spring, 0], [a, spring, z]], limestone, 0, a === l ? 0.78 : 0.91)
  face([[l, b, 0], [l, b, z], [r, b, z], [r, b, 0]], shaded)
  if (rise) {
    const p = (i, k, d) => [x + k * w * Math.cos(i * Math.PI / 20), spring + k * rise * Math.sin(i * Math.PI / 20), d]
    for (let i = 0; i < 20; i++) {
      const a = p(i, 1, 0), q = p(i + 1, 1, 0)
      face([a, q, [q[0], top, 0], [a[0], top, 0]], cream)
      face([a, q, p(i + 1, 1, z), p(i, 1, z)], limestone, 0, 0.71)
      face([[x, spring, z], p(i, 1, z), p(i + 1, 1, z)], back, door ? 0 : 9.375)
      if (high) {
        for (const [small, big, depth, c] of [[0.72, 0.78, z + 0.1, bronze], [0.78, 1, z + 0.16, limestone], [0.26, 0.3, z + 0.12, trim]]) {
          face([p(i, small, depth), p(i, big, depth), p(i + 1, big, depth), p(i + 1, small, depth)], c)
        }
        if (i && !(i % 4)) face([p(i, 0.28, z + 0.14), p(i, 0.73, z + 0.14), p(i + 0.32, 0.73, z + 0.14), p(i + 0.32, 0.28, z + 0.14)], trim)
      }
      if (i % 2 === 1) stroke(f, a[0], a[1], a[0] + (a[0] - x) * 0.32, top, 0.02, 0.023, shaded)
    }
    if (!high) {
      for (let j = -2; j <= 2; j++) {
        const key = (t, y, d) => [x + (j + t) * (y === top ? 0.58 : 0.35), y, d]
        const h = spring + rise - 0.06 * Math.abs(j), u = key(-0.36, h, 0.213), v = key(0.36, h, 0.213)
        face([u, v, key(0.36, top, 0.213), key(-0.36, top, 0.213)], trim)
        for (const t of [-0.36, 0.36]) face([key(t, h, 0.213), key(t, top, 0.213), key(t, top, 0), key(t, h, 0)], shaded)
      }
    }
  } else face([[l, spring, 0], [l, spring, z], [r, spring, z], [r, spring, 0]], shaded)
  if (door) {
    for (const a of [x - 0.7, x + 0.7]) {
      for (const [h, t] of [[0.2, 1.12], [1.21, 3.12], [3.21, 3.7]]) {
        box(a - 0.62, h, z, a + 0.62, t, z + 0.067, 0x40271c)
        box(a - 0.535, h + 0.088, z, a + 0.535, t - 0.088, z + 0.108, 0x784b31)
      }
    }
    box(x - 0.048, b, z, x + 0.048, spring + rise, z + 0.13, iron)
    for (const a of [x - 0.11, x + 0.11]) box(a - 0.03, 1.03, z, a + 0.03, 1.52, z + 0.22, bronze)
  } else if (b < 2) {
    for (let j = -6; j <= 6; j++) {
      const a = x + j * w / 6.4
      box(a - 0.022, b, -0.28, a + 0.022, spring + rise * Math.sqrt(1 - (j / 6.4) ** 2), -0.23, iron)
    }
    for (const y of [0.91, 2.18, 3.55]) box(l, y, -0.29, r, y + 0.04, -0.21, iron)
  } else {
    const half = w * (high ? 0.72 : 0.86)
    for (const s of [-1, 1]) panel(f, x + Math.min(s * w, s * half), b, x + Math.max(s * w, s * half), spring, z + 0.16, limestone)
    for (let j = -2; j <= 2; j++) {
      const a = x + half * j / 2, t = j === 0 ? 0.067 : 0.027
      box(a - t, b, z, a + t, spring, z + 0.101, trim)
    }
    for (let i = 1; i <= (high ? 6 : 3); i++) {
      const y = b + i * (spring - b) / (high ? 6 : 3)
      box(x - half, y - 0.046, z, x + half, y, z + 0.11, cream)
    }
    if (high) box(l, spring - 0.14, z, r, spring + 0.11, z + 0.27, bronze)
  }
}

function bracket({ face, box }, x) {
  const curve = [[5.94, 0.14], [6.05, 0.44], [6.26, 0.55], [6.49, 0.39], [6.69, 0.41], [7.19, 0.88], [7.41, 1.12], [7.77, 1.17], [8.03, 0.95], [8.14, 1.19]]
  for (let i = 1; i < curve.length; i++) {
    const a = curve[i - 1], b = curve[i]
    face([[x - 0.39, ...a], [x + 0.39, ...a], [x + 0.39, ...b], [x - 0.39, ...b]], trim)
    for (const u of [x - 0.39, x + 0.39]) face([[u, ...a], [u, ...b], [u, b[0], -0.01], [u, a[0], -0.01]], limestone)
  }
  box(x - 0.49, 8.06, 0, x + 0.49, 8.22, 1.28, trim)
  for (const s of [-1, 1]) {
    const p = (i, r) => [x + s * 0.402, 7.64 + (r - i * 0.011) * Math.cos(i * 0.4), 0.74 + (r - i * 0.011) * Math.sin(i * 0.4)]
    for (let i = 0; i < 27; i++) face([p(i, 0.36), p(i, 0.411), p(i + 1, 0.411), p(i + 1, 0.36)], shaded)
  }
}

function courses(f) {
  for (const [b, h, d, c] of [
    [5.15, 5.24, 0.21, shaded], [5.24, 5.48, 0.34, trim],
    [16.48, 16.59, 0.22, trim], [18.42, 18.61, 0.21, limestone],
    [18.66, 18.78, 0.28, trim], [19.16, 19.27, 0.31, shaded],
    [19.27, 19.66, 0.84, limestone], [19.66, 19.92, 0.96, trim],
    [19.92, 20.11, 1.04, shaded], [20.11, 20.35, 1.14, trim],
  ]) f.box(0, b, -0.02, f.length, h, d, c)
  for (let a = 0.12; a < f.length - 0.36; a += 0.76) {
    f.box(a, 18.84, 0, a + 0.34, 19.29, 0.69, limestone)
    f.box(a - 0.041, 19.07, 0.012, a + 0.381, 19.28, 0.79, trim)
    for (const t of [a, a + 0.25, a + 0.5]) f.box(t, 18.51, 0.164, t + 0.124, 18.7, 0.35, trim)
  }
}

function street(f) {
  const { box, length } = f
  panel(f, 0, -1.4, length, 0, 0, limestone)
  panel(f, 0, 7.42, length, 8.5, 0, cream)
  panel(f, 0, 16.43, length, 20.84, 0, cream)
  for (const [b, top, radius, spring, rise] of [[0, 5.4, 1.35, 3.65, 0.52], [5.4, 7.42, 1.016, 7.42, 0], [8.5, 16.43, 1.77, 13.43, 1.77]]) {
    let left = 0
    for (let j = 0; j < 4; j++) {
      const door = j === 2 && b === 0, x = axes[j], w = door ? 1.71 : radius
      const right = j === 3 ? length : x - w
      panel(f, left, b, right, top, 0, cream)
      if (!b) {
        for (let i = 0; i < 5; i++) {
          const y = 1.07 + i * 0.83
          box(left, y, -0.016, right, y + 0.39, 0.149, trim)
          panel(f, left, y - 0.049, right, y, 0.03, shaded)
        }
      } else {
        for (let t = b + 0.34; t < top; t += 0.348) panel(f, left, t, right, t + 0.018, 0.012, 0xb9ac96)
      }
      if (j === 3) break
      recess(f, x, w, b, door ? 3.82 : spring, rise, top, door)
      left = x + w
    }
  }
  for (const x of [1.34, 6.65, 11.68, 16.86]) {
    bracket(f, x)
    box(x - 0.44, 8.48, -0.03, x + 0.44, 9.42, 1.36, cream)
    box(x - 1.14, 16.86, 0, x + 1.14, 18.15, 0.12, limestone)
    for (let j = -6; j <= 6; j++) {
      const a = x + 0.167 * j
      panel(f, a - 0.042, 16.94, a + 0.042, 18.04, 0.13, shaded)
    }
  }
  box(0.36, 8.15, -0.014, length - 0.35, 8.51, 1.36, trim)
  for (const x of axes) {
    guard(f, x, 5.54, 1.32, 0.318, false)
    guard(f, x, 8.51, 2.23, 1.311, true)
    panel(f, x - 1.193, 16.67, x + 1.193, 18.04, 0.027, shaded)
    for (const a of [x - 1.24, x, x + 1.24]) box(a - 0.066, 16.66, 0, a + 0.066, 18.08, 0.212, trim)
    box(x - 1.33, 16.58, -0.02, x + 1.33, 16.78, 0.33, trim)
  }
  for (const x of [11.41, 16.76]) {
    box(x - 0.05, 2.62, 0, x + 0.05, 2.7, 0.54, iron)
    box(x - 0.111, 2.69, 0.4, x + 0.111, 3.02, 0.65, 0xffde9a, 9.25)
    for (const y of [2.68, 3.02]) box(x - 0.157, y, 0.36, x + 0.157, y + 0.06, 0.69, iron)
    for (const a of [x - 0.116, x + 0.116]) box(a - 0.022, 2.68, 0.63, a + 0.022, 3.04, 0.67, iron)
  }
  courses(f)
}

function service(f, near) {
  courses(f)
  if (near) {
    for (const x of [2.12, 9.65]) {
      panel(f, x - 0.83, 5.48, x + 0.83, 7.19, 0.019, pane, 9.375)
      for (const a of [x - 0.82, x, x + 0.82]) f.box(a - 0.047, 5.48, 0, a + 0.047, 7.24, 0.11, trim)
      guard(f, x, 5.49, 1.03, 0.32, false)
    }
  }
  for (const x of near ? [5.82] : [3.52, 8.7, 13.78]) {
    const rim = (i, r) => [x + r * Math.cos(i * Math.PI / 14), 13.42 + r * Math.sin(i * Math.PI / 14), 0.044]
    for (let j = 0; j < 14; j++) {
      f.face([rim(j, 1.63), rim(j, 1.7), rim(j + 1, 1.7), rim(j + 1, 1.63)], shaded)
      if (!near) f.face([rim(j, 1.63), rim(j + 1, 1.63), [x, 13.42, 0.044]], pane, 9.375)
    }
    for (const a of [x - 1.67, x + 1.67]) f.box(a - 0.036, 8.5, 0, a + 0.036, 13.42, 0.055, shaded)
    if (!near) {
      panel(f, x - 1.63, 8.5, x + 1.63, 13.42, 0.044, pane, 9.375)
      f.box(x - 0.054, 8.5, 0, x + 0.054, 13.42, 0.108, cream)
      f.box(x - 1.68, 13.36, 0, x + 1.68, 13.47, 0.117, cream)
      f.box(x - 1.91, 8.21, 0, x + 1.91, 8.5, 0.64, trim)
    }
  }
}

export function draw(batch, { ring, fit }) {
  const [a, b] = ring, f = rowFrame(batch, a, b, -0.68)
  const scale = TILE / 4096 / Math.hypot(b[0] - a[0], b[1] - a[1])
  const u = scale * (b[0] - a[0]), v = scale * (b[1] - a[1])
  const p = ring.map(([x, z]) => [(x - a[0]) * u + (z - a[1]) * v, (x - a[0]) * v - (z - a[1]) * u])
  function volume(path, h, street = false) {
    const top = path.map(([x, d]) => [x, h, -d])
    const ix = earcut(path.flat())
    for (let i = 0; i < ix.length; i += 3) f.face(ix.slice(i, i + 3).map(j => top[j]), 0x827c74)
    for (let i = street ? 1 : 0; i < path.length; i++) {
      const q = top[i], r = top[(i + 1) % path.length]
      f.face([q, r, [r[0], -1.4, r[2]], [q[0], -1.4, q[2]]], limestone)
    }
  }
  const elbow = [4.47, p[14][1]], end = [4.47, 21.71]
  volume([...p.slice(0, 9), end, elbow, p[14]], fit.front, true)
  volume([...p.slice(8, 12), elbow, end], fit.side)
  volume([p[11], p[12], p[13], p[14], elbow], fit.link)
  const { box } = f
  box(4.55, fit.front, -24.68, 14.32, fit.core, -4.49, 0xaaa298)
  box(2.63, fit.front, -31.34, 14.32, fit.back, -24.68, 0xb4aba1)
  box(14.31, fit.front, -30.42, 16.55, 23.47, -11.85, shaded)
  for (const [x, d] of [[0.61, 4.92], [16.11, 4.93], [15.89, 10.58]]) {
    box(x, fit.front, -d - 1.88, x + 1.12, fit.stack - 0.22, -d, cream)
    box(x - 0.12, fit.stack - 0.22, -d - 2, x + 1.24, fit.stack, -d + 0.12, trim)
  }
  street(f)
  for (const i of [1, 3]) service(rowFrame(batch, ring[i], ring[i + 1], -0.68), i === 1)
}
