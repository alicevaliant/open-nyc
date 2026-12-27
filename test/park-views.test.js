import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gunzipSync } from 'node:zlib'
import { Line3, Vector3 } from 'three'
import { parkViews } from '../scripts/park-views.js'
import { contains } from '../src/block.js'

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url))
const records = JSON.parse(gunzipSync(read('public/records/parks.gz')))
const data = read('src/park-views.json')
const views = JSON.parse(data)

test('compact park views regenerate in property ID order without merging names', () => {
  assert.ok(data.length < 180000)
  assert.deepEqual(views, parkViews(records))
  const ids = views.map(([id]) => id)
  assert.deepEqual(ids, [...new Set(ids)].sort())
  assert.equal(views.length, records.length)
  for (const [i, [id, name, type, , acres]] of records.entries()) {
    const [key, label, kind, x, z, radius, size] = views[i]
    assert.deepEqual([key, label, kind, size], [id, name, type, acres])
    assert.ok([x, z, radius].every(Number.isFinite), id)
  }
})

function vertices(ring) {
  const points = []
  for (let i = 0; i < ring.length; i += 2) points.push(new Vector3(ring[i], 0, ring[i + 1]))
  return points
}

function netArea(rings) {
  return rings.reduce((sum, ring, i) => {
    const twice = ring.reduce((n, a, j) => {
      const b = ring.at(j - 1)
      return n + a.x * b.z - b.x * a.z
    }, 0)
    return sum + ((i ? -1 : 1) * Math.abs(twice)) / 2
  }, 0)
}

test('every rounded target is strictly interior and its radius encloses the largest component', () => {
  const nearest = new Vector3()
  for (const [i, [id, , , polygons]] of records.entries()) {
    const [, , , x, z, radius] = views[i]
    const target = new Vector3(x, 0, z)
    const largest = polygons.map((p) => p.map(vertices)).sort((a, b) => netArea(b) - netArea(a))[0]
    assert.ok(contains([largest], x, z), id)
    for (const ring of largest) {
      for (const [j, p] of ring.entries()) {
        const edge = new Line3(ring.at(j - 1), p)
        edge.closestPointToPoint(target, true, nearest)
        assert.ok(nearest.distanceTo(target) > 1e-6, id)
      }
    }
    const extent = Math.max(...largest[0].map((p) => p.distanceTo(target)))
    assert.ok(radius >= extent - 1e-9 && radius < extent + 0.010001, id)
  }
})

test('a duplicate vertex cannot produce a nonfinite subdivision search', () => {
  const ring = [0, 0, 0, 10, 10, 10, 10, 10, 10, 0]
  assert.throws(() => parkViews([['B1', 'Test', 'Park', [[ring]], null]]), /Invalid boundary in B1/)
})

test('holes count against component area and repel a target from the center', () => {
  const thin = [
    [50, 0, 50, 50, 100, 50, 100, 0],
    [52, 2, 98, 2, 98, 48, 52, 48],
  ]
  const frame = [
    [0, 0, 0, 40, 40, 40, 40, 0],
    [10, 10, 30, 10, 30, 30, 10, 30],
  ]
  const [[, , , x, z]] = parkViews([['Q1', 'Test', 'Park', [thin, frame], null]])
  const u = Math.min(x, 40 - x),
    v = Math.min(z, 40 - z)
  const gap = Math.min(u, v, Math.hypot(10 - u, 10 - v))
  assert.ok(u < 10 && v < 10 && gap > 0.97 * 10 * (2 - Math.SQRT2))
})
