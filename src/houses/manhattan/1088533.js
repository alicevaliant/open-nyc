import { rowFrame } from '../../row-frame.js'
import { TILE } from '../../geo.js'

const grade = -0.68, frame = 0x303843, gasket = 0x1e2731
const glazing = [0x304053, 0x39485a, 0x34404e, 0x364559]
const enamel = [0x94b8ca, 0xa0c3d1, 0x95b4ca]

// Four pale courses turn the avenue corner; the top light is much taller.
function curtain(batch, a, b, bays, { spandrels, podium }) {
  const { length, face, box } = rowFrame(batch, a, b, grade)
  const step = length / bays
  // Thin ground-level backplane only. Leave the sidewalk shop layer clear.
  for (let i = 0; i < bays; i++) {
    const l = step * i, r = l + step
    let last = 0
    for (const [lo, hi] of spandrels) {
      const d = last ? 0.044 : 0.023
      face([[l, last, d], [r, last, d], [r, lo, d], [l, lo, d]], glazing[i % 4], 9.375)
      face([[l, lo, 0.084], [r, lo, 0.084], [r, hi, 0.084], [l, hi, 0.084]], enamel[i % 3])
      last = hi
    }
    face([[l, last, 0.044], [r, last, 0.044], [r, podium, 0.044], [l, podium, 0.044]], glazing[(i + 1) % 4], 9.375)
    if (i) box(l - 0.045, 0, 0.012, l + 0.045, spandrels[0][0], 0.054, gasket)
    box(l - 0.048, spandrels[0][0], 0.034, l + 0.048, podium, 0.165, frame)
    box(l - 0.022, spandrels[0][0], 0.164, l + 0.022, podium, 0.175, 0x59616a)
  }
  box(length - 0.05, spandrels[0][0], 0.034, length + 0.045, podium, 0.164, frame)
  for (const y of spandrels.flat()) box(0, y - 0.052, 0.039, length, y + 0.052, 0.135, gasket)
  box(0, 24.72, 0.035, length, 24.81, 0.136, frame)
  box(0, podium - 0.38, 0.035, length, podium, 0.19, frame)
  box(0, podium - 0.14, 0.19, length, podium - 0.08, 0.205, 0x828893)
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
  curtain(batch, a, b, fit.bays, fit)
  curtain(batch, b, g, 11, fit)
}
