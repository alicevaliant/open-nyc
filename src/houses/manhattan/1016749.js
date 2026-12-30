import { rowFrame } from '../../row-frame.js'

const bronze = 0x29272c, fin = 0x39343a, dark = 0x1c1f28

function curtain({ face, length: w, box }, n, edge, crown) {
  const margin = n === 6 ? 0.32 : 0.65
  const step = (w - 2 * margin) / n
  const start = crown - 9.66 - 31 * 3.94
  function panel(l, y, r, h, z, color, kind = 0) {
    face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  }
  // Carry the unobserved ends in the same bronze rhythm. The adjoining
  // lower map wing already occupies most of the north base.
  panel(0, -1, w, crown, 0, dark)
  for (let i = 0; i <= n; i++) {
    const x = margin + i * step
    box(x - 0.095, 0, 0, x + 0.095, crown, 0.32, bronze)
    panel(x - 0.04, start, x + 0.04, crown, 0.34, 0x555056)
    if (i === n) continue
    const m = x + step / 2
    panel(x, crown - 9.66, x + step, crown, 0.075, 0x353641)
    panel(m - 0.031, start, m + 0.031, crown - 9.66, 0.19, bronze)
    panel(m - 0.056, 0, m + 0.056, start - 4, 0.1, bronze)
  }
  for (const x of [0, w - 0.19]) box(x, -0.3, 0, x + 0.19, crown, 0.31, bronze)
  for (let j = 0; j < 31; j++) {
    const y = start + j * 3.94
    panel(0, y, w, y + 1.06, 0.082, 0x525058)
    panel(0, y + 1.06, w, y + 3.94, 0.094, edge === 3 ? 0x8ca4b8 : 0x6b7380, 9.375)
    panel(0, y + 2.98, w, y + 3.06, 0.153, bronze)
    panel(0, y + 1.03, w, y + 1.13, 0.147, fin)
    // Only a few lights change tone against the continuous ribbons.
    for (let i = (j * 5 + edge) % 7; i < n; i += 7) {
      const x = margin + i * step + (j % 2) * step / 2
      panel(x, y + 1.15, x + step / 2, y + 2.97, 0.126, 0x707782, 9.375)
    }
  }
  {
    const l = edge === 3 ? w - 6.5 : 0
    panel(l, 0, w, 5.8, 0.045, 0x32404a, 9.375)
    for (const h of [0.4, 2.8, 5.65]) box(l, h, 0, w, h + 0.13, 0.16, bronze)
    for (let j = 0; j < 8; j++) {
      const y = 5.8 + j * 3.78
      panel(l, y + 1, w, y + 3.78, 0.043, 0x3b4853, 9.375)
      panel(l, y + 2.82, w, y + 2.94, 0.069, bronze)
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
