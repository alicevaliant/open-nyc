import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const deck = 166.66, courses = 86
const seal = 0x344f57, mullion = 0x395866, silver = 0x7c9ba2

// The plate faces the narrow southeast arris. Its two returns differ quite
// sharply in value, but the sky and reflections are not permanent markings.
const tint = [
  [0x779da3, 0x8babb0, 0x9cb7ba],
  [0x325260, 0x446775, 0x537589],
  [0x416874, 0x507584, 0x618698],
  [0x4f737c, 0x618591, 0x6f96a2],
  [0x426774, 0x5b7988, 0x7696a1],
  [0x3c5c65, 0x506e7a, 0x628390],
  [0x547277, 0x688a91, 0x78999e],
  [0x597778, 0x65898c, 0x7ca2a3],
]

function curtain(f, side) {
  const { face, box, length: w } = f
  const count = side % 2 ? 22 : 12
  const pitch = w / count
  // The four longer walls meet separate low bodies. Do not clad those bodies.
  // Keep the tower skin just off their shared edges where they meet.
  function strip(l, y, r, h, z, color, kind = 0, light = 1) {
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind, light)
  }
  strip(0, -1.32, w, 0.3, 0.016, seal)
  for (let i = 0; i < courses; i++) {
    const y = deck * i / courses, h = deck * (i + 1) / courses
    const colors = tint[side]
    const light = (i % 2 ? 0.96 : 1) * (0.72 + 0.32 * i / courses)
    const group = pitch * Math.round(count / 3)
    strip(0, y, group, h, 0.022, colors[1], 9.375, light)
    strip(group, y, w - group, h, 0.022, colors[2], 9.375, light)
    strip(w - group, y, w, h, 0.022, colors[1], 9.375, light)
    strip(0, y, w, y + 0.13, 0.064, side === 0 || side === 7 ? 0x4b6870 : seal)
    face([[0, y, 0.02], [w, y, 0.02], [w, y, 0.064], [0, y, 0.064]], colors[0])
    if (!(i % 2)) strip(0, y + 0.13, w, y + 0.17, 0.062, colors[0])
  }
  for (let i = 1; i < count; i++) {
    const x = i * pitch
    box(x - 0.068, 0, 0, x + 0.068, deck, 0.098, side === 1 ? seal : mullion)
    strip(x - 0.065, 0, x - 0.036, deck, 0.102, silver)
  }
  box(-0.06, -0.5, -0.054, 0.063, deck, 0.112, seal)
  box(0, deck - 0.18, -0.16, w, deck, 0.108, mullion)
  if (side === 0) {
    // The much darker vertical seams flanking the top of the bevel.
    for (const x of [0.19, w - 0.19]) {
      box(x - 0.086, 146.7, 0, x + 0.086, deck, 0.15, seal)
      strip(x - 0.055, 147, x - 0.014, deck, 0.153, silver)
    }
  }
}

export function draw(batch, { ring }) {
  const grade = -0.68
  for (let i = 0; i < ring.length; i++) {
    curtain(rowFrame(batch, ring[i], ring[(i + 1) % ring.length], grade), i)
  }
  // Flat octagonal shoulder, not the mechanical crown: the latter is still
  // a distinct generated part. Fan from the first vertex of the convex ring.
  const top = ring.map(([x, z]) => batch.vertex(x * TILE / 4096, grade + deck, z * TILE / 4096, 0x536166, 1, 5))
  for (let i = 2; i < top.length; i++) batch.indices.push(top[0], top[i - 1], top[i])
}
