// node scripts/street-audit.js > streets.json
// One camera anchor per detail cell. Test the actual near paving, not a map
// label or projected photograph. Only count samples in the anchor's own cell.
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { buildLayers, decode } from '../src/tiles.js'
import { layout } from '../src/road-layout.js'
import { blocks } from '../src/road-network.js'
import { indexSurface } from '../src/surfaces.js'
import { side, cellKey } from '../src/detail-cells.js'
import { ORIGIN } from '../src/geo.js'
import local from '../src/local-tiles.json' with { type: 'json' }

// A raised sidewalk crossing a mapped centerline can also reflect a bad
// centerline. Report for visual review, never use it to edit the map.
export function inspectStreet(tiles, i, j) {
  const p = { x: (i + 0.5) * side, z: (j + 0.5) * side },
    cell = `${i},${j}`
  const { paving, items } = layout(tiles, p)
  if (!paving.index.length) return
  const { position, index } = paving
  const raised = []
  for (let k = 0; k < index.length; k += 3) {
    if (position[index[k] * 3 + 1] > -0.76) raised.push(index[k], index[k + 1], index[k + 2])
  }
  const curb = indexSurface(position, raised)
  let cars = 0,
    conflicts = 0,
    samples = 0,
    blocked = 0,
    example
  function hit(x, z) {
    if (!(curb(x, z) > -0.76)) return false
    example ??= [+x.toFixed(2), +z.toFixed(2)]
    return true
  }
  for (const { x, z, rotation, type } of items) {
    if (typeof type !== 'number' || cellKey(x, z) !== cell) continue
    cars++
    const s = Math.sin(rotation),
      c = Math.cos(rotation)
    if (
      hit(x, z) ||
      [-1.5, 1.5].some((d) => [-0.8, 0.8].some((w) => hit(x + d * s + w * c, z + d * c - w * s)))
    )
      conflicts++
  }
  for (const { x, z, dx, dz, length } of blocks(tiles, p).roads) {
    const count = Math.ceil(length / 4)
    for (let n = 0; n < count; n++) {
      const t = ((n + 0.5) * length) / count,
        u = x + t * dx,
        v = z + t * dz
      if (cellKey(u, v) !== cell) continue
      samples++
      if (hit(u, v)) blocked++
    }
  }
  if (cars || samples) return { cell, cars, conflicts, samples, blocked, example }
}

if (import.meta.main) {
  const data = new Map()
  for (const key of local) {
    const [tx, ty] = key.split(',').map(Number)
    const { transportation } = decode(gunzipSync(readFileSync(`public/harbor/14-${tx}-${ty}.gz`)))
    const [{ roads }] = buildLayers({ transportation }, tx, ty, () => null)
    if (roads.length) data.set(key, roads)
  }
  const result = []
  for (const key of data.keys()) {
    const [tx, ty] = key.split(',').map(Number)
    for (let u = 0; u < 8; u++)
      for (let v = 0; v < 8; v++) {
        const tiles = []
        for (const x of [tx, tx + (u < 4 ? -1 : 1)])
          for (const y of [ty, ty + (v < 4 ? -1 : 1)]) {
            const roads = data.get(`${x},${y}`)
            if (roads) tiles.push(roads)
          }
        const row = inspectStreet(tiles, (tx - ORIGIN[0]) * 8 + u, (ty - ORIGIN[1]) * 8 + v)
        if (row) result.push(row)
      }
  }
  console.log(JSON.stringify(result))
}
