import areas from './district-areas.json' with { type: 'json' }
import { side } from './detail-cells.js'

// NYC DCP 2020 NTAs, projected by scripts/district-areas.py. Each group
// is a set of disjoint interiors; the same parity rule handles holes and
// cancels the shared edges of adjoining NTAs. Orient edges north to south
// so both sides of a boundary use the same floating-point interpolation.
const index = (v) => Math.floor(v / side)
const atZ = (edge, z) => edge.x + (z - edge.start) * edge.slope

function inside(edges, x, z) {
  let hit = false
  for (const e of edges) {
    if (e.start <= z && z < e.end && x < atZ(e, z)) hit = !hit
  }
  return hit
}

function stripes(rings) {
  const rows = new Map()
  for (const ring of rings) {
    for (let i = 1; i < ring.length; i++) {
      const a = ring[i - 1],
        b = ring[i]
      const [[x, start], [u, end]] = a[1] <= b[1] ? [a, b] : [b, a]
      const edge = { x, u, start, end, slope: end === start ? 0 : (u - x) / (end - start) }
      for (let j = index(start); j <= index(end); j++) {
        if (!rows.has(j)) rows.set(j, [])
        rows.get(j).push(edge)
      }
    }
  }
  return rows
}

// A cell can contain a sliver of land and no ring vertex or cell center
// in the district. Include every edge span clipped to this row, then fill
// the interior. A border cell may appear in both districts' inventories.
function cells(rows) {
  const keys = []
  for (const [j, edges] of [...rows].sort(([a], [b]) => a - b)) {
    const border = new Set()
    for (const e of edges) {
      const a = index(atZ(e, Math.max(e.start, j * side)))
      const b = index(e.end <= (j + 1) * side ? e.u : atZ(e, (j + 1) * side))
      for (let i = Math.min(a, b); i <= Math.max(a, b); i++) border.add(i)
    }
    const last = Math.max(...border)
    for (let i = Math.min(...border); i <= last; i++) {
      if (border.has(i) || inside(edges, (i + 0.5) * side, (j + 0.5) * side)) keys.push(`${i},${j}`)
    }
  }
  return keys
}

const districts = Object.entries(areas).map(([name, rings]) => [name, stripes(rings)])
export const districtCells = Object.fromEntries(districts.map(([name, rows]) => [name, cells(rows)]))

// Local metres. Harlem intentionally overlaps the earlier uptown survey.
export function districtAt(x, z) {
  const j = index(z)
  for (const [name, rows] of districts) {
    const edges = rows.get(j)
    if (edges && inside(edges, x, z)) return name
  }
  return null
}
