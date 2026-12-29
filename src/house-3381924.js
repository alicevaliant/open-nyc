import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const wall = 0x807770, trim = 0xd5cab9, shade = 0xada192, joinery = 0x635c57
const iron = 0x292831, pane = 0x46515b, roof = 0x525156, white = 0xebe6d8
const red = 0xab191d, darkRed = 0x79101b
const tau = Math.PI * 2

function arc(x, y, radius, steps, start = 0, angle = Math.PI) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = start + angle * i / steps
    return [x + radius * Math.cos(a), y + radius * Math.sin(a)]
  })
}

function skin(f, a, b, z, d, color) {
  for (let i = 1; i < a.length; i++) {
    f.face([[...a[i - 1], z], [...a[i], z], [...b[i], d], [...b[i - 1], d]], color)
  }
}

function inset(f, outline, holes, color) {
  const points = [...outline]
  const starts = holes.map((loop) => {
    const index = points.length
    points.push(...loop)
    return index
  })
  const indices = earcut(points.flat(), starts)
  for (let j = 0; j < indices.length; j += 3) {
    f.face(indices.slice(j, j + 3).map((i) => [...points[i], 0]), color)
  }
}

function panel(f, l, y, r, h, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

function doors(f, x, r, y, h, z) {
  const width = r - 0.06
  for (const a of [x - width, x]) {
    f.box(a + 0.008, y, z, a + width - 0.008, h - 0.08, z + 0.057, red)
    for (const [lo, hi] of [[y + 0.13, y + 0.57], [y + 0.68, h - 0.8], [h - 0.7, h - 0.2]]) {
      panel(f, a + 0.12, lo, a + width - 0.12, hi, z + 0.07, darkRed)
      panel(f, a + 0.16, lo + 0.04, a + width - 0.16, hi - 0.04, z + 0.08, red)
    }
  }
  for (const a of [x - 0.1, x + 0.1]) f.box(a - 0.023, y + 0.94, z + 0.05, a + 0.023, y + 1.18, z + 0.14, iron)
  f.box(x - r, h - 0.08, z, x + r, h, z + 0.061, red)
}

// Each opening returns a cutout in its wall's own plane. The rear of the
// reveal carries glazing, double leaves or the belfry's slatted screen.
function opening(f, x, y, h, r, type = 'sash') {
  const flat = type === 'square', door = type === 'door', vent = type === 'vent'
  const z = door ? -0.36 : -0.2
  const path = (t) => [[x + t, y], ...arc(x, h, t, flat ? 1 : 12), [x - t, y]]
  const edge = path(r), rim = path(r + (door ? 0.34 : 0.21))
  const depth = door ? 0.19 : 0.105
  skin(f, edge, edge, z, depth, shade)
  skin(f, edge, rim, depth, depth, trim)
  skin(f, rim, rim, depth, 0, shade)
  if (!flat) {
    const inner = arc(x, h, r + 0.13, 12), outer = arc(x, h, r + (door ? 0.43 : 0.28), 12)
    skin(f, inner, outer, depth + 0.035, depth + 0.085, white)
    skin(f, outer, outer, depth + 0.085, 0, shade)
    for (const a of [x - r - 0.12, x + r + 0.12]) {
      panel(f, a - 0.177, h - 0.092, a + 0.177, h + 0.035, depth + 0.075, trim)
    }
  }
  const glass = !vent && !door
  for (let i = 1; i < edge.length; i++) {
    f.face([[x, (y + h) / 2, z], [...edge[i - 1], z], [...edge[i], z]], glass ? pane : iron, glass ? 9.375 : 0)
  }
  f.face([[x, (y + h) / 2, z], [...edge.at(-1), z], [...edge[0], z]], glass ? pane : iron, glass ? 9.375 : 0)
  skin(f, path(r - 0.08), edge, z + 0.028, z + 0.028, door ? red : joinery)
  if (door) doors(f, x, r, y, h, z)
  else if (vent) {
    for (let a = y + 0.05; a < h + r - 0.09; a += 0.173) {
      const half = Math.sqrt(r * r - Math.max(0, a - h) ** 2)
      f.face([[x - half, a, z + 0.146], [x + half, a, z + 0.146],
        [x + half, a + 0.104, z + 0.035], [x - half, a + 0.104, z + 0.035]], white)
    }
  } else {
    for (let i = 1; i < 4; i++) {
      const u = x - r + i * r / 2
      panel(f, u - 0.017, y, u + 0.017, h, z + 0.016, iron)
    }
    for (let i = 1; i <= (flat ? 5 : 6); i++) {
      const a = y + (h - y) * i / 6
      panel(f, x - r, a - 0.024, x + r, a + 0.024, z + 0.023, iron)
    }
    f.box(x - r - 0.24, y - 0.117, z, x + r + 0.24, y + 0.017, depth + 0.09, shade)
  }
  if (!flat && !vent) {
    for (let i = 1; i < 6; i++) {
      const [a, b] = edge[i * 2 + 1]
      f.face([[x, h, z + 0.012], [a, b, z + 0.012], [a + 0.032, b + 0.023, z + 0.012]], joinery)
    }
  }
  return edge
}

function disk(f, x, y, r, z, color, steps = 24) {
  const edge = arc(x, y, r, steps, 0, tau)
  for (let i = 1; i < edge.length; i++) f.face([[x, y, z], [...edge[i - 1], z], [...edge[i], z]], color)
}

function roundel(f, x, y) {
  disk(f, x, y, 0.62, 0.016, joinery)
  disk(f, x, y, 0.49, 0.023, 0x63666a)
  const ring = (r) => arc(x, y, r, 24, 0, tau)
  skin(f, ring(0.5), ring(0.59), 0.03, 0.107, shade)
  skin(f, ring(0.59), ring(0.67), 0.107, 0.107, trim)
  skin(f, ring(0.67), ring(0.77), 0.107, 0, shade)
}

// A sparse, illustrative suggestion of the broken stone courses. Don't cross
// the arches or their trim. These aren't surveyed positions of individual stones.
function stone(f, w, bottom, top, openings) {
  const colors = [0x706762, 0x908378, 0x9a8b7b, 0x776e67]
  for (let row = 0; row < (top - bottom) / 0.31; row++) {
    const y = bottom + row * 0.31
    for (let i = 0; i < w * 0.46; i++) {
      const seed = row * 17 + 7 * i
      const l = ((0.64 * row + 2.047 * i) % (w - 0.7)) + 0.03
      const r = l + 0.23 + (seed % 5) * 0.089
      if (openings.some(([x, lo, hi, radius]) => y > lo - 0.29 && y < hi && l < x + radius && r > x - radius)) continue
      panel(f, l, y, r, y + 0.13 + (seed % 3) * 0.055, 0.009, colors[seed % 4])
    }
  }
}

function gable(f, left, right, x, eye) {
  const { length: w } = f
  const holes = [opening(f, x, 0.91, 3.53, 0.73, 'door'), opening(f, x, 6, 8.27, 0.72)]
  inset(f, [[0, -0.6], [w, -0.6], [w, right], [0, left]], holes, wall)
  stone(f, w, 0.7, 9.47, [[x, 0.8, 4.73, 1.24], [x, 5.76, 9.32, 1.02]])
  roundel(f, eye, 10.71)
  for (const [a, b, z, c] of [[0.38, 0.16, 0.17, shade], [0.16, 0.02, 0.255, trim]]) {
    const line = (offset) => [[0, left - offset], [w, right - offset]]
    skin(f, line(a), line(b), z, z, c)
    skin(f, line(a), line(a), 0, z, shade)
    skin(f, line(b), line(b), 0, z, c)
  }
  f.box(x - 0.95, 0.59, -0.4, x + 0.95, 0.917, 0.29, joinery)
}

function nave(f, frames, p) {
  const slopes = [([x, d]) => 12.77 + 0.57576 * x - 0.01682 * d,
    ([x, d]) => 16.457 - 0.58313 * x + 0.02557 * d]
  const ridge = (d) => [(3.687 + 0.04239 * d) / 1.15889, d]
  const peak = ridge(25.38)
  const fore = ridge(1.52)
  const on = (pt, y) => [pt[0], y, -pt[1]]
  const edge = (pt, fn) => on(pt, fn(pt))
  for (const [s, front, rear, side] of [[slopes[0], 12, 11, 11], [slopes[1], 3, 4, 3]]) {
    const start = p[front], end = p[rear]
    const inner = p[front === 12 ? 13 : 2], hip = p[front === 12 ? 10 : 5]
    f.face([start, inner, fore, end].map((pt) => edge(pt, s)), roof, 5)
    f.face([fore, peak, hip, end].map((pt) => edge(pt, s)), roof, 5)
    for (const [a, b] of [[end, hip], [hip, peak]]) {
      f.face([on(a, -0.6), edge(a, s), edge(b, s), on(b, -0.6)], wall)
    }
    if (front === 12) f.face([on(inner, -0.6), edge(inner, s), [0, s(inner), -inner[1]], [0, -0.6, -inner[1]]], wall)
    const frame = frames[side], w = frame.length, holes = [], avoid = []
    // Only the south elevation can be read in the photograph.
    if (side === 11) {
      for (const offset of [4.42, 9.29, 14.18, 18.86, 22.29]) {
        const x = w - offset
        holes.push(opening(frame, x, 2.17, 4.51, 0.91, 'square'), opening(frame, x, 5.9, 8.18, 0.87))
        avoid.push([x, 1.91, 4.77, 1.16], [x, 5.72, 9.45, 1.2])
      }
      frame.box(w - 0.16, 0, 0, w - 0.046, 9.55, 0.119, joinery)
      stone(frame, w, 0.6, 9.36, avoid)
    }
    inset(frame, [[0, -0.6], [w, -0.6], [w, s(p[side + 1])], [0, s(p[side])]], holes, 0x8b8177)
    frame.box(0, 9.44, 0, w, 9.56, 0.14, shade)
    frame.box(0, 9.56, 0, w, 9.75, 0.24, trim)
    frame.box(0, 9.739, -0.13, w, 9.863, 0.31, roof, 5)
  }
  gable(frames[12], slopes[0](p[12]), slopes[0](p[13]), 3.38, 4.01)
  gable(frames[2], slopes[1](p[2]), slopes[1](p[3]), 2.38, 1.91)
  // Rear extension: short ridge and a radiating hip over the five outer sides.
  const crest = [4.06, 12.74, -27.65]
  for (let i = 5; i < 10; i++) {
    const a = on(p[i], 9.27), b = on(p[i + 1], 9.27)
    f.face([a, b, on(p[i + 1], -0.6), on(p[i], -0.6)], wall)
    f.face([a, b, crest], roof, 5)
    if (i === 5 || i === 9) f.face([on(p[i === 5 ? 5 : 10], 9.27), crest, [4.06, 12.74, -25.13]], roof, 5)
  }
  for (const d of [6.38, 20.9]) {
    const x = -4.12 + 0.034 * (d - 6.38)
    f.box(x - 0.31, 9.88, -d - 0.36, x + 0.31, 11.96, -d + 0.36, 0x805a48)
    f.box(x - 0.38, 11.89, -d - 0.42, x + 0.38, 12.04, -d + 0.42, joinery)
  }
}

// A rotated frame for the four clock faces and clipped corners above the square tower.
function facet(f, cx, cz, angle, radius) {
  const u = Math.cos(angle), v = Math.sin(angle)
  return {
    face(points, ...args) {
      f.face(points.map(([x, y, z]) => [cx + u * x - v * (radius + z), y, cz + v * x + u * (radius + z)]), ...args)
    },
  }
}

function clock(f) {
  const y = 23.4
  disk(f, 0, y, 1.05, 0.03, shade)
  disk(f, 0, y, 0.964, 0.065, iron)
  for (let i = 0; i < 12; i++) {
    const a = tau * i / 12, c = Math.cos(a), s = Math.sin(a)
    const point = (w, h) => [c * h - s * w, y + s * h + c * w, 0.087]
    f.face([point(-0.046, 0.68), point(0.046, 0.68), point(0.058, 0.87), point(-0.058, 0.87)], trim)
  }
  f.face([[-0.06, y - 0.03, 0.092], [0.051, y + 0.074, 0.092], [0.43, y + 0.54, 0.092]], white)
  f.face([[0.011, y - 0.055, 0.093], [-0.02, y + 0.053, 0.093], [-0.52, y - 0.12, 0.093]], white)
  disk(f, 0, y, 0.09, 0.1, trim, 8)
}

function lantern(f) {
  const x = 3.04, z = -2.94
  const octagon = (r, y, b) => [[b, r], [-b, r], [-r, b], [-r, -b], [-b, -r], [b, -r], [r, -b], [r, b]]
    .map(([u, v]) => [x + u, y, z + v])
  function band(y, h, r, s, color, k = Math.SQRT2 - 1) {
    const a = octagon(r, y, k * r), b = octagon(s, h, k * s)
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      f.face([a[i], a[j], b[j], b[i]], color, 0, [1, 0.92, 0.87, 0.8, 0.85, 0.86, 0.94, 0.96][i])
    }
  }
  const bevel = 1.41 / 2.42
  for (const [a, b, r, s, c] of [[20.78, 21.21, 2.67, 2.42, trim], [21.21, 25.46, 2.42, 2.42, white],
    [25.46, 25.71, 2.42, 2.67, trim], [25.71, 25.88, 2.67, 2.67, white], [25.88, 26.25, 2.67, 1.61, roof]]) {
    band(a, b, r, s, c, bevel)
  }
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2
    const side = facet(f, x, z, a, 2.42)
    clock(side)
    for (const u of [-1.31, 1.31]) {
      panel(side, u - 0.087, 21.19, u + 0.087, 25.5, 0.101, trim)
      panel(side, u - 0.144, 24.99, u + 0.144, 25.46, 0.141, shade)
      panel(side, u - 0.172, 25.28, u + 0.172, 25.46, 0.157, trim)
    }
    const corner = facet(f, x, z, a + Math.PI / 4, 3.83 / Math.SQRT2)
    const oval = {
      face(points, ...args) {
        corner.face(points.map(([u, y, v]) => [0.52 * u, y, v]), ...args)
      },
    }
    disk(oval, 0, 23.4, 1.02, 0.03, shade)
    disk(oval, 0, 23.4, 0.9, 0.06, iron)
    for (const u of [-0.17, 0.17]) panel(corner, u - 0.027, 22.59, u + 0.027, 24.21, 0.093, shade)
    panel(corner, -0.45, 23.37, 0.45, 23.43, 0.094, shade)
  }
  for (const [u, , v] of octagon(2.46, 25.88, 1.38)) {
    f.box(u - 0.059, 25.88, v - 0.059, u + 0.059, 26.57, v + 0.059, trim)
    f.box(u - 0.139, 26.07, v - 0.139, u + 0.139, 26.36, v + 0.139, white)
  }
  band(26.18, 26.44, 1.93, 1.84, trim)
  band(26.44, 27.63, 1.84, 1.73, white)
  band(27.63, 27.87, 1.81, 1.49, trim)
  band(27.87, 28.27, 1.49, 1.36, shade)
  for (let i = 0; i < 26; i++) {
    const y = 28.27 + i * 0.47, r = 1.36 - 0.05 * i
    band(y, y + 0.425, r, r - 0.05, white)
    band(y + 0.425, y + 0.47, r - 0.05, r - 0.05, shade)
  }
  band(40.44, 40.71, 0.115, 0.275, 0xa98b51)
  band(40.71, 40.94, 0.275, 0.055, 0xa98b51)
  f.box(x - 0.046, 40.85, z - 0.046, x + 0.046, 42.52, z + 0.046, iron)
  f.box(x - 0.85, 41.72, z - 0.039, x + 0.85, 41.78, z + 0.039, iron)
  f.face([[x - 1.01, 42.77, z], [x + 0.42, 42.39, z], [x + 0.76, 42.03, z], [x - 0.82, 42.24, z]], joinery)
}

function tower(f) {
  const w = f.length, center = w / 2, back = 5.86
  const front = [opening(f, center, 0.91, 3.53, 0.774, 'door'), opening(f, center, 6, 8.27, 0.77),
    opening(f, center, 10.57, 12.64, 0.8), opening(f, center, 17.1, 19.1, 0.805, 'vent')]
  inset(f, [[0, -0.6], [w, -0.6], [w, 20.74], [0, 20.74]], front, wall)
  f.box(center - 0.96, 0.59, -0.41, center + 0.96, 0.915, 0.303, joinery)
  stone(f, w, 0.68, 20.19, [[center, 0.6, 4.83, 1.24], [center, 5.71, 9.41, 1.13],
    [center, 10.23, 13.89, 1.17], [center, 16.93, 20.28, 1.15]])
  for (const direction of [-1, 1]) {
    const side = facet(f, center, -back / 2, -direction * Math.PI / 2, center)
    const screen = opening(side, 0, 17.1, 19.1, 0.805, 'vent')
    inset(side, [[-back / 2, -0.6], [back / 2, -0.6], [back / 2, 20.74], [-back / 2, 20.74]], [screen], wall)
    stone(facet(f, center, -back / 2 + direction * back / 2, -direction * Math.PI / 2, center), back, 14, 20.15, [[back / 2, 16.9, 20.25, 1.16]])
  }
  panel(f, 0, 12.5, w, 20.74, -back, wall)
  for (const [y, h, q, c] of [[15.44, 15.61, 0.09, shade], [15.61, 15.77, 0.15, trim],
    [15.77, 15.86, 0.195, white], [20.44, 20.58, 0.18, shade], [20.58, 20.81, 0.39, trim]]) {
    f.box(-q, y, -back - q, w + q, h, q, c)
  }
  lantern(f)
}

export function draw(batch, { ring }) {
  const frames = ring.map((p, i) => rowFrame(batch, p, ring[(i + 1) % ring.length], -0.68))
  const [a, b] = ring, f = frames[0]
  const scale = (TILE / 4096) ** 2 / f.length
  const u = (b[0] - a[0]) * scale, v = (b[1] - a[1]) * scale
  const plan = ring.map(([x, z]) => [u * (x - a[0]) + v * (z - a[1]), v * (x - a[0]) - u * (z - a[1])])
  nave(f, frames, plan)
  tower(f)
  for (let i = 0; i < 4; i++) {
    f.box(-4.95, -0.54, -2.27, 11.33, 0.151 * (i + 1), 2.34 - 0.315 * i, joinery)
  }
}
