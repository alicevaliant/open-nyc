import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1024709.json' with { type: 'json' }

const url = new URL('../public/harbor/14-4824-6157.gz', import.meta.url)
const { building } = decode(gunzipSync(readFileSync(url)))
const feature = [...features(building)].find((f) => f.id === spec.feature)
const study = studiesFor(spec.tile.join(','))
const rings = feature.loadGeometry()
const matches = rings.map((ring) => study(feature, [ring], 1024709)).filter(Boolean)
assert.equal(matches.length, 1)
const m = new Batch()
matches[0](m)
const { position, index, detail } = m.pack()

// Convert the packed world mesh to metres along the street and into the lot.
const [[x0, z0], [x1, z1]] = spec.ring
const dx = x1 - x0, dz = z1 - z0, span = Math.hypot(dx, dz)
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - x0 * TILE / 4096, z = position[i + 2] - z0 * TILE / 4096
  points.push(new Vector3((dx * x + dz * z) / span, position[i + 1] + 0.68,
    (dz * x - dx * z) / span))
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
const front = (x, h) => hit([x, h, -5], [0, 0, 1])
const top = (x, d) => hit([x, 80, d], [0, -1, 0])
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} != ${b}`)

test('West 44th: two round windows flank five high lights above a three-arch gallery', () => {
  for (const x of [7.1, 29.86]) {
    const oculus = front(x+0.25, 21.25)
    close(oculus.d, -0.046)
    assert.equal(oculus.kind, 9.375)
  }
  for (const x of [11.4, 14.95, 18.7, 22.15, 26]) {
    const light = front(x+0.25, 21.25)
    close(light.d, -0.153)
    assert.equal(light.kind, 9.375)
  }
  for (const x of [15.067, 19, 22.933]) {
    close(front(x, 12.68).d, -2.408)
    close(front(x+0.09, 7.83).d, 0)
    close(front(x, 8.15).d, -2.27)
  }
  close(front(11, 3.49).d, 0)
  close(front(31, 3.49).d, -4.132)
  close(front(19, 2.69).d, -0.074)
})

test('West 44th: lowered roof well and stepped apron survive behind the high front edge', () => {
  for (const [x,z,y] of [[5, 0.3, 24], [2, 4, 21.57], [14, 12, 22.69], [21, 10, 19.72],
    [23.4, 19, 19.72], [23, 22, 22.69], [5, 25, 32.55], [33, 10, 25.49],
    [5, 29, 6.71], [17, 29, 13.28], [32, 29, 8.89]]) close(top(x,z).y, y)
  close(top(15, -1.2).y, 13.97)
  close(top(35, -3.2).y, 4.075)
  assert.equal(top(35, -4.3), undefined)
})

test('packed study stays finite, nondegenerate and within its triangle budget', () => {
  assert.ok(index.length <= 3 * 12000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const triangle = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(triangle.getArea() > 1e-9, `triangle ${i / 3}`)
  }
})
