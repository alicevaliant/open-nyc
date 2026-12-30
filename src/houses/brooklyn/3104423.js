import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { sashFrame } from '../../kit/sash.js'
import { ironScroll } from '../../kit/scrolls.js'
import { trimBands } from '../../kit/trim.js'

// 5224 Tilden Avenue. The enclosing wall stops at the balcony floor;
// the upstairs doors and lights are a full two metres behind its edge.
const brick = 0x904d41, chalk = 0xece9df, pearl = 0xd2d2d0, iron = 0xc4c7c4
const red = 0x9f3c36, deep = 0x663631, metal = 0x999b9b

function bond(f, l, y, r, h, z) {
  panel(f, l, y, r, h, z, brick)
  for (let j = Math.ceil(y / 0.089); j * 0.089 < h - 0.008; j++) {
    const a = j * 0.089
    panel(f, l, a, r, a + 0.008, z + 0.005, 0xac7462)
    for (let x = 0.11 * (j % 2); x < r - 0.009; x += 0.22) {
      if (x > l) panel(f, x, a + 0.008, x + 0.008, Math.min(h, a + 0.089), z + 0.005, 0x9e6356)
    }
  }
}

function grilleCurl({ face }, x, y, z, radius, sign) {
  const edge = ironScroll({ radius, segments: 16, sweep: 16 * Math.PI / 6, taper: 16 / 22 }, (cos, sin, r) => {
    const point = t => [x + sign * cos * t, y + sin * t, z]
    return [point(r), point(r + 0.014)]
  })
  for (let i = 1; i < edge.length; i++) {
    const [inner, outer] = edge[i - 1], [nextInner, nextOuter] = edge[i]
    face([inner, nextInner, nextOuter, outer], iron)
  }
}

function lights(f, l, y, r, h, z, n, upper = false) {
  const { box } = f, width = (r - l) / n
  trimBands(f, l, r, [
    [y - 0.09, y, 0.067, z - 0.12, z + 0.108, chalk],
    [h, h + 0.047, 0.052, z - 0.12, z + 0.056, pearl],
  ])
  for (let i = 0; i <= n; i++) {
    const x = l + width * i
    box(x - 0.052, y, z - 0.13, x + 0.052, h, z + 0.029, chalk)
    if (!i) continue
    const a = x - width + 0.052, b = x - 0.052, mid = (h + y) / 2
    panel(f, a, y, b, h, z - 0.107, upper ? 0x353e4a : 0x364553, 9.375)
    box(a, mid - 0.021, z - 0.108, b, mid + 0.021, z - 0.052, chalk)
    for (const k of [1, 2]) {
      const v = a + k * (b - a) / 3
      panel(f, v - 0.009, mid, v + 0.009, h, z - 0.082, pearl)
    }
    const rail = (mid + h) / 2
    panel(f, a, rail - 0.009, b, rail + 0.009, z - 0.079, pearl)
  }
}

function front(f) {
  const { box, face, length: w } = f
  for (const [a, b] of [[0, 0.66], [3.2, 3.76], [5.58, w]]) bond(f, a, -0.45, b, 4.04, 0)
  bond(f, 0.66, -0.45, 3.2, 2.13, 0)
  bond(f, 3.76, -0.45, 5.58, 1.47, 0)
  lights(f, 0.66, 2.13, 3.2, 3.74, 0, 3)
  for (const x of [0.66, 1.93]) {
    box(x - 0.035, 3.78, -0.1, x + 0.035, 4.04, 0.018, chalk)
    panel(f, x + 0.035, 3.78, x + 1.235, 4.04, -0.073, 0x655e54, 9.25)
    for (let i = 1; i < 5; i++) {
      const a = x + 0.254 * i
      panel(f, a - 0.009, 3.78, a + 0.009, 4.04, -0.063, 0x504b49)
    }
  }
  box(3.165, 3.78, -0.1, 3.235, 4.04, 0.018, chalk)
  box(0.62, 3.965, -0.061, 3.23, 4.04, 0.009, pearl)
  // The blank panel to the left of the door is wider than the right one.
  for (const [l, r] of [[3.76, 4.39], [5.25, 5.58]]) box(l, 1.47, -0.18, r, 3.5, 0.01, chalk)
  box(3.76, 3.5, -0.18, 5.58, 4.04, 0.011, pearl)
  for (const x of [3.8, 4.34, 5.24, 5.53]) box(x, 1.47, -0.015, x + 0.046, 3.51, 0.047, chalk)
  box(3.81, 3.49, 0, 5.56, 3.538, 0.048, chalk)
  box(4.39, 1.47, -0.19, 5.25, 2.1, -0.076, pearl)
  panel(f, 4.39, 2.1, 5.25, 3.5, -0.123, 0x4c5761, 9.25)
  sashFrame(f, 4.39, 2.1, 5.25, 3.5, {
    rails: [0.041, -0.134, -0.036, chalk], at: [2.1, 2.56, 3.02, 3.46],
  })
  for (const sign of [-1, 1]) {
    for (const y of [2.33, 2.89, 3.36]) grilleCurl(f, 4.82 + sign * 0.321, y, 0.009, 0.101, sign)
    const edge = (y, t) => [4.82 + sign * t, y, 0.012]
    face([edge(2.12, 0), edge(2.12, 0.017), edge(3.45, 0.253), edge(3.45, 0.232)], iron)
  }
  for (const x of [3.53, 5.71]) {
    box(x - 0.069, 3.35, 0, x + 0.069, 3.58, 0.075, 0x584b40)
    box(x - 0.042, 3.38, 0.06, x + 0.042, 3.55, 0.112, 0xddd2af)
  }
  const disc = (i, r, z) => [3.47 + r * Math.cos(i * Math.PI / 10), 3.13 + r * Math.sin(i * Math.PI / 10), z]
  for (let i = 0; i < 20; i++) {
    face([disc(i, 0.153, 0.04), disc(i + 1, 0.153, 0.04), disc(i, 0, 0.04)], red)
    face([disc(i, 0.153, 0.04), disc(i + 1, 0.153, 0.04), disc(i + 1, 0.17, 0.022), disc(i, 0.17, 0.022)], deep)
  }
  box(3.255, 2.71, 0, 3.7, 2.84, 0.042, pearl)
}

function balcony(f) {
  const { box, face, length: w } = f
  box(0, 4.04, -2.16, w, 4.42, 0.055, chalk)
  box(-0.04, 4.29, -2.16, w, 4.39, 0.18, pearl)
  box(-0.04, 4.41, -2.16, w, 4.49, 0.19, chalk)
  box(0, 4.49, -0.084, 5.88, 5.06, 0.06, pearl)
  for (const x of [0, 5.78]) {
    box(x, 4.49, -2.16, x + 0.1, 5.06, -0.084, pearl)
    for (const z of [-1.96, -1.03]) box(x, 5.05, z, x + 0.103, 5.56, z + 0.098, chalk)
    for (const y of [5.17, 5.39]) box(x, y, -2.16, x + 0.091, y + 0.09, -0.045, chalk)
  }
  for (let i = 0; i < 9; i++) {
    const x = 0.326 + i * 0.652
    face([[x, 4.511, 0.067], [x + 0.319, 4.775, 0.067], [x, 5.044, 0.067], [x - 0.319, 4.775, 0.067]], chalk)
  }
  for (const x of [0.28, 1.62, 2.98, 4.32, 5.75]) box(x, 5.05, -0.042, x + 0.092, 5.55, 0.062, chalk)
  for (const y of [5.17, 5.39]) box(0.14, y, -0.041, 5.84, y + 0.09, 0.049, chalk)
  for (const x of [0.22, 2.06, 3.96, 5.79]) {
    for (const a of [x - 0.074, x + 0.055]) box(a, 5.06, 0.06, a + 0.019, 6.65, 0.091, iron)
    for (let i = 0; i < 7; i++) grilleCurl(f, x, 5.17 + i * 0.209, 0.083, 0.064, i % 2 ? -1 : 1)
  }
  // Left side screen, visible through the open iron standard.
  for (let i = 0; i < 19; i++) {
    const z = -2.14 + i * 0.087
    box(0, 5.05, z, 0.053, 6.65, z + 0.057, 0xb1a999)
  }
  const z = -2.15
  for (const [l, r] of [[-0.049, 1.96], [4.25, 5.07], [5.78, 5.87]]) bond(f, l, 4.49, r, 7.12, z)
  bond(f, 1.96, 4.49, 4.25, 5.32, z)
  bond(f, 1.96, 6.8, 4.25, 7.12, z)
  lights(f, 1.96, 5.32, 4.25, 6.8, z, 3, true)
  box(5.07, 4.49, z - 0.12, 5.78, 5.35, z, pearl)
  lights(f, 5.07, 5.35, 5.78, 6.8, z, 1, true)
  bond(f, 5.07, 6.8, 5.78, 7.12, z)
  box(5.07, 6.55, z - 0.12, 5.78, 6.62, z, chalk)
  const awning = (x, d, t) => [x, 6.77 + 0.153 * d + t, -d]
  for (const t of [0, -0.11]) {
    face([awning(0, -0.18, t), awning(5.89, -0.18, t), awning(5.89, 2.16, t), awning(0, 2.16, t)], t ? metal : 0x914439, t ? 0 : 5)
  }
  for (let i = 0; i < 4; i++) {
    const h = -0.053 * i, tint = i === 3 ? chalk : i % 2 ? 0x88332c : red
    for (const x of [0, 5.89]) face([awning(x, -0.18, h), awning(x, 2.16, h), awning(x, 2.16, h - 0.053), awning(x, -0.18, h - 0.053)], tint)
    panel(f, 0, 6.69 + h, 5.89, 6.743 + h, 0.18, tint)
  }
  for (const x of [0.01, 2.03, 3.92, 5.7]) panel(f, x, 6.575, x + 0.061, 6.74, 0.188, pearl)
  for (let x = 0.18; x < 5.87; x += 0.63) {
    face([awning(x, -0.16, -0.12), awning(x + 0.035, -0.16, -0.12), awning(x + 0.035, 2.15, -0.12), awning(x, 2.15, -0.12)], 0x656362)
  }
}

function shell({ face, length: w }) {
  // Width changes twice at the back. Keep the detached garage separate.
  const right = (d) => w + (5.623 - w) * d / 19.994
  const left = (d) => -0.312 * d / 13.642
  const wall = (a, b, base, light) => face([[a[0], base, a[2]], [b[0], base, b[2]], b, a], brick, 0, light)
  const sections = [[0, 4.49], [2.15, 4.49], [2.15, 7.124], [3.75, 8.708], [4.5, 8.158], [13.642, 7.896]]
  const edge = (fn, [d, y]) => [fn(d), y, -d]
  for (let i = 1; i < sections.length; i++) {
    if (i === 2) continue
    const a = sections[i - 1], b = sections[i]
    for (const fn of [left, right]) wall(edge(fn, a), edge(fn, b), -0.45, fn === left ? 0.91 : 0.75)
    if (i > 2) face([edge(left, a), edge(right, a), edge(right, b), edge(left, b)], i === 3 ? 0x858488 : 0x676463, 5)
  }
  const rear = [[-0.312, 13.642], [-1.666, 13.746], [-1.666, 19.647], [5.623, 19.994], [right(13.642), 13.642]]
    .map(([x, d]) => [x, 8.158 - 0.0287 * (d - 4.5), -d])
  for (let i = 1; i < rear.length; i++) wall(rear[i - 1], rear[i], -0.45, 0.82)
  face([rear[0], rear[1], rear[2]], 0x676463, 5)
  face([rear[0], rear[2], rear[3], rear[4]], 0x676463, 5)
  // The little cross gable clears the canopy in the photograph.
  const peak = (x, t, d) => [2.92 + x, 8.71 - Math.abs(x) * 1.1 + t, -d]
  face([peak(-1.49, 0, 2.08), peak(0, 0, 2.08), peak(1.49, 0, 2.08)], brick)
  for (const s of [-1.49, 1.49]) {
    face([peak(s, 0, 2.08), peak(0, 0, 2.08), peak(0, 0, 3.75)], 0x848489, 5)
    face([peak(s, 0, 2.065), peak(0, 0, 2.065), peak(0, -0.144, 2.065), peak(s, -0.144, 2.065)], chalk)
  }
}

function stoop({ box, face }) {
  box(3.58, -0.4, -0.035, 5.67, 1.47, 0.62, red)
  for (let i = 0; i < 7; i++) {
    const z = 0.62 + i * 0.23, h = 1.47 - (i + 1) * 0.182
    box(3.57, -0.35, z, 5.67, h, z + 0.23, red)
    box(3.57, h - 0.028, z + 0.216, 5.67, h, z + 0.245, deep)
  }
  for (const x of [3.57, 5.67]) {
    box(x - 0.127, -0.4, 0, x + 0.127, 1.68, 0.62, brick)
    box(x - 0.15, 1.68, 0, x + 0.15, 1.789, 0.67, pearl)
    box(x - 0.017, 2.367, 0, x + 0.017, 2.4, 0.62, chalk)
    for (let i = 0; i <= 15; i++) {
      const z = i * 0.155, h = 2.38 - Math.max(z - 0.62, 0) * 0.8
      box(x - 0.01, h - 1.15, z, x + 0.01, h, z + 0.021, iron)
    }
    for (const [y, width, color] of [[2.4, 0.021, iron], [1.5, 0.099, chalk]]) {
      const p = (s, z, t) => [x + width * s, y - (z - 0.62) * 0.8 - t, z]
      face([p(-1, 0.62, 0), p(1, 0.62, 0), p(1, 2.39, 0), p(-1, 2.39, 0)], color)
      for (const s of [-1, 1]) face([p(s, 0.62, 0), p(s, 2.39, 0), p(s, 2.39, 0.04), p(s, 0.62, 0.04)], color)
    }
    box(x - 0.197, -0.41, 2.22, x + 0.197, 1.32, 2.61, brick)
    box(x - 0.23, 1.32, 2.191, x + 0.23, 1.41, 2.64, pearl)
    const profile = [[0.21, 1.41], [0.199, 1.49], [0.076, 1.604], [0.071, 1.65],
      [0.131, 1.699], [0.17, 1.782], [0.156, 1.89], [0.097, 1.952], [0.021, 1.981]]
    const pt = (i, j) => {
      const [r, y] = profile[j], a = i * Math.PI / 6
      return [x + r * Math.cos(a), y, 2.417 + r * Math.sin(a)]
    }
    for (let i = 0; i < 12; i++) {
      for (let j = 1; j < profile.length; j++) {
        face([pt(i, j - 1), pt(i + 1, j - 1), pt(i + 1, j), pt(i, j)], chalk, 0, 0.84 + 0.02 * j + 0.06 * Math.cos(i * Math.PI / 6))
      }
      face([pt(i, 8), pt(i + 1, 8), [x, 1.984, 2.417]], chalk)
    }
  }
}

export function draw(batch, { ring }) {
  const frame = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(frame)
  front(frame)
  balcony(frame)
  stoop(frame)
}
