import { rowFrame } from './row-frame.js'

// Litchfield Villa. The short, low wing to the right defines x = 0;
// positive z looks out across the lawn. See the surveyed depth sections.
const brick = 0xa16347, shade = 0x814d38, joint = 0x644639, stone = 0xdcc7a7
const sill = 0xb59e82, light = 0xefe0c1, pane = 0x445260, iron = 0x434644, slate = 0x777674

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function arc(f, x, y, h, w, z, door = false) {
  const r = w / 2, t = h - r, a = x - r, b = x + r, lip = door ? 0.26 : 0.09
  const color = door ? stone : sill
  for (const l of [a - lip, b]) f.box(l, y, z - 0.05, l + lip, t, z + 0.149, color)
  panel(f, a, y, b, t, z + 0.033, pane, 9.375)
  const p = (i, rad, d) => [x + rad * Math.cos(i * Math.PI / 12), t + rad * Math.sin(i * Math.PI / 12), z + d]
  for (let i = 0; i < 12; i++) {
    f.face([[x, t, z + 0.033], p(i, r, 0.033), p(i + 1, r, 0.033)], pane, 9.375)
    for (const [a, b, d, c] of [[r - 0.045, r, 0.083, stone], [r, r + lip, 0.15, color], [r + lip, r + lip + 0.065, 0.17, door ? light : shade]])
      f.face([p(i, a, d), p(i, b, d), p(i + 1, b, d), p(i + 1, a, d)], c)
    f.face([p(i, r, 0.03), p(i + 1, r, 0.03), p(i + 1, r, 0.15), p(i, r, 0.15)], joint)
    if (door && i > 0 && i % 2 === 0)
      f.face([[x, t, z + 0.061], p(i, r, 0.061), p(i + 0.15, r, 0.061)], iron)
  }
  f.box(a - lip - 0.07, y - 0.103, z - 0.052, b + lip + 0.07, y, z + 0.25, light)
  for (const l of [a, b - 0.045]) panel(f, l, y, l + 0.045, t, z + 0.085, stone)
  const bar = door ? t : y + 0.4 * (h - y)
  panel(f, a, bar - 0.035, b, bar + 0.035, z + 0.09, stone)
  if (!door) return
  f.box(x - 0.21, h - 0.1, z, x + 0.21, h + 0.48, z + 0.256, light)
  f.box(a + 0.04, y, z + 0.04, b - 0.04, t - 0.06, z + 0.087, joint)
  for (const u of [x - 0.37, x + 0.37]) {
    panel(f, u - 0.3, y + 0.8, u + 0.3, t - 0.23, z + 0.101, pane, 9.375)
    panel(f, u - 0.29, y + 0.17, u + 0.29, y + 0.65, z + 0.11, shade)
  }
}

function course(f, l, r, z, top, count) {
  for (const [h, d, color] of [[-0.73, 0.15, stone], [-0.61, 0.2, joint], [-0.25, 0.44, sill], [-0.14, 0.51, light]])
    f.box(l, top + h, z - 0.04, r, top + h + 0.108, z + d, color)
  for (let i = 0; i < count; i++) {
    const x = l + (i + 0.5) * (r - l) / count
    f.box(x - 0.089, top - 0.52, z, x + 0.089, top - 0.23, z + 0.355, stone)
  }
}

function rail(f, l, r, y, h, z, count, color) {
  for (const t of [y, h]) f.box(l, t, z - 0.135, r, t + 0.094, z + 0.136, color)
  for (let i = 0; i <= count; i++) {
    const u = l + (r - l) * i / count, w = i % count === 0 ? 0.1 : 0.052
    f.box(u - w, y, z - w, u + w, h, z + w, color)
    f.box(u - 1.35 * w, y + 0.15, z - 1.35 * w, u + 1.35 * w, y + 0.3, z + 1.35 * w, color)
  }
}

// A polygon of radii in the vertical section, revolved about a vertical axis.
function turn(f, x, z, n, profile) {
  const p = (i, [r, y]) => [x + r * Math.sin(i * 2 * Math.PI / n), y, z + r * Math.cos(i * 2 * Math.PI / n)]
  for (let j = 1; j < profile.length; j++) {
    const a = profile[j - 1], b = profile[j]
    for (let i = 0; i < n; i++) {
      const q = [p(i, a), p(i + 1, a), p(i + 1, b)]
      if (b[0]) q.push(p(i, b))
      f.face(q, b[2], 0, 0.92 + 0.08 * Math.cos(i * 2 * Math.PI / n))
    }
  }
}

function turret(f, x, z) {
  turn(f, x, z, 24, [[1.63, -0.3], [1.63, 12.21, brick], [1.81, 12.33, sill], [1.85, 12.61, joint],
    [2.14, 12.71, stone], [2.14, 12.86, iron], [0.12, 13.86, slate], [0.17, 14.04, iron], [0, 14.22, iron]])
}

function ridge(f, l, r, front, rear, eave, high, across = false) {
  f.box(l, -0.3, rear, r, eave, front, brick)
  const a = [l, eave, front], b = [r, eave, front], c = [r, eave, rear], d = [l, eave, rear]
  const mid = (l + r) / 2, t = (front + rear) / 2
  const p = across ? [mid, high, front - 4] : [l, high, t]
  const q = across ? [mid, high, rear + 4] : [r, high, t]
  if (across) {
    f.face([a, b, p], slate)
    f.face([b, c, q, p], iron)
    f.face([c, d, q], slate)
    f.face([d, a, p, q], iron)
  } else {
    f.face([a, b, q, p], slate)
    f.face([c, d, p, q], iron)
    f.face([b, c, q], brick)
    f.face([d, a, p], brick)
  }
}

function tower(f) {
  f.box(-11.96, -0.34, -4.57, -7.23, 18.62, 0.6, brick)
  f.box(-12.48, 18.595, -4.96, -6.75, 18.74, 1.025, stone)
  course(f, -12.48, -6.75, 0.6, 18.74, 16)
  for (const l of [-11.91, -8.13]) f.box(l, 18.74, -4.52, l + 0.86, 19.72, 0.57, stone)
  f.box(-11.05, 18.74, -4.52, -8.13, 19.65, -4.21, sill)
  rail(f, -11.12, -8.03, 18.74, 19.63, 0.41, 8, light)
  for (const x of [-10.65, -9.55, -8.45]) arc(f, x, 15.45, 17.38, 0.76, 0.6)
  arc(f, -9.55, 11.31, 13.2, 0.74, 0.6)
  arc(f, -9.55, 6.96, 8.86, 0.74, 0.6)
  f.box(-11.14, 18.72, -4.3, -8.09, 19.14, 0.15, slate)
  arc(f, -9.55, 1.23, 5.04, 1.78, 0.6, true)
  // Hedge hides the stair: returns rise from 0.15 m to a ~1.1 m landing.
  f.box(-10.85, -0.09, 0.52, -8.25, 1.12, 2.39, sill)
  for (let i = 0; i < 7; i++) {
    const z = 2.39 + 0.376 * i
    f.box(-10.85, -0.09, z, -8.25, 0.98 - i * 0.14, z + 0.376, stone)
  }
}

function gallery(f) {
  const plan = [[-6.35, 2.25], [-1.45, 2.25], [0.23, 0.21], [0.23, -4.3],
    [-1.48, -6.02], [-6.35, -6.02], [-8.02, -4.3], [-8.02, 0.21]]
  // Open balustrade on the front; solid panels on the returns.
  const band = (i, y, s) => {
    const [x, z] = plan[i % 8]
    return [(x + 3.9) * s - 3.9, y, (z + 1.9) * s - 1.9]
  }
  for (let i = 0; i < 8; i++) {
    const edge = (y, s, h, t, color) =>
      f.face([band(i, y, s), band(i + 1, y, s), band(i + 1, h, t), band(i, h, t)], color)
    edge(-0.34, 1, 14.14, 1, i % 2 ? shade : brick)
    edge(14.14, 1, 14.4, 1.125, joint)
    edge(14.4, 1.125, 14.61, 1.125, light)
    edge(14.61, 1.125, 14.61, 1, sill)
    if (i) {
      edge(14.61, 1, 15.63, 1, brick)
      edge(15.63, 1, 15.76, 1, light)
    }
    f.face([band(i, 14.61, 1), band(i + 1, 14.61, 1), [-3.9, 14.61, -1.9]], iron)
  }
  course(f, -6.42, -1.37, 2.25, 14.56, 12)
  rail(f, -5.65, -2.11, 14.61, 15.65, 2.15, 9, light)
  for (const x of [-6.35, -2.13]) f.box(x, 14.61, 1.96, x + 0.68, 15.74, 2.25, brick)
  for (const x of [-4.61, -3.25]) {
    arc(f, x, 7.09, 8.93, 0.83, 2.25)
    arc(f, x, 11.03, 12.96, 0.83, 2.25)
  }
  f.box(-5.52, 10.68, 2.22, -2.34, 10.98, 3.1, stone)
  rail(f, -5.37, -2.49, 10.98, 11.52, 2.95, 10, light)
  for (const x of [-5.16, -3.93, -2.7]) f.box(x - 0.15, 10.31, 2.24, x + 0.15, 10.71, 2.91, sill)

  // Bow beneath the paired lights. Three panes on separate tangents.
  const span = (i, y, s = 1) => [-3.93 + s * 1.86 * Math.sin(i * 0.48), y, 1.76 + s * 1.86 * Math.cos(i * 0.48)]
  for (let i = -2.5; i < 2; i++) {
    const strip = (a, b, y, h, s, c, kind) =>
      f.face([span(a, y, s), span(b, y, s), span(b, h, s), span(a, h, s)], c, kind)
    strip(i, i + 1, -0.28, 5.58, 1, stone)
    strip(i + 0.14, i + 0.86, 2.08, 5.12, 1.026, pane, 9.375)
    strip(i + 0.14, i + 0.86, 3.73, 3.81, 1.03, sill)
    strip(i, i + 1, 5.54, 5.84, 1.075, iron)
    strip(i, i + 1, 6.67, 6.76, 1.075, iron)
    for (let j = 0; j < 4; j++) strip(i + j / 4, i + j / 4 + 0.05, 5.83, 6.68, 1.075, iron)
    f.face([span(i, 5.84, 1.075), span(i + 1, 5.84, 1.075), [-3.93, 5.84, 1.76]], slate)
  }
}

function lowWing(f) {
  f.box(0, -0.32, -14.82, 10.16, 6.1, 0, stone)
  f.box(-0.09, 5.74, -14.95, 10.39, 6.14, 0.31, sill)
  course(f, 0, 10.31, 0, 6.16, 22)
  for (const x of [0.86, 3.28, 6.02]) {
    panel(f, x - 0.51, 1.92, x + 0.51, 4.34, 0.036, pane, 9.375)
    for (const a of [-0.17, 0.17]) panel(f, x + a - 0.018, 1.92, x + a + 0.018, 4.34, 0.064, light)
    for (const y of [2.44, 2.92, 3.43, 3.91]) panel(f, x - 0.51, y, x + 0.51, y + 0.046, 0.075, light)
    f.box(x - 0.63, 4.34, -0.02, x + 0.63, 4.47, 0.17, light)
  }
  for (const x of [2.02, 4.63, 7.44]) f.box(x - 0.14, 0, -0.04, x + 0.14, 5.55, 0.125, light)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -1.78)
  // Slopes and extents estimated separately for each arm of the cross roof.
  ridge(f, -19.48, 0.05, -0.66, -15.51, 10.74, 12.99)
  ridge(f, -0.12, 7.43, -3.21, -11.98, 10.81, 13.08)
  ridge(f, -23.01, -19.42, -5.15, -12.06, 10.79, 12.95)
  ridge(f, 6.16, 14.74, -21.77, -39.28, 9.06, 11.02, true)
  f.box(7.23, -0.28, -21.91, 10.43, 6.08, -14.77, stone)
  f.box(-7.5, -0.29, -17.38, 0.29, 10.69, -15.24, brick)
  f.box(-4.93, 11.24, -14.4, -2.21, 14.59, -11.81, slate)
  turret(f, -19.07, -1.04)
  turret(f, -18.91, -15.21)
  arc(f, -19.07, 6.82, 8.5, 0.57, 0.59)
  arc(f, -19.07, 9.98, 11.88, 0.57, 0.59)
  course(f, -17.73, -11.87, -0.66, 10.76, 12)
  for (const x of [-15.68, -13.36]) {
    arc(f, x, 6.48, 8.92, 0.77, -0.66)
    arc(f, x, 1.78, 4.32, 0.77, -0.66)
  }
  course(f, -0.14, 7.57, -3.21, 10.82, 16)
  arc(f, 1.82, 6.89, 9.24, 0.79, -3.21)
  lowWing(f)
  tower(f)
  gallery(f)
}
