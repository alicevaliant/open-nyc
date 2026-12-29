import { rowFrame } from './row-frame.js'

// Tifereth Israel. In this frame positive z is out toward 54th Avenue.
const blue = 0xc1cdd1, seam = 0x83949e, cream = 0xffeed0, shade = 0xbfae95
const gold = 0xc38d46, gilt = 0xe3b873, iron = 0x302d2c, pane = 0x41444a
const stone = 0xd5c6b4, oak = 0x763f31, walnut = 0x4a2721, copper = 0x536863
const mid = 3.447

function rect({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// A narrow strip lying on a vertical plane, also used for the diagonal ironwork.
function strip({ face }, [x, y], [a, b], w, z, color) {
  const k = w / (2 * Math.hypot(x - a, y - b)), u = k * (y - b), v = k * (a - x)
  face([[x - u, y - v, z], [a - u, b - v, z], [a + u, b + v, z], [x + u, y + v, z]], color)
}

function arc(f, x, y, r, lift, z, trim, fill, width, kind = 0, point = false) {
  let prev
  for (let i = -10; i <= 10; i++) {
    const t = i * Math.PI / 20
    const p = [x + r * Math.sin(t), y + lift * Math.cos(t) * (point ? 1 - Math.abs(Math.sin(t)) * 0.55 : 1)]
    if (prev) {
      f.face([[x, y, z], [...p, z], [...prev, z]], fill, kind)
      strip(f, prev, p, width, z + 0.012, trim)
    }
    prev = p
  }
}

function star(f, x, y, radius, z, color) {
  for (const s of [1, -1]) {
    const t = [x, y + radius * s], l = [x - radius * 0.866, y - radius * s / 2]
    const r = [2 * x - l[0], l[1]]
    for (const [a, b] of [[l, r], [r, t], [t, l]]) strip(f, a, b, 0.027, z, color)
  }
}

function light(f, x, y, w, spring, lift, bar, pointed) {
  const l = x - w, r = x + w
  f.box(l - 0.14, y - 0.104, -0.04, r + 0.14, y, 0.154, cream)
  for (const a of [l - 0.105, r]) f.box(a, y, 0, a + 0.105, spring, 0.13, cream)
  rect(f, l, y, r, spring, 0.042, pane, 9.375)
  f.box(l, bar, 0.035, r, bar + 0.054, 0.113, cream)
  if (!lift) return
  arc(f, x, spring, w + 0.061, lift + 0.068, 0.055, shade, cream, 0.132, 0, pointed)
  arc(f, x, spring, w + 0.041, lift + 0.041, 0.099, cream, cream, 0.087, 0, pointed)
  arc(f, x, spring, w - 0.01, lift, 0.108, shade, pane, 0.019, 9.375, pointed)
}

function front(f) {
  const { box } = f
  for (const side of [-1, 1]) {
    light(f, mid + side * 2.5, 5.81, 0.35, 7.68, 0.37, 6.88)
    light(f, mid + side * 2.17, 3.48, 0.331, 4.42, 0.41, 4.02, true)
  }
  arc(f, mid, 7.62, 1.35, 1.01, 0.02, shade, cream, 0.07)
  for (const s of [-1, 1]) {
    const x = mid + s * 0.98
    light(f, x, 5.81, 0.225, 7.79, 0.48, 6.88, true)
    f.face([[mid + 0.35 * s, 8.5, 0.06], [mid + 0.84 * s, 8.33, 0.06], [mid + 0.7 * s, 8, 0.06]], gilt)
  }
  light(f, mid, 5.81, 0.51, 7.22, 0, 6.46)
  box(mid - 0.68, 7.19, 0.039, mid + 0.68, 7.32, 0.154, cream)
  box(2.04, 5.68, 0.025, 4.85, 5.74, 0.169, shade)
  for (const s of [-1, 1]) arc(f, mid, 7.94, 0.568, s * 0.568, 0.135, cream, 0x2b3544, 0.076, 9.375)
  star(f, mid, 7.94, 0.54, 0.162, cream)

  // Paired timber leaves under a single arched head, with raised stiles.
  box(2.45, 2.3, -0.08, 4.444, 4.06, 0.125, walnut)
  arc(f, mid, 4.06, 0.94, 0.645, 0.126, walnut, oak, 0.116)
  for (const s of [-1, 1]) {
    const x = mid + 0.458 * s
    box(x - 0.445, 2.34, 0.11, x + 0.445, 4.08, 0.141, oak)
    for (const y of [2.52, 3.14, 3.69, 4.13]) {
      const h = y + (y < 3.6 ? 0.38 : 0.26)
      box(x - 0.343, y, 0.136, x + 0.343, h, 0.15, walnut)
      box(x - 0.31, y + 0.025, 0.149, x + 0.31, h - 0.025, 0.166, 0x673427)
    }
    const pull = mid + 0.093 * s
    box(pull - 0.025, 3.08, 0.126, pull + 0.025, 3.39, 0.215, iron)
    box(pull - 0.02, 3.33, 0.2, pull + 0.02, 3.39, 0.23, gold)
  }
  box(3.33, 4.93, 0.03, 3.564, 5.27, 0.31, iron)
  box(3.36, 4.97, 0.28, 3.534, 5.22, 0.32, shade)
  f.face([[3.306, 5.27, 0.32], [3.588, 5.27, 0.32], [mid, 5.44, 0.196]], iron)
  box(0.2, 3.94, 0, 0.69, 4.22, 0.07, walnut)
  for (const y of [4, 4.1, 4.16]) rect(f, 0.24, y, 0.65, y + 0.017, 0.08, shade)
  for (const s of [-1, 1]) arc(f, 2.11, 4.04, 0.106, s * 0.106, 0.07, gold, iron, 0.012)
}

function crown(f) {
  const { face, box } = f
  // Lower scalloped edge and matching gold moulding under the parapet.
  for (const [x, r, rise] of [[0.966, 0.801, 0.76], [mid, 1.68, 1.24], [5.928, 0.801, 0.76]]) {
    let prev
    for (let i = 0; i <= 24; i++) {
      const a = Math.PI * i / 24, p = [x - r * Math.cos(a), 7.76 + rise * Math.sin(a)]
      if (prev) {
        face([[...prev, 0.077], [...p, 0.077], [p[0], 10.18, 0.077], [prev[0], 10.18, 0.077]], cream)
        strip(f, prev, p, 0.053, 0.113, gold)
      }
      prev = p
    }
  }
  for (const x of [0.165, 1.767, 5.127, 6.729]) {
    box(x - 0.097, 7.67, 0.052, x + 0.097, 7.78, 0.15, gilt)
    box(x - 0.048, 7.57, 0.052, x + 0.048, 7.67, 0.125, gold)
  }
  for (const s of [-1, 1]) {
    const p = [mid, 11.13], q = [mid + 1.89 * s, 10.198]
    face([[mid, 10.134, 0.069], [...q, 0.069], [...p, 0.069]], cream)
    face([[...p, 0.069], [...q, 0.069], [...q, -0.35], [...p, -0.35]], copper, 5)
    face([[mid, 10.134, -0.35], [...q, -0.35], [...p, -0.35]], shade)
    for (const [y, w, color, z] of [[-0.147, 0.127, shade, 0.091], [-0.052, 0.084, cream, 0.138], [0, 0.037, copper, 0.16]]) {
      strip(f, [p[0], p[1] + y], [q[0], q[1] + y], w, z, color)
    }
    strip(f, [mid, 10.65], [mid + s * 1.32, 10.03], 0.048, 0.14, gold)
    for (const t of [0.21, 0.31, 0.40, 0.87, 0.98, 1.32]) {
      const x = mid + t * s
      strip(f, [x, 9.84 - 0.234 * t * t], [x, 10.65 - t * 0.47], 0.032, 0.14, gilt)
    }
    const x = mid + s * 2.5
    for (const a of [-0.7, 0.7]) {
      const b = x + a
      box(b - 0.19, 10.04, -0.18, b + 0.19, 10.2, 0.212, cream)
      box(b - 0.222, 10.19, -0.22, b + 0.222, 10.247, 0.236, copper)
      for (const d of [-0.094, 0.094]) {
        box(b + d - 0.06, 9.49, 0.067, b + d + 0.06, 10.07, 0.193, shade)
        box(b + d - 0.046, 9.59, 0.184, b + d + 0.046, 9.91, 0.21, gold)
      }
    }
    arc(f, x, 10.01, 0.53, 0.81, 0.126, gold, cream, 0.055, 0, true)
    arc(f, x, 10.009, 0.414, 0.36, 0.151, gold, gilt, 0.034)
    for (let i = 1; i < 10; i++) {
      const a = Math.PI * i / 10
      strip(f, [x, 10.01], [x + 0.414 * Math.cos(a), 10.01 + 0.36 * Math.sin(a)], 0.023, 0.17, gold)
    }
    box(x - 0.49, 9.93, 0.06, x + 0.49, 10.018, 0.23, cream)
    for (const t of [-1, 1]) arc(f, x + t * 0.26, 9.91, 0.158, -0.337, 0.139, gold, gilt, 0.034, 0, true)
    box(x - 0.02, 10.71, 0.044, x + 0.02, 10.95, 0.136, copper)
  }
  const point = i => [mid + 0.11 * i, 9.84 - 0.234 * (0.11 * i) ** 2]
  for (let i = -12; i < 12; i++) strip(f, point(i), point(i + 1), 0.053, 0.14, gold)
  box(mid - 0.019, 11.03, -0.06, mid + 0.019, 11.24, 0.01, copper)
  star(f, mid, 11.455, 0.25, 0, iron)
}

function steps(f) {
  const { face, box } = f
  const z = 2.88, width = 2.175, base = 1.994
  box(0.13, -0.53, -0.06, 6.764, 2.34, 1.33, stone)
  box(2.215, -0.51, 1.309, 4.679, 2.169, 1.62, shade)
  box(2.215, -0.51, 1.605, 4.679, base, z, stone)
  for (const s of [-1, 1]) {
    const foot = mid + s * (1.232 + width), x = t => foot - t * width * s
    for (let i = 0; i < 11; i++) {
      const a = x(i / 11), b = x((i + 1) / 11), h = base * (i + 1) / 11
      box(Math.min(a, b), -0.38, 1.358, Math.max(a, b), h, z - 0.03, stone)
    }
    face([[foot, -0.41, z], [x(1), -0.41, z], [x(1), base, z], [foot, 0.2, z]], 0x873f30)
    strip(f, [foot, 0.2], [x(1), base], 0.109, z + 0.032, cream)
    for (const depth of [1.429, 2.805]) {
      for (let i = 0; i <= 12; i++) {
        const a = x(i / 12), h = 0.16 + 1.83 * i / 12, w = i % 6 ? 0.013 : 0.034
        box(a - w, h - 0.25, depth - w, a + w, h + 0.93, depth + w, iron)
      }
      for (const y of [0.34, 0.97, 1.09]) strip(f, [foot, y], [x(1), y + 1.83], 0.047, depth, iron)
    }
    for (let i = 0; i <= 13; i++) {
      const a = mid + s * (1.27 + 0.147 * i)
      box(a - 0.014, 2.3, 1.197, a + 0.014, 2.946, 1.224, iron)
    }
    for (const h of [2.443, 2.81, 2.92]) box(Math.min(x(1), foot), h, 1.192, Math.max(x(1), foot), h + 0.027, 1.227, iron)
  }
  for (let i = 0; i <= 16; i++) {
    const a = 2.215 + 0.154 * i
    box(a - 0.011, base - 0.045, 2.792, a + 0.011, 2.92, 2.82, iron)
  }
  for (const h of [2.17, 2.79, 2.89]) box(2.19, h, 2.775, 4.7, h + 0.033, 2.84, iron)
  rect(f, 2.215, -0.447, 4.679, base, z + 0.011, 0x873f30)
  for (let j = -3; j < 21; j++) {
    const y = j * 0.092, l = 0.04 + Math.max(0, (y - 0.2) * 1.21), r = 2 * mid - l
    rect(f, l, y, r, y + 0.016, z + 0.035, shade)
    for (let x = l + 0.18; x < r - 0.05; x += 0.335) {
      rect(f, x, y + 0.013, x + 0.011, y + 0.091, z + 0.035, 0xb98063)
    }
  }
  box(2.205, 1.907, z - 0.025, 4.689, 2.005, z + 0.046, cream)
  for (const x of [2.974, 3.929]) {
    box(x - 0.319, -0.29, z + 0.005, x + 0.319, 1.367, z + 0.064, iron)
    for (let i = 0; i < 9; i++) rect(f, x - 0.28, 0.726 + i * 0.066, x + 0.28, 0.751 + i * 0.066, z + 0.081, 0x54403a)
  }
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const top = [10.236, 10.236, 8.976, 8.976]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, wall = rowFrame(batch, ring[i], ring[j], -0.68)
    const w = wall.length, a = top[i], b = top[j]
    rect(wall, 0, -0.63, w, 1.91, 0, stone)
    wall.face([[0, 1.91, 0], [w, 1.91, 0], [w, b, 0], [0, a, 0]], blue)
    for (let y = 1.92; y < Math.max(a, b) - 0.034; y += 0.104) {
      const l = y < a ? 0 : (y - a) * w / (b - a)
      const r = y < b ? w : (y - a) * w / (b - a)
      rect(wall, l, y, r, y + 0.013, 0.012, seam)
    }
    wall.box(0, 1.85, -0.01, w, 1.966, 0.057, cream)
    wall.box(0, 1.96, -0.02, 0.157, a, 0.093, cream)
    wall.box(w - 0.157, 1.96, -0.02, w, b, 0.093, cream)
    if (i !== 0) strip(wall, [0, a - 0.057], [w, b - 0.057], 0.104, 0.09, copper)
    if (i !== 3) continue
    // Two foreshortened runs, progressively less certain toward the back.
    for (let n = 0; n < 7; n++) {
      const x = w - 3.1 - 2.365 * n
      light(wall, x, 5.996, 0.441, 7.7, 0.415, 6.845)
      if (n === 0) continue
      light(wall, x, 3.12, 0.46, 4.898, 0, 3.949)
      wall.box(x - 0.633, 4.91, -0.02, x + 0.633, 5.052, 0.148, cream)
    }
  }
  f.face([[0, top[0], 0], [f.length, top[1], 0], [f.length + 0.416, top[2], -20.503], [0.416, top[3], -20.503]], 0x787d79, 5)
  front(f)
  crown(f)
  steps(f)
}
