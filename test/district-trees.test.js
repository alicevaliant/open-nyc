import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { districtTrees, inventory } from '../scripts/district-trees.js'
import { cellKey } from '../src/detail-cells.js'
import { districtAt } from '../src/district-areas.js'
import { geographic, ORIGIN, TILE } from '../src/geo.js'
import neighborhoods from '../src/neighborhoods.json' with { type: 'json' }
import { parkIndex } from '../src/relief.js'
import { uptown } from '../src/uptown.js'

test('the district survey rejects failed, empty and limit-sized responses', async (t) => {
  let response = new Response(null, { status: 503 })
  t.mock.method(globalThis, 'fetch', async (url) => {
    const limit = Number(new URL(url).searchParams.get('$limit'))
    return response ?? { ok: true, json: async () => Array(limit) }
  })
  await assert.rejects(inventory(), /Forestry: 503/)
  response = Response.json([])
  await assert.rejects(inventory(), /Empty/)
  response = null
  await assert.rejects(inventory(), /truncated/)
})

function point(x, z, dbh) {
  const { lon, lat } = geographic(x, z)
  return { location: { type: 'Point', coordinates: [lon, lat] }, dbh }
}

test('the fitter preserves Broadway and uptown, including spacing just beyond their edges', () => {
  const tiles = districtTrees([
    point(6722.26, 1499.54, '100'), // Bushwick: capped estimate
    point(6722.37, 1499.6, '5'), // duplicate
    point(7648.38, 866.6), // Ridgewood: missing diameter
    point(4868.42, -12434.86, '16'), // Harlem
    point(6437, 2357), // Broadway disk
    point(6430.68, 2020.98), // outside disk, 2.35 m from a Broadway tree
    point(4867, -10300), // previous Harlem survey
    point(3223.71, -11058.97), // outside uptown, 2.35 m from an uptown tree
    point(6510, -77), // sidewalk outside all three districts
    point(6784, 1598), // blocked
  ])
  assert.deepEqual(tiles, {
    '4826,6153': [[4868.42, -1.02, -12434.86, 13]],
    '4827,6160': [[6722.26, -1.02, 1499.54, 21]],
    '4828,6160': [[7648.38, -1.02, 866.6, 9]],
  })
})

const read = (name) =>
  JSON.parse(gunzipSync(readFileSync(new URL(`../public/records/${name}.gz`, import.meta.url))))

test('district trees have local tile owners and 2.5 m spacing across tile and survey boundaries', () => {
  const tiles = read('district-trees')
  const broadway = neighborhoods.broadway
  const counts = { bushwick: 0, ridgewood: 0, harlem: 0 }
  const cells = new Set()
  for (const [key, trees] of Object.entries(tiles)) {
    assert.ok(existsSync(new URL(`../public/harbor/14-${key.replace(',', '-')}.gz`, import.meta.url)))
    assert.ok(trees.length)
    for (const tree of trees) {
      assert.equal(tree.length, 4)
      const [x, y, z, height] = tree
      assert.equal(key, `${ORIGIN[0] + Math.floor(x / TILE)},${ORIGIN[1] + Math.floor(z / TILE)}`)
      const area = districtAt(x, z)
      assert.ok(area && !uptown(x, z) && parkIndex(x, z) < 0)
      assert.ok(Math.hypot(x - broadway.x, z - broadway.z) > broadway.radius)
      assert.ok(y >= -2 && y <= -0.72) // Includes raised sidewalk approaches.
      assert.ok(Number.isInteger(height) && height >= 6 && height <= 21)
      cells.add(cellKey(x, z))
      counts[area]++
    }
  }
  assert.ok(counts.bushwick > 6500 && counts.ridgewood > 4500 && counts.harlem > 8000)
  assert.ok(cells.size >= 290)
  for (const key of ['29,6', '33,3', '21,-54']) assert.ok(cells.has(key))

  const points = Object.values(tiles)
    .flat()
    .concat(Object.values(read('trees')).flat())
  for (const [x, z] of broadway.plants) points.push([x, null, z])
  points.sort((a, b) => a[2] - b[2])
  for (const [i, [x, , z]] of points.entries())
    for (let j = i - 1; j >= 0 && z - points[j][2] < 2.5; j--)
      assert.ok(Math.hypot(x - points[j][0], z - points[j][2]) >= 2.5)
})
