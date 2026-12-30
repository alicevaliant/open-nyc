import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const grade = -0.68
const spandrel = 0x93c9c8, rail = 0xc2dfd8, joint = 0x38646e

// The photographed wall changes its rhythm at the warm strip. The lower
// ribbons are taller and further apart; the screen tightens toward the crown.
function curtain(frame, fit, bays, front) {
  const { face, box, length } = frame
  const pitch = length / bays
  const panel = (x, y, r, t, z, color, kind = 0) =>
    face([[x, y, z], [r, y, z], [r, t, z], [x, t, z]], color, kind)
  const rows = [...fit.lower, fit.strip, ...fit.upper]
  let last = -1.32
  for (const center of rows) {
    const warm = center === fit.strip
    const high = center > fit.strip
    const dark = center >= 162 && center < 170
    const half = high ? (dark ? 1.53 : 1.04) : center < 10 ? 2.36 : 1.44
    const y = center - half, t = center + half
    panel(0, last, length, y, 0, spandrel)
    for (let i = 0; i < bays; i++) {
      const bronze = front && warm && i > 0
      const glass = bronze ? 0xaf9171 : dark ? 0x214353 : high ? 0x346676 : 0x2b5465
      panel(i * pitch, y, (i + 1) * pitch, t, 0, glass, 9.375)
    }
    panel(0, y, length, y + 0.1, 0.045, joint)
    box(0, t - 0.07, -0.03, length, t + 0.07, warm ? 0.17 : 0.105, rail)
    if (!high && !warm) panel(0, t + 0.55, length, t + 0.62, 0.028, 0x729fa3)
    last = t
  }
  panel(0, last, length, fit.roof, 0, spandrel)
  box(0, fit.roof - 0.22, -0.06, length, fit.roof, 0.16, rail)

  // Five sublights per wide bay. Project the pale ribs beyond the sill bars.
  for (let i = 0; i <= bays * 5; i++) {
    const major = i % 5 === 0, x = i * pitch / 5
    const radius = major ? 0.145 : 0.039
    box(Math.max(0, x - radius), -0.29, -0.035, Math.min(length, x + radius), fit.roof - 0.25,
      major ? 0.24 : 0.064, major ? rail : 0x77a3a8)
  }
}

export function draw(batch, { ring, fit }) {
  const edge = (i) => rowFrame(batch, ring[i], ring[(i + 1) % ring.length], grade)
  curtain(edge(0), fit, 8, true)
  for (const i of [1, 7]) curtain(edge(i), fit, 4, false)

  // Rear returns start at the adjacent 12 m map roofs. The higher central
  // polygon, feature 1378929962, already supplies the back of the building.
  for (const i of [2, 3, 5, 6]) {
    const f = edge(i)
    f.face([[0, 12 - grade, 0], [f.length, 12 - grade, 0],
      [f.length, fit.roof, 0], [0, fit.roof, 0]], 0x739b9c)
  }
  const roof = [...ring.slice(0, 5), ...fit.stackFront, ...ring.slice(5)]
  const ids = roof.map(([x, z]) =>
    batch.vertex(x * TILE / 4096, grade + fit.roof, z * TILE / 4096, 0x81969a, 1, 5))
  for (const i of earcut(roof.flat())) batch.indices.push(ids[i])
}
