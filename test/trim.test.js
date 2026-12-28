import assert from 'node:assert/strict'
import test from 'node:test'
import { Batch } from '../src/tiles.js'
import { trim } from '../src/trim.js'

const styles = ['shop', 'loft', 'glass', 'row']
const wall = { x: 6000, z: -5500, dx: 0.6, dz: 0.8, length: 10, height: 12.12, bays: 4, floors: 4 }
const near = (a, b) => Math.abs(a - b) < 0.001
function local(m, wall) {
  const positions = m.pack().position
  const points = []
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i] - wall.x,
      z = positions[i + 2] - wall.z
    points.push([x * wall.dx + z * wall.dz, positions[i + 1], x * wall.dz - z * wall.dx])
  }
  return points
}

for (const style of styles) {
  test(`${style} trim preserves the existing batch and respects every triangle cap`, () => {
    for (const cap of [0, 1, 2, 9, 10, 27, 39, 80, 181, 400]) {
      const m = new Batch()
      m.flat(
        [
          [0, 0],
          [0, 1],
          [1, 1],
          [1, 0],
        ],
        0,
        0xffffff,
        8,
      )
      const tris = trim(m, { ...wall, style }, cap)
      assert.equal(m.indices.length / 3 - 2, tris)
      assert.ok(tris <= cap)
      if (cap === 400) assert.ok(tris >= (style === 'glass' ? 95 : 125))
      assert.deepEqual(m.indices.slice(0, 6), [0, 1, 2, 2, 3, 0])
      assert.ok(m.indices.slice(6).every((i) => i >= 4 && i < m.pos.length / 3))
      assert.ok(m.detail.slice(12).every((x, j) => Number.isFinite(x) && (j % 3 !== 2 || x === 0)))
      for (const [u, y, n] of local(m, wall).slice(4)) {
        assert.ok(u >= -0.001 && u <= wall.length + 0.001)
        assert.ok((near(y, -2.05) || y >= -0.681) && y <= wall.height + 0.001)
        assert.ok(n > 0.015 && n <= 1.25)
      }
    }
  })
}

test('rowhouse stoop is under the first-bay door and masonry sill edges fit the window grid', () => {
  const m = new Batch()
  const row = { ...wall, style: 'row' }
  trim(m, row, 400)
  const points = local(m, row)
  const street = points.filter(([, y]) => y < 0.01)
  assert.ok(street.length > 0 && street.every(([u]) => u > 0 && u < 2.5))
  assert.ok(street.some(([, y, n]) => near(y, -0.12) && near(n, 0.38)))
  for (let j = 0; j < 4; j++) {
    const a = (j + 0.2) * 2.5,
      b = (j + 0.8) * 2.5,
      y = -0.68 + 1.21 * 3.2
    assert.ok(points.some(([u, Y, n]) => near(u, a) && near(Y, y) && near(n, 0.23)))
    assert.ok(points.some(([u, Y, n]) => near(u, b) && near(Y, y) && near(n, 0.23)))
  }
})

test('shop awning is pitched and loft selection is deterministic', () => {
  const shop = new Batch(),
    loft = new Batch(),
    bare = new Batch()
  const awning = { ...wall, style: 'shop' }
  trim(shop, awning, 400)
  const points = local(shop, awning)
  assert.ok(points.some(([, y, d]) => near(y, 2.392) && near(d, 0.03)))
  assert.ok(points.some(([, y, d]) => near(y, 2.012) && near(d, 1.02)))

  const fire = { ...wall, x: 0, z: 0, style: 'loft' }
  const plain = { ...fire, x: 0.25 }
  trim(loft, fire, 400)
  trim(bare, plain, 400)
  assert.ok(local(loft, fire).some(([, , d]) => d > 1))
  assert.ok(local(bare, plain).every(([, , d]) => d < 0.4))
  const replay = new Batch()
  trim(replay, fire, 400)
  assert.deepEqual(loft.pack(), replay.pack())
})

test('a fitted sign blocks overlapping generic awnings but keeps adjacent bays', () => {
  const shop = { ...wall, style: 'shop', signs: [[wall.x + 1.5, wall.z + 2, 0, 4]] }
  const m = new Batch()
  trim(m, shop, 480)
  const canvas = local(m, wall).filter(([, h, d]) => h < 3 && near(d, 1.02))
  assert.ok(canvas.length)
  assert.ok(canvas.every(([u]) => u > 5))
})

test('a fitted shop also clears loft awnings, without stripping the whole wall', () => {
  const loft = { ...wall, style: 'loft', bays: 6, length: 18, height: 15.12 }
  function canopy(signs) {
    const m = new Batch()
    trim(m, { ...loft, signs }, 480)
    return local(m, loft).filter(([, h, d]) => h < 3 && near(d, 1.18))
  }
  assert.ok(canopy([]).some(([u]) => u < 9))
  const remaining = canopy([[wall.x + 2.7, wall.z + 3.6, 0, 6]])
  assert.ok(remaining.length && remaining.every(([u]) => u > 9))
})

test('a low loft landing cannot run through a mapped sign on the same bay', () => {
  const wall = { x: 6001, z: -5500, dx: 0.6, dz: 0.8, length: 10, height: 12.12, bays: 4, floors: 4 }
  function landing(signs, height = wall.height) {
    const m = new Batch()
    trim(m, { ...wall, height, style: 'loft', signs }, 600)
    return local(m, wall).some(([, y, n]) => y > 2.5 && near(n, 1.01))
  }
  const signed = [[wall.x + 1.2, wall.z + 1.6, 0, 4]]
  assert.ok(landing([]))
  assert.ok(!landing(signed))
  assert.ok(landing(signed, 16))
  assert.ok(landing([[wall.x + 4.8, wall.z + 6.4, 0, 4]]))
})
