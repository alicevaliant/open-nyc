import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import earcut, { deviation, flatten } from 'earcut'
import { parkingTiles } from '../scripts/parking.js'
import { geographic, ORIGIN, TILE } from '../src/geo.js'

function sourceRow(...coordinates) {
  return { ':id': 'row-a', the_geom: { type: 'MultiPolygon', coordinates } }
}

function closed(points) {
  return [...points, points[0]].map(([x, z]) => {
    const { lon, lat } = geographic(x, z)
    return [lon, lat]
  })
}

test('each part gets one owner by bounding box, retaining holes across the tile seam', () => {
  const outer = [
    [-5, 1],
    [15, 1],
    [15, 9],
    [-5, 9],
  ]
  const hole = [
    [-3, 2],
    [-3, 6],
    [2, 6],
    [2, 2],
  ]
  const west = [
    [-15, 1],
    [-9, 1],
    [-9, 9],
  ]
  const outside = [
    [-15, -1],
    [-9, -1],
    [-9, -9],
  ]
  const row = sourceRow([closed(outer), closed(hole)], [closed(west)], [closed(outside)])
  const tiles = new Set(['4823,6160', '4824,6160'])
  assert.deepEqual(parkingTiles([row], 1, tiles), {
    '4824,6160': [[outer, hole]],
    '4823,6160': [[west]],
  })
})

test('reject partial or repeated source rows, open rings and collapsed outlines', () => {
  const row = sourceRow([
    [
      [-73.96, 40.79],
      [-73.95, 40.79],
      [-73.95, 40.8],
      [-73.96, 40.8],
    ],
  ])
  assert.throws(() => parkingTiles([row], 2, new Set()), /Incomplete/)
  assert.throws(() => parkingTiles([row, row], 2, new Set()), /Incomplete/)
  assert.throws(() => parkingTiles([row], 1, new Set()), /closed/)
  const line = sourceRow([
    closed([
      [1, 1],
      [2, 1],
      [3, 1],
    ]),
  ])
  assert.throws(() => parkingTiles([line], 1, new Set(['4824,6160'])), /Collapsed/)
})

test('bundled parking outlines have unique owners and triangulate with their interior rings', () => {
  const bytes = readFileSync(new URL('../public/records/parking.gz', import.meta.url))
  const data = JSON.parse(gunzipSync(bytes))
  const seen = new Set()
  let holes = 0
  for (const [key, lots] of Object.entries(data)) {
    for (const polygon of lots) {
      const center = ORIGIN.map((base, i) => {
        const axis = polygon[0].map((point) => point[i])
        return base + Math.floor((Math.min(...axis) + Math.max(...axis)) / 2 / TILE)
      })
      assert.equal(center.join(','), key)
      seen.add(JSON.stringify(polygon))
      for (const ring of polygon) {
        assert.ok(ring.length >= 3)
        for (const [i, [x, z]] of ring.entries()) {
          assert.equal(Math.round(x * 100) / 100, x)
          assert.equal(Math.round(z * 100) / 100, z)
          const prev = ring.at(i - 1)
          assert.ok(x !== prev[0] || z !== prev[1])
        }
      }
      const mesh = flatten(polygon)
      holes += mesh.holes.length
      const triangles = earcut(mesh.vertices, mesh.holes)
      assert.ok(triangles.length && deviation(mesh.vertices, mesh.holes, 2, triangles) < 1e-6)
    }
  }
  assert.equal(seen.size, Object.values(data).flat().length)
  assert.ok(seen.size > 2500 && holes > 90)
  assert.ok(data['4825,6155'].length && data['4826,6154'].length)
})
