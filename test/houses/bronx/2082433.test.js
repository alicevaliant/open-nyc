import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../../../src/tiles.js'
import { studiesFor } from '../../../src/study.js'
import { TILE } from '../../../src/geo.js'
import { footprintIndex, tileMatcher } from '../../../src/records.js'
import spec from '../../../surveys/2082433.json' with { type: 'json' }

const read = path => gunzipSync(readFileSync(new URL(`../../../public/${path}.gz`, import.meta.url)))
function church(x, id) {
  const shard = footprintIndex(JSON.parse(read(`records/bins/${x}-6152`)))
  const tile = decode(read(`harbor/14-${x}-6152`))
  const feature = [...features(tile.building)].find(f => f.id === id)
  const match = tileMatcher(null, x, 6152, shard.cells)
  const rings = feature.loadGeometry().filter(r => match(feature, [r])?.bin === spec.bin)
  assert.equal(rings.length, 1)
  const record = match(feature, rings)
  assert.equal(record.bin, spec.bin)
  assert.equal(record.address, '140 PILOT ST')
  const fit = studiesFor(`${x},6152`)
  assert.equal(fit(feature, rings, 0), undefined)
  const batch = new Batch()
  fit(feature, rings, record.bin)(batch)
  return batch
}

test('Pilot Street: only the full polygon supplies the church; the clipped buffer adds no mesh', () => {
  assert.equal(church(4833, 2848294240).indices.length, 0)
  const { position, index } = church(4834, 2848306770).pack()
  assert.ok(index.length / 3 < 12000)
  const [[x, z], [u, v]] = spec.ring
  const len = Math.hypot(u - x, v - z)
  const marks = []
  for (let i = 0; i < position.length; i += 3) {
    const a = position[i] - x*TILE/4096, b = position[i+2] - z*TILE/4096
    marks.push([(a*(u-x)+b*(v-z))/len, position[i+1] + .68, (b*(u-x)-a*(v-z))/len])
  }
  for (const [x, y, z] of [[14.35, 3.54, 1.944], [19.394, 9.98, -4.169], [14.35, 17.30, .72]])
    assert.ok(marks.some(([a,b,c]) => Math.hypot(x-a, y-b, z-c) < .005))
  assert.ok(Math.abs(Math.max(...marks.map(p => p[1])) - 18.15) < .001)
})
