import earcut from 'earcut'
import { bars } from '../../kit/bars.js'
import { rectReveal } from '../../kit/sash.js'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'

// Metres from the Mackay Place end of the Shore Road wall, +z toward the road.
function roofFields({ face, box }, outline) {
  const [a, b, c, d, e, f, g, h, i, j, k, l] = outline
  function block(loop, base, top, omit = []) {
    const pt = ([x, z], y) => [x, y, z]
    for (let n = 0; n < loop.length; n++) {
      const p = loop[n], q = loop[(n + 1) % loop.length]
      if (omit.includes(n)) continue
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
    [18.1, -29.9], [18.1, -62.4], u], -0.5, 10.59, [0])
  block([e, f, v, [43, -62.4], [43, -18.5], [52.67, -18.5]], -0.5, 10.44, [0])
  block([b, c, d, e, [52.67, -12], [b[0], -12]], -0.5, 14.75, [1, 2])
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

// The seams carry right through the opaque apron; the rails stop at the stiles.
function entranceScreen(f, l, r, d, t) {
  const pitch = (r - l) / 4
  bars(f, { x: l, pitch, count: 5 }, [[0.066, 2.95, 9.1, d, d + 0.135, rail]])
  for (let i = 0; i < 4; i++) {
    const a = l + i * pitch, b = a + pitch
    panel(f, a, 2.95, b, 5.28, d, 0x303e48, 9.375)
    panel(f, a, 6.59, b, 9.05, d, glass, 9.375)
    panel(f, a, 9.05, b, t, d, shade)
    for (const y of [4.62, 5.28, 6.59, 7.26, 8.35, 9.05])
      f.box(a + 0.06, y - 0.06, d - 0.01, b - 0.06, y + 0.06, d + 0.09, rail)
    f.box(a + 0.07, 5.34, d - 0.02, b - 0.07, 6.53, d + 0.03, 0x97a8b2)
  }
}

// The highlight rolls around the right end of the marquee. Mirror the bend
// at the far end, wrapping both raised lips around the same radius.
function marquee({ face }, l, r, d) {
  const outline = (y, lip) => {
    const radius = 0.48 + lip
    const points = [[l - lip, y, d]]
    for (const side of [-1, 1]) {
      const center = side < 0 ? l + 0.48 : r - 0.48
      for (let i = 0; i <= 4; i++) {
        const a = (side < 0 ? i - 4 : i) * Math.PI / 8
        points.push([center + radius * Math.sin(a), y, -0.21 + radius * Math.cos(a)])
      }
    }
    return [...points, [r + lip, y, d]]
  }
  const bottom = outline(2.63, 0.045), top = outline(3.09, 0.045)
  let prev = bottom
  for (const [next, color] of [[outline(2.7, 0.045), rail], [outline(2.7, 0), shade],
    [outline(3.02, 0), edge], [outline(3.02, 0.045), edge], [top, rail]]) {
    for (let i = 1; i < next.length; i++)
      face([prev[i - 1], prev[i], next[i], next[i - 1]], color, 0, 1 - 0.06 * Math.abs(i - 6))
    prev = next
  }
  for (let i = 2; i < top.length; i++) {
    face([top[0], top[i - 1], top[i]], rail)
    face([bottom[0], bottom[i - 1], bottom[i]], edge, 0, 0.56)
  }
}

// Three columns of dark cells in the short return. The hedge cuts across
// the last visible course, so stop there rather than extend it to grade.
function towerReturn(f) {
  const l = 0.52, r = 1.18, y = 2.51, h = 4.19
  panel(f, 0, -0.5, l, 14.75, 0, brick, 0, 0.92)
  panel(f, r, -0.5, f.length, 14.75, 0, brick, 0, 0.92)
  panel(f, l, -0.5, r, y, 0, brick, 0, 0.92)
  panel(f, l, h, r, 14.75, 0, brick, 0, 0.92)
  rectReveal(f, l, y, r, h, { to: -0.16, color: shade })
  panel(f, l, y, r, h, -0.16, bronze)
  bars(f, { x: l + 0.22, pitch: 0.22, count: 2 }, [[0.03, y, h, -0.15, 0.03, cream]])
  for (let i = 1; i < 6; i++) {
    const center = y + i * 0.28
    f.box(l, center - 0.025, -0.14, r, center + 0.025, 0, brick)
  }
  // The slim high light is farther back, beyond the corner of the wing.
  f.box(1.78, 11.35, -0.04, 2.35, 13.09, 0.044, bronze)
  grid(f, 1.82, 2.31, [11.39, 12.11, 13.05], 1, 0.045)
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
  entranceScreen(f, l + 0.09, r - 0.09, d, t)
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
  marquee(f, l, r, d)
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
  // Pale lips flank a dark web. Keep the channels open at the crossing.
  right.box(3.81, 2.8, 0, 4.02, 8.25, 0.21, 0x856d57)
  right.box(2.37, 6.64, 0, 5.47, 6.86, 0.2, 0x856d57)
  for (const x of [3.805, 3.961]) {
    right.box(x, 2.8, 0.19, x + 0.064, 6.7, 0.29, cream)
    right.box(x, 6.8, 0.19, x + 0.064, 8.25, 0.29, cream)
  }
  for (const y of [6.636, 6.8]) {
    right.box(2.37, y, 0.18, 3.805, y + 0.064, 0.28, cream)
    right.box(4.025, y, 0.18, 5.47, y + 0.064, 0.28, cream)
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
  towerReturn(frame(3))
}
