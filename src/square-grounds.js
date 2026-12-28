import earcut from 'earcut'
import { indexSurface } from './surfaces.js'
import { Batch } from './tiles.js'
import { project } from './geo.js'
import mapped from './square-grounds.json' with { type: 'json' }

function point([lon, lat]) {
  const { x, z } = project(lon, lat)
  return [x, z]
}
function pave(m, ring, y, color, kind) {
  const path = ring.slice(0, -1).map(point),
    start = m.pos.length / 3
  for (const [x, z] of path) m.vertex(x, y, z, color, 1, kind)
  for (const i of earcut(path.flat())) m.indices.push(start + i)
}

// Open the railing at mapped gates. Split the two sides of a closed way
// at its repeated node too, so the first panel never seals the entrance.
export function railings() {
  const spans = []
  for (const [line, height, gates] of mapped.fences) {
    const path = line.map(point)
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [a, b] = path[i],
        len = Math.hypot(a - x, b - z)
      const left = gates.includes(i - 1) ? 0.85 : 0,
        right = len - (gates.includes(i) ? 0.85 : 0)
      if (right - left < 0.03) continue
      const p = (t) => [x + ((a - x) * t) / len, z + ((b - z) * t) / len]
      spans.push([p(left), p(right), height])
    }
  }
  return spans
}
const iron = 0x273a36
function panel(m, [x, z], [a, b], height) {
  const length = Math.hypot(a - x, b - z),
    dx = (a - x) / length,
    dz = (b - z) / length
  const v = (s, h, w = 0, color = iron) =>
    m.vertex(x + dx * s - dz * w, h - 0.88, z + dz * s + dx * w, color)
  const strip = (u, t, y, h, color) =>
    m.quad(v(u, y, 0, color), v(t, y, 0, color), v(t, h, 0, color), v(u, h, 0, color))
  strip(0, length, 0.1, 0.145)
  strip(0, length, height - 0.085, height - 0.032)
  // Narrow handrail cap; the collision strip below accounts for stride length.
  m.quad(v(0, height, -0.03), v(length, height, -0.03), v(length, height, 0.03), v(0, height, 0.03))
  const panels = Math.ceil(length / 2.15),
    n = Math.max(panels, Math.round(length / (panels * 0.18)) * panels)
  for (let i = 0; i < n; i++) {
    const t = (i * length) / n
    if (i % (n / panels) === 0) {
      strip(t - 0.042, t + 0.042, -0.045, height + 0.04)
      m.quad(v(t, 0, -0.04), v(t, 0, 0.04), v(t, height, 0.04), v(t, height, -0.04))
      strip(t - 0.065, t + 0.065, height, height + 0.052, 0x506358)
    } else strip(t - 0.012, t + 0.012, 0.12, height - 0.055)
  }
}
export function squareGrounds() {
  const m = new Batch()
  pave(m, mapped.border, -0.88, 0xa59f96, -8)
  for (const lawn of mapped.grass) pave(m, lawn, -0.858, 0x9cb865, 8)
  for (const garden of mapped.gardens) pave(m, garden, -0.834, 0x799b54, 8)
  for (const span of railings()) panel(m, ...span)
  return m.pack()
}

// Index horizontal strips once. Wider than a single 30 cm stride, but
// still leave more than a metre of clear passage through each open gate.
export function fenceSurface(dogFences) {
  const mesh = new Batch()
  for (const [[x, z], [a, b]] of [...railings(), ...dogFences]) {
    const k = 0.16 / Math.hypot(a - x, b - z),
      u = (b - z) * k,
      v = (x - a) * k
    mesh.flat(
      [
        [x + u, z + v],
        [a + u, b + v],
        [a - u, b - v],
        [x - u, z - v],
      ],
      0.05,
      0,
    )
  }
  return indexSurface(mesh.pos, mesh.indices)
}
