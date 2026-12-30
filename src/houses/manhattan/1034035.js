import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { roofCap } from '../../kit/roofs.js'
import { dividedLight } from '../../kit/windows.js'
import { archHead } from '../../kit/arches.js'
import { corniceBands } from '../../kit/cornice.js'
import { TILE } from '../../geo.js'

const stone = 0xd5c9b6, trim = 0xc4b59d, brick = 0xa79580, shade = 0x705e50

function opening(f, x, y, height, arch, lower) {
  const w = lower ? .61 : .55, h = y + height
  panel(f, x - w - .06, y, x + w + .06, h + .07, .03, shade)
  dividedLight(f, x - w, y, x + w, h, .05, 0x39434a, {
    trim: lower ? trim : 0x998b79,
    edges: false,
    bars: [{ columns: lower ? 3 : 2, z: .07, half: .023 }, { rows: 2, z: .08, half: .036 }],
  })
  f.box(x - w - .12, y - .1, 0, x + w + .12, y, .16, trim)
  if (lower) {
    panel(f, x - w, y + .36, x + w, y + .41, .085, trim)
    f.box(x - w - .12, y - .22, 0, x + w + .12, y - .1, .1, trim)
  }
  if (!arch) return
  archHead(f, { x, spring: h, radius: w, rise: .75, segments: 8 }, ({ fan, band }) => {
    fan(.09, 0x897765)
    band(0, .09, 0, .19, shade)
    band(0, .19, .115, .19, trim)
  })
  f.box(x - .095, h + .64, .08, x + .095, h + .97, .24, stone)
  for (const side of [-1, 1]) {
    const a = x + side * (w + .06)
    f.box(a - .06, y, .02, a + .06, h, .17, trim)
    f.box(a - .115, h - .09, .03, a + .115, h + .03, .22, stone)
  }
}

// The near corner in the photograph belongs to the adjoining 175, not this ring.
export function draw(batch, { ring, bays }) {
  const frame = i => rowFrame(batch, ring[i], ring[(i + 1) % ring.length], -.68)
  for (let i = 0; i < ring.length; i++) {
    const f = frame(i)
    panel(f, 0, -.5, f.length, 10.36, 0, stone)
    panel(f, 0, 10.36, f.length, 46.28, 0, brick)
  }
  const f = frame(0), [a,b] = ring
  const dx = b[0] - a[0], dz = b[1] - a[1], scale = TILE / 4096 / Math.hypot(dx,dz)
  const outline = ring.map(([x,z]) => [((x-a[0])*dx + (z-a[1])*dz)*scale, ((z-a[1])*dx - (x-a[0])*dz)*scale])
  roofCap(f, outline, 46.28, 0x88837b)
  // The top level retreats from both street edges. The rear contour is approximate.
  const upper = [[0, -3.05], [33, -3.05], [33, -6], [21, -24.4], [10.7, -24.4],
    [16.6, -14.4], [12, -11.8], [9.2, -13], [0, -13]]
  roofCap(f, upper, 49.6, 0x918d82)
  for (let i = 0; i < upper.length; i++) {
    const [x, z] = upper[i], [u, v] = upper[(i + 1) % upper.length]
    f.face([[x, 46.28, z], [u, 46.28, v], [u, 49.6, v], [x, 49.6, z]], brick)
  }
  f.box(0, 46.28, -.27, f.length, 47.11, 0, trim)
  for (const x of bays) {
    opening(f, x, .52, 2.05, false, true)
    opening(f, x, 3.37, 2.81, true, true)
    opening(f, x, 7.72, 2.17, false, false)
    opening(f, x, 10.88, 2.1, false, false)
    opening(f, x, 14.41, 2.10, true, false)
    for (let j = 0; j < 10; j++) opening(f, x, 17.84 + 2.83*j, 1.88, false, false)
  }
  for (const y of [.36, 10.3, 13.56, 46.38]) {
    corniceBands(f, 0, f.length, y - .18, [
      [y, 0, .13, shade], [y + .13, 0, .24, trim], [y + .21, 0, .36, stone],
    ])
  }
  for (let x = .26; x < f.length - .1; x += .58) f.box(x - .1, 45.82, 0, x + .1, 46.2, .22, trim)
}
