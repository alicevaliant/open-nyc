import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1058803.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1058803))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1058803)(m)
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

test('St. Aloysius: identical southern buffer only, no second church', () => {
  const layers = decode(gunzipSync(readFileSync(new URL('../public/harbor/14-4826-6154.gz', import.meta.url))))
  const copy = [...features(layers.building)].find(f => f.id === 35716050)
  const dispatch = studiesFor('4826,6154')
  const ring = copy.loadGeometry().find(r => dispatch(copy, [r], spec.bin))
  assert.ok(ring)
  for (const prop of ['render_height', 'render_min_height'])
    assert.equal(copy.properties[prop], feature.properties[prop])
  const seam = new Batch()
  dispatch(copy, [ring], spec.bin)(seam)
  assert.equal(seam.indices.length, 0)
  const shifted = ring.map(p => ({ x: p.x + 1, y: p.y }))
  assert.equal(dispatch(copy, [shifted], spec.bin), undefined)
  assert.ok(index.length > 0 && index.length <= 36000)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `collapsed triangle ${i / 3}`)
  }
})

test('West 132nd: gable, ridge, two low roofs and L return', () => {
  near(top(11.12, 0.2).y, 25.56)
  near(top(11.12, 15).y, 22.96)
  near(top(8.12, 15).y, 21.241)
  near(top(3, 15).y, 12.475)
  near(top(20, 15).y, 12.4)
  assert.equal(top(-4, 14), undefined)
  assert.ok(Math.abs(top(-4, 24).y - 12.48) < 0.13)
  near(top(11.12, -1.5).y, 12.04)
})

test('Transoms and recessed rose on the fitted west view', () => {
  const panes = points.filter((p, i) => detail[3 * i + 2] === 9.375)
  const controls = spec.sources[0].controls
  for (const [i, x] of spec.fit.doors.entries()) {
    const door = panes.filter(p => Math.abs(p.x - x) < 1.1 && p.y < 5)
    const ys = door.map(p => p.y)
    near(Math.max(...ys), controls[2 * i].xyz[1])
    near(Math.min(...ys), controls[2 * i + 1].xyz[1])
    near(front(x + 0.4, 4.11).z, controls[2 * i].xyz[2])
  }
  const rose = panes.filter(p => p.y > 10)
  for (const { xyz } of controls.slice(6, 11))
    assert.ok(rose.some(p => p.distanceTo(new Vector3(...xyz)) < 0.002))
  for (const { px, xyz: [x, y, z] } of controls) {
    const [u, v, w] = spec.fit.projection.map(([a, b, c, d]) => a * x + b * y + c * z + d)
    assert.ok(Math.hypot(u / w - px[0], v / w - px[1]) < 6, `missed ${px}`)
  }
})
