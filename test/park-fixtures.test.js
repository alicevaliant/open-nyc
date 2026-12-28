import assert from 'node:assert/strict'
import test from 'node:test'
import { Batch } from '../src/tiles.js'
import { project } from '../src/geo.js'
import { terrainEye } from '../src/terrain.js'
import { fixtureRange, parkFixtures } from '../src/park-fixtures.js'
import fixtures from '../src/park-fixtures.json' with { type: 'json' }

test('park fixtures append a bounded detail mesh at mapped locations', () => {
  const m = new Batch()
  m.vertex(0, 0, 0, 0)
  const samples = new Set()
  parkFixtures(m, (x, z) => {
    samples.add(`${x},${z}`)
    return 10 + Math.sin(x / 30)
  })
  for (const [lon, lat] of [...fixtures.benches, ...fixtures.lamps]) {
    assert.ok(lon > -73.982 && lon < -73.949 && lat > 40.764 && lat < 40.801)
    const { x, z } = project(lon, lat)
    assert.ok(samples.has(`${x},${z}`))
  }
  const { position, index, detail } = m.pack()
  assert.ok(index.length > 0 && index.length <= 70000 * 3)
  assert.ok(index.every((i) => i > 0 && i * 3 < position.length))
  assert.ok(position.every(Number.isFinite))
  const lenses = fixtures.lamps.reduce((sum, lamp) => sum + (lamp[3] ? 4 : 18), 0)
  assert.equal(detail.filter((v, i) => i % 3 === 2 && v !== 0).length, lenses)
  for (let i = 0; i < index.length; i += 3) {
    const material = detail[3 * index[i] + 2]
    assert.ok(material === 0 || material === 9)
    assert.equal(detail[3 * index[i + 1] + 2], material)
    assert.equal(detail[3 * index[i + 2] + 2], material)
  }
  for (let i = 3; i < position.length; i += 3) {
    const h = position[i + 1] - 10 - Math.sin(position[i] / 30)
    assert.ok(h > -0.25 && h < 7)
  }
})

test('banded furniture preserves all fixture triangles but submits only nearby ranges', () => {
  const original = new Batch(),
    banded = new Batch(),
    ground = () => 0
  parkFixtures(original, ground)
  const range = fixtureRange(banded, ground, fixtures)
  assert.equal(original.indices.length, banded.indices.length)
  assert.ok(range(0).count < banded.indices.length / 4)
  assert.equal(range(-1000), null)
  const { position, index } = banded.pack()
  for (let v = 0; v <= 4200; v += 128) {
    const { start, count } = range(v)
    assert.ok(count < index.length && start + count <= index.length)
    for (let n = 0; n < index.length; n += 3) {
      const i = index[n] * 3
      const d = Math.abs(terrainEye({ x: position[i], z: position[i + 2] }).v - v)
      if (d < 475) assert.ok(n >= start && n < start + count)
      if (d > 614) assert.ok(n < start || n >= start + count)
    }
  }
})
