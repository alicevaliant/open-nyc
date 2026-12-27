import { geographic, project, rad } from './geo.js'
import { parkFixtures } from './park-fixtures.js'
import { Batch } from './tiles.js'
import seats from './square-seats.json' with { type: 'json' }

const grade = -0.845
const iron = 0x2e3738

// Sweep a dark granite sitting wall with a narrow bevel. Intersect adjacent
// offsets at each bend, so the wings and curved sections have no open seams.
function wall(m, way) {
  const path = way.map((point) => project(...point))
  const normals = path.slice(1).map(({ x, z }, i) => {
    const dx = x - path[i].x,
      dz = z - path[i].z
    const len = Math.hypot(dx, dz)
    return [-dz / len, dx / len]
  })
  let prev
  path.forEach(({ x, z }, i) => {
    const [a, b] = normals[Math.max(0, i - 1)]
    const [c, d] = normals[Math.min(i, normals.length - 1)]
    const denom = 1 + a * c + b * d
    const edge = (offset, h, light) =>
      m.vertex(
        x + ((a + c) * offset) / denom,
        grade + h,
        z + ((b + d) * offset) / denom,
        0x656263,
        light,
      )
    const row = [
      edge(-0.32, -0.09, 0.5),
      edge(-0.32, 0.43, 0.86),
      edge(-0.295, 0.46, 1.14),
      edge(0.295, 0.46, 1.14),
      edge(0.32, 0.43, 0.9),
      edge(0.32, -0.09, 0.61),
    ]
    if (prev) {
      for (let j = 0; j < 5; j++) m.quad(prev[j], row[j], row[j + 1], prev[j + 1])
    }
    if (!prev || i === path.length - 1) {
      m.quad(row[0], row[1], row[4], row[5])
      m.quad(row[1], row[2], row[3], row[4])
    }
    prev = row
  })
}

function table(m, [lon, lat, angle], players) {
  const { x, z } = project(lon, lat)
  const c = Math.cos(angle * rad),
    s = Math.sin(angle * rad)
  function panel(u, v, w, depth, h, color, shade = 1) {
    return [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([i, j]) => {
      const a = u + (i * w) / 2,
        b = v + (j * depth) / 2
      return m.vertex(x + c * a - s * b, grade + h, z + s * a + c * b, color, shade)
    })
  }
  function slab(u, v, w, depth, y, h, color) {
    const low = panel(u, v, w, depth, y, color, 0.62)
    const high = panel(u, v, w, depth, h, color, 1.08)
    m.quad(...high)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      m.quad(low[i], high[i], high[j], low[j])
    }
  }

  if (players) {
    // Opposing slatted seats and a dark pedestal top with pale inlaid squares.
    slab(0, 0, 0.34, 0.34, -0.09, 0.055, iron)
    slab(0, 0, 0.17, 0.17, 0.05, 0.7, iron)
    slab(0, 0, 0.93, 0.88, 0.69, 0.76, 0x3b3734)
    for (let i = 0; i < 8; i++)
      for (let j = i % 2; j < 8; j += 2)
        m.quad(...panel((i - 3.5) * 0.072, (j - 3.5) * 0.072, 0.072, 0.072, 0.764, 0xf2e1bd))
    for (const side of [-1, 1]) {
      const seat = geographic(x - s * side * 0.75, z + c * side * 0.75)
      players.push([seat.lon, seat.lat, angle + (side > 0 ? 180 : 0), '#ab805b', 1.25, true, false])
    }
  } else {
    const green = 0x3a6152
    for (const side of [-1, 1]) {
      slab(0, side * 0.69, 1.85, 0.34, 0.39, 0.45, green)
      const u = side * 0.61
      slab(u, 0, 0.089, 1.6, 0.32, 0.4, iron)
      for (const v of [-0.29, 0.29]) slab(u, v, 0.09, 0.085, -0.09, 0.71, iron)
    }
    for (const v of [-0.3, -0.1, 0.1, 0.3]) slab(0, v, 1.85, 0.19, 0.69, 0.76, green)
  }
}

// Placement © OpenStreetMap contributors, ODbL; profiles and dimensions illustrative.
export function squareSeats() {
  const m = new Batch()
  const benches = seats.benches.slice()
  for (const path of seats.granite) wall(m, path)
  for (const point of seats.chess) table(m, point, benches)
  for (const point of seats.picnic) table(m, point)
  parkFixtures(m, () => grade, { benches, lamps: [] })
  return m.pack()
}
