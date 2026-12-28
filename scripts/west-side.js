// node scripts/west-side.js > blocks.json (offline review, not a shipping asset)
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { bundled } from '../src/data.js'
import { decode } from '../src/tiles.js'
import { streetNames } from '../src/wayfinding.js'
import { TILE, geographic } from '../src/geo.js'
import { streetName } from '../src/address.js'
import parts from '../surveys/circle-parts.json' with { type: 'json' }
import heights from '../surveys/circle-heights.json' with { type: 'json' }

// For roof screening only: use the nearest point on a matching named
// centerline as a direction, never as a sidewalk height measurement.
const plans = process.argv.includes('--plans')
const roads = new Map()
if (plans) {
  for (let x = 4823; x <= 4826; x++)
    for (let y = 6154; y <= 6156; y++) {
      if (!bundled(14, x, y)) continue
      const file = new URL(`../public/harbor/14-${x}-${y}.gz`, import.meta.url)
      const { names, segments: s } = streetNames(decode(gunzipSync(readFileSync(file))), x, y)
      for (let i = 0; i < s.length; i += 6) {
        if (s[i + 5]) continue
        const name = names[s[i + 4]]
        if (!roads.has(name)) roads.set(name, [])
        roads.get(name).push(s.subarray(i, i + 4))
      }
    }
}
function facing(street, x, z) {
  let best = 80,
    point
  for (const [a, b, c, d] of roads.get(street) ?? []) {
    const dx = c - a,
      dz = d - b
    const t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
    const u = a + t * dx,
      v = b + t * dz,
      distance = Math.hypot(u - x, v - z)
    if (distance < best) {
      best = distance
      point = [u, v]
    }
  }
  return point
}

// One work item per city tax block, not an inference that each storefront
// faces its mailing street. Include corner lots by the centre of their bounds.
const studies = new Set(parts.map((p) => p.bin)),
  measured = new Set(heights.buildings.map((b) => b.bin))
const blocks = new Map(),
  seen = new Set()
for (const source of ['nyc', 'districts']) {
  const rows = JSON.parse(
    gunzipSync(readFileSync(new URL('../public/records/' + source + '.gz', import.meta.url))),
  )
  for (const [bin, bbl, year, dm, floors, address, , ...ring] of rows) {
    if (!(bin > 1000000 && bin < 2000000 && bbl > 1000000000 && bbl < 2000000000) || seen.has(bin))
      continue
    let x = 0,
      z = 0,
      xmin = Infinity,
      zmin = Infinity,
      xmax = -Infinity,
      zmax = -Infinity
    for (let i = 0; i < ring.length; i += 2) {
      x += ring[i]
      z += ring[i + 1]
      xmin = Math.min(xmin, x)
      zmin = Math.min(zmin, z)
      xmax = Math.max(xmax, x)
      zmax = Math.max(zmax, z)
    }
    x = ((xmin + xmax) * TILE) / 8192
    z = ((zmin + zmax) * TILE) / 8192
    const east = 0.87462 * (x - 1857) + 0.4848 * (z + 6025.85),
      north = 0.4848 * (x - 1857) - 0.87462 * (z + 6025.85)
    if (!studies.has(bin) && (east > 0 || east < -1250 || north < 0 || north > 4133)) continue
    seen.add(bin)
    const block = Math.floor(bbl / 10000) % 100000
    if (!blocks.has(block)) blocks.set(block, { block, buildings: [] })
    const street = streetName(
      (address || '')
        .replace(/^\S+\s+/, '')
        .replace(/^W /, 'WEST ')
        .replace(/ ST$/, ' STREET')
        .replace(/ AVE$/, ' AVENUE')
        .replace(/ W$/, ' WEST')
        .replace(/ DR$/, ' DRIVE')
        .replace(/ BLVD$/, ' BOULEVARD')
        .replace(/ PL S$/, ' PLACE SOUTH')
        .replace(/ CIR$/, ' CIRCLE')
        .replace(/ PKWY$/, ' PARKWAY')
        .replace(/ PLZ$/, ' PLAZA'),
    )
    const { lon, lat } = geographic(x, z)
    blocks.get(block).buildings.push({
      bin,
      ...(plans ? { ring, road: facing(street, x, z) } : {}),
      street,
      address,
      year,
      height: dm / 10,
      floors,
      east: Math.round(east),
      north: Math.round(north),
      lat: +lat.toFixed(6),
      lon: +lon.toFixed(6),
      study: studies.has(bin),
      sample: measured.has(bin),
    })
  }
}
for (const b of blocks.values()) {
  const houses = b.buildings.sort((a, b) => a.bin - b.bin)
  for (const key of ['north', 'east'])
    b[key] = Math.round(houses.reduce((s, h) => s + h[key], 0) / houses.length)
}
console.log(JSON.stringify([...blocks.values()].sort((a, b) => a.north - b.north || b.east - a.east)))
