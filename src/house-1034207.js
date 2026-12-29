import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// Only the ground part. The map supplies the upper steps and the west wing.
const stone = 0xc9c4b9, joint = 0xa9a398, sill = 0xdfdcd4, reveal = 0x827e78
const steel = 0x9fa4a4, dark = 0x41474c, voidColor = 0x272f38
const axes = [2.723, 6.301, 9.879, 13.457, 17.035, 20.613]
// [bottom, top, width], metres above the sidewalk
const rows = [
  [4.465, 7.02, 1.66], [8.921, 11.59, 1.71], [13.519, 15.92, 3.01],
  [17.942, 19.81, 1.48], [21.214, 23.04, 1.46], [24.486, 26.26, 1.46],
  [27.773, 29.55, 1.46], [30.937, 32.68, 1.46],
]

function panel({ face }, l, b, r, t, z, color, kind = 0) {
  face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], color, kind)
}

// Three narrow pivoted leaves read edge-on against the dark rooms in 2008.
function pivot({ face }, x, y, h, a) {
  const p = (u, v) => [x + u * a, v, -0.07 + u * 0.63]
  function patch(l, b, r, t, tint, kind = 0) {
    face([p(l, b), p(r, b), p(r, t), p(l, t)], tint, kind)
  }
  patch(-1, y, -0.91, h, sill)
  patch(0.91, y, 1, h, sill)
  patch(-0.91, y, 0.91, y + 0.07, steel)
  patch(-0.91, h - 0.07, 0.91, h, steel)
  patch(-0.91, y + 0.07, 0.91, h - 0.07, 0x738592, 9.375)
}

function opening(f, i, j, l, r, b, t) {
  const { face, box } = f
  const open = i === 3 && j < 3
  const z = open ? -0.82 : i < 3 ? -0.24 : -0.18
  // Continuous head, side and sill returns to the backing plane.
  for (const x of [l, r]) face([[x, b, 0], [x, t, 0], [x, t, z], [x, b, z]], reveal)
  for (const h of [b, t]) face([[l, h, 0], [r, h, 0], [r, h, z], [l, h, z]], h === b ? sill : dark)
  panel(f, l, b, r, t, z, open ? voidColor : i < 2 ? 0x383e43 : i < 4 ? 0x58636a : 0x8a9395, open ? 0 : 9.375)
  box(l - 0.06, b - 0.068, -0.08, r + 0.06, b, 0.086, sill)
  box(l - 0.13, t, -0.064, r + 0.13, t + 0.046, 0.052, joint)
  const frame = open ? -0.15 : z + 0.01
  for (const x of [l, r - 0.066]) box(x, b, frame, x + 0.066, t, frame + 0.074, steel)
  for (const y of [b, t - 0.065]) box(l, y, frame, r, y + 0.065, frame + 0.07, steel)
  if (open) {
    pivot(f, (l + r) / 2, b + 0.05, t - 0.05, [0.28, 0.08, 0.14][j])
  } else if (i === 2) {
    for (const x of [l + 0.54, r - 0.61]) box(x, b, z, x + 0.07, t, z + 0.113, sill)
    for (const x of [l, r - 0.58]) box(x, b + 1.38, z, x + 0.58, b + 1.423, z + 0.06, steel)
  } else {
    const bar = b + (i < 2 ? 0.43 : 0.36)
    box(l, bar, z, r, bar + 0.052, z + 0.09, steel)
    if (i >= 4) {
      for (const x of [l + 0.28, r - 0.31]) panel(f, x, b, x + 0.03, t, z + 0.034, steel)
      for (let y = t - 0.18; y > b + 0.58; y -= 0.14)
        panel(f, l + 0.07, y, r - 0.07, y + 0.031, z + 0.022, 0xb5b5ae)
    }
    if (i === 0) panel(f, l + 0.07, t - 0.64, r - 0.07, t - 0.07, z + 0.044, 0x817d70)
  }
}

function facade(f, fit) {
  const { box, length: w } = f
  let y = -1.4
  for (const [i, [b, t, span]] of rows.entries()) {
    panel(f, 0, y, w, b, 0, stone)
    panel(f, 0, b - 0.29, w, b - 0.267, 0.012, joint)
    let edge = 0
    for (const [j, x] of axes.entries()) {
      const l = x - span / 2, r = x + span / 2
      panel(f, edge, b, l, t, 0, stone)
      opening(f, i, j, l, r, b, t)
      edge = r
    }
    panel(f, edge, b, w, t, 0, stone)
    y = t
  }
  panel(f, 0, y, w, fit.lip, 0, stone)
  for (const x of axes) {
    for (const dx of [-1.79, -1.07, 1.07]) {
      const u = x + dx
      if (dx === -1.79) panel(f, u, 0, u + 0.019, fit.lip, 0.017, joint)
      else {
        panel(f, u, 0, u + 0.019, 13.06, 0.017, joint)
        panel(f, u, 16.15, u + 0.019, fit.lip, 0.017, joint)
      }
    }
  }
  box(0, 13, -0.04, w, 13.14, 0.12, joint)
  box(0, 13.14, -0.06, w, 13.26, 0.24, sill)
  box(0, 3.68, -0.03, w, 3.73, 0.064, joint)
  // The photo stops at the canopy. No inferred doors, emblems or tenant panels.
  box(8.96, fit.canopy - 0.36, 0, 15.16, fit.canopy, 3.61, dark)
  box(8.93, fit.canopy - 0.056, 0, 15.19, fit.canopy + 0.02, 3.64, steel)
  for (const x of [9.07, 11.06, 13.05, 15.04]) box(x, fit.canopy - 0.32, 3.61, x + 0.039, fit.canopy, 3.63, reveal)
}

export function draw(batch, { ring, fit }) {
  const [a, b, c, d] = ring
  const f = rowFrame(batch, a, b, -0.68)
  const { box, face, length: w } = f
  const u = TILE / 4096
  function rear([x, z]) {
    const X = (x - a[0]) * u, Z = (z - a[1]) * u
    const dx = (b[0] - a[0]) * u / w, dz = (b[1] - a[1]) * u / w
    return [X * dx + Z * dz, Z * dx - X * dz]
  }
  const back = [rear(d), rear(c)]
  const [left, right] = back.map(([x, z], i) => [i * w + (x - i * w) * (-3 / z), -3])
  const pt = ([x, z], h) => [x, h, z]
  const wall = (p, q, h, y = -1.4) => face([pt(p, y), pt(q, y), pt(q, h), pt(p, h)], stone, 0, 0.88)
  const roof = (ring, h) => face(ring.map(p => pt(p, h)), 0x99968d, 5)
  // Keep contact with the generated 35 m minimum-height stack, not the full
  // measured height of its roof. Expose only the two short terrace shoulders.
  const H = fit.join, D = fit.deck
  roof([left, right, back[1], back[0]], H)
  wall(left, back[0], H)
  wall(back[0], back[1], H)
  wall(back[1], right, H)
  for (const [side, corner, x, edge] of [[0, left, 5.28, 0], [w, right, 17.98, w - 0.18]]) {
    wall([side, 0], corner, D)
    wall(corner, [x, -3], H, D)
    wall([x, -3], [x, 0], H, D)
    roof([[side, 0], [x, 0], [x, -3], corner], D)
    box(edge, D, -2.99, edge + 0.16, fit.lip, -0.01, stone)
    box(Math.min(x, side), D, -0.2, Math.max(x, side), fit.lip, -0.004, stone)
  }
  roof([[5.28, 0], [17.98, 0], [17.98, -3], [5.28, -3]], H)
  panel(f, 5.28, fit.lip, 17.98, H, 0, stone)
  facade(f, fit)
}
