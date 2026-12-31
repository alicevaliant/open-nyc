import { rowFrame } from '../../row-frame.js'
import { panel } from '../../kit/panel.js'
import { TILE } from '../../geo.js'

const grade = -0.68, frame = 0x303843, gasket = 0x1e2731
const glazing = [0x304053, 0x39485a, 0x34404e, 0x364559]
const smoke = [0x22232d, 0x24242e, 0x272730, 0x292932]
const enamel = [0x728590, 0x829fac, 0x8eacbc, 0x98b7c6]

// One folded section between end posts. Each row gives the next height,
// projection and finish, from the underside up to the back of the top lip.
function fold({ face, length }, y, z, rows) {
  for (const [h, d, color] of rows) {
    face([[0, y, z], [length, y, z], [length, h, d], [0, h, d]], color)
    y = h
    z = d
  }
}

function curtain(batch, a, b, bays, { spandrels, podium }, avenue) {
  const f = rowFrame(batch, a, b, grade)
  const { length, box } = f
  const step = length / bays, base = spandrels[0][0], fascia = 25.2
  for (let i = 0; i < bays; i++) {
    const l = step * i, r = l + step
    // Thin ground-level backplane only. Leave the sidewalk shop layer clear.
    panel(f, l, 0, r, base, 0.023, glazing[i % 4], 9.375)
    if (i) box(l - 0.045, 0, 0.012, l + 0.045, base, 0.054, gasket)
    for (const [row, [, hi]] of spandrels.entries()) {
      const top = spandrels[row + 1]?.[0] ?? fascia
      panel(f, l, hi, r, top, 0.044, smoke[row], 9.375)
    }
    if (i) {
      box(l - 0.055, base, 0.034, l + 0.055, fascia, 0.165, frame)
      box(l - 0.032, base, 0.164, l + 0.032, fascia, 0.175, 0x4f5962)
    }
  }
  // One square corner post closes both skins above the first course.
  if (avenue) {
    box(-0.048, base, 0, 0.048, podium, 0.198, frame)
    box(length - 0.05, base, -0.05, length + 0.198, podium, 0.198, frame)
  } else box(length - 0.05, base, 0, length + 0.045, podium, 0.198, frame)

  for (const [row, [lo, hi]] of spandrels.entries()) {
    fold(f, lo, row ? 0.044 : 0.023, [
      [lo, 0.148, gasket],
      [lo + 0.075, 0.148, frame],
      [lo + 0.105, 0.094, 0x657985],
      [hi - 0.085, 0.094, enamel[row]],
      [hi - 0.065, 0.135, gasket],
      [hi, 0.135, frame],
      [hi, 0.044, 0x526470],
    ])
  }
  fold(f, fascia, 0.044, [
    [fascia, 0.179, gasket],
    [fascia + 0.14, 0.179, 0x737c88],
    [fascia + 0.17, 0.082, frame],
    [podium - 0.22, 0.082, 0x353743],
    [podium - 0.16, 0.19, gasket],
    [podium, 0.19, 0x626977],
    [podium, 0, frame],
  ])
}

export function draw(batch, { ring, fit }) {
  const [a, b, c, d, e, f] = ring
  const { podium, rear, returnDepth } = fit
  const at = (p, q, depth) => {
    const t = depth * 4096 / (TILE * Math.hypot(q[0] - p[0], q[1] - p[1]))
    return p.map((v, i) => v + (q[i] - v) * t)
  }
  const g = at(b, c, returnDepth), h = at(a, f, returnDepth)
  const j = at(b, c, 30.4)
  function roof(points, y) {
    batch.flat(points.map(p => p.map(n => n * TILE / 4096)), grade + y, 0x515560, 5)
  }
  function wall(p, q, top, bottom = -1.32) {
    const { face, length } = rowFrame(batch, p, q, grade)
    face([[0, bottom, 0], [length, bottom, 0], [length, top, 0], [0, top, 0]], 0x526070)
  }
  // The three higher map parts remain separate, including the flush south blade.
  roof([a, b, g, h], podium)
  roof([h, g, j, f], rear)
  roof([f, j, c, d], rear)
  batch.indices.push(...[d, e, f].map(([x, z]) =>
    batch.vertex(x * TILE / 4096, grade + rear, z * TILE / 4096, 0x515560, 1, 5)))
  wall(g, h, podium, rear)
  wall(h, a, podium)
  wall(a, b, 0)
  wall(b, g, 0)
  for (const [p, q] of [[g, c], [c, d], [d, e], [e, f], [f, h]]) wall(p, q, rear)
  curtain(batch, a, b, fit.bays, fit, true)
  curtain(batch, b, g, 11, fit, false)
}
