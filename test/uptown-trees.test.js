import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { fitTrees } from '../scripts/uptown-trees.js'
import { geographic, ORIGIN, TILE } from '../src/geo.js'
import { parkIndex } from '../src/relief.js'
import { reserved, uptown } from '../src/uptown.js'

function point(x, z, dbh) {
  const { lon, lat } = geographic(x, z)
  return { location: { type: 'Point', coordinates: [lon, lat] }, dbh }
}

test('Forestry points clear rendered roads, parking, roofs and existing surveys', () => {
  // World-space fixtures in the bundled West Side tile, not a live query.
  const fitted = fitTrees([
    point(1862.64, -8261.33), // ground in a park, no diameter reported
    point(2095.19, -8597.58, '16'), // sidewalk
    point(2095.2, -8597.59, '8'), // duplicate
    point(3648.61, -7428.9, '100'), // path drawn on sidewalk
    point(2481.07, -8539.61), // roof
    point(2777.85, -8840.36), // street
    point(3191.57, -9028.43), // within 60 cm of a curb
    point(2134.57, -9019.71), // service drive
    point(3240, -8940), // lot
    point(3002.65, -9113.03), // playing field
    point(3231, -7627), // Central Park survey
  ])
  assert.deepEqual(fitted, {
    '4825,6155': [
      [1862.64, -1.78, -8261.33, 9],
      [2095.19, -1.02, -8597.58, 13],
      [3648.61, -0.9, -7428.9, 21],
    ],
  })
  assert.throws(() => fitTrees([{ location: null }]), /Forestry tree point/)
})

test('bundled trees belong to a single z14 tile, with spacing across tile edges', () => {
  const bytes = readFileSync(new URL('../public/records/trees.gz', import.meta.url))
  const tiles = JSON.parse(gunzipSync(bytes))
  const all = []
  for (const [key, trees] of Object.entries(tiles)) {
    for (const tree of trees) {
      assert.equal(tree.length, 4)
      const [x, y, z, height] = tree
      assert.equal(key, `${ORIGIN[0] + Math.floor(x / TILE)},${ORIGIN[1] + Math.floor(z / TILE)}`)
      assert.ok(uptown(x, z) && !reserved(x, z))
      assert.equal(parkIndex(x, z), -1)
      assert.ok(y >= -2 && y <= -0.89)
      assert.ok(Number.isInteger(height) && height >= 6 && height <= 21)
      all.push(tree)
    }
  }
  assert.ok(all.length > 26000)
  for (const [u, v] of [
    [1856, -6029],
    [3071, -5349],
  ])
    assert.ok(all.some(([x, , z]) => Math.hypot(x - u, z - v) < 150))
  all.sort((a, b) => a[2] - b[2])
  for (let i = 0; i < all.length; i++) {
    const [x, , z] = all[i]
    for (let j = i - 1; j >= 0 && z - all[j][2] < 2.5; j--)
      assert.ok(Math.hypot(x - all[j][0], z - all[j][2]) >= 2.5)
  }
})
