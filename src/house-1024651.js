import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const brick = 0x995444, stone = 0xd7ba89, dark = 0x523831, glass = 0x293544
const iron = 0x494b4d, rail = 0x898e89, gold = 0xc39459, bulb = 0xffedba

// The high return cluster falls away radially. The support below is inferred.
function cap({ face }, x, d, base, radius, apex, slope) {
  const rim = (i, y) => [x + radius * Math.cos(i * Math.PI / 9), y, -d + radius * Math.sin(i * Math.PI / 9)]
  const eave = apex - radius * slope
  for (let i = 0; i < 18; i++) {
    const a = rim(i, eave), b = rim(i + 1, eave)
    face([a, b, rim(i + 1, base), rim(i, base)], 0x776556, 0, 0.88 + 0.12 * Math.sin(i * Math.PI / 9))
    face([a, b, [x, apex, -d]], 0x767979, 5)
  }
}

function envelope(frame, ring) {
  const { face, length, box } = frame
  const [a, b] = ring, scale = (TILE / 4096) ** 2 / length
  const u = (b[0] - a[0]) * scale, v = (b[1] - a[1]) * scale
  const plan = ring.map(([x, z]) => [(x - a[0]) * u + (z - a[1]) * v, (z - a[1]) * u - (x - a[0]) * v])
  const top = plan.map(([x, z]) => [x, 14.16, z]), tris = earcut(plan.flat())
  for (let i = 0; i < tris.length; i += 3) face(tris.slice(i, i + 3).map(j => top[j]), 0x89817b, 5)
  for (let i = 1; i < top.length; i++) {
    const p = top[i], q = top[(i + 1) % top.length]
    face([p, q, [q[0], -0.7, q[2]], [p[0], -0.7, p[2]]], 0x805046)
  }
  // The broad hall rises at the front and falls at the rear of its central deck.
  const cut = [[4.92, 16.57], [11, 17.8], [16.2, 17.8], [21.92, 16.49]]
  for (let i = 1; i < cut.length; i++) {
    const [d, h] = cut[i - 1], [e, k] = cut[i]
    for (const x of [3.55, 23.28]) {
      face([[x, 14.16, -d], [x, h, -d], [x, k, -e], [x, 14.16, -e]], brick)
    }
    face([[3.55, h, -d], [23.28, h, -d], [23.28, k, -e], [3.55, k, -e]], 0x898681, 5)
  }
  for (const [d, h] of [cut[0], cut.at(-1)]) panel(frame, 3.55, 14.16, 23.28, h, -d, brick)
  box(0.1, 14.16, -19.6, 3.52, 15.4, -7.93, 0x918981)
  box(5.3, 14.16, -25.26, 10.13, 16.7, -23.02, 0x878481)
  box(23.29, 14.16, -25.48, 33.32, 22.83, -1.88, 0x874a3c)
  box(23.25, 22.83, -2.02, 33.35, 23, -1.84, 0x877d75)
  box(26.64, 22.83, -11.47, 31.82, 25.7, -6.56, 0x958779)
  box(26.42, 22.83, -18.97, 31.76, 25.63, -14.38, 0x958779)
  box(22.9, 14.16, -29.4, 25.66, 17.22, -25.52, brick)
  cap(frame, 24.27, 23.23, 22.83, 2.21, 33.79, 0.698)
}

function panel({ face }, l, y, r, h, z, color, kind = 0) {
  face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
}

// Only the central entrance and gallery are legible in the night photograph.
function entrance(f) {
  const { length, face, box } = f
  const doors = [[5.55, 8.26], [8.96, 12.35], [13.02, 16.32], [16.97, 19.83]]
  let edge = 0
  panel(f, 0, -0.7, length, 0.08, 0, stone)
  for (const [l, r] of doors) {
    panel(f, edge, 0.08, l, 2.54, 0, stone)
    for (const x of [l, r]) face([[x, 0.08, 0], [x, 2.54, 0], [x, 2.54, -0.24], [x, 0.08, -0.24]], dark)
    face([[l, 2.54, 0], [r, 2.54, 0], [r, 2.54, -0.24], [l, 2.54, -0.24]], dark)
    box(l, 0, -0.26, r, 0.08, 0.16, 0x988670)
    panel(f, l, 0.08, r, 2.54, -0.24, dark)
    panel(f, l + 0.08, 0.22, r - 0.08, 2.44, -0.215, glass, 9.375)
    for (let i = 1; i < 4; i++) {
      const x = l + (r - l) * i / 4
      box(x - 0.035, 0.09, -0.21, x + 0.035, 2.51, -0.164, iron)
    }
    box(l, 0.91, -0.21, r, 1.02, -0.16, iron)
    edge = r
  }
  panel(f, edge, 0.08, length, 2.54, 0, stone)
  panel(f, 0, 2.54, length, 4.24, 0, stone)
  panel(f, 0, 4.24, length, 14.16, 0, brick)
  box(0, 14.16, -0.31, length, 15.58, 0, brick)
  box(0, 15.58, -0.36, length, 15.72, 0.085, stone)
  box(4.97, 7.65, 0, 20, 8.17, 0.084, stone)
  for (const [l, r, y, h] of [[8.08, 9.16, 4.48, 6.22], [9.56, 10.94, 4.48, 6.3], [16.47, 18.04, 4.48, 7.08]]) {
    box(l - 0.08, y, 0, r + 0.08, h + 0.11, 0.12, dark)
    panel(f, l, y, r, h, 0.135, glass, 9.375)
    for (let i = 1; i < 7; i++) {
      const x = l + i * (r - l) / 7
      panel(f, x - 0.018, y, x + 0.018, h, 0.16, rail)
    }
  }
  // Diamond-patterned panels on the piers between the glazed recesses.
  for (const x of [8.61, 12.685, 16.645]) {
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 5; j++) {
        const u = x + (i - 1.5) * 0.15, h = 1.11 + j * 0.216
        face([[u - 0.068, h, 0.018], [u, h + 0.1, 0.018], [u + 0.068, h, 0.018], [u, h - 0.1, 0.018]], 0xad8559)
      }
    }
  }
  for (const x of [6.87, 10.62, 14.65]) {
    box(x - 0.022, 2.81, 0, x + 0.022, 2.86, 0.43, iron)
    box(x - 0.09, 2.78, 0.26, x + 0.09, 3.02, 0.44, bulb)
    box(x - 0.135, 3.02, 0.21, x + 0.135, 3.08, 0.49, iron)
    box(x - 0.033, 3.08, 0.32, x + 0.033, 3.27, 0.38, iron)
    box(x - 0.063, 2.72, 0.29, x + 0.063, 2.78, 0.41, iron)
  }
}

// Flat iron rings and crossed straps abstract the openwork seen against the wall.
function ringlet({ face }, x, y, r, z, color) {
  const p = (i, t) => [x + t * Math.cos(i * Math.PI / 4), y + t * Math.sin(i * Math.PI / 4), z]
  for (let i = 0; i < 8; i++) face([p(i, r), p(i + 1, r), p(i + 1, 0.65 * r), p(i, 0.65 * r)], color)
}

function gallery(f) {
  const { box, face } = f
  const l = 5.42, r = 19.89
  const axes = Array.from({ length: 5 }, (_, i) => l + i * (r - l) / 4)
  for (const y of [4.34, 8.67]) {
    box(l - 0.12, y - 0.24, 0, r + 0.12, y, 1.86, iron)
    box(l - 0.16, y - 0.07, 1.85, r + 0.16, y, 1.96, rail)
    for (const h of [y + 0.1, y + 0.91, y + 1.11]) box(l, h, 1.72, r, h + 0.052, 1.81, rail)
    for (let i = 0; i < 80; i++) {
      const x = l + (i + 0.5) * (r - l) / 80
      panel(f, x - 0.017, y, x + 0.017, y + 0.93, 1.77, iron)
      ringlet(f, x, y + 1.03, 0.077, 1.768, rail)
    }
    for (const x of [l, r]) box(x - 0.03, y + 1.11, 0, x + 0.03, y + 1.16, 1.73, rail)
  }
  for (const x of axes) {
    for (const dx of [-0.118, 0.118]) box(x + dx - 0.03, 4.3, 1.62, x + dx + 0.03, 12.43, 1.75, iron)
    for (let i = 0; i < 9; i++) {
      const y = 5.76 + i * 0.29
      ringlet(f, x, y, 0.121, 1.761, rail)
      if (i < 8) {
        for (const s of [-1, 1]) {
          const a = x - s * 0.11, b = x + s * 0.11
          face([[a, y - 0.025, 1.757], [a, y + 0.025, 1.757], [b, y + 0.315, 1.757], [b, y + 0.265, 1.757]], iron)
        }
      }
    }
    box(x - 0.18, 8.21, 1.57, x + 0.18, 8.48, 1.81, iron)
    ringlet(f, x, 8.35, 0.106, 1.83, gold)
  }
  // Pierced apron below the upper gallery, above the stair and rail.
  for (const y of [8.01, 8.29]) box(l, y, 1.6, r, y + 0.05, 1.79, iron)
  for (let i = 0; i < 60; i++) {
    const x = l + (i + 0.5) * (r - l) / 60
    ringlet(f, x, 8.175, 0.116, 1.755, rail)
  }
  for (const x of [14.32, 18.02]) {
    box(x - 0.02, 8.08, 0.91, x + 0.02, 8.5, 0.95, iron)
    box(x - 0.095, 7.81, 0.83, x + 0.095, 8.06, 1.03, bulb)
    box(x - 0.14, 8.06, 0.79, x + 0.14, 8.12, 1.07, iron)
    box(x - 0.09, 7.77, 0.84, x + 0.09, 7.81, 1.02, iron)
  }
  // The stair rises leftwards from behind the railing.
  const sx = 15.66, xstep = 0.244, rise = (8.67 - 4.34) / 20
  for (let i = 0; i < 20; i++) {
    const x = sx - i * xstep, y = 4.34 + i * rise
    box(x - xstep, y + rise - 0.064, 0.33, x, y + rise, 1.45, rail)
    box(x - 0.02, y, 1.45, x + 0.02, y + 0.95, 1.51, rail)
  }
  for (const [dy, thick] of [[0, 0.26], [0.95, 0.06]]) {
    const edge = (i, t) => [sx - i * xstep, 4.34 + dy + i * rise + t, 1.47]
    face([edge(0, 0), edge(20, 0), edge(20, thick), edge(0, thick)], iron)
  }
  box(5.33, 12.36, 0, 19.97, 12.53, 1.74, iron)
}

function canopy({ box }) {
  // The historic graphics are not part of the architectural reading.
  box(5.15, 3.15, 0, 20, 4.24, 3.8, 0x78523c)
  box(5.11, 3.12, 3.74, 20.04, 3.24, 3.86, iron)
  box(5.11, 4.14, 3.74, 20.04, 4.26, 3.86, rail)
  for (let i = 0; i < 40; i++) {
    const x = 5.3 + i * 0.373
    box(x - 0.053, 3.03, 3.67, x + 0.053, 3.14, 3.78, bulb)
  }
  for (const x of [5.26, 10.36, 14.94, 19.9]) {
    box(x - 0.085, 3.06, 0, x + 0.085, 3.15, 3.74, iron)
    for (let i = 0; i < 11; i++) {
      const z = 0.16 + i * 0.33
      box(x - 0.052, 2.98, z, x + 0.052, 3.07, z + 0.107, bulb)
    }
  }
}

export function draw(batch, { ring }) {
  const frame = rowFrame(batch, ring[0], ring[1], -0.68)
  envelope(frame, ring)
  entrance(frame)
  gallery(frame)
  canopy(frame)
}
