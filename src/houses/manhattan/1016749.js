import { panel } from '../../kit/panel.js'
import { sashFrame } from '../../kit/sash.js'
import { rowFrame } from '../../row-frame.js'

const bronze = 0x29272c, fin = 0x39343a, dark = 0x1c1f28

function curtain(f, n, edge, crown) {
  const { face, length: w, box } = f
  const margin = n === 6 ? 0.32 : 0.65
  const step = (w - 2 * margin) / n
  // The long north return catches a much paler reflection, even across its bands.
  const north = edge === 3
  const glass = north ? 0x9db5ca : 0x6b7380
  const spandrel = north ? 0x788795 : 0x525058
  const start = crown - 9.66 - 31 * 3.94
  // Carry the unobserved ends in the same bronze rhythm. The adjoining
  // lower map wing already occupies most of the north base.
  panel(f, 0, -1, w, crown, 0, dark)
  panel(f, margin, crown - 9.66, w - margin, crown, 0.075, 0x353641)
  for (let i = 0; i <= n; i++) {
    const x = margin + i * step
    box(x - 0.095, 0, 0, x + 0.095, crown, 0.32, bronze)
    panel(f, x - 0.04, start, x + 0.04, crown, 0.34, 0x555056)
    if (i === n) continue
    const m = x + step / 2
    // A single blade per bay, masked at each floor by the projecting spandrel.
    box(m - 0.031, start, 0.09, m + 0.031, crown - 9.66, 0.19, bronze)
    panel(f, m - 0.056, 0, m + 0.056, start - 4, 0.1, bronze)
  }
  for (const x of [0, w - 0.19]) box(x, -0.3, 0, x + 0.19, crown, 0.31, bronze)
  for (let j = 0; j < 31; j++) {
    const y = start + j * 3.94
    const sill = y + 1.36, head = y + 3.94
    // Only the two horizontal returns are needed: corner posts close the ends.
    panel(f, 0, y, w, sill, 0.23, spandrel)
    face([[0, sill, 0.23], [w, sill, 0.23], [w, sill, 0.094], [0, sill, 0.094]], fin)
    face([[0, head, 0.094], [w, head, 0.094], [w, head, 0.23], [0, head, 0.23]], dark)
    panel(f, 0, sill, w, head, 0.094, glass, 9.375)
    sashFrame(f, 0, sill, w, head, { rails: [0.08, 0.153, bronze], at: [sill + 0.82, sill + 1.68] })
    // Only a few lights change tone against the continuous ribbons.
    for (let i = (j * 5 + edge) % 7; i < n; i += 7) {
      const x = margin + i * step + (j % 2) * step / 2
      panel(f, x, sill, x + step / 2, head, 0.126, north ? 0x8ca4b8 : 0x707782, 9.375)
    }
  }
  {
    const l = north ? w - 6.5 : 0
    panel(f, l, 0, w, 5.8, 0.045, 0x32404a, 9.375)
    for (const h of [0.4, 2.8, 5.65]) box(l, h, 0, w, h + 0.13, 0.16, bronze)
    for (let j = 0; j < 8; j++) {
      const y = 5.8 + j * 3.78
      panel(f, l, y + 1, w, y + 3.78, 0.043, 0x3b4853, 9.375)
      panel(f, l, y + 2.82, w, y + 2.94, 0.069, bronze)
    }
  }
  box(0, start - 0.18, -0.3, w, start, 0.38, bronze)
  box(0, crown - 9.82, 0, w, crown - 9.66, 0.25, fin)
  box(0, crown - 0.45, -0.3, w, crown, 0.35, fin)
}

export function draw(m, { ring, fit }) {
  const [a, b, c] = ring
  const end = rowFrame(m, a, b, fit.grade)
  const depth = rowFrame(m, b, c).length
  const { box, length: width } = end
  // Mechanical court, raised west bar and the higher southeast cluster.
  box(0, fit.roof - 0.55, -depth, width, fit.roof, 0, 0x737071)
  box(0, fit.roof, -8.8, width, fit.crown, 0, fin)
  box(width - 5.4, fit.roof, -47, width - 0.35, 174.61, -35, 0x565359)
  box(width - 5.5, fit.roof, -27, width - 0.4, fit.crown, -8.8, fin)
  for (let i = 0; i < 4; i++) {
    const frame = rowFrame(m, ring[i], ring[(i + 1) % 4], fit.grade)
    curtain(frame, i % 2 ? 18 : 6, i, fit.crown)
  }
}
