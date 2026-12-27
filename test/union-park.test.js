import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import test from 'node:test'
import { project } from '../src/geo.js'
import { unionPark } from '../src/union-park.js'

test('Union Square furnishings are one local, finite, indexed detail batch', () => {
  const batch = unionPark()
  const { position, detail, tint, index, buildings } = batch
  assert.ok(index.length / 3 > 2000 && index.length / 3 < 40000)
  assert.equal(index.length % 3, 0)
  assert.equal(position.length, detail.length)
  assert.equal(position.length, tint.length)
  assert.equal(buildings.length, 0)
  for (const i of index) assert.ok(i * 3 + 2 < position.length)
  assert.deepEqual(batch, unionPark())

  const center = project(-73.99065, 40.73565)
  const flag = project(-73.990299, 40.735925)
  const entrances = JSON.parse(
    gunzipSync(readFileSync(new URL('../public/subway/network.gz', import.meta.url))),
  )
    .entrances.filter(([id]) => id === '635' || id === 'R20')
    .map(([, lon, lat]) => project(lon, lat))
  let mast = false
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = position.subarray(i, i + 3)
    assert.ok(Math.abs(x - center.x) < 100 && Math.abs(z - center.z) < 125)
    assert.ok(y >= -2.2 && y < 23)
    if (y > 20 && Math.hypot(x - flag.x, z - flag.z) < 0.4) mast = true
    if (y > 0.05) for (const p of entrances) assert.ok(Math.hypot(x - p.x, z - p.z) >= 3.65)
  }
  assert.ok(mast)
})
