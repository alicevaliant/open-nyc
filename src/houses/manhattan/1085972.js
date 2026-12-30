import earcut from 'earcut'
import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

// Madison and 42nd. Only the L-shaped podium; the map supplies the tower.
const deck = 42.22, crown = 44.67, base = 0.36, pitch = 2.36
const steel = 0x26333d, trim = 0xadb6bb, sill = 0x546474

function curtain({ face, box }, l, r, bays, corner, north) {
  const post = corner ? steel : trim, width = (r - l) / bays
  const colors = corner ? [0x203441, 0x314954] : north ? [0x4e6c88, 0x628da8] : [0x394854, 0x537380]
  box(l, -1.35, -0.22, r, base, 0.045, sill)
  for (let i = 0; i < 18; i++) {
    const h = deck - i * pitch, y = Math.max(base, h - pitch)
    for (let j = 0; j < bays; j++) {
      const a = l + width * j, b = a + width
      const glass = colors[i % 2]
      face([[a, y, 0], [b, y, 0], [b, h, 0], [a, h, 0]], glass,
        (i + j) % 4 ? 9.375 : 9.25, j % 3 ? 1 : 0.91)
    }
    const t = corner ? 0.1 : 0.045
    box(l, h - t, -0.06, r, h + t, corner ? 0.19 : 0.09, post)
  }
  for (let i = 0; i <= bays; i++) {
    const x = l + i * width, t = corner ? 0.11 : 0.042
    box(x - t, base, -0.1, x + t, corner ? crown : deck, corner ? 0.23 : 0.12, post)
    if (!corner) continue
    box(x - 0.026, base, 0.23, x + 0.026, deck, 0.245, sill)
  }
  if (!corner) {
    box(l, deck, -0.27, r, crown - 0.46, 0.065, 0xced1d1)
    box(l, crown - 0.46, -0.32, r, crown, 0.09, 0x78858e)
    for (let i = 0; i <= bays; i += 2) {
      const x = l + i * width
      box(x - 0.08, deck, 0.06, x + 0.08, crown, 0.15, trim)
    }
    return
  }
  for (const h of [deck + 1.12, crown - 0.13]) box(l, h - 0.12, -0.17, r, h + 0.12, 0.2, steel)
  for (const [x, end] of [[l, l + width], [r, r - width]]) {
    face([[x, crown, 0.22], [x, crown - 0.25, 0.22], [end, deck, 0.22], [end, deck + 0.25, 0.22]], steel)
  }
}

export function draw(batch, spec) {
  const ring = spec.ring
  const frames = ring.map((a, i) => rowFrame(batch, a, ring[(i + 1) % ring.length], -0.68))
  const [madison, north] = frames, w = madison.length
  curtain(madison, 0, 44.25, 26, false, false)
  curtain(madison, 44.25, w, 4, true, false)
  curtain(north, 0, 10.4, 3, true, true)
  curtain(north, 10.4, north.length, 30, false, true)

  // The lattice sits above the curtain and spans back to the roof shoulder.
  const { box } = madison
  for (let i = 0; i <= 8; i++) {
    const x = 44.25 + (w - 44.25) * i / 8
    box(x - 0.09, crown - 0.24, -10.4, x + 0.09, crown, -0.15, steel)
  }
  for (let i = 1; i <= 6; i++) {
    const z = -10.4 * i / 6
    box(44.25, crown - 0.42, z - 0.1, w, crown - 0.23, z + 0.1, sill)
  }
  box(44.25, deck, -10.4, w - 0.9, crown - 0.3, -1.2, 0x75838d, 5)

  // Keep the notch on the unphotographed west side.
  for (const f of frames.slice(2)) {
    const { length: b } = f
    f.face([[0, -1.35, 0], [b, -1.35, 0], [b, deck, 0], [0, deck, 0]], 0x53687a)
    for (let i = 0; i <= 8; i++) {
      const h = deck - 2 * pitch * i
      f.box(0, h - 0.19, -0.06, b, h, 0.08, sill)
    }
  }
  const roof = ring.map(([x, z]) => batch.vertex(x * TILE / 4096, deck - 0.68, z * TILE / 4096, 0x869197, 1, 5))
  for (const i of earcut(ring.flat())) batch.indices.push(roof[i])
}
