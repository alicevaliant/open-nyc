import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1008082.json' with { type: 'json' }

const url = new URL('../public/harbor/14-4824-6159.gz', import.meta.url)
const { building } = decode(gunzipSync(readFileSync(url)))
const feature = [...features(building)].find((f) => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matches = rings.map((ring) => study(feature, [ring], 1008082)).filter(Boolean)
assert.equal(matches.length, 1)
const m = new Batch()
matches[0](m)
const { position, index, detail } = m.pack()

// Convert the packed world mesh to metres along the street and into the lot.
const points = [], span = Math.hypot(14, 9)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - 187 * TILE / 4096, z = position[i + 2] + 3172 * TILE / 4096
  points.push(new Vector3((14 * x + 9 * z) / span, position[i + 1] + 0.68,
    (9 * x - 14 * z) / span))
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
const top = (x, d) => hit([x, 60, d], [0, -1, 0])
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} != ${b}`)

test('203 Prince: eight recessed sash, a fanlight over the right door and an iron fence', () => {
  for (const [x, y] of [[1.46, 3.72], [3.91, 3.72], [1.46, 6.5], [3.91, 6.5],
    [6.31, 6.5], [1.46, 10.05], [3.91, 10.05], [6.31, 10.05]]) {
    const pane = front(x, y)
    close(pane.d, 0.245)
    assert.equal(pane.kind, 9.375)
    assert.ok(front(x - 0.88, y).d < -0.08)
  }
  close(front(6.31, 4.51).d, 0.48)
  close(front(6.19, 5.07).d, -0.218)
  close(top(6.15, -0.81).y, 1.55)
  close(top(6.15, -2.88).y, 1.55 / 9)
  close(top(1.105, -1.81).y, 1.62)
})

test('203 Prince: descending roof plus raised patch and a much lower narrow rear wing', () => {
  for (const [x, d, y] of [[4, 1, 13.1914], [4, 11, 12.7653], [6, 8, 13.81], [4, 17, 4.96]]) {
    const point = top(x, d)
    assert.equal(point.kind, 5)
    close(point.y, y)
  }
  assert.equal(top(1, 14), undefined)
})

test('finite nondegenerate packed triangles stay within the study budget', () => {
  assert.ok(index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})
