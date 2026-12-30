import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'
import { TILE } from '../../geo.js'

const grade = -0.68
const stone = 0xb6b3ac, edge = 0xd0cfc9, shade = 0x817f7e, bronze = 0x363a40
const glass = 0x354553, returnGlass = 0x526478

// Retain the city's procedural treatment outside the upper podium study.
function generated(m, a, b, length, h) {
  const { left, bays, code } = wallPlan(length, 45, 2, 0, 44, 1999)
  const at = ([x, z], y, u, light) => m.vertex(x * TILE / 4096, y, z * TILE / 4096, 0xaeadab, light, code, u)
  m.quad(at(a, -2, left, 0.63), at(b, -2, left + bays, 0.63),
    at(b, h + grade, left + bays, 0.91), at(a, h + grade, left, 0.91))
}

function upper(f, reverse, rows) {
  const { box, face, length } = f
  // Measure outwards along either elevation from the same glass corner.
  const x = s => reverse ? length - s : s
  function panel(l, y, r, h, z, color, kind = 0) {
    face([[x(l), y, z], [x(r), y, z], [x(r), h, z], [x(l), h, z]], color, kind, reverse ? 0.84 : 1)
  }
  function reveal(a, b, y, h, z, tint) {
    box(x(reverse ? b : a), y, 0, x(reverse ? a : b), h, z, tint)
  }
  const sill = 16.25
  panel(0, sill, length, 46.2, 0, stone)
  for (let y = sill + 0.7; y < 46.1; y += 1.38)
    panel(0, y, length, y + 0.028, 0.035, shade)
  for (const [y, h, depth, color] of [[sill, sill + 0.28, 0.23, shade], [45.06, 45.36, 0.21, shade],
    [45.36, 45.68, 0.32, edge], [46.15, 46.95, 0.13, stone], [46.95, 47.05, 0.18, edge]])
    reveal(0, length, y, h, depth, color)

  // Glazing wraps the arris. Beyond a single light, the taller stone ribs
  // separate pairs of lights; the mullion within each pair is shallower.
  const step = (length - 4.5) / 15
  function opening(l, r, corner = false) {
    for (const [y, h] of rows) {
      panel(l, y - 0.29, r, h + 0.83, 0.052, bronze)
      panel(l + 0.04, y, r - 0.04, h, 0.078, corner ? returnGlass : glass, 9.375)
      panel(l, y - 0.13, r, y - 0.055, 0.093, edge)
      panel(l, h + 0.11, r, h + 0.2, 0.097, stone)
      panel(l, h + 0.56, r, h + 0.66, 0.1, shade)
      if (corner) {
        reveal(l, r, y - 0.38, y - 0.29, 0.14, shade)
        reveal(l, r, h + 0.83, h + 0.96, 0.18, shade)
      }
    }
  }
  opening(0, 2.22, true)
  reveal(2.22, 2.7, sill, 45.32, 0.25, edge)
  opening(2.7, 3.68)
  for (let i = 0; i < 15; i++) {
    const a = 3.68 + i * step, b = a + step
    reveal(a, b - 2.47, sill + 0.14, 45.3, 0.29, stone)
    panel(a, sill + 0.34, a + 0.082, 45.25, 0.305, edge)
    for (const [y, h] of rows) {
      for (const t of [y - 0.3, y + 1.04, h + 0.28]) panel(a, t, b - 2.47, t + 0.042, 0.307, shade)
    }
    opening(b - 2.47, b - 1.46)
    reveal(b - 1.46, b - 1, sill + 0.14, 45.3, 0.19, stone)
    opening(b - 1, b)
  }
  reveal(length - 0.82, length, sill, 45.32, 0.28, stone)
}

export function draw(batch, { ring, fit }) {
  // The convex ground part alone. Its four-sided setback and every upper
  // octagonal part remain in the map, starting at world y=45.
  const points = ring.map(([x, z]) => [x * TILE / 4096, 46.2 + grade, z * TILE / 4096])
  const ids = points.map(([x, y, z]) => batch.vertex(x, y, z, 0x868787, 1, 5))
  for (let j = 2; j < ring.length; j++) batch.indices.push(ids[0], ids[j - 1], ids[j])
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length]
    const f = rowFrame(batch, a, b, grade), fitted = i === 0 || i === 4
    generated(batch, a, b, f.length, fitted ? 16.25 : 46.2)
    if (fitted) upper(f, i === 4, fit.rows)
  }
}
