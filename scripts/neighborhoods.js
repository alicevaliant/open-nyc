// node scripts/neighborhoods.js [directory of cached Forestry Tree Points JSON]
// Shop names: © OpenStreetMap contributors (ODbL), from bundled OpenFreeMap tiles.
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { project, clamp, TILE, ORIGIN } from '../src/geo.js'
import { decode, features, buildLayers } from '../src/tiles.js'
import { footprintIndex, tileMatcher } from '../src/records.js'
import { wallStyle } from '../src/facades.js'

const read = (name) => JSON.parse(gunzipSync(readFileSync(`public/records/${name}.gz`)))
const { cells } = footprintIndex(read('nyc'))
const uses = new Map(read('uses'))
const exteriors = new Map(read('exteriors').map((row) => [row[0], row]))
import { indexSurface } from '../src/surfaces.js'

const places = {
  village: [-73.9972, 40.73082],
  broadway: [-73.92746, 40.69237],
}
const radius = 380
const round = (n) => Math.round(n * 100) / 100
const businesses = new Set(
  'bar beer bank shop cafe restaurant fast_food ice_cream pharmacy grocery theatre cinema laundry books clothing bakery hairdresser music lodging florist'.split(
    ' ',
  ),
)
async function trees(key, lon, lat) {
  if (process.argv[2]) return JSON.parse(readFileSync(`${process.argv[2]}/${key}.json`))
  const query = new URLSearchParams({
    $select: 'location,dbh,objectid',
    $where: `tpstructure='Full' and within_box(location,${lat + 0.0038},${lon - 0.005},${lat - 0.0038},${lon + 0.005})`,
    $order: 'objectid',
    $limit: '5000',
  })
  const res = await fetch('https://data.cityofnewyork.us/resource/hn5i-inap.json?' + query)
  if (!res.ok) throw Error(res.statusText)
  return res.json()
}
const output = {}
for (const [key, [lon, lat]] of Object.entries(places)) {
  const center = project(lon, lat)
  const nearby = (x, z) => Math.hypot(x - center.x, z - center.z) < radius
  const points = new Map(),
    batches = [],
    roads = []
  for (let i = Math.floor((center.x - radius) / TILE); i <= Math.floor((center.x + radius) / TILE); i++)
    for (
      let j = Math.floor((center.z - radius) / TILE);
      j <= Math.floor((center.z + radius) / TILE);
      j++
    ) {
      const tx = ORIGIN[0] + i,
        ty = ORIGIN[1] + j
      const layers = decode(gunzipSync(readFileSync(`public/harbor/14-${tx}-${ty}.gz`)))
      for (const f of features(layers.poi)) {
        const { name, class: kind } = f.properties
        if (
          !name ||
          !/\p{Letter}/u.test(name) ||
          ['area', 'Bleecker', 'Wonderville'].includes(name) ||
          name.length > 38 ||
          !businesses.has(kind)
        )
          continue
        const [a, b] = f.bbox(),
          x = (i + a / f.extent) * TILE,
          z = (j + b / f.extent) * TILE
        if (nearby(x, z)) points.set(f.id, { x, z, name, kind })
      }
      const tile = buildLayers(layers, tx, ty, tileMatcher(cells, tx, ty), exteriors, uses)
      roads.push(...tile[0].roads)
      batches.push(...tile)
    }
  const walls = [],
    surfaces = []
  for (const { position: p, index, detail } of batches) {
    surfaces.push(indexSurface(p, index))
    for (let k = 0; k < index.length; k += 3) {
      const a = index[k] * 3,
        x = p[a],
        z = p[a + 2]
      if (p[a + 1] >= 0 || detail[a + 2] < 1 || detail[a + 2] >= 2.5 || !nearby(x, z)) continue
      const u = p[a + 3] - x,
        v = p[a + 5] - z,
        len = Math.hypot(u, v),
        dx = u / len,
        dz = v / len
      // Never paste a storefront across a stoop, lobby, blank wall or the bespoke strip.
      if (
        len < 4.4 ||
        p[a + 7] < 3.65 ||
        !['shop', 'loft', 'glass'].includes(wallStyle(detail[a + 2]).style)
      )
        continue
      if (Math.hypot(x + u / 2 - 6447.21, z + v / 2 - 2392.19) < 0.2) continue
      walls.push({ x, z, len, dx, dz })
    }
  }
  const ground = (x, z) => surfaces.reduce((h, s) => s(x, z, h), -2)
  // Across from 1186, use the photographed / licensed door numbers instead
  // of snapping a point to the nearest available wall across Broadway.
  const signs =
      key === 'broadway'
        ? [
            [6455.1, 2369.3, -2.49, 7.12, "Rafy's Home Appliances", 'shop'],
            [6461, 2373.9, -2.49, 7.12, "Marthita's", 'bar'],
            [6467.1, 2378.4, -2.52, 7.12, 'El Monumento', 'restaurant'],
          ]
        : [],
    plants = []
  for (const { x, z, name, kind } of points.values()) {
    if (signs.some((s) => s[4] === name && Math.hypot(s[0] - x, s[1] - z) < 25)) continue
    let best = 11,
      slot
    for (const w of walls) {
      if ((x - w.x) * w.dz - (z - w.z) * w.dx > 2) continue
      const { len, dx, dz } = w,
        width = Math.min(len - 0.6, clamp(name.length * 0.38 + 1, 4, 7.5))
      const margin = width / 2 + 0.25
      const t = clamp((x - w.x) * dx + (z - w.z) * dz, margin, len - margin)
      const a = w.x + t * dx,
        b = w.z + t * dz,
        d = Math.hypot(a - x, b - z)
      if (
        d >= best ||
        [0, -1, 1].some(
          (i) =>
            ground(a + dx * i * width * 0.49 + dz * 0.65, b + dz * i * width * 0.49 - dx * 0.65) > 0,
        )
      )
        continue
      slot = [
        round(a),
        round(b),
        Math.round(Math.atan2(dz, dx) * 10000) / 10000,
        round(width),
        name,
        kind,
      ]
      best = d
    }
    if (
      slot &&
      !signs.some(([a, b, , w]) => Math.hypot(a - slot[0], b - slot[1]) < (w + slot[3]) / 2 + 0.18)
    )
      signs.push(slot)
  }
  const streets = []
  for (let k = 0; k < roads.length; k += 6) {
    const [x, z, a, b, w] = roads.slice(k, k + 5)
    streets.push({ x, z, u: a - x, v: b - z, w })
  }
  const el = project(-73.927507, 40.692604)
  for (const row of await trees(key, lon, lat)) {
    let { x, z } = project(...row.location.coordinates)
    x = round(x)
    z = round(z)
    if (!nearby(x, z) || plants.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < 6.25)) continue
    const h = ground(x, z)
    if (h > -0.6 || (key === 'broadway' && Math.abs((x - el.x) * 0.6 - (z - el.z) * 0.8) < 11.5))
      continue
    if (key === 'village' && (Math.hypot(x - 545, z + 1878) < 17 || Math.hypot(x - 574, z + 1924) < 12))
      continue
    let curb = Infinity
    for (const { x: a, z: b, u, v, w } of streets) {
      const t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v), 0, 1)
      curb = Math.min(curb, Math.hypot(x - a - t * u, z - b - t * v) - w)
    }
    if (curb < 0.6) continue
    plants.push([x, z, round(h), Math.round(clamp(4 + Math.sqrt(Number(row.dbh) || 5) * 2.25, 6, 21))])
  }
  console.log(key, signs.length, plants.length)
  output[key] = { x: round(center.x), z: round(center.z), radius, signs, plants }
}
writeFileSync('src/neighborhoods.json', JSON.stringify(output) + '\n')
