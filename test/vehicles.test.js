import assert from 'node:assert/strict'
import test from 'node:test'
import { Batch } from '../src/tiles.js'
import { vehicle } from '../src/vehicles.js'

for (const type of ['sedan', 'taxi', 'suv', 'van']) {
  test(`${type} fits the instanced car envelope and triangle budget`, () => {
    const m = new Batch()
    m.vertex(0, 0, 0, 0) // Exercise appending into a nonempty batch.
    vehicle(m, type, 0x606878)
    const { position, detail, index } = m.pack()
    assert.ok(index.length > 0 && index.length <= 450 * 3)
    assert.equal(index.length % 3, 0)
    const contacts = new Set()
    for (let i = 3; i < position.length; i += 3) {
      const [x, y, z] = position.subarray(i, i + 3)
      const mirror = y >= 0.93 && y <= 1.24 && z < 0
      assert.ok(Math.abs(x) <= (mirror ? 1.11 : 0.975))
      assert.ok(Math.abs(z) <= 2.6 && y >= 0 && y <= 2.25)
      if (y === 0) contacts.add(`${Math.sign(x)},${Math.sign(z)}`)
      assert.equal(detail[i + 2], 0)
      assert.ok(detail[i + 1] >= 0.5 && detail[i + 1] <= 1.5)
    }
    assert.equal(contacts.size, 4)
    // Indices reference only this model and every triangle has area.
    function edge(i, j) {
      return [0, 1, 2].map((k) => position[i * 3 + k] - position[j * 3 + k])
    }
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = index.subarray(i, i + 3)
      assert.ok(a && b && c)
      const [x, y, z] = edge(a, b),
        [u, v, w] = edge(a, c)
      assert.ok(Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) > 1e-7)
    }
  })
}
