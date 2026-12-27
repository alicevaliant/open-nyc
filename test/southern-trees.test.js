import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { manhattan, villageDisk } from '../src/manhattan-region.js'
import { southernTrees } from '../scripts/southern-trees.js'
import { bundled } from '../src/data.js'
import { cellKey } from '../src/detail-cells.js'
import { geographic, ORIGIN, TILE } from '../src/geo.js'
import districts from '../src/neighborhoods.json' with { type: 'json' }
import { parkIndex } from '../src/relief.js'

function point(x, z, dbh) {
  const { lon, lat } = geographic(x, z)
  return { location: { type: 'Point', coordinates: [lon, lat] }, dbh }
}

test('southern fitter checks the drawn ground and leaves space along earlier survey edges', () => {
  const tiles = southernTrees([
    point(-1118.76, 1112.11, '100'), // Battery woodland, capped height
    point(-1053.7, 769), // missing diameter
    point(-132.72, 841.72, '4'), // Financial District sidewalk
    point(-132.62, 841.72, '21'), // duplicate
    point(-1165.28, 590.35), // 55 cm from the curb
    point(-1211.73, 596.08), // roof
    point(-1029.19, 1012.52), // road
    point(-824.7, 1366.21), // parking lot
    point(184, -1883.27), // outside Village disk, within 2.5 m of its last tree
    point(3511.53, -5055.7), // south of 59th but too close to an uptown trunk
    point(...districts.village.plants[0]),
    point(2095.19, -8597.58), // eligible uptown sidewalk, outside the new area
  ])
  assert.deepEqual(tiles, {
    '4823,6160': [
      [-1118.76, -1.42, 1112.11, 21],
      [-1053.7, -1.78, 769, 9],
      [-132.72, -1.02, 841.72, 9],
    ],
  })
})

const read = (name) =>
  JSON.parse(gunzipSync(readFileSync(new URL(`../public/records/${name}.gz`, import.meta.url))))

test('each southern tree has one local owner and fits the shared grove density', () => {
  const tiles = read('southern-trees')
  const cells = new Set()
  const counts = { downtown: 0, midtown: 0 }
  for (const [key, trees] of Object.entries(tiles)) {
    assert.ok(bundled(14, ...key.split(',').map(Number)))
    assert.ok(trees.length > 0 && trees.length < 5000)
    for (const tree of trees) {
      assert.equal(tree.length, 4)
      const [x, y, z, height] = tree
      assert.equal(key, `${ORIGIN[0] + Math.floor(x / TILE)},${ORIGIN[1] + Math.floor(z / TILE)}`)
      const area = manhattan(x, z)
      assert.ok(area && !villageDisk(x, z) && parkIndex(x, z) < 0)
      assert.ok(y >= -2 && y <= -0.89)
      assert.ok(Number.isInteger(height) && height >= 6 && height <= 21)
      cells.add(cellKey(x, z))
      counts[area]++
    }
  }
  assert.ok(counts.downtown > 15000 && counts.midtown > 8500 && cells.size > 430)
  for (const cell of ['-5,5', '-2,0', '8,-7', '7,-20', '1,-21', '11,-18']) assert.ok(cells.has(cell))

  // Check a different axis from the fitter, including the two adjacent surveys.
  const points = Object.values(tiles)
    .flat()
    .concat(Object.values(read('trees')).flat())
  for (const [x, z] of districts.village.plants) points.push([x, null, z])
  points.sort((a, b) => a[2] - b[2])
  for (const [i, [x, , z]] of points.entries())
    for (let j = i - 1; j >= 0 && z - points[j][2] < 2.5; j--)
      assert.ok(Math.hypot(x - points[j][0], z - points[j][2]) >= 2.5)
})
