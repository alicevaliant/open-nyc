import assert from 'node:assert/strict'
import test from 'node:test'
import { areaIndex, census } from '../scripts/area-census.js'
import areas from '../src/boroughs.json' with { type: 'json' }
import { side } from '../src/detail-cells.js'
import { ORIGIN, TILE } from '../src/geo.js'

const area = (id, ...polygons) => [id, '', '', '0', 0, 0, 0, polygons]
const box = (x, z, u, v) => [x, z, u, z, u, v, x, v]

test('each object counts once but adjacent NTAs and islands can share a detail cell', () => {
  const hole = box(20, 20, 40, 40)
  const { add, result } = census([
    area('A', [box(0, 0, 100, 100), hole], [box(-10, -10, 0, 0)]),
    area('B', [hole]),
    area('C', [box(100, 0, 200, 100)]),
    area('empty', [box(0, 1000, 10, 1010)]),
  ])
  add('trees', -1, -1)
  add('trees', 0, 0)
  add('trees', 40, 30)
  add('shops', 20, 30)
  add('hydrants', 30, 30)
  add('hydrants', 100, 1)
  add('shops', 110, 1)
  add('trees', 200, 0)
  add('trees', 0, 100)
  add('hydrants', 1, -2 * side)
  assert.deepEqual(result(), [
    { id: 'A', buildings: 0, trees: 3, hydrants: 0, shops: 0, cells: 2 },
    { id: 'B', buildings: 0, trees: 0, hydrants: 1, shops: 1, cells: 1 },
    { id: 'C', buildings: 0, trees: 0, hydrants: 1, shops: 1, cells: 1 },
    { id: 'empty', buildings: 0, trees: 0, hydrants: 0, shops: 0, cells: 0 },
    { id: null, buildings: 0, trees: 2, hydrants: 1, shops: 0, cells: 2 },
  ])
})

test('a sloping seam across several bands has one owner regardless of input order', () => {
  const nw = area('NW', [[-500, -500, 500, -500, -500, 500]])
  const se = area('SE', [[500, -500, 500, 500, -500, 500]])
  for (const order of [
    [nw, se],
    [se, nw],
  ]) {
    const { add, result } = census(order)
    for (const z of [-side, 0, side]) {
      add('trees', -z - 0.01, z)
      add('trees', -z, z)
      add('trees', -z + 0.01, z)
    }
    const counts = Object.fromEntries(result().map((r) => [r.id, r.trees]))
    assert.deepEqual(counts, { NW: 3, SE: 6, null: 0 })
  }
})

test('only the first vertex tile counts a buffered BIN, including negative tile seams', () => {
  const { buildings, result } = census([
    area('west', [box(-2 * TILE, -TILE, -TILE, TILE)]),
    area('east', [box(-TILE, -TILE, 0, TILE)]),
  ])
  const footprint = (id, u, v) => [id, 0, 0, 0, 0, null, null, u, v, 20, 0, 0, 20, -20, 0]
  buildings([footprint(1, -4097, -1)]) // primary inventory
  const shard = [footprint(2, -4097, -1), footprint(3, -4096, 0)]
  for (const dx of [-2, -1])
    for (const dz of [-1, 0]) buildings(shard, `${ORIGIN[0] + dx},${ORIGIN[1] + dz}`)
  assert.deepEqual(
    result().map((r) => [r.id, r.buildings, r.cells]),
    [
      ['west', 2, 1],
      ['east', 1, 1],
      [null, 0, 0],
    ],
  )
})

test('each DCP anchor lands in its own NTA', () => {
  const owner = areaIndex(areas)
  for (const [id, , , , x, z] of areas) assert.equal(owner(x, z), id)
})

test('bad input cannot merge areas or silently drop points outside their shard', () => {
  const a = area('A', [box(0, 0, 10, 10)])
  assert.throws(() => census([a, a]), /Duplicate area/)
  const { add, buildings } = census([a])
  assert.throws(() => add('hydrants', 20, NaN), /Invalid/)
  assert.throws(() => buildings([[1]], '4824,6160'), /Invalid/)
})
