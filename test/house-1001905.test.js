import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1001905.json' with { type: 'json' }

test('361 Broadway: six iron orders turn onto Franklin below a central pediment', () => {
  const tile = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4823-6159.gz', import.meta.url))))
  const f = [...features(tile.building)].find(feature => feature.id === 2496647960)
  const match = studiesFor(spec.tile.join(',')), all = f.loadGeometry()
  const rings = [all.find(([p]) => p.x === 4042 && p.y === 3221)]
  assert.equal(match(f, rings, 0), undefined)
  assert.equal(match(f, [all[0]], 1001905), undefined)
  const m = new Batch()
  match(f, rings, 1001905)(m)
  const { index, position, detail } = m.pack()
  assert.ok(index.length <= 36000 && index.length > 18000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const scale = TILE / 4096, norm = Math.hypot(19, 29)
  let front = 0, side = 0, apex = 0
  const rear = new Set()
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i] - 18 * scale, z = position[i + 2] + 831 * scale
    const u = (19 * x - 29 * z) / norm, d = -(29 * x + 19 * z) / norm
    const y = position[i + 1] + 0.68
    if (detail[i + 2] === 9.375) {
      if (Math.abs(d + 0.087) < 0.001) front++
      else side++
    }
    if (detail[i + 2] === 5) {
      assert.ok(Math.abs(y - (28.94 - 0.011 * d)) < 0.001)
      if (d > 49) rear.add(d)
    }
    if (y > 32.4) {
      assert.ok(Math.abs(u - 7.8457) < 0.001)
      apex++
    }
  }
  assert.deepEqual({ front, side, rear: rear.size, apex }, { front: 144, side: 480, rear: 2, apex: 1 })
})
