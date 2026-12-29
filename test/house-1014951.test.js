import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1014951.json' with { type: 'json' }

test('123 West 23rd: front gable, set-down, oculus and recessed doorway; leave nave generated', () => {
  const url = new URL('../public/harbor/14-4824-6158.gz', import.meta.url)
  const tile = decode(gunzipSync(readFileSync(url)))
  const select = studiesFor('4824,6158')
  const part = (id) => [...features(tile.building)].find(f => f.id === id)
  const nave = part(4655966692)
  assert.equal(select(nave, nave.loadGeometry(), spec.bin), undefined)
  const front = part(spec.feature), m = new Batch()
  select(front, front.loadGeometry(), spec.bin)(m)
  const { position, index } = m.pack()
  assert.ok(index.length > 0 && index.length <= 36000)
  const vertices = []
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - 1902 * TILE / 4096, z = position[i+2] + 7252 * TILE / 4096
    vertices.push([(9*x + 5*z)/Math.sqrt(106), position[i+1]+0.68, (-5*x + 9*z)/Math.sqrt(106)])
  }
  const includes = (...target) => vertices.some(v => v.every((n,i) => Math.abs(n-target[i]) < 0.002))
  assert.ok(includes(0,21.65,-3.45) && includes(0,19.42,-4.66))
  assert.ok(vertices.every(([, , z]) => z > -4.661))
  assert.ok(includes(2.13,11.29,0.02) && includes(-2.13,11.29,0.02))
  assert.ok(includes(-1.13,5.04,-0.23) && includes(1.13,5.04,-0.23))
})
