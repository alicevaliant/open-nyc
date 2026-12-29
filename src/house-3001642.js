import { rowFrame } from './row-frame.js'

const brick = 0x994537, red = 0xa44e42, rust = 0x723732, stone = 0x915a4c, edge = 0xbc8270
const slate = 0x575759, copper = 0x597878, cream = 0xf3ebdc, ash = 0xcfc9bd, iron = 0x302d31
const glass = 0x51616a, lead = 0x3f4648, wood = 0x5d3228, light = 0xb89b77

// x east along Orange Street; d north into the block. The narrower back roof
// has a lower peak and much flatter wings. A raised rectangular end interrupts it.
function shell({ face, box }) {
  const left = d => d * 0.572 / 55.141
  const right = d => 25.057 + 0.188 * d / 28.498
  const main = x => 18.64 - 0.3975 * Math.abs(x - 12.78)
  const rear = x => Math.max(13.04, x < 12.47194 ? Math.max(12.915 + 0.069 * x, 10.895 + 0.448 * x) : 21.783 - 0.425 * x)
  function strip(a, b, c, d, roof, sides) {
    const q = [a, b, c, d].map(([x, depth]) => [x, roof(x), -depth])
    face(q, slate, 5)
    for (const i of sides) {
      const p = q[i], r = q[(i + 1) % 4]
      face([p, r, [r[0], -1.31, r[2]], [p[0], -1.31, p[2]]], brick, 0, i === 0 ? 1 : 0.83)
    }
  }
  strip([0, 0], [12.78, 0], [12.78, 28.498], [left(28.498), 28.498], main, [0, 3])
  strip([12.78, 0], [right(0), 0], [25.245, 28.498], [12.78, 28.498], main, [0, 1])
  strip([left(28.498), 28.498], [12.78, 28.498], [12.78, 32.12], [left(30.313), 30.313], main, [2, 3])
  strip([12.78, 28.498], [25.245, 28.498], [23.618, 30.313], [12.78, 32.12], main, [1, 2])
  // Continue the lower planes under the diagonal joint between the two gables.
  const back = x => x < 10.505 ? 58.509 - 0.22 * (x - 3.196) / 7.309 : 58.141 + 0.205 * (x - 15.377) / 7.154
  strip([left(30.313), 30.313], [3.434, 30.313], [3.434, 55.223], [0.572, 55.141], rear, [2, 3])
  strip([3.434, 30.313], [5.33, 30.313], [5.33, back(5.33)], [3.434, 55.223], rear, [])
  face([[3.434, rear(3.434), -55.223], [3.196, rear(3.196), -58.509], [5.33, rear(5.33), -back(5.33)]], slate, 5)
  for (const [x,d,X,D] of [[3.434, 55.223, 3.196, 58.509], [3.196, 58.509, 5.33, back(5.33)]]) {
    face([[x, -1.31, -d], [X, -1.31, -D], [X, rear(X), -D], [x, rear(x), -d]], brick, 0, 0.83)
  }
  for (const [a, b] of [[5.33, 12.47194], [12.47194, 20.57], [20.57, 22.522]]) {
    strip([a, 30.313], [b, 30.313], [b, back(b)], [a, back(a)], rear, b === 22.522 ? [1, 2] : [2])
  }
  strip([22.522, 30.313], [23.618, 30.313], [23.528, 38.472], [22.522, 38.587], rear, [1, 2])
  box(10.49, -1.31, -59.65, 15.36, 17.07, -54.7, brick)
  box(10.46, 16.94, -59.68, 15.39, 17.07, -54.675, slate)
}

function panel({ face }, l, y, r, h, z, c, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], c, kind)
}

function east(f) {
  // Only the first two bays of this return are in the photograph.
  const shift = d => 25.057 + d * 0.188 / 28.498
  return {
    face: (points, ...args) => f.face(points.map(([d, y, z]) => [shift(d) + z, y, -d]), ...args),
    box: (a, y, z, b, h, w, ...args) => f.box(shift(a) + z, y, -b, shift(b) + w, h, -a, ...args),
  }
}

// The roundel and lead network suggest the colored glass, not its pictorial contents.
function leadwork(f, x, y, h) {
  const at = (i, radius) => [x + radius * Math.cos(i * Math.PI / 12), y + radius * Math.sin(i * Math.PI / 12), 0.083]
  for (let i = 0; i < 24; i++) {
    f.face([at(i, 0.4), at(i + 1, 0.4), at(i + 1, 0.47), at(i, 0.47)], i % 3 ? light : lead)
    f.face([at(i, 0.29), at(i + 1, 0.29), at(i + 1, 0.37), at(i, 0.37)], i % 4 ? 0x50677c : 0x926458)
  }
  for (let i = -2; i <= 2; i++) {
    const a = x + 0.24 * i
    panel(f, a - 0.008, y - h, a + 0.008, y + 0.74, 0.078, lead)
  }
}

function windowBay(f, x, y, h, r, pediment = true) {
  const { box, face } = f, l = x - r, u = x + r
  panel(f, l, y, u, h, 0.052, glass, 9.375)
  for (const a of [l, u]) {
    box(a - 0.05, y, 0.012, a + 0.05, h, 0.144, ash)
    const c = a === l ? a - 0.11 : a + 0.11
    box(c - 0.06, y, -0.02, c + 0.06, h, 0.22, red)
  }
  box(l, y, 0.017, u, y + 0.084, 0.137, cream)
  box(l - 0.16, y - 0.137, -0.036, u + 0.16, y, 0.274, stone)
  box(l - 0.15, h, 0.011, u + 0.15, h + 0.285, 0.218, stone)
  if (pediment) {
    face([[l - 0.15, h + 0.28, 0.221], [u + 0.15, h + 0.28, 0.221], [x, h + 0.52, 0.221]], stone)
    for (const a of [l - 0.15, u + 0.15]) {
      face([[a, h + 0.28, 0.221], [x, h + 0.52, 0.221], [x, h + 0.52, 0.02], [a, h + 0.28, 0.02]], edge)
    }
  }
  if (h - y < 1.1) {
    panel(f, l, y + 0.4, u, y + 0.46, 0.101, cream)
    for (const dx of [-0.42, 0, 0.42]) panel(f, x + dx - 0.017, y, x + dx + 0.017, h, 0.105, ash)
    return
  }
  for (const a of [l + 0.145, u - 0.145]) panel(f, a - 0.03, y + 0.1, a + 0.03, h, 0.093, light)
  for (const t of [0.12, 0.185, 0.45, 0.64, 0.81, 0.91]) {
    const k = y + (h - y) * t
    panel(f, l + 0.05, k - 0.018, u - 0.05, k + 0.018, 0.096, lead)
  }
  for (const t of [0.22, 0.56, 0.92]) {
    const k = y + (h - y) * t
    box(l, k - 0.023, 0.029, u, k + 0.023, 0.113, iron)
  }
  const cy = h - (y > 5 ? 1.02 : 1.24)
  leadwork(f, x, cy, cy - y - 0.08)
}

function arcade({ face, box }, x, r, y, rise) {
  const p = (i, t, z) => {
    const a = i / 12 - 1
    return [x + a * r, y + t + rise * (1 - a * a), z]
  }
  for (let i = 0; i < 24; i++) {
    face([p(i, 0, 0.143), p(i + 1, 0, 0.143), p(i + 1, 0.34, 0.143), p(i, 0.34, 0.143)], i % 4 ? red : brick)
    face([p(i, 0, 0), p(i + 1, 0, 0), p(i + 1, 0, 0.143), p(i, 0, 0.143)], rust)
    face([p(i, 0.34, 0), p(i + 1, 0.34, 0), p(i + 1, 0.34, 0.143), p(i, 0.34, 0.143)], edge)
  }
  for (const a of [x - r, x + r]) box(a - 0.122, 0, -0.025, a + 0.122, y + 0.25, 0.159, red)
}

function facade(f) {
  const { box } = f
  arcade(f, 12.43, 6.74, 11.21, 2.82)
  for (const x of [3.03, 21.91]) {
    arcade(f, x, 2.18, 10.56, 0.77)
    box(x - 2.83, 11.89, -0.03, x + 2.83, 12.16, 0.204, stone)
    windowBay(f, x, 5.94, 9.57, 0.855)
    windowBay(f, x, 1.33, 3.78, 0.84)
  }
  for (const x of [8.46, 12.43, 16.36]) {
    windowBay(f, x, 5.94, 9.57, 0.817)
    windowBay(f, x, 11.09, 11.91, 0.896, false)
  }
  box(10.45, 12.45, -0.02, 14.43, 13.26, 0.103, stone)
  panel(f, 10.55, 12.53, 14.33, 13.18, 0.121, edge)
  const side = east(f)
  for (const x of [2.71, 7.31]) {
    windowBay(side, x, 5.94, 9.57, 0.82, false)
    windowBay(side, x, 1.33, 3.78, 0.82, false)
  }
  side.box(4.67, 0, 0, 4.81, 13.67, 0.173, 0x8f8985)
  side.box(0, 11.9, -0.04, 9, 12.17, 0.183, stone)
}

function column({ face, box }, x) {
  const center = 1.66
  const point = (i, y, r) => [x + r * Math.cos(i * Math.PI / 6), y, center + r * Math.sin(i * Math.PI / 6)]
  const courses = [[0.34, 0.31], [0.49, 0.27], [3.54, 0.224], [3.57, 0.25], [3.69, 0.315]]
  for (let i = 0; i < 12; i++) {
    for (let j = 1; j < courses.length; j++) {
      const a = courses[j - 1], b = courses[j]
      face([point(i, ...a), point(i + 1, ...a), point(i + 1, ...b), point(i, ...b)], cream, 0, 0.92 + 0.12 * Math.sin(i * Math.PI / 6))
    }
  }
  for (const [y,h] of [[0.19, 0.34], [3.69, 3.81]]) box(x - 0.32, y, 1.34, x + 0.32, h, 1.98, cream)
}

function entry(f, x) {
  const { box } = f
  box(x - 1.16, 0.2, 0, x + 1.16, 3.75, 0.125, rust)
  box(x - 1, 0.23, 0.1, x + 1, 3.61, 0.151, wood)
  for (const s of [-1, 1]) {
    const a = x + s * 0.434
    panel(f, a - 0.42, 0.25, a + 0.42, 2.78, 0.168, wood)
    for (const y of [0.42, 1.53]) {
      box(a - 0.35, y, 0.146, a + 0.35, y + 1.05, 0.184, 0x774231)
      panel(f, a - 0.28, y + 0.07, a + 0.28, y + 0.98, 0.193, wood)
    }
    const u = x + s * 0.125
    box(u - 0.027, 1.24, 0.16, u + 0.027, 1.61, 0.229, light)
  }
  for (let i = 0; i < 6; i++) {
    const a = x - 0.88 + i * 0.295
    panel(f, a, 2.86, a + 0.257, 3.49, 0.169, 0x6e5c43, 9.375)
  }
}

function porch(f) {
  const { face, box } = f
  box(5.86, -0.37, -0.06, 19.04, 0.22, 2.03, 0x837a71)
  box(5.86, -0.24, 2.02, 19.04, 0.11, 2.28, 0x968c80)
  for (const x of [6.42, 10.44, 14.46, 18.48]) {
    column(f, x)
    box(x - 0.229, 0.22, -0.06, x + 0.229, 3.69, 0.5, cream)
    for (const [y, h] of [[0.22, 0.39], [3.63, 3.81]]) box(x - 0.32, y, -0.08, x + 0.32, h, 0.57, cream)
  }
  for (const x of [8.43, 12.45, 16.47]) entry(f, x)
  box(5.98, 3.8, -0.02, 18.92, 4.44, 1.94, ash)
  for (const [y,h,w,d] of [[3.8, 3.91, 6.55, 2.01], [3.94, 4.01, 6.51, 1.99], [4.32, 4.4, 6.58, 2.08], [4.4, 4.51, 6.68, 2.16]]) {
    box(12.45 - w, y, -0.04, 12.45 + w, h, d, cream)
  }
  for (let i = 0; i < 14; i++) {
    const t = 6.02 + i * 0.92
    box(t, 3.975, 1.925, t + 0.073, 4.35, 1.986, cream)
  }
  face([[5.77, 4.51, 2.16], [19.13, 4.51, 2.16], [19.13, 5.02, 0], [5.77, 5.02, 0]], slate, 5)
  for (const x of [5.77, 19.13]) face([[x, 4.51, 2.16], [x, 4.51, 0], [x, 5.02, 0]], slate)
  box(19.17, 0, 0.29, 19.28, 4.33, 0.42, ash)
}

function rail({ box }, l, r) {
  for (const y of [0.16, 1.05, 1.21]) box(l, y, 2.04, r, y + 0.042, 2.117, iron)
  for (let x = l + 0.14; x < r - 0.074; x += 0.153) box(x - 0.017, -0.16, 2.06, x + 0.017, 1.32, 2.096, iron)
  for (const x of [l, r]) {
    box(x - 0.05, -0.24, 2.016, x + 0.05, 1.45, 2.144, iron)
    box(x - 0.077, 1.44, 2.003, x + 0.077, 1.59, 2.157, iron)
  }
}

function cornice({ face, box }) {
  for (const a of [-1, 1]) {
    const w = a < 0 ? 12.78 : 12.277
    const p = (u, y, z) => [12.78 + a * u, 18.64 - 0.3975 * u + y, z]
    for (const [lo, hi, z, c] of [[-0.71, -0.57, 0.158, stone], [-0.57, -0.18, 0.246, iron], [-0.18, 0.01, 0.62, slate], [0.01, 0.115, 0.72, copper]]) {
      face([p(0, lo, z), p(w, lo, z), p(w, hi, z), p(0, hi, z)], c)
      face([p(0, lo, 0), p(w, lo, 0), p(w, lo, z), p(0, lo, z)], c, 0, 0.79)
    }
    face([p(0, 0.115, 0.72), p(w, 0.115, 0.72), p(w, 0, -0.27), p(0, 0, -0.27)], slate, 5)
    for (let t = 0.33; t < w; t += 0.54) {
      const [x,y] = p(t, 0, 0)
      box(x - 0.056, y - 0.49, 0, x + 0.056, y - 0.15, 0.565, stone)
    }
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  shell(f)
  facade(f)
  cornice(f)
  porch(f)
  for (const [l, r] of [[0.12, 6.8], [9.98, 10.9], [14, 14.92], [18, 24.9]]) rail(f, l, r)
}
