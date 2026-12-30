import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'

const grade = -0.68
const frame = 0x908e89, pier = 0xc3cbc9, cap = 0xede8d7, shadow = 0x20232a

// Short ribbed cylinders to either end of each upright, proud of the cladding.
function drum({ face }, x, y) {
  const p = (i, h, r) => [x + r * Math.cos(i * Math.PI / 8), y + h, 0.24 + r * Math.sin(i * Math.PI / 8)]
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 9; j++) {
      const lo = j * 0.154, hi = lo + 0.154
      face([p(i, lo, 0.38), p(i + 1, lo, 0.38), p(i + 1, hi, 0.38), p(i, hi, 0.38)],
        j % 2 ? 0xf9f1db : 0x5e6062, 0, 0.96 + 0.14 * Math.cos(i * Math.PI / 8))
    }
    for (const h of [0, 1.386]) face([p(i, h, 0.38), p(i + 1, h, 0.38), p(0, h, 0)], frame)
  }
}

function avenue(f) {
  const { length: w, box } = f
  const step = (w - 1.7) / 5, sill = 5.84, head = 18.67, rise = (head - sill) / 8
  // A shadowed ground recess; the photograph does not resolve the doors.
  box(0, -1.32, -1.3, w, 4.1, -1.18, 0x222a32)
  box(0, 4.1, -1.24, w, 4.26, 0.19, 0x605d56)
  box(0, 4.26, -0.17, w, 20.25, -0.08, shadow)
  for (const [y, t] of [[4.26, sill], [head, 20.25]]) {
    box(0, y, -0.1, w, t, 0.14, cap)
    box(0, t - 0.08, 0.13, w, t, 0.195, frame)
  }
  for (let i = 0; i <= 5; i++) {
    const x = 0.85 + i * step
    const a = Math.max(0, x - 0.9), b = Math.min(w, x + 0.9)
    box(a, -1.32, -1.2, b, 4.1, -0.12, 0x544f4c)
    box(a, sill, -0.12, b, head, 0.12, pier)
    for (const j of [2, 4, 6]) {
      const y = sill + j * rise
      box(a, y - 0.055, 0.1, b, y + 0.055, 0.16, frame)
    }
    for (const l of [a, b - 0.12]) box(l, 4.25, 0.1, l + 0.12, 20.25, 0.22, frame)
    for (const y of [4.32, 18.62]) drum(f, x, y)
    if (i === 5) break
    const r = x + step - 0.9
    if (i % 2) {
      box(b, sill, -0.1, r, head, -0.03, 0x162942, 9.375)
      for (let j = 1; j < 8; j++) {
        const y = sill + j * rise
        box(b, y - 0.065, -0.04, r, y + 0.065, 0.085, frame)
      }
      for (const u of [b + 1.18, r - 1.18]) box(u - 0.07, sill, -0.04, u + 0.07, head, 0.09, frame)
    } else {
      // The central stone field spans two smaller edge panels vertically.
      for (const [l, right, rows] of [[b, b + 1.24, [0, 2, 4, 6, 8]],
        [b + 1.24, r - 1.24, [0, 2, 6, 8]], [r - 1.24, r, [0, 2, 4, 6, 8]]]) {
        for (let j = 1; j < rows.length; j++) {
          const y = sill + rise * rows[j - 1], top = sill + rise * rows[j]
          box(l, y, -0.11, right, top - 0.26, 0.025, 0x615f5a)
          box(l, top - 0.1, -0.09, right, top, 0.125, frame)
          if (right - l > 2) for (let n = 1; n < 4; n++) {
            const u = l + n * (right - l) / 4
            box(u - 0.012, y, 0.02, u + 0.012, top - 0.26, 0.048, 0x8d8a82)
          }
        }
      }
      for (const u of [b + 1.24, r - 1.24]) box(u - 0.065, sill, -0.1, u + 0.065, head, 0.14, frame)
    }
  }
}

export function draw(m, { ring }) {
  const f = rowFrame(m, ring[0], ring[1], grade)
  const outline = ring.map(p => p.map(u => u * TILE / 4096))
  const roof = grade + 20.15
  const ids = outline.map(([x, z]) => m.vertex(x, roof, z, 0xafa99a, 1, 5))
  for (const i of earcut(outline.flat())) m.indices.push(ids[i])
  // Preserve map perimeter; non-photographed side streets use shared generated bays.
  for (let i = 1; i < ring.length; i++) {
    const [x, z] = outline[i], [u, v] = outline[(i + 1) % ring.length]
    const len = Math.hypot(x - u, z - v)
    const { left, bays, code } = wallPlan(len, roof, 1, len > 100 ? 10 : 0, 5, 1963)
    m.quad(m.vertex(x, -2, z, 0xc5bfb3, 0.68, code, left),
      m.vertex(u, -2, v, 0xc5bfb3, 0.68, code, left + bays),
      m.vertex(u, roof, v, 0xc5bfb3, 0.91, code, left + bays),
      m.vertex(x, roof, z, 0xc5bfb3, 0.91, code, left))
  }
  avenue(f)
  // Bearing under the retained slab, then the three largest measured raised groups.
  const { box } = f
  box(30.95, 20.1, -137.6, 49.5, 20.7, -17.5, 0xa8a69d)
  box(3.4, 20.1, -115, 12.2, 23.36, -95, 0xc4bdb2)
  box(5.4, 20.1, -29, 9, 23.51, -10, 0xaeaaa3)
  box(9, 20.1, -29, 13.6, 26, -7.5, 0xc7c3b9)
  box(49.7, 20.1, -81.4, 59.5, 24.87, -42.7, 0xafa99d)
  box(50, 24.8, -73.8, 58.9, 27.46, -50, 0xaaa397)
  box(54, 27.4, -73.5, 55.7, 29.46, -50.3, 0xd4cec4)
}
