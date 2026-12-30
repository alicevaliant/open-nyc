import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { corniceBands } from '../../kit/cornice.js'
import { roofCap } from '../../kit/roofs.js'

const stone = 0xc9c1ad, trim = 0xf0e6ce, shade = 0x948a7d, dark = 0x343437
const grade = -0.68

// Match the existing procedural masonry, including the party walls around
// the low court. No postcard reconstruction below the regular shaft.
function generated(m, a, b, side, height) {
  const [x, z] = b, [X, Z] = a
  const dx = X - x, dz = Z - z, len = Math.hypot(dx, dz)
  const sun = (-dz * 0.86 - dx * 0.51) / len
  const light = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
  const role = side === 2 ? 'shop' : [1, 4, 5, 6].includes(side) ? 'blank' : 'side'
  const { left, bays, code } = wallPlan(len, 129, 1, 7, 33, 1913, role)
  const vertex = (a, b, u, y) => {
    const fade = 0.75 + 0.25 * (y + 2) / (129 + 2)
    return m.vertex(a, y, b, 0xe9e7ce, light * fade, code, u)
  }
  m.quad(vertex(x, z, left, -2), vertex(X, Z, left + bays, -2),
    vertex(X, Z, left + bays, height + grade), vertex(x, z, left, height + grade))
}

function opening(f, l, r, y, h, glass) {
  const points = z => [[l, y, z], [r, y, z], [r, h, z], [l, h, z]]
  const rim = points(0), inner = points(-0.24)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    f.face([rim[i], rim[j], inner[j], inner[i]], i ? shade : trim, 0, [1, 0.85, 0.67, 1][i])
  }
  f.face(inner, dark)
  panel(f, l + 0.09, y + 0.1, r - 0.09, h - 0.1, -0.205, glass, 9.5)
  panel(f, l, (y + h) / 2, r, (y + h) / 2 + 0.085, -0.16, dark)
}

export function draw(m, { ring, fit }) {
  const f = rowFrame(m, ring[0], ring[1], grade)
  const w = f.length
  const plan = ring.map(pair => pair.map(k => k * TILE / 4096))
  const [a, b] = plan, u = (b[0] - a[0]) / w, v = (b[1] - a[1]) / w
  const local = plan.map(([x, z]) => [u * (x - a[0]) + v * (z - a[1]), u * (z - a[1]) - v * (x - a[0])])
  roofCap(f, local, fit.height, 0xa49e93)
  for (const [i, p] of plan.entries()) {
    generated(m, p, plan[(i + 1) % plan.length], i, i ? fit.height : fit.start)
  }

  // Twenty-seven plain rows and one taller, shadowed attic row. The broad
  // breaks between groups are distinct from the thin intermediate piers.
  for (let row = 0; row <= 27; row++) {
    const base = fit.start + row * fit.pitch, attic = row === 27
    const y = base + (attic ? 0.83 : 0.44), h = y + (attic ? 2.95 : 2.42)
    const tint = attic ? shade : stone
    panel(f, 0, base, w, y, 0, tint)
    panel(f, 0, h, w, attic ? fit.height : base + fit.pitch, 0, tint)
    let edge = 0
    for (let group = 0; group < 4; group++) {
      const center = w / 2 + (group - 1.5) * 7.84
      for (let j = 0; j < 4; j++) {
        const x = center + (j - 1.5) * 1.64
        panel(f, edge, y, x - 0.64, h, 0, tint)
        opening(f, x - 0.64, x + 0.64, y, h, (row + j * 3 + group) % 7 ? 0x425463 : 0x596673)
        edge = x + 0.64
        if (attic && j < 3) f.box(edge + 0.05, base + 0.55, 0, edge + 0.35, h + 0.35, 0.27, trim)
      }
      if (attic) {
        f.box(center - 3.26, h, 0, center + 3.26, h + 0.29, 0.46, trim)
        for (let k = -2; k <= 2; k++) {
          const x = center + 1.26 * k
          f.box(x - 0.24, h + 0.29, 0, x + 0.24, h + 0.98, 1.06, stone)
        }
      }
    }
    panel(f, edge, y, w, h, 0, tint)
  }
  const attic = fit.start + 27 * fit.pitch
  corniceBands(f, 0, w, fit.start - 0.27, [[fit.start, 0, 0.4, shade], [fit.start + 0.23, 0, 0.52, trim]])
  corniceBands(f, 0, w, attic - 0.22, [[attic, 0, 0.36, shade], [attic + 0.25, 0, 0.58, trim], [attic + 0.55, 0, 0.3, stone]])
  corniceBands(f, -0.48, w + 0.48, attic + 4.76, [
    [130.76, -0.5, 1.54, shade], [131.12, -0.5, 1.82, trim], [131.55, -0.5, 1.38, stone],
    [131.79, -0.5, 1.63, trim], [133.25, -0.5, 0.54, stone], [fit.height, 0, 0.75, trim],
  ])
}
