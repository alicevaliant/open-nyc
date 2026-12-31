import earcut from 'earcut'
import { panel } from '../../kit/panel.js'
import { rectReveal } from '../../kit/sash.js'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const grade = -0.68
const spandrel = 0x93c9c8, rail = 0xc2dfd8, joint = 0x38646e

// A deeper dark pair repeats the run of three just below the crown. Below
// the warm strip, a taller ribbon interrupts the four short ones above it.
function halfHeight(center, high, dark, front) {
  if (dark) return front ? 1.43 : 1.53
  if (high) return 1.04
  if (center < 10) return 2.36
  if (!front) return 1.44
  if (center === 76.9) return 1.78
  if (center === 71.1 || (center >= 82 && center <= 98)) return 1.19
  if (center >= 38 && center <= 66) return 1.6
  return 1.44
}

// First wide bay alone: the pale division falls on the second mullion.
const splitRows = new Set([71.1, 82.3, 87.6, 93, 173.1, 176.6])

function curtain(frame, fit, bays, front) {
  const { box, length } = frame
  const pitch = length / bays
  const rows = [...fit.lower, fit.strip, ...fit.upper]
  let last = -1.32
  for (const center of rows) {
    const warm = center === fit.strip
    const high = center > fit.strip
    const dark = (center >= 162 && center < 170) || (front && center >= 147 && center <= 151)
    const half = halfHeight(center, high, dark, front)
    const y = center - half, t = center + half
    const depth = front && !high && center >= 38 ? -0.12 : 0
    const glass = dark ? 0x214353 : high ? 0x346676 : depth ? 0x305d6d : 0x2b5465

    if (front && last < 107 && y > 107) {
      // The left-hand stack continues through the otherwise solid band.
      panel(frame, pitch, last, length, y, 0, spandrel)
      panel(frame, 0, last, pitch, 105.6, 0, spandrel)
      panel(frame, 0, 105.6, pitch, 108.4, 0, glass, 9.375)
      panel(frame, 0, 108.4, pitch, y, 0, spandrel)
    } else {
      panel(frame, 0, last, length, y, 0, spandrel)
    }
    if (depth) {
      rectReveal(frame, 0, y, length, t, { to: depth, color: joint, light: [1.1, 0.95, 0.95, 0.95] })
    }
    if (front && warm) {
      panel(frame, 0, y, pitch, t, depth, glass, 9.375)
      panel(frame, pitch, y, length, t, depth, 0xaf9171, 9.375)
    } else {
      panel(frame, 0, y, length, t, depth, glass, 9.375)
    }
    if (front && splitRows.has(center)) {
      const x = 2 * pitch / 5
      box(x - 0.28, y + 0.01, -0.02, x + 0.28, t - 0.01, 0.14, rail)
    }
    if (depth) {
      box(0, y - 0.27, -0.04, length, y + 0.02, 0.11, 0xa9d1ce)
    } else {
      panel(frame, 0, y, length, y + 0.1, 0.045, joint)
    }
    box(0, t - 0.07, -0.03, length, t + 0.07, warm ? 0.17 : 0.105, rail)
    if (!depth && !high && !warm) panel(frame, 0, t + 0.55, length, t + 0.62, 0.028, 0x729fa3)
    last = t
  }
  panel(frame, 0, last, length, fit.roof, 0, spandrel)
  box(0, fit.roof - 0.22, -0.06, length, fit.roof, 0.16, rail)

  // Five sublights per wide bay. Project the pale ribs beyond the sill bars.
  for (let i = 0; i <= bays * 5; i++) {
    const major = i % 5 === 0, x = i * pitch / 5
    const radius = major ? 0.145 : 0.039
    box(Math.max(0, x - radius), -0.29, front ? -0.13 : -0.035, Math.min(length, x + radius), fit.roof - 0.25,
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
