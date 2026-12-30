import earcut from 'earcut'
import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { wallPlan } from '../../facades.js'

const grade = -0.68, roof = 64.1, base = 6.56
const silver = 0xbac8ca, pale = 0xbad4df, navy = 0x303141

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

// Approximate bright upper fractions of each photographed light in quarters.
// Do not carry those particular open/closed states down the rest of the wall.
const fractions = [
  '303331113330042334231444211022211222342022322143',
  '2222221222412224322244222244244444412230002121',
]

function curtain({ face, box, length: w }) {
  const pitch = w / 65, cap = roof - 0.42, step = (cap - base) / 16
  function panel(l, y, r, h, z, color, kind = 0) {
    face([[l,y,z], [r,y,z], [r,h,z], [l,h,z]], color, kind)
  }
  box(0, cap, -0.22, w, roof, 0.13, silver)
  box(0, roof - 0.105, -0.31, w, roof, 0.24, 0x7a909b, 5)
  // The last fourteen repeats below the crop are inferred from the two
  // podium rows and the common module visible on the upper setbacks.
  for (let j = 0; j < 16; j++) {
    const high = cap - j * step, y = high - step, head = y + 1.82
    for (const [a, b, color] of [[0, 25, pale], [25, 40, navy], [40, 65, pale]]) {
      const l = a * pitch, r = b * pitch
      panel(l, head, r, high, 0, color)
      panel(l, y, r, head, -0.09, a === 25 ? 0x273744 : 0x375561, 9.375)
      box(l, y, -0.1, r, y + 0.094, 0.092, silver)
      box(l, head - 0.054, -0.1, r, head + 0.054, 0.078, 0x91aab3)
    }
    for (let i = 0; i < 65; i++) {
      const fraction = fractions[j]?.[i] ?? 2
      if (!Number(fraction)) continue
      const l = i * pitch, r = l + pitch
      panel(l, head - 0.43 * fraction, r, head, -0.048, i >= 25 && i < 40 ? 0x438c81 : 0x539e91)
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
