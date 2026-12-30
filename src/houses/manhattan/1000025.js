import { TILE } from '../../geo.js'
import { wallPlan } from '../../facades.js'
import { rowFrame } from '../../row-frame.js'

const grade = -0.68, stone = 0xb7afa2, panel = 0x847d72, joint = 0x9f9789

// Keep the map-facing orientation and bay coordinates for all street walls.
// The archival view only covers the upper portion over the service lane.
function ordinary(m, a, b, width, top) {
  const dx = (a[0] - b[0]) * TILE / 4096, dz = (a[1] - b[1]) * TILE / 4096
  const length = Math.hypot(dx, dz)
  const { left, bays, code } = wallPlan(length, 63, 1, width, 24, 1930, null, 'retail')
  const sun = (-dz * 0.86 - dx * 0.51) / length
  const light = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
  const at = ([x, z], y, u) => m.vertex(x * TILE / 4096, y, z * TILE / 4096, 0xaaa69d,
    light * (0.75 + 0.25 * (y + 2) / 65), code, u)
  m.quad(at(b, -2, left), at(a, -2, left + bays), at(a, top, left + bays), at(b, top, left))
}

function west({ face, box, length }, { axes, rowCenters, aperture, ledge, parapet }, base) {
  const [w, h] = aperture
  const plane = (l, y, r, t, z, color, kind = 0) =>
    face([[l, y, z], [r, y, z], [r, t, z], [l, t, z]], color, kind, kind ? 1 : 0.81)
  // Build each wall course around the actual openings. The dark inner
  // field stops below the top row and above the lowest complete row.
  let top = ledge
  for (const [row, center] of rowCenters.entries()) {
    const low = center - h / 2, high = center + h / 2
    const bottom = row === rowCenters.length - 1 ? base : (rowCenters[row + 1] + center) / 2
    for (const [i, x] of axes.entries()) {
      const l = x - w / 2, r = x + w / 2
      const start = i === 0 ? 0 : (axes[i - 1] + x) / 2
      const end = i === axes.length - 1 ? length : (axes[i + 1] + x) / 2
      const inner = row > 0 && row < 9 && i >= 2 && i <= 7
      const tint = inner ? panel : stone
      plane(start, bottom, end, low, 0, tint)
      plane(start, low, l, high, 0, tint)
      plane(r, low, end, high, 0, tint)
      plane(start, high, end, top, 0, tint)
      if (inner) {
        for (const u of [l, r]) box(u - 0.06, bottom, -0.04, u + 0.06, top, 0.07, joint)
        plane(start, bottom, end, bottom + 0.11, 0.025, joint)
        plane(start, high + 0.1, end, high + 0.19, 0.025, joint)
      }
      const corners = [[l, low], [r, low], [r, high], [l, high]]
      for (const [j, p] of corners.entries()) {
        const q = corners[(j + 1) % 4]
        face([[...p, 0], [...q, 0], [...q, -0.32], [...p, -0.32]], tint, 0, [0.9, 0.67, 0.51, 0.7][j])
      }
      plane(l, low, r, high, -0.32, 0x403f42)
      plane(l + 0.07, low + 0.08, r - 0.07, high - 0.08, -0.29, 0x49505a, 9.375)
      const rail = high - 0.76
      box(l, rail, -0.31, r, rail + 0.085, -0.2, 0x484348)
      box(l - 0.085, low - 0.1, -0.19, r + 0.085, low, 0.14, joint)
    }
    top = bottom
  }
  plane(0, ledge, length, parapet, 0, stone)
  box(0, ledge + 0.03, -0.04, length, ledge + 0.34, 0.32, panel)
  for (let i = 0; i < 32; i++) {
    const x = length * (i + 0.5) / 32
    box(x - 0.28, ledge + 0.34, -0.03, x + 0.28, parapet - 0.67, 0.29, joint)
  }
  box(0, parapet - 0.67, -0.08, length, parapet - 0.41, 0.43, panel)
  box(0, parapet - 0.41, -0.15, length, parapet, 0.51, stone)
}

export function draw(m, { ring, fit }) {
  const base = 26.33
  for (const [i, a] of ring.entries()) {
    const b = ring[(i + 1) % ring.length]
    ordinary(m, a, b, [0, 7, 9, 7][i], i === 0 ? grade + base : 63)
  }
  west(rowFrame(m, ring[0], ring[1], grade), fit, base)
  // Keep the original map interface under the retained upper stack.
  const roof = ring.map(([x, z]) => [x * TILE / 4096, z * TILE / 4096])
  m.flat(roof, 63, 0xf0e5d8, 5)
}
