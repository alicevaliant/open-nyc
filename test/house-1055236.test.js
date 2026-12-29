import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1055236.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1055236))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1055236)(m)
const { position, index, detail } = m.pack()
const [a, b] = spec.ring
const angle = Math.atan2(b[1] - a[1], b[0] - a[0])
const points = []
for (let i = 0; i < position.length; i += 3) {
  const x = position[i] - a[0] * TILE / 4096, z = position[i + 2] - a[1] * TILE / 4096
  points.push(new Vector3(x, position[i + 1] + 0.68, z).applyAxisAngle(new Vector3(0, 1, 0), angle))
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
const top = (x, d) => probe([x, 40, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('1055236 production match has a bounded, nondegenerate mesh', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    assert.ok(new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]]).getArea() > 1e-9)
  }
})

test('115th Street: opening controls in the photograph agree with packed reveal vertices', () => {
  const H = spec.fit.projection
  const { axes: [l, m, r] } = spec.fit
  const targets = [l, m, r].flatMap(x => [[x - 1.18, 4.65], [x, 5.83], [x + 1.18, 4.65]])
  for (const x of [l, m]) targets.push([x - 1.026, 7.6], [x + 1.026, 7.6])
  targets.push([l, 11.826], [l - 1.026, 10.8], [l + 1.026, 10.8], [l - 0.89, 13.315], [l + 0.89, 13.315], [m + 0.89, 15.34])
  for (const [i, [x, y]] of targets.entries()) {
    const p = points.find(p => Math.hypot(p.x - x, p.y - y) < 0.002 && Math.abs(p.z) < 0.06)
    assert.ok(p, `missing reveal ${i}`)
    const [u, v, w] = H.map(([a, b, c]) => a * p.x + b * p.y + c)
    const [s, t] = spec.sources[0].marksPx[i]
    assert.ok(Math.hypot(u / w - s, v / w - t) < 6, `control ${i}`)
  }
})

test('115th Street: all nine reveals are cut; steps, crest and cornice project', () => {
  for (const x of spec.fit.axes) {
    for (const y of [3.81, 9.28, 14.15]) near(front(x + 0.14, y).z, -0.31)
    near(front(x, 18.11).z, 0.629)
  }
  assert.ok(front(7.5, 7.25).z > 0.38)
  near(top(2.7, -1.74).y, 0.168)
  near(probe([2.7, 2, 0.52], [0, -1, 0]).y, 0.84)
})

test('115th Street: measured gable, lower rear roof and stepped masses', () => {
  near(top(7.2, 4).y, 18.2329 + 0.4121 * 4)
  near(top(7.2, 10).y, 24.3201 - 0.4202 * 10)
  near(top(11, 18).y, 15.5523 - 0.0153 * 18)
  near(top(7.8, 20).y, 17.21)
  near(top(3.9, 15).y, 16.74)
  near(top(3.9, 23).y, 18.085)
  assert.equal(top(7, 25.1), undefined)
})
