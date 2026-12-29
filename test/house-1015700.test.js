import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { TILE } from '../src/geo.js'
import spec from '../surveys/1015700.json' with { type: 'json' }

test('28 West 28th: grouped part, paired lights, arch crown above retained shop and shallow roof fall', () => {
  const url = new URL('../public/harbor/14-4824-6158.gz', import.meta.url)
  const layer = decode(gunzipSync(readFileSync(url))).building
  const part = [...features(layer)].find(f => f.id === 2418449440)
  const select = studiesFor('4824,6158')
  const matches = part.loadGeometry().map(r => select(part, [r], spec.bin)).filter(Boolean)
  assert.equal(matches.length, 1)
  const batch = new Batch()
  matches[0](batch)
  const { position, index, detail } = batch.pack()
  assert.ok(index.length / 3 < 12000 && position.every(Number.isFinite) && detail.every(Number.isFinite))
  const points = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - 2751*TILE/4096, z = position[i+2] + 7728*TILE/4096
    points.push([(-15*x-8*z)/17, position[i+1]+0.68, (8*x-15*z)/17, detail[i+2]])
  }
  const has = (...p) => points.some(v => p.every((a,i) => Math.abs(a-v[i]) < 0.002))
  assert.ok(has(0,12.57,0,5) && has(0.26623,12.457,-28.35373,5))
  assert.ok(has(7.57,13.42,0) && has(7.57,5.48,0.1) && has(7.27,5.45,0.39))
  for (const x of [2.96,4.48,6.77,8.41,10.74,12.3]) {
    for (const y of [5.8,9.56]) assert.ok(has(x-0.49,y,-0.29,9.375))
  }
  assert.ok(points.every(([,y,z]) => y > 4.26 || z < 0.001))
})
