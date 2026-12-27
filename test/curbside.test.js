import assert from 'node:assert/strict'
import test from 'node:test'
import { Batch } from '../src/tiles.js'
import { fixture } from '../src/curbside.js'

test('curb fixtures append grounded meshes within instance budgets', () => {
  for (const type of ['lamp', 'hydrant', 'bin', 'red', 'green']) {
    const m = new Batch()
    m.vertex(0, 0, 0, 0)
    fixture(m, type)
    const { position, index, detail } = m.pack()
    const signal = type === 'red' || type === 'green'
    assert.ok(index.length > 0 && index.length / 3 <= (signal ? 500 : 249), type)
    assert.ok(index.every((i) => i > 0 && i * 3 < position.length))
    assert.ok(position.every(Number.isFinite))
    assert.ok(detail.every((v, i) => i % 3 !== 2 || v === 0))
    assert.equal(Math.min(...position.slice(3).filter((_, i) => i % 3 === 1)), 0)
  }
})

test('signal lenses face both approaches over the roadway', () => {
  for (const type of ['red', 'green']) {
    const m = new Batch()
    fixture(m, type)
    const directions = new Set()
    for (let i = 0; i < m.pos.length; i += 3) {
      const [x, y, z] = m.pos.slice(i, i + 3)
      if (z > -3.75 || m.detail[i + 1] <= 1.15) continue
      directions.add(Math.sign(x))
      assert.equal(y > 5.8, type === 'red')
      assert.equal(m.colors[i] > m.colors[i + 1], type === 'red')
    }
    assert.deepEqual(directions, new Set([-1, 1]))
  }
})
