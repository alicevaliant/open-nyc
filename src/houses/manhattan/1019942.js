import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { dividedLight } from '../../kit/windows.js'
import { archHead } from '../../kit/arches.js'
import { cappedSteps } from '../../kit/entrances.js'
import { corniceBands } from '../../kit/cornice.js'

const stone = 0xd4ae96, lip = 0xe3c4a9, shadow = 0x543c34, joint = 0xb68f79
const base = 0x685851, iron = 0x30272a, trim = 0xf4e9d6, wood = 0xbc6a34

// The two side walls shear together as the roof falls toward the back yard.
function shell({ length: w, face }, { ring: [a, b, , rear], fit }) {
  const scale = TILE / 4096
  const u = (b[0] - a[0]) * scale / w, v = (b[1] - a[1]) * scale / w
  const dx = (rear[0] - a[0]) * scale, dz = (rear[1] - a[1]) * scale
  const shift = u * dx + v * dz, depth = v * dx - u * dz
  let l, r
  for (const [d, y] of fit.roof) {
    const z = -(d ?? depth), x = -shift * z / depth
    const p = [x, y, z], q = [x + w, y, z]
    const foot = ([a,, c]) => [a, -0.7, c]
    if (l) {
      face([l, r, q, p], 0x8c8078, 5)
      face([foot(l), l, p, foot(p)], base)
      face([foot(q), q, r, foot(r)], base)
    }
    l = p
    r = q
    if (d == null) face([foot(q), foot(p), p, q], 0x956e5a)
  }
}

function sash(f, x, sill, spring) {
  const a = x - 0.38, b = x + 0.38
  panel(f, a - 0.035, sill, b + 0.035, spring, 0.024, shadow)
  dividedLight(f, a + 0.05, sill, b - 0.05, spring - 0.08, 0.047, 0x94a4a4, {
    trim,
    bars: [{ columns: 1, half: 0.034, z: 0.064 }, { rows: 2, half: 0.029, z: 0.068 }],
  })
  for (const edge of [a, b - 0.04]) f.box(edge, sill, 0, edge + 0.04, spring, 0.09, trim)
  f.box(a - 0.08, sill - 0.125, 0, b + 0.08, sill - 0.05, 0.12, base)
  f.box(a - 0.115, sill - 0.05, 0, b + 0.115, sill, 0.19, shadow)
  archHead(f, { x, spring, radius: 0.38, rise: 0.052, segments: 12 }, head => {
    head.fan(0.045, trim)
    head.band(0, 0.045, 0, 0.115, shadow)
    head.band(0, 0.115, 0.055, 0.125, base)
    head.band(0.055, 0.125, 0.055, 0, lip)
  })
}

// Leave the cropped-out lower bays unpierced. Cut a real recess at the stoop.
function front(f, { roof, sashRows, entry }) {
  const { box, length: w } = f
  const [l, r, floor, spring] = entry
  panel(f, 0, -0.7, w, floor, 0, base)
  panel(f, 0, floor, l, spring, 0, stone)
  panel(f, r, floor, w, spring, 0, stone)
  panel(f, 0, spring, w, roof[0][1], 0, stone)
  box(0, floor - 0.03, 0, l, floor + 0.025, 0.038, lip)
  for (let i = 1; i <= 23; i++) {
    const y = floor + 0.388 * i
    panel(f, 0, y, y < spring + 0.15 ? l : w, y + 0.014, 0.009, joint)
  }
  for (const [sill, head, ...centres] of sashRows) {
    for (const x of centres) sash(f, x, sill, head)
  }
  corniceBands(f, 0, w, 11.22, [
    [11.31, 0, 0.14, shadow], [11.39, 0, 0.2, base], [11.5, 0, 0.15, joint],
    [11.62, 0, 0.23, base], [12.28, 0, 0.16, base], [12.38, 0, 0.32, shadow],
    [12.59, 0, 0.37, base], [12.74, 0, 0.44, shadow], [12.84, 0, 0.51, base],
    [roof[0][1], 0, 0.55, 0x998477],
  ])
}

function portal(f, [l, r, floor, spring]) {
  const { box } = f
  const x = (l + r) / 2
  const back = -0.46
  panel(f, l, floor, r, spring, back, iron)
  for (const edge of [l, r - 0.065]) {
    box(edge, floor, back, edge + 0.065, spring, 0.06, lip)
    box(edge + 0.01, floor, -0.22, edge + 0.055, spring, 0.087, stone)
  }
  archHead(f, { x, spring, radius: (r - l) / 2, rise: 0.105, segments: 16 }, head => {
    head.fan(0.015, shadow)
    head.band(0, 0.015, 0, 0.109, shadow)
    head.band(0, 0.109, 0.058, 0.116, lip)
    head.band(0.058, 0.116, 0.058, 0, stone)
  })
  const top = spring - 0.76
  panel(f, x - 0.44, top + 0.13, x + 0.44, spring - 0.11, -0.42, 0x524745, 9.375)
  box(l + 0.065, top, back, r - 0.065, top + 0.115, -0.35, shadow)
  box(x - 0.43, floor, back, x + 0.43, top, -0.396, wood)
  for (const cx of [x - 0.195, x + 0.195]) {
    for (const y of [floor + 0.14, floor + 0.88]) {
      panel(f, cx - 0.165, y, cx + 0.165, y + 0.63, -0.385, shadow)
      box(cx - 0.14, y + 0.028, -0.392, cx + 0.14, y + 0.6, -0.359, 0xd08a4a)
    }
  }
  dividedLight(f, x - 0.36, top - 0.36, x + 0.36, top - 0.08, -0.38, 0x393436, {
    trim: shadow, bars: [{ columns: 4, half: 0.017, z: -0.35 }],
  })
  box(x - 0.396, floor + 0.73, -0.39, x - 0.33, floor + 0.92, -0.311, 0xb39a56)
}

function stoop({ box, face }, height) {
  const start = 0.87, run = 0.296, risers = 11
  const l = 4.12, r = 5.86
  box(l, -0.21, -0.47, r, height - 0.063, start, base)
  box(l, height - 0.063, -0.47, r, height, start + 0.027, joint)
  const end = cappedSteps({ box }, {
    start, height, run, risers, bottom: -0.21, thickness: 0.063, nosing: 0.027,
    body: [l, r, base], tread: [l, r, joint],
  })
  for (const x of [l - 0.095, r + 0.095]) {
    // Sloping strips: the dark wall, flat sandstone coping and narrow handrail.
    function slope(width, bottom, top, color) {
      const section = z => {
        const drop = (z - start) * height / (end - start)
        const y = bottom == null ? -0.21 : bottom - drop
        return [[x - width, y, z], [x + width, y, z],
          [x + width, top - drop, z], [x - width, top - drop, z]]
      }
      const a = section(start), b = section(end)
      face(b, color)
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        face([a[i], a[j], b[j], b[i]], color, 0, i === 2 ? 1 : 0.85)
      }
    }
    box(x - 0.091, -0.21, 0, x + 0.091, height, start, base)
    box(x - 0.103, height, 0, x + 0.103, height + 0.23, start, lip)
    slope(0.091, null, height, base)
    slope(0.103, height, height + 0.23, lip)
    slope(0.025, height + 0.87, height + 0.92, iron)
    box(x - 0.025, height + 0.87, 0, x + 0.025, height + 0.92, start, iron)
    for (const z of [0.19, 0.53, start, start + 3 * run, start + 7 * run, end]) {
      const y = height * (1 - Math.max(0, z - start) / (end - start))
      box(x - 0.021, y + 0.21, z - 0.021, x + 0.021, y + 0.91, z + 0.021, iron)
      box(x - 0.037, y + 0.725, z - 0.037, x + 0.037, y + 0.78, z + 0.037, iron)
    }
  }
}

export function draw(batch, spec) {
  const f = rowFrame(batch, spec.ring[0], spec.ring[1], -0.68)
  shell(f, spec)
  front(f, spec.fit)
  portal(f, spec.fit.entry)
  stoop(f, spec.fit.entry[2])
}
