import earcut from 'earcut'
import { rectReveal } from '../../kit/sash.js'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

// The next generated part starts at world y=4, NOT at the scanned podium roof.
const grade = -0.68, seam = 4 - grade
const tile = 0xd6c9af, cocoa = 0x514344, charcoal = 0x312c2e, dark = 0x16232a
const frame = 0x959898, edge = 0xd0d2cc, steel = 0x505564, glass = 0x294149

function flat(f, l, y, r, top, z, color, kind = 0) {
  f.face([[l, y, z], [r, y, z], [r, top, z], [l, top, z]], color, kind)
}

function shell(m, ring) {
  const points = ring.map(([x, z]) => [x * TILE / 4096, z * TILE / 4096])
  const cap = points.map(([x, z]) => m.vertex(x, 4, z, cocoa))
  for (const i of earcut(points.flat())) m.indices.push(cap[i])
  const walls = ring.map((a, i) => rowFrame(m, a, ring[(i + 1) % ring.length], grade))
  for (const [i, wall] of walls.entries()) {
    // Leave room for inset doors along 42nd Street.
    if (i === 0) {
      flat(wall, 0, -1.32, 10.84, seam, -0.012, cocoa)
      flat(wall, 10.84, -1.32, 14.46, seam, -0.28, dark)
      flat(wall, 14.46, -1.32, wall.length, seam, -0.012, cocoa)
    } else flat(wall, 0, -1.32, wall.length, seam, 0, cocoa)
  }
  return walls
}

// One inclined lens per existing edge lamp; it faces down as well as out.
function lamp(face, x, y) {
  const side = d => [[x + d, y - 0.25, 2.225], [x + d, y - 0.145, 2.285],
    [x + d, y - 0.1, 2.285], [x + d, y - 0.1, 2.16], [x + d, y - 0.25, 2.16]]
  const a = side(-0.09), b = side(0.09)
  for (const s of [a, b]) {
    face([s[0], s[1], s[2]], dark)
    face([s[0], s[2], s[3], s[4]], dark)
  }
  for (let i = 1; i <= 4; i++) {
    const j = (i + 1) % 5
    face([a[i], b[i], b[j], a[j]], dark)
  }
  const l = side(-0.065), r = side(0.065)
  face([a[0], l[0], l[1], a[1]], steel)
  face([l[0], r[0], r[1], l[1]], 0xffefbd, 9)
  face([r[0], b[0], b[1], r[1]], steel)
}

function vault({ face }) {
  const crown = x => 5.15 - 0.076 * (x - 11.85) ** 2
  const point = (x, dy, z) => [x, crown(x) + dy, z]
  // Fascia, ceiling and three longitudinal arcs of the frame.
  function strip(l, r, y, z, h, d, color, light = 1) {
    face([point(l, y, z), point(r, y, z), point(r, h, d), point(l, h, d)], color, 0, light)
  }
  // Stop short of the low tips which would intersect the preserved storefronts.
  for (let i = 0; i < 32; i++) {
    const l = 8.65 + i / 5, r = l + 0.2
    strip(l, r, 0, 0, 0, 2.16, 0x7f9caa)
    strip(l, r, -0.064, 0, -0.064, 2.16, i % 4 < 2 ? 0x768c95 : 0x869ea7)
    for (const z of [0.08, 1.06, 2.12]) {
      strip(l, r, -0.21, z, 0.012, z, dark)
      strip(l, r, -0.21, z, -0.21, z + 0.1, steel)
      strip(l, r, -0.21, z + 0.1, 0.012, z + 0.1, 0x344451)
      strip(l, r, 0.012, z, 0.012, z + 0.1, frame)
      if (i === 0 || i === 31) {
        const x = i === 0 ? l : r
        face([point(x, -0.21, z), point(x, 0.012, z), point(x, 0.012, z + 0.1), point(x, -0.21, z + 0.1)], steel)
      }
    }
    // Return the metal lip into the front arc, rather than float a stripe outside it.
    strip(l, r, -0.05, 2.22, -0.03, 2.25, frame)
    strip(l, r, -0.03, 2.25, 0.012, 2.22, edge)
    if (i % 4 === 1) lamp(face, r, crown(r))
  }
  // Keep the two end closures parallel; fan the intermediate members away
  // from the post towards the wall. The arches hide the section joins.
  for (let i = -4; i <= 4; i++) {
    const end = Math.abs(i) === 4, w = 0.034
    const rib = (z, dx, dy) => {
      const offset = end ? Math.sign(i) * (3.2 - w) : i * (0.8 - 0.16 * z)
      return point(11.85 + offset + dx, dy, z)
    }
    const spans = end ? [[0, 0.08], [0.18, 1.06], [1.16, 2.12]] : [[0, 1.11], [1.11, 2.15]]
    for (const [a, b] of spans) {
      face([rib(a, -w, -0.18), rib(a, w, -0.18), rib(b, w, -0.18), rib(b, -w, -0.18)], dark)
      for (const d of [-w, w]) face([rib(a, d, 0), rib(b, d, 0),
        rib(b, d, -0.18), rib(a, d, -0.18)], steel, 0, d < 0 ? 0.75 : 1)
    }
  }
}

function support({ face }) {
  function shaft(y, top, radius, color) {
    const p = (i, h) => [11.85 + radius * Math.cos(i * Math.PI / 6), h, 2.01 + radius * Math.sin(i * Math.PI / 6)]
    for (let i = 0; i < 12; i++) {
      face([p(i, y), p(i + 1, y), p(i + 1, top), p(i, top)], color, 0, 0.81 + 0.2 * Math.sin(i * Math.PI / 6))
      face([p(i, top), p(i + 1, top), [11.85, top, 2.01]], color)
    }
  }
  shaft(-0.36, 5.02, 0.09, steel)
  shaft(-0.35, 0.26, 0.132, charcoal)
  shaft(4.78, 5.104, 0.14, frame)
}

function doors(f, l, r, count) {
  const { box } = f, step = (r - l) / count, color = frame
  flat(f, l, -0.15, r, 2.31, -0.186, dark)
  for (let i = 0; i < count; i++) {
    const x = l + step * i, end = x + step
    flat(f, x + 0.04, 0.2, end - 0.04, 2.28, -0.143, glass, 9.375)
    box(x, 0, -0.195, end, 0.19, -0.11, color)
    box(x, 1, -0.152, end, 1.046, -0.092, steel)
    const grip = count === 2 && x === l ? end - 0.15 : x + 0.15
    box(grip - 0.019, 0.87, -0.13, grip + 0.019, 1.32, -0.024, edge)
    for (const y of [0.87, 1.29]) box(grip - 0.02, y, -0.15, grip + 0.02, y + 0.03, -0.04, steel)
  }
  for (const x of count === 2 ? [l, l + step, r] : [l, r]) box(x - 0.037, 0, -0.189, x + 0.037, 2.31, -0.076, color)
  box(l, 2.25, -0.21, r, 2.32, -0.07, color)
  box(l, -0.07, -0.23, r, 0.025, 0.025, steel)
}

// Only the three visible leaves: the existing shops take x=3.23–10.73 and
// 14.58–22.04 m. Leave a margin at each side and carry the arch above them.
function portal(f) {
  const { box } = f
  box(10.84, -0.38, -0.28, 10.94, seam, 0.1, frame)
  // A blank tall case, with the glass behind a folded pale metal surround.
  box(13.73, -0.38, -0.28, 14.46, seam, -0.1, frame)
  rectReveal(f, 13.73, -0.38, 14.46, seam, { from: -0.1, to: 0.1, color: frame })
  for (const [l, r] of [[13.73, 13.82], [14.39, 14.46]]) flat(f, l, -0.38, r, seam, 0.1, frame)
  for (const [b, t] of [[-0.38, 0.23], [3.82, seam]]) flat(f, 13.82, b, 14.39, t, 0.1, frame)
  rectReveal(f, 13.82, 0.23, 14.39, 3.82, { from: 0.1, to: 0.17, color: steel })
  rectReveal(f, 13.87, 0.3, 14.34, 3.77, { from: -0.04, to: 0.17, color: steel, light: [1.1, 0.82, 0.52, 0.68] })
  for (const [l, r] of [[13.82, 13.87], [14.34, 14.39]]) flat(f, l, 0.23, r, 3.82, 0.17, edge)
  for (const [b, t] of [[0.23, 0.3], [3.77, 3.82]]) flat(f, 13.87, b, 14.34, t, 0.17, edge)
  flat(f, 13.87, 0.3, 14.34, 3.77, -0.04, 0x526677, 9.375)
  doors(f, 10.98, 11.67, 1)
  doors(f, 11.87, 13.73, 2)
  for (const x of [11.77, 13.73]) box(x - 0.072, 0, -0.245, x + 0.072, seam, 0.08, frame)
  box(10.92, 2.32, -0.23, 13.73, 2.47, 0.14, edge)
  for (const [l, r] of [[10.94, 11.7], [11.84, 13.66]]) {
    flat(f, l, 2.47, r, seam, -0.095, 0x354958, 9.375)
    box(l, 2.63, -0.14, r, 2.69, 0.016, steel)
    box(l, 4.4, -0.14, r, 4.52, 0.016, frame)
  }
}

export function draw(m, { ring }) {
  const [f, turn, dyer] = shell(m, ring)
  for (const [l, r] of [[0, 10.84], [14.46, f.length]]) {
    f.box(l, 4.16, -0.035, r, seam, 0.048, tile)
    for (const y of [4.3, 4.44, 4.58]) flat(f, l, y, r, y + 0.012, 0.055, 0xb0a390)
  }
  for (const x of [2.45, 6.73, 7.31, 16.37, 17.52, 20.12, 21.14]) {
    const y = x % 1 > 0.4 ? 4.44 : 4.3
    flat(f, x, y, x + 0.16, y + 0.14, 0.073, 0x506377)
  }
  portal(f)
  support(f)
  m.overhang(() => vault(f))
  for (const [wall, width] of [[turn, turn.length], [dyer, 7.55]]) {
    wall.box(0, -0.22, -0.01, width, 3.43, 0.057, charcoal)
    wall.box(0, 4.11, -0.01, width, seam, 0.055, tile)
  }
  flat(dyer, 4.72, 0, 5.68, 2.48, 0.071, dark)
  for (let i = 0; i < 6; i++) dyer.box(7.8, 3.7 + i * 0.12, 0, 9.24, 3.75 + i * 0.12, 0.12, steel)
}
