import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { curtainGrid } from '../../kit/curtain.js'
import { panel } from '../../kit/panel.js'
import { roofCap } from '../../kit/roofs.js'

const stone = 0xe4dfd3, sill = 0x857e73, shadow = 0x28262a
const lights = [0x393c42, 0x33363a, 0x47484a, 0x343940, 0x3f4246, 0x32353b, 0x414142]

function screen(f, n, levels, top, pier) {
  const half = 0.65, z = 0.105
  const bays = Array.from({ length: n + 1 }, (_, i) => half + i * (f.length - 2 * half) / n)
  // The lighter band on each floor stops behind the uprights. The nearly
  // black slab edge is visible through the same slots, below the band.
  curtainGrid(f, {
    bays, levels, z, bottom: 16.35,
    glass: (i, j) => lights[(3*i + 4*j + Math.floor(j/3)) % lights.length],
    mullion: { half, back: -0.16, front: 0.48, color: pier },
    rail(h) {
      panel(f, half, h-1.51, f.length-half, h, z+0.025, 0x655f5a)
      panel(f, half, h-0.27, f.length-half, h, z+0.05, shadow)
    },
  })
  f.box(0, levels.at(-1), -0.15, f.length, top, 0.6, stone)
  f.box(0, 15.67, -0.15, f.length, 16.35, 0.6, sill)
}

export function draw(m, { ring, fit }) {
  const { rim, deck, plant } = fit
  const levels = Array.from({ length: 49 }, (_, j) => 20.35 + 4*j)
  const frames = ring.map((a, i) => rowFrame(m, a, ring[(i+1)%ring.length], -0.68))
  for (const [i, f] of frames.entries()) {
    // Preserve the entire stepped plan, including the four narrow returns.
    const n = fit.bays[i]
    // The podium and the tower share their west edge. Recess the hidden
    // skirt there; on the north step allow for rounding at the tile clip.
    if (i === 0) panel(f, 0, -1.32, f.length, 15.67, -0.08, shadow)
    panel(f, 0, i === 0 ? 15.67 : -1.32, f.length, rim, i === 9 ? 0.085 : 0, shadow)
    if (n) screen(f, n, levels, rim, i >= 7 ? 0x9ca7b0 : stone)
    else {
      f.box(0, 16.35, -0.11, 0.37, rim, 0.19, stone)
      f.box(0, rim-0.82, -0.13, f.length, rim, 0.21, stone)
    }
  }

  // A high outer screen surrounds a lower service deck. Heights are
  // sampled separately; do not fill the entire plan to the central peak.
  const f = frames[0], [a, b] = ring
  const dx = b[0]-a[0], dz = b[1]-a[1]
  const k = TILE / 4096 / Math.hypot(dx, dz)
  const outline = ring.map(([x,z]) => [
    ((x-a[0])*dx + (z-a[1])*dz)*k, ((z-a[1])*dx - (x-a[0])*dz)*k,
  ])
  const well = [[4,-4], [27,-4], [27,-86], [4,-86]]
  roofCap(f, outline, rim, 0xb4b3ad, well)
  roofCap(f, well, deck, 0x737578)
  for (const [i, [x,z]] of well.entries()) {
    const [u,v] = well[(i+1)%4]
    f.face([[x,deck,z],[u,deck,v],[u,rim,v],[x,rim,z]], 0x868789)
  }
  for (const [x,d,w,e,h] of plant) f.box(x, deck, -e, w, h, -d, 0x999a98)
}
