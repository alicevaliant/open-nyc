import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inwardPoints, assertTriangleAreas, depthHit } from '../support/house-mesh.js'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1000808.json' with { type: 'json' }

const batch = new Batch()
const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4823-6160.gz', import.meta.url))))
const feature = [...features(tile.building)].find((f) => f.id === spec.feature)
const match = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1000808))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 1000808 + 1), undefined)
match(feature, rings, 1000808)(batch)
const { position, index, detail } = batch.pack()
const points = inwardPoints(position, spec.ring)
function hit(x, y, d, dx = 0, dy = 0, dd = 1) {
  return depthHit(points, index, detail, [x, y, d], [dx, dy, dd])
}
function near(value, expected) {
  assert.ok(Math.abs(value - expected) < 0.006, `${value} vs ${expected}`)
}
const top = (x, d) => hit(x, 160, d, 0, -1, 0)?.y

test('1000808: packed survey has finite, nondegenerate triangles', () => {
  assert.ok(index.length < 12000 * 3)
  assertTriangleAreas(points, index, 1e-9, 'triangle')
})

test('61 Broadway: U roof does not fill the generated court', () => {
  near(top(4, 9), 133.75)
  near(top(4, 52), 133.75)
  near(top(18, 32), 133.75)
  assert.equal(top(4, 32), undefined)
  const podium = [...features(tile.building)].find(f => f.id === 3700801422)
  assert.equal(match(podium, podium.loadGeometry(), spec.bin), undefined)
})

test('61 Broadway: four quartets, deep reveals, projecting head, map base', () => {
  assert.equal(detail.filter((n, i) => i % 3 === 2 && n === 9.5).length, 28 * 16 * 4)
  for (const x of [2.04, 3.68, 5.32, 6.96, 9.88, 17.72, 25.56]) {
    const pane = hit(x, 24, -2)
    near(pane.d, 0.205)
    assert.equal(pane.kind, 9.5)
    near(hit(x, 24 + 26 * 3.81, -2).d, 0.205)
  }
  near(hit(8.4, 24, -2).d, 0)
  near(hit(8.4, 131, -2).d, -1.82)
  assert.equal(Math.floor(hit(8.4, 6, -2).kind), 1)
})
