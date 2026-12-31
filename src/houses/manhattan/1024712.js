import { TILE } from '../../geo.js'
import { brickFace, rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { archHead } from '../../kit/arches.js'
import { rectReveal, sashFrame } from '../../kit/sash.js'

const brick = 0xa47b61, bond = 0x916952, stone = 0xd4b795, shade = 0x855c48
const trim = 0xe6d1b5, roof = 0x594f4b, iron = 0x352f2c, glass = 0x637484
const tile = 0x95563c, plinth = 0x493b37

// Preserve the small taper at the back of the map lot. The hipped western
// roof is a section through the central strip; the two ends fall away.
function envelope(f, ring) {
  const { length: w, face, box } = f
  const [a, b, c, d] = ring
  const local = ([x, z]) => {
    const u = (b[0] - a[0]) * TILE / (4096 * w), v = (b[1] - a[1]) * TILE / (4096 * w)
    const dx = (x - a[0]) * TILE / 4096, dz = (z - a[1]) * TILE / 4096
    return [dx * u + dz * v, dz * u - dx * v]
  }
  const [l, z] = local(d), [r, t] = local(c)
  const points = [[0, 0], [w, 0], [r, t], [l, z]]
  for (let i = 1; i < points.length; i++) {
    const [x, u] = points[i], [X, v] = points[(i + 1) % 4]
    face([[x, -0.72, u], [X, -0.72, v], [X, 18, v], [x, 18, u]], bond)
  }
  face(points.map(([x, u]) => [x, 18, u]), roof)
  const section = [[1, 18, 1], [3, 18.52, 2], [10.8, 22, 5], [15.5, 22, 5],
    [22.5, 18.72, 2], [25, 18.24, 1], [25.8, 18, 0.8]]
  for (let i = 1; i < section.length; i++) {
    const [d, y, p] = section[i - 1], [D, h, q] = section[i]
    face([[p, y, -d], [30 - p, y, -d], [30 - q, h, -D], [q, h, -D]], roof)
    for (const edge of [0.32, 29.68]) {
      const x = edge < 1 ? p : 30 - p, X = edge < 1 ? q : 30 - q
      face([[edge, 18.01, -d], [x, y, -d], [X, h, -D], [edge, 18.01, -D]], roof, 0, 0.84)
    }
  }
  box(29.72, 17.95, -25.77, w, 19.77, -0.18, brick)
  box(29.95, 19.76, -25.72, w - 0.15, 22.8, -3.16, bond)
  box(34.05, 22.79, -16.12, 38.97, 25.82, -9.47, roof)
  box(0.005, 18, -0.53, 29.75, 19.03, 0, brick)
  // The eastern front, including the parapet, is pierced in eastWall.
  panel(f, 0, -0.72, 29.75, 18, 0, brick, brickFace)
  panel(f, 29.75, 18, w, 21.22, -0.54, brick)
  face([[29.75, 21.22, 0], [w, 21.22, 0], [w, 21.22, -0.54], [29.75, 21.22, -0.54]], brick)
  for (const x of [29.75, w]) {
    face([[x, 18, 0], [x, 18, -0.54], [x, 21.22, -0.54], [x, 21.22, 0]], brick)
  }
}

function arc(f, x, spring, radius, width, z, fill, back = 0) {
  // Close the projecting tympanum on the underside. For a nested arch
  // the backing plane is the face of the larger arch, not the brick.
  f.face([[x - radius, spring, back], [x + radius, spring, back],
    [x + radius, spring, z], [x - radius, spring, z]], shade)
  archHead(f, { x, spring, radius, segments: 16 }, ({ fan, band }) => {
    fan(z, fill)
    band(0, z, 0, z + 0.14, shade)
    band(0, z + 0.14, width * 0.7, z + 0.14, stone)
    band(width * 0.7, z + 0.14, width, z + 0.17, trim)
    band(width, z + 0.17, width, back, shade)
  })
  f.box(x - 0.13, spring + radius - 0.12, z, x + 0.13, spring + radius + width + 0.07, z + 0.23, trim)
}

function westSash(f, x, sill, head, r) {
  f.box(x - r - 0.086, sill - 0.08, -0.06, x + r + 0.086, head + 0.06, 0.073, iron)
  panel(f, x - r, sill, x + r, head, 0.09, glass, 9.25)
  const mid = (sill + head) / 2
  f.box(x - r, mid, 0.08, x + r, mid + 0.062, 0.135, iron)
  f.box(x - r - 0.18, sill - 0.18, -0.09, x + r + 0.18, sill - 0.08, 0.21, stone)
}

const eastBays = [31.4, 33.95, 36.5, 39.05, 41.6]

// Split the brick face at the reveals, not at the glass. The shallower
// upper pockets stop in front of the roof volume behind the arcade.
function eastSashes(f) {
  const wall = (l, y, r, h) => panel(f, l, y, r, h, 0, brick, brickFace)
  let base = -0.72
  for (const [sill, head, radius, depth] of [
    [8.51, 10.4, 0.54, -0.22], [11.48, 13.37, 0.54, -0.22],
    [14.25, 16.14, 0.54, -0.22], [18.47, 20.12, 0.665, -0.15],
  ]) {
    wall(29.75, base, f.length, sill)
    let edge = 29.75
    for (const x of eastBays) {
      const l = x - radius, r = x + radius
      wall(edge, sill, l, head)
      rectReveal(f, l, sill, r, head, { to: depth, color: bond, light: [1, 0.75, 0.51, 0.84] })
      panel(f, l, sill, r, head, depth, glass, 9.25)
      sashFrame(f, l, sill, r, head, {
        stiles: [0.078, depth, depth + 0.06, iron],
        rails: [0.07, depth, depth + 0.075, iron],
        at: [sill, (sill + head) / 2, head - 0.07], inset: 0.078,
      })
      f.box(l - 0.09, sill - 0.13, 0, r + 0.09, sill, 0.21, stone)
      edge = r
    }
    wall(edge, sill, f.length, head)
    base = head
  }
  wall(29.75, base, f.length, 21.22)
}

function eastWall(f) {
  const { box, length: w } = f
  box(29.59, 18.09, -0.1, w, 18.27, 0.33, shade)
  box(29.55, 18.27, -0.16, w, 18.41, 0.38, trim)
  eastSashes(f)
  for (const [i, x] of eastBays.entries()) {
    // Projecting units along the two upper sash rows visible at the right.
    if (i >= 2) {
      for (const y of [11.48, 14.25]) {
        box(x - 0.34, y, -0.19, x + 0.35, y + 0.39, 0.46, iron)
        for (const dy of [0.08, 0.17, 0.26]) panel(f, x - 0.29, y + dy, x + 0.29, y + dy + 0.045, 0.478, roof)
      }
    }
    arc(f, x, 20.12, 0.91, 0.16, 0.09, stone)
    arc(f, x, 20.12, 0.59, 0.085, 0.12, trim, 0.09)
    // Carry both orders of the pale arch down to the sill course.
    for (const side of [-1, 1]) {
      const q = x + side * 0.6325
      box(q - 0.0425, 18.44, -0.1, q + 0.0425, 20.12, 0.16, stone)
      const p = x + side * 0.96
      box(p - 0.074, 18.4, -0.01, p + 0.074, 20.15, 0.24, stone)
      box(p - 0.123, 20.03, 0, p + 0.123, 20.21, 0.3, trim)
      box(p - 0.13, 17.91, 0, p + 0.13, 18.14, 0.26, shade)
    }
  }
  box(29.66, 21.14, -0.08, w, 21.29, 0.34, shade)
  box(29.52, 21.29, -0.64, w, 21.49, 0.44, stone)
  for (let x = 29.97; x + 0.12 <= w; x += 0.51) box(x, 21.49, -0.16, x + 0.12, 21.67, 0.24, trim)
}

function westWall(f) {
  const { box } = f
  westSash(f, 3.13, 10.48, 14.59, 1.1)
  for (const x of [2.11, 2.83, 3.55, 4.17]) box(x - 0.066, 10.57, 0, x + 0.066, 14.59, 0.23, iron)
  arc(f, 3.13, 14.62, 1.32, 0.3, 0.1, glass)
  for (const p of [1.51, 4.45]) box(p, 10.26, -0.06, p + 0.3, 14.65, 0.25, stone)
  box(1.22, 10.15, -0.1, 5.02, 10.39, 0.55, trim)
  for (const x of [1.66, 3.13, 4.6]) box(x - 0.13, 9.64, 0, x + 0.13, 10.15, 0.33, shade)
  box(6.92, 17.37, 0, 29.74, 17.58, 0.19, stone)
  box(0.04, 18.88, -0.58, 29.79, 19.11, 0.22, trim)
  for (const x of [15.47, 19.3]) {
    box(x - 0.16, 15.71, 0, x + 0.16, 16.12, 0.47, shade)
    box(x - 0.24, 16.12, -0.16, x + 0.24, 16.28, 0.61, stone)
  }
  // Silhouette of the crest. The oblique photograph does not resolve the carving.
  box(12.91, 18.94, -0.43, 23.9, 19.82, 0.15, brick)
  box(12.77, 19.82, -0.56, 24.04, 19.98, 0.31, stone)
  for (const x of [13.24, 15.52, 17.78, 20.04, 22.3]) box(x, 18.36, 0, x + 0.26, 18.94, 0.28, shade)
  arc(f, 18.56, 19.98, 1.62, 0.29, 0.03, shade)
  arc(f, 18.56, 19.98, 1.09, 0.14, 0.08, brick, 0.03)
  for (const x of [13.23, 16.25, 20.82, 23.42]) {
    box(x - 0.17, 19.93, -0.28, x + 0.17, 20.54, 0.19, stone)
    box(x - 0.23, 20.54, -0.38, x + 0.23, 20.71, 0.28, trim)
  }
}

function gallery(f, l, r, y, h, depth, bays) {
  const { box, face } = f
  box(l, y, -0.23, r, y + 0.18, depth, iron)
  box(l, h - 0.1, -0.16, r, h + 0.04, depth, iron)
  box(l, y + 0.16, -0.02, r, h, 0.18, plinth)
  for (const a of [y + 0.31, y + 1.14, h - 0.18]) box(l, a, depth - 0.09, r, a + 0.075, depth + 0.04, iron)
  for (let i = 0; i <= bays; i++) {
    const x = l + (r - l) * i / bays
    box(x - 0.054, y, depth - 0.12, x + 0.054, h, depth + 0.055, iron)
    if (i === bays) continue
    for (let j = 1; j < 8; j++) {
      const p = x + (r - l) * j / (8 * bays)
      box(p, y + 0.18, depth - 0.07, p + 0.037, y + 1.15, depth - 0.01, iron)
    }
  }
  for (const x of [l, r]) {
    box(x - 0.045, y + 1.13, 0, x + 0.045, y + 1.22, depth, iron)
    face([[x, h + 0.64, 0], [x, h, 0], [x, h, depth + 0.18]], shade)
    for (let j = 1; j < 8; j++) {
      const p = depth * j / 8
      box(x - 0.027, y, p, x + 0.027, y + 1.13, p + 0.04, iron)
    }
  }
  face([[l, h + 0.64, 0], [r, h + 0.64, 0], [r, h, depth + 0.18], [l, h, depth + 0.18]], tile)
  for (let x = l + 0.08; x < r - 0.09; x += 0.22) {
    box(x, h - 0.02, depth + 0.17, x + 0.1, h + 0.07, depth + 0.27, tile)
  }
  box(l - 0.09, h - 0.095, depth - 0.15, r + 0.09, h + 0.04, depth + 0.23, iron)
}

function lowerWall(f) {
  const { box, length: w } = f
  // No boards or advertising. Keep the obscured entrance in deep shadow.
  box(0.24, -0.62, -0.04, 32.38, 3.47, 0.07, 0x2c2421)
  for (const x of [0.44, 8.21, 17.22, 23.57, 31.68]) {
    box(x, -0.67, 0, x + 0.42, 3.49, 0.32, plinth)
  }
  box(0.48, 3.35, -0.17, 23.94, 3.74, 3.72, iron)
  box(0.49, 3.74, -0.14, 23.93, 3.82, 3.75, shade)
  box(32.14, -0.61, -0.05, w, 3.35, 0.046, 0x211b1b)
  for (let i = 0; i < 8; i++) {
    const y = i * 0.418
    for (let x = 32.16 - (i % 2) * 0.51; x < w; x += 1.02) {
      box(Math.max(x, 32.16), y, -0.04, Math.min(x + 0.96, w), y + 0.36, 0.15, 0x554945)
    }
  }
  box(32.05, 3.34, -0.09, w, 3.57, 0.38, iron)
  box(0, 4.31, -0.07, w, 4.45, 0.16, stone)
  gallery(f, 14.72, 25.65, 8.64, 11.42, 1.68, 6)
  gallery(f, 21.83, 32.26, 3.84, 6.04, 1.79, 6)
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  envelope(f, spec.ring)
  westWall(f)
  eastWall(f)
  lowerWall(f)
}
