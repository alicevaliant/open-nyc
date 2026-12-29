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

function faces(w, budget = 480) {
  const m = new Batch()
  const used = trim(m, w, budget)
  assert.equal(used * 3, m.indices.length)
  assert.ok(used <= budget)
  const points = local(m, w)
  return Array.from({ length: points.length / 4 }, (_, i) => points.slice(4 * i, 4 * i + 4))
}

const sill = -0.68 + 1.21 * 3.2
const head = -0.68 + 1.79 * 3.2
function returns(quads) {
  return quads.filter(
    (q) =>
      q.every(([u]) => near(u, q[0][0])) &&
      near(q[0][1], sill) &&
      near(q[2][1], head) &&
      Math.abs(q[1][2] - q[0][2]) > 0.05,
  )
}

test('paired deep jambs return to the shell without covering the shader lights', () => {
  for (const [style, finish, pane] of [
    ['row', 0, 0.255],
    ['lobby', 0, 0.255],
    ['shop', 0, 0.255],
    ['loft', 0, 0.33],
    ['shop', 3, 0.33], // cast iron
    ['shop', 8, 0.286], // Deco
  ]) {
    const w = { ...wall, style, finish }
    const quads = faces(w)
    const sides = returns(quads)
    const center = 3.5 * 2.5
    for (const side of [-1, 1]) {
      const x = center + side * pane * 2.5
      const reveal = sides.find((q) => near(q[0][0], x))
      assert.ok(reveal, `${style} ${finish}: missing reveal at ${x}`)
      const d = reveal.map((p) => p[2])
      assert.ok(near(Math.min(...d), 0.018) && Math.max(...d) > 0.08)
      assert.equal(Math.sign(d[0] - d[1]), side, 'inner faces look into the opening')
    }
    for (const q of quads) {
      const u = q.map(([x]) => x)
      const y = q.map(([, h]) => h)
      if (Math.min(...y) >= head - 0.001 || Math.max(...y) <= sill + 0.001) continue
      assert.ok(
        Math.max(...u) <= center - pane * 2.5 + 0.001 || Math.min(...u) >= center + pane * 2.5 - 0.001,
        'unobstructed pane',
      )
    }
    const soffit = quads.find((q) => q.every(([u, y]) => near(y, head) && u > 7.5))
    assert.ok(soffit && soffit.some(([, , d]) => d > 0.21) && soffit.some(([, , d]) => d < 0.02))
    assert.equal(returns(faces({ ...w, distance: 60 })).length, 0)
  }
})

test('the last wall either gets a complete course of casings or keeps simple sills', () => {
  const counts = new Set()
  for (let budget = 0; budget <= 480; budget++)
    counts.add(returns(faces({ ...wall, style: 'shop' }, budget)).length)
  assert.deepEqual([...counts], [0, wall.bays * 4])
})

test('window casings skip low signs and escape landings but keep adjacent lights', () => {
  const signs = [[wall.x + 1.5, wall.z + 2, 0, 4]]
  for (const w of [
    { ...wall, style: 'shop', signs },
    { ...wall, style: 'loft', x: 0, z: 0 },
  ]) {
    const sides = returns(faces(w))
    assert.equal(sides.length, 8)
    assert.ok(sides.every((q) => q[0][0] > 5))
  }
})

test('a wide shop gets a single backed lintel instead of a partial run of frames', () => {
  const w = { ...wall, style: 'shop', bays: 12, length: 30 }
  const quads = faces(w)
  assert.equal(returns(quads).length, 0)
  const beam = quads.find((q) => q.every(([, y]) => near(y, head)) && q[1][0] - q[0][0] > 29)
  assert.ok(beam && beam[0][2] - beam[2][2] > 0.2)
})

test('curtain-wall fins project beyond horizontal rails, including glass over a retail base', () => {
  for (const w of [{ ...wall, style: 'glass' }, { ...wall, style: 'shop', finish: 6 }]) {
    const quads = faces(w)
    assert.equal(returns(quads).length, 0)
    const fins = quads.filter(
      (q) => q[0][1] < sill && q[2][1] > head && q.every((p) => near(p[2], q[0][2])),
    )
    assert.equal(fins.length, 3)
    assert.ok(fins.every((q) => q[0][2] > 0.13))
    assert.ok(fins[1][0][2] > fins[0][0][2] + 0.09)
  }
})
