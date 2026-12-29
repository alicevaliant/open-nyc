import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1083136.json' with { type: 'json' }

test('66 West 12th: exact part carries two recessed portals, projecting stripes and stepped roof', () => {
  const file = new URL('../public/harbor/14-4824-6158.gz', import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const part = [...features(tile.building)].find(f => f.id === spec.feature)
  const match = studiesFor('4824,6158')
  const rings = part.loadGeometry().filter(r => match(part, [r], spec.bin))
  assert.equal(rings.length, 1)
  assert.equal(match(part, rings, 0), undefined)
  assert.equal(match(part, [rings[0].slice(1)], spec.bin), undefined)
  const batch = new Batch()
  match(part, rings, spec.bin)(batch)
  const { position, index, detail } = batch.pack()
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  assert.ok(index.length / 3 < 12000)
  const stripes = new Set(), roof = new Set(), entries = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - 1307 * TILE / 4096, z = position[i + 2] + 5312 * TILE / 4096
    const out = (19 * x - 34 * z) / Math.hypot(34, 19)
    const y = Math.round((position[i + 1] + .68) * 100)
    if (Math.abs(out - .222) < .001) stripes.add(y)
    if (detail[i + 2] === 5) roof.add(y)
    if (y < 283 && detail[i + 2] > 9.125) {
      assert.ok(Math.abs(out + .79) < .001)
      entries.push((-34 * x - 19 * z) / Math.hypot(34, 19))
    }
  }
  assert.equal(stripes.size, 52)
  assert.deepEqual([...roof], [2868, 3226, 2844, 2534, 1870, 535])
  assert.equal(entries.filter(x => x < 5).length, 8)
  assert.equal(entries.filter(x => x > 6).length, 20)
})
