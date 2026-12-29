import earcut from 'earcut'
import { TILE } from './geo.js'
import { rowFrame } from './row-frame.js'

const shadeColor = 0x26272a
const brick = 0x986e58, stone = 0xdecdb4, metal = 0x37363a, reveal = 0x644b41
const masonry = [0x966e59, 0x98705c, 0x9a715c, 0x956d57, 0x9c7561, 0x926854]
const level = z => 11.70 + 0.0618 * z

// Sloped roof continued across the tapered rear. The two narrow high runs
// and two crosswise ones are masses from the scan, not identified equipment.
function shell(f, ring) {
  const [a, b] = ring
  const unit = TILE / 4096
  const u = (b[0] - a[0]) * unit / f.length, v = (b[1] - a[1]) * unit / f.length
  const plan = ring.map(([x, z]) => [
    ((x - a[0]) * u + (z - a[1]) * v) * unit,
    ((z - a[1]) * u - (x - a[0]) * v) * unit,
  ])
  const ids = earcut(plan.flat())
  const pt = (i, y) => [plan[i][0], y ?? level(plan[i][1]), plan[i][1]]
  for (let i = 0; i < ids.length; i += 3)
    f.face([pt(ids[i]), pt(ids[i + 1]), pt(ids[i + 2])], 0x807670, 5)
  for (let i = 1; i < plan.length; i++) {
    const j = (i + 1) % plan.length
    f.face([pt(i, -0.5), pt(j, -0.5), pt(j), pt(i)], reveal)
  }
  for (const [l, r, d, e, h] of [
    [2, 3.55, -24, -10, 12.69], [7.7, 8.95, -23, -16, 12.02],
    [5, 7, -15, -13, 13.14], [9, 11, -28, -26, 12.9],
  ]) f.box(l, level(d) - 0.1, d, r, h, e, 0x837d75)
}

function grille({ box, face }, panel, cx) {
  const l = cx - 0.281, r = cx + 0.281, y = 8.73, h = 10.1
  panel(l, y, r, h, 0.035, 0x231d1c)
  box(l - 0.06, y - 0.115, -0.04, r + 0.06, y, 0.14, stone)
  for (const x of [l + 0.045, cx - 0.042, cx + 0.042, r - 0.045])
    panel(x - 0.014, y, x + 0.014, h, 0.071, 0x746a60)
  for (let j = 0; j < 8; j++) {
    const a = y + 0.015 + 0.145 * j
    for (const sign of [-1, 1]) {
      const x = cx + 0.185 * sign
      face([[x, a, 0.092], [cx, a + 0.17, 0.092], [cx, a + 0.208, 0.092], [x, a + 0.038, 0.092]], 0x877a6c)
    }
  }
}

function wall(f, panel) {
  const { box, length: w } = f
  panel(0, 3.28, w, 13.75, 0, brick)
  // Five steps above each shoulder. Bring the parapet back over the roof.
  box(0, 11.66, -0.36, w, 13.73, -0.008, brick)
  box(3.65, 13.73, -0.39, w - 3.65, 14.07, 0.047, 0x7b736c)
  const steps = [0.95, 1.57, 2.24, 2.88, 3.65]
  const heights = [17.91, 17.22, 16.42, 15.7, 15]
  for (const right of [false, true]) {
    let a = 0
    steps.forEach((b, i) => {
      const l = right ? w - b : a, r = right ? w - a : b
      box(l, 13.71, -0.36, r, heights[i] - 0.1, 0.002, brick)
      box(l - 0.026, heights[i] - 0.1, -0.39, r + 0.026, heights[i], 0.057, 0xc1b29c)
      a = b
    })
  }
  // Variegated courses, including three vertical soldier bands.
  for (let j = 0; j < 94; j++) {
    const y = 4.25 + j * 0.145
    const width = y < 13.72 ? w : steps[heights.findLastIndex(h => h > y + 0.11)]
    if (!width) continue
    for (const start of width === w ? [0] : [0, w - width]) {
      let l = start
      for (let k = 0; l < start + width - 0.02; k++) {
        const r = Math.min(start + width, l + 0.38 + (j * 11 + k * 7) % 9 * 0.172)
        panel(l, y, r - 0.008, y + 0.13, 0.011, masonry[(j * 7 + k * 5) % masonry.length])
        l = r
      }
    }
  }
  for (const y of [5.42, 5.94, 7.87]) {
    panel(0, y, w, y + 0.23, 0.018, reveal)
    for (let i = 0; i < 138; i++) {
      const l = i * w / 138
      panel(l, y, l + w / 138 - 0.012, y + 0.23, 0.029, masonry[(i * 5) % 6])
    }
  }
  for (let i = 0; i < 7; i++) {
    const x = 4.14 + i * 1.296
    box(x - 0.171, 8.6, -0.015, x + 0.171, 13.65, 0.063, stone)
  }
  for (const x of [2.84, 13.18]) grille(f, panel, x)
  for (let i = 0; i < 12; i++) {
    const x = 0.92 + 1.291 * i, cy = 6.961 + 0.0095 * i
    for (const a of [x - 0.49, x + 0.413]) box(a, cy - 0.49, 0, a + 0.077, cy + 0.49, 0.053, 0xcdb699)
    for (const y of [cy - 0.49, cy + 0.413]) box(x - 0.413, y, 0, x + 0.413, y + 0.077, 0.053, 0xcdb699)
    box(x - 0.143, cy - 0.143, -0.03, x + 0.143, cy + 0.143, 0.093, 0xe8d4b8)
  }
}

function entrance({ box, length: w }, panel) {
  const trim = 0xb4aa98
  box(0, -0.5, -1.21, w, 3.28, -1.13, shadeColor)
  // Existing independent 5.94 m storefront occupies x = 0.25 to 6.19.
  // Retain a plain backing there and start the canopy beyond its right jamb.
  panel(0, -0.5, 6.67, 3.33, -0.014, brick)
  for (const [l, r, leaves, depth] of [[6.8, 13.46, 6, 1.11], [13.64, 15.78, 2, 0.14]]) {
    const z = -depth, frame = depth > 1 ? 0x554c41 : trim
    box(l - 0.17, -0.46, -1.17, l, 3.3, 0.08, trim)
    panel(l, 0, r, 3.29, z, frame)
    for (let j = 0; j < leaves; j++) {
      const a = l + (r - l) * j / leaves, b = l + (r - l) * (j + 1) / leaves
      panel(a + 0.057, 0.16, b - 0.057, 2.25, z + 0.022, depth > 1 ? 0x293237 : 0x4d5a5c, 9.375)
      panel(a + 0.057, 2.35, b - 0.057, 3.19, z + 0.022, shadeColor)
      box(a + 0.07, 0.99, z, b - 0.07, 1.036, z + 0.07, frame)
    }
  }
  box(6.6, -0.5, -1.23, w, 0.034, 0.09, 0x948578)
  for (const [l, r] of [[0, 0.15], [15.78, w]]) box(l, 0, -1.2, r, 3.28, 0.055, brick)
  box(6.6, 3.22, -1.19, w, 3.33, 0.09, metal)
  // No text or tenant graphics. The roof falls below the raised canopy trim.
  box(6.42, 3.53, -0.08, 12.86, 4.78, 5.64, metal)
  for (const x of [6.37, 12.78]) box(x, 3.49, -0.02, x + 0.13, 5.26, 5.76, 0x665d54)
  box(6.41, 3.51, 5.56, 12.85, 5.27, 5.75, 0x363438)
  for (const y of [3.52, 3.67, 4.64, 4.78, 5.22])
    box(6.4, y, 5.7, 12.86, y + 0.051, 5.81, 0xabaaa0)
  for (const x of [6.4, 6.54, 12.64, 12.78]) box(x, 3.53, 5.71, x + 0.074, 5.24, 5.798, trim)
}

export function draw(batch, { ring }) {
  const f = rowFrame(batch, ring[0], ring[1], -0.68)
  const panel = (l, y, r, h, z, color, kind) =>
    f.face([[l, y, z], [r, y, z], [r, h, z], [l, h, z]], color, kind)
  shell(f, ring)
  wall(f, panel)
  entrance(f, panel)
}
