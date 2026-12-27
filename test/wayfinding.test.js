import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { ORIGIN, TILE, project, rad } from '../src/geo.js'
import { decode } from '../src/tiles.js'
import { locationLabel, streetNames } from '../src/wayfinding.js'

function bundled(x, y) {
  const path = new URL(`../public/harbor/14-${x}-${y}.gz`, import.meta.url)
  return streetNames(decode(gunzipSync(readFileSync(path))), x, y)
}

function tile(i, j, specs) {
  const features = specs.map(([name, coords, properties]) => ({
    extent: 4096,
    type: 2,
    properties: { name, class: 'minor', ...properties },
    loadGeometry: () => [coords.map(([x, y]) => ({ x: (x * 4096) / TILE, y: (y * 4096) / TILE }))],
  }))
  return streetNames(
    { transportation_name: { length: features.length, feature: (n) => features[n] } },
    ORIGIN[0] + i,
    ORIGIN[1] + j,
  )
}

function at(tiles, x, z, yaw = 0) {
  return locationLabel(tiles, { x, z, yaw })
}

test('bundled Midtown and downtown centerlines name the street and only a nearby crossing', () => {
  const midtown = bundled(4824, 6157)
  const downtown = bundled(4823, 6160)
  const eastSide = bundled(4825, 6157)
  const tiles = [midtown, eastSide, downtown]
  const label = (lon, lat, bearing = 26) =>
    locationLabel(tiles, { ...project(lon, lat), yaw: bearing * rad })
  assert.equal(label(-73.9845462, 40.7484516), '5th Avenue & West 34th Street')
  assert.equal(label(-73.9855, 40.758), '7th Avenue & West 45th Street')
  assert.equal(label(-73.9913, 40.7501), '7th Avenue')
  assert.equal(label(-73.979, 40.7545, 66), 'East 44th Street')
  assert.equal(label(-74.009673, 40.710016), 'Broadway')
  assert.equal(label(-74.02, 40.703), '')
})

test('worker data transfers, retains buffer geometry, and combines separately loaded neighbors', () => {
  const left = tile(0, 0, [
    [
      'Test Avenue',
      [
        [TILE + 2, 10],
        [TILE + 2, 120],
      ],
    ],
  ])
  const right = tile(1, 0, [
    [
      'Cross Street',
      [
        [-18, 50],
        [60, 50],
      ],
    ],
  ])
  const moved = structuredClone(left, { transfer: [left.segments.buffer] })
  assert.equal(left.segments.byteLength, 0)
  assert.equal(at([moved], TILE - 10, 48), 'Test Avenue')
  assert.equal(at([moved, right], TILE - 1, 48), 'Test Avenue & Cross Street')
  assert.equal(at([right, moved], TILE + 2, 53), 'Test Avenue & Cross Street')
  assert.equal(at([right], TILE - 50, 48), '')
})

test('sparse data does not guess at parallel, unconnected, or grade-separated streets', () => {
  const empty = streetNames({}, ...ORIGIN)
  const partial = tile(0, 0, [
    [
      'Avenue',
      [
        [10, 0],
        [10, 80],
      ],
    ],
    [
      'Parallel',
      [
        [28, 0],
        [28, 80],
      ],
    ],
    [
      'Almost',
      [
        [16, 31],
        [40, 31],
      ],
    ],
    [
      'Overpass',
      [
        [0, 29],
        [60, 29],
      ],
      { layer: 1 },
    ],
    [
      'Ferry',
      [
        [0, 30],
        [60, 30],
      ],
      { class: 'ferry' },
    ],
    [
      'No Gap Street',
      [
        [10, 60],
        [40, 60],
      ],
    ],
    [
      'Path',
      [
        [8, 30],
        [0, 30],
      ],
      { class: 'path', subclass: 'footway' },
    ],
  ])
  assert.equal(at([], 10, 30), '')
  assert.equal(at([null, empty], 10, 30), '')
  assert.equal(at([empty, partial], 10, 26), 'Avenue')
  assert.equal(at([partial], 10, 55), 'Avenue & No Gap Street')
  assert.equal(at([partial], 10, 111), '')
  assert.equal(at([partial], NaN, 30), '')
})
