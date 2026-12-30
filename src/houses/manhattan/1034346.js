import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const grade = -0.68, deck = 140.6, rim = 150.3
const seam = 0x637284, spandrel = 0x8b99ab

// A folded strip with pointed ends, not a painted diamond on the glass.
function fold(face, x, y) {
  const low = [x, y - 2.69, 0], high = [x, y + 2.69, 0]
  const b = [x, y - 1.77, 0.37], t = [x, y + 1.77, 0.37]
  for (const sign of [-1, 1]) {
    const l = [x + sign * 0.47, y - 1.77, 0]
    const h = [x + sign * 0.47, y + 1.77, 0]
    face([low, b, l], 0x9c9c9d)
    face([l, b, t, h], sign < 0 ? 0xdeddd8 : 0xf2efe4)
    face([h, t, high], 0xe7e5dc)
  }
}

function curtain({ face, length: w, box }, lanes) {
  function panel(x, y, r, h, z, color, kind = 0) {
    face([[x, y, z], [r, y, z], [r, h, z], [x, h, z]], color, kind)
  }
  const step = w / (lanes - 0.32), pitch = 4.45
  // Continue the photographed rhythm around the longer returns of the site.
  // Stop above the separate street wings, which keep their own map geometry.
  const top = rim - 0.4 * pitch, base = top - 28 * pitch
  panel(0, -1.32, w, base, 0, 0x738393)
  panel(0, base, w, rim, 0, 0x8999ae, 9.375)
  for (let i = 1; i < lanes * 2; i++) {
    const x = (i / 2 - 0.15) * step
    panel(x - 0.045, base, x + 0.045, rim, 0.035, 0x6f7f93)
  }
  for (let j = 0; j < 28; j++) {
    const h = top - j * pitch
    panel(0, h - 0.63, w, h + 0.48, 0.025, spandrel)
    for (const y of [h - 0.63, h + 0.48]) panel(0, y - 0.048, w, y + 0.048, 0.057, seam)
    for (let i = 1 - j % 2; i < lanes; i += 2) {
      fold(face, (i + 0.35) * step, h - pitch / 2)
    }
  }
  panel(0, base, w, base + 0.45, 0.04, seam)
  box(0, deck, -0.38, w, rim - 0.25, -0.045, 0x637181)
  box(0, rim - 0.25, -0.46, w, rim, 0.12, 0xd7d9d6)
}

export function draw(m, { ring }) {
  for (let i = 0; i < 4; i++) {
    curtain(rowFrame(m, ring[i], ring[(i + 1) % 4], grade), i % 2 ? 15 : 13)
  }
  const { box } = rowFrame(m, ring[0], ring[1], grade)
  m.quad(...ring.map(([x, z]) => m.vertex(x * TILE / 4096, grade + deck, z * TILE / 4096, 0x707782, 1, 5)))
  // Group the roof returns into broad levels; individual equipment is unresolved.
  box(5, deck, -29, 36, 145.55, -9, 0x89939c, 5)
  box(15, 145.55, -28, 28, 149.15, -9.1, 0xa1aaae, 5)
  box(18.5, 149.15, -15.7, 27, 152.35, -9.4, 0x737d84, 5)
  box(10, deck, -42, 25, 145.4, -32.2, 0x88929a, 5)
}
