import { rowFrame } from './row-frame.js'
import { TILE } from './geo.js'

// John Henry Hammond House. The drive opens to the left of the front;
// the fourth register is much shorter than the tall columned second floor.
const stone = 0xd3c4b5, lime = 0xe0d3c5, highlight = 0xeaddcc
const recess = 0x9a8a7b, joint = 0x786b5e, iron = 0x272526, blue = 0x9eb1bc
const axes = [3.8, 8.35, 12.96]
const levels = [[7.24, 11.37], [14.52, 17.47], [20.21, 21.78]]

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function arch(f, x, middle) {
  const { box, face } = f
  const r = middle ? 1.24 : 1.04, y = middle ? 4.68 : 4.59, z = middle ? -0.53 : -0.29
  const p = (i, radius, d) => [x + radius * Math.cos(i * Math.PI / 16), y + radius * Math.sin(i * Math.PI / 16), d]
  const color = middle ? 0x272220 : 0x4a4c4b
  panel(f, x - r, -1.2, x + r, y, z, color, middle ? 0 : 9.375)
  for (let j = 0; j < 16; j++) {
    const a = p(j, r, 0), b = p(j + 1, r, 0)
    face([a, b, [b[0], 6.89, 0], [a[0], 6.89, 0]], stone)
    face([a, b, p(j + 1, r, z), p(j, r, z)], recess, 0, 0.8)
    face([p(j, r, z), p(j + 1, r, z), [x, y, z]], color, middle ? 0 : 9.375)
    face([p(j, r, 0.071), p(j + 1, r, 0.071), p(j + 1, r + 0.12, 0.071), p(j, r + 0.12, 0.071)], recess)
    if (j % 2 === 1) face([p(j - 0.04, r + 0.12, 0.04), p(j + 0.04, r + 0.12, 0.04),
      p(j + 0.04, r + 0.78, 0.04), p(j - 0.04, r + 0.78, 0.04)], joint)
  }
  for (const s of [-1, 1]) {
    const a = x + s * r
    face([[a, -1.2, z], [a, y, z], [a, y, 0], [a, -1.2, 0]], recess)
  }
  face([[x - 0.145, y + r, 0.13], [x + 0.145, y + r, 0.13], [x + 0.235, 6.72, 0.13], [x - 0.235, 6.72, 0.13]], lime)
  if (middle) {
    box(x - 0.041, 0, z, x + 0.041, 5.83, z + 0.08, 0x503e32)
    box(x - r, 4.03, z, x + r, 4.15, z + 0.09, 0x503e32)
  } else {
    for (let j = -7; j <= 7; j++) {
      const t = j * 0.136
      panel(f, x + t - 0.021, 0.3, x + t + 0.021, y + Math.sqrt(r * r - t * t), -0.044, iron)
    }
    for (const h of [1.19, 3.01, 4.38]) panel(f, x - r, h, x + r, h + 0.065, -0.02, iron)
  }
}

function windowBay(f, x, y, h, floor) {
  const { box, face } = f
  const l = x - 0.86, r = x + 0.86, z = -0.34
  const frame = [[l, y], [r, y], [r, h], [l, h]]
  for (let i = 0; i < 4; i++) {
    const a = frame[i], b = frame[(i + 1) % 4]
    face([[...a, z], [...b, z], [...b, 0.034], [...a, 0.034]], recess, 0, [1, 0.91, 0.66, 0.79][i])
  }
  panel(f, l, y, r, h, z, 0x40505a, 9.375)
  const bar = h - (floor === 2 ? 0.54 : 0.87)
  if (floor < 2) {
    for (let j = 0; j < 12; j++) {
      const a = l + j * 1.72 / 12
      panel(f, a, y, a + 0.142, bar, z + 0.015, j % 2 ? 0xb3a99a : 0x81786d)
    }
  }
  for (const a of [l + 0.051, x, r - 0.051]) box(a - 0.05, y, z + 0.02, a + 0.05, h, z + 0.093, blue)
  box(l, bar - 0.051, z + 0.02, r, bar + 0.051, z + 0.11, blue)
  box(l, h - 0.09, z + 0.02, r, h, z + 0.11, blue)
  box(l - 0.37, y - 0.18, -0.35, r + 0.37, y, 0.33, lime)
  for (const s of [-1, 1]) {
    const a = x + s * 0.967
    box(a - 0.104, y, -0.02, a + 0.104, h + 0.19, 0.13, lime)
    if (floor === 1) {
      box(a - 0.14, h - 0.37, 0.09, a + 0.14, h + 0.68, 0.25, recess)
      for (let j = 0; j < 5; j++) box(a - 0.127, h - 0.295 + j * 0.193, 0.22,
        a + 0.127, h - 0.11 + j * 0.193, 0.3 + j * 0.058, lime)
    }
  }
  box(l - 0.21, h, -0.346, r + 0.21, h + 0.22, 0.18, recess)
  if (floor === 1) {
    box(l - 0.21, h + 0.22, 0, r + 0.21, h + 0.64, 0.21, lime)
    box(l - 0.41, h + 0.64, -0.015, r + 0.41, h + 0.769, 0.54, recess)
    box(l - 0.5, h + 0.769, 0, r + 0.5, h + 0.932, 0.66, lime)
  }
}

function column({ box, face }, x) {
  box(x - 0.38, 7.21, 0, x + 0.38, 7.69, 0.82, lime)
  box(x - 0.34, 7.69, 0, x + 0.34, 7.81, 0.76, highlight)
  const pt = (j, h, r) => [x + r * Math.sin(j * Math.PI / 7), h, 0.43 + r * Math.cos(j * Math.PI / 7)]
  for (let i = 0; i < 14; i++) {
    face([pt(i, 7.81, 0.313), pt(i + 1, 7.81, 0.313), pt(i + 1, 11.75, 0.253), pt(i, 11.75, 0.253)],
      lime, 0, 0.9 + 0.16 * Math.sin(i * Math.PI / 7))
  }
  box(x - 0.3, 11.74, 0.07, x + 0.3, 11.83, 0.8, recess)
  box(x - 0.39, 11.83, 0.02, x + 0.39, 12.01, 0.82, lime)
  box(x - 0.43, 12.01, 0, x + 0.43, 12.18, 0.88, highlight)
  for (const a of [x - 0.29, x + 0.29]) {
    const scroll = (j, r) => [a + r * Math.cos(j * Math.PI / 6), 11.835 + r * Math.sin(j * Math.PI / 6), 0.86]
    for (let i = 0; i < 12; i++) face([scroll(i, 0.126), scroll(i + 1, 0.126), scroll(i + 1, 0.068), scroll(i, 0.068)], recess)
  }
}

function pediment({ box, face }, x) {
  box(x - 1.72, 12.18, 0, x + 1.72, 12.67, 0.62, stone)
  box(x - 1.79, 12.67, 0, x + 1.79, 12.79, 0.74, recess)
  box(x - 1.93, 12.79, 0, x + 1.93, 12.91, 0.91, lime)
  const cap = (i, h, out) => {
    const t = (i - 8) / 8
    return [x + 1.94 * t, 12.91 + 0.84 * (1 - t * t) + h, out]
  }
  for (let j = 0; j < 16; j++) {
    face([[x, 12.91, 0.34], cap(j, 0, 0.34), cap(j + 1, 0, 0.34)], stone)
    face([cap(j, 0, 0.34), cap(j + 1, 0, 0.34), cap(j + 1, 0, 0.81), cap(j, 0, 0.81)], recess)
    face([cap(j, 0, 0.81), cap(j + 1, 0, 0.81), cap(j + 1, 0.148, 0.81), cap(j, 0.148, 0.81)], lime)
    face([cap(j, 0.15, 0.87), cap(j + 1, 0.15, 0.87), cap(j + 1, 0.265, 0.87), cap(j, 0.265, 0.87)], highlight)
    face([cap(j, 0.265, 0.87), cap(j + 1, 0.265, 0.87), cap(j + 1, 0.265, 0), cap(j, 0.265, 0)], lime)
  }
}

function guard(f, l, r, z) {
  const { face, box } = f
  for (const h of [7.31, 8.19]) box(l, h, z - 0.052, r, h + 0.068, z + 0.052, iron)
  const n = Math.round((r - l) / 0.69)
  for (let i = 0; i <= n; i++) {
    const u = l + i * (r - l) / n
    box(u - 0.036, 7.2, z - 0.041, u + 0.036, 8.19, z + 0.041, iron)
    if (i === n) break
    const a = u + (r - l) / (2 * n)
    for (const s of [-1, 1]) {
      const p = (j, t) => [a + (0.23 - t) * Math.cos(j * Math.PI / 5),
        7.774 + 0.187 * s + (0.24 - t) * Math.sin(j * Math.PI / 5), z]
      for (let j = 0; j < 10; j++) face([p(j, 0), p(j + 1, 0), p(j + 1, 0.046), p(j, 0.046)], iron)
    }
  }
}

function balcony(f) {
  const { box, face } = f, x = axes[1]
  box(x - 2.61, 6.76, 0, x + 2.61, 7, 1.34, recess)
  box(x - 2.69, 7, 0, x + 2.69, 7.24, 1.44, lime)
  guard(f, x - 2.54, x + 2.54, 1.36)
  for (const s of [-1, 1]) {
    const a = x + 2.54 * s, b = x + 2.16 * s
    box(a - 0.038, 8.17, 0, a + 0.038, 8.256, 1.36, iron)
    for (let j = 1; j < 8; j++) box(a - 0.02, 7.24, j * 0.17, a + 0.02, 8.19, j * 0.17 + 0.035, iron)
    for (let j = 0; j < 8; j++) {
      const h = 4.65 + 0.265 * j, d = 0.29 + 0.88 * (j / 7) ** 1.9
      box(b - 0.232, h, 0.01, b + 0.232, h + 0.265, d, j % 2 ? stone : recess)
      box(b - 0.08, h, d - 0.01, b + 0.08, h + 0.25, d + 0.087, lime)
    }
  }
  // The flag in the photograph folds back over the right-hand light.
  const pole = [10.53, 7.57, 1.22], head = [11.51, 11.71, 3.42]
  face([pole, head, [11.6, 11.71, 3.42], [10.62, 7.57, 1.22]], iron)
  const colors = [0xf5f0e4, 0x334e8a, 0xab2d3b]
  const cloth = (j, i) => [11.56 - 0.34 * j + 0.097 * i,
    11.62 - 0.28 * j - 0.61 * i + 0.049 * Math.sin(j * 2), 3.4 + 0.096 * j + 0.138 * Math.cos(j * 2 + 0.5 * i)]
  for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++)
    face([cloth(j, i), cloth(j + 1, i), cloth(j + 1, i + 1), cloth(j, i + 1)], colors[i], 0, j % 2 ? 1.04 : 0.84)
}

function cornice(f, w) {
  const { box } = f
  for (const [y, h, z, c] of [[6.82, 7.03, 0.25, recess], [7.03, 7.24, 0.38, lime],
    [19.18, 19.31, 0.17, recess], [19.31, 19.42, 0.29, lime], [22.21, 22.4, 0.28, lime],
    [22.4, 22.57, 0.32, recess], [22.57, 22.74, 0.56, highlight], [22.74, 23.33, 0.42, joint],
    [23.33, 23.57, 1.04, stone], [23.57, 23.75, 1.23, recess], [23.75, 23.93, 1.31, lime]])
    box(-z, y, -0.016, w + z, h, z, c)
  for (let j = 0.23; j < w; j += 0.49) {
    box(j - 0.129, 22.84, 0.4, j + 0.129, 23.33, 0.92, lime)
    box(j - 0.103, 22.79, 0.4, j + 0.103, 22.84, 0.74, stone)
  }
  for (let j = 0.12; j < w; j += 0.216) panel(f, j - 0.068, 22.39, j + 0.068, 22.55, 0.338, highlight)
}

function base(f, l, r) {
  panel(f, l, -1.2, r, 6.89, 0, stone)
  for (let i = 0; i < 15; i++) {
    const y = 0.195 + 0.451 * i
    const left = l > 0 ? l + Math.max(0, y - 4.16) * 0.344 : l
    const right = r < f.length ? r - Math.max(0, y - 4.16) * 0.344 : r
    panel(f, left, y, right, y + 0.042, 0.02, joint)
    panel(f, left, y + 0.042, right, y + 0.07, 0.019, highlight)
  }
}

function front(f) {
  const { box, length: w } = f
  let left = 0, upper = 0
  for (const x of axes) {
    const middle = x === axes[1], r = middle ? 1.24 : 1.04
    base(f, left, x - r)
    arch(f, x, middle)
    left = x + r
    panel(f, upper, 7.24, x - 0.86, 22.21, 0, stone)
    upper = x + 0.86
    let low = 7.24
    for (const [i, [y, h]] of levels.entries()) {
      if (low < y) panel(f, x - 0.86, low, upper, y, 0, stone)
      windowBay(f, x, y, h, i)
      low = h
    }
    panel(f, x - 0.86, low, upper, 22.21, 0, stone)
    for (const s of [-1, 1]) {
      const a = x + s * 1.396
      column(f, a)
      box(a - 0.107, 19.95, 0, a + 0.107, 22.21, 0.137, lime)
      panel(f, a - 0.034, 20.23, a + 0.034, 22.02, 0.148, recess)
      box(a - 0.249, 6.49, -0.01, a + 0.249, 6.82, 0.276, lime)
    }
    pediment(f, x)
    if (!middle) guard(f, x - 0.89, x + 0.89, 0.216)
  }
  base(f, left, w)
  panel(f, upper, 7.24, w, 22.21, 0, stone)
  cornice(f, w)
  for (const a of [0, w - 1.51]) {
    for (let i = 0; i < 31; i++) {
      const y = 7.24 + i * 0.482
      box(a, y, -0.01, a + 1.51, y + 0.438, 0.146, i % 3 ? stone : lime)
    }
  }
  for (const a of [6.07, 10.65]) {
    box(a - 0.7, 20.24, 0, a + 0.7, 21.37, 0.09, recess)
    box(a - 0.65, 20.33, 0.07, a + 0.65, 21.31, 0.133, stone)
  }
  balcony(f)
  // Only the two visible runs; the van hides the entrance threshold and gate.
  for (const [l, r] of [[0.12, 5.94], [10.74, w - 0.12]]) {
    for (const y of [0.29, 1.67, 1.91]) box(l, y, 1.84, r, y + 0.049, 1.885, iron)
    for (let x = l; x < r; x += 0.148) {
      box(x - 0.016, -0.16, 1.85, x + 0.016, 2.067, 1.88, iron)
      f.face([[x - 0.054, 2.019, 1.882], [x + 0.054, 2.019, 1.882], [x, 2.19, 1.882]], iron)
    }
  }
}

// The steep return view resolves one entire stack and parts of the next
// upper lights. Keep the rest of this long wall plain.
function west(f) {
  const { box, length: w } = f, a = w - 2.45, b = w - 6.98
  panel(f, 0, -1.2, w - 8.5, 22.21, 0, 0xbdae9f)
  base(f, w - 8.5, a - 1.04)
  arch(f, a, false)
  base(f, a + 1.04, w)
  box(w - 8.51, 6.86, 0, w + 0.21, 7.24, 0.3, lime)
  for (const [l, r] of [[w - 8.5, b - 0.86], [b + 0.86, a - 0.86], [a + 0.86, w]])
    panel(f, l, 7.24, r, 22.21, 0, stone)
  for (const x of [a, b]) {
    let low = 7.24
    for (const [i, [y, h]] of levels.entries()) {
      if (low !== y) panel(f, x - 0.86, low, x + 0.86, y, 0, stone)
      windowBay(f, x, y, h, i)
      low = h
    }
    panel(f, x - 0.86, low, x + 0.86, 22.21, 0, stone)
    box(x - 1.25, 11.59, 0, x + 1.25, 12.51, 0.37, lime)
    box(x - 1.42, 12.51, 0, x + 1.42, 12.78, 0.73, recess)
    box(x - 1.51, 12.78, 0, x + 1.51, 12.9, 0.83, lime)
  }
  for (const s of [-1, 1]) column(f, a + 1.397 * s)
  box(0, 22.21, -0.01, w, 22.84, 0.29, stone)
  box(0, 22.84, -0.01, w, 23.33, 0.39, recess)
  box(0, 23.33, -0.01, w, 23.93, 1.23, lime)
  for (let x = w - 0.33; x > w - 15; x -= 0.49)
    box(x - 0.13, 22.84, 0.37, x + 0.13, 23.33, 0.91, stone)
}

function shell(f, ring) {
  const [[a, b], [c, d]] = ring, t = TILE / 4096 / Math.hypot(c - a, d - b)
  const coords = ring.map(([x, z]) => [((x - a) * (c - a) + (z - b) * (d - b)) * t,
    ((x - a) * (d - b) - (z - b) * (c - a)) * t])
  const [, [w], C, D, E, F] = coords
  const A = [0, 0.94], B = [w, 0.94]
  const cut = [w + (C[0] - w) * (23.56 - 0.94) / (C[1] - 0.94), 23.56]
  const elbow = [11.83, 23.56], end = [11.83, F[1] + (E[1] - F[1]) * (11.83 - F[0]) / (E[0] - F[0])]
  const point = ([x, depth], h) => [x, h, -depth]
  const wall = (p, q, h) => f.face([point(p, -1.2), point(q, -1.2), point(q, h), point(p, h)], 0xbdae9f)
  const deck = (pts, h) => f.face(pts.map((p) => point(p, h)), 0x746f69)
  const main = [A, B, cut, elbow, end, F]
  for (let i = 1; i + 1 < main.length; i++) wall(main[i], main[i + 1], 23.93)
  // Lowest rear section follows the two short steps in the original ring.
  for (const [p, q] of [[cut, C], [C, D], [D, E], [E, end]]) wall(p, q, 7.82)
  deck([elbow, cut, C, D], 7.82)
  deck([elbow, D, E, end], 7.82)
  const hip = (l, near, r) => [[l, near], [r, near], [15.59, 23.3], [11.68, 23.3], [11.68, 32.08], [l, 32.08]]
  function band(lower, upper, y, h, color) {
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6
      const points = [point(lower[i], y), point(lower[j], y), point(upper[j], h), point(upper[i], h)]
      f.face(points, color, 0, i % 2 ? 0.83 : 1)
    }
  }
  const knee = hip(0.38, 2.35, 15.87), cap = hip(3.4, 5.85, 15.72)
  band(main, knee, 23.93, 26.68, 0x605b53)
  band(knee, cap, 26.68, 29.16, 0x596067)
  deck(cap.slice(0, 4), 29.16)
  deck([cap[0], cap[3], cap[4], cap[5]], 29.16)
  for (const [l, near, r, far, y, h] of [[10.08, 10.82, 15.59, 23.27, 29.14, 33.02],
    [12.15, 13.79, 15.57, 17.48, 33, 36.7], [12.15, 19.52, 14.91, 22.98, 33, 39.37]]) {
    f.box(l, y, -far, r, h, -near, 0x8c8278)
    f.box(l - 0.045, h - 0.16, -far - 0.04, r + 0.045, h - 0.012, -near + 0.04, 0x605e5b)
  }
}

export function draw(batch, { ring }) {
  const [a, b] = ring, grade = -0.9
  const frame = rowFrame(batch, a, b, grade)
  shell(frame, ring)
  // Set the front plane behind the mapped edge, using the scan's projecting
  // fourth-floor cornice and the ground-floor ironwork to bracket it.
  const inset = ([x, z]) => [x + 0.94 * (b[1] - a[1]) / frame.length,
    z - 0.94 * (b[0] - a[0]) / frame.length]
  front(rowFrame(batch, inset(a), inset(b), grade))
  west(rowFrame(batch, ring.at(-1), inset(a), grade))
  frame.box(0, -0.4, -0.945, frame.length, -0.023, 1.34, 0xbfb6a8, -2)
}
