import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { indexSurface } from '../src/surfaces.js'
import spec from '../surveys/1001143.json' with { type: 'json' }

test('170 John: twelve sash bays, projected canopies and narrow rear return', () => {
  const url = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(url)))
  const feature = [...features(tile.building)].find(f => f.id === spec.feature)
  const match = studiesFor(spec.tile.join(','))
  const rings = feature.loadGeometry()
  assert.equal(match(feature, rings, 0), undefined)
  const m = new Batch()
  match(feature, rings, spec.bin)(m)
  const { position, detail, index } = m.pack()
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const [a, b] = spec.ring, local = position.slice(), glass = []
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]), axis = new Vector3(0, 1, 0)
  for (let i = 0; i < position.length; i += 3) {
    const point = new Vector3(position[i] - a[0] * TILE / 4096, position[i + 1] + 0.68,
      position[i + 2] - a[1] * TILE / 4096).applyAxisAngle(axis, angle)
    local.set(point.toArray(), i)
    if (detail[i + 2] > 9.125) glass.push(point)
  }
  const top = indexSurface(local, index)
  assert.equal(glass.length, 12 * 6 * 4)
  assert.ok(glass.every(p => p.z > 0.15)) // clear the buffered copy
  for (const h of [4.86, 8.36, 11.51, 14.28, 18.23]) {
    const row = glass.filter(p => Math.abs(p.y - h) < 0.002).map(p => p.x).sort((a, b) => a - b)
    assert.equal(row.length, 24)
    for (const [i, x] of [[0, 1.06], [6, 13.75], [11, 24.32]])
      assert.ok(Math.abs((row[2 * i] + row[2 * i + 1]) / 2 - x) < 0.01)
  }
  for (const [x, z] of [[13, -3], [-9, -10]]) assert.ok(Math.abs(top(x, z) - 20.24) < 0.01)
  assert.equal(top(-9, -3, -2), -2)
  assert.ok(Math.abs(top(1, 1) - 3.18) < 0.03) // sloping awning
})
