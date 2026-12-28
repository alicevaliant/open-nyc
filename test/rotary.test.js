import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { buildTile } from '../src/tiles.js'
import { layout } from '../src/road-layout.js'
import { indexSurface } from '../src/surfaces.js'
import { places, unlisted } from '../src/geo.js'
import { inspectStreet } from '../scripts/street-audit.js'

const tiles = [4824, 4825].map(
  (x) => buildTile(gunzipSync(readFileSync(`public/harbor/14-${x}-6156.gz`)), x, 6156)[0].roads,
)

test('the rotary covers the photo layer across both tile orders and all four approaches', () => {
  for (const x of [1814, 1886])
    for (const z of [-5960, -6099]) {
      const { paving, items } = layout(x < 1857 ? tiles : tiles.toReversed(), { x, z })
      assert.ok(paving.index.length < 36000)
      const surface = indexSurface(paving.position, paving.index)
      for (let degree = 0; degree < 360; degree++)
        for (const r of [32.4, 35, 39, 43, 47, 50]) {
          const angle = (degree * Math.PI) / 180
          const height = surface(1857.267 + r * Math.cos(angle), -6026.331 + r * Math.sin(angle))
          assert.ok(height > -0.89 && height < -0.8, `radius ${r} at ${degree}: ${height}`)
        }
      const cars = items.filter(
        (o) => typeof o.type === 'number' && Math.hypot(o.x - 1857, o.z + 6026) < 50,
      )
      assert.equal(cars.length, 7)
      for (const car of cars) assert.ok(surface(car.x, car.z) < -0.8)
    }
})

test('street sweep flags overlapping carriageways without leaving vehicles in the raised pavement', () => {
  const row = inspectStreet(tiles, 7, -27)
  assert.ok(row.cars > 10 && row.samples > 100 && row.blocked > 0)
  assert.equal(row.conflicts, 0)
  assert.ok(row.example.every(Number.isFinite))
  assert.equal(inspectStreet([], 7, -27), undefined)
})

test('one Circle walk in Explore, five study views still reachable by existing links', () => {
  assert.ok(places.some((p) => p.walk === 'columbus'))
  for (const id of ['circle-west', 'arts-design', 'circle-north', 'park-61', 'century']) {
    assert.equal(
      places.some((p) => p.walk === id),
      false,
    )
    assert.equal(unlisted.filter((p) => p.walk === id && p.streetView.entry).length, 1)
  }
})
