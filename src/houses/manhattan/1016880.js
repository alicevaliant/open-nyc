import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'

const stone = 0xd4c9b6, edge = 0xe7decb, joint = 0x837665, relief = 0xb3a691
const sash = 0x363538, recess = 0x493f39

// The upper jambs continue past the floor panels. The backing is inset;
// broad masonry between openings and the narrow central piers stand proud.
function elevation({ face, box, length }, upper, lower, top) {
  function panel(l, y, r, t, z, color, kind = 0) {
    face([[l, y, z], [r, y, z], [r, t, z], [l, t, z]], color, kind)
  }
  function lattice(x, y, h) {
    panel(x - 0.86, y, x + 0.86, y + h, 0.025, joint)
    for (const c of [x - 0.41, x + 0.41]) {
      const m = y + h / 2
      face([[c - 0.39, m, 0.05], [c, y, 0.055], [c + 0.39, m, 0.05], [c, y + h, 0.055]], edge)
      face([[c - 0.2, m, 0.07], [c, y + h * 0.21, 0.07], [c + 0.2, m, 0.07], [c, y + h * 0.79, 0.07]], relief)
    }
  }
  function window(x, y, t, arch, shade) {
    const glass = shade ? 0x797f7d : 0x424751
    const l = x - 0.82, r = x + 0.82
    panel(l, y, r, t, -0.25, sash)
    panel(l + 0.07, y + 0.09, r - 0.07, t - 0.08, -0.21, glass, 9.375)
    panel(l, y + 1.16, r, y + 1.25, -0.15, sash)
    panel(l, y - 0.17, r, y, 0.015, edge)
    if (!arch) return
    // Shallow pitched shoulders and projecting hood over a darker intrados.
    const knots = [-0.82, -0.52, 0, 0.52, 0.82]
    for (let i = 0; i < 4; i++) {
      const point = (j, dy, z) => [x + knots[j], t - (j === 2 ? 0 : j % 2 ? 0.16 : 0.45) + dy, z]
      face([point(i, 0, -0.19), point(i + 1, 0, -0.19), point(i + 1, 0, 0.17), point(i, 0, 0.17)], recess)
      face([point(i, 0, 0.17), point(i + 1, 0, 0.17), point(i + 1, 0.19, 0.17), point(i, 0.19, 0.17)], edge)
    }
    lattice(x, t + 0.18, 0.84)
  }
  function shafts(xs, y, t) {
    let start = 0
    for (const x of xs) {
      box(start, y, -0.34, x - 0.82, t, 0, stone)
      start = x + 0.82
    }
    box(start, y, -0.34, length, t, 0, stone)
    for (const x of xs) {
      panel(x - 0.82, y, x + 0.82, t, -0.32, relief)
      for (const dx of [-0.91, 0.91]) box(x + dx - 0.07, y, 0, x + dx + 0.07, t, 0.085, edge)
    }
  }
  shafts(upper, 23.4, top)
  for (const [i, x] of upper.entries()) {
    for (let row = 0; row < 7; row++) {
      const y = 22.48 + 3.95 * row
      window(x, Math.max(23.56, y), y + (row === 6 ? 3.15 : 2.59), row === 6, (i + 2 * row) % 5 < 2)
      if (row < 6) panel(x - 0.82, y + 2.7, x + 0.82, y + 3.63, -0.105, stone)
    }
    window(x, 50.4, 53.12, false, true)
    lattice(x, 53.16, 1.04)
    window(x, 54.5, 57.84, true, i % 3 !== 1)
    lattice(x, 59, 1.42)
    for (const dx of [-1.02, 1.02]) {
      if (dx > 0 && upper[i + 1] - x < 2.3) continue
      const c = x + dx
      face([[c - 0.16, 59, 0.02], [c + 0.16, 59, 0.02], [c + 0.24, 59.72, 0.6], [c - 0.24, 59.72, 0.6]], joint)
      box(c - 0.24, 59.72, -0.02, c + 0.24, 59.91, 0.6, stone)
    }
  }
  // The wider foreground plinth is not a rendered map part. Keep its
  // paired motif within the nominated shell rather than annex the apron.
  shafts(lower, -1.32, 23.4)
  for (const x of lower) {
    window(x, 0.88, 5.21, false, false)
    window(x, 6.25, 9.86, false, false)
    lattice(x, 10.14, 1.1)
    window(x, 11.61, 14.88, false, true)
    lattice(x, 15.13, 1.11)
    window(x, 16.66, 20.65, true, true)
    lattice(x, 21.82, 1.38)
  }
  for (const y of [0.56, 5.65, 23.34, 50.07]) {
    box(0, y - 0.18, -0.34, length, y, 0.19, joint)
    box(0, y, -0.34, length, y + 0.18, 0.33, edge)
  }
}

export function draw(m, { ring, fit: { grade, roof, parapet } }) {
  const start = m.pos.length / 3
  for (const [x, z] of ring) m.vertex(x * TILE / 4096, grade + roof, z * TILE / 4096, 0xa29787, 1, 5)
  for (const i of earcut(ring.flat())) m.indices.push(start + i)
  const pairs = (n, step, first) => Array.from({ length: n }, (_, i) => first + i * step).flatMap(x => [x - 1.06, x + 1.06])
  for (const [i, a] of ring.entries()) {
    const b = ring[(i + 1) % ring.length], f = rowFrame(m, a, b, grade)
    const w = f.length
    if (i === 0) elevation(f, [3.97, 8.62, 10.72, 12.82, 17.95], pairs(3, 6.65, 4.4), parapet)
    else if (i === 19) elevation(f, [2.1, ...pairs(6, 6.44, 7.5), w - 2.1], pairs(7, 6.36, 4.5), parapet)
    else if (i === 2) elevation(f, [4.3, 6.5], [4.3, 6.5], parapet)
    else {
      const plan = wallPlan(w, grade + roof, 1, 15, 14, 1928, 'loft')
      const v = (p, y, u) => m.vertex(p[0] * TILE / 4096, y, p[1] * TILE / 4096, stone, 0.9, plan.code, u)
      const r = plan.left + plan.bays
      m.quad(v(a, -2, plan.left), v(b, -2, r), v(b, grade + roof, r), v(a, grade + roof, plan.left))
      f.box(0, roof, -0.31, w, parapet, 0, stone)
    }
    f.box(0, parapet, -0.37, w, parapet + 0.1, 0.06, edge)
  }
}
