import { rowFrame } from './row-frame.js'

// Wunsch Building. The front frame looks east; the return looks north.
const brick = 0xad654f, mortar = 0xba7b64, base = 0x8e6a61, coping = 0xa98774
const stone = 0x786054, shadow = 0x4e3c36, wood = 0x554039, pale = 0xe4dfd4

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Split courses at the jambs rather than painting lights over a flat wall.
function masonry(f, l, y, r, h, color = brick) {
  const block = color === base, step = block ? 0.318 : 0.092
  panel(f, l, y, r, h, 0, color)
  for (let i = Math.ceil(y / step); i * step < h; i++) {
    const t = step * i
    panel(f, l, t, r, t + (block ? 0.018 : 0.016), 0.009, block ? coping : mortar)
    if (!block) continue
    for (let x = l + 0.44 + 0.47 * (i % 2); x < r; x += 0.94) {
      panel(f, x, t, x + 0.014, Math.min(h, t + step), 0.01, coping)
    }
  }
}

function sash(f, x, y, h, w, front = false) {
  const { box, face } = f, l = x - w / 2, r = x + w / 2
  const z = front ? -0.16 : -0.224, bars = front ? 5 : 2
  const points = [[l, y], [r, y], [r, h], [l, h]]
  for (let i = 0; i < 4; i++) {
    const p = points[i], q = points[(i + 1) % 4]
    face([[...p, z], [...q, z], [...q, 0.029], [...p, 0.029]], front ? stone : brick, 0, 0.68)
  }
  panel(f, l, y, r, h, z, front ? 0xa7b4ba : 0x5a5c53, front ? 9.25 : 9.375)
  for (let i = 1; i < bars; i++) {
    const u = l + i * w / bars, width = front ? 0.014 : 0.033
    panel(f, u - width, y, u + width, h, z + 0.018, wood)
  }
  const rows = front ? 9 : 2
  for (let i = 1; i < rows; i++) {
    const t = y + i * (h - y) / rows
    if (front && i % 3) panel(f, l, t - 0.014, r, t + 0.014, z + 0.022, wood)
    else box(l, t - 0.037, z, r, t + 0.037, z + 0.086, wood)
  }
  const margin = front ? 0.35 : 0.083
  box(l - margin, y - 0.134, -0.017, r + margin, y, 0.164, stone)
  box(l - margin, h, -0.024, r + margin, h + 0.141, 0.114, shadow)
  if (!front) return
  for (const s of [-1, 1]) {
    const t = x + s * (w / 2 + 0.112), u = x + s * (w / 2 + 0.319)
    box(t - 0.111, y, -0.012, t + 0.111, h + 0.156, 0.121, stone)
    box(t - 0.064, y, 0.115, t + 0.064, h + 0.147, 0.142, coping)
    box(u - 0.058, y - 0.271, 0, u + 0.058, y - 0.125, 0.137, shadow)
    for (let i = 0; i < 4; i++) {
      const a = h - 0.328 + i * 0.133
      box(u - 0.089, a, 0, u + 0.089, a + 0.132, 0.156 + i * 0.048, i % 2 ? stone : shadow)
    }
    const ridge = [x, h + 0.662, 0.286], edge = [x + s * 1.107, h + 0.389, 0.286]
    face([edge, ridge, [x, h + 0.389, 0.286]], stone)
    face([edge, ridge, [x, h + 0.73, 0.286], [edge[0], h + 0.457, 0.286]], coping)
    face([ridge, edge, [edge[0], edge[1], -0.01], [x, ridge[1], -0.01]], shadow)
  }
  box(x - 0.95, h + 0.106, 0, x + 0.95, h + 0.314, 0.184, stone)
  box(x - 1.107, h + 0.314, -0.016, x + 1.107, h + 0.389, 0.295, shadow)
}

function facade(f) {
  const { box, length: w } = f
  for (const [l, x, r] of [[0, 2.55, 4.67], [11.47, 14, w]]) {
    masonry(f, l, -1.16, r, 2.44, base)
    box(l, 2.241, -0.035, r, 2.443, 0.16, coping)
    masonry(f, l, 2.44, x - 0.57, 9.55)
    masonry(f, x + 0.57, 2.44, r, 9.55)
    masonry(f, x - 0.57, 2.44, x + 0.57, 3.49)
    masonry(f, x - 0.57, 8.09, x + 0.57, 9.55)
    sash(f, x, 3.49, 8.09, 1.14, true)
    for (const a of [l, r - 0.861]) {
      box(a, 2.44, -0.054, a + 0.861, 9.466, 0.159, brick)
      for (let i = 27; i <= 101; i++) {
        const y = i * 0.092
        panel(f, a, y, a + 0.861, y + 0.011, 0.166, mortar)
      }
      box(a - 0.045, 9.31, -0.03, a + 0.906, 9.448, 0.221, stone)
      box(a - 0.087, 9.448, -0.03, a + 0.948, 9.55, 0.302, shadow)
    }
  }
}

function south(f) {
  const { box, length: w } = f
  let left = 0
  for (const d of [5.87, 10.85, 16.12]) {
    masonry(f, left, -1.16, d - 0.83, 9.55)
    let low = -1.16
    for (const [y, h] of [[0.36, 2.21], [3.57, 5.64], [7.16, 9.23]]) {
      masonry(f, d - 0.83, low, d + 0.83, y)
      sash(f, d, y, h, 1.66)
      low = h
    }
    masonry(f, d - 0.83, low, d + 0.83, 9.55)
    left = d + 0.83
  }
  masonry(f, left, -1.16, w, 9.55)
  box(0, 2.23, -0.04, w, 2.442, 0.182, stone)
  box(0, 9.55, -0.04, w, 11.49, 0.042, 0x975742)
  box(0, 9.55, -0.04, w, 9.648, 0.144, shadow)
}

function column(f, x) {
  const { box, face } = f
  const profile = [[2.4, 0.39], [2.55, 0.373], [8.989, 0.31], [9.079, 0.348],
    [9.147, 0.372], [9.21, 0.392], [9.309, 0.443]]
  for (let j = 1; j < profile.length; j++) {
    const [a, r] = profile[j - 1], [b, R] = profile[j]
    const n = j === 2 ? 32 : 16
    const point = (i, y, radius) => {
      const t = 2 * Math.PI * i / n
      const rho = j === 2 && i % 2 ? radius - 0.029 : radius
      return [x + Math.cos(t) * rho, y, -0.267 + Math.sin(t) * rho]
    }
    for (let i = 0; i < n; i++) {
      face([point(i, a, r), point(i + 1, a, r), point(i + 1, b, R), point(i, b, R)],
        j === 2 ? 0x69524b : stone, 0, i % 2 ? 0.83 : 1.02)
    }
  }
  box(x - 0.5, 9.309, -0.767, x + 0.5, 9.515, 0.233, stone)
}

function porch(f) {
  const { box, face } = f
  for (const x of [4.67, 11.47]) {
    face([[x, 2.397, 0], [x, 2.397, -2.91], [x, 9.55, -2.91], [x, 9.55, 0]], brick, 0, 0.66)
  }
  panel(f, 4.67, 2.397, 11.47, 9.55, -2.914, 0x764539)
  face([[4.67, 9.55, 0], [11.47, 9.55, 0], [11.47, 9.55, -2.914], [4.67, 9.55, -2.914]], shadow)
  for (const [x, w, h] of [[5.64, 1.042, 5.33], [8.5, 2.373, 7.287]]) {
    const l = x - w / 2, r = l + w
    panel(f, l, 2.4, r, h, -2.87, wood)
    for (const a of [l - 0.123, r]) box(a, 2.4, -2.92, a + 0.123, h, -2.702, stone)
    box(l - 0.196, h, -2.92, r + 0.196, h + 0.183, -2.56, shadow)
    const n = w < 2 ? 2 : 4
    for (let i = 0; i < n; i++) {
      const a = l + i * w / n
      box(a, 2.41, -2.88, a + 0.071, h, -2.808, stone)
      for (let j = 0; j < 3; j++) {
        const y = 2.4 + (h - 2.4) * j / 3
        panel(f, a + 0.146, y + 0.109, a + w / n - 0.081, y + (h - 2.4) / 3 - 0.095, -2.844, shadow)
        box(a, y, -2.872, a + w / n, y + 0.073, -2.803, stone)
      }
    }
    if (n === 4) face([[l - 0.127, h + 0.183, -2.706], [r + 0.127, h + 0.183, -2.706],
      [x, h + 0.519, -2.706]], stone)
  }
  // The steps climb into the recess; landing is behind the front seam.
  box(4.645, -0.38, -2.95, 11.487, 2.4, -0.649, stone)
  for (const x of [6.73, 9.41]) column(f, x)
  for (const x of [3.66, 11.47]) {
    box(x, -0.31, -0.05, x + 1.01, 2.232, 3.62, base)
    box(x - 0.036, 2.232, -0.047, x + 1.046, 2.446, 3.695, coping)
    for (let i = 1; i < 7; i++) {
      const y = i * 0.318
      panel(f, x, y, x + 1.01, y + 0.017, 3.627, coping)
      for (const t of [x - 0.005, x + 1.015]) {
        face([[t, y, 0], [t, y, 3.62], [t, y + 0.017, 3.62], [t, y + 0.017, 0]], coping)
      }
    }
  }
  const run = 4.27 / 14, rise = 2.4 / 14
  for (let i = 0; i < 14; i++) {
    const y = (i + 1) * rise, z = 3.62 - i * run
    box(4.67, -0.32, z - run, 11.47, y, z, coping)
    box(4.67, y - 0.048, z - run, 11.47, y + 0.01, z + 0.038, 0xc5b3a0)
  }
  const rail = 0x865043
  for (const x of [4.827, 8.07, 11.317]) {
    for (let i = 0; i <= 7; i++) {
      const z = 3.524 - 2 * i * run, y = i * 2 * rise
      box(x - 0.018, y, z - 0.018, x + 0.018, y + 1.062, z + 0.018, rail)
    }
    for (const a of [x - 0.023, x + 0.023]) {
      face([[a, 1.018, 3.55], [a, 3.418, -0.72], [a, 3.469, -0.72], [a, 1.069, 3.55]], rail)
    }
    face([[x - 0.023, 1.069, 3.55], [x - 0.023, 3.469, -0.72],
      [x + 0.023, 3.469, -0.72], [x + 0.023, 1.069, 3.55]], rail)
  }
}

function roof(f) {
  const { box, face, length: w } = f
  // The intersections of the measured planes form a slightly skewed ridge.
  const north = (x, d) => 11.8458 + 0.2756 * x - 0.0042 * d
  const south = (x, d) => 16.336 - 0.2812 * x + 0.0075 * d
  const ridge = (d) => (16.336 - 11.8458 + 0.0117 * d) / (0.2756 + 0.2812)
  const point = (fn, x, d) => [x, fn(x, d), -d]
  const a = point(north, 0, 0), b = point(north, 0.226, 24.456)
  const c = point(south, 16.538, 24.003), e = point(south, w, 0)
  const rear = [ridge(24.225), north(ridge(24.225), 24.225), -24.225]
  const foot = ([x, , z]) => [x, -1.16, z]
  for (const [u, v] of [[a, b], [b, c]]) face([u, v, foot(v), foot(u)], brick, 0, 0.81)
  face([b, c, rear], brick, 0, 0.81)
  face([e, c, [c[0], 11.49, c[2]], [w, 11.49, 0]], brick)
  const edge = point(north, ridge(0), 0)
  face([a, e, edge], brick)
  panel(f, 0, 9.535, w, 11.838, 0.014, brick)
  for (const [y, h, z, color] of [
    [9.55, 9.665, 0.287, shadow], [9.665, 9.861, 0.207, stone], [9.861, 9.89, 0.257, shadow],
    [9.89, 10.123, 0.226, stone], [10.123, 10.19, 0.313, coping], [10.19, 10.924, 0.244, shadow],
    [10.924, 11.097, 0.372, stone], [11.097, 11.236, 0.444, shadow],
  ]) box(-0.058, y, -0.382, w + 0.058, h, z, color)
  for (const [fn, outer, far, tint] of [[north, -0.52, -0.298, 0x695f57], [south, w + 0.52, 17.058, 0x83756d]]) {
    const u = point(fn, outer, -0.526), v = point(fn, far, 24.48)
    const apex = point(fn, ridge(-0.526), -0.526)
    face([u, apex, point(fn, ridge(24.48), 24.48), v], tint, 5)
    const lower = ([x, y, z], t) => [x, y - t, z]
    face([u, v, lower(v, 0.477), lower(u, 0.477)], pale)
    face([lower(u, 0.477), lower(v, 0.477), lower(v, 0.607), lower(u, 0.607)], stone)
    const inner = outer < 0 ? -0.018 : w + 0.11
    face([lower(u, 0.607), lower(v, 0.607), [inner + 0.235, v[1] - 0.607, v[2]],
      [inner, u[1] - 0.607, u[2]]], shadow)
    // Three projecting rakes and their soffits frame the brick triangle.
    for (const [top, bottom, z, color] of [[0, 0.248, 0.526, pale], [0.248, 0.318, 0.482, stone],
      [0.318, 0.546, 0.433, pale], [0.546, 0.668, 0.376, 0xb4a797]]) {
      const rake = ([x, y], t, d = z) => [x, y - t, d]
      face([rake(u, top), rake(apex, top), rake(apex, bottom), rake(u, bottom)], color)
      face([rake(u, bottom), rake(apex, bottom), rake(apex, bottom, 0), rake(u, bottom, 0)], shadow)
    }
  }
}

function planting({ box, face }, x) {
  function bush(x, z, r, y, h) {
    const leaf = (j, t, level) => {
      const a = j * Math.PI / 6
      const scale = r * t * (1 + 0.066 * Math.cos(5 * a + x))
      return [x + scale * Math.cos(a), level + 0.06 * h * Math.sin(4 * a + z), z + scale * Math.sin(a)]
    }
    for (let j = 0; j < 12; j++) {
      const level = y + 0.58 * h, tint = j % 3 ? 0x50713b : 0x466631
      face([leaf(j, 0.74, y), leaf(j + 1, 0.74, y), leaf(j + 1, 1, level), leaf(j, 1, level)], 0x354a2e)
      face([leaf(j, 1, level), leaf(j + 1, 1, level), leaf(j + 1, 0.623, y + h * 0.88),
        leaf(j, 0.623, y + h * 0.88)], tint)
      face([leaf(j, 0.623, y + h * 0.88), leaf(j + 1, 0.623, y + h * 0.88), [x, y + h, z]], 0x668045)
    }
  }
  box(x - 0.08, -0.18, 1.77, x + 0.08, 1.38, 1.93, wood)
  bush(x, 1.85, 1.448, 0.882, 1.544)
  for (let i = -2; i <= 2; i++) bush(x + i * 0.543, 3.41, 0.424, -0.14, 0.713)
}

export function draw(batch, { ring }) {
  const [a, b, c] = ring
  const front = rowFrame(batch, a, b, -0.9)
  // The pedestrian path floats above the base mesh. Carry the paved
  // apron in the photo only as far as that path, under its near edge.
  const w = front.length
  const apron = [[0, -0.019, -0.01], [w, -0.019, -0.01], [w, -0.019, 7.24], [0, -0.019, 7.24]]
  front.face(apron, 0xbab4a8, -2)
  const edge = [[0, -1.16, -0.01], [w, -1.16, -0.01], [w, -1.16, 10.51], [0, -1.16, 10.51]]
  for (let i = 1; i <= 3; i++) {
    const j = (i + 1) % 4
    front.face([apron[i], apron[j], edge[j], edge[i]], 0xafa99f, -2)
  }
  facade(front)
  south(rowFrame(batch, b, c, -0.9))
  porch(front)
  roof(front)
  planting(front, 1.834)
  planting(front, 14.463)
}
