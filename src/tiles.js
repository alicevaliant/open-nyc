import { VectorTile, classifyRings } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { parking } from './parking.js'
import { tradeCenter } from './landmarks.js'
import earcut from 'earcut'
import { TILE, ORIGIN } from './geo.js'
import { wallFinish } from './exteriors.js'
import { frontage, wallPlan } from './facades.js'
import { addRoad } from './road-network.js'
import { greenery, surface } from './greens.js'

export function decode(data) {
  return new VectorTile(new Pbf(data)).layers
}

export function* features(layer) {
  for (let i = 0; i < (layer?.length || 0); i++) yield layer.feature(i)
}

// detail = fitted bays or distance along facade, directional light, surface kind.
// -2 paving, -1 asphalt, 0 details, 1 masonry, 2 glass, 3 water, 4 streets, 5 roofs, 6 terrain, 7 survey, 8 park, 9 luminous lettering.
export class Batch {
  buildings = []
  pos = []
  detail = []
  colors = []
  indices = []
  vertex(x, y, z, color, light = 1, kind = 0, u = 0) {
    this.pos.push(x, y, z)
    this.detail.push(u, light, kind)
    this.colors.push(color >> 16, (color >> 8) & 255, color & 255)
    return this.pos.length / 3 - 1
  }
  quad(a, b, c, d) {
    this.indices.push(a, b, c, c, d, a)
  }
  flat(points, y, color, kind = 0) {
    this.quad(...points.map(([x, z]) => this.vertex(x, y, z, color, 1, kind)))
  }
  pack() {
    return {
      position: new Float32Array(this.pos),
      detail: new Float32Array(this.detail),
      tint: new Uint8Array(this.colors),
      index: new Uint32Array(this.indices),
      buildings: new Float32Array(this.buildings),
    }
  }
}

const masonry = [
  0xe6b897, 0xe7caba, 0xf4e0c3, 0xf0d8b9, 0xe3a68b, 0xffedcf, 0xffe6c7, 0xd8baa5, 0xe0cfc8, 0xf8e5d7,
]
const glass = [0x97c2cd, 0xb4d1d9, 0x91b2c6, 0xcee2e7, 0xc3d7da, 0xb3ced7]
// The bundled East River tile also contains flat water-level copies of the two decks.
const deckIds = new Set([
  5805163902, 172337463, 3751572622, 2255235690, 461792182, 3572606312, 461893052, 463402370, 5265033480,
  9312230870, 461792102, 461792172, 461771522, 4325502552, 3751572610,
])
// OpenMapTiles groups multiple footbridges in one feature. Only Bow Bridge
// has a custom deck and railings; keep every other centerline.
export function bowPath(id, x, z) {
  return id === 442255870 && Math.hypot(x - 2711, z + 6883) < 30
}
const streetWidths = { minor: 9, tertiary: 10, secondary: 14, primary: 16 }
const widths = {
  motorway: 17,
  trunk: 15,
  primary: 13,
  secondary: 11,
  tertiary: 10,
  minor: 7,
  service: 4,
  path: 2,
  pier: 6,
}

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
  if (area) m.buildings.push(x, z, first, m.indices.length, bin)
}

export function buildTile(data, tx, ty, match = () => null) {
  return buildLayers(decode(data), tx, ty, match)
}

export function buildLayers(layers, tx, ty, match, walls, uses, { lots, replacement } = {}) {
  const main = new Batch(),
    near = new Batch(),
    mid = new Batch()
  let seed = tx * 16384 + ty
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const choose = (list) => list[Math.floor(random() * list.length)]
  const x0 = (tx - ORIGIN[0]) * TILE,
    z0 = (ty - ORIGIN[1]) * TILE
  const roads = []
  let roadWidth
  const edges = new Map()
  const blind = (code) => 1 + (4096 + (Math.round(code * 65536) % 4096)) / 65536
  const plants = greenery(x0, z0, seed)
  const square = [
    [x0, z0],
    [x0 + TILE, z0],
    [x0 + TILE, z0 + TILE],
    [x0, z0 + TILE],
  ]
  main.flat(square, -2, 0xe2dbcb, 6)

  function polygon(feature, m, y, color, kind = 0, options = {}) {
    const {
      cover,
      record,
      exterior,
      base = null,
      groups = classifyRings(feature.loadGeometry()),
      bin = 0,
    } = options
    const scale = TILE / feature.extent
    for (const rings of groups) {
      const first = m?.indices.length
      const xy = [],
        holes = []
      const start = m ? m.pos.length / 3 : 0
      for (const ring of rings) {
        if (xy.length) holes.push(xy.length / 2)
        for (let i = 0; i < ring.length - 1; i++) {
          const x = x0 + ring[i].x * scale,
            z = z0 + ring[i].y * scale
          xy.push(x, z)
          m?.vertex(x, y, z, base === null ? color : 0xf0e5d8, 1, base === null ? kind : 5)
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
            // Exact reversed footprint edges are party walls. Leave the
            // exposed part above a shorter neighbor blind, not glazed.
            if (len >= 1.9) {
              const u = a.x * 65536 + a.y,
                v = b.x * 65536 + b.y
              const other = edges.get(`${v}:${u}`)
              if (other) {
                code = blind(code)
                for (let j = other.first; j < other.first + 12; j += 3)
                  other.detail[j] = blind(other.detail[j])
              } else edges.set(`${u}:${v}`, { detail: m.detail, first: m.detail.length + 2 })
            }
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
      register(m, first, xy, tris, bin)
    }
  }

  for (const f of features(layers.water))
    if (f.type === 3 && f.id !== 9599296172) polygon(f, main, 0, 0x499ebb, 3)
  for (const layer of ['park', 'landcover', 'landuse']) {
    for (const f of features(layers[layer])) {
      if (f.type !== 3) continue
      const style = surface(layer, f.properties)
      if (style) polygon(f, main, style.y, style.color, 8, style)
      else if (f.properties.class === 'sand') polygon(f, main, -1.35, 0xf4dfb7, 6)
    }
  }
  for (const f of features(layers.transportation)) {
    const { class: type, brunnel } = f.properties
    if (brunnel === 'tunnel' || deckIds.has(f.id)) continue
    if (f.id === 8047149132 || f.id === 8047149142 || f.id === 14943873890 || f.id === 14943873850)
      continue // Kosciuszko St
    const raised = brunnel === 'bridge' || type === 'pier'
    if (f.type === 3 && raised) {
      polygon(f, main, 1, 0xd0c7bb, 6)
      continue
    }
    if (f.type === 3 && type === 'path') {
      const style = surface('transportation', f.properties)
      polygon(f, near, style.y, style.color, 8, style)
      continue
    }
    const path = type === 'path'
    const street =
      !raised && !f.properties.ramp && !f.properties.layer && Object.hasOwn(streetWidths, type)
    const w = street
      ? type === 'minor' && f.properties.oneway
        ? 7
        : streetWidths[type]
      : path && f.properties.subclass === 'pedestrian'
        ? 4
        : widths[type]
    if (f.type !== 2 || !w) continue
    const m = w < 7 && !raised ? near : mid,
      s = TILE / f.extent
    for (const line of f.loadGeometry())
      for (let i = 1; i < line.length; i++) {
        let a = line[i - 1],
          b = line[i]
        const x = x0 + a.x * s,
          z = z0 + a.y * s,
          X = x0 + b.x * s,
          Z = z0 + b.y * s
        if (bowPath(f.id, x, z)) continue
        const factor = (w * 0.5) / Math.hypot(X - x, Z - z)
        if (!Number.isFinite(factor)) continue
        plants.road(x, z, X, Z, w)
        const u = (Z - z) * factor,
          v = (x - X) * factor
        if (street) {
          addRoad(roads, x0, z0, x, z, X, Z, w, f.properties.oneway)
          // A continuous foundation between curb and building. The near
          // streetscape adds the raised paving, curbstones and joint lines.
          const outer = 1 + (w >= 12 ? 20 : 11) / w
          const a = u * outer,
            b = v * outer
          near.flat(
            [
              [x + a, z + b],
              [X + a, Z + b],
              [X - a, Z - b],
              [x - a, z - b],
            ],
            -1.02,
            0xc6bfb4,
            6,
          )
        }
        m.flat(
          [
            [x + u, z + v],
            [X + u, Z + v],
            [X - u, Z - v],
            [x - u, z - v],
          ],
          raised ? 1.5 : -0.9,
          path ? 0xf1d6a4 : 0xb6b4af,
          path ? 8 : 4,
        )
      }
  }
  const bays = parking(main, near, lots, plants)
  roadWidth = frontage(roads)
  for (const f of features(layers.building)) {
    const { hide_3d, render_height, render_min_height, colour } = f.properties
    const y = render_height || 8,
      base = render_min_height || -2
    if (f.type !== 3) continue
    // Suppressed footprints and custom bridge towers still occupy the ground.
    if (hide_3d || y <= base || f.id === 3173527080 || f.id === 3173520330) {
      polygon(f, null)
      continue
    }
    if (f.id === 2410292530) {
      polygon(f, null)
      const first = main.indices.length
      tradeCenter(main)
      main.buildings.push(-783, 106, first, main.indices.length, 1088469)
      continue
    }
    const pedestal = tx === 4822 && ty === 6161 && y >= 14 && f.bbox()[2] < 670 && f.bbox()[0] > 510
    if (pedestal) {
      polygon(f, main, y, 0xdecfb2, 0, { base })
      continue
    }
    for (const rings of classifyRings(f.loadGeometry())) {
      // The Arch shares a tile feature with unrelated buildings. Omit only its ring.
      if (f.id === 33574370) {
        const a = rings[0][0],
          x = x0 + (a.x * TILE) / f.extent,
          z = z0 + (a.y * TILE) / f.extent
        if (Math.hypot(x - 574, z + 1924) < 14) continue
      }
      const record = match(f, rings)
      // Keep setbacks and spires. Only replace low, ground-based massing when
      // there's a city height; don't turn a neighboring podium into a tower.
      const h = base <= 0 && y <= 15 && record?.height > 2 && record.height < 50 ? record.height : y
      const modern = record?.year
        ? record.year >= 1960 && h > 35
        : h > 75 && (colour?.startsWith('#') || random() < 0.42)
      const tint = /^#[0-9a-f]{6}$/i.test(colour)
        ? Number.parseInt(colour.slice(1), 16)
        : choose(modern ? glass : masonry)
      const layer = h < 16 ? near : h < 45 ? mid : main
      // Insert the sculpted shell in place of one polygon, keeping the tile's
      // lifetime, BIN picking, flight collision and district visibility bounds.
      if (replacement) {
        const build = replacement(f.id, rings[0][0], f.extent)
        if (build) {
          polygon(f, null, y, 0, 0, { groups: [rings] })
          const { position, index, tint, detail } = build()
          const start = layer.pos.length / 3,
            first = layer.indices.length
          for (const v of position) layer.pos.push(v)
          for (const v of detail) layer.detail.push(v)
          for (const v of tint) layer.colors.push(v)
          for (const v of index) layer.indices.push(start + v)
          layer.buildings.push(position[0], position[2], first, layer.indices.length, record?.bin || 0)
          continue
        }
      }
      const row = walls?.get(record?.bin)
      const exterior = row && wallFinish(row)
      polygon(f, layer, h, exterior?.color ?? tint, exterior?.kind ?? (modern ? 2 : 1), {
        exterior,
        base,
        groups: [rings],
        record,
        bin: record?.bin,
      })
    }
  }
  return [
    { ...main.pack(), crowns: plants.crowns(), bays, roads: new Float32Array(roads) },
    near.pack(),
    mid.pack(),
  ]
}
