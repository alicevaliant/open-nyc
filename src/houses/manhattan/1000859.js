import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const stone = 0xd7d2c9, edge = 0xeae4d8, frame = 0x202935
const panel = 0x283743, shadow = 0x3e464b

// Looking across Old Slip, Hanover Square is left of the corner and Water Street right.
function curtain({ face, box, length }, n, fit, side) {
  const { deck, screen, lintel, rows } = fit
  const inset = 0.41, step = (length - 2 * inset) / n
  const exposed = side === 0 || side === 3
  function flat(l, b, r, t, z, tint, kind = 0) {
    face([[l, b, z], [r, b, z], [r, t, z], [l, t, z]], tint, kind)
  }
  // Opaque spandrels alternate with recessed glass. Only the square face has
  // a clearly visible continuous dark band through the light openings.
  const rise = (deck - lintel) / rows
  flat(0, lintel, length, deck, -0.04, panel)
  for (let i = 0; i < n; i++) {
    const l = inset + step * i, r = l + step
    for (let j = 0; j < rows; j++) {
      const y = lintel + j * rise
      if (side === 3 && j === 7) {
        flat(l, y + 0.11, r, 37.1, 0, 0x475e72, 9.375)
        flat(l, 37.1, r, 40.2, 0, 0x131b23)
        continue
      }
      const glass = side === 0 ? 0x30465e : 0x475e72
      const bottom = side === 3 && j === 8 ? 40.2 : y + 0.11
      flat(l, bottom, r, y + rise - 0.99, 0, glass, 9.375)
      if (exposed) {
        const seam = l + step * (side === 0 ? 0.61 : 0.39)
        flat(seam - 0.035, bottom, seam + 0.035, y + rise - 0.97, 0.04, frame)
        flat(l, y + rise - 1.48, r, y + rise - 1.4, 0.052, frame)
      }
    }
    if (exposed) {
      face([[l, deck + 0.85, 0.01], [l + 0.17, deck + 0.85, 0.01],
        [r, screen - 1.25, 0.01], [r - 0.17, screen - 1.25, 0.01]], frame)
    }
  }
  for (let i = 0; i <= n; i++) {
    const x = inset + i * step
    box(x - 0.41, lintel - 0.02, -0.18, x + 0.41, screen - 0.8, 0.39, stone)
    flat(x - 0.4, lintel, x - 0.28, screen - 0.82, 0.41, edge)
    if (exposed) {
      for (let j = 1; j < rows; j += 2) {
        const y = lintel + rise * j
        flat(x - 0.41, y, x + 0.41, y + 0.042, 0.412, 0xa19c96)
      }
    }
    if (i % 3 === 0 || i === n) {
      box(Math.max(0, x - 0.57), -1, -0.12, Math.min(length, x + 0.57), 5.64, 0.3, stone)
    }
  }
  flat(0, -1.1, length, 5.65, 0, 0x21272c, 9.375)
  for (let x = 1.48; x < length; x += step / 2) flat(x - 0.043, 0, x + 0.043, 5.64, 0.05, frame)
  for (const h of [0.22, 3.4, 5.3]) box(0, h, 0, length, h + 0.11, 0.1, frame)
  box(0, 5.59, -0.22, length, lintel, 0.38, stone)
  box(0, lintel - 0.26, 0.36, length, lintel, 0.44, edge)
  // See through the top stage rather than filling the last tier with glass.
  for (const h of [deck + 0.75, deck + 1.35, screen - 2.62, screen - 1.6]) {
    box(0, h, -0.08, length, h + 0.13, 0.075, frame)
  }
  box(0, screen - 0.81, -0.26, length, screen, 0.42, edge)
  box(0, deck - 0.25, -0.15, length, deck + 0.5, 0.14, shadow)
}

export function draw(batch, { ring, fit }) {
  const frames = ring.map((p, i) => rowFrame(batch, p, ring[(i + 1) % 4], -0.68))
  const { waterBays, squareBays } = fit
  const counts = [waterBays, 13, waterBays, squareBays]
  frames.forEach((f, i) => curtain(f, counts[i], fit, i))
  batch.flat(ring.map(([x, z]) => [x * TILE / 4096, z * TILE / 4096]), fit.deck - 0.68, 0x8e918e, 5)
  // Simplified roof plant; the higher returns are local, not a full storey.
  const { box } = frames[0]
  for (const [l, a, r, d, h] of [[3.4, 4.3, 44.3, 14.6, 89.9], [4.4, 14.6, 15.5, 17.8, 89.9],
    [18.2, 9.1, 29.9, 23.8, 92.76], [36, 7.1, 42.2, 23.7, 92.73]]) {
    box(l, fit.deck, -d, r, h - 0.14, -a, 0x777d81)
    box(l - 0.08, h - 0.14, -d - 0.08, r + 0.08, h, -a + 0.08, 0x9a9b98, 5)
  }
}
