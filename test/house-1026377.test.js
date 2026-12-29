import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1026377.json' with { type: 'json' }

const url = new URL('../public/harbor/14-4824-6157.gz', import.meta.url)
const { building } = decode(gunzipSync(readFileSync(url)))
const feature = [...features(building)].find((f) => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matches = rings.map((ring) => study(feature, [ring], 1026377)).filter(Boolean)
assert.equal(matches.length, 1)
const m = new Batch()
matches[0](m)
const { position, index, detail } = m.pack()

// Convert the packed world mesh to metres along the street and into the lot.
const points = [], span = Math.hypot(-24, -14)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 1999 * TILE / 4096, z = position[i + 2] + 11388 * TILE / 4096
  points.push(new Vector3((-24 * x - 14 * z) / span, position[i + 1] + 0.68,
    (-14 * x + 24 * z) / span))
}

function hit(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let distance = Infinity, result
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    if (ray.origin.distanceTo(p) < distance) {
      distance = ray.origin.distanceTo(p)
      result = { d: p.z, y: p.y, kind: detail[a * 3 + 2] }
    }
  }
  return result
}
const front = (x, h) => hit([x, h, -1], [0, 0, 1])
const top = (x, d) => hit([x, 24, d], [0, -1, 0])
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} != ${b}`)

test('432 West 44th: double grid, pilaster caps and a recessed central tablet above the doors', () => {
  for (const x of [2.38, 10.14]) {
    close(front(x, 4.16).d, 0.23)
    assert.equal(front(x, 4.16).kind, 9.375)
    close(front(x, 6.02).d, -0.045)
  }
  close(front(2.26, 6.81).d, 0.23)
  close(front(2.032, 4.16).d, -0.022)
  for (const x of [0.48, 4.35, 8.18, 12.05]) {
    close(front(x, 6.4).d, -0.124)
    close(front(x, 7.79).d, -0.26)
  }
  for (const x of [5.5, 5.93, 6.55, 7.01]) {
    close(front(x, 3.6).d, 0.113)
    close(front(x, 4.56).d, 0.073)
  }
  close(front(6.32, 7.08).d, 0.031)
  close(front(6.84, 7.24).d, 0.078)
  close(hit([6.2, 4, -0.32], [0, -1, 0]).y, 2.28)
  close(top(6.2, -3.74).y, 0.19)
})

test('both slopes follow the measured drifting ridge behind a taller front pediment', () => {
  for (const [x, d, y] of [[1.31, 4.3, 9.509], [9.4, 7.6, 10.185], [5.8, 13, 11.357],
    [6, 15, 11.457], [4, 6, 10.578]]) {
    const roof = top(x, d)
    close(roof.y, y)
    assert.equal(roof.kind, 5)
  }
  close(top(6.379, -0.33).y, 11.87)
  assert.equal(top(12.4, 16), undefined)
})

test('finite nondegenerate packed faces and furniture clear of the curb', () => {
  assert.ok(index.length < 30000)
  for (const p of points) assert.ok(p.z > -3.91 && p.y >= -0.601 && p.y < 11.88)
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})
