import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'

const steel = 0x3e4146, reveal = 0x252932, shadow = 0x151921
const roof = 178.05, low = 23.67, grade = -0.68

// Rectified grid. Two tall, nearly black slots interrupt the regular spandrels.
// Carry only the module down below the crop and around the unseen north side.
function curtain(f, bays, light) {
  const { face, box, length: w } = f
  const step = w / bays
  function strip(y, h, z, color) {
    face([[0, y, z], [w, y, z], [w, h, z], [0, h, z]], color, 0, light)
  }
  function edge(y, z, front, color) {
    face([[0, y, z], [w, y, z], [w, y, front], [0, y, front]], color)
  }
  strip(-0.55, roof, -0.38, shadow)
  strip(-0.55, 5.7, -0.15, reveal)
  edge(5.7, -0.38, 0, shadow)
  for (const [bottom, top, rows] of [[5.7, 42.7, 10], [49.85, 131.3, 22], [138.1, roof, 11]]) {
    const rise = (top - bottom) / rows
    for (let j = 0; j < rows; j++) {
      const y = bottom + j * rise, sill = y + 0.89, head = y + rise - 0.44
      strip(y, sill, 0, steel)
      strip(head, y + rise, 0, steel)
      edge(sill, -0.15, 0, 0x64676b)
      edge(head, -0.15, 0, reveal)
      // Glazing is continuous behind the piers, including its reflection coordinate.
      const pane = light < 1 ? 0x56606a : 0x747f89
      face([[0, sill, -0.15], [w, sill, -0.15], [w, head, -0.15], [0, head, -0.15]], pane, 9.375)
      strip(sill + 0.54, sill + 0.615, -0.1, reveal)
    }
  }
  for (const [y, h] of [[42.7, 49.85], [131.3, 138.1]]) {
    edge(y, -0.38, 0.04, 0x6e7071)
    edge(h, -0.38, 0.04, shadow)
    strip(y, y + 0.15, 0.035, reveal)
    strip(h - 0.15, h, 0.035, reveal)
  }
  // Projecting mullions continue through both belts.
  for (let i = 0; i <= bays; i++) {
    const x = step * i, l = Math.max(0, x - 0.21), r = Math.min(w, x + 0.21)
    box(l, -0.55, -0.39, r, roof, 0.1, steel)
    box(l + 0.052, 5.7, 0.1, l + 0.102, roof, 0.137, 0x666971)
  }
}

export function draw(m, spec) {
  const [a, b, c, d, e] = spec.ring
  // The scan steps down about ten metres before the east lot line. Stop the
  // high plate at the mapped north jog and its opposite point on the south.
  const t = 68.67 / 77.99
  const cut = b.map((n, i) => n + (c[i] - n) * t)
  curtain(rowFrame(m, a, b, grade), 12, 1)
  curtain(rowFrame(m, b, cut, grade), 24, 0.85)
  curtain(rowFrame(m, e, a, grade), 24, 0.85)
  const unit = TILE / 4096
  function panel(ring, h, color) {
    const ids = ring.map(([x, z]) => m.vertex(x * unit, grade + h, z * unit, color))
    m.quad(...ids)
  }
  // The independently generated taller core passes through this plate.
  panel([a, b, cut, e], roof, 0x676b71)
  panel([e, cut, c, d], low, 0x666461)
  for (const [p, q, y, h] of [[cut, e, low, roof], [cut, c, -0.55, low],
    [c, d, -0.55, low], [d, e, -0.55, low]]) {
    const { length: w, face } = rowFrame(m, p, q, grade)
    face([[0, y, 0], [w, y, 0], [w, h, 0], [0, h, 0]], steel)
  }
}
