import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const brick = 0xb2997f, limestone = 0xe1d8c6, cream = 0xf5e8d1, sand = 0xb4a38d
const shadow = 0x75685c, iron = 0x262429, glass = 0x526377
const axis = 7.69

function shell({ face, box, length }, ring, fit) {
  const [a, b] = ring, scale = TILE / 4096
  const u = (b[0] - a[0]) * scale / length, v = (b[1] - a[1]) * scale / length
  const plan = ring.map(([x, z]) => [scale * ((x - a[0]) * u + (z - a[1]) * v),
    scale * ((x - a[0]) * v - (z - a[1]) * u)])
  const cut = (p, q, d) => [p[0] + (q[0] - p[0]) * (d - p[1]) / (q[1] - p[1]), d]
  const l = (d) => cut(plan[0], plan[9], d), r = (d) => cut(plan[1], plan[2], d)
  const point = ([x, d], y) => [x, y, -d]
  function wall(p, q, y, h) {
    face([point(p, y), point(q, y), point(q, h), point(p, h)], 0x9a8470, 0, 0.83)
  }
  function top(loop, h) {
    const tris = earcut(loop.flat())
    for (let i = 0; i < tris.length; i += 3) face(tris.slice(i, i + 3).map(k => point(loop[k], h)), 0x89847c, 5)
  }
  let depth = 0, last = 0
  for (const [d, h] of [[1.34, 39.1], [2.2, 41.65], [14, fit.main]]) {
    const p = l(depth), q = r(depth)
    wall(p, l(d), -1.4, h)
    wall(q, r(d), -1.4, h)
    if (depth) wall(p, q, last, h)
    top([p, q, r(d), l(d)], h)
    depth = d
    last = h
  }
  const tail = [l(depth), r(depth), ...plan.slice(2)]
  for (let i = 1; i < tail.length; i++) wall(tail[i], tail[(i + 1) % tail.length], -1.4, fit.rear)
  wall(l(depth), r(depth), fit.rear, last)
  top(tail, fit.rear)
  for (const [x, d, w, span, h] of [[4, 16, 4, 3.5, fit.head], [1.96, 27, 1.88, 6.5, fit.spine], [3.84, 32, 5, 3.5, 43.94]]) {
    box(x, fit.rear, -d - span, x + w, h - 0.14, -d, shadow)
    box(x - 0.04, h - 0.14, -d - span - 0.04, x + w + 0.04, h, -d + 0.04, 0x928983, 5)
  }
}

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

// Cut real openings in each course. The middle three bays sit behind the outer pairs.
function course(f, l, r, z, axes, y, h, bottom, top, width, color, arch = false) {
  const { face, box } = f, radius = width / 2, back = z - 0.21
  let last = l
  for (const x of axes) {
    const a = x - radius, b = x + radius
    panel(f, last, y, a, h, z, color)
    panel(f, a, y, b, bottom, z, color)
    const ring = [[a, bottom], [b, bottom]]
    if (arch) {
      for (let i = 0; i <= 12; i++) {
        const t = i * Math.PI / 12
        ring.push([x + radius * Math.cos(t), top + radius * Math.sin(t)])
      }
    } else ring.push([b, top], [a, top])
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length]
      face([[...p, z], [...q, z], [...q, back], [...p, back]], shadow)
      if (i > 1 && i < ring.length - 1) {
        face([[...p, z], [...q, z], [q[0], h, z], [p[0], h, z]], color)
        if (arch) {
          face([[...p, back], [...q, back], [x, top, back]], 0x25313c, 9.375)
          face([[...p, z + 0.024], [...q, z + 0.024], [q[0], q[1] + 0.16, z + 0.065],
            [p[0], p[1] + 0.16, z + 0.065]], cream)
        }
      }
    }
    panel(f, a, bottom, b, top, back, z < 0 || bottom < 8 ? 0x30333c : glass, 9.375)
    const mid = (bottom + top) / 2
    box(a, mid, back, b, mid + 0.074, back + 0.088, iron)
    if (bottom < 8 || arch) box(x - 0.038, bottom, back, x + 0.038, top, back + 0.069, iron)
    if (arch) box(a, top - 0.09, back, b, top, back + 0.077, iron)
    box(a - 0.08, bottom - 0.109, z - 0.024, b + 0.08, bottom, z + 0.16, sand)
    if (color === brick) {
      face([[a, top, z + 0.01], [b, top, z + 0.01], [b + 0.14, top + 0.34, z + 0.047],
        [a - 0.14, top + 0.34, z + 0.047]], limestone)
      box(x - 0.099, top, z, x + 0.099, top + 0.39, z + 0.071, cream)
      if (z === 0) panel(f, a + 0.13, bottom - 0.54, b - 0.13, bottom - 0.12, 0.015, iron)
    }
    last = b
  }
  panel(f, last, y, r, h, z, color)
}

function front(f) {
  const { length: w, face, box } = f
  const wings = [[0, 5.01, [1.86, 3.7]], [10.37, w, [11.72, 13.55]]]
  for (const [l, r, axes] of wings) {
    const center = (axes[0] + axes[1]) / 2
    course(f, l, r, 0, [center], -1.4, 4.55, 0.48, 3.68, 2.03, limestone)
    course(f, l, r, 0, [center], 4.55, 8.3, 5.16, 7.26, 2.03, limestone)
    for (let y = 0.25; y < 8; y += 0.46) {
      const spans = (y > 0.43 && y < 3.68) || (y > 5.09 && y < 7.26)
        ? [[l, center - 1.02], [center + 1.02, r]] : [[l, r]]
      for (const [a, b] of spans) panel(f, a, y, b, y + 0.043, 0.019, shadow)
    }
    course(f, l, r, 0, axes, 30.13, 32.24, 30.41, 31.93, 1.18, limestone)
    course(f, l, r, 0, axes, 32.24, 35.64, 32.63, 33.89, 1.17, limestone, true)
  }
  const center = [6.13, axis, 9.25]
  for (const [l, r, axes, z] of [...wings.map(a => [...a, 0]), [5.01, 10.37, center, -1.19]]) {
    for (let j = 0; j < 7; j++) {
      const y = 8.3 + j * 3.08
      course(f, l, r, z, axes, y, j === 6 ? 30.13 : y + 3.08, y + 0.46, y + 2.35, z ? 0.925 : 1.14, brick)
    }
  }
  for (const x of [5.01, 10.37]) {
    face([[x, 8.3, 0], [x, 8.3, -1.19], [x, 30.13, -1.19], [x, 30.13, 0]], 0x907960)
  }
  course(f, 5.01, 10.37, 0, [6, axis, 9.38], 30.13, 35.64, 30.42, 34.24, 1.42, limestone, true)
  box(4.56, 29.62, -1.19, 10.82, 30.13, 0.51, sand)
  for (const x of [4.93, 6.76, 8.62, 10.45]) {
    box(x - 0.24, 27.33, -1.19, x + 0.24, 29.66, -0.02, shadow)
    for (let j = 0; j < 5; j++) box(x - 0.25, 27.6 + j * 0.4, -0.1, x + 0.25, 28 + j * 0.4, 0.11 + j * 0.085, sand)
    box(x - 0.27, 30.12, -0.04, x + 0.27, 30.43, 0.36, cream)
    box(x - 0.12, 30.38, -0.03, x + 0.12, 34.13, 0.23, limestone)
    box(x - 0.23, 34, 0, x + 0.23, 34.25, 0.37, cream)
  }
  course(f, 0, w, 0, [2.22, 4.05, 6.1, axis, 9.28, 11.33, 13.16], 35.64, 39.1, 36.24, 36.92, 1.02, sand)
  for (const [y, t, d] of [[7.94, 0.26, 0.23], [8.2, 0.12, 0.33], [29.76, 0.36, 0.3],
    [35.47, 0.28, 0.33], [35.75, 0.13, 0.48], [37.11, 0.3, 0.55], [37.53, 0.26, 0.88],
    [37.84, 0.33, 1.04], [38.73, 0.37, 1.14]]) box(0, y, 0, w, y + t, d, limestone)
  for (let x = 0.12; x < w - 0.2; x += 0.45) box(x, 37.33, 0.01, x + 0.21, 37.65, 0.72, sand)
}

function portal(f) {
  const { box, face } = f
  panel(f, 5.01, -1.4, 10.37, 6.8, -0.94, 0x272329)
  panel(f, 5.36, 0.13, 10.02, 2.82, -0.88, 0x28313b, 9.375)
  panel(f, 5.36, 4.99, 10.02, 6.66, -0.88, 0x38404a, 9.375)
  for (const x of [6.64, axis, 8.74]) {
    box(x - 0.05, 0.12, -0.89, x + 0.05, 2.88, -0.79, iron)
    box(x - 0.05, 4.97, -0.89, x + 0.05, 6.66, -0.79, iron)
  }
  box(5.18, 2.86, -0.93, 10.2, 4.89, -0.78, sand)
  for (const x of [axis - 1.32, axis, axis + 1.32]) {
    box(x - 0.59, 3.17, -0.78, x + 0.59, 4.53, -0.73, limestone)
    const oval = (i, r) => [x + r * Math.cos(i * Math.PI / 12), 3.85 + 1.12 * r * Math.sin(i * Math.PI / 12), -0.69]
    for (let i = 0; i < 24; i++) face([oval(i, 0.49), oval(i + 1, 0.49), oval(i + 1, 0.39), oval(i, 0.39)], shadow)
  }
  box(4.4, 6.7, -1.2, 10.98, 8.3, 0.34, limestone)
  for (const [y, depth] of [[6.76, 0.56], [7.01, 0.46], [7.88, 0.54], [8.19, 0.71]]) {
    box(4.34, y, 0.33, 11.04, y + 0.13, depth, cream)
  }
  for (const side of [-1, 1]) {
    const x = axis + side * 1.64, pier = axis + side * 2.69
    box(pier - 0.29, -1.4, -0.95, pier + 0.29, 6.76, 0.27, limestone)
    box(x - 0.38, -0.14, -0.23, x + 0.38, 0.46, 0.53, sand)
    box(x - 0.4, 6.45, -0.23, x + 0.4, 6.76, 0.58, cream)
    for (const dx of [-0.29, 0.29]) {
      const scroll = (i, r, z) => [x + dx + r * Math.cos(i * Math.PI / 10), 6.47 + r * Math.sin(i * Math.PI / 10), z]
      for (let i = 0; i < 20; i++) {
        face([scroll(i, 0.17, 0.57), scroll(i + 1, 0.17, 0.57), scroll(i + 1, 0.114, 0.65), scroll(i, 0.114, 0.65)], cream)
        face([scroll(i, 0.114, 0.65), scroll(i + 1, 0.114, 0.65), scroll(0, 0, 0.62)], shadow)
      }
    }
    const shaft = (i, y, r) => [x + r * Math.cos(i * Math.PI / 16), y, 0.16 + r * Math.sin(i * Math.PI / 16)]
    for (let i = 0; i < 32; i++) {
      face([shaft(i, 0.46, 0.31), shaft(i + 1, 0.46, 0.31), shaft(i + 1, 6.46, 0.248), shaft(i, 6.46, 0.248)], i % 2 ? limestone : sand)
    }
    const sweep = (t, h) => [axis + side * (3.27 - 2.57 * t), 8.31 + 1.55 * t * t + h, 0.57]
    for (let i = 0; i < 14; i++) {
      const t = i / 14, u = (i + 1) / 14, a = sweep(t, 0), b = sweep(u, 0)
      face([a, b, sweep(u, 0.16), sweep(t, 0.16)], cream)
      face([[a[0], 8.23, 0.31], [b[0], 8.23, 0.31], b, a], sand)
    }
  }
  for (const [x, y, rx, ry] of [[axis, 8.94, 0.84, 0.88], [axis, 9.89, 0.48, 0.5],
    [axis - 0.68, 9.6, 0.29, 0.29], [axis + 0.68, 9.6, 0.29, 0.29]]) {
    const pt = (i, r, z) => [x + rx * r * Math.sin(i * Math.PI / 12), y + ry * r * Math.cos(i * Math.PI / 12), z]
    for (let i = 0; i < 24; i++) {
      face([pt(i, 1, 0.59), pt(i + 1, 1, 0.59), pt(i + 1, 0.7, 0.74), pt(i, 0.7, 0.74)], cream)
      face([pt(i, 0.7, 0.74), pt(i + 1, 0.7, 0.74), [x, y, 0.77]], sand)
    }
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, ring, fit)
  front(f)
  portal(f)
}
