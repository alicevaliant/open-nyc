import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1037996.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1037996))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1037996)(m)
const { position, index, detail } = m.pack()
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.73, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
}

function probe(origin, direction) {
  const ray = new Ray(new Vector3(...origin), new Vector3(...direction))
  const p = new Vector3()
  let nearest = Infinity, hit
  for (let i = 0; i < index.length; i += 3) {
    if (!ray.intersectTriangle(points[index[i]], points[index[i + 1]], points[index[i + 2]], false, p)) continue
    const d = p.distanceTo(ray.origin)
    if (d < nearest) {
      nearest = d
      hit = { x: p.x, y: p.y, z: p.z, kind: detail[3 * index[i] + 2] }
    }
  }
  return hit
}
const front = (x, y, z = 3) => probe([x, y, z], [0, 0, -1])
const top = (x, d) => probe([x, 160, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1037996 exact production ring: packed triangle budget and valid geometry', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('767 Third: the lower wrap and rear spine stay generated', () => {
  for (const id of [2612251702, 2610752232]) {
    const f = [...features(tile.building)].find(p => p.id === id)
    assert.equal(match(f, f.loadGeometry(), spec.bin), undefined)
  }
  near(top(26, 2).y, 135.3)
  near(top(8, 2).y, 135.3)
  assert.equal(top(14, -3), undefined)
  assert.equal(top(14, 12), undefined)
})

test('48th Street: thirty measured bands wrap the forward and set-back runs', () => {
  const { start, roof, bands, projection: [a, b, c] } = spec.fit
  const marks = spec.sources[0].marksPx
  assert.equal(marks.length, 30)
  assert.equal(bands, marks.length)
  for (const [i, mark] of marks.entries()) {
    const y = start + (i + 0.5) * (roof - start) / bands
    assert.ok(Math.abs((a + b * y) / (1 + c * y) - mark) < 3.2)
    const forward = front(27.1, y, 10), back = front(7.21, y, 10)
    near(forward.kind, 9.375)
    near(back.kind, 9.375)
    near(back.z, 0)
    assert.ok(forward.z > 6.4 && forward.z < 6.7)
    near(front(27.1, y + 1.23, 10).kind, 0)
  }
})
