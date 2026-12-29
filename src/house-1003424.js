import { rowFrame } from './row-frame.js'
import { lettering } from './lettering.js'

const stone = 0xbeb9ae, trim = 0xd5cfc1, shadow = 0x736b61, joint = 0x8f887e
const iron = 0x2b2926, dark = 0x414040, glass = 0x42515a, roof = 0x646160

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function stroke({ face }, x, y, u, v, z, w, paint) {
  const k = w / (2 * Math.hypot(v - y, u - x)), a = (v - y) * k, b = (x - u) * k
  face([[x + a, y + b, z], [x - a, y - b, z], [u - a, v - b, z], [u + a, v + b, z]], paint)
}

function round(f, x, z, y, h, r, R, color, capped = true) {
  const point = (i, radius, level) => {
    const t = i * Math.PI / 8
    return [x + radius * Math.cos(t), level, z + radius * Math.sin(t)]
  }
  for (let i = 0; i < 16; i++) {
    const a = point(i, R, h), b = point(i + 1, R, h)
    f.face([point(i, r, y), point(i + 1, r, y), b, a], color, 0, 0.97 + 0.16 * Math.cos((i - 5) * Math.PI / 8))
    if (capped) f.face([a, b, [x, h, z]], color)
  }
}

// The scan falls toward a shallow central valley. The back left returns
// are far below the main deck. Carry the mapped dogleg around the high end.
function shell(f) {
  const { face, box, length } = f
  const near = [0, 23.78, 0], right = [length, 23.78, 0]
  const left13 = [0.107, 23.208, -13], right13 = [14.796, 23.208, -13]
  const a = [0.173, 23.64, -21], b = [7.06, 23.64, -21], c = [14.92, 23.64, -21]
  const d = [0.225, 6.81, -27.339], e = [7.06, 23.98, -27.25], g = [12.519, 23.97, -27.171]
  const p = [12.743, 27.4, -28.967], q = [15.045, 27.4, -29.135]
  const at = ([x, , z], y) => [x, y, z]
  const wall = (u, v, y = -1.12) => face([at(u, y), at(v, y), v, u], joint)
  face([near, right, right13, left13], roof)
  face([left13, right13, c, a], roof)
  face([b, c, [15.014, 23.97, -27.14], e], roof)
  face([at(a, 6.81), at(b, 6.81), at(e, 6.81), d], roof)
  for (const [u, v] of [[near, left13], [left13, a], [at(a, 6.81), d], [d, at(e, 6.81)],
    [e, g], [right, right13], [right13, c], [c, at(q, 23.64)], [p, q], [g, at(p, 23.97)]]) wall(u, v)
  wall(a, b, 6.81)
  wall(b, e, 6.81)
  const m = [12.18, 27.4, -19.26], n = [14.889, 27.4, -19.26]
  face([m, n, q, p], roof)
  for (const [u, v] of [[m, n], [m, p]]) wall(u, v, 23.25)
  face([at(n, 23.546), at(c, 23.64), at(c, 27.4), n], joint)
  wall(at(c, 27.4), q, 23.64)
  face([g, at(p, 23.97), p, at(g, 27.4)], joint)
  box(11.61, 23.13, -11, 14.12, 26.31, -6.13, joint)
  box(7.51, 23.13, -16.34, 9.97, 26.28, -14.23, shadow)
  box(7.51, 23.13, -19.45, 10.22, 25.54, -16.34, joint)
  box(7.42, 23.5, -26.83, 9.82, 25.25, -23.83, shadow)
  // Round high cluster in the laser section; supports and profile inferred.
  for (const x of [1.51, 3.19]) for (const z of [-19.95, -18.27]) {
    box(x - 0.1, 23.32, z - 0.1, x + 0.1, 27.88, z + 0.1, dark)
  }
  round(f, 2.35, -19.11, 27.76, 32.91, 1.49, 1.49, 0x80634a)
  for (const y of [27.82, 29.21, 30.81, 32.65]) round(f, 2.35, -19.11, y, y + 0.08, 1.51, 1.51, dark, false)
  round(f, 2.35, -19.11, 32.91, 33.99, 1.56, 0.05, roof)
}

function arch(f, x, radius, entry) {
  const { face, box } = f, l = x - radius, r = x + radius
  const z = entry ? -0.59 : -0.24, sill = entry ? 0.09 : 2.61, spring = 6.78
  const p = (i, scale, depth) => [x + radius * Math.cos(i * Math.PI / 24) * scale,
    spring + 1.93 * Math.sin(i * Math.PI / 24) * scale, depth]
  panel(f, l, sill, r, spring, z, glass, 9.375)
  for (const a of [l, r]) face([[a, sill, z], [a, spring, z], [a, spring, 0], [a, sill, 0]], shadow)
  box(l, sill - 0.12, z, r, sill, 0.09, trim)
  for (let i = 0; i < 24; i++) {
    const u = p(i, 1, 0), v = p(i + 1, 1, 0)
    face([u, v, [v[0], 10.63, 0], [u[0], 10.63, 0]], stone)
    face([u, v, p(i + 1, 1, z), p(i, 1, z)], shadow)
    face([p(i, 1, z), p(i + 1, 1, z), [x, spring, z]], 0x646058, 9.375)
    for (const s of [0.57, 1]) face([p(i, s, z + 0.02), p(i + 1, s, z + 0.02),
      p(i + 1, s - 0.064, z + 0.02), p(i, s - 0.064, z + 0.02)], iron)
    if ([6, 12, 18].includes(i)) {
      const [a, b] = p(i, 0.55), [c, d] = p(i, 0.98)
      stroke(f, a, b, c, d, z + 0.037, 0.096, iron)
    }
    if (i > 4 && i < 21 && i % 2 === 1) {
      stroke(f, u[0], u[1], x + (u[0] - x) * 1.46, 10.63, 0.018, 0.036, joint)
    }
  }
  box(l, 6.69, z, r, 6.81, z + 0.13, iron)
  for (const a of [l + 0.05, x - 0.83, x, x + 0.83, r - 0.05]) {
    box(a - 0.053, sill, z - 0.03, a + 0.053, 6.69, z + 0.11, iron)
  }
  box(l, 5.61, z, r, 5.72, z + 0.09, dark)
  if (entry) {
    box(l, 2.62, z, r, 2.83, z + 0.11, iron)
    for (const side of [-1, 1]) panel(f, x + side * 0.18 - 0.035, 1, x + side * 0.18 + 0.035, 1.61, z + 0.13, trim)
  } else {
    box(l, 3.53, z, r, 3.63, -0.03, iron)
    for (let i = 0; i < 4; i++) {
      const a = l + radius / 2 * i
      for (const sign of [-1, 1]) stroke(f, a, 3.08 + sign * 0.45, a + radius / 2, 3.08 - sign * 0.45, -0.024, 0.053, iron)
    }
  }
}

function base(f) {
  const { box, length } = f
  const openings = [[2.94, 1.37], [7.42, 1.34], [11.82, 1.23]]
  let edge = 0
  for (const [x, radius] of [...openings, [length, 0]]) {
    panel(f, edge, -1.12, x - radius, 10.63, 0, stone)
    for (let i = 0; i <= 11; i++) {
      const y = 2.61 + i * 0.695
      panel(f, edge, y - 0.021, x - radius, y + 0.021, 0.016, shadow)
    }
    edge = x + radius
  }
  for (const [x, radius] of openings) arch(f, x, radius, x > 10)
  panel(f, 0, -1.12, 10.59, 2.61, -0.08, shadow)
  for (const [l, r] of [[0, 10.59], [13.05, length]]) {
    for (let i = 0; i < 4; i++) box(l, i ? i * 0.65 : -1.12, -0.11, r, i * 0.65 + 0.61, 0.11, stone)
  }
  for (const x of [3.67, 8.6]) panel(f, x - 0.39, 0.32, x + 0.39, 1.26, 0.121, iron)
  box(0.56, 3.31, 0, 1.08, 4.64, 0.057, 0x414238)
  box(0.49, 4.6, 0, 1.15, 4.73, 0.113, shadow)
}

function gallery(f) {
  const { box } = f
  box(0.27, 10.63, -0.33, 14.49, 11.24, 0.439, stone)
  for (let x = 0.39; x < 14; x += 0.407) {
    const key = [[0, 0], [0, 0.34], [0.31, 0.34], [0.31, 0.13], [0.13, 0.13], [0.13, 0.22]]
    for (let i = 1; i < key.length; i++) {
      const [a, y] = key[i - 1], [b, h] = key[i]
      stroke(f, x + a, y + 10.76, x + b, h + 10.76, 0.456, 0.043, joint)
    }
  }
  for (const x of [1.86, 4.06, 6.23, 8.47, 10.66, 12.9]) {
    round(f, x, 0.14, 11.24, 11.51, 0.525, 0.436, trim)
    round(f, x, 0.14, 11.51, 11.6, 0.49, 0.49, joint)
    round(f, x, 0.14, 11.6, 18.9, 0.423, 0.36, trim)
    round(f, x, 0.14, 18.9, 19.2, 0.36, 0.54, trim)
    box(x - 0.562, 19.2, -0.32, x + 0.562, 19.34, 0.69, trim)
    for (const a of [x - 0.41, x + 0.41]) {
      box(a - 0.127, 18.88, 0.378, a + 0.127, 19.22, 0.646, stone)
      for (let j = 0; j < 18; j++) {
        const p = (i) => [a + (0.157 - i * 0.007) * Math.cos(i * 0.553), 19.04 + (0.157 - i * 0.007) * Math.sin(i * 0.553)]
        stroke(f, ...p(j), ...p(j + 1), 0.658, 0.024, shadow)
      }
    }
  }
  for (const x of [2.96, 5.14, 7.35, 9.57, 11.78]) {
    for (const [y, h, w] of [[11.24, 15.56, 0.653], [16.48, 19.34, 0.702]]) {
      panel(f, x - w, y, x + w, h, -0.245, glass, 9.375)
      for (const u of [x - w, x, x + w]) box(u - 0.045, y, -0.254, u + 0.045, h, -0.162, iron)
      for (const v of [y, h - 0.106, h - 1.436]) box(x - w, v, -0.248, x + w, v + 0.106, -0.157, iron)
    }
    box(x - 0.723, 17.64, -0.15, x + 0.723, 17.716, 0.065, iron)
    for (let i = -5; i <= 5; i++) panel(f, x + i * 0.137 - 0.014, 16.48, x + i * 0.137 + 0.014, 17.64, 0.042, iron)
  }
  for (const [l, r] of [[0, 1.35], [13.42, f.length]]) box(l, 10.63, -0.322, r, 19.58, 0.028, stone)
  panel(f, 1.35, 10.63, 13.42, 19.58, -0.321, joint)
  f.face([[0, 10.63, 0], [f.length, 10.63, 0], [f.length, 10.63, -0.33], [0, 10.63, -0.33]], shadow)
  box(1.35, 15.56, -0.338, 13.42, 16.48, -0.13, stone)
}

function crown(f) {
  const { box, length } = f
  box(0, 19.34, -0.334, length, 19.58, 0.708, trim)
  box(0, 19.58, -0.32, length, 20.8, 0.074, stone)
  lettering(f, 'NEW YORK PUBLIC LIBRARY', 7.34, 19.91, 0.089, 8.9, 0.513, shadow, 0.96, 0)
  for (const [y, h, d, c] of [[20.8, 21, 0.28, trim], [21, 21.46, 0.223, joint],
    [21.46, 21.67, 0.52, shadow], [21.67, 21.9, 0.83, trim], [21.9, 23.75, 0.03, stone]]) {
    box(0, y, -0.24, length, h, d, c)
  }
  for (let i = 0; i < 76; i++) box(i * 0.19 + 0.11, 21.09, 0.196, i * 0.19 + 0.2, 21.46, 0.39, stone)
  for (const [l, r] of [[0, 3.9], [10.91, length]]) box(l, 22.88, 0, r, 23.78, 0.141, trim)
  box(6.52, 22.17, -0.21, 8.54, 24.32, 0.189, stone)
  box(6.64, 24.16, -0.24, 8.43, 24.4, 0.303, trim)
  box(7.22, 24.39, -0.14, 7.84, 25.01, 0.194, stone)
  const border = [[7.11, 23.9], [7.95, 23.9], [7.95, 22.78], [7.53, 22.53], [7.11, 22.78], [7.11, 23.9]]
  for (let i = 1; i < border.length; i++) stroke(f, ...border[i - 1], ...border[i], 0.201, 0.069, shadow)
}

export function draw(batch, { ring }) {
  const front = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(front)
  base(front)
  gallery(front)
  crown(front)
}
