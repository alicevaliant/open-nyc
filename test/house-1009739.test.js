import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1009739.json' with { type: 'json' }

const url = new URL('../public/harbor/14-4823-6159.gz', import.meta.url)
const { building } = decode(gunzipSync(readFileSync(url)))
const feature = [...features(building)].find((f) => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matches = rings.map((ring) => study(feature, [ring], 1009739)).filter(Boolean)
assert.equal(matches.length, 1)
const m = new Batch()
matches[0](m)
const { position, index, detail } = m.pack()

// Convert the packed world mesh to metres along the street and into the lot.
const points = [], span = Math.hypot(-49, -6)
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - -536 * TILE / 4096, z = position[i + 2] + 2882 * TILE / 4096
  points.push(new Vector3((-49 * x + -6 * z) / span, position[i + 1] + 0.68,
    (-6 * x - -49 * z) / span))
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

test('278 Spring: roller door, deep center entry, glazed right bay and two smaller doors', () => {
  close(front(3.91, 1.35).d, 0.33)
  close(front(7.45, 1.3).d, 0.361)
  close(front(11.17, 3.52).d, 1.9)
  close(front(14.9, 1.3).d, 0.361)
  close(front(18.55, 1.35).d, 0.47)
  close(front(11.17, 4.2).d, -0.299)
  for (const x of [3.4, 7.69, 10.76, 14.97, 18.14]) {
    for (const y of [6.68, 11.46]) {
      const pane = front(x, y)
      close(pane.d, 0.238)
      assert.equal(pane.kind, 9.375)
    }
  }
})

test('278 Spring: a high front, local roof volumes and a much lower rear right corner', () => {
  for (const [x, d, y] of [[8, 2, 15.982], [8, 18, 16.261], [2, 11, 19.7], [4, 21, 19.17],
    [12, 15, 18.995], [16, 5, 17.58], [19, 18, 5.432], [17, 25, 3.17], [21, 25, 4.67]]) {
    const roof = top(x, d)
    assert.equal(roof.kind, 5)
    close(roof.y, y)
  }
  assert.equal(top(12, 24), undefined)
})

test('finite nondegenerate packed triangles stay within the study budget', () => {
  assert.ok(index.length <= 12000 * 3)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})
