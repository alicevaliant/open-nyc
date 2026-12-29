import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { TILE } from '../src/geo.js'
import { indexSurface } from '../src/surfaces.js'
import spec from '../surveys/1036082.json' with { type: 'json' }

function match(y, id) {
  const file = new URL(`../public/harbor/14-4825-${y}.gz`, import.meta.url)
  const tile = decode(gunzipSync(readFileSync(file)))
  const feature = [...features(tile.building)].find(f => f.id === id)
  return studiesFor(`4825,${y}`)(feature, feature.loadGeometry(), spec.bin)
}

test('767 Fifth Avenue: leave both podium parts; only mask the exact clipped tower', () => {
  assert.equal(match(6157, 2609040710), undefined)
  assert.equal(match(6156, 2653458760), undefined)
  const buffer = new Batch()
  match(6156, spec.feature)(buffer)
  assert.equal(buffer.pack().index.length, 0)
})

test('767 Fifth Avenue: ten deep lights between the piers, three roof heights', () => {
  const batch = new Batch()
  match(6157, spec.feature)(batch)
  const { position, index, detail } = batch.pack()
  assert.ok(index.length < 36000)
  const [a,b] = spec.ring
  const angle = Math.atan2(b[1]-a[1], b[0]-a[0])
  const u = Math.cos(angle), v = Math.sin(angle), piers = []
  for (let i=0; i<position.length; i+=3) {
    const x = position[i] - a[0]*TILE/4096, z = position[i+2] - a[1]*TILE/4096
    position[i] = x*u + z*v
    position[i+1] += 0.68
    position[i+2] = z*u - x*v
    if (Math.abs(position[i+2]-0.585)<0.001 && Math.abs(position[i+1]-16.35)<0.001 &&
        detail[i+1] === 1) piers.push(position[i])
  }
  assert.equal(piers.length, 22)
  assert.ok(Math.abs(piers[2]-piers[1]-1.67)<0.01)
  const height = indexSurface(position, index)
  for (const [x,z,h] of [[1,-10,213.17],[6,-12,203.75],[15,-45,218.88]]) {
    assert.ok(Math.abs(height(x,z)-h)<0.005)
  }
})
