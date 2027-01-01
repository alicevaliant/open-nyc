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

// Pale patches in the rectified park view. Each row lists the vertical
// portion of the light (bottom to top), then half-open pane runs counted
// from the south. Only the exposed bays are read through the reflections.
const lowerLights = [[16, 19], [21, 24], [26, 29], [31, 34], [36, 39]]
const lightRuns = new Map([
  [38.1, [0, 0.7, lowerLights]],
  [43.6, [0, 0.7, lowerLights]],
  [49.1, [0, 0.7, [[16, 19], [21, 24], [26, 29], [36, 39]]]],
  [54.6, [0.64, 1, [[16, 19], [31, 33], [37, 39]]]],
  [76.9, [0.26, 1, [[0, 2], [3, 4], [6, 9]]]],
  [98, [0, 0.43, [[12, 14], [15, 18]]]],
  [102.8, [0, 0.78, [[2, 5]]]],
  [139.2, [0.24, 1, [[7, 8], [12, 15]]]],
  [143.1, [0.25, 1, [[0, 3], [8, 10], [13, 17], [19, 20]]]],
])

function ribbon(frame, row, pitch, y, t, depth, glass, warm) {
  const [bottom, top, runs] = lightRuns.get(row)
  const low = y + bottom * (t - y), high = y + top * (t - y)
  const step = depth - 0.08
  let last = 0
  for (const [a, b] of runs) {
    const l = a * pitch / 5, r = b * pitch / 5
    if (l > last) panel(frame, last, y, l, t, depth, glass, 9.375)
    if (bottom > 0) panel(frame, l, y, r, low, depth, glass, 9.375)
    if (top < 1) panel(frame, l, high, r, t, depth, glass, 9.375)
    rectReveal(frame, l, low, r, high, { from: depth, to: step, color: joint })
    panel(frame, l, low, r, high, step, row < 60 ? 0x6d999f : 0x9fc9c6, 9.375)
    last = r
  }
  if (warm) {
    panel(frame, pitch, y, frame.length, t, depth, 0xaf9171, 9.375)
    // Fine divisions stand out light against the warm row, not the dark run above.
    for (let i = 6; i < 40; i++) {
      if (i % 5 === 0) continue
      const x = i * pitch / 5
      frame.box(x - 0.055, y, 0.04, x + 0.055, t, 0.105, rail)
    }
  } else {
    panel(frame, last, y, frame.length, t, depth, glass, 9.375)
  }
}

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
    if (front && lightRuns.has(center)) {
      ribbon(frame, center, pitch, y, t, depth, glass, warm)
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
