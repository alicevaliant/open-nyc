import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/3395389.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 3395389))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 3395389)(m)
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
const top = (x, d) => probe([x, 65, -d], [0, -1, 0])
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.002, `${a} vs ${b}`)

test('3395389 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length <= 36000)
  for (const p of points) assert.ok(p.z < 1.45 && p.y > -0.7)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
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
    assert.ok(Math.hypot(q.x / q.z - u, q.y / q.z - v) < 5, `missed ${u},${v}`)
  }
}

test('Grand Army Plaza: white courses on the podium and stepped runs of glass balconies', () => {
  const { baseLevels, upperLevels, frontWidth, controlHeight } = spec.fit
  const { controlsPx, upperPx, marksPx } = spec.sources[0]
  const lower = projection(controlsPx, frontWidth, controlHeight)
  for (let j=0;j<6;j++) {
    lower(1.28, baseLevels[j], ...marksPx[j ? `sill${j}` : 'header'])
    near(front(4.77, baseLevels[j]-0.09).z, 0.117)
    assert.equal(front(4.76, baseLevels[j]+1.36).kind, 9.375)
  }
  for (const h of baseLevels.slice(1,6)) near(front(16.2, h+0.58).z, 1.302)
  const upper = projection(upperPx, 19.3, 45.045-21.195)
  for (const [i,p] of marksPx.upperSills.entries()) {
    upper(0.44,upperLevels[i]-21.195,...p)
    near(front(7.64, upperLevels[i]+0.52).z, -6.058)
    near(front(17.5, upperLevels[i]+0.52).z, -7.6)
  }
})

test('Grand Army Plaza: low glass podium, tower, raised service block and back step', () => {
  near(top(24.44,4).y,21.195)
  near(top(15,13).y,45.045)
  near(top(20,36).y,52.395)
  near(top(19,64).y,42.085)
  assert.equal(top(33,37), undefined)
})
