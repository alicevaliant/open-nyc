import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { places, TILE } from '../src/geo.js'
import { decode, buildLayers } from '../src/tiles.js'
import { indexSurface } from '../src/surfaces.js'
import { shellFor } from '../src/inventory.js'
import { landing } from '../src/walk.js'
import { walkSurface } from '../src/blocks.js'
import { washington } from '../src/washington.js'
import { squareSeats } from '../src/square-seats.js'
import { squareGrounds, fenceSurface, railings } from '../src/square-grounds.js'
import { dogRuns, dogRunFences } from '../src/dog-runs.js'
import { parkHouseContains } from '../src/park-house.js'
import { footprintIndex, tileMatcher } from '../src/records.js'
const load = (path) => gunzipSync(readFileSync(`public/${path}.gz`))
const { cells } = footprintIndex(JSON.parse(load('records/nyc')))
const rail = fenceSurface(dogRunFences)
test('ironwork stops a full stride, with three ways into the dog runs', () => {
  for (const [[x, z], [a, b]] of [...railings(), ...dogRunFences])
    assert.ok(rail((x + a) / 2, (z + b) / 2) > 0)
  for (const [x, z] of [
    [452.97, -1876.55],
    [445.59, -1860.51],
    [539.06, -1812.01],
  ])
    assert.equal(rail(x, z, -1), -1)
})
test('both tile halves own the Park House and all five walks land at the requested point', () => {
  const extras = [
    rail,
    ...Object.entries({ washington, squareGrounds, squareSeats, dogRuns }).map(([k, build]) =>
      walkSurface(k, build()),
    ),
  ]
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
  for (const id of ['park-house', 'picnic', 'chess', 'dog-run', 'small-dogs']) {
    const p = places.find((p) => p.walk === id)
    assert.equal(landing([], p, ground)?.x, p.x, `${id}: ${ground(p.x, p.z)}`)
  }
})
