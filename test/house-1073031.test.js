import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Matrix3, Ray, Triangle, Vector3 } from 'three'
import { TILE } from '../src/geo.js'
import { Batch, decode, features } from '../src/tiles.js'
import { studiesFor } from '../src/study.js'
import spec from '../surveys/1073031.json' with { type: 'json' }

const file = new URL(`../public/harbor/14-${spec.tile.join('-')}.gz`, import.meta.url)
const tile = decode(gunzipSync(readFileSync(file)))
const match = studiesFor(spec.tile.join(','))
const feature = [...features(tile.building)].find(f => f.id === spec.feature)
const rings = feature.loadGeometry().filter(r => match(feature, [r], 1073031))
assert.equal(rings.length, 1)
assert.equal(match(feature, rings, 0), undefined)
const m = new Batch()
match(feature, rings, 1073031)(m)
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
    assert.ok(Math.hypot(q.x / q.z - u, q.y / q.z - v) < 8, `missed ${u},${v}`)
  }
}

test('1073031 mesh limits its frontage projection, and has no collapsed triangles', () => {
  assert.ok(index.length < 36000)
  for (const p of points) assert.ok(p.z < 0.85 && p.y > -0.7)
  for (let i = 0; i < index.length; i += 3) {
    const tri = new Triangle(points[index[i]], points[index[i + 1]], points[index[i + 2]])
    assert.ok(tri.getArea() > 1e-9)
  }
})

test('Kahn: five bays and nine bays project onto the stitched elevation marks', () => {
  const p = spec.sources[0]
  const { axes, levels } = spec.fit
  const heights = [(levels[2][0] + levels[2][1]) / 2, levels[1][1], levels[1][0], levels[0][1], 8.452]
  for (const [i, width] of [23.44, 40].entries()) {
    const check = projection(p.controlsPx[i], width, 23.655)
    const [xs, ...ys] = p.marksPx[i]
    for (const [j, x] of axes[i].entries()) {
      for (const [k, y] of heights.entries()) if (ys[k][j] !== null) check(x, y, xs[j], ys[k][j])
    }
  }
})

test('Kahn: deep sashes and balustrades above rusticated grilles; entrances on 91st', () => {
  const side = (d, y) => probe([35, y, -0.201 - d], [-1, 0, 0])
  for (const x of spec.fit.axes[0]) {
    for (const y of [9.27, 16.44, 20.88]) {
      const hit = front(7.46 + x + 0.16, y)
      near(hit.z, -0.482)
      assert.equal(hit.kind, 9.375)
    }
    near(front(7.46 + x, 8.4).z, 0.069)
    near(front(7.46 + x + 1.41 / 18, 3.7).z, -0.275)
  }
  for (const [j, d] of spec.fit.axes[1].entries()) {
    near(side(d + 0.17, 9.27).x, 30.619)
    if (j === 2 || j === 6) near(side(d, 5.44).x, 30.22)
    else near(side(d + (j < 2 ? 1.41 : 1.01) / 18, 4.4).x, 30.826)
  }
})

test('Kahn: low north bay, court, raised decks, return notch and crown fall', () => {
  for (const [x, d, y] of [[2, 5, 5.625], [2, 11, 14.315], [9, 17, 4.705], [16, 3, 23.875],
    [19, 15, 28.348], [12, 24, 33.803], [21, 33, 31.33116], [7, 42, 29.005], [12, 42, 25.27]]) {
    near(top(x, d).y, y)
  }
  assert.equal(top(23, 42), undefined)
})
