import { rowFrame } from '../../row-frame.js'

// St. Michael’s. x north along Amsterdam Avenue, d west from the avenue.
const stone = 0xb7a087, trim = 0xd1b99a, shade = 0x846b5a, iron = 0x3b3635
const tile = 0xa6553f, copper = 0x548f83, glass = 0x354048
const panel = ({ face }, l, y, r, h, z, color, kind = 0) =>
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)

// Stone voussoirs and the dark intrados. In the loggias the arch is
// pierced; the spandrel runs up to the underside of the next cornice.
function arch(f, x, y, h, r, ceiling) {
  const spring = h - r
  const at = (i, radius, z) => {
    const a = Math.PI * i / 10
    return [x + radius * Math.cos(a), spring + radius * Math.sin(a), z]
  }
  if (!ceiling) {
    panel(f, x - r, y, x + r, spring, 0.055, glass, 9.375)
    for (const side of [-1, 1]) {
      const a = x + side * (r + 0.064)
      f.box(a - 0.065, y, -0.02, a + 0.065, spring, 0.18, trim)
    }
    f.box(x - r - 0.17, y - 0.105, -0.04, x + r + 0.17, y, 0.21, trim)
    for (let t = y + 0.62; t < spring; t += 0.68)
      panel(f, x - r, t, x + r, t + 0.035, 0.079, iron)
  }
  for (let i = 0; i < 10; i++) {
    const a = at(i, r, 0.18), b = at(i + 1, r, 0.18), z = ceiling ? -0.32 : 0.055
    f.face([a, b, at(i + 1, r + 0.15, 0.18), at(i, r + 0.15, 0.18)], i % 2 ? trim : 0xc9ab8d)
    f.face([a, b, at(i + 1, r, z), at(i, r, z)], shade)
    if (ceiling) {
      const p = at(i, r, 0), q = at(i + 1, r, 0)
      f.face([p, q, [q[0], ceiling, 0], [p[0], ceiling, 0]], stone)
    } else f.face([at(i, r, z), at(i + 1, r, z), [x, spring, z]], glass, 9.375)
  }
}

function clock(f, x) {
  const hand = (t, r) => [x + r * Math.sin(t), 25.55 + r * Math.cos(t), 0.12]
  for (let i = 0; i < 36; i++) {
    const a = Math.PI * i / 18, b = a + Math.PI / 18
    f.face([hand(a, 1.08), hand(a, 1.19), hand(b, 1.19), hand(b, 1.08)], iron)
    if (i % 3 === 0) f.face([hand(a, 0.83), hand(a, 1.07), hand(a + 0.08, 1.07), hand(a + 0.08, 0.83)], iron)
  }
  for (const [theta, length] of [[2.45, 0.71], [3.24, 1]]) {
    const [a, b] = hand(theta, length)
    f.face([[x - 0.05, 25.55, 0.14], [x + 0.05, 25.55, 0.14], [a + 0.05, b, 0.14],
      [a - 0.05, b, 0.14]], iron)
  }
}

function gallery(f, y, h, n) {
  const s = f.length / n, r = s / 2 - 0.17
  for (let i = 0; i <= n; i++) {
    const x = i * s
    f.box(x - 0.17, y, -0.32, x + 0.17, h, 0.01, stone)
    for (const t of [y, h - 1.33 - r]) f.box(x - 0.23, t, -0.38, x + 0.23, t + 0.2, 0.11, trim)
    if (i < n) arch(f, x + s / 2, y, h - 1.1, r, h)
  }
}

function tower(f, edge) {
  const { box, face } = f
  const x = 3.525, d = 3.627
  box(x - 3.2, -0.5, -d - 3.2, x + 3.2, 27.9, 3.2 - d, stone)
  for (const [y, r, h, color] of [
    [15.4, 3.32, 0.18, trim], [27.5, 3.39, 0.28, shade], [27.78, 3.67, 0.22, trim],
    [35.18, 3.39, 0.31, shade], [35.49, 3.62, 0.18, trim], [36.47, 3.12, 0.13, trim],
    [42.42, 2.73, 0.24, shade], [42.66, 2.94, 0.24, trim],
  ]) box(x - r, y, -d - r, x + r, y + h, r - d, color)
  function side(i, r) {
    const points = [[x - r, d - r], [x + r, d - r], [x + r, d + r], [x - r, d + r]]
    return edge(points[i], points[(i + 1) % 4])
  }
  for (let i = 0; i < 4; i++) {
    const wall = side(i, 3.2)
    if (i === 0 || i === 3) {
      for (let j = 0; j < 123; j++) {
        const t = j * 0.223
        panel(wall, 0, t, 6.4, t + 0.032, 0.011, 0xa68f77)
        const l = 0.15 + j * 1.73 % 3.2
        panel(wall, l, t + 0.032, l + 1.47, t + 0.201, 0.013, j % 2 ? 0xb49c81 : 0xbea68c)
      }
      arch(wall, 3.2, 1.58, 4.75, 1.04)
      for (const a of [2.83, 3.57]) wall.box(a - 0.08, 1.55, 0, a + 0.08, 3.71, 0.2, trim)
      wall.box(2.12, 3.54, 0, 4.28, 3.74, 0.22, trim)
      for (const a of [2.69, 3.71]) arch(wall, a, 21.15, 23.97, 0.35)
      clock(wall, 3.2)
    }
    gallery(side(i, 3.13), 28, 35.18, 4)
    gallery(side(i, 2.4), 35.67, 42.42, 3)
    const rail = side(i, 3.04)
    for (let k = 0; k < 16; k++) rail.box(k * 0.38, 35.67, -0.1, k * 0.38 + 0.115, 36.48, 0.04, trim)
  }
  const cap = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + 2.5 * u, 42.9, -d + 2.5 * v])
  for (let i = 0; i < 4; i++) {
    const a = cap[i], b = cap[(i + 1) % 4]
    const base = (t) => a.map((s, k) => s + t * (b[k] - s))
    for (let j = 0; j < 10; j++) face([base(j / 10), base((j + 1) / 10), [x, 49.319, -d]],
      j % 2 ? copper : 0x609e90, 0, [1, 0.85, 0.78, 0.91][i])
  }
}

function apse(f, edge) {
  const a = 6.773, d = 12.279, radius = 6.13, eave = 24.207 - 1.17 * radius
  const point = (k) => {
    const t = Math.PI * (0.5 + k / 9)
    return [a + radius * Math.cos(t), d + radius * Math.sin(t)]
  }
  for (let k = 0; k < 9; k++) {
    const l = point(k), r = point(k + 1), wall = edge(l, r), w = wall.length
    panel(wall, 0, -0.5, w, eave, 0, stone)
    wall.box(0, 5.15, -0.14, w, 5.42, 0.22, trim)
    wall.box(0, eave - 0.26, -0.17, w, eave, 0.18, shade)
    arch(wall, w / 2, 5.76, 13, 0.79)
    for (let i = 0; i < 3; i++) panel(wall, w / 2 - 0.46 + i * 0.44, 5.81, w / 2 - 0.42 + i * 0.44, 12.2, 0.09, iron)
    f.face([[l[0], eave, -l[1]], [r[0], eave, -r[1]], [a, 24.207, -d]], k % 2 ? tile : 0xb96448)
  }
  f.box(a - 0.07, 24, -d - 0.07, a + 0.07, 25.3, 0.07 - d, iron)
  f.box(a - 0.07, 24.86, -d - 0.37, a + 0.07, 24.99, 0.37 - d, iron)
}

function nave({ box, face }) {
  const ridge = 12.345
  const height = (d) => 24.238 - 1.24 * Math.abs(d - ridge)
  box(6.77, -0.5, -18.5, 46.99, 15.8, -5.65, stone)
  for (const d of [5.65, 18.5]) {
    const y = height(d)
    face([[6.77, y, -d], [46.99, y, -d], [46.99, 24.238, -ridge], [6.77, 24.238, -ridge]], tile)
    face([[6.77, 15.8, -d], [46.99, 15.8, -d], [46.99, y, -d], [6.77, y, -d]], trim)
  }
  for (const x of [6.77, 46.99]) {
    const a = [x, height(5.65), -5.65], b = [x, height(18.5), -18.5]
    face([[x, 15.8, -5.65], [x, 15.8, -18.5], b, a], stone)
    face([a, b, [x, 24.238, -ridge]], stone)
  }
  box(24.9, -0.5, -5.7, 46.98, 11.28, -2.7, stone)
  box(24.9, -0.5, -2.7, 46.98, 5.86, -0.05, stone)
  box(24.9, -0.5, -21.26, 46.98, 11.28, -18.48, stone)
  box(0, -0.5, -29.35, 11.5, 5.39, -12, stone)
  box(0, 5.39, -27.1, 11.5, 6.7, -24.75, shade)
  box(24.9, -0.5, -29.34, 26.51, 11.38, -18.49, shade)
  box(6.69, -0.5, -6.31, 11.2, 11.2, -0.3, stone)
}

function transept(f) {
  const x = 17.984, eave = 20.096 - 1.21 * 7
  const { box, face } = f
  box(x - 7, -0.5, -29.37, x + 7, eave, 0, stone)
  const peak = (z) => [x, 20.096, z]
  for (const z of [0, -29.37]) face([[x - 7, eave, z], [x + 7, eave, z], peak(z)], stone)
  for (const a of [x - 7, x + 7]) {
    face([[a, eave, 0], [a, eave, -29.37], peak(-29.37), peak(0)], tile)
    face([[a, eave, 0.14], peak(0.14), [x, 20.52, 0.14], [a, eave + 0.42, 0.14]], trim)
    face([[a, eave + 0.42, 0.14], [x, 20.52, 0.14], [x, 20.52, -0.25], [a, eave + 0.42, -0.25]], trim)
  }
  for (const a of [12.8, 15.04, 20.92, 23.16]) arch(f, a, 1.55, 4.77, 0.71)
  for (const a of [x - 1.15, x + 1.15]) arch(f, a, 5.85, 12.5, 0.87)
  arch(f, x, 14.49, 16.51, 0.59)
  box(x - 7.1, 0.42, -0.05, x + 7.1, 0.73, 0.19, shade)
  for (const a of [x - 7, x + 6.59]) box(a, -0.42, -0.09, a + 0.41, eave, 0.15, shade)
  for (let i = 1; i < 52; i++) panel(f, x - 7, i * 0.221, x + 7, i * 0.221 + 0.024, 0.011, shade)
}

export function draw(batch, spec) {
  const [a, b] = spec.ring, f = rowFrame(batch, a, b, -0.68)
  const u = (b[0] - a[0]) / f.length, v = (b[1] - a[1]) / f.length
  const map = ([x, d]) => [a[0] + x * u + d * v, a[1] + x * v - d * u]
  const edge = (p, q) => rowFrame(batch, map(p), map(q), -0.68)
  nave(f)
  transept(f)
  apse(f, edge)
  tower(f, edge)
}
