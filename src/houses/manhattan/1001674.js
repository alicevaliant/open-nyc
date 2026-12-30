import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { curtainGrid } from '../../kit/curtain.js'
import { roofCap } from '../../kit/roofs.js'

const deck = 164.1, base = 6.3, grade = -0.68
const enamel = 0xf3f2eb, rib = 0xe9e9e3, steel = 0x64727a
const lights = [0x3e5064, 0x43576e, 0x324861, 0x41526b, 0x394d66]

// Course centres read down from the roof. Interpolate within the two runs
// separately, allowing for a wider interval near the middle.
function level(i) {
  return i < 20 ? 161 - 3.737 * i : 85.9 - 4 * (i - 20)
}

function lobby(f, n) {
  const w = f.length
  const bays = Array.from({ length: n + 1 }, (_, i) => 0.25 + (w - 0.5) * i / n)
  curtainGrid(f, {
    bays, bottom: -1.32, levels: [2.9, 4.6, base], z: -0.48,
    glass: (_, i) => [0x344552, 0x273444, 0x1a2534][i],
    rail: y => panel(f, 0, y - 0.15, w, y, -0.41, steel),
    mullion: { half: 0.25, back: -0.06, front: 0.51, color: steel },
  })
  f.box(0, base - 0.24, -0.55, w, base + 0.15, 0.21, enamel)
}

function staggered(f) {
  const count = 60, w = f.length, pitch = w / count
  lobby(f, 20)
  panel(f, 0, base, w, deck, 0, 0x8594a5)
  for (let j = 0; j <= count; j++) {
    const x = j * pitch
    f.box(Math.max(0, x - 0.25), base, -0.02, Math.min(w, x + 0.25), deck, 0.18, rib)
    if (j === count) continue
    const l = x + 0.22, r = x + pitch - 0.22
    for (let i = 0; i < 40; i++) {
      const y = level(i)
      const glass = i === 26 ? 0x273142 : lights[(i * 2 + j) % lights.length]
      panel(f, l, y - 1.09, r, y + 1.09, 0.035, glass, 9.375)
      // The white bridges skip every other spandrel, shifting phase at each pier.
      if (i < 39 && (i + j) % 2) panel(f, l, level(i + 1) + 1.09, r, y - 1.09, 0.155, enamel)
    }
    if (!(j % 2)) {
      panel(f, l, level(0) + 1.09, r, deck, 0.155, enamel)
      panel(f, l, base, r, level(39) - 1.09, 0.155, enamel)
    }
  }
  panel(f, 0, deck - 0.4, w, deck, 0.2, enamel)
}

// The compressed Worth Street return reads as regular ranks of lights with
// bright jambs and deeply shaded feet, not another field of staggered slots.
function north(f) {
  lobby(f, 7)
  const step = f.length / 10
  panel(f, 0, base, f.length, deck, 0, 0xd7d6d1)
  for (let i = 0; i < 40; i++) {
    const y = level(i) - 1.09
    for (let j = 0; j < 10; j++) {
      const x = (j + 0.5) * step, l = x - 0.7, r = x + 0.7
      panel(f, l, y, r, y + 2.18, 0.035, lights[(j + i) % lights.length], 9.375)
      f.face([[l, y, 0], [l, y, 0.27], [l, y + 2.18, 0.27], [l, y + 2.18, 0]], enamel)
      f.face([[l, y, 0], [r, y, 0], [r, y, 0.27], [l, y, 0.27]], 0x414859)
    }
  }
}

export function draw(batch, { ring }) {
  const frames = ring.map((a, i) => rowFrame(batch, a, ring[(i + 1) % ring.length], grade))
  staggered(frames[0])
  north(frames[1])
  // The reentrant edges abut the taller, separately generated slab.
  for (const i of [3, 4, 5]) panel(frames[i], 0, -1.32, frames[i].length, deck, -0.05, steel)
  for (const i of [2, 6, 7]) {
    const f = frames[i]
    panel(f, 0, -1.32, f.length, base, 0, steel)
    panel(f, 0, base, f.length, deck, 0, rib)
    const n = Math.round(f.length / 1.56), step = f.length / n
    for (let j = 0; j < n; j++) {
      panel(f, j * step + 0.26, base + 1, (j + 1) * step - 0.26, deck - 1, 0.04, 0x657485, 9.375)
    }
  }
  const roof = rowFrame(batch, [0, 0], [1, 0], grade)
  roofCap(roof, ring.map(([x, z]) => [x * roof.length, z * roof.length]), deck, 0x87898b)
}
