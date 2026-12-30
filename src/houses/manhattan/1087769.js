import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { curtainGrid } from '../../kit/curtain.js'
import { panel } from '../../kit/panel.js'

const grade = -0.68, metal = 0x59636d, screen = 0x282f34
const west = [0x929da5, 0xa2a9ac, 0xabb0af, 0x9ba3a9, 0x87949f, 0x949da3]
const shade = [0x506376, 0x566879, 0x687987, 0x607282, 0x475869, 0x556779]

// The pale projecting boxes are separate features. Only the continuous
// glazing behind them and around the west corner belongs to this ring.
function wall(f, { levels, roof }, side) {
  const w = f.length, base = levels[0], head = levels.at(-1)
  const palette = side === 0 ? west : shade
  const bays = Array.from({ length: 13 }, (_, i) => w * i / 12)
  panel(f, 0, -0.6, w, base, 0, shade[0])
  curtainGrid(f, {
    bays, bottom: base, levels: levels.slice(1), z: 0,
    glass(col, row) {
      return palette[(col * 7 + Math.floor(row / 4) + Math.floor(col / 3)) % palette.length]
    },
    rail(h) {
      // Paired joints, separated by the shadow of the floor edge.
      panel(f, 0, h - 0.74, w, h, 0.018, side === 0 ? 0x89949e : 0x445566)
      panel(f, 0, h - 0.79, w, h - 0.68, 0.032, metal)
      f.box(0, h - 0.09, -0.018, w, h + 0.04, 0.073, metal)
    },
    mullion: { half: i => i % 12 === 0 ? 0.082 : 0.034, back: -0.015, front: 0.085, color: metal },
  })
  if (side === 0) panel(f, bays[9], head - 3.01, bays[10], head, 0.047, 0x26292c)

  panel(f, 0, head, w, roof, 0, screen)
  for (const x of bays) f.box(x - 0.051, head, -0.014, x + 0.051, roof, 0.105, 0x3e454d)
  f.box(0, roof - 0.15, -0.04, w, roof, 0.125, 0x191e23)
}

export function draw(batch, { ring, fit }) {
  for (const [i, a] of ring.entries()) {
    wall(rowFrame(batch, a, ring[(i + 1) % ring.length], grade), fit, i)
  }
  const rim = ring.map(([x, z]) => [x * TILE / 4096, z * TILE / 4096])
  batch.flat(rim, grade + fit.roof, 0x5b6468, 5)
}
