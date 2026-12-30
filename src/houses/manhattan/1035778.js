import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { curtainGrid } from '../../kit/curtain.js'
import { roofCap } from '../../kit/roofs.js'

const joint = 0x141e26, stone = 0x333a41, trim = 0x252932
const endGlass = [0x476471, 0x4c6874, 0x53717c, 0x4d6976]
const bevelGlass = [0x577c91, 0x5b8095, 0x628699, 0x56798c]

// The short end has two pronounced joints, two lights in and four further on.
// The diagonal starts its repeat at a partial group by the common corner.
function facade(f, side, { bottom, first, pitch, rows, roof, rim }) {
  const w = f.length
  const end = side === 0, bevel = side === 4
  const n = end ? 9 : bevel ? 34 : Math.round(w / 6.2)
  const bays = Array.from({ length: n + 1 }, (_, i) => {
    if (i === n) return w
    return w * i / (end ? 8.6 : bevel ? 33.5 : n)
  })
  const main = i => i === 0 || i === n || (end ? i % 4 === 2 : !bevel || (n - i) % 4 === 3)
  const glass = bevel ? bevelGlass : endGlass
  const levels = Array.from({ length: rows }, (_, i) => first + (i + 1) * pitch)
  panel(f, 0, bottom, w, first, 0, stone)
  panel(f, 0, 23.42, w, 24.46, 0.025, joint)
  panel(f, 0, 23.88, w, 24, 0.054, trim)
  curtainGrid(f, {
    bays, levels, bottom: first, z: 0,
    glass: (i, j) => glass[(i + Math.floor(i / 3) + 3 * j) % 4],
    rail(h) {
      panel(f, 0, h - 2.45, w, h, 0.04, bevel ? 0x3f5363 : stone)
      panel(f, 0, h - 2.51, w, h - 2.43, 0.071, trim)
      panel(f, 0, h - 0.09, w, h + 0.06, 0.083, joint)
    },
    mullion: { half: i => main(i) ? 0.063 : 0.023, back: -0.025, front: 0.032, color: trim },
  })
  panel(f, 0, levels.at(-1), w, rim, 0, stone)
  for (const [i, x] of bays.entries()) {
    if (main(i)) f.box(x - 0.065, bottom, 0.009, x + 0.065, rim, 0.107, joint)
  }
  // Inside of the screen above the lower roof deck.
  panel(f, 0, roof, w, rim, -0.25, 0x53565c)
  f.box(0, rim - 0.13, -0.27, w, rim, 0.12, 0x565858)
}

export function draw(m, { ring, fit }) {
  // Start at the retained map podium's world y=20, not at sidewalk grade.
  for (const [i, a] of ring.entries()) {
    facade(rowFrame(m, a, ring[(i + 1) % ring.length], fit.grade), i, fit)
  }
  const [[x, z], [X, Z]] = ring
  const front = rowFrame(m, ring[0], ring[1], fit.grade)
  const k = TILE / 4096 / Math.hypot(X - x, Z - z)
  const plan = ring.map(([u, v]) => [
    ((u - x) * (X - x) + (v - z) * (Z - z)) * k,
    ((v - z) * (X - x) - (u - x) * (Z - z)) * k,
  ])
  roofCap(front, plan, fit.roof, 0x8b8b85)
  front.box(-15, fit.roof - 0.1, -34, -4, fit.core, -22, 0x787a78)
}
