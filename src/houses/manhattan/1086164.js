import earcut from 'earcut'
import { rectReveal } from '../../kit/sash.js'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const pearl = 0xbfd1d2, silver = 0xd6dedd, leaf = 0x96bdc0, seal = 0x455566
const cool = 0x759096, blue = 0x537389, deep = 0x1c3345, edge = 0x899ca6

// Sections use [street x, inward depth]. Keep all four ground edges, including
// the existing independently drawn frontage at the east end.
function between([x, d], [u, v], t) {
  return [x + (u - x) * t, d + (v - d) * t]
}
function skin(f, a, b, east = false) {
  const point = (s, h, z) => {
    const [x, d] = between(a, b, s)
    return east ? [x + z, h, -d] : [x, h, z - d]
  }
  const side = (l, y, r, h, color, z = 0, kind = 0) => {
    f.face([point(l, y, z), point(r, y, z), point(r, h, z), point(l, h, z)], color, kind)
  }
  // The reveal kit works in the wall's own coordinates: s is a fraction
  // of this facet, z remains in street-normal metres across the fold.
  side.face = (vertices, ...material) => f.face(vertices.map(p => point(...p)), ...material)
  return side
}

// Fill the wall around the lights rather than covering it with glass.
function lights(side, slots, sill, head, west = false) {
  const wall = west ? leaf : pearl
  const depth = west ? -0.12 : -0.17
  let left = 0
  for (const [l, r] of slots) {
    side(left, sill, l, head, west && left > 0 ? edge : wall)
    rectReveal(side, l, sill, r, head, {
      to: depth, color: edge, light: [1.06, 0.82, 0.49, 0.68],
    })
    if (west) side(l, sill, r, head, deep, depth, 9.375)
    else {
      // Dark feet of the narrow lights, not a second transom.
      side(l, sill, r, sill + 0.56, 0x2e4354, depth, 9.375)
      side(l, sill + 0.56, r, head, 0x566b78, depth, 9.375)
    }
    left = r
  }
  side(left, sill, 1, head, wall)
}

function bands(side, bottom, y, sill) {
  side(0, bottom, 1, y, pearl)
  side(0, y, 1, y + 0.15, edge)
  side(0, y + 0.15, 1, sill, silver)
}

function cover(f, plan, height) {
  const ids = earcut(plan.flat())
  const vertices = plan.map(([x, d]) => [x, height, -d])
  for (let i = 0; i < ids.length; i += 3) {
    f.face(ids.slice(i, i + 3).map(k => vertices[k]), 0x838b90, 5)
  }
}

function podium(f, ring, setback) {
  const [a, b, c, d, e] = ring
  const crease = between(c, d, 0.48)
  const at = ([x]) => between(...setback, (x - setback[0][0]) / (setback[1][0] - setback[0][0]))
  const [l, r] = setback
  const west = skin(f, a, b), middle = skin(f, c, crease), prow = skin(f, crease, d)
  const end = skin(f, d, e), fold = skin(f, b, c)
  for (const [side, ht] of [[west, 37.6], [fold, 37.6], [middle, 41.49], [prow, 44.43], [end, 44.43]]) {
    side(0, -1.32, 1, 9, cool)
    if (side === fold || side === middle) side(0, 9, 1, ht, pearl)
    side(0, ht - 0.26, 1, ht, silver, 0.075)
  }
  skin(f, l, a)(0, -1.32, 1, 37.6, edge)
  skin(f, e, r)(0, -1.32, 1, 44.43, edge)
  skin(f, at(c), c)(0, 37.6, 1, 41.49, cool)
  skin(f, at(crease), crease)(0, 41.49, 1, 44.43, silver)
  cover(f, [a, b, c, at(c), l], 37.6)
  cover(f, [c, crease, at(crease), at(c)], 41.49)
  cover(f, [crease, d, e, r, at(crease)], 44.43)

  let bottom = 9
  for (let i = 0; i < 7; i++) {
    const y = 11.47 + i * 3.98
    west(0, bottom, 1, y, leaf)
    lights(west, [[0.22, 0.43], [0.46, 0.71], [0.74, 0.98]], y, y + 2.05, true)
    bottom = y + 2.05
  }
  west(0, bottom, 1, 37.6, leaf)

  bottom = 9
  for (let i = 0; i < 9; i++) {
    const y = 10.08 + i * 3.94
    const head = Math.min(y + 3.03, 44.43 - 0.26)
    for (const side of [prow, end]) bands(side, bottom, y, y + 0.35)
    // Read the third light beside the two full ones as across the bright edge.
    lights(prow, [[0.17, 0.37], [0.57, 0.77]], y + 0.35, head)
    lights(end, [[0.04, 0.23], [0.48, 0.67], [0.91, 0.98]], y + 0.35, head)
    bottom = head
  }
  for (const side of [prow, end]) side(0, bottom, 1, 44.43, pearl)
  middle(0, 9, 1, 41.25, blue, 0.03, 9.375)
  for (const x of [0.02, 0.33, 0.66, 0.98]) middle(x, 9, x + 0.018, 41.28, seal, 0.105)
  for (let i = 0; i < 8; i++) {
    const y = 10.08 + i * 3.94
    middle(0, y, 1, y + 0.16, seal, 0.095)
  }
  // The canopy crosses the fold, not the neighboring shop panel.
  f.box(0.05, 8.36, -3.96, 13.55, 8.92, 1.22, silver)
  f.box(0.05, 8.31, 1.17, 13.55, 8.49, 1.27, edge)
  for (const side of [west, middle, prow]) {
    side(0, 0.16, 1, 8.35, deep, 0.045, 9.375)
    for (const x of [0, 0.32, 0.65, 0.972]) side(x, 0.03, x + 0.026, 8.35, silver, 0.084)
    for (const y of [0.12, 3.28, 6.1]) side(0, y, 1, y + 0.1, edge, 0.086)
  }
}

function tower(f, plan) {
  const [a, b] = plan
  for (let i = 1; i < plan.length; i++) {
    const wall = skin(f, plan[i], plan[(i + 1) % plan.length])
    wall(0, -1.32, 1, 98, i === 1 ? 0x8599af : edge)
  }
  cover(f, plan, 98)
  const face = skin(f, a, b)
  const sail = [[39, 1.9], [70.75, 5.5], [97.55, 15.16]]
  function reach(y) {
    const i = y < sail[1][0] ? 0 : 1
    const [lo, x] = sail[i], [hi, r] = sail[i + 1]
    return x + (y - lo) * (r - x) / (hi - lo)
  }
  let bottom = 37.6
  for (let i = 0; i < 10; i++) {
    const y = 43.82 + i * 4.1
    bands(face, bottom, y, y + 0.42)
    const slots = []
    for (let j = 0; j < 9; j++) {
      const x = (j + 0.3) / 9
      // Omit complete openings behind the opaque silhouette of the sail.
      if (a[0] + (x + 0.05) * (b[0] - a[0]) > reach(y)) slots.push([x, x + 0.05])
    }
    lights(face, slots, y + 0.42, y + 3.38)
    bottom = y + 3.38
  }
  face(0, bottom, 1, 98, pearl)
  for (let i = 0; i < 10; i++) {
    const x = i * 0.111
    face(x, bottom, x + 0.005, 97.9, edge, 0.123)
  }
  for (const y of [85, 88.9, 92.65, 96.6]) face(0, y, 1, y + 0.14, edge, 0.102)

  // Dark curtain with two changes of rake against the white strip windows.
  function sailPoint(x, y, z) {
    const d = between(a, b, (x - a[0]) / (b[0] - a[0]))[1]
    return [x, y, z - d]
  }
  for (let i = 0; i < 2; i++) {
    const [y, x] = sail[i], [h, r] = sail[i + 1]
    const strip = (lo, hi, z, color, kind = 0) => f.face([
      sailPoint(a[0], lo, z), sailPoint(reach(lo), lo, z),
      sailPoint(reach(hi), hi, z), sailPoint(a[0], hi, z),
    ], color, kind)
    strip(y, h, 0.19, i ? 0x20384d : 0x294345, 9.375)
    for (let t = 43.82; t < 97; t += 4.1) {
      if (t > y && t + 0.12 < h) strip(t, t + 0.12, 0.24, deep)
    }
    for (let u = 0.14; u < r - 0.12; u += 1.46) {
      const lo = Math.max(y, y + (u + 0.1 - x) * (h - y) / (r - x))
      f.face([sailPoint(u, lo, 0.26), sailPoint(u + 0.09, lo, 0.26),
        sailPoint(u + 0.09, h, 0.26), sailPoint(u, h, 0.26)], seal)
    }
    f.face([sailPoint(x, y, 0.27), sailPoint(x + 0.12, y, 0.27),
      sailPoint(r + 0.12, h, 0.27), sailPoint(r, h, 0.27)], silver)
  }
  // Broad soffit above the dark glass, tapering toward the white point.
  const lip = y => [sailPoint(a[0], y, 0), sailPoint(a[0], y, 0.86),
    sailPoint(sail[2][1], y, 0.31), sailPoint(sail[2][1], y, 0)]
  const soffit = lip(97.2), top = lip(98)
  f.face(soffit, seal)
  f.face(top, edge)
  for (let i = 0; i < 3; i++) {
    f.face([soffit[i], soffit[i + 1], top[i + 1], top[i]], silver)
  }
  const east = skin(f, b, plan[2], true)
  for (let i = 0; i < 9; i++) east(i / 9, 45, (i + 0.18) / 9, 98, seal, 0.15)
  for (let i = 0; i < 13; i++) {
    const y = 44 + 4.1 * i
    east(0, y, 1, y + 0.14, cool, 0.09)
  }
  f.box(2.5, 97.9, -22, 14.4, 101.11, -10, edge)
  f.box(6.3, 101, -20.9, 11.6, 102.96, -15.7, cool)
  f.box(4.8, 97.9, -28.25, 10.5, 101.09, -23.4, edge)
}

export function draw(batch, spec) {
  const [a, , , , e] = spec.ring
  const f = rowFrame(batch, a, e, -0.68)
  const [u, v] = e.map((value, i) => (value - a[i]) * TILE / 4096 / f.length)
  const ring = spec.ring.map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) * TILE / 4096,
    ((x - a[0]) * v - (z - a[1]) * u) * TILE / 4096,
  ])
  const setback = [between(ring[0], ring[9], 6.6 / ring[9][1]), between(ring[4], ring[5], 7.8 / ring[5][1])]
  podium(f, ring, setback)
  tower(f, [...setback, ...ring.slice(5)])
}
