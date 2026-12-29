import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const brick = 0xc78372, ash = 0xe9d8b9, buff = 0xb59c80, stone = 0xd1bc9d
const shade = 0x54473e, oak = 0x503427, steel = 0x30353c, pane = 0x475e6b

function shell({ face, box, length: w }, ring, { roof }) {
  const [a, b] = ring, scale = TILE / 4096
  const u = (b[0] - a[0]) * scale / w, v = (b[1] - a[1]) * scale / w
  const plan = ring.map(([x, z]) => {
    const l = (x - a[0]) * scale, r = (z - a[1]) * scale
    return [u * l + v * r, v * l - u * r]
  })
  const side = (i, d) => plan[i][0] + (plan[i === 0 ? 9 : 2][0] - plan[i][0]) * d / plan[i === 0 ? 9 : 2][1]
  const wall = (p, q, y = -0.52) => face([p, q, [q[0], y, q[2]], [p[0], y, p[2]]], 0xa57560)
  // The shallow front slope changes twice before it joins the flat deck.
  const section = [[0, 15.6], [1.25, 18.45], [2.47, 21.8], [3.55, 21.15], [7.7, roof]]
  for (let i = 1; i < section.length; i++) {
    const [d, y] = section[i - 1], [e, t] = section[i]
    const p = [side(0, d), y, -d], q = [side(1, d), y, -d]
    const r = [side(1, e), t, -e], s = [side(0, e), t, -e]
    face([p, q, r, s], i < 3 ? 0x525769 : 0x8e847d, 5)
    wall(p, s)
    wall(q, r)
  }
  const cover = (outline, y, open) => {
    const pts = outline.map(([x, d]) => [x, y, -d])
    const idx = earcut(outline.flat())
    for (let j = 0; j < idx.length; j += 3) face(idx.slice(j, j + 3).map(i => pts[i]), 0x8d8174, 5)
    for (let i = 1; i < pts.length; i++) {
      if (i === open) wall(pts[i - 1], pts[i], 19.01)
      else wall(pts[i - 1], pts[i])
    }
  }
  const step = [plan[3][0] + (plan[4][0] - plan[3][0]) * (23.831 - plan[3][1]) / (plan[4][1] - plan[3][1]), 23.831]
  cover([[side(1, 7.7), 7.7], plan[2], plan[3], step, ...plan.slice(6), [side(0, 7.7), 7.7]], roof, 4)
  cover([step, plan[4], plan[5], plan[6]], 19.01)
  box(0.02, 20.95, -15.62, 3.53, 24, -8.2, 0x98705e)
  for (const [y, z] of [[15.63, 0.24], [18.47, -1.09], [21.8, -2.31]])
    box(0, y - 0.09, z - 0.29, w - 0.09, y + 0.07, z, 0x527870)
}

// Leave an actual opening in the front skin. Connect a shallow pointed
// archivolt to the recess with a darker soffit and alternating voussoirs.
function arch({ face }, x, r, spring, rise, top, thickness, z, back, color) {
  const point = (i, dr, depth) => {
    const a = (i - 10) * Math.PI / 20
    return [x + (r + dr) * Math.sin(a), spring + (rise + dr) * (Math.cos(a) - 0.16 * Math.abs(Math.sin(2 * a))), depth]
  }
  for (let i = 0; i < 20; i++) {
    const p = point(i, 0, z), q = point(i + 1, 0, z)
    const a = point(i, 0, back), b = point(i + 1, 0, back)
    face([a, b, [x, spring, back]], color)
    face([a, b, q, p], buff)
    face([p, q, point(i + 1, thickness, z), point(i, thickness, z)], i % 3 ? ash : stone)
    if (top) face([[p[0], p[1], 0], [q[0], q[1], 0], [q[0], top, 0], [p[0], top, 0]], brick)
  }
}

function sash(f, x, y, r, top, bar, rise = 0) {
  const { box } = f
  box(x - r, y, -0.47, x + r, top, -0.26, pane, 9.375)
  for (const s of [-1, 1]) {
    const a = x + s * r
    box(a - 0.065, y, -0.35, a + 0.065, top, 0.075, stone)
  }
  for (const h of [bar, top]) box(x - r, h - 0.065, -0.29, x + r, h + 0.048, -0.094, steel)
  box(x - r - 0.17, y - 0.12, -0.36, x + r + 0.17, y + 0.04, 0.185, ash)
  if (rise) arch(f, x, r, top, rise, 11.86, 0.18, 0.08, -0.26, pane)
}

function west(f, left) {
  const { box } = f
  const brickwork = (l, r, y, t) => box(l, y, -0.53, r, t, 0, brick)
  for (const [l, r] of [[0, 1.14], [2.86, 4.8], [6.52, 8.18]]) brickwork(l, r, 6, 15.6)
  for (const x of left) brickwork(x - 0.86, x + 0.86, 11.86, 12)
  for (const x of left) {
    sash(f, x, 6, 0.86, 9.1, 7.45, 1.14)
    sash(f, x, 12, 0.86, 15.49, 14.23)
    box(x - 0.03, 14.23, -0.29, x + 0.03, 15.5, -0.119, steel)
    box(x + 0.2, 12.04, -0.25, x + 0.75, 12.48, 0.138, stone)
    for (let i = 0; i < 4; i++) box(x + 0.26, 12.1 + i * 0.08, 0.13, x + 0.69, 12.14 + i * 0.08, 0.155, steel)
    // Slate behind the stepped dormers; the cap returns rise just past 20 m.
    for (const s of [-1, 1]) {
      const a = x + s * 0.96
      box(a - 0.25, 15.57, -2, a + 0.25, 18.86, 0.02, brick)
      box(a - 0.115, 15.57, -0.2, a + 0.115, 18.9, 0.112, ash)
    }
    box(x - 1.06, 18.75, -1.87, x + 1.06, 19.12, 0.08, ash)
    box(x - 0.77, 19.11, -1.92, x + 0.77, 19.63, 0, brick)
    box(x - 0.37, 19.63, -2.1, x + 0.37, 20.24, 0.041, ash)
    box(x - 0.25, 19.69, 0.034, x + 0.25, 20.1, 0.055, buff)
    sash(f, x, 15.88, 0.69, 18.76, 17.94)
  }
  for (const [h, d] of [[15.37, 0.28], [15.59, 0.48], [15.78, 0.26]]) box(0, h - 0.13, -0.38, 8.28, h, d, ash)
  for (let i = 0; i < 24; i++) box(i * 0.34, 15.12, -0.03, i * 0.34 + 0.17, 15.26, 0.19, stone)
}

function east(f, x) {
  const { box, face, length: w } = f
  box(8.18, 6, -0.55, x - 2.15, 15.72, 0, brick)
  box(x + 2.15, 6, -0.55, w, 15.72, 0, brick)
  box(x - 2.15, 6, -0.47, x + 2.15, 13.82, -0.36, pane, 9.375)
  arch(f, x, 2.15, 13.82, 1.39, 15.72, 0.31, 0.12, -0.36, pane)
  for (const s of [-1, 1]) {
    const a = x + s * 2.28
    box(a - 0.155, 6, -0.42, a + 0.155, 13.84, 0.12, ash)
    const m = x + s * 0.718
    box(m - 0.079, 6, -0.38, m + 0.079, 14.83, -0.105, stone)
    box(m - 0.041, 6, -0.11, m + 0.041, 14.85, -0.072, ash)
  }
  // Six cusps around the three lights, flanking the solid spandrel.
  for (let i = -1; i <= 1; i++) {
    const a = x + i * 1.436
    for (const [h, rise] of [[8.05, 0.66], [13.21, 0.45]])
      arch(f, a, 0.622, h, rise, 0, 0.083, -0.122, -0.31, pane)
    for (const y of [7.32, 9.44, 12.42]) box(a - 0.65, y, -0.36, a + 0.65, y + 0.05, -0.26, steel)
    box(a - 0.041, 8.77, -0.36, a + 0.041, 10.38, -0.178, stone)
    box(a - 0.04, 13.68, -0.36, a + 0.04, i ? 14.4 : 14.97, -0.19, stone)
    box(a - 0.59, 10.52, -0.31, a + 0.59, 11.36, -0.13, buff)
  }
  for (const y of [8.73, 10.39, 11.38, 13.65]) box(x - 2.16, y, -0.38, x + 2.16, y + 0.12, -0.12, ash)
  box(x - 0.09, 10.28, -0.21, x + 0.09, 11.57, 0.034, ash)
  box(x - 0.35, 11.07, -0.19, x + 0.35, 11.22, 0.04, ash)

  // Raised upper bay: three lights, scroll shoulders and a small lancet.
  box(8.18, 15.72, -1.83, 14.54, 16.26, 0, brick)
  for (const a of [x - 1.14, x, x + 1.14]) sash(f, a, 16.26, 0.546, 19.21, 18.37)
  box(x - 1.83, 19.19, -1.62, x + 1.83, 19.54, 0.052, ash)
  for (const s of [-1, 1]) {
    const a = x + 2.41 * s
    box(a - 0.77, 16.26, -1.54, a + 0.77, 19.2, 0, brick)
    const shape = [[3.18, 19.2], [2.87, 19.31], [2.61, 19.5], [2.43, 19.85], [2.34, 20.32], [2.3, 20.82], [1.83, 20.82], [0, 24.13]]
    for (let j = 1; j < shape.length; j++) {
      const pt = (i, h, z) => [x + s * shape[i][0], shape[i][1] + h, z]
      const p = pt(j - 1, 0, 0), q = pt(j, 0, 0)
      face([p, q, [x, 19.2, 0]], brick)
      face([pt(j - 1, 0, 0.08), pt(j, 0, 0.08), pt(j, -0.164, 0.08), pt(j - 1, -0.164, 0.08)], ash)
      face([pt(j - 1, 0, 0.08), pt(j, 0, 0.08), pt(j, 0, -1.58), pt(j - 1, 0, -1.58)], stone)
      face([pt(j - 1, 0, -1.58), pt(j, 0, -1.58), [x, 19.2, -1.58]], brick)
    }
  }
  box(x - 0.345, 19.9, -0.1, x + 0.345, 21.28, 0.032, steel)
  arch(f, x, 0.345, 21.28, 0.63, 0, 0.12, 0.142, 0.032, steel)
  box(x - 0.5, 19.85, 0, x + 0.5, 20, 0.155, ash)
  box(x - 0.097, 24, -0.19, x + 0.097, 25.06, 0.05, stone)
  box(x - 0.39, 24.53, -0.18, x + 0.39, 24.69, 0.06, stone)
  for (const [l, h] of [[0, 25.05], [-0.39, 24.61], [0.39, 24.61]])
    box(x + l - 0.125, h - 0.119, -0.22, x + l + 0.125, h + 0.119, 0.089, ash)
}

function entrance(f) {
  const { box, length: w } = f
  for (const [l, r] of [[0, 0.54], [3.2, 4.9], [6.6, 8.99], [13.48, w]]) {
    box(l, -0.52, -0.55, r, 6, 0, brick)
    box(l, -0.53, -0.32, r, 1.68, 0.061, stone)
    for (const h of [1.73, 2.69, 3.65, 4.61, 5.57]) box(l, h, -0.08, r, h + 0.32, 0.034, stone)
  }
  for (let i = 0; i < 22; i++) for (const x of [0, w - 0.38])
    box(x, 6 + 0.434 * i, -0.09, x + (i % 2 ? 0.32 : 0.38), 6.428 + 0.434 * i, 0.04, ash)
  box(4.9, 4.7, -0.55, 6.6, 6, 0, brick)
  sash(f, 5.75, 1.25, 0.85, 4.7, 3.69)
  for (let j = 0; j < 3; j++) sash(f, 9.74 + j * 1.49, 1.12, 0.74, 4.66, 3.66)
  box(8.89, 4.65, -0.55, 13.55, 5.83, 0.19, buff)
  box(8.99, 4.8, 0.172, 13.45, 5.74, 0.235, shade)
  box(9.58, 4.91, 0.21, 12.86, 5.65, 0.28, stone)
  for (const x of [9.26, 13.15]) for (const y of [5, 5.45])
    box(x - 0.14, y - 0.1, 0.2, x + 0.14, y + 0.13, 0.32, ash)
  box(0, 5.78, -0.57, w, 5.92, 0.22, buff)
  box(0, 5.92, -0.48, w, 6.02, 0.32, ash)
  // The entry is offset from the large screen, beneath the far-left sash.
  arch(f, 1.87, 1.33, 3.94, 1.2, 5.79, 0.22, 0.167, -0.45, oak)
  for (const x of [0.48, 3.26]) box(x - 0.116, 0, -0.48, x + 0.116, 4, 0.172, ash)
  box(0.53, 1.09, -0.51, 3.21, 3.95, -0.45, oak)
  for (let i = 0; i < 8; i++) {
    const x = 0.63 + 0.317 * i
    box(x, 1.21, -0.47, x + 0.277, 3.88, -0.417, i % 2 ? 0x613e32 : 0x654132)
  }
  for (const x of [1.76, 1.97]) box(x - 0.026, 2, -0.43, x + 0.026, 2.36, -0.332, buff)
  for (let i = 0; i < 7; i++) box(0.41, -0.45, i ? 0.5 + i * 0.265 : -0.53, 3.32, (7 - i) * 0.16, 0.765 + i * 0.265, 0x897c70)
  for (const x of [0.25, 3.48]) {
    box(x - 0.24, -0.5, 0.02, x + 0.24, 1.3, 2.14, buff)
    box(x - 0.26, 1.28, 0, x + 0.26, 1.42, 2.17, ash)
  }
  box(3.48, 2, 0, 4.71, 3.76, 0.14, steel)
  box(3.61, 2.14, 0.13, 4.59, 3.6, 0.16, 0xb4babc)
  box(3.72, -0.5, 1.65, w, 0.21, 1.97, shade)
  for (const y of [0.32, 1.17, 1.4]) box(3.72, y, 1.78, w, y + 0.06, 1.86, steel)
  for (let i = 0; i < 74; i++) {
    const x = 3.77 + i * 0.155
    box(x, 0.21, 1.79, x + 0.029, 1.58, 1.84, steel)
    box(x - 0.024, 1.47, 1.77, x + 0.053, 1.53, 1.86, steel)
  }
}

export function draw(batch, { ring, fit }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  shell(f, ring, fit)
  f.box(0, -0.52, -0.82, f.length, 15.6, -0.54, shade)
  west(f, fit.left)
  east(f, fit.axis)
  entrance(f)
}
