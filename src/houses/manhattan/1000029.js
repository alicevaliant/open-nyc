import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { wallPlan } from '../../facades.js'

const grade = -0.68, roof = 64.1, base = 6.56
const silver = 0xa3b1bd, pale = 0xbad4df, navy = 0x303141

// Reproduce the map UVs, shop code and illumination below the Broadway
// study and on its returns. The 1958 city record describes the whole block.
function podium(batch, ring) {
  const unit = TILE / 4096
  const top = ring.map(([x, z]) => batch.vertex(x * unit, roof + grade, z * unit, 0xe2ded7, 1, 5))
  for (const j of earcut(ring.flat())) batch.indices.push(top[j])
  for (let i = 0; i < ring.length; i++) {
    if (i === 4) continue // Exact east edge is already supplied by the 85 m part.
    const a = ring[i], b = ring[(i + 1) % ring.length]
    const dx = a[0] - b[0], dz = a[1] - b[1], len = Math.hypot(dx, dz)
    const sun = (-dz * 0.86 - dx * 0.51) / len
    const light = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
    const shop = i === 0 || i === 1 || i === 10
    const blind = [2, 6, 7, 8].includes(i)
    const plan = wallPlan(len * unit, 65, 1, shop || blind ? 12 : 0, 32, 1958,
      blind ? 'blank' : undefined, shop ? 'retail' : undefined)
    const vertex = ([x,z], y, u) => batch.vertex(x * unit, y, z * unit, 0x8cb48f,
      light * (0.75 + 0.25 * (y + 2) / 67), plan.code, u)
    const h = grade + (i === 0 ? base : roof), l = plan.left, r = l + plan.bays
    batch.quad(vertex(b, -2, l), vertex(a, -2, r), vertex(a, h, r), vertex(b, h, l))
  }
}

// Approximate upper teal fractions in quarters. Stop at the shadowed
// obstruction in the second row, rather than reading through it.
const fractions = [
  '303341114440042334231444211022201222442022322143000100133111',
  '22222212224222242222442222442444444122200021200002110',
]

// Infer the lower glazing in groups, not as a continuous strip. Reuse
// short runs from the two readings but not whole rows or bay positions.
const runs = fractions.flatMap(row => row.match(/.{5}/g))
function coverage(i, j) {
  if (j < fractions.length) return Number(fractions[j][i] ?? 2)
  const group = Math.floor(i / 5)
  const run = runs[(j * 3 + group * (j % 2 ? 7 : 9)) % runs.length]
  return Number(run[i % 5])
}

function curtain(f) {
  const { box, length: w } = f
  const pitch = w / 65, cap = roof - 0.42, step = (cap - base) / 16
  box(0, cap, -0.22, w, roof, 0.13, silver)
  box(0, roof - 0.105, -0.31, w, roof, 0.24, 0x7a909b, 5)
  // The last fourteen repeats below the crop are inferred from the two
  // podium rows and the common module visible on the upper setbacks.
  for (let j = 0; j < 16; j++) {
    const high = cap - j * step, y = high - step, head = y + 1.9
    for (const [a, b, color] of [[0, 25, pale], [25, 40, navy], [40, 65, pale]]) {
      const l = a * pitch, r = b * pitch
      panel(f, l, head, r, high, 0, color)
    }
    panel(f, 0, y, w, head, -0.09, 0x23394a, 9.375)
    // The silver-blue band straddles the first sill around v=649,
    // roughly twice the width of the narrower, darker head rail.
    box(0, Math.max(base, y - 0.19), -0.1, w, y + 0.17, 0.065, 0x869eb1)
    box(0, y + 0.095, 0.065, w, y + 0.17, 0.12, silver)
    box(0, head - 0.08, -0.1, w, head + 0.08, 0.078, 0x687d8b)
    for (let i = 0; i < 65; i++) {
      const fraction = coverage(i, j)
      if (!fraction) continue
      const l = i * pitch, r = l + pitch
      panel(f, l, head - 0.435 * fraction, r, head, -0.048, i >= 25 && i < 40 ? 0x57aea1 : 0x4ca293)
    }
  }
  for (let i = 0; i <= 65; i++) {
    const x = i * pitch, accent = i === 25 || i === 40
    const t = accent ? 0.096 : 0.068
    box(Math.max(0, x - t), base, -0.09, Math.min(w, x + t), cap, accent ? 0.225 : 0.14, silver)
  }
}

export function draw(batch, { ring }) {
  podium(batch, ring)
  curtain(rowFrame(batch, ring[0], ring[1], grade))
}
