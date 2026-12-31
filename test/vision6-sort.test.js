import test from 'node:test'
import assert from 'node:assert/strict'
import { partition } from '../src/districts.js'
import { TILE } from '../src/geo.js'

test('surface gaps scatter stably around reordered parts of one BIN at either index width', () => {
  for (const vertices of [65535, 65536]) {
    // Two parts at [3,6) and [9,end); ground before, between and after.
    const end = 9 + 3 * 512
    const index = Uint32Array.from({ length: end + 6 }, (_, i) => i)
    const position = new Float32Array(vertices * 3)
    position[0] = position[3 * end] = TILE
    const buildings = new Float32Array([2000, 0, 3, 6, 123, 0, 0, 9, end, 123])
    const batch = { position, index, buildings }
    partition(batch, 0, 0)

    assert.equal(batch.buildings, buildings)
    assert.ok(batch.position === position)
    assert.ok(batch.index.buffer !== index.buffer)
    assert.equal(batch.index.BYTES_PER_ELEMENT, vertices === 65535 ? 2 : 4)
    assert.equal(batch.surfaceEnd, 12)
    assert.deepEqual([...batch.ranges], [0, 6, 12, end + 3, end + 6])
    assert.deepEqual([...buildings], [2000, 0, end + 3, end + 6, 123, 0, 0, 12, end + 3, 123])
    const expected = [6, 7, 8, end + 3, end + 4, end + 5, 0, 1, 2, end, end + 1, end + 2]
    assert.deepEqual([...batch.index.subarray(0, 12)], expected)
    assert.deepEqual([...batch.index.subarray(end + 3)], [3, 4, 5])
    for (let j = 9; j < end; j++) assert.equal(batch.index[j + 3], j)
    assert.ok(index.every((value, j) => value === j))
  }
})
