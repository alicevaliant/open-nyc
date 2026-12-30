import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { corniceBands } from '../../kit/cornice.js'
import { roofCap } from '../../kit/roofs.js'

const paint = 0x345749, shade = 0x1d3935, bead = 0x638070
const iron = 0x22232a, steel = 0x43444b, glass = 0x31404a, dark = 0x14191d

// Keep the map's procedural bays everywhere except the photographed corner.
function shell(m, f, { ring, fit }) {
  const w = f.length, unit = TILE / 4096
  const roof = (_, z) => fit.frontHeight + fit.slope * z
  const top = roofCap(f, [[0, 0], [w, 0], [w, -2*w], [0, -2*w]], roof, 0x857b72)
  f.box(2.5, 14.2, -9.96, 4.5, fit.enclosureHeight, -6.94, 0x80645a)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    const [x, z] = ring[i], [u, v] = ring[j]
    const length = Math.hypot(u - x, v - z) * unit
    const { left, bays, code } = wallPlan(length, fit.frontHeight + fit.grade, 1, i ? 0 : 8, null, 1900)
    function vertex(s, y) {
      const t = s / length
      return m.vertex((x + (u - x)*t)*unit, y + fit.grade, (z + (v - z)*t)*unit,
        0x9d5947, i ? 0.81 : 1, code, left + bays*t)
    }
    const base = i ? -1 : 3.2
    m.quad(vertex(0, base), vertex(length, base), vertex(length, top[j][1]), vertex(0, top[i][1]))
    if (!i) m.quad(vertex(2.9, -1), vertex(w, -1), vertex(w, base), vertex(2.9, base))
  }
}

// The left grille is drawn across the window. Each pair of straps pivots
// over a vertical bar, unlike the tightly folded stack beside the door.
function grille(f) {
  const pitch = 1.56 / 13
  for (let i = 0; i <= 13; i++) {
    const x = 0.07 + i*pitch
    f.box(x - 0.012, 0.685, 0.155, x + 0.012, 2.9, 0.18, iron)
    if (!i) continue
    for (const [lo, hi] of [[0.8, 1.19], [1.28, 1.66], [1.85, 2.055], [2.25, 2.46], [2.48, 2.71]]) {
      for (const sign of [-1, 1]) {
        const a = sign > 0 ? x : x - pitch, b = sign > 0 ? x - pitch : x
        const z = 0.19 + sign*0.005
        f.face([[a-0.009, lo, z], [a+0.009, lo, z], [b+0.009, hi, z], [b-0.009, hi, z]], iron)
      }
    }
  }
  for (let i = 0; i < 9; i++) {
    const x = 2.44 + 0.031*i
    f.box(x, 0.16, 0, x+0.016, 2.58, 0.128, i % 2 ? iron : steel)
  }
  for (const y of [0.38, 1.09, 1.68, 2.35]) f.box(2.435, y, 0.12, 2.71, y+0.02, 0.137, iron)
}

function entrance(f) {
  const { box } = f
  // Recess, glazed return, dark opening and high panel over the door.
  box(1.68, -0.55, -0.35, 2.72, 2.64, -0.29, dark)
  box(1.67, 0.16, -0.29, 2.12, 2.6, -0.08, shade)
  panel(f, 1.73, 0.76, 2.06, 1.76, -0.066, glass, 9.375)
  panel(f, 1.73, 1.82, 2.06, 2.52, -0.066, 0x735345, 9.375)
  box(1.71, 1.76, -0.08, 2.09, 1.82, -0.032, paint)
  box(2.12, 2.03, -0.29, 2.71, 2.61, -0.115, shade)
  panel(f, 2.16, 2.075, 2.62, 2.54, -0.11, dark)
  box(2.71, -0.55, -0.3, 2.9, 2.61, 0.081, paint)
  box(2.73, 0.35, 0.08, 2.88, 2.27, 0.1, bead)
  panel(f, 2.745, 0.374, 2.865, 2.25, 0.104, paint)
  for (const y of [0.32, 2.29, 2.55]) box(2.71, y, 0.077, 2.91, y+0.035, 0.127, bead)
  box(1.62, 2.58, -0.29, 2.9, 2.94, 0.037, shade)
  for (let i = 0; i < 23; i++) {
    const x = 1.716 + 0.052*i
    box(x, 2.58, 0.035, x+0.044, 2.925, 0.069, paint)
  }
  box(1.67, 2.53, -0.09, 2.72, 2.59, 0.109, iron)
  box(0.46, -0.43, -0.31, 2.92, 0.16, 0.53, 0xad9e8d)
}

export function draw(m, spec) {
  const f = rowFrame(m, spec.ring[0], spec.ring[1], spec.fit.grade)
  shell(m, f, spec)
  const { box } = f
  box(0.008, -0.65, -0.4, 1.69, 2.94, 0.018, shade)
  panel(f, 0.07, 0.68, 1.63, 2.91, 0.03, glass, 9.375)
  panel(f, 0.09, 1.84, 1.6, 2.51, 0.043, 0xbdb395, 9.375)
  box(0.055, 1.765, 0.036, 1.64, 1.837, 0.073, iron)
  box(0.015, 0.614, 0, 1.685, 0.689, 0.214, paint)
  box(0.012, 0.66, 0.2, 1.688, 0.681, 0.219, bead)
  box(1.63, 0.16, 0, 1.71, 2.92, 0.158, paint)
  for (let i = 0; i < 24; i++) {
    const y = 0.76 + i*0.037
    f.face([[1.645,y,0.16],[1.698,y+0.028,0.16],[1.698,y+0.045,0.16],[1.645,y+0.017,0.16]], bead)
  }
  entrance(f)
  grille(f)
  corniceBands(f, 0, 2.91, 2.91, [
    [2.96, -0.17, 0.164, iron], [3, -0.17, 0.143, bead], [3.18, -0.17, 0.115, paint],
    [3.22, -0.17, 0.165, shade], [3.265, -0.17, 0.206, bead], [3.293, -0.17, 0.233, steel],
  ])
}
