import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { boroughTrees, disperse, inventory } from '../scripts/borough-trees.js'
import { districtAt } from '../src/district-areas.js'
import { geographic, ORIGIN, TILE } from '../src/geo.js'
import { surface } from '../src/greens.js'
import local from '../src/local-tiles.json' with { type: 'json' }
import { manhattan } from '../src/manhattan-region.js'
import neighborhoods from '../src/neighborhoods.json' with { type: 'json' }
import { replanted } from '../src/park-sites.js'
import { parkIndex } from '../src/relief.js'
import { uptown } from '../src/uptown.js'

test('Forestry keyset pages advance by ID and reject partial or duplicate surveys', async (t) => {
  let count = 50001
  let batch = Array.from({ length: count }, (_, i) => ({ objectid: String(2 * i + 1) }))
  t.mock.method(globalThis, 'fetch', async (url) => {
    const params = new URL(url).searchParams
    if (params.get('$select') === 'count(*)') return Response.json([{ count }])
    assert.equal(params.get('$order'), 'objectid')
    const after = Number(params.get('$where').split(' > ').at(-1))
    if (!after) return Response.json(batch.slice(0, Number(params.get('$limit'))))
    assert.equal(after, 99999)
    return Response.json(batch.slice(50000))
  })
  assert.equal((await inventory()).length, count)
  count = 2
  batch = [{ objectid: '1' }]
  await assert.rejects(inventory(), /Invalid Forestry page/)
  batch.push(batch[0])
  await assert.rejects(inventory(), /Unordered/)
})

test('the fitter respects existing surveys, replacement parks, ground and spacing', () => {
  function point(x, z) {
    const { lon, lat } = geographic(x, z)
    return { location: { type: 'Point', coordinates: [lon, lat] }, dbh: '100' }
  }
  const trees = boroughTrees([
    point(6510, -77), // sidewalk
    point(6510, -76), // too close
    point(6510, -72), // blocked
    point(4868.42, -12434.86), // Harlem district survey
    point(2095.19, -8597.58), // uptown survey
    point(3231, -7627), // Central Park
    point(13400.8, -3611.9), // Unisphere
    point(80000, 80000), // no local vector tile
  ])
  assert.deepEqual(trees, { '4827,6159': [[6510, -1.02, -77, 21]] })
})

test('the tile budget selects across the entire sorted survey', () => {
  const dense = Array.from({ length: 10400 }, (_, i) => i)
  const kept = disperse(dense)
  assert.equal(kept.length, 2600)
  assert.ok(kept.every((n, i) => n >= 4 * i && n < 4 * (i + 1)))
  assert.equal(disperse(kept), kept)
})

const read = (name) =>
  JSON.parse(gunzipSync(readFileSync(new URL(`../public/records/${name}.gz`, import.meta.url))))

test('canopy shards reach all boroughs without invading earlier surveys or park models', () => {
  const keys = JSON.parse(readFileSync(new URL('../src/canopy-tiles.json', import.meta.url)))
  assert.deepEqual(keys, [...new Set(keys)].sort())
  const clear = ['playground', 'pitch', 'track'].map((type) => surface('landuse', { class: type }).y)
  const count = new Map()
  const points = []
  for (const key of keys) {
    assert.ok(local.includes(key))
    const trees = read(`canopy/${key.replace(',', '-')}`)
    assert.ok(trees.length && trees.length <= 2600)
    count.set(key, trees.length)
    for (const tree of trees) {
      const [x, y, z, h] = tree
      assert.equal(tree.length, 4)
      assert.equal(key, `${ORIGIN[0] + Math.floor(x / TILE)},${ORIGIN[1] + Math.floor(z / TILE)}`)
      assert.ok(y >= -2 && y <= -0.6 && h >= 6 && h <= 21 && Number.isInteger(h))
      assert.ok(!clear.includes(y))
      assert.ok(!districtAt(x, z) && !uptown(x, z) && !manhattan(x, z))
      assert.ok(parkIndex(x, z) < 0 && !replanted(x, z))
      points.push([x, z, true])
    }
  }
  // Inwood, Flushing, Park Slope, Williamsbridge and New Dorp.
  for (const key of ['4827,6150', '4831,6157', '4825,6162', '4830,6150', '4818,6168'])
    assert.ok(count.get(key) > 500, key)

  // Check pairs touching a new point, including cross-tile and cross-survey pairs.
  for (const name of ['trees', 'southern-trees', 'district-trees'])
    for (const trees of Object.values(read(name))) for (const [x, , z] of trees) points.push([x, z])
  for (const { plants } of Object.values(neighborhoods)) for (const [x, z] of plants) points.push([x, z])
  points.sort((a, b) => a[0] - b[0])
  for (const [i, [x, z, added]] of points.entries()) {
    for (let j = i - 1; j >= 0 && x - points[j][0] < 2.5; j--) {
      const [a, b, other] = points[j]
      if ((added || other) && Math.abs(z - b) < 2.5) assert.ok((x - a) ** 2 + (z - b) ** 2 >= 6.25)
    }
  }
})
