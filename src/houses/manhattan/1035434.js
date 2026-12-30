import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const grade = -0.68, alloy = 0xd8e2db, reveal = 0x416575, roof = 0x777d79

// The photograph resolves the rhythm of the chamfer much better than that
// of the broad plane. On that plane the same module has darker, thinner caps.
function curtain({ face, length, box }, i, fit) {
  const side = i % 8
  const chamfer = side === 1 || side === 7
  const end = side === 2 || side === 6
  const broad = side === 0
  const count = chamfer ? 6 : end ? 4 : Math.round(length / 1.52)
  const pitch = length / count
  const tint = broad ? 0x396280 : chamfer ? 0x397383 : end ? 0x86abb0 : 0x2b5262
  const silver = broad ? 0x6c8c9e : chamfer || end ? alloy : 0x658592
  const half = broad ? 0.038 : 0.078
  const cap = broad ? 0.083 : 0.137
  function strip(l, y, r, top, z, color, kind = 0, light = 1) {
    face([[l, y, z], [r, y, z], [r, top, z], [l, top, z]], color, kind, light)
  }
  // No lobby or tenant detail is visible. Keep a plain dark base under the screen.
  const base = fit.firstJoint - 46 * fit.pitch
  strip(0, -1.4, length, base, 0, 0x29404d, 9.375)
  for (let j = 0; j < count; j++) {
    const l = pitch * j, r = l + pitch, c = (l + r) / 2
    strip(l, base, c, fit.screen, 0, tint, 9.375)
    strip(c, base, r, fit.screen, 0, tint - 0x040703, 9.375)
    strip(c - 0.019, base, c + 0.019, fit.screen, 0.018, reveal, 9.375)
    if (j > 0) {
      strip(l - half - 0.042, base, l + half + 0.042, fit.screen, 0.056, reveal, 9.375)
      for (const x of [l - half, l + half]) {
        face([[x, 0, 0], [x, 0, cap], [x, fit.screen, cap], [x, fit.screen, 0]], 0x758c99)
      }
      strip(l - half, 0, l + half, fit.screen, cap, silver, 0, 1.17)
    }
  }
  for (let j = 0; j <= 46; j++) {
    const y = fit.firstJoint - j * fit.pitch
    strip(0, y - 0.24, length, y, 0.024, chamfer ? 0x2e5b68 : 0x29465e, 9.375)
    strip(0, y, length, y + 0.071, 0.038, broad ? 0x7092a0 : 0x91b0b7, 9.375)
    if (j < 46) strip(0, y - 1.93, length, y - 1.87, 0.035, 0x345e70, 9.375)
  }
  for (const x of [0, length]) box(x - 0.045, 0, -0.029, x + 0.045, fit.screen, cap, silver)
  box(0, fit.screen - 0.16, -0.26, length, fit.screen, 0.12, alloy)
  strip(0, fit.deck, length, fit.screen - 0.12, -0.136, 0x576368)
}

export function draw(m, { ring, fit }) {
  for (let i = 0; i < ring.length; i++) {
    curtain(rowFrame(m, ring[i], ring[(i + 1) % ring.length], grade), i, fit)
  }
  const xy = ring.flat().map(x => x * TILE / 4096)
  const ids = ring.map((_, i) => m.vertex(xy[2 * i], grade + fit.deck, xy[2 * i + 1], roof, 1, 5))
  for (const i of earcut(xy)) m.indices.push(ids[i])
  // The laser strips are referenced to the opposite, East 48th Street edge.
  const { box } = rowFrame(m, ring[8], ring[9], grade)
  box(12.35, fit.deck - 0.03, -31.65, 21.7, fit.core, -5.3, 0x809196)
}
