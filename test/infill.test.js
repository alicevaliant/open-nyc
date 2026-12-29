import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { sources } from '../scripts/frontages.js'
import { footprintIndex, recordAt } from '../src/records.js'
import { cooperYard } from '../src/cooper-yard.js'

const districts = ['bushwick-infill', 'washington-heights', 'uws-infill', 'ues-infill', 'park-slope']

test('infill does not straddle lots or displace a previous storefront', () => {
  const rows = ['nyc', 'districts', 'bins/4824-6162'].flatMap((name) =>
    JSON.parse(gunzipSync(readFileSync(`public/records/${name}.gz`))),
  )
  const { cells } = footprintIndex(rows)
  const all = sources()
  const previous = all.filter(({ area }) => !districts.includes(area)).flatMap(({ shops }) => shops)
  for (const district of districts) {
    const { shops } = all.find(({ area }) => area === district)
    assert.ok(shops.length)
    for (const shop of shops) {
      const { bin, sign: [x, z, a, width, name] } = shop
      const dx = Math.cos(a), dz = Math.sin(a)
      for (const u of [-0.49 * width, 0, 0.49 * width]) {
        for (const depth of [1.5, 3, 5]) {
          const p = { x: x + u * dx - depth * dz, z: z + u * dz + depth * dx }
          assert.equal(recordAt(cells, p)?.bin, bin, name)
        }
      }
      for (const { sign: [u, v, , span] } of previous) {
        assert.ok(Math.hypot(u - x, v - z) >= (width + span) / 2, name)
      }
      previous.push(shop)
    }
  }
})

test('the Cooper fence stays inside the lot and leaves a clear central path', () => {
  const { position, index, walkIndex, trees } = cooperYard()
  assert.ok(index.length && index.length < 16000 && trees.length)
  assert.equal(walkIndex.length, 0)
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - 8643.37, z = position[i + 2] - 2331.84
    assert.ok(-x * Math.sin(-0.3087) + z * Math.cos(-0.3087) >= -0.06)
    if (position[i + 1] < 2) assert.ok(Math.abs(x * Math.cos(-0.3087) + z * Math.sin(-0.3087)) > 0.55)
  }
})
