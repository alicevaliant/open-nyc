// node scripts/area-census.js [boroughs.json] — source coverage, not completed reviews.
// Each object contributes to one NTA (or null); a 232 m detail cell can span NTAs.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { cellKey, side } from '../src/detail-cells.js'
import { ORIGIN, TILE } from '../src/geo.js'
import { read, reviewed } from './frontages.js'

// Bucket just the edges crossing each detail row, keeping each polygon's
// exterior and holes together. DCP rings from scripts/boroughs.py are open.
export function areaIndex(areas) {
  const bands = new Map()
  for (const [id, , , , , , , polygons] of areas) {
    for (const rings of polygons) {
      const strips = new Map()
      for (const ring of rings) {
        for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
          // Orient shared edges identically even if the rings run opposite ways.
          const [a, b] = ring[i + 1] < ring[j + 1] ? [i, j] : [j, i]
          const x = ring[a],
            z = ring[a + 1],
            u = ring[b],
            end = ring[b + 1]
          if (z === end) continue
          const edge = { x, z, end, dx: u - x, dz: end - z }
          for (let k = Math.floor(z / side); k <= Math.floor(end / side); k++) {
            if (!strips.has(k)) strips.set(k, { id, left: Infinity, right: -Infinity, edges: [] })
            const strip = strips.get(k)
            strip.left = Math.min(strip.left, x, u)
            strip.right = Math.max(strip.right, x, u)
            strip.edges.push(edge)
          }
        }
      }
      for (const [k, strip] of strips) {
        if (!bands.has(k)) bands.set(k, [])
        bands.get(k).push(strip)
      }
    }
  }
  return (x, z) => {
    for (const { id, left, right, edges } of bands.get(Math.floor(z / side)) ?? []) {
      if (x < left || x >= right) continue
      let inside = false
      for (const e of edges) {
        if (e.z <= z && z < e.end && (x - e.x) * e.dz < (z - e.z) * e.dx) inside = !inside
      }
      if (inside) return id
    }
    return null
  }
}

export function census(areas) {
  const owner = areaIndex(areas)
  const rows = new Map()
  for (const [id] of [...areas, [null]]) {
    if (rows.has(id)) throw Error('Duplicate area')
    rows.set(id, { id, buildings: 0, trees: 0, hydrants: 0, shops: 0, cells: new Set() })
  }
  function add(kind, x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) throw Error(`Invalid ${kind} location`)
    const row = rows.get(owner(x, z))
    row[kind]++
    row.cells.add(cellKey(x, z))
  }
  function buildings(records, key) {
    // borough_records.py omits existing BINs but repeats a footprint in
    // every tile its buffered bounds touch. Only its first vertex's tile
    // counts it, without a citywide BIN set or expanding any delta pairs.
    const [i, j] = key ? key.split(',').map(Number) : []
    for (const row of records) {
      const u = row[7],
        v = row[8]
      if (!Number.isInteger(u) || !Number.isInteger(v)) throw Error('Invalid footprint vertex')
      if (key && (Math.floor(u / 4096) + ORIGIN[0] !== i || Math.floor(v / 4096) + ORIGIN[1] !== j))
        continue
      add('buildings', (u * TILE) / 4096, (v * TILE) / 4096)
    }
  }
  const result = () => [...rows.values()].map((row) => ({ ...row, cells: row.cells.size }))
  return { add, buildings, result }
}

if (import.meta.main) {
  const root = join(import.meta.dirname, '..')
  const src = (name) => join(root, 'src', `${name}.json`)
  const records = (name) =>
    JSON.parse(gunzipSync(readFileSync(join(root, 'public', 'records', `${name}.gz`))))
  const { add, buildings, result } = census(read(process.argv[2] ?? src('boroughs')))
  for (const name of ['nyc', 'districts']) buildings(records(name))
  for (const key of read(src('bin-tiles'))) buildings(records(`bins/${key.replace(',', '-')}`), key)
  // Neighborhood plants use [x,z,y,h]; all tree inventories below use [x,y,z,h].
  for (const { plants } of Object.values(read(src('neighborhoods'))))
    for (const [x, z] of plants) add('trees', x, z)
  for (const name of ['trees', 'southern-trees', 'district-trees'])
    for (const trees of Object.values(records(name))) for (const [x, , z] of trees) add('trees', x, z)
  for (const key of read(src('canopy-tiles')))
    for (const [x, , z] of records(`canopy/${key.replace(',', '-')}`)) add('trees', x, z)
  // Count every fitted sign remaining after review edits and removals.
  const { signs, areas } = reviewed(root)
  for (const [x, z] of signs) add('shops', x, z)
  for (const { hydrants } of areas) for (const [x, z] of hydrants) add('hydrants', x, z)
  console.log(JSON.stringify(result()))
}
