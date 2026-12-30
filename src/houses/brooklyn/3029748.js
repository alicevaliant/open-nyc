import { rowFrame } from '../../row-frame.js'

// Bedford gate. The map chord across the opening is not parallel to the
// facade; turn the entrance frame to the line through the gate drums.
const brick = 0x884d40, stone = 0x71493e, rust = 0x815344, cap = 0x996d59
const shade = 0x573c35, iron = 0x242328, glass = 0x425469, roof = 0x564b49
const tau = 2 * Math.PI

function panel({ face }, x, y, w, h, z, color, kind = 0) {
  face([[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]], color, kind)
}

function tower(f, x, z, r, top, style) {
  const major = style === 'keep', gate = style === 'gate'
  const n = major ? 40 : gate ? 32 : 16
  const { face } = f
  const p = (a, y, dr = 0) => [x + Math.sin(a) * (r + dr), y, z + Math.cos(a) * (r + dr)]
  function band(y, h, a, b, color, close = false) {
    for (let i = 0; i < n; i++) {
      const j = tau * i / n, k = tau * (i + 1) / n
      face([p(j, y, a), p(k, y, a), p(k, h, b), p(j, h, b)], color, 0, 0.88 + 0.15 * Math.cos(j + 0.5))
      if (close) face([p(j, h, b), p(k, h, b), [x, h, z]], roof)
    }
  }
  function block(a, w, y, h, back, front, color) {
    const j = a - w / 2, k = a + w / 2
    const ring = (dr) => [p(j, y, dr), p(k, y, dr), p(k, h, dr), p(j, h, dr)]
    const q = ring(front), t = ring(back)
    face(q, color, 0, 0.91 + 0.14 * Math.cos(a))
    face(t, shade)
    for (let i = 0; i < 4; i++) {
      const b = (i + 1) % 4
      face([q[i], q[b], t[b], t[i]], i === 2 ? cap : shade)
    }
  }
  const belt = major ? 15.2 : 5.95, corbel = major ? 34.6 : gate ? 13.54 : top - 4.4
  band(-1.3, belt, 0.28, 0.12, stone)
  if (gate || major) {
    // Staggered rock faces; only the joint rhythm is represented.
    for (let j = 0; j < (major ? 26 : 12); j++) {
      const y = 0.28 + j * (major ? 0.54 : 0.415)
      const dr = 0.31 - y * 0.16 / belt
      for (let i = -n / 4; i < n / 4; i++) {
        const a = (i + (j % 2) * 0.5) * tau / n, b = a + tau / n * 0.94
        face([p(a, y, dr), p(b, y, dr), p(b, y + 0.38, dr), p(a, y + 0.38, dr)], (i + j) % 3 ? rust : stone)
      }
    }
  }
  band(belt - 0.53, belt - 0.42, 0.12, 0.24, cap)
  band(belt - 0.42, belt, 0.24, 0.18, shade)
  band(belt, belt + 0.22, 0.18, 0, cap)
  band(belt + 0.22, corbel, 0, 0, brick)
  band(corbel, corbel + 0.22, 0, 0.1, shade)
  band(corbel + 0.22, top - 2.1, 0.1, 0.1, brick)
  const step = major ? 1.94 : 0.98
  band(top - 2.1, top - step, 0.1, 0.16, brick, true)
  for (let i = 0; i < n; i++) {
    const a = tau * i / n
    const y = major ? corbel + 1 : corbel
    block(a, 2.5 / n, y, y + (major ? 1.76 : 0.91), -0.08, 0.27, rust)
    if (i % 2 === 0) {
      block(a, 7.2 / n, top - step - 0.04, top - 0.09, -0.34, 0.17, brick)
      block(a, 7.5 / n, top - 0.09, top, -0.38, 0.2, shade)
    }
  }
  // Tangential sash panels, recessed visually between lintel and sill.
  function window(a, y, w, h, dr, slit = false) {
    const q = (u, v, t) => {
      const [X, Y, Z] = p(a, v, dr + t)
      return [X + u * Math.cos(a), Y, Z - u * Math.sin(a)]
    }
    const rect = (l, t, b, e, depth, col, kind) =>
      face([q(l, b, depth), q(t, b, depth), q(t, e, depth), q(l, e, depth)], col, kind)
    const k = w / 2
    rect(-k - 0.08, k + 0.08, y, y + h, 0, shade)
    rect(-k, k, y, y + h, 0.018, slit ? iron : glass, slit ? 0 : 9.375)
    if (!slit) rect(-k, k, y + h * 0.54, y + h * 0.54 + 0.08, 0.04, iron)
    block(a, (w + 0.3) / r, y - 0.12, y, dr - 0.15, dr + 0.09, cap)
    block(a, (w + 0.35) / r, y + h, y + h + 0.21, dr - 0.16, dr + 0.09, stone)
  }
  if (major) {
    for (const a of [-0.65, 0.27, 1.22, 2.12]) {
      window(a, 7.85, 0.85, 2.55, 0.32, true)
      for (const y of [16.8, 23.22, 29.64]) {
        for (const offset of [-0.073, 0.073]) window(a + offset, y, 0.25, 2.31, 0.024, true)
      }
    }
  } else if (gate) {
    for (const base of [-1.18, -0.42, 0.4, 1.21]) {
      const a = x < 0 ? base - 0.29 : base
      window(a, 3.1, 0.39, 1.73, 0.33, true)
      window(a, 7.61, 0.82, 2.46, 0.033)
      window(a, 11.96, 0.82, 0.91, 0.033)
      window(a, 15.63, 0.69, 1.6, 0.137)
    }
  }
}

function gate(f) {
  const { box, face } = f
  for (const side of [-1, 1]) tower(f, side * 7.85, 0, 3.48, side < 0 ? 20 : 20.45, 'gate')
  const rad = 4.19, spring = 5.92
  box(-6.1, -1, -5, 6.1, 21.32, -1.25, shade)
  panel(f, -4.2, 0, 8.4, 10.8, -1.22, 0x1b181c)
  for (const x of [-2.5, -0.5, 1.5]) {
    box(x, 1.51, -1.29, x + 1.8, 4.48, -1.12, 0x312522)
    panel(f, x + 0.12, 2.23, 1.56, 1.98, -1.09, 0x302f34, 9.25)
  }
  for (let i = 0; i < 2; i++) {
    const l = i ? rad : -6.4, r = i ? 6.4 : -rad
    box(l, -1, -1.3, r, 12.2, 2.43, stone)
    for (let j = 0; j < 9; j++) {
      box(l, 1.21 + 0.52 * j, 2.21, r, 1.7 + 0.52 * j, 2.39, j % 3 ? rust : stone)
    }
  }
  function arc(i, r, z) {
    const a = Math.PI * i / 25
    return [r * Math.cos(a), spring + 1.064 * r * Math.sin(a), z]
  }
  for (let i = 0; i < 25; i++) {
    const a = arc(i, rad, 2.43), b = arc(i + 1, rad, 2.43)
    face([a, b, [b[0], 12.2, 2.43], [a[0], 12.2, 2.43]], brick)
    face([a, b, arc(i + 1, rad, -1.3), arc(i, rad, -1.3)], shade)
    const hi = i === 12 ? 5.57 : 5.41, z = i % 3 ? 2.59 : 2.67
    const q = (d) => [arc(i + 0.035, rad, d), arc(i + 0.965, rad, d),
      arc(i + 0.965, hi, d), arc(i + 0.035, hi, d)]
    const block = q(z), back = q(2.23)
    face(block, i % 3 ? rust : cap)
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4
      face([block[j], block[k], back[k], back[j]], stone)
    }
  }
  // The grille hangs above the door heads rather than closing the steps.
  for (let i = -18; i <= 18; i++) {
    const x = i * 0.218
    panel(f, x - 0.025, 3.98, 0.05, 2.48 + (1 - Math.abs(i) / 18), 1.12, iron)
  }
  for (const y of [3.98, 4.21, 4.79, 5.04, 6.38]) box(-4.15, y, 1.07, 4.15, y + 0.079, 1.19, iron)
  for (let i = 0; i < 10; i++) box(-4.15, -0.6, -1.3 + i * 0.46, 4.15, 1.55 - i * 0.155, -0.84 + i * 0.46, 0xa79583)
  for (const x of [-3.91, -1.93, 0, 1.93, 3.91]) {
    for (const j of [0, 4, 9]) box(x - 0.034, 1.45 - 0.155 * j, -0.91 + 0.46 * j,
      x + 0.034, 2.54 - 0.155 * j, -0.84 + 0.46 * j, iron)
    face([[x, 2.59, -1], [x, 1.02, 3.63], [x, 0.93, 3.63], [x, 2.5, -1]], iron)
  }
  box(-5.6, 12.2, -1.38, 5.6, 12.56, 2.51, cap)
  for (let i = -4; i <= 4; i++) box(i * 1.12 - 0.31, 12.56, 1.66, i * 1.12 + 0.31, 13.24, 2.36, brick)
  box(-5.2, 12.51, -1.38, 5.2, 20.66, 0, brick)
  for (const x of [-2.23, 0.34, 2.59]) {
    box(x - 0.69, 15.07, -0.05, x + 0.69, 18.18, 0.08, shade)
    panel(f, x - 0.51, 15.21, 1.02, 2.97, 0.091, glass, 9.375)
    for (const y of [16.12, 17.52]) panel(f, x - 0.51, y, 1.02, 0.077, 0.12, iron)
    box(x - 0.71, 14.94, -0.11, x + 0.71, 15.18, 0.24, cap)
    const pt = (i, r, z) => [x + r * Math.cos(i * Math.PI / 11), 18.18 + r * Math.sin(i * Math.PI / 11), z]
    for (let i = 0; i < 11; i++) {
      face([pt(i, 0.54, 0.091), pt(i + 1, 0.54, 0.091), [x, 18.18, 0.091]], glass, 9.375)
      face([pt(i, 0.54, 0.15), pt(i + 1, 0.54, 0.15), pt(i + 1, 0.99, 0.15), pt(i, 0.99, 0.15)], i % 2 ? stone : cap)
    }
  }
  box(-4.45, 20.5, -1.42, 4.45, 21.26, 0.24, shade)
  box(-4.45, 21.26, -1.42, 4.45, 21.52, 0.34, cap)
  face([[-5.8, 21.51, 0], [5.8, 21.51, 0], [0, 29.12, 0]], 0x997868)
  for (const s of [-1, 1]) {
    const x = s * 5.8
    face([[x, 21.51, 0], [x, 21.51, -13], [x, 17, -13], [x, 17, 0]], brick)
    face([[0, 29.12, 0], [x, 21.51, 0], [x, 21.51, -13], [0, 29.12, -13]], roof)
    face([[0, 29.12, 0.21], [x, 21.51, 0.21], [x - s * 0.64, 21.51, 0.21], [0, 28.26, 0.21]], shade)
    const q = s * 4.32
    box(q - 0.49, 18.53, -0.61, q + 0.49, 24.48, 0.43, stone)
    for (const y of [21.4, 23.95]) box(q - 0.62, y, -0.72, q + 0.62, y + 0.29, 0.58, shade)
    box(q - 0.4, 24.48, -0.42, q + 0.4, 25.02, 0.35, rust)
  }
  box(-0.29, 28.83, -0.31, 0.29, 29.5, 0.28, shade)
}

// Piecewise sections across the drill hall. The outer slopes are much
// steeper than the inner pair. The high lantern ends before the rear hip.
function hall(f) {
  const { box, face } = f
  const sections = [
    [-28.44, 12.06], [-20.38, 18.84], [-20.31, 20.46], [-3.5, 28.4],
    [-3.42, 29.96], [2.45, 32.03], [8.27, 29.96], [8.35, 28.5],
    [25.31, 20.5], [25.39, 18.69], [33.14, 12.31],
  ]
  const rows = [[4, 23.5], [20, 33.2], [26, 32], [42, 32.03], [108, 32.03], [112, 28.52], [127, 20.65], [134.59, 12.36]]
  function point(i, j) {
    const [x, y] = sections[i], [d, limit] = rows[j]
    if (j < 3) {
      const edge = Math.max(-25.8, Math.min(30.3, x))
      const depth = j === 0 && x > 8 ? 1.64 + (edge - 8) * 0.302 : d
      const shoulder = i === 0 || i === 10
      const h = shoulder ? 16.32 : y + (j === 1 ? 2.12 : 1.03)
      return [edge, Math.min(j === 0 && x > 8 ? 18.25 : limit, h), -depth]
    }
    return [x, Math.min(limit, y), -d]
  }
  function wall(a, b) {
    face([a, b, [b[0], -1.2, b[2]], [a[0], -1.2, a[2]]], brick)
  }
  for (let j = 1; j < rows.length; j++) {
    for (let i = 1; i < sections.length; i++) {
      const a = point(i - 1, j - 1), b = point(i, j - 1), c = point(i, j), q = point(i - 1, j)
      face([a, b, c, q], roof, 0, i <= 5 ? 0.93 : 1.09)
      if (j === 1 || j === rows.length - 1) wall(...(j === 1 ? [a, b] : [q, c]))
      if (i === 1) wall(a, q)
      if (i === sections.length - 1) wall(b, c)
    }
  }
  box(-25.76, -1.2, -5, -3.55, 17.92, 4.37, brick)
  box(-25.77, -1.23, -5.03, -3.55, 5.97, 4.45, stone)
}

export function draw(batch, spec) {
  const [a, b] = spec.ring, f = rowFrame(batch, a, b, -0.68)
  hall(f)
  tower(f, -21.66, 6.58, 5.22, 41.85, 'keep')
  tower(f, -15.47, 4.54, 1.49, 24, 'turret')
  const u = (b[0] - a[0]) / f.length, v = (b[1] - a[1]) / f.length
  const at = (x, d) => [a[0] + u * x + v * d, a[1] + v * x - u * d]
  const g = rowFrame(batch, at(3.85, -1), at(3.85 + Math.cos(0.385), -1 + Math.sin(0.385)), -0.68)
  gate(g)
}
