import { classifyRings } from '@mapbox/vector-tile'
import earcut from 'earcut'
import { TILE } from './geo.js'
import { wallPlan } from './facades.js'

// Store a point inside the largest roof triangle (the bbox center can fall in a courtyard).
function register(m, first, xy, tris, bin) {
  let area = 0,
    x,
    z
  for (let i = 0; i < tris.length; i += 3) {
    const a = 2 * tris[i],
      b = 2 * tris[i + 1],
      c = 2 * tris[i + 2]
    const size = Math.abs(
      (xy[b] - xy[a]) * (xy[c + 1] - xy[a + 1]) - (xy[b + 1] - xy[a + 1]) * (xy[c] - xy[a]),
    )
    if (size > area) {
      area = size
      x = (xy[a] + xy[b] + xy[c]) / 3
      z = (xy[a + 1] + xy[b + 1] + xy[c + 1]) / 3
    }
  }
  if (!area) return
  const slot = m.buildings.length
  m.buildings.push(x, z, first, m.indices.length, bin)
  return slot
}

function roofCode(feature, rim, y, bin) {
  // One feature can group a block of separate rowhouses. Use a
  // corner for low roofs but keep coplanar tower parts together.
  const n = feature.extent
  let corner = Infinity,
    edge = false,
    alongX = 0,
    alongZ = 0
  for (let i = 1; i < rim.length; i++) {
    const a = rim[i - 1],
      b = rim[i]
    if (a.x <= 64 || a.x >= n - 64 || a.y <= 64 || a.y >= n - 64) edge = true
    corner = Math.min(corner, a.x * n + a.y)
    const dx = b.x - a.x,
      dz = b.y - a.y
    if (dx * dx + dz * dz > alongX * alongX + alongZ * alongZ) {
      alongX = dx
      alongZ = dz
    }
  }
  // Buffered copies can have different IDs AND corners. On the
  // overlap use only the common source height, before city corrections.
  const part = y < 45 ? corner : feature.id ?? bin
  const key = (edge ? 0 : part) + 100 * (feature.properties.render_height || 8)
  const seed = Math.imul(key, 0x9e3779b1) >>> 24
  const angle = Math.atan2(alongZ, alongX)
  // Above survey UVs, exact in Float32: eight seed bits and 512 half-turn directions.
  return 131072 + 512 * seed + (Math.round((angle * 512) / Math.PI) & 511)
}

const blind = (code) => 1 + (4096 + (Math.round(code * 65536) % 4096)) / 65536

// Exposed sidewalk edges confirmed against the street and the fitted wall,
// even where the generic use class leaves a blank base. A grouped feature
// can include several buildings. Never extend the exception around a corner.
function sidewalkEdge(bin, id, a, b) {
  switch (bin) {
    case 1024651: // 208 W 41st
      return id === 2646519750 && a.x === 2892 && a.y === 2025 && b.x === 2957 && b.y === 2060
    case 1076192: // 240 W 47th
      return id === 2586192550 && a.x === 3244 && a.y === 984 && b.x === 3371 && b.y === 1055
    case 1080939: // 433 W 47th
      return id === 2646512220 && a.x === 2298 && a.y === 407 && b.x === 2287 && b.y === 401
    case 1024820: // 250 W 52nd
      return id === 2646512290 && a.x === 3592 && a.y === 170 && b.x === 3664 && b.y === 210
    default:
      return false
  }
}

// One renderer per tile: all three batches share party walls and the planting mask.
// A null batch stamps the footprint without emitting geometry.
export function tilePolygons(x0, z0, plants, { aprons, uses, study }) {
  const edges = new Map()

  // Exact reversed footprint edges are party walls. Leave the
  // exposed part above a shorter neighbor blind, not glazed.
  function partyWall(m, a, b, code) {
    const u = a.x * 65536 + a.y,
      v = b.x * 65536 + b.y
    const other = edges.get(`${v}:${u}`)
    if (!other) {
      edges.set(`${u}:${v}`, { detail: m.detail, first: m.detail.length + 2 })
      return code
    }
    for (let j = other.first; j < other.first + 12; j += 3)
      other.detail[j] = blind(other.detail[j])
    return blind(code)
  }

  return function polygon(feature, m, y, color, kind = 0, options = {}) {
    const {
      cover,
      record,
      exterior,
      base = null,
      groups = classifyRings(feature.loadGeometry()),
      roadWidth,
      bin = 0,
    } = options
    const scale = TILE / feature.extent
    for (const rings of groups) {
      const first = m?.indices.length
      const xy = [],
        holes = []
      const start = m ? m.pos.length / 3 : 0
      const roof = base === null ? 0 : roofCode(feature, rings[0], y, bin)
      for (const ring of rings) {
        if (xy.length) holes.push(xy.length / 2)
        for (let i = 0; i < ring.length - 1; i++) {
          const x = x0 + ring[i].x * scale,
            z = z0 + ring[i].y * scale
          xy.push(x, z)
          m?.vertex(x, y, z, base === null ? color : 0xf0e5d8, 1, base === null ? kind : 5, roof)
        }
      }
      const tris = earcut(xy, holes)
      plants.triangles(xy, tris, cover, y)
      if (!m) continue
      for (const v of tris) m.indices.push(start + v)
      if (base === null) continue
      for (const ring of rings) {
        for (let i = 1; i < ring.length; i++) {
          const a = ring[i - 1],
            b = ring[i]
          const x = x0 + a.x * scale,
            z = z0 + a.y * scale,
            X = x0 + b.x * scale,
            Z = z0 + b.y * scale
          const dx = X - x,
            dz = Z - z,
            len = Math.hypot(dx, dz)
          if (len < 0.01) continue
          const sun = (-dz * 0.86 - dx * 0.51) / len
          const light = 0.74 + 0.25 * Math.max(0, sun) + 0.09 * sun
          const dark = light * (base > 5 ? 0.96 : 0.75)
          let code = kind,
            left = 0,
            right = len
          if (base < 0 && (kind === 1 || kind === 2)) {
            const width =
              ring === rings[0] && len >= 4 ? roadWidth((x + X) / 2, (z + Z) / 2, dx / len, dz / len) : 0
            if (width) {
              const entrance = sidewalkEdge(bin, feature.id, a, b)
              aprons.add(m, x, z, X, Z, len, width, entrance)
            }
            const plan = wallPlan(
              len,
              y,
              kind,
              width,
              record?.floors,
              record?.year,
              exterior?.front,
              uses?.get(record?.bbl),
            )
            left = plan.left
            right = left + plan.bays
            code = plan.code
            if (len >= 1.9) code = partyWall(m, a, b, code)
          }
          // Light stays in [0,2), so a constant finish survives interpolation.
          const offset = 2 * (exterior?.finish || 0)
          m.quad(
            m.vertex(x, base, z, color, offset + dark, code, left),
            m.vertex(X, base, Z, color, offset + dark, code, right),
            m.vertex(X, y, Z, color, offset + light, code, right),
            m.vertex(x, y, z, color, offset + light, code, left),
          )
        }
      }
      const slot = register(m, first, xy, tris, bin)
      // Keep both interpretations inside one building range. Partition moves
      // the range but not its registry slot or the relative split point.
      const fit = base < 0 ? study : study?.elevated
      if (fit && slot !== undefined) {
        const draw = fit(feature, rings, record?.bin)
        if (draw) {
          const count = m.indices.length - m.buildings[slot + 2]
          draw(m, slot)
          m.buildings[slot + 3] = m.indices.length
          m.studies ??= []
          m.studies.push({ slot, count })
        }
      }
    }
  }
}
