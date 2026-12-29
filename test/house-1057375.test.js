import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { classifyRings } from '@mapbox/vector-tile'
import { TILE, unlisted } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import { indexSurface } from '../src/surfaces.js'
import spec from '../surveys/1057375.json' with { type: 'json' }

test('633 West 115th: the fan, jambs and low rear roof belong to one part only', () => {
  const url = new URL('../public/harbor/14-4825-6154.gz', import.meta.url)
  const tile = decode(gunzipSync(readFileSync(url)))
  const part = [...features(tile.building)].find(f => f.id === spec.feature)
  const select = studiesFor('4825,6154')
  const draws = classifyRings(part.loadGeometry()).map(r => select(part, r, spec.bin)).filter(Boolean)
  assert.equal(draws.length, 1)
  const batch = new Batch()
  draws[0](batch)
  const { index, position, detail } = batch.pack()
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  const stop = unlisted.find(p => p.walk === 'bin-1057375')
  assert.equal(indexSurface(position, index)(stop.x, stop.z, -2), -2)
  const local = position.slice(), unit = TILE / 4096
  for (let i = 0; i < position.length; i += 3) {
    const dx = position[i] - 7097 * unit, dz = position[i + 2] + 23157 * unit
    local.set([(15 * dx + 8 * dz) / 17, position[i + 1] + 0.68, (15 * dz - 8 * dx) / 17], i)
  }
  const at = indexSurface(local, index)
  const close = (a, b) => assert.ok(Math.abs(a - b) < 0.003, `${a} vs ${b}`)
  close(at(4, -1), 14.727)
  close(at(4, -12.5), 14.205)
  close(at(4, -13), 4.859)
  close(at(4, -19), 4.662)
  close(at(1.49, 0.6), 0.39)
  close(at(1.49, 1.35), 0.13)
  function vertex(x, y, z, glass = false) {
    for (let i = 0; i < local.length; i += 3) {
      if (glass && detail[i + 2] <= 9.125) continue
      if (Math.hypot(local[i] - x, local[i + 1] - y, local[i + 2] - z) < 0.002) return true
    }
    return false
  }
  assert.ok(vertex(1.49, 3.825, -0.365, true))
  assert.ok(vertex(1.49, 4.31, 0.12))
  assert.ok(vertex(0.23, 0.39, 0.063) && vertex(2.75, 0.39, 0.063))
  assert.ok(vertex(0.985, 2.64, -0.345))
})
