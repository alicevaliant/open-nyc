import { wallPlan } from '../../facades.js'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { curtainGrid } from '../../kit/curtain.js'

const bronze = 0x38383c, reveal = 0x202329, coping = 0x878889
const glass = [0x30424e, 0x415460, 0x34434c, 0x3a4952]
const joints = [6.3, 10.55, 14.95, 19.25, 23.82, 29.1]

function podium(f, top) {
  const n = 15, w = f.length / n
  const bays = Array.from({ length: 2 * n + 1 }, (_, i) => i * w / 2)
  curtainGrid(f, {
    bays, levels: [...joints, top - 0.39], bottom: 0.38, z: 0.02,
    glass: (i, j) => glass[(i + 3 * j + Math.floor(i / 2)) % glass.length],
    mullion: { half: 0.052, back: -0.02, front: 0.127, color: bronze },
  })
  f.box(0, -0.2, 0, f.length, 0.41, 0.14, reveal)
  for (let i = 0; i <= n; i++) {
    const x = i * w
    f.box(Math.max(0, x - 0.51), -0.2, -0.02, Math.min(f.length, x + 0.51), top, 0.38, bronze)
    if (i === n) continue
    const l = x + 0.51, r = x + w - 0.51
    // Split light spandrels; the top row ends in a single slab.
    for (const h of joints) {
      const y = h === 29.1 ? top - 1.97 : h
      f.box(l, y - 0.06, 0.05, r, y + 0.86, 0.17, reveal)
      panel(f, l, y + 0.05, r, y + 0.81, 0.19, 0xaaa8a3)
      if (h === 29.1) continue
      f.box(l, y - 0.88, 0.05, r, y - 0.05, 0.17, reveal)
      panel(f, l, y - 0.83, r, y - 0.07, 0.19, 0xbab7af)
    }
  }
}

export function draw(m, { ring, fit }) {
  const top = fit.roof
  const corners = ring
  for (const [i, a] of corners.entries()) {
    const f = rowFrame(m, a, corners[(i + 1) % 4], -0.68)
    if (i === 0) {
      panel(f, 0, -1.32, f.length, top, 0, bronze)
      podium(f, top)
    } else {
      // Keep the generated wall style outside the photographed frontage.
      const b = corners[(i + 1) % 4]
      const { left, bays, code } = wallPlan(f.length, 30, 1, 12, 45, 1966)
      const unit = TILE / 4096
      const sun = ((b[1] - a[1]) * 0.86 + (b[0] - a[0]) * 0.51) * unit / f.length
      const light = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
      const vertex = ([x,z], y, u) => m.vertex(x * unit, y, z * unit, 0x9d9f91,
        light * (y < 0 ? 0.75 : 1), code, u)
      m.quad(vertex(b, -2, left), vertex(a, -2, left + bays),
        vertex(a, top - 0.68, left + bays), vertex(b, top - 0.68, left))
    }
    f.box(0, top - 0.38, -0.1, f.length, top, 0.42, bronze)
    f.box(0, top, -0.18, f.length, top + 0.09, 0.46, coping)
    if (i === 0) {
      const cap = ring.map(([x, z]) => m.vertex(x * TILE / 4096, top - 0.68, z * TILE / 4096, coping, 1, 5))
      m.quad(...cap)
    }
  }
}
