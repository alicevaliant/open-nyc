// node scripts/west-views.js > src/west-views.json
// Offline station search. The runtime still tests the complete scene at arrival.
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { bundled } from '../src/data.js'
import { decode, buildLayers } from '../src/tiles.js'
import { TILE, ORIGIN, rad } from '../src/geo.js'
import { streetNames, locationLabel } from '../src/wayfinding.js'
import { indexSurface } from '../src/surfaces.js'
import { landing } from '../src/walk.js'

const avenues = [
  'Central Park West',
  'Broadway',
  'Columbus Avenue',
  'Amsterdam Avenue',
  'West End Avenue',
  'Freedom Place South',
  'Freedom Place',
  'Riverside Boulevard',
  'Riverside Drive',
  'Manhattan Avenue',
]
const stations = new Map()
for (let k = 59; k <= 110; k++) stations.set(`w${k}`, [])
for (const name of avenues) stations.set(name, [])
const round = (x) => +x.toFixed(2)
for (let tx = 4824; tx <= 4826; tx++)
  for (let ty = 6154; ty <= 6156; ty++) {
    if (!bundled(14, tx, ty)) continue
    const url = new URL(`../public/harbor/14-${tx}-${ty}.gz`, import.meta.url)
    const layers = decode(gunzipSync(readFileSync(url)))
    const tile = streetNames(layers, tx, ty),
      s = tile.segments
    const X = (tx - ORIGIN[0]) * TILE,
      Z = (ty - ORIGIN[1]) * TILE
    let batches, heights
    function surface(x, z) {
      if (x < X + 1 || z < Z + 1 || x > X + TILE - 1 || z > Z + TILE - 1) return null
      let y = -2
      for (const f of heights) y = f(x, z, y)
      return y
    }
    for (let i = 0; i < s.length; i += 6) {
      const name = tile.names[s[i + 4]],
        number = /^West (\d+)(?:st|nd|rd|th) Street$/.exec(name)?.[1]
      const key = number ? 'w' + number : name,
        choices = stations.get(key)
      if (!choices || s[i + 5]) continue
      const dx = s[i + 2] - s[i],
        dz = s[i + 3] - s[i + 1],
        length = Math.hypot(dx, dz)
      if (length < 12) continue
      for (let j = 0, n = Math.ceil(length / 62); j < n; j++) {
        const x = s[i] + (dx * (j + 0.5)) / n,
          z = s[i + 1] + (dz * (j + 0.5)) / n
        const east = 0.87462 * (x - 1857) + 0.4848 * (z + 6025.85),
          north = 0.4848 * (x - 1857) - 0.87462 * (z + 6025.85)
        if (
          east > 0 ||
          east < -1240 ||
          north < -10 ||
          north > 4150 ||
          x < X ||
          z < Z ||
          x > X + TILE ||
          z > Z + TILE
        )
          continue
        if (!batches) {
          batches = buildLayers(layers, tx, ty, () => null)
          heights = batches.map((b) => indexSurface(b.position, b.index))
        }
        const p = landing([batches[0].roads], { x, z, yaw: Math.atan2(dx, -dz) }, surface)
        if (
          !p ||
          Math.hypot(p.x - x, p.z - z) > 32 ||
          Math.abs(Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) < 0.95 * length
        )
          continue
        const label = locationLabel([tile], p)
        if (label.split(' & ')[0] !== name) continue
        // Prefer a junction ahead, with a clear view beyond the first lamp.
        const clear = [4, 10, 15, 20, 26].filter((t) => {
          const h = surface(p.x + t * Math.sin(p.yaw), p.z - t * Math.cos(p.yaw))
          return h !== null && h < 0.3 && h > -1.2
        }).length
        const score = 20 * clear + (label.includes(' & ') ? 10 : 0) - Math.hypot(p.x - x, p.z - z) / 4
        const id = 'west-' + (number || name.toLowerCase().replaceAll(' ', '-'))
        choices.push({ score, row: [id, label, round(p.x), round(p.z), round(p.yaw / rad), -9] })
      }
    }
  }
const rows = []
for (const [key, choices] of stations) {
  if (!choices.length) {
    console.error('Missing', key)
    process.exitCode = 1
    continue
  }
  rows.push(choices.sort((a, b) => b.score - a.score)[0].row)
}
console.log('[\n  ' + rows.map((r) => JSON.stringify(r)).join(',\n  ') + '\n]')
