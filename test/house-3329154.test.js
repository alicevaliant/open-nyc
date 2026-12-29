import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { Batch, decode, features } from '../src/tiles.js'
import { TILE } from '../src/geo.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3329154.json' with { type: 'json' }

const tile = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const layer = decode(gunzipSync(readFileSync(tile))).building
const match = studiesFor(spec.tile.join(','))
const mesh = new Batch()
let count = 0
for (const feature of features(layer)) {
  if (feature.id !== spec.feature) continue
  for (const ring of feature.loadGeometry()) {
    const draw = match(feature, [ring], spec.bin)
    if (!draw) continue
    assert.equal(match(feature, [ring], -1), undefined)
    count++
    draw(mesh)
  }
}
const { position, index, detail } = mesh.pack()
const [a, b] = spec.ring, angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

test('3329154: unique map part, finite packed relief under budget', () => {
  assert.equal(count, 1)
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const t = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(t.getArea() > 1e-9, `collapsed triangle ${i / 3}`)
  }
})

function probe(origin, dir) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...dir)), p = new Vector3()
  let result, distance = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2]
    if (!ray.intersectTriangle(points[a], points[b], points[c], false, p)) continue
    const d = ray.origin.distanceTo(p)
    if (d >= distance) continue
    result = { y: p.y, z: p.z, kind: detail[a * 3 + 2] }
    distance = d
  }
  return result
}
const roof = (x, z) => probe([x, 60, z], [0, -1, 0])?.y
const front = (x, y) => probe([x, y, 5], [0, 0, -1])
const near = (value, expected) => assert.ok(Math.abs(value - expected) < 0.003, `${value} vs ${expected}`)

test('22nd Avenue: lower hall and two roof breaks, high wings, setback and roof housings', () => {
  near(roof(5, -10), 10.065)
  near(roof(-22, -14), 10.065)
  near(roof(-29, -14), 12.74)
  near(roof(-10, -26), 12.74)
  near(roof(-24, -60), 12.74)
  near(roof(-26, -85), 15.4)
  near(roof(8, -24), 15.34)
  assert.equal(roof(-5, -60), undefined)
  assert.equal(roof(4, 0.7), undefined)
})

test('sign wall: off-axis cross in relief over tile array with a mortar bed and left guard rail', () => {
  near(front(3.22, 6.5).z, 0.23)
  near(front(3.76, 7.81).z, 0.23)
  near(front(3.76, 7.94).z, 0.082)
  near(front(4.24, 5.37).z, 0.06)
  near(front(0.75, 4.6).z, 0.04)
  near(front(-1, 10.74).z, -0.846)
  near(front(-1, 10.54).z, -22.5)
})
