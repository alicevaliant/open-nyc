import { VectorTile, classifyRings } from '@mapbox/vector-tile'
import Pbf from 'pbf'
import { parkViaduct } from './park-viaduct.js'
import { approaches } from './grade.js'
import { parking } from './parking.js'
import { memorial } from './memorial.js'
import { excavate } from './pool-cuts.js'
import { fortId, fortWood, pedestalParts } from './fort-wood.js'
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
// -10 paving stones, -9 earth, -8 paved path,
// -7 timber, -6 paint, -5 asphalt, -4 gutter, -3 curb, -2 paving, -1 grain, 0 details, 1 masonry, 2 glass, 3 water, 4 streets, 5 roofs, 6 terrain, 7 survey, 8 park, 9 luminous lettering.
export class Batch {
  buildings = []
  // Hand-planted park trees use the same instanced models as the city inventory.
  tree(x, y, z, height, spread = 1) {
    this.trees ??= []
    this.trees.push({ x, y, z, height, spread })
  }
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
  append({ position, detail, tint, index }) {
    const start = this.pos.length / 3
    for (const v of position) this.pos.push(v)
    for (const v of detail) this.detail.push(v)
    for (const v of tint) this.colors.push(v)
    for (const v of index) this.indices.push(start + v)
  }
  pack() {
    return {
      position: new Float32Array(this.pos),
      detail: new Float32Array(this.detail),
      tint: new Uint8Array(this.colors),
      index: new Uint32Array(this.indices),
      buildings: new Float32Array(this.buildings),
      ...(this.studies && { studies: this.studies }),
      ...(this.walkIndex && { walkIndex: new Uint32Array(this.walkIndex) }),
      ...(this.trees && { trees: this.trees }),
    }
  }
}

const masonry = [
  0xe6b897, 0xe7caba, 0xf4e0c3, 0xf0d8b9, 0xe3a68b, 0xffedcf, 0xffe6c7, 0xd8baa5, 0xe0cfc8, 0xf8e5d7,
]
const glass = [0x97c2cd, 0xb4d1d9, 0x91b2c6, 0xcee2e7, 0xc3d7da, 0xb3ced7]
// Remove flat, water-level duplicates of the modeled bridge decks and piers.
const bridgePiers = new Set([
  3173527080, 3173520330, 10175073802, 12553539982, 12553639840, 8887590022, 12556929472, 8887590082,
  10164340342, 10164340352, 10164340362,
])
const deckIds = new Set([
  // High Bridge and Little Island, including both entrance bridges
  10166527442, 3937671612, 602515300, 13657365222, 8333355292, 11692347962, 11692347972, 9754595870,
  5805163902, 172337463, 3751572622, 2255235690, 461792182, 3572606312, 461893052, 463402370, 5265033480,
  8943217312, 197260662, 329351092, 12553539972, 10166409442, 15789418622, 461218762, 12620016722,
  // Queensboro Bridge
  1989246282, 12783874872, 5479368392, 5009060082, 10164958572, 10164958632, 329472932, 5446167162,
  5446167172, 329475590, 463721582, 329475172, 329472892, 1985955072, 1989246252, 1989246262, 1989246302,
  1989246310, 1989246322, 1989246272, 329472902, 1989246312, 1989246332, 57065872, 1989246292,
  8085074702, 57018612, 57005710, 2201409282, 3870403132, 329583202, 5479368282, 463721522, 463721542,
  15748365812, 464202932, 464202942, 5479368322, 5479368432, 5479368462,
  // Williamsburg Bridge
  5332129102, 403376652, 5213582792, 403387772, 403376152, 463599222, 5213582842, 5463648582, 403387932,
  2065833282, 463599262, 10879743562, 403387930, 2065833280, 3579458952, 9312230870, 461792102,
  461792172, 461771522, 4325502552, 3751572610,
])
// OpenMapTiles groups multiple footbridges in one feature. Only Bow Bridge
// has a custom deck and railings; keep every other centerline.
export function bowPath(id, x, z) {
  return id === 442255870 && Math.hypot(x - 2711, z + 6883) < 30
}
function isGardenBlock(line) {
  if (line.length !== 2) return false
  const [a, b] = line
  return a.x === 2162 && a.y === 3216 && b.x === 1857 && b.y === 3044
}
const streetWidths = { minor: 9, tertiary: 10, secondary: 14, primary: 16 }
// OpenMapTiles generally reports only paved/unpaved. Stone joints on
// pedestrian plazas and the asphalt tint on walks are illustrative.
const earth = { color: 0xc6ad85, kind: -9 }
const paving = { color: 0xbeb7ad, kind: -10 }
const asphalt = { color: 0x999490, kind: -8 }
function pathSurface({ surface, subclass }, area) {
  if (surface === 'unpaved' || (!surface && subclass === 'bridleway')) return earth
  return area || subclass === 'pedestrian' ? paving : asphalt
}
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

export function buildLayers(
  layers,
  tx,
  ty,
  match,
  walls,
  uses,
  { lots, replacement, gardens, study } = {},
) {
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
  const campus = tx === 4823 && ty === 6160
  const roads = []
  const aprons = approaches(lots)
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
      let roof = 0
      if (base !== null) {
        // One feature can group a block of separate rowhouses. Use a
        // corner for low roofs but keep coplanar tower parts together.
        const rim = rings[0],
          n = feature.extent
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
        roof = 131072 + 512 * seed + (Math.round((angle * 512) / Math.PI) & 511)
      }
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
            if (width) aprons.add(m, x, z, X, Z, len, width)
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

  const snug = tx === 4819 && ty === 6164
  for (const f of features(layers.water))
    if (
      f.type === 3 &&
      !(
        ty === 6156 &&
        (tx === 4824 || tx === 4825) &&
        [11131172542, 11131172602, 11131172652].includes(f.id)
      ) &&
      !(snug && [9235072652, 9235072662, 9235072682].includes(f.id)) &&
      !(tx === 4825 && ty === 6162 && f.id === 1092777252) &&
      f.id !== 9599296172 &&
      f.id !== 6977221782 &&
      f.id !== 6977221812
    )
      polygon(f, main, 0, 0x499ebb, 3)
  for (const layer of ['park', 'landcover', 'landuse']) {
    for (const f of features(layers[layer])) {
      if (f.type !== 3) continue
      if (campus && f.id === 229266622) continue
      const style = surface(layer, f.properties)
      if (style) {
        const finish = f.properties.class === 'path' ? pathSurface(f.properties, true) : null
        polygon(f, main, style.y, finish?.color ?? style.color, finish?.kind ?? 8, style)
      } else if (f.properties.class === 'sand') polygon(f, main, -1.35, 0xf4dfb7, 6)
    }
  }
  const viaduct = tx === 4825 && ty === 6157 && parkViaduct(features(layers.transportation))
  for (const f of features(layers.transportation)) {
    const fitted = viaduct && viaduct.has(f.id)
    if (fitted && f.type === 3) continue
    const { class: type, brunnel } = f.properties
    if (brunnel === 'tunnel' || deckIds.has(f.id)) continue
    if (f.id === 8047149132 || f.id === 8047149142 || f.id === 14943873890 || f.id === 14943873850)
      continue // Kosciuszko St
    // The LiDAR ground already carries these two crossings. A second,
    // flat bridge deck would leave a vertical ledge at each park entrance.
    const onGrade =
      (tx === 4825 && ty === 6156 && (f.id === 7605148862 || f.id === 7607003902)) ||
      (tx === 4826 && ty === 6154 && (f.id === 3882431242 || f.id === 1043438582))
    const raised = !onGrade && (brunnel === 'bridge' || type === 'pier')
    const path = type === 'path' ? pathSurface(f.properties, f.type === 3) : null
    if (f.type === 3 && raised) {
      polygon(f, main, 1, path?.color ?? 0xd0c7bb, path?.kind ?? 6)
      continue
    }
    if (f.type === 3 && type === 'path') {
      const style = surface('transportation', f.properties)
      polygon(f, near, style.y, path.color, path.kind, style)
      continue
    }
    const atGrade = !raised && !f.properties.ramp && !f.properties.layer
    const road = atGrade && Object.hasOwn(streetWidths, type)
    const width = road
      ? type === 'minor' && f.properties.oneway
        ? 7
        : streetWidths[type]
      : path && f.properties.subclass === 'pedestrian'
        ? 4
        : widths[type]
    if (f.type !== 2 || !width) continue
    // The paved block of W 33rd has curbs and a crossing at Eighth. Four
    // unrelated service lines share the ID; never extend into Plaza33.
    const garden = atGrade && tx === 4824 && ty === 6157 && type === 'service' && f.id === 56714400 && f.extent === 4096
    const s = TILE / f.extent
    for (const line of f.loadGeometry()) {
      const west33 = garden && isGardenBlock(line)
      const street = road || west33
      const w = west33 ? 7 : width
      const m = w < 7 && !raised ? near : mid
      // Only the three crossings replaced in the Chinese Scholar’s Garden.
      if (
        snug &&
        f.id === 10685758060 &&
        f.extent === 4096 &&
        [
          [1698, 1277],
          [1732, 1254],
          [1727, 1303],
        ].some(([x, y]) => line[0].x === x && line[0].y === y)
      )
        continue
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
        if (fitted) continue
        const u = (Z - z) * factor,
          v = (x - X) * factor
        if (street) {
          // Sylvan Terrace has a surveyed lane just 8.5 m between façades.
          // Keep its foundation, not the 9 m carriageway, traffic and curbs.
          // The same feature also carries six unrelated lines.
          const terrace =
            tx === 4826 &&
            ty === 6152 &&
            f.extent === 4096 &&
            f.id === 4004564940 &&
            line[i - 1].x === 3914 &&
            line[i - 1].y === 3086 &&
            line[i].x === 3782 &&
            line[i].y === 3013
          if (!terrace) addRoad(roads, x0, z0, x, z, X, Z, w, f.properties.oneway)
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
            -0.75, // concrete grain, not a drivable asphalt surface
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
          path?.color ?? 0xb6b4af,
          path?.kind ?? 4,
        )
      }
    }
  }
  if (campus) {
    for (const layer of [main, near, mid]) excavate(layer)
    main.append(memorial())
  }
  const bays = parking(main, near, lots, plants)
  roadWidth = frontage(roads, aprons.fit)
  for (const f of features(layers.building)) {
    const { hide_3d, render_height, render_min_height, colour } = f.properties
    const y = render_height || 8,
      base = render_min_height || -2
    if (f.type !== 3) continue
    // Suppressed footprints and custom bridge towers still occupy the ground.
    if (hide_3d || y <= base || bridgePiers.has(f.id)) {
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
    if (tx === 4822 && ty === 6161 && f.extent === 4096) {
      if (f.id === fortId) {
        const rings = f.loadGeometry()
        polygon(f, null)
        fortWood(main, rings[0], match(f, rings)?.bin || 0)
        continue
      }
      if (pedestalParts.has(f.id)) continue
    }
    for (const rings of classifyRings(f.loadGeometry())) {
      const origin = rings[0][0]
      if (
        f.id === 524889980 &&
        Math.hypot(
          x0 + (origin.x * TILE) / f.extent - 3537.9,
          z0 + (origin.y * TILE) / f.extent + 5118.4,
        ) < 3
      )
        continue
      if (tx === 4824 && ty === 6157 && f.id === 2586192400 && origin.x === 3557 && origin.y === 1159)
        continue // Duffy stairs
      if (
        (f.id === 2418222150 || f.id === 33140830) &&
        Math.hypot(x0 + (origin.x * TILE) / f.extent - 804, z0 + (origin.y * TILE) / f.extent + 5) < 40
      )
        continue
      // Both the Arch and Williamsburg anchorage share features with unrelated buildings.
      if (f.id === 33574370 || f.id === 2411592910) {
        const a = rings[0][0],
          x = x0 + (a.x * TILE) / f.extent,
          z = z0 + (a.y * TILE) / f.extent
        if (f.id === 33574370 ? Math.hypot(x - 574, z + 1924) < 14 : Math.hypot(x - 3089, z - 229) < 2)
          continue
      }
      const record = match(f, rings)
      // Keep setbacks and spires. Only replace low, ground-based massing when
      // there's a city height; don't turn a neighboring podium into a tower.
      // 321 Starr has a low shop roof and a taller setback, not one full-height slab.
      const bakery =
        tx === 4827 &&
        ty === 6160 &&
        f.extent === 4096 &&
        f.id === 33647440 &&
        origin.x === 3234 &&
        origin.y === 1533
      const h = bakery
        ? 4.68
        : base <= 0 && y <= 15 && record?.height > 2 && record.height < 50
          ? record.height
          : y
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
        if (build === false) continue
        if (build) {
          polygon(f, null, y, 0, 0, { groups: [rings] })
          const batch = build(),
            { position } = batch
          const first = layer.indices.length
          layer.append(batch)
          layer.buildings.push(position[0], position[2], first, layer.indices.length, record?.bin || 0)
          continue
        }
      }
      const slot = layer.buildings.length
      const row = walls?.get(record?.bin)
      const exterior = row && wallFinish(row)
      polygon(f, layer, h, exterior?.color ?? tint, exterior?.kind ?? (modern ? 2 : 1), {
        exterior,
        base,
        groups: [rings],
        record,
        bin: record?.bin,
      })
      // Keep both interpretations inside one building range. Partition moves
      // the range but not its registry slot or the relative split point.
      const fit = base < 0 ? study : study?.elevated
      if (fit && layer.buildings.length === slot + 5) {
        const draw = fit(f, rings, record?.bin)
        if (draw) {
          const count = layer.indices.length - layer.buildings[slot + 2]
          draw(layer, slot)
          layer.buildings[slot + 3] = layer.indices.length
          layer.studies ??= []
          layer.studies.push({ slot, count })
        }
      }
    }
  }
  aprons.finish(near)
  gardens?.(main, near, mid)
  // Partition sorts triangle indices but leaves vertex order intact. Only
  // the open spans are overhead; the ramp retains its full solid footprint.
  const upperStart = viaduct && viaduct.draw(main)
  return [
    { ...main.pack(), ...(viaduct && { upperStart }), crowns: plants.crowns(), bays, roads: new Float32Array(roads) },
    near.pack(),
    mid.pack(),
  ]
}
