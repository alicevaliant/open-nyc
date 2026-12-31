import { TILE } from '../../geo.js'
import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'

const steel = 0x3e4146, reveal = 0x252932, shadow = 0x151921
const roof = 178.05, low = 23.67, grade = -0.68

// Rectified grid. Two tall, nearly black slots interrupt the regular spandrels.
// Carry only the module down below the crop and around the unseen north side.
function curtain(f, bays, light) {
  const { face, box, length: w } = f
  const step = w / bays
  function strip(y, h, z, color, shade = light) {
    panel(f, 0, y, w, h, z, color, 0, shade)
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
      // The glass gets brighter up both faces. Don't bake in the neighboring
      // building reflected across the lower south panels in this one view.
      const gray = Math.round(light * (79 + 67 * y / roof))
      const pane = gray * 0x010101 + 0x00060c
      const frame = light * (0.79 + 0.4 * y / roof)
      strip(y, sill, 0, steel, frame)
      strip(head, y + rise, 0, steel, frame)
      edge(sill, -0.21, 0, 0x64676b)
      edge(head, -0.15, 0, reveal)
      // A narrow lower light sits behind the main pane. Return both edges
      // of the dividing rail to the glass, continuous behind the piers.
      const rail = sill + 0.45, cap = rail + 0.15
      panel(f, 0, sill, w, rail, -0.21, pane - 0x040404, 9.375)
      edge(rail, -0.21, -0.07, reveal)
      strip(rail, cap, -0.07, steel, frame)
      edge(cap, -0.15, -0.07, 0x64676b)
      panel(f, 0, cap, w, head, -0.15, pane, 9.375)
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
    box(l, -0.55, -0.39, r, roof, 0.1, light < 1 ? 0x32353b : steel)
  }
}

export function draw(m, spec) {
  const [a, b, c, d, e] = spec.ring
  // The scan steps down about ten metres before the east lot line. Stop the
  // high plate at the mapped north jog and its opposite point on the south.
  const t = 68.67 / 77.99
  const cut = b.map((n, i) => n + (c[i] - n) * t)
  curtain(rowFrame(m, a, b, grade), 12, 1)
  curtain(rowFrame(m, b, cut, grade), 24, 0.8)
  curtain(rowFrame(m, e, a, grade), 24, 0.8)
  const unit = TILE / 4096
  function plate(ring, h, color) {
    const ids = ring.map(([x, z]) => m.vertex(x * unit, grade + h, z * unit, color))
    m.quad(...ids)
  }
  // The independently generated taller core passes through this plate.
  plate([a, b, cut, e], roof, 0x676b71)
  plate([e, cut, c, d], low, 0x666461)
  for (const [p, q, y, h] of [[cut, e, low, roof], [cut, c, -0.55, low],
    [c, d, -0.55, low], [d, e, -0.55, low]]) {
    const { length: w, face } = rowFrame(m, p, q, grade)
    face([[0, y, 0], [w, y, 0], [w, h, 0], [0, h, 0]], steel)
  }
}
