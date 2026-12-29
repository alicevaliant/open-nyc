import { rowFrame } from './row-frame.js'

const stone = 0xa58a72, ash = 0x9a806c, joint = 0x775d51, brown = 0x795d47
const cap = 0xc3ac91, pale = 0xe2d6be, chalk = 0xb2b2a2, frame = 0x605b52
const glass = 0x4e6973, brick = 0xaf775c, slate = 0x424043, iron = 0x28252a

function panel({ face }, a, y, b, h, d, color, kind = 0) {
  face([[a, y, d], [b, y, d], [b, h, d], [a, h, d]], color, kind)
}

function line({ face }, a, y, b, h, d, t, paint) {
  const k = t / (2 * Math.hypot(b - a, h - y))
  const x = (h - y) * k, z = (a - b) * k
  face([[a - x, y - z, d], [a + x, y + z, d], [b + x, h + z, d], [b - x, h - z, d]], paint)
}

function reveal(f, l, y, r, h, front, back, color) {
  for (const x of [l, r]) f.face([[x, y, front], [x, h, front], [x, h, back], [x, y, back]], color)
  for (const a of [y, h]) f.face([[l, a, front], [r, a, front], [r, a, back], [l, a, back]], color)
}

function light(f, x, y, w, h, d, paired = false) {
  const l = x - w / 2, r = x + w / 2, mid = (y + h) / 2
  panel(f, l, y, r, h, d, glass, 9.375)
  for (const b of [l + 0.032, r - 0.032]) panel(f, b - 0.03, y, b + 0.03, h, d + 0.014, frame)
  for (const b of [x - w / 6, x + w / 6]) panel(f, b - 0.016, y, b + 0.016, h, d + 0.019, chalk)
  for (const b of [mid, (mid + h) / 2, (mid + y) / 2]) {
    panel(f, l, b - 0.018, r, b + 0.018, d + 0.027, b === mid ? frame : chalk)
  }
  if (paired) f.box(x - 0.072, y, d - 0.003, x + 0.072, h, d + 0.159, cap)
}

function tier(f, centers, y, h, upper = false) {
  const paint = upper ? brick : stone, w = upper ? 1.91 : 1.408
  let left = 0
  for (const x of centers) {
    const l = x - w / 2, r = x + w / 2
    panel(f, left, y, l, h, 0, paint)
    reveal(f, l, y, r, h, 0, -0.203, brown)
    light(f, x, y, w, h, -0.203, upper)
    f.box(l - 0.103, y - 0.101, -0.216, r + 0.103, y, 0.14, y > 14 && !upper ? cap : ash)
    left = r
  }
  panel(f, left, y, f.length, h, 0, paint)
}

// At grade the two streets have different aperture widths and spacing.
function base(f, side) {
  const spans = side ? [[1.56, 4.14], [6.18, 8.41], [10.74, 13.71], [15.44, 17.66], [20.12, 22.17]] :
    [[1.54, 3.71], [5.36, 7.93], [9.69, 12.2], [14.11, 16.54], [19.05, 21.25]]
  let a = 0
  function pier(l, r) {
    panel(f, l, -1.2, r, 3.58, -0.02, joint)
    for (let i = 0; i < 5; i++) {
      const y = i * 0.719
      f.box(l, i ? y : -1.18, -0.09, r, y + 0.693, 0.107, stone)
    }
  }
  for (const [i, [l, r]] of spans.entries()) {
    pier(a, l)
    const x = (l + r) / 2, door = !side && [1, 3, 4].includes(i)
    const depth = door ? -0.41 : -0.232, sill = door ? 0.188 : 0.85
    reveal(f, l, sill, r, 3.58, 0, depth, brown)
    panel(f, l, sill, r, 3.58, depth, 0x566265, 9.375)
    panel(f, l, 3.038, r, 3.58, depth + 0.009, 0x373436)
    f.box(l, -1.2, depth - 0.013, r, sill, 0.046, ash)
    f.box(l, 2.981, depth, r, 3.047, depth + 0.085, chalk)
    for (const p of [l, x, r]) f.box(p - 0.035, sill, depth - 0.05, p + 0.035, 3.037, depth + 0.086, chalk)
    if (door) {
      f.box(l, -0.108, 0.032, r, 0.112, 0.332, cap)
      f.box(x + 0.091, 1.034, depth, x + 0.147, 1.569, depth + 0.119, joint)
    }
    a = r
  }
  pier(a, f.length)
  panel(f, 0, 3.58, f.length, 5.54, 0, stone)
  f.box(0, 4.126, 0, f.length, 4.795, 0.184, ash)
  f.box(0, 4.795, 0, f.length, 4.942, 0.357, cap)
}

function pilaster(f, x, fluted) {
  const { box } = f
  for (const [y, h, r, d, c] of [
    [4.942, 6.33, 0.807, 0.294, stone], [6.33, 6.67, 0.857, 0.414, joint],
    [6.67, 6.811, 0.899, 0.51, cap], [6.811, 6.99, 0.724, 0.444, ash],
    [6.99, 17.37, 0.484, 0.335, stone], [17.37, 17.52, 0.533, 0.383, cap],
    [17.52, 18.24, 0.549, 0.37, joint], [18.24, 18.43, 0.682, 0.449, cap],
  ]) box(x - r, y, -0.033, x + r, h, d, c)
  if (fluted) for (let i = -3; i <= 3; i++) {
    const a = x + i * 0.128
    panel(f, a - 0.043, 7.046, a + 0.043, 17.338, 0.348, brown)
    panel(f, a + 0.024, 7.046, a + 0.046, 17.338, 0.356, cap)
  }
  for (let i = -2; i <= 2; i++) {
    const a = x + i * 0.187
    for (const sign of [-1, 1]) line(f, a, 17.54, a + sign * 0.106, 18.069, 0.402, 0.05, cap)
    panel(f, a - 0.065, 18.1, a + 0.065, 18.215, 0.416, stone)
  }
}

function stack(f, x) {
  const { box } = f
  box(x - 0.44, 23.19, -0.79, x + 0.44, 30.185, 0.124, brick)
  box(x - 0.472, 29.75, -0.828, x + 0.472, 29.903, 0.156, cap)
  box(x - 0.523, 30.185, -0.878, x + 0.523, 30.53, 0.209, brown)
  for (let i = -1; i <= 1; i++) {
    const a = x + i * 0.225
    panel(f, a - 0.053, 22.114, a + 0.053, 23.187, 0.023, brown)
  }
  panel(f, x - 0.032, 26.07, x + 0.032, 29.29, 0.14, iron)
  for (const y of [26.245, 27.628, 28.997]) {
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      line(f, x, y + s * 0.194, x + t * 0.132, y, 0.15, 0.058, iron)
    }
  }
}

function dormer(f, x) {
  const { box, face } = f, l = x - 0.786, r = x + 0.786
  reveal(f, l, 24.684, r, 27.016, 0.127, -0.038, brown)
  light(f, x, 24.684, r - l, 27.016, -0.038)
  for (const a of [l, r]) {
    const s = Math.sign(a - x)
    const u = a + s * 0.31
    face([[u, 24.684, 0], [u, 27.19, 0], [u, 27.19, -1.14], [u, 24.684, -0.22]], slate)
    box(Math.min(a, u), 24.679, -0.122, Math.max(a, u), 27.173, 0.153, pale)
    box(a - 0.227 + 0.16 * s, 26.87, 0.032, a + 0.227 + 0.16 * s, 27.073, 0.195, chalk)
    face([[x, 27.69, 0.111], [u, 27.19, 0.111], [u, 27.19, -1.05], [x, 27.69, -1.15]], chalk)
    line(f, x, 27.753, x + s * 1.245, 27.158, 0.231, 0.113, pale)
  }
  box(l - 0.439, 27.073, -0.265, r + 0.439, 27.224, 0.225, pale)
  face([[x - 1.11, 27.216, 0.111], [x + 1.11, 27.216, 0.111], [x, 27.75, 0.111]], chalk)
}

function elevation(f, side = false) {
  const { length: w, box } = f
  const centers = side ? [2.48, 7.16, 11.9, 16.82, 21.78] : [2.58, 7.26, 11.51, 15.45, 19.99]
  const columns = side ? [4.85, 9.49, 14.33, 19.03] : [4.68, 8.86, 13.08, 16.99]
  const chimneys = side ? [4.97, 9.79, 14.38, 18.93] : [5.44, 9.39, 13.33, 17.43]
  base(f, side)
  tier(f, side ? centers : [2.58, 7.26, 11.51, 15.45, 20.17], 5.54, 8.43)
  tier(f, centers, 9.82, 12.72)
  tier(f, centers, 14.7, 17.32)
  for (const [y, h] of [[8.43, 9.82], [12.72, 14.7], [17.32, 20.95]]) panel(f, 0, y, w, h, 0, stone)
  for (const x of centers) {
    box(x - 0.729, 8.584, 0, x + 0.729, 9.386, 0.059, ash)
    box(x - 0.79, 9.387, 0, x + 0.79, 9.502, 0.137, cap)
  }
  for (const x of columns) pilaster(f, x, !side)
  for (const [y, h, d, c] of [
    [18.43, 18.56, 0.388, cap], [18.56, 18.72, 0.249, brown], [18.72, 18.91, 0.395, cap],
    [18.91, 19.94, 0.213, ash], [19.94, 20.106, 0.341, brown], [20.106, 20.621, 0.414, frame],
    [20.621, 20.813, 0.77, cap], [20.813, 20.95, 0.834, chalk],
  ]) box(0, y, -0.01, w, h, d, c)
  for (let a = 0.124; a < w - 0.18; a += 0.421) box(a, 20.263, 0.384, a + 0.166, 20.621, 0.694, stone)
  panel(f, 0, 20.95, w, 21.29, 0, brick)
  tier(f, centers, 21.29, 23.22, true)
  panel(f, 0, 23.22, w, 24.684, 0, brick)
  box(0, 24.573, -0.12, w, 24.684, 0.146, cap)
  for (const x of chimneys) stack(f, x)
  for (const x of centers) dormer(f, x)
}

function escape(f) {
  const { box } = f
  const levels = [5.419, 9.716, 14.586, 21.195, 24.663]
  for (const [i, y] of levels.entries()) {
    box(10.89, y - 0.127, 0, 17.61, y, 1.418, iron)
    for (const z of [0.156, 1.371]) {
      box(10.89, y + 1.01, z, 17.61, y + 1.066, z + 0.042, iron)
      for (let j = 0; j <= 7; j++) {
        const a = 10.89 + j * 0.951
        box(a, y, z, a + 0.048, y + 1.044, z + 0.046, iron)
      }
    }
    if (!i) continue
    const lo = levels[i - 1], count = Math.ceil((y - lo) / 0.314)
    for (const z of [0.556, 1.416]) line(f, 16.63, lo, 12.47, y, z, 0.142, iron)
    for (let j = 1; j < count; j++) {
      const a = 16.63 - 4.16 * j / count, h = lo + (y - lo) * j / count
      f.face([[a - 0.151, h, 0.546], [a + 0.151, h, 0.546], [a + 0.151, h, 1.427], [a - 0.151, h, 1.427]], iron)
    }
  }
}

// Local (x, depth) follows Grand Street. Clip the shallow ridge at the
// rear notch, with steep skirts on the two photographed street walls.
function shell({ face, box, length }) {
  const eave = 24.684
  const a = [0, 0], b = [length, 0], c = [23.454, 23.324]
  const d = [13.736, 23.259], e = [13.699, 31.964], f = [-5.736, 31.834]
  const point = ([x, depth], h) => [x, h, -depth]
  const top = (p) => point(p, 29.86 - Math.abs(p[0] - 11.4) * 0.089)
  const i = [-0.217, 1.205], j = [20.935, 1.205], k = [22.25, 23.316]
  const m = [11.4, 1.205], n = [11.4, 31.949]
  for (const segment of [[i, m, n, f], [m, j, k, d], [m, d, e, n]]) face(segment.map(top), 0x676462)
  for (const [p, q, u, v] of [[a, b, i, j], [b, c, j, k]]) {
    const left = point(u, 29.9), right = point(v, 29.9)
    face([point(p, eave), point(q, eave), right, left], slate)
    for (const [y, h, t, color] of [[29.33, 29.55, 0.075, chalk], [29.6, 29.92, 0.113, pale]]) {
      const strip = (edge, inner, a) => point(edge.map((n, idx) => n + (inner[idx] - n) * ((a - eave) / (29.9 - eave) - t)), a)
      const l = strip(p, u, h), r = strip(q, v, h)
      face([strip(p, u, y), strip(q, v, y), r, l], color)
      face([l, r, point(v, h), point(u, h)], color)
    }
    if (u === i) {
      face([left, point(m, 29.9), top(m), top(i)], chalk)
      face([point(m, 29.9), right, top(j), top(m)], chalk)
    } else face([left, right, top(v), top(u)], chalk)
  }
  for (const [p, q] of [[c, d], [d, e], [e, n], [n, f], [f, a]]) {
    face([point(p, -1.2), point(q, -1.2), point(q, eave), point(p, eave)], ash)
  }
  for (const [p, q] of [[k, d], [d, e], [e, n], [n, f], [f, i]]) {
    face([point(p, eave), point(q, eave), top(q), top(p)], brick)
  }
  for (const [p, q] of [[a, i], [c, k]]) face([point(p, eave), point(q, eave), point(q, 29.9)], slate)
  for (const [y, h, radius, color] of [
    [4.795, 4.942, 0.357, cap], [18.72, 18.91, 0.395, cap],
    [20.621, 20.813, 0.77, cap], [20.813, 20.95, 0.834, chalk],
  ]) {
    const l = [length, -radius], r = [length + 0.998 * radius, -0.059 * radius]
    const miter = [length + 0.94 * radius, -radius]
    for (const [a, b] of [[l, miter], [miter, r]]) {
      face([point(a, y), point(b, y), point(b, h), point(a, h)], color)
    }
    for (const z of [y, h]) face([point(b, z), point(l, z), point(miter, z), point(r, z)], color)
  }
  box(12.14, 29.2, -23.2, 15.98, 33.52, -13.93, 0x766357)
  box(8.76, 29.2, -23.1, 11.12, 31.9, -20.25, frame)
}

export function draw(batch, { ring }) {
  const front = rowFrame(batch, ring[0], ring[1], -0.68)
  const side = rowFrame(batch, ring[1], ring[2], -0.68)
  shell(front)
  elevation(front)
  elevation(side, true)
  escape(side)
}
