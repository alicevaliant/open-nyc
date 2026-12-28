import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { places, TILE } from '../src/geo.js'
import { decode, buildLayers } from '../src/tiles.js'
import { indexSurface } from '../src/surfaces.js'
import { shellFor } from '../src/inventory.js'
import { eye, glide, landing, sightline, stride } from '../src/walk.js'
import { walkSurface } from '../src/blocks.js'
import { garibaldi } from '../src/garibaldi.js'
import { washington } from '../src/washington.js'
import { squareSeats } from '../src/square-seats.js'
import { squareGrounds, railings } from '../src/square-grounds.js'
import { dogRuns, dogRunFences } from '../src/dog-runs.js'
import { parkHouseContains } from '../src/park-house.js'
import { footprintIndex, tileMatcher } from '../src/records.js'
const load = (path) => gunzipSync(readFileSync(`public/${path}.gz`))
const { cells } = footprintIndex(JSON.parse(load('records/nyc')))
test('both halves own the Park House; walks land and cross fenced lawns and both dog runs', () => {
  const extras = Object.entries({ washington, garibaldi, squareGrounds, squareSeats, dogRuns }).map(
    ([k, build]) => walkSurface(k, build()),
  )
  const tiles = [6158, 6159].map((y) => {
    const batches = buildLayers(
      decode(load(`harbor/14-4824-${y}`)),
      4824,
      y,
      tileMatcher(cells, 4824, y),
      null,
      null,
      { replacement: shellFor(`4824,${y}`) },
    )
    const registry = batches.flatMap((b) => Array.from(b.buildings))
    const bin = registry.findIndex((v, i) => i % 5 === 4 && v === 1088179)
    assert.ok(bin >= 4 && registry[bin - 1] - registry[bin - 2] > 20000)
    return batches.map((b) => indexSurface(b.position, b.index))
  })
  const ground = (x, z) => {
    let h = tiles[z < -TILE ? 0 : 1].reduce((h, f) => f(x, z, h), -2)
    if (parkHouseContains(x, z)) h = -0.845
    return extras.reduce((h, f) => f(x, z, h), h)
  }
  // Cross through the middle of the drawn rails, not the gate openings. Both
  // movement modes sample exactly on each narrow cap halfway along this path.
  const rails = railings()
  for (const [[x, z], [a, b]] of [rails[20], rails[113], dogRunFences[6], dogRunFences[27]]) {
    const u = (x + a) / 2,
      v = (z + b) / 2,
      length = Math.hypot(a - x, b - z)
    for (const direction of [-1, 1]) {
      const dx = ((z - b) * direction) / length,
        dz = ((a - x) * direction) / length
      const start = { x: u - dx, z: v - dz, y: ground(u - dx, v - dz) + eye, yaw: Math.atan2(dx, -dz) }
      const finish = (p) => Math.hypot(p.x - u - dx, p.z - v - dz) < 0.01
      const p = { ...start }
      stride(p, ground, 1, 0, 1)
      stride(p, ground, 1, 0, 1)
      assert.ok(finish(p), `stride across ${u},${v}`)
      const path = sightline(
        start,
        { x: 2 * dx, y: ground(u + dx, v + dz) - start.y, z: 2 * dz },
        ground,
      )
      assert.ok(path, `sightline across ${u},${v}`)
      glide(start, path, 0)(1000)
      assert.ok(finish(start), `glide across ${u},${v}`)
    }
  }
  for (const id of ['park-house', 'picnic', 'chess', 'dog-run', 'small-dogs', 'holley', 'garibaldi']) {
    const p = places.find((p) => p.walk === id)
    assert.equal(landing([], p, ground)?.x, p.x, `${id}: ${ground(p.x, p.z)}`)
  }
})

test('the Holley and Garibaldi plazas have solid pedestals on photo-free paving', () => {
  const plaza = squareGrounds()
  const ground = indexSurface(plaza.position, plaza.index)
  for (const [name, batch, x, z, top] of [
    ['washington', washington(), 486.087, -1928.959, 3.81],
    ['garibaldi', garibaldi(), 596.52, -1852.018, 6.3],
  ]) {
    const base = walkSurface(name, batch)
    assert.ok(base(x, z, -0.88) > 0.4)
    let peak = -1
    for (let i = 0; i < batch.position.length; i += 3)
      if (Math.hypot(batch.position[i] - x, batch.position[i + 2] - z) < 2)
        peak = Math.max(peak, batch.position[i + 1])
    assert.ok(Math.abs(peak + 0.845 - top) < 0.08, `${name}: ${peak}`)
    assert.ok(Math.abs(ground(x, z, -2) + 0.88) < 0.001)
  }
  assert.equal(plaza.detail[2], -8)
})
