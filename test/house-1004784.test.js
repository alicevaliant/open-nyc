import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1004784.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1004784))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1004784)(m)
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
const top = (x, d) => probe([x, 96, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('BIN 1004784 has finite, nondegenerate packed surfaces within budget', () => {
  assert.ok(index.length > 0 && index.length <= 36000)
  assert.ok(position.every(Number.isFinite) && detail.every(Number.isFinite))
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9, `collapsed face ${i / 3}`)
  }
})

// Map front-plane metres back to the original preview via the two diagonals.
function projection(corners, width, height) {
  const [a, b, c, d] = corners.map(([x, y]) => new Vector3(x, y, 1))
  const basis = new Matrix3().set(b.x, d.x, a.x, b.y, d.y, a.y, 1, 1, 1)
  const scale = c.applyMatrix3(basis.invert())
  a.multiplyScalar(-scale.z)
  b.multiplyScalar(scale.x).sub(a)
  d.multiplyScalar(scale.y).sub(a)
  return (x, y, u, v) => {
    const q = a.clone().addScaledVector(b, x / width).addScaledVector(d, 1 - y / height)
    assert.ok(Math.hypot(q.x / q.z - u, q.y / q.z - v) < 4, `missed ${u},${v}`)
  }
}

test('143 Avenue B: projected centers on photographed openings', () => {
  const source = spec.sources[0]
  const check = projection(source.controlsPx, 20.88, 49.55)
  for (const [i,j,u,v] of source.centersPx) check(spec.fit.axes[i],spec.fit.levels[j],u,v)
})

test('Avenue B: six upper bays, paired shoulders, deep two-level portal', () => {
  for (const [j,y] of spec.fit.levels.entries()) {
    for (const [i,x] of spec.fit.axes.entries()) {
      if ((j < 2 && (i === 2 || i === 3)) || (j === 13 && i > 0 && i < 5)) continue
      const p = front(x+0.12,y-0.26)
      assert.equal(p.kind,9.375)
      near(p.z,-0.134)
    }
  }
  near(front(10.06,1.6).z,-0.57)
  near(front(9.8,5.37).z,-0.31)
  near(front(10.04,5.37).z,-0.384)
  near(front(7.85,4.3).z,0.058)
  near(front(8.36,4.3).z,0.16)
  near(front(14,46).z,0)
  assert.ok(front(14,47.3).z < -2)
})

test('East 9th return and the transition between the low wing and the deeper plates', () => {
  for (const d of spec.fit.sideAxes) {
    const p = probe([25,10.08,-d-0.11],[-1,0,0])
    assert.equal(p.kind,9.375)
    assert.ok(p.x > 20.41 && p.x < 20.82)
  }
  for (const [i,d] of spec.fit.sideAxes.entries()) {
    const p = probe([25,34.81,-d-0.11],[-1,0,0])
    assert.equal(p.kind === 9.375, ![3,7,9].includes(i))
  }
  for (const [x,d,y] of [[3,1,48.64],[12,1,45.4],[16,4,53.05],[16,10,57],
    [6,10,64.4],[10,17,60.88],[2,10,58.93],[5,21,17.5],[10,25,53.05]])
    near(top(x,d).y,y)
  assert.equal(top(1,13.5),undefined)
})
