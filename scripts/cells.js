// Offline census, not a whole-building completion flag. Run: node scripts/cells.js > cells.csv
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { cellKey, side } from '../src/detail-cells.js'
import { TILE, geographic } from '../src/geo.js'
import { manhattan } from '../src/manhattan-region.js'
import { reviewed } from './frontages.js'
import { compile } from './city.js'

export function census(buildings, { index, assets }, trees, divisions = 1) {
  if (![1, 2, 4, 8].includes(divisions)) throw new Error('Use 1, 2, 4 or 8 subdivisions per side')
  const rows = new Map()
  function at(x, z) {
    const region = manhattan(x, z)
    if (!region) return
    const id = cellKey(x * divisions, z * divisions)
    if (!rows.has(id)) {
      const [u, v] = id.split(',').map(Number)
      const label = cellKey(x, z)
      const { lon, lat } = geographic(((u + 0.5) * side) / divisions, ((v + 0.5) * side) / divisions)
      const pos = (n) => n - Math.floor(n / divisions) * divisions
      const sub = divisions === 1 ? '' : `/${divisions}:${pos(u)}.${pos(v)}`
      rows.set(id, {
        cell: label + sub,
        area: manhattan(((u + 0.5) * side) / divisions, ((v + 0.5) * side) / divisions) ?? region,
        lat: +lat.toFixed(6),
        lon: +lon.toFixed(6),
        buildings: 0,
        shops: 0,
        hydrants: 0,
        curbMeters: 0,
        trees: 0,
      })
    }
    return rows.get(id)
  }
  // First footprint vertex owns a BIN; delta decoding is unnecessary there.
  for (const [, bbl, , , , , , u, v] of buildings) {
    if (!String(bbl).startsWith('1')) continue
    const row = at((u * TILE) / 4096, (v * TILE) / 4096)
    if (row) row.buildings++
  }
  for (const path of Object.values(index)) {
    const data = JSON.parse(assets.get(path))
    for (const [key, points] of [
      ['shops', data.signs],
      ['hydrants', data.hydrants],
    ])
      for (const [x, z] of points) {
        const row = at(x, z)
        if (row) row[key]++
      }
    for (const [[x, z], [u, v]] of data.curbs) {
      const row = at((x + u) / 2, (z + v) / 2)
      if (row) row.curbMeters += Math.hypot(x - u, z - v)
    }
  }
  for (const [x, , z] of trees) {
    const row = at(x, z)
    if (row) row.trees++
  }
  return [...rows.values()].sort((a, b) => b.lat - a.lat || a.lon - b.lon)
}
if (import.meta.main) {
  const records = (name) => JSON.parse(gunzipSync(readFileSync(`public/records/${name}.gz`)))
  const village = JSON.parse(readFileSync('src/neighborhoods.json')).village.plants.map(
    ([x, z, y, h]) => [x, y, z, h],
  )
  const rows = census(
    records('nyc'),
    compile(reviewed()),
    village.concat(...Object.values(records('southern-trees'))),
    Number(process.argv[2] ?? 1),
  )
  console.log(Object.keys(rows[0]).join(','))
  for (const row of rows) {
    row.curbMeters = Math.round(row.curbMeters)
    console.log(
      Object.values(row)
        .map((v) => (typeof v === 'string' ? JSON.stringify(v) : v))
        .join(','),
    )
  }
}
