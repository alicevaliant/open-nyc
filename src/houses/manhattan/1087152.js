import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { corniceBands } from '../../kit/cornice.js'
import { panel } from '../../kit/panel.js'
import { rowFrame } from '../../row-frame.js'

const grade = -0.68, deck = 9.6, coping = 10.24
const dark = 0x26393c, trim = 0x9caaa6, light = 0xd5d8cd, seam = 0x77817f

// Street glass runs behind the projecting verticals. The narrow top and
// bottom rails are distinct from the opaque green-grey spandrel between floors.
function curtain(f, north) {
  const { box, length } = f
  const count = Math.round(length / 2)
  const grid = north
    ? [0, ...Array.from({ length: 17 }, (_, i) => 2.08 + 2 * i), length]
    : Array.from({ length: count + 1 }, (_, i) => length * i / count)
  box(0, -0.55, 0, length, 0.17, 0.095, seam)
  box(0, 3.31, 0, length, 5.06, 0.085, 0x596e69)
  for (let i = 0; i < grid.length - 1; i++) {
    const a = grid[i], b = grid[i + 1]
    panel(f, a, 0.17, b, 3.31, 0.035, 0x20313c, 9.375)
    panel(f, a, 5.06, b, 8.27, 0.035, 0x192c2e, 9.375)
    panel(f, a + 0.08, 3.92, b - 0.08, 5, 0.098, 0x677e70)
    // Short panels above the window heads, arranged in three courses.
    for (let col = 0; col < 2; col++) {
      const u = a + (b - a) * col / 2, v = u + (b - a) / 2
      for (const [y, t] of [[8.5, 8.91], [8.97, 9.53], [9.59, 10.19]])
        panel(f, u + 0.026, y, v - 0.026, t, 0.27, 0xe4dfd1)
    }
  }
  // The green panels stop above a broad lower rail. A shadow joint
  // separates them from its proud top edge (photo rows 632–637).
  corniceBands(f, 0, length, 3.21, [
    [3.33, 0.02, 0.18, trim],
    [3.61, 0.04, 0.14, 0x84928d],
    [3.81, 0.03, 0.19, trim],
    [3.92, 0.06, 0.112, 0x334741],
  ])
  box(0, 0.19, 0.02, length, 0.27, 0.14, trim)
  box(0, 5.03, 0.02, length, 5.15, 0.14, trim)
  box(0, 5.47, 0.02, length, 5.65, 0.15, trim)
  for (const x of grid) {
    const l = Math.max(0, x - 0.066), r = Math.min(x + 0.066, length)
    box(l, 0.14, 0, r, 8.35, 0.215, seam)
    // The bright uprights above the apron have narrow dark shoulders
    // against both the upper lights and the opaque panels.
    box(Math.max(0, x - 0.13), 3.78, 0.025, Math.min(length, x + 0.13), 8.21, 0.126, 0x334741)
    panel(f, l, 0.15, r, 8.3, 0.224, trim)
    panel(f, l, 0.15, l + 0.024, 8.3, 0.231, light)
  }
  // Step back beneath the pale fascia before the glazing begins.
  corniceBands(f, 0, length, 8.13, [
    [8.26, 0.02, 0.18, seam],
    [8.38, 0.11, 0.26, 0x69726e],
    [8.5, -0.04, 0.31, light],
    [10.2, -0.25, 0.238, 0xc4c0b5],
    [coping, -0.26, 0.29, light],
  ])
  if (north) {
    for (const x of grid) box(x - 0.025, 10.21, -0.15, x + 0.025, 10.98, -0.1, seam)
    box(0, 10.95, -0.16, length, 11.01, -0.09, seam)
  }
}

export function draw(batch, { ring }) {
  // Concave podium only. The adjoining tower parts keep their own map meshes.
  const unit = TILE / 4096
  const top = ring.map(([x, z]) => batch.vertex(x * unit, grade + deck, z * unit, 0x686865, 1, 5))
  for (const id of earcut(ring.flat())) batch.indices.push(top[id])
  for (let i = 0; i < ring.length; i++) {
    const f = rowFrame(batch, ring[i], ring[(i + 1) % ring.length], grade)
    f.face([[0, -1.32, 0], [f.length, -1.32, 0], [f.length, deck, 0], [0, deck, 0]], dark)
    if (i === 0 || i === 1 || i === ring.length - 1) curtain(f, i === 0)
  }
}
