import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

// Metres from the Mackay Place end of the Shore Road wall, +z toward the road.
function roofFields({ face, box }, outline) {
  const [a, b, c, d, e, f, g, h, i, j, k, l] = outline
  function block(loop, base, top, omit = -1) {
    const pt = ([x, z], y) => [x, y, z]
    for (let n = 0; n < loop.length; n++) {
      const p = loop[n], q = loop[(n + 1) % loop.length]
      if (n === omit) continue
      face([pt(p, base), pt(q, base), pt(q, top), pt(p, top)], brick, 0, n === 0 ? 1 : 0.92)
    }
    const ids = earcut(loop.flat())
    for (let n = 0; n < ids.length; n += 3)
      face(ids.slice(n, n + 3).map(id => pt(loop[id], top)), 0x948f89, 5)
  }
  const at = (p, q, z) => [p[0] + (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]), z]
  const u = at(a, l, -62.4), v = at(f, g, -62.4)
  // The well and back of the site have separate low decks. The classroom wings
  // step outward below their top storeys, both into the well and toward the street.
  block([u, v, g, h, i, j, k, l], -0.5, 3.64)
  block([[18.1, -29.9], [43, -29.9], [43, -62.4], [18.1, -62.4]], -0.5, 3.13)
  block([a, b, [b[0], -12], [52.67, -12], [52.67, -18.5], [43, -18.5], [43, -29.9],
    [18.1, -29.9], [18.1, -62.4], u], -0.5, 10.59, 0)
  block([e, f, v, [43, -62.4], [43, -18.5], [52.67, -18.5]], -0.5, 10.44, 0)
  block([b, c, d, e, [52.67, -12], [b[0], -12]], -0.5, 14.75, 1)
  block([at(a, l, -12), [55.7, -12], [55.7, -18.5], at(a, l, -18.5)], 10.4, 14.18)
  block([at(a, l, -18.5), at(f, g, -18.5), at(f, g, -28), [57.8, -28], [57.8, -62.4],
    [45.8, -62.4], [45.8, -28], [15.8, -28], [15.8, -62.4], [3.3, -62.4],
    [3.3, -28], at(a, l, -28)], 10.4, 13.66)
  for (const [x, z, width, height] of [[3, -25.3, 3.7, 16.1], [53.6, -25.3, 3.1, 16.14],
    [6.7, -59, 4.8, 16], [51.3, -59, 4.5, 15.9]])
    box(x, 13.65, z, x + width, height, z + 3.8, 0xa7a19a)
  box(4.31, 16.08, -22.4, 5.56, 19.2, -21.28, brick)
}

const brick = 0xd4bda6, cream = 0xf1dfcc, shade = 0x947d6a, bronze = 0x675442
const rail = 0xb2bcc0, edge = 0x859293, cobalt = 0x254773, glass = 0x364652

function panel({ face }, l, y, r, h, d, color, kind = 0) {
  face([[l, y, d], [r, y, d], [r, h, d], [l, h, d]], color, kind)
}

// Thin, staggered bed joints stop at the deep reveals.
function wall(f, l, r, y, h) {
  panel(f, l, y, r, h, 0, brick)
  for (let i = Math.ceil(Math.max(y, 0) / 0.092); (i + 1) * 0.092 < h; i++) {
    const a = i * 0.092
    panel(f, l, a, r, a + 0.009, 0.009, 0xcab49f)
    const x = l + (i * 13 % 41) * (r - l) / 44
    panel(f, x, a + 0.01, Math.min(r, x + 0.31), a + 0.09, 0.009, i % 2 ? 0xdec9b5 : 0xcdb69f)
  }
}

function coping(f, h, top, lamps) {
  const { box, length: w } = f
  box(0, h - 0.03, -0.26, w, top - 0.12, 0, brick)
  box(-0.035, top - 0.2, -0.28, w + 0.035, top - 0.12, 0.055, bronze)
  box(-0.055, top - 0.12, -0.29, w + 0.055, top, 0.08, edge)
  for (const x of lamps) {
    box(x - 0.04, top - 0.09, 0, x + 0.04, top + 0.04, 0.39, bronze)
    box(x - 0.21, top, 0.21, x + 0.21, top + 0.19, 0.52, 0x544e48)
    box(x - 0.16, top - 0.03, 0.24, x + 0.16, top, 0.49, cream)
  }
}

function grid(f, l, r, sills, n, depth) {
  const { box } = f
  const y = sills[0], top = sills.at(-1)
  panel(f, l, y, r, top, depth, glass, 9.375)
  for (const t of sills) box(l, t - 0.04, depth, r, t + 0.04, depth + 0.065, rail)
  for (let i = 0; i <= n; i++) {
    const x = l + i * (r - l) / n
    box(x - 0.046, y, depth, x + 0.046, top, depth + 0.082, rail)
  }
}

function portal(f) {
  const { box, length: w } = f
  const l = 2.74, r = 9.12, t = 9.82, d = -1.09
  wall(f, 0, l, -0.5, 14.75)
  wall(f, r, w, -0.5, 14.75)
  wall(f, l, r, t, 14.75)
  coping(f, 14.75, 15.46, [l, r])
  for (const x of [l, r]) {
    box(x - 0.08, -0.5, d - 0.09, x + 0.08, t, 0.028, cream)
    box(x - 0.17, -0.5, -0.04, x + 0.17, t, 0.075, cream)
    box(x - 0.07, 0, 0.075, x + 0.07, t, 0.13, shade)
  }
  box(l - 0.23, t - 0.08, d - 0.13, r + 0.23, t + 0.12, 0.24, shade)
  box(l - 0.27, t + 0.12, -0.03, r + 0.27, t + 0.2, 0.27, edge)
  panel(f, l, -0.5, r, t, d - 0.05, edge)
  grid(f, l + 0.09, r - 0.09, [2.95, 4.62, 5.28], 4, d)
  grid(f, l + 0.09, r - 0.09, [6.59, 7.26, 8.35, 9.05], 4, d)
  for (let i = 0; i < 4; i++) {
    const x = l + 0.09 + i * 1.55
    box(x, 5.32, d - 0.04, x + 1.52, 6.55, d + 0.03, rail)
    box(x, 9.09, d - 0.04, x + 1.52, t, d + 0.03, shade)
  }
  // Four door leaves with paired glazed lights under the shallow metal marquee.
  box(l, -0.5, d - 0.15, r, 2.7, d + 0.01, cobalt)
  for (let i = 0; i < 4; i++) {
    const x = l + 0.28 + i * 1.47
    box(x, 0.03, d, x + 1.39, 2.35, d + 0.085, 0x315785)
    for (const p of [x + 0.24, x + 0.77]) {
      panel(f, p, 0.57, p + 0.38, 1.95, d + 0.1, 0x253343, 9.375)
      for (const y of [1, 1.5]) box(p, y, d + 0.09, p + 0.38, y + 0.045, d + 0.13, cobalt)
    }
    const grip = x + (i % 2 ? 0.11 : 1.28)
    box(grip, 0.89, d + 0.08, grip + 0.05, 1.3, d + 0.19, cream)
  }
  box(l, -0.5, d, r, 0.02, 0.09, shade)
  box(l, 2.64, d, r, 3.03, 0.27, edge)
  for (const y of [2.63, 3.03]) box(l - 0.04, y, d, r + 0.04, y + 0.067, 0.33, rail)
}

function wings(left, right) {
  // Only two openings are in frame at left. Continue that module along the wing.
  let start = 0
  for (let i = 0; i < 8; i++) {
    const l = 1.5 + i * 4.94, r = l + 2.7
    wall(left, start, l, -0.5, 10.59)
    wall(left, l, r, -0.5, 1.1)
    wall(left, l, r, 8.96, 10.59)
    for (const x of [l, r]) left.box(x - 0.06, 1.1, -0.26, x + 0.06, 8.96, 0.02, cream)
    for (const y of [1.1, 8.96]) left.box(l - 0.07, y - 0.08, -0.26, r + 0.07, y + 0.05, 0.09, shade)
    grid(left, l, r, [1.1, 2.48, 3.7, 4.92, 6.28, 7.52, 8.96], 2, -0.235)
    start = r
  }
  wall(left, start, left.length, -0.5, 10.59)
  coping(left, 10.59, 11.24, [])
  wall(right, 0, right.length, -0.5, 10.44)
  coping(right, 10.44, 11.24, [3.65])
  for (const [l, y, r, t] of [[3.83, 2.8, 4, 8.25], [2.37, 6.66, 5.47, 6.84]]) {
    right.box(l, y, 0, r, t, 0.12, bronze)
    right.box(l, y, 0.12, r, t, 0.18, cream)
  }
}

export function draw(batch, { ring }) {
  const frame = i => rowFrame(batch, ring[i], ring[i + 1], -0.68)
  const [a, b] = ring
  const span = Math.hypot(b[0] - a[0], b[1] - a[1])
  const u = (b[0] - a[0]) / span, v = (b[1] - a[1]) / span
  const outline = ring.map(([x, z]) => [
    (u * (x - a[0]) + v * (z - a[1])) * TILE / 4096,
    (u * (z - a[1]) - v * (x - a[0])) * TILE / 4096,
  ])
  roofFields(frame(0), outline)
  portal(frame(2))
  wings(frame(0), frame(4))
  grid(frame(3), 0.65, 1.14, [11.39, 12.11, 13.05], 1, 0.045)
}
